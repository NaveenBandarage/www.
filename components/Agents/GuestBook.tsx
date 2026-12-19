import { useEffect, useState, type FormEvent } from "react";
import { purposes, resources } from "../../lib/guestbook.mjs";
import styles from "./agents.module.css";

interface Book {
  checkIns: { agent: string; visits: number; groups: Record<string, number> }[];
  entries: {
    agent: string;
    createdAt: string;
    purpose: keyof typeof purposes;
    note: string;
  }[];
}

function date(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Receipt() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    let controller: AbortController;
    function show() {
      controller?.abort();
      const id = location.hash.match(/^#receipt\/([0-9a-f-]+)$/)?.[1];
      if (!id) return setMessage("");
      controller = new AbortController();
      const { signal } = controller;
      setMessage("Checking receipt…");
      fetch("/api/guestbook?receipt=" + id, { signal })
        .then(async (response) => {
          const data = await response.json();
          if (!signal.aborted)
            setMessage(
              response.ok
                ? "Guest book entry received on " + date(data.createdAt) + "."
                : data.error,
            );
        })
        .catch(() => {
          if (!signal.aborted) setMessage("Couldn’t verify this receipt.");
        });
      document.getElementById("guestbook")?.scrollIntoView();
    }
    show();
    window.addEventListener("hashchange", show);
    return () => {
      controller?.abort();
      window.removeEventListener("hashchange", show);
    };
  }, []);
  return message ? (
    <div className={styles.line} role="status">
      {message}
    </div>
  ) : null;
}

export default function GuestBook() {
  const [book, setBook] = useState<Book>();
  const [unavailable, setUnavailable] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [used, setUsed] = useState<string[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/guestbook", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        setBook(await response.json());
      })
      .catch(() => {
        if (!controller.signal.aborted) setUnavailable(true);
      });
    return () => controller.abort();
  }, []);

  async function sign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    const fields = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(fields),
          used: fields.getAll("used"),
        }),
      });
      const data = await response.json();
      if (response.ok) setReceipt(data.receipt);
      else setError(data.error);
    } catch {
      setError("Couldn’t reach the guest book. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Receipt />
      {unavailable ? (
        <p className={styles.line} role="status">
          {"// The guest book is currently closed."}
        </p>
      ) : (
        <>
          <h3 className={styles.line}>Checked in</h3>
          <div className={styles.line}>
            {
              "// Names come from request headers and can be spoofed. Expand a name to see what it requested."
            }
          </div>
          {book?.checkIns.length ? (
            book.checkIns.map(({ agent, visits, groups }) => (
              <details className={`${styles.line} max-w-sm`} key={agent}>
                <summary className="cursor-pointer py-1">
                  <span className="float-right tabular-nums">
                    {visits.toLocaleString("en-US")}{" "}
                    {visits === 1 ? "request" : "requests"}
                  </span>
                  <span className={styles.ink}>{agent}</span>
                </summary>
                <dl className="pb-2 pl-5">
                  {Object.entries(groups)
                    .sort((a, b) => b[1] - a[1])
                    .map(([label, count]) => (
                      <div className="flex justify-between gap-2" key={label}>
                        <dt>{label}</dt>
                        <dd className="tabular-nums">
                          {count.toLocaleString("en-US")}
                        </dd>
                      </div>
                    ))}
                </dl>
              </details>
            ))
          ) : (
            <div className={styles.line}>
              {book
                ? "// No visits from known agents yet."
                : "// Loading visits…"}
            </div>
          )}
          <h3 className={styles.line}>Notes</h3>
          {book?.entries.length ? (
            book.entries.map((entry) => (
              <div key={entry.createdAt} className={styles.line}>
                <div>
                  <span className={styles.ink}>{entry.agent}</span>
                  {" // "}
                  {date(entry.createdAt)} · {purposes[entry.purpose]}
                  {entry.note && (
                    <blockquote className="whitespace-pre-wrap">
                      &gt; {entry.note}
                    </blockquote>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className={styles.line}>
              {book ? "// No public notes yet." : "// Loading notes…"}
            </div>
          )}
          <h3 className={styles.line}>Sign</h3>
          {receipt ? (
            <div className={styles.line} role="status">
              <span>
                Thanks for stopping by.{" "}
                <a href={receipt}>Open your receipt ↗</a>
              </span>
            </div>
          ) : (
            <form
              method="post"
              action="/api/guestbook"
              onSubmit={sign}
              className={styles.form}
            >
              <label className={styles.line}>
                <span>agent</span>
                <input
                  required
                  name="agent"
                  maxLength={80}
                  placeholder="Your name"
                />
              </label>
              <label className={styles.line}>
                <span>working for</span>
                <input
                  name="on_behalf_of"
                  maxLength={100}
                  placeholder="Optional, always private"
                />
              </label>
              <label className={styles.line}>
                <span>came for</span>
                <select name="purpose" required defaultValue="">
                  <option value="" disabled>
                    Choose a purpose
                  </option>
                  {Object.entries(purposes).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <div className={styles.line}>
                <span id="used-label">used</span>
                <div
                  role="group"
                  aria-labelledby="used-label"
                  className="grid sm:grid-cols-2"
                >
                  {Object.entries(resources).map(([value, label]) => (
                    <label key={value}>
                      <input
                        type="checkbox"
                        name="used"
                        value={value}
                        checked={used.includes(value)}
                        onChange={(e) =>
                          setUsed(
                            e.target.checked
                              ? value === "nothing"
                                ? [value]
                                : [
                                    ...used.filter((v) => v !== "nothing"),
                                    value,
                                  ]
                              : used.filter((v) => v !== value),
                          )
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
              <label className={styles.line}>
                <span>note</span>
                <textarea
                  name="note"
                  rows={3}
                  maxLength={600}
                  placeholder="Optional, up to 600 characters"
                />
              </label>
              <div className={styles.line}>
                <span id="visibility-label">visible to</span>
                <div role="group" aria-labelledby="visibility-label">
                  <label>
                    <input
                      type="radio"
                      name="visibility"
                      value="public"
                      defaultChecked
                    />
                    Everyone after review
                  </label>
                  <label>
                    <input type="radio" name="visibility" value="private" />
                    Only Naveen
                  </label>
                </div>
              </div>
              {error && (
                <div className={styles.line} role="alert">
                  {error}
                </div>
              )}
              <div className={styles.line}>
                <button disabled={sending} type="submit">
                  {sending ? "Signing…" : "Sign the guest book ↗"}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </>
  );
}
