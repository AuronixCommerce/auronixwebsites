import { z } from "zod";

export const templates = [
  "Corporate",
  "Executive",
  "Minimal",
  "Modern",
  "Signature",
  "Agency",
] as const;
export const types = [
  "Quotation",
  "Invoice",
  "Pro forma invoice",
  "Payment receipt",
  "Credit note",
  "Project proposal",
  "Service agreement",
] as const;
export const codes = ["Q", "I", "PF", "R", "CN", "P", "SA"];
export const currencies = ["USD", "CAD", "GBP", "EUR", "AUD", "PKR"] as const;
export const blocks = [
  "Project overview",
  "Included services",
  "Pages and functionality",
  "Design and development",
  "Hosting and domain costs",
  "Estimated timeline",
  "Revision allowances",
  "Payment terms",
  "Exclusions",
  "Ownership and handover",
  "Annual renewals",
  "Maintenance",
  "Additional notes",
  "Quotation validity",
] as const;
const field = (max = 160) => z.string().trim().max(max);
const money = z.number().int().min(0).max(99999999999999);
const rate = z.number().int().min(0).max(10000);
const date = z.iso.date().or(z.literal(""));
const image = z
  .string()
  .max(240000)
  .regex(/^(?:data:image\/png;base64,[A-Za-z0-9+/]+=*)?$/);
