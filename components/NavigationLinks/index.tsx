import { AnimatePresence, m } from "framer-motion";
import MoreFolder from "../MoreFolder";
import Link from "next/link";
import { useRouter } from "next/router";
import { useId, useState } from "react";
import useReducedMotion from "../../lib/useReducedMotion";
import { playNavigationHoverSound } from "../../lib/navigationSound";

interface NavigationItem {
  href: string;
  label: string;
}

interface NavigationLinksProps {
  items: NavigationItem[];
  moreItems?: NavigationItem[];
  className?: string;
  linkClassName?: string;
}

export default function NavigationLinks({
  items,
  moreItems,
  className = "",
  linkClassName = "text-sm",
}: NavigationLinksProps) {
  const { pathname } = useRouter();
  const reducedMotion = useReducedMotion();
  const id = useId();
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const current = items.find(({ href }) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`),
  )?.href;
  const [moreOpen, setMoreOpen] = useState(false);
  const highlighted = hovered ?? (moreOpen ? "more" : (focused ?? current));

  function interactions(key: string) {
    return {
      onPointerEnter(event: React.PointerEvent) {
        if (event.pointerType === "touch") return;
        if (highlighted !== key) playNavigationHoverSound();
        setHovered(key);
      },
      onPointerCancel: () => setHovered(null),
      onFocus(event: React.FocusEvent) {
        if (!event.target.matches(":focus-visible")) return;
        if (!hovered && highlighted !== key) playNavigationHoverSound();
        setFocused(key);
      },
    };
  }

  function pill(key: string) {
    return (
      <AnimatePresence initial={false}>
        {highlighted === key ? (
          <m.span
            key="bubble"
            data-navigation-pill=""
            aria-hidden="true"
            layoutId={`navigation-bubble-${id}`}
            className="pointer-events-none absolute -inset-x-2 -inset-y-1 -z-10 rounded-full bg-neutral-200/70 dark:bg-white/[0.09]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    layout: {
                      type: "spring",
                      stiffness: 450,
                      damping: 38,
                      mass: 0.65,
                    },
                    opacity: { duration: 0.12 },
                  }
            }
          />
        ) : null}
      </AnimatePresence>
    );
  }

  return (
    <ul
      className={`flex flex-wrap gap-4 ${className}`}
      onPointerLeave={() => setHovered(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(null);
        }
      }}
    >
      {items.map(({ href, label }) => (
        <li key={href}>
          <Link
            href={href}
            aria-current={current === href ? "page" : undefined}
            className={`relative isolate inline-block rounded-full outline-offset-8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-400 motion-safe:transition-colors motion-safe:duration-150 before:absolute before:-inset-x-2 before:-inset-y-2 ${
              highlighted === href
                ? "text-neutral-800 dark:text-white"
                : "text-neutral-500 dark:text-silver-dark"
            } ${linkClassName}`}
            {...interactions(href)}
          >
            {pill(href)}
            {label}
          </Link>
        </li>
      ))}
      {moreItems && (
        <li className="shrink-0" {...interactions("more")}>
          <MoreFolder
            items={moreItems}
            open={moreOpen}
            setOpen={setMoreOpen}
            highlighted={highlighted === "more"}
          >
            {pill("more")}
          </MoreFolder>
        </li>
      )}
    </ul>
  );
}
