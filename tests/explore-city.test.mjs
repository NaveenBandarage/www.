import { test } from "bun:test";
import assert from "node:assert/strict";
import {
  Matrix4,
  PerspectiveCamera,
  Raycaster,
  Texture,
  Vector3,
  ShaderLib,
} from "three";
import { shopsBuilder } from "../components/Explore/architecture";
import { shops } from "../components/Explore/storefront";
import { glaze, streetscape } from "../components/Explore/glass";
import { cab, cabWindows } from "../components/Explore/cab";
import { Sketch, paint } from "../components/Explore/ink";
import { buildCity } from "../components/Explore/city";
import { locals } from "../components/Explore/locals";
import { citySky } from "../components/Explore/sky";
import { streets } from "../components/Explore/streets";
import {
  R,
  stops,
  along,
  frame,
  quarter,
  inside,
  sightLine,
  groundAt,
  waypoint,
  walk,
} from "../components/Explore/navigation";
import { lane } from "../components/Explore/sidewalk";

// Exercise the real geometry without a GPU. Only the paint commands are
// discarded, so these checks include every prop added to the city builder.
function geometryOnly(build) {
  const previous = [globalThis.document, globalThis.Path2D];
  const brush = new Proxy(
    {},
    {
      get(_, key) {
        if (key === "measureText") return () => ({ width: 100 });
        if (key === "createLinearGradient")
          return () => ({ addColorStop() {} });
        return () => {};
      },
    },
  );
  try {
    globalThis.document = {
      createElement: () => ({ getContext: () => brush }),
    };
    globalThis.Path2D = class {
      lineTo() {}
      closePath() {}
    };
    return build();
  } finally {
    for (const [i, key] of ["document", "Path2D"].entries()) {
      if (previous[i] === undefined) delete globalThis[key];
      else globalThis[key] = previous[i];
    }
  }
}
const { blocks, steps, shadows, world, tokenPositions, pieces } =
  geometryOnly(buildCity);
const neighbors = geometryOnly(() => locals(world, blocks, shadows));

test("new street furniture leaves all six pedestrian circuits open", () => {
  for (const [a, b] of [
    [0, 1],
    [2, 1],
    [2, 0],
  ]) {
    for (const dir of [-1, 1]) {
      const end = stops[b].up.clone().multiplyScalar(dir);
      for (let k = 0; k < 1600; k++) {
        const d = (quarter * k) / 400;
        const feet = along(
          stops[a].up,
          end,
          d,
          lane(d, quarter),
        ).multiplyScalar(R);
        const hit = blocks.find((block) => inside(feet, block, 0.25));
        assert.ok(!hit, `Route ${a},${b} direction ${dir} blocked at ${d}m`);
      }
    }
  }
});

test("the compass leads out of courtyards, across the span and into talking range", () => {
  // Use real colliders, including the residents' props. Check both kinds
  // of destination selectable on the globe, before and after a pickup.
  for (const [district, exit, forward, side] of [
    [0, 1, 15.825, 5.5],
    [0, 4, 15.65, -5.4],
    [4, 5, 21.99, 2],
    [3, 5, 16.9, 5.1],
    [1, 2, 16, 5.4],
    [5, 3, 15.62, 5.19],
  ]) {
    const start = along(stops[district].up, stops[exit].up, forward, side);
    assert.ok(
      !blocks.some((block) =>
        inside(start.clone().multiplyScalar(R), block, 0.24),
      ),
    );
    for (const [k, token] of tokenPositions.entries()) {
      for (const [end, radius] of [
        [token, 1.08],
        [neighbors.cast[k].normal, 2.62],
      ]) {
        const pose = {
          up: start.clone(),
          ahead: stops[exit].up.clone().projectOnPlane(start).normalize(),
        };
        for (
          let frame = 0;
          frame < 2600 && pose.up.distanceTo(end) * R >= radius;
          frame++
        ) {
          pose.ahead
            .copy(waypoint(pose, k, end))
            .projectOnPlane(pose.up)
            .normalize();
          walk(pose, 0, 0.05, blocks);
        }
        assert.ok(
          pose.up.distanceTo(end) * R < radius,
          `Failed to reach ${stops[k].name} from ${stops[district].name}`,
        );
      }
    }
  }
});

