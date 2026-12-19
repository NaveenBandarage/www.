import { useId } from "react";
import { phase } from "./journal";
import css from "./today.module.css";

function position(t: number) {
  const angle = t * 5.6 * Math.PI - 1.1;
  const radius = 8 + t * 108;
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) * 0.74 };
}
const trace = Array.from({ length: 241 }, (_, i) => {
  const p = position(i / 240);
  return (i ? "L" : "M") + p.x.toFixed(2) + " " + p.y.toFixed(2);
}).join(" ");
const points = Array.from({ length: 31 }, (_, i) =>
  position(Math.sqrt((i + 1) / 31)),
);
export function Orbit({ date, journal }: { date: Date; journal: string[] }) {
  const halo = useId().replace(/:/g, "");
  const active = points[date.getDate() - 1];
  return (
    <svg className={css.orbit} viewBox="-125 -110 250 221" aria-hidden="true">
      <defs>
        <radialGradient id={halo}>
          <stop stopColor="white" stopOpacity=".36" />
          <stop offset=".28" stopColor="#ede5d4" stopOpacity=".13" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="rotate(39)">
        <path
          d={trace}
          fill="none"
          stroke="currentColor"
          opacity=".44"
          strokeWidth=".65"
        />
        {points.map(({ x, y }, i) => (
          <g
            key={i}
            transform={`translate(${x} ${y})`}
            opacity={journal.includes(String(i + 1)) ? 1 : 0.5}
          >
            <circle r={7} fill={`url(#${halo})`} />
            <circle
              r={journal.includes(String(i + 1)) ? 4.5 : 2}
              fill="currentColor"
            />
          </g>
        ))}
        <g
          style={{ transform: `translate(${active.x}px,${active.y}px)` }}
          className={css.marker}
        >
          <circle r="33" fill={`url(#${halo})`} />
          <circle
            r="9"
            stroke="currentColor"
            strokeOpacity=".8"
            strokeWidth="1.7"
            fill="#ffda62"
          />
        </g>
        <circle cx="4" cy="-6" r="17" fill={`url(#${halo})`} />
        <circle cx="4" cy="-6" r="4" fill="currentColor" />
      </g>
    </svg>
  );
}

export function Moon({ date }: { date: Date }) {
  const angle = phase(date) * 2 * Math.PI;
  const width = Math.abs(Math.cos(angle)) * 8;
  return (
    <svg aria-hidden="true" width={16} height={16} viewBox="-9 -9 18 18">
      <circle r="8" fill="#17171a" stroke="#7c7d83" strokeWidth=".6" />
      <path
        fill="currentColor"
        d={`M0 -8 A8 8 0 0 ${angle < Math.PI ? 1 : 0} 0 8 A${width} 8 0 0 ${Math.sin(2 * angle) > 0 ? 0 : 1} 0 -8`}
      />
    </svg>
  );
}

export function Flower() {
  return (
    <svg
      viewBox="-68 -68 136 136"
      className={css.flower}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth=".85"
    >
      {Array.from({ length: 7 }, (_, i) => (
        <circle
          key={i}
          cx="0"
          cy="-20"
          r="40"
          transform={`rotate(${(i * 360) / 7})`}
        />
      ))}
    </svg>
  );
}
