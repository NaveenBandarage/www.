import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newMatch,
  formation,
  snap,
  tick,
  choose,
  practice,
  saveDown,
  restoreDown,
  nextDown,
  callWeights,
  route,
  throwPass,
  lockKick,
  kickExtraPoint,
} from "../components/ParksideFootball/game.ts";
import {
  defense,
  offense,
  proBooks,
  proGroups,
  proRun,
  routePoints,
  screenBlock,
  targets,
} from "../components/ParksideFootball/proBook.mjs";
import {
  coachingRead,
  counterFor,
  conversions,
  reviewSide,
  scoringStory,
} from "../components/ParksideFootball/review.ts";

const idle = { x: 0, y: 0 };
const base = {
  quarter: 1,
  side: 0,
  down: 2,
  need: 15,
  line: 36,
  attack: 29,
  defense: 1,
  result: "sack",
  yards: -5,
  td: false,
};
function game(pro = true) {
  const g = newMatch(0, 75, pro);
  Object.assign(g, {
    kickoff: null,
    play: pro ? 54 : 2,
    coverage: pro ? 36 : 1,
    line: 25,
    target: 35,
  });
  formation(g);
  return g;
}
function finish(g) {
  for (let i = 0; i < 1500 && g.phase === "live"; i++) tick(g, idle, 1 / 60);
  assert.ok(["dead", "final"].includes(g.phase));
}

