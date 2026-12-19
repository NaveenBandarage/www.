import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import useReducedMotion from "../../lib/useReducedMotion";
import { thumbstick } from "./steering";
import { play } from "./game";
import { soundtrack } from "./audio";
import { residents } from "./residents";
import { stops } from "./navigation";
import styles from "./explore.module.css";

function Icon({
  name,
}: {
  name: "back" | "map" | "music" | "jump" | "close" | "mute";
}) {
  const d = {
    back: "M20 12H4m7-7-7 7 7 7",
    map: "M12 2a10 10 0 1 0 .01 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20",
    close: "M5 5l14 14M19 5 5 19",
    music:
      "M9 17V6l11-3v12M9 10l11-3M9 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 15a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0",
    mute: "M9 17V6l11-3v12M9 10l11-3M9 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 15a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M3 3l18 18",
    jump: "M12 17V3m-7 7 7-7 7 7M5 21h14",
  };
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
      aria-hidden="true"
    >
      <path d={d[name]} />
    </svg>
  );
}

export default function Explore() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<ReturnType<typeof play>>();
  const audio = useRef<ReturnType<typeof soundtrack>>();
  const [music, setMusic] = useState(false);
  const [district, setDistrict] = useState(stops[0].name);
  const [found, setFound] = useState<string[]>([]);
  const count = found.length;
  const [guide, setGuide] = useState(-1);
  const guideArrow = useRef<SVGSVGElement>(null);
  const here = useRef<HTMLSpanElement>(null);
  const labels = useRef<HTMLButtonElement[]>([]);
  const [toast, setToast] = useState("");
  const [map, setMap] = useState(false);
  const [moved, setMoved] = useState(false);
  const marker = useRef<HTMLButtonElement>(null);
  const [talk, setTalk] = useState<{
    id: number;
    line: string;
    last: boolean;
  } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [lost, setLost] = useState(false);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let target = -1;
    const el = canvas.current;
    try {
      setTalk(null);
      dialog.current?.close();
      setDistrict(stops[0].name);
      setFound([]);
      setGuide(-1);
      setMap(false);
      setToast("");
      game.current = play(el, {
        district: setDistrict,
        graphicsLost: setLost,
        overview: setMap,
        label: (i, x, y, visible) => {
          const label = i < 0 ? here.current : labels.current[i];
          if (!label) return;
          if (label.hidden === visible) label.hidden = !visible;
          if (!visible) return;
          label.style.left = x.toFixed(1) + "px";
          label.style.top = y.toFixed(1) + "px";
        },
        guidance: (i, bearing) => {
          if (i !== target) {
            target = i;
            setGuide(i);
          }
          const arrow = guideArrow.current;
          if (arrow)
            arrow.style.transform = "rotate(" + bearing.toFixed(4) + "rad)";
        },
        moved: () => setMoved(true),
        marker: (id, x, y, near) => {
          const el = marker.current;
          if (!el) return;
          el.hidden = id < 0;
          if (id < 0) return;
          if (el.disabled === near) el.disabled = !near;
          if (el.dataset.id !== String(id)) {
            el.dataset.id = String(id);
            el.setAttribute(
              "aria-label",
              "Talk to " + residents[id].name + " (F)",
            );
          }
          el.style.left =
            "clamp(50px," + (x * 100).toFixed(2) + "%,100% - 50px)";
          el.style.top =
            "clamp(104px," + (y * 100).toFixed(2) + "%,100% - 120px)";
        },
        dialogue: (id, line, last) => {
          if (id < 0) dialog.current?.close();
          setTalk(id < 0 ? null : { id, line, last });
        },
        footfall: (district, speed, impact) =>
          audio.current?.footfall(district, speed, impact),
        collect: (name, n) => {
          audio.current?.token(n === stops.length);
          setFound((list) => [...list, name]);
          setToast(
            n === stops.length
              ? "All six tokens! Keep exploring."
              : name + " token found!",
          );
          clearTimeout(timer);
          timer = setTimeout(() => setToast(""), 2400);
        },
      });
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    return () => {
      clearTimeout(timer);
      game.current?.dispose();
      audio.current?.stop();
    };
  }, []);
  useEffect(() => {
    game.current?.motion(reduced);
  }, [reduced]);
  useEffect(() => {
    if (talk && !dialog.current.open) dialog.current.showModal();
  }, [talk]);
  function toggleMusic() {
    if (audio.current) {
      audio.current.stop();
      audio.current = undefined;
    } else if (window.AudioContext) audio.current = soundtrack();
    setMusic(Boolean(audio.current));
    canvas.current.focus({ preventScroll: true });
  }
  function stick(e: PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    if (e.type === "pointerdown") el.setPointerCapture(e.pointerId);
    else if (!el.hasPointerCapture(e.pointerId)) return;
    const box = el.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 2 - 1,
      y = ((e.clientY - box.top) / box.height) * 2 - 1;
    const axis = thumbstick(x, -y);
    game.current?.stick(axis.x, axis.y, axis.run);
    const radius = 24 + 13 * axis.run;
    el.style.setProperty("--x", axis.x * radius + "px");
    el.style.setProperty("--y", -axis.y * radius + "px");
    el.style.setProperty("--run", axis.run.toFixed(2));
  }
  return (
    <div
      className={styles.stage}
      data-talking={Boolean(talk)}
      data-lenis-prevent
    >
      <canvas
        className={styles.world}
        ref={canvas}
        tabIndex={0}
        aria-label="Explore New York. Move with WASD or arrows, drag or use Q and E to look around, Shift to run, Space to jump, F to talk, M for the globe."
      />
      <div className={styles.grain} />
      <div className={styles.street}>
        <Link
          href="/fun"
          className={styles.button}
          title="Back to Fun"
          aria-label="Back to Fun"
        >
          <Icon name="back" />
        </Link>
        <h1 aria-live="polite">{map ? "New York City" : district}</h1>
      </div>
      {lost && (
        <div role="status" className={styles.error}>
          Graphics paused. Waiting for the view to return…
          <button onClick={() => window.location.reload()}>Restart game</button>
        </div>
      )}
      {failed ? (
        <div role="alert" className={styles.error}>
          Explore needs WebGL 2. Check that hardware acceleration is enabled,
          then reload.
          <button onClick={() => window.location.reload()}>Reload</button>
        </div>
      ) : (
        <>
          <button
            className={styles.prompt}
            hidden
            ref={marker}
            onClick={() => game.current?.nextLine()}
            aria-label="Talk"
          >
            <span aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <kbd>F</kbd>
          </button>
          <dialog
            ref={dialog}
            className={styles.dialogue}
            aria-labelledby="local-name"
            onCancel={(e) => {
              e.preventDefault();
              game.current?.endTalk();
            }}
          >
            {talk && (
              <>
                <h2
                  id="local-name"
                  style={{ backgroundColor: residents[talk.id].color }}
                >
                  {residents[talk.id].name}
                </h2>
                <button
                  className={styles.continue}
                  onClick={() => game.current?.nextLine()}
                >
                  <span aria-live="polite">{talk.line}</span>
                  <span
                    className={styles.advance}
                    aria-label={talk.last ? "Finish" : "Next"}
                  >
                    {talk.last ? "✓" : "▶"}
                  </span>
                </button>
                <button
                  className={styles.leave}
                  aria-label="Leave conversation"
                  onClick={() => game.current?.endTalk()}
                >
                  <Icon name="close" />
                </button>
              </>
            )}
          </dialog>
          <div className={styles.tools}>
            <button
              className={styles.tokens}
              onClick={() => {
                game.current.toggleMap();
                canvas.current.focus();
              }}
              aria-label={
                count + " of " + stops.length + " subway tokens. Toggle globe"
              }
              title="Collect one subway token in each neighborhood"
            >
              <span aria-hidden="true">Y</span>
              {count} / {stops.length}
            </button>
            <button
              className={styles.button}
              onClick={toggleMusic}
              aria-label="Music and sound effects"
              aria-pressed={music}
              title={music ? "Mute audio" : "Play music and sound effects"}
            >
              <Icon name={music ? "music" : "mute"} />
            </button>
            <button
              className={styles.button}
              onClick={() => {
                game.current.toggleMap();
                canvas.current.focus();
              }}
              title={map ? "Back to street (M)" : "View globe (M)"}
              aria-label={map ? "Back to street" : "View globe"}
              aria-pressed={map}
            >
              <Icon name={map ? "close" : "map"} />
            </button>
          </div>
          <div role="status" className={styles.notice}>
            {!map && !talk && toast}
          </div>
          {!talk && !map && !toast && guide >= 0 && (
            <button
              className={styles.guide}
              onClick={() => game.current?.guide(-1)}
              aria-label={`Stop directions to ${stops[guide].name}`}
              title="Stop directions (Esc)"
            >
              <svg
                ref={guideArrow}
                width="23"
                height="23"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M12 2 3 21 12 17 21 21Z"
                  fill="#e25d43"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
              {stops[guide].name} <span aria-hidden="true">×</span>
            </button>
          )}
          {talk ? null : map ? (
            <>
              <span
                aria-hidden="true"
                hidden
                className={styles.pin}
                ref={here}
              />
              {stops.map(({ name }, i) => {
                const collected = found.includes(name);
                return (
                  <button
                    key={name}
                    ref={(node) => {
                      labels.current[i] = node;
                    }}
                    hidden
                    className={styles.destination}
                    aria-label={`Directions to ${name}. ${collected ? "Token found. Visit " + residents[i].name : "Find the subway token"}`}
                    title={
                      collected
                        ? "Visit " + residents[i].name
                        : "Find the " + name + " token"
                    }
                    data-found={collected}
                    onClick={() => game.current?.guide(i)}
                  >
                    <span aria-hidden="true">{collected ? "✓" : "Y"}</span>
                    {name}
                  </button>
                );
              })}
              <div className={styles.mapHelp}>
                <b>Drag to spin · Red marks your spot</b>
                {count === stops.length
                  ? "All six tokens found! Pick a stop to visit a local."
                  : "Pick a neighborhood for directions."}
              </div>
            </>
          ) : (
            <>
              <div className={styles.hints} data-moved={moved}>
                <span>
                  <kbd>WASD</kbd> Move
                </span>
                <span>
                  <kbd>Drag</kbd> Look
                </span>
                <span>
                  <kbd>Space</kbd> Jump
                </span>
                <span>
                  <kbd>Shift</kbd> Run
                </span>
              </div>
              <div
                className={styles.stick}
                title="Drag to walk. Pull farther to run."
                onPointerDown={stick}
                onPointerMove={stick}
                onLostPointerCapture={(e) => {
                  game.current.stick(0, 0);
                  e.currentTarget.removeAttribute("style");
                }}
              />
              <button
                className={styles.jump}
                onPointerDown={() => game.current.jump()}
                onClick={(e) => {
                  if (e.detail === 0) game.current.jump();
                }}
                aria-label="Jump"
              >
                <Icon name="jump" />
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
