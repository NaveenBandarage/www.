import { test } from "node:test";
import assert from "node:assert/strict";
import {
  adjust,
  blockPoint,
  counterPlan,
  ballPosition,
  startKick,
  lockKick,
  spin,
  route,
  newGame,
  newMatch,
  flipCoverage,
  matchLengths,
  jetExchange,
  kickTime,
  hangTime,
  signalFairCatch,
  kickBook,
  suggestion,
  choose,
  canPass,
  throwPass,
  receiverOpen,
  goal,
  quarterLength,
  snap,
  nextDown,
  saveDown,
  restoreDown,
  tick,
  burst,
  switchPlayer,
  swatActive,
  swatReady,
  teams,
  calls,
  callWeights,
  cpuCall,
  recommendations,
  cycleRoute,
} from "../components/ParksideFootball/game.ts";

import { groups, isRun } from "../components/ParksideFootball/playbook.mjs";

const idle = { x: 0, y: 0 };
function run(g, seconds, input = idle) {
  for (let i = 0; i < Math.round(seconds * 90); i++) tick(g, input, 1 / 90);
}

test("only live plays run the clock and the passer can't cross the line then throw", () => {
  const g = newGame();
  run(g, 1);
  assert.equal(g.clock, quarterLength);
  snap(g);
  assert.ok(canPass(g));
  run(g, 0.5, { x: 0, y: 1 });
  assert.equal(g.phase, "live");
  assert.ok(g.attack[0].y >= g.line);
  run(g, 0.2, { x: 0, y: -1 });
  throwPass(g, 1);
  assert.equal(g.pass, null);
  assert.equal(canPass(g), false);
});

test("an interception resets the lineup to the new offense's yard line before rendering", () => {
  const g = newGame();
  snap(g);
  throwPass(g, 2);
  const expected = goal - Math.round(g.pass.end.y);
  run(g, 1);
  assert.equal(g.message, "Interception!");
  assert.equal(g.offense, 1);
  assert.equal(g.line, expected);
  assert.equal(g.attack[g.runner].y, g.line - 3);
  assert.equal(g.pass, null);
  const time = g.clock;
  run(g, 2);
  assert.equal(g.clock, time);
  nextDown(g);
  assert.equal(g.phase, "ready");
  assert.equal(g.down, 1);
  choose(g, 1);
  snap(g);
  switchPlayer(g);
  assert.notEqual(g.selected, 0);
  burst(g);
  assert.ok(g.dive > 0);
});

test("open receivers catch a leading pass and can run for a first down", () => {
  const g = newGame();
  choose(g, 1);
  snap(g);
  run(g, 1);
  throwPass(g, 1);
  throwPass(g, 2);
  assert.equal(g.pass.receiver, 1);
  run(g, 1);
  assert.equal(g.runner, 1);
  run(g, 8);
  assert.match(g.message, /First down/);
  assert.equal(g.down, 1);
  assert.equal(g.target, g.line + 10);
});

test("failed fourth down reverses field position and resets the downs", () => {
  const g = newGame();
  g.down = 4;
  choose(g, 2);
  snap(g);
  assert.equal(canPass(g), false);
  run(g, 4);
  assert.equal(g.offense, 1);
  assert.equal(g.message, "Turnover on downs");
  assert.equal(g.down, 1);
  assert.ok(g.line > 35 && g.line < 45);
});

test("touchdown on the final play counts after time expires and ends the game", () => {
  const g = newGame();
  g.clock = 0.01;
  g.quarter = 4;
  snap(g);
  g.runner = 1;
  g.attack[1].y = goal - 1;
  run(g, 0.05);
  assert.equal(g.clock, 0);
  assert.equal(g.phase, "live");
  run(g, 1);
  assert.deepEqual(g.score, [7, 0]);
  nextDown(g);
  assert.equal(g.phase, "final");
});

test("a complete game advances through halftime and ends with legal field positions", () => {
  const g = newMatch();
  const quarters = new Set();
  for (let i = 0; i < 250 && g.phase !== "final"; i++) {
    if (g.phase === "dead") nextDown(g);
    if (g.quarter === 3 && !quarters.has(3)) {
      assert.equal(g.kickoff, "setup");
      assert.equal(g.line, 15);
      assert.equal(g.offense, 1);
    }
    quarters.add(g.quarter);
    choose(g, i % 3);
    snap(g);
    run(g, 1);
    if (g.kickoff === "setup") lockKick(g);
    if (g.offense === 0) throwPass(g, 2);
    run(g, 14);
    assert.ok(g.phase === "dead" || g.phase === "final");
    assert.ok(g.line > 0 && g.line < g.target && g.target <= goal);
    assert.ok(g.down >= 1 && g.down <= 4);
  }
  assert.deepEqual([...quarters], [1, 2, 3, 4]);
  assert.equal(g.phase, "final");
});

