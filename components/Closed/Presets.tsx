import { useState, useRef, useEffect } from "react";
import { m, useIsPresent } from "framer-motion";
import { useMotionStyle, glideEase } from "./motion";
import Icon from "./Icon";
import Profile, { readListener } from "./Profile";
import Overlay from "./Overlay";
import Bloom from "./Bloom";
import {
  diameter,
  layerKey,
  presets,
  popularPresets,
  referenceListens,
  type Layer,
  type Preset,
} from "./library";
import { sameMix } from "./rooms";
import css from "./room.module.css";
import sheet from "./presets.module.css";

interface PresetProps {
  light: boolean;
  toggleLight: () => void;
  room: Preset;
  message: React.ReactNode;
  saved: Preset[];
  counts: Map<string, number>;
  store: (items: Preset[]) => boolean;
  load: (item: Preset) => void;
  hear: (mix: Layer[] | null) => void;
  share: (room: Preset) => void;
  close: () => void;
}

export function Miniature({ layers }: { layers: Layer[] }) {
  return (
    <span className={sheet.map} aria-hidden="true">
      {layers.map((l) => (
        <span
          key={layerKey(l)}
          className={sheet.dot}
          style={{
            left: l.x + "%",
            top: l.y + "%",
            width: diameter(l) * 79 + "%",
            aspectRatio: String(1 / (l.aspect ?? 1)),
          }}
        >
          <Bloom sound={l.sound} />
        </span>
      ))}
    </span>
  );
}

