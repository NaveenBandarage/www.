import { useMotionStyle } from "./motion";
import { useCardExpansion, useCardFocus } from "./useCardExpansion";
import { cue } from "./cues";
import { AnimatePresence, m } from "framer-motion";
import Bloom from "./Bloom";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import RoomAudio from "./audio";
import {
  clamp,
  layerKey,
  limit,
  place,
  presets,
  sounds,
  zen,
  type Layer,
  type Preset,
  type Sound,
} from "./library";
import {
  keys,
  readCounts,
  readSaved,
  sameMix,
  shareHash,
  sharedMix,
} from "./rooms";
import Icon from "./Icon";
import DockMark from "./DockMark";
import Overlay from "./Overlay";
import Practice from "./Practice";
import Presets from "./Presets";
import RoomSound from "./RoomSound";
import Wheel from "./Wheel";
import Transport from "./Transport";
import css from "./room.module.css";

type Panel = "wheel" | "presets" | "practice" | "invitation" | null;
const center = { x: 50, y: 50 };
const positions = [
  center,
  { x: 74, y: 70 },
  { x: 25, y: 31 },
  { x: 71, y: 22 },
  { x: 29, y: 77 },
  { x: 83, y: 49 },
  { x: 12, y: 55 },
  { x: 49, y: 16 },
  { x: 51, y: 89 },
  { x: 28, y: 53 },
];

