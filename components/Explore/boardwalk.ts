import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { Sketch, paper, pen, type Point } from "./ink";
import { R } from "./navigation";

const red = "#d64d39",
  yellow = "#ffc34c",
  blue = "#427c9f",
  mint = "#68c9b2";
const bulb = new SphereGeometry(1, 6, 5);
export const pole = 5.485;
const height = 4.631;

export function bollard(s: Sketch) {
  s.cylinder([0, 1.985, 0], 0.137, 5.319, blue);
  s.cylinder([0, -0.045, 0], 0.245, 1.055, red);
  for (const y of [-0.224, 0.023, 0.28])
    s.cylinder([0, y, 0], 0.251, 0.131, paper);
  s.cylinder([0, 0.537, 0], 0.295, 0.091, pen);
  s.cylinder([0, 4.391, 0], 0.215, 0.244, red);
  s.cylinder([0, 4.521, 0], 0.264, 0.052, pen);
  s.shape(bulb, [0, 4.718, 0], [0.169, 0.199, 0.174], "#fff4bc");
}

export function pennants(s: Sketch, j: number) {
  const y = (x: number) =>
    height - (1.13 - 0.14 * (j % 2)) * (1 - (x / pole) ** 2);
  const flags = new Sketch();
  for (let i = 0; i < 18; i++) {
    const left = (i / 9 - 1) * pole,
      right = left + pole / 9;
    const x = (left + right) * 0.5;
    s.stroke([left, y(left), 0], [right, y(right), 0]);
    s.cylinder([left, y(left) - 0.043, 0], 0.064, 0.113, pen);
    s.shape(
      bulb,
      [left, y(left) - 0.144, 0],
      [0.078, 0.092, 0.078],
      i % 2 ? paper : yellow,
      undefined,
      false,
    );
    const color = [red, mint, yellow, blue, paper][(i + j) % 5];
    const tip: Point = [x + 0.055, y(x) - 0.47, 0.089];
    flags.panel(
      [
        [left + 0.081, y(left) - 0.015, 0],
        [right - 0.081, y(right) - 0.015, 0],
        tip,
      ],
      color,
    );
  }
  const group = flags.finish();
  s.group.add(group);
  return (time: number) => {
    // A shallow shear keeps the entire top edge on the sagging cable.
    group.matrixAutoUpdate = false;
    group.matrix.makeShear(
      0,
      0,
      0,
      0,
      0.046 * Math.sin(time * 2.35 + j),
      0.083 * Math.cos(time * 2.61 + j),
    );
  };
}

// A kite tied to the beach marker. Pivoting the whole line keeps the far
// end pinned to the marker as the breeze rolls the kite from side to side.
export function kite(s: Sketch) {
  s.cylinder([0, 0.672, 0], 0.086, 1.47, "#b97548");
  s.cylinder([0, 1.312, 0], 0.089, 0.16, paper);
  const line = new Sketch(),
    canvas = new Sketch();
  for (let i = 0; i < 21; i++) {
    const tether = (t: number): Point => [
      -0.512 * Math.sin(t * Math.PI),
      9.727 * t,
      0,
    ];
    line.stroke(tether(i / 21), tether((i + 1) / 21));
  }
  const spine: Point = [0, 0, 0.145];
  const corners: Point[] = [
    [0, 0.838, 0],
    [1, 0, 0],
    [0, -1.482, 0],
    [-1, 0, 0],
  ];
  for (let j = 0; j < 4; j++)
    canvas.panel(
      [corners[j], corners[(j + 1) % 4], spine],
      [yellow, red, paper, blue][j],
    );
  const string = line.finish(),
    sail = canvas.finish();
  sail.position.y = 9.727;
  string.position.y = 1.179;
  string.add(sail);
  s.group.add(string);
  const tail = Array.from({ length: 8 }, (_, j) => {
    const bow = new Sketch(),
      color = j % 2 ? red : yellow;
    bow.stroke([0, 0, 0], [0, -0.34, 0]);
    bow.panel(
      [
        [-0.174, -0.173, 0],
        [0, -0.268, 0],
        [-0.149, -0.356, 0],
      ],
      color,
    );
    bow.panel(
      [
        [0.171, -0.166, 0],
        [0, -0.268, 0],
        [0.171, -0.366, 0],
      ],
      color,
    );
    return bow.finish();
  });
  tail.forEach((link, i) => {
    (i ? tail[i - 1] : sail).add(link);
    link.position.y = i ? -0.34 : -1.481;
  });
  return (time: number) => {
    if (!s.group.visible) return;
    string.rotation.z = 0.395 + 0.296 * Math.sin(time * 0.82);
    string.rotation.x = 0.31 + 0.15 * Math.cos(time * 0.647);
    sail.rotation.set(
      -0.128 + 0.124 * Math.sin(time * 1.84),
      -0.72,
      0.034 * Math.cos(time * 1.561),
    );
    tail.forEach((link, i) => {
      link.rotation.z = 0.192 * Math.sin(3.22 * time - 0.747 * i) + 0.048;
      link.rotation.x = 0.112 * Math.cos(2.86 * time - 0.56 * i);
    });
  };
}

// A pair of narrow strips run along the painted wet-sand edge. Construct
// each vertex at the right radius, even at the ends where the ground falls.
export function surf(s: Sketch) {
  const n = 56;
  const indices = [];
  const pos = new Float32BufferAttribute(new Float32Array((n + 1) * 12), 3);
  for (let k = 0; k < 2; k++)
    for (let j = 0; j < n; j++) {
      const i = (j + k * (n + 1)) * 2;
      if (k === 1 && j % 11 >= 8) continue;
      indices.push(i, i + 1, i + 2, i + 1, i + 2, i + 3);
    }
  const geo = new BufferGeometry();
  geo.setAttribute("position", pos);
  geo.setIndex(indices);
  const foam = new Mesh(
    geo,
    new MeshBasicMaterial({ color: "#fff9e4", side: DoubleSide }),
  );
  foam.frustumCulled = false;
  s.group.add(foam);
  const q = new Vector3();
  let prev = -1;
  return (time: number) => {
    if (!s.group.visible || prev === time) return;
    prev = time;
    for (let j = 0; j <= n; j++) {
      const z = 6.076 * (j / n - 0.5);
      const wave =
        2.72 + 0.258 * Math.sin(z * 3.654) + 0.626 * Math.sin(z * 1.053);
      for (let k = 0; k < 2; k++) {
        const t = 1.65 * time + k * 1.957 + 0.427 * z;
        const x =
          wave + k * 0.435 + 0.176 * Math.sin(t) + 0.022 * Math.cos(13 * z + t);
        const w =
          (k ? 0.036 : 0.067) *
          (0.97 + 0.647 * Math.cos(11.1 * z + t)) *
          Math.sin((j * Math.PI) / n);
        for (const u of [0, 1]) {
          q.set(x + u * w, R, z).setLength(R + 0.003);
          pos.setXYZ((j + k * (n + 1)) * 2 + u, q.x, q.y - R, q.z);
        }
      }
    }
    pos.needsUpdate = true;
  };
}
