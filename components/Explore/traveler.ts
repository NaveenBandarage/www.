import { Bone, MathUtils } from "three";
import { type figure, joint } from "./figure";
import { stops } from "./navigation";

type Tools = Pick<ReturnType<typeof figure>, "form" | "oval" | "stroke">;
const navy = "#263448",
  piping = "#192b42",
  cream = "#ffefce",
  gold = "#ffbe48",
  canvas = "#277881";

// Bind the loose ends and pins before the body is skinned. They all share
// the traveler's paint, outline, and shadow passes.
export function satchel(pack: Bone) {
  const pull = joint(pack, 0.095, -0.158, 0.198);
  const straps = [-1, 1].map((s) => joint(pack, 0.144 * s, -0.157, 0.054));
  const pins = stops.map((_, i) =>
    joint(pack, (i - 2.5) * 0.034, -0.211, 0.196),
  );
  const earned = new Set<number>();
  let latest = -1;
  let since = 0;
  function draw({ form, oval, stroke }: Tools) {
    oval(pack, navy, [0, -0.097, 0.068], [0.157, 0.194, 0.094], 0.5);
    oval(pack, canvas, [0, -0.092, 0.084], [0.15, 0.185, 0.091], 0.54);
    oval(pack, "#458f92", [0, -0.052, 0.146], [0.144, 0.127, 0.038], 0.51);
    oval(pack, canvas, [0, -0.194, 0.156], [0.131, 0.068, 0.04], 0.49);
    stroke(pack, piping, 0.0056, [
      [-0.129, -0.164, 0.177],
      [-0.104, -0.159, 0.188],
      [-0.061, -0.158, 0.195],
      [0.07, -0.158, 0.195],
      [0.122, -0.16, 0.185],
    ]);
    oval(pull, gold, [0, -0.021, 0.002], [0.011, 0.024, 0.006], 0.48);
    oval(pull, piping, [0, -0.024, 0.007], [0.005, 0.011, 0.002], 0.58);
    for (const [i, s] of [-1, 1].entries()) {
      stroke(pack, navy, 0.0054, [
        [s * 0.019, 0.073, 0.144],
        [s * 0.082, 0.069, 0.145],
        [s * 0.119, 0.046, 0.151],
        [s * 0.144, -0.018, 0.148],
        [s * 0.139, -0.13, 0.146],
      ]);
      oval(
        pack,
        canvas,
        [s * 0.143, -0.138, 0.07],
        [0.036, 0.084, 0.058],
        0.53,
      );
      oval(pack, navy, [s * 0.146, -0.095, 0.07], [0.038, 0.014, 0.061], 0.52);
      form(
        straps[i],
        navy,
        [
          [-0.16, 0.006, 0.021, 0.071],
          [-0.133, 0.008, 0.021, 0.048],
          [-0.045, 0.008, 0.018, 0.002],
          [0.011, 0.012, 0.017],
        ],
        0.63,
        8,
      );
      oval(straps[i], "#b2744b", [0, -0.15, 0.065], [0.01, 0.017, 0.023], 0.48);
    }
    // Embroidered skyline. The same stepped tower stands over Fifth Avenue.
    oval(pack, navy, [0, -0.037, 0.184], [0.102, 0.073, 0.008], 0.48);
    oval(pack, "#ffe6ab", [0, -0.037, 0.19], [0.094, 0.066, 0.006], 0.49);
    oval(pack, "#e87441", [-0.048, -0.02, 0.197], [0.026, 0.026, 0.003]);
    for (const [x, h, w] of [
      [-0.069, 0.036, 0.012],
      [-0.041, 0.046, 0.012],
      [-0.018, 0.061, 0.009],
      [0.007, 0.085, 0.013],
      [0.037, 0.039, 0.009],
      [0.061, 0.049, 0.012],
    ]) {
      form(
        pack,
        navy,
        [
          [-0.078, w, 0.003, 0.199, x],
          [-0.078 + h, w, 0.003, 0.199, x],
        ],
        0.45,
        6,
      );
    }
    stroke(pack, navy, 0.0041, [
      [0.006, -0.012, 0.2],
      [0.007, 0.019, 0.2],
    ]);
    stroke(pack, "#29858b", 0.005, [
      [-0.077, -0.077, 0.202],
      [-0.02, -0.079, 0.202],
      [0.079, -0.076, 0.202],
    ]);
    for (const [i, pin] of pins.entries()) {
      const enamel = [
        "#ff7453",
        "#64ade9",
        "#64ca86",
        "#fa9ac3",
        "#fdd056",
        cream,
      ][i];
      oval(pin, piping, [0, 0, 0.002], [0.016, 0.016, 0.004]);
      oval(pin, enamel, [0, 0, 0.005], [0.012, 0.012, 0.004]);
      oval(pin, cream, [-0.004, 0.004, 0.009], [0.004, 0.004, 0.002]);
    }
  }
  function move(
    time: number,
    swing: number,
    bob: number,
    lean: number,
    flight: number,
  ) {
    pull.rotation.set(
      -0.037 - 0.108 * (1 - bob),
      0,
      -0.08 + 0.37 * swing - lean,
    );
    for (const [i, strap] of straps.entries()) {
      const sign = i * 2 - 1;
      strap.rotation.x =
        -0.113 + 0.176 * swing * sign - 0.085 * bob - 0.034 * flight;
      strap.rotation.z = sign * 0.141 + 0.13 * swing - lean;
    }
    for (const [i, pin] of pins.entries()) {
      const pop =
        i === latest && time > 0
          ? MathUtils.smoothstep(time - since, 0, 0.23)
          : 1;
      const size = earned.has(i) ? pop + 0.35 * Math.sin(pop * Math.PI) : 0.001;
      pin.scale.setScalar(Math.max(0.001, size));
    }
  }
  return {
    draw,
    move,
    earn(i: number, t: number) {
      earned.add(i);
      latest = i;
      since = t;
    },
  };
}

export function seams(
  { stroke }: Pick<Tools, "stroke">,
  body: Bone,
  head: Bone,
  sign: number,
  elbow: Bone,
  thigh: Bone,
  arm: Bone,
) {
  const rust = "#7e3838";
  stroke(body, rust, 0.0044, [
    [0, 0.393, 0.176],
    [sign * 0.087, 0.394, 0.169],
    [sign * 0.156, 0.391, 0.15],
    [sign * 0.203, 0.39, 0.103],
  ]);
  stroke(body, rust, 0.0037, [
    [sign * 0.19, 0.036, 0.016],
    [sign * 0.174, 0.048, 0.072],
    [sign * 0.128, 0.068, 0.115],
  ]);
  stroke(arm, rust, 0.0045, [
    [sign * 0.065, -0.117, 0.058],
    [sign * 0.025, -0.124, 0.081],
    [-sign * 0.023, -0.124, 0.082],
  ]);
  stroke(elbow, rust, 0.0043, [
    [sign * 0.061, -0.102, 0.047],
    [sign * 0.037, -0.118, 0.068],
    [sign * 0.018, -0.137, 0.068],
  ]);
  stroke(thigh, "#283142", 0.004, [
    [sign * 0.085, -0.348, 0.05],
    [sign * 0.051, -0.353, 0.09],
    [0, -0.356, 0.108],
    [-sign * 0.064, -0.354, 0.081],
  ]);
  stroke(head, "#1e1b30", 0.004, [
    [sign * 0.093, 0.069, 0.141],
    [sign * 0.117, 0.099, 0.132],
    [sign * 0.131, 0.144, 0.111],
  ]);
}
