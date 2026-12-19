import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  animate,
  m,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { glideEase, useMotionStyle } from "./motion";
import FluidType, { type CoverWord } from "./FluidType";
import Icon from "./Icon";
import DockMark from "./DockMark";
import { cue } from "./cues";
import { coverDistance, releaseStep } from "./coverMotion";
import css from "./fluid.module.css";

export interface Plan {
  mode: string;
  word: CoverWord;
  name: string;
  label: string;
  info: string;
  minutes?: number;
  run: (card: HTMLElement) => void;
}

function Cover({
  plan,
  index,
  count,
  position,
  active,
}: {
  plan: Plan;
  index: number;
  count: number;
  position: MotionValue<number>;
  active: boolean;
}) {
  const { glide } = useMotionStyle();
  const transform = useTransform(position, (p) => {
    const offset = coverDistance(index, p, count);
    const slide = `translate3d(${offset * 100}%,0,0)`;
    return glide
      ? slide +
          ` scale(${1 - Math.abs(offset) * 0.08}) rotate(${offset * 1.5}deg)`
      : slide;
  });
  const { label, word, name, info, run } = plan;
  return (
    <m.div
      className={css.cover}
      data-word={word}
      style={{ transform }}
      aria-hidden={!active}
    >
      <div className={css.inner}>
        <div className={css.eyebrow}>
          {label}
          <div className={css.minutes}>
            {plan.minutes ? `${plan.minutes} min` : "Free play"}
          </div>
        </div>
        <FluidType word={word} active={active} />
        <div className={css.feature}>
          <div>
            <h1>{name}</h1>
            <span>{info}</span>
          </div>
          <button
            aria-label={word === "HUM" ? "Enter sound room" : `Play ${name}`}
            tabIndex={active ? 0 : -1}
            className={css.play}
            onClick={(event) => {
              cue("navigate");
              run(event.currentTarget.closest<HTMLElement>("[data-word]"));
            }}
          >
            <Icon name={word === "HUM" ? "arrow" : "play"} size={26} />
          </button>
        </div>
      </div>
    </m.div>
  );
}

interface Gesture {
  id: number;
  start: number;
  y: number;
  width: number;
  origin: number;
  samples: { x: number; time: number }[];
  tracking: boolean;
}

