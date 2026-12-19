import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef } from "react";
import { playNavigationHoverSound } from "../../lib/navigationSound";
import styles from "./navigation.module.css";

export const moreLinks = [
  {
    href: "/books",
    label: "Books",
    color: "text-[#887098] dark:text-[#c4a6d6]",
    icon: (
      <>
        <path d="M12 6Q8 3 2 4.5v14Q8 17 12 20q4-3 10-1.5v-14Q16 3 12 6Z" />
        <path d="M12 6v14M17 4v6l1.5-1.4L20 10V4" />
      </>
    ),
  },
  {
    href: "/movies",
    label: "Seen",
    color: "text-[#59799a] dark:text-[#97bce1]",
    icon: (
      <>
        <path d="M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 0L2.3 7a1 1 0 0 1 .8-1.2L18.7 2.4a1 1 0 0 1 1.2.8l.6 3Z" />
        <path d="m6 5.3 3 3.3m3-4.7 3 3.4M7 10l2 4m4-4 2 4M3 14h18" />
      </>
    ),
  },
  {
    href: "/outfits",
    label: "Outfits",
    color: "text-[#ab6962] dark:text-[#e6a69d]",
    icon: (
      <path d="M8.5 3.5a3.5 3.5 0 0 0 7 0l3.8 1.3 3.2 5.6-4.3 2.3-1.1-2v10H6.9v-10l-1.1 2-4.3-2.3 3.2-5.6Z" />
    ),
  },
  {
    href: "/uses",
    label: "Uses",
    color: "text-[#647e59] dark:text-[#a3bd92]",
    icon: (
      <>
        <rect x="2" y="4" width="20" height="14" rx="2.5" />
        <path d="M2 14h20m-10 4v3m-4 0h8" />
      </>
    ),
  },
  {
    href: "/fun",
    label: "Fun",
    color: "text-[#976f32] dark:text-[#dfbb79]",
    icon: (
      <g transform="rotate(-12 12 12)">
        <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
        <path
          d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"
          strokeWidth="2.5"
        />
      </g>
    ),
  },
  {
    href: "/links",
    label: "Links",
    color: "text-[#458381] dark:text-[#89c8c2]",
    icon: (
      <path
        fill="none"
        d="m10 8 3.5-3.5a4.3 4.3 0 1 1 6 6L16 14m-2 2-3.5 3.5a4.3 4.3 0 1 1-6-6L8 10m.5 5.5 7-7"
      />
    ),
  },
];

function playHoverSound(event: React.PointerEvent) {
  if (event.pointerType !== "touch") playNavigationHoverSound();
}

interface MoreLinksProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function MoreLinks({ open, onOpenChange }: MoreLinksProps) {
  const { pathname } = useRouter();
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  useEffect(() => {
    const menu = details.current;
    if (!open || !menu) return;

    const dismiss = (event: Event) => {
      if (!menu.contains(event.target as Node)) menu.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      menu.setAttribute("data-keyboard", "");
      menu.open = false;
      trigger.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <details
      ref={details}
      className={styles.more}
      onToggle={(event) => onOpenChange(event.currentTarget.open)}
    >
      <summary
        ref={trigger}
        className={styles.item}
        onClick={(event) => {
          const menu = details.current;
          if (!menu) return;
          menu.toggleAttribute("data-keyboard", event.detail === 0);
          if (menu.open) return;
          const { top, bottom } = event.currentTarget.getBoundingClientRect();
          const below = window.innerHeight - bottom;
          // Two rows plus padding and clearance. Keep the bouquet visible on mobile.
          const space =
            10 *
            parseFloat(getComputedStyle(document.documentElement).fontSize);
          menu.toggleAttribute(
            "data-below",
            (window.innerWidth < 640 && below >= space) ||
              (top < space && below > top),
          );
        }}
      >
        More
      </summary>
      <ul
        className={`${styles.panel} border-black/[0.06] bg-white dark:border-white/10 dark:bg-neutral-900`}
      >
        {moreLinks.map(({ href, label, icon, color }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={
                pathname === href || pathname.startsWith(`${href}/`)
                  ? "page"
                  : undefined
              }
              className={styles.link}
              onClick={() => {
                if (details.current) details.current.open = false;
              }}
              onPointerEnter={playHoverSound}
            >
              <svg
                aria-hidden="true"
                className={color}
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="currentColor"
                fillOpacity=".12"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icon}
              </svg>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
