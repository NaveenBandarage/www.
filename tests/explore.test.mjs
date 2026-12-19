import assert from "node:assert/strict";
import { test } from "node:test";
import { Bone, Matrix4, PerspectiveCamera, Vector3 } from "three";
import { handleLens, handleStand } from "../components/Explore/grip.ts";
import { placeLabels } from "../components/Explore/mapLabels.ts";
import {
  R,
  along,
  frame,
  groundAt,
  inside,
  nearest,
  quarter,
  sightLine,
  start,
  stops,
  walk,
  waypoint,
} from "../components/Explore/navigation.ts";
import {
  conversation,
  followVisitor,
  residents,
} from "../components/Explore/residents.ts";
import {
  crossing,
  lane,
  passingOffset,
  period,
  walkingSignal,
} from "../components/Explore/sidewalk.ts";
import {
  jumpCycle,
  landing,
  pivot,
  steering,
  thumbstick,
} from "../components/Explore/steering.ts";
import {
  hipHeight,
  legPose,
  nextStride,
  runSpeed,
  segment,
  strideLength,
  supportTime,
  walkSpeed,
} from "../components/Explore/stride.ts";

test("every avenue reaches the adjacent intersection and loops back upright", () => {
  for (const { up } of stops)
    for (const { up: ahead } of stops) {
      if (ahead.dot(up)) continue;
      const pose = { up: up.clone(), ahead: ahead.clone() };
      for (let i = 1; i <= 4; i++) {
        for (let step = 0; step < 500; step++) walk(pose, 0, quarter / 500, []);
        assert.ok(pose.up.distanceTo(along(up, ahead, quarter * i)) < 1e-8);
        assert.ok(Math.abs(pose.ahead.dot(pose.up)) < 1e-10);
        assert.ok(Math.abs(pose.ahead.length() - 1) < 1e-10);
        if (i === 1) assert.equal(stops[nearest(pose.up)].up, ahead);
      }
      assert.ok(pose.ahead.distanceTo(ahead) < 1e-8);
    }
});

test("diagonal travel has no pole seam or change of heading after a lap", () => {
  const pose = start(),
    original = start();
  const stride = (Math.PI * 2 * R) / 2400 / Math.SQRT2;
  for (let i = 0; i < 2400; i++) walk(pose, -stride, stride, []);
  assert.ok(pose.up.distanceTo(original.up) < 1e-8);
  assert.ok(pose.ahead.distanceTo(original.ahead) < 1e-8);
});

test("a wall stops forward travel but allows sliding past its edge", () => {
  const pose = start(-0.65);
  const wall = {
    inverse: frame(stops[0].up, stops[1].up).invert(),
    width: 3,
    depth: 0.6,
    height: 4,
  };
  for (let i = 0; i < 100; i++) walk(pose, 0, 0.045, [wall]);
  assert.ok(pose.up.z * R > 0.53);
  for (let i = 0; i < 60; i++) {
    walk(pose, 0.045, 0.045, [wall]);
    assert.equal(
      inside(pose.up.clone().multiplyScalar(R), wall, 0.23999),
      false,
    );
  }
  assert.ok(pose.up.x * R > 2);
  assert.ok(pose.up.z < 0);
});

test("the supporting ankle tracks ground speed, with the sole touching through toe-off", () => {
  for (const speed of [
    0.45,
    0.6,
    0.88,
    1.22,
    walkSpeed,
    2.6,
    3,
    3.25,
    3.5,
    3.8,
    4.1,
    runSpeed,
  ]) {
    const support = supportTime(speed);
    for (let frame = 0; frame <= 120; frame++) {
      const phase = (support * frame) / 120;
      const { hip, knee, ankle } = legPose(phase, speed, -1, 0, 0);
      const roll = hip + knee + ankle;
      const z = -segment * (Math.sin(hip) + Math.sin(hip + knee));
      const y =
        hipHeight(phase, speed) -
        segment * (Math.cos(hip) + Math.cos(hip + knee));
      const sole =
        0.094 * Math.cos(roll) + Math.sin(roll) * (roll > 0 ? 0.077 : -0.193);
      assert.ok(Math.abs(y - sole) < 0.001);
      assert.ok(
        Math.abs(z - (phase - support / 2) * strideLength(speed)) < 0.001,
      );
    }
  }
});

