import { Group, MathUtils, Matrix4, Vector3 } from "three";
import { along, Block, frame, R, stops } from "./navigation";
import type { streetShadows } from "./shadows";
import { artistStand } from "./fixtures";
import { createPlayer } from "./player";
import { residents, followVisitor } from "./residents";
import { Sketch, pen, paper, print } from "./ink";

const { smoothstep, damp } = MathUtils;
const center = new Vector3();

function recordTable() {
  const s = new Sketch();
  const pine = "#915746",
    white = "#e8ded2";
  s.box([0, 0.9, 0], [1.48, 0.093, 0.56], pine);
  for (const side of [-1, 1]) {
    s.box([side * 0.61, 0.44, 0], [0.062, 0.92, 0.44], pen);
    s.box([side * 0.476, 0.976, 0], [0.47, 0.082, 0.45], white);
    s.cylinder([side * 0.476, 1.025, 0], 0.374, 0.021, pen);
    s.cylinder([side * 0.476, 1.04, 0], 0.112, 0.023, "#f9623c");
    s.cylinder([side * 0.476, 1.052, 0], 0.017, 0.037, white);
    s.box([side * 0.65, 1.047, 0.08], [0.023, 0.025, 0.217], white, [
      0,
      side * 0.36,
      0,
    ]);
    // Speaker cones face the street (-Z).
    s.box([side * 0.55, 0.44, 0], [0.37, 0.81, 0.45], "#475263");
    for (const y of [0.27, 0.641]) {
      s.cylinder([side * 0.55, y, -0.228], y > 0.6 ? 0.177 : 0.299, 0.04, pen, [
        Math.PI * 0.5,
        0,
        0,
      ]);
      s.cylinder([side * 0.55, y, -0.25], 0.084, 0.03, "#9b9787", [
        Math.PI * 0.5,
        0,
        0,
      ]);
    }
  }
  s.box([0, 0.981, 0], [0.401, 0.085, 0.425], pen);
  for (let i = -2; i <= 2; i++) {
    s.box([i * 0.066, 1.031, 0.032], [0.008, 0.011, 0.232], white);
    s.box(
      [i * 0.066, 1.046, 0.032 + Math.sin(i * 2.3) * 0.085],
      [0.044, 0.023, 0.026],
      i === 0 ? "#ff6252" : white,
    );
    s.cylinder([i * 0.066, 1.043, -0.151], 0.04, 0.039, "#eab547");
  }
  s.box([0, 0.618, -0.242], [0.727, 0.567, 0.049], "#f4bd52", [0, 0, -0.047]);
  s.decal(
    print("SIDE B", "#155459", paper, 256, 96),
    [0, 0.731, -0.272],
    0.677,
    0.261,
    [0, Math.PI, 0.047],
  );
  s.decal(
    print("RECORDS", "#f4bd52", pen, 272, 80),
    [0, 0.5, -0.273],
    0.672,
    0.196,
    [0, Math.PI, 0.047],
  );
  return s.finish();
}

export function locals(
  world: Group,
  blocks: Block[],
  shadows?: ReturnType<typeof streetShadows>,
) {
  const cast = residents.map((person, i) => {
    const origin = stops[i].up;
    const normal = along(
      origin,
      stops[person.toward].up,
      person.at,
      person.side,
    );
    const front = origin.clone().projectOnPlane(normal).normalize();
    // Angle the booth towards the open lane on St Marks.
    if (i === 0) front.applyAxisAngle(normal, -0.43);
    const side = front.clone().cross(normal);
    const m = frame(normal, front);
    const actor = createPlayer(person.role);
    actor.mesh.applyMatrix4(m);
    actor.mesh.scale.setScalar(person.height);
    world.add(actor.mesh);
    blocks.push({
      inverse: m.clone().invert(),
      width: 0.54,
      depth: 0.48,
      height: 1.79,
    });
    if (person.role === "artist") {
      const stand = artistStand();
      const easel = m
        .clone()
        .multiply(new Matrix4().makeTranslation(0.34, 0, -0.641));
      easel.multiply(new Matrix4().makeRotationY(-0.38));
      stand.applyMatrix4(easel);
      shadows?.box(easel, 0.64, 0.205, 1.45);
      world.add(stand);
      blocks.push({
        inverse: easel.clone().invert(),
        width: 0.656,
        depth: 0.24,
        height: 1.438,
      });
    }
    if (i === 0) {
      const booth = recordTable();
      const table = m
        .clone()
        .multiply(new Matrix4().makeTranslation(0, 0, -0.464));
      booth.applyMatrix4(table);
      shadows?.box(table, 1.48, 0.59, 1.04);
      world.add(booth);
      blocks.push({
        inverse: table.clone().invert(),
        width: 1.47,
        depth: 0.56,
        height: 1.05,
      });
    }
    return {
      person,
      actor,
      normal,
      front,
      side,
      angle: 0,
      gaze: 0,
      greeting: 0,
      attention: 0,
      speech: 0,
      elapsed: 0,
      close: false,
    };
  });
  let elapsed = 0;
  function nearestResident(up: Vector3) {
    return cast.findIndex(
      ({ normal }) => up.distanceToSquared(normal) < (2.76 / R) ** 2,
    );
  }
  function update(
    up: Vector3,
    dt: number,
    zoom: number,
    reduced: boolean,
    speaker: number,
    talking: boolean,
  ) {
    if (!reduced) elapsed += dt;
    for (const [i, p] of cast.entries()) {
      const { actor, normal, front, side } = p;
      const d = normal.distanceTo(up) * R;
      actor.mesh.visible = d < 23 && zoom < 0.39;
      if (!actor.mesh.visible) continue;
      const active = speaker === i;
      const target = active ? 1 : 1 - smoothstep(d, 2.7, 4.9);
      const look = center.copy(up).projectOnPlane(normal);
      const dir = Math.atan2(look.dot(side), look.dot(front));
      const facing = followVisitor(p.angle, dir, target, dt, reduced);
      p.angle = facing.hips;
      p.gaze = reduced ? facing.gaze : damp(p.gaze, facing.gaze, 16, dt);
      p.attention = reduced ? target : damp(p.attention, target, 7, dt);
      if (d < 3.8 && !p.close) {
        p.close = true;
        p.elapsed = 0;
      }
      if (d > 5) p.close = false;
      p.elapsed += dt;
      p.speech = reduced
        ? 0
        : damp(p.speech, active && talking ? 1 : 0, 11, dt);
      const wave =
        reduced || active || !p.close
          ? 0
          : smoothstep(p.elapsed, 0, 0.29) *
            (1 - smoothstep(p.elapsed, 0.76, 1.26));
      p.greeting = reduced ? 0 : damp(p.greeting, wave, 15, dt);
      actor.draw({
        angle: p.angle,
        time: elapsed + i * 2.49,
        gaze: p.gaze,
        engaged: p.attention,
        speech: p.speech,
        greeting: p.greeting,
      });
    }
  }
  return {
    cast,
    nearestResident,
    update,
    dispose: () => cast.forEach(({ actor }) => actor.dispose()),
  };
}
