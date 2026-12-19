import { useRef, type CSSProperties, type PointerEvent } from "react";
import { m } from "framer-motion";
import { useMotionStyle, glideEase } from "./motion";
import { clamp, diameter, resizedVolume, sounds, type Layer } from "./library";
import Bloom from "./Bloom";
import Icon from "./Icon";
import css from "./room.module.css";

interface RoomSoundProps {
  layer: Layer;
  from?: Point;
  index: number;
  selected: boolean;
  select: (active?: boolean) => void;
  update: (layer: Layer) => void;
  audition: (layer: Layer) => void;
  remove: () => void;
  trash: React.RefObject<HTMLButtonElement>;
}
interface Point {
  x: number;
  y: number;
}
interface Gesture {
  points: Map<number, Point>;
  start: Point;
  origin: Layer;
  current: Layer;
  area: DOMRect;
  resize: boolean;
  edge?: { center: Point; radius: number };
  span?: number;
}
const size = (l: Layer) => `max(44px,calc(var(--room-size) * ${diameter(l)}))`;
const point = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

export default function RoomSound({
  layer,
  from,
  index,
  selected,
  select,
  update,
  audition,
  remove,
  trash,
}: RoomSoundProps) {
  const ref = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLOutputElement>(null);
  const drag = useRef<Gesture>();
  const { glide, reduced } = useMotionStyle();
  const flip = layer.y > 58;
  const name = sounds[layer.sound][0];
  const label = layer.copy ? `${name} ${layer.copy + 1}` : name;

  // Project the pointer onto the ellipse, so the grip follows even a tall,
  // narrow sound and the resize gesture works from any direction.
  function trace(e: PointerEvent<HTMLButtonElement>, resizing = false) {
    const node = ref.current;
    if (!node || e.pointerType !== "mouse") return;
    const rect = node.getBoundingClientRect();
    const center = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    const dx = e.clientX - center.x,
      dy = e.clientY - center.y;
    const angle = Math.atan2(dy / rect.height, dx / rect.width);
    const x = Math.cos(angle),
      y = Math.sin(angle);
    const radius = Math.hypot(x * rect.width, y * rect.height) / 2;
    const rim = resizing || Math.hypot(dx, dy) > Math.max(16, radius - 24);
    node.dataset.mouse = rim ? "edge" : "inside";
    node.style.setProperty("--grip-x", 50 + 50 * x + "%");
    node.style.setProperty("--grip-y", 50 + 50 * y + "%");
    node.style.setProperty("--pointer-x", dx + "px");
    node.style.setProperty("--pointer-y", dy + "px");
    return rim ? { center, radius } : undefined;
  }

  function begin(e: PointerEvent<HTMLButtonElement>, resize = false) {
    if (e.button !== 0 || !ref.current) return;
    if (e.pointerType !== "mouse") delete ref.current.dataset.mouse;
    if (!drag.current) {
      const edge = resize ? undefined : trace(e);
      drag.current = {
        points: new Map(),
        start: point(e),
        origin: layer,
        current: layer,
        area: ref.current.parentElement!.getBoundingClientRect(),
        resize: resize || !!edge,
        edge,
      };
    }
    const gesture = drag.current;
    if (gesture.points.size >= 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.points.set(e.pointerId, point(e));
    if (gesture.points.size === 2) {
      const [a, b] = Array.from(gesture.points.values());
      gesture.span = distance(a, b);
      gesture.origin = gesture.current;
    }
    select();
  }

  function overTrash(p: Point) {
    const rect = trash.current?.getBoundingClientRect();
    if (!rect) return false;
    return (
      Math.hypot(
        rect.left + rect.width / 2 - p.x,
        rect.top + rect.height / 2 - p.y,
      ) < 32
    );
  }

  // Move the element and its audio together without a React render for each
  // pointer event. Commit the final percentages once on release.
  function move(e: PointerEvent<HTMLButtonElement>) {
    const g = drag.current,
      node = ref.current;
    if (!node) return;
    if (!g) {
      if (e.currentTarget.classList.contains(css.orb)) trace(e);
      return;
    }
    if (!g.points.has(e.pointerId)) return;
    const p = point(e);
    g.points.set(e.pointerId, p);
    const resizing = g.resize || g.span !== undefined;
    const { origin, area } = g;
    if (resizing) {
      const [a, b] = Array.from(g.points.values());
      const delta = b
        ? distance(a, b) - g.span!
        : (p.y - g.start.y) * (flip ? -1 : 1);
      let volume = origin.volume + delta * 0.625;
      if (g.edge && !b) {
        const { center, radius } = g.edge;
        volume = resizedVolume(
          origin.volume,
          radius,
          distance(center, p) - distance(center, g.start),
        );
      }
      g.current = {
        ...origin,
        volume: clamp(Math.round(volume), 1),
      };
      if (g.edge) trace(e, true);
      node.style.width = size(g.current);
      node.dataset.resizing = "true";
      if (value.current) value.current.value = String(g.current.volume);
    } else {
      const x = clamp(
        origin.x + (100 * (p.x - g.start.x)) / area.width,
        2400 / area.width,
        100 - 2400 / area.width,
      );
      const y = clamp(
        origin.y + (100 * (p.y - g.start.y)) / area.height,
        3200 / area.height,
        100 - 3200 / area.height,
      );
      g.current = { ...origin, x, y };
      const dropping = overTrash(p);
      node.style.transform = `translate3d(${((x - layer.x) * area.width) / 100}px,${((y - layer.y) * area.height) / 100}px,0)`;
      trash.current?.toggleAttribute("data-drop", dropping);
    }
    audition(g.current);
  }

  function finish(e: PointerEvent<HTMLButtonElement>) {
    const g = drag.current,
      node = ref.current;
    if (!g?.points.delete(e.pointerId) || !node) return;
    if (g.points.size && e.type !== "pointercancel") {
      g.origin = g.current;
      g.start = Array.from(g.points.values())[0];
      g.span = undefined;
      g.resize = false;
      g.edge = undefined;
      delete node.dataset.resizing;
      return;
    }
    drag.current = undefined;
    if (e.pointerType === "mouse") select(false);
    const dropping =
      trash.current?.hasAttribute("data-drop") &&
      e.type === "pointerup" &&
      overTrash(point(e));
    trash.current?.removeAttribute("data-drop");
    delete node.dataset.resizing;
    node.style.removeProperty("transform");
    if (e.pointerType === "mouse" && !e.currentTarget.matches(":hover"))
      delete node.dataset.mouse;
    if (dropping) {
      remove();
      return;
    }
    if (e.type === "pointercancel") {
      node.style.width = size(layer);
      audition(layer);
    } else if (g.current !== layer) {
      update(g.current);
    }
  }

  const pointerEvents = {
    onPointerMove: move,
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
  };
  return (
    <div
      className={css.layer}
      ref={ref}
      style={
        {
          "--cx": layer.x + "vw",
          "--cy": layer.y + "dvh",
          left: layer.x + "%",
          top: layer.y + "%",
          width: size(layer),
          aspectRatio: String(1 / (layer.aspect ?? 1)),
          zIndex: selected ? 2 : 1,
        } as CSSProperties
      }
      data-selected={selected}
      data-flip={flip}
      data-right={layer.x > 65}
    >
      <m.div
        className={css.aura}
        initial={
          reduced
            ? false
            : {
                transform: from
                  ? `translate3d(${from.x}px,${from.y}px,0) scale(0.23)`
                  : "scale(0.94)",
                opacity: from ? 0.92 : 0.2,
              }
        }
        animate={{
          transform: from ? "translate3d(0px,0px,0) scale(1)" : "scale(1)",
          opacity: 1,
        }}
        transition={{
          duration: reduced ? 0 : glide ? 0.4 : 0.3,
          delay: reduced || from ? 0 : Math.min(0.09, Math.sqrt(index) * 0.04),
          ease: glide ? glideEase : [0.23, 1, 0.32, 1],
        }}
      >
        <Bloom sound={layer.sound} />
      </m.div>
      <button
        type="button"
        className={css.orb}
        aria-label={label}
        aria-pressed={selected}
        aria-describedby="room-help"
        onPointerEnter={(e) => {
          if (!drag.current) trace(e);
        }}
        onPointerLeave={() => {
          if (!drag.current && ref.current) delete ref.current.dataset.mouse;
        }}
        onPointerDown={(e) => begin(e)}
        {...pointerEvents}
        onClick={(e) => {
          if (!e.detail) select();
        }}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 3;
          const next = { ...layer };
          switch (e.key) {
            case "ArrowLeft":
              next.x = clamp(layer.x - step, 4, 96);
              break;
            case "ArrowRight":
              next.x = clamp(layer.x + step, 4, 96);
              break;
            case "ArrowUp":
              next.y = clamp(layer.y - step, 6, 94);
              break;
            case "ArrowDown":
              next.y = clamp(layer.y + step, 6, 94);
              break;
            case "+":
            case "=":
              next.volume = clamp(layer.volume + 5, 1);
              break;
            case "-":
              next.volume = clamp(layer.volume - 5, 1);
              break;
            case "Delete":
            case "Backspace":
              e.preventDefault();
              remove();
              return;
            default:
              return;
          }
          e.preventDefault();
          select();
          update(next);
        }}
      >
        <span className={css.soundName}>{name}</span>
      </button>
      <svg
        aria-hidden="true"
        className={css.outline}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <ellipse
          cx="50"
          cy="50"
          rx="49"
          ry="49"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <output ref={value} className={css.level}>
        {layer.volume}
      </output>
      {selected && (
        <>
          <button
            type="button"
            className={css.resize}
            role="slider"
            aria-label={`Resize ${label}`}
            aria-orientation="vertical"
            aria-valuemin={1}
            aria-valuemax={100}
            aria-valuenow={layer.volume}
            title="Drag to change volume"
            onPointerDown={(e) => begin(e, true)}
            {...pointerEvents}
            onKeyDown={(e) => {
              const values: Record<string, number> = {
                ArrowUp: 5,
                ArrowRight: 5,
                ArrowDown: -5,
                ArrowLeft: -5,
                Home: -100,
                End: 100,
              };
              if (Object.hasOwn(values, e.key)) {
                e.preventDefault();
                update({
                  ...layer,
                  volume: clamp(layer.volume + values[e.key], 1),
                });
              }
            }}
          >
            <Icon name="resize" size={19} />
          </button>
          <button
            className={css.remove}
            aria-label={`Remove ${label}`}
            onClick={remove}
          >
            <Icon name="close" size={13} />
          </button>
        </>
      )}
    </div>
  );
}