test("the second playbook has outs, a reversible post and a delayed run", () => {
  const g = newGame();
  choose(g, 3);
  assert.ok(route(g, 1, 2).x < -10);
  choose(g, 4);
  const post = route(g, 2, 2);
  g.flipped = true;
  assert.equal(route(g, 1, 2).x, -post.x);
  assert.equal(route(g, 2, 2).x, 10);
  choose(g, 5);
  snap(g);
  run(g, 0.2);
  assert.equal(g.attack[0].y, g.line - 3);
  assert.equal(canPass(g), false);
  run(g, 0.3);
  assert.ok(g.attack[0].y > g.line - 3);
});

test("punting flips the field once, keeps coverage live and spots the next drive after the tackle", () => {
  const g = newGame();
  startKick(g);
  run(g, 0.52);
  lockKick(g);
  run(g, 0.88);
  assert.equal(g.clock, quarterLength);
  lockKick(g);
  assert.equal(g.kickoff, "air");
  assert.equal(g.landing, 9);
  const from = ballPosition(g).y;
  run(g, 0.7);
  assert.ok(ballPosition(g).y < from);
  assert.ok(g.clock < quarterLength);
  run(g, hangTime(g) - 0.7 + 0.03);
  assert.equal(g.kickoff, "return");
  assert.equal(g.phase, "live");
  assert.equal(g.offense, 1);
  const selected = g.selected;
  switchPlayer(g);
  assert.notEqual(g.selected, selected);
  burst(g);
  assert.ok(g.dive > 0);
  run(g, 14);
  assert.equal(g.phase, "dead");
  assert.equal(g.line, Math.round(g.lastPlay.attack[0].y));
  assert.ok(g.line > g.lastPlay.landing);
  assert.equal(g.down, 1);
  assert.equal(g.target, g.line + 10);
  assert.equal(g.special, false);
  assert.equal(g.puntFrom, 0);
  nextDown(g);
  assert.equal(g.lastPlay, undefined);
  assert.ok(g.huddle);
  snap(g);
  assert.equal(g.phase, "live");
});

test("a punt through the end zone is a touchback, not a return", () => {
  const g = newGame();
  g.line = 27;
  choose(g, 0);
  startKick(g);
  run(g, 0.52);
  lockKick(g);
  run(g, 0.88);
  lockKick(g);
  run(g, 2);
  assert.equal(g.message, "Touchback");
  assert.equal(g.offense, 1);
  assert.equal(g.line, 15);
  assert.equal(g.kickoff, null);
});

test("a field goal needs both distance and accuracy", () => {
  for (const [aim, power, points] of [
    [0.52, 0.87, 3],
    [0.05, 0.87, 0],
    [0.52, 0.06, 0],
  ]) {
    const g = newGame();
    g.line = 35;
    choose(g, 0);
    startKick(g);
    run(g, aim);
    lockKick(g);
    run(g, power);
    lockKick(g);
    run(g, 1.5);
    assert.equal(g.score[0], points);
    assert.equal(g.offense, 1);
    assert.equal(g.line, points ? 15 : 25);
  }
});

test("a spin beats one tackler and cannot be chained", () => {
  const g = newGame();
  choose(g, 2);
  snap(g);
  const qb = g.attack[0];
  Object.assign(g.defense[0], qb);
  spin(g);
  tick(g, idle, 1 / 90);
  assert.equal(g.phase, "live");
  assert.equal(g.evaded, 0);
  run(g, 0.45);
  spin(g);
  assert.equal(g.spin, -1);
  Object.assign(g.defense[1], qb);
  tick(g, idle, 1 / 90);
  assert.equal(g.phase, "dead");
  assert.equal(g.lastPlay.tackler, 1);
});

function puntDefense(roll = 0.99, yards = 10) {
  const g = newGame();
  g.phase = "dead";
  g.offense = 1;
  g.down = 4;
  g.target = g.line + yards;
  nextDown(g, roll);
  assert.ok(g.special && g.huddle);
  return g;
}

function receive(call) {
  const g = puntDefense();
  choose(g, call);
  snap(g);
  assert.equal(g.kick.stage, "aim");
  g.throwAt = 0.52;
  run(g, 1.5);
  assert.equal(g.kickoff, "air");
  assert.equal(g.offense, 0);
  return g;
}

