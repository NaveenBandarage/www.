import { Group, Matrix4, Plane, Vector3, Material } from "three";
import { Sketch, print, pen, paper } from "./ink";

const coral = "#dc5842",
  gold = "#f8bc46",
  blue = "#467ca2",
  mint = "#47867c",
  steel = "#405061";

function gondola(color: string) {
  const s = new Sketch();
  s.box([0, -0.36, 0], [1.28, 0.62, 1.19], color);
  s.box([0, -0.66, 0], [1.2, 0.12, 1.12], steel);
  s.box([0, -0.068, 0], [1.32, 0.096, 1.23], paper);
  s.box([0, 0.526, 0], [1.39, 0.105, 1.29], color);
  for (const k of [-1, 1]) {
    for (const d of [-1, 1])
      s.box([0.568 * d, 0.23, k * 0.533], [0.058, 0.61, 0.065], steel);
    s.box([0, 0.177, k * 0.56], [1.21, 0.058, 0.062], steel);
    s.box([0, 0.206, k * 0.562], [0.07, 0.58, 0.072], steel);
    s.cylinder([0, -0.349, k * 0.6], 0.3, 0.04, paper, [Math.PI / 2, 0, 0]);
    s.cylinder([0, -0.349, k * 0.63], 0.18, 0.05, color, [Math.PI / 2, 0, 0]);
  }
  return s.finish();
}

export function wheel(s: Sketch) {
  const spoke = new Sketch();
  const r = 6.45,
    h = 8.28,
    count = 16;
  for (const k of [-1, 1]) {
    // The frame stands outside the axis of the suspended cars.
    for (const side of [-1, 1]) {
      s.box(
        [side * 1.18, h * 0.5 - 0.086, k * 1.13],
        [0.29, 8.97, 0.31],
        coral,
        [0, 0, side * 0.284],
      );
      s.box([side * 2.33, 0.021, k * 1.13], [0.84, 0.69, 0.83], steel);
    }
    s.box([0, 3.46, k * 1.12], [2.85, 0.18, 0.29], coral);
    for (let i = 0; i < count * 4; i++) {
      const a = (i * 2 * Math.PI) / (count * 4),
        sin = Math.sin(a),
        cos = Math.cos(a);
      for (const radius of [r, r - 0.84]) {
        spoke.box(
          [radius * sin, radius * cos, k * 0.74],
          [radius * 0.1, 0.105, 0.134],
          paper,
          [0, 0, -a],
        );
      }
      spoke.box(
        [(r - 0.4) * sin, (r - 0.4) * cos, k * 0.74],
        [0.065, 1.01, 0.07],
        gold,
        [0, 0, -a + (i % 2 ? 0.61 : -0.61)],
        false,
      );
      if (i % 2 === 0) {
        spoke.stroke([0, 0, k * 0.75], [r * sin, r * cos, k * 0.74]);
        spoke.cylinder(
          [r * sin, r * cos, k * 0.82],
          0.169,
          0.098,
          i % 4 === 0 ? gold : paper,
          [Math.PI / 2, 0, 0],
        );
      }
      if (i % 4 === 0 && k === 1)
        spoke.cylinder([r * sin, r * cos, 0], 0.126, 1.51, steel, [
          Math.PI / 2,
          0,
          0,
        ]);
    }
  }
  const rotor = spoke.finish();
  rotor.position.y = h;
  s.group.add(rotor);
  const cars = [coral, blue, gold, mint].map(gondola);
  const cabins = Array.from({ length: count }, (_, i) => {
    const car = cars[i % cars.length].clone();
    rotor.add(car);
    const angle = (i * 2 * Math.PI) / count;
    car.position.set(r * Math.cos(angle), r * Math.sin(angle), 0);
    return { car, angle };
  });
  const sign = print("CONEY ISLAND", "#b8423c", paper, 504, 92);
  s.cylinder([0, h, 0], 1.76, 2.91, gold, [Math.PI / 2, 0, 0]);
  for (const k of [-1, 1]) {
    s.box([0, h, k * 1.47], [4.3, 0.94, 0.131], coral);
    s.decal(sign, [0, h, k * 1.546], 4.2, 0.84, [0, k === 1 ? 0 : Math.PI, 0]);
    for (let i = 0; i < 13; i++)
      s.cylinder(
        [1.9 * Math.sin(i * 0.48), h + 1.9 * Math.cos(i * 0.48), k * 1.31],
        0.145,
        0.109,
        paper,
        [Math.PI / 2, 0, 0],
      );
  }
  return (time: number) => {
    if (!s.group.visible) return;
    const phase = time * 0.159;
    rotor.rotation.z = phase;
    for (const { car, angle } of cabins) {
      // Each hinge cancels the wheel rotation. A slight outward swing peaks
      // at the sides where centripetal acceleration is horizontal.
      car.rotation.z =
        -phase +
        0.017 * Math.cos(angle + phase) +
        0.009 * Math.sin(2.34 * time + angle);
    }
  };
}

