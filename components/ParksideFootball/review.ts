import type { Game } from "./game";
import { books as parkBooks } from "./playbook.mjs";
import {
  featuredCounter,
  proBooks,
  defense as schemes,
  familyOf,
  offense,
  proRun,
  wideRun,
  routePoints,
  positions,
} from "./proBook.mjs";

type Side = 0 | 1;
type Outcome = "run" | "catch" | "miss" | "pick" | "sack";
export interface Rep {
  side: Side;
  quarter: number;
  down: number;
  need: number;
  line: number;
  attack: number;
  defense: number;
  yards: number;
  result: Outcome;
  td: boolean;
  assisted?: boolean;
  checked?: boolean;
}
export interface GameLog {
  reps: Rep[];
  points: [number[], number[]];
  partial?: boolean;
}

const converted = (r: Rep) => r.td || r.yards >= r.need;
const win = (r: Rep) =>
  r.side
    ? r.result === "pick" ||
      r.result === "sack" ||
      (!converted(r) && (r.down >= 3 || r.yards <= 2))
    : converted(r) || (r.down < 3 && r.yards >= 5);
const own = (r: Rep) => (r.side ? r.defense : r.attack);
const rival = (r: Rep) => (r.side ? r.attack : r.defense);
const total = (rows: Rep[]) => rows.reduce((n, r) => n + r.yards, 0);
export function average(rows: Rep[]) {
  return rows.length ? (total(rows) / rows.length).toFixed(1) : "—";
}
export function conversions(rows: Rep[], down: number) {
  const subset = rows.filter((r) => r.down === down);
  return subset.length
    ? subset.filter(converted).length + "/" + subset.length
    : "—";
}
export const outcome = (r: Rep) =>
  r.result === "pick"
    ? "Interception"
    : r.result === "miss"
      ? "Incomplete"
      : (r.td ? "TD · " : r.result === "sack" ? "Sack · " : "") +
        (r.yards > 0 ? "+" : "") +
        r.yards +
        " yd";

function grouped(rows: Rep[], key: (r: Rep) => number) {
  const groups = new Map<number, Rep[]>();
  for (const r of rows) {
    const id = key(r);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(r);
  }
  return [...groups.values()];
}

// A takeaway and a failed fourth down matter more than a short gain
// on first down. Score only recorded events, never the opponent's next call.
function cost(r: Rep) {
  const value =
    r.result === "pick"
      ? -16
      : r.td
        ? 18
        : r.down === 4
          ? converted(r)
            ? 9
            : -12
          : r.down === 3
            ? converted(r)
              ? 7
              : -6
            : r.result === "sack"
              ? -7
              : converted(r)
                ? Math.max(6, Math.min(14, r.yards))
                : Math.min(6, r.yards - 3);
  return r.side ? value : -value;
}

export function counterFor(game: Game, example: Rep) {
  const side = example.side;
  const books = game.pro ? proBooks : parkBooks;
  const against = rival(example);
  const trouble = game.log.reps.filter(
    (r) => r.side === side && rival(r) === against,
  );
  const alternatives = books[side].flatMap((entry, id) =>
    (entry[3] as number[]).includes(against) ? [id] : [],
  );
  const grade = (id: number) => {
    const previous = trouble.filter((r) => own(r) === id);
    // Prefer a counter that already worked. If the matchup was lost,
    // prioritize a different call with an appropriate depth or front.
    let score =
      previous.reduce((s, r) => s + (win(r) ? 3 : -2), 0) /
      Math.max(1, previous.length);
    if (own(example) === id && cost(example) > 0) score -= 4;
    if (game.pro && featuredCounter(side, against) === id) score += 1.1;
    if (game.pro) {
      if (!side) {
        if (schemes[against].rush.length >= 5 && [0, 5].includes(familyOf(id)))
          score += 1;
        if (example.need > 10 || (example.down >= 3 && example.need >= 6)) {
          if (proRun(id)) score -= 6;
          else {
            const reach = Math.max(
              ...routePoints(id, false, offense[id].primary).map((p) => p[1]),
            );
            score +=
              reach >= example.need
                ? reach >= example.need + 3
                  ? 4.5
                  : 4
                : reach < example.need * 0.6
                  ? -2
                  : 0;
          }
        }
        if (example.need <= 3 && familyOf(id) === 2) score -= 4;
      } else if (
        example.yards >= 15 &&
        schemes[id].zones.filter(([, , d]) => d >= 12).length >= 2
      )
        score++;
    }
    if (!game.pro && !side && example.need > 10 && books[0][id][1] === "Deep")
      score += 4;
    return score;
  };
  const answer = alternatives.sort((a, b) => grade(b) - grade(a))[0];

  const situation =
    example.line >= (game.pro ? 90 : 50)
      ? example.need === 1
        ? 4
        : 3
      : example.down >= 3
        ? example.need <= 3
          ? 1
          : 2
        : 0;
  return {
    answer,
    drill: {
      side,
      situation,
      opposingCall: against,
      spot: { line: example.line, down: example.down, toGo: example.need },
    },
  };
}

