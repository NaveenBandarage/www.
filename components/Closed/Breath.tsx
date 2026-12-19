import { useEffect, useState } from "react";
import { useMotionValue } from "framer-motion";
import useReducedMotion from "../../lib/useReducedMotion";
import BreathRing, { cycleMs, inhaleMs } from "./BreathRing";
import Icon from "./Icon";
import sheet from "./sheet.module.css";
import css from "./today.module.css";

interface BreathProps {
  minutes: number;
  close: () => void;
}

export default function Breath({ minutes, close }: BreathProps) {
  const duration = minutes * 60000;
  const [end, until] = useState(() => Date.now() + duration);
  const [left, tick] = useState(duration);
  const position = useMotionValue(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!end) return;
    let frame: number;
    let timer: ReturnType<typeof setTimeout>;
    let lastSecond: number;
    function update() {
      const remaining = Math.max(0, end - Date.now());
      const seconds = Math.ceil(remaining / 1000);
      if (seconds !== lastSecond) {
        tick(remaining);
        lastSecond = seconds;
      }
      if (!reduced)
        position.set(remaining ? (duration - remaining) % cycleMs : inhaleMs);
      if (!remaining) until(0);
      else if (reduced) timer = setTimeout(update, remaining % 1000 || 1000);
      else frame = requestAnimationFrame(update);
    }
    update();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [duration, end, position, reduced]);

  const seconds = Math.ceil(left / 1000);
  const breathingIn = (duration - left) % cycleMs < inhaleMs;
  return (
    <div className={css.breath}>
      <header className={sheet.header} data-handle="">
        <h2>Circular breath</h2>
        <button
          className={css.icon}
          onClick={close}
          aria-label="End breathwork"
        >
          <Icon name="close" />
        </button>
      </header>
      <div>
        <button
          className={css.breathControl}
          aria-label={!seconds ? "Finish" : end ? "Pause" : "Resume"}
          onClick={() => {
            if (!seconds) close();
            else if (end) {
              tick(Math.max(0, end - Date.now()));
              until(0);
            } else until(Date.now() + left);
          }}
        >
          <BreathRing position={reduced ? undefined : position} />
          <Icon name={!seconds ? "check" : end ? "pause" : "play"} />
        </button>
        <h3 aria-live="polite">
          {!seconds
            ? "Complete"
            : !end
              ? "Paused"
              : breathingIn
                ? "Breathe in"
                : "Breathe out"}
        </h3>
        <span>
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}
