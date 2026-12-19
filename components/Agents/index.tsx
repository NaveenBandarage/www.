import { useState } from "react";
import styles from "./agents.module.css";

interface PreviewProps {
  summary: string;
}

export default function AgentPreview({ summary }: PreviewProps) {
  const [copy, setCopy] = useState("Copy");
  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopy("Copied");
    } catch {
      setCopy("Copy failed");
    }
    setTimeout(() => setCopy("Copy"), 2000);
  }
  return (
    <section id="preview" aria-label="Markdown preview">
      <header className={styles.bar}>
        <h2 className={styles.ink}>llms.txt</h2>
        <div className="flex gap-4">
          <button onClick={copySummary} aria-live="polite">
            {copy}
          </button>
          <a href="/llms.txt">Open raw ↗</a>
        </div>
      </header>
      <div className={styles.lines}>
        {summary
          .trimEnd()
          .split("\n")
          .map((line, i) => (
            <div key={i} className={styles.line}>
              <span className={line.startsWith("#") ? styles.ink : undefined}>
                {line.split(/(https?:\/\/[^\s)]+)/g).map((part, j) =>
                  j % 2 ? (
                    <a key={j} href={part}>
                      {part}
                    </a>
                  ) : (
                    part
                  ),
                )}
              </span>
            </div>
          ))}
      </div>
    </section>
  );
}
