import { useMotionValue, useSpring, useTransform } from "framer-motion";
import { useContext, useEffect, useRef } from "react";
import useReducedMotion from "../../lib/useReducedMotion";
import { IntroPendingContext } from "../SignatureIntro";
import { registerScrollEdge } from "../SmoothScroll";

// Keep the page responsive at the start, then give the letters room to finish.
const scrollScale = 1.65;
const scrollDistance = (panel: HTMLElement) =>
  Math.max(140, panel.offsetHeight) * scrollScale;

export default function useFooterLift() {
  const introPending = useContext(IntroPendingContext);
  const reducedMotion = useReducedMotion();
  const reveal = useRef<HTMLDivElement>(null);
  const revealHeight = useMotionValue(0);
  const letterProgress = useSpring(0, {
    stiffness: 120,
    damping: 22,
    restDelta: 0.0005,
    restSpeed: 0.002,
  });
  const progress = useTransform(
    letterProgress,
    (t) => t * (scrollScale - (scrollScale - 1) * t),
  );
  const transform = useTransform(() => {
    const lift = progress.get();
    const height = revealHeight.get();
    return lift
      ? `translateY(calc((var(--overlap) - ${height}px) * ${lift}))`
      : "none";
  });

  useEffect(() => {
    if (introPending || reducedMotion || !reveal.current) return;

    const root = document.documentElement;
    const remaining = () =>
      Math.max(0, root.scrollHeight - root.clientHeight - window.scrollY);
    const panel = reveal.current;
    revealHeight.set(panel.offsetHeight);
    let distance = scrollDistance(panel);
    let travel = 0;
    let lastRemaining = remaining();

    // Blend through the last few pixels of Lenis easing instead of waiting
    // for a perfectly stationary page before showing the accumulated gesture.
    const update = () => {
      const approach = Math.min(1, Math.max(0, (32 - lastRemaining) / 31));
      letterProgress.set((travel / distance) * approach);
    };

    // The virtual travel starts where normal scrolling ends. Pass any unused
    // upward movement back to the page, including within a single wheel event.
    const move = (delta: number, room: number) => {
      if (delta > 0) {
        if (delta <= room || travel === distance) return delta;
        travel = Math.min(distance, travel + delta - room);
        update();
        return room;
      }
      if (!travel) return delta;
      const next = travel + delta;
      travel = Math.max(0, next);
      update();
      return Math.min(0, next);
    };
    const unregister = registerScrollEdge(move);

    const reset = () => {
      travel = 0;
      letterProgress.set(0);
    };

    const onScroll = () => {
      const room = remaining();
      const leaving = room > lastRemaining && room > 1;
      lastRemaining = room;
      if (!travel) return;
      if (leaving) reset();
      else if (room < 32) update();
    };

    // Native scrolling remains available before Lenis loads and on touchscreens.
    const onWheel = (event: WheelEvent) => {
      if (
        root.classList.contains("lenis") ||
        event.defaultPrevented ||
        event.ctrlKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        (event.target instanceof Element &&
          event.target.closest("dialog, [data-lenis-prevent]"))
      )
        return;
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? root.clientHeight
            : 1;
      const delta = event.deltaY * unit;
      if (move(delta, remaining()) === 0 && event.cancelable)
        event.preventDefault();
    };

    let touchY: number | undefined;
    const onTouchStart = (event: TouchEvent) => {
      touchY =
        event.touches.length === 1 &&
        !(
          event.target instanceof Element &&
          event.target.closest("dialog, [data-lenis-prevent]")
        )
          ? event.touches[0].clientY
          : undefined;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (touchY === undefined || event.touches.length !== 1) return;
      const y = event.touches[0].clientY;
      const delta = touchY - y;
      touchY = y;
      if (remaining() > 1 || Math.abs(delta) < 0.1) return;
      const leftover = move(delta, 0);
      if (event.cancelable && (leftover === 0 || delta > 0))
        event.preventDefault();
    };

    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        (event.target instanceof HTMLElement &&
          event.target.closest(
            "input, textarea, select, [contenteditable], dialog",
          ))
      )
        return;
      if (
        ["Escape", "Home", "PageUp"].includes(event.key) ||
        (event.key === " " && event.shiftKey)
      )
        reset();
      else if (
        event.key === "End" ||
        (event.key === "PageDown" && remaining() <= 1)
      ) {
        move(distance, 0);
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        const delta = event.key === "ArrowDown" ? 40 : -40;
        if (move(delta, remaining()) === 0) event.preventDefault();
      }
    };
    const onFocus = (event: FocusEvent) => {
      if (
        travel &&
        event.target instanceof HTMLElement &&
        event.target.matches(":focus-visible") &&
        event.target.getBoundingClientRect().top < 0
      )
        reset();
    };
    const controls = document.querySelector<HTMLElement>(
      ".site-bottom-controls",
    );
    // Preserve the current letter positions when the viewport changes at the edge.
    const observer = new ResizeObserver(() => {
      // Keep the note above the reading bar and music status when present.
      const space = controls?.offsetHeight
        ? window.innerHeight - controls.getBoundingClientRect().top
        : 0;
      panel.style.setProperty("--controls-space", `${space}px`);
      revealHeight.set(panel.offsetHeight);
      const nextDistance = scrollDistance(panel);
      travel = (travel / distance) * nextDistance;
      distance = nextDistance;
      lastRemaining = remaining();
      if (travel && lastRemaining > 1) reset();
    });
    observer.observe(document.body);
    observer.observe(root);
    observer.observe(panel);
    if (controls) observer.observe(controls);
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("scroll", onScroll, { passive: true, signal });
    window.addEventListener("wheel", onWheel, { passive: false, signal });
    window.addEventListener("touchstart", onTouchStart, {
      passive: true,
      signal,
    });
    window.addEventListener("touchmove", onTouchMove, {
      passive: false,
      signal,
    });
    window.addEventListener("keydown", onKey, { signal });
    window.addEventListener("focusin", onFocus, { signal });
    return () => {
      unregister();
      observer.disconnect();
      controller.abort();
      letterProgress.jump(0);
    };
  }, [introPending, reducedMotion, letterProgress, revealHeight]);

  return { transform, letterProgress, reveal };
}
