import type { GameLog } from "./review";
import {
  proBooks,
  proGroups,
  familyOf,
  wideRun,
  zoneRun,
  counterRun,
  drawRun,
  proCalls,
  proRun,
  proHot,
  proWeights,
  proFavorites,
  offense as concepts,
  defense as schemes,
  offenseSpots,
  defenseSpots,
  routePoints,
  targets,
  lineIds,
  pullLandmark,
  screenBlock,
  kickSpots,
  returnSpots,
} from "./proBook.mjs";
import {
  books,
  calls,
  groups,
  sections,
  isRun,
  teams,
  tightSplit,
  directionalCoverage,
} from "./playbook.mjs";
export { calls, teams, isRun } from "./playbook.mjs";
// Positions are in yards, measured from the current offense's goal line.
export const goal = 60;
export const sideline = 15;
export const lengthOf = (g: Game) => (g.pro ? 100 : goal);
export const widthOf = (g: Game) => (g.pro ? 80 / 3 : sideline);
export const running = (g: Game, id = g.play) =>
  g.pro ? proRun(id) : isRun(id);
export const eligible = (g: Game) => (g.pro && !g.special ? targets : [1, 2]);
export const quarterLength = 60;
export const matchLengths = [
  { seconds: quarterLength, label: "1 min / qtr" },
  { seconds: 75, label: "5 min game" },
  { seconds: 300, label: "5 min / qtr" },
] as const;
type QuarterSeconds = (typeof matchLengths)[number]["seconds"];
export const kickTime = 2.1;
export const returnLanes = ["Left", "Middle", "Right"];
export const roster = [
  ["Jules", "Pip", "Max", "Lou", "Kit"],
  ["Ash", "Sunny", "Nico", "Ace", "Jo"],
];
export const playColors = {
  primary: "#ff5145",
  alternate: "#ffd128",
  block: "#e3f2ff",
  zone: "#46caef",
};
export interface Point {
  x: number;
  y: number;
}
export interface Player extends Point {
  step: number;
  vx: number;
  vy: number;
  heading: number;
}
interface Kick {
  stage: "aim" | "power" | "flight";
  aim: number;
  power: number;
  elapsed: number;
  distance: number;
}
interface Pass {
  loft?: boolean;
  start: Point;
  end: Point;
  receiver: number;
  swatAt?: number;
  inPosition?: number;
  duration: number;
  elapsed: number;
}
export interface BoxScore {
  snaps: number;
  yards: number;
  completions: number;
  attempts: number;
  rushes: number;
  rushYards: number;
  sacks: number;
  picks: number;
}
function freshStats(): BoxScore {
  return {
    snaps: 0,
    yards: 0,
    completions: 0,
    attempts: 0,
    rushes: 0,
    rushYards: 0,
    sacks: 0,
    picks: 0,
  };
}

// Difficulty changes how quickly the visitors process a read. Field
// dimensions, throwing speed and tackle reach stay the same for both teams.
export const levels = [
  {
    label: "Rookie",
    note: "More time in the pocket. Slower reads and coverage breaks.",
    reaction: 0.31,
    read: 0.24,
    progression: 1.65,
    delay: 0.22,
  },
  {
    label: "Veteran",
    note: "Balanced reads and adjustments to your recent calls.",
    reaction: 0.18,
    read: 0.14,
    progression: 1.35,
    delay: 0,
  },
  {
    label: "All-Star",
    note: "Quicker progressions and sharper breaks on the ball.",
    reaction: 0.135,
    read: 0.1,
    progression: 1.13,
    delay: -0.1,
  },
];
export const drills = [
  { label: "1st & 10 · Own 25", line: 25, down: 1, toGo: 10 },
  { label: "3rd & 2 · Midfield", line: 50, down: 3, toGo: 2 },
  { label: "3rd & 12 · Own 40", line: 40, down: 3, toGo: 12 },
  { label: "2nd & goal · Opp 7", line: 93, down: 2, toGo: 7 },
  { label: "4th & goal · Opp 1", line: 99, down: 4, toGo: 1 },
];

export interface Drill {
  side: 0 | 1;
  situation: number;
  opposingCall: number;
  spot?: { line: number; down: number; toGo: number };
}

export interface Game {
  level?: number;
  drill?: Drill;
  reps?: number;
  stats?: BoxScore[];
  log: GameLog;
  autoThrow?: boolean;
  pro?: boolean;
  contact?: number[];
  pickups?: number[];
  pressured?: number;
  chipped?: boolean;
  pickReturn?: boolean;
  conversion?: boolean;
  rushMove?: number;
  readsAt?: number;
  scanning?: boolean;
  shell?: number;
  crossed?: boolean;
  motionTarget?: number;
  sendMotion?: boolean;
  checked?: boolean;
  runGap?: number;
  paths?: Point[][];
  matched?: number[];
  phase: "ready" | "live" | "dead" | "final";
  offense: 0 | 1;
  opponent: number;
  history: [Read[], Read[]];
  bookTab: number;
  bookPage?: number;
  preferredSide: number;
  cushion: number;
  front: number;
  protection: number;
  coverageSide: number;
  tendencies?: [number[][], number[][]];
  throwingTo: number;
  hot: number[];
  score: number[];
  quarter: number;
  quarterSeconds: QuarterSeconds;
  clock: number;
  line: number;
  target: number;
  down: number;
  attack: Player[];
  defense: Player[];
  play: number;
  coverage: number;
  runner: number;
  selected: number;
  pass: Pass | null;
  kick: Kick | null;
  kickoff: "setup" | "air" | "return" | null;
  // Calls are indexed in specialPlays. Keep the return call through
  // the change of possession to determine how many blockers are available.
  special: boolean;
  kickCall: number;
  returnCall: number;
  fakeReads: number;
  savedRead?: number;
  puntFrom: number; // Punt origin in receiving coordinates, zero on kickoffs
  fairCatch: boolean;
  landing: number;
  huddle: boolean;
  flipped: boolean;
  elapsed: number;
  boost: number;
  dive: number;
  lane: number;
  throwAt: number;
  scrambled: boolean;
  message: string;
  spin: number;
  evaded: number;
  lastPlay?: Game;
  tackler?: number;
}

const player = (x: number, y: number): Player => ({
  x,
  y,
  step: 0,
  vx: 0,
  vy: 0,
  heading: 0,
});
const clamp = (n: number, limit: number) =>
  Math.min(limit, Math.max(-limit, n));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const adjustments = {
  shell: ["Base", "Two high", "Bluff"],
  cushion: ["Base", "Press", "Off"],
  front: ["Base", "Pinch", "Wide"],
  protection: ["Even", "Left", "Right"],
};

export function adjust(g: Game, key: keyof typeof adjustments) {
  if (
    g.phase !== "ready" ||
    g.special ||
    g.kickoff ||
    g.huddle ||
    (key === "shell" && !g.pro) ||
    (key === "protection") !== !g.offense
  )
    return;
  g[key] =
    ((g[key] ?? 0) + 1) %
    (key === "protection" &&
    g.pro &&
    !running(g) &&
    concepts[g.play].set !== "Empty"
      ? 4
      : adjustments[key].length);
  formation(g);
}

export function formation(g: Game) {
  g.coverageSide ??= g.preferredSide || 1;
  if (g.pro) return fullFormation(g);
  if (g.kickoff === "setup") {
    g.attack = [
      player(0, 6),
      player(-10, 10),
      player(10, 10),
      player(-4, 15),
      player(4, 15),
    ];
    g.defense = [
      player(0, 43),
      player(-11, 39),
      player(11, 39),
      player(-5, 39),
      player(5, 39),
    ];
    for (const p of g.defense) p.heading = Math.PI;
    return;
  }
  const y = g.line;
  const split = receiverSplit(g);
  g.attack = [
    player(0, y - 3),
    player(-split, y - 0.6),
    player(split, y - 0.6),
    player(-2.3, y),
    player(2.3, y),
  ];
  if (g.special) {
    // Keep the same look for a kick and both fakes. The returner stays
    // deep even when the other four players show pressure.
    const deep = fieldGoal(g) ? 5 : 24;
    const wide = g.returnCall === 2 ? 9 : g.returnCall === 1 ? 5 : 8;
    const drop =
      g.returnCall === 2 ? 3 : g.returnCall === 1 || fieldGoal(g) ? 1 : 9;
    g.defense = [
      player(0, Math.min(goal + 1, y + deep)),
      player(-wide, y + drop),
      player(wide, y + drop),
      player(-2.6, y + 1.5),
      player(2.6, y + 1.5),
    ];
    for (const p of g.defense) p.heading = Math.PI;
    return;
  }
  const depth = [7, 4.5, 10, 5, 5, 3, 8, 9, 6, 8, 7, 5, 10, 9, 7][g.coverage];
  const cushion =
    g.cushion === 1
      ? 1
      : g.cushion === 2
        ? 8
        : [4, 4, 6, 4, 9, 5, 4, 1, 4, 3, 5, 3, 4, 5, 4][g.coverage];
  const width =
    g.cushion === 1
      ? split - 0.4
      : [0, 1, 3, 6, 7, 9, 11, 12, 13, 14].includes(g.coverage)
        ? split - 1
        : 9;
  const front = g.front === 1 ? 2 : g.front === 2 || g.coverage === 8 ? 5 : 3.4;
  const shade = directionalCoverage(g.coverage)
    ? g.coverageSide * 4
    : g.offense || g.coverage === 1
      ? 0
      : g.preferredSide * 2.5;
  g.defense = [
    player(shade, Math.min(goal + 1, y + depth)),
    player(-width, Math.min(goal + 2, y + cushion)),
    player(width, Math.min(goal + 2, y + cushion)),
    player(-front, y + 2.4),
    player(front, y + 2.4),
  ];
  if (g.coverage === 11) {
    const corner = g.defense[g.coverageSide < 0 ? 1 : 2];
    corner.x = g.coverageSide * 5;
    corner.y = y + 1;
  }
  for (const p of g.defense) p.heading = Math.PI;
}

export function flipCoverage(g: Game) {
  if (
    g.phase !== "ready" ||
    !g.offense ||
    g.special ||
    g.kickoff ||
    g.huddle ||
    !directionalCoverage(g.coverage)
  )
    return;
  g.coverageSide *= -1;
  formation(g);
}

export function newGame(): Game {
  const g: Game = {
    phase: "ready",
    offense: 0,
    opponent: 0,
    history: [[], []],
    log: newLog(),
    stats: [freshStats(), freshStats()],
    bookTab: 0,
    preferredSide: 0,
    cushion: 0,
    front: 0,
    protection: 0,
    coverageSide: 1,
    throwingTo: 0,
    hot: [0, 0],
    score: [0, 0],
    quarter: 1,
    quarterSeconds: quarterLength,
    clock: quarterLength,
    line: 15,
    target: 25,
    down: 1,
    attack: [],
    defense: [],
    play: 0,
    coverage: 0,
    runner: 0,
    selected: 0,
    pass: null,
    kick: null,
    kickoff: null,
    special: false,
    kickCall: 0,
    returnCall: 0,
    fakeReads: 0,
    puntFrom: 0,
    fairCatch: false,
    landing: 6,
    huddle: false,
    flipped: false,
    elapsed: 0,
    boost: 0,
    dive: 0,
    lane: 0,
    throwAt: 0,
    scrambled: false,
    message: "",
    spin: 0,
    evaded: -1,
  };
  formation(g);
  return g;
}

export function newMatch(
  opponent = 0,
  seconds: QuarterSeconds = quarterLength,
  pro = false,
  level = 1,
): Game {
  const g = newGame();
  g.quarterSeconds = g.clock = seconds;
  g.opponent = opponent;
  if (pro) {
    g.pro = true;
    g.level = levels[level] ? level : 1;
    g.hot = targets.map(() => 0);
    g.line = 25;
    g.target = 35;
  }
  g.kickoff = "setup";
  formation(g);
  return g;
}

function resetDrill(g: Game) {
  const { side, situation } = g.drill;
  const { line, down, toGo } = g.drill.spot ?? drills[situation];
  g.offense = side;
  g.line = line;
  g.target = line + toGo;
  g.down = down;
  g.kickoff = null;
  g.score = [0, 0];
  g.conversion = false;
}
export function practice(match: Game, drill: Drill) {
  const g = newMatch(match.opponent, match.quarterSeconds, true, match.level);
  g.drill = drill;
  g.reps = 0;
  resetDrill(g);
  g.phase = "dead";
  nextDown(g);
  return g;
}

// CPU decisions and coach suggestions share the same public information.
// Only completed scrimmage downs enter the scouting history.
export interface Read {
  attack: number;
  defense: number;
  yards: number;
  target: number;
  scramble?: boolean;
  pressureSide?: number;
}
// Learn which opposing calls have worked in similar situations this game.
// Memories fade each time the same situation comes up. Huddles never train it.
function situation(g: Game) {
  const left = g.target - g.line;
  return left <= 3 ? 0 : g.down >= 3 && left >= 7 ? 2 : 1;
}

function scout(g: Game, yards: number) {
  // A match can outlive a playbook update. Learn each situation on first
  // use and include any new calls without discarding earlier observations.
  g.tendencies ??= [[], []];
  const rows = g.tendencies[g.offense];
  const key = situation(g);
  const previous = rows[key];
  const call = g.offense ? g.coverage : g.play;
  const converted = yards >= g.target - g.line;
  const effective = g.offense
    ? !converted && (yards <= 2 || g.down >= 3)
    : converted || yards >= 6;
  rows[key] = (g.pro ? proBooks : books)[g.offense].map(
    (_, id) => (previous?.[id] ?? 0) * 0.87,
  );
  rows[key][call] += effective ? 1 : 0.2;
}

export function callWeights(g: Game, side: 0 | 1, cpu: boolean) {
  const team = teams[g.opponent];
  const recent = g.history[cpu ? 1 - side : side];
  const left = g.target - g.line;
  const late = g.quarter === 4 && g.clock <= 30;
  const endOfHalf = g.quarter === 2 && g.clock <= 8;
  const learned = g.tendencies?.[1 - side][situation(g)];
  if (g.pro) return proWeights(g, side, cpu, team, learned);
  const margin = g.score[g.offense] - g.score[1 - g.offense];
  const normal = side === 0 ? team.attack : team.defense;
  const facing = side === 0 ? team.defense : team.attack;
  const last = recent.at(-1);
  return books[side].map((entry, id) => {
    const family = sections[side].indexOf(String(entry[1]));
    const counters = entry[3] as number[];
    // Motion can be a quick fake, a deep switch or an inside handoff.
    const concept = side === 0 && family === 3 ? id - 18 : family;
    let weight = cpu
      ? normal[family] * (team.favorites[side] === id ? 1.65 : 1)
      : 3;
    const needBig =
      (g.down >= 3 && left >= 7) ||
      (late && margin < 0) ||
      (endOfHalf && !fieldGoal(g));
    const short = left <= 3 || g.line >= goal - 4;
    if (side === 0) {
      if (short) weight *= [1.7, 0.12, 2.4][concept];
      else if (needBig) weight *= [1.1, 3, 0.18][concept];
      else if (late && margin > 0) weight *= [0.8, 0.3, 3][concept];
      if (g.line >= goal - 10 && concept === 1) weight *= 0.3;
      if (short && [12, 14].includes(id)) weight *= 1.7;
      if (needBig && [7, 12].includes(id) && left > 6) weight *= 0.18;
      if (
        cpu &&
        g.quarter === 4 &&
        g.clock <= 4 &&
        margin <= 0 &&
        (margin < -3 || !fieldGoal(g)) &&
        goal - g.line > 10
      )
        weight *= concept === 1 ? 8 : 0.05;
    } else {
      if (short) weight *= [1.4, 0.4, 1.7, 1][family];
      else if (needBig) weight *= [0.8, 2.5, 1, 1.4][family];
      if (g.down >= 3 && left >= 4 && id === 10) weight *= 2;
      if (g.preferredSide && id === 9) weight *= 2.6;
      if (id === 5 && recent.filter((r) => r.scramble).length >= 2) weight *= 5;
      if (((late && margin > 0) || short) && [5, 8].includes(id)) weight *= 2.7;
    }
    if (cpu) {
      // Avoid repeating a failed answer and set up misdirection from the
      // same look. Only the previous completed play is visible here.
      if (last && side === 0) {
        if (last.attack === 17 && id === 18) weight *= 3;
        if (last.attack === 18 && id === 20) weight *= 2.5;
        if (
          last.yards < 0 &&
          [1, 6, 11, 14].includes(last.defense) &&
          [3, 12, 18].includes(id)
        )
          weight *= 2;
      }
      if (side === 1 && g.preferredSide && id === 12) weight *= 2;
      const threats = counters.reduce(
        (sum, call) => sum + (learned?.[call] ?? 0),
        0,
      );
      weight *= 1 + Math.min(3, threats * 0.65);
    } else {
      const likely = groups[1 - side][facing.indexOf(Math.max(...facing))];
      if (likely.some((call) => counters.includes(call))) weight *= 1.6;
      if (counters.includes(team.favorites[1 - side])) weight *= 1.4;
    }
    for (const [i, read] of recent.entries()) {
      const opponent = side === 0 ? read.defense : read.attack;
      const own = side === 0 ? read.attack : read.defense;
      const recency = (i + 1) / recent.length;
      if (counters.includes(opponent))
        weight *= 1 + recency * (side === 1 && read.yards >= 8 ? 1.8 : 1.2);
      if (id === own && (side === 0 ? read.yards <= 1 : read.yards >= 10))
        weight *= 1 - 0.55 * recency;
    }
    if (last && (side === 0 ? last.attack : last.defense) === id)
      weight *= 0.42;
    return weight;
  });
}

