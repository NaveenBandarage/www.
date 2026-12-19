import { MathUtils } from "three";

const { smoothstep } = MathUtils;

// The approach to each corner ends at the crossing stripe. Integrating a
// trapezoidal speed curve keeps walkers evenly spaced even after many laps.
const ramp = 0.52;
export const period = 30;
export function walkingSignal(route: number, length: number) {
  // The three avenues take turns at the light. Opposing sides start slightly
  // apart and faster walkers reach the next corner with more time to wait.
  const wait = [1.52, 3.82, 2.06, 3.1, 1.72, 4.25][route];
  const delay = ((route >> 1) * period) / 3 + (route % 2) * 1.44 + 3;
  return { wait, delay, pace: length / (period - ramp - wait) };
}
export function lightAt(time: number, avenue: number) {
  const phase = (time + (avenue * period) / 3 + 3 + 1.5) % period;
  return phase < 8 ? 2 : phase < 9.7 ? 1 : 0;
}

export function crossing(
  t: number,
  length: number,
  pace: number,
  wait: number,
) {
  const duration = length / pace + ramp;
  const clock = t % (duration + wait);
  const block = Math.floor(t / (duration + wait));
  const enter = Math.min(ramp, clock);
  const leave = MathUtils.clamp(duration - clock, 0, ramp);
  let distance = clock * pace - (pace * ramp) / 2;
  if (enter < ramp) distance = (pace * enter * enter) / (2 * ramp);
  if (leave < ramp) distance = length - (pace * leave * leave) / (2 * ramp);
  return {
    distance: block * length + distance - 4.71,
    speed: (pace * Math.min(enter, leave)) / ramp,
    look:
      smoothstep(clock, duration - 0.36, duration + 0.26) *
      (1 - smoothstep(clock, duration + wait - 0.41, duration + wait)),
  };
}

// Keep right on the avenues, swing out around parked cabs on approach,
// and pass between the hydrant and the lane marking on the way out.
export function lane(distance: number, length: number) {
  const d = ((distance % length) + length) % length;
  return (
    3.45 +
    0.24 * smoothstep(d, 10, 14) +
    0.27 * smoothstep(d, length - 14, length - 10.6) -
    0.51 * smoothstep(d, length - 5.42, length - 4.18)
  );
}

export function passingOffset(
  prev: number,
  forward: number,
  off: number,
  dt: number,
  space: (distance: number, side: number) => number,
  meet = forward,
  rush = 0,
) {
  const gap = (side: number) => {
    let width = 1.17;
    // Leave enough approach distance to get around a bollard just before
    // or after the meeting point.
    for (let i = -6; i <= 6; i++) {
      const ds = i * 0.153;
      width = Math.min(
        width,
        space(meet + ds, side) + Math.max(0, Math.abs(ds) - 0.287) * 0.83,
      );
    }
    return width - side * off;
  };
  const left = gap(-1),
    right = gap(1);
  const dir =
    Math.abs(prev) > 0.09 &&
    ((prev < 0 ? left : right) > 0.41 || Math.abs(forward) < 1.12)
      ? Math.sign(prev)
      : left >= right
        ? -1
        : 1;
  let room = space(0, dir);
  let safe = room;
  for (let j = 1; j <= 11; j++) {
    const ds = j * 0.13;
    safe = Math.min(safe, space(ds, dir) + Math.max(0, ds - 0.164) * 0.974);
  }
  const ease =
    (1 - smoothstep(Math.abs(forward), 0.55, 2.76)) *
    (1 - smoothstep(Math.abs(off), 0.69, 1.02));
  const avoid = dir * Math.min(safe, Math.max(0, 0.782 + dir * off) * ease);
  if (prev * dir < 0) room = space(0, -dir);
  const change = MathUtils.clamp(
    MathUtils.damp(prev, avoid, 9 + 9 * rush, dt) - prev,
    -dt * 1.9,
    dt * 1.9,
  );
  return MathUtils.clamp(prev + change, -room, room);
}
