import {
  animate,
  m,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import useReducedMotion from "../../lib/useReducedMotion";
import { playNavigationHoverSound } from "../../lib/navigationSound";
import { measureGenie } from "./genie";
import styles from "./folder.module.css";

interface MoreFolderProps {
  items: { href: string; label: string }[];
  open: boolean;
  setOpen: (open: boolean) => void;
  highlighted: boolean;
  children: React.ReactNode;
}

export default function MoreFolder({
  items,
  open,
  setOpen,
  highlighted,
  children,
}: MoreFolderProps) {
  const { events, pathname } = useRouter();
  const reduced = useReducedMotion();
  const root = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const folder = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [enhanced, setEnhanced] = useState(false);
  const current = items.find(
    ({ href }) => pathname === href || pathname.startsWith(href + "/"),
  );

  // One reversible spring drives the entire window, including the fade at the icon.
  const progress = useMotionValue(0);
  const warp = useRef<ReturnType<typeof measureGenie>>();
  useMotionValueEvent(progress, "change", (value) => {
    if (!reduced) warp.current?.(value);
  });
  const opacity = useTransform(progress, [0, 0.2], [0, 1]);

  // Keep native disclosure navigation available until hydration.
  useEffect(() => {
    setOpen(root.current!.open);
    setEnhanced(true);
    const dismiss = () => setOpen(false);
    events.on("routeChangeStart", dismiss);
    return () => events.off("routeChangeStart", dismiss);
  }, [events, setOpen]);

  const close = useCallback(() => {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  }, [setOpen]);

  useEffect(() => {
    // Keep the closing panel mounted for the spring, but out of the tab order.
    panel.current!.inert = enhanced && !open;
    if (!open) return;
    const details = root.current!;
    const outside = (event: Event) => {
      if (!details.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const place = () => {
      const box = trigger.current!.getBoundingClientRect();
      const icon = folder.current!;
      const windowPanel = panel.current!;
      const width = windowPanel.offsetWidth;
      const center = box.left + icon.offsetLeft + icon.offsetWidth / 2;
      const left = Math.max(
        12,
        Math.min(
          center - width / 2,
          document.documentElement.clientWidth - width - 12,
        ),
      );
      const below = window.innerHeight - box.bottom;
      const flip = box.top < 300 && below > box.top;
      details.dataset.below = String(flip);
      details.style.setProperty("--left", left - box.left + "px");
      details.style.setProperty("--origin", center - left + "px");
      details.style.setProperty(
        "--room",
        Math.max(0, (flip ? below : box.top) - 30) + "px",
      );

      warp.current = measureGenie(windowPanel, icon, flip);
      warp.current(reduced ? 1 : progress.get());
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(details.closest("footer")!);
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [close, enhanced, open, progress, reduced, setOpen]);

  useEffect(() => {
    if (!enhanced || !root.current?.open) return;
    if (reduced) warp.current?.(1);
    const animation = animate(progress, open ? 1 : 0, {
      ...(reduced
        ? { duration: 0.12, ease: "easeOut" as const }
        : {
            type: "spring" as const,
            stiffness: open ? 210 : 245,
            damping: open ? 25 : 27,
            mass: 0.78,
            restDelta: 0.001,
            restSpeed: 0.05,
          }),
      onComplete: () => {
        if (!open && root.current?.dataset.expanded === "false") {
          root.current.open = false;
        }
      },
    });
    return () => animation.stop();
  }, [enhanced, open, progress, reduced]);

  return (
    <details
      ref={root}
      className={`footer-more relative shrink-0 text-sm ${styles.root}`}
      data-expanded={enhanced ? open : undefined}
    >
      <summary
        ref={trigger}
        aria-expanded={enhanced ? open : undefined}
        className={`relative isolate block cursor-pointer list-none rounded-full pl-6 outline-offset-4 [&::-webkit-details-marker]:hidden ${styles.trigger} ${highlighted || current ? "text-neutral-800 dark:text-white" : "text-neutral-500 dark:text-silver-dark"}`}
        onClick={(event) => {
          event.preventDefault();
          root.current!.open = true;
          setOpen(!open);
        }}
      >
        {children}
        <span ref={folder} aria-hidden="true" className={styles.folder} />
        More
      </summary>
      <m.div
        ref={panel}
        className={styles.panel}
        style={
          enhanced
            ? {
                opacity: reduced ? progress : opacity,
              }
            : undefined
        }
        onKeyDown={(event) => {
          const links = Array.from(event.currentTarget.querySelectorAll("a"));
          const delta = {
            ArrowRight: 1,
            ArrowLeft: -1,
            ArrowUp: -3,
            ArrowDown: 3,
          }[event.key];
          if (!delta || event.metaKey || event.altKey || event.ctrlKey) return;
          event.preventDefault();
          const index = links.indexOf(event.target as HTMLAnchorElement);
          links[
            index < 0 ? 0 : (index + delta + links.length) % links.length
          ].focus();
        }}
      >
        <div className={styles.window} data-lenis-prevent="">
          <div data-strip="" className={styles.toolbar}>
            <button
              type="button"
              aria-label="Close folder"
              onClick={close}
              className={styles.close}
            >
              <span aria-hidden="true">×</span>
            </button>
            <span aria-hidden="true" className={styles.lights} />
            More
          </div>
          <ul className={styles.grid}>
            {items.map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current?.href === href ? "page" : undefined}
                  className={styles.item}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== "touch")
                      playNavigationHoverSound();
                  }}
                  onClick={close}
                >
                  <span data-strip="" className={styles.art} aria-hidden="true">
                    <span
                      style={{ backgroundImage: `url(/finder${href}.png)` }}
                    />
                  </span>
                  <span data-strip="" className={styles.label}>
                    {label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div data-strip="" className={styles.status}>
            {items.length} items
          </div>
        </div>
      </m.div>
    </details>
  );
}