test("the user can steer a punt return and finish the last play at zero", () => {
  const g = receive(0);
  g.quarter = 4;
  g.clock = 0.2;
  run(g, hangTime(g) - g.elapsed + 0.02);
  assert.equal(g.clock, 0);
  assert.equal(g.phase, "live");
  assert.equal(g.kickoff, "return");
  const x = g.attack[0].x;
  burst(g);
  run(g, 0.25, { x: 1, y: 1 });
  assert.ok(g.attack[0].x > x + 1);
  g.attack[0].y = goal - 0.01;
  run(g, 0.1);
  assert.equal(g.score[0], 7);
  assert.equal(g.phase, "final");
});

test("fair catch is optional and starts the next series at the landing point", () => {
  const g = receive(2);
  const spot = g.landing;
  signalFairCatch(g);
  run(g, 4);
  assert.equal(g.message, "Fair catch");
  assert.equal(g.line, spot);
  assert.equal(g.down, 1);
  nextDown(g);
  assert.ok(g.huddle && !g.special && !g.fairCatch);
  choose(g, 0);
  snap(g);
  assert.ok(canPass(g));
});

test("a rush shortens the punt, while a return wall buys running room", () => {
  const wall = receive(0),
    rush = receive(1),
    safe = receive(2);
  assert.equal(rush.landing, safe.landing + 4);
  assert.equal(wall.landing, safe.landing);
  run(wall, 15);
  run(safe, 15);
  assert.ok(wall.line > safe.line);
});

test("the CPU can disguise either fake and safe coverage stops the keeper", () => {
  const kick = puntDefense(0.99, 6);
  const pass = puntDefense(0.13, 6);
  const runFake = puntDefense(0.01, 6);
  for (const g of [kick, pass, runFake]) {
    choose(g, 2);
    assert.deepEqual(g.attack, kick.attack);
    assert.deepEqual(g.defense, kick.defense);
  }
  snap(pass);
  assert.ok(canPass(pass));
  snap(runFake);
  assert.ok(!canPass(runFake) && !runFake.kick);
  run(runFake, 14);
  assert.equal(runFake.message, "Turnover on downs");
  assert.equal(runFake.offense, 0);
});

test("kick audibles preserve the CPU read and repeated fakes draw safe coverage", () => {
  for (const line of [15, 35]) {
    const g = newGame();
    g.line = line;
    g.target = line + 6;
    g.down = 4;
    kickBook(g, true, 0.55);
    assert.equal(g.returnCall, 0);
    kickBook(g, false);
    assert.ok(!g.special && g.huddle);
    kickBook(g, true, 0.01);
    assert.equal(g.returnCall, 0);
    choose(g, 0);
    const look = structuredClone(g.attack);
    choose(g, 1);
    assert.deepEqual(g.attack, look);
    snap(g);
    run(g, 0.9);
    throwPass(g, 1);
    assert.ok(g.pass && !g.kick);
    run(g, 14);
    assert.equal(g.offense, 0);
    assert.equal(g.down, 1);
    assert.ok(g.line >= line + 6);
    assert.equal(g.score[0], 0);
    nextDown(g);
    kickBook(g, true, 0.55);
    assert.equal(g.returnCall, 2);
    choose(g, 2);
    snap(g);
    assert.ok(!g.kick && !canPass(g));
    run(g, 0.3);
    assert.ok(g.attack[0].x > 0);
  }
});

test("a return can start in any lane and the clock waits for the catch", () => {
  for (const lane of [-1, 0, 1]) {
    const g = newMatch();
    choose(g, lane + 1);
    startKick(g);
    assert.equal(g.kick, null);
    snap(g);
    run(g, kickTime - 0.05);
    assert.equal(g.kickoff, "air");
    assert.equal(g.clock, quarterLength);
    assert.equal(canPass(g), false);
    assert.ok(Math.abs(ballPosition(g).x - 6 * lane) < 0.25);
    burst(g);
    spin(g);
    assert.equal(g.boost + g.spin, 0);
    run(g, 0.1);
    assert.equal(g.kickoff, "return");
    assert.ok(g.clock < quarterLength);
    assert.ok(Math.abs(g.attack[0].x - 6 * lane) < 0.3);
    const before = g.attack[0].x;
    run(g, 0.2, { x: 1, y: 1 });
    assert.ok(g.attack[0].x > before);
    run(g, 15);
    assert.match(g.message, /Return/);
    assert.equal(g.down, 1);
    assert.equal(g.line, Math.round(g.lastPlay.attack[0].y));
    assert.equal(g.target, g.line + 10);
    nextDown(g);
    assert.equal(g.huddle, true);
    choose(g, suggestion(g));
    assert.equal(g.huddle, false);
    assert.equal(g.phase, "ready");
    snap(g);
    assert.ok(canPass(g));
  }
});

