import { readFile } from "node:fs/promises";
import { PDFDocument, rgb, type PDFFont, type PDFImage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import sharp from "sharp";
import qr from "qrcode-generator";
import { blocks, amounts, price, type Form, type Config } from "./model";

type Info = {
  reference: string;
  version: number;
  status: string;
  verify?: string;
  approved?: boolean;
};
const W = 595.28,
  H = 841.89;
const color = (hex: string) =>
  rgb(
    ...([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
      number,
      number,
      number,
    ]),
  );
const paper = "#FFFFFF",
  gray = "#52637A",
  muted = "#DFE5EE";
const date = (s: string) =>
  s
    ? new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";
const face = (font: Config["font"], weight: number) => {
  const suffix = weight === 400 ? "400Regular" : "700Bold";
  return readFile(
    process.cwd() +
      "/node_modules/@expo-google-fonts/" +
      font.toLowerCase() +
      "/" +
      suffix +
      "/" +
      font +
      "_" +
      suffix +
      ".ttf",
  );
};
const brand = (variant: string) =>
  readFile(process.cwd() + "/public/branding/" + variant + ".svg");
export async function makePDF(f: Form, c: Config, info: Info) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(f.type + " · " + info.reference);
  pdf.setAuthor(c.legal);
  const exec = f.template === "Executive",
    minimal = f.template === "Minimal",
    modern = f.template === "Modern",
    sig = f.template === "Signature",
    agency = f.template === "Agency";
  const ink = minimal ? "#151719" : c.ink,
    accent = exec ? "#986A21" : minimal ? "#333B45" : c.accent;
  const tint = exec
    ? "#F9F6EF"
    : minimal
      ? "#F6F6F6"
      : agency
        ? "#EBF5F3"
        : "#EEF3FF";
  const L = modern ? 49 : 38,
    R = W - 38,
    A = R - L,
    limit = 750;
  const embed = async (data: string, fallback: string, width = 1150) => {
    const png = await sharp(
      data ? Buffer.from(data.split(",")[1], "base64") : await brand(fallback),
      { density: data ? 72 : 300, limitInputPixels: 10000000 },
    )
      .resize({ width, height: 680, fit: "inside" })
      .png()
      .toBuffer();
    return pdf.embedPng(png);
  };
  const [regular, bold, logo, mark, sign, stamp] = await Promise.all([
    ...([400, 700].map(async (w) =>
      pdf.embedFont(await face(c.font, w), {
        subset: true,
        features: { liga: false, clig: false },
      }),
    ) as [Promise<PDFFont>, Promise<PDFFont>]),
    embed(exec ? c.whiteLogo || c.logo : c.logo, exec ? "logo-white" : "logo"),
    embed("", "mark", 220),
    info.approved && f.sign && c.signature ? embed(c.signature, "", 600) : null,
    info.approved && f.sign && c.stamp ? embed(c.stamp, "", 300) : null,
  ]);
  let page = pdf.addPage([W, H]),
    y = 0;
  const rect = (x: number, t: number, w: number, h: number, fill: string) =>
    page.drawRectangle({
      x,
      y: H - t - h,
      width: w,
      height: h,
      color: color(fill),
    });
  const line = (t: number, x = L, w = A, fill = muted, h = 0.7) =>
    rect(x, t, w, h, fill);
  const img = (p: PDFImage, x: number, t: number, w: number, h: number) => {
    const b = p.scaleToFit(w, h);
    page.drawImage(p, { x, y: H - t - (h + b.height) / 2, ...b });
  };
  const width = (s: string, size: number, b = false) =>
    (b ? bold : regular).widthOfTextAtSize(s, size);
  function txt(
    raw: string,
    x: number,
    t: number,
    size = 9,
    b = false,
    fill = ink,
    max = A,
    right = false,
  ) {
    const s = raw.replace(/[\u0000-\u001f\u007f]/g, " ").normalize("NFC");
    if (!s) return;
    size = Math.min(size, (size * max) / Math.max(1, width(s, size, b)));
    page.drawText(s, {
      font: b ? bold : regular,
      x: right ? x - width(s, size, b) : x,
      y: H - t - size,
      size,
      color: color(fill),
    });
  }
  function wrap(text: string, max: number, size: number, b = false) {
    const out: string[] = [];
    for (const p of text.normalize("NFC").split(/\r?\n/)) {
      let row = "";
      for (const word of p.trim().split(/\s+/)) {
        const next = row ? row + " " + word : word;
        if (width(next, size, b) <= max) {
          row = next;
          continue;
        }
        if (row) out.push(row);
        row = "";
        for (const letter of word) {
          if (width(row + letter, size, b) > max) {
            out.push(row);
            row = "";
          }
          row += letter;
        }
      }
      out.push(row);
    }
    return out;
  }
  function header() {
    rect(0, 0, W, 5, exec ? "#D6B270" : accent);
    if (exec) rect(0, 5, W, 96, "#111D33");
    if (modern) {
      rect(0, 5, 12, H - 5, accent);
      rect(12, 5, 8, 106, tint);
    }
    if (sig) {
      line(11, 0, W, accent, 0.7);
      line(103, L, A, accent, 1.2);
    }
    if (!minimal && !exec) {
      for (let i = 0; i < 3; i++)
        page.drawSvgPath("M0 0 L9 0 L-6 25 L-15 25 Z", {
          x: L + 259 + i * 13,
          y: H - 35,
          color: color(accent),
          opacity: 0.08 + i * 0.035,
        });
    }
    if (exec && !c.whiteLogo && c.logo) rect(L - 6, 20, 183, 42, paper);
    img(logo, L, 24, minimal ? 138 : 172, 34);
    txt(c.tagline, L, 67, 8.6, false, exec ? "#D8E2F9" : gray, 241);
    [c.legal, c.email, c.website, c.parent]
      .filter(Boolean)
      .forEach((s, i) =>
        txt(
          s,
          R,
          21 + i * 13,
          i ? 8.4 : 9.6,
          i === 0,
          exec ? paper : i ? gray : ink,
          210,
          true,
        ),
      );
    line(99, L, A, exec ? "#D6B270" : muted);
    y = 112;
    const title = f.type.toUpperCase();
    if (agency) {
      rect(L, y, A, 45, ink);
      rect(L, y, 5, 45, "#63C7B2");
      txt(title, L + 14, y + 8, 20, true, paper, A * 0.59);
      txt(info.reference, R - 12, y + 14, 10, true, paper, A * 0.34, true);
      y += 55;
    } else if (modern) {
      rect(L, y, A * 0.6, 36, accent);
      txt(title, L + 12, y + 5, 18, true, paper, A * 0.55);
      txt(info.reference, R, y + 10, 10, true, ink, A * 0.38, true);
      y += 46;
    } else if (sig) {
      const size = Math.min(20, 300 / width(title, 1, true));
      txt(title, (W - width(title, size, true)) / 2, y, size, true, ink);
      y += 24;
      txt(
        info.reference,
        (W - width(info.reference, 9, true)) / 2,
        y,
        9,
        true,
        accent,
      );
      y += 16;
    } else {
      txt(title, L, y, minimal ? 18 : 22, true, exec ? ink : accent, A * 0.6);
      txt(
        info.reference,
        R,
        y + 7,
        10,
        true,
        exec ? accent : ink,
        A * 0.38,
        true,
      );
      y += 36;
    }
    if (pdf.getPageCount() > 1) {
      txt(
        "V" +
          info.version +
          "   /   " +
          info.status +
          "   /   " +
          date(f.issue),
        L,
        y,
        8,
        true,
        gray,
      );
      txt(f.customer, R, y, 8, false, gray, A / 2, true);
      y += 22;
    }
  }
  function need(height: number) {
    if (y + height <= limit) return false;
    page = pdf.addPage([W, H]);
    header();
    return true;
  }
  header();
  for (const s of wrap(
    f.title.replace(/\s+/g, " ") || "Untitled project",
    A,
    14,
    true,
  )) {
    txt(s, L, y, 14, true);
    y += 19;
  }
  y += 9;
  const meta = [
    ["Document", info.reference],
    ["Issue date", date(f.issue)],
    [f.type === "Invoice" ? "Due date" : "Valid until", date(f.due)],
    ["Currency", f.currency],
    ["Project", f.project],
    ["Status", info.status + "  ·  v" + info.version],
    ["Prepared by", f.prepared],
    ["Payment ref.", f.paymentRef],
  ].filter((a) => a[1]);
  const left = (s: string, size: number, b = false) =>
    s
      ? wrap(
          s
            .split(/\r?\n/)
            .slice(0, 6)
            .concat(s.split(/\r?\n/).slice(6).join(" "))
            .join("\n")
            .trim(),
          A * 0.5 - 16,
          size,
          b,
        ).map((t) => ({ t, size, b }))
      : [];
  const contact = [
    ...left(f.customer || "Customer", 12, true),
    ...left(f.email, 8.8),
    ...left(f.phone, 8.8),
    ...left(f.billing, 8.8),
  ];
  const details = meta.flatMap(([k, v]) =>
    wrap(v.replace(/\s+/g, " "), A * 0.46 - 90, 8.6, true).map((s, i) => [
      i ? "" : k,
      s,
    ]),
  );
  const h = Math.max(
    35 + contact.reduce((a, b) => a + b.size + 4, 0),
    details.length * 13 + 19,
  );
  need(h + 8);
  if (!minimal && !sig) rect(L, y, A, h, exec ? "#F6F7FA" : tint);
  if (minimal || sig) {
    line(y);
    line(y + h);
  }
  if (agency || modern) rect(L, y, 3, h, accent);
  const x = L + 12;
  txt("PREPARED FOR", x, y + 11, 7.5, true, accent);
  let t = y + 25;
  for (const a of contact) {
    txt(a.t, x, t, a.size, a.b, a.b ? ink : gray);
    t += a.size + 4;
  }
  rect(L + A * 0.52, y + 10, 0.7, h - 20, muted);
  details.forEach(([k, v], i) => {
    txt(k, L + A * 0.54, y + 9 + i * 13, 8.3, false, gray, 75);
    txt(v, R - 12, y + 9 + i * 13, 8.6, true, ink, A * 0.46 - 90, true);
  });
  y += h + 17;
  const a = amounts(f),
    fmt = (v: number) => price(v, f.currency);
  const cells = [
    ["Qty", 34],
    ["Unit price", 75],
    ...(a.discount ? [["Discount", 61]] : []),
    ...(f.taxBps ? [["Tax", 59]] : []),
    ["Amount", 81],
  ] as [string, number][];
  const span = A - 43 - cells.reduce((s, n) => s + n[1], 0);
  function numeric(labels: string[], t: number, head = false) {
    let pos = R - 9;
    for (let i = cells.length - 1; i >= 0; i--) {
      txt(
        labels[i],
        pos,
        t,
        head ? 8.1 : 8.8,
        head || i === cells.length - 1,
        head && !minimal ? paper : ink,
        cells[i][1] - 6,
        true,
      );
      pos -= cells[i][1];
    }
  }
  function table() {
    if (minimal) {
      line(y, L, A, ink);
      line(y + 24, L, A, ink);
    } else rect(L, y, A, 24, exec || sig ? ink : accent);
    const col = minimal ? ink : paper;
    txt("#", L + 9, y + 6, 8, true, col);
    txt(
      agency ? "Deliverable" : "Service / description",
      L + 34,
      y + 6,
      8.3,
      true,
      col,
      span,
    );
    numeric(
      cells.map((i) => String(i[0])),
      y + 6,
      true,
    );
    y += 24;
  }
  need(53);
  table();
  f.items.forEach((item, i) => {
    const lines = wrap(item.label || "Item", span, 9.1);
    let offset = 0;
    while (offset < lines.length) {
      if (need(Math.min(lines.length - offset, 3) * 12 + 13)) table();
      const n = Math.min(
        lines.length - offset,
        Math.floor((limit - y - 12) / 12),
      );
      const height = n * 12 + 12;
      if (i % 2 && !minimal) rect(L, y, A, height, "#F7F9FC");
      txt(
        offset ? "…" : String(i + 1).padStart(2, "0"),
        L + 9,
        y + 6,
        8.1,
        true,
        gray,
        21,
      );
      lines
        .slice(offset, offset + n)
        .forEach((s, j) =>
          txt(s, L + 34, y + 6 + 12 * j, 9.1, false, ink, span),
        );
      if (!offset) {
        const r = a.rows[i];
        numeric(
          [
            String(item.quantity),
            fmt(item.unitMinor),
            ...(a.discount ? [fmt(r.discount)] : []),
            ...(f.taxBps ? [fmt(r.tax)] : []),
            fmt(r.total),
          ],
          y + 6,
        );
      }
      y += height;
      line(y);
      offset += n;
    }
  });
  y += 13;
  need(121);
  const sw = minimal ? 224 : 240,
    sx = R - sw;
  if (!minimal) rect(sx, y, sw, 114, tint);
  else line(y, sx, sw, ink);
  const pairs = [
    ["Subtotal", fmt(a.subtotal)],
    [
      "Discount" + (f.percentage ? " (" + f.discount / 100 + "%)" : ""),
      "−" + fmt(a.discount),
    ],
    ["Tax (" + f.taxBps / 100 + "%)", fmt(a.tax)],
    ["Grand total", fmt(a.total)],
    ["Advance required", fmt(f.advance)],
    ["Remaining balance", fmt(a.remaining)],
  ];
  if (f.type === "Payment receipt") {
    pairs[4] = ["Received", fmt(a.total)];
    pairs[5] = ["Remaining balance", fmt(0)];
  }
  if (f.type === "Credit note") {
    pairs[4] = ["Credit issued", fmt(a.total)];
    pairs[5] = ["Amount payable", fmt(0)];
  }
  pairs.forEach(([k, v], i) => {
    const high = i === 3,
      top = y + [6, 20, 34, 53, 81, 96][i],
      col = high && !minimal ? paper : ink;
    if (high)
      rect(sx, y + 49, sw, 28, minimal ? "#EEEEEE" : exec ? ink : accent);
    txt(
      k,
      sx + 10,
      top + (high ? 2 : 0),
      high ? 10 : 8.4,
      high || i === 5,
      col,
      101,
    );
    txt(v, R - 10, top, high ? 13 : 9.1, true, col, sw - 119, true);
  });
  if (agency || modern) {
    txt(
      agency ? "PROJECT INVESTMENT" : "TOTAL IN " + f.currency,
      L,
      y + 12,
      8,
      true,
      accent,
    );
    txt(fmt(a.total), L, y + 27, 24, true, ink, A - sw - 15);
    txt(
      [
        f.currency,
        date(f.due) &&
          (f.type === "Invoice" ? "Due " : "Valid through ") + date(f.due),
      ]
        .filter(Boolean)
        .join("   /   "),
      L,
      y + 63,
      8.7,
      false,
      gray,
      A - sw - 15,
    );
  }
  y += 125;
  let section = 0;
  f.scope.forEach((raw, i) => {
    if (!raw.trim()) return;
    section++;
    const aside = agency || minimal,
      ox = aside ? L + 153 : L;
    const head = () => {
      if (agency) txt(String(section).padStart(2, "0"), L, y, 8, true, accent);
      txt(
        blocks[i],
        L + (agency ? 20 : 0),
        y,
        10,
        true,
        accent,
        aside ? 128 : A,
      );
      if (!aside) y += 17;
    };
    need(44);
    line(y);
    y += 8;
    head();
    for (const p of raw.split("\n")) {
      const bullet = /^\s*[-*•]\s+/.test(p);
      const rows = wrap(
        bullet ? p.replace(/^\s*[-*•]\s+/, "") : p,
        R - ox - (bullet ? 12 : 0),
        9.4,
      );
      for (const [idx, s] of rows.entries()) {
        if (need(14)) head();
        if (bullet && !idx) txt("•", ox, y, 9, true, accent);
        txt(s, ox + (bullet ? 12 : 0), y, 9.4);
        y += 13;
      }
    }
    y += 10;
  });
  const sh = sig ? 102 : 96;
  need(sh + 8);
  y += 6;
  line(y, L, A, sig ? accent : muted);
  txt("ISSUED BY", L, y + 9, 7.5, true, gray);
  txt("CUSTOMER ACCEPTANCE", L + A * 0.55, y + 9, 7.5, true, gray);
  const by = y + sh - 34;
  if (!info.approved) txt("Draft — Not Authorized", L, by - 25, 11, true, gray);
  else if (f.sign) {
    if (sign) img(sign, L + c.offset, by - 40, c.size, 36);
    else
      page.drawSvgPath(
        "M1 32 Q16 7 26 4 Q29 2 25 13 L18 36 M5 24 Q21 18 32 19 M34 16 Q21 43 41 20 Q35 38 49 18 Q45 28 46 29 Q54 15 57 18 Q58 21 54 22 M65 18 C54 19 53 33 60 30 C70 26 71 15 66 18 Q65 24 75 18 L71 30 Q86 8 82 23 Q79 34 91 20 Q83 37 100 23 M94 13 L95 12 M99 18 Q104 17 107 30 M97 32 L115 17 M15 39 Q66 32 128 34",
        {
          x: L + c.offset,
          y: H - by + 42,
          scale: Math.min(0.94, c.size / 130),
          borderWidth: 1.65,
          borderColor: color(accent),
        },
      );
    if (stamp) img(stamp, L + 206, by - 40, 46, 38);
  } else txt(c.brand, L, by - 22, 10, true, ink);
  line(by, L, A * 0.45);
  line(by, L + A * 0.55, A * 0.45);
  txt(
    info.approved && f.sign
      ? [c.representative, c.designation || "Authorized Representative"]
          .filter(Boolean)
          .join(" · ")
      : c.brand,
    L,
    by + 4,
    8.6,
    true,
    ink,
    A * 0.44,
  );
  txt(c.legal, L, by + 17, 8, false, gray, A * 0.44);
  txt("Name and signature", L + A * 0.55, by + 4, 8.5, true);
  txt("Date", R - 63, by + 4, 8.5, true);
  txt(f.customer, L + A * 0.55, by + 17, 8, false, gray, A * 0.31);
  const code = info.verify ? qr(0, "M") : null;
  if (code && info.verify) {
    code.addData(info.verify);
    code.make();
  }
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    page = p;
    if (sig) rect(0, 761, W, 81, "#F3F6FB");
    line(761, L, A, accent, 1.2);
    img(mark, L, 774, 24, 18);
    txt(c.legal, L + 31, 775, 8.4, true, ink, 250);
    txt(c.address, L + 31, 788, 7.6, false, gray, 301);
    txt(c.website + "   ·   " + c.email, L + 31, 800, 7.6, false, gray, 301);
    txt(c.footer, L + 31, 812, 7, false, gray, 301);
    const right = R - (code ? 64 : 0);
    txt(info.reference, right, 776, 8, true, ink, 113, true);
    txt(
      "Page " + (i + 1) + " of " + pages.length,
      right,
      789,
      8,
      false,
      gray,
      110,
      true,
    );
    txt(
      "Version " +
        info.version +
        (code ? "   /   Verify" : "   /   " + info.status),
      right,
      802,
      7.5,
      true,
      accent,
      112,
      true,
    );
    if (code) {
      const n = code.getModuleCount(),
        s = 48 / n;
      rect(R - 55, 767, 60, 60, paper);
      for (let r = 0; r < n; r++)
        for (let col = 0; col < n; col++)
          if (code.isDark(r, col))
            rect(R - 49 + col * s, 773 + r * s, s + 0.04, s + 0.04, "#10151F");
    }
  });
  return Buffer.from(await pdf.save());
}
