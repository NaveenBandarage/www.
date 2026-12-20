import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import useReducedMotion from "../../lib/useReducedMotion";
import { groupByDay, seenWeek, type SeenEntry } from "../../lib/seen";
import SiteImage from "../SiteImage";
import NowPlaying from "../NowPlaying";
import styles from "./seen.module.css";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const fullDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const kindLabel = {
  film: "Film",
  book: "Book",
  article: "Article",
  manga: "Manga",
};

function shortDate(date: string) {
  return `${Number(date.slice(-2))} ${months[Number(date.slice(5, 7)) - 1]}`;
}

function filterEntries(entries: SeenEntry[], filter: string) {
  return entries.filter(
    (entry) =>
      filter === "Everything" ||
      (filter === "Watched" ? entry.kind === "film" : entry.kind !== "film"),
  );
}

interface SeenProps {
  entries: SeenEntry[];
  date: string;
  today: string;
  onDateChange: (date: string) => void;
  feedUnavailable?: boolean;
}

type Panel = "about" | "archive" | { day: string; entry: SeenEntry };

export default function Seen({
  entries,
  date,
  today,
  onDateChange,
  feedUnavailable,
}: SeenProps) {
  const reduce = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    try {
      setDark(localStorage.getItem("seen-theme") === "dark");
    } catch {
      // Storage can be unavailable in private browsing.
    }
  }, []);

  function togglePaper() {
    setDark(!dark);
    try {
      localStorage.setItem("seen-theme", dark ? "light" : "dark");
    } catch {
      // Retain the choice for this visit.
    }
  }

  const [filter, setFilter] = useState("Everything");
  const year = Number(date.slice(0, 4));
  const [archiveYear, setArchiveYear] = useState(year);
  const month = months[Number(date.slice(5, 7)) - 1];
  const week = seenWeek(date);
  const current = week.days.includes(today);
  const days = groupByDay(filterEntries(entries, filter));
  const covers = entries.filter((entry) => entry.cover).slice(0, 2);

  useEffect(() => {
    if (panel && dialog.current) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
    }
  }, [panel]);

  function openArchive() {
    setArchiveYear(year);
    setPanel("archive");
  }

  function goTo(value: string) {
    dialog.current?.close();
    onDateChange(value);
    window.scrollTo(0, 0);
  }

  return (
    <main
      className={styles.page}
      data-dark={dark || undefined}
      data-link-preview="off"
    >
      <div className={styles.planner}>
        <header className={styles.header}>
          <h1 aria-live="polite" aria-atomic="true">
            <span className="sr-only">Things I’ve seen · </span>
            <button
              type="button"
              onClick={openArchive}
              aria-haspopup="dialog"
              title="Browse months and years"
            >
              {month} {year}{" "}
              <span className={styles.weekNumber}>W{week.number}</span>
            </button>
          </h1>
          <nav aria-label="Week navigation">
            <Link
              className={styles.profile}
              href="/"
              aria-label="Naveen Bandarage’s homepage"
              title="Naveen Bandarage"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="7" r="4" />
                <path d="M4 21a8 7 0 0 1 16 0" />
              </svg>
            </Link>
            <button
              type="button"
              aria-label="Previous week"
              disabled={week.days[0] <= "2000-01-01"}
              onClick={() =>
                goTo(
                  week.previous < "2000-01-01" ? "2000-01-01" : week.previous,
                )
              }
            >
              <Chevron direction="left" />
            </button>
            <button
              type="button"
              aria-label="Next week"
              disabled={week.days[6] >= "2100-12-31"}
              onClick={() =>
                goTo(week.next > "2100-12-31" ? "2100-12-31" : week.next)
              }
            >
              <Chevron direction="right" />
            </button>
          </nav>
        </header>
        {feedUnavailable && (
          <p role="status" className={styles.notice}>
            Reading updates are temporarily unavailable. Films and books are
            still here.
          </p>
        )}
        {year === 2024 && (
          <p className={styles.notice}>
            My tracking from 2024 onwards is a little patchy because I lost some
            of my data.
          </p>
        )}
        <div>
          {week.days.map((day, index) => {
            const items = days.get(day) ?? [];
            return (
              <section className={styles.day} key={day}>
                <h2>
                  <time
                    dateTime={day}
                    aria-current={day === today ? "date" : undefined}
                  >
                    {shortDate(day)}
                  </time>
                  <span>{weekdays[index]}</span>
                </h2>
                {items.length === 0 ? (
                  <div className={styles.blank} aria-hidden="true" />
                ) : (
                  items.map((entry) => (
                    <button
                      key={entry.id}
                      className={styles.row}
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => setPanel({ day, entry })}
                    >
                      <span className={styles.thumbnail} aria-hidden="true">
                        <Cover entry={entry} small />
                      </span>
                      <span>{entry.title}</span>
                      <span className="sr-only">{kindLabel[entry.kind]}</span>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="9.5" />
                        <path d="M8.7 15.3 15.3 8.7m-6.1 0h6.1v6.1" />
                      </svg>
                    </button>
                  ))
                )}
              </section>
            );
          })}
        </div>
      </div>
      <div className={styles.dock}>
        <div className={styles.tools}>
          <button
            type="button"
            className={styles.archiveButton}
            aria-haspopup="dialog"
            onClick={openArchive}
            aria-label="Seen archive"
          >
            <span className={styles.stack} aria-hidden="true">
              {covers.map((entry) => (
                <span key={entry.id}>
                  <Cover entry={entry} small />
                </span>
              ))}
            </span>
            Seen
          </button>
          <Filter value={filter} onChange={setFilter} />
          <button
            className={styles.up}
            type="button"
            aria-label="Back to top"
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: reduce ? "instant" : "smooth",
              })
            }
          >
            <Chevron direction="up" />
          </button>
          <div className={styles.shortcuts}>
            {!current && (
              <button type="button" onClick={() => goTo(today)}>
                Today
              </button>
            )}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setPanel("about")}
            >
              About
            </button>
          </div>
        </div>
      </div>

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="seen-title"
        data-lenis-prevent
        onClose={() => setPanel(null)}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const box = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          )
            dialog.current?.close();
        }}
      >
        {panel && (
          <m.div
            initial={reduce ? false : { opacity: 0.85, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduce ? 0 : 0.18,
              ease: [0.215, 0.61, 0.355, 1],
            }}
          >
            <div className={styles.dialogHeading}>
              <h2 id="seen-title">
                {panel === "about"
                  ? "Things I’ve seen"
                  : panel === "archive"
                    ? "Seen archive"
                    : fullDate.format(new Date(panel.day))}
              </h2>
              <button
                type="button"
                className={styles.close}
                aria-label="Close"
                onClick={() => dialog.current?.close()}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12M6 18 18 6" />
                </svg>
              </button>
            </div>
            {panel === "about" ? (
              <div className={styles.about}>
                <p>
                  My weekly log of films, books, articles and manga. Tap the
                  month or the stack of covers to browse the archive, including
                  things I can’t date.
                </p>
                <div>
                  <Link href="/">Naveen Bandarage ↗</Link>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={dark}
                    onClick={togglePaper}
                  >
                    Dark mode
                  </button>
                </div>
                <NowPlaying />
              </div>
            ) : panel === "archive" ? (
              <Archive
                entries={entries}
                year={archiveYear}
                onYearChange={setArchiveYear}
                today={today}
                date={date}
                goTo={goTo}
                filter={filter}
                setFilter={setFilter}
              />
            ) : (
              <Entry entry={panel.entry} />
            )}
          </m.div>
        )}
      </dialog>
    </main>
  );
}

