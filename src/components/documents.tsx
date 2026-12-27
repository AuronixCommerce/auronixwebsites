"use client";
import { PDFPreview } from "./pdf-preview";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Download,
  Plus,
  ArrowLeft,
  Settings2,
  FileText,
  ArrowUpRight,
  Eye,
  X,
  Search,
  Copy,
  Send,
  Archive,
  Link2,
  Check,
  RotateCw,
} from "lucide-react";
import {
  defaults,
  blank,
  types,
  amounts,
  paid,
  price,
  validate,
  state,
  type Form,
  type Config,
  type RecordDoc,
} from "@/lib/documents/model";
import { Fields, Settings, Summary } from "./document-fields";

const endpoint = "/api/admin/documents";
async function api(body?: object, signal?: AbortSignal) {
  const res = await fetch(endpoint, {
    signal,
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => ({}))).error ||
        "Unable to load Document Studio.",
    );
  return res;
}
const message = (e: unknown) =>
  e instanceof Error ? e.message : "Please try again.";
const status = (r: RecordDoc) =>
  r.draft ? "Draft" : state(r.versions.at(-1), r.form.due, r.form.type);
function Preview({ doc, f }: { doc?: RecordDoc; f: Form }) {
  const [url, set] = useState(""),
    [error, report] = useState(""),
    [wide, toggle] = useState(false),
    [busy, loading] = useState(true);
  useEffect(() => {
    const ctrl = new AbortController();
    loading(true);
    report("");
    const timer = setTimeout(async () => {
      try {
        const res = await api(
          doc && !doc.draft
            ? { op: "file", id: doc.id }
            : { op: "preview", form: f, id: doc?.id },
          ctrl.signal,
        );
        const blob = await res.blob();
        if (!ctrl.signal.aborted) set(URL.createObjectURL(blob));
      } catch (e) {
        if (!ctrl.signal.aborted) report(message(e));
      } finally {
        if (!ctrl.signal.aborted) loading(false);
      }
    }, 480);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [doc, f]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return (
    <div className={"ds-preview" + (wide ? " fullscreen" : "")}>
      <div className="ds-bar">
        <b>
          {busy
            ? "Rendering PDF…"
            : doc && !doc.draft
              ? "Issued copy"
              : "Live preview"}
        </b>
        {url && !error && !busy && (
          <a download={(doc?.reference || "Preview") + ".pdf"} href={url}>
            <Download />
            PDF
          </a>
        )}
        <button onClick={() => toggle(!wide)}>
          {wide ? (
            <>
              <X />
              Close
            </>
          ) : (
            <>
              <Eye />
              Expand
            </>
          )}
        </button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : url ? (
        <PDFPreview url={url} key={url} />
      ) : (
        <div className="ds-skeleton" />
      )}
    </div>
  );
}
export function Documents() {
  const [records, rows] = useState<RecordDoc[]>([]),
    [config, settings] = useState(defaults),
    [custom, setCustom] = useState<Config>(defaults);
  const [mode, view] = useState<"list" | "settings" | "edit">("list"),
    [form, fill] = useState<Form>(blank(defaults)),
    [doc, current] = useState<RecordDoc>();
  const [query, search] = useState(""),
    [filter, select] = useState(""),
    [type, kind] = useState(""),
    [sort, order] = useState("Updated"),
    [archive, archived] = useState(false);
  const [busy, work] = useState("Loading"),
    [error, report] = useState(""),
    [notice, say] = useState(""),
    [link, share] = useState(""),
    [ready, connect] = useState(false),
    [smtp, mail] = useState(false);
  const [dirty, mark] = useState(false),
    [payment, amount] = useState(""),
    [proof, evidence] = useState("");
  const latest = useRef(form),
    inflight = useRef(false);
  function edit(v: Form) {
    latest.current = v;
    fill(v);
    mark(true);
    report("");
    say("");
  }
  function open(v: Form, d?: RecordDoc) {
    latest.current = v;
    fill(v);
    current(d);
    mark(false);
    share("");
    say("");
    report("");
    amount("");
    evidence("");
    view("edit");
    window.scrollTo(0, 0);
  }
  function replace(d: RecordDoc) {
    rows((list) => [d, ...list.filter((x) => x.id !== d.id)]);
    current(d);
  }
  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const data = await (await api()).json();
        if (gone) return;
        settings(data.settings);
        setCustom(data.settings);
        rows(data.records);
        connect(data.publicReady);
        mail(data.smtp);
        const p = new URLSearchParams(location.search);
        if (p.get("legacy")) {
          const result = await (
            await api({
              op: "legacy",
              id: p.get("legacy"),
              kind: p.get("kind"),
            })
          ).json();
          if (!gone) open(result.form);
        } else if (p.get("new"))
          open(
            blank(
              data.settings,
              p.get("new") === "Invoice" ? "Invoice" : "Quotation",
            ),
          );
      } catch (e) {
        if (!gone) report(message(e));
      } finally {
        if (!gone) work("");
      }
    })();
    return () => {
      gone = true;
    };
  }, []);
  async function act(op: string, version?: number) {
    if (inflight.current) return;
    const prompts: Record<string, string> = {
      config: "Save these defaults for future documents? Existing issued copies will stay unchanged.",
      issue: form.sign
        ? "Issue and lock this version? Confirm you are authorized to apply the selected company signature and stamp."
        : "Issue and lock this version?",
      archive: doc?.archived
        ? "Restore this record?"
        : "Archive this record? Existing links remain active until revoked or expired.",
      revoke: "Cancel this version and revoke the customer link?",
      revise:
        "Start a new version? Issuing it will retire the existing customer link and require a new acceptance.",
      pay: "Confirm this payment was received and verified.",
      convert: "Create an invoice draft for this accepted quotation?",
      email: "Send a private document link to " + form.email + "?",
    };
    if (prompts[op] && !confirm(prompts[op])) return;
    inflight.current = true;
    work(op);
    report("");
    say("");
    try {
      if (op === "issue") validate(form);
      const res = await api({
        op,
        id: doc?.id,
        revision: doc?.revision,
        confirm: !!prompts[op],
        version,
        ...(op === "save"
          ? { form }
          : op === "config"
            ? { settings: custom }
            : op === "pay"
              ? { amount: Math.round(Number(payment) * 100), proof }
              : {}),
      });
      if (op === "file") {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(await res.blob());
        a.download =
          doc?.reference +
          "-v" +
          (version || doc?.versions.length || 1) +
          ".pdf";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        return;
      }
      const result = await res.json();
      if (result.settings) {
        settings(result.settings);
        setCustom(result.settings);
        say("Settings saved for future documents.");
      }
      const d: RecordDoc = result.doc;
      if (d) {
        replace(d);
        if (op === "save") {
          if (latest.current === form) {
            mark(false);
            say("Draft saved");
          }
        } else if (result.invoice) {
          replace(result.invoice);
          open(result.invoice.form, result.invoice);
        } else if (op === "link") share(result.link);
        else if (op === "email")
          say(
            result.sent
              ? "Accepted by the mail server."
              : "Delivery failed. Check Email delivery to retry.",
          );
        else {
          open(d.form, d);
          say(d.events.at(-1)?.action || "Updated");
        }
      }
    } catch (e) {
      report(message(e));
    } finally {
      inflight.current = false;
      work("");
    }
  }
  useEffect(() => {
    if (
      !dirty ||
      busy ||
      error ||
      mode !== "edit" ||
      !form.title.trim() ||
      !form.customer.trim()
    )
      return;
    const timer = setTimeout(() => void act("save"), 1800);
    return () => clearTimeout(timer);
    // The delay restarts on each edit, including edits made during an earlier save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, dirty, busy, error, mode, doc]);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const active = doc?.versions.at(-1),
    stage = doc ? status(doc) : "Draft";
  const found = records
    .filter(
      (r) =>
        r.archived === archive &&
        (!filter || status(r) === filter) &&
        (!type || r.form.type === type) &&
        [r.reference, r.form.customer, r.form.title, r.form.email]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Customer"
        ? a.form.customer.localeCompare(b.form.customer)
        : sort === "Amount"
          ? amounts(b.form).total - amounts(a.form).total
          : b.updatedAt - a.updatedAt,
    );
  function back() {
    if (
      (dirty || (mode === "settings" && custom !== config)) &&
      !confirm("Discard unsaved changes?")
    )
      return;
    mark(false);
    current(undefined);
    view("list");
    say("");
    report("");
    history.replaceState(null, "", "/admin/documents");
    window.scrollTo(0, 0);
  }
  const drawer = (doc && !doc.draft) || doc?.archived;
  const button = (op: string, title: string, icon?: React.ReactNode) => (
    <button disabled={!!busy} onClick={() => void act(op)}>
      {icon}
      {title}
    </button>
  );
  return (
    <div className="ds">
      <header className="ds-heading">
        <div>
          {mode === "list" ? (
            <span className="ds-kicker">
              AURONIX &nbsp; / &nbsp; OPERATIONS
            </span>
          ) : (
            <button onClick={back} disabled={!!busy}>
              <ArrowLeft />
              Documents
            </button>
          )}
          <h1>
            {mode === "list"
              ? "Document Studio"
              : mode === "settings"
                ? "Document settings"
                : doc?.reference || "New document"}
          </h1>
        </div>
        <div className="ds-bar">
          {mode === "list" ? (
            <>
              <button
                disabled={!!busy}
                onClick={() => {
                  view("settings");
                  setCustom(config);
                  report("");
                  say("");
                }}
              >
                <Settings2 />
                Settings
              </button>
              <button
                className="main"
                disabled={!!busy}
                onClick={() => open(blank(config))}
              >
                <Plus />
                New document
              </button>
            </>
          ) : mode === "settings" ? (
            <button
              className="main"
              disabled={!!busy}
              onClick={() => void act("config")}
            >
              Save settings
            </button>
          ) : (
            <>
              {doc && (
                <button
                  disabled={!!busy}
                  onClick={() =>
                    open({
                      ...form,
                      issue: blank(config).issue,
                      due: blank(config).due,
                      sign: false,
                      paymentRef: "",
                    })
                  }
                >
                  <Copy />
                  Duplicate
                </button>
              )}
              {!drawer && (
                <>
                  <button disabled={!!busy} onClick={() => void act("save")}>
                    Save draft
                  </button>
                  <button
                    disabled={!!busy || dirty || !doc}
                    className="main"
                    onClick={() => void act("issue")}
                  >
                    <Check />
                    Finalize
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </header>
      {busy === "Loading" ? (
        <div className="ds-skeleton" />
      ) : (
        <>
          {error && <p role="alert">{error}</p>}
          <div className="ds-notice" role="status">
            {busy
              ? busy === "save"
                ? "Saving…"
                : "Working…"
              : dirty
                ? "Unsaved · Autosave starts after you enter a title and customer"
                : notice}
          </div>
          {mode === "settings" ? (
            <div className="ds-split">
              <Settings c={custom} set={setCustom} />
              <aside className="ds-help">
                <h3>Publishing controls</h3>
                <p>
                  Changes apply to future PDF generation. Issued copies keep
                  their original artwork and prices.
                </p>
                <p>
                  Customer access ·{" "}
                  {ready ? "Ready" : "Server credentials needed"}
                </p>
                <p>Email · {smtp ? "Configured" : "SMTP needed"}</p>
                <button
                  className="main"
                  disabled={!!busy}
                  onClick={() => void act("config")}
                >
                  Save settings
                </button>
              </aside>
            </div>
          ) : mode === "list" ? (
            <>
              <div className="ds-stats">
                {[
                  ["All documents", records.length],
                  ["In draft", records.filter((d) => d.draft).length],
                  [
                    "Accepted",
                    records.filter((d) => status(d) === "Accepted").length,
                  ],
                  [
                    "Open invoices",
                    records.filter(
                      (d) =>
                        d.form.type === "Invoice" &&
                        ["Issued", "Viewed", "Partially Paid"].includes(
                          status(d),
                        ),
                    ).length,
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              <div className="ds-tools">
                <label>
                  <Search />
                  <input
                    aria-label="Search documents"
                    type="search"
                    placeholder="Search customers and references"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter by type"
                  value={type}
                  onChange={(e) => kind(e.target.value)}
                >
                  <option value="">All types</option>
                  {types.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by status"
                  value={filter}
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {Array.from(new Set(records.map(status))).map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <select
                  aria-label="Sort documents"
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                >
                  <option>Updated</option>
                  <option>Customer</option>
                  <option>Amount</option>
                </select>
                <button
                  aria-pressed={archive}
                  onClick={() => archived(!archive)}
                >
                  <Archive />
                  Archived
                </button>
              </div>
              {found.length ? (
                <div className="ds-list">
                  {found.map((r) => (
                    <button key={r.id} onClick={() => open(r.form, r)}>
                      <FileText />
                      <span>
                        <b>{r.form.title || "Untitled"}</b>
                        <small>
                          {r.form.customer} · {r.reference}
                        </small>
                      </span>
                      <span>{r.form.type}</span>
                      <em>{status(r)}</em>
                      <b>{price(amounts(r.form).total, r.form.currency)}</b>
                      <ArrowUpRight />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="ds-zero">
                  <FileText size={36} />
                  <h2>
                    {records.length
                      ? "No matching documents"
                      : "Create your first document"}
                  </h2>
                  <p>
                    {records.length
                      ? "Change the filters to see more records."
                      : "Choose a template, add your services and review the PDF before you issue it."}
                  </p>
                  <button onClick={() => open(blank(config))}>
                    <Plus />
                    New quotation
                  </button>
                </div>
              )}
              <p>
                Earlier records are available under{" "}
                <Link href="/admin/quotations">Quotations</Link> and{" "}
                <Link href="/admin/invoices">Invoices</Link>.
              </p>
            </>
          ) : (
            <div className="ds-split">
              <div>
                {drawer && doc ? (
                  <section className="ds-detail">
                    <em>{stage}</em>
                    <h2>{form.title}</h2>
                    <p>
                      {form.customer}
                      <br />
                      {form.email}
                    </p>
                    <Summary f={form} />
                    {form.type === "Invoice" && active && (
                      <p>
                        Received {price(paid(active), form.currency)} ·
                        Outstanding{" "}
                        {price(
                          amounts(form).total - paid(active),
                          form.currency,
                        )}
                      </p>
                    )}
                    <div className="ds-bar">
                      {button("file", "Download", <Download />)}
                      {button(
                        "archive",
                        doc.archived ? "Restore" : "Archive",
                        <Archive />,
                      )}
                    </div>
                    {!doc.archived && active && !active.revoked && (
                      <>
                        <div className="ds-bar">
                          {ready && button("link", "Share", <Link2 />)}
                          {ready &&
                            smtp &&
                            form.email &&
                            button("email", "Email link", <Send />)}
                          {!active.payments.length &&
                            !doc.invoice &&
                            form.type !== "Payment receipt" &&
                            button("revise", "New version", <RotateCw />)}
                          {stage === "Accepted" &&
                            !doc.invoice &&
                            button("convert", "Create invoice")}
                          {!active.payments.length &&
                            button("revoke", "Cancel & revoke")}
                        </div>
                        {link && (
                          <label>
                            Private link · expires{" "}
                            {new Date(active.until).toLocaleDateString()}
                            <input
                              readOnly
                              value={link}
                              onFocus={(e) => e.target.select()}
                            />
                            <button
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(link);
                                  say("Link copied");
                                } catch {
                                  report("Select and copy the link manually.");
                                }
                              }}
                            >
                              Copy link
                            </button>
                          </label>
                        )}
                        {!ready && (
                          <p>
                            Online verification and sharing require Firebase
                            server access. Download the PDF to share manually.
                          </p>
                        )}
                        {form.type === "Invoice" && stage !== "Paid" && (
                          <div>
                            <h3>Record payment</h3>
                            <label>
                              Amount received
                              <input
                                type="number"
                                min="0.01"
                                step=".01"
                                value={payment}
                                onChange={(e) => amount(e.target.value)}
                              />
                            </label>
                            <label>
                              Payment reference
                              <input
                                value={proof}
                                onChange={(e) => evidence(e.target.value)}
                              />
                            </label>
                            {button("pay", "Confirm payment")}
                          </div>
                        )}
                      </>
                    )}
                  </section>
                ) : (
                  <Fields f={form} set={edit} locked={!!doc} />
                )}
                {doc && (
                  <section className="ds-detail">
                    <h3>Version history</h3>
                    {!doc.versions.length && <p>No issued copies yet.</p>}
                    {doc.versions.map((v) => (
                      <div key={v.key}>
                        <button onClick={() => void act("file", v.n)}>
                          <Download />v{v.n} ·{" "}
                          {v.revoked ? "Cancelled" : v.status} ·{" "}
                          {new Date(v.issued).toLocaleDateString()}
                        </button>
                        {v.decision && (
                          <p>
                            {v.decision.action} by {v.decision.name} on{" "}
                            {new Date(v.decision.at).toLocaleString()}
                            <br />
                            {v.decision.note}
                          </p>
                        )}
                        {v.payments.map((p) => (
                          <p key={p.proof}>
                            {p.proof} · {price(p.amount, form.currency)} ·{" "}
                            {new Date(p.at).toLocaleDateString()}
                          </p>
                        ))}
                      </div>
                    ))}
                    <details>
                      <summary>Activity</summary>
                      {doc.events
                        .slice()
                        .reverse()
                        .map((e, i) => (
                          <p key={i}>
                            {new Date(e.at).toLocaleString()} · {e.action} · v
                            {e.version}
                          </p>
                        ))}
                    </details>
                    {doc.draft &&
                      !doc.archived &&
                      button("archive", "Archive draft")}
                    {doc.draft &&
                      active &&
                      !active.revoked &&
                      button("revoke", "Revoke prior version")}
                  </section>
                )}
              </div>
              <Preview doc={doc} f={form} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
