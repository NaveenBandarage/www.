import {
  coverDistance,
  dismissPlayer,
  dismissSheet,
  playerPull,
  releaseStep,
} from "../components/Closed/coverMotion";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "bun:test";
import {
  dayKey,
  moods,
  moodGroups,
  moodIndex,
  checkInDay,
  shiftDay,
  phase,
  phaseName,
  streak,
} from "../components/Closed/journal";
import guides from "../components/Closed/guides.json";
import { guideMixes, pairings } from "../components/Closed/guideMixes";
import { example, prepareVoice } from "../components/Closed/voice";
import { spatialPosition } from "../components/Closed/audio";
import { loopBounds, readPadding } from "../components/Closed/loop";
import {
  limit,
  layerKey,
  nextCopy,
  place,
  diameter,
  resizedVolume,
  popularPresets,
  referenceListens,
  presets,
  readMix,
  sounds,
  vibes,
} from "../components/Closed/library";

import {
  parseRooms,
  sameMix,
  sharedMix,
  shareHash,
} from "../components/Closed/rooms";

test("every wheel sound has a local loop and every loop is reachable", () => {
  const names = Object.keys(sounds).sort();
  assert.deepEqual([...new Set(Object.values(vibes).flat())].sort(), names);
  assert.deepEqual(
    readdirSync(new URL("../public/closed/sounds", import.meta.url))
      .filter((f) => f.endsWith(".mp3"))
      .sort(),
    names.map((name) => name + ".mp3"),
  );
});

test("built-in mixes round-trip through shared links without losing layers", () => {
  for (const { name, layers } of presets) {
    assert.ok(name && layers.length > 0);
    assert.deepEqual(sharedMix(shareHash(layers, name)), { name, layers });
  }
});

test("a malformed saved or shared mix cannot load arbitrary audio or reuse a layer ID", () => {
  const layer = { sound: "ocean", x: -30, y: 105, volume: 120 };
  assert.deepEqual(
    readMix([
      null,
      {},
      layer,
      layer,
      { ...layer, sound: "constructor" },
      { ...layer, sound: "../../other" },
      { ...layer, sound: "fire", volume: Infinity },
      { ...layer, sound: "waves", x: "12" },
    ]),
    [{ sound: "ocean", x: 0, y: 100, volume: 100 }],
  );
  assert.deepEqual(readMix(Array(limit + 1).fill(layer)), []);
  assert.deepEqual(readMix(null), []);
});

test("popular rooms use the same recipes as the full collection", () => {
  assert.equal(new Set(presets.map((p) => p.name)).size, 14);
  assert.ok(presets.every((p) => referenceListens.has(p)));
  assert.equal(new Set(popularPresets).size, 10);
  assert.ok(popularPresets.every((p) => presets.includes(p)));
  const rain = presets.find((p) => p.name === "prayers in/to the rain");
  assert.equal(rain.layers.filter((l) => l.sound === "rain-bed").length, 2);
  for (const p of presets) {
    assert.equal(new Set(p.layers.map(layerKey)).size, p.layers.length);
  }
});

test("independent copies use the first free slot after removal", () => {
  const a = place([], "ocean", 5, 90);
  const b = place([a], "ocean", 65, 55);
  const c = place([a, b], "ocean", 45, 40);
  assert.deepEqual([a, b, c].map(layerKey), ["ocean-0", "ocean-1", "ocean-2"]);
  assert.equal(nextCopy([a, c], "ocean"), 1);
  assert.equal(nextCopy([a, b, c], "fire"), 0);
  assert.equal(
    readMix([
      b,
      c,
      { ...a, copy: -1 },
      { ...a, copy: limit },
      { ...a, copy: 1.4 },
    ]).length,
    2,
  );
  assert.ok(diameter({ ...a, volume: 10 }) < diameter(a));
  assert.ok(a.aspect >= 0.6 && a.aspect <= 1.65);
});

test("a mix copied after a drag is recognized even after URL rounding", () => {
  const a = place([], "fire", 17.2999105, 62.87);
  const b = place([a], "fire", 55, 70);
  const name = "Rain + fire 🌊 & night #2";
  const mix = sharedMix(shareHash([a, b], name));
  assert.equal(mix.name, name);
  assert.equal(mix.layers[0].x, 17.3);
  assert.equal(mix.layers[0].y, 62.9);
  assert.ok(sameMix([a, b], mix.layers));
  for (const change of [
    { volume: 20 },
    { y: 60 },
    { aspect: 0.1 },
    { sound: "ocean" },
    { copy: 3 },
  ]) {
    assert.ok(!sameMix([a, { ...b, ...change }], mix.layers));
  }
});

test("a broken link leaves the room alone and never resolves unknown sounds", () => {
  for (const hash of [
    "",
    "#bad",
    "#mix=%",
    "\u0023mix=null",
    "#mix=1",
    "#mix=%5B%5D",
    "#mix=" + "x".repeat(12000),
  ]) {
    assert.equal(sharedMix(hash), null);
  }
  assert.equal(
    sharedMix(shareHash([{ sound: "__proto__", x: 10, y: 10, volume: 5 }], "")),
    null,
  );
});