export function cpuCall(g: Game, roll = Math.random()) {
  const side = g.offense ? 0 : 1;
  const weights = callWeights(g, side, true);
  let pick = roll * weights.reduce((a, b) => a + b, 0);
  for (const [id, weight] of weights.entries()) {
    pick -= weight;
    if (pick < 0) return id;
  }
  return weights.length - 1;
}

export function recommendations(g: Game) {
  const weights = callWeights(g, g.offense, false);
  // Offer a different answer in each slot, even against a one-sided team.
  return (g.pro ? proGroups : groups)[g.offense]
    .map((group) =>
      group.reduce((best, id) => (weights[id] > weights[best] ? id : best)),
    )
    .sort((a, b) => weights[b] - weights[a]);
}
// Only use public scouting information. Before the first snap, use the
// rival's signature call. Fill any gaps with down-and-distance advice.
export function counterPlan(g: Game) {
  const last = g.history[g.offense].at(-1);
  const against =
    g.drill?.opposingCall >= 0
      ? g.drill.opposingCall
      : last
        ? g.offense
          ? last.attack
          : last.defense
        : (g.pro ? proFavorites[g.opponent] : teams[g.opponent].favorites)[
            1 - g.offense
          ];
  const weights = callWeights(g, g.offense, false);
  const answers = (g.pro ? proBooks : books)[g.offense].flatMap((entry, id) =>
    (entry[3] as number[]).includes(against) ? [id] : [],
  );
  answers.sort((a, b) => weights[b] - weights[a]);
  const choices = [...new Set([...answers, ...recommendations(g)])].slice(
    0,
    g.pro ? 6 : 3,
  );
  return { against, choices, answers };
}

export function suggestion(g: Game) {
  return recommendations(g)[0];
}

export function choose(g: Game, index: number) {
  if (g.phase !== "ready") return;
  if (g.kickoff === "setup") {
    if (index >= 0 && index < 3) g.lane = index - 1;
    return;
  }
  if (g.special) {
    if (![0, 1, 2].includes(index)) return;
    if (g.offense) g.returnCall = index;
    else {
      g.kickCall = index;
      g.flipped = false;
    }
    g.huddle = false;
    formation(g);
    return;
  }
  if (!(g.pro ? proCalls : calls)[g.offense][index]) return;
  g.huddle = false;
  if (!g.offense) {
    g.flipped = false;
    g.hot = g.pro ? targets.map(() => 0) : [0, 0];
  }
  if (g.offense) g.coverage = index;
  else {
    g.play = index;
    g.crossed = false;
  }
  formation(g);
  if (g.offense && g.sendMotion) {
    g.sendMotion = false;
    toggleMotion(g);
  }
}

function showsKick(g: Game) {
  if (g.conversion || g.drill) return false;
  const trailing = g.score[0] - g.score[1];
  if (g.quarter === 2 && g.clock <= 3) return fieldGoal(g);
  if (g.pro && g.down === 4) {
    const yards = g.target - g.line;
    // Use the number of remaining possessions. Don't punt a last chance,
    // or trade a chance to tie for a field goal that still leaves us down.
    if (
      g.quarter === 4 &&
      (g.clock < 19 || (trailing > 8 && g.clock < 42)) &&
      trailing > 0
    ) {
      return trailing <= 3 && fieldGoal(g);
    }
    if (g.line < 35 && yards > 1) return true;
    if (g.line >= 85 && yards <= 2 && (trailing >= 4 || g.quarter < 4))
      return false;
    if (g.line >= 48 && !fieldGoal(g) && yards <= 5) return false;
  }
  const late = g.quarter === 4 && g.clock < 22;
  if (late && trailing > 0 && (trailing > 3 || !fieldGoal(g))) return false;
  return (
    (g.down === 4 && (fieldGoal(g) || g.target - g.line > 4)) ||
    (g.quarter === 4 &&
      g.clock <= 3 &&
      fieldGoal(g) &&
      trailing >= 0 &&
      trailing <= 3)
  );
}

// Commit to a response before the user sees the play cards. Going back
// to the huddle or changing the fake never rerolls the opposing call.
function lineUpKick(g: Game, roll = Math.random()) {
  g.special = true;
  g.crossed = false;
  g.hot = g.pro ? targets.map(() => 0) : [0, 0];
  const short = g.target - g.line <= 7;
  const rival = teams[g.opponent];
  if (g.offense) {
    const canFake =
      g.down === 4 &&
      short &&
      g.line >= 12 &&
      !(g.quarter === 4 && g.clock < 22) &&
      !(g.quarter === 2 && g.clock <= 3);
    const chance = rival.fakeChance;
    g.kickCall =
      canFake && roll < chance
        ? roll / chance < rival.attack[2] / 10
          ? 2
          : 1
        : 0;
    g.returnCall = suggestedKick(g);
  } else {
    const safe = Math.min(
      0.9,
      (short || g.down < 4 ? 0.34 : 0.1) + g.fakeReads * 0.27,
    );
    g.returnCall =
      roll < safe
        ? 2
        : (roll - safe) / (1 - safe) < rival.defense[2] / 10
          ? 1
          : 0;
    g.flipped = false;
    g.play = 0;
    if (g.pro) g.protection = 0;
  }
  formation(g);
}

export function kickExtraPoint(g: Game) {
  if (g.phase !== "ready" || !g.conversion || g.offense) return;
  g.line = 85;
  g.returnCall = 0;
  startKick(g);
}
export function kickBook(g: Game, open: boolean, roll = Math.random()) {
  if (g.conversion || g.drill) return;
  if (g.phase !== "ready" || g.kickoff || g.offense) return;
  g.huddle = true;
  g.bookTab = 0;
  g.bookPage = 0;
  if (open && !g.special) {
    lineUpKick(g, g.savedRead ?? roll);
    g.savedRead ??= roll;
  } else if (!open) {
    g.special = false;
    g.kickCall = 0;
    formation(g);
  }
}

export function suggestedKick(g: Game) {
  if (!g.offense) return 0;
  return g.target - g.line <= 7 ? 2 : fieldGoal(g) ? 1 : 0;
}

export function crowdedFront(g: Game) {
  return (
    g.pro &&
    !g.special &&
    !g.kickoff &&
    g.defense.filter((p) => Math.abs(p.x) < 9 && p.y <= g.line + 3.5).length >=
      6
  );
}

// Change the call without changing personnel or moving a player at the snap.
// This is based only on the visible alignment and the previous three downs.
// A bluff can bait the same check as a real blitz.
function checkPressure(g: Game) {
  if (!g.offense || g.special || g.drill?.opposingCall >= 0) return;
  const recent = g.history[1].slice(-3);
  const hidden = recent.filter(
    (r) => r.pressureSide && schemes[r.defense].rush.length <= 5,
  );
  if (!crowdedFront(g) && hidden.length < 2) return;
  const pressureLooks = recent.filter(
    (r) => r.pressureSide || schemes[r.defense].rush.length >= 5,
  );
  if (pressureLooks.length < (g.level === 0 ? 2 : 1)) return;
  // Keep the built-in pressure answers. A wide run can race an inside
  // overload to the edge. A screen needs the rush to get upfield.
  if (familyOf(g.play) === 5 || wideRun(g.play)) return;
  const set = concepts[g.play].set;
  const quick = {
    Doubles: 0,
    Trips: 1,
    Bunch: 2,
    Tight: 5,
    Empty: 4,
    Pistol: 25,
  }[set];
  if (quick == null) return;
  g.checked = true;
  g.play = quick;
  g.protection = set === "Empty" ? 0 : 3;
  // Replace the blitzer with an inside break. Vary the side so a robber
  // can punish the adjustment without automatically covering both reads.
  const side = (recent.at(-1).pressureSide === 1) !== g.flipped ? 1 : 0;
  g.hot[side] = 3;
}

export function snap(g: Game) {
  if (g.phase !== "ready") return;
  g.huddle = false;
  if (g.kickoff === "setup") {
    g.phase = "live";
    if (g.offense) {
      g.kick = { stage: "power", aim: 0, power: 0, distance: 0, elapsed: 0 };
    } else g.kickoff = "air";
    return;
  }
  if (g.motionTarget != null) {
    // The slot may be moving laterally at the snap. Build the route from
    // the actual split instead of teleporting to the end of the motion.
    g.motionTarget = undefined;
    g.crossed =
      Math.sign(g.attack[3].x) !==
      Math.sign(offenseSpots(g.play, g.flipped)[3][0]);
  }
  if (g.offense && !g.special && showsKick(g)) lineUpKick(g);
  if (g.special) {
    if (!g.offense)
      g.fakeReads = Math.max(
        0,
        Math.min(3, g.fakeReads + (g.kickCall ? 1 : -1)),
      );
    if (!g.kickCall) {
      // The center of the aim meter is at pi/6 seconds. Distance and
      // edge pressure still magnify a small miss on a long field goal.
      g.throwAt =
        g.pro && g.offense && fieldGoal(g)
          ? Math.PI / 6 +
            (Math.random() - 0.5) * [0.27, 0.195, 0.155][g.level ?? 1]
          : 0.34 + Math.random() * 0.35;
      startKick(g);
      return;
    }
    // The holder can throw slants or keep it around the edge. Resolve
    // the play under normal scrimmage rules, including fourth down.
    g.play = g.kickCall === 1 ? 0 : g.pro ? 23 : 2;
    g.coverage = g.pro
      ? g.returnCall === 2
        ? 22
        : g.returnCall === 1
          ? 14
          : 7
      : g.returnCall === 2
        ? 8
        : 0;
    if (g.offense) g.selected = 3;
  }
  g.phase = "live";
  g.message = "";
  if (g.pro) {
    checkPressure(g);
    g.lane = g.flipped ? -1 : 1;
    g.throwAt =
      [1.04, 1.82, 2.36, 0, 1.78, 1.05][familyOf(g.play)] +
      Math.random() * 0.36;
    if (g.offense && teams[g.opponent].attack[0] >= 6) g.throwAt *= 0.87;
    if (g.checked) g.throwAt = 0.94 + Math.random() * 0.28;
    if (g.offense) g.throwAt += levels[g.level ?? 1].delay;
    // Read the visible box at the snap, before anyone declares a rush.
    // The back checks for extra work on a crowded line before releasing.
    if (
      !running(g) &&
      !g.special &&
      concepts[g.play].set !== "Empty" &&
      !g.hot[4] &&
      concepts[g.play].primary !== 5 &&
      !g.protection
    ) {
      g.chipped = crowdedFront(g);
    }
    g.paths = fullPaths(g);
    return;
  }
  const quick = groups[0][0].includes(g.play) || g.play === 18;
  g.throwAt = quick ? 0.62 + Math.random() * 0.68 : 1.02 + Math.random() * 1.32;
  if (
    g.offense &&
    !g.special &&
    g.down >= 3 &&
    g.target - g.line >= 7 &&
    !quick
  )
    g.throwAt = Math.max(g.throwAt, 1.18);
  if (g.offense && !g.special && !running(g)) {
    const [short, deep] = teams[g.opponent].attack;
    // A quick-game offense releases earlier. A vertical team lets a route
    // develop for longer, unless the rush reaches the quarterback first.
    if (quick && short >= 6) g.throwAt *= 0.83;
    if (!quick && deep >= 6) g.throwAt += 0.14;
    if (g.play === 18) g.throwAt = Math.max(g.throwAt, 1.25);
  }
  g.lane = g.flipped ? -1 : 1;
}

export function fieldGoal(g: Game) {
  return lengthOf(g) - g.line <= (g.pro ? 38 : 30);
}

export function kickDepth(g: Game) {
  return g.pro ? (fieldGoal(g) ? 7 : Math.min(12, g.line + 8)) : 3;
}
export function postLine(g: Game) {
  return lengthOf(g) + (g.pro ? 10 : 4);
}

export function startKick(g: Game) {
  if (g.phase !== "ready" || g.kickoff) return;
  if (!g.special) {
    g.special = true;
    formation(g);
  }
  g.huddle = false;
  g.phase = "live";
  g.kick = { stage: "aim", aim: -1, power: 0, elapsed: 0, distance: 0 };
}

export function lockKick(g: Game) {
  const k = g.kick;
  if (!k || k.stage === "flight") return;
  if (g.kickoff === "setup") {
    g.landing = 14 - Math.round(11 * k.power);
    g.kickoff = "air";
    g.kick = null;
    return;
  }
  if (k.stage === "aim") k.stage = "power";
  else {
    k.stage = "flight";
    const goal = lengthOf(g);
    k.distance = g.pro
      ? 18 + Math.round((fieldGoal(g) ? 39 : 47) * k.power)
      : 10 + Math.round(29 * k.power);
    // A rush costs hang time and distance. Edge pressure on a field
    // goal narrows the margin for aim instead.
    if (g.offense && !fieldGoal(g)) {
      // Take power off near midfield to avoid handing back a touchback.
      k.distance = Math.min(k.distance, goal - g.line + kickDepth(g) - 3);
    }
    if (g.returnCall === 1) k.distance -= 4;
    if (fieldGoal(g)) {
      if (g.returnCall === 0) k.aim *= 1.25;
    } else if (g.line - kickDepth(g) + k.distance < goal) {
      receivePunt(g, k);
    }
  }
  k.elapsed = 0;
}

// Turn the field around as the punt leaves the foot. Keep all
// players at their physical spots and track the ball into the returner's hands.
function receivePunt(g: Game, k: Kick) {
  const goal = lengthOf(g);
  g.puntFrom = goal - (g.line - kickDepth(g));
  g.landing = g.puntFrom - k.distance;
  g.lane = (-k.aim * k.distance * 0.35) / 6;
  changeSides(g, g.landing);
  reverseField(g, goal);
  g.runner = g.elapsed = 0;
  g.selected = g.lane < 0 ? 2 : 1;
  g.kickoff = "air";
  g.kick = null;
}

function reverseField(g: Game, goal: number) {
  [g.attack, g.defense] = [g.defense, g.attack];
  for (const p of [...g.attack, ...g.defense]) {
    p.x = -p.x;
    p.y = goal - p.y;
    p.heading += Math.PI;
    p.vx = -p.vx;
    p.vy = -p.vy;
  }
  g.attack[0].heading = 0;
}

export function signalFairCatch(g: Game) {
  if (!g.offense && g.puntFrom && g.kickoff === "air") g.fairCatch = true;
}

export function hangTime(g: Game) {
  return g.puntFrom ? 1.25 + (g.puntFrom - g.landing) * 0.042 : kickTime;
}