test("the two legs alternate evenly and all joints wrap continuously", () => {
  for (const speed of [0, walkSpeed, 3.5, runSpeed]) {
    for (const phase of [0, 0.22, 0.5, 0.78]) {
      const left = legPose(phase, speed, -1, 0, 0);
      const right = legPose(phase + 0.5, speed, 1, 0, 0);
      for (const joint of Object.keys(left))
        assert.ok(Math.abs(left[joint] - right[joint]) < 1e-8);
    }
    const first = legPose(0, speed, -1, 0, 0);
    const last = legPose(0.999999, speed, -1, 0, 0);
    for (const joint of Object.keys(first))
      assert.ok(Math.abs(first[joint] - last[joint]) < 0.001);
  }
});

test("camera follow preserves the chosen direction through a sustained turn", () => {
  for (const hz of [30, 60, 90, 120]) {
    for (const side of [-1, 1]) {
      const controls = steering();
      let camera = 0;
      for (let i = 0; i < hz * 3; ++i) {
        const { x, y, yaw } = controls.step(side, 0, false, 1 / hz, false);
        if (i < hz * 0.12) assert.equal(Math.abs(yaw), 0);
        camera += yaw;
        assert.ok(
          Math.abs(Math.atan2(x, y) - camera - side * Math.PI * 0.5) < 1e-8,
        );
      }
      assert.ok(Math.abs(camera + side * Math.PI * 0.5) < 0.01);
      controls.step(0, 0, false, 1 / hz, false);
      const next = controls.step(0, 1, false, 1 / hz, false);
      assert.ok(next.x === 0 && next.y === 1);
      for (let i = 0; i < hz * 2; ++i) {
        assert.equal(
          Math.abs(controls.step(side, 0, true, 1 / hz, false).yaw),
          0,
        );
        assert.equal(
          Math.abs(controls.step(side, 0, false, 1 / hz, true).yaw),
          0,
        );
      }
    }
  }
});

test("no knee snap at heel strike, toe-off or intermediate sprint speeds", () => {
  const n = 1200;
  for (let speed = 1.42; speed <= 5; speed += 0.08) {
    const t = (speed / strideLength(speed)) * n;
    const frames = Array.from(
      { length: n },
      (_, i) => legPose(i / n, speed, -1, 0, 0).knee,
    );
    for (let i = 0; i < n; i++) {
      const prev = frames[(i + n - 1) % n],
        next = frames[(i + 1) % n];
      assert.ok(frames[i] < -0.1, "leg must retain a slight bend");
      assert.ok(Math.abs(next - frames[i]) * t < 30, "excessive angular speed");
      assert.ok(
        Math.abs(next + prev - 2 * frames[i]) * t < 2,
        "sudden change in angular speed",
      );
    }
  }
});

test("landing compression settles and preserves ground contact", () => {
  assert.ok(landing(0) === 0 && landing(0.068) > 0.09 && landing(0.5) === 0);
  for (let i = 0; i <= 60; i++) {
    const bend = landing(i / 100);
    const { hip, knee } = legPose(0, 0, 1, 0, 0, bend);
    const y =
      hipHeight(0, 0, bend) - segment * (Math.cos(hip) + Math.cos(hip + knee));
    assert.ok(Math.abs(y - 0.094) < 1e-5);
  }
});

test("every district has a reachable resident with changing directions", () => {
  assert.equal(residents.length, stops.length);
  assert.equal(new Set(residents.map((p) => p.name)).size, stops.length);
  for (const [i, resident] of residents.entries()) {
    const a = stops[i].up,
      b = stops[resident.toward].up;
    assert.equal(a.dot(b), 0);
    const local = along(a, b, resident.at, resident.side);
    assert.equal(nearest(local), i);
    assert.ok(local.distanceTo(along(a, b, resident.at)) * R < 2.76);
    assert.deepEqual(conversation(resident, false, false), [
      resident.hello,
      resident.hint,
    ]);
    assert.deepEqual(conversation(resident, true, true), [
      resident.again,
      resident.found,
    ]);
  }
});

