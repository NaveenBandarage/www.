import { animate, useMotionValue, useMotionValueEvent } from "framer-motion";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type RefObject,
} from "react";
import { dismissPlayer, playerPull } from "./coverMotion";
import { useMotionStyle } from "./motion";
import type { useCardExpansion } from "./useCardExpansion";

interface Swipe {
  id: number;
  x: number;
  y: number;
  start: number;
  axis?: "x" | "y";
  samples: { y: number; time: number }[];
}

interface Pull {
  height: number;
  // Once released, the remainder of the spring drives the shared card
  // animation. Catching it again scrubs back along that same path.
  release?: number;
}

export default function usePlayerSwipe(
  player: RefObject<HTMLElement>,
  shade: RefObject<HTMLDivElement>,
  {
    prepareReturn,
    resetReturn,
    scrubReturn,
  }: ReturnType<typeof useCardExpansion>,
  dismiss: () => void,
  switchPractice: (step: number) => void,
  covered: boolean,
  word: string,
) {
  const { reduced, glide } = useMotionStyle();
  const swipe = useRef<Swipe>();
  const pull = useRef<Pull>();
  const position = useMotionValue(0);

  useMotionValueEvent(position, "change", (distance) => {
    const current = pull.current;
    if (!current || !player.current) return;
    const { height, release } = current;
    const progress =
      release === undefined
        ? 0
        : Math.min(1, Math.max(0, (distance - release) / (height * 0.45)));
    const lift =
      playerPull(Math.min(distance, release ?? distance), height) *
      (1 - progress);
    const scale = reduced ? 1 : 1 - (lift / height) * 0.85;
    const surface = player.current.parentElement;
    surface.style.transform = `translate3d(0,${lift}px,0) scale(${scale})`;
    surface.style.clipPath = `inset(0 round ${reduced ? 0 : Math.min(1, lift / 95) * 38}px)`;
    shade.current.style.opacity = String(
      0.72 * (1 - progress) * Math.min(1, lift / 32),
    );
    if (release !== undefined) scrubReturn(progress);
  });

  const reset = useCallback(() => {
    swipe.current = undefined;
    pull.current = undefined;
    position.jump(0);
    resetReturn();
    const surface = player.current?.parentElement;
    if (surface) {
      surface.style.transform = "";
      surface.style.transformOrigin = "";
      surface.style.clipPath = "";
    }
    if (shade.current) shade.current.style.opacity = "0";
  }, [player, shade, position, resetReturn]);

  useLayoutEffect(() => {
    const node = player.current;
    function resize() {
      reset();
      // On very short screens leave the controls area available for native scrolling.
      node.toggleAttribute(
        "data-scrollable",
        node.scrollHeight > node.clientHeight,
      );
    }
    resize();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      reset();
    };
  }, [word, covered, reduced, reset, player]);

  function start(e: PointerEvent<HTMLElement>) {
    if (
      covered ||
      !e.isPrimary ||
      e.button !== 0 ||
      swipe.current ||
      (e.target as Element).closest("button, input, select, label, a")
    )
      return;
    const node = e.currentTarget;
    if (node.scrollTop > 0) return;
    position.stop();
    swipe.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: position.get(),
      axis: pull.current ? "y" : undefined,
      samples: [{ y: e.clientY, time: e.timeStamp }],
    };
    node.setPointerCapture(e.pointerId);
  }

  function move(e: PointerEvent<HTMLElement>) {
    const gesture = swipe.current;
    if (!gesture || gesture.id !== e.pointerId) return;
    const dy = e.clientY - gesture.y;
    if (!gesture.axis) {
      const dx = e.clientX - gesture.x;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      if (Math.abs(dx) > Math.abs(dy)) gesture.axis = "x";
      else if (dy < 0) {
        swipe.current = undefined;
        return;
      } else {
        gesture.axis = "y";
        const node = e.currentTarget;
        pull.current = { height: node.clientHeight };
        prepareReturn();
        node.parentElement.style.transformOrigin = `${gesture.x}px ${gesture.y}px`;
      }
    }
    if (gesture.axis !== "y") return;
    const samples = gesture.samples;
    samples.push({ y: e.clientY, time: e.timeStamp });
    while (samples.length > 2 && e.timeStamp - samples[0].time > 70)
      samples.shift();
    position.set(Math.max(0, gesture.start + dy));
  }

  function end(e: PointerEvent<HTMLElement>) {
    const gesture = swipe.current;
    if (!gesture || e.pointerId !== gesture.id) return;
    swipe.current = undefined;
    const released = e.type === "pointerup";
    if (gesture.axis !== "y") {
      const dx = e.clientX - gesture.x;
      const dy = e.clientY - gesture.y;
      if (released && Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.6))
        switchPractice(dx > 0 ? -1 : 1);
      return;
    }

    const first = gesture.samples[0];
    const elapsed = e.timeStamp - first.time;
    const speed =
      released && elapsed > 0 && elapsed < 100
        ? ((e.clientY - first.y) * 1000) / elapsed
        : 0;
    const current = pull.current;
    const distance = position.get();
    const reversed = gesture.start > 0 && distance < gesture.start - 12;
    const close =
      released && !reversed && dismissPlayer(distance, speed, current.height);
    if (reduced || !distance) {
      reset();
      if (close) dismiss();
      return;
    }
    if (
      close &&
      (current.release === undefined || distance < current.release)
    ) {
      current.release = distance;
    }
    const target = close ? current.release + current.height * 0.45 : 0;
    const frequency = (2 * Math.PI) / (glide && close ? 0.35 : 0.3);
    animate(position, target, {
      type: "spring",
      stiffness: frequency ** 2,
      damping: 2 * frequency,
      velocity: Math.max(
        -current.height * 3,
        Math.min(current.height * 3, speed),
      ),
      restDelta: 0.5,
      restSpeed: 10,
      onComplete: close ? dismiss : reset,
    });
  }

  return {
    onPointerDown: start,
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
}
