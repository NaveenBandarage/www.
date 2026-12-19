import { cue } from "./cues";
import { useRef, useState } from "react";
import sessions from "./guides.json";
import Covers, { type Plan } from "./Covers";
import Icon from "./Icon";
import DockMark from "./DockMark";
import Wordmark from "./Wordmark";
import { AnimatePresence } from "framer-motion";
import PracticeSheet from "./PracticeSheet";
import JournalPage from "./JournalPage";
import CheckIn from "./CheckIn";
import { Quote } from "./Welcome";
import { Flower, Moon, Orbit } from "./Orbit";
import {
  dayKey,
  shiftDay,
  phaseName,
  record,
  streak,
  checkInDay,
  type Journal,
} from "./journal";
import css from "./today.module.css";
import type { Preset } from "./library";

export type Collection =
  "Library" | "Favorites" | "Recents" | "Timer" | "Voice guide";
interface TodayProps {
  date: Date;
  soundscape: Preset;
  liked: boolean;
  toggle: () => void;
  showQuote: (card: HTMLElement) => void;
  room: (card?: HTMLElement) => void;
  open: (name: Collection, card?: HTMLElement) => void;
  start: (minutes: number, card?: HTMLElement) => void;
  breathe: (card?: HTMLElement) => void;
  guided: (session: (typeof sessions)[number], card: HTMLElement) => void;
  journal: Journal;
  setJournal: (journal: Journal) => void;
}
const shortDate = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
const dateNumber = (d: Date) =>
  d.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });

