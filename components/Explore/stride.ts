import { MathUtils } from "three";

const { lerp, smoothstep, clamp } = MathUtils;
export const walkSpeed = 2.05,
  runSpeed = 4.95;
export const segment = 0.395;
const tau = 2 * Math.PI;
const blend = (speed: number) => smoothstep(speed, 2.25, 4.4);
const fullStride = (speed: number) => 1.59 + 1.22 * blend(speed);
// A short stick deflection takes smaller steps. Keep the cycle clock finite
// as the last fraction of a step settles into the standing pose.
export const strideLength = (speed: number) =>
  fullStride(speed) * Math.max(0.19, smoothstep(speed, 0, 1.42));
export const supportTime = (speed: number) =>
  lerp(0.804, 0.68, blend(speed)) / fullStride(speed);

export function hipHeight(phase: number, speed: number, compression = 0) {
  const weight = smoothstep(speed, 0, 1.42);
  const run = blend(speed);
  // Pass over the planted foot, then compress on the next heel strike.
  const wave = phase * tau * 2;
  return (
    0.869 -
    compression -
    0.076 * run * (1 - run) +
    weight *
      lerp(
        -0.064 - 0.042 * Math.cos(wave),
        -0.084 - 0.04 * Math.cos(wave - 1.28),
        run,
      )
  );
}

// Advance the planted foot backwards at ground speed. In the swing phase,
// let the heel fold up and overtake the body before reaching for the ground.
export function legPose(
  phase: number,
  speed: number,
  side: number,
  air: number,
  vertical: number,
  compression = 0,
  lead = 1,
) {
  const run = blend(speed);
  const weight = smoothstep(speed, 0, 1.42);
  const t = (phase + (side === 1 ? 0.5 : 0)) % 1;
  const support = supportTime(speed);
  const u = clamp((t - support) / (1 - support), 0, 1);
  const swing =
    Math.sin(u * Math.PI) *
    smoothstep(u, 0, 0.12) *
    (1 - smoothstep(u, 0.88, 1));
  const stride = fullStride(speed);
  // A cosine alone would stop the foot abruptly at contact. The correction
  // matches the ground velocity at both ends and decays during the swing.
  const ground =
    t <= support
      ? t - support / 2
      : (support / 2) * Math.cos(Math.PI * u) +
        (1 - support) * (u * (1 - u) ** 14 - (1 - u) * u ** 14);
  const z = ground * stride * weight + 0.012 * (1 - smoothstep(speed, 0, 0.38));
  const toeOff = 1 - smoothstep(t, 0, 0.09);
  const roll =
    weight *
    (0.15 * (toeOff + smoothstep(u, 0.78, 1)) -
      0.27 *
        smoothstep(t, support - 0.12, support) *
        (1 - smoothstep(u, 0, 0.58)) -
      swing * (0.55 + run) * (1 - u));
  const lift = weight * swing * (0.118 + 0.137 * run) * (1.33 - 0.77 * u);
  // Pivot about the sole, accounting for the longer toe and shorter heel.
  const sole =
    0.094 * Math.cos(roll) +
    Math.sin(roll) *
      (u > 0
        ? lerp(-0.193, 0.077, smoothstep(roll, -0.06, 0.06))
        : roll > 0
          ? 0.077
          : -0.193);
  const floor = hipHeight(phase, speed, compression) - sole - lift;
  // Ease out of extension before the analytical knee straightens and flips.
  const reach = Math.sqrt((2 * segment - 0.014) ** 2 - z * z);
  const y =
    floor < reach ? floor : reach + 0.01 * Math.tanh((floor - reach) * 100);
  const bend = Math.acos(clamp(Math.hypot(y, z) / (2 * segment), 0, 1));
  const hip = Math.atan2(-z, y) + bend;
  const knee = -2 * bend;
  const flight = clamp(vertical / 6, -1, 1);
  return {
    hip: lerp(
      hip,
      side === lead ? 1.1 + 0.29 * flight : 0.27 + 0.25 * flight,
      air,
    ),
    knee: lerp(knee, side === lead ? -1.04 : -1.35, air),
    ankle: lerp(roll - hip - knee, -0.24, air),
    arm:
      weight *
      (0.49 + 0.25 * run) *
      Math.cos(t * tau + 0.08 + run * 0.11) *
      (1 - air),
  };
}

// While tucked, neither leg depends on phase. Run the gait clock back from
// the expected impact so the leading heel reaches the road on a downbeat.
export function nextStride(
  phase: number,
  distance: number,
  speed: number,
  jump: { air: number; lead: number; remaining: number },
) {
  const length = strideLength(speed);
  if (jump.air === 1) {
    const touchdown = jump.lead === 1 ? 0.5 : 0;
    return (2 + touchdown - (jump.remaining * speed) / length) % 1;
  }
  return (phase + distance / length) % 1;
}
