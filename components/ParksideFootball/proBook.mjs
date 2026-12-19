import { expandedOffense, expandedDefense } from "./packages.mjs";
// Offense indices 1–5 are also the receiver keys. All paths are measured
// in yards from scrimmage. The diagrams and the simulation share this data.
export const positions = [
  ["QB", "X", "Z", "Slot", "TE", "HB", "LT", "LG", "C", "RG", "RT"],
  ["FS", "LCB", "RCB", "Nickel", "SS", "Mike", "Will", "LE", "DT", "NT", "RE"],
];
export const targets = [1, 2, 3, 4, 5];
export const lineIds = [6, 7, 8, 9, 10];
export const proTabs = [
  ["Quick", "Dropback", "Deep", "Run", "Play action", "Screens"],
  ["Man", "Zone", "Blitz", "Match"],
];
export const hotKeys = ["Z", "X", "B", "N", "M"];
export const proHot = ["Base", "Go", "Out", "Slant", "Curl", "Drag", "Flat"];
export const formations = {
  Doubles: [-19, 19, -10, 9, -3],
  Trips: [-18, 20, 14, 7, -3],
  Bunch: [-17, 13, 10, 7, -3],
  Tight: [-12, 13, -7, 6, 0],
  Empty: [-20, 20, -13, 13, 7],
  Pistol: [-18, 18, -10, 6, 0],
};
// Each concept has favorable looks (counters) and coverages that take away
// the primary read (stops). Both are keyed by the defensive call below.
function play(
  name,
  set,
  description,
  routes,
  counters,
  stops,
  primary,
  gap = null,
) {
  return {
    name,
    set,
    description,
    routes: routes ? routes.split(" ") : [],
    counters,
    stops,
    primary,
    gap,
  };
}
export const offense = [
  play(
    "Double slant",
    "Doubles",
    "Hit the inside break",
    "Slant Slant Flat Flat Hook",
    [0, 2, 12, 14, 16],
    [4, 17, 18, 19, 20],
    1,
  ),
  play(
    "Stick",
    "Trips",
    "Read the flat defender",
    "Go Go Flat Stick Swing",
    [6, 7, 9, 15, 23],
    [0, 12, 14, 17],
    4,
  ),
  play(
    "Mesh",
    "Bunch",
    "Cross under man",
    "Corner Drag Drag Hook Swing",
    [1, 12, 14, 18, 19],
    [0, 3, 5, 17, 22],
    3,
  ),
  play(
    "Hitch seam",
    "Empty",
    "Take soft cushions",
    "Hitch Hitch Go Go Flat",
    [8, 10, 11, 17, 18],
    [1, 6, 7, 9, 14],
    2,
  ),
  play(
    "Speed out",
    "Empty",
    "Throw before the break",
    "Out Out Slant Go Hook",
    [1, 3, 13, 14, 22],
    [0, 5, 6, 9, 16],
    2,
  ),
  play(
    "Spacing",
    "Tight",
    "Sit between zones",
    "Flat Curl Stick Hook Swing",
    [6, 10, 11, 15, 17],
    [2, 3, 4, 5, 12],
    3,
  ),

  play(
    "Drive",
    "Bunch",
    "High and low across",
    "Dig Go Drag Out Angle",
    [7, 11, 14, 15, 19],
    [1, 2, 3, 4, 22],
    3,
  ),
  play(
    "Levels",
    "Empty",
    "Stretch the hooks",
    "Post In Dig Drag Swing",
    [0, 2, 5, 13, 22],
    [6, 7, 9, 12, 14],
    3,
  ),
  play(
    "Dagger",
    "Doubles",
    "Clear out the middle",
    "Dig Go Go Drag Flat",
    [7, 10, 18, 20, 23],
    [2, 3, 6, 12, 14],
    1,
  ),
  play(
    "Smash",
    "Tight",
    "Corner over a hitch",
    "Hitch Hitch Corner Corner Hook",
    [6, 9, 12, 16, 19],
    [1, 2, 8, 15, 21],
    4,
  ),
  play(
    "Texas",
    "Pistol",
    "Isolate the linebacker",
    "Go Post Out Corner Angle",
    [0, 3, 4, 5, 18],
    [2, 12, 14, 19, 22],
    5,
  ),
  play(
    "Crossers",
    "Empty",
    "Lead across the hashes",
    "Go Over Over Go Out",
    [0, 2, 4, 12, 14],
    [3, 6, 10, 18, 19],
    2,
  ),

  play(
    "Four verts",
    "Empty",
    "Split the deep thirds",
    "Go Go Go Go Hook",
    [6, 7, 11, 13, 23],
    [1, 4, 8, 12, 14],
    3,
  ),
  play(
    "Scissors",
    "Trips",
    "Cross the deep safety",
    "Comeback Post Corner In Flat",
    [6, 9, 11, 21, 23],
    [1, 8, 14, 18, 19],
    2,
  ),
  play(
    "Post wheel",
    "Bunch",
    "Wrap around the post",
    "Dig Post Wheel Drag Flat",
    [0, 3, 4, 13, 18],
    [8, 10, 12, 17, 20],
    3,
  ),
  play(
    "Sluggo",
    "Empty",
    "Sell the slant",
    "Sluggo Sluggo Out Go Drag",
    [2, 3, 4, 6, 16],
    [7, 11, 12, 14, 21],
    1,
  ),
  play(
    "Mills",
    "Tight",
    "Post behind the dig",
    "Post Comeback Dig Go Swing",
    [7, 10, 15, 17, 19],
    [2, 9, 13, 14, 22],
    1,
  ),
  play(
    "Sail",
    "Trips",
    "Flood the sideline",
    "Post Go Sail Flat Hook",
    [6, 7, 10, 11, 14],
    [0, 1, 3, 5, 16],
    3,
  ),

  play(
    "Inside zone",
    "Pistol",
    "Read the guard",
    "",
    [6, 7, 9, 18, 20],
    [2, 5, 12, 14, 17],
    5,
    1.8,
  ),
  play(
    "Outside zone",
    "Trips",
    "Stretch the edge",
    "",
    [0, 10, 12, 14, 16],
    [6, 22, 23],
    5,
    9,
  ),
  play(
    "Power O",
    "Pistol",
    "Follow the pulling guard",
    "",
    [1, 6, 7, 18, 20],
    [5, 12, 14, 17, 22],
    5,
    4.4,
  ),
  play(
    "Counter GT",
    "Tight",
    "Sell left, cut back",
    "",
    [0, 6, 9, 10, 20],
    [2, 12, 14, 16, 17],
    5,
    5.5,
  ),
  play(
    "HB draw",
    "Doubles",
    "Let the rush pass",
    "",
    [6, 7, 9, 18, 19],
    [5, 12, 14, 15, 22],
    5,
    0,
  ),
  play(
    "QB sweep",
    "Bunch",
    "Follow the lead back",
    "",
    [1, 8, 10, 12, 14, 20],
    [7, 19, 22],
    0,
    10,
  ),

  play(
    "Boot flood",
    "Tight",
    "Roll out to three levels",
    "Over Go Sail Flat Swing",
    [1, 7, 9, 11, 19],
    [2, 5, 12, 22, 23],
    4,
  ),
  play(
    "PA glance",
    "Pistol",
    "Slant behind the box",
    "Slant Post Go In Swing",
    [0, 2, 13, 16, 22],
    [8, 12, 15, 17, 21],
    1,
  ),
  play(
    "Y leak",
    "Bunch",
    "Slip the tight end out",
    "Go Post Drag Leak Swing",
    [2, 3, 5, 14, 19],
    [7, 9, 12, 13, 23],
    4,
  ),
  play(
    "PA shot",
    "Doubles",
    "Post over a crosser",
    "Post Go Over Corner Hook",
    [0, 5, 14, 16, 18],
    [1, 7, 9, 10, 12],
    1,
  ),
  play(
    "Waggle",
    "Trips",
    "Cross off the run fake",
    "Over Comeback Drag Out Flat",
    [0, 4, 9, 14, 19],
    [7, 12, 15, 17, 22],
    1,
  ),
  play(
    "PA seams",
    "Pistol",
    "Attack the safeties",
    "Out Out Go Go Hook",
    [7, 9, 11, 13, 14],
    [0, 1, 3, 4, 5],
    4,
  ),

  play(
    "HB screen",
    "Doubles",
    "Invite the edge rush",
    "Go Post Go In Screen",
    [1, 13, 14, 15, 22],
    [2, 4, 5, 17, 23],
    5,
  ),
  play(
    "Bubble",
    "Trips",
    "Get outside the blitz",
    "Post Go Bubble Stick Angle",
    [8, 11, 17, 21, 23],
    [0, 2, 12, 15, 19],
    3,
  ),
  play(
    "Tunnel",
    "Bunch",
    "Cut inside the convoy",
    "Go Tunnel Corner Go Swing",
    [6, 8, 11, 14, 15],
    [0, 1, 2, 3, 22],
    2,
  ),
  play(
    "Slow screen",
    "Pistol",
    "Delay, then slip left",
    "Comeback Go Go Over Screen",
    [10, 14, 15, 17, 21],
    [0, 4, 12, 19, 20],
    5,
  ),
  play(
    "TE screen",
    "Tight",
    "Slip behind the rush",
    "Go Go Over Bubble Angle",
    [1, 5, 13, 14, 16],
    [0, 2, 6, 7, 12],
    4,
  ),
  play(
    "Swing pass",
    "Doubles",
    "Beat pressure wide",
    "Go Go Corner Out Swing",
    [9, 10, 11, 15, 18],
    [1, 2, 3, 5, 22],
    5,
  ),
];

