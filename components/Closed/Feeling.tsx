import { m } from "framer-motion";
import { useMotionStyle, glideEase } from "./motion";

// A pair of closed lids, an alert glance, or a tired half blink.
const expressions = [
  { eyes: "M28 43 Q35 53 42 43", mouth: "M40 61 Q50 70 60 61" },
  { eyes: "M28 45 Q35 34 42 45", mouth: "M34 57 Q50 79 66 57" },
  { eyes: "M35 37 Q35 42 35 47", mouth: "M38 58 Q50 74 62 58" },
  { eyes: "M28 40 Q35 46 42 46", mouth: "M39 65 Q50 55 61 65" },
  { eyes: "M28 47 Q35 47 42 41", mouth: "M37 68 Q50 52 63 68" },
  { eyes: "M28 44 Q35 44 42 44", mouth: "M42 62 Q50 62 58 62" },
];

export default function Feeling({ group }: { group: number }) {
  const { glide, reduced } = useMotionStyle();
  const { eyes, mouth } = expressions[group];
  const transition = glide
    ? { duration: 0.35, ease: glideEase }
    : { duration: reduced ? 0 : 0.18 };
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">
      <m.g animate={{ rotate: group * 45 }} transition={transition}>
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse
            key={i}
            cx="50"
            cy="30"
            rx="22"
            ry="29"
            transform={`rotate(${i * 45} 50 50)`}
          />
        ))}
      </m.g>
      <g stroke="#21190f" strokeWidth="5.5" strokeLinecap="round" fill="none">
        <m.path initial={false} animate={{ d: eyes }} transition={transition} />
        <m.path
          transform="translate(100 0) scale(-1 1)"
          initial={false}
          animate={{ d: eyes }}
          transition={transition}
        />
        <m.path
          initial={false}
          animate={{ d: mouth }}
          transition={transition}
        />
      </g>
    </svg>
  );
}
