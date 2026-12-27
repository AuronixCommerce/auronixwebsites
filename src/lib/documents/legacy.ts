import { docSchema } from "../admin-model";
import { blank, iso, type Config } from "./model";
import type { Data } from "../store";
export function legacy(raw: Data, kind: string, c: Config) {
  const old = docSchema.parse(raw),
    f = blank(c, kind === "invoices" ? "Invoice" : "Quotation");
  f.title = old.title;
  f.customer = old.customer;
  f.email = old.email;
  f.items = old.items;
  f.currency = old.currency;
  f.issue = iso(raw.createdAt);
  f.due = old.dueDate;
  f.discount = Math.min(
    old.discountMinor,
    old.items.reduce((sum, i) => sum + i.quantity * i.unitMinor, 0),
  );
  f.taxBps = old.taxBps;
  f.scope[0] = old.scope;
  f.scope[6] = old.revisions;
  f.scope[7] = old.terms;
  return f;
}
