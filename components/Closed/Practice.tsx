import { useMotionStyle } from "./motion";
import PlayerSurface from "./PlayerSurface";
import { cue, readCues, setCues } from "./cues";
import { useInteractionSounds } from "../InteractionSounds";
import { AnimatePresence, m } from "framer-motion";
import LibrarySheet from "./LibrarySheet";
import { useCallback, useEffect, useRef, useState } from "react";
import Today, { type Collection } from "./Today";
import Welcome, { Quote } from "./Welcome";
import Timer from "./Timer";
import Breath from "./Breath";
import VoiceGuide from "./VoiceGuide";
import { logPractice, readJournal } from "./journal";
import dawn from "./today.module.css";
import Overlay from "./Overlay";
import { type Preset } from "./library";
import GuidedPlayer from "./GuidedPlayer";
import Icon from "./Icon";
import css from "./practice.module.css";
import sessions from "./guides.json";
import FluidType, { type CoverWord } from "./FluidType";
import Wordmark from "./Wordmark";
import DockMark from "./DockMark";

const covers: Record<string, { word: CoverWord; label: string }> = {
  here: { word: "ZEN", label: "Guided meditation" },
  tide: { word: "AIR", label: "Guided breathwork" },
  unfold: { word: "FLOW", label: "Guided movement" },
  distance: { word: "HUM", label: "Guided listening" },
};

type Session = (typeof sessions)[number];

interface History {
  recent: string[];
  favorites: string[];
}

const storageKey = "closed.guided.v1";
const lists: Collection[] = ["Voice guide", "Recents", "Favorites", "Timer"];
function readHistory(): History {
  const empty = { recent: [], favorites: [] };
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    const valid = (ids: unknown) =>
      Array.isArray(ids)
        ? Array.from(
            new Set<string>(
              ids.filter((id) => sessions.some((s) => s.id === id)),
            ),
          )
        : [];
    return { recent: valid(value?.recent), favorites: valid(value?.favorites) };
  } catch {
    return empty;
  }
}

function adjacent(session: Session, step: number) {
  return sessions[
    (sessions.indexOf(session) + sessions.length + step) % sessions.length
  ];
}

interface PracticeProps {
  launch: boolean;
  onClose: (card?: HTMLElement) => void;
  soundscape: Preset;
  onTimer: (minutes: number, card?: HTMLElement) => void;
}