test("scoring sends the Comets to kick, with power controlling field position", () => {
  for (const [windup, landing] of [
    [0, 14],
    [0.9, 3],
  ]) {
    const g = newGame();
    choose(g, 5);
    snap(g);
    g.attack[0].y = goal;
    run(g, 0.1);
    assert.deepEqual(g.score, [7, 0]);
    assert.equal(g.offense, 1);
    nextDown(g);
    assert.equal(g.huddle, false);
    choose(g, 2);
    snap(g);
    const time = g.clock;
    run(g, windup);
    assert.equal(g.kick.stage, "power");
    lockKick(g);
    assert.equal(g.landing, landing);
    run(g, kickTime - 0.02);
    assert.equal(g.clock, time);
    assert.equal(g.attack[0].y, landing);
    assert.equal(g.attack[0].x, 6);
    run(g, 0.1);
    assert.equal(g.kickoff, "return");
    switchPlayer(g);
    assert.notEqual(g.selected, 0);
    burst(g);
    assert.ok(g.dive > 0);
    run(g, 10);
    assert.equal(g.phase, "dead");
    nextDown(g);
    assert.equal(g.huddle, true);
    choose(g, 2);
    assert.equal(g.coverage, 2);
  }
});

test("the passing cue waits for separation at the projected catch point", () => {
  const g = newGame();
  choose(g, 1);
  snap(g);
  assert.equal(receiverOpen(g, 2), false);
  run(g, 1);
  assert.equal(receiverOpen(g, 2), true);
  throwPass(g, 2);
  run(g, g.pass.duration + 0.03);
  assert.equal(g.runner, 2);
});

test("cutting with the ball eases through the turn without a speed spike", () => {
  const g = newGame();
  choose(g, 2);
  snap(g);
  const runner = g.attack[0];
  run(g, 0.2, { x: 0, y: 1 });
  assert.ok(runner.vy > 6.8);
  tick(g, { x: 1, y: 0 }, 1 / 90);
  assert.ok(runner.vy > 0 && runner.vx > 0);
  assert.ok(Math.hypot(runner.vx, runner.vy) <= 7);
  run(g, 0.15, { x: 1, y: 0 });
  assert.ok(runner.vx > 6.6 && runner.vy < 0.4);
  const x = runner.x;
  tick(g, { x: -1, y: 0 }, 1 / 90);
  assert.ok(runner.x > x);
  run(g, 0.12, { x: -1, y: 0 });
  assert.ok(runner.x < x);
});

test("runner position and stride stay consistent at different frame rates", () => {
  function simulate(fps) {
    const g = newGame();
    choose(g, 2);
    snap(g);
    burst(g);
    for (const input of [
      { x: 1, y: 1 },
      { x: -1, y: 1 },
      { x: 1, y: 0 },
    ]) {
      for (let frame = 0; frame < fps / 10; frame++) tick(g, input, 1 / fps);
    }
    assert.equal(g.phase, "live");
    return g.attack[0];
  }
  const slow = simulate(30),
    fast = simulate(120);
  assert.ok(Math.hypot(slow.x - fast.x, slow.y - fast.y) < 0.001);
  assert.ok(Math.abs(slow.step - fast.step) < 0.1);
  assert.ok(fast.step <= 18 * 0.3);
});

function defendDeepPass(throwAt, coverage = 0) {
  const g = newGame();
  g.offense = 1;
  g.play = 1;
  choose(g, coverage);
  snap(g);
  g.throwAt = throwAt;
  return g;
}

test("pass assistance hands off to the nearest defender unless the user is steering", () => {
  for (const input of [idle, { x: 1, y: 0 }]) {
    const g = defendDeepPass(1.2);
    run(g, 1.23, input);
    const { end } = g.pass;
    const distances = g.defense.map((p) =>
      Math.hypot(p.x - end.x, p.y - end.y),
    );
    assert.equal(
      g.selected,
      input.x ? 0 : distances.indexOf(Math.min(...distances)),
    );
    assert.equal(swatReady(g), false);
  }
});