test("landing on a low prop works on every side of the globe", () => {
  for (const { up } of stops) {
    const ahead = stops.find((s) => !s.up.dot(up)).up;
    const wall = {
      inverse: frame(up, ahead).invert(),
      width: 1.7,
      depth: 1.2,
      height: 0.9,
    };
    assert.equal(groundAt(up, [wall], 0), 0);
    const top = groundAt(up, [wall], 1.15);
    assert.ok(Math.abs(top - 0.9) < 1e-8);
    const side = along(up, ahead, 0.45);
    const h = groundAt(side, [wall], top);
    assert.ok(h > 0.9);
    assert.ok(
      Math.abs(side.multiplyScalar(R + h).applyMatrix4(wall.inverse).y - 0.9) <
        1e-8,
    );
    assert.equal(groundAt(along(up, ahead, 1), [wall], 1.15), 0);
  }
});

test("offset columns and platforms stay in their building's tangent frame", () => {
  for (const { up } of stops) {
    const ahead = stops.find((s) => !s.up.dot(up)).up;
    const base = frame(up, ahead).multiply(
      new Matrix4().makeTranslation(3.7, 0, 3.85),
    );
    const column = {
      inverse: base.clone().invert(),
      width: 0.62,
      depth: 0.6,
      height: 4.4,
    };
    const center = new Vector3(0, 0.35, 0).applyMatrix4(base);
    assert.ok(
      Math.abs(
        groundAt(center.clone().normalize(), [{ ...column, height: 0.35 }], 1) -
          (center.length() - R),
      ) < 1e-7,
    );
    const normal = new Vector3(-0.8, 0, 0.7).applyMatrix4(base).normalize();
    const actor = {
      up: normal,
      ahead: ahead.clone().projectOnPlane(normal).normalize(),
    };
    for (let i = 0; i < 40; i++) {
      walk(actor, 0.021, 0.013, [column]);
      assert.equal(
        inside(actor.up.clone().multiplyScalar(R), column, 0.2399),
        false,
      );
    }
    const local = actor.up
      .clone()
      .multiplyScalar(R)
      .applyMatrix4(column.inverse);
    assert.ok(local.z < 0.39 && local.x < -0.549);
  }
});

test("a rising shoe can climb a shallow step embedded in the globe", () => {
  const { up } = stops[0],
    ahead = stops[1].up;
  const tread = {
    inverse: frame(up, ahead).invert(),
    width: 9,
    depth: 9,
    height: -0.18,
    stair: true,
  };
  const normal = along(up, ahead, -4.4);
  assert.equal(groundAt(normal, [tread], 0, false), 0);
  const level = groundAt(normal, [tread], 0, true);
  assert.ok(level > 0.15 && level < 0.2);
  const toe = groundAt(along(up, ahead, -4.56), [tread], 0);
  assert.ok(toe > 0 && toe < level);
  assert.equal(groundAt(normal, [{ ...tread, height: 0.05 }], 0), 0);
});

test("a round ride leaves its corners open and lets a runner slide along the rim", () => {
  const up = stops[3].up,
    ahead = stops[5].up;
  const base = frame(up, ahead);
  const ride = {
    inverse: base.clone().invert(),
    width: 6,
    depth: 6,
    height: 4,
    round: true,
  };
  const point = (x, z) => new Vector3(x, 1, z).applyMatrix4(base);
  assert.equal(inside(point(2.5, 2.5), ride, 0.24), false);
  assert.equal(inside(point(1.8, 2.5), ride, 0.24), true);
  assert.equal(sightLine(point(2.5, 2.5), point(3.5, 2.5), ride, 0), 1);
  assert.ok(
    Math.abs(sightLine(point(0, 5), point(0, -5), ride, 0) - 0.2) < 1e-7,
  );
  const normal = point(0.5, 3.6).normalize();
  const pose = {
    up: normal,
    ahead: ahead.clone().projectOnPlane(normal).normalize(),
  };
  for (let k = 0; k < 130; k++) {
    walk(pose, 0.018, 0.029, [ride]);
    assert.equal(inside(normal.clone().multiplyScalar(R), ride, 0.2399), false);
  }
  assert.ok(normal.clone().multiplyScalar(R).applyMatrix4(ride.inverse).x > 3);
});

