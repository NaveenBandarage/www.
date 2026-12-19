import { tightSplit } from "./playbook.mjs";
import { playColors } from "./game";

const { primary, alternate, block, zone } = playColors;
type Stroke = [string, string];
const goLeft: Stroke = [alternate, "M24 69V10"];
const goRight: Stroke = [primary, "M140 69V10"];
const manLeft: Stroke = [alternate, "M30 46L23 72"];
const manRight: Stroke = [alternate, "M134 46L141 72"];
const rush: Stroke[] = [
  [primary, "M62 55Q54 73 73 81"],
  [primary, "M102 55Q110 73 91 81"],
];

const assignments: Stroke[][] = [
  [
    [alternate, "M24 69V48L113 9"],
    [primary, "M140 69V48L51 9"],
  ],
  [goLeft, goRight],
  [[primary, "M82 85Q110 85 115 62V14"]],
  [
    [alternate, "M24 69V37L6 24"],
    [primary, "M140 69V37L158 24"],
  ],
  [goLeft, [primary, "M140 69V39L87 9"]],
  [[primary, "M82 85V10"]],
  [
    [alternate, "M47 69V47H146"],
    [primary, "M117 69V32H18"],
  ],
  [
    [alternate, "M24 69V24L35 37"],
    [primary, "M140 69V24L129 37"],
  ],
  [
    [alternate, "M47 69V36L75 11"],
    [primary, "M117 69V36L156 10"],
  ],
  [
    [alternate, "M47 69L59 55V10"],
    [primary, "M117 69L105 55V10"],
  ],
  [[primary, "M82 85L62 78L116 45V13"]],
  [[primary, "M82 85L134 61V13"]],
  [
    [alternate, "M47 69L7 53"],
    [primary, "M117 69V39L105 43"],
  ],
  [
    [alternate, "M24 69V29L34 38"],
    [primary, "M140 69V52L122 39V9"],
  ],
  [
    [block, "M69 65L92 54V28"],
    [primary, "M82 85L97 58V12"],
  ],
  [
    [alternate, "M47 69V31H151"],
    [primary, "M117 69L156 52"],
  ],
  [
    [alternate, "M47 69V26H135"],
    [primary, "M117 69L151 55V9"],
  ],
  [
    [alternate, "M117 69L141 35"],
    [primary, "M47 69L82 85Q134 85 134 56V16"],
  ],
  [
    [alternate, "M47 69L82 85Q127 85 146 49"],
    [primary, "M117 69L117 40L78 11"],
  ],
  [
    [primary, "M117 69L47 36V9"],
    [alternate, "M47 69L117 26V9"],
  ],
  [
    [primary, "M47 69L82 85Q96 85 96 34L84 11"],
    [block, "M95 65L122 42"],
  ],
];
const stops: Stroke[][] = [
  [...rush, manLeft, manRight, [zone, "M82 24V8"]],
  [...rush, manLeft, manRight, [primary, "M82 42V80"]],
  [...rush, [zone, "M30 35L38 14"], [zone, "M134 35L126 14"]],
  [...rush, manLeft, manRight, [zone, "M82 24V45"]],
  [...rush, [zone, "M30 35L42 13"], [zone, "M134 35L122 13"]],
  [
    ...rush,
    [zone, "M30 35L33 19"],
    [zone, "M134 35L131 19"],
    [alternate, "M82 39V59"],
  ],
  [rush[0], [primary, "M102 55Q130 85 90 85"], manLeft, manRight],
  [
    ...rush,
    [alternate, "M30 55L24 70"],
    [alternate, "M134 55L140 70"],
    [zone, "M82 24V8"],
  ],
  [
    [primary, "M62 55L42 72V84"],
    [primary, "M102 55L122 72V84"],
    manLeft,
    manRight,
  ],
  [...rush, manLeft, manRight, [zone, "M82 24L124 36"]],
  [
    ...rush,
    [zone, "M30 35L36 21"],
    [zone, "M134 35L128 21"],
    [zone, "M82 24V14"],
  ],
  [
    ...rush,
    manLeft,
    [primary, "M134 46Q118 84 91 85"],
    [zone, "M82 24L126 41"],
  ],
  [...rush, manLeft, [zone, "M134 46L130 58"], [zone, "M82 24L123 14"]],
  [
    ...rush,
    [alternate, "M30 46L58 49L30 22"],
    [alternate, "M134 46L106 49L134 22"],
    [zone, "M82 24V10"],
  ],
  [
    [primary, "M62 55Q75 52 97 80"],
    [primary, "M102 55Q100 47 65 80"],
    manLeft,
    manRight,
  ],
];
const areas: Record<number, number[][]> = {
  12: [
    [123, 16],
    [134, 54],
  ],
  2: [
    [36, 15],
    [82, 21],
    [128, 15],
  ],
  3: [[82, 42]],
  9: [[125, 34]],
  10: [
    [36, 21],
    [82, 16],
    [128, 21],
  ],
  11: [[126, 41]],
  4: [
    [42, 13],
    [122, 13],
  ],
  5: [
    [33, 19],
    [131, 19],
  ],
};
const inks = [primary, alternate, zone, block];

