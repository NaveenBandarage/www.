import { useRef, type CSSProperties } from "react";
import { cue } from "./cues";
import Icon from "./Icon";
import usePlaybackShortcut from "./usePlaybackShortcut";
import css from "./playback.module.css";

interface AudioControlsProps {
  guide?: boolean;
  playing: boolean;
  elapsed: number;
  duration: number;
  toggle: () => void;
  seek: (seconds: number) => void;
}

const time = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");

function Skip({ forward }: { forward: boolean }) {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <path
        transform={forward ? "translate(32 0) scale(-1 1)" : undefined}
        d="M10 8a12 12 0 1 1-4.8 6M10 2v6h6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="16" y="21" fontSize="11" fill="currentColor" textAnchor="middle">
        10
      </text>
    </svg>
  );
}

export default function AudioControls({
  guide = false,
  playing,
  elapsed,
  duration,
  toggle,
  seek,
}: AudioControlsProps) {
  const root = useRef<HTMLDivElement>(null);
  usePlaybackShortcut(root, toggle);
  const action = playing
    ? "Pause"
    : elapsed > 0 && elapsed < duration
      ? "Resume"
      : "Play";
  return (
    <div className={css.player} ref={root}>
      <div className={css.buttons}>
        <button
          aria-label="Back 10 seconds"
          disabled={!duration}
          onClick={() => {
            cue("tap", true);
            seek(Math.max(0, elapsed - 10));
          }}
        >
          <Skip forward={false} />
        </button>
        <button
          className={css.toggle}
          aria-label={action + (guide ? " guide" : " practice")}
          aria-keyshortcuts="Space"
          title={action + " (Space)"}
          onClick={toggle}
        >
          <Icon name={playing ? "pause" : "play"} size={30} />
          <span>{action}</span>
        </button>
        <button
          aria-label="Forward 10 seconds"
          disabled={!duration}
          onClick={() => {
            cue("tap");
            seek(Math.min(duration, elapsed + 10));
          }}
        >
          <Skip forward />
        </button>
      </div>
      <div className={css.seek}>
        <span>{time(elapsed)}</span>
        <input
          type="range"
          aria-label={guide ? "Guide position" : "Practice position"}
          aria-valuetext={time(elapsed)}
          min={0}
          step={0.1}
          max={duration || 1}
          disabled={!duration}
          style={
            {
              "--progress": (duration ? (elapsed / duration) * 100 : 0) + "%",
            } as CSSProperties
          }
          value={elapsed}
          onChange={(event) => seek(+event.target.value)}
        />
        <span>{time(duration)}</span>
      </div>
    </div>
  );
}
