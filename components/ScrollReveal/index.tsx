import { m } from "framer-motion";
import useReducedMotion from "../../lib/useReducedMotion";
import { ReactNode } from "react";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
  blur?: number;
  once?: boolean;
  amount?: number;
  initiallyVisible?: boolean;
}

export default function ScrollReveal({
  children,
  className = "",
  delay = 0,
  duration = 0.24,
  distance = 6,
  blur = 0,
  once = true,
  amount = 0,
  initiallyVisible = true,
}: ScrollRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  // Long articles may never reach a percentage threshold on small screens.
  // Keep the server-rendered text visible and settle it on first intersection.
  return (
    <m.div
      className={className}
      initial={
        shouldReduceMotion
          ? false
          : {
              opacity: initiallyVisible ? 1 : 0,
              transform: `translateY(${distance}px)`,
              ...(blur > 0 ? { filter: `blur(${blur}px)` } : {}),
            }
      }
      whileInView={{
        opacity: 1,
        transform: "none",
        ...(blur > 0 ? { filter: "blur(0px)" } : {}),
      }}
      viewport={{ once, amount }}
      transition={{
        delay: shouldReduceMotion ? 0 : delay,
        duration: shouldReduceMotion ? 0 : duration,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </m.div>
  );
}