test("a timed swat breaks up a would-be completion and advances the down", () => {
  const g = defendDeepPass(1.55);
  run(g, 1.6);
  const unchallenged = structuredClone(g);
  run(unchallenged, 10);
  assert.match(unchallenged.message, /First down/);
  for (let i = 0; i < 90 && !swatReady(g); i++) tick(g, idle, 1 / 90);
  assert.ok(swatReady(g));
  const spot = g.line;
  burst(g);
  assert.equal(g.dive, 0);
  assert.ok(swatActive(g));
  const selected = g.selected;
  switchPlayer(g);
  assert.equal(g.selected, selected);
  run(g, 1);
  assert.equal(g.message, "Pass deflected");
  assert.equal(g.down, 2);
  assert.equal(g.line, spot);
  assert.equal(g.offense, 1);
});

test("swats require reach and cannot stop a pass across the field", () => {
  const g = defendDeepPass(1.55);
  run(g, 1.6);
  g.selected = g.pass.receiver === 1 ? 2 : 1;
  run(g, g.pass.duration - g.pass.elapsed - 0.22);
  assert.ok(swatReady(g));
  burst(g);
  run(g, 0.3);
  assert.equal(g.runner, 2);
  assert.equal(g.phase, "live");
});

test("deep coverage limits breakaways and still leaves room for completions", () => {
  for (const coverage of [0, 2]) {
    let caught = 0,
      stopped = 0;
    for (let i = 0; i < 24; i++) {
      const g = defendDeepPass(0.75 + ((i + 0.5) * 1.65) / 24, coverage);
      run(g, 12);
      assert.equal(g.phase, "dead");
      assert.deepEqual(g.score, [0, 0]);
      if (g.lastPlay.runner) caught++;
      else stopped++;
    }
    assert.ok(caught > 0 && stopped > 0);
  }
});

test("opponents favor different calls and coach suggestions span every group", () => {
  for (const [id, rival] of teams.entries()) {
    const g = newGame();
    g.opponent = id;
    for (const side of [0, 1]) {
      g.offense = 1 - side;
      const picks = Array.from({ length: 300 }, (_, i) => cpuCall(g, i / 300));
      assert.equal(new Set(picks).size, calls[side].length);
      const count = groups[side].map(
        (group) => picks.filter((i) => group.includes(i)).length,
      );
      const profile = side ? rival.defense : rival.attack;
      assert.equal(
        count.indexOf(Math.max(...count)),
        profile.indexOf(Math.max(...profile)),
      );
      const coach = recommendations(g);
      for (const group of groups[g.offense])
        assert.equal(coach.filter((id) => group.includes(id)).length, 1);
    }
  }
});

test("CPU counters repeated calls on both sides without reading the next play", () => {
  const g = newGame();
  const baseline = callWeights(g, 1, true);
  g.history[0] = Array(4).fill({
    attack: 11,
    defense: 0,
    yards: 12,
    target: 0,
  });
  const againstRuns = callWeights(g, 1, true);
  assert.ok(againstRuns[8] > baseline[8] && againstRuns[0] < baseline[0]);
  g.history[1] = Array(4).fill({ attack: 0, defense: 2, yards: 0, target: 1 });
  const againstZone = callWeights(g, 0, true);
  assert.ok(againstZone[3] > againstZone[0]);
  for (const side of [0, 1]) {
    g.phase = "dead";
    g.offense = side;
    nextDown(g);
    const committed = side ? g.play : g.coverage;
    const weights = callWeights(g, 1 - side, true);
    for (const i of calls[side].keys()) {
      choose(g, i);
      assert.equal(side ? g.play : g.coverage, committed);
      assert.deepEqual(callWeights(g, 1 - side, true), weights);
    }
  }
});

test("late game changes risk and the CPU won't settle for three when down seven", () => {
  const g = newGame();
  g.offense = 1;
  g.quarter = 4;
  g.clock = 12;
  g.line = 36;
  g.target = 46;
  g.score = [0, 7];
  const protect = callWeights(g, 0, true);
  g.score = [7, 0];
  const chase = callWeights(g, 0, true);
  assert.ok(chase[1] / chase[5] > protect[1] / protect[5]);
  g.down = 4;
  snap(g);
  assert.equal(g.kick, null);
  g.phase = "ready";
  g.score = [3, 0];
  snap(g);
  assert.equal(g.kick.stage, "aim");
});