test("opposing sidewalks remain clear of cross traffic for a full light cycle", () => {
  const walkers = [
    [0, 1],
    [2, 1],
    [2, 0],
  ].flatMap(([a, b], i) =>
    [-1, 1].flatMap((dir, k) =>
      [0, 1, 2, 3].map((j) => ({
        ...walkingSignal(2 * i + k, quarter),
        a: stops[a].up,
        b: stops[b].up.clone().multiplyScalar(dir),
        offset: j * quarter,
      })),
    ),
  );
  let min = Infinity;
  for (let i = 0; i < period * 60; i++) {
    const positions = walkers.map(({ a, b, pace, delay, wait, offset }) => {
      const d = offset + crossing(i / 60 + delay, quarter, pace, wait).distance;
      return along(a, b, d, lane(d, quarter));
    });
    positions.forEach((p, k) => {
      for (let j = 0; j < k; j++)
        min = Math.min(min, p.distanceTo(positions[j]) * R);
    });
  }
  assert.ok(min > 0.72, "walkers passed within " + min + " metres");
});

test("thumb travel moves through a dead zone, walking band and full sprint", () => {
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8;
    const x = Math.sin(t),
      y = Math.cos(t);
    assert.deepEqual(thumbstick(x * 0.105, y * 0.105), { x: 0, y: 0, run: 0 });
    for (const scale of [0.18, 0.5, 0.64, 0.71, 0.78, 1.06, 1.35, 2.4]) {
      const axis = thumbstick(x * scale, y * scale);
      const length = Math.hypot(axis.x, axis.y);
      assert.ok(length <= 1 + 1e-8);
      assert.ok(Math.abs(x * axis.y - y * axis.x) < 0.00001);
      if (scale < 0.59) assert.ok(length < 1);
      else assert.ok(length > 0.99999);
      if (scale <= 0.72) assert.equal(axis.run, 0);
      else if (scale >= 1.24) assert.equal(axis.run, 1);
      else assert.ok(axis.run > 0 && axis.run < 1);
    }
  }
});

test("camera sight lines catch narrow poles and walls in any neighborhood", () => {
  for (const { up } of stops) {
    const ahead = stops.find((s) => up.dot(s.up) === 0).up;
    const m = frame(up, ahead);
    const block = {
      inverse: m.clone().invert(),
      width: 0.08,
      depth: 0.06,
      height: 2,
    };
    const from = up
      .clone()
      .multiplyScalar(R + 1.4)
      .addScaledVector(ahead, 1.596);
    const to = from.clone().addScaledVector(ahead, -3.7);
    assert.ok(
      Math.abs(sightLine(from, to, block, 0) - (1.596 - 0.03) / 3.7) < 1e-9,
    );
    const right = ahead.clone().cross(up);
    from.addScaledVector(right, 0.13);
    to.addScaledVector(right, 0.13);
    assert.equal(sightLine(from, to, block, 0.08), 1);
    assert.ok(sightLine(from, to, block, 0.12) < 0.5);
    from.addScaledVector(up, 0.8);
    to.addScaledVector(up, 0.8);
    assert.equal(sightLine(from, to, block, 0.3), 1);
    assert.equal(
      sightLine(up.clone().multiplyScalar(R + 0.92), to, block, 0),
      0,
    );
  }
});

test("walkers hold a passing side and make room for an approaching player", () => {
  for (const hz of [30, 60, 120])
    for (const preferred of [-1, 1]) {
      let shift = 0;
      const space = (d, sign) => (sign === preferred ? 1.17 : 0.19);
      for (let step = 0; step < 4 * hz; step++) {
        const prev = shift;
        const forward = 3 - (1.6 * step) / hz;
        const off = 0.09 * Math.sin((step / hz) * 5);
        shift = passingOffset(prev, forward, off, 1 / hz, space);
        assert.ok(Math.abs(shift - prev) * hz <= 1.901);
        assert.ok(shift * preferred >= 0);
        if (Math.abs(forward) < 0.25) assert.ok(Math.abs(shift - off) > 0.57);
      }
      assert.ok(Math.abs(shift) < 0.01);
    }
});

test("directions lead around the corners from either side of every avenue", () => {
  for (const { up: from } of stops)
    for (const { up: to } of stops) {
      if (from.dot(to) !== 0) continue;
      for (const side of [-3.77, 3.77])
        for (const [i, stop] of stops.entries()) {
          const up = along(from, to, 8, side);
          const pose = { up, ahead: to.clone().projectOnPlane(up).normalize() };
          const end =
            i === 0 ? along(stops[0].up, stops[1].up, 11.65, 0.56) : stop.up;
          for (let n = 0; n < 615 && up.distanceTo(end) * R > 1; n++) {
            const direction = waypoint(pose, i, end);
            pose.ahead.copy(direction).projectOnPlane(up).normalize();
            walk(pose, 0, 0.175, []);
          }
          assert.ok(up.distanceTo(end) * R <= 1, stop.name);
        }
    }
});

