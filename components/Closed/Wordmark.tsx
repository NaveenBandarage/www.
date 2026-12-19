import { m } from "framer-motion";
import { useMotionStyle, glideEase } from "./motion";
import { letters, pebble } from "./pebble";

interface WordmarkProps {
  animate?: boolean;
  symbol?: boolean;
}

const original = {
  duration: 1.1,
  delay: 0.33,
  ease: [0.72, 0.025, 0.25, 1],
} as const;

export default function Wordmark({ animate, symbol }: WordmarkProps) {
  const { glide, reduced } = useMotionStyle();
  const settle = glide
    ? { duration: 1.35, delay: 0.18, ease: glideEase }
    : original;
  const morph = animate && !reduced;
  const figure = <path {...pebble} />;

  if (symbol) {
    return (
      <svg
        aria-hidden="true"
        viewBox="32 32 448 448"
        fill="currentColor"
        fillRule="evenodd"
      >
        {figure}
      </svg>
    );
  }

  return (
    <svg
      aria-label="Closed"
      role="img"
      viewBox="0 120 3280 1020"
      fill="currentColor"
      fillRule="evenodd"
    >
      <g transform="translate(103 1020) scale(1 -1)">
        {letters.map(({ transform, shape, d }, i) => (
          <g key={transform} transform={transform}>
            {morph ? (
              <m.path
                initial={{ d: shape }}
                animate={{ d }}
                transition={{
                  ...settle,
                  delay: settle.delay + i * (glide ? 0.046 : 0.014),
                }}
              />
            ) : (
              <path d={d} />
            )}
          </g>
        ))}
      </g>
      <g transform="translate(1332 753) scale(1.223256) translate(-256 -256)">
        {morph ? (
          <m.g
            initial={
              glide
                ? { x: 0, y: 100, scale: 0.52, rotate: -22 }
                : { x: -32, y: -100 }
            }
            animate={{ x: 0, y: 0, scale: 1, rotate: 0 }}
            transition={settle}
          >
            {figure}
          </m.g>
        ) : (
          figure
        )}
      </g>
    </svg>
  );
}
