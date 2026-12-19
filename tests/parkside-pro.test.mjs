import { LastDown } from "../components/ParksideFootball/film.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  throwWindow,
  levels,
  scramble,
  drills,
  practice,
  adjust,
  crowdedFront,
  ballPosition,
  canPass,
  choose,
  cycleRoute,
  eligible,
  fieldGoal,
  formation,
  kickExtraPoint,
  kickBook,
  lengthOf,
  lockKick,
  newMatch,
  nextDown,
  receiverOpen,
  restoreDown,
  running,
  saveDown,
  shed,
  signalFairCatch,
  snap,
  shiftSlot,
  toggleMotion,
  toggleRead,
  switchPlayer,
  targetBlocked,
  throwPass,
  tick,
  widthOf,
  callWeights,
  recommendations,
  counterPlan,
  route,
  teams,
} from "../components/ParksideFootball/game.ts";
import {
  duty,
  blockPath,
  screenBlock,
  pullLandmark,
  proHot,
  audibles,
  defense,
  offense,
  proGroups,
  setGroups,
  targets,
  proBooks,
} from "../components/ParksideFootball/proBook.mjs";

const idle = { x: 0, y: 0 };
function scrimmage(play = 0, coverage = 0, side = 0, line = 40) {
  const g = newMatch(0, 75, true);
  Object.assign(g, {
    line,
    target: Math.min(100, line + 10),
    play,
    coverage,
    offense: side,
    kickoff: null,
  });
  formation(g);
  return g;
}
function advance(g, seconds, input = idle) {
  for (let i = 0; i < Math.round(seconds * 60) && g.phase === "live"; i++)
    tick(g, input, 1 / 60);
}
function checkPlayers(g) {
  for (const unit of [g.attack, g.defense]) {
    assert.equal(unit.length, 11);
    for (const p of unit)
      assert.ok(Number.isFinite(p.x + p.y + p.vx + p.vy + p.heading));
  }
}

test("Motion reveals man coverage unless the defense hides it, without burning clock", () => {
  for (const [coverage, shell, follows] of [
    [0, 0, true],
    [0, 1, false],
    [7, 0, false],
  ]) {
    const g = scrimmage(0, coverage);
    g.shell = shell;
    formation(g);
    const corner = g.defense[3].x;
    const start = g.attack[3].x;
    toggleMotion(g);
    shiftSlot(g, 0.4);
    assert.ok(g.attack[3].x > start);
    assert.equal(g.defense[3].x !== corner, follows);
    assert.equal(g.clock, 75);
    const split = g.attack[3].x;
    snap(g);
    assert.equal(g.motionTarget, undefined);
    assert.equal(g.paths[2][0].x, split);
    advance(g, 0.15);
    throwPass(g, 3);
    assert.equal(g.pass.receiver, 3);
    advance(g, 20);
    assert.equal(g.phase, "dead");
    checkPlayers(g);
  }
});

test("Every Pro formation allows the slot to cross and return on either side", () => {
  for (const play of offense.keys())
    for (const flipped of [true, false]) {
      const g = scrimmage(play);
      g.flipped = flipped;
      formation(g);
      const start = g.attack[3].x;
      toggleMotion(g);
      shiftSlot(g, 5);
      assert.equal(g.motionTarget, undefined);
      assert.equal(Math.sign(g.attack[3].x), -Math.sign(start));
      for (const n of [1, 2, 4, 5])
        assert.ok(Math.abs(g.attack[3].x - g.attack[n].x) >= 2);
      toggleMotion(g);
      shiftSlot(g, 5);
      assert.equal(g.attack[3].x, start);
      assert.equal(g.attack[3].vx, 0);
      checkPlayers(g);
    }
});

test("Motion cannot start during a kickoff, in the huddle, in 5v5 or after the snap", () => {
  const huddle = scrimmage();
  huddle.huddle = true;
  const live = scrimmage();
  snap(live);
  const park = newMatch(0, 75, false);
  park.kickoff = null;
  formation(park);
  for (const g of [newMatch(0, 75, true), huddle, park, live]) {
    toggleMotion(g);
    assert.equal(g.motionTarget, undefined);
  }
});