test("small globe labels leave the red pin and adjacent tokens tappable", () => {
  for (const [w, h] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [844, 390],
  ]) {
    const pin = { x: w / 2, y: h / 2, facing: 1 };
    const labels = [
      [0, 17],
      [90, 0],
      [-90, 0],
      [0, -94],
      [0, 94],
    ].map(([x, y], i) => ({
      x: x + w / 2,
      y: y + h / 2,
      facing: i === 0 ? 1 : 0,
    }));
    placeLabels(labels, pin, w, h);
    for (const [i, a] of labels.entries()) {
      assert.ok(a.y > 60 && a.y < h - 60);
      assert.ok(Math.abs(a.y - pin.y) >= 32 || Math.abs(a.x - pin.x) >= 75);
      for (const b of labels.slice(i + 1))
        assert.ok(Math.abs(a.y - b.y) >= 41 || Math.abs(a.x - b.x) >= 124);
    }
  }
});

test("jump is buffered just before landing, with grace only on a walk-off", () => {
  for (const hz of [90, 120, 144]) {
    const jumps = jumpCycle();
    const dt = 1 / hz;
    function ticks(seconds, grounded) {
      let launches = 0;
      for (let i = 0; i < Math.round(seconds * hz); i++)
        if (jumps.begin(dt, grounded, 0)) launches++;
      return launches;
    }
    ticks(0.4, true);
    ticks(0.06, false);
    jumps.press();
    assert.equal(ticks(0.02, false), 1);
    jumps.press();
    assert.equal(ticks(0.42, false), 0);
    assert.equal(ticks(0.14, true), 0);
    ticks(0.2, false);
    jumps.press();
    assert.equal(ticks(0.08, false), 0);
    assert.equal(ticks(0.24, true), 1);
    jumps.press();
    jumps.cancel();
    assert.equal(ticks(0.21, true), 0);
  }
});
test("the raised knee extends onto the leading heel regardless of launch phase", () => {
  for (const hz of [90, 120, 144, 240])
    for (const speed of [walkSpeed, runSpeed])
      for (let start = 0; start < 1; start += 0.071) {
        const jumps = jumpCycle();
        jumps.press();
        let phase = start,
          lift = 0,
          vertical = 0,
          grounded = true,
          landed = false,
          air = 0;
        const dt = 1 / hz;
        for (let j = 0; j < hz; j++) {
          if (jumps.begin(dt, grounded, phase)) {
            vertical = 6.6;
            grounded = false;
          }
          vertical -= 18 * dt;
          lift = Math.max(0, lift + vertical * dt);
          const impact = !grounded && lift === 0;
          grounded = lift === 0;
          if (grounded) vertical = 0;
          const pose = jumps.pose(dt, grounded, lift, vertical, impact);
          assert.ok(Math.abs(air - pose.air) <= dt * 15);
          air = pose.air;
          phase = nextStride(phase, dt * speed, speed, pose);
          if (impact) {
            const heel = pose.lead === -1 ? 0 : 0.5;
            const error = Math.abs(phase - heel);
            assert.ok(Math.min(error, 1 - error) < 0.028);
            landed = true;
          }
        }
        assert.ok(landed);
      }
});

function mannequin() {
  const hips = new Bone(),
    body = new Bone(),
    head = new Bone(),
    gear = new Bone();
  hips.position.y = 0.869;
  body.position.y = 0.075;
  head.position.set(0, 0.47, -0.014);
  hips.add(body);
  body.add(head, gear);
  const arms = [-1, 1].map((sign) => {
    const arm = new Bone(),
      elbow = new Bone(),
      strap = new Bone(),
      brush = new Bone();
    body.add(arm, strap);
    arm.add(elbow);
    elbow.add(brush);
    arm.position.set(0.181 * sign, 0.352, 0);
    elbow.position.y = -0.254;
    brush.position.y = -0.292;
    strap.position.set(0.116 * sign, 0.38, -0.111);
    return { sign, arm, elbow, strap, brush: sign > 0 ? brush : undefined };
  });
  return { hips, body, head, gear, arms };
}

