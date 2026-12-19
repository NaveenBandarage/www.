import { MathUtils } from "three";

const { clamp, damp, smoothstep } = MathUtils;

export function shortestTurn(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

// A held direction travels along one great circle even while the camera swings
// behind it. Releasing or changing keys re-bases the next move on the new view.
export function steering() {
  let bearing = 0,
    held = 0,
    previous = 0,
    manual = 0;
  function reset() {
    held = bearing = manual = 0;
  }
  function step(
    x: number,
    y: number,
    turning: boolean,
    dt: number,
    reduced: boolean,
  ) {
    const input = Math.atan2(x, y);
    if (turning) manual = 0.58;
    else manual = Math.max(0, manual - dt);
    if (
      Math.abs(shortestTurn(input - previous)) > 0.32 ||
      (!x && !y) ||
      reduced ||
      manual > 0
    ) {
      held = bearing = 0;
    }
    previous = input;
    const forward = y >= 0 && Math.abs(x) > 0.1 && !manual && !reduced;
    held = forward ? held + dt : 0;
    // A quick sidestep should leave the camera alone.
    const lock = smoothstep(held, 0.14, 0.41);
    const yaw =
      clamp(
        damp(input + bearing, 0, 2.72, dt) - input - bearing,
        -dt * 1.94,
        dt * 1.94,
      ) * lock;
    bearing += yaw;
    const cs = Math.cos(bearing),
      sn = Math.sin(bearing);
    return { yaw, x: x * cs + y * sn, y: y * cs - x * sn };
  }
  return { step, reset };
}

// Low, transient compression shared by both ankles and the hips at touchdown.
export function landing(t: number) {
  const a = t / 0.068;
  return t < 0.47
    ? 0.104 * a * Math.exp(1 - a) * (1 - smoothstep(t, 0.34, 0.47))
    : 0;
}

// Stick input is measured in radii. Leave a steady walking band before
// accelerating so small thumb adjustments don't keep changing the gait.
export function thumbstick(x: number, y: number) {
  const distance = Math.hypot(x, y);
  if (distance < 0.115) return { x: 0, y: 0, run: 0 };
  const walk = smoothstep(distance, 0.115, 0.59);
  const run = smoothstep(distance, 0.72, 1.24);
  const scale = walk / distance;
  return { x: x * scale, y: y * scale, run };
}

// Keep the input window separate from the flight. A press just before
// touchdown can be queued, and running off a low step grants a short grace
// period. Consuming the impulse also consumes that grace.
export function jumpCycle() {
  let queued = 0,
    grace = 0,
    prepare = 0,
    elapsed = 1,
    air = 0,
    lead = 1;
  function cancel() {
    queued = grace = prepare = 0;
  }
  return {
    press() {
      queued = 0.132;
    },
    cancel,
    get active() {
      return queued > 0 || prepare > 0 || air > 0 || elapsed < 0.47;
    },
    begin(dt: number, grounded: boolean, phase: number) {
      if (grounded) grace = 0.093;
      else grace = Math.max(0, grace - dt);
      elapsed += dt;
      if (queued && grace && !prepare) {
        prepare = grounded ? 0.055 : dt;
        // Continue the step already in progress, whichever foot is leading.
        lead = Math.cos((phase - 0.042) * Math.PI * 2) > 0 ? -1 : 1;
      }
      queued = Math.max(0, queued - dt);
      if (!prepare) return false;
      prepare = Math.max(0, prepare - dt);
      if (prepare > 0) return false;
      cancel();
      elapsed = 1;
      return true;
    },
    pose(
      dt: number,
      grounded: boolean,
      lift: number,
      vertical: number,
      impact: boolean,
    ) {
      if (impact) elapsed = 0;
      // Blend the extended running pose into the tuck over ~130 ms. Lead
      // with the landing foot as the remaining flight time runs out.
      const remaining =
        (vertical + Math.sqrt(vertical * vertical + 36 * lift)) / 18;
      const target = grounded ? 0 : smoothstep(remaining, 0, 0.157);
      air += clamp(target - air, -dt * 10, dt * 8.2);
      const preload = prepare
        ? 0.053 * Math.sin((Math.PI * prepare) / 0.055)
        : 0;
      return {
        air: smoothstep(air, 0, 1),
        lead,
        remaining,
        compression: Math.max(preload, landing(elapsed)),
      };
    },
  };
}

// Turn toward the new input while weight is still on the old foot. A hard
// reversal brakes through the pivot, then drives off as the hips come around.
export function pivot(angle: number, x: number, y: number, dt: number) {
  const turn =
    Math.hypot(x, y) > 0.05 ? shortestTurn(Math.atan2(x, y) - angle) : 0;
  const change = clamp(turn * (1 - Math.exp(-16 * dt)), -dt * 14, dt * 14);
  const brake = smoothstep(Math.abs(turn), 0.97, 2.5);
  return {
    angle: shortestTurn(angle + change),
    drive: 1 - 0.84 * brake,
    turn,
  };
}