function climbAndDescend(base, offset, z, minimumHeight) {
  const up = new Vector3(
    offset,
    Math.sqrt(R * R - z * z - offset * offset) - R,
    z,
  )
    .applyMatrix4(base)
    .normalize();
  const pose = {
    up,
    ahead: new Vector3(0, 0, -1)
      .transformDirection(base)
      .projectOnPlane(up)
      .normalize(),
  };
  let h = 0,
    peak = 0;
  for (let k = 0; k < 240; k++) {
    walk(pose, 0, k < 120 ? 0.022 : -0.022, blocks, h);
    const next = groundAt(up, blocks, h);
    assert.ok(Math.abs(h - next) < 0.14, `Abrupt step from ${h} to ${next}`);
    h = next;
    peak = Math.max(h, peak);
  }
  assert.ok(peak > minimumHeight, `Reached only ${peak}m`);
  assert.equal(h, 0);
}

test("both lookout entrances allow a continuous walk up and back down", () => {
  const terrace = steps.find((b) => b.height > 1);
  for (const face of [0, 3]) {
    const base = terrace.inverse
      .clone()
      .invert()
      .multiply(new Matrix4().makeRotationY((face * Math.PI) / 2));
    for (const offset of [-0.77, 0, 0.77])
      climbAndDescend(base, offset, 5.61, 1.17);
  }
});

test("the gaps between the library columns stay accessible on every face", () => {
  const library = steps.find((b) => b.width > 8 && b.depth === b.width);
  for (const face of [0, 1, 2, 3]) {
    const base = library.inverse
      .clone()
      .invert()
      .multiply(new Matrix4().makeRotationY((face * Math.PI) / 2));
    for (const x of [-2.04, 0, 2.04]) climbAndDescend(base, x, 5.33, 0.35);
  }
});

test("both brownstone staircases stay walkable between the handrails", () => {
  const firstSteps = steps.filter((b) => b.width === 1.76 && b.height < -0.38);
  assert.equal(firstSteps.length, 2);
  for (const block of firstSteps) {
    // Recover the original tangent frame from the offset bottom step.
    const base = block.inverse.clone().invert();
    const center = new Vector3(0, 1, 0)
      .transformDirection(base)
      .multiplyScalar(R);
    base.setPosition(center);
    for (const x of [-0.4, 0, 0.4]) climbAndDescend(base, x, 5.94, 0.85);
  }
});

test("each tire meets the curved road without the fender sinking through it", () => {
  const taxi = geometryOnly(() => {
    const s = new Sketch();
    cab(
      s,
      paint(16, 16, () => {}),
    );
    return s.finish();
  });
  const lowest = [Infinity, Infinity, Infinity, Infinity];
  const v = new Vector3();
  taxi.traverse((child) => {
    if (!child.isMesh || child.material.map) return;
    const points = child.geometry.attributes.position;
    for (let j = 0; j < points.count; j++) {
      v.fromBufferAttribute(points, j);
      const wheel = Number(v.x > 0) + Number(v.z > 0) * 2;
      v.y += R;
      lowest[wheel] = Math.min(lowest[wheel], v.length() - R);
    }
  });
  for (const h of lowest)
    assert.ok(h >= -0.025 && h <= 0, `Tire contact at ${h}m`);
});

test("painted shop and apartment walls only read from the street", () => {
  const shop = geometryOnly(() => {
    const s = new Sketch();
    shopsBuilder()(s, 0, false, 0, 4);
    return s.finish();
  });
  shop.updateMatrixWorld(true);
  // A shoulder camera can sit just inside an adjacent shop during an orbit.
  const origin = new Vector3(0, 1.7, 0);
  for (const direction of [
    new Vector3(1, 0, 0),
    new Vector3(-1, 0, 0),
    new Vector3(0, 0, 1),
    new Vector3(0, 0, -1),
  ]) {
    const ray = new Raycaster(origin.clone(), direction.clone(), 0, 3.7);
    const count = () =>
      ray.intersectObject(shop, true).filter((hit) => hit.object.material.map)
        .length;
    assert.equal(count(), 0);
    ray.ray.origin.copy(origin).addScaledVector(direction, 5);
    ray.ray.direction.negate();
    assert.ok(count() > 0);
  }
});