function advanceKick(g: Game, dt: number) {
  const k = g.kick!;
  if (g.pro && k.stage === "power" && !g.kickoff) {
    const field = fieldGoal(g);
    for (let i = 1; i < 11; i++) {
      const p = g.defense[i],
        b = g.attack[i];
      const edge = i <= 2;
      const rush = g.returnCall === 1 || (field && g.returnCall === 0);
      const lane =
        Math.sign(p.x) * (i <= 4 ? (edge ? 9 : 6) : i < 7 ? 3 : Math.abs(p.x));
      const drop = rush
        ? i <= 4
          ? -3
          : 0.4
        : g.returnCall === 2
          ? 3
          : edge
            ? 16
            : 7;
      move(p, (rush ? lane : p.x) - p.x, g.line + drop - p.y, 7.5, dt);
      move(
        b,
        0,
        g.line + (edge && !field ? 12 : i === 5 ? -2 : 0.25) - b.y,
        edge ? 8 : 4.6,
        dt,
      );
    }
  } else if (k.stage === "power" && !g.kickoff && g.returnCall !== 2) {
    for (let i = 1; i < g.defense.length; i++) {
      const p = g.defense[i];
      const rush = g.returnCall === 1 || fieldGoal(g);
      const side = Math.sign(p.x);
      const target = rush ? (i <= 2 ? side * 1.5 : side * 2) : p.x;
      const depth = rush ? (i <= 2 ? -2 : 0.4) : i <= 2 ? 12 : 4;
      move(p, target - p.x, g.line + depth - p.y, 6, dt);
    }
  }
  k.elapsed += dt;
  if (k.stage === "aim") {
    k.aim = -Math.cos(k.elapsed * 3);
    if (g.offense && k.elapsed >= g.throwAt) lockKick(g);
  } else if (k.stage === "power") {
    k.power = (1 - Math.cos(k.elapsed * 3.5)) / 2;
    const release =
      g.pro && !g.kickoff && g.offense && fieldGoal(g)
        ? 0.82 + (g.throwAt - Math.PI / 6) * 0.55
        : 0.48 + g.throwAt * 0.5;
    if (!g.kickoff && g.offense && k.elapsed >= release) lockKick(g);
  } else {
    if (!g.conversion) g.clock = Math.max(0, g.clock - dt);
    if (k.elapsed >= 1.35) whistle(g, "Kick");
  }
}

// Both views track the same point during throws and kicks.
export function ballPosition(g: Game): Point {
  if (g.kickoff === "setup") return g.defense[0];
  if (g.kickoff === "air") {
    const fraction = Math.min(1, g.elapsed / hangTime(g));
    const from = g.puntFrom || (g.pro ? 65 : 43);
    return {
      x: g.lane * 6 * fraction,
      y: from - (from - g.landing) * fraction,
    };
  }
  const k = g.kick;
  if (k?.stage === "flight") {
    const t = Math.min(1, k.elapsed / 1.35);
    return {
      x: t * k.aim * k.distance * 0.35,
      y: g.line - kickDepth(g) + k.distance * t,
    };
  }
  if (!g.pass) return g.attack[g.runner];
  const { start, end, elapsed, duration } = g.pass;
  if (elapsed >= duration) return end;
  return {
    x: start.x + ((end.x - start.x) * elapsed) / duration,
    y: start.y + ((end.y - start.y) * elapsed) / duration,
  };
}

export function canPass(g: Game) {
  return (
    g.phase === "live" &&
    !g.kick &&
    !g.kickoff &&
    !g.scrambled &&
    !running(g) &&
    !g.pass &&
    g.runner === 0 &&
    g.attack[0].y < g.line
  );
}

export const hotRoutes = ["Base", "Fly", "Out", "Slant", "Curl"];
function receiverSplit(g: Game) {
  return !g.special && tightSplit(g.play) ? 6 : 10;
}
export function cycleRoute(g: Game, receiver: number) {
  if (
    g.phase !== "ready" ||
    g.huddle ||
    g.special ||
    g.kickoff ||
    g.offense ||
    running(g) ||
    !eligible(g).includes(receiver)
  )
    return;
  g.hot = g.hot.map((id, i) => {
    if (i !== receiver - 1) return id;
    const choices = g.pro ? proHot : hotRoutes;
    let next = (id + 1) % choices.length;
    if (g.pro && choices[next] === concepts[g.play].routes[i])
      next = (next + 1) % choices.length;
    return next;
  });
}
// The play preview, receiver AI and leading passes share the same route.
export function route(g: Game, index: number, t: number): Point {
  if (g.pro) return fullRoute(g, index, t);
  const side = index === 1 ? -1 : 1;
  const override = g.hot[index - 1];
  if (override) {
    const start = receiverSplit(g);
    const cut = Math.max(0, t - 0.78);
    let x = start,
      depth = Math.min(t * 7, 26);
    if (override === 2) {
      x = Math.min(14, start + 6 * cut);
      depth = Math.min(depth, 5.46);
    }
    if (override === 3) {
      x = Math.max(-12, start - 5 * cut);
      depth = Math.min(7 * t - 2 * cut, 23);
    }
    if (override === 4)
      depth = 7 * Math.min(t, 1.35) - Math.min(2, Math.max(0, t - 1.35) * 5);
    return { x: side * x, y: Math.min(goal + 2, g.line - 0.6 + depth) };
  }
  const primary = side === (g.flipped ? -1 : 1);
  const point = (width: number, depth: number) => ({
    x: side * width,
    y: Math.min(goal + 2, g.line - 0.6 + Math.min(27, depth)),
  });
  if (g.play === 12) {
    // Stick and flat. The inside receiver turns back to the quarterback.
    return primary
      ? point(6 - Math.min(1.5, Math.max(0, t - 0.8) * 5), Math.min(5.6, t * 7))
      : point(Math.min(14, 6 + t * 6), Math.min(3, t * 3));
  }
  if (g.play === 13) {
    // Slant-and-go with a curl on the other side.
    const slant = Math.min(0.6, Math.max(0, t - 0.5));
    return primary
      ? point(10 - 5 * slant, t * 7 - 2 * slant)
      : point(10, Math.min(t * 7, 8) - Math.min(2, Math.max(0, t - 1.2) * 5));
  }
  if (g.play === 15) {
    // The shallow outlet and deeper crossing route finish on the same side.
    return primary
      ? point(Math.min(14, 6 + 6 * t), Math.min(4, 4 * t))
      : point(Math.max(-13, 6 - 6 * Math.max(0, t - 0.9)), Math.min(8, 7 * t));
  }
  if (g.play === 16) {
    const turn = Math.min(1, t);
    return primary
      ? point(6 + 6 * turn, 7 * t - 4 * turn)
      : point(
          Math.max(-10, 6 - 7 * Math.max(0, t - 1.4)),
          Math.min(t, 1.4) * 7,
        );
  }
  if (g.play === 18) {
    // The shallow receiver shows jet action before leaking into the flat.
    if (primary)
      return point(Math.max(-6, 6 - 5 * Math.max(0, t - 1)), 6.8 * t);
    const sweep = Math.min(1, t / 0.82),
      release = Math.max(0, t - 0.82);
    return point(
      6 * (1 - sweep) - Math.min(13, 6 * release),
      -2.4 * sweep + Math.min(6, 4 * release),
    );
  }
  if (g.play === 19) {
    const delay = primary ? 0 : 0.38;
    const cross = Math.min(1.95, Math.max(0, t - delay));
    return point(6 - 6 * cross, 7 * t - 3.4 * cross);
  }
  if (g.play === 17 || g.play === 20) {
    if (primary) return point(6 + Math.min(4, t * 4), t * 6);
    const exchange = Math.min(1, t / 0.82);
    return point(6 * (1 - exchange), -2.4 * exchange);
  }
  // Shallow crossers start inside and run at different depths.
  if (g.play === 6) {
    const turn = index === 1 ? 0.52 : 0.84;
    return {
      x: side * Math.max(-12, 6 - 7 * Math.max(0, t - turn)),
      y: Math.min(goal + 2, g.line - 0.6 + 6.6 * Math.min(turn, t)),
    };
  }
  if (g.play === 7) {
    return {
      x: side * 10,
      y: Math.min(
        goal + 2,
        g.line -
          0.6 +
          7 * Math.min(t, 1.12) -
          Math.min(2, Math.max(0, t - 1.12) * 5),
      ),
    };
  }
  if (g.play === 8) {
    const outside = side === (g.flipped ? -1 : 1);
    const bend = Math.max(0, t - 1.35);
    return {
      x:
        side *
        (outside ? Math.min(14, 6 + 4.5 * bend) : Math.max(1, 6 - 4 * bend)),
      y: Math.min(goal + 2, g.line - 0.6 + Math.min(25, 7 * t - 2 * bend)),
    };
  }
  if (g.play === 9) {
    return {
      x: side * Math.max(4, 6 - 2 * t),
      y: Math.min(goal + 2, g.line - 0.6 + Math.min(27, t * 7)),
    };
  }
  const cut = g.play === 0 ? Math.max(0, t - 0.65) : 0;
  if (g.play === 3) {
    const out = Math.min(0.65, Math.max(0, t - 1));
    return {
      x: side * (10 + out * 6),
      y: Math.min(goal + 2, g.line - 0.6 + Math.min(t, 1) * 7 + out * 3),
    };
  }
  if (g.play === 4 && side === (g.flipped ? -1 : 1)) {
    return {
      x: side * Math.max(1, 10 - 5 * Math.max(0, t - 1.2)),
      y: Math.min(
        goal + 2,
        g.line - 0.6 + Math.min(7 * t - 2 * Math.max(0, t - 1.2), 26),
      ),
    };
  }
  return {
    x: side * Math.max(-11, 10 - 5 * cut),
    y: Math.min(goal + 2, g.line - 0.6 + Math.min(7 * t - 2 * cut, 26)),
  };
}

function projectPass(g: Game, index: number, loft = false) {
  const qb = g.attack[0];
  if (g.pro) {
    const duration = loft
      ? 0.3 + distance(qb, g.attack[index]) / 23
      : 0.16 + distance(qb, g.attack[index]) / 32;
    return { duration, end: route(g, index, g.elapsed + duration) };
  }
  const duration = 0.2 + distance(qb, g.attack[index]) / 31;
  return { duration, end: route(g, index, g.elapsed + duration) };
}

// The Comets have less help behind a blitz. Leave the CPU's defense alone.
const coverageSpeed = (g: Game) =>
  g.offense ? (g.coverage === 1 ? 4.45 : 5.4) : g.coverage === 1 ? 4.2 : 5.3;
const breakupRadius = 1.05;

// A conservative estimate. A defender held up by a blocker might not
// actually reach the catch point, even when the receiver looks covered.
export function receiverOpen(g: Game, index: number) {
  const { duration, end } = projectPass(g, index);
  if (g.pro)
    return (
      !targetBlocked(g, index) &&
      separation(g, end, duration) > 1.15 &&
      !underneath(g, end, duration)
    );
  const reach = coverageSpeed(g) * duration + breakupRadius + 0.12;
  return g.defense.every((p) => distance(p, end) > reach);
}

// A gold key means a defender is in the direct throwing lane but a
// higher arc still gets to the catch point ahead of the coverage.
export function throwWindow(g: Game, i: number) {
  if (targetBlocked(g, i)) return "Blocking";
  if (receiverOpen(g, i)) return "Open";
  if (g.pro) {
    const pass = projectPass(g, i, true);
    if (separation(g, pass.end, pass.duration) > 1.25) return "Lob";
  }
  return "Covered";
}

export function throwPass(g: Game, index: number, loft = false) {
  if (!canPass(g) || !eligible(g).includes(index)) return;
  if (g.pro && targetBlocked(g, index)) return;
  g.throwingTo = index;
  if (g.pro) g.scanning = false;
  g.pass = {
    start: { ...g.attack[0] },
    ...projectPass(g, index, loft),
    ...(loft && g.pro ? { loft: true } : {}),
    receiver: index,
    elapsed: 0,
  };
}

// Meet the runner upfield instead of following their trail. Close defenders
// aim at the hips so they won't overshoot the tackle on a cut.
function pursuit(g: Game, p: Point, runner: Player): Point {
  const goal = lengthOf(g),
    sideline = widthOf(g);
  const lead = Math.min(0.48, Math.max(0, (distance(p, runner) - 1.5) / 13));
  return {
    x: clamp(runner.x + runner.vx * lead, sideline),
    y: Math.min(goal, runner.y + runner.vy * lead),
  };
}
function closestDefender(g: Game, exclude = -1) {
  const runner = g.attack[g.runner];
  let best = g.selected,
    nearest = Infinity;
  for (const [i, p] of g.defense.entries()) {
    if (i === exclude || i === g.evaded) continue;
    const target = g.pass?.end ?? pursuit(g, p, runner);
    const d = distance(p, target);
    if (d < nearest) {
      nearest = d;
      best = i;
    }
  }
  return best;
}
// A swat only reaches the ball near its arrival, within arm's reach.
const swatWindow = 0.38;
export function swatActive(g: Game) {
  return (
    g.pass?.swatAt != null &&
    Math.min(g.pass.elapsed, g.pass.duration) - g.pass.swatAt <= swatWindow
  );
}
export function swatReady(g: Game) {
  return !!(
    g.offense &&
    g.pass &&
    !g.boost &&
    g.pass.duration - g.pass.elapsed <= swatWindow
  );
}

export function switchPlayer(g: Game) {
  if (
    g.phase === "ready" &&
    g.offense &&
    !g.special &&
    !g.kickoff &&
    !g.huddle
  ) {
    g.selected = (g.selected + 1) % g.defense.length;
    return;
  }
  if (!g.offense || g.phase !== "live" || g.dive > 0 || swatActive(g)) return;
  g.selected = closestDefender(g, g.selected);
}

export function jetExchange(g: Game) {
  return (
    g.phase === "live" &&
    !g.kickoff &&
    !g.kick &&
    (g.pro
      ? running(g) && concepts[g.play].primary === 5
      : g.play === 17 || g.play === 20) &&
    !g.runner
  );
}

export function spin(g: Game) {
  if (
    g.phase !== "live" ||
    g.offense ||
    g.kickoff === "air" ||
    jetExchange(g) ||
    g.spin ||
    g.pass ||
    g.kick ||
    canPass(g)
  )
    return;
  // One spin per play. It can shake a single tackler, not the whole defense.
  g.spin = 0.42;
}

export function burst(g: Game) {
  if (
    g.phase !== "live" ||
    g.kickoff === "air" ||
    g.kick ||
    g.boost > 0 ||
    (!g.offense && jetExchange(g))
  )
    return;
  if (g.offense && g.pass) {
    g.pass.swatAt = g.pass.elapsed;
    g.boost = 1.2;
    return;
  }
  g.boost = g.offense ? 1.6 : 2.5;
  if (g.offense) g.dive = 0.36;
}

function advance(p: Player, vx: number, vy: number, dt: number) {
  p.vx = vx;
  p.vy = vy;
  p.x += vx * dt;
  p.y += vy * dt;
  const speed = Math.hypot(vx, vy);
  if (speed < 0.01) return;
  // Longer strides at full sprint keep the cadence under three cycles/sec.
  p.step += dt * Math.min(18, speed * 2.02);
  const angle = Math.atan2(vx, vy) - p.heading;
  p.heading +=
    Math.atan2(Math.sin(angle), Math.cos(angle)) * -Math.expm1(-dt * 24);
}

function move(p: Player, x: number, y: number, speed: number, dt: number) {
  const length = Math.hypot(x, y);
  const scale = length < 0.001 ? 0 : Math.min(1 / dt, speed / length);
  advance(p, x * scale, y * scale, dt);
}

// Blend the velocity vector during cuts. Integrate the exponential response
// over this step so a tap travels the same distance at different frame rates.
function carry(p: Player, x: number, y: number, speed: number, dt: number) {
  const length = Math.hypot(x, y);
  const vx = length ? (speed * x) / length : 0,
    vy = length ? (speed * y) / length : 0;
  const rate = length ? 20 : 32;
  const mix = -Math.expm1(-rate * dt);
  const dx = p.vx - vx,
    dy = p.vy - vy;
  advance(p, vx + (dx * mix) / (rate * dt), vy + (dy * mix) / (rate * dt), dt);
  p.vx = vx + dx * (1 - mix);
  p.vy = vy + dy * (1 - mix);
}

function changeSides(g: Game, line: number) {
  const goal = lengthOf(g);
  g.offense = g.offense ? 0 : 1;
  g.line = Math.max(1, Math.min(goal - 1, line));
  g.down = 1;
  g.target = Math.min(goal, g.line + 10);
  g.coverage = 0;
  g.play = 0;
}

function newLog(partial = false): GameLog {
  return {
    reps: [],
    points: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    partial,
  };
}