test("v1 presets load without aspect or copy fields, invalid records are skipped", () => {
  const layer = { sound: "ocean", x: 22, y: 80, volume: 41 };
  const name = "a" + "🌊".repeat(50);
  const rooms = parseRooms([
    null,
    3,
    { name: "  ", layers: [layer] },
    { name: 2, layers: [layer] },
    { name: "  Morning   ", layers: [layer] },
    { name, layers: [{ ...layer, aspect: 99 }] },
  ]);
  assert.deepEqual(rooms[0], { name: "Morning", layers: [layer] });
  assert.equal(rooms.length, 2);
  assert.equal(rooms[1].name, "a" + "🌊".repeat(43));
  assert.equal(rooms[1].layers[0].aspect, 2);
  assert.deepEqual(parseRooms({}), []);
});

test("all recordings loop over the same samples with padded and gapless decoders", () => {
  for (const name of Object.keys(sounds)) {
    const bytes = readFileSync(
      new URL(`../public/closed/sounds/${name}.mp3`, import.meta.url),
    );
    const padding = readPadding(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    );
    assert.ok(padding, name);
    const { samples, before, after } = padding;
    assert.ok(before > 0 && after > 0);
    const padded = loopBounds({ length: samples, sampleRate: 24000 }, padding);
    const trimmed = loopBounds(
      { length: samples - before - after, sampleRate: 24000 },
      padding,
    );
    assert.equal(trimmed.start, 0);
    assert.ok(Math.abs(padded.end - padded.start - trimmed.end) < 1e-9);
    if (name === "ocean") assert.equal(trimmed.end, 55);
  }
  assert.equal(readPadding(new ArrayBuffer(0)), null);
  assert.deepEqual(loopBounds({ length: 48000, sampleRate: 24000 }, null), {
    start: 0,
    end: 2,
  });
});

test("rim drag inverts the area curve and respects both volume limits", () => {
  const layer = place([], "ocean", 50, 50);
  const radius = diameter(layer) * 300;
  const next = resizedVolume(layer.volume, radius, -radius / 2);
  assert.equal(next, 15);
  assert.equal(diameter({ ...layer, volume: next }) * 300, radius / 2);
  assert.equal(resizedVolume(60, radius, -radius * 3), 1);
  assert.equal(resizedVolume(60, radius, 2 * radius), 100);
});

test("pan stays symmetric and height changes tone independently", () => {
  assert.deepEqual(spatialPosition({ x: 50, y: 50 }), { pan: 0, treble: 0 });
  const left = spatialPosition({ x: 7.5, y: 20 });
  const right = spatialPosition({ x: 92.5, y: 80 });
  assert.equal(left.pan, -right.pan);
  assert.equal(left.treble, -right.treble);
  const ratio = 1 / Math.tan(((left.pan + 1) * Math.PI) / 4);
  assert.ok(ratio > 2.1 && ratio < 2.3);
});

test("the practice calendar follows local days across month and year boundaries", () => {
  const now = new Date(2027, 0, 1, 0, 2);
  assert.equal(dayKey(shiftDay(now, -1)), "2026-12-31");
  assert.equal(dayKey(shiftDay(new Date(2028, 1, 28, 23), 1)), "2028-02-29");
  const entries = {
    "2027-01-01": { mood: "Calm" },
    "2026-12-31": { practices: ["Sound room", "Circular breath"] },
    "2026-12-30": { practices: ["Zen garden"] },
    "2026-12-28": { practices: ["Zen garden"] },
  };
  assert.equal(streak(entries, now), 2);
  assert.equal(streak(entries, shiftDay(now, 1)), 0);
  assert.equal(
    streak({ ...entries, "2027-01-01": { practices: ["Zen garden"] } }, now),
    3,
  );
});
test("the recording date has a waxing crescent and the orbit wraps each lunar month", () => {
  const date = new Date(2026, 11, 14);
  assert.equal(phaseName(date), "Waxing crescent");
  for (let n = -38; n < 38; n++) {
    const p = phase(shiftDay(date, n));
    assert.ok(p >= 0 && p < 1);
  }
});

test("the feeling dial wraps at the seam and preserves earlier check-ins", () => {
  assert.equal(moods.length, new Set(moods).size);
  assert.equal(moodIndex(-1), moods.length - 1);
  assert.equal(moodIndex(2 * moods.length + 0.4), 0);
  assert.equal(moodIndex(moods.length - 0.4), 0);
  for (const label of ["Calm", "Energized", "Restless", "Tired", "Unsure"])
    assert.ok(moods.includes(label));
  for (const group of moodGroups) {
    assert.equal(group.labels.length, moods.length / moodGroups.length);
    assert.ok(group.level >= 0 && group.level <= 4);
  }
});