test("Pro kickoff uses the entire field and preserves a 5v5 save independently", () => {
  const g = newMatch(3, 75, true);
  assert.equal(lengthOf(g), 100);
  assert.equal(widthOf(g) * 2, 160 / 3);
  checkPlayers(g);
  choose(g, 0);
  snap(g);
  advance(g, 2.2);
  assert.equal(g.kickoff, "return");
  advance(g, 20);
  const restored = restoreDown(saveDown(g));
  assert.equal(restored.pro, true);
  assert.equal(restored.quarterSeconds, 75);
  assert.equal(restored.opponent, 3);
  checkPlayers(restored);
  assert.equal(restored.huddle, true);
  assert.equal(lengthOf(newMatch()), 60);
  const old = newMatch();
  snap(old);
  advance(old, 20);
  const legacy = JSON.parse(saveDown(old));
  delete legacy.stats;
  assert.equal(restoreDown(JSON.stringify(legacy)).attack.length, 5);
});

test("Each concept and each formation is navigable with the six play keys", () => {
  for (const [groups, book] of [
    [setGroups, offense],
    [proGroups[0], offense],
    [proGroups[1], defense],
  ]) {
    assert.ok(groups.every((group) => group.length === 12));
    assert.deepEqual(
      groups.flat().sort((a, b) => a - b),
      book.map((_, i) => i),
    );
  }
  for (const [i, d] of defense.entries()) {
    const roles = [...d.rush, ...d.man, ...d.zones.map(([j]) => j)];
    assert.deepEqual(
      roles.sort((a, b) => a - b),
      Array.from({ length: 11 }, (_, j) => j),
      d.name,
    );
    assert.equal(new Set(audibles(i, true)).size, 3);
  }
  for (const i of offense.keys())
    assert.equal(new Set(audibles(i, false)).size, 3);
});

test("Every 11v11 offense/defense matchup reaches a whistle and the following playbook", () => {
  let cases = 0;
  for (const play of offense.keys())
    for (const coverage of defense.keys()) {
      const g = scrimmage(play, coverage, 1);
      g.flipped = !!((play + coverage) % 2);
      formation(g);
      snap(g);
      g.throwAt = 1.6;
      advance(g, 25);
      assert.equal(g.phase, "dead", play + " vs " + coverage);
      checkPlayers(g.lastPlay);
      assert.equal(g.history[1].length, 1);
      assert.equal(g.history[1][0].attack, play);
      assert.equal(g.history[1][0].defense, coverage);
      assert.equal(g.stats[1].snaps, 1);
      nextDown(g);
      checkPlayers(g);
      assert.equal(g.phase, "ready");
      assert.ok(g.kickoff || g.huddle);
      cases++;
    }
  assert.equal(offense.length, 72);
  assert.equal(defense.length, 48);
  assert.equal(cases, offense.length * defense.length);
});

test("All five receivers can run hot routes and be targeted. A lob trades time for height", () => {
  for (const i of targets) {
    const g = scrimmage();
    const original = route(g, i, 1.8);
    cycleRoute(g, i);
    assert.notDeepEqual(route(g, i, 1.8), original);
    snap(g);
    advance(g, 0.8);
    throwPass(g, i, true);
    assert.equal(g.pass.receiver, i);
    assert.equal(g.pass.loft, true);
    assert.deepEqual(g.pass.end, route(g, i, g.elapsed + g.pass.duration));
    const flat = scrimmage();
    cycleRoute(flat, i);
    snap(flat);
    advance(flat, 0.8);
    throwPass(flat, i);
    assert.ok(flat.pass.duration < g.pass.duration);
    advance(g, 20);
    assert.equal(g.phase, "dead");
    assert.equal(restoreDown(saveDown(g)).hot.length, 5);
  }
});

test("An inside or outside overload can be picked up by keeping the halfback in", () => {
  for (const coverage of [12, 14]) {
    const base = scrimmage(0, coverage);
    const max = scrimmage(0, coverage);
    for (let i = 0; i < 3; i++) adjust(max, "protection");
    assert.equal(max.protection, 3);
    snap(base);
    snap(max);
    assert.ok(targetBlocked(base, 5));
    assert.ok(targetBlocked(max, 5));
    throwPass(max, 5);
    assert.equal(max.pass, null);
    advance(base, 2);
    advance(max, 2);
    assert.equal(base.phase, "dead");
    assert.match(base.message, /Sack/);
    assert.equal(base.stats[1].sacks, 1);
    assert.equal(max.phase, "live");
    assert.ok(canPass(max));
    assert.ok(!receiverOpen(max, 5));
    advance(max, 2);
    assert.equal(max.phase, "dead");
    assert.ok(max.lastPlay.elapsed > base.lastPlay.elapsed + 0.4);
  }
  const empty = scrimmage(12, 12);
  for (let i = 0; i < 3; i++) adjust(empty, "protection");
  assert.equal(empty.protection, 0);
});