export function coachingRead(game: Game, rep: Rep, id: number) {
  if (!game.pro) return String(parkBooks[rep.side][id][2]) + ".";
  if (rep.side) {
    const attack = offense[rep.attack];
    if (wideRun(rep.attack))
      return "Set a wide front with V. Keep the runner inside your end.";
    if (proRun(rep.attack))
      return "Pinch the line with V and fill the first open gap.";
    const help = schemes[id];
    if (help.behavior === "spy" || help.behavior === "contain")
      return "Keep the QB boxed in. Let your backers handle the crossing routes.";
    if (help.rush.length > 4)
      return (
        "Show two deep with H, then rush. Watch for a quick throw to #" +
        attack.primary +
        "."
      );
    return (
      help.description +
      ". Watch #" +
      attack.primary +
      " on the " +
      attack.routes[attack.primary - 1].toLowerCase() +
      "."
    );
  }
  const next = offense[id];
  if (proRun(id))
    return (
      next.description +
      ". " +
      (wideRun(id)
        ? "Cut inside if the end stays wide."
        : "Let the blocks form before you sprint.")
    );
  const target = next.primary;
  return (
    next.description +
    ". Read #" +
    target +
    " (" +
    positions[0][target] +
    ") on the " +
    next.routes[target - 1].toLowerCase() +
    "."
  );
}
export function reviewSide(game: Game, side: Side) {
  const rows = game.log.reps.filter((r) => r.side === side);
  if (!rows.length) return null;
  const groupCost = (group: Rep[]) =>
    group.reduce((n, r) => n + Math.max(0, cost(r)), 0);
  const byOpponent = grouped(rows, rival).sort(
    (a, b) => groupCost(b) - groupCost(a) || b.length - a.length,
  );
  const trouble = byOpponent[0];
  const example = [...trouble].sort((a, b) => cost(b) - cost(a))[0];
  const against = rival(example);
  const { answer, drill } = counterFor(game, example);
  const best = grouped(rows, own)
    .filter((group) => group.some(win))
    .sort(
      (a, b) =>
        b.filter(win).length - a.filter(win).length ||
        a.reduce((n, r) => n + cost(r), 0) - b.reduce((n, r) => n + cost(r), 0),
    )[0];
  const pressure = rows.filter((r) =>
    game.pro
      ? schemes[r.defense].rush.length > 4
      : parkBooks[1][r.defense][1] === "Pressure",
  );
  const sacks = pressure.filter((r) => r.result === "sack").length;
  const big = pressure.filter((r) => r.yards >= 10).length;
  const checks = pressure.filter((r) => r.checked).length;
  let lesson = "";
  if (side && big >= 2 && big * 3 >= pressure.length)
    lesson = game.pro
      ? "Use H to show a blitz, then drop into coverage to close the quick passing lanes."
      : "Mix in zone coverage to take away the quick throw.";
  else if (!side && sacks >= 2 && sacks * 4 >= pressure.length)
    lesson =
      "Pick a short outlet before the snap and throw there if the rush gets through.";
  else if (side && checks >= 2 && game.pro)
    lesson =
      "The QB adjusted to pressure. Try a bluff with H to draw the same quick throw.";
  const scores = trouble.filter(converted).length;
  const text = side
    ? "They gained " +
      total(trouble) +
      " yards on " +
      trouble.length +
      " " +
      (trouble.length === 1 ? "snap" : "snaps") +
      " with " +
      scores +
      " " +
      (scores === 1 ? "conversion" : "conversions") +
      "."
    : "You averaged " +
      average(trouble) +
      " yards on " +
      trouble.length +
      " " +
      (trouble.length === 1 ? "snap" : "snaps") +
      ".";

  return {
    rows,
    best,
    trouble,
    against,
    answer,
    example,
    pressure,
    sacks,
    big,
    checks,
    lesson,
    text,
    drill,
    costly: cost(example) > 0,
  };
}

export function scoringStory(g: Game, opponent: string) {
  if (g.log.partial)
    return "The play breakdown starts from your saved down. The scoreboard includes the full game.";
  const [a, b] = g.log.points;
  const atHalf = a[0] + a[1] - b[0] - b[1],
    last = a[3] - b[3],
    margin = g.score[0] - g.score[1];
  const before = margin - last;
  if (before < 0 && margin > 0)
    return (
      "You erased a " +
      -before +
      "-point deficit in the fourth, outscoring the " +
      opponent +
      " " +
      a[3] +
      "–" +
      b[3] +
      "."
    );
  if (before > 0 && margin < 0)
    return (
      "You led by " +
      before +
      " after three quarters. The " +
      opponent +
      " won the fourth " +
      b[3] +
      "–" +
      a[3] +
      "."
    );
  if (!margin)
    return before
      ? "The " +
          (before > 0 ? opponent : "Comets") +
          " erased a " +
          Math.abs(before) +
          "-point deficit in the fourth to tie it."
      : "The teams were level after three quarters and finished tied.";
  const half =
    atHalf === 0
      ? "It was tied at halftime."
      : "You " +
        (atHalf > 0 ? "led" : "trailed") +
        " by " +
        Math.abs(atHalf) +
        " at halftime.";
  const us = a[2] + a[3],
    them = b[2] + b[3];
  return (
    half +
    " " +
    (us === them
      ? "Both teams scored " + us + " after the break."
      : us > them
        ? "You outscored the " +
          opponent +
          " " +
          us +
          "–" +
          them +
          " in the second half."
        : "The " +
          opponent +
          " outscored you " +
          them +
          "–" +
          us +
          " after the break.")
  );
}
