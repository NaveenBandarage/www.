import { useEffect, useRef, useState } from "react";
import { createField } from "./field";
import { ballPosition, lengthOf, teams, widthOf } from "./game";
import type { LastDown, FilmFrame } from "./film";
import { proCalls } from "./proBook.mjs";
import { calls } from "./playbook.mjs";
import styles from "./game.module.css";

interface ReplayProps {
  tape: LastDown;
  snow: boolean;
  reduceMotion: boolean;
  close: () => void;
}

// Keep the tactical camera fixed. Blue always indicates the user's team.
// Stop trails at turnovers, when the field coordinates rotate.
function overhead(
  canvas: HTMLCanvasElement,
  frames: FilmFrame[],
  index: number,
) {
  const g = frames[index].state;
  const c = canvas.getContext("2d")!;
  c.resetTransform();
  const { width: w, height: h } = canvas;
  const goal = lengthOf(g),
    edge = widthOf(g);
  const unit = Math.min(w / (goal + 14), h / (2 * edge + 4));
  const r = Math.max(unit * (g.pro ? 0.85 : 1), w / 122);
  const x = (y: number) => w / 2 + (y - goal / 2) * unit;
  const y = (x: number) => h / 2 + x * unit;
  c.fillStyle = "#081d35";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#153c35";
  c.fillRect(x(-6), y(-edge), unit * (goal + 12), unit * edge * 2);
  for (let i = 0; i <= goal; i += 5) {
    if (i < goal) {
      c.fillStyle = i % 10 ? "#206347" : "#246c4e";
      c.fillRect(x(i), y(-edge), 5 * unit, unit * edge * 2);
    }
    c.fillStyle = "#b5ebd8a0";
    c.fillRect(x(i), y(-edge), unit * 0.08, unit * edge * 2);
    if (i % 10 === 0 && i > 0 && i < goal) {
      c.font = "bold " + r * 1.65 + "px system-ui";
      c.textAlign = "center";
      c.fillText(String(Math.min(i, goal - i)), x(i), y(-edge + 2.4));
      c.fillText(String(Math.min(i, goal - i)), x(i), y(edge - 1));
    }
  }
  if (!g.kickoff) {
    c.fillStyle = "#52cfff";
    c.fillRect(x(g.line), y(-edge), unit * 0.25, unit * edge * 2);
    c.fillStyle = "#ffda42";
    c.fillRect(x(g.target), y(-edge), unit * 0.25, unit * edge * 2);
  }
  for (const team of ["attack", "defense"] as const) {
    const home = (team === "defense") === !!g.offense;
    const color = home ? "#3288ff" : teams[g.opponent].kit;
    for (const [i, p] of g[team].entries()) {
      c.beginPath();
      c.moveTo(x(p.y), y(p.x));
      for (let j = index - 1; j >= 0; j--) {
        const f = frames[j];
        if (f.state.offense !== g.offense || frames[index].time - f.time > 1.1)
          break;
        const other = f.state[team][i];
        c.lineTo(x(other.y), y(other.x));
      }
      c.strokeStyle = home ? "#94eaffac" : "#ffe5b1ac";
      c.lineWidth = r * 0.45;
      c.stroke();
      c.beginPath();
      c.arc(x(p.y), y(p.x), r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = r * 0.18;
      c.strokeStyle = home ? "#bafaff" : "#fff5db";
      c.stroke();
      if (team === "attack" && !g.kickoff && i <= (g.pro ? 5 : 2)) {
        c.font = "900 " + r * 1.48 + "px system-ui";
        c.textAlign = "center";
        c.fillStyle = "white";
        c.fillText(i ? String(i) : "Q", x(p.y), y(p.x) + r * 0.54);
      }
    }
  }
  const ball = ballPosition(g);
  c.beginPath();
  c.ellipse(x(ball.y), y(ball.x), 1.2 * r, 0.8 * r, -0.42, 0, 2 * Math.PI);
  c.strokeStyle = "#192139";
  c.lineWidth = r * 0.2;
  c.fillStyle = "#ffdc36";
  c.fill();
  c.stroke();
}

export default function Replay({
  tape,
  snow,
  reduceMotion,
  close,
}: ReplayProps) {
  const { frames } = tape;
  const first = frames[0];
  const start = first.time;
  const duration = frames.at(-1).time - start;
  const game = first.state;
  const names = game.pro ? proCalls : calls;
  const description = game.kickoff
    ? "Kickoff"
    : game.special
      ? game.kickCall
        ? "Fake kick"
        : "Special teams"
      : names[0][game.play] + " vs " + names[1][game.coverage];
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scrub = useRef<HTMLInputElement>(null);
  const cursor = useRef(0);
  const seek = useRef<(seconds: number) => void>(null);
  const [playing, setPlaying] = useState(!reduceMotion);
  const [map, setMap] = useState(false);
  const [rate, setRate] = useState(0.5);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  useEffect(() => {
    const el = canvas.current;
    const field = createField(el, snow, reduceMotion);
    let current = -1;
    function show(time: number) {
      cursor.current = Math.max(0, Math.min(time, duration));
      scrub.current.value = String(cursor.current);
      let i = Math.max(0, current);
      while (i > 0 && frames[i].time > start + cursor.current) i--;
      while (
        i + 1 < frames.length &&
        frames[i + 1].time <= start + cursor.current + 0.0001
      )
        i++;
      if (current === i) return;
      current = i;
      if (map) overhead(el, frames, i);
      else field.draw(frames[i].state);
    }
    seek.current = show;
    const resize = () => {
      field.resize();
      current = -1;
      show(cursor.current);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => observer.disconnect();
  }, [frames, start, duration, map, snow, reduceMotion]);
  useEffect(() => {
    if (!playing) return;
    if (cursor.current >= duration) seek.current(0);
    let frame: number,
      last = performance.now();
    function loop(now: number) {
      seek.current(cursor.current + Math.min(0.1, (now - last) / 1000) * rate);
      last = now;
      if (cursor.current >= duration) setPlaying(false);
      else frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing, rate, duration]);
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;

      if (e.code === "KeyP") {
        e.preventDefault();
        close();
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) setPlaying((v) => !v);
      }
      if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        e.preventDefault();
        setPlaying(false);
        seek.current(cursor.current + (e.code === "ArrowLeft" ? -0.1 : 0.1));
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [close]);
  return (
    <dialog
      ref={dialog}
      className={styles.replay}
      aria-label="Instant replay"
      onCancel={close}
    >
      <header>
        <strong>Replay</strong>
        <span>{description}</span>
        <button onClick={close}>
          Back <kbd>Esc</kbd>
        </button>
      </header>
      <canvas ref={canvas} aria-label="Replay of last down" />
      <div>
        <strong>{tape.result}</strong>
        <span>{duration.toFixed(1)} s</span>
      </div>
      <footer>
        <button onClick={() => setPlaying((v) => !v)}>
          {playing ? "Pause" : "Play"}
        </button>
        <input
          ref={scrub}
          type="range"
          min={0}
          max={duration}
          step="any"
          defaultValue={0}
          aria-label="Replay position"
          onChange={(e) => {
            setPlaying(false);
            seek.current(e.target.valueAsNumber);
          }}
        />
        <button
          aria-label="Playback speed"
          onClick={() => setRate(rate === 0.5 ? 1 : rate === 1 ? 0.25 : 0.5)}
        >
          {rate}×
        </button>
        <button aria-pressed={map} onClick={() => setMap(!map)}>
          Overhead
        </button>
      </footer>
    </dialog>
  );
}