function specialRoutes(
  index: number,
  defense: boolean,
  goalKick: boolean,
): Stroke[] {
  if (!defense) {
    if (index) return assignments[index === 1 ? 0 : 2];
    return [
      [primary, "M82 85V9"],
      [block, "M24 69L42 20"],
      [block, "M140 69L122 20"],
    ];
  }
  if (index === 2) return stops[8];
  if (index === 0 && !goalKick)
    return [
      [zone, "M82 24L58 80"],
      [alternate, "M30 46L41 63"],
      [alternate, "M134 46L112 60"],
      [block, "M62 55L48 72"],
      [block, "M102 55L87 70"],
    ];
  return [
    ...rush,
    [primary, "M30 46Q42 82 75 85"],
    [primary, "M134 46Q122 82 89 85"],
    [zone, index ? "M82 42V76" : "M82 24V43"],
  ];
}

export default function PlayArt({
  index,
  compact = false,
  defense = false,
  teams = false,
  special = false,
  goalKick = false,
}: {
  index: number;
  compact?: boolean;
  defense?: boolean;
  teams?: boolean;
  special?: boolean;
  goalKick?: boolean;
}) {
  const wideY = special
    ? 46
    : [2, 4, 5, 10].includes(index)
      ? 35
      : index === 7
        ? 55
        : 46;
  const split = tightSplit(index) ? 47 : 24;
  const paths: Stroke[] = special
    ? specialRoutes(index, defense, goalKick)
    : teams
      ? [[primary, "M82 84L" + [32, 82, 132][index] + " 10"]]
      : defense
        ? stops[index]
        : assignments[index];
  // Keep the play selectable if its diagram hasn't loaded with the book.
  if (!paths) return null;
  const positions = defense
    ? [
        [30, wideY],
        [62, 55],
        [82, index === 1 ? 42 : index === 5 ? 39 : 24],
        [102, 55],
        [134, wideY],
      ]
    : teams
      ? [
          [20, 58],
          [56, 41],
          [82, 84],
          [108, 41],
          [144, 58],
        ]
      : [
          [split, 69],
          [69, 65],
          [82, 85],
          [95, 65],
          [164 - split, 69],
        ];
  const marker = (color: string) =>
    (teams ? "kick-" : defense ? "def-" : "play-") +
    index +
    "-" +
    inks.indexOf(color);
  return (
    <svg viewBox="0 0 164 96" aria-hidden="true">
      <defs>
        {inks.map((color) => (
          <marker
            key={color}
            id={marker(color)}
            markerUnits="userSpaceOnUse"
            markerWidth={compact ? 17 : 13}
            markerHeight={compact ? 17 : 13}
            refX="9"
            refY="6"
            viewBox="0 0 12 12"
            orient="auto"
          >
            <path
              d="M0 0L12 6L0 12L3 6Z"
              fill={color}
              stroke="#08192e"
              strokeWidth="1"
            />
          </marker>
        ))}
      </defs>
      <g stroke="#fff" opacity=".62">
        {[48, 116].map((x) => (
          <path
            key={x}
            d={"M" + x + " 0v96"}
            strokeWidth={compact ? 3 : 5}
            strokeDasharray={compact ? "2 9" : "1 4"}
          />
        ))}
      </g>
      <path d="M0 66H164" stroke="#51c8ff" strokeWidth="2" opacity=".85" />
      {defense &&
        !teams &&
        !special &&
        areas[index]?.map(([x, y]) => (
          <ellipse
            key={x}
            cx={x}
            cy={y}
            rx="24"
            ry="12"
            fill={zone}
            fillOpacity=".24"
            stroke={zone}
            strokeWidth="1.5"
          />
        ))}
      {!defense && !teams && (
        <g stroke={block} strokeWidth={compact ? 5 : 3} fill="none">
          <path d="M69 65L62 46M56 48L68 44M95 65L102 46M96 44L108 48" />
        </g>
      )}
      {paths.map(([, path]) => (
        <path
          key={path}
          d={path}
          stroke="#071931"
          strokeWidth={compact ? 9 : 6}
          strokeLinejoin="round"
          fill="none"
        />
      ))}
      {paths.map(([color, path]) => (
        <path
          key={path}
          d={path}
          stroke={color}
          strokeWidth={compact ? 6 : 3.5}
          strokeLinejoin="round"
          fill="none"
          markerEnd={"url(#" + marker(color) + ")"}
        />
      ))}
      {positions.map(([x, y], i) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r={compact ? 6.6 : 5}
          stroke="#071222"
          strokeWidth="1.7"
          fill={i === 2 ? "#ffda42" : "#f5faff"}
        />
      ))}
    </svg>
  );
}