function RoomSurface({
  origin,
  children,
}: {
  origin?: HTMLElement;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useCardFocus(ref, origin);
  useCardExpansion(ref, origin);
  return (
    <m.div className={css.roomSurface} tabIndex={-1} ref={ref}>
      {children}
    </m.div>
  );
}

export default function Closed() {
  const [roomCard, setRoomCard] = useState<HTMLElement>();
  const { glide } = useMotionStyle();
  const [layers, setLayers] = useState<Layer[]>([]);
  const [title, setTitle] = useState("");
  const [saved, setSaved] = useState<Preset[]>([]);
  const [counts, setCounts] = useState(new Map<string, number>());
  const [panel, setPanel] = useState<Panel>("practice");
  const [launch, setLaunch] = useState(true);
  const [selected, select] = useState<string | null>(null);
  const [vibe, setVibe] = useState("Standard");
  const [light, setLight] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [preview, listen] = useState<Sound | null>(null);
  const [audition, hear] = useState<Layer[] | null>(null);
  const [volume, setVolume] = useState(60);
  const changedVolume = useRef(false);
  const [shareURL, setShareURL] = useState("");
  const [deadline, setDeadline] = useState(0);
  const pausedMs = useRef(0);
  const roomPlaying = playing && panel !== "practice";
  const [seconds, setSeconds] = useState(0);
  const [notice, notify] = useState("");
  const [failed, setFailed] = useState<Sound | null>(null);
  const audio = useRef<RoomAudio>();
  const target = useRef(center);
  const birth = useRef<{ key: string; x: number; y: number }>();
  const trash = useRef<HTMLButtonElement>(null);
  const follower = useRef<HTMLSpanElement>(null);
  const empty = !layers.length;
  const stored = saved.find((p) => sameMix(p.layers, layers));
  const name = title || stored?.name || "";

  const returnToToday = useCallback(() => {
    cue("navigate", true);
    select(null);
    setPanel("practice");
    setRoomCard(undefined);
  }, []);

  const unlock = useCallback(() => {
    try {
      if (!audio.current)
        audio.current = new RoomAudio((sound) => {
          if (sound) setFailed(sound);
          else {
            setPlaying(false);
            notify("Tap play to resume sound.");
          }
        });
      else audio.current.resume();
      return true;
    } catch {
      notify("Audio is unavailable in this browser.");
      return false;
    }
  }, []);
  const close = useCallback(() => {
    listen(null);
    hear(null);
    setPanel(null);
    select(null);
  }, []);
  useEffect(() => {
    const restore = () => {
      setSaved(readSaved());
      setCounts(readCounts());
    };
    restore();
    try {
      setLight(localStorage.getItem(keys.theme) === "light");
      const value = localStorage.getItem(keys.volume);
      if (value !== null && Number.isFinite(+value)) setVolume(clamp(+value));
    } catch {
      /* Storage is optional. */
    }
    function shared() {
      if (location.hash === "#room") {
        close();
        return;
      }
      if (!location.hash.startsWith("#mix=")) return;
      const mix = sharedMix(location.hash);
      if (!mix) {
        notify("This mix link is incomplete.");
        return;
      }
      close();
      setPlaying(false);
      pausedMs.current = 0;
      setDeadline(0);
      setSeconds(0);
      setLayers(mix.layers);
      setTitle(mix.name);
      setPanel("invitation");
    }
    shared();
    window.addEventListener("hashchange", shared);
    window.addEventListener("storage", restore);
    return () => {
      window.removeEventListener("hashchange", shared);
      window.removeEventListener("storage", restore);
      audio.current?.close();
      audio.current = undefined;
    };
  }, [close]);

  useEffect(() => {
    if (panel !== "practice") setLaunch(false);
  }, [panel]);
  useEffect(() => {
    audio.current?.sync(
      layers,
      preview,
      volume,
      roomPlaying,
      audition,
      panel === "wheel" || panel === "presets",
      target.current,
    );
  }, [layers, preview, volume, roomPlaying, panel, audition]);

  useEffect(() => {
    if (!changedVolume.current) return;
    const wait = setTimeout(() => {
      try {
        localStorage.setItem(keys.volume, String(volume));
      } catch {
        /* Session only. */
      }
    }, 150);
    return () => clearTimeout(wait);
  }, [volume]);

  useEffect(() => {
    if (
      failed &&
      failed !== preview &&
      !(audition ?? layers).some((layer) => layer.sound === failed)
    )
      setFailed(null);
  }, [failed, preview, audition, layers]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.key !== "Escape" ||
        document.querySelector("dialog[open]")
      )
        return;
      if (roomCard && panel === null && !selected) returnToToday();
      else close();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [close, panel, roomCard, selected, returnToToday]);
  useEffect(() => {
    // Keep sub-second precision through repeated pauses, including time
    // spent on Today while the sound room is silent.
    if (!roomPlaying && deadline) {
      pausedMs.current = Math.max(0, deadline - Date.now());
      setSeconds(Math.ceil(pausedMs.current / 1000));
      setDeadline(0);
      return;
    }
    if (roomPlaying && pausedMs.current) {
      setDeadline(Date.now() + pausedMs.current);
      pausedMs.current = 0;
      return;
    }
    audio.current?.endAt(deadline);
    if (!deadline) return;
    function tick() {
      const left = Math.ceil((deadline - Date.now()) / 1000);
      if (left <= 0) {
        setPlaying(false);
        setDeadline(0);
        listen(null);
        hear(null);
        setPanel((value) => (value === "wheel" ? null : value));
        notify("Timer finished");
      }
      setSeconds(Math.max(0, left));
    }
    tick();
    const interval = setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline, roomPlaying]);

  function timer(minutes: number) {
    pausedMs.current = 0;
    setSeconds(minutes * 60);
    setDeadline(minutes ? Date.now() + minutes * 60000 : 0);
    if (minutes) setPlaying(unlock());
  }
  function openWheel(position?: typeof center) {
    if (layers.length >= limit) {
      notify(`Up to ${limit} sounds per room`);
      return;
    }
    target.current =
      position ??
      positions.find(
        (p) => !layers.some((l) => Math.hypot(l.x - p.x, l.y - p.y) < 18),
      ) ??
      center;
    unlock();
    select(null);
    setPanel("wheel");
  }
  function openAt(e: React.MouseEvent<HTMLElement>) {
    const area = e.currentTarget.getBoundingClientRect();
    openWheel({
      x: clamp(
        ((e.clientX - area.left) * 100) / area.width,
        2400 / area.width,
        100 - 2400 / area.width,
      ),
      y: clamp(
        ((e.clientY - area.top) * 100) / area.height,
        3200 / area.height,
        100 - 3200 / area.height,
      ),
    });
  }
  function openLibrary() {
    unlock();
    select(null);
    setPanel("presets");
  }
  function store(items: Preset[]) {
    try {
      localStorage.setItem(keys.presets, JSON.stringify(items));
      setSaved(items);
      return true;
    } catch {
      return false;
    }
  }
  function save() {
    if (stored) {
      openLibrary();
      return;
    }
    if (store([{ name, layers }, ...saved])) notify("Saved to my presets");
    else notify("Unable to save. Check browser storage.");
  }
  function load(mix: Preset) {
    birth.current = undefined;
    close();
    setFailed(null);
    setLayers(mix.layers);
    setTitle(mix.name);
    if (!mix.layers.length) timer(0);
    if (location.hash.startsWith("#mix="))
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    const play = !!mix.layers.length && unlock();
    setPlaying(play);
    if (mix.name && play) {
      const next = new Map(counts);
      next.set(mix.name, (next.get(mix.name) ?? 0) + 1);
      setCounts(next);
      try {
        localStorage.setItem(keys.counts, JSON.stringify(Array.from(next)));
      } catch {
        /* Session only. */
      }
    }
  }
  function choose(sound: Sound, from: { x: number; y: number }) {
    const { x, y } = target.current;
    const added = place(layers, sound, x, y);
    load({ name: "", layers: [...layers, added] });
    birth.current = {
      key: layerKey(added),
      x: from.x - (innerWidth * x) / 100,
      y: from.y - (innerHeight * y) / 100,
    };
  }
  function update(layer: Layer) {
    setLayers((items) =>
      items.map((l) => (layerKey(l) === layerKey(layer) ? layer : l)),
    );
    setTitle("");
  }
  function remove(layer: Layer) {
    const next = layers.filter((l) => l !== layer);
    if (!next.length) load({ name: "", layers: [] });
    else {
      setLayers(next);
      setTitle("");
      select(null);
    }
  }
  async function share(item: Preset) {
    const url =
      location.origin + location.pathname + shareHash(item.layers, item.name);
    try {
      await navigator.clipboard.writeText(url);
      notify("Mix link copied");
    } catch {
      setShareURL(url);
    }
  }
  const room = { name, layers };
  const active = panel === null;
  const message = failed ? (
    <button
      className={css.notice}
      onClick={() => {
        setFailed(null);
        unlock();
        setLayers([...layers]);
      }}
    >
      Retry {sounds[failed][0]}
    </button>
  ) : notice ? (
    <div role="status" className={css.notice}>
      {notice}
    </div>
  ) : null;

  return (
    <main
      className={css.room}
      data-light={light}
      data-glide={glide}
      data-ui-sound="off"
      data-choosing={panel === "wheel"}
      aria-label="Closed meditation room"
    >
      {(panel === "practice" || roomCard) && (
        <Practice
          launch={launch}
          onClose={(card) => {
            setRoomCard(card);
            close();
          }}
          soundscape={empty ? zen : room}
          onTimer={(minutes, card) => {
            setRoomCard(card);
            if (empty) load(zen);
            else close();
            timer(minutes);
          }}
        />
      )}
      <AnimatePresence>
        {panel !== "practice" && (
          <RoomSurface origin={roomCard}>
            {empty ? (
              <>
                <div
                  className={css.halo}
                  aria-hidden="true"
                  data-hidden={panel === "wheel"}
                >
                  <Bloom sound="kalimba" />
                </div>
                {active && (
                  <>
                    <button
                      tabIndex={-1}
                      aria-label="Place a sound"
                      className={css.startCanvas}
                      onClick={openAt}
                    />
                    <div className={css.caption}>
                      <h1>Meditation room</h1>Open windows into new worlds
                      <br />
                      relax with their soundscapes
                    </div>
                    <button className={css.first} onClick={() => openWheel()}>
                      <span>
                        <Icon name="plus" size={24} />
                      </span>
                      Add your first sound
                    </button>
                    <button className={css.homePresets} onClick={openLibrary}>
                      Presets <sup>{presets.length}</sup>
                    </button>
                  </>
                )}
              </>
            ) : (
              <div
                className={css.canvas}
                data-from-card={!!roomCard}
                data-paused={!playing}
                data-panel={panel}
                onPointerMove={(e) => {
                  if (e.pointerType !== "mouse" || !follower.current) return;
                  follower.current.hidden = e.target !== e.currentTarget;
                  follower.current.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
                }}
                onPointerLeave={() => {
                  if (follower.current) follower.current.hidden = true;
                }}
                onClick={(e) => {
                  if (e.target !== e.currentTarget) return;
                  openAt(e);
                }}
              >
                <span id="room-help" className="sr-only">
                  Drag to move a sound. Drag its edge or pinch to resize. Use
                  the arrow keys to move it, plus and minus to change volume,
                  and Delete to remove it.
                </span>
                {layers.map((layer, index) => (
                  <RoomSound
                    key={layerKey(layer)}
                    layer={layer}
                    from={
                      birth.current?.key === layerKey(layer)
                        ? birth.current
                        : undefined
                    }
                    index={index}
                    selected={selected === layerKey(layer)}
                    select={(active = true) =>
                      select(active ? layerKey(layer) : null)
                    }
                    update={update}
                    audition={(next) => audio.current?.adjust(next)}
                    trash={trash}
                    remove={() => remove(layer)}
                  />
                ))}
                {(active || panel === "wheel") && name && (
                  <h1 className={css.roomTitle}>{name}</h1>
                )}
                {active && (
                  <span
                    ref={follower}
                    className={css.follower}
                    aria-hidden="true"
                    hidden
                  >
                    <Icon name="plus" />
                  </span>
                )}
              </div>
            )}
            {(active || panel === "wheel") && (
              <>
                {active && (
                  <button
                    aria-label="Today"
                    className={css.practiceLink}
                    data-mixing={!empty}
                    onClick={returnToToday}
                  >
                    <DockMark name="today" />
                    <span>Today</span>
                  </button>
                )}
                {!empty && (
                  <Transport
                    playing={playing}
                    play={() => {
                      select(null);
                      setPlaying(!playing && unlock());
                    }}
                    volume={volume}
                    setVolume={(value) => {
                      changedVolume.current = true;
                      setVolume(value);
                    }}
                    seconds={seconds}
                    setTimer={timer}
                    trash={trash}
                    clear={() => load({ layers: [], name: "" })}
                    save={save}
                    saved={!!stored}
                    named={!!name}
                    share={() => share(room)}
                    add={() => openWheel()}
                    library={openLibrary}
                    dismiss={() => select(null)}
                  />
                )}
              </>
            )}
            <AnimatePresence>
              {panel === "wheel" && (
                <Wheel
                  key="wheel"
                  message={message}
                  preview={preview}
                  listen={listen}
                  choose={choose}
                  close={close}
                  vibe={vibe}
                  setVibe={setVibe}
                  first={empty}
                  position={target.current}
                />
              )}
              {panel === "invitation" && (
                <Overlay
                  key="invitation"
                  label="Shared meditation room"
                  close={close}
                >
                  <button className={css.invite} onClick={() => load(room)}>
                    enter the meditation room
                  </button>
                </Overlay>
              )}
              {panel === "presets" && (
                <Presets
                  key="presets"
                  light={light}
                  toggleLight={() => {
                    setLight(!light);
                    try {
                      localStorage.setItem(
                        keys.theme,
                        light ? "dark" : "light",
                      );
                    } catch {
                      /* Session only. */
                    }
                  }}
                  room={room}
                  saved={saved}
                  counts={counts}
                  store={store}
                  hear={hear}
                  share={share}
                  load={load}
                  close={close}
                  message={message}
                />
              )}
            </AnimatePresence>
          </RoomSurface>
        )}
      </AnimatePresence>
      {shareURL && (
        <Overlay
          label="Share mix"
          className={css.share}
          close={() => setShareURL("")}
        >
          <div>
            <label htmlFor="shareURL">Mix link</label>
            <input
              id="shareURL"
              readOnly
              autoFocus
              value={shareURL}
              onFocus={(e) => e.target.select()}
            />
            <button className={css.pill} onClick={() => setShareURL("")}>
              Done
            </button>
          </div>
        </Overlay>
      )}
      {panel !== "presets" && panel !== "wheel" && message}
    </main>
  );
}