test("Defenders can be cycled, shed contact and force the CPU into a hot read", () => {
  const g = scrimmage(0, 12, 1);
  for (let n = 0; n < 8; n++) switchPlayer(g);
  assert.equal(g.selected, 8);
  snap(g);
  g.throwAt = 3;
  advance(g, 0.4);
  assert.ok(g.contact[8] > 0);
  shed(g);
  assert.ok(g.rushMove > 0);
  advance(g, 1.5);
  const result = g.lastPlay ?? g;
  assert.ok(result.throwingTo > 0);
  assert.ok(result.elapsed < 3);
});

test("Rivals change the mix based on pressure without looking at a future play", () => {
  for (const opponent of teams.keys())
    for (const side of [0, 1]) {
      const g = scrimmage(0, 0, side);
      g.opponent = opponent;
      const weights = callWeights(g, 1 - side, true);
      choose(g, side ? 13 : 30);
      assert.deepEqual(callWeights(g, 1 - side, true), weights);
      for (let i = 0; i < 3; i++)
        g.history[side].push({
          attack: 30,
          defense: 12,
          target: 5,
          yards: -3,
          pressureSide: -1,
        });
      const adjusted = callWeights(g, 1 - side, true);
      assert.notDeepEqual(weights, adjusted);
      assert.ok(adjusted.every((n) => n > 0 && Number.isFinite(n)));
      assert.ok(recommendations(g).every((i) => proBooks[side][i]));
      assert.equal(counterPlan(g).against, side ? 30 : 12);
    }
});

test("Punts are live, can be fair caught, and both fakes can advance from the same formation", () => {
  const g = scrimmage(0, 0, 1, 22);
  g.down = 4;
  g.phase = "dead";
  nextDown(g, 1);
  assert.ok(g.special);
  choose(g, 0);
  snap(g);
  for (let n = 0; n < 150 && !g.puntFrom; n++) tick(g, idle, 1 / 60);
  assert.ok(g.puntFrom);
  assert.equal(g.offense, 0);
  signalFairCatch(g);
  advance(g, 5);
  assert.equal(g.message, "Fair catch");
  checkPlayers(g.lastPlay);
  assert.ok(restoreDown(saveDown(g)).huddle);
  for (const id of [1, 2]) {
    const f = scrimmage(0, 0, 0, 34);
    kickBook(f, true, 0.4);
    const look = structuredClone(f.attack);
    choose(f, id);
    assert.deepEqual(f.attack, look);
    snap(f);
    assert.equal(f.kick, null);
    if (id === 1) {
      assert.deepEqual(eligible(f), [1, 2]);
      advance(f, 0.45);
      throwPass(f, 1);
      assert.ok(f.pass);
    } else assert.ok(running(f));
    advance(f, 20);
    checkPlayers(f.lastPlay);
    assert.equal(f.phase, "dead");
  }
});

test("The 100-yard scoring line, goal kicks and safety use full-field coordinates", () => {
  const goal = scrimmage(0, 0, 0, 65);
  assert.ok(fieldGoal(goal));
  kickBook(goal, true, 1);
  choose(goal, 0);
  snap(goal);
  goal.kick.aim = 0;
  lockKick(goal);
  goal.kick.power = 1;
  lockKick(goal);
  advance(goal, 2);
  assert.deepEqual(goal.score, [3, 0]);
  assert.equal(goal.line, 25);
  const touchdown = scrimmage(23, 0, 0, 98);
  snap(touchdown);
  touchdown.attack[0].y = 100;
  advance(touchdown, 0.1);
  assert.deepEqual(touchdown.score, [6, 0]);
  const attempt = restoreDown(saveDown(touchdown));
  assert.ok(attempt.conversion);
  kickExtraPoint(attempt);
  attempt.kick.aim = 0;
  lockKick(attempt);
  attempt.kick.power = 0.9;
  lockKick(attempt);
  advance(attempt, 3);
  assert.deepEqual(attempt.score, [7, 0]);
  assert.equal(attempt.kickoff, "setup");
  const safety = scrimmage(12, 0, 0, 1);
  snap(safety);
  safety.attack[0].y = -10;
  advance(safety, 0.05, { x: 0, y: -1 });
  assert.deepEqual(safety.score, [0, 2]);
});