// Old saves lack the log. Retain their totals and mark the new observations
// as partial so the report doesn't attribute old scores to the wrong quarter.
function validLog(log: GameLog, pro: boolean) {
  const [off, def] = pro ? proBooks : books;
  const field = pro ? 100 : 60;
  const between = (n: number, lo: number, hi: number) =>
    Number.isInteger(n) && n >= lo && n <= hi;
  return (
    log &&
    typeof log.partial === "boolean" &&
    Array.isArray(log.points) &&
    log.points.length === 2 &&
    log.points.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 4 &&
        row.every((p) => between(p, 0, 99999)),
    ) &&
    Array.isArray(log.reps) &&
    log.reps.length <= 5000 &&
    log.reps.every(
      (r) =>
        r &&
        between(r.side, 0, 1) &&
        between(r.quarter, 1, 4) &&
        between(r.down, 1, 4) &&
        between(r.line, 1, field - 1) &&
        between(r.need, 1, field - r.line) &&
        between(r.yards, -field - 12, field + 12) &&
        between(r.attack, 0, off.length - 1) &&
        between(r.defense, 0, def.length - 1) &&
        ["run", "catch", "miss", "pick", "sack"].includes(r.result) &&
        typeof r.td === "boolean" &&
        [r.assisted, r.checked].every(
          (v) => v == null || typeof v === "boolean",
        ),
    )
  );
}

function logRep(g: Game, reason: string, yards: number) {
  if (g.drill || g.conversion || g.special) return;
  const result =
    reason === "Interception"
      ? "pick"
      : reason === "Sack"
        ? "sack"
        : !g.throwingTo
          ? "run"
          : g.runner === g.throwingTo
            ? "catch"
            : "miss";
  g.log.reps.push({
    side: g.offense,
    quarter: g.quarter,
    down: g.down,
    need: g.target - g.line,
    line: g.line,
    attack: g.play,
    defense: g.coverage,
    yards: result === "pick" || result === "miss" ? 0 : yards,
    result,
    td: reason === "Touchdown",
    ...(g.autoThrow ? { assisted: true } : {}),
    ...(g.checked ? { checked: true } : {}),
  });
}

function recordSnap(g: Game, reason: string, gain: number, tackler?: number) {
  const history = g.history[g.offense];
  const yards =
    reason === "Interception"
      ? -10
      : reason === "Incomplete" || reason === "Pass deflected"
        ? 0
        : gain;
  g.stats ??= [freshStats(), freshStats()];
  const stats = g.stats[g.offense];
  stats.snaps++;
  if (reason !== "Interception") stats.yards += yards;
  if (g.throwingTo) {
    stats.attempts++;
    if (g.runner === g.throwingTo) stats.completions++;
    if (reason === "Interception") g.stats[1 - g.offense].picks++;
  } else if (reason === "Sack") g.stats[1 - g.offense].sacks++;
  else {
    stats.rushes++;
    stats.rushYards += yards;
  }
  logRep(g, reason, yards);
  scout(g, yards);
  history.push({
    attack: g.play,
    defense: g.coverage,
    yards,
    target: g.throwingTo,
    ...(g.pro && g.pressured
      ? { pressureSide: g.pressured }
      : reason === "Sack" && tackler != null
        ? { pressureSide: g.defense[tackler].x < g.attack[0].x ? -1 : 1 }
        : {}),
    scramble: !g.runner && g.scrambled && !running(g),
  });
  if (history.length > 5) history.shift();
}

function madeKick(g: Game) {
  const distance = postLine(g) + kickDepth(g) - g.line;
  return (
    g.kick.distance >= distance && Math.abs(g.kick.aim) * distance * 0.35 <= 3
  );
}

function whistle(g: Game, reason: string, tackler?: number) {
  const goal = lengthOf(g);
  const start = g.pro ? 25 : 15;
  g.phase = "dead";
  // Formation replaces the player arrays. Preserve this play's coordinates
  // for the field while the scoreboard advances to the next down.
  g.lastPlay = { ...g, score: [...g.score], tackler };
  const returning = g.kickoff === "return";
  g.kickoff = null;
  const spot = Math.round(g.attack[g.runner].y);
  const gain = spot - g.line;
  const team = g.offense ? teams[g.opponent].name : "Comets";
  if (!g.conversion && !returning && !g.special && reason !== "Kick")
    recordSnap(g, reason, gain, tackler);
  if (g.conversion) {
    const kick = reason === "Kick";
    const points = kick
      ? madeKick(g)
        ? 1
        : 0
      : reason === "Touchdown"
        ? 2
        : 0;
    g.score[g.offense] += points;
    g.message = points
      ? team + (kick ? " extra point! +1" : " two points! +2")
      : kick
        ? "Extra point missed"
        : "Two-point try stopped";
    g.conversion = false;
    g.kickoff = "setup";
    if (g.pickReturn) {
      g.line = start;
      g.target = start + 10;
      g.down = 1;
    } else changeSides(g, start);
  } else if (reason === "Kick") {
    const k = g.kick!;
    const landing = g.line - kickDepth(g) + k.distance;
    if (fieldGoal(g)) {
      const good = madeKick(g);
      if (good) {
        g.score[g.offense] += 3;
        g.kickoff = "setup";
      }
      g.message = good
        ? team + " field goal! +3"
        : landing < postLine(g)
          ? "Kick short!"
          : "Kick wide!";
      changeSides(
        g,
        good
          ? start
          : g.pro
            ? Math.max(20, goal - g.line + kickDepth(g))
            : goal - g.line,
      );
    } else {
      g.message = "Touchback";
      changeSides(g, start);
    }
  } else if (reason === "Touchdown") {
    const margin = g.score[1] - g.score[0] + 6;
    // The visitors take the routine point automatically, except when a
    // two-point try can tie the game or change the number of scores needed.
    const goForTwo = g.quarter === 4 && [-8, -5, -2, 1, 5, 12].includes(margin);
    if (g.pro && (!g.offense || goForTwo)) {
      g.score[g.offense] += 6;
      g.conversion = true;
      g.line = 98;
      g.target = 100;
      g.down = 1;
      g.message = team + " touchdown! +6";
    } else {
      g.score[g.offense] += 7;
      g.kickoff = "setup";
      g.message = team + (g.pro ? " TD + extra point! +7" : " touchdown! +7");
      changeSides(g, start);
    }
  } else if (reason === "Safety") {
    g.score[1 - g.offense] += 2;
    g.kickoff = "setup";
    g.message = "Safety! +2";
    changeSides(g, start);
  } else if (reason === "Interception") {
    g.message = "Interception!";
    changeSides(
      g,
      g.pro && g.pass!.end.y >= goal ? 20 : goal - Math.round(g.pass!.end.y),
    );
  } else if (returning) {
    g.line = Math.max(1, Math.min(goal - 1, spot));
    g.target = Math.min(goal, g.line + 10);
    g.down = 1;
    g.message = g.fairCatch
      ? "Fair catch"
      : (g.pickReturn
          ? "Interception"
          : g.puntFrom
            ? "Punt return"
            : "Return") +
        " · " +
        (spot - g.landing) +
        " yd";
  } else {
    const incomplete = reason === "Incomplete" || reason === "Pass deflected";
    if (!incomplete) g.line = Math.max(1, Math.min(goal - 1, spot));
    g.message = incomplete
      ? reason
      : reason + " · " + (gain > 0 ? "+" : "") + gain + " yd";
    if (g.line >= g.target) {
      g.down = 1;
      g.target = Math.min(goal, g.line + 10);
      g.message = "First down! +" + gain + " yd";
    } else if (g.down === 4) {
      g.message = "Turnover on downs";
      changeSides(g, goal - g.line);
    } else g.down++;
  }
  if (!g.drill) {
    for (const side of [0, 1])
      g.log.points[side][g.quarter - 1] +=
        g.score[side] - g.lastPlay.score[side];
  }
  g.autoThrow = false;
  g.pass = null;
  g.kick = null;
  g.flipped = false;
  g.throwingTo = 0;
  g.hot = g.pro ? targets.map(() => 0) : [0, 0];
  g.bookTab = 0;
  g.bookPage = 0;
  g.front = g.cushion = g.protection = 0;
  if (g.drill) {
    g.reps++;
    if (reason === "Touchdown") g.message = team + " touchdown!";
    if (reason === "Safety") g.message = "Safety!";
    resetDrill(g);
  }
  if (g.pro) {
    g.shell = 0;
    g.crossed = g.sendMotion = false;
  }
  if (g.clock <= 0 && !g.conversion) {
    if (g.quarter === 4) g.phase = "final";
    else {
      g.quarter++;
      g.clock = g.quarterSeconds ?? quarterLength;
      if (g.quarter === 3) {
        if (g.offense === 0) changeSides(g, start);
        else {
          g.line = start;
          g.target = start + 10;
          g.down = 1;
        }
        g.kickoff = "setup";
        g.message += " · Halftime";
      }
    }
  }
  // The new yard line is relative to the next offense, even between downs.
  g.runner = g.selected = g.elapsed = g.boost = g.dive = 0;
  g.special = g.fairCatch = false;
  g.pickReturn = false;
  g.savedRead = undefined;
  g.kickCall = g.returnCall = g.puntFrom = 0;
  g.landing = 6;
  g.lane = 0;
  g.scrambled = false;
  g.evaded = -1;
  g.spin = 0;
  formation(g);
}

export function nextDown(g: Game, specialRoll = Math.random()) {
  if (g.phase !== "dead") return;
  g.phase = "ready";
  g.lastPlay = undefined;
  g.message = "";
  if (!g.kickoff) {
    g.huddle = true;
    const previous = g.history[g.offense];
    const bias = previous.reduce(
      (sum, read) => sum + (read.target === 1 ? -1 : read.target === 2 ? 1 : 0),
      0,
    );
    g.preferredSide = Math.abs(bias) >= 2 ? Math.sign(bias) : 0;
    g.coverageSide = g.preferredSide || 1;
    const fixed = g.drill?.opposingCall >= 0;
    const pick = fixed ? g.drill.opposingCall : cpuCall(g);
    // Commit the CPU's adjustments in the huddle, before the user's call.
    const recent = previous.slice(-3);
    if (fixed) {
      // A fixed opponent repeats the same front, routes and look.
      g.shell = g.protection = g.front = g.cushion = 0;
    } else if (g.pro && !g.offense) {
      const wide = recent.filter(
        (r) => wideRun(r.attack) || counterRun(r.attack),
      ).length;
      g.cushion =
        recent.filter((r) => r.yards >= 12).length >= 2
          ? 2
          : recent.filter((r) => familyOf(r.attack) === 0).length >= 2
            ? 1
            : 0;
      // Show pressure after repeated short throws, or hide the rush
      // behind two deep safeties after a successful deep completion.
      g.shell =
        recent.length >= 2 && recent.at(-1).yards >= 12
          ? 1
          : recent.length >= 2 && recent.every((r) => familyOf(r.attack) === 0)
            ? 2
            : 0;
      g.front =
        wide >= 2
          ? 2
          : g.target - g.line <= 3 ||
              recent.filter((r) => proRun(r.attack)).length >= 2
            ? 1
            : 0;
    } else if (!g.offense) {
      const deep = recent.filter((r) => r.yards >= 12 && r.target).length;
      const quick = recent.filter((r) =>
        groups[0][0].includes(r.attack),
      ).length;
      const wide = recent.filter((r) => [2, 11, 17].includes(r.attack)).length;
      const inside = recent.filter((r) =>
        [5, 14, 20].includes(r.attack),
      ).length;
      g.cushion =
        deep >= 2 || (g.down >= 3 && g.target - g.line >= 12)
          ? 2
          : quick >= 2
            ? 1
            : 0;
      g.front = wide >= 2 ? 2 : inside >= 2 || g.target - g.line <= 2 ? 1 : 0;
    } else {
      // Slide toward the side that produced pressure on prior downs.
      const blitz = recent.filter((r) => r.pressureSide);
      const side = blitz.reduce((sum, r) => sum + (r.pressureSide ?? 0), 0);
      g.protection = side < 0 ? 1 : side > 0 ? 2 : 0;
    }
    if (g.offense) {
      g.play = pick;
      if (
        g.pro &&
        !fixed &&
        recent.filter(
          (r) => schemes[r.defense].rush.length >= 5 || r.pressureSide,
        ).length >= 2 &&
        !proRun(pick) &&
        concepts[pick].set !== "Empty" &&
        familyOf(pick) !== 5 &&
        concepts[pick].primary !== 5
      )
        g.protection = 3;
      g.flipped = !fixed && Math.random() < 0.5;
      if (g.pro && !fixed)
        g.sendMotion = Math.random() < teams[g.opponent].attack[3] * 0.078;
      g.coverage = suggestion(g);
      if (showsKick(g)) return lineUpKick(g, specialRoll);
    } else {
      g.coverage = pick;
      g.play = suggestion(g);
    }
  }
  formation(g);
}

// Share the guard's landmark with the pre-snap play preview.
export function blockPoint(g: Game, i: number): Point {
  const side = i === 3 ? -1 : 1;
  const shift = g.protection === 1 ? -1 : g.protection === 2 ? 1 : 0;
  return { x: side * 2.3 + shift * 1.65, y: g.line + 0.5 };
}

// After the handoff or catch, receivers can screen pursuit downfield.
// Each takes one nearby threat. The other receiver looks for the next one.
function escort(g: Game, dt: number) {
  const runner = g.attack[g.runner];
  let taken = -1;
  const screens = new Set<number>();
  for (const i of [1, 2]) {
    if (i === g.runner) continue;
    const wr = g.attack[i];
    let best = 12,
      pick = -1;
    for (const [j, d] of g.defense.entries()) {
      if (j === g.evaded || j === taken || d.y < runner.y - 0.75) continue;
      const cost =
        distance(wr, d) + 0.55 * Math.hypot(d.x - runner.x, d.y - runner.y - 3);
      if (cost < best) {
        best = cost;
        pick = j;
      }
    }
    if (pick < 0) {
      move(
        wr,
        runner.x + (i === 1 ? -3 : 3) - wr.x,
        Math.min(goal, runner.y + 5) - wr.y,
        6,
        dt,
      );
      continue;
    }
    taken = pick;
    const d = g.defense[pick];
    move(
      wr,
      d.x - wr.x + clamp(runner.x - d.x, 1) * 0.7,
      d.y - wr.y - 0.55,
      6.5,
      dt,
    );
    if (
      distance(wr, d) < 1.35 &&
      wr.y >= runner.y &&
      distance(wr, runner) > 1.4
    )
      screens.add(pick);
  }
  return screens;
}

function followRoutes(g: Game, dt: number) {
  const sellingSweep =
    (g.play === 17 && g.elapsed < 2.35) || (g.play === 11 && g.elapsed < 1.45);
  const blocking =
    !g.pass &&
    !jetExchange(g) &&
    !sellingSweep &&
    (g.runner || g.scrambled || (isRun(g.play) && g.elapsed > 0.85));
  const screens = blocking ? escort(g, dt) : undefined;
  if (!blocking)
    for (const i of [1, 2]) {
      if (i === g.runner) continue;
      const p = g.attack[i];
      const dest = route(g, i, g.elapsed);
      move(p, dest.x - p.x, dest.y - p.y, 8, dt);
    }
  if (jetExchange(g) && g.elapsed >= 0.82) {
    g.runner = g.flipped ? 2 : 1;
  }
  for (const i of [3, 4]) {
    const blocker = g.attack[i],
      rusher = g.defense[i];
    if (g.play === 14 && i === (g.lane > 0 ? 3 : 4)) {
      move(
        blocker,
        g.lane * 2.2 - blocker.x,
        g.line + Math.min(8, g.elapsed * 4) - blocker.y,
        7,
        dt,
      );
      continue;
    }
    const landmark = blockPoint(g, i);
    // Pass off twisting linemen rather than chasing them across the pocket.
    const threat = g.defense[3].x > g.defense[4].x ? g.defense[7 - i] : rusher;
    move(
      blocker,
      clamp(threat.x - landmark.x, g.protection ? 0.8 : 1.5) +
        landmark.x -
        blocker.x,
      landmark.y - blocker.y,
      5,
      dt,
    );
  }
  return screens;
}

