import { useEffect, useRef, useState } from "react";
import GuidedPlayer from "./GuidedPlayer";
import type { Preset } from "./library";
import {
  example,
  gaps,
  maxScript,
  prepareVoice,
  tones,
  type Tone,
} from "./voice";
import css from "./voice.module.css";

export default function VoiceGuide({
  onPractice,
  room,
}: {
  room: Preset;
  onPractice: (name: string) => void;
}) {
  const [text, write] = useState(example);
  const [tone, choose] = useState<Tone>("thinking");
  const [gap, pause] = useState(5);
  const [recording, setRecording] = useState("");
  const [editing, edit] = useState(false);
  const [busy, working] = useState(false);
  const [error, warn] = useState("");
  const bookmark = useRef(0);
  const request = useRef<AbortController>();
  const logged = useRef(false);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const title = recording ? "Your guide" : "Arrive";

  useEffect(() => () => request.current?.abort(), []);
  useEffect(
    () => () => {
      if (recording) URL.revokeObjectURL(recording);
    },
    [recording],
  );

  function cancel() {
    request.current?.abort();
    working(false);
  }
  async function generate() {
    const controller = new AbortController();
    request.current = controller;
    warn("");
    try {
      prepareVoice(text, tone, gap);
      working(true);
      const result = await fetch("/api/closed-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, tone, gap }),
        signal: controller.signal,
      });
      if (result.status === 429)
        throw new Error("Another recording is in progress. Try again shortly.");
      if (result.status === 403 || result.status === 503)
        throw new Error(
          "Open Closed on localhost on the Mac with Caramel-2 installed.",
        );
      if (!result.ok)
        throw new Error("Couldn’t record this guide. Try a shorter script.");
      const audio = await result.blob();
      if (controller.signal.aborted) return;
      setRecording(URL.createObjectURL(audio));
      logged.current = false;
      bookmark.current = 0;
      edit(false);
    } catch (e) {
      if (!controller.signal.aborted)
        warn(e instanceof Error ? e.message : "Couldn’t reach Caramel.");
    } finally {
      if (!controller.signal.aborted) working(false);
    }
  }
  return (
    <section className={css.voice} aria-label="Caramel voice guide">
      <small>Caramel-2 by Cloudy · Male · English</small>
      {editing ? (
        <>
          <label htmlFor="cue">Your script</label>
          <textarea
            id="cue"
            placeholder="Write a short meditation…"
            value={text}
            maxLength={maxScript}
            disabled={busy}
            onChange={(e) => {
              write(e.target.value);
              warn("");
            }}
          />
          <div className={css.hint}>
            <span>One cue per line · Up to 8 lines</span>
            <button
              disabled={busy}
              onClick={() => {
                write(text ? "" : example);
                warn("");
              }}
            >
              {text ? "Clear" : "Use example"}
            </button>
          </div>
          <fieldset disabled={busy}>
            <legend>Voice</legend>
            {(Object.keys(tones) as Tone[]).map((key) => (
              <button
                key={key}
                aria-pressed={tone === key}
                onClick={() => choose(key)}
              >
                {tones[key]}
              </button>
            ))}
          </fieldset>
          <fieldset disabled={busy}>
            <legend>Space between cues</legend>
            {gaps.map((n) => (
              <button key={n} aria-pressed={gap === n} onClick={() => pause(n)}>
                {n} sec
              </button>
            ))}
          </fieldset>
          <button
            className={css.primary}
            disabled={!busy && !text.trim()}
            onClick={busy ? cancel : generate}
          >
            {busy ? "Cancel recording" : "Generate audio"}
          </button>
          {error ? (
            <p role="alert">{error}</p>
          ) : (
            <p role="status">
              {busy
                ? "Recording on your Mac. This can take a minute."
                : "Your script stays on this Mac."}
            </p>
          )}
          {!busy && (
            <button
              className={css.secondary}
              onClick={() => {
                edit(false);
                warn("");
              }}
            >
              Back to {recording ? "your guide" : "Arrive"}
            </button>
          )}
        </>
      ) : (
        <>
          <h3>{title}</h3>
          <GuidedPlayer
            room={room}
            src={recording || "/closed/guides/arrive.mp3"}
            bookmark={bookmark}
            onPlay={() => {
              if (logged.current) return;
              logged.current = true;
              onPractice(recording ? "Voice guide" : "Arrive");
            }}
          />
          {local && (
            <button
              className={css.primary}
              onClick={() => {
                warn("");
                edit(true);
              }}
            >
              {recording ? "Edit script" : "Create your own"}
            </button>
          )}
          <a
            className={css.secondary}
            href={recording || "/closed/guides/arrive.mp3"}
            download={recording ? "Closed-guide.wav" : "Closed-Arrive.mp3"}
          >
            Download voice · {recording ? "WAV" : "MP3"}
          </a>
          {recording && (
            <p>
              Download this take to keep it before leaving or recording again.
            </p>
          )}
          {!local && <p>Open Closed on your Mac to record a new guide.</p>}
        </>
      )}
    </section>
  );
}