test("Interceptions turn into playable returns, record a single pick and survive a reload", () => {
  const g = scrimmage();
  snap(g);
  advance(g, 0.55);
  throwPass(g, 1, true);
  const end = g.pass.end;
  Object.assign(g.defense[1], end, { vx: 0, vy: 0 });
  for (let i = 0; i < 120 && g.pass; i++) tick(g, idle, 1 / 60);
  assert.ok(g.pickReturn);
  assert.equal(g.offense, 1);
  assert.equal(g.phase, "live");
  assert.equal(g.stats[1].picks, 1);
  assert.equal(ballPosition(g), g.attack[0]);
  advance(g, 22);
  assert.equal(g.stats[0].snaps, 1);
  assert.equal(g.stats[1].snaps, 0);
  assert.equal(restoreDown(saveDown(g)).stats[1].picks, 1);
});

test("An untimed two-point play can tie the game after the final horn", () => {
  const g = scrimmage(23, 0, 0, 98);
  g.score = [0, 8];
  g.quarter = 4;
  g.clock = 0.001;
  snap(g);
  g.attack[0].y = 100;
  advance(g, 0.1);
  assert.equal(g.clock, 0);
  assert.equal(g.phase, "dead");
  const a = restoreDown(saveDown(g));
  assert.ok(a.conversion);
  kickBook(a, true);
  assert.equal(a.special, false);
  choose(a, 23);
  snap(a);
  a.attack[0].y = 100;
  advance(a, 0.2);
  assert.equal(a.phase, "final");
  assert.deepEqual(a.score, [8, 8]);
  assert.equal(a.stats[0].snaps, 1);
});

test("Auto pass follows the progression, respects user overrides and can be cancelled", () => {
  for (const mode of ["auto", "manual", "cancel"]) {
    const g = scrimmage(0, 0);
    snap(g);
    for (const d of g.defense) d.y += 32;
    g.throwAt = 1.05;
    toggleRead(g);
    advance(g, 0.55);
    assert.equal(g.pass, null);
    if (mode === "manual") throwPass(g, 2, true);
    if (mode === "cancel") toggleRead(g);
    advance(g, 0.63);
    assert.equal(g.scanning, false);
    if (mode === "cancel") assert.equal(g.pass, null);
    else assert.equal(g.throwingTo, mode === "manual" ? 2 : 1);
  }
  const cpu = scrimmage(0, 0, 1);
  snap(cpu);
  toggleRead(cpu);
  assert.equal(cpu.scanning, false);
});

test("The CPU checks out of a repeated blitz based on visible pressure and can be fooled", () => {
  for (const [id, shell, expect] of [
    [12, 0, true],
    [12, 1, false],
    [7, 2, true],
    [7, 0, false],
  ]) {
    const g = scrimmage(22, id, 1);
    g.huddle = false;
    for (let n = 0; n < shell; n++) adjust(g, "shell");
    assert.equal(crowdedFront(g), expect);
    const location = structuredClone(g.attack);
    g.history[1].push({ attack: 22, defense: 12, yards: -4, target: 0 });
    snap(g);
    assert.equal(g.checked, expect);
    assert.equal(g.coverage, id);
    assert.deepEqual(g.attack, location);
    if (expect) {
      assert.equal(g.play, 0);
      assert.equal(g.protection, 3);
      assert.ok(g.throwAt < 1.3);
      assert.ok(g.hot.includes(3));
    } else assert.equal(g.play, 22);
    advance(g, 20);
    assert.equal(g.phase, "dead");
    assert.equal(g.shell, 0);
  }
});