test("hot routes change one receiver, guide the actual pass and reset on an audible", () => {
  const g = newGame();
  choose(g, 6);
  const base = route(g, 1, 2),
    other = route(g, 2, 2);
  cycleRoute(g, 1);
  assert.equal(route(g, 1, 2).x, -6);
  assert.notDeepEqual(route(g, 1, 2), base);
  assert.deepEqual(route(g, 2, 2), other);
  choose(g, 6);
  assert.deepEqual(route(g, 1, 2), base);
  cycleRoute(g, 2);
  cycleRoute(g, 2);
  snap(g);
  run(g, 0.5);
  cycleRoute(g, 2);
  assert.deepEqual(g.hot, [0, 2]);
  throwPass(g, 2);
  assert.deepEqual(g.pass.end, route(g, 2, g.elapsed + g.pass.duration));
});

test("each offense and defense can line up on both teams, execute and report the actual calls", () => {
  for (const offense of [0, 1])
    for (const attack of calls[0].keys())
      for (const defense of calls[1].keys()) {
        const g = newGame();
        g.offense = offense;
        g.play = attack;
        g.coverage = defense;
        choose(g, offense ? defense : attack);
        snap(g);
        g.throwAt = 1.2;
        assert.equal(canPass(g), !isRun(attack));
        run(g, 0.8);
        if (!offense) throwPass(g, 2);
        run(g, 14);
        assert.equal(g.phase, "dead");
        assert.ok(g.line > 0 && g.line < g.target && g.target <= goal);
        const record = g.history[offense].at(-1);
        assert.equal(record.attack, attack);
        assert.equal(record.defense, defense);
        assert.ok(Number.isFinite(record.yards));
      }
});

test("the two five-minute options reset to the chosen time every quarter", () => {
  assert.deepEqual(
    matchLengths.map((m) => m.seconds),
    [60, 75, 300],
  );
  for (const { seconds } of matchLengths) {
    const g = newMatch(3, seconds);
    for (let quarter = 1; quarter <= 4; quarter++) {
      assert.equal(g.quarter, quarter);
      assert.equal(g.clock, seconds);
      assert.equal(g.opponent, 3);
      if (quarter === 3) assert.equal(g.kickoff, "setup");
      g.clock = 0.05;
      choose(g, 2);
      snap(g);
      if (g.kickoff === "setup") lockKick(g);
      run(g, 17);
      assert.equal(g.phase, quarter === 4 ? "final" : "dead");
      nextDown(g);
    }
  }
});

test("each family has distinct options and asymmetric pass routes mirror with the flip", () => {
  assert.deepEqual(
    groups.map((side) => side.map((g) => g.length)),
    [
      [6, 6, 6, 3],
      [4, 4, 4, 3],
    ],
  );
  const g = newGame();
  const shapes = new Set();
  for (const play of [12, 13, 15, 16]) {
    choose(g, play);
    const points = [0.5, 1.6, 2.4].map((t) => route(g, 2, t));
    shapes.add(JSON.stringify(points));
    g.flipped = true;
    for (const [i, t] of [0.5, 1.6, 2.4].entries()) {
      const left = route(g, 1, t);
      assert.equal(left.x, -points[i].x);
      assert.equal(left.y, points[i].y);
    }
  }
  assert.equal(shapes.size, 4);
});

test("every run reaches the next playbook in a match opened before the scouting update", () => {
  for (const id of groups[0][2]) {
    const g = newGame();
    delete g.tendencies;
    delete g.quarterSeconds;
    delete g.coverageSide;
    g.huddle = true;
    g.bookTab = 3;
    g.clock = 0.1;
    g.coverage = 8;
    assert.ok(recommendations(g).every(Number.isInteger));
    choose(g, id);
    snap(g);
    run(g, 14);
    assert.equal(g.phase, "dead", calls[0][id]);
    assert.equal(g.history[0][0].attack, id);
    assert.equal(g.quarter, 2);
    assert.equal(g.clock, quarterLength);
    nextDown(g);
    assert.equal(g.phase, "ready");
    assert.ok(g.huddle);
    assert.equal(g.bookTab, 0);
    assert.equal(recommendations(g).length, groups[g.offense].length);
    assert.ok(callWeights(g, 1, true).every(Number.isFinite));
  }
});

test("an expanded playbook keeps existing scouting and learns new run calls", () => {
  const g = newGame();
  g.tendencies = [[[], [1]], []];
  assert.ok(callWeights(g, 1, true).every(Number.isFinite));
  choose(g, 17);
  snap(g);
  run(g, 14);
  assert.equal(g.tendencies[0][1][0], 0.87);
  assert.ok(g.tendencies[0][1][17] > 0);
  assert.ok(callWeights(g, 1, true).every(Number.isFinite));
});

