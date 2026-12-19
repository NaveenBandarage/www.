import { useEffect, useRef, useState, type RefObject } from "react";
import Icon from "./Icon";
import usePlaybackShortcut from "./usePlaybackShortcut";
import css from "./room.module.css";
import { clamp } from "./library";

interface TransportProps {
  playing: boolean;
  play: () => void;
  volume: number;
  setVolume: (n: number) => void;
  seconds: number;
  setTimer: (minutes: number) => void;
  trash: RefObject<HTMLButtonElement>;
  clear: () => void;
  save: () => void;
  saved: boolean;
  share: () => void;
  named: boolean;
  add: () => void;
  library: () => void;
  dismiss: () => void;
}

export const timers = [1, 5, 10, 20, 30, 45, 60];

const timeLabel = (n: number) =>
  Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");

export default function Transport({
  playing,
  play,
  volume,
  setVolume,
  seconds,
  setTimer,
  trash,
  clear,
  save,
  saved,
  share,
  named,
  add,
  library,
  dismiss,
}: TransportProps) {
  const [confirm, setConfirm] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const start = useRef<{ x: number; volume: number; drag: boolean }>();
  const root = useRef<HTMLDivElement>(null);
  const lastVolume = useRef(volume || 60);
  const action = playing ? "Pause" : seconds ? "Resume" : "Play";
  function togglePlayback() {
    setTimerOpen(false);
    setConfirm(false);
    play();
  }
  usePlaybackShortcut(root, togglePlayback);
  function toggleMute() {
    if (volume) lastVolume.current = volume;
    setVolume(volume ? 0 : lastVolume.current);
  }
  useEffect(() => {
    if (!confirm) return;
    const timeout = setTimeout(() => setConfirm(false), 2500);
    return () => clearTimeout(timeout);
  }, [confirm]);
  useEffect(() => {
    if (!confirm && !timerOpen && !adjusting) return;
    const close = () => {
      setConfirm(false);
      setTimerOpen(false);
      setAdjusting(false);
    };
    const outside = (e: PointerEvent) => {
      if (!root.current.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [confirm, timerOpen, adjusting]);
  return (
    <div ref={root} role="group" aria-label="Sound room controls">
      <div className={css.controls}>
        {named && (
          <button
            aria-label="Copy mix link"
            title="Copy mix link"
            className={css.tool}
            onClick={share}
          >
            <Icon name="link" size={15} />
          </button>
        )}
        <div className={css.volume} data-open={adjusting}>
          <button
            className={css.tool}
            data-hot={!volume}
            aria-label={volume ? "Mute" : "Unmute"}
            title={volume ? "Mute · Drag to adjust volume" : "Unmute"}
            onPointerDown={(e) => {
              start.current = { x: e.clientX, volume, drag: false };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const s = start.current;
              if (!s || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const dx = e.clientX - s.x;
              if (!s.drag && Math.abs(dx) < 4) return;
              s.drag = true;
              setAdjusting(true);
              setVolume(clamp(Math.round(s.volume + (dx * 100) / 124)));
            }}
            onPointerCancel={() => {
              start.current = undefined;
              setAdjusting(false);
            }}
            onClick={(e) => {
              if (!e.detail || !start.current?.drag) {
                toggleMute();
                setAdjusting(false);
              }
              start.current = undefined;
              setConfirm(false);
            }}
          >
            <Icon name={volume > 0 ? "speaker" : "mute"} size={15} />
          </button>
          <div className={css.fader}>
            <input
              aria-label="Overall volume"
              type="range"
              value={volume}
              style={{
                backgroundImage: `linear-gradient(to right,var(--dim) ${volume}%,var(--line) ${volume}%)`,
              }}
              onChange={(e) => setVolume(+e.target.value)}
            />
          </div>
        </div>
        {named && (
          <button
            className={css.tool}
            aria-label={saved ? "View saved presets" : "Save to my presets"}
            aria-pressed={saved}
            onClick={save}
          >
            <Icon name="heart" size={15} />
          </button>
        )}
        <div className={css.clear}>
          <button
            ref={trash}
            className={css.tool}
            data-hot={confirm}
            aria-label={confirm ? "Confirm clear" : "Clear room"}
            title="Clear room"
            onClick={() => {
              dismiss();
              setTimerOpen(false);
              if (confirm) clear();
              else setConfirm(true);
            }}
          >
            <Icon name="trash" size={15} />
          </button>
          {confirm && (
            <button className={css.confirm} onClick={clear}>
              Tap again to clear canvas
            </button>
          )}
        </div>
      </div>
      <div className={css.footer}>
        <button
          aria-label="Timer"
          title="Sleep timer"
          aria-expanded={timerOpen}
          data-ticking={seconds > 0}
          className={css.aux}
          onClick={() => {
            dismiss();
            setTimerOpen(!timerOpen);
          }}
        >
          {seconds ? timeLabel(seconds) : <Icon name="timer" size={17} />}
        </button>
        <button
          className={css.playback}
          aria-keyshortcuts="Space"
          title={action + " (Space)"}
          onClick={togglePlayback}
        >
          <Icon name={playing ? "pause" : "play"} size={23} />
          {action}
        </button>
        <button
          aria-label="Presets"
          title="Presets"
          className={css.menu}
          onClick={library}
        >
          <Icon name="menu" size={22} />
        </button>
        <button aria-label="Add sound" className={css.aux} onClick={add}>
          <Icon name="plus" size={19} />
        </button>
      </div>
      {timerOpen && (
        <div className={css.pop} role="group" aria-label="Stop in">
          {timers.map((n) => (
            <button
              key={n}
              onClick={() => {
                setTimer(n);
                setTimerOpen(false);
              }}
            >
              {n}m
            </button>
          ))}
          {seconds > 0 && (
            <button
              onClick={() => {
                setTimer(0);
                setTimerOpen(false);
              }}
            >
              Off
            </button>
          )}
        </div>
      )}
    </div>
  );
}
