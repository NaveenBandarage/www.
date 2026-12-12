import { m, useInView } from "framer-motion";
import { useContext, useRef } from "react";
import useReducedMotion from "../../lib/useReducedMotion";
import { IntroPendingContext } from "../SignatureIntro";

interface FooterSignatureProps {
  delay?: number;
  duration?: number;
}

// Traced from the first take. Times are relative to the full gesture,
// including the pen lift between the opening N and the smaller letters.
const strokes = [
  {
    d: "M42 312 C80 236 165 133 223 37",
    width: 6,
    start: 0,
    end: 0.08,
  },
  {
    d: "M223 37 C204 91 132 265 158 301 C167 302 201 225 276 128 Q297 101 299 91",
    width: 8,
    start: 0.08,
    end: 0.22,
  },
  {
    d: "M277 218 C273 195 178 266 198 274 C211 279 262 244 277 218 C265 233 241 270 258 261 Q276 253 309 218 C278 266 288 272 364 213 C312 251 323 285 403 216 Q375 248 416 221 L451 201 Q428 221 471 190 Q511 166 540 153",
    width: 9,
    start: 0.38,
    end: 0.71,
  },
  {
    d: "M540 153 Q437 251 328 363 C428 281 549 168 694 110 Q813 68 828 74 C817 90 745 114 698 150 Q720 150 905 92",
    width: 7,
    start: 0.71,
    end: 0.87,
  },
  {
    d: "M905 92 C822 134 538 254 412 306 C307 349 201 343 81 343",
    width: 6,
    start: 0.87,
    end: 0.94,
  },
  {
    d: "M81 343 C217 340 699 229 995 251",
    width: 7,
    start: 0.94,
    end: 1,
  },
];

export default function FooterSignature({
  delay = 0,
  duration = 2,
}: FooterSignatureProps) {
  const reducedMotion = useReducedMotion();
  const introPending = useContext(IntroPendingContext);
  const signature = useRef<SVGSVGElement>(null);
  const visible = useInView(signature, { once: true, amount: 0.6 });
  const ready = !introPending && visible;

  return (
    <m.svg
      ref={signature}
      aria-hidden="true"
      viewBox="32 27 974 346"
      className="mt-5 w-36 max-w-full text-neutral-800 dark:text-white sm:w-40"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      initial="blank"
      animate={reducedMotion ? "complete" : ready ? "write" : "blank"}
    >
      {strokes.map(({ d, width, start, end }) => (
        <m.path
          key={d}
          d={d}
          strokeWidth={width}
          variants={{
            blank: { pathLength: 0, opacity: 0 },
            complete: {
              pathLength: 1,
              opacity: 1,
              transition: { duration: 0 },
            },
            write: {
              pathLength: 1,
              opacity: 1,
              transition: {
                delay: delay + duration * start,
                duration: duration * (end - start),
                ease: "linear",
                opacity: { delay: delay + duration * start, duration: 0 },
              },
            },
          }}
        />
      ))}
    </m.svg>
  );
}