function Chevron({ direction }: { direction: "left" | "right" | "up" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={
          direction === "left"
            ? "m15 5-7 7 7 7"
            : direction === "right"
              ? "m9 5 7 7-7 7"
              : "m5 15 7-7 7 7"
        }
      />
    </svg>
  );
}

function Filter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={styles.filter}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 7h4m4 0h10M3 17h10m4 0h4" />
        <circle cx="9" cy="7" r="2" />
        <circle cx="15" cy="17" r="2" />
      </svg>
      {value}
      <select
        aria-label="Filter entries"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option>Everything</option>
        <option>Watched</option>
        <option>Read</option>
      </select>
    </label>
  );
}

interface ArchiveProps {
  entries: SeenEntry[];
  year: number;
  onYearChange: (year: number) => void;
  date: string;
  today: string;
  goTo: (date: string) => void;
  filter: string;
  setFilter: (filter: string) => void;
}

function Archive({
  entries,
  year,
  onYearChange,
  today,
  date,
  goTo,
  filter,
  setFilter,
}: ArchiveProps) {
  const items = filterEntries(entries, filter)
    .filter((entry) => (entry.year ?? 0) === year)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const years = Array.from(
    new Set([
      Number(date.slice(0, 4)),
      Number(today.slice(0, 4)) + 1,
      Number(today.slice(0, 4)),
      ...entries.map((entry) => entry.year ?? 0),
      year,
    ]),
  ).sort((a, b) => b - a);
  return (
    <>
      <div className={styles.archiveTools}>
        <select
          aria-label="Archive year"
          value={year}
          onChange={(event) => onYearChange(Number(event.target.value))}
        >
          {years.map((value) => (
            <option key={value} value={value}>
              {value || "Year unknown"}
            </option>
          ))}
        </select>
        <Filter value={filter} onChange={setFilter} />
      </div>
      {year > 0 && (
        <div className={styles.months}>
          {months.map((label, index) => {
            const month = `${year}-${String(index + 1).padStart(2, "0")}`;
            return (
              <button
                key={label}
                type="button"
                aria-current={date.startsWith(month) ? "date" : undefined}
                onClick={() => goTo(`${month}-01`)}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
      <p className={styles.count} aria-live="polite">
        {items.length} {items.length === 1 ? "entry" : "entries"}
      </p>
      <ul>
        {items.map((entry, index) => (
          <li key={entry.id}>
            {year > 0 &&
              !entry.date &&
              (index === 0 || items[index - 1].date) && (
                <p className={styles.count}>Exact dates unknown</p>
              )}
            <Entry entry={entry} goTo={goTo} />
          </li>
        ))}
      </ul>
    </>
  );
}

function Entry({
  entry,
  goTo,
}: {
  entry: SeenEntry;
  goTo?: (date: string) => void;
}) {
  const date = entry.date;
  return (
    <div className={styles.entry}>
      <div className={styles.entryCover} aria-hidden="true">
        <Cover entry={entry} />
      </div>
      <div>
        <span className={styles.kind}>
          {kindLabel[entry.kind]}
          {entry.source ? ` · ${entry.source}` : ""}
        </span>
        <h3>
          {entry.href ? (
            <a
              href={entry.href}
              rel="noreferrer"
              target={entry.href.startsWith("https:") ? "_blank" : undefined}
            >
              {entry.title} <span aria-hidden="true">↗</span>
            </a>
          ) : (
            entry.title
          )}
        </h3>
        <p>{entry.detail}</p>
      </div>
      {goTo && date && (
        <button type="button" title="View week" onClick={() => goTo(date)}>
          {shortDate(date)} ↗
        </button>
      )}
    </div>
  );
}

function Cover({
  entry,
  small = false,
}: {
  entry: SeenEntry;
  small?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return entry.cover && !failed ? (
    <SiteImage
      src={entry.cover}
      alt=""
      width={120}
      height={180}
      sizes={small ? "64px" : "100px"}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  ) : (
    <span className={`${styles.typeCover} ${styles[entry.kind]}`}>
      <span>
        {entry.kind === "article"
          ? "↗"
          : entry.kind === "manga"
            ? "読"
            : entry.kind === "book"
              ? "Aa"
              : "▶"}
      </span>
      <span>{entry.title}</span>
    </span>
  );
}
