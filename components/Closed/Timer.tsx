import { cue } from "./cues";
import { AnimatePresence, m } from "framer-motion";
import { useMotionStyle, glideEase } from "./motion";
import BreathRing, { inhaleMs, exhaleMs } from "./BreathRing";
import { Miniature } from "./Presets";
import { timers } from "./Transport";
import { type Preset } from "./library";
import Icon from "./Icon";
import FluidType from "./FluidType";
import sheet from "./sheet.module.css";
import css from "./timer.module.css";

interface TimerProps {
  visual: boolean;
  setVisual: (visual: boolean) => void;
  duration: number;
  setDuration: (duration: number) => void;
  soundscape: Preset;
  back: () => void;
  close: () => void;
  begin: () => void;
}

export default function Timer({
  visual,
  setVisual,
  duration,
  setDuration,
  soundscape,
  back,
  close,
  begin,
}: TimerProps) {
  const { glide, reduced } = useMotionStyle();
  const transition = glide
    ? { duration: 0.22, ease: glideEase }
    : ({
        duration: reduced ? 0 : 0.18,
        ease: [0.23, 1, 0.32, 1],
      } as const);
  return (
    <div className={sheet.scroll} data-lenis-prevent="">
      <div className={css.timer} data-breath={visual}>
        <section className={css.cover}>
          <header className={sheet.header} data-handle="">
            <button aria-label="Back to library" onClick={back}>
              <Icon name="back" />
            </button>
            <h2>Timer</h2>
            <button aria-label="Close library" onClick={close}>
              <Icon name="close" />
            </button>
          </header>
          <div className={css.modes} role="group" aria-label="Timer mode">
            {[false, true].map((breathing) => (
              <button
                key={String(breathing)}
                aria-pressed={visual === breathing}
                onClick={() => {
                  if (visual !== breathing) cue("select", !breathing);
                  setVisual(breathing);
                }}
              >
                {visual === breathing && (
                  <m.span layoutId="timer-mode" transition={transition} />
                )}
                {breathing ? "Breathwork" : "Meditation"}
              </button>
            ))}
          </div>
          <div className={css.display}>
            <div className={css.number}>
              <AnimatePresence initial={false}>
                <m.div
                  key={duration}
                  data-single={duration < 10}
                  initial={
                    reduced
                      ? false
                      : {
                          opacity: 0,
                          transform: glide ? "scale(0.96)" : "translateY(6%)",
                        }
                  }
                  animate={{
                    opacity: 1,
                    transform: glide ? "scale(1)" : "translateY(0%)",
                  }}
                  exit={{
                    opacity: 0,
                    transition: { duration: reduced ? 0 : 0.12 },
                  }}
                  transition={transition}
                >
                  <FluidType word={duration} />
                </m.div>
              </AnimatePresence>
            </div>
            <em>{duration === 1 ? "minute" : "minutes"}</em>
          </div>
          <div className={css.summary}>
            <div>
              <h3>
                {visual
                  ? "Circular breath"
                  : soundscape.name?.replace(/ 🪏$/u, "") || "Your room"}
              </h3>
              <p>
                {visual
                  ? `Inhale ${inhaleMs / 1000}s · Exhale ${exhaleMs / 1000}s`
                  : "Sound fades out at the end"}
              </p>
            </div>
            {visual ? (
              <BreathRing />
            ) : (
              <div className={css.mix}>
                <Miniature layers={soundscape.layers} />
              </div>
            )}
          </div>
        </section>
        <footer>
          <div className={css.minutes} role="group" aria-label="Minutes">
            {timers.map((n) => (
              <button
                key={n}
                aria-pressed={duration === n}
                onClick={() => {
                  if (n !== duration) cue("select", n < duration);
                  setDuration(n);
                }}
              >
                {duration === n && (
                  <m.span layoutId="timer-minute" transition={transition} />
                )}
                {n}m
              </button>
            ))}
          </div>
          <button
            className={sheet.action}
            onClick={() => {
              cue("navigate");
              begin();
            }}
          >
            Start {duration} min <Icon name="play" size={23} />
          </button>
        </footer>
      </div>
    </div>
  );
}