// Each call specifies rushers, man responsibilities and zone landmarks.
// Landmarks can be deep caps, underneath drops, a spy or a double team.
const fronts = [7, 8, 9, 10];
const four = [1, 2, 3, 4, 5];
const hook = [
  [5, -6, 6],
  [6, 6, 6],
];
const halves = [
  [0, -11, 16],
  [4, 11, 16],
];
const thirds = [
  [1, -17, 15],
  [0, 0, 17],
  [2, 17, 15],
];
const flats = [
  [3, -17, 4],
  [4, 17, 4],
];
const quarters = [
  [1, -18, 16],
  [0, -6, 17],
  [4, 6, 17],
  [2, 18, 16],
];
function cover(
  name,
  description,
  zones,
  man = [],
  rush = fronts,
  behavior = "",
) {
  return { name, description, zones, man, rush, behavior };
}
export const defense = [
  cover(
    "Cover 1",
    "Single high + help",
    [
      [0, 0, 15],
      [6, 0, 6],
    ],
    four,
  ),
  cover("2 man", "Trail with two high", halves, [1, 2, 3, 6, 5]),
  cover(
    "Press one",
    "Jam the release",
    [
      [0, 0, 14],
      [6, 0, 4],
    ],
    four,
    fronts,
    "press",
  ),
  cover(
    "Robber",
    "Jump crossing routes",
    [
      [0, 0, 16],
      [4, 0, 8],
    ],
    [1, 2, 3, 6, 5],
    fronts,
    "rob",
  ),
  cover(
    "Double X",
    "Bracket the wideout",
    [
      [0, -15, 12],
      [6, 5, 8],
    ],
    four,
    fronts,
    "double",
  ),
  cover(
    "QB mirror",
    "Spy the scramble",
    [
      [0, 0, 16],
      [6, 0, 2],
    ],
    four,
    fronts,
    "spy",
  ),

  cover("Cover 2", "Squat in both flats", [
    ...halves,
    [1, -19, 4],
    [2, 19, 4],
    [3, 0, 9],
    ...hook,
  ]),
  cover("Cover 3", "Three deep, four under", [...thirds, ...flats, ...hook]),
  cover("Quarters", "Cap vertical routes", [
    ...quarters,
    [3, -14, 5],
    [5, 0, 6],
    [6, 14, 5],
  ]),
  cover("Tampa 2", "Carry the seam", [
    ...halves,
    [1, -18, 5],
    [2, 18, 5],
    [3, -8, 7],
    [5, 0, 13],
    [6, 8, 7],
  ]),
  cover(
    "Sticks",
    "Guard the first down",
    [...thirds, ...flats, ...hook],
    [],
    fronts,
    "sticks",
  ),
  cover("Cloud", "Trap one sideline", [
    [1, -17, 3],
    [0, -13, 14],
    [4, 1, 16],
    [2, 17, 15],
    [3, 16, 5],
    ...hook,
  ]),

  cover(
    "Double A",
    "Send both backers",
    [],
    [1, 2, 3, 4, 0],
    [...fronts, 5, 6],
    "gaps",
  ),
  cover(
    "Nickel fire",
    "Attack the slot",
    [[0, 0, 15]],
    [1, 2, 6, 4, 5],
    [...fronts, 3],
  ),
  cover(
    "Zero heat",
    "All-out man blitz",
    [],
    [1, 2, 3, 6, 5],
    [...fronts, 0, 4],
  ),
  cover(
    "Zone fire",
    "Three under, three deep",
    [...thirds, ...flats, [5, 0, 6]],
    [],
    [...fronts, 6],
  ),
  cover(
    "Sam crash",
    "Overload strong side",
    [[0, 0, 16]],
    [1, 2, 3, 4, 5],
    [...fronts, 6],
    "overload",
  ),
  cover(
    "Cross dog",
    "Loop both backers",
    [...thirds, [3, -13, 5], [4, 12, 5], [9, 0, 4]],
    [],
    [7, 8, 10, 5, 6],
    "twist",
  ),

  cover(
    "Match 3",
    "Carry vertical threats",
    [...thirds, ...flats, ...hook],
    [],
    fronts,
    "match",
  ),
  cover(
    "Palms",
    "Read the slot release",
    [...halves, [1, -17, 6], [2, 17, 6], [3, 0, 8], ...hook],
    [],
    fronts,
    "match",
  ),
  cover(
    "Cover 6",
    "Quarter, quarter, half",
    [[1, -18, 14], [0, -6, 15], [4, 12, 16], [2, 18, 4], [3, -15, 5], ...hook],
    [],
    fronts,
    "match",
  ),
  cover(
    "Buzz",
    "Rob the low hole",
    [...thirds, [4, 0, 5], [3, -17, 5], [5, -6, 8], [6, 15, 4]],
    [],
    fronts,
    "rob",
  ),
  cover(
    "Contain",
    "Box in bootlegs",
    [
      [0, 0, 14],
      [6, 0, 3],
    ],
    four,
    fronts,
    "contain",
  ),
  cover(
    "Sim pressure",
    "Drop an end, send slot",
    [...thirds, [7, -14, 4], [4, 14, 4], ...hook],
    [],
    [3, 8, 9, 10],
    "twist",
  ),
];
// Existing play IDs are saved in completed downs. Append to the books
// and use explicit group membership for timing, AI and the six-card pages.
function expand(book, extra) {
  const groups = extra.map((_, family) =>
    Array.from({ length: 6 }, (_, i) => family * 6 + i),
  );
  for (const [family, additions] of extra.entries()) {
    for (const call of additions) groups[family].push(book.push(call) - 1);
  }
  return groups;
}
export const proGroups = [
  expand(offense, expandedOffense(play)),
  expand(defense, expandedDefense(cover)),
];
const familyIndex = proGroups.map((groups) => {
  const lookup = [];
  groups.forEach((group, f) =>
    group.forEach((id) => {
      lookup[id] = f;
    }),
  );
  return lookup;
});
export const familyOf = (id, side = 0) => familyIndex[side][id];
export const wideRun = (id) => Math.abs(offense[id].gap) >= 7;
export const zoneRun = (id) => [18, 19, 23, 54, 57, 58, 59].includes(id);
export const counterRun = (id) => id === 21 || id === 56;
export const drawRun = (id) => id === 22 || id === 58;

