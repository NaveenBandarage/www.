import {
  BufferGeometry,
  Color,
  DodecahedronGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from "three";
import { Sketch, paper, random, type Point } from "./ink";
import { R } from "./navigation";

const stone = new DodecahedronGeometry(1);
const bush = new DodecahedronGeometry(1, 1);
const greens = ["#588648", "#477d50", "#568464", "#619354"];
const flower = [
  ["#f1b75d", "#cc7148"],
  [paper, "#ffe477"],
  ["#ffb19f", paper],
  ["#a195e3", "#f6be59"],
];

export function border(s: Sketch, j: number, seed: number) {
  const rand = random(seed);
  const ground = (x: number, z: number) =>
    Math.sqrt(R * R - x * x - z * z) - R - 0.022;
  for (let i = 0; i < 8; i++) {
    const x = (rand() - 0.5) * 0.87,
      z = i * 0.624 - 2.1;
    const size = (0.39 + rand() * 0.5) * (i === 0 || i === 7 ? 0.57 : 1);
    const rock = i % 4 === 1;
    s.shape(
      rock ? stone : bush,
      [x, ground(x, z) + size * 0.154, z],
      [size * 0.93, size * (rock ? 0.54 : 0.83), size],
      rock ? "#938e82" : greens[(i + j) % 4],
      [0, rand() * 6, rand() * 0.22],
      rock,
    );
    // Leafy silhouette and light-catching clusters over the shaded mass.
    if (!rock)
      for (let h = 0; h < 19; h++) {
        const a = rand() * Math.PI * 2,
          r = Math.sqrt(rand());
        const u = x + Math.sin(a) * size * 0.96 * r,
          v = z + Math.cos(a) * size * r;
        const y = ground(x, z) + size * (0.165 + 0.81 * Math.sqrt(1 - r * r));
        s.panel(
          [
            [u - 0.066, y - 0.045, v],
            [u + 0.067, y + 0.084, v + 0.067],
            [u + 0.036, y - 0.03, v + 0.1],
          ],
          h % 2 ? "#8aac49" : "#a6bd69",
          false,
        );
      }
  }
  for (let n = 0; n < 76; n++) {
    const x = rand() * 1.86 - 1.33,
      z = rand() * 5.85 - 2.925;
    const y = ground(x, z),
      height = 0.077 + rand() * 0.216;
    for (const sign of [-1, 1]) {
      const b = sign * rand() * 0.183;
      s.panel(
        [
          [x - 0.071, y, z],
          [x + b, y + height, z + rand() * 0.15],
          [x + 0.054, y, z + 0.033],
        ],
        sign < 0 ? "#629444" : "#a6bc55",
        false,
      );
    }
    if (n % 3) continue;
    const top: Point = [x - 0.064, y + height + 0.068, z];
    const tint = flower[j][n % 2];
    s.stroke([x, y, z], top);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257,
        u = 0.075 * Math.cos(a),
        v = 0.075 * Math.sin(a);
      s.panel(
        [
          top,
          [x - 0.065 + u, top[1] + 0.023 - v * 0.3, z + v],
          [x - 0.061 + u - v * 0.74, top[1] + 0.04 - v * 0.3, z + v + u * 0.74],
        ],
        tint,
        false,
      );
    }
  }
}

