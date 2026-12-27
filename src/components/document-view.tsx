"use client";
import { useState, useEffect, useRef } from "react";
import { Download, ShieldCheck, ShieldAlert } from "lucide-react";
import { type Form, price, amounts, blocks } from "@/lib/documents/model";
import { Summary } from "./document-fields";
type Result = {
  company: string;
  issue: string;
  version: number;
  reference: string;
  status: string;
  valid: boolean;
  type: string;
  form?: Form;
  respondedAt?: number;
};
export function DocumentView({ verify = false }: { verify?: boolean }) {
  const token = useRef("");
  const [data, set] = useState<Result>(),
    [error, report] = useState(""),
    [busy, work] = useState(true),
    [name, who] = useState(""),
    [note, notes] = useState(""),
    [agree, confirm] = useState(false);
  async function run(op: string) {
    report("");
    work(true);
    try {
      if (!token.current)
        throw Error("Open the complete link supplied with your document.");
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          token: token.current,
          op,
          name,
          note,
          confirm: agree,
        }),
      });
      if (!res.ok) throw Error((await res.json()).error);
      if (op === "pdf") {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await res.blob());
        link.download = data?.reference + ".pdf";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      } else set(await res.json());
    } catch (e) {
      report((e as Error).message || "Please contact the sender.");
    } finally {
      work(false);
    }
  }
  useEffect(() => {
    token.current = location.hash.slice(1);
    void run(verify ? "verify" : "open");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verify]);
  const f = data?.form,
    values = f ? amounts(f) : null;
  return (
    <div className="ds customer">
      <div className="ds-heading">
        <img alt="Auronix Websites" width="186" src="/branding/logo.svg" />
        <span className="ds-kicker">
          {verify ? "DOCUMENT VERIFICATION" : "PRIVATE DOCUMENT"}
        </span>
      </div>
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">Processing…</p>}
      {data && (
        <section>
          {verify && (
            <div className="ds-bar">
              {data.valid ? <ShieldCheck /> : <ShieldAlert />}
              <h2>{data.valid ? "Verified record" : "Document inactive"}</h2>
            </div>
          )}
          <h1>{data.type}</h1>
          <p>
            {data.company} · {data.reference} · Version {data.version}
          </p>
          <p>
            Issued {data.issue} &nbsp; <em>{data.status}</em>
          </p>
          {verify && (
            <p>
              Compare the reference and version against the document. This check
              confirms the issuer’s record. It cannot detect changes made to a
              separate PDF file.
            </p>
          )}
          {f && (
            <>
              <div className="ds-heading">
                <div>
                  <h2>{f.title}</h2>
                  <p>
                    {f.customer} · {f.currency}
                    {f.due
                      ? " · " +
                        (f.type === "Invoice" ? "Due " : "Valid until ") +
                        f.due
                      : ""}
                  </p>
                </div>
                <button disabled={busy} onClick={() => void run("pdf")}>
                  <Download />
                  Download PDF
                </button>
              </div>
              {f.items.map((item, i) => (
                <div className="ds-row" key={i}>
                  <span>
                    {item.label}
                    <small>
                      {item.quantity} × {price(item.unitMinor, f.currency)}
                    </small>
                  </span>
                  <b>{price(values!.rows[i].total, f.currency)}</b>
                </div>
              ))}
              <Summary f={f} />
              {f.scope.map(
                (s, i) =>
                  s && (
                    <div key={i}>
                      <h3>{blocks[i]}</h3>
                      <p style={{ whiteSpace: "pre-wrap" }}>{s}</p>
                    </div>
                  ),
              )}
              {data.respondedAt && (
                <p>
                  Response recorded on{" "}
                  {new Date(data.respondedAt).toLocaleString()}.
                </p>
              )}
              {f.type === "Quotation" &&
                ["Viewed", "Issued"].includes(data.status) && (
                  <div className="ds-answer">
                    <h3>Respond to version {data.version}</h3>
                    <label>
                      Full name
                      <input
                        value={name}
                        maxLength={140}
                        onChange={(e) => who(e.target.value)}
                      />
                    </label>
                    <label>
                      Comments or requested changes
                      <textarea
                        rows={3}
                        maxLength={1800}
                        value={note}
                        onChange={(e) => notes(e.target.value)}
                      />
                    </label>
                    <label className="ds-check">
                      <input
                        type="checkbox"
                        checked={agree}
                        onChange={(e) => confirm(e.target.checked)}
                      />
                      I am authorized to respond. My typed name will serve as my
                      electronic signature for the option I select below.
                    </label>
                    <div className="ds-bar">
                      {["Accepted", "Changes requested", "Declined"].map(
                        (action, i) => (
                          <button
                            key={action}
                            className={i === 0 ? "main" : ""}
                            disabled={
                              !name.trim() ||
                              !agree ||
                              busy ||
                              (i === 1 && !note.trim())
                            }
                            onClick={() => {
                              if (
                                window.confirm(
                                  [
                                    "Accept this quotation?",
                                    "Send your requested changes?",
                                    "Decline this quotation?",
                                  ][i],
                                )
                              )
                                void run(action);
                            }}
                          >
                            {
                              [
                                "Accept quotation",
                                "Request changes",
                                "Decline",
                              ][i]
                            }
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                )}
            </>
          )}
        </section>
      )}
      <p>
        <a href="mailto:business@auronixcommerce.com">
          Contact Auronix Websites
        </a>
      </p>
    </div>
  );
}
