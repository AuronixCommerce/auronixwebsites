"use client";
import { useRef, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  GripVertical,
  Plus,
  Trash2,
  PenLine,
} from "lucide-react";
import {
  templates,
  types,
  blocks,
  currencies,
  amounts,
  price,
  type Config,
  type Form,
} from "@/lib/documents/model";

export function Decimal({
  title,
  value,
  set,
}: {
  title: string;
  value: number;
  set: (n: number) => void;
}) {
  const [raw, write] = useState<string | null>(null);
  return (
    <label>
      {title}
      <input
        type="number"
        step=".01"
        min="0"
        value={raw ?? (value / 100).toFixed(2)}
        onBlur={() => write(null)}
        onChange={(e) => {
          const s = e.target.value;
          if (/^\d*(\.\d{0,2})?$/.test(s)) {
            write(s);
            set(Math.round(+s * 100));
          }
        }}
      />
    </label>
  );
}
export function Summary({ f }: { f: Form }) {
  try {
    const a = amounts(f);
    const receipt = f.type === "Payment receipt",
      credit = f.type === "Credit note";
    return (
      <div className="ds-sum">
        {Object.entries({
          Subtotal: a.subtotal,
          Discount: -a.discount,
          Tax: a.tax,
          "Grand total": a.total,
          ...(receipt || credit
            ? { [receipt ? "Received" : "Credit issued"]: a.total }
            : {
                "Advance required": f.advance,
                "Remaining balance": a.remaining,
              }),
        }).map(([name, n]) => (
          <div key={name}>
            <span>{name}</span>
            <b>{price(n, f.currency)}</b>
          </div>
        ))}
      </div>
    );
  } catch (e) {
    return <p role="alert">{(e as Error).message}</p>;
  }
}
export function Fields({
  f,
  set,
  locked,
}: {
  f: Form;
  set: (v: Form) => void;
  locked: boolean;
}) {
  const drag = useRef(-1);
  const patch = (change: Partial<Form>) => set({ ...f, ...change });
  const items = f.items;
  function shift(i: number, j: number) {
    if (i < 0 || j < 0 || j >= items.length) return;
    const copy = items.slice();
    copy.splice(j, 0, ...copy.splice(i, 1));
    patch({ items: copy });
  }
  const input = (
    key: keyof Form,
    title: string,
    type = "text",
    wide = false,
  ) => (
    <label className={wide ? "wide" : ""}>
      {title}
      <input
        type={type}
        value={String(f[key])}
        onChange={(e) => patch({ [key]: e.target.value })}
      />
    </label>
  );
  return (
    <div className="ds-fields">
      <section>
        <h3>01 &nbsp; Document</h3>
        <div className="ds-grid">
          <label>
            Document type
            <select
              disabled={locked}
              value={f.type}
              onChange={(e) => patch({ type: e.target.value as Form["type"] })}
            >
              {types.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Currency
            <select
              value={f.currency}
              onChange={(e) =>
                patch({ currency: e.target.value as Form["currency"] })
              }
            >
              {currencies.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {input("title", "Document title", "text", true)}
          {input("issue", "Issue date", "date")}
          {input(
            "due",
            f.type === "Invoice" ? "Due date" : "Valid until",
            "date",
          )}
          {input("project", "Project reference")}
          {input("prepared", "Prepared by")}
          {f.type === "Payment receipt" &&
            input("paymentRef", "Verified payment reference", "text", true)}
        </div>
        <div className="ds-templates" aria-label="PDF template">
          {templates.map((t, i) => (
            <button
              type="button"
              aria-pressed={t === f.template}
              key={t}
              onClick={() => patch({ template: t })}
            >
              <i className={"sample t" + i} />
              {t}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>02 &nbsp; Prepared for</h3>
        <div className="ds-grid">
          {input("customer", "Customer or business", "text", true)}
          {input("email", "Email", "email")}
          {input("phone", "Phone", "tel")}
          <label className="wide">
            Billing address
            <textarea
              rows={2}
              value={f.billing}
              onChange={(e) => patch({ billing: e.target.value })}
            />
          </label>
        </div>
      </section>
      <section>
        <h3>03 &nbsp; Services and pricing</h3>
        {items.map((item, i) => {
          const edit = (data: Partial<Form["items"][0]>) =>
            patch({
              items: items.map((v, j) => (i === j ? { ...v, ...data } : v)),
            });
          return (
            <div
              key={i}
              className="ds-item"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                shift(drag.current, i);
                drag.current = -1;
              }}
            >
              <div className="ds-bar">
                <span
                  draggable
                  onDragStart={(e) => {
                    drag.current = i;
                    e.dataTransfer.setData("text/plain", String(i));
                  }}
                  onDragEnd={() => (drag.current = -1)}
                >
                  <GripVertical size={17} /> Item {i + 1}
                </span>
                <button
                  aria-label="Move up"
                  disabled={i === 0}
                  onClick={() => shift(i, i - 1)}
                >
                  <ArrowUp />
                </button>
                <button
                  aria-label="Move down"
                  disabled={i === items.length - 1}
                  onClick={() => shift(i, i + 1)}
                >
                  <ArrowDown />
                </button>
                <button
                  aria-label="Delete line"
                  disabled={items.length === 1}
                  onClick={() =>
                    patch({ items: items.filter((_, j) => j !== i) })
                  }
                >
                  <Trash2 />
                </button>
              </div>
              <label>
                Description
                <textarea
                  rows={2}
                  maxLength={4000}
                  value={item.label}
                  onChange={(e) => edit({ label: e.target.value })}
                />
              </label>
              <div className="ds-grid">
                <label>
                  Quantity
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={item.quantity || ""}
                    onChange={(e) => edit({ quantity: +e.target.value })}
                  />
                </label>
                <Decimal
                  title="Unit price"
                  value={item.unitMinor}
                  set={(unitMinor) => edit({ unitMinor })}
                />
              </div>
            </div>
          );
        })}
        <button
          onClick={() =>
            patch({
              items: [...items, { label: "", quantity: 1, unitMinor: 0 }],
            })
          }
        >
          <Plus /> Add line
        </button>
        <div className="ds-grid spaced">
          <label>
            Discount type
            <select
              value={Number(f.percentage)}
              onChange={(e) =>
                patch({ discount: 0, percentage: !!+e.target.value })
              }
            >
              <option value="0">Fixed amount</option>
              <option value="1">Percentage</option>
            </select>
          </label>
          <Decimal
            title={f.percentage ? "Discount (%)" : "Discount amount"}
            value={f.discount}
            set={(discount) => patch({ discount })}
          />
          <Decimal
            title="Tax rate (%)"
            value={f.taxBps}
            set={(taxBps) => patch({ taxBps })}
          />
          {!["Payment receipt", "Credit note"].includes(f.type) && (
            <Decimal
              title="Advance required"
              value={f.advance}
              set={(advance) => patch({ advance })}
            />
          )}
        </div>
        <Summary f={f} />
      </section>
      <section>
        <h3>04 &nbsp; Scope and terms</h3>
        <p>
          Leave unused sections blank. Start a line with a dash for a bullet.
        </p>
        {blocks.map((s, i) => (
          <details key={s}>
            <summary>
              {s}
              {f.scope[i] ? " · Included" : ""}
            </summary>
            <textarea
              aria-label={s}
              value={f.scope[i]}
              maxLength={10000}
              rows={5}
              onChange={(e) =>
                patch({
                  scope: f.scope.map((v, k) => (k === i ? e.target.value : v)),
                })
              }
            />
          </details>
        ))}
      </section>
      <section>
        <h3>05 &nbsp; Authorization</h3>
        <label className="ds-check">
          <input
            type="checkbox"
            checked={f.sign}
            onChange={(e) => patch({ sign: e.target.checked })}
          />
          Apply authorized sign-off and stamp when issued
        </label>
        <p>
          Drafts always remain unsigned. Without an uploaded signature, this
          uses the decorative Auronix wordmark.
        </p>
      </section>
    </div>
  );
}

async function raster(file: File) {
  if (
    !["image/png", "image/svg+xml"].includes(file.type) ||
    file.size > 1500000
  )
    throw Error("Choose a PNG or SVG under 1.5 MB.");
  if (
    file.type === "image/svg+xml" &&
    /<(?:script|foreignObject|image|use|style|!DOCTYPE)|(?:href|on\w+)\s*=|url\s*\(/i.test(
      await file.text(),
    )
  )
    throw Error("Use a self-contained SVG with simple shapes or a PNG.");
  const source = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    const scale = Math.min(
      1200 / img.width,
      640 / img.height,
      file.type === "image/png" ? 1 : 5,
    );
    const canvas = document.createElement("canvas");
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL();
    if (data.length > 220000)
      throw Error("Use a smaller image with a simple transparent background.");
    return data;
  } finally {
    URL.revokeObjectURL(source);
  }
}
export function Settings({ c, set }: { c: Config; set: (v: Config) => void }) {
  const pad = useRef<HTMLCanvasElement>(null),
    drawing = useRef(false);
  const [err, report] = useState("");
  const patch = (v: Partial<Config>) => set({ ...c, ...v });
  const input = (k: keyof Config, label: string, type = "text") => (
    <label>
      {label}
      <input
        type={type}
        value={String(c[k])}
        onChange={(e) =>
          patch({ [k]: type === "number" ? +e.target.value : e.target.value })
        }
      />
    </label>
  );
  const area = (k: keyof Config, label: string) => (
    <label className="wide">
      {label}
      <textarea
        rows={3}
        value={String(c[k])}
        onChange={(e) => patch({ [k]: e.target.value })}
      />
    </label>
  );
  const select = (k: keyof Config, label: string, list: readonly string[]) => (
    <label>
      {label}
      <select
        value={String(c[k])}
        onChange={(e) => patch({ [k]: e.target.value })}
      >
        {list.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  function upload(
    k: "signature" | "stamp" | "logo" | "whiteLogo",
    title: string,
  ) {
    const src =
      c[k] ||
      (k === "logo"
        ? "/branding/logo.svg"
        : k === "whiteLogo"
          ? "/branding/logo-white.svg"
          : "");
    return (
      <div className="ds-upload">
        <label>
          {title}
          <input
            type="file"
            accept="image/png,image/svg+xml"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file)
                try {
                  report("");
                  patch({ [k]: await raster(file) });
                } catch (e) {
                  report((e as Error).message);
                }
            }}
          />
        </label>
        {src && (
          <div
            style={{
              background: k === "whiteLogo" ? "#10151F" : "white",
              padding: 12,
            }}
          >
            <img
              alt={title + " preview"}
              src={src}
              style={{
                maxHeight: 70,
                width: k === "signature" ? c.size * 1.4 : "auto",
                marginLeft: k === "signature" ? c.offset : 0,
                maxWidth: "100%",
                objectFit: "contain",
              }}
            />
          </div>
        )}
        {c[k] && (
          <button onClick={() => patch({ [k]: "" })}>
            Remove {title.toLowerCase()}
          </button>
        )}
      </div>
    );
  }
  function draw(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const el = e.currentTarget,
      box = el.getBoundingClientRect(),
      ctx = el.getContext("2d")!;
    const x = ((e.clientX - box.left) * el.width) / box.width,
      y = ((e.clientY - box.top) * el.height) / box.height;
    ctx.strokeStyle = "#142d77";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    if (e.type === "pointerdown") {
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  return (
    <div className="ds-fields">
      {err && <p role="alert">{err}</p>}
      <section>
        <h3>Company identity</h3>
        <div className="ds-grid">
          {input("brand", "Brand")}
          {input("legal", "Legal entity")}
          {input("tagline", "Tagline")}
          {input("email", "Business email", "email")}
          {input("website", "Website")}
          {input("parent", "Parent company website")}
          {area("address", "Registered address")}
          {area("footer", "Footer note")}
          {input("accent", "Brand color", "color")}
          {input("ink", "Text color", "color")}
          {select("font", "Typeface", ["Manrope", "Lato"])}
          {select("template", "Default template", templates)}
        </div>
        {upload("logo", "Company logo")}
        {upload("whiteLogo", "Dark header logo")}
      </section>
      <section>
        <h3>Signature Settings</h3>
        <p>
          Use only artwork you are authorized to apply. Uploaded signatures are
          included only on explicitly approved versions.
        </p>
        <div className="ds-grid">
          {input("representative", "Representative name")}
          {input("designation", "Designation")}
        </div>
        {upload("signature", "Signature")}
        <label>
          Draw signature
          <canvas
            aria-label="Signature canvas"
            ref={pad}
            width={720}
            height={200}
            onPointerDown={(e) => {
              drawing.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              draw(e);
            }}
            onPointerMove={draw}
            onPointerUp={(e) => {
              drawing.current = false;
              patch({ signature: e.currentTarget.toDataURL() });
            }}
            onPointerCancel={() => (drawing.current = false)}
          />
        </label>
        <button
          onClick={() => {
            pad.current?.getContext("2d")?.clearRect(0, 0, 720, 200);
            patch({ signature: "" });
          }}
        >
          <PenLine />
          Clear signature
        </button>
        <div className="ds-grid">
          <label>
            Width
            <input
              type="range"
              min={45}
              max={140}
              value={c.size}
              onChange={(e) => patch({ size: +e.target.value })}
            />
          </label>
          <label>
            Horizontal position
            <input
              type="range"
              min={0}
              max={65}
              value={c.offset}
              onChange={(e) => patch({ offset: +e.target.value })}
            />
          </label>
        </div>
        {upload("stamp", "Company stamp")}
      </section>
      <section>
        <h3>Document defaults</h3>
        <div className="ds-grid">
          {input("format", "Numbering format")}
          {input("days", "Validity in days", "number")}
          {select("currency", "Currency", currencies)}
          <Decimal
            title="Default tax (%)"
            value={c.taxBps}
            set={(taxBps) => patch({ taxBps })}
          />
          {area("terms", "Payment terms")}
          {area("revisions", "Revision allowances")}
        </div>
        <p>
          Use {"{type}"} and {"{year}"} as needed. Keep {"{id}"} for unique
          references.
        </p>
      </section>
      <section>
        <h3>Delivery email</h3>
        {input("subject", "Subject")}
        {area("body", "Message")}
        <p>
          Available fields are {"{brand}, {customer}, {type}, {reference}"}.
        </p>
      </section>
    </div>
  );
}
