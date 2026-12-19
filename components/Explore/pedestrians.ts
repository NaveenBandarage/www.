import { Group, MathUtils, Plane, Vector3 } from "three";
import {
  along,
  Block,
  frame,
  sightLine,
  quarter,
  R,
  stops,
} from "./navigation";
import { createPlayer } from "./player";
import { strideLength } from "./stride";
import { crossing, lane, walkingSignal, passingOffset } from "./sidewalk";

const { smoothstep, damp, clamp } = MathUtils;
const styles = ["beanie", "scarf", "commuter", "student"] as const;

export function pedestrians(world: Group, blocks: Block[]) {
  // Four walkers per direction on each great circle. They share the same
  // pace within one lane but wait for different intervals at the crossing.
  const routes = [
    [0, 1],
    [2, 1],
    [2, 0],
  ].flatMap(([from, to], i) =>
    [-1, 1].flatMap((sign, k) => {
      const a = stops[from].up,
        b = stops[to].up.clone().multiplyScalar(sign);
      const side = b.clone().cross(a);
      const index = i * 2 + k;
      return styles.map((_, j) => ({
        a,
        b,
        side,
        offset: j * quarter,
        ...walkingSignal(index, quarter),
        normal: new Vector3(),
        ahead: new Vector3(),
        distance: 0,
        speed: 0,
        look: 0,
        shift: 0,
        angle: 0,
        gaze: 0,
        proximity: 0,
        step: (index * 0.168 + j * 0.341) % 1,
        costume: (j + index) % styles.length,
      }));
    }),
  );
  // Rigs are much heavier than routes. Only animate the closest people on
  // the visible part of the planet.
  const cast = Array.from({ length: 8 }, (_, i) => {
    const costume = i % styles.length;
    const actor = createPlayer(styles[costume]);
    const scale = [1.048, 0.98, 1.09, 0.925][costume];
    actor.mesh.scale.setScalar(scale);
    world.add(actor.mesh);
    return { actor, costume, scale };
  });
  // Only test the few obstacles inside a passing corridor on this block.
  const point = new Vector3(),
    edge = new Vector3(),
    local = new Vector3();
  const nearby: Block[] = [];
  function space(
    route: (typeof routes)[number],
    distance: number,
    side: number,
  ) {
    const { a, b } = route;
    const x = lane(distance, quarter);
    along(a, b, distance, x, point).multiplyScalar(R);
    along(a, b, distance, x + 1.17 * side, edge).multiplyScalar(R);
    let free = 1;
    for (const block of nearby)
      free = Math.min(free, sightLine(point, edge, block, 0.258));
    return free * 1.17;
  }
  const previousPosition = new Vector3(),
    velocity = new Vector3();
  let elapsed = 0;
  function update(
    up: Vector3,
    dt: number,
    zoom: number,
    reduced: boolean,
    foreground?: Plane,
  ) {
    velocity
      .subVectors(up, previousPosition)
      .multiplyScalar(R / Math.max(dt, 0.001));
    if (velocity.lengthSq() > 36 || !dt) velocity.setScalar(0);
    previousPosition.copy(up);
    elapsed += dt;
    for (const { actor } of cast) actor.mesh.visible = false;
    if (zoom > 0.32) return;
    for (const route of routes) {
      const { a, b, delay, offset, pace, wait } = route;
      const walk = crossing(elapsed + delay, quarter, pace, wait);
      const d = walk.distance + offset;
      const x = lane(d, quarter);
      along(a, b, d, x, route.normal);
      route.ahead
        .copy(b)
        .multiplyScalar(Math.cos(d / R))
        .addScaledVector(a, -Math.sin(d / R));
      route.proximity = up.distanceTo(route.normal) * R;
      route.distance = d;
      route.speed = walk.speed;
      route.look = walk.look;
    }
    routes.sort((a, b) => a.proximity - b.proximity);
    for (const route of routes) {
      const {
        normal,
        ahead,
        proximity,
        distance: d,
        side,
        look,
        costume,
      } = route;
      if (proximity > 19.5) break;
      const member = cast.find(
        (p) => !p.actor.mesh.visible && p.costume === costume,
      );
      if (!member) continue;
      const { actor, scale } = member;
      const lateral =
        Math.asin(clamp(up.dot(side), -1, 1)) * R - lane(d, quarter);
      const forward = up.dot(ahead) * R;
      const prev = route.shift;
      const approach = velocity.dot(ahead);
      const fast = smoothstep(Math.abs(approach), 0.24, 1.86);
      const headOn = fast * Number(approach < 0);
      if (proximity < 3.1 + headOn * 1.05 && Math.abs(lateral) < 1.06) {
        nearby.length = 0;
        point.copy(normal).multiplyScalar(R);
        for (const block of blocks) {
          local.copy(point).applyMatrix4(block.inverse);
          if (
            local.y > -2 &&
            Math.abs(local.x) < block.width / 2 + 4.42 &&
            Math.abs(local.z) < block.depth / 2 + 4.42
          )
            nearby.push(block);
        }
        // Compare both shoulders at the actual meeting point. Prefer passing
        // on the same side until we have cleared the other walker.
        // With a runner coming the other way the meeting point is
        // much closer to this walker than to the runner. Look farther
        // along their approach but start stepping aside a little earlier.
        const closing = route.speed - approach;
        const seconds =
          Math.abs(closing) > 0.05 ? clamp(forward / closing, 0, 1.48) : 0;
        const meet = MathUtils.lerp(forward, seconds * route.speed, fast);
        const off =
          lateral + (1 - fast) * (lane(d, quarter) - lane(d + meet, quarter));
        const urgency = 1 - 0.377 * headOn;
        route.shift = passingOffset(
          prev,
          forward * urgency,
          off,
          dt,
          (distance, sign) => space(route, d + distance, sign),
          meet,
          headOn,
        );
      } else {
        route.shift = damp(prev, 0, 9, dt);
      }
      if (Math.abs(route.shift) > 0.001)
        along(route.a, route.b, d, lane(d, quarter) + route.shift, normal);
      const slope = (lane(d + 0.1, quarter) - lane(d - 0.1, quarter)) / 0.2;
      const yaw = Math.atan(
        slope + (route.shift - prev) / Math.max(0.005, dt * route.pace),
      );
      route.angle = damp(route.angle, yaw - 0.32 * look, 10, dt);
      const glance =
        (1 - smoothstep(proximity, 1.75, 4.6)) *
        smoothstep(forward, -1.28, 0.1);
      const direction = clamp(
        Math.atan2(lateral - route.shift, forward),
        -0.82,
        0.82,
      );
      route.gaze = damp(route.gaze, glance * direction - 0.53 * look, 6, dt);
      const speed =
        Math.hypot(
          route.speed * Math.cos(lane(d, quarter) / R),
          route.speed * slope + (route.shift - prev) / Math.max(dt, 0.001),
        ) / scale;
      route.step = (route.step + (speed * dt) / strideLength(speed)) % 1;
      if (foreground) {
        point.copy(normal).multiplyScalar(R + 1.36 * scale);
        actor.coverage.value = smoothstep(
          foreground.distanceToPoint(point),
          0,
          0.5,
        );
      }
      actor.mesh.visible = true;
      actor.mesh.position.copy(normal).multiplyScalar(R);
      actor.mesh.quaternion.setFromRotationMatrix(frame(normal, ahead));
      actor.draw({
        angle: route.angle,
        time: elapsed + route.delay,
        speed: reduced ? 0 : speed,
        phase: route.step,
        gaze: route.gaze,
      });
    }
  }
  return {
    update,
    get time() {
      return elapsed;
    },
    dispose: () => cast.forEach(({ actor }) => actor.dispose()),
  };
}