test("jet sweep exchanges the ball once, can be flipped and has a defensive counter", () => {
  for (const flipped of [false, true]) {
    for (const coverage of [0, 8]) {
      const g = newGame();
      g.coverage = coverage;
      choose(g, 17);
      g.flipped = flipped;
      snap(g);
      run(g, 0.7, { x: 1, y: 0 });
      assert.equal(g.runner, 0);
      assert.ok(jetExchange(g));
      assert.equal(g.attack[0].x, 0);
      burst(g);
      assert.equal(g.boost, 0);
      run(g, 0.14);
      assert.equal(g.runner, flipped ? 2 : 1);
      assert.equal(ballPosition(g), g.attack[g.runner]);
      assert.ok(Math.abs(ballPosition(g).x) < 0.5);
      run(g, 14);
      const gain = g.history[0][0].yards;
      assert.ok(coverage ? gain <= 0 : gain > 0);
    }
  }
});

test("directional coverages line up on the chosen side and lock at the snap", () => {
  for (const coverage of [9, 11]) {
    const g = newGame();
    g.offense = 1;
    choose(g, coverage);
    assert.ok(g.defense[0].x > 0);
    flipCoverage(g);
    assert.ok(g.defense[0].x < 0);
    snap(g);
    flipCoverage(g);
    assert.equal(g.coverageSide, -1);
    run(g, 0.35);
    if (coverage === 11) assert.ok(g.defense[1].y < g.line);
    else assert.ok(g.defense[0].x < -4);
  }
});

test("the defense remembers successful runs in comparable situations beyond its five-play report", () => {
  const g = newGame();
  const before = callWeights(g, 1, true);
  choose(g, 17);
  snap(g);
  run(g, 14);
  assert.ok(g.history[0][0].yards >= 6);
  g.history[0] = [];
  g.down = 1;
  g.target = g.line + 10;
  assert.ok(callWeights(g, 1, true)[8] > before[8]);
  g.down = 3;
  const fresh = newGame();
  fresh.down = 3;
  assert.deepEqual(callWeights(g, 1, true), callWeights(fresh, 1, true));
  assert.deepEqual(callWeights(newGame(), 1, true), before);
});

test("the quarterback waits for the sticks on third down and takes points before halftime", () => {
  const g = newGame();
  g.offense = 1;
  g.down = 3;
  g.play = 1;
  choose(g, 0);
  snap(g);
  g.throwAt = 0.6;
  run(g, 0.7);
  assert.equal(g.pass, null);
  run(g, 0.55);
  assert.ok(g.pass.end.y >= g.target);
  const half = newGame();
  Object.assign(half, {
    phase: "dead",
    quarter: 2,
    clock: 2,
    line: 40,
    target: 50,
    offense: 1,
  });
  nextDown(half, 0);
  assert.equal(half.special, true);
  snap(half);
  assert.equal(half.kick.stage, "aim");
});

test("recovery returns each running play to the next down without a second whistle", () => {
  for (const id of groups[0][2]) {
    const g = newGame();
    g.opponent = 4;
    g.score = [14, 7];
    g.down = 4;
    g.quarterSeconds = 75;
    g.clock = 31;
    choose(g, id);
    snap(g);
    assert.equal(saveDown(g), null);
    run(g, 14);
    const data = saveDown(g);
    const resumed = restoreDown(data);
    assert.equal(resumed.phase, "ready");
    assert.equal(resumed.huddle, true);
    assert.ok(!data.includes("lastPlay"));
    for (const key of [
      "down",
      "offense",
      "line",
      "target",
      "opponent",
      "clock",
      "quarterSeconds",
      "score",
      "history",
    ])
      assert.deepEqual(resumed[key], g[key]);
    assert.deepEqual(callWeights(resumed, 1, true), callWeights(g, 1, true));
    assert.equal(resumed.history[0].length, 1);
    choose(resumed, 0);
    snap(resumed);
    run(resumed, 15);
    assert.equal(resumed.phase, "dead");
  }
});

