import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { playNavigationHoverSound } from "../../lib/navigationSound";
import MoreLinks, { moreLinks } from "./MoreLinks";
import styles from "./navigation.module.css";

interface NavigationLinksProps {
  items: { href: string; label: string }[];
  className?: string;
}

// Clip one non-interactive copy of the row so text and background move together.
// Measure only when the selection or label sizes change, never during the slide.
function positionHighlight(layer: HTMLDivElement) {
  const target = layer.children[Number(layer.dataset.selected)];
  if (!target) return;
  const row = layer.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  layer.style.clipPath = `inset(${box.top - row.top}px ${row.right - box.right}px ${row.bottom - box.bottom}px ${box.left - row.left}px round 999px)`;
}

export default function NavigationLinks({
  items,
  className = "",
}: NavigationLinksProps) {
  const { pathname } = useRouter();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const more = items.length;
  const matches = ({ href }: { href: string }) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const current = moreLinks.some(matches)
    ? more
    : items.findIndex(
        (item) =>
          matches(item) ||
          (item.href === "/photos" && pathname.startsWith("/photo/")),
      );
  const selected = hovered ?? focused ?? (open ? more : current);
  const labels = [...items.map(({ label }) => label), "More"];

  useEffect(() => {
    const layer = overlay.current!;
    const observer = new ResizeObserver(() => positionHighlight(layer));
    observer.observe(layer);
    for (const label of layer.children) observer.observe(label);
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    positionHighlight(overlay.current!);
  }, [selected]);

  const itemProps = (index: number) => ({
    onPointerEnter(event: React.PointerEvent) {
      if (event.pointerType === "touch") return;
      overlay.current?.setAttribute("data-animate", "");
      if (selected !== index) playNavigationHoverSound();
      setHovered(index);
    },
    onFocus(event: React.FocusEvent) {
      if (!event.target.matches(":focus-visible")) return;
      overlay.current?.removeAttribute("data-animate");
      setHovered(null);
      setFocused(index);
    },
  });

  return (
    <div
      className={`relative -mx-2 -my-1 w-fit max-w-[calc(100%+1rem)] ${className}`}
    >
      <ul
        className={`${styles.row} text-neutral-500 dark:text-silver-dark`}
        onPointerLeave={() => setHovered(null)}
        onPointerCancel={() => setHovered(null)}
        onBlur={() => setFocused(null)}
      >
        {items.map(({ href, label }, index) => (
          <li key={href} {...itemProps(index)}>
            <Link
              href={href}
              aria-current={current === index ? "page" : undefined}
              className={styles.item}
            >
              {label}
            </Link>
          </li>
        ))}
        <li {...itemProps(more)}>
          <MoreLinks open={open} onOpenChange={setOpen} />
        </li>
      </ul>
      <div
        ref={overlay}
        data-selected={selected}
        data-visible={selected >= 0 || undefined}
        aria-hidden="true"
        className={`${styles.row} ${styles.highlight} bg-neutral-200 text-neutral-800 dark:bg-[#171717] dark:text-white`}
      >
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}
