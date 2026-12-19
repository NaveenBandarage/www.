import {
  m,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "framer-motion";

export const inhaleMs = 4000;
export const exhaleMs = 6000;
export const cycleMs = inhaleMs + exhaleMs;

const waves = 10;
const radius = 92;
const gap = 0.04;

// Draw the ripple once. Rotating it moves the crests without rebuilding the path.
const ripple =
  Array.from({ length: waves * 24 }, (_, i) => {
    const angle = (i * 2 * Math.PI) / (waves * 24);
    const r = radius + 6 * Math.sin(waves * angle);
    return `${i ? "L" : "M"}${(r * Math.cos(angle)).toFixed(2)} ${(r * Math.sin(angle)).toFixed(2)}`;
  }).join(" ") + "Z";

interface BreathRingProps {
  position?: MotionValue<number>;
}

export default function BreathRing({ position }: BreathRingProps) {
  const preview = useMotionValue(inhaleMs / 2);
  const time = position ?? preview;
  const fill = useTransform(time, [0, inhaleMs, cycleMs], [0, 1, 0]);
  const track = useTransform(fill, (value) => Math.max(0, 1 - value - 2 * gap));
  const trackStart = useTransform(fill, (value) => value + gap);
  const trackOpacity = useTransform(track, [0, gap], [0, 0.2]);

  // Counter-rotate the dash so the wave always starts at twelve o'clock.
  const rotation = useTransform(time, [0, cycleMs], [0, 360]);
  const offset = useTransform(rotation, (degrees) => -degrees / 360);
  const spacing = useTransform(fill, (value) => 1 - value);

  return (
    <svg
      viewBox="-110 -110 220 220"
      aria-hidden="true"
      fill="none"
      stroke="#ffe5c2"
      strokeWidth="15"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="rotate(-90)">
        <m.circle
          r={radius}
          style={{
            pathLength: track,
            pathOffset: trackStart,
            opacity: trackOpacity,
          }}
        />
        <m.path
          d={ripple}
          style={{
            pathLength: fill,
            pathSpacing: spacing,
            pathOffset: offset,
            rotate: rotation,
          }}
        />
      </g>
    </svg>
  );
}
