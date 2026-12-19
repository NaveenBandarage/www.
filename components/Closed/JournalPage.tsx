import { AnimatePresence, m } from "framer-motion";
import { useMotionStyle, glideEase } from "./motion";
import { dayKey, phaseName, shiftDay, type Journal } from "./journal";
import { Moon, Orbit } from "./Orbit";
import FluidType from "./FluidType";
import DockMark from "./DockMark";
import Icon from "./Icon";
import sheet from "./sheet.module.css";
import css from "./journal.module.css";

interface JournalProps {
  day: Date;
  today: Date;
  days: string[];
  journal: Journal;
  select: (day: Date) => void;
  close: () => void;
  check: () => void;
  library: () => void;
}

export default function JournalPage({
  day,
  today,
  days,
  journal,
  select,
  close,
  check,
  library,
}: JournalProps) {
  const { glide, reduced } = useMotionStyle();
  const entry = journal[dayKey(day)];
  const future = dayKey(day) > dayKey(today);
  const month = day.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  return (
    <div className={sheet.scroll} data-lenis-prevent="">
      <div className={css.journal}>
        <section className={css.cover}>
          <header className={sheet.header} data-handle="">
            <h2>
              <DockMark name="journal" />
              Journal
            </h2>
            <button className={sheet.pill} onClick={() => select(today)}>
              Today
            </button>
            <button aria-label="Back to Today" onClick={close}>
              <Icon name="close" />
            </button>
          </header>
          <div className={css.scene}>
            <div className={css.date} aria-live="polite">
              <span className="sr-only">{day.toDateString()}</span>
              <AnimatePresence initial={false}>
                <m.div
                  key={dayKey(day)}
                  initial={
                    reduced
                      ? false
                      : {
                          opacity: 0.45,
                          transform: glide ? "scale(0.96)" : "translateY(6%)",
                        }
                  }
                  animate={{
                    opacity: 1,
                    transform: glide ? "scale(1)" : "translateY(0%)",
                  }}
                  transition={{
                    duration: glide ? 0.22 : 0.18,
                    ease: glideEase,
                  }}
                  className={css.digits}
                  data-single={day.getDate() < 10}
                >
                  <FluidType word={day.getDate()} />
                </m.div>
              </AnimatePresence>
              <em aria-hidden="true">{month}</em>
            </div>
            <div className={css.sky}>
              <Orbit date={day} journal={days} />
              <span>
                <Moon date={day} />
                {phaseName(day)}
              </span>
            </div>
          </div>
          <nav className={css.days} aria-label="Journal days">
            {Array.from({ length: 11 }, (_, i) => {
              const d = shiftDay(day, i - 5);
              const key = dayKey(d);
              const logged = journal[key];
              return (
                <m.button
                  key={key}
                  layout={reduced ? false : "position"}
                  transition={
                    glide
                      ? { duration: 0.25, ease: glideEase }
                      : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
                  }
                  aria-label={d.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                  aria-pressed={i === 5}
                  aria-current={key === dayKey(today) ? "date" : undefined}
                  data-logged={!!(logged?.mood || logged?.practices?.length)}
                  onClick={() => select(d)}
                >
                  <span>
                    {d.toLocaleDateString("en-US", { weekday: "short" })}
                  </span>
                  {d.getDate()}
                </m.button>
              );
            })}
          </nav>
        </section>
        <div className={css.entries}>
          <button className={sheet.action} onClick={check} disabled={future}>
            <span>
              <DockMark name="flower" />
              {entry?.mood || "Check-in"}
            </span>
            {future ? <small>Upcoming</small> : <Icon name="arrow" size={24} />}
          </button>
          <section>
            <h3>
              Practices <span>{entry?.practices?.length || 0}</span>
            </h3>
            <button aria-label="Practice" onClick={library}>
              <Icon name="plus" size={22} />
            </button>
          </section>
          {entry?.practices?.map((name, i) => (
            <p key={i}>
              <DockMark name="room" />
              {name}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