test("The CPU keeps designed screens and edge runs against repeated inside pressure", () => {
  for (const play of [19, 23, 30, 31, 32, 33, 34, 35]) {
    const g = scrimmage(play, 12, 1);
    g.history[1].push({
      attack: 12,
      defense: 12,
      yards: -4,
      target: 0,
      pressureSide: 1,
    });
    assert.ok(crowdedFront(g));
    snap(g);
    assert.equal(g.play, play);
    assert.equal(g.checked, false);
    if (play >= 30) assert.ok(!targetBlocked(g, offense[play].primary));
    advance(g, 20);
    assert.equal(g.phase, "dead");
    checkPlayers(g);
  }
});

test("Zone blockers account for both inside blitzers and a wide front forces a cutback", () => {
  for (const flipped of [false, true]) {
    const results = [];
    for (const front of [0, 2]) {
      const g = scrimmage(19, 12, 1);
      Object.assign(g, { flipped, front });
      formation(g);
      snap(g);
      advance(g, 0.3);
      const assignments = g.pickups.slice(6);
      assert.equal(new Set(assignments).size, 5);
      assert.ok(assignments.includes(5) && assignments.includes(6));
      advance(g, 20);
      assert.equal(g.phase, "dead");
      results.push(g.history[1].at(-1).yards);
    }
    assert.ok(results[0] > results[1]);
  }
  const againstBlitz = practice(newMatch(0, 75, true), {
    side: 0,
    situation: 0,
    opposingCall: 12,
  });
  assert.ok(counterPlan(againstBlitz).answers.includes(19));
  const againstStretch = practice(againstBlitz, {
    side: 1,
    situation: 0,
    opposingCall: 19,
  });
  assert.ok(counterPlan(againstStretch).answers.includes(22));
  assert.ok(!counterPlan(againstStretch).answers.includes(12));
});

test("Instant replay stores past positions across a whistle without changing the next down", () => {
  const g = scrimmage(18, 7);
  const tape = new LastDown(g);
  snap(g);
  tape.begin();
  const start = tape.frames[0].state.attack.map((p) => p.y);
  while (g.phase === "live") {
    tick(g, idle, 1 / 60);
    tape.record(1 / 60);
  }
  assert.equal(tape.result, g.message);
  assert.ok(tape.frames.length > 15);
  const last = tape.frames.at(-1).state;
  assert.deepEqual(last.attack, g.lastPlay.attack);
  assert.notDeepEqual(
    start,
    last.attack.map((p) => p.y),
  );
  nextDown(g);
  assert.deepEqual(
    start,
    tape.frames[0].state.attack.map((p) => p.y),
  );
  assert.equal(g.phase, "ready");
  snap(g);
  tape.begin();
  assert.equal(tape.result, "");
  assert.equal(tape.frames.length, 1);
  for (let i = 0; i < 5000; i++) tape.record(0.05);
  assert.ok(tape.frames.length <= 720);
});

test("Practice repeats the requested look on either side without clock, score or checkpoints", () => {
  const match = newMatch(4, 75, true);
  for (const side of [0, 1]) {
    for (const [situation, { line, down, toGo }] of drills.entries()) {
      const opposingCall = side ? 18 : 12;
      const g = practice(match, { side, situation, opposingCall });
      for (let rep = 0; rep < 4; rep++) {
        assert.equal(g.huddle, true);
        assert.equal(g.offense, side);
        assert.equal(g.clock, 75);
        assert.equal(g.line, line);
        assert.equal(g.down, down);
        assert.equal(g.target, line + toGo);
        assert.deepEqual(g.score, [0, 0]);
        assert.equal(g.reps, rep);
        kickBook(g, true);
        assert.equal(g.special, false);
        choose(g, side ? 12 : 23);
        snap(g);
        assert.equal(side ? g.play : g.coverage, opposingCall);
        if (!side && rep === 0) g.attack[0].y = 100;
        advance(g, 20);
        assert.equal(g.phase, "dead");
        assert.equal(g.conversion, false);
        assert.equal(saveDown(g), null);
        nextDown(g);
        checkPlayers(g);
      }
    }
  }
  assert.equal(match.kickoff, "setup");
  assert.equal(match.drill, undefined);
});