test("the check-in day counts previous mood entries once, excluding practices and future dates", () => {
  const journal = {
    "2026-12-30": { mood: "Calm", practices: ["Zen garden"] },
    "2026-12-31": { practices: ["Zen garden"] },
    "2027-01-01": { mood: "Restless" },
    "2027-01-03": { mood: "Quiet" },
  };
  assert.equal(checkInDay({}, new Date(2027, 0, 1)), 1);
  assert.equal(checkInDay(journal, new Date(2027, 0, 1)), 2);
  assert.equal(checkInDay(journal, new Date(2027, 0, 2)), 3);
});

test("voice cues preserve inline pauses and ignore empty lines", () => {
  assert.deepEqual(
    prepareVoice(" Settle in.\r\n \n Breathe. <p:900> Rest.", "thinking", 5),
    {
      lines: ["Settle in.", "Breathe. <p:900> Rest."],
      tone: "thinking",
      gap: 5,
    },
  );
  assert.equal(prepareVoice(example, "normal", 2).lines.length, 5);
});
test("the voice renderer only accepts bounded spoken cues, tones and gaps", () => {
  for (const text of [
    "",
    "  ",
    "<p:500>",
    "a".repeat(151),
    "Hi.\n".repeat(9),
    "a\n".repeat(301),
    "Hi <p:1>",
  ]) {
    assert.throws(() => prepareVoice(text, "normal", 2));
  }
  assert.throws(() => prepareVoice("Hello", "constructor", 2));
  assert.throws(() => prepareVoice("Hello", "thinking", 3000));
});

test("the practice covers take the short route in both directions and across wraps", () => {
  assert.equal(coverDistance(4, 0, 5), -1);
  assert.equal(coverDistance(0, 4, 5), 1);
  assert.equal(coverDistance(2, 13, 5), -1);
  assert.equal(coverDistance(0, -1.25, 5), 1.25);
  assert.equal(coverDistance(0, 4.75, 5), 0.25);
});

test("a short drag settles back, a flick or deliberate pull changes one practice", () => {
  assert.equal(releaseStep(0.1, 220), 0);
  assert.equal(releaseStep(-0.1, -580), -1);
  assert.equal(releaseStep(0.45, 0), 1);
  assert.equal(releaseStep(-0.6, 610), 1);
});

test("the player tracks a pull directly and resists very long drags", () => {
  assert.equal(playerPull(-25, 800), 0);
  assert.equal(playerPull(90, 800), 90);
  assert.equal(playerPull(200, 800), 200);
  assert.equal(playerPull(400, 800), 300);
  assert(playerPull(800, 800) < 400);
});

test("a player dismisses on a long pull or quick flick, but not jitter or reversal", () => {
  assert.equal(dismissPlayer(6, 2400, 844), false);
  assert.equal(dismissPlayer(45, 0, 844), false);
  assert.equal(dismissPlayer(45, 900, 844), true);
  assert.equal(dismissPlayer(165, 0, 844), true);
  assert.equal(dismissPlayer(240, -650, 844), false);
  assert.equal(dismissPlayer(85, 0, 390), true);
});

test("sheets follow a flick and allow an upward reversal before release", () => {
  assert.equal(dismissSheet(5, 1800, 844), false);
  assert.equal(dismissSheet(55, 1000, 844), true);
  assert.equal(dismissSheet(230, 0, 844), true);
  assert.equal(dismissSheet(230, -600, 844), false);
  assert.equal(dismissSheet(120, 0, 340), true);
});

test("every original has a local recording, timed prompts and a spatial mix", () => {
  assert.deepEqual(
    new Set(guides.map((g) => g.mode)),
    new Set(["Meditate", "Breathe", "Move", "Sound"]),
  );
  assert.equal(new Set(guides.map((g) => g.id)).size, guides.length);
  for (const guide of guides) {
    const file = new URL(
      `../public/closed/guides/${guide.id}.mp3`,
      import.meta.url,
    );
    assert.ok(readFileSync(file).length > 10000, guide.id);
    let previous = -1;
    assert.ok(guide.cues.length > 1);
    for (const [at, cue] of guide.cues) {
      assert.ok(
        at > previous && at < guide.duration * 60 && cue.trim(),
        guide.id,
      );
      previous = at;
    }
    const { layers } = pairings[guide.id];
    assert.ok(layers.length > 1);
    assert.equal(readMix(layers).length, layers.length);
  }
});

test("guided playback can switch to the room and saved mixes without duplicating a layout", () => {
  const room = { name: "", layers: [place([], "waves", 17, 24)] };
  const saved = { name: "Rain", layers: [place([], "rain-bed", 32, 59)] };
  const mixes = guideMixes(room, [saved, { ...room, name: "Saved waves" }]);
  assert.equal(mixes.filter((m) => sameMix(m.layers, room.layers)).length, 1);
  assert.ok(mixes.includes(saved));
  assert.ok(mixes.includes(pairings.here));
});
