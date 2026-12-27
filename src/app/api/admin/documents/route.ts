import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { read, list, change, configured, rate } from "@/lib/store";
import {
  errorResponse,
  HttpError,
  originCheck,
  readJson,
} from "@/lib/security";
import {
  formSchema,
  configSchema,
  amounts,
  validate,
  payment,
  iso,
  blank,
  type RecordDoc,
} from "@/lib/documents/model";
import { makePDF } from "@/lib/documents/pdf";
import { deliver } from "@/lib/mail";
import { takeSlot } from "@/lib/aio-stream";
import {
  json,
  documentFrom,
  fail,
  getConfig,
  newDocument,
  update,
  snapshot,
  pdfResponse,
  canAccess,
  url,
  issue,
  normalizeImage,
} from "@/lib/documents/server";
import { legacy } from "@/lib/documents/legacy";
export const maxDuration = 60;
const actions = z.object({
  op: z.enum([
    "save",
    "config",
    "preview",
    "issue",
    "archive",
    "revoke",
    "revise",
    "convert",
    "pay",
    "link",
    "email",
    "file",
    "legacy",
  ]),
  id: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,100}$/)
    .optional(),
  revision: z.number().int().nonnegative().default(0),
  form: formSchema.optional(),
  settings: configSchema.optional(),
  version: z.number().int().positive().optional(),
  amount: z.number().int().optional(),
  proof: z.string().trim().max(180).optional(),
  kind: z.enum(["quotations", "invoices"]).optional(),
  confirm: z.boolean().optional(),
});
export async function GET() {
  try {
    await requireAdmin();
    const [settings, records] = await Promise.all([
      getConfig(),
      list("aw_documents"),
    ]);
    return json({
      settings,
      records: records.map((r) => r.data),
      publicReady: configured(),
      smtp: !!(process.env.SMTP_USER && process.env.SMTP_PASSWORD),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(req: Request) {
  try {
    originCheck(req);
    const { uid } = await requireAdmin(true);
    if (configured()) await rate(req, "studio", 200, 60, uid);
    else if (!takeSlot("studio/" + uid + "/" + Math.floor(Date.now() / 10000)))
      return fail("Please slow down and retry.", 429);
    const a = actions.parse(await readJson(req, 1550000)),
      { op, id, revision, form } = a;
    if (
      [
        "issue",
        "revoke",
        "pay",
        "email",
        "convert",
        "revise",
        "archive",
      ].includes(op) &&
      !a.confirm
    )
      return fail("Confirmation required.", 400);
    if (op === "config" && a.settings) {
      const config = a.settings;
      for (const k of ["logo", "whiteLogo", "signature", "stamp"] as const)
        config[k] = await normalizeImage(config[k]);
      await change("aw_document_settings", "identity", () => ({
        ...config,
        updatedAt: Date.now(),
        by: uid,
      }));
      return json({ settings: config });
    }
    if (op === "legacy" && id && a.kind) {
      const raw = await read(a.kind, id);
      if (!raw) return fail("Could not find the document.", 404);
      return json({ form: legacy(raw, a.kind, await getConfig()) });
    }
    if (op === "preview" && form) {
      try {
        amounts(form);
      } catch {
        return fail("Review amounts, discounts and the advance.", 400);
      }
      const doc = id ? documentFrom(await read("aw_documents", id)) : null;
      return pdfResponse(
        await makePDF(form, await getConfig(), {
          reference: doc?.reference || "AW · PREVIEW",
          version: (doc?.versions.length || 0) + 1,
          status: "Draft",
        }),
        "preview",
      );
    }
    if (op === "save" && form) {
      try {
        amounts(form);
      } catch {
        return fail("Review amounts, discounts and the advance.", 400);
      }
      if (!id) {
        const doc = newDocument(form, (await getConfig()).format, uid);
        await change("aw_documents", doc.id, (prev) =>
          prev ? fail("Reference conflict.") : doc,
        );
        return json({ doc });
      }
      return json({
        doc: await update(id, revision, uid, "Saved draft", (d) => {
          if (!d.draft || d.archived || form.type !== d.form.type)
            fail("Only an active draft can be edited.");
          d.form = form;
        }),
      });
    }
    if (!id) return fail("Choose a document.", 400);
    const d = documentFrom(await read("aw_documents", id)),
      v = d.versions.at(-1);
    if (op === "file") {
      const selected = a.version
        ? d.versions[a.version - 1]
        : d.draft
          ? null
          : v;
      if (a.version && !selected) return fail("Unknown version.", 404);
      if (selected)
        return pdfResponse(
          (await snapshot(selected.key)).bytes,
          d.reference + "-v" + selected.n,
        );
      return pdfResponse(
        await makePDF(d.form, await getConfig(), {
          reference: d.reference,
          version: d.versions.length + 1,
          status: "Draft",
        }),
        d.reference,
      );
    }
    if (d.revision !== revision)
      return fail("Reload the document to see its latest state.");
    if (op === "issue") {
      try {
        validate(d.form);
      } catch (e) {
        return fail(e instanceof Error ? e.message : "Invalid document.", 400);
      }
      if (d.form.due && d.form.due < iso())
        return fail("Update the expired date before issuing.");
      return json({ doc: await issue(d, uid) });
    }
    if (op === "archive")
      return json({
        doc: await update(
          id,
          revision,
          uid,
          d.archived ? "Restored" : "Archived",
          (r) => {
            r.archived = !r.archived;
          },
        ),
      });
    if (!v) return fail("Issue the document first.");
    if (op === "revoke")
      return json({
        doc: await update(id, revision, uid, "Cancelled", (r) => {
          const current = r.versions.at(-1)!;
          if (current.payments.length || current.revoked)
            fail("Payments exist or this document was already cancelled.");
          current.revoked = Date.now();
        }),
      });
    if (d.draft || d.archived || v.revoked)
      return fail("This action requires an active issued version.");
    if (op === "pay" && a.amount && a.proof)
      return json({
        doc: await update(id, revision, uid, "Payment recorded", (r) => {
          try {
            payment(r, a.amount!, a.proof!, uid);
          } catch {
            throw new HttpError(
              400,
              "Check the balance and use a unique payment reference.",
            );
          }
        }),
      });
    if (op === "revise")
      return json({
        doc: await update(id, revision, uid, "Started revision", (r) => {
          if (
            v.payments.length ||
            r.invoice ||
            r.form.type === "Payment receipt"
          )
            fail("Duplicate this document to start a new one.");
          r.draft = true;
          r.form.issue = iso();
          r.form.sign = false;
        }),
      });
    if (op === "convert") {
      if (d.form.type !== "Quotation" || v.status !== "Accepted" || d.invoice)
        return fail("Choose an accepted quotation without an invoice.");
      const settings = await getConfig();
      const invoice = newDocument(
        {
          ...d.form,
          type: "Invoice",
          issue: iso(),
          due: blank(settings).due,
          project: d.reference,
          sign: false,
        },
        settings.format,
        uid,
        id,
        id,
      );
      const saved = documentFrom(
        await change("aw_documents", "invoice_" + id, (old) => {
          if (old) return old;
          invoice.id = "invoice_" + id;
          return invoice;
        }),
      );
      const doc = await update(
        id,
        revision,
        uid,
        "Converted to invoice",
        (r) => {
          r.invoice = saved.id;
        },
      );
      return json({ doc, invoice: saved });
    }
    if (op === "link" || op === "email") {
      if (!configured())
        return fail(
          "Customer links require Websites server access to Firebase.",
          503,
        );
      canAccess(d, v.n);
      const link = url(id, v.n, "document");
      if (op === "link")
        return json({
          link,
          doc: await update(
            id,
            revision,
            uid,
            "Private link retrieved",
            () => {},
          ),
        });
      if (!d.form.email || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD)
        return fail("Configure SMTP and enter a customer email.", 400);
      const c = await getConfig();
      const tokens: Record<string, string> = {
        customer: d.form.customer,
        reference: d.reference,
        type: d.form.type,
        brand: c.brand,
      };
      const format = (s: string) =>
        s.replace(
          /\{(customer|reference|type|brand)\}/g,
          (_, k: string) => tokens[k],
        );
      const sent = await deliver(randomUUID(), {
        to: d.form.email,
        subject: format(c.subject).replace(/[\r\n]+/g, " "),
        lines: format(c.body).split("\n"),
        url: link,
        label: "Review and download",
      });
      return json({
        sent,
        doc: await update(
          id,
          revision,
          uid,
          sent ? "Accepted by mail server" : "Email failed",
          () => {},
        ),
      });
    }
    return fail("Invalid action.", 400);
  } catch (e) {
    return errorResponse(e);
  }
}
