import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsPresent } from "framer-motion";
import { cue } from "./cues";
import AudioControls from "./AudioControls";
import RoomAudio from "./audio";
import { type Preset } from "./library";
import { guideMixes, pairings } from "./guideMixes";
import { sameMix, readSaved } from "./rooms";
import Icon from "./Icon";
import css from "./playback.module.css";

interface GuidedPlayerProps {
  src: string;
  room: Preset;
  sessionId?: string;
  onPlay: () => void;
  covered?: boolean;
  bookmark?: { current: number };
}

// The narration is the clock. The room plays its own seamless spatial loops
// during the quiet gaps, with a separate gain and a fade at the end.
export default function GuidedPlayer({
  src,
  room,
  sessionId,
  onPlay,
  covered: obscured,
  bookmark,
}: GuidedPlayerProps) {
  const present = useIsPresent();
  const covered = obscured || !present;
  const player = useRef<HTMLAudioElement>(null);
  const bed = useRef<RoomAudio>();
  const [playing, play] = useState(false);
  const [duration, length] = useState(0);
  const [elapsed, tick] = useState(0);
  const [error, warn] = useState("");
  const [bedError, report] = useState(false);
  const [mixes] = useState(() => guideMixes(room, readSaved()));
  const [mix, choose] = useState(() => {
    const initial = sessionId ? pairings[sessionId] : room;
    return Math.max(
      0,
      mixes.findIndex((m) => sameMix(m.layers, initial.layers)),
    );
  });
  const [volume, setVolume] = useState(60);
  const previous = useRef(volume);

  const unlock = useCallback(() => {
    try {
      bed.current ??= new RoomAudio(() => report(true));
      bed.current.resume();
    } catch {
      report(true);
    }
  }, []);
  const start = useCallback(() => {
    const audio = player.current;
    warn("");
    unlock();
    audio.play().catch((error) => {
      if (error.name !== "AbortError" && error.name !== "NotAllowedError")
        warn("Couldn’t play this guide. Try again.");
    });
  }, [unlock]);
  useEffect(() => {
    const audio = player.current;
    // Skip opening a second Web Audio context during a Strict Mode remount.
    let mounted = true;
    if (sessionId)
      queueMicrotask(() => {
        if (mounted) start();
      });
    return () => {
      mounted = false;
      audio.pause();
      bed.current?.close();
      bed.current = undefined;
    };
  }, [sessionId, start]);
  useEffect(() => {
    if (covered) player.current.pause();
  }, [covered]);
  useEffect(() => {
    const audio = player.current;
    const active = playing && !covered && volume > 0;
    bed.current?.sync(mixes[mix].layers, null, volume, active);
    bed.current?.endAt(
      active && duration
        ? Date.now() + Math.max(0, duration - audio.currentTime) * 1000
        : 0,
    );
  }, [playing, covered, duration, mixes, mix, volume]);

  return (
    <>
      <audio
        ref={player}
        src={src}
        preload="metadata"
        onDurationChange={({ currentTarget: audio }) => {
          if (Number.isFinite(audio.duration)) length(audio.duration);
        }}
        onLoadedMetadata={({ currentTarget: audio }) => {
          if (bookmark?.current && bookmark.current < audio.duration)
            audio.currentTime = bookmark.current;
        }}
        onTimeUpdate={({ currentTarget: audio }) => {
          tick(audio.currentTime);
          if (bookmark) bookmark.current = audio.currentTime;
        }}
        onPlaying={() => {
          play(true);
          onPlay();
        }}
        onPause={() => play(false)}
        onWaiting={() => play(false)}
        onSeeking={() => play(false)}
        onSeeked={({ currentTarget: audio }) =>
          play(!audio.paused && audio.readyState >= 3)
        }
        onEnded={({ currentTarget: audio }) => {
          // Some decoders revise the duration when they reach the last frame.
          length(audio.duration);
          tick(audio.duration);
          if (bookmark) bookmark.current = 0;
          play(false);
        }}
        onError={() => {
          play(false);
          warn("Couldn’t load this guide.");
        }}
      />
      <AudioControls
        guide={!sessionId}
        playing={playing}
        elapsed={elapsed}
        duration={duration}
        toggle={() => {
          cue("tap", !player.current.paused);
          if (player.current.paused) start();
          else player.current.pause();
        }}
        seek={(seconds) => {
          player.current.currentTime = seconds;
          tick(seconds);
        }}
      />
      <div className={css.mix}>
        <label>
          <select
            aria-label="Soundscape"
            title="Choose a soundscape"
            value={mix}
            onChange={(e) => {
              cue("select", +e.target.value < mix);
              report(false);
              choose(+e.target.value);
              if (playing) unlock();
            }}
          >
            {mixes.map((option, index) => (
              <option key={index} value={index}>
                {option.name.replace(/ 🪏$/u, "") || "My room"}
              </option>
            ))}
          </select>
          <Icon name="next" size={16} />
        </label>
        <button
          aria-label={volume ? "Mute soundscape" : "Unmute soundscape"}
          onClick={() => {
            cue("toggle", !!volume);
            if (volume) {
              previous.current = volume;
              setVolume(0);
            } else {
              setVolume(previous.current);
              bed.current?.resume();
            }
          }}
        >
          <Icon name={volume ? "speaker" : "mute"} />
        </button>
        <input
          aria-label="Soundscape volume"
          title="Soundscape volume"
          type="range"
          min={0}
          max={100}
          style={{ "--progress": volume + "%" } as CSSProperties}
          value={volume}
          onChange={(e) => setVolume(+e.target.value)}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      {bedError && (
        <p role="status">
          Some background sounds couldn’t load. Try another soundscape.
        </p>
      )}
    </>
  );
}