// One instanced draw per grove. The petal tips fold along the central vein.
// The breeze is continuous in local coordinates across the path.
export function drift(s: Sketch, autumn: boolean) {
  const geo = new BufferGeometry();
  geo.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        -0.052, 0, 0, 0, 0.022, -0.035, 0.054, 0, 0, 0, 0.018, 0.031, 0, -0.008,
        0.003,
      ],
      3,
    ),
  );
  geo.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const count = autumn ? 29 : 58;
  const leaves = new InstancedMesh(geo, material, count);
  leaves.frustumCulled = false;
  s.group.add(leaves);
  const rand = random(autumn ? 246 : 95);
  const matrix = new Object3D(),
    tint = new Color();
  const fall = Array.from({ length: count }, (_, i) => {
    leaves.setColorAt(
      i,
      tint.set(
        (autumn
          ? ["#cc6443", "#e49349", "#f0ba54"]
          : ["#ffa29b", "#ffbbb2", "#fff6df"])[i % 3],
      ),
    );
    return {
      phase: rand() * 7,
      x: rand() * 9 - 5.4,
      z: rand() * 9 - 4.51,
      period: 4 + rand() * 3.5,
      scale: (autumn ? 1.36 : 0.8) * (0.61 + rand() * 0.65),
    };
  });
  let prev = -1;
  return (time: number, up: Vector3) => {
    if (prev === time || !s.group.visible) return;
    prev = time;
    leaves.visible = up.x > 0.455;
    if (!leaves.visible) return;
    for (let i = 0; i < count; i++) {
      const { phase, x, z, period, scale } = fall[i],
        t = (time / period + phase) % 1;
      const a = t * 8.7 + phase * 13;
      const px = x + 1.95 * t + 0.507 * Math.sin(a) + 0.41 * Math.cos(time + z),
        pz = z + 0.33 * Math.cos(a * 0.74);
      const py =
        4.659 * (1 - t) -
        (px * px + pz * pz) / (2 * R) +
        0.067 * Math.cos(a * 2);
      matrix.position.set(px, py, pz);
      matrix.scale.setScalar(scale * Math.min(1, t * 7, (1 - t) * 13));
      matrix.rotation.set(
        0.73 * Math.sin(a),
        a * 1.7,
        0.95 * Math.sin(a * 1.7),
      );
      matrix.updateMatrix();
      leaves.setMatrixAt(i, matrix.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
  };
}

const iron = "#234c49",
  leaf = "#71954e";
export function arborPost(s: Sketch) {
  s.box([0, -0.151, 0], [0.541, 0.597, 0.541], "#b2a892");
  s.box([0, 0.184, 0], [0.61, 0.112, 0.61], "#dbcea1");
  s.cylinder([0, 1.331, 0], 0.194, 2.336, iron);
  for (const h of [0.309, 0.534, 2.02, 2.32])
    s.cylinder([0, h, 0], 0.289, 0.081, "#998955");
  for (let i = 0; i < 10; i++) {
    const a = 0.32 + i * 0.207;
    const point = (t: number): Point => [
      Math.sin(t * 6) * 0.129,
      t,
      Math.cos(t * 6) * 0.129,
    ];
    s.stroke(point(a), point(a + 0.213));
    const [x, y, z] = point(a);
    s.panel(
      [
        [x, y, z],
        [x + 0.16, y + 0.06, z + 0.18],
        [x + 0.24, y - 0.12, z + 0.12],
      ],
      leaf,
      false,
    );
  }
}

export const arborSpan = 4.754,
  arborDepth = 1.48;

export function arbor(s: Sketch) {
  const rand = random(214);
  const point = (t: number, z: number): Point => [
    arborSpan * Math.sin(t),
    2.31 + Math.cos(t) * 2.13,
    z,
  ];
  const segments = 30;
  for (let i = 0; i <= segments; i++) {
    const a = Math.PI * (i / segments - 0.5);
    const [x, y] = point(a, 0);
    if (!(i % 2)) s.box([x, y, 0], [0.076, 0.089, arborDepth * 2 + 0.48], iron);
    if (!i) continue;
    const [u, v] = point(a - Math.PI / segments, 0);
    for (const z of [-arborDepth, 0, arborDepth]) {
      const len = Math.hypot(x - u, y - v),
        rot = Math.atan2(y - v, x - u);
      s.box(
        [0.5 * (x + u), 0.5 * (y + v), z],
        [len + 0.019, 0.127, 0.121],
        iron,
        [0, 0, rot],
      );
      if (z !== 0) {
        s.stroke([x, y - 0.255, z], [u, v - 0.255, z]);
        s.stroke([x, y, z], [u, v - 0.255, z]);
      }
    }
    // Irregular gaps in the canopy leave patches of sky between the ribs.
    if (Math.abs(a) < 0.3 && i % 3) continue;
    for (let k = 0; k < 6; k++) {
      const t = a - rand() * 0.093;
      const [bx, by, bz] = point(t, (rand() - 0.5) * 3.42);
      const size = 0.143 + rand() * 0.26;
      s.shape(
        stone,
        [bx, by + 0.097, bz],
        [size * 1.36, size * 0.91, size * 1.13],
        greens[k % 4],
        [0, t, 0.25],
        false,
      );
      for (let h = 0; h < 6; h++) {
        const dx = bx + (rand() - 0.5) * size * 2.56,
          dz = bz + (rand() - 0.5) * size * 2.4;
        const dy = by - size * 0.4;
        s.panel(
          [
            [dx - 0.116, dy, dz],
            [dx + 0.085, dy - 0.073, dz - 0.093],
            [dx + 0.122, dy + 0.106, dz - 0.021],
            [dx + 0.037, dy + 0.098, dz + 0.14],
          ],
          h % 2 ? leaf : "#89a958",
          false,
        );
      }
      if (rand() > 0.58) continue;
      const length = size * 1.13 + 0.43 * rand();
      for (let h = 0; h < 7; h++) {
        const q = h / 6,
          r = 0.138 - q * 0.098;
        const dx = bx + 0.065 * Math.sin(h * 2),
          dz = bz + 0.072 * Math.cos(h);
        const dy = by - 0.042 - q * length;
        const color = ["#826293", "#ae8fc2", "#d9a9ce", "#ecd5e2"][
          Math.floor(q * 3.9)
        ];
        s.panel(
          [
            [dx - r, dy, dz],
            [dx, dy + 0.06, dz + 0.068],
            [dx + r, dy - 0.023, dz],
            [dx, dy - 0.118, dz - 0.033],
          ],
          color,
          false,
        );
        s.panel(
          [
            [dx, dy, dz - r],
            [dx, dy + 0.048, dz],
            [dx, dy - 0.021, dz + r],
            [dx, dy - 0.106, dz],
          ],
          color,
          false,
        );
      }
    }
  }
}