export default function Covers({
  plans,
  children,
  checkIn,
}: {
  plans: Plan[];
  children: ReactNode;
  checkIn: () => void;
}) {
  const { glide, reduced } = useMotionStyle();
  const [mode, pick] = useState(0);
  const frame = useRef<HTMLElement>(null);
  const position = useMotionValue(0);
  const count = plans.length;
  // Clear the fixed counter before the incoming duration passes beneath it.
  const counterOpacity = useTransform(position, (page) =>
    Math.max(0, 1 - Math.abs(coverDistance(mode, page, count)) * 9),
  );
  const drag = useRef<Gesture>();
  const go = useCallback(
    (target: number, velocity?: number, instant = false) => {
      drag.current = undefined;
      const next = ((target % count) + count) % count;
      if (next !== mode) cue("select", target < position.get());
      pick(next);
      if (reduced || instant) {
        position.jump(target);
        return;
      }
      if (velocity === undefined && !position.isAnimating()) {
        animate(position, target, {
          type: "tween",
          duration: glide ? 0.3 : 0.25,
          ease: glide ? glideEase : [0.23, 1, 0.32, 1],
        });
        return;
      }
      // Duration-based springs discard release velocity. Express the response
      // in seconds and use a unit-mass spring in page coordinates instead.
      const frequency = (2 * Math.PI) / (glide ? 0.4 : 0.3);
      const speed = velocity ?? position.getVelocity();
      const dampingRatio = velocity ? 0.9 : 1;
      animate(position, target, {
        type: "spring",
        stiffness: frequency ** 2,
        damping: 2 * dampingRatio * frequency,
        velocity: Math.max(-frequency, Math.min(frequency, speed)),
        restDelta: 0.0005,
        restSpeed: 0.01,
      });
    },
    [count, position, reduced, glide, mode],
  );

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (
        frame.current?.closest("[inert]") ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        go(
          Math.round(
            position.get() + coverDistance(mode, position.get(), count),
          ) + (event.key === "ArrowLeft" ? -1 : 1),
          0,
          true,
        );
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [go, mode, position, count]);

  function begin(e: PointerEvent<HTMLElement>) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      (e.target as Element).closest("button")
    )
      return;
    drag.current = {
      id: e.pointerId,
      start: e.clientX,
      y: e.clientY,
      width: e.currentTarget.clientWidth,
      origin: position.get(),
      samples: [{ x: e.clientX, time: e.timeStamp }],
      tracking: false,
    };
  }
  function track(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = d.start - e.clientX;
    if (!d.tracking) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(dx) < Math.abs(d.y - e.clientY)) {
        drag.current = undefined;
        return;
      }
      d.tracking = true;
      position.stop();
      d.origin = position.get();
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    // Smooth noisy final pointer events, but lose momentum after a hold.
    d.samples.push({ x: e.clientX, time: e.timeStamp });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].time > 65)
      d.samples.shift();
    position.set(d.origin + dx / d.width);
  }
  function release(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = undefined;
    if (!d.tracking) return;
    const first = d.samples[0];
    const elapsed = e.timeStamp - first.time;
    const velocity =
      elapsed > 0 && elapsed < 100
        ? ((first.x - e.clientX) * 1000) / elapsed
        : 0;
    const offset = position.get() - d.origin;
    const origin = Math.round(d.origin);
    const step = releaseStep(offset, velocity);
    if (e.type !== "pointerup")
      go(Math.round(d.origin + coverDistance(mode, d.origin, count)), 0);
    else go(origin + step, velocity / d.width);
  }
  const choose = (index: number) =>
    go(
      Math.round(position.get() + coverDistance(index, position.get(), count)),
    );
  return (
    <>
      <section
        ref={frame}
        aria-label="Daily practices"
        className={css.deck}
        onPointerDown={begin}
        onPointerMove={track}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={(event) => {
          // Touch initially belongs to the pressed glyph. Its capture loss
          // bubbles here as the deck takes over a horizontal drag.
          if (event.target === event.currentTarget) release(event);
        }}
      >
        {plans.map((plan, i) => (
          <Cover
            key={plan.word}
            plan={plan}
            index={i}
            count={count}
            position={position}
            active={i === mode}
          />
        ))}
        {children}
        <m.div className={css.pager} style={{ opacity: counterOpacity }}>
          <button
            aria-label="Previous practice"
            onClick={() => choose(mode - 1)}
          >
            <Icon name="back" size={17} />
          </button>
          <span aria-hidden="true">
            0{mode + 1} / 0{count}
          </span>
          <button aria-label="Next practice" onClick={() => choose(mode + 1)}>
            <Icon name="next" size={17} />
          </button>
        </m.div>
        <span className="sr-only" aria-live="polite">
          {plans[mode].label}, {plans[mode].name}{" "}
          {plans[mode].minutes && plans[mode].minutes + " minutes"}
        </span>
      </section>
      <nav aria-label="Practice type" className={css.modes}>
        {plans.map(({ mode: label }, i) => (
          <button
            key={label}
            aria-pressed={i === mode}
            onClick={() => choose(i)}
          >
            {label}
            {mode === i && (
              <m.span
                layoutId="practice-marker"
                transition={{
                  duration: reduced ? 0 : glide ? 0.25 : 0.2,
                  ease: [0.23, 1, 0.32, 1],
                }}
              />
            )}
          </button>
        ))}
        <button className={css.check} onClick={checkIn}>
          <DockMark name="flower" /> Check-in
        </button>
      </nav>
    </>
  );
}