// The receiving team attacks upfield. Coverage runs down the screen.
// The clock starts on kickoff catches and stays live throughout punts.
function advanceReturn(g: Game, input: Point, dt: number) {
  const goal = lengthOf(g),
    sideline = widthOf(g);
  const air = g.kickoff === "air";
  const duration = hangTime(g);
  const wall = !!g.puntFrom && g.returnCall === 0;
  const back = g.attack[0];
  if (air) {
    const dx = g.lane * 6 - back.x,
      dy = g.landing - back.y;
    const timeLeft = duration - g.elapsed + dt;
    const speed = g.puntFrom ? Math.max(7, Math.hypot(dx, dy) / timeLeft) : 5.4;
    move(back, dx, dy, speed, dt);
    if (Math.hypot(back.vx, back.vy) < 0.01) back.heading *= Math.exp(-dt * 10);
    if (g.elapsed >= duration) {
      g.kickoff = "return";
      back.vx = back.vy = 0;
      if (g.fairCatch) return whistle(g, "Fair catch");
      if (g.puntFrom && g.offense) g.selected = closestDefender(g);
    }
  } else {
    const auto = g.offense || (!input.x && !input.y);
    const cut =
      back.y < g.landing + 7
        ? -g.lane * 0.48
        : g.offense
          ? g.pro
            ? fullLane(g, back)
            : findLane(g, back)
          : 0;
    carry(
      back,
      auto ? cut : input.x,
      auto ? 1 : input.y,
      g.boost > 1.75 && !g.offense ? 11 : 7,
      dt,
    );
    if (back.y >= goal) return whistle(g, "Touchdown");
    if (back.y <= 0) return whistle(g, "Safety");
    if (Math.abs(back.x) >= sideline || g.elapsed > (g.pro ? 19 : 14))
      return whistle(g, "Out of bounds");
  }
  for (const [i, d] of g.defense.entries()) {
    if (i === g.evaded) continue;
    const blocker = g.attack[i];
    const help =
      i > 0 && (!g.puntFrom || wall || (i < 3 && g.returnCall === 2));
    if (help)
      move(blocker, d.x - blocker.x, d.y - 1 - blocker.y, wall ? 8 : 4.7, dt);
    else if (i > 0) {
      // Rushers have to turn and trail the play after missing the kicker.
      move(blocker, d.x - blocker.x, d.y - blocker.y, 5, dt);
    }
    const blocked =
      help && distance(blocker, d) < 1.7 && g.elapsed < duration + 1.7;
    if (air && g.puntFrom) {
      const spread = [0, 5, -5, 2, -2, 9, -9, 12, -12, 16, -16][i];
      move(
        d,
        clamp(g.lane * 5 + spread, sideline - 1) - d.x,
        g.landing + 1.8 - d.y,
        blocked ? 6 : i === 0 ? 5 : i <= 2 ? 8.8 : 7,
        dt,
      );
      continue;
    }
    const selected = g.offense && g.selected === i;
    const manual = !air && selected && (input.x || input.y);
    // On returns the outside coverage players must preserve their lanes.
    // Free runners avoid getting an automatic touchdown by sprinting past
    // a line of defenders that all chased the same hip.
    const track = g.offense || (g.pro && g.level !== 0);
    const target = track && !air ? pursuit(g, d, back) : back;
    const x = manual ? input.x : air ? g.lane * 2 - d.x * 0.25 : target.x - d.x;
    const y = manual ? input.y : air ? -14 : target.y - d.y;
    const speed =
      selected && g.dive > 0
        ? 13
        : air
          ? g.pro
            ? 8.8
            : 5.4
          : blocked && !manual
            ? 1.4
            : g.offense
              ? 8.2
              : i === 0 && !manual
                ? 6.9
                : 7.5;
    move(d, x, y, speed, dt);
    d.x = clamp(d.x, sideline);
    d.y = Math.max(0, Math.min(goal, d.y));
    if (!air && distance(d, back) < (selected && g.dive > 0 ? 2 : 1.12)) {
      if (g.spin > 0 && g.evaded === -1) {
        g.evaded = i;
        continue;
      }
      return whistle(g, "Tackle", i);
    }
  }
}

// Special assignments are released as soon as a pass is thrown. The edge
// defender loops outside the blocker, while contain keeps both ends wide.
function assignment(
  g: Game,
  i: number,
  passing: boolean,
): { dest: Point; speed: number } | undefined {
  const sign = i === 1 || i === 3 ? -1 : 1;
  const spot = (x: number, depth: number, speed = 6.25) => ({
    dest: { x, y: Math.min(goal + 1, g.line + depth) },
    speed,
  });
  const wide = i === 1 || i === 2;
  if (g.special && g.elapsed < 1.05) {
    if (g.returnCall === 2 && wide) return { dest: g.attack[i], speed: 7.3 };
    if (g.returnCall === 1 && wide) return spot(sign * 1.5, -3, 7.6);
    if (g.returnCall === 0 && wide)
      return spot(sign * 6, fieldGoal(g) ? -2 : 14);
  }
  if (passing && g.coverage === 12) {
    if (!i) return spot(8 * g.coverageSide, 13);
    if (wide && sign === g.coverageSide) {
      const receiver = g.attack[i];
      return spot(
        sign * Math.min(12, Math.max(6, Math.abs(receiver.x))),
        Math.min(5, receiver.y - g.line + 1),
      );
    }
  }
  if (passing && g.coverage === 13) {
    // Switch receivers once their stems cross. Corners keep their side.
    const [left, right] = g.attack[1].x <= g.attack[2].x ? [1, 2] : [2, 1];
    if (!i)
      return spot(
        0,
        Math.max(9, Math.max(g.attack[1].y, g.attack[2].y) - g.line + 2),
      );
    if (wide) {
      const receiver = g.attack[i === 1 ? left : right];
      return spot(receiver.x + sign * 0.45, receiver.y - g.line + 0.6, 6.15);
    }
  }
  if (g.coverage === 14 && i >= 3 && g.elapsed < 1.25) {
    const delay = i === 4 ? 0.28 : 0;
    if (g.elapsed < delay) return spot(sign * 2, 3);
    return g.elapsed < delay + 0.63
      ? spot(-sign * 1.4, 1.3, 7.3)
      : { dest: g.attack[0], speed: 7.1 };
  }
  if (g.front && i >= 3 && g.elapsed < 0.67 && g.coverage !== 14) {
    return spot(sign * (g.front === 1 ? 0.9 : 5.4), -1.6, 6.4);
  }
  if (g.coverage === 9 && passing) {
    const target = g.attack[g.coverageSide === 1 ? 2 : 1];
    if (!i)
      return spot(target.x * 0.85, Math.max(8, target.y - g.line + 3.5), 7);
    if (wide && sign === g.coverageSide) return { dest: target, speed: 6.2 };
  }
  if (g.coverage === 10 && passing && i < 3) {
    const depth = Math.max(2, g.target - g.line);
    const receiver = g.attack[i];
    if (!i) return spot(0, depth + 1);
    return spot(
      sign * Math.max(5, Math.abs(receiver.x)),
      Math.max(depth, receiver.y - g.line - 1),
    );
  }
  if (g.coverage === 11 && !g.runner && !g.scrambled) {
    if (wide && sign === g.coverageSide)
      return { dest: g.attack[0], speed: 7.6 };
    if (!i && passing) return spot(g.coverageSide * 8, 7);
  }
  if (g.coverage === 8 && i >= 3 && g.elapsed < 1.2) {
    if (!passing && g.elapsed > 0.55)
      return { dest: pursuit(g, g.defense[i], g.attack[g.runner]), speed: 8.5 };
    return spot(sign * 5.2, -1.5, 7.1);
  }
  if (
    g.coverage === 6 &&
    i === (!g.offense && g.preferredSide < 0 ? 3 : 4) &&
    !g.runner
  ) {
    if (g.elapsed < 0.64) return spot(sign * 5.5, -1, 7.6);
    return { dest: g.attack[0], speed: 7.25 };
  }
  if (!passing) return;
  if (g.coverage === 6 && wide) return spot(sign * 8, 11, 5.8);
  if (g.coverage === 3 && i === 0)
    return spot((g.attack[1].x + g.attack[2].x) * 0.35, 8);
  if (g.coverage === 3 && wide) return spot(sign * 5, 8, 6.8);
  if (g.coverage === 4) {
    if (wide)
      return spot(sign * 8.5, Math.max(14, g.attack[i].y - g.line + 1.5), 6.7);
    if (!i) return spot(0, 5);
  }
  if (g.coverage === 5) {
    if (!i) return spot(g.attack[0].x, 1.5, 7.3);
    if (wide) return spot(sign * 8, 9);
  }
  if (g.coverage === 7 && wide) {
    const wr = g.attack[i];
    return {
      dest: { x: wr.x, y: wr.y - 0.6 },
      speed: g.elapsed < 0.85 ? 7.3 : 4.5,
    };
  }
  if (g.coverage === 6 && i === 0)
    return spot(!g.offense && g.preferredSide < 0 ? 2 : -2, 8);
}

function defend(g: Game, input: Point, dt: number, screens?: Set<number>) {
  const runner = g.attack[g.runner];
  const passing = canPass(g);
  for (const [i, p] of g.defense.entries()) {
    if (i === g.evaded) continue;
    const user = g.offense === 1 && i === g.selected;
    const manual = user && !!(input.x || input.y);
    const rushing = i >= 3;
    let dest: Point =
      !passing && !g.pass && (g.offense || g.elapsed > 0.9)
        ? pursuit(g, p, runner)
        : runner;
    let speed = passing ? 6.15 : g.offense ? 8.05 : 7.65;
    // Receivers occupy the outside defenders while the safety reads the
    // backfield. A spy or contain call stays home through the misdirection.
    const run = isRun(g.play);
    const disciplined = g.coverage === 5 || g.coverage === 8;
    if (
      run &&
      (i === 1 || i === 2) &&
      g.elapsed <
        (disciplined
          ? 0.45
          : g.play === 17
            ? 2.55
            : g.play === 11
              ? 1.68
              : 1.12)
    ) {
      dest = g.attack[i];
      speed = 4;
    }
    if (run && i === 0 && !disciplined) {
      if (g.play === 20 && g.elapsed < 1.45 && g.coverage !== 1) {
        dest = { x: g.lane * 7, y: g.line + 3 };
        speed = 4.5;
      } else if (g.play === 17 && g.elapsed < 1.48 && g.coverage !== 1) {
        dest = g.attack[0];
        speed = 4;
      } else if (g.play === 10 && g.elapsed < 0.8) {
        dest = { x: -g.lane * 4, y: g.line + 1 };
      } else if (g.play === 5 && g.elapsed < 0.75 && g.coverage !== 1)
        speed = 1;
      else if (
        (g.play === 11 && g.elapsed < 1.14) ||
        (g.play === 2 && g.elapsed < 0.66)
      ) {
        dest = { x: 0, y: g.line + (g.coverage === 1 ? -2 : 4) };
        speed = 4;
      }
    }
    // Once the run breaks through, cut off the path upfield instead
    // of bringing both corners to the same point behind the runner.
    if (
      run &&
      (i === 1 || i === 2) &&
      runner.y >= g.line + 0.5 &&
      Math.abs(p.x - runner.x) > 4 &&
      !g.pass
    ) {
      const lead = Math.min(1.25, distance(p, runner) / 10);
      dest = {
        x: clamp(runner.x + runner.vx * 0.4, sideline),
        y: Math.min(goal, runner.y + Math.max(0, runner.vy) * lead),
      };
      speed = g.offense ? 8.05 : 7.65;
    }
    if (passing && !rushing) {
      if (i === 0) {
        if (g.coverage !== 1) {
          const depth = g.offense
            ? Math.max(g.line + 8, Math.max(g.attack[1].y, g.attack[2].y) - 2.5)
            : g.line + 8;
          dest = {
            x: g.offense ? 0 : g.preferredSide * 4.5,
            y: Math.min(goal, depth),
          };
        }
      } else if (g.coverage === 2) {
        const wide = g.attack[i];
        const depth = g.offense
          ? Math.max(g.line + 13, wide.y - 1.55)
          : g.line + 13;
        dest = { x: i === 1 ? -8 : 8, y: Math.min(goal, depth) };
      } else if (g.offense) {
        const wide = g.attack[i];
        // Keep inside leverage on crossing routes and give ground early.
        dest = {
          x: wide.x * 0.96,
          y: Math.min(goal + 1, wide.y + (g.coverage === 1 ? 0 : 0.85)),
        };
        speed = g.coverage === 1 ? 4.15 : 5.82;
      } else {
        dest = g.attack[i];
        speed = g.coverage === 1 ? 4 : i === 1 ? 5.55 : 5;
      }
    }
    if (g.pass) {
      // Contest reachable passes. A defender too far away to break it up
      // takes an angle beyond the catch instead of following the ball.
      const { end, duration, elapsed } = g.pass;
      speed = coverageSpeed(g);
      const late = distance(p, end) > speed * (duration - elapsed) + 2;
      dest =
        late && !rushing && !user
          ? {
              x: end.x * (i === 0 ? 0.84 : 0.95),
              y: Math.min(goal + 1, end.y + (i === 0 ? 4 : 2)),
            }
          : end;
    }
    if (rushing && g.elapsed < 2.5 && distance(p, g.attack[i]) < 2.3) {
      const gap =
        g.play === 14 || g.play === 20
          ? 5
          : g.play === 10 || g.play === 2
            ? 1.15
            : 2.35;
      dest = { x: i === 3 ? -gap : gap, y: g.line + 1.3 };
      speed = 0.9;
    }
    if (!g.pass) {
      const job = assignment(g, i, passing);
      if (job) {
        dest = job.dest;
        speed = job.speed;
      }
    }
    if (
      g.play === 14 &&
      !disciplined &&
      g.elapsed < 0.82 &&
      i < 3 &&
      distance(p, g.attack[g.lane > 0 ? 3 : 4]) < 1.9
    )
      speed = 1;
    if (
      passing &&
      (i === 1 || i === 2) &&
      g.cushion === 1 &&
      g.elapsed < 0.45 &&
      !(g.coverage === 11 && g.coverageSide === (i === 1 ? -1 : 1))
    ) {
      dest = g.attack[i];
      speed = 5.6;
    }
    if (!passing && !g.pass && runner.y > g.line + 1 && !manual) {
      // The first defender closes, the safety stays above the play and
      // the far corner cuts off a reversal. Don't chase in a single file.
      if (
        i === 0 &&
        p.y > runner.y + 3 &&
        g.defense.some(
          (d, j) => j > 0 && j !== g.evaded && distance(d, runner) < 3,
        )
      ) {
        dest = {
          x: clamp(runner.x + runner.vx * 0.55, 14),
          y: Math.min(goal, runner.y + 3),
        };
      } else if ((i === 1 || i === 2) && Math.abs(p.x - runner.x) > 6) {
        dest = {
          x: clamp(runner.x + runner.vx * 0.46, 14),
          y: Math.min(goal, runner.y + Math.max(2, runner.vy * 0.92)),
        };
      }
      if (screens?.has(i)) speed *= 0.52;
    }
    if (g.protection && g.elapsed < 1.8 && !g.pass && !manual) {
      const guard = g.attack[g.protection === 1 ? 3 : 4];
      if (distance(p, guard) < 1.85 && p.y >= guard.y - 0.6)
        speed = Math.min(speed, 1.25);
    }
    if (manual) {
      dest = { x: p.x + input.x, y: p.y + input.y };
      speed = passing ? 7.5 : 8.6;
    }
    if (user && g.pass && swatActive(g)) {
      dest = g.pass.end;
      speed = 7.5;
    }
    if (user && g.dive > 0) {
      if (!g.pass && !manual) dest = runner;
      speed = 13;
    }
    move(p, dest.x - p.x, dest.y - p.y, speed, dt);
    p.x = clamp(p.x, sideline);
    p.y = Math.min(goal + 3, Math.max(-3, p.y));
    if (!g.pass && distance(p, runner) < (user && g.dive > 0 ? 2 : 1.12)) {
      if (g.spin > 0 && g.evaded === -1) {
        g.evaded = i;
        continue;
      }
      whistle(g, runner.y <= 0 ? "Safety" : passing ? "Sack" : "Tackle", i);
      return;
    }
  }
}

