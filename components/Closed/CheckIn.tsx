import { cue } from "./cues";
import { animate, m, useMotionValue, useMotionValueEvent } from "framer-motion";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useMotionStyle, glideEase } from "./motion";
import Icon from "./Icon";
import { Pages } from "./PracticeSheet";
import sheet from "./sheet.module.css";
import Feeling from "./Feeling";
import DockMark from "./DockMark";
import { readListener } from "./Profile";
import { moodGroups, moodIndex, moods } from "./journal";
import css from "./checkIn.module.css";

interface CheckInProps {
  date: Date;
  today: boolean;
  number: number;
  previous?: string;
  save: (mood: string) => void;
  close: () => void;
  calendar: () => void;
  play: (minutes: number, breath: boolean) => void;
  mix: string;
}

const levels = [
  { label: "Burnt out", minutes: 1 },
  { label: "Stressed", minutes: 2 },
  { label: "Managing", minutes: 5 },
  { label: "Content", minutes: 10 },
  { label: "Energized", minutes: 20 },
];
const step = 360 / moods.length;
const groupSize = moods.length / moodGroups.length;
const majorStep = groupSize / 2;
const code = (index: number) => String(index + 1).padStart(3, "0");

function Dial({
  initial,
  choose,
}: {
  initial: number;
  choose: (index: number) => void;
}) {
  const { glide, reduced } = useMotionStyle();
  const [index, select] = useState(initial);
  const rotation = useMotionValue(-initial * step);
  const drag = useRef<{
    id: number;
    start: number;
    angle: number;
    x: number;
    y: number;
    radius: number;
    moved: boolean;
  }>();
  const disc = useRef<HTMLDivElement>(null);
  const wheelDelta = useRef(0);
  const target = useRef(initial);
  useMotionValueEvent(rotation, "change", (angle) => {
    const current = moodIndex(-angle / step);
    if (current !== index) select(current);
  });

  function snap(position: number, velocity = 0) {
    if (target.current !== Math.round(position))
      cue("select", position < target.current);
    target.current = Math.round(position);
    const angle = -target.current * step;
    if (reduced) rotation.jump(angle);
    else
      animate(rotation, angle, {
        type: "spring",
        stiffness: glide ? 175 : 320,
        damping: glide ? 26 : 32,
        velocity,
      });
  }
  function offset(event: PointerEvent<HTMLDivElement>) {
    const { x, y, radius } = drag.current;
    // Keep the bearing stable near the hub, where a small drag could flip the wheel.
    return (
      (Math.atan2(
        event.clientX - x,
        Math.max(radius * 0.52, y - event.clientY),
      ) *
        180) /
      Math.PI
    );
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const velocity =
      event.type === "pointerup" && d.moved && !reduced
        ? Math.max(-240, Math.min(240, rotation.getVelocity()))
        : 0;
    if (!d.moved && event.type === "pointerup")
      snap((d.angle - d.start) / step);
    else snap(-(rotation.get() + velocity * 0.095) / step, velocity);
    drag.current = undefined;
  }
  // A quick confirmation can arrive before the spring has settled.
  const confirm = () =>
    choose(drag.current ? index : moodIndex(target.current));
  const group = Math.floor(index / groupSize);
  return (
    <div
      className={css.dial}
      style={{ "--tone": moodGroups[group].color } as CSSProperties}
    >
      <div className={css.face}>
        <Feeling group={group} />
      </div>
      <div
        className={css.wheel}
        role="slider"
        tabIndex={0}
        aria-label="Feeling"
        aria-valuetext={moods[index]}
        aria-valuenow={index + 1}
        aria-valuemin={1}
        aria-valuemax={moods.length}
        onKeyDown={(e) => {
          switch (e.key) {
            case "ArrowRight":
            case "ArrowUp":
              snap(target.current + 1);
              break;
            case "ArrowLeft":
            case "ArrowDown":
              snap(target.current - 1);
              break;
            case "Home":
              snap(0);
              break;
            case "End":
              snap(moods.length - 1);
              break;
            case "Enter":
            case " ":
              confirm();
              break;
            default:
              return;
          }
          e.preventDefault();
        }}
        onWheel={(e) => {
          if (drag.current || e.ctrlKey) return;
          const delta =
            Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
          wheelDelta.current += e.deltaMode === 0 ? delta : delta * 30;
          if (Math.abs(wheelDelta.current) >= 55) {
            snap(target.current + Math.sign(wheelDelta.current));
            wheelDelta.current = 0;
          }
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          rotation.stop();
          const { left, top, width } = disc.current.getBoundingClientRect();
          drag.current = {
            id: e.pointerId,
            x: left + width / 2,
            y: top + width / 2,
            radius: width / 2,
            start: rotation.get(),
            angle: 0,
            moved: false,
          };
          drag.current.angle = offset(e);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || e.pointerId !== d.id) return;
          const delta = offset(e) - d.angle;
          if (Math.abs(delta) > 1) d.moved = true;
          if (d.moved) rotation.set(d.start + delta);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        <div className={css.disc} ref={disc} aria-hidden="true">
          <m.div className={css.ticks} style={{ rotate: rotation }}>
            {moods.map((label, i) => (
              <div
                key={label}
                className={css.tick}
                data-major={i % majorStep === 0}
                data-active={i === index}
                style={{ transform: `rotate(${i * step}deg)` }}
              >
                <span>{label}</span>
              </div>
            ))}
          </m.div>
        </div>
      </div>
      <div className={css.controls}>
        <div className={css.readout}>
          <button
            aria-label="Previous feeling"
            onClick={() => snap(target.current - 1)}
          >
            <Icon name="back" size={16} />
          </button>
          <span aria-live="polite">{moods[index]}</span>
          <button
            aria-label="Next feeling"
            onClick={() => snap(target.current + 1)}
          >
            <Icon name="next" size={16} />
          </button>
        </div>
        <button
          className={sheet.action}
          aria-label={`Save check-in: ${moods[index]}`}
          onClick={confirm}
        >
          Save check-in <Icon name="arrow" size={24} />
        </button>
      </div>
    </div>
  );
}

export default function CheckIn({
  date,
  today,
  number,
  previous,
  save,
  calendar,
  close,
  play,
  mix,
}: CheckInProps) {
  const [{ name }] = useState(readListener);
  const [index, select] = useState(Math.max(0, moods.indexOf(previous)));
  const [level, setLevel] = useState<number | null>(null);
  const { glide, reduced } = useMotionStyle();
  const hours = date.getHours();
  const time = hours < 12 ? "morning" : hours < 17 ? "afternoon" : "evening";
  const when = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const practice = levels[level];
  function choose(i: number) {
    select(i);
    cue("toggle");
    save(moods[i]);
    setLevel(moodGroups[Math.floor(i / groupSize)].level);
  }
  const back = () => setLevel(null);
  return (
    <div className={css.page}>
      <header className={sheet.header} data-handle="">
        <h2>
          <DockMark name="flower" />
          Check-in
        </h2>
        {practice ? (
          <button aria-label="Change feeling" onClick={back}>
            <Icon name="back" size={21} />
          </button>
        ) : (
          <button aria-label="Check-in calendar" onClick={calendar}>
            <Icon name="calendar" size={21} />
          </button>
        )}
        <button aria-label="Close check-in" onClick={close}>
          <Icon name="close" size={21} />
        </button>
      </header>
      <div className={css.body}>
        <Pages view={practice ? "result" : "dial"} back={!practice}>
          {!practice ? (
            <div className={css.question}>
              <div className={css.copy}>
                <p>
                  {name && `${name} · `}Day {number} · {when}
                </p>
                <h3>
                  {today ? (
                    <>
                      How are you feeling <br />
                      <em>this {time}?</em>
                    </>
                  ) : (
                    <>
                      How did you feel <br />
                      <em>on {when}?</em>
                    </>
                  )}
                </h3>
              </div>
              <Dial initial={index} choose={choose} />
            </div>
          ) : (
            <div className={css.result}>
              <div className={css.copy}>
                <p role="status">{moods[index]} · Check-in saved</p>
                <h3>
                  {today ? (
                    <>
                      How’s your <em>day going?</em>
                    </>
                  ) : (
                    <>
                      How was <em>your day?</em>
                    </>
                  )}
                </h3>
              </div>
              <div className={css.scale}>
                <m.div
                  className={css.fill}
                  initial={false}
                  animate={{ transform: `translateY(${(4 - level) * 100}%)` }}
                  transition={{
                    duration: reduced ? 0 : glide ? 0.22 : 0.16,
                    ease: glide ? glideEase : [0.23, 1, 0.32, 1],
                  }}
                />
                {levels.map(({ label }, i) => (
                  <div
                    key={label}
                    className={css.line}
                    data-selected={i === level}
                  >
                    <span>{label}</span>
                    <span>{code(i)}</span>
                  </div>
                ))}
                <input
                  type="range"
                  aria-label="How your day feels"
                  aria-valuetext={practice.label}
                  min="0"
                  max="4"
                  step="1"
                  value={level}
                  onChange={(e) => setLevel(+e.currentTarget.value)}
                />
              </div>
              <div className={css.controls}>
                <button
                  className={sheet.action}
                  onClick={() => play(practice.minutes, level === 1)}
                >
                  <span>
                    {level === 1 ? "Circular breath" : mix} · {practice.minutes}{" "}
                    min
                  </span>
                  <Icon name="play" size={23} />
                </button>
              </div>
            </div>
          )}
        </Pages>
      </div>
    </div>
  );
}