// Match new defensive assignments to existing concepts as well. Keep
// the two directions of the matchup table consistent for the coach.
const additionalMatchups = [
  [
    [30, 36, 41],
    [29, 34, 44],
  ],
  [
    [30, 35, 38],
    [24, 28, 32],
  ],
  [
    [24, 26, 38],
    [27, 29, 44],
  ],
  [
    [30, 31, 35],
    [24, 32, 36],
  ],
  [
    [29, 35, 41],
    [24, 33, 44],
  ],
  [
    [30, 38, 41],
    [27, 32, 34],
  ],
  [
    [24, 26, 39],
    [27, 34, 44],
  ],
  [
    [30, 31, 35],
    [24, 38, 41],
  ],
  [
    [30, 34, 46],
    [25, 35, 42],
  ],
  [
    [31, 32, 44],
    [28, 30, 42],
  ],
  [
    [24, 26, 29],
    [27, 34, 46],
  ],
  [
    [24, 26, 38],
    [27, 29, 44],
  ],
  [
    [31, 32, 34],
    [26, 35, 42],
  ],
  [
    [30, 31, 44],
    [25, 35, 43],
  ],
  [
    [24, 30, 33],
    [28, 35, 42],
  ],
  [
    [24, 29, 32],
    [26, 35, 42],
  ],
  [
    [30, 31, 34],
    [26, 35, 45],
  ],
  [
    [30, 36, 44],
    [25, 43, 47],
  ],
  [
    [26, 33, 35],
    [27, 36, 41],
  ],
  [
    [36, 38, 41],
    [33, 39, 47],
  ],
  [
    [26, 31, 35],
    [34, 36, 41],
  ],
  [
    [26, 30, 35],
    [36, 40, 41],
  ],
  [
    [26, 35, 42],
    [27, 36, 41],
  ],
  [
    [26, 36, 38],
    [27, 46, 47],
  ],
  [
    [30, 36, 41],
    [33, 39, 47],
  ],
  [
    [32, 36, 41],
    [27, 29, 34],
  ],
  [
    [24, 32, 36],
    [28, 43, 47],
  ],
  [
    [30, 32, 34],
    [26, 35, 42],
  ],
  [
    [30, 36, 41],
    [33, 39, 47],
  ],
  [
    [30, 31, 34],
    [26, 35, 42],
  ],
  [
    [36, 38, 41],
    [27, 34, 46],
  ],
  [
    [35, 36, 41],
    [32, 39, 47],
  ],
  [
    [36, 38, 40],
    [24, 32, 44],
  ],
  [
    [36, 38, 41],
    [27, 34, 46],
  ],
  [
    [36, 39, 41],
    [28, 32, 34],
  ],
  [
    [35, 36, 41],
    [32, 33, 47],
  ],
];
for (const [id, [attack, stop]] of additionalMatchups.entries()) {
  offense[id].counters.push(...attack);
  offense[id].stops.push(...stop);
}
export function duty(coverage, i) {
  const call = defense[coverage];
  if (call.rush.includes(i))
    return call.behavior === "contain" && (i === 7 || i === 10)
      ? "Contain"
      : "Rush";
  const mark = call.man.indexOf(i) + 1;
  if (mark) return "Man " + positions[0][mark];
  if (call.behavior === "spy" && i === 6) return "Spy";
  if (call.behavior === "double" && i === 0) return "Help X";
  if (call.behavior === "cone" && i === 6) return "Help slot";
  if (call.behavior === "bracketZ" && i === 0) return "Help Z";
  const [, x, y] = call.zones.find(([id]) => id === i);
  return y >= 12
    ? "Deep"
    : Math.abs(x) >= 14
      ? "Flat"
      : call.behavior === "sticks"
        ? "Sticks"
        : "Hook";
}
export const proBooks = [offense, defense].map((side, s) =>
  side.map((call, id) => [
    call.name,
    proTabs[s][familyOf(id, s)],
    call.description,
    s
      ? offense.flatMap((p, i) => (p.stops.includes(id) ? [i] : []))
      : call.counters,
  ]),
);
export const proCalls = proBooks.map((side) =>
  side.map((entry) => String(entry[0])),
);
export const proRun = (id) => offense[id].gap != null;
// Break ties where a default call repeatedly lost the fixed practice matchup.
// These preferences are deliberately weaker than evidence from this game.
const firstReads = [
  { 0: 45, 2: 26, 25: 38, 28: 41, 29: 10, 31: 9, 38: 11, 44: 17, 47: 51 },
  {
    6: 2,
    27: 42,
    37: 3,
    40: 26,
    41: 21,
    43: 18,
    44: 2,
    45: 6,
    51: 8,
    52: 12,
    53: 13,
    60: 6,
    61: 12,
    64: 47,
    71: 29,
  },
];
export const featuredCounter = (side, against) => firstReads[side][against];
export const proFavorites = [
  [0, 7],
  [12, 14],
  [20, 2],
  [2, 6],
  [21, 23],
];