// Quarterbacks compare the space a receiver will have when the ball arrives.
// A rush can force an early checkdown. If neither route opens, take the gap.
function readPocket(g: Game, input: Point, dt: number) {
  const qb = g.attack[0];
  const rush = Math.min(...g.defense.map((p) => distance(qb, p)));
  // A late read under a blitz can still turn into a sack.
  if (rush < 1.6) return;
  const pressure = rush < 2.5;
  if (!pressure && g.elapsed < g.throwAt) {
    // Step away from an unblocked edge instead of waiting in the same spot.
    if (rush < 4.6 && g.elapsed > 0.42) {
      const nearest = g.defense.reduce((a, b) =>
        distance(qb, a) < distance(qb, b) ? a : b,
      );
      const step = nearest.x > qb.x ? -1 : 1;
      const escape = { x: qb.x + step * 1.7, y: qb.y };
      if (
        Math.abs(escape.x) < 5 &&
        g.defense.every((d) => distance(d, escape) > rush)
      )
        move(qb, step, 0, 3.25, dt);
    }
    return;
  }
  const needScore = g.quarter === 4 && g.clock <= 3 && g.score[1] <= g.score[0];
  const lineToGain = needScore ? goal : g.target;
  const reads = [1, 2].map((i) => {
    const { end, duration } = projectPass(g, i);
    const room =
      Math.min(...g.defense.map((p) => distance(p, end))) -
      coverageSpeed(g) * duration;
    const short = Math.max(0, lineToGain - end.y);
    const urgency = needScore || g.down === 4 ? 2.5 : g.down === 3 ? 1.3 : 0.25;
    // An uncovered checkdown is less useful on fourth down if a defender
    // is waiting between the catch and the line to gain.
    const blocked =
      short > 0 &&
      g.defense.some(
        (p) =>
          p.y >= end.y && p.y <= lineToGain + 2 && Math.abs(p.x - end.x) < 3,
      );
    const chains = short === 0 ? urgency : blocked ? -urgency : 0;
    // Favor a receiver who can turn upfield. Under pressure, prefer the
    // shorter flight. Otherwise allow a vertical team to take a deep shot.
    const runway = !g.defense.some(
      (d) => d.y > end.y && d.y < end.y + 6 && Math.abs(d.x - end.x) < 3,
    );
    const depth = teams[g.opponent].attack[1] >= 6 ? 0.08 : 0.025;
    const bonus = pressure
      ? -duration
      : (runway ? 0.65 : 0) + depth * Math.max(0, end.y - g.line);
    return {
      i,
      room,
      short,
      score: Math.min(room, 4) + chains + (end.y >= goal ? 2 : 0) + bonus,
    };
  });
  const best = reads[0].score > reads[1].score ? reads[0] : reads[1];
  if (
    !pressure &&
    (g.down >= 3 || needScore) &&
    best.short > 0 &&
    g.elapsed < 1.8 &&
    reads.some(
      (r) => r.short > 0 && route(g, r.i, g.elapsed + 1.1).y >= lineToGain,
    )
  ) {
    g.throwAt = g.elapsed + 0.12;
    return;
  }
  if (pressure && best.room < 0.6 && g.elapsed < g.throwAt) return;
  if (best.room < -0.45 && !pressure && g.elapsed < 2.15) {
    g.throwAt = g.elapsed + 0.18;
    return;
  }
  const openMiddle =
    g.target - g.line <= 3 &&
    g.defense.every((p) => Math.abs(p.x - qb.x) > 2 || p.y > g.target + 2);
  if (
    best.room < -0.45 &&
    !pressure &&
    ((!needScore && g.down < 4) || openMiddle)
  ) {
    g.scrambled = true;
    const left = distance(qb, g.defense[3]),
      right = distance(qb, g.defense[4]);
    g.lane = openMiddle ? 0 : left > right ? -1 : 1;
    return;
  }
  throwPass(g, best.i);
  if (!input.x && !input.y && !g.dive && g.selected === 0)
    g.selected = closestDefender(g);
}

// Project nearby defenders a fraction of a second ahead. Prefer a
// straight gain unless cutting buys space, and avoid reversing every frame.
function findLane(g: Game, runner: Player) {
  let best = -Infinity,
    cut = 0;
  for (const angle of [0, -0.8, 0.8, -1.5, 1.5]) {
    const step = 3.5 / Math.hypot(angle, 1);
    const x = runner.x + angle * step;
    if (Math.abs(x) > sideline - 0.7) continue;
    let gap = 5;
    for (const [i, p] of g.defense.entries()) {
      if (i === g.evaded || p.y < runner.y - 1) continue;
      gap = Math.min(
        gap,
        Math.hypot(x - p.x - p.vx * 0.23, runner.y + step - p.y - p.vy * 0.23),
      );
    }
    const escort = g.attack.some(
      (p, i) =>
        i !== g.runner &&
        i !== 0 &&
        p.y > runner.y + 0.75 &&
        Math.abs(p.x - x) < 1.9 &&
        Math.abs(p.y - runner.y - step) < 2,
    );
    const chains = runner.y < g.target && runner.y + step >= g.target;
    const score =
      gap +
      step * 0.72 -
      Math.abs(angle - runner.vx / 7) * 0.35 +
      (escort ? 0.66 : 0) +
      (chains && g.down >= 3 ? 1.6 : 0);
    if (score > best) {
      best = score;
      cut = angle;
    }
  }
  return cut;
}

function runningLane(g: Game, runner: Player) {
  const dir = g.offense ? g.lane : g.flipped ? -1 : 1;
  if (g.play === 20 && runner.y < g.line + 1) return dir * 0.23;
  if (g.play === 14 && runner.y < g.line + 1) return dir * 0.39;
  if (g.play === 17 && Math.abs(runner.x) < 8 && runner.y < g.line + 1)
    return dir * 2.8;
  if (g.play === 10 && g.elapsed < 0.2) return -dir * 1.5;
  if (g.play === 11 && Math.abs(runner.x) < 8 && runner.y < g.line + 1)
    return dir * 2.6;
  if ((g.play === 2 || g.play === 10) && runner.y < g.line + 2)
    return dir * (g.play === 10 ? 1.95 : 1.16);
  if (g.offense && g.scrambled && runner.y < g.line) return dir * 0.9;
  if (g.offense || runner.y >= g.line + 1) return findLane(g, runner);
  return 0;
}
export function tick(g: Game, input: Point, dt: number) {
  if (g.phase !== "live" || dt <= 0) return;
  if (g.kick) return advanceKick(g, dt);
  if (!g.drill && !g.conversion && (g.kickoff !== "air" || g.puntFrom))
    g.clock = Math.max(0, g.clock - dt);
  g.elapsed += dt;
  g.boost = Math.max(0, g.boost - dt);
  g.dive = Math.max(0, g.dive - dt);
  if (g.spin > 0) g.spin = g.spin > dt ? g.spin - dt : -1;
  if (g.kickoff) return advanceReturn(g, input, dt);
  if (g.pro) return fullSnap(g, input, dt);
  const screens = followRoutes(g, dt);
  const runner = g.attack[g.runner];
  if (!g.pass) {
    if (g.offense && canPass(g)) {
      readPocket(g, input, dt);
    } else {
      const auto = g.offense || (!input.x && !input.y && !canPass(g));
      const lane = runningLane(g, runner);
      const speed =
        !g.offense && g.boost > 1.75
          ? 11
          : isRun(g.play) && g.elapsed < (g.play === 17 ? 2.52 : 1.35)
            ? 8.5
            : 7;
      if (!jetExchange(g) && !(auto && g.play === 5 && g.elapsed < 0.35))
        carry(runner, auto ? lane : input.x, auto ? 1 : input.y, speed, dt);
    }
    if (runner.y >= goal) return whistle(g, "Touchdown");
    if (runner.y <= -4) return whistle(g, "Safety");
    if (Math.abs(runner.x) >= sideline)
      return whistle(g, runner.y <= 0 ? "Safety" : "Out of bounds");
    if (runner.y >= g.line && !g.runner) g.scrambled = true;
  }
  defend(g, input, dt, screens);
  if (g.phase !== "live") return;
  if (g.pass) {
    const pass = g.pass;
    pass.elapsed += dt;
    // A late arrival can break up the pass. An interception needs a defender
    // established at the catch point before the ball gets there.
    if (g.offense && pass.duration - pass.elapsed >= 0.21) {
      const early = g.defense.findIndex((p) => distance(p, pass.end) < 0.25);
      if (early >= 0) pass.inPosition = early;
    }
    if (pass.elapsed >= pass.duration) {
      const nearest = Math.min(...g.defense.map((p) => distance(p, pass.end)));
      const picked = g.offense
        ? pass.inPosition != null &&
          distance(g.defense[pass.inPosition], pass.end) < 0.25
        : nearest < 0.25;
      if (picked) return whistle(g, "Interception");
      if (swatActive(g) && distance(g.defense[g.selected], pass.end) < 1.75)
        return whistle(g, "Pass deflected");
      if (nearest < breakupRadius) return whistle(g, "Incomplete");
      g.runner = pass.receiver;
      g.pass = null;
      if (g.attack[g.runner].y >= goal) return whistle(g, "Touchdown");
    }
  }
  if (g.elapsed > 12 && !g.pass)
    whistle(g, runner.y <= 0 ? "Safety" : "Whistle");
}

// Save only completed downs. Rebuild formations and the playbook on resume
// instead of persisting a live animation, player references or lastPlay.
const downFields = [
  "pro",
  "level",
  "conversion",
  "stats",
  "log",
  "opponent",
  "offense",
  "score",
  "quarterSeconds",
  "quarter",
  "clock",
  "down",
  "line",
  "target",
  "kickoff",
  "history",
  "tendencies",
  "fakeReads",
] as const satisfies readonly (keyof Game)[];

function downState(g: Game) {
  return Object.fromEntries(downFields.map((key) => [key, g[key]]));
}

export function saveDown(g: Game) {
  return g.phase === "dead" && !g.drill ? JSON.stringify(downState(g)) : null;
}

export function restoreDown(data: string | null): Game | null {
  if (!data) return null;
  try {
    const saved = JSON.parse(data);
    const {
      opponent,
      offense,
      score,
      quarterSeconds,
      quarter,
      clock,
      down,
      line,
      target,
      kickoff,
      history,
      tendencies,
      fakeReads,
    } = saved;
    const goal = saved.pro ? 100 : 60;
    const book = saved.pro ? proBooks : books;
    const within = (n: number, low: number, high: number) =>
      Number.isInteger(n) && n >= low && n <= high;
    const pair = (value: unknown) => Array.isArray(value) && value.length === 2;
    if (
      (saved.log != null && !validLog(saved.log, !!saved.pro)) ||
      (saved.stats != null &&
        (!pair(saved.stats) ||
          !saved.stats.every(
            (row: BoxScore) =>
              row &&
              Object.keys(freshStats()).every((k) =>
                Number.isSafeInteger(row[k]),
              ),
          ))) ||
      (saved.level !== undefined &&
        !within(saved.level, 0, levels.length - 1)) ||
      (saved.pro !== undefined && typeof saved.pro !== "boolean") ||
      !within(opponent, 0, teams.length - 1) ||
      !within(offense, 0, 1) ||
      !pair(score) ||
      !score.every((n: number) => within(n, 0, Number.MAX_SAFE_INTEGER)) ||
      !matchLengths.some((m) => m.seconds === quarterSeconds) ||
      !within(quarter, 1, 4) ||
      !Number.isFinite(clock) ||
      (saved.conversion !== undefined &&
        typeof saved.conversion !== "boolean") ||
      (saved.conversion &&
        (!saved.pro ||
          line !== 98 ||
          target !== 100 ||
          down !== 1 ||
          kickoff !== null)) ||
      clock < 0 ||
      (!clock && !saved.conversion) ||
      clock > quarterSeconds ||
      !within(down, 1, 4) ||
      !within(line, 1, goal - 1) ||
      !within(target, line + 1, goal) ||
      !(kickoff === null || kickoff === "setup") ||
      !within(fakeReads, 0, 3) ||
      !pair(history) ||
      !history.every(
        (reads: Read[]) =>
          Array.isArray(reads) &&
          reads.length <= 5 &&
          reads.every(
            (r) =>
              within(r.attack, 0, book[0].length - 1) &&
              within(r.defense, 0, book[1].length - 1) &&
              Number.isFinite(r.yards) &&
              within(r.target, 0, saved.pro ? 5 : 2) &&
              (r.pressureSide == null ||
                r.pressureSide === 1 ||
                r.pressureSide === -1),
          ),
      ) ||
      (tendencies != null &&
        (!pair(tendencies) ||
          !tendencies.every(
            (rows: number[][]) =>
              Array.isArray(rows) &&
              rows.length <= 3 &&
              rows.every(
                (row) =>
                  row == null ||
                  (Array.isArray(row) &&
                    row.every((n) => Number.isFinite(n) && n >= 0 && n <= 8)),
              ),
          )))
    )
      return null;
    const game: Game = { ...newGame(), ...downState(saved), phase: "dead" };
    game.log ??= newLog(true);
    game.stats ??= [freshStats(), freshStats()];
    if (game.pro) game.hot = targets.map(() => 0);
    nextDown(game);
    return game;
  } catch {
    return null;
  }
}

// Full-field personnel. The same indices are used throughout a drive,
// including when special teams swap sides on a punt.
function fullFormation(g: Game) {
  g.motionTarget = undefined;
  g.contact = Array(11).fill(0);
  g.pressured = 0;
  g.chipped = false;
  g.scanning = false;
  g.checked = false;
  g.runGap = undefined;
  g.pickups = undefined;
  g.matched = Array(11).fill(0);
  g.rushMove = g.readsAt = 0;
  g.paths = undefined;
  if (g.kickoff === "setup") {
    const [back, coverage] = returnSpots();
    g.attack = back.map(([x, y]) => player(x, y));
    g.defense = coverage.map(([x, y]) => player(x, y));
  } else {
    const spot = ([x, y]: number[]) => player(x, Math.min(108, g.line + y));
    g.attack = offenseSpots(g.play, g.flipped, g.crossed).map(spot);
    g.defense = defenseSpots(g.coverage, g.cushion, g.front).map(spot);
    if (g.special) {
      const [kick, receive] = kickSpots(
        fieldGoal(g),
        g.returnCall,
        kickDepth(g),
      );
      g.attack = kick.map(spot);
      g.defense = receive.map(spot);
    } else {
      const scheme = schemes[g.coverage];
      // Travel with the eligible receiver across formation changes.
      scheme.man.forEach((id, n) => {
        const p = g.defense[id],
          mark = g.attack[n + 1];
        p.x = mark.x * 0.95;
        p.y = Math.min(
          106,
          g.line +
            (n === 4
              ? 4
              : g.cushion === 2
                ? 8
                : g.cushion === 1 || scheme.behavior === "press"
                  ? 1.6
                  : 4),
        );
      });
      // A disguised defense still has to travel from its advertised
      // alignment to its real assignments after the snap.
      if (g.shell === 1) {
        for (const i of [0, 3, 4, 5, 6]) {
          const [x, y] = [
            [-10, 12],
            [],
            [],
            [-10, 4],
            [10, 12],
            [-3, 5],
            [3, 5],
          ][i];
          g.defense[i] = spot([x, y]);
        }
      } else if (g.shell === 2) {
        g.defense[5] = spot([-1, 2.5]);
        g.defense[6] = spot([1, 2.5]);
      }
      if (
        g.protection === 3 &&
        (running(g) || concepts[g.play].set === "Empty")
      )
        g.protection = 0;
    }
  }
  for (const p of g.defense) p.heading = Math.PI;
}

// Pre-snap movement costs no game clock. A man defender travels with
// the slot unless a disguise asks him to hold the shell until the snap.
export function toggleMotion(g: Game) {
  if (!g.pro || g.phase !== "ready" || g.huddle || g.kickoff || g.special)
    return;
  g.crossed = !g.crossed;
  g.motionTarget = offenseSpots(g.play, g.flipped, g.crossed)[3][0];
}
export function shiftSlot(g: Game, dt: number) {
  if (g.phase !== "ready" || g.huddle || g.motionTarget == null || dt <= 0)
    return;
  const wr = g.attack[3];
  const destination = g.motionTarget;
  move(wr, destination - wr.x, 0, 12, dt);
  const id = schemes[g.coverage].man[2];
  const cb =
    id != null && g.shell !== 1 && !(g.shell === 2 && (id === 5 || id === 6))
      ? g.defense[id]
      : null;
  if (cb) move(cb, wr.x * 0.95 - cb.x, 0, 12, dt);
  if (Math.abs(wr.x - destination) < 0.001) {
    wr.x = destination;
    wr.vx = wr.heading = 0;
    if (cb) {
      cb.vx = 0;
      cb.heading = Math.PI;
    }
    g.motionTarget = undefined;
  }
}

