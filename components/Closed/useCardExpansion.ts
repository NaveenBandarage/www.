import { usePresence } from "framer-motion";
import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { glideEase, useMotionStyle } from "./motion";
import deck from "./fluid.module.css";
import home from "./today.module.css";
import sheet from "./sheet.module.css";

export interface CardMotion {
  panel: HTMLElement;
  card: HTMLElement;
  frame: HTMLElement;
  move: (element: Element, start: Keyframe, end: Keyframe) => void;
  reveal: (element: Element, start?: Keyframe, end?: Keyframe) => void;
  match: (target: Element, source: Element) => void;
}
type Match = (motion: CardMotion) => void;

// Read both ends again on return so the collapse still lands on the card
// after a resize, rotation, or a change in the feed's scroll position.
function expand(
  panel: HTMLElement,
  card: HTMLElement,
  opening: boolean,
  glide: boolean,
  shared?: Match,
  interactive = false,
) {
  const frame = card.closest<HTMLElement>(`.${deck.deck}`) ?? card;
  const bounds = frame.getBoundingClientRect();
  const screen = panel.getBoundingClientRect();
  const style = getComputedStyle(frame);
  const corners = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].join(" ");
  const edges = [
    bounds.top - screen.top,
    screen.right - bounds.right,
    screen.bottom - bounds.bottom,
    bounds.left - screen.left,
  ]
    .map((d) => Math.max(0, d) + "px")
    .join(" ");
  const duration = opening ? (glide ? 400 : 340) : glide ? 300 : 250;
  const easing = glide
    ? `cubic-bezier(${glideEase})`
    : "cubic-bezier(0.32,0.72,0,1)";
  // Collect every rect before the first animation can change a measurement.
  const tracks: { element: Element; frames: Keyframe[]; easing: string }[] = [];
  function move(element: Element, start: Keyframe, end: Keyframe) {
    tracks.push({
      element,
      frames: opening ? [start, end] : [end, start],
      easing,
    });
  }
  // Opacity uses elapsed time. Applying the travel curve here too would
  // compress the exit fade into the first few milliseconds.
  function between(
    element: Element,
    from: Keyframe,
    to: Keyframe,
    start: number,
    end: number,
  ) {
    tracks.push({
      element,
      easing: "linear",
      frames: [
        { ...from, offset: 0 },
        { ...from, offset: start },
        { ...to, offset: end },
        { ...to, offset: 1 },
      ],
    });
  }
  function fade(
    element: Element,
    from: number,
    to: number,
    start: number,
    end: number,
  ) {
    between(element, { opacity: from }, { opacity: to }, start, end);
  }
  function reveal(
    element: Element,
    start: Keyframe = { opacity: 0 },
    end: Keyframe = { opacity: 1 },
  ) {
    if (opening) between(element, start, end, 0.3, 0.75);
    else between(element, end, start, 0, 0.32);
  }
  function match(target: Element, source: Element) {
    const a = source.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    if (!a.height || !b.height || !b.width) return;
    const transform = `translate3d(${a.left - b.left}px, ${a.top - b.top}px, 0) scale(${a.width / b.width},${a.height / b.height})`;
    move(target, { transform }, { transform: "none" });
  }

  move(
    panel,
    { clipPath: `inset(${edges} round ${corners})` },
    { clipPath: "inset(0px 0px 0px 0px round 0px 0px 0px 0px)" },
  );
  if (frame !== card) {
    const today = card.closest(`.${home.today}`);
    for (const nav of today.querySelectorAll(
      `.${home.dock} > button, .${deck.modes}`,
    ))
      move(nav, { opacity: 1 }, { opacity: 0 });
  }
  // The artwork is in the lifted player now. Leave the card's color
  // behind it, without a second copy of the title and lettering.
  if (interactive) {
    for (const content of card.children)
      move(content, { opacity: 1 }, { opacity: 0 });
  }
  if (shared) shared({ panel, card, frame, move, reveal, match });
  else {
    // The breath ring and spatial canvas have no shared letters. Carry the
    // actual colored cover out to the edges as the destination takes over.
    if (frame !== card && bounds.height) {
      const y = screen.top - bounds.top;
      const scale = screen.height / bounds.height;
      move(
        frame,
        { transformOrigin: "top", transform: "none" },
        {
          transformOrigin: "top",
          transform: `translateY(${y}px) scaleY(${scale})`,
        },
      );
      // Clear the small labels before the incoming controls occupy their space.
      for (const label of frame.querySelectorAll(
        `header, .${deck.eyebrow}, .${deck.feature}, .${deck.pager}`,
      )) {
        if (opening) fade(label, 1, 0, 0, 0.25);
        else fade(label, 0, 1, 0.56, 1);
      }
      const word = card.querySelector(`.${deck.type}`);
      move(
        word,
        { transform: "none" },
        { transform: `scale(.94,${0.94 / scale})` },
      );
      if (opening) {
        fade(word, 1, 0, 0, 0.38);
        fade(panel, 0, 1, 0.15, 0.85);
      } else {
        fade(word, 0, 1, 0.4, 1);
        fade(panel, 1, 0, 0, 0.65);
      }
    } else {
      move(panel, { opacity: 0 }, { opacity: 1 });
    }
  }
  return tracks.map(({ element, frames, easing }) => {
    const animation = element.animate(frames, {
      duration: interactive ? 1000 : duration,
      easing: interactive ? "linear" : easing,
      fill: "both",
    });
    if (interactive) {
      animation.pause();
      animation.currentTime = 0;
    }
    return animation;
  });
}

