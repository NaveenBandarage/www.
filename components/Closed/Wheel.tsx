import { useEffect, useRef, useState, type PointerEvent } from "react";
import { m, useIsPresent } from "framer-motion";
import { useMotionStyle, glideEase } from "./motion";
import { sounds, vibes, type Sound } from "./library";
import Bloom from "./Bloom";
import Icon from "./Icon";
import Overlay from "./Overlay";
import css from "./room.module.css";

interface WheelProps {
  message: React.ReactNode;
  preview: Sound | null;
  listen: (sound: Sound | null) => void;
  choose: (sound: Sound, from: { x: number; y: number }) => void;
  close: () => void;
  vibe: string;
  setVibe: (vibe: string) => void;
  position: { x: number; y: number };
  first: boolean;
}
const categories = Object.keys(vibes);

export default function Wheel({
  message,
  preview,
  listen,
  choose,
  close,
  vibe,
  setVibe,
  position,
  first,
}: WheelProps) {
  const present = useIsPresent();
  const options = vibes[vibe];
  const [hover, setHover] = useState<Sound | null>(null);
  const [touch, setTouch] = useState(false);
  const ring = useRef<HTMLDivElement>(null);
  const swipe = useRef<number>();
  const scrub = useRef<{ x: number; y: number; moved: boolean }>();
  const swiped = useRef(false);
  const active = hover ?? preview;
  const [edge, setEdge] = useState(false);
  const { glide, reduced } = useMotionStyle();

  useEffect(() => {
    function checkEdges() {
      const x = ring.current.getBoundingClientRect().left;
      setEdge(Math.min(x, innerWidth - x) < 284);
    }
    checkEdges();
    window.addEventListener("resize", checkEdges);
    return () => window.removeEventListener("resize", checkEdges);
  }, []);
  function commit(sound: Sound) {
    if (!present) return;
    const option =
      ring.current.querySelectorAll<HTMLButtonElement>("[aria-pressed]")[
        options.indexOf(sound)
      ];
    const r = option.getBoundingClientRect();
    choose(sound, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  }
  useEffect(() => {
    if (!hover || !present) return;
    const id = setTimeout(() => listen(hover), 110);
    return () => clearTimeout(id);
  }, [hover, listen, present]);

  function cycle(step: number) {
    setHover(null);
    listen(null);
    setVibe(
      categories[
        (categories.indexOf(vibe) + step + categories.length) %
          categories.length
      ],
    );
  }
  function track(e: PointerEvent<HTMLButtonElement>) {
    if (
      e.pointerType === "mouse" ||
      !e.currentTarget.hasPointerCapture(e.pointerId)
    )
      return;
    const start = scrub.current;
    if (!start) return;
    if (
      !start.moved &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) < 9
    )
      return;
    start.moved = true;
    const center = ring.current.getBoundingClientRect();
    const dx = e.clientX - center.x;
    const dy = e.clientY - center.y;
    const r = Math.hypot(dx, dy);
    const radius = e.currentTarget.offsetWidth / 0.8077;
    if (r < radius * 0.38 || r > radius * 1.64) return;
    const step = (2 * Math.PI) / options.length;
    const i = Math.round((Math.atan2(dy, dx) + Math.PI / 2) / step);
    const next = options[(i + options.length) % options.length];
    if (next !== preview) listen(next);
  }

  return (
    <Overlay label="Choose a sound" className={css.chooser} close={close}>
      {first && (
        <div className={css.caption}>
          Size is volume
          <br />
          Where you place it is where you hear it
        </div>
      )}
      <div
        className={css.wheel}
        ref={ring}
        data-right={position.x > 50}
        data-edge={edge}
        data-first={first}
        style={{
          left: `clamp(var(--wheel-pad),${position.x}%,100% - var(--wheel-pad))`,
          top: `clamp(var(--wheel-top),${position.y}%,100% - var(--wheel-bottom))`,
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            cycle(e.key === "ArrowLeft" ? -1 : 1);
            ring.current.querySelector("button")?.focus();
          }
        }}
      >
        <button aria-label="Close" className={css.center} onClick={close}>
          <Icon name="close" size={16} />
        </button>
        <m.div
          className={css.ring}
          initial={
            reduced
              ? false
              : {
                  transform: glide ? "scale(0.9) rotate(-8deg)" : "scale(0.92)",
                }
          }
          animate={{ transform: glide ? "scale(1) rotate(0deg)" : "scale(1)" }}
          exit={
            reduced
              ? undefined
              : { transform: "scale(0.94)", transition: { duration: 0.14 } }
          }
          transition={{
            duration: glide ? 0.25 : 0.2,
            ease: glide ? glideEase : [0.23, 1, 0.32, 1],
          }}
        >
          {options.map((sound, index) => {
            const angle = (index * 360) / options.length - 90;
            return (
              <button
                key={sound}
                type="button"
                className={css.sample}
                aria-label={sounds[sound][0]}
                aria-pressed={active === sound}
                style={{
                  transform: `rotate(${angle}deg) translateX(var(--radius))`,
                  opacity: active && active !== sound ? 0.4 : 1,
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") {
                    setTouch(false);
                    setHover(sound);
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") {
                    setHover(null);
                    listen(null);
                  }
                }}
                onPointerDown={(e) => {
                  if (e.pointerType === "mouse") return;
                  scrub.current = { x: e.clientX, y: e.clientY, moved: false };
                  setTouch(true);
                  setHover(null);
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={track}
                onPointerCancel={() => {
                  scrub.current = undefined;
                  listen(null);
                }}
                onFocus={(e) => {
                  if (e.target.matches(":focus-visible")) setHover(sound);
                }}
                onBlur={() => {
                  setHover(null);
                  if (!touch) listen(null);
                }}
                onClick={(e) => {
                  if (touch && e.detail) {
                    if (scrub.current?.moved) return;
                    if (preview !== sound) {
                      listen(sound);
                      return;
                    }
                  }
                  commit(sound);
                }}
              >
                <Bloom sound={sound} />
                {active === sound && !touch && (
                  <span
                    aria-hidden="true"
                    className={css.hoverLabel}
                    style={{ transform: `rotate(${-angle}deg)` }}
                  >
                    <span data-left={angle > 90 && angle < 270}>
                      {sounds[sound][0]}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </m.div>
        <div className={css.sampleLabel} data-touch={touch} aria-live="polite">
          {active &&
            (touch ? (
              <button
                className={css.place}
                aria-label={`Add ${sounds[active][0]}`}
                onClick={() => commit(active)}
              >
                {sounds[active][0]} <Icon name="plus" size={14} />
              </button>
            ) : (
              sounds[active][0]
            ))}
        </div>
      </div>
      <div
        className={css.vibes}
        onPointerDown={(e) => {
          swipe.current = e.clientX;
          swiped.current = false;
          (e.target as Element).setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (swipe.current === undefined) return;
          const dx = e.clientX - swipe.current;
          swipe.current = undefined;
          swiped.current = Math.abs(dx) > 35;
          if (swiped.current) cycle(dx > 0 ? -1 : 1);
        }}
        onClickCapture={(e) => {
          if (swiped.current && e.detail) e.stopPropagation();
        }}
      >
        <button aria-label="Previous vibe" onClick={() => cycle(-1)}>
          <Icon name="back" size={15} />
        </button>
        <span aria-live="polite">{vibe} vibe</span>
        <button aria-label="Next vibe" onClick={() => cycle(1)}>
          <Icon name="next" size={15} />
        </button>
      </div>
      {message}
    </Overlay>
  );
}