test("both hands and the straps stay attached as the camera or binoculars lift", () => {
  for (const camera of [true, false]) {
    const { hips, head, gear, arms } = mannequin();
    for (let i = 0; i <= 180; i++) {
      const study = i / 180;
      head.rotation.set(0.09, Math.sin(i / 42) * 0.16, 0.03);
      handleLens(gear, head, arms, camera, study);
      hips.updateMatrixWorld(true);
      for (const { sign, elbow, strap } of arms) {
        const palm = elbow.localToWorld(new Vector3(0, -0.292, 0));
        const grip = gear.localToWorld(
          new Vector3(sign * 0.137, -0.019, -0.005),
        );
        assert.ok(palm.distanceTo(grip) < 0.001);
        const buckle = gear.localToWorld(
          new Vector3(sign * 0.098, 0.005, 0.023),
        );
        const end = strap.localToWorld(new Vector3(0, -0.33, 0));
        assert.ok(end.distanceTo(buckle) < 0.001);
      }
    }
    const viewfinder = head.worldToLocal(
      gear.localToWorld(
        new Vector3(0, camera ? 0.065 : 0, camera ? 0.05 : 0.098),
      ),
    );
    assert.ok(Math.abs(viewfinder.y - 0.105) < 0.002);
    assert.ok(viewfinder.z < -0.14 && viewfinder.z > -0.18);
    assert.ok(gear.quaternion.angleTo(head.quaternion) < 1e-5);
  }
});

test("working hands stay above the decks and the brush reaches the tilted canvas", () => {
  const { hips, body, arms } = mannequin();
  for (const job of ["artist", "dj"]) {
    for (let i = 0; i < 180; i++) {
      const t = i / 30;
      body.rotation.set(
        job === "dj" ? -0.21 : -0.04,
        0.04,
        0.028 * Math.sin(t * 5.55),
      );
      handleStand(job, hips, body, arms, t, 1);
      hips.updateMatrixWorld(true);
      if (job === "dj") {
        for (const { elbow } of arms) {
          const palm = elbow
            .localToWorld(new Vector3(0, -0.292, 0))
            .multiplyScalar(1.04);
          assert.ok(palm.y > 1.032 && palm.y < 1.13);
          assert.ok(palm.z < -0.298 && palm.z > -0.565);
        }
      } else {
        const tip = arms[1].brush
          .localToWorld(new Vector3(0, -0.231, 0))
          .multiplyScalar(1.01);
        const panel = tip
          .sub(new Vector3(0.34, 1.158, -0.641))
          .applyAxisAngle(new Vector3(0, 1, 0), 0.38);
        assert.ok(Math.abs(panel.x) < 0.325 && Math.abs(panel.y) < 0.235);
        assert.ok(panel.z > 0.002 && panel.z < 0.069);
      }
    }
  }
});

test("a head-on runner can pass a pedestrian where the curb narrows", () => {
  for (const hz of [30, 60, 120])
    for (const side of [-1, 1]) {
      let shift = 0;
      const space = (_, sign) => (sign === side ? 0.71 : 1.17);
      const relative = runSpeed + 1.67;
      for (let t = -0.61; t < 0.67; t += 1 / hz) {
        const forward = -relative * t;
        const offset = side * (0.27 - 0.45 * Math.min(1, Math.max(0, -t * 7)));
        shift = passingOffset(
          shift,
          forward * 0.623,
          offset,
          1 / hz,
          space,
          Math.max(0, -t * 1.67),
          1,
        );
        assert.ok(Math.hypot(shift - offset, forward) > 0.42);
        assert.ok(Math.abs(shift) <= space(0, Math.sign(shift)));
      }
    }
});

test("a reversal brakes into the pivot and turns the hips before pushing off", () => {
  for (const hz of [90, 120, 144, 240]) {
    for (const start of [0, 0.71, -1.74, Math.PI]) {
      let heading = start;
      const x = -Math.sin(start),
        y = -Math.cos(start);
      let drive = 0;
      for (let frame = 0; frame < hz * 0.35; frame++) {
        const step = pivot(heading, x, y, 1 / hz);
        assert.ok(step.drive >= drive - 1e-8);
        assert.ok(step.drive <= 1);
        assert.ok(Math.abs(Math.sin(step.angle - heading)) <= 14 / hz);
        if (frame === 0) assert.ok(step.drive < 0.2);
        if (Math.abs(step.turn) > Math.PI / 2) assert.ok(step.drive < 0.73);
        heading = step.angle;
        drive = step.drive;
      }
      assert.ok(x * Math.sin(heading) + y * Math.cos(heading) > 0.998);
      assert.equal(drive, 1);
      assert.ok(Math.abs(pivot(heading, 0, 0, 1 / hz).angle - heading) < 1e-8);
    }
  }
});

