import { z } from "zod";
import { change, configured, rate, read } from "@/lib/store";
import {
  originCheck,
  errorResponse,
  readJson,
  HttpError,
} from "@/lib/security";
import {
  documentFrom,
  parseLink,
  json,
  snapshot,
  pdfResponse,
  canAccess,
  event,
  fail,
} from "@/lib/documents/server";
import { state, decide } from "@/lib/documents/model";
const request = z.object({
  token: z.string().max(150),
  op: z.enum([
    "verify",
    "open",
    "pdf",
    "Accepted",
    "Declined",
    "Changes requested",
  ]),
  name: z.string().trim().max(140).default(""),
  note: z.string().trim().max(1800).default(""),
  confirm: z.boolean().default(false),
});
export async function POST(req: Request) {
  try {
    originCheck(req);
    const { token, op, name, note, confirm } = request.parse(
      await readJson(req, 10000),
    );
    if (!configured())
      return fail(
        "Online document access is awaiting configuration. Please contact the sender.",
        503,
      );
    await rate(req, "document", 60, 300);
    const { id, n } = parseLink(token, op === "verify" ? "verify" : "document");
    const d = documentFrom(await read("aw_documents", id)),
      v = d.versions[n - 1];
    if (!v) return fail("Version not found.", 404);
    const active = d.versions.length === n;
    if (op !== "verify") canAccess(d, n);
    const snap = await snapshot(v.key),
      form = snap.form;
    const summary = {
      company: snap.legal,
      issue: form.issue,
      reference: d.reference,
      version: n,
      type: form.type,
    };
    if (op === "verify") {
      const status = v.revoked
        ? "Cancelled"
        : !active
          ? "Superseded"
          : state(v, form.due, form.type);
      return json({
        ...summary,
        status,
        valid: active && !v.revoked && status !== "Expired",
      });
    }
    if (op === "pdf")
      return pdfResponse(snap.bytes, d.reference + "-v" + n, true);
    let final = v;
    if (op !== "open" || !v.viewed) {
      const stored = documentFrom(
        await change("aw_documents", id, (prev) => {
          const doc = documentFrom(prev),
            current = canAccess(doc, n);
          if (op === "open") {
            if (current.viewed) return doc;
            current.viewed = Date.now();
            if (current.status === "Issued") current.status = "Viewed";
          } else {
            if (!confirm || !name || (op === "Changes requested" && !note))
              return fail("Provide your name and confirm your response.", 400);
            try {
              decide(current, form, op, name, note);
            } catch {
              throw new HttpError(409, "This version is closed for responses.");
            }
          }
          return event(doc, op === "open" ? "Viewed" : op, "Customer link");
        }),
      );
      final = stored.versions[n - 1];
    }
    return json({
      ...summary,
      status: state(final, form.due, form.type),
      form,
      respondedAt: final.decision?.at,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
