import {
  defense,
  offense,
  defenseSpots,
  offenseSpots,
  blockPath,
  routePoints,
  runPoints,
  targets,
  proRun,
  lineIds,
  kickSpots,
  returnSpots,
} from "./proBook.mjs";
import { playColors } from "./game";

interface FullArtProps {
  index: number;
  defense: boolean;
}

const { primary, alternate, block, zone } = playColors;
function plot([x, y]: number[]) {
  return [90 + 3.2 * x, 74 - Math.min(23, y) * 2.86];
}
function arrow(points: number[][], color: string, bar = false) {
  const path = points.map(plot);
  const [x, y] = path.at(-1);
  const [a, b] = path.at(-2);
  const angle = (Math.atan2(y - b, x - a) * 180) / Math.PI;
  return (
    <g stroke="#062033" strokeWidth=".85" strokeLinejoin="round">
      <polyline
        points={path.map((q) => q.join(",")).join(" ")}
        fill="none"
        strokeWidth={bar ? 3.4 : 4.4}
      />
      <polyline
        points={path.map((q) => q.join(",")).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={bar ? 1.9 : 2.65}
      />
      <path
        d={bar ? "M-1 -4H1V4H-1Z" : "M4 0L-4 -4L-2 0L-4 4Z"}
        transform={`translate(${x} ${y}) rotate(${angle})`}
        fill={color}
      />
    </g>
  );
}

export default function FullArt({ index, defense: defending }: FullArtProps) {
  const spots = defending ? defenseSpots(index) : offenseSpots(index, false);
  const call = defense[index],
    play = offense[index];
  return (
    <svg aria-hidden="true" viewBox="0 0 180 100" preserveAspectRatio="none">
      <path
        d="M0 74H180"
        stroke="#61dcff"
        strokeDasharray="4 3"
        strokeWidth="1.3"
      />
      {defending ? (
        <>
          {call.zones.map(([i, x, y]) => {
            const [cx, cy] = plot([x, y]);
            return (
              <g key={i}>
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={y > 10 ? 23 : 16}
                  ry={y > 10 ? 12 : 9}
                  fill="#238ce987"
                  stroke="#a8f2ff"
                  strokeWidth="1.5"
                />
                {arrow([spots[i], [x, y]], zone)}
              </g>
            );
          })}
          {call.man.map((i, n) => (
            <g key={i}>
              {arrow([spots[i], offenseSpots(0, false)[n + 1]], alternate)}
            </g>
          ))}
          {call.rush.map((i) => (
            <g key={i}>
              {arrow([spots[i], [spots[i][0] * 0.68, -1], [0, -5]], primary)}
            </g>
          ))}
        </>
      ) : (
        <>
          {lineIds.map((i) => (
            <g key={i}>{arrow(blockPath(index, i, false), block, true)}</g>
          ))}
          {proRun(index)
            ? arrow(runPoints(index, false), primary)
            : targets.map((i) => (
                <g key={i}>
                  {arrow(
                    routePoints(index, false, i),
                    i === play.primary ? primary : i === 5 ? zone : alternate,
                  )}
                </g>
              ))}
        </>
      )}
      {spots.map((p, i) => {
        const [x, y] = plot(p);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i >= 6 ? 2.85 : 3.55}
            stroke="#09213e"
            strokeWidth="1.2"
            fill={defending ? "#96eaff" : !i ? "#ffda42" : "#fff"}
          />
        );
      })}
    </svg>
  );
}

export function KickArt({
  index,
  defense: defending,
  setup,
  goalKick,
}: FullArtProps & { setup: boolean; goalKick: boolean }) {
  const units = kickSpots(goalKick, index);
  const spots = setup
    ? returnSpots()[Number(defending)].map(([x, y]) => [
        x,
        defending ? y - 45 : y - 11,
      ])
    : units[Number(defending)];
  function path([x, y]: number[], i: number) {
    if (setup) {
      const lane = (index - 1) * 6;
      if (!i)
        return arrow(
          [
            [x, y],
            [lane, defending ? -3 : 15],
          ],
          primary,
        );
      return arrow(
        [
          [x, y],
          [x * 0.8 + lane * 0.5, y + (defending ? -7 : 4)],
        ],
        block,
        !defending,
      );
    }
    if (defending) {
      if (!i)
        return arrow(
          [
            [x, y],
            [0, 14],
          ],
          zone,
        );
      if (index === 2)
        return arrow(
          [
            [x, y],
            [x, 0],
          ],
          alternate,
        );
      if (index === 0 && !goalKick)
        return arrow(
          [
            [x, y],
            [x * 0.75, y + 6],
          ],
          block,
          true,
        );
      return arrow(
        [
          [x, y],
          [x * 0.55, -3],
        ],
        primary,
      );
    }
    if (!i)
      return index === 1
        ? null
        : arrow(
            index === 2
              ? [
                  [x, y],
                  [10, -3],
                  [10, 10],
                ]
              : [
                  [x, y],
                  [0, 21],
                ],
            primary,
          );
    if (i < 3 && index === 1)
      return arrow(routePoints(0, false, i), i === 1 ? primary : alternate);
    return arrow(
      [
        [x, y],
        [x * 1.1, i <= 2 && !goalKick ? 14 : 3],
      ],
      block,
      true,
    );
  }
  return (
    <svg viewBox="0 0 180 116" aria-hidden="true">
      {spots.map((p, i) => (
        <g key={i}>{path(p, i)}</g>
      ))}
      {spots.map((p, i) => {
        const [x, y] = plot(p);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i === 0 ? 4.2 : 3}
            fill={i ? "#fff" : "#ffd544"}
            stroke="#07142a"
            strokeWidth="1.3"
          />
        );
      })}
    </svg>
  );
}
