import { randomUUID, randomBytes } from "node:crypto";
import { HttpError, privateHeaders, keyedToken, safeEqual } from "../security";
import { read, change, type Data } from "../store";
import {
  defaults,
  configSchema,
  codes,
  types,
  iso,
  type Form,
  type RecordDoc,
  type Version,
} from "./model";
import { makePDF } from "./pdf";
import sharp from "sharp";
export const json = (data: unknown) =>
  Response.json(data, { headers: privateHeaders });
export const fail = (message: string, status = 409): never => {
  throw new HttpError(status, message);
};
export const getConfig = async () =>
  configSchema.parse(
    (await read("aw_document_settings", "identity")) || defaults,
  );
export async function normalizeImage(value: string) {
  if (!value) return "";
  try {
    const bytes=Buffer.from(value.split(",")[1],"base64");
    if(bytes.subarray(0,8).toString("hex")!=="89504e470d0a1a0a")throw Error();
    const image = sharp(bytes, {
      limitInputPixels: 5000000,
      failOn: "error",
    });
    const meta = await image.metadata();
    if (meta.format !== "png" || Number(meta.pages) > 1) throw Error();
    const data = await image
      .resize({
        width: 1200,
        height: 660,
        fit: "inside",
        withoutEnlargement: true,
      })
      .png()
      .toBuffer();
    if (data.length > 165000) throw Error();
    return "data:image/png;base64," + data.toString("base64");
  } catch {
    return fail("Use a smaller transparent PNG or simple SVG.", 400);
  }
}
export const pdfResponse = (bytes: Buffer, name: string, download = false) =>
  new Response(bytes, {
    headers: {
      ...privateHeaders,
      "Content-Type": "application/pdf",
      "Content-Disposition":
        (download ? "attachment" : "inline") +
        '; filename="' +
        name.replace(/[^A-Za-z0-9_-]/g, "") +
        '.pdf"',
    },
  });
export async function snapshot(key: string) {
  const row = await read("aw_document_versions", key);
  if (!row || typeof row.file !== "string")
    return fail("Version unavailable.", 404);
  return {
    ...row,
    bytes: Buffer.from(row.file, "base64"),
    form: row.form as Form,
    legal: String(row.legal),
  };
}
export const documentFrom = (data: Data | null): RecordDoc =>
  data?.id ? (data as RecordDoc) : fail("Document not found.", 404);
export function event(doc: RecordDoc, action: string, by: string) {
  doc.events.push({
    action,
    by,
    at: Date.now(),
    version: doc.versions.length + Number(doc.draft),
  });
  doc.updatedAt = Date.now();
  doc.revision++;
  return doc;
}
export async function update(
  id: string,
  revision: number,
  by: string,
  op: string,
  edit: (d: RecordDoc) => void,
) {
  return documentFrom(
    await change("aw_documents", id, (old) => {
      const doc = documentFrom(old);
      if (doc.revision !== revision)
        fail("This document changed. Reload before continuing.");
      edit(doc);
      return event(doc, op, by);
    }),
  );
}
export function newDocument(
  form: Form,
  format: string,
  uid: string,
  source?: string,
  id = randomUUID() as string,
) {
  const ref = format
    .replaceAll("{type}", codes[types.indexOf(form.type)])
    .replaceAll("{year}", iso().slice(0, 4))
    .replaceAll("{id}", randomBytes(8).toString("hex").toUpperCase());
  return event(
    {
      id,
      reference: ref,
      form,
      revision: 0,
      updatedAt: 0,
      archived: false,
      versions: [],
      events: [],
      draft: true,
      source,
    },
    "Created",
    uid,
  );
}
export function credential(id: string, n: number, mode: "verify" | "document") {
  const payload = id + "." + n;
  return (
    payload +
    "." +
    keyedToken("studio/" + mode, payload, process.env.TRACK_TOKEN_SECRET || "")
  );
}
export function parseLink(token: string, mode: "verify" | "document") {
  const [id, v] = token.split(".");
  if (
    !/^(?:invoice_)?[a-f0-9-]{36}$/.test(id) ||
    !/^[1-9]\d{0,6}$/.test(v) ||
    !safeEqual(credential(id, +v, mode), token)
  )
    return fail("Invalid document link.", 404);
  return { id, n: +v };
}
export function url(id: string, v: number, mode: "verify" | "document") {
  return new URL(
    "/" + mode + "#" + credential(id, v, mode),
    process.env.APP_URL || "http://localhost:3000",
  ).href;
}
export function canAccess(doc: RecordDoc, n: number) {
  const v = doc.versions[n - 1];
  if (!v || v.revoked || v.until <= Date.now() || doc.versions.length !== n)
    return fail("This link is no longer active.", 410);
  return v;
}
export async function issue(d: RecordDoc, uid: string) {
  const config = await getConfig(),
    n = d.versions.length + 1;
  if (!d.draft || d.archived) fail("Only active drafts can be issued.");
  const version: Version = {
    n,
    key: randomUUID(),
    issued: Date.now(),
    until: Date.now() + 90 * 86400000,
    status: d.form.type === "Payment receipt" ? "Paid" : "Issued",
    payments: [],
  };
  const file = await makePDF(d.form, config, {
    reference: d.reference,
    status: version.status,
    approved: true,
    version: n,
    verify: url(d.id, n, "verify"),
  });
  if (file.length > 3400000)
    fail(
      "Split the document or reduce the images to keep delivery under 3.4 MB.",
      413,
    );
  await change("aw_document_versions", version.key, (prev) =>
    prev
      ? fail("Version already exists.")
      : {
          file: file.toString("base64"),
          form: d.form,
          legal: config.legal,
          createdAt: version.issued,
        },
  );
  return update(d.id, d.revision, uid, "Issued", (doc) => {
    if (doc.versions.length !== n - 1 || !doc.draft)
      fail("Reload before issuing.");
    doc.draft = false;
    doc.versions.push(version);
  });
}
