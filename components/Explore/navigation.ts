import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";

export const R = 28;
export const quarter = (R * Math.PI) / 2;
export const stops = [
  { name: "East Village", street: "St Marks Pl", up: new Vector3(0, 1, 0) },
  { name: "Midtown", street: "5 Av", up: new Vector3(0, 0, -1) },
  { name: "Central Park", street: "Park Dr", up: new Vector3(1, 0, 0) },
  { name: "Coney Island", street: "Surf Av", up: new Vector3(0, -1, 0) },
  { name: "Chinatown", street: "Mott St", up: new Vector3(-1, 0, 0) },
  { name: "Brooklyn", street: "Atlantic Av", up: new Vector3(0, 0, 1) },
];

export function frame(up: Vector3, ahead: Vector3) {
  const right = new Vector3().crossVectors(ahead, up).normalize();
  const back = new Vector3().crossVectors(right, up);
  return new Matrix4()
    .makeBasis(right, up, back)
    .setPosition(up.clone().multiplyScalar(R));
}

const across = new Vector3();
// Each avenue follows a great circle. Side streets meet exactly at the six poles.
export function along(
  a: Vector3,
  b: Vector3,
  s: number,
  x = 0,
  out = new Vector3(),
) {
  const normal = out
    .copy(a)
    .multiplyScalar(Math.cos(s / R))
    .addScaledVector(b, Math.sin(s / R));
  const right = across.crossVectors(b, a);
  return normal
    .multiplyScalar(Math.cos(x / R))
    .addScaledVector(right, Math.sin(x / R));
}

export interface Block {
  inverse: Matrix4;
  width: number;
  depth: number;
  height: number;
  stair?: boolean;
  round?: boolean;
}
const local = new Vector3();
const stepUp = 0.238;
function edgeDistance(block: Block, x: number, z: number) {
  return block.round
    ? Math.hypot(x, z) - block.width * 0.5
    : Math.max(
        Math.abs(x) - block.width * 0.5,
        Math.abs(z) - block.depth * 0.5,
      );
}
export function inside(point: Vector3, block: Block, padding: number) {
  local.copy(point).applyMatrix4(block.inverse);
  return (
    local.y > -2 &&
    local.y < block.height &&
    edgeDistance(block, local.x, local.z) < padding
  );
}

// The top of a prop is tangent to the globe. Intersect the radial ray
// through the shoes with its top plane so walking to the edge stays level.
export function groundAt(
  up: Vector3,
  blocks: Block[],
  previousHeight: number,
  grounded = true,
) {
  let floor = 0;
  for (const block of blocks) {
    const tolerance = block.stair && grounded ? stepUp : 0.012;
    if (
      block.height > previousHeight + tolerance ||
      (!block.stair && block.height <= 0)
    )
      continue;
    local.copy(up).transformDirection(block.inverse);
    if (local.y <= 0) continue;
    // A column or stand can be offset from the centre of its building.
    // The translation of the inverse is the planet centre in this frame.
    const m = block.inverse.elements;
    const radius = (block.height - m[13]) / local.y;
    if (radius > R + previousHeight + tolerance) continue;
    const edge = edgeDistance(
      block,
      local.x * radius + m[12],
      local.z * radius + m[14],
    );
    // Roll weight forward as the toe reaches a riser. The centre of the
    // shoe reaches the actual step height before crossing its lip.
    if (block.stair && grounded && edge < 0.205) {
      const rise = radius - R;
      floor = Math.max(
        floor,
        rise - Math.min(0.19, rise) * MathUtils.smoothstep(edge, 0, 0.205),
      );
    } else if (edge < 0.02) floor = Math.max(floor, radius - R);
  }
  return floor;
}

export function start(distance = 4.65) {
  const up = along(stops[0].up, stops[1].up, distance);
  return { up, ahead: stops[1].up.clone().projectOnPlane(up).normalize() };
}
export type Pose = ReturnType<typeof start>;