const cuts = {
  Pivot: [
    [-5, 3],
    [3, 5],
  ],
  Snag: [
    [-5, 5],
    [-5, 4],
  ],
  Glance: [
    [0, 5],
    [-9, 12],
  ],
  Arrow: [
    [8, 2],
    [14, 3],
  ],
  Seam: [
    [-3, 7],
    [-3, 28],
  ],
  DoubleOut: [
    [0, 5],
    [4, 6],
    [4, 28],
  ],
  Orbit: [
    [-3, -3],
    [7, -2],
    [10, 9],
  ],
  Delay: [
    [-2, -2],
    [1, -1],
    [11, 4],
  ],
  Go: [[0, 37]],
  Slant: [
    [0, 3],
    [-16, 13],
  ],
  Out: [
    [0, 5],
    [9, 5],
  ],
  In: [
    [0, 6],
    [-13, 6],
  ],
  Flat: [
    [10, 1],
    [15, 2],
  ],
  Stick: [
    [0, 5],
    [3, 5],
  ],
  Swing: [
    [7, -1],
    [14, 1],
    [17, 8],
  ],
  Drag: [
    [0, 3],
    [-28, 4],
  ],
  Post: [
    [0, 11],
    [-18, 29],
  ],
  Corner: [
    [0, 10],
    [13, 23],
  ],
  Curl: [
    [0, 10],
    [-2, 8],
  ],
  Hook: [
    [0, 7],
    [0, 6],
  ],
  Hitch: [
    [0, 5],
    [0, 4],
  ],
  Dig: [
    [0, 12],
    [-21, 12],
  ],
  Angle: [
    [5, 0],
    [-6, 9],
  ],
  Over: [
    [0, 6],
    [-30, 17],
  ],
  Wheel: [
    [8, 3],
    [9, 26],
  ],
  Comeback: [
    [0, 14],
    [3, 11],
  ],
  Sluggo: [
    [0, 4],
    [-3, 7],
    [-3, 30],
  ],
  Sail: [
    [0, 8],
    [11, 13],
  ],
  Leak: [
    [-6, 0],
    [-21, 5],
  ],
  Screen: [
    [0, 1],
    [8, 1],
    [12, 5],
  ],
  Bubble: [
    [2, -2],
    [10, -1],
    [13, 6],
  ],
  Tunnel: [
    [-1, -1],
    [-9, 1],
    [-11, 9],
  ],
};
// The slot crosses behind the line to an open split on the other side.
// Avoid stacking a receiver on the tight end or the fifth wideout.
const across = {
  Doubles: 14,
  Trips: -10,
  Bunch: -9,
  Tight: 9.5,
  Empty: 10,
  Pistol: 12,
};
export function offenseSpots(id, flip, crossed = false) {
  const set = offense[id].set;
  const dir = flip ? -1 : 1;
  return [
    [0, set === "Tight" ? -2 : -4.5],
    ...formations[set].map((x, i) => [
      dir * (crossed && i === 2 ? across[set] : x),
      i < 2 ? 0 : i < 4 ? -1.4 : x === 0 ? -7 : set === "Empty" ? -2.2 : -5,
    ]),
    ...lineIds.map((i) => [(i - 8) * 1.95, 0]),
  ];
}
export function routePoints(id, flip, i, hot = 0, slotX) {
  const [split, y] = offenseSpots(id, flip)[i];
  const x = i === 3 && slotX != null ? slotX : split;
  const side = Math.sign(x) || (flip ? 1 : -1);
  const route = hot ? proHot[hot] : offense[id].routes[i - 1];
  return [
    [x, y],
    ...cuts[route].map(([dx, depth]) => [
      Math.max(-25, Math.min(25, x + side * dx)),
      depth,
    ]),
  ];
}
export function runPoints(id, flip) {
  const dir = flip ? -1 : 1;
  const { gap, primary } = offense[id];
  const x = gap * dir;
  return [
    offenseSpots(id, flip)[primary],
    [counterRun(id) ? -1.5 * dir : 0, -4],
    [x, Math.abs(x) > 7 ? 0 : 2],
    [x, 13],
  ];
}
// Relative landmarks for the offensive line. A pull crosses behind the
// center before the blocker turns upfield to seek the next defender.
export function pullLandmark(id, i, dir) {
  if ((id === 20 || counterRun(id) || id === 55) && i === 8 - dir)
    return [dir * 4, -1.55];
  if (counterRun(id) && i === 8 - 2 * dir) return [dir * 3, -2.35];
  return null;
}
export function screenBlock(id, i, dir, crossed = false) {
  if (familyOf(id) !== 5) return 0;
  const play = offense[id];
  const sign = Math.sign(formations[play.set][play.primary - 1]) || -1;
  const side = dir * sign * (crossed && play.primary === 3 ? -1 : 1);
  return (i - 8) * side >= 0 ? side : 0;
}
export function blockPath(id, i, flip, slide = 0, crossed = false) {
  const dir = flip ? -1 : 1;
  const p = [(i - 8) * 1.95, 0];
  const pull = pullLandmark(id, i, dir);
  if (pull) return [p, [p[0], pull[1]], pull, [pull[0] + dir, 4]];
  const screen = screenBlock(id, i, dir, crossed);
  if (screen) return [p, [p[0], -1.3], [p[0] + screen * 6, 4]];
  const stretch = wideRun(id)
    ? 2.7 * dir
    : zoneRun(id)
      ? Math.sign(offense[id].gap) * 1.2 * dir
      : 0;
  return [p, [p[0] * 1.1 + slide + stretch, proRun(id) ? 3.5 : 2.4]];
}
export function defenseSpots(id, cushion = 0, front = 0) {
  const { rush, behavior } = defense[id];
  const depth =
    cushion === 2 ? 8 : cushion === 1 || behavior === "press" ? 1.6 : 4;
  const width = front === 1 ? 3.7 : front === 2 ? 7 : 5.1;
  const spots = [
    [0, 14],
    [-18, depth],
    [18, depth],
    [-10, depth],
    [9, 10],
    [-3, 5],
    [4, 5],
    [-width, 1.3],
    [-1.7, 1.3],
    [1.7, 1.3],
    [width, 1.3],
  ];
  for (const [i, x, y] of defense[id].zones)
    if (i === 0 || (i === 4 && y >= 13)) spots[i] = [x * 0.7, Math.min(14, y)];
  for (const i of rush)
    if (i < 7)
      spots[i] = [
        i === 3
          ? -8
          : i === 4
            ? 8
            : i === 0 || i === 5
              ? -1
              : behavior === "overload"
                ? 7
                : 1,
        3.3,
      ];
  return spots;
}

