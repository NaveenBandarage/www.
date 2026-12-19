import { m } from "framer-motion";
import useReducedMotion from "../../lib/useReducedMotion";
import { useCardExpansion } from "./useCardExpansion";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import css from "./room.module.css";

interface OverlayProps {
  children: ReactNode;
  label: string;
  className?: string;
  fade?: boolean;
  origin?: HTMLElement;
  close: () => void;
}

// Native modal focus containment also keeps the room's keyboard shortcuts
// and controls out of the tab order while browsing or naming a mix.
export default function Overlay({
  children,
  label,
  className = "",
  origin,
  fade = !origin,
  close,
}: OverlayProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useCardExpansion(ref, origin);
  return (
    <m.dialog
      initial={reduced || !fade ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={fade ? { opacity: 0 } : undefined}
      transition={{ duration: reduced ? 0 : 0.15, ease: [0.23, 1, 0.32, 1] }}
      ref={ref}
      aria-label={label}
      className={css.overlay + " " + className}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {children}
    </m.dialog>
  );
}