// Parallel transport keeps the camera upright, even on the underside of the city.
export function walk(
  pose: Pose,
  dx: number,
  dy: number,
  blocks: Block[],
  lift = 0,
) {
  const { up, ahead } = pose;
  if (!dx && !dy) return 0;
  const direction = new Vector3()
    .crossVectors(ahead, up)
    .multiplyScalar(dx)
    .addScaledVector(ahead, dy);
  const distance = direction.length();
  const axis = new Vector3().crossVectors(up, direction).normalize();
  const next = up.clone().applyAxisAngle(axis, distance / R);
  const point = next.clone().multiplyScalar(R + lift);
  for (const block of blocks) {
    const padding = block.stair ? 0.01 : 0.24;
    if (
      !inside(point, block, padding) ||
      local.y > block.height - (block.stair ? stepUp - 0.008 : 0.012)
    )
      continue;
    // Slide along whichever wall the step entered.
    const prev = up
      .clone()
      .multiplyScalar(R + lift)
      .applyMatrix4(block.inverse);
    const hit = point.clone().applyMatrix4(block.inverse);
    const x = Math.abs(prev.x) - block.width / 2 - padding;
    const z = Math.abs(prev.z) - block.depth / 2 - padding;
    // A foot planted on a descending step may start just inside the margin.
    // Preserve the direction away from the wall, never let it push deeper.
    if (block.round) {
      // Keep tangential momentum around the fountain rim and carousel.
      const r = Math.hypot(hit.x, hit.z);
      if (r < 1e-8) return 0;
      if (r >= Math.hypot(prev.x, prev.z)) continue;
      const scale = (block.width * 0.5 + padding) / r;
      hit.x *= scale;
      hit.z *= scale;
    } else if (x >= 0 || (z < 0 && x >= z)) {
      if (Math.abs(hit.x) >= Math.abs(prev.x)) continue;
      hit.x = prev.x;
    } else {
      if (Math.abs(hit.z) >= Math.abs(prev.z)) continue;
      hit.z = prev.z;
    }
    // Recompute the radial coordinate instead of moving the contact back
    // through the wall when returning from its local tangent plane.
    const m = block.inverse.elements;
    hit.y =
      Math.sqrt((R + lift) ** 2 - (hit.x - m[12]) ** 2 - (hit.z - m[14]) ** 2) +
      m[13];
    point.copy(hit).applyMatrix4(block.inverse.clone().invert());
    next.copy(point).normalize();
  }
  const turn = new Quaternion().setFromUnitVectors(up, next);
  const moved = next.distanceTo(up) * R;
  ahead.applyQuaternion(turn).projectOnPlane(next).normalize();
  up.copy(next);
  return moved;
}

export function nearest(up: Vector3) {
  return stops.reduce(
    (best, s, i) => (s.up.dot(up) > stops[best].up.dot(up) ? i : best),
    0,
  );
}

const rayStart = new Vector3(),
  rayStep = new Vector3();
const axes = ["x", "y", "z"] as const;

// Intersect a finite sight line with a block in its own tangent frame.
// Sampling at intervals can skip thin poles, particularly during an orbit.
export function sightLine(
  from: Vector3,
  to: Vector3,
  block: Block,
  padding: number,
  bottom = -1,
) {
  rayStart.copy(from).applyMatrix4(block.inverse);
  rayStep.copy(to).applyMatrix4(block.inverse).sub(rayStart);
  let enter = 0,
    leave = 1;
  for (const axis of axes) {
    const half = (axis === "x" ? block.width : block.depth) * 0.5 + padding;
    const low = axis === "y" ? bottom : -half;
    const high = axis === "y" ? block.height + 0.035 : half;
    const d = rayStep[axis],
      p = rayStart[axis];
    if (Math.abs(d) < 1e-9) {
      if (p < low || p > high) return 1;
      continue;
    }
    const a = (low - p) / d,
      b = (high - p) / d;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
    if (leave < enter) return 1;
  }
  if (block.round) {
    // Refine the box interval against the circular footprint.
    const a = rayStep.x ** 2 + rayStep.z ** 2;
    const b = rayStart.x * rayStep.x + rayStart.z * rayStep.z;
    const c =
      rayStart.x ** 2 + rayStart.z ** 2 - (block.width * 0.5 + padding) ** 2;
    if (a < 1e-12) return c <= 0 ? enter : 1;
    const disc = b * b - a * c;
    if (disc < 0) return 1;
    const root = Math.sqrt(disc);
    enter = Math.max(enter, (-b - root) / a);
    leave = Math.min(leave, (-b + root) / a);
    if (leave < enter) return 1;
  }
  return enter;
}

// The four exits from a junction lead to its four perpendicular axes.
// Stay on the current avenue until the next corner instead of aiming the
// compass straight through the buildings on the inside of a turn.
const routePoint = new Vector3();
export function waypoint(pose: Pose, target: number, destination: Vector3) {
  const { up, ahead } = pose;
  const here = nearest(up),
    center = stops[here].up;
  const goal = stops[target].up;
  const junction = up.distanceToSquared(center) < (1.25 / R) ** 2;
  let exit = center,
    best = -Infinity;
  for (const { up: v } of stops) {
    if (v.dot(center) !== 0) continue;
    // At the antipode every route is the same length. Prefer the current
    // heading until the player has committed to one of the four exits.
    const score = v.dot(junction ? ahead : up);
    if (score > best) {
      best = score;
      exit = v;
    }
  }

  // Aim a few paces up the centerline to lead the player clear of the
  // curb, parked cabs and the residents' stalls before each crossing.
  let direction = -1;
  const s = Math.atan2(up.dot(exit), up.dot(center)) * R;
  if (here === target) {
    if (junction || up.distanceToSquared(destination) < (3.17 / R) ** 2)
      return destination;
    if (destination.dot(exit) > 0.25) {
      const goalS =
        Math.atan2(destination.dot(exit), destination.dot(center)) * R;
      if (Math.abs(goalS - s) < 2.15) {
        // Approach St Marks from the far end of the cab if the
        // player is on the outer sidewalk.
        const side = across.crossVectors(exit, center).dot(up) * R;
        if (side < -3.4) return along(center, exit, 11.65, 0, routePoint);
        return destination;
      }
      direction = Math.sign(goalS - s);
    }
  } else if (center.dot(goal) < 0 || exit === goal) direction = 1;
  else if (junction) return goal;
  return along(center, exit, Math.max(0, s + 2.5 * direction), 0, routePoint);
}