test("Practice coach uses the chosen matchup, and every call has a response on both sides", () => {
  const match = newMatch(0, 75, true);
  const offenseDrill = practice(match, {
    side: 0,
    opposingCall: 12,
    situation: 4,
  });
  assert.equal(recommendations(offenseDrill)[0], 0);
  assert.equal(counterPlan(offenseDrill).against, 12);
  const defenseDrill = practice(match, {
    side: 1,
    opposingCall: 12,
    situation: 2,
  });
  assert.equal(recommendations(defenseDrill)[0], 8);
  for (const [side, book] of proBooks.entries()) {
    for (const [i, entry] of book.entries()) {
      const other = proBooks[1 - side];
      assert.ok(entry[3].length);
      assert.ok(other.some((row) => row[3].includes(i)));
      assert.ok(entry[3].every((n) => other[n] && !other[n][3].includes(i)));
    }
  }
});
test("Rookie offers a longer pocket. Difficulty survives a checkpoint and never changes field size", () => {
  const times = [];
  for (const level of levels.keys()) {
    const g = scrimmage(0, 7);
    g.level = level;
    snap(g);
    advance(g, 8);
    assert.match(g.message, /Sack/);
    times.push(g.lastPlay.elapsed);
    const saved = saveDown(g);
    assert.equal(restoreDown(saved).level, level);
    assert.equal(lengthOf(g), 100);
    assert.equal(
      restoreDown(JSON.stringify({ ...JSON.parse(saved), level: 42 })),
      null,
    );
  }
  assert.ok(times[0] > times[1] && times[1] > times[2], times.join());
});
test("Tucking the ball ends a QB read and makes the QB a runner", () => {
  const g = scrimmage(0, 7);
  snap(g);
  toggleRead(g);
  advance(g, 0.25);
  scramble(g);
  throwPass(g, 1);
  assert.ok(g.scrambled);
  assert.equal(g.scanning, false);
  assert.equal(g.pass, null);
  advance(g, 20, { x: 1, y: 1 });
  assert.equal(g.stats[0].rushes, 1);
  assert.equal(g.stats[0].attempts, 0);
});

test("A free center can exchange a dropping mark for a delayed linebacker rush", () => {
  const g = scrimmage(0, 0, 1);
  g.selected = 5;
  snap(g);
  g.throwAt = 3;
  for (let i = 0; i < 38; i++) {
    tick(g, { x: -g.defense[5].x, y: -10 }, 1 / 60);
    if (i === 10) assert.ok(!g.pickups.includes(5));
  }
  assert.equal(g.pickups[8], 5);
  assert.ok(g.contact[5] > 0.1);
  const held = g.pickups.filter((id) => id >= 0);
  assert.equal(new Set(held).size, held.length);
  assert.equal(g.phase, "live");
});

test("Pulling assignments and screen releases mirror with the play design", () => {
  for (const dir of [-1, 1]) {
    for (const id of [20, 21]) {
      const guard = 8 - dir;
      assert.deepEqual(
        blockPath(id, guard, dir < 0)[2],
        pullLandmark(id, guard, dir),
      );
      assert.equal(Boolean(pullLandmark(id, 8 - 2 * dir, dir)), id === 21);
    }
    assert.equal(screenBlock(31, 8 + dir, dir), dir);
    assert.equal(screenBlock(31, 8 - dir, dir), 0);
    assert.equal(screenBlock(30, 8 - dir, dir), -dir);
  }
  for (const i of defense.keys())
    for (let j = 0; j < 11; j++) assert.ok(duty(i, j).length);
});

test("Receiver hints distinguish an underneath defender from a covered landing spot", () => {
  const g = scrimmage(4, 7);
  snap(g);
  advance(g, 56 / 60);
  assert.equal(receiverOpen(g, 3), false);
  assert.equal(throwWindow(g, 3), "Lob");
  throwPass(g, 3, true);
  assert.ok(g.pass.loft);
  const max = scrimmage();
  max.protection = 3;
  snap(max);
  assert.equal(throwWindow(max, 5), "Blocking");
});
test("Cycling a hot route always changes the receiver's assignment", () => {
  for (const [id, play] of offense.entries()) {
    if (play.gap !== null) continue;
    const g = scrimmage(id);
    for (const i of targets) {
      const routeName = () =>
        proHot[g.hot[i - 1]] === "Base"
          ? play.routes[i - 1]
          : proHot[g.hot[i - 1]];
      for (let n = 0; n < proHot.length; n++) {
        const before = routeName();
        cycleRoute(g, i);
        assert.notEqual(before, routeName());
      }
    }
  }
});
