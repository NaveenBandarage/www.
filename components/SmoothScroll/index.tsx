import { useEffect } from "react";

// A mounted footer can use wheel travel beyond the end of the document.
// Return the unused delta so Lenis keeps its usual inertia everywhere else.
type EdgeHandler = (delta: number, remaining: number) => number;
let edgeHandler: EdgeHandler | undefined;

export function registerScrollEdge(handler: EdgeHandler) {
  edgeHandler = handler;
  return () => {
    if (edgeHandler === handler) edgeHandler = undefined;
  };
}

export default function SmoothScroll() {
  useEffect(() => {
    let isMounted = true;
    let generation = 0;
    let destroy: (() => void) | undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

    // Load the scroll enhancement after hydration so it does not delay the
    // initial page render or run during server-side rendering.
    const syncScroll = async () => {
      const currentGeneration = ++generation;
      destroy?.();
      destroy = undefined;
      if (reducedMotion.matches || !finePointer.matches) return;

      try {
        const { default: Lenis } = await import("lenis");
        if (!isMounted || currentGeneration !== generation) return;

        const lenis = new Lenis({
          anchors: true,
          autoRaf: true,
          lerp: 0.12,
          smoothWheel: true,
          virtualScroll(data) {
            const { event, deltaX, deltaY } = data;
            if (
              !edgeHandler ||
              event.type !== "wheel" ||
              event.ctrlKey ||
              Math.abs(deltaY) <= Math.abs(deltaX) ||
              (event.target instanceof Element &&
                event.target.closest(
                  "dialog, [data-lenis-prevent], [data-lenis-prevent-wheel], [data-lenis-prevent-vertical]",
                ))
            )
              return true;
            data.deltaY = edgeHandler(
              deltaY,
              Math.max(0, lenis.limit - lenis.targetScroll),
            );
            if (data.deltaY !== 0) return true;
            if (event.cancelable) event.preventDefault();
            return false;
          },
          stopInertiaOnNavigate: true,
          respectReducedMotion: true,
        });

        destroy = () => lenis.destroy();
      } catch {
        // Native scrolling remains available if the enhancement cannot load.
      }
    };
    void syncScroll();
    reducedMotion.addEventListener("change", syncScroll);
    finePointer.addEventListener("change", syncScroll);

    return () => {
      isMounted = false;
      reducedMotion.removeEventListener("change", syncScroll);
      finePointer.removeEventListener("change", syncScroll);
      destroy?.();
    };
  }, []);

  return null;
}