const chipTime = 1.38;
export function targetBlocked(g: Game, i: number) {
  return !!(
    g.pro &&
    i === 5 &&
    (g.protection === 3 || (g.chipped && g.elapsed < chipTime)) &&
    !g.special
  );
}

function fullPaths(g: Game): Point[][] {
  if (running(g)) return [];
  return targets.map((i) => {
    const path = routePoints(
      g.play,
      g.flipped,
      i,
      g.hot[i - 1],
      g.attack[3].x,
    ).map(([x, y]) => ({ x, y: Math.min(108, g.line + y) }));
    if (g.special) path[0] = { x: g.attack[i].x, y: g.attack[i].y };
    if (i === 5 && familyOf(g.play) === 4 && !g.hot[4])
      path.splice(1, 0, { x: 0, y: g.line - 3.6 });
    return path;
  });
}
function fullRoute(g: Game, i: number, time: number): Point {
  const path = (g.paths ?? fullPaths(g))[i - 1];
  if (!path || targetBlocked(g, i)) return g.attack[i];
  if (g.chipped && i === 5) {
    // Resume the route from the back's pickup point, without teleporting.
    if (time < chipTime) return g.attack[5];
    time -= chipTime;
  }
  let yards = time * (i === 4 ? 7.35 : i === 5 ? 7.65 : 8.35);
  for (let j = 1; j < path.length; j++) {
    const a = path[j - 1],
      b = path[j],
      length = distance(a, b);
    if (length > 0 && yards < length)
      return {
        x: a.x + ((b.x - a.x) * yards) / length,
        y: a.y + ((b.y - a.y) * yards) / length,
      };
    yards -= length;
  }
  return path[path.length - 1];
}

// The passing read estimates leverage from observable positions and velocity.
// A corner moving the wrong way needs time to plant and turn.
function underneath(g: Game, end: Point, duration: number) {
  const qb = g.attack[0];
  const dx = end.x - qb.x,
    dy = end.y - qb.y;
  const length = dx * dx + dy * dy;
  if (length < 25) return false;
  return g.defense.some((p) => {
    const t = ((p.x - qb.x) * dx + (p.y - qb.y) * dy) / length;
    if (t < 0.19 || t > 0.85) return false;
    const lead = Math.min(t * duration, 0.18);
    return (
      Math.hypot(
        p.x + lead * p.vx - qb.x - dx * t,
        p.y + lead * p.vy - qb.y - dy * t,
      ) < 1.05
    );
  });
}

function separation(g: Game, end: Point, duration: number) {
  let room = Infinity;
  for (const p of g.defense) {
    const commit = Math.min(0.18, duration);
    const d = Math.hypot(
      end.x - p.x - p.vx * commit,
      end.y - p.y - p.vy * commit,
    );
    room = Math.min(room, d - Math.max(0, duration - 0.18) * 7.95);
  }
  return room;
}

function fullLane(g: Game, runner: Player) {
  let best = 0,
    score = -Infinity;
  for (const cut of [0, -0.45, 0.45, -1, 1, -1.8, 1.8]) {
    const x = runner.x + cut * 3.2;
    if (Math.abs(x) > 25) continue;
    let room = 12;
    for (const d of g.defense) {
      if (d.y < runner.y - 1) continue;
      room = Math.min(room, Math.hypot(x - d.x, runner.y + 3.5 - d.y));
    }
    const value = room - Math.abs(cut) * 0.95 - Math.abs(x) * 0.035;
    if (value > score) {
      best = cut;
      score = value;
    }
  }
  return best;
}

export function pressure(g: Game) {
  const qb = g.attack[0];
  return Math.min(...g.defense.map((d) => distance(qb, d)));
}
// E arms a short progression. A manual throw always overrides the read.
// Prefer a route past the sticks, then take the checkdown under pressure.
export function toggleRead(g: Game) {
  if (!g.pro || g.offense || !canPass(g)) return;
  g.scanning = !g.scanning;
  g.readsAt = 0;
}
export function scramble(g: Game) {
  if (!g.pro || g.offense || !canPass(g)) return;
  g.scrambled = true;
  g.scanning = false;
}
function quarterback(g: Game, input: Point, dt: number) {
  const qb = g.attack[0];
  const rollout = [24, 28, 61, 65].includes(g.play);
  const depth = g.line - (rollout ? 6 : 5.4);
  const slide = rollout ? g.lane * 7 : 0;
  const threat = g.defense.reduce((a, b) =>
    distance(qb, a) < distance(qb, b) ? a : b,
  );
  const near = distance(qb, threat);
  const hot = near < 2.85;
  if (hot) g.pressured = threat.x < qb.x ? -1 : 1;
  if (!g.offense) {
    if (!input.x && !input.y && g.elapsed < 1.3)
      move(qb, slide - qb.x, depth - qb.y, 4.8, dt);
    else carry(qb, input.x, input.y, g.boost > 1.75 ? 8.7 : 5.7, dt);
    if (!g.scanning) return;
  } else {
    const escape =
      hot && g.elapsed > 0.88 ? Math.sign(qb.x - threat.x || 1) * 3 : 0;
    move(
      qb,
      slide + escape - qb.x,
      depth - qb.y + (hot ? 1 : 0),
      hot ? 5 : 3.7,
      dt,
    );
  }
  // Both quarterbacks work through the same progression. The user's
  // movement keys and manual throws still take priority during an auto read.
  const concept = concepts[g.play];
  // A long drop takes time to set up. A free rusher can beat the
  // progression, especially on play action without extra protection.
  const setTime = g.checked
    ? 0.65
    : familyOf(g.play) === 4
      ? 1.26
      : familyOf(g.play) === 2
        ? 1.08
        : 0.69;
  if (
    g.elapsed < (hot && familyOf(g.play) === 5 ? 0.38 : setTime) ||
    g.elapsed < g.readsAt
  )
    return;
  const timing = levels[g.offense ? (g.level ?? 1) : 1];
  g.readsAt = g.elapsed + timing.read;
  const need = g.down >= 3 || g.conversion ? g.target : g.line + 5;
  let best = 0,
    quality = -Infinity;
  for (const i of eligible(g)) {
    if (targetBlocked(g, i)) continue;
    // Work through the primary, checkdown, then the backside of the play.
    const quick = g.checked && g.hot[i - 1] === 3;
    if (
      i !== concept.primary &&
      i !== 5 &&
      !quick &&
      g.elapsed < timing.progression &&
      !hot
    )
      continue;
    const { end, duration } = projectPass(g, i);
    const room = separation(g, end, duration);
    const gain = end.y - g.line;
    if (
      g.down < 3 &&
      g.elapsed < g.throwAt + 0.45 &&
      !hot &&
      i !== concept.primary &&
      i !== 5 &&
      Math.abs(end.x - qb.x) > 16
    )
      continue;
    const danger =
      (room < 0.5 ? 4 : 0) + (underneath(g, end, duration) ? 3 : 0);
    const weight =
      Math.min(4, room) * 1.5 +
      Math.min(18, gain) * 0.19 +
      (end.y >= need ? 2.5 : 0) +
      (quick ? 3.5 : concept.primary === i ? 1.7 : 0) -
      danger -
      (hot ? duration * 3 : 0);
    if (weight > quality) {
      quality = weight;
      best = i;
    }
  }
  // Throw hot to an uncovered outlet or step through the pocket if all
  // five targets are taken. Wait for deeper breaks when the line holds.
  if (
    best &&
    ((hot && quality > 0.55) ||
      (g.elapsed >= g.throwAt && quality > 1.8) ||
      (g.elapsed >= 1.5 && quality > 10))
  ) {
    const read = projectPass(g, best);
    const high = projectPass(g, best, true);
    const loft =
      underneath(g, read.end, read.duration) &&
      separation(g, high.end, high.duration) > 0.75;
    if (!g.offense) g.autoThrow = true;
    throwPass(g, best, loft);
    if (g.offense && !input.x && !input.y && !g.dive)
      g.selected = closestDefender(g);
  } else if (
    g.offense &&
    (g.elapsed > 3.65 ||
      (near < 2.25 && g.elapsed > 1.15 && threat.y < qb.y + 1))
  )
    g.scrambled = true;
}

// A zone run can bend one gap back or bounce outside. Choose once
// at the handoff so the runner commits to the cut instead of zigzagging.
function readGap(g: Game) {
  const gap = concepts[g.play].gap * g.lane;
  if (!zoneRun(g.play)) return gap;
  let value = -Infinity,
    best = gap;
  for (const delta of [0, -3.35, 3.35]) {
    const x = gap + g.lane * delta;
    let score = delta === 0 ? 0.8 : 0;
    for (const [j, p] of g.defense.entries()) {
      const d = Math.hypot(
        x - p.x - p.vx * 0.22,
        g.line + 1 - p.y - p.vy * 0.22,
      );
      const engaged = g.contact[j] > 0.08;
      score -= Math.max(0, 4.2 - d) * (engaged ? 0.33 : 1);
    }
    if (score > value) {
      value = score;
      best = x;
    }
  }
  return best;
}

function fullBackfield(g: Game, input: Point, dt: number) {
  const qb = g.attack[0];
  const concept = concepts[g.play];
  const run = running(g);
  if (jetExchange(g)) {
    const back = g.attack[5];
    const delay = drawRun(g.play) ? 0.57 : counterRun(g.play) ? 0.18 : 0;
    const mesh = g.line - 4;
    move(qb, 0, mesh - qb.y, 5.6, dt);
    if (g.elapsed < delay)
      move(back, counterRun(g.play) ? -2 * g.lane - back.x : 0, 0, 5, dt);
    else move(back, qb.x - back.x, mesh - back.y, 7.8, dt);
    if (distance(back, qb) < 0.75) {
      g.runner = 5;
      g.runGap = readGap(g);
      // Carry the exchange through the mesh point, then clear the back.
      move(qb, 0, 0, 0, dt);
    }
    return;
  }
  if (canPass(g)) return quarterback(g, input, dt);
  if (
    run &&
    drawRun(g.play) &&
    !g.runner &&
    g.elapsed < 0.48 &&
    !(input.x || input.y)
  ) {
    move(qb, 0, g.line - 5.3 - qb.y, 3, dt);
    return;
  }
  const p = g.attack[g.runner];
  if (!g.offense && (input.x || input.y)) {
    carry(p, input.x, input.y, g.boost > 1.75 ? 11 : 8.65, dt);
    return;
  }
  const design = run && p.y < g.line + 1.25;
  // On a stretch play read the shoulder of the end as the back approaches
  // the tackle. Plant once and cut upfield if the edge stays outside.
  if (
    design &&
    wideRun(g.play) &&
    (g.runGap == null || Math.abs(g.runGap) > 7) &&
    p.x * g.lane > 3.15
  ) {
    const end = g.defense[g.lane > 0 ? 10 : 7];
    if (end.x * g.lane > 6.25 && end.y > p.y && end.y < g.line + 2) {
      // On a keeper, stay tight behind the leading halfback.
      const cut = Math.abs(end.x) - (g.runner ? 2.5 : 1.8);
      g.runGap = g.lane * Math.min(6, cut);
    }
  }
  const lane = design
    ? clamp(
        ((g.runGap ?? concept.gap * g.lane) - p.x) /
          Math.max(1.6, g.line + 1.5 - p.y),
        2.2,
      )
    : fullLane(g, p);
  carry(
    p,
    lane,
    1,
    !g.offense && g.boost > 1.75 ? 11 : g.runner ? 8.12 : 7.75,
    dt,
  );
}

// One blocker can engage one defender at a time. A fixed contact budget
// lets an edge eventually win. Sliding shifts the pocket and adding the
// back can pick up a sixth rusher at the cost of a checkdown.
function pocketBlocks(g: Game, dt: number) {
  const max = targetBlocked(g, 5);
  const qb = g.attack[0];
  const dir = g.protection === 1 ? -1 : g.protection === 2 ? 1 : 0;
  const engaged = new Set<number>();
  const ids = g.special
    ? [...lineIds, 3, 4, 5]
    : max
      ? [...lineIds, 5]
      : lineIds;
  // Scan the front left-to-right. Reserve the nearest blocker before
  // moving so two linemen never abandon a gap to chase the same tackle.
  if (!g.pickups || (g.elapsed > 0.16 && g.elapsed - dt <= 0.16)) {
    const available = [...ids];
    const priority = g.defense
      .map((p, j) => ({ p, j }))
      .filter(
        ({ p }) =>
          (p.y <= g.line + 1.75 && Math.abs(p.x) < 8) ||
          (p.vy < -1.75 &&
            p.y <= g.line + 2.5 &&
            Math.abs(p.x) < 10 &&
            (Math.abs(p.x) < 6 || p.x * p.vx < 0)),
      );
    priority.sort((a, b) => a.p.y - b.p.y - dir * (a.p.x - b.p.x) * 0.14);
    g.pickups = Array(11).fill(-1);
    for (const { p, j } of priority) {
      if (!available.length) break;
      const cost = (i: number) =>
        Math.abs(
          (i === 5
            ? qb.x
            : i < 5
              ? g.attack[i].x
              : (i - 8) * 2.15 + dir * 1.25) - p.x,
        ) + (i === 5 ? 2 : 0);
      const closest = available.reduce((a, b) => (cost(a) < cost(b) ? a : b));
      available.splice(available.indexOf(closest), 1);
      g.pickups[closest] = j;
    }
  }
  // Free blockers keep their eyes up. A linebacker who walks down late,
  // or a slot defender replacing a dropping end, can arrive after the
  // initial pickup. Only trade an assignment when the rusher drops out.
  if (
    g.elapsed > 0.2 &&
    Math.floor(g.elapsed * 10) > Math.floor((g.elapsed - dt) * 10)
  ) {
    const free = ids.filter((i) => {
      const d = g.defense[g.pickups[i]];
      if (!d) return true;
      const dropping = d.vy > 0 && d.y > g.line + 1.8;
      const wide =
        Math.abs(d.x - qb.x) > 6 && d.x * d.vx >= 0 && d.y > g.line + 0.8;
      return dropping || wide;
    });
    if (free.length)
      for (const [j, d] of g.defense.entries()) {
        if (
          d.y > g.line + 3.8 ||
          d.vy > -2.5 ||
          Math.abs(d.x - qb.x) > 9 ||
          ids.some((i) => g.pickups[i] === j)
        )
          continue;
        if (Math.abs(d.x - qb.x) > 6 && d.x * d.vx >= 0) continue;
        const id = free.reduce((a, b) =>
          distance(g.attack[a], d) < distance(g.attack[b], d) ? a : b,
        );
        g.pickups[id] = j;
        free.splice(free.indexOf(id), 1);
        if (!free.length) break;
      }
  }
  for (const i of ids) {
    const b = g.attack[i];
    const j = g.pickups[i];
    const d = g.defense[j];
    const screen =
      g.elapsed > 0.55 && screenBlock(g.play, i, g.lane, g.crossed);
    const lane = i === 5 ? qb.x : i < 5 ? b.x : (i - 8) * 2.15 + dir * 1.25;
    const deep = g.line - (i === 5 ? 3.1 : 0.9 + Math.abs(lane) * 0.15);
    const limit =
      1.96 +
      (!g.offense ? (g.level === 0 ? 0.52 : g.level === 2 ? -0.11 : 0) : 0) +
      0.13 * (j % 4) +
      (dir && d && Math.sign(d.x) === dir ? 0.45 : 0);
    if (!d || screen || g.contact[j] >= limit || d.y > g.line + 4) {
      const lead = g.attack[concepts[g.play].primary];
      move(
        b,
        (screen ? clamp(lead.x + (i - 8) * 2 + screen, 25) : lane) - b.x,
        (screen ? g.line + 3 : deep) - b.y,
        6.7,
        dt,
      );
      continue;
    }
    const inside = Math.sign(qb.x - d.x);
    const aim = d.x + inside * 0.43;
    move(b, aim - b.x, Math.min(deep, d.y - 0.78) - b.y, 6.4, dt);
    if (distance(d, b) < 1.8 && d.y > b.y - 1) {
      engaged.add(j);
      g.contact[j] +=
        dt * (g.offense && g.selected === j && g.rushMove > 0 ? 4.6 : 1);
    }
  }
  return engaged;
}