test("shopfronts leave headroom and their doors face the right sidewalk", () => {
  geometryOnly(() => {
    const build = shopsBuilder();
    for (const i of shops.keys()) {
      const side = i % 2 === 0 ? 0 : 3;
      const s = new Sketch();
      build(s, i, i % 3 === 0, side, i);
      const shop = s.finish();
      shop.updateMatrixWorld(true);
      const up = new Vector3(0, 1, 0);
      const outward = new Vector3(0, 0, 1).applyAxisAngle(
        up,
        (side * Math.PI) / 2,
      );
      const along = new Vector3().crossVectors(up, outward);
      // Test the physical canopy and its supports all along the storefront,
      // including the side brackets. Ignore decorative line strokes since
      // Three.js gives them a full metre of ray-picking tolerance.
      for (const x of [-3.51, -2.4, 0, 2.43, 3.51]) {
        const walk = outward
          .clone()
          .multiplyScalar(4.075)
          .addScaledVector(along, x);
        const hits = new Raycaster(walk, up, 0, 3.25)
          .intersectObject(shop, true)
          .filter((h) => h.object.isMesh);
        assert.ok(hits.length > 0, "missing canopy at " + shops[i][0]);
        assert.ok(hits[0].distance > 2.05, "head clearance at " + shops[i][0]);
      }
      const eye = outward.clone().multiplyScalar(5).addScaledVector(up, 1.53);
      const hit = new Raycaster(eye, outward.clone().negate(), 0, 2)
        .intersectObject(shop, true)
        .find((h) => h.object.isMesh);
      assert.ok(
        hit?.object.material.map,
        "obstructed entrance at " + shops[i][0],
      );
      assert.ok(Math.abs(hit.uv.x - 0.5) < 0.001);
    }
  });
});

test("a camera can see below overhangs and clips through them on a high orbit", () => {
  const covers = pieces.flatMap((p) => p.overhangs);
  assert.ok(covers.length > 0);
  for (const cover of covers) {
    // These are view obstructions only. Project the rays into the actual
    // store orientation, including the doorways on the sides of the globe.
    assert.ok(!blocks.includes(cover));
    const m = cover.inverse.clone().invert();
    const point = (y, z) => new Vector3(0, y, z).applyMatrix4(m);
    const bottom = -cover.height;
    const eye = point(bottom - 0.48, cover.depth);
    assert.equal(
      sightLine(eye, point(bottom - 0.48, -cover.depth), cover, 0.04, bottom),
      1,
    );
    assert.ok(
      sightLine(eye, point(cover.height, -cover.depth), cover, 0.04, bottom) <
        1,
    );
    assert.equal(
      sightLine(
        point(cover.height + 0.38, cover.depth),
        point(cover.height + 0.38, -cover.depth),
        cover,
        0.04,
        bottom,
      ),
      1,
    );
  }
});

test("curb seams and the eight courtyards cover the globe", () => {
  const ground = geometryOnly(streets);
  const ray = new Raycaster();
  const hit = [];
  function surface(normal) {
    ray.ray.origin.copy(normal).multiplyScalar(R + 1);
    ray.ray.direction.copy(normal).negate();
    ray.far = 1.045;
    hit.length = 0;
    ray.intersectObject(ground, true, hit);
    assert.ok(hit.length > 0, `Gap at ${normal.toArray()}`);
  }
  for (const { up } of stops)
    for (const { up: end } of stops) {
      if (up.dot(end)) continue;
      for (const side of [-6.42, 6.42])
        for (let i = 0; i < 15; i++) surface(along(up, end, 6.61 + i, side));
    }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) surface(new Vector3(x, y, z).normalize());
});

test("horizon culling only removes ground behind the globe", () => {
  const ground = shadows.finish(),
    v = new Vector3();
  for (const { up } of stops) {
    const eye = up.clone().multiplyScalar(R + 2.42);
    shadows.cull(eye);
    const horizon = Math.acos((R - 0.04) / eye.length()) + 0.06;
    for (const mesh of ground.children) {
      if (mesh.visible) continue;
      const { index, attributes } = mesh.geometry;
      for (let k = 0; k < index.count; k++) {
        v.fromBufferAttribute(attributes.position, index.getX(k)).normalize();
        assert.ok(up.dot(v) < Math.cos(horizon));
      }
    }
  }
});

test("shop glass and taxi windows share one sky and stop with reduced motion", () => {
  const sky = citySky(() => {}, { load: () => new Texture() }, false);
  const camera = new PerspectiveCamera();
  camera.position.set(0, R + 2, 0);
  const basis = new Matrix4();
  geometryOnly(() => {
    const reflection = streetscape(sky.daylight);
    const windows = cabWindows(reflection);
    const shop = glaze(
      paint(16, 16, () => {}),
      reflection,
    );
    const programs = [shop, windows.glass].map((material) => {
      const shader = { ...ShaderLib.basic, uniforms: {} };
      material.onBeforeCompile(shader);
      assert.ok(shader.vertexShader.includes("reflectedRay=reflect("));
      assert.ok(shader.fragmentShader.includes("texture2D(streetView,"));
      return shader.uniforms;
    });
    sky.update(camera, basis, 0.4, 0, 0.032);
    for (const uniforms of programs) {
      assert.equal(uniforms.streetView.value, reflection.street);
      assert.equal(uniforms.skyFrame, sky.mesh.material.uniforms.orientation);
      assert.equal(
        uniforms.skyClouds.value,
        sky.mesh.material.uniforms.clouds.value,
      );
      assert.equal(uniforms.skyWind.value, 0.032);
    }
    sky.update(camera, basis, 0.7, 0, 0);
    for (const uniforms of programs)
      assert.equal(uniforms.skyWind.value, 0.032);
    sky.update(camera, basis, 0.7, 0, 0.017);
    for (const uniforms of programs) assert.ok(uniforms.skyWind.value > 0.032);
  });
  sky.dispose();
});

