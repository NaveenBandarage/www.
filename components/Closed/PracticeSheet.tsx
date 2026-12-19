import {
  AnimatePresence,
  m,
  useDragControls,
  useIsPresent,
  useMotionValue,
  useTransform,
} from "framer-motion";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMotionStyle, glideEase } from "./motion";
import { dismissSheet } from "./coverMotion";
import Overlay from "./Overlay";
import css from "./sheet.module.css";

interface PaneProps {
  children: ReactNode;
  view: string;
  back?: boolean;
}

const ease = [0.23, 1, 0.32, 1] as const;

function Pane({
  children,
  direction,
}: {
  children: ReactNode;
  direction: number;
}) {
  const { glide, reduced } = useMotionStyle();
  const duration = reduced ? 0.12 : glide ? 0.25 : 0.2;
  const transition = { duration, ease: glide ? glideEase : ease };
  const present = useIsPresent();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // An outgoing pane can remain visible for a few frames, but shouldn't
    // receive another tap or keep focus after a navigation.
    ref.current.inert = !present;
    if (present && ref.current.closest("dialog[open]"))
      ref.current.focus({ preventScroll: true });
  }, [present]);
  return (
    <m.div
      ref={ref}
      custom={direction}
      tabIndex={-1}
      className={css.pane}
      style={{ zIndex: present ? 1 : 0 }}
      variants={{
        enter: (direction: number) => ({
          transform: glide
            ? `scale(${1 - direction * 0.04})`
            : `translateX(${direction * 18}px)`,
          opacity: 0,
        }),
        active: {
          transform: glide ? "scale(1)" : "translateX(0px)",
          opacity: 1,
          transition,
        },
        // The outgoing surface covers the background until its replacement lands.
        exit: (direction: number) => ({
          transform: glide
            ? `scale(${1 + direction * 0.025})`
            : `translateX(${direction * -10}px)`,
          transition,
        }),
      }}
      initial="enter"
      animate="active"
      exit="exit"
    >
      {children}
    </m.div>
  );
}

// Keep one native dialog mounted through the whole flow. Only its content
// changes direction when navigating to a child screen or going back.
export function Pages({ view, back, children }: PaneProps) {
  const { reduced } = useMotionStyle();
  const direction = reduced ? 0 : back ? -1 : 1;
  return (
    <AnimatePresence initial={false} custom={direction}>
      <Pane key={view} direction={direction}>
        {children}
      </Pane>
    </AnimatePresence>
  );
}

interface SheetProps extends PaneProps {
  origin?: HTMLElement;
  label: string;
  close: () => void;
}

export default function PracticeSheet({
  label,
  close,
  origin,
  ...pages
}: SheetProps) {
  const { glide, reduced } = useMotionStyle();
  const controls = useDragControls();
  const y = useMotionValue(0);
  const present = useIsPresent();
  useLayoutEffect(() => {
    // On a committed drag, let the card collapse from the release position.
    // Otherwise the built-in snap springs the sheet up while it is closing.
    if (origin && !present) y.stop();
  }, [origin, present, y]);
  const [travel, setTravel] = useState(() => window.innerHeight);
  useEffect(() => {
    const resize = () => setTravel(window.innerHeight);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const opacity = useTransform(y, [0, travel], [0.63, 0]);
  const easeSheet = [0.32, 0.72, 0, 1] as const;
  return (
    <Overlay
      label={label}
      close={close}
      origin={origin}
      fade={!origin && (reduced || glide)}
    >
      <m.div
        className={css.shade}
        aria-hidden="true"
        style={{ opacity }}
        onClick={close}
      />
      <m.section
        className={css.sheet}
        initial={
          origin || reduced
            ? false
            : glide
              ? { y: travel * 0.06, scale: 0.95 }
              : { y: travel }
        }
        animate={{ y: 0, scale: 1 }}
        exit={
          origin
            ? undefined
            : reduced
              ? { opacity: 0 }
              : glide
                ? {
                    y: Math.max(y.get(), travel * 0.06),
                    scale: 0.95,
                    transition: { duration: 0.25, ease: glideEase },
                  }
                : { y: travel, transition: { duration: 0.24, ease: easeSheet } }
        }
        transition={{
          duration: reduced ? 0 : glide ? 0.34 : 0.3,
          ease: glide ? glideEase : easeSheet,
        }}
        style={{ y }}
        drag="y"
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0.08 }}
        dragSnapToOrigin
        dragTransition={{ bounceStiffness: 600, bounceDamping: 44 }}
        onPointerDown={(e) => {
          const target = e.target as Element;
          if (target.closest("[data-handle]") && !target.closest("button"))
            controls.start(e);
        }}
        onDragEnd={(_, info) => {
          if (dismissSheet(info.offset.y, info.velocity.y, travel)) close();
        }}
      >
        <Pages {...pages} />
      </m.section>
    </Overlay>
  );
}