test("recovery handles halftime and rejects incomplete, invalid or finished saves", () => {
  const g = newGame();
  g.quarter = 2;
  g.clock = 0.01;
  choose(g, 14);
  snap(g);
  run(g, 14);
  const data = saveDown(g);
  const game = restoreDown(data);
  assert.equal(game.quarter, 3);
  assert.equal(game.kickoff, "setup");
  assert.equal(game.offense, 1);
  for (const bad of [
    null,
    "{",
    "{}",
    JSON.stringify({ ...JSON.parse(data), line: -1 }),
    JSON.stringify({ ...JSON.parse(data), history: [[{ attack: 999 }], []] }),
  ])
    assert.equal(restoreDown(bad), null);
  g.phase = "final";
  assert.equal(saveDown(g), null);
});

test("counter cards are unique, usable and based on the last public call on either side", () => {
  for (const side of [0, 1]) {
    const g = newGame();
    g.offense = side;
    assert.equal(counterPlan(g).against, teams[0].favorites[1 - side]);
    for (const id of calls[1 - side].keys()) {
      g.history[side] = [
        { attack: side ? id : 0, defense: side ? 0 : id, yards: 4, target: 0 },
      ];
      const plan = counterPlan(g);
      assert.equal(plan.against, id);
      assert.equal(new Set(plan.choices).size, 3);
      assert.ok(plan.choices.every((call) => calls[side][call]));
      if (plan.answers.length) assert.equal(plan.choices[0], plan.answers[0]);
      if (side) g.play = (id + 1) % calls[0].length;
      else g.coverage = (id + 1) % calls[1].length;
      assert.deepEqual(counterPlan(g), plan);
    }
  }
});

test("the CPU adjusts to repeated sweeps, inside runs, throws and edge pressure", () => {
  for (const [attack, yards, target, cushion, front] of [
    [17, 7, 0, 0, 2],
    [20, 4, 0, 0, 1],
    [3, 6, 1, 1, 0],
    [1, 16, 2, 2, 0],
  ]) {
    const g = newGame();
    g.phase = "dead";
    g.history[0] = Array(3).fill({ attack, yards, target, defense: 0 });
    nextDown(g);
    choose(g, 1);
    assert.deepEqual([g.cushion, g.front], [cushion, front]);
  }
  const g = newGame();
  g.phase = "dead";
  g.offense = 1;
  g.history[1] = [
    { attack: 1, defense: 11, yards: -3, target: 0, pressureSide: -1 },
  ];
  nextDown(g);
  assert.equal(g.protection, 1);
  assert.ok(blockPoint(g, 3).x < -3);
});

test("pre-snap coverage, defender and front controls affect alignment and lock at the snap", () => {
  const g = newGame();
  g.offense = 1;
  choose(g, 12);
  const base = g.defense[1].y;
  switchPlayer(g);
  assert.equal(g.selected, 1);
  adjust(g, "cushion");
  assert.ok(g.defense[1].y < base);
  adjust(g, "cushion");
  assert.ok(g.defense[1].y > base);
  adjust(g, "front");
  assert.equal(g.defense[4].x, 2);
  adjust(g, "front");
  assert.equal(g.defense[4].x, 5);
  flipCoverage(g);
  assert.equal(g.coverageSide, -1);
  snap(g);
  adjust(g, "front");
  adjust(g, "cushion");
  assert.deepEqual([g.cushion, g.front], [2, 2]);
  run(g, 15);
  assert.deepEqual([g.cushion, g.front], [0, 0]);
});

test("a shovel retains jet motion but transfers the ball inside, while the fake stays a pass", () => {
  for (const flipped of [true, false]) {
    const g = newGame(),
      fake = newGame();
    choose(g, 20);
    choose(fake, 18);
    g.flipped = fake.flipped = flipped;
    snap(g);
    snap(fake);
    run(g, 0.84);
    run(fake, 0.84);
    assert.equal(g.runner, flipped ? 2 : 1);
    assert.equal(fake.runner, 0);
    assert.equal(canPass(fake), true);
    assert.ok(Math.abs(g.attack[g.runner].x) < 0.5);
    run(g, 1);
    assert.ok(Math.abs((g.lastPlay ?? g).attack[flipped ? 2 : 1].x) < 3);
  }
});

test("Banjo trades receivers across the middle and Twist crosses both rushers", () => {
  for (const call of [13, 14]) {
    const g = newGame();
    g.offense = 1;
    g.play = 19;
    choose(g, call);
    snap(g);
    g.throwAt = 3;
    run(g, call === 13 ? 1.5 : 0.75);
    assert.equal(g.phase, "live");
    if (call === 13) {
      assert.ok(g.attack[1].x > g.attack[2].x);
      assert.ok(g.defense[1].x < g.defense[2].x);
    } else assert.ok(g.defense[3].x > g.defense[4].x);
  }
});
