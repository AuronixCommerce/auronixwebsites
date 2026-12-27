import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import {
  blank,
  defaults,
  validate,
  amounts,
  templates,
  currencies,
  decide,
  payment,
  paid,
  state,
  type Version,
  type RecordDoc,
} from "../src/lib/documents/model";
import { makePDF } from "../src/lib/documents/pdf";
import { parseLink, credential, canAccess } from "../src/lib/documents/server";
import { randomUUID, randomBytes } from "node:crypto";

const bloom = {
  ...blank(defaults),
  title: "Website development — Bloom Café & Bakery",
  customer: "Bloom Café & Bakery",
  email: "example@example.com",
  items: [
    "Website development",
    "Basic SEO",
    "Annual hosting",
    "Domain registration",
  ].map((label, i) => ({
    label,
    quantity: 1,
    unitMinor: [35000, 7500, 9600, 1500][i],
  })),
  advance: 24300,
  discount: 5000,
  sign: true,
};
test("Bloom Café totals and per-line allocations reconcile exactly", () => {
  const a = validate(bloom);
  expect([a.subtotal, a.discount, a.tax, a.total, a.remaining]).toEqual([
    53600, 5000, 0, 48600, 24300,
  ]);
  for (const discount of [0, 85, 1273, 9999]) {
    const b = validate({
      ...bloom,
      discount,
      percentage: true,
      advance: 0,
      taxBps: 877,
    });
    for (const key of ["discount", "tax", "total"] as const)
      expect(b.rows.reduce((s, r) => s + r[key], 0)).toBe(b[key]);
  }
  for (const patch of [
    { discount: 53601 },
    { advance: 48601 },
    { discount: 10001, percentage: true },
    { taxBps: -1 },
    { advance: 1.25 },
  ])
    expect(() => validate({ ...bloom, ...patch })).toThrow();
});
test("signed customer credentials are distinct from verification credentials", () => {
  const id = randomUUID(),
    prev = process.env.TRACK_TOKEN_SECRET;
  try {
    process.env.TRACK_TOKEN_SECRET = randomBytes(32).toString("hex");
    const proof = credential(id, 1, "verify");
    expect(parseLink(proof, "verify")).toEqual({ id, n: 1 });
    expect(() => parseLink(proof, "document")).toThrow();
    expect(() => parseLink(proof.replace(".1.", ".2."), "verify")).toThrow();
  } finally {
    if (prev) process.env.TRACK_TOKEN_SECRET = prev;
    else delete process.env.TRACK_TOKEN_SECRET;
  }
});
test("acceptance is single-use and cannot be carried to another version", () => {
  const v: Version = {
    n: 1,
    key: randomUUID(),
    issued: Date.now(),
    until: Date.now() + 600000,
    status: "Issued",
    payments: [],
  };
  const d: RecordDoc = {
    id: randomUUID(),
    reference: "TEST",
    revision: 2,
    updatedAt: Date.now(),
    archived: false,
    form: bloom,
    draft: false,
    versions: [v],
    events: [],
  };
  decide(v, bloom, "Accepted", "Test customer", "");
  expect(v.decision?.version).toBe(1);
  expect(() => decide(v, bloom, "Declined", "Test customer", "")).toThrow();
  const next = { ...v, n: 2, status: "Issued", decision: undefined };
  d.versions.push(next);
  expect(() => canAccess(d, 1)).toThrow();
  expect(state(next)).toBe("Issued");
  next.until = Date.now() - 1;
  expect(() => canAccess(d, 2)).toThrow();
  next.until = Date.now() + 5000;
  next.revoked = Date.now();
  expect(() => canAccess(d, 2)).toThrow();
  delete next.revoked;
  d.form = { ...bloom, type: "Invoice" };
  payment(d, 24300, "deposit", "admin");
  expect(next.status).toBe("Partially Paid");
  expect(() => payment(d, 24300, "deposit", "admin")).toThrow();
  expect(() => payment(d, 24301, "excess", "admin")).toThrow();
  payment(d, 24300, "balance", "admin");
  expect(paid(next)).toBe(amounts(d.form).total);
  expect(next.status).toBe("Paid");
});
for (const [index, template] of templates.entries()) {
  test(
    template +
      " renders A4, Unicode, optional sign-off and paginated " +
      currencies[index],
    async () => {
      const short = { ...bloom, template };
      const info = {
        reference: "AW-Q-2026-DEMO",
        status: "Issued",
        version: 1,
        approved: true,
        verify: "https://example.com/verify#sample",
      };
      const pdf = await PDFDocument.load(await makePDF(short, defaults, info));
      expect(pdf.getPageCount()).toBe(1);
      expect(pdf.getTitle()).toContain("AW-Q");
      expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28, 1);
      const long = {
        ...short,
        currency: currencies[index],
        taxBps: 725,
        title: "Café — ".repeat(30),
        items: Array.from({ length: 65 }, (_, i) =>
          i
            ? short.items[i % 4]
            : { ...short.items[0], label: "W".repeat(3490) },
        ),
      };
      const draft = await PDFDocument.load(
        await makePDF(
          long,
          { ...defaults, font: "Lato" },
          { ...info, approved: false, status: "Draft", verify: undefined },
        ),
      );
      expect(draft.getPageCount()).toBeGreaterThan(3);
    },
  );
}
test("production admin APIs require an authenticated user", async ({
  request,
  baseURL,
}) => {
  const res = await request.get("/api/admin/documents");
  expect(res.status()).toBe(403);
  expect(
    (
      await request.post("/api/admin/documents", {
        headers: { origin: baseURL! },
        data: { op: "file", id: randomUUID() },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/documents", {
        headers: { origin: "https://example.invalid" },
        data: { op: "verify", token: "invalid" },
      })
    ).status(),
  ).toBe(403);
});