export default function Presets({
  light,
  toggleLight,
  room,
  saved,
  counts,
  store,
  load,
  hear,
  share,
  close,
  message,
}: PresetProps) {
  const present = useIsPresent();
  const { glide, reduced } = useMotionStyle();
  const [view, setView] = useState<"all" | "mine" | "profile">("all");
  const mine = view === "mine";
  const profile = view === "profile";
  const [listener, setListener] = useState(readListener);
  const [expanded, setExpanded] = useState({ popular: false, all: false });
  const [focused, setFocused] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [touch, setTouch] = useState(false);
  const delay = useRef<ReturnType<typeof setTimeout>>();
  const scroll = useRef<HTMLDivElement>(null);
  const hasRoom = room.layers.length > 0;
  const savedRoom = saved.some((p) => sameMix(p.layers, room.layers));
  const canSave = hasRoom && !savedRoom;

  useEffect(() => () => clearTimeout(delay.current), [present]);
  function preview(id: string | null, item?: Preset) {
    clearTimeout(delay.current);
    if (!present) return;
    setFocused(id);
    if (!item) hear(null);
    else delay.current = setTimeout(() => hear(item.layers), touch ? 0 : 180);
  }
  function changeView(next: typeof view) {
    preview(null);
    setView(next);
    setDeleting(null);
    setName(null);
    setError(false);
    scroll.current?.scrollTo(0, 0);
  }
  function tile(item: Preset, i: number, group: "mine" | "popular" | "all") {
    const id = group + i;
    const active = focused === id;
    const local = counts.get(item.name) ?? 0;
    const baseline = referenceListens.get(item);
    const count = baseline ?? local;
    const description =
      baseline === undefined
        ? `${local} listens on this device`
        : `${baseline} listens in the reference snapshot, ${local} on this device`;
    return (
      <div key={id} className={sheet.tile}>
        <button
          className={sheet.item}
          aria-label={item.name}
          aria-pressed={active}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") {
              setTouch(false);
              preview(id, item);
            }
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse" && active) preview(null);
          }}
          onPointerDown={(e) => setTouch(e.pointerType !== "mouse")}
          onFocus={(e) => {
            if (e.target.matches(":focus-visible")) preview(id, item);
          }}
          onBlur={() => {
            if (!touch && active) preview(null);
          }}
          onClick={(e) => {
            if (touch && e.detail && !active) {
              preview(id, item);
              return;
            }
            clearTimeout(delay.current);
            load(item);
          }}
        >
          <Miniature layers={item.layers} />
          <span className={sheet.title}>{item.name}</span>
          {active && touch ? (
            <span className={sheet.count}>Tap to open</span>
          ) : (
            <span
              className={sheet.count}
              aria-label={description}
              title={description}
            >
              {count}
            </span>
          )}
        </button>
        {group === "mine" && (
          <div className={sheet.actions}>
            {deleting === i ? (
              <>
                <button
                  aria-label="Cancel deletion"
                  onClick={() => setDeleting(null)}
                >
                  <Icon name="close" size={14} />
                </button>
                <button
                  onClick={() => {
                    preview(null);
                    setError(!store(saved.filter((_, j) => i !== j)));
                    setDeleting(null);
                  }}
                >
                  Delete
                </button>
              </>
            ) : (
              <>
                <button
                  aria-label={`Copy link to ${item.name}`}
                  onClick={() => share(item)}
                >
                  <Icon name="link" size={15} />
                </button>
                <button
                  aria-label={`Delete ${item.name}`}
                  onClick={() => setDeleting(i)}
                >
                  <Icon name="trash" size={14} />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  }
  return (
    <Overlay label="Presets" className={sheet.shade} close={close}>
      <m.div
        className={sheet.panel}
        initial={
          reduced ? false : { transform: "translateY(16px) scale(0.95)" }
        }
        animate={{ transform: "translateY(0px) scale(1)" }}
        exit={
          reduced
            ? undefined
            : {
                transform: "translateY(16px) scale(0.95)",
                transition: { duration: 0.16 },
              }
        }
        transition={{
          duration: reduced ? 0 : glide ? 0.3 : 0.25,
          ease: glide ? glideEase : [0.23, 1, 0.32, 1],
        }}
      >
        <button
          className={sheet.profile}
          aria-label={view === "all" ? "Profile" : "All presets"}
          onClick={() => changeView(view === "all" ? "profile" : "all")}
        >
          {view === "all" && listener.name ? (
            <span>{Array.from(listener.name)[0].toLocaleUpperCase()}</span>
          ) : (
            <Icon name={view === "all" ? "profile" : "back"} size={18} />
          )}
        </button>
        <div ref={scroll} className={sheet.body}>
          {profile ? (
            <Profile
              listener={listener}
              light={light}
              toggleLight={toggleLight}
              listens={Array.from(counts.values()).reduce(
                (sum, n) => sum + n,
                0,
              )}
              onMine={() => changeView("mine")}
              onSave={(value) => {
                setListener(value);
                changeView("all");
              }}
            />
          ) : (
            <>
              {(mine || hasRoom || saved.length > 0) && (
                <section className={sheet.group}>
                  <h2>
                    {mine ? (
                      "My presets"
                    ) : (
                      <button onClick={() => changeView("mine")}>
                        My presets
                      </button>
                    )}
                  </h2>
                  {error && (
                    <p role="alert">Unable to save. Check browser storage.</p>
                  )}
                  {name !== null ? (
                    <form
                      className={sheet.form}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const title = name.trim();
                        if (!title) return;
                        const success = store([
                          { name: title, layers: room.layers },
                          ...saved,
                        ]);
                        setError(!success);
                        if (success) {
                          setDeleting(null);
                          setName(null);
                        }
                      }}
                    >
                      <Miniature layers={room.layers} />
                      <input
                        autoFocus
                        aria-label="Preset name"
                        placeholder="Name this room"
                        value={name}
                        maxLength={44}
                        onChange={(e) => setName(e.target.value)}
                      />
                      <div>
                        <button
                          type="button"
                          className={css.pill}
                          onClick={() => setName(null)}
                        >
                          Cancel
                        </button>
                        <button className={css.pill} disabled={!name.trim()}>
                          Save
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className={sheet.grid}>
                      {canSave && (
                        <button
                          className={sheet.save}
                          onClick={() => {
                            preview(null);
                            setName(room.name);
                            setDeleting(null);
                          }}
                        >
                          <span className={sheet.current}>
                            <Miniature layers={room.layers} />
                            <span className={sheet.plus}>
                              <Icon name="plus" size={18} />
                            </span>
                          </span>
                          <span className={sheet.title}>Save mine</span>
                        </button>
                      )}
                      {saved.map((item, i) => tile(item, i, "mine"))}
                    </div>
                  )}
                  {mine && !saved.length && !hasRoom && (
                    <p>
                      Add sounds to your room, then come back to save your first
                      mix.
                    </p>
                  )}
                  {mine && (
                    <p>
                      Saved on this device. The numbers below each room count
                      your listens here.
                    </p>
                  )}
                </section>
              )}
              {!mine &&
                (["popular", "all"] as const).map((group) => {
                  const list = group === "popular" ? popularPresets : presets;
                  return (
                    <section key={group} className={sheet.group}>
                      <h2>
                        {group === "popular"
                          ? "Popular presets"
                          : "All presets"}
                      </h2>
                      <div className={sheet.grid}>
                        {list
                          .slice(0, expanded[group] ? list.length : 6)
                          .map((item, i) => tile(item, i, group))}
                      </div>
                      {!expanded[group] && (
                        <button
                          className={sheet.more}
                          aria-label={
                            group === "popular"
                              ? "Show more popular presets"
                              : "Show more presets"
                          }
                          onClick={() => {
                            preview(null);
                            setExpanded({ ...expanded, [group]: true });
                          }}
                        >
                          <Icon name="plus" />
                        </button>
                      )}
                    </section>
                  );
                })}
              {canSave && !room.name && (
                <button className={css.pill} onClick={() => share(room)}>
                  <Icon name="link" size={17} /> Copy mix link
                </button>
              )}
              <p>
                Based on{" "}
                <a
                  href="https://meditate.humansize.de/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Meditation Room by Humansize
                </a>
              </p>
            </>
          )}
        </div>
      </m.div>
      <button
        className={sheet.close}
        onClick={profile ? () => changeView("all") : close}
        aria-label={profile ? "Back to presets" : "Close presets"}
      >
        <Icon name={profile ? "back" : "close"} size={21} />
      </button>
      {message}
    </Overlay>
  );
}