const color = z.string().regex(/^#[a-fA-F0-9]{6}$/);
export const configSchema = z.object({
  brand: field(55).min(1),
  legal: field(72).min(1),
  address: field(160).min(1),
  email: z.email().max(80),
  website: field(68).min(1),
  parent: field(68),
  tagline: field(85),
  footer: field(100),
  accent: color,
  ink: color,
  font: z.enum(["Manrope", "Lato"]),
  logo: image,
  whiteLogo: image,
  template: z.enum(templates),
  currency: z.enum(currencies),
  taxBps: rate,
  terms: field(4000),
  revisions: field(4000),
  days: z.number().int().min(1).max(365),
  format: z
    .string()
    .max(34)
    .regex(/^[A-Za-z0-9{}_-]*\{id\}[A-Za-z0-9{}_-]*$/)
    .refine((v) => !/[{}]/.test(v.replace(/\{(id|type|year)\}/g, ""))),
  signature: image,
  stamp: image,
  representative: field(65),
  designation: field(65),
  size: z.number().min(45).max(140),
  offset: z.number().min(0).max(65),
  subject: field(120)
    .min(1)
    .regex(/^[^\r\n]+$/),
  body: field(2400).min(1),
});
export type Config = z.infer<typeof configSchema>;
export const defaults: Config = {
  brand: "Auronix Websites",
  legal: "Auronix Commerce LLC",
  address: "7901 4th St N #37436, St. Petersburg, FL 33702, USA",
  email: "business@auronixcommerce.com",
  website: "websites.auronixcommerce.com",
  parent: "auronixcommerce.com",
  tagline: "We build websites that mean business.",
  footer: "",
  accent: "#3156D9",
  ink: "#111827",
  font: "Manrope",
  logo: "",
  whiteLogo: "",
  template: "Corporate",
  currency: "USD",
  taxBps: 0,
  terms: "",
  revisions: "",
  days: 30,
  format: "AW-{type}-{year}-{id}",
  signature: "",
  stamp: "",
  representative: "",
  designation: "Authorized Representative",
  size: 104,
  offset: 0,
  subject: "{type} {reference} from {brand}",
  body: "Hello {customer},\n\nPlease use the private link below to review your {type} and download a copy.\n\nThank you,\n{brand}",
};
export const formSchema = z.object({
  type: z.enum(types),
  title: field(240),
  customer: field(180),
  email: z.email().max(254).or(z.literal("")),
  phone: field(64),
  billing: field(520),
  project: field(120),
  prepared: field(100),
  issue: date,
  due: date,
  currency: z.enum(currencies),
  template: z.enum(templates),
  items: z
    .array(
      z.object({
        label: field(4000),
        quantity: z.number().int().min(1).max(100000),
        unitMinor: money,
      }),
    )
    .min(1),
  discount: money,
  percentage: z.boolean(),
  taxBps: rate,
  advance: money,
  scope: z.array(field(10000)).length(blocks.length),
  sign: z.boolean(),
  paymentRef: field(180),
});
export type Form = z.infer<typeof formSchema>;
export const iso = (time = Date.now()) =>
  new Date(time).toISOString().slice(0, 10);
export function blank(c: Config, type: Form["type"] = "Quotation"): Form {
  return {
    type,
    title: "",
    customer: "",
    email: "",
    phone: "",
    billing: "",
    project: "",
    prepared: c.representative,
    issue: iso(),
    due: iso(Date.now() + c.days * 86400000),
    currency: c.currency,
    template: c.template,
    items: [{ label: "", quantity: 1, unitMinor: 0 }],
    discount: 0,
    percentage: false,
    taxBps: c.taxBps,
    advance: 0,
    scope: blocks.map((_, i) =>
      i === 6 ? c.revisions : i === 7 ? c.terms : "",
    ),
    sign: false,
    paymentRef: "",
  };
}
export const price = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value / 100);
export function amounts(d: Form) {
  const gross = d.items.map((i) => i.quantity * i.unitMinor);
  const subtotal = gross.reduce((a, b) => a + b, 0);
  if (
    !Number.isSafeInteger(subtotal) ||
    subtotal > 99999999999999 ||
    gross.some((x) => x < 0)
  )
    throw Error("Reduce the document amount.");
  const ratio = (a: number, b: number, c: number) =>
    c
      ? Number((BigInt(a) * BigInt(b) + BigInt(Math.floor(c / 2))) / BigInt(c))
      : 0;
  if (d.percentage && d.discount > 10000)
    throw Error("Discount cannot exceed 100%.");
  const discount = d.percentage
    ? ratio(subtotal, d.discount, 10000)
    : d.discount;
  if (discount > subtotal) throw Error("Discount exceeds the subtotal.");
  const tax = ratio(subtotal - discount, d.taxBps, 10000),
    total = subtotal - discount + tax;
  if (d.advance > total) throw Error("Advance exceeds the total.");
  let cum = 0,
    last = 0,
    priorTax = 0;
  const rows = gross.map((g) => {
    cum += g;
    const applied = ratio(cum, discount, subtotal),
      portion = applied - last;
    const taxed = ratio(cum - applied, d.taxBps, 10000),
      part = taxed - priorTax;
    last = applied;
    priorTax = taxed;
    return { discount: portion, tax: part, total: g - portion + part };
  });
  return { subtotal, discount, tax, total, remaining: total - d.advance, rows };
}
export function validate(form: Form) {
  const d = formSchema.parse(form);
  const totals = amounts(d);
  if (
    !d.customer ||
    !d.title ||
    !d.issue ||
    d.items.some((item) => !item.label)
  )
    throw Error(
      "Enter a title, issue date, customer and description for each line.",
    );
  if (d.due && d.due < d.issue)
    throw Error("The due date precedes the issue date.");
  if (d.type === "Payment receipt" && (!d.paymentRef || totals.total <= 0))
    throw Error("Receipts require a payment reference and a positive amount.");
  return totals;
}
export type Version = {
  n: number;
  key: string;
  issued: number;
  until: number;
  revoked?: number;
  status: string;
  viewed?: number;
  decision?: {
    at: number;
    name: string;
    action: string;
    note: string;
    version: number;
  };
  payments: { amount: number; at: number; by: string; proof: string }[];
};
export type RecordDoc = {
  id: string;
  reference: string;
  revision: number;
  updatedAt: number;
  archived: boolean;
  form: Form;
  draft: boolean;
  versions: Version[];
  events: { at: number; by: string; action: string; version: number }[];
  source?: string;
  invoice?: string;
};
export function state(v?: Version, due = "", type = "Quotation") {
  if (!v) return "Draft";
  if (v.revoked) return "Cancelled";
  if (
    ["Issued", "Viewed"].includes(v.status) &&
    due &&
    due < iso() &&
    type !== "Invoice" &&
    type !== "Payment receipt"
  )
    return "Expired";
  return v.status;
}
export const paid = (v?: Version) =>
  v?.payments.reduce((s, p) => s + p.amount, 0) || 0;
export const balance = (doc: RecordDoc) =>
  amounts(doc.form).total - paid(doc.versions.at(-1));
export function decide(
  v: Version,
  form: Form,
  action: "Accepted" | "Declined" | "Changes requested",
  name: string,
  note: string,
  now = Date.now(),
) {
  if (
    form.type !== "Quotation" ||
    !["Issued", "Viewed"].includes(state(v, form.due)) ||
    v.until <= now ||
    !name.trim() ||
    v.decision
  )
    throw Error("This quotation is no longer open for a response.");
  v.decision = { at: now, name: name.trim(), action, note, version: v.n };
  v.status = action;
}
export function payment(
  doc: RecordDoc,
  amount: number,
  proof: string,
  by: string,
) {
  const v = doc.versions.at(-1);
  if (
    !v ||
    v.revoked ||
    doc.draft ||
    doc.form.type !== "Invoice" ||
    amount <= 0 ||
    !Number.isSafeInteger(amount) ||
    amount > balance(doc) ||
    proof.trim().length < 3 ||
    v.payments.some((p) => p.proof === proof)
  )
    throw Error("Check the outstanding balance and unique payment reference.");
  v.payments.push({ amount, at: Date.now(), by, proof });
  v.status = balance(doc) ? "Partially Paid" : "Paid";
}