// Scouting uses completed plays only. A call is locked before the opponent
// chooses a play, so an audible can genuinely catch the CPU out.
// Consult earlier meetings with the looks we expect, even after they're
// outside the five-down window. Never peek at the other team's current call.
function matchupGrades(g, side, cpu, recent) {
  const grades = new Map();
  const expected = new Set(recent.map((r) => (side ? r.attack : r.defense)));
  if (!expected.size || g.drill) return grades;
  const depth = g.target - g.line;
  for (const r of g.log.reps) {
    if (
      r.side !== (cpu ? 1 - side : side) ||
      !expected.has(side ? r.attack : r.defense)
    )
      continue;
    const call = side ? r.defense : r.attack;
    const success = r.td || r.yards >= r.need || (r.down < 3 && r.yards >= 5);
    const won = side ? !success : success;
    const same = depth <= 3 === r.need <= 3 && g.down >= 3 === r.down >= 3;
    const evidence = (won ? 0.55 : -0.85) * (same ? 1 : 0.4);
    grades.set(call, (grades.get(call) ?? 0) * 0.85 + evidence);
  }
  return grades;
}
export function proWeights(g, side, cpu, team, learned) {
  const recent = g.history[cpu ? 1 - side : side];
  const left = g.target - g.line;
  const short = left <= 3 || g.line >= 96;
  const margin = g.score[g.offense] - g.score[1 - g.offense];
  const late = g.quarter === 4 && g.clock < 40;
  const long =
    (g.down >= 3 && left >= 7) ||
    (late && margin < 0) ||
    (g.quarter === 2 && g.clock < 10 && g.line < 63);
  const risk = short
    ? [
        [1.8, 0.5, 0.12, 2.5, 0.8, 0.9],
        [1.6, 0.55, 1.6, 1],
      ]
    : long
      ? [
          [0.7, 2.2, 2.5, 0.14, 1, 0.55],
          [0.8, 2, 1, 1.6],
        ]
      : [
          [1, 1, 0.75, 1.6, 1, 0.65],
          [1, 1, 0.72, 0.85],
        ];
  const favorite = proFavorites[g.opponent];
  const grades = matchupGrades(g, side, cpu, recent);
  return proBooks[side].map((entry, id) => {
    const family = familyOf(id, side);
    const profile = side
      ? team.defense[family]
      : team.attack[[0, 0, 1, 2, 3, 3][family]];
    let w =
      risk[side][family] *
      (cpu ? profile * (id === favorite[side] ? 2 : 1) : 1);
    const answers = entry[3];
    const known =
      g.drill?.opposingCall >= 0
        ? g.drill.opposingCall
        : side
          ? recent.at(-1)?.attack
          : recent.at(-1)?.defense;
    if (known != null && id === featuredCounter(side, known)) w *= 1.35;
    if (!cpu) {
      const drill = g.drill?.opposingCall;
      if (drill >= 0) {
        if (answers.includes(drill)) w *= 6;
        if (proBooks[1 - side][drill][3].includes(id)) w *= 0.14;
        if (!side && [12, 14].includes(drill) && [0, 4].includes(id)) w *= 2.5;
        if (side && drill === 12 && id === 8) w *= 3;
      } else if (answers.includes(favorite[1 - side])) w *= 1.8;
    }
    if (cpu) {
      const emphasis = [0.26, 0.6, 0.94][g.level ?? 1];
      w *=
        1 +
        Math.min(
          4,
          answers.reduce((total, n) => total + (learned?.[n] ?? 0), 0) *
            emphasis,
        );
      // A veteran opponent avoids repeating a matchup the player just
      // exploited. This never inspects an unplayed selection.
      const latest = recent.at(-1);
      if (g.level === 2 && latest) {
        const look = side ? latest.attack : latest.defense;
        const hurt = side ? latest.yards >= 7 : latest.yards <= 2;
        if (hurt && proBooks[1 - side][look][3].includes(id)) w *= 0.16;
        if (hurt && answers.includes(look)) w *= 1.8;
        if (side && latest.yards > 18 && [1, 8, 20].includes(id)) w *= 1.7;
      }
    }
    if (!side) {
      if (g.line >= 86 && family === 2) w *= 0.14;
      if (late && margin > 0 && family === 3) w *= 3;
      if (late && g.clock <= 5 && margin <= 0 && g.line < 80)
        w *= family === 2 ? 9 : 0.1;
      if (recent.at(-1)?.pressureSide && [0, 5].includes(family)) w *= 2;
      if (proRun(recent.at(-1)?.attack ?? 0) && family === 4) w *= 1.45;
    } else {
      if (
        ["spy", "contain"].includes(defense[id].behavior) &&
        recent.some((r) => r.scramble)
      )
        w *= 3;
      if (id === 34) w *= g.line >= 88 ? 5 : 0.16;
      if (id === 35) w *= long && left >= 15 ? 5 : 0.08;
      if (id === 25 && recent.filter((r) => r.target === 2).length >= 2) w *= 4;
      if (id === 28 && recent.filter((r) => r.target === 3).length >= 2) w *= 4;
      if (
        [33, 47].includes(id) &&
        recent.filter((r) => wideRun(r.attack)).length >= 2
      )
        w *= 4;
      if (id === 4 && recent.filter((r) => r.target === 1).length >= 2) w *= 3;
      if (id === 10 && long) w *= 1.8;
    }
    recent.forEach((r, j) => {
      const age = (j + 1) / recent.length;
      if (answers.includes(side ? r.attack : r.defense)) w *= 1 + age * 1.25;
      if (id === (side ? r.defense : r.attack))
        w *=
          1 -
          age *
            (side ? (r.yards >= 7 ? 0.76 : 0.36) : r.yards <= 1 ? 0.76 : 0.36);
    });
    const confidence = cpu ? [0.25, 0.7, 1][g.level ?? 1] : 0.85;
    return (
      w *
      Math.exp(confidence * Math.max(-1.5, Math.min(1, grades.get(id) ?? 0)))
    );
  });
}

