import { useEffect, useId, useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import { useMotionStyle, glideEase } from "./motion";
import FluidType from "./FluidType";
import Icon from "./Icon";
import Wordmark from "./Wordmark";
import css from "./today.module.css";
import card from "./quote.module.css";

const line =
  "Whatever’s bringing you down, get rid of it. You will find that when you are free,";
const ending = "your true self comes out.";
const author = "Tina Turner";
const readingTime = 6200;

interface QuoteProps {
  liked: boolean;
  toggle: () => void;
  show: (card?: HTMLElement) => void;
  full?: boolean;
  destination?: "Today" | "Favorites";
}
function Heart({ liked, toggle }: Pick<QuoteProps, "liked" | "toggle">) {
  return (
    <button
      className={card.heart}
      aria-label="Favorite quote"
      aria-pressed={liked}
      onClick={toggle}
    >
      <svg aria-hidden="true" viewBox="0 0 32 32">
        <path
          d="M16 28C13 28 2 18 2 10.9C2 2.6 12 1.4 16 9C20 1.4 30 2.6 30 10.9C30 18 19 28 16 28Z"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function Quote({
  liked,
  toggle,
  show,
  full,
  destination = "Today",
}: QuoteProps) {
  const textId = useId();
  const authorId = useId();
  return (
    <div className={card.quote} data-full={full}>
      <div className={card.marks}>
        <FluidType word="‘‘" />
      </div>
      <button
        className={card.read}
        onClick={(e) => show(e.currentTarget.parentElement)}
        aria-label={full ? "Continue to " + destination : "Read quote"}
        aria-describedby={`${textId} ${authorId}`}
      >
        <q id={textId}>
          {line} <em>{ending}</em>
        </q>
        <span id={authorId}>
          {author}
          {!full && <Icon name="arrow" size={23} />}
        </span>
      </button>
      {!full && <Heart liked={liked} toggle={toggle} />}
    </div>
  );
}

interface WelcomeProps extends QuoteProps {
  date: Date;
  intro: boolean;
}

export default function Welcome({
  date,
  destination = "Today",
  intro,
  liked,
  toggle,
  show,
}: WelcomeProps) {
  const { glide, reduced } = useMotionStyle();
  const [mark, setMark] = useState(intro);
  const [held, hold] = useState(!intro);
  const [copied, setCopied] = useState("");
  const [manual, setManual] = useState(false);
  const citation = `“${line} ${ending}” — ${author}`;
  useEffect(() => {
    if (reduced) {
      setMark(false);
      return;
    }
    if (!mark) return;
    const id = setTimeout(() => setMark(false), 2050);
    return () => clearTimeout(id);
  }, [mark, reduced]);
  useEffect(() => {
    if (mark || held || reduced) return;
    const id = setTimeout(show, readingTime);
    return () => clearTimeout(id);
  }, [mark, held, reduced, show]);
  useEffect(() => {
    const skip = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        show();
      }
      if (e.key === "Tab") hold(true);
    };
    document.addEventListener("keydown", skip, true);
    return () => document.removeEventListener("keydown", skip, true);
  }, [show]);
  async function share() {
    hold(true);
    try {
      if (navigator.share) await navigator.share({ text: citation });
      else {
        await navigator.clipboard.writeText(citation);
        setCopied("Quote copied");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setManual(true);
    }
  }
  return (
    <m.div
      className={css.welcome}
      initial={false}
      animate={{ y: "0%", scale: 1 }}
      exit={
        !intro
          ? undefined
          : reduced
            ? { opacity: 0 }
            : glide
              ? { opacity: 0, scale: 1.035 }
              : { opacity: 0, y: "-3%" }
      }
      transition={
        glide
          ? { duration: 0.3, ease: glideEase }
          : { duration: reduced ? 0 : 0.25, ease: [0.23, 1, 0.32, 1] }
      }
    >
      {(!mark || reduced) && (
        <div
          className={card.page}
          data-intro={intro}
          onPointerDown={() => hold(true)}
        >
          <div className={card.paper} data-lenis-prevent="">
            <header>
              <Wordmark />
              <time>
                {date.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </time>
            </header>
            <Quote
              full
              destination={destination}
              liked={liked}
              toggle={toggle}
              show={show}
            />
          </div>
          <div className={card.tools}>
            <Heart liked={liked} toggle={toggle} />
            <button aria-label="Share quote" onClick={share}>
              <svg
                aria-hidden="true"
                width="26"
                height="26"
                viewBox="0 0 32 32"
                fill="currentColor"
              >
                <path d="M16 10V5C16 3 17 2 19 4L30 14Q32 16 30 18L19 27C17 29 16 28 16 26V21C10 21 6 22 3 27C2 29 1 28 1 26C1 18 5 11 16 10Z" />
              </svg>
            </button>
            <button
              className={card.next}
              aria-label={"Go to " + destination}
              onClick={() => show()}
            >
              {intro && !reduced && (
                <span
                  className={card.fill}
                  data-held={held}
                  style={{ animationDuration: readingTime + "ms" }}
                />
              )}
              {destination} <Icon name="arrow" size={26} />
            </button>
            {manual && (
              <input
                readOnly
                aria-label="Copy quote"
                autoFocus
                value={citation}
                onFocus={(e) => e.target.select()}
              />
            )}
            {copied && <span role="status">{copied}</span>}
          </div>
        </div>
      )}
      <AnimatePresence>
        {intro && mark && !reduced && (
          <m.button
            type="button"
            className={css.launch}
            aria-label="Skip intro"
            onClick={() => setMark(false)}
            initial={false}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <m.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.42, ease: "easeInOut" }}
            >
              <Wordmark animate />
            </m.span>
          </m.button>
        )}
      </AnimatePresence>
    </m.div>
  );
}