test("a local can follow a full circle behind the counter and resume work", () => {
  for (const hz of [30, 60, 120])
    for (const sign of [-1, 1]) {
      let angle = 0;
      for (let i = 0; i <= hz * 6; i++) {
        const phi = (sign * i * Math.PI) / (2 * hz);
        const dir = Math.atan2(Math.sin(phi), Math.cos(phi));
        const { hips, gaze } = followVisitor(angle, dir, 1, 1 / hz, false);
        assert.ok(Math.abs(Math.sin(hips - angle)) < 5.31 / hz);
        assert.ok(Math.abs(gaze) <= 0.68);
        assert.ok(Math.cos(hips + gaze - dir) > 0.98);
        assert.ok(Math.abs(hips) <= Math.PI);
        angle = hips;
      }
      for (let i = 0; i < hz * 2; i++)
        angle = followVisitor(angle, Math.PI, 0, 1 / hz, false).hips;
      assert.ok(Math.abs(angle) < 0.001);
    }
});

test("after a pickup, every marked stop leads back into talking range", () => {
  for (const [i, person] of residents.entries()) {
    const corner = stops[i].up;
    const door = along(corner, stops[person.toward].up, person.at, person.side);
    for (const { up: other } of stops) {
      if (other.dot(corner) !== 0) continue;
      for (const [at, side] of [
        [0, 0],
        [8, -2],
        [8, 2],
        [17, 0],
      ]) {
        const up = along(corner, other, at, side);
        const pose = {
          up,
          ahead: other.clone().projectOnPlane(up).normalize(),
        };
        let distance = up.distanceTo(door) * R;
        for (let n = 0; n < 400 && distance >= 2.62; n++) {
          const goal = waypoint(pose, i, door);
          pose.ahead.copy(goal).projectOnPlane(up).normalize();
          walk(pose, 0, 0.12, []);
          distance = up.distanceTo(door) * R;
        }
        assert.ok(distance < 2.62, person.name);
      }
    }
    assert.deepEqual(conversation(person, true, false), [
      person.hello,
      person.found,
    ]);
    assert.deepEqual(conversation(person, false, true), [
      person.again,
      person.hint,
    ]);
  }
});

test("globe labels stay apart while spinning from portrait to landscape", () => {
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [844, 390],
    [1512, 772],
  ]) {
    const camera = new PerspectiveCamera(
      width / height < 0.85 ? 68 : 59,
      width / height,
      0.055,
      350,
    );
    const halfFov = (camera.fov * Math.PI) / 360;
    const distance =
      52 / Math.sin(Math.atan(Math.tan(halfFov) * Math.min(1, camera.aspect)));
    const project = (axis, radius) => {
      const p = axis.clone().multiplyScalar(radius).project(camera);
      return {
        x: ((p.x + 1) * width) / 2,
        y: ((1 - p.y) * height) / 2,
        facing: axis.dot(camera.position) / distance,
      };
    };
    for (let i = 0; i < 160; i++) {
      camera.rotation.set(i * 0.037, i * 0.084, i * 0.012);
      camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion);
      camera.updateMatrixWorld();
      const points = stops.map(({ up }) => project(up, R + 6));
      const here = project(start().up, R + 2);
      here.facing -= R / distance;
      placeLabels(points, here, width, height);
      const labels = points.filter((p) => p.facing > -0.125);
      const compact = width <= 720 || height <= 520;
      for (const [j, p] of labels.entries()) {
        assert.ok(p.y >= 60 && p.y <= height - 60);
        assert.ok(
          p.x >= (compact ? 65 : 83) && width - p.x >= (compact ? 65 : 83),
        );
        for (const other of labels.slice(j + 1)) {
          assert.ok(
            Math.abs(p.x - other.x) >= (compact ? 121 : 150) ||
              Math.abs(p.y - other.y) >= 40,
          );
        }
      }
    }
  }
});