// Native dialogs already manage focus for sheets. A full-screen player or
// room instead suspends the source while leaving its layout measurable.
export function useCardFocus(
  target: RefObject<HTMLElement>,
  card?: HTMLElement,
) {
  useLayoutEffect(() => {
    if (!card) return;
    const source = card.closest<HTMLElement>(`.${home.today}, .${sheet.sheet}`);
    const trigger = card.querySelector<HTMLElement>(`.${deck.play}`) ?? card;
    target.current.focus({ preventScroll: true });
    source.inert = true;
    source.setAttribute("aria-hidden", "true");
    return () => {
      source.removeAttribute("aria-hidden");
      source.inert = false;
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [target, card]);
}

export function useCardExpansion(
  target: RefObject<HTMLElement>,
  card?: HTMLElement,
  shared?: Match,
) {
  const [present, remove] = usePresence(!!card);
  const { glide, reduced } = useMotionStyle();
  const running = useRef<Animation[]>([]);
  const direction = useRef(present);
  const interactive = useRef<Animation[]>([]);

  // A pull can take over before the entrance settles. Measure the same
  // destination as the close button, before the finger moves the surface.
  function prepareReturn() {
    if (reduced || !card?.isConnected || !target.current.animate) return;
    running.current.forEach((a) => a.cancel());
    running.current = [];
    interactive.current = expand(
      target.current,
      card,
      false,
      glide,
      shared,
      true,
    );
  }
  function scrubReturn(progress: number) {
    for (const track of interactive.current)
      track.currentTime = progress * 1000;
  }
  const resetReturn = useCallback(() => {
    interactive.current.forEach((a) => a.cancel());
    interactive.current = [];
  }, []);
  useLayoutEffect(
    () => () => {
      resetReturn();
      running.current.forEach((a) => a.cancel());
      running.current = [];
    },
    [card, resetReturn],
  );
  useLayoutEffect(() => {
    if (!card) return;
    const panel = target.current;
    panel.inert = !present;
    if (
      interactive.current.length ||
      reduced ||
      !card.isConnected ||
      !panel.animate
    ) {
      running.current.forEach((a) => a.cancel());
      running.current = [];
      if (!present) queueMicrotask(remove);
      return;
    }
    let live = true;
    if (!running.current.length)
      running.current = expand(panel, card, present, glide, shared);
    else if (direction.current !== present)
      running.current.forEach((a) => a.reverse());
    direction.current = present;
    Promise.allSettled(running.current.map((a) => a.finished)).then(() => {
      if (!live) return;
      if (!present) remove();
      else {
        running.current.forEach((a) => a.cancel());
        running.current = [];
      }
    });
    return () => {
      live = false;
    };
  }, [target, card, shared, present, remove, reduced, glide]);
  return { prepareReturn, scrubReturn, resetReturn };
}