export default function Practice({
  launch,
  onClose,
  soundscape,
  onTimer,
}: PracticeProps) {
  const { style, changeStyle, reduced } = useMotionStyle();
  const [sheetOrigin, setSheetOrigin] = useState<HTMLElement>();
  const [quoteOrigin, setQuoteOrigin] = useState<HTMLElement>();
  const { enabled } = useInteractionSounds();
  const [effects, changeEffects] = useState(readCues);
  const [welcome, show] = useState<"intro" | "quote" | null>(
    launch ? "intro" : null,
  );
  const [date, setDate] = useState<Date | null>(null);
  const [liked, like] = useState(false);
  const [journal, setJournal] = useState<ReturnType<typeof readJournal>>({});
  const [breathMinutes, breathe] = useState(0);
  const [visual, guide] = useState(false);
  const [session, choose] = useState(sessions[0]);
  const [origin, start] = useState<HTMLElement>(null);
  const started = !!origin;
  const inLibrary = !!origin?.closest("dialog");
  const [shelf, freeze] = useState<Session[]>();
  const [run, restart] = useState(0);
  const [view, open] = useState<Collection | null>(null);
  const covered = !!view && !inLibrary;
  const [history, setHistory] = useState<History>({
    recent: [],
    favorites: [],
  });
  const [duration, setDuration] = useState(10);
  const logged = useRef<string>();
  // Keep a recent practice in its original slot until this list is dismissed.
  useEffect(() => {
    if (view !== "Recents") freeze(undefined);
  }, [view]);
  const dismiss = useCallback(() => show(null), []);
  useEffect(() => {
    if (launch && ["#voice", "#guides"].includes(location.hash)) {
      show(null);
      open(location.hash === "#voice" ? "Voice guide" : "Library");
    }
    setJournal(readJournal());
    setHistory(readHistory());
    const refresh = () => setDate(new Date());
    refresh();
    const clock = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    try {
      like(localStorage.getItem("closed.quote.v1") === "yes");
    } catch {
      /* Storage is optional. */
    }
    return () => {
      clearInterval(clock);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [launch]);
  function toggle() {
    cue("toggle", liked);
    like(!liked);
    try {
      localStorage.setItem("closed.quote.v1", liked ? "no" : "yes");
    } catch {
      /* Storage is optional. */
    }
  }
  function begin(minutes: number, breath = false, card?: HTMLElement) {
    setJournal(
      logPractice(breath ? "Circular breath" : soundscape.name || "Sound room"),
    );
    if (breath) {
      logged.current = undefined;
      start(null);
      open(null);
      breathe(minutes);
    } else onTimer(minutes, card);
  }
  const favorite = history.favorites.includes(session.id);
  const items =
    view === "Recents" || view === "Favorites"
      ? (view === "Recents" ? history.recent : history.favorites).map((id) =>
          sessions.find((item) => item.id === id),
        )
      : sessions;

  function save(value: History) {
    setHistory(value);
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* Keep the list for this visit when storage is unavailable. */
    }
  }
  const closePlayer = useCallback(() => {
    cue("navigate", true);
    logged.current = undefined;
    start(null);
  }, []);
  function select(item: Session, card?: HTMLElement) {
    const library = card?.closest("dialog");
    if (library) {
      // Keep the tapped tile still while playback updates Recents or Favorites.
      freeze(shelf ?? items);
      cue("navigate");
    }
    if (!card)
      cue("select", sessions.indexOf(item) < sessions.indexOf(session));
    if (started && item === session) restart((n) => n + 1);
    choose(item);
    if (card) start(card);
  }

  useEffect(() => {
    const move = (event: KeyboardEvent) => {
      if (
        !started ||
        covered ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        (!inLibrary && document.querySelector("dialog[open]"))
      )
        return;
      if (event.key === "Escape") {
        event.preventDefault();
        closePlayer();
        return;
      }
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement
      )
        return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      cue("select", event.key === "ArrowLeft");
      choose(adjacent(session, event.key === "ArrowLeft" ? -1 : 1));
    };
    document.addEventListener("keydown", move, true);
    return () => document.removeEventListener("keydown", move, true);
  }, [covered, inLibrary, session, started, closePlayer]);

  if (!date) return <div className={dawn.pending} />;
  return (
    <>
      <AnimatePresence>
        {welcome === "intro" && (
          <Welcome
            date={date}
            intro
            liked={liked}
            toggle={toggle}
            show={dismiss}
          />
        )}
      </AnimatePresence>
      {welcome !== "intro" && (
        <Today
          date={date}
          soundscape={soundscape}
          liked={liked}
          toggle={toggle}
          showQuote={(card) => {
            setQuoteOrigin(card);
            show("quote");
          }}
          room={onClose}
          open={(name, card) => {
            setSheetOrigin(card);
            cue("open");
            guide(false);
            open(name);
          }}
          start={(n, card) => begin(n, false, card)}
          breathe={(card) => {
            setSheetOrigin(card);
            begin(2, true, card);
          }}
          guided={select}
          journal={journal}
          setJournal={setJournal}
        />
      )}
      <AnimatePresence
        onExitComplete={() => {
          if (view !== "Recents") freeze(undefined);
        }}
      >
        {started && (
          <PlayerSurface
            card={origin}
            data-word={covers[session.id].word}
            aria-label="Guided practice"
            covered={covered}
            dismiss={closePlayer}
            switchPractice={(step) => select(adjacent(session, step))}
          >
            <div className={css.cover} data-mode={session.mode}>
              <div className={css.paper} aria-hidden="true" />
              <header>
                <button
                  aria-label={
                    inLibrary ? "Return to library" : "Return to Today"
                  }
                  onClick={closePlayer}
                >
                  <Icon name="close" size={24} />
                </button>
                <Wordmark />
                <button
                  aria-label={
                    inLibrary ? "Return to Today" : "Practice library"
                  }
                  onClick={() => {
                    if (inLibrary) {
                      closePlayer();
                      open(null);
                    } else {
                      cue("open");
                      setSheetOrigin(undefined);
                      open("Library");
                    }
                  }}
                >
                  <DockMark name={inLibrary ? "today" : "library"} />
                </button>
              </header>
              <AnimatePresence initial={false}>
                <m.div
                  className={css.display}
                  key={session.id}
                  initial={reduced ? false : { opacity: 0.45 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.18 }}
                >
                  <FluidType word={covers[session.id].word} />
                </m.div>
              </AnimatePresence>
              <div className={css.sessionInfo}>
                <div className={css.rule} />
                <div aria-live="polite">
                  <h2>{session.title}</h2>
                  <span>
                    {session.duration} min · {covers[session.id].label}
                  </span>
                </div>
                <button
                  className={css.favorite}
                  aria-label={
                    favorite ? "Remove from favorites" : "Add to favorites"
                  }
                  aria-pressed={favorite}
                  onClick={() => {
                    cue("toggle", favorite);
                    save({
                      ...history,
                      favorites: favorite
                        ? history.favorites.filter((id) => id !== session.id)
                        : [session.id, ...history.favorites],
                    });
                  }}
                >
                  <Icon name="heart" size={21} />
                </button>
              </div>
            </div>
            <div className={css.session}>
              <GuidedPlayer
                key={session.id + run}
                sessionId={session.id}
                src={`/closed/guides/${session.id}.mp3`}
                room={soundscape}
                covered={covered}
                onPlay={() => {
                  if (logged.current !== session.id) {
                    logged.current = session.id;
                    setJournal(logPractice(session.title));
                  }
                  if (history.recent[0] !== session.id)
                    save({
                      ...history,
                      recent: [
                        session.id,
                        ...history.recent.filter((id) => id !== session.id),
                      ],
                    });
                }}
              />
            </div>
            <nav aria-label="Practice type">
              {sessions.map((item) => (
                <button
                  key={item.id}
                  aria-pressed={item === session}
                  onClick={() => {
                    if (item !== session) select(item);
                  }}
                >
                  {item.mode}
                </button>
              ))}
            </nav>
          </PlayerSurface>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {welcome === "quote" && (
          <Overlay label="Quote" close={dismiss} origin={quoteOrigin}>
            <Welcome
              date={date}
              intro={false}
              destination={view === "Favorites" ? "Favorites" : "Today"}
              liked={liked}
              toggle={toggle}
              show={dismiss}
            />
          </Overlay>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {(view || breathMinutes > 0) && (
          <LibrarySheet
            origin={sheetOrigin}
            view={breathMinutes ? "Circular breath" : view}
            close={() => {
              if (inLibrary) {
                closePlayer();
                return;
              }
              cue("close");
              breathe(0);
              open(null);
            }}
            back={() => {
              cue("navigate", true);
              open("Library");
            }}
          >
            {breathMinutes ? (
              <Breath close={() => breathe(0)} minutes={breathMinutes} />
            ) : view === "Voice guide" ? (
              <VoiceGuide
                room={soundscape}
                onPractice={(name) => setJournal(logPractice(name))}
              />
            ) : view === "Timer" ? (
              <Timer
                visual={visual}
                setVisual={guide}
                duration={duration}
                setDuration={setDuration}
                soundscape={soundscape}
                back={() => {
                  cue("navigate", true);
                  open("Library");
                }}
                close={() => {
                  cue("close");
                  open(null);
                }}
                begin={() => begin(duration, visual)}
              />
            ) : (
              <>
                {view === "Library" && (
                  <h3>Closed originals · Guided practices</h3>
                )}
                {view === "Favorites" && liked && (
                  <div className={dawn.savedQuote}>
                    <Quote
                      liked={liked}
                      toggle={toggle}
                      show={(card) => {
                        setQuoteOrigin(card);
                        show("quote");
                      }}
                    />
                  </div>
                )}
                {!(shelf ?? items).length &&
                  !(view === "Favorites" && liked) && (
                    <p>
                      {view === "Favorites"
                        ? "Tap the heart on a practice to save it here."
                        : "Your recently played practices will appear here."}
                    </p>
                  )}
                <div className={css.grid}>
                  {(shelf ?? items).map((item) => (
                    <button
                      key={item.id}
                      data-mode={item.mode}
                      data-word={covers[item.id].word}
                      aria-label={`Play ${item.title}`}
                      onClick={(e) => select(item, e.currentTarget)}
                    >
                      <span className={css.art}>
                        <FluidType word={covers[item.id].word} />
                      </span>
                      <span className={css.details}>
                        <span>
                          <span data-card-title="">{item.title}</span>
                          <small>
                            {item.duration} min · {item.mode}
                          </small>
                        </span>
                        <span className={css.play}>
                          <Icon name="play" size={17} />
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {view === "Library" && (
              <div className={css.links}>
                {lists.map((label, i) => (
                  <button
                    key={label}
                    onClick={() => {
                      cue("open");
                      if (label === "Voice guide") start(null);
                      open(label);
                    }}
                  >
                    <small aria-hidden="true">0{i + 1}</small>
                    {label}
                    <Icon name={label === "Timer" ? "timer" : "next"} />
                  </button>
                ))}
                {enabled && (
                  <button
                    aria-pressed={effects}
                    aria-label="Interaction sounds"
                    onClick={() => {
                      setCues(!effects);
                      changeEffects(!effects);
                    }}
                  >
                    <small aria-hidden="true">05</small>Interaction sounds
                    <Icon name={effects ? "speaker" : "mute"} />
                  </button>
                )}
                {!reduced && (
                  <button
                    role="switch"
                    aria-label="Glide motion"
                    aria-checked={style === "glide"}
                    onClick={() => {
                      cue("toggle", style === "glide");
                      changeStyle(style === "glide" ? "original" : "glide");
                    }}
                  >
                    <small aria-hidden="true">{enabled ? "06" : "05"}</small>
                    Motion
                    <span className={css.motionStyle}>
                      {style === "glide" ? "Glide" : "Original"}
                    </span>
                  </button>
                )}
              </div>
            )}
          </LibrarySheet>
        )}
      </AnimatePresence>
    </>
  );
}