test("the distant skyline follows the true ground tangent on all six faces", () => {
  const sky = citySky(() => {}, { load: () => new Texture() }, false);
  const camera = new PerspectiveCamera();
  const { orientation, eye, dip, radiusScale } = sky.mesh.material.uniforms;
  for (const { up } of stops)
    for (const { up: ahead } of stops) {
      if (up.dot(ahead)) continue;
      for (const heading of [-Math.PI, 0, 1.25, Math.PI]) {
        const basis = frame(up, ahead.clone().applyAxisAngle(up, heading));
        const right = new Vector3().setFromMatrixColumn(basis, 0);
        camera.quaternion.setFromRotationMatrix(basis);
        for (const lift of [0, 0.56, 2.17, 76]) {
          camera.position
            .copy(up)
            .multiplyScalar(R + 2 + lift)
            .addScaledVector(right, 0.63)
            .addScaledVector(ahead, -3.48);
          sky.update(camera, basis, heading, 0, 0.016);
          const forward = new Vector3(0, 0, -1).applyMatrix3(orientation.value);
          assert.ok(
            forward.distanceTo(
              new Vector3(-Math.sin(heading), 0, -Math.cos(heading)),
            ) < 1e-9,
          );
          const d = camera.position.length();
          const normal = camera.position.clone().normalize();
          const tangent = right
            .clone()
            .projectOnPlane(normal)
            .normalize()
            .multiplyScalar(R / d)
            .addScaledVector(normal, -Math.sqrt(1 - (R / d) ** 2));
          const ray = tangent
            .applyQuaternion(camera.quaternion.clone().invert())
            .applyMatrix3(orientation.value);
          assert.ok(Math.abs(Math.asin(ray.dot(eye.value)) + dip.value) < 1e-9);
          assert.ok(
            Math.abs(radiusScale.value * Math.tan(Math.asin(R / d)) - 1) < 1e-9,
          );
        }
      }
    }
  sky.dispose();
});

test("late skies refresh a paused globe and respect reduced motion", () => {
  const pending = [],
    disposed = [];
  let refresh = 0;
  const sky = citySky(
    () => refresh++,
    {
      load: (url, ready) => {
        const t = new Texture();
        pending.push(() => {
          t.image = { width: 1, height: 1 };
          ready(t);
        });
        t.addEventListener("dispose", () => disposed.push(url));
        return t;
      },
    },
    true,
  );
  const camera = new PerspectiveCamera(),
    basis = new Matrix4();
  camera.position.set(0, 100, 0);
  const { opacity, wind, buildings, highCloud } = sky.mesh.material.uniforms;
  sky.update(camera, basis, 0, 0, 0.03);
  assert.equal(opacity.value, 0);
  pending[0]();
  sky.update(camera, basis, 0, 1, 0.02);
  assert.equal(opacity.value, 1);
  assert.equal(buildings.value, 0);
  const frozen = wind.value;
  pending[1]();
  pending[2]();
  pending[3]();
  sky.update(camera, basis, 0, 0, 0);
  assert.equal(wind.value, frozen);
  assert.equal(buildings.value, 1);
  assert.equal(highCloud.value, 1);
  assert.equal(refresh, 4);
  sky.dispose();
  assert.equal(disposed.length, 4);
  assert.ok(disposed.filter((url) => url.endsWith("-small.webp")).length === 3);
});

test("indirect light agrees at shared road and junction vertices", () => {
  const samples = new Map();
  let shared = 0;
  for (const node of world.children) {
    if (!node.isMesh) continue;
    const position = node.geometry.getAttribute("position");
    const light = node.geometry.getAttribute("color");
    assert.equal(light.count, position.count);
    for (let i = 0; i < position.count; i++) {
      const key = [position.getX(i), position.getY(i), position.getZ(i)]
        .map((x) => Math.round(x * 1e4))
        .join(",");
      const tint = [light.getX(i), light.getY(i), light.getZ(i)];
      assert.ok(tint.every((x) => x > 0 && Number.isFinite(x)));
      if (samples.has(key)) {
        shared++;
        const prev = samples.get(key);
        assert.ok(tint.every((v, k) => Math.abs(v - prev[k]) < 0.001));
      }
      samples.set(key, tint);
    }
  }
  assert.ok(shared > 0);
});