// Against a packed front, zone blockers work from the play side in.
// Leave the far edge for the runner to outrun. Without a count the center
// and guards can all chase one tackle and let both linebackers through.
function zoneCount(g: Game) {
  const count = Array(11).fill(-1);
  if (!zoneRun(g.play) || g.special) return count;
  const side = g.protection === 1 ? -1 : g.protection === 2 ? 1 : g.lane;
  const threats = g.defense
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => Math.abs(p.x) < 9 && p.y <= g.line + 3.5)
    .sort((a, b) => side * (b.p.x - a.p.x));
  if (threats.length >= 5) {
    for (let i = 0; i < 5; i++) count[8 + (2 - i) * side] = threats[i].i;
  }
  return count;
}

function settingEdge(g: Game, i: number) {
  return (
    (i === 7 || i === 10) &&
    (g.front === 2 || schemes[g.coverage].behavior === "contain")
  );
}

function protect(g: Game, dt: number) {
  if (canPass(g) || g.pass) return pocketBlocks(g, dt);
  const occupied = new Set<number>();

  const dir = g.protection === 1 ? -1 : g.protection === 2 ? 1 : 0;

  const runner = g.attack[g.runner];
  const run = running(g);
  if (run && !g.pickups) g.pickups = zoneCount(g);
  const ids = [...lineIds];
  if (
    run &&
    concepts[g.play].primary === 0 &&
    concepts[g.play].set !== "Empty" &&
    !g.special
  )
    ids.push(5);
  for (const i of targets)
    if (i !== g.runner && !(jetExchange(g) && i === 5) && !ids.includes(i))
      ids.push(i);
  for (const i of ids) {
    const b = g.attack[i];
    const pulls = run && pullLandmark(g.play, i, g.lane);
    const lead = !run || runner.y > g.line + 2 || i < 6 || pulls;
    if (pulls && g.elapsed < (Math.abs(i - 8) === 2 ? 1.05 : 0.88)) {
      const x = g.elapsed < 0.16 ? b.x : pulls[0];
      move(b, x - b.x, g.line + pulls[1] - b.y, 7.8, dt);
      continue;
    }
    const slot = (i - 8) * 2.15;
    const shift = wideRun(g.play)
      ? g.lane * 2.7
      : zoneRun(g.play)
        ? Math.sign(concepts[g.play].gap) * g.lane * 1.2
        : 0;
    const landmark = i === 5 ? g.attack[0].x : slot + dir * 1.25 + shift;
    const assignment = run && g.elapsed < 1.05 ? g.pickups[i] : -1;
    let closest = -1,
      cost = Infinity;
    for (const [j, d] of g.defense.entries()) {
      // A contain end has the outside arm free. Once the back commits
      // outside he can disengage, at the cost of leaving the inside gap.
      const force =
        run && settingEdge(g, j) && (j === 7 ? -runner.x : runner.x) > 4;
      if (
        occupied.has(j) ||
        g.evaded === j ||
        g.contact[j] >=
          (force
            ? g.runner
              ? 1.06
              : 0.86
            : run
              ? 1.75 + 0.14 * (j % 4)
              : 0.52)
      )
        continue;

      if (lead && d.y < runner.y - 1.4) continue;
      const score =
        distance(b, d) +
        (assignment === j && d.y < g.line + 4 ? -6 : 0) +
        (run && !lead && j < 7 ? 3 : 0) +
        (lead ? distance(d, runner) * 0.48 : Math.abs(d.x - landmark) * 0.65);
      if (score < cost) {
        cost = score;
        closest = j;
      }
    }
    const d = g.defense[closest];
    const align = lead ? runner.x + clamp(b.x - runner.x, 6) : landmark;
    const across = d && (lead || distance(b, d) < (i === 5 ? 7.5 : 4.5));
    const aim = across ? d.x : align;
    const depth = lead ? runner.y + 5 : g.line + 2.8;
    const y = across ? Math.min(depth, d.y - 0.75) : depth;
    move(b, aim - b.x, y - b.y, lead ? 7.15 : 6.1, dt);
    if (!d || !across) continue;
    occupied.add(closest);
    if (distance(d, b) < 1.72 && d.y > b.y - 1.1) {
      g.contact[closest] +=
        dt * (g.offense && g.selected === closest && g.rushMove > 0 ? 3.8 : 1);
    } else occupied.delete(closest);
  }
  return occupied;
}

export function shed(g: Game) {
  if (!g.pro || g.phase !== "live" || !g.offense || g.boost || !canPass(g))
    return;
  g.rushMove = 0.38;
  g.boost = 1.6;
}

function coverTarget(g: Game, i: number, p: Player): Point {
  const call = schemes[g.coverage];
  const qb = g.attack[0];
  if (call.rush.includes(i)) {
    const edge = i === 7 ? -1 : i === 10 ? 1 : 0;
    if (call.behavior === "twist" && g.elapsed < 0.68 && (i === 5 || i === 6))
      return { x: i === 5 ? 2 : -2, y: g.line - 0.3 };
    if (
      edge &&
      (call.behavior === "contain" || g.front === 2) &&
      p.y > qb.y + 0.8
    )
      return { x: edge * 6, y: qb.y };
    if (g.front === 1 && g.elapsed < 0.6)
      return { x: p.x * 0.5, y: g.line - 1 };
    return qb;
  }
  const man = call.man.indexOf(i) + 1;
  if (man) {
    if (man === 5 && running(g)) return { x: p.x, y: g.line + 3.5 };
    const mark = g.attack[man];
    // Maintain outside leverage in man. A corner needs a plant step to
    // change direction on a crossing route or double move.
    const leverage = (call.behavior === "inside" ? -1 : 1) * Math.sign(mark.x);
    const press = g.cushion === 1 || call.behavior === "press";
    const delay =
      (press ? 0.055 : 0.1) +
      (g.offense ? 0 : g.level === 0 ? 0.08 : g.level === 2 ? -0.024 : 0);
    // Turn and run with a vertical release. Keep the cushion until the
    // receiver breaks, forcing a comeback or a throw away from leverage.
    if (mark.vy > 6 && mark.y >= g.line && man !== 5) {
      const cushion = g.cushion === 2 ? 2.25 : press ? 0.1 : 1.16;
      return {
        x: mark.x - mark.vx * delay + leverage * 0.45,
        y: mark.y + cushion,
      };
    }
    return {
      x: mark.x - mark.vx * delay + leverage * 0.68,
      y: mark.y - mark.vy * delay + (g.cushion === 2 ? 1.65 : 0.36),
    };
  }
  const [, x, y] = call.zones.find(([id]) => id === i)!;
  if (call.behavior === "spy" && i === 6)
    return { x: qb.x, y: Math.max(g.line + 1, qb.y + 4) };
  if (
    (call.behavior === "bracketZ" && i === 0) ||
    (call.behavior === "cone" && i === 6)
  ) {
    const help = g.attack[i === 0 ? 2 : 3];
    return { x: help.x + help.vx * 0.14, y: help.y + 2.4 };
  }
  if (call.behavior === "double" && i === 0)
    return { x: g.attack[1].x, y: g.attack[1].y + 3 };
  const depth =
    call.behavior === "sticks"
      ? Math.max(3, g.target - g.line) + (y > 11 ? 3 : -0.75)
      : y;
  const zone = { x, y: Math.min(105, g.line + depth) };
  // A deep zone has to carry a vertical release beyond its landmark.
  // Read the receivers' momentum rather than knowing their route tree.
  if (y >= 12) {
    let nearest = call.zones.filter(([, , d]) => d >= 12).length >= 3 ? 9 : 12;
    let threat: Player | undefined;
    for (const n of eligible(g)) {
      const m = g.attack[n];
      if (m.y < g.line + 5 || m.vy < 3.5 || g.matched.includes(n)) continue;
      const offset =
        Math.abs(m.x + m.vx * 0.38 - x) - Math.max(0, m.y - g.line - 10) * 0.17;
      if (offset < nearest) {
        nearest = offset;
        threat = m;
      }
    }
    if (threat) {
      zone.x = threat.x + threat.vx * 0.14;
      zone.y = Math.max(zone.y, threat.y + 2.4);
      return zone;
    }
  }
  let best = call.behavior === "match" ? 9 : 7;
  let lock = g.matched[i];
  if (!lock)
    for (const n of eligible(g)) {
      const m = g.attack[n];
      const d = distance(m, zone);
      if (d < best && !g.matched.includes(n)) {
        best = d;
        lock = n;
      }
    }
  if (lock) {
    const m = g.attack[lock];
    if (call.behavior === "match" && m.y > g.line + 5) g.matched[i] = lock;
    const pull =
      call.behavior === "match" || call.behavior === "rob" ? 0.96 : 0.68;
    zone.x += (m.x - zone.x) * pull;
    zone.y = Math.max(
      zone.y + (m.y - zone.y) * pull,
      m.y + (depth > 10 ? 1.9 : 0.35),
    );
  }
  return zone;
}

function fullDefense(g: Game, input: Point, dt: number, blocked: Set<number>) {
  const runner = g.attack[g.runner];
  const pocket = canPass(g);
  const fake = familyOf(g.play) === 4 && !g.pass && g.elapsed < 0.66;
  for (const [i, p] of g.defense.entries()) {
    if (i === g.evaded) continue;
    const user = g.offense && i === g.selected;
    const manual = user && (input.x || input.y);
    const engaged = blocked.has(i);
    const dive = user && g.dive > 0;
    let aim: Point;
    if (manual) aim = { x: p.x + input.x, y: p.y + input.y };
    else if (g.pass) {
      const react =
        (i >= 7 ? 0.14 : i >= 5 ? 0.02 : 0) +
        levels[g.offense ? 1 : (g.level ?? 1)].reaction;
      aim =
        g.pass.elapsed < react
          ? { x: p.x + p.vx * 0.1, y: p.y + p.vy * 0.1 }
          : g.pass.end;
    } else if (
      (pocket ||
        (running(g) &&
          g.elapsed <
            (drawRun(g.play) ? 1.22 : counterRun(g.play) ? 1.05 : 0.78) &&
          !schemes[g.coverage].rush.includes(i))) &&
      !(fake && (i === 5 || i === 6))
    )
      aim = coverTarget(g, i, p);
    else {
      const diff = distance(p, runner);
      const read = !g.offense && g.level === 2;
      const lead = Math.min(
        read ? 0.98 : 0.72,
        Math.max(0, (diff - 1) / (read ? 9.2 : 11)),
      );
      const contain =
        settingEdge(g, i) &&
        runner.y < g.line &&
        (i === 7 ? -runner.x : runner.x) < 5;
      // The last safety pursues upfield, while the outside corner
      // keeps leverage to turn a cut back toward the linebackers.
      const safety = (i === 0 || i === 4) && diff > 5 && p.y > runner.y + 3;
      const edge =
        (i === 1 || i === 2) &&
        diff > 4 &&
        Math.sign(p.x) === Math.sign(runner.x);
      const outside = edge
        ? Math.sign(p.x) * Math.min(1.5, (diff - 4) * 0.28)
        : 0;
      aim = {
        x: contain ? (i === 7 ? -7 : 7) : runner.x + runner.vx * lead + outside,
        y: runner.y + runner.vy * lead + (safety ? 1.35 : 0),
      };
    }
    if (engaged && !pocket && !g.pass && running(g) && runner.y < g.line + 3) {
      const gap = g.runGap ?? concepts[g.play].gap * g.lane;
      aim = settingEdge(g, i)
        ? { x: i === 7 ? -8 : 8, y: g.line + 0.3 }
        : { x: p.x + Math.sign(p.x - gap), y: p.y + 0.6 };
    }
    const speed = engaged
      ? pocket
        ? 1.04
        : 1.45
      : dive
        ? 13
        : manual
          ? 9.1
          : i >= 7
            ? 7.2
            : !pocket && !g.pass
              ? running(g)
                ? 8.52
                : 9.5
              : i >= 5
                ? 7.55
                : 8.06;
    move(p, aim.x - p.x, aim.y - p.y, speed, dt);
    p.x = clamp(p.x, 26.6);
    p.y = Math.max(-10, Math.min(109, p.y));
    if (!g.pass && !engaged && distance(p, runner) < (dive ? 1.9 : 1.04)) {
      if (g.spin > 0 && g.evaded === -1) {
        g.evaded = i;
        continue;
      }
      return whistle(
        g,
        runner.y <= 0 ? "Safety" : pocket ? "Sack" : "Tackle",
        i,
      );
    }
  }
}

// Picks are live. Rotate the old receiving team into pursuit and put the
// interceptor in the return slot. Record the pass once, before the swap.
function interception(g: Game, index: number) {
  const db = g.defense[index];
  if (db.y >= 100) return whistle(g, "Interception");
  if (!g.special && !g.conversion) recordSnap(g, "Interception", 0);
  [g.defense[0], g.defense[index]] = [db, g.defense[0]];
  g.landing = Math.max(1, Math.round(100 - db.y));
  changeSides(g, g.landing);
  reverseField(g, 100);
  g.pickReturn = true;
  g.kickoff = "return";
  g.pass = null;
  g.special = false;
  g.runner = g.throwingTo = g.boost = g.dive = g.lane = g.spin = 0;
  g.evaded = -1;
  g.elapsed = kickTime;
  g.selected = closestDefender(g);
  if (g.attack[0].y >= 100) return whistle(g, "Touchdown");
}

function fullSnap(g: Game, input: Point, dt: number) {
  g.rushMove = Math.max(0, g.rushMove - dt);
  if (canPass(g) || g.pass) {
    for (const i of eligible(g)) {
      if (targetBlocked(g, i)) {
        if (g.chipped) g.paths[4][0] = { x: g.attack[5].x, y: g.attack[5].y };
        continue;
      }
      const p = g.attack[i],
        dest = route(g, i, g.elapsed);
      move(p, dest.x - p.x, dest.y - p.y, 8.5, dt);
    }
  }
  if (!g.pass) fullBackfield(g, input, dt);
  const runner = g.attack[g.runner];
  if (!g.pass) {
    if (runner.y >= 100) return whistle(g, "Touchdown");
    if (runner.y <= -10) return whistle(g, "Safety");
    if (Math.abs(runner.x) >= widthOf(g))
      return whistle(g, runner.y <= 0 ? "Safety" : "Out of bounds");
    if (!g.runner && runner.y >= g.line) g.scrambled = true;
  }
  const blocks = protect(g, dt);
  fullDefense(g, input, dt, blocks);
  if (g.phase !== "live") return;
  if (g.pass) {
    const pass = g.pass;
    pass.elapsed += dt;
    const flight = pass.elapsed / pass.duration;
    // Flat passes can be knocked down in the throwing lane. A lob clears
    // underneath coverage but leaves the deep defender more time to close.
    if (!pass.loft && flight > 0.19 && flight < 0.81 && pass.duration > 0.43) {
      const ball = ballPosition(g);
      const tip = g.defense.findIndex(
        (p, i) =>
          !blocks.has(i) &&
          distance(p, ball) < (swatActive(g) && g.selected === i ? 1.6 : 0.74),
      );
      if (tip >= 0) return whistle(g, "Pass deflected");
    }
    if (pass.duration - pass.elapsed > 0.15) {
      const there = g.defense.findIndex((p) => distance(p, pass.end) < 0.65);
      if (there !== -1) pass.inPosition = there;
    }
    if (pass.elapsed >= pass.duration) {
      const nearest = Math.min(...g.defense.map((d) => distance(d, pass.end)));
      if (swatActive(g) && distance(g.defense[g.selected], pass.end) < 2)
        return whistle(g, "Pass deflected");
      if (
        pass.inPosition != null &&
        distance(g.defense[pass.inPosition], pass.end) < 0.65
      )
        return interception(g, pass.inPosition);
      if (nearest < 1.03 || distance(g.attack[pass.receiver], pass.end) > 1.4)
        return whistle(g, "Incomplete");
      g.runner = pass.receiver;
      g.pass = null;
      if (g.attack[g.runner].y >= 100) return whistle(g, "Touchdown");
    }
  }
  if (g.elapsed >= 18 && !g.pass)
    whistle(g, runner.y <= 0 ? "Safety" : "Whistle");
}