test("Both pages have valid route trees and only screens release the screen blockers", () => {
  for (const [family, ids] of proGroups[0].entries()) {
    for (const id of ids) {
      const g = game();
      choose(g, id);
      snap(g);
      assert.equal(g.play, id);
      assert.ok(Number.isFinite(g.throwAt));
      assert.equal(!!screenBlock(id, 8, 1), family === 5);
      if (proRun(id)) continue;
      for (const target of targets) {
        const path = routePoints(id, true, target);
        assert.ok(path.length > 1 && path.flat().every(Number.isFinite));
        assert.ok(Number.isFinite(route(g, target, 1).x));
      }
    }
  }
});
test("The full game log survives recovery and the five-read scouting window", () => {
  for (const pro of [true, false]) {
    let g = game(pro);
    for (let i = 0; i < 8; i++) {
      Object.assign(g, {
        kickoff: null,
        huddle: false,
        offense: 0,
        line: 25,
        target: 35,
        down: 1,
        play: pro ? 54 : 2,
      });
      formation(g);
      snap(g);
      finish(g);
      g = restoreDown(saveDown(g));
      assert.ok(g);
    }
    assert.equal(g.history[0].length, 5);
    assert.equal(g.log.reps.length, 8);
    assert.equal(
      reviewSide(g, 0).rows.reduce((sum, r) => sum + r.yards, 0),
      g.stats[0].yards,
    );
    assert.equal(reviewSide(g, 1), null);
  }
});
test("Older saves keep total stats without inventing a play history. Impossible report entries are rejected", () => {
  const g = game();
  snap(g);
  finish(g);
  const raw = JSON.parse(saveDown(g));
  raw.log.reps[0].defense = 999;
  assert.equal(restoreDown(JSON.stringify(raw)), null);
  delete raw.log;
  const restored = restoreDown(JSON.stringify(raw));
  assert.equal(restored.log.partial, true);
  assert.equal(restored.stats[0].snaps, 1);
  assert.match(scoringStory(restored, "Foxes"), /saved down/);
});
test("End-of-quarter scores include the conversion, while the drive log counts only the touchdown snap", () => {
  const g = game();
  Object.assign(g, {
    quarter: 4,
    clock: 0.001,
    line: 99,
    target: 100,
    play: 58,
  });
  formation(g);
  snap(g);
  g.attack[0].y = 101;
  tick(g, idle, 0.02);
  assert.equal(g.conversion, true);
  assert.equal(g.phase, "dead");
  nextDown(g);
  kickExtraPoint(g);
  for (let i = 0; i < 600 && g.phase === "live"; i++) {
    if (
      g.kick &&
      (g.kick.stage === "aim"
        ? Math.abs(g.kick.aim) < 0.05
        : g.kick.power > 0.93)
    )
      lockKick(g);
    tick(g, idle, 1 / 60);
  }
  assert.equal(g.phase, "final");
  assert.equal(g.score[0], 7);
  assert.deepEqual(g.log.points[0], [0, 0, 0, 7]);
  assert.equal(g.log.reps.length, 1);
  assert.equal(g.log.reps[0].td, true);
});
test("The report separates sacks, incompletions and interceptions from real yardage", () => {
  const g = game();
  g.play = 0;
  formation(g);
  snap(g);
  throwPass(g, 1);
  g.pass.inPosition = 0;
  g.defense[0].x = g.pass.end.x;
  g.defense[0].y = g.pass.end.y;
  finish(g);
  assert.equal(g.log.reps[0].result, "pick");
  assert.equal(g.log.reps[0].yards, 0);
  assert.equal(g.log.reps.length, 1);
  assert.equal(g.stats[1].picks, 1);
});
test("A counter on second and long can reach the marker and reopens that down without changing the report", () => {
  const g = game();
  g.log.reps.push(base);
  const { answer, drill } = reviewSide(g, 0);
  assert.ok(!proRun(answer));
  assert.ok(
    routePoints(answer, false, offense[answer].primary).some(
      (p) => p[1] >= base.need,
    ),
  );
  const p = practice(g, drill);
  choose(p, answer);
  assert.equal(p.line, base.line);
  assert.equal(p.down, 2);
  assert.equal(p.target, 51);
  assert.equal(p.coverage, 1);
  assert.equal(p.play, answer);
  snap(p);
  finish(p);
  nextDown(p);
  assert.equal(p.target, 51);
  assert.equal(p.log.reps.length, 0);
  assert.equal(g.log.reps.length, 1);
});
test("Each side gets a usable response to every opposing call, with no empty coaching prompt", () => {
  for (const pro of [true, false]) {
    const g = game(pro);
    for (const side of [0, 1])
      for (
        let i = 0;
        i < (pro ? (side ? offense.length : defense.length) : side ? 21 : 15);
        i++
      ) {
        const rep = {
          ...base,
          side,
          attack: side ? i : 0,
          defense: side ? 0 : i,
        };
        const { answer, drill } = counterFor(g, rep);
        assert.equal(drill.opposingCall, i);
        assert.ok(Number.isInteger(answer));
        const instruction = coachingRead(g, rep, answer);
        assert.ok(instruction.length > 5 && !instruction.includes("undefined"));
        if (pro) assert.ok(proBooks[side][answer][3].includes(i));
      }
  }
});
test("A late comeback, third-down conversions and opponent adjustments are computed from the right side", () => {
  const g = game();
  g.score = [17, 14];
  g.log.points = [
    [0, 7, 3, 7],
    [7, 7, 0, 0],
  ];
  assert.match(scoringStory(g, "Foxes"), /4-point deficit/);
  g.log.reps.push(
    { ...base, side: 1, down: 3, yards: 16, result: "catch" },
    { ...base, side: 1, down: 3, yards: 4, result: "catch" },
  );
  assert.equal(conversions(reviewSide(g, 1).rows, 3), "1/2");
  assert.equal(reviewSide(g, 0), null);
});
test("CPU remembers which answers failed against a repeated look without inspecting the pending call", () => {
  const g = game();
  g.history[0] = [{ attack: 29, defense: 1, yards: 6, target: 1 }];
  const neutral = callWeights(g, 1, true)[1];
  g.log.reps.push({ ...base, yards: 25, result: "catch" });
  const burned = callWeights(g, 1, true)[1];
  assert.ok(burned < neutral);
  choose(g, 66);
  assert.equal(callWeights(g, 1, true)[1], burned);
  g.log.reps = [base];
  assert.ok(callWeights(g, 1, true)[1] > neutral);
});
test("Pressure advice distinguishes our sacks allowed from their gains against our blitz", () => {
  const g = game();
  const blitz = defense.findIndex((d) => d.rush.length > 4);
  const sack = { ...base, defense: blitz };
  const gain = { ...sack, side: 1, result: "catch", yards: 16 };
  g.log.reps.push(sack, gain);
  assert.equal(reviewSide(g, 0).lesson, "");
  assert.equal(reviewSide(g, 1).lesson, "");
  g.log.reps.push(sack, gain);
  assert.match(reviewSide(g, 0).lesson, /outlet/);
  assert.match(reviewSide(g, 1).lesson, /coverage/);
});