function trainCar(sign: boolean) {
  const s = new Sketch();
  s.box([0, 1.19, 0], [6.63, 1.92, 2.29], "#c9c8b7");
  s.box([0, 2.132, 0], [6.65, 0.178, 2.3], "#a3b1b1");
  s.box([0, 2.25, 0], [6.44, 0.15, 1.88], "#c4c7be");
  s.box([0, 2.39, 0], [2.86, 0.22, 1.26], "#737f89");
  s.box([0, 0.244, 0], [6.46, 0.264, 2.31], steel);
  for (const k of [-1, 1]) {
    const z = 1.151 * k;
    s.box([0, 1.852, z], [6.59, 0.14, 0.036], blue);
    for (const y of [0.411, 0.506, 0.601])
      s.box([0, y, z], [6.59, 0.041, 0.037], "#95a6a7", undefined, false);
    for (const x of [-2.24, 2.24]) {
      s.cylinder([x, 0.198, 1.07 * k], 0.421, 0.133, steel, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.box([x, 1.019, z + k * 0.025], [1.28, 1.58, 0.07], "#9aa6a9");
      s.box([x, 1.021, z + k * 0.07], [0.069, 1.52, 0.06], steel);
      for (const side of [-1, 1]) {
        s.box(
          [x + side * 0.317, 1.265, z + k * 0.085],
          [0.402, 0.779, 0.075],
          pen,
        );
        s.box(
          [x + side * 0.317, 1.326, z + k * 0.13],
          [0.347, 0.576, 0.045],
          "#568197",
        );
      }
    }
    for (let i = -1; i <= 1; i++) {
      const x = 0.997 * i;
      s.box([x, 1.253, z + k * 0.03], [0.901, 0.917, 0.061], pen);
      s.box([x, 1.263, z + k * 0.077], [0.776, 0.79, 0.043], "#3e6171");
      s.box(
        [x, 1.565, z + k * 0.112],
        [0.753, 0.071, 0.029],
        paper,
        undefined,
        false,
      );
      s.panel(
        [
          [x - 0.334, 1.449, z + k * 0.134],
          [x - 0.028, 1.449, z + k * 0.134],
          [x + 0.336, 1.046, z + k * 0.134],
          [x + 0.057, 1.046, z + k * 0.134],
        ],
        "#5f8290",
        false,
      );
    }
    if (sign) {
      s.cylinder([-1, 1.932, z + 0.051 * k], 0.327, 0.09, coral, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.box(
        [-1, 1.927, z + 0.104 * k],
        [0.135, 0.031, 0.018],
        paper,
        undefined,
        false,
      );
    }
    s.box([k * 3.317, 1.269, 0], [0.098, 1.078, 2.15], steel);
    for (const d of [-1, 1]) {
      s.box([k * 3.378, 1.301, d * 0.629], [0.06, 0.776, 0.727], "#4f7285");
      s.cylinder(
        [k * 3.344, 0.594, d * 0.876],
        0.194,
        0.112,
        k > 0 ? paper : coral,
        [0, 0, Math.PI * 0.5],
      );
    }
  }
  return s.finish();
}

export function elevated(s: Sketch, m: Matrix4, reversed: boolean) {
  for (const k of [-1, 1]) {
    const x = k * 4.91;
    s.box([x, 1.98, 0], [0.44, 5.02, 1.19], mint);
    s.box([x, -0.19, 0], [0.71, 0.93, 1.48], steel);
    s.box([k * 3.96, 3.72, 0], [0.26, 2.76, 0.78], mint, [0, 0, k * 0.81]);
    for (const z of [-0.58, 0.58]) s.box([x, 1.96, z], [0.62, 5, 0.12], mint);
    for (let i = 0; i < 12; i++)
      s.box([x, 1 + i * 0.28, 0.67], [0.1, 0.1, 0.06], steel, undefined, false);
    s.box([0, 5.098, k * 0.863], [15.09, 0.109, 0.101], pen);
    s.box([0, 4.764, k * 1.472], [14.65, 0.428, 0.095], "#38685f");
    for (let i = -13; i < 14; i++)
      s.box([i * 0.53, 4.717, k * 1.526], [0.075, 0.691, 0.094], mint, [
        0,
        0,
        i % 2 ? 0.78 : -0.78,
      ]);
    // Tunnel portals at both ends of the elevated section.
    s.box([k * 6.42, 6.455, 0], [0.183, 3.057, 2.88], pen);
    s.box([k * 6.42, 7.993, 0], [0.587, 0.27, 3.41], steel);
    for (const side of [-1, 1])
      s.box([k * 6.42, 6.517, side * 1.454], [0.63, 3.132, 0.186], steel);
  }
  s.box([0, 4.71, 0], [15, 0.69, 2.85], mint);
  for (const h of [4.36, 5.04]) s.box([0, h, 0], [15.1, 0.1, 2.97], steel);
  const plate = print("Atlantic Av", "#263449");
  for (const side of [-1, 1])
    s.decal(plate, [0, 4.72, 1.596 * side], 3.3, 0.57, [
      0,
      side > 0 ? 0 : Math.PI,
      0,
    ]);
  const train = new Group();
  const coach = trainCar(false);
  for (let i = -1; i <= 1; i++) {
    const car = i === 1 ? trainCar(true) : coach.clone();
    car.position.x = i * 6.92;
    train.add(car);
  }
  train.position.y = 5.16;
  train.rotation.y = reversed ? Math.PI : 0;
  s.group.add(train);
  const planes = [-1, 1].map((sign) =>
    new Plane(new Vector3(sign, 0, 0), 6.48).applyMatrix4(m),
  );
  train.traverse((obj) => {
    if ("material" in obj) (obj.material as Material).clippingPlanes = planes;
  });
  return (time: number) => {
    if (!s.group.visible) return;
    // The wrap happens entirely behind the portal. The train coasts slowly
    // through the station and gathers speed on its way out.
    const t = ((time + (reversed ? 7 : 2.5)) % 14) - 5.5;
    train.position.x = (reversed ? -1 : 1) * t * (2.6 + 0.18 * t * t);
    train.visible = Math.abs(train.position.x) < 17.25;
  };
}