export const setNames = Object.keys(formations);
export const setGroups = setNames.map((set) =>
  offense.flatMap((p, i) => (p.set === set ? [i] : [])),
);

// Keep the called play in its own slot and offer an actual change of
// concept at the line instead of three variations on one read.
export function audibles(id, defending) {
  if (defending)
    return [id, familyOf(id, 1) === 1 ? 0 : 7, familyOf(id, 1) === 2 ? 22 : 13];
  const same = setGroups[setNames.indexOf(offense[id].set)];
  const quick = same.find((i) => familyOf(i) === 0) ?? 0;
  const deep = same.find((i) => familyOf(i) === 2) ?? 12;
  const ground = same.find((i) => proRun(i)) ?? 18;
  return [id, familyOf(id) === 0 ? deep : quick, proRun(id) ? deep : ground];
}

export function kickSpots(goalKick, call, depth = goalKick ? 7 : 12) {
  const drop = call === 1 ? 1 : call === 2 ? 5 : goalKick ? 3 : 12;
  return [
    [
      [0, -depth],
      [-19, 0],
      [19, 0],
      [-6, -1],
      [6, -1],
      [-3, -4],
      ...lineIds.map((i) => [(i - 8) * 1.95, 0]),
    ],
    [
      [0, goalKick ? 8 : 38],
      [-18, drop],
      [18, drop],
      [-8, drop],
      [8, drop],
      [-3, 3],
      [3, 3],
      [-5, 1.5],
      [-1.6, 1.5],
      [1.6, 1.5],
      [5, 1.5],
    ],
  ];
}
export function returnSpots() {
  return [
    [
      [0, 6],
      [-13, 10],
      [13, 10],
      [-6, 16],
      [6, 16],
      [-21, 26],
      [21, 26],
      [-12, 27],
      [12, 27],
      [-4, 28],
      [4, 28],
    ],
    [0, -22, 22, -17, 17, -12, 12, -8, 8, -4, 4].map((x, i) => [
      x,
      i ? 62 : 65,
    ]),
  ];
}