export default function Today({
  date,
  soundscape,
  liked,
  toggle,
  showQuote,
  room,
  open,
  start,
  breathe,
  guided,
  journal,
  setJournal,
}: TodayProps) {
  const [day, select] = useState<Date | null>(null);
  const [checkIn, check] = useState<Date | null>(null);
  const feed = useRef<HTMLDivElement>(null);
  const mix = soundscape.name?.replace(/ 🪏$/u, "") || "Your mix";
  const meditation = sessions.find((s) => s.mode === "Meditate");
  const movement = sessions.find((s) => s.mode === "Move");
  const plans: Plan[] = [
    {
      mode: "Meditate",
      word: "ZEN",
      name: meditation.title,
      label: "Daily Meditation",
      minutes: meditation.duration,
      info: "Guided · Closed",
      run: (card) => guided(meditation, card),
    },
    {
      mode: "Breathe",
      word: "AIR",
      name: "Circular breath",
      label: "Breathwork",
      minutes: 2,
      info: "Visual guide",
      run: breathe,
    },
    {
      mode: "Move",
      word: "FLOW",
      name: movement.title,
      label: "Mindful movement",
      minutes: movement.duration,
      info: "Guided · Closed",
      run: (card) => guided(movement, card),
    },
    {
      mode: "Sleep",
      word: "REST",
      name: mix,
      label: "Sleep",
      minutes: 30,
      info: "Slow fade",
      run: (card) => start(30, card),
    },
    {
      mode: "Sound",
      word: "HUM",
      name: "Sound room",
      label: "Spatial sound",
      info: "Build your own mix",
      run: room,
    },
  ];
  const current = day ?? date;
  const streakCount = streak(journal, date);
  const month = dayKey(current).slice(0, 7);
  const days = Object.keys(journal)
    .filter((d) => d.startsWith(month) && journal[d].practices?.length)
    .map((d) => String(+d.slice(-2)));
  const [journalCard, setJournalCard] = useState<HTMLElement>();
  const goDay = (d: Date, card?: HTMLElement) => {
    if (!day && !checkIn) setJournalCard(card);
    cue(day ? "select" : "open");
    select(d);
    check(null);
  };
  return (
    <section className={css.today} aria-label="Today">
      <div className={css.feed} ref={feed} data-lenis-prevent="">
        <Covers
          plans={plans}
          checkIn={() => {
            cue("open");
            setJournalCard(undefined);
            check(date);
          }}
        >
          <header className={css.top}>
            <div className={css.brand}>
              <Wordmark />
            </div>
            <div>
              <nav aria-label="This week">
                {Array.from("SMTWTFS", (label, i) => {
                  const d = shiftDay(date, i - date.getDay());
                  return (
                    <button
                      key={i}
                      aria-current={i === date.getDay() ? "date" : undefined}
                      aria-label={shortDate(d)}
                      onClick={() => goDay(d)}
                    >
                      {label}
                    </button>
                  );
                })}
              </nav>
              <button
                aria-label="Practice calendar"
                className={css.icon}
                onClick={() => goDay(date)}
              >
                <Icon name="calendar" size={22} />
              </button>
            </div>
            <button className={css.ritual} onClick={() => open("Timer")}>
              <Icon name="timer" size={17} /> Set timer
            </button>
          </header>
        </Covers>
        <div className={css.content}>
          <Quote liked={liked} toggle={toggle} show={showQuote} />
          <button
            className={css.practiceLink}
            onClick={(e) => goDay(date, e.currentTarget)}
            aria-label="View your practice"
          >
            <span>
              Journal <Icon name="arrow" size={25} />
            </span>
            <span>{streakCount} day streak</span>
            <Orbit date={date} journal={days} />
            <span className={css.phase}>
              Today · {dateNumber(date).replaceAll("/", ".")} ·{" "}
              <Moon date={date} />
              {phaseName(date)}
            </span>
          </button>
          <div className={css.quick}>
            {(["Library", "Recents", "Favorites"] as const).map((name, i) => (
              <button key={name} onClick={(e) => open(name, e.currentTarget)}>
                {name}
                <Icon
                  name={i === 0 ? "library" : i === 1 ? "orbit" : "heart"}
                  size={24}
                />
              </button>
            ))}
          </div>
          <div className={css.timerCard}>
            <h2>
              Breathwork <em>&amp; meditation</em>
            </h2>
            <Flower />
            <button
              onClick={(e) => open("Timer", e.currentTarget.parentElement)}
            >
              Set timer <Icon name="arrow" size={17} />
            </button>
          </div>
        </div>
      </div>
      <nav className={css.dock} aria-label="Main">
        <button
          onClick={() => {
            cue("navigate");
            room();
          }}
          aria-label="Sound room"
        >
          <span className={css.key}>
            <DockMark name="room" />
          </span>
          <span>Room</span>
        </button>
        <button onClick={() => open("Library")} aria-label="Practice library">
          <span className={css.key}>
            <DockMark name="library" />
          </span>
          <span>Library</span>
        </button>
        <button
          aria-current="page"
          aria-label="Today"
          onClick={() =>
            feed.current.scrollTo({
              top: 0,
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            })
          }
        >
          <span className={css.key}>
            <DockMark name="today" />
          </span>
          <span>Today</span>
        </button>
        <button onClick={() => open("Timer")} aria-label="Timer">
          <span className={css.key}>
            <DockMark name="timer" />
          </span>
          <span>Timer</span>
        </button>
        <button onClick={() => goDay(date)} aria-label="Journal">
          <span className={css.key}>
            <DockMark name="journal" />
          </span>
          <span>Journal</span>
        </button>
      </nav>
      <AnimatePresence>
        {(checkIn || day) && (
          <PracticeSheet
            origin={journalCard}
            view={checkIn ? "check" : "journal"}
            label={checkIn ? "Daily check-in" : "Your practice"}
            close={() => {
              cue("close");
              if (checkIn) check(null);
              else select(null);
            }}
            back={!checkIn}
          >
            {checkIn ? (
              <CheckIn
                date={checkIn}
                today={dayKey(checkIn) === dayKey(date)}
                number={checkInDay(journal, checkIn)}
                previous={journal[dayKey(checkIn)]?.mood}
                save={(mood) => setJournal(record(checkIn, { mood }))}
                calendar={() => goDay(checkIn)}
                close={() => check(null)}
                play={(minutes, breath) => {
                  check(null);
                  select(null);
                  if (breath) breathe();
                  else start(minutes);
                }}
                mix={mix}
              />
            ) : (
              <JournalPage
                day={day}
                today={date}
                days={days}
                journal={journal}
                select={goDay}
                close={() => select(null)}
                check={() => check(day)}
                library={() => {
                  select(null);
                  open("Library");
                }}
              />
            )}
          </PracticeSheet>
        )}
      </AnimatePresence>
    </section>
  );
}
