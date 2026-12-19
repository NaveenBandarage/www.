import { LatheGeometry, MeshBasicMaterial, Vector2 } from "three";
import { Sketch, paint, random, pen, paper, type Point } from "./ink";
const golden = "#ffb526";
const iron = "#364358";
const green = "#15705b";
const red = "#ed5946";

export function signal(s: Sketch, name: MeshBasicMaterial) {
  s.cylinder([0, 2.42, 0], 0.15, 4.85, iron);
  s.cylinder([0, 0.36, 0], 0.35, 0.72, iron);
  s.box([0, 4.57, 0], [0.15, 0.13, 0.16], iron);
  s.box([-1.48, 4.57, 0], [3.1, 0.115, 0.14], iron);
  s.stroke([0, 4.08, 0], [-1.32, 4.53, 0]);
  s.box([-2.83, 4, 0], [0.52, 1.24, 0.38], golden);
  // Cast seams and the hinge on the back are visible approaching the junction.
  for (const y of [3.82, 4.18])
    s.box([-2.83, y, -0.186], [0.54, 0.038, 0.035], "#cf7c28");
  s.box([-2.83, 4.57, -0.16], [0.127, 0.32, 0.16], iron);
  s.box([-2.83, 3.673, -0.195], [0.195, 0.082, 0.013], paper);
  s.box([-2.83, 4, 0.2], [0.42, 1.13, 0.07], pen);
  const lamps: ((color: string) => void)[] = [];
  for (let i = 0; i < 3; i++) {
    lamps.push(
      s.swatch(() =>
        s.cylinder([-2.83, 4.36 - 0.36 * i, 0.251], 0.267, 0.079, pen, [
          Math.PI / 2,
          0,
          0,
        ]),
      ),
    );
    s.box([-2.83, 4.515 - 0.36 * i, 0.28], [0.32, 0.036, 0.23], iron);
  }
  s.box([0, 3.59, 0], [2.46, 0.5, 0.16], green);
  for (const side of [-1, 1])
    s.decal(name, [0, 3.59, side * 0.089], 2.45, 0.49, [
      0,
      side < 0 ? Math.PI : 0,
      0,
    ]);
  for (const y of [1.32, 1.42, 2.29, 2.48])
    s.cylinder([0, y, 0], 0.19, 0.045, "#829094");
  s.box([0, 2.38, 0.09], [0.61, 0.67, 0.36], golden);
  s.box([0, 2.38, 0.28], [0.49, 0.54, 0.041], pen);
  const stop = s.swatch(() => {
    s.box([0, 2.38, 0.31], [0.17, 0.18, 0.02], "#ffa655", undefined, false);
    for (let i = 0; i < 4; i++)
      s.box(
        [-0.069 + i * 0.048, 2.5, 0.315],
        [0.032, 0.13 - i * 0.011, 0.02],
        "#ffa655",
        undefined,
        false,
      );
    s.box(
      [-0.11, 2.36, 0.315],
      [0.05, 0.13, 0.02],
      "#ffa655",
      [0, 0, 0.55],
      false,
    );
  });
  const walk = s.swatch(() => {
    const white = "#dbffe0";
    s.box(
      [0.03, 2.545, 0.348],
      [0.077, 0.077, 0.016],
      white,
      [0, 0, 0.1],
      false,
    );
    for (const [x, y, h, r] of [
      [0, 2.41, 0.18, -0.22],
      [0.073, 2.415, 0.13, 0.71],
      [-0.083, 2.416, 0.12, -0.75],
      [0.047, 2.27, 0.148, 0.66],
      [-0.061, 2.27, 0.16, -0.57],
    ])
      s.box([x, y, 0.35], [0.055, h, 0.022], white, [0, 0, r], false);
  });
  let previous = -1;
  return (state: number) => {
    if (previous === state) return;
    previous = state;
    lamps.forEach((lamp, i) =>
      lamp(
        state === i
          ? [red, "#ffdc56", "#54f4a8"][i]
          : ["#674048", "#695342", "#375955"][i],
      ),
    );
    stop("#ff9453", state === 2);
    walk("#e5ffe2", state !== 2);
  };
}

export function subwaySign() {
  return paint(512, 116, (c) => {
    c.fillStyle = "#212938";
    c.fillRect(0, 0, 512, 116);
    c.fillStyle = paper;
    c.fillRect(0, 6, 512, 4);
    c.font = "bold 63px Arial";
    c.fillText("Subway", 16, 83);
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ["#ef6b35", "#2a76c9", "#f8ca4b"][i];
      c.beginPath();
      c.arc(292 + 83 * i, 65, 37, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = i === 2 ? pen : paper;
      c.font = "bold 52px Arial";
      c.fillText(["F", "A", "R"][i], 275 + 83 * i, 83);
    }
  });
}
export function subway(s: Sketch, sign: MeshBasicMaterial) {
  s.box([0, 0.035, 0], [3.85, 0.12, 1.32], pen);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 16; i++)
      s.box([-1.84 + i * 0.245, 0.53, k * 0.69], [0.044, 1, 0.05], green);
    s.box([0, 1, k * 0.69], [3.94, 0.11, 0.11], green);
    s.box([0, 0.21, k * 0.69], [3.91, 0.1, 0.11], green);
    s.cylinder([k * 1.9, 1.04, 0.69], 0.12, 2.08, green);
    s.cylinder([k * 1.9, 2.17, 0.69], 0.33, 0.28, paper);
    s.cylinder([k * 1.9, 2.35, 0.69], 0.33, 0.18, "#18a065");
  }
  s.box([0, 1.56, 0.69], [3.76, 0.872, 0.075], green);
  s.decal(sign, [0, 1.56, 0.74], 3.74, 0.85);
  s.decal(sign, [0, 1.56, 0.64], 3.74, 0.85, [0, Math.PI, 0]);
}
export function hydrant(s: Sketch) {
  s.cylinder([0, 0.39, 0], 0.32, 0.78, red);
  for (const y of [0.075, 0.68, 0.79])
    s.cylinder([0, y, 0], 0.44, 0.068, "#bb4536");
  s.cylinder([0, 0.9, 0], 0.42, 0.2, red, undefined, true);
  s.cylinder([0, 0.5, 0], 0.2, 0.59, "#9c3831", [0, 0, Math.PI / 2]);
  s.cylinder([0, 0.5, 0.16], 0.24, 0.18, "#bc4234", [Math.PI / 2, 0, 0]);
  s.stroke(
    [-0.23, 0.44, 0],
    [-0.19, 0.26, 0.17],
    [0, 0.22, 0.23],
    [0.16, 0.41, 0.25],
  );
}

// Two high-tops tied together over the cable. Pivot at the knot so the
// laces stay attached when the pair swings in opposite directions.
export function sneakers(s: Sketch, x: number) {
  const pair = [-1, 1].map((side) => {
    const shoe = new Sketch();
    const z = side * 0.119;
    shoe.stroke([0, 0, 0], [0, -0.187, 0.52 * z], [0, -0.347, z]);
    shoe.box([0, -0.36, z], [0.112, 0.114, 0.122], red);
    shoe.box([0.081, -0.444, z], [0.092, 0.259, 0.124], red);
    shoe.box([0.14, -0.444, z], [0.036, 0.292, 0.13], paper);
    shoe.box([0.064, -0.574, z], [0.118, 0.066, 0.13], paper, [0, 0, -0.18]);
    for (let i = 0; i < 3; i++)
      shoe.box(
        [0.027, -0.434 - i * 0.038, z],
        [0.023, 0.016, 0.11],
        paper,
        [0, 0, -0.23],
      );
    const mesh = shoe.finish();
    mesh.position.set(x, wireHeight(x), 0);
    mesh.rotation.y = side * 0.5;
    s.group.add(mesh);
    return mesh;
  });
  return (time: number) => {
    for (const [i, shoe] of pair.entries()) {
      const sign = i === 0 ? -1 : 1;
      shoe.rotation.z = 0.24 * sign + 0.144 * Math.sin(2.31 * time + i);
      shoe.rotation.x = -sign * (0.13 + 0.064 * Math.sin(time * 1.82 + i));
    }
  };
}

const shade = new LatheGeometry(
  [
    new Vector2(0.185, -0.3),
    new Vector2(0.291, -0.23),
    new Vector2(0.348, -0.114),
    new Vector2(0.354, 0),
    new Vector2(0.348, 0.114),
    new Vector2(0.291, 0.23),
    new Vector2(0.185, 0.3),
  ],
  12,
);

export function lantern(s: Sketch, x: number, y: number) {
  s.cylinder([x, y - 0.1, 0], 0.052, 0.2, iron);
  s.shape(shade, [x, y - 0.49, 0], [1, 1, 1], "#ec4233");
  for (const h of [0.18, 0.8]) s.cylinder([x, y - h, 0], 0.418, 0.078, golden);
  s.cylinder([x, y - 0.874, 0], 0.085, 0.103, red);
  s.cylinder([x, y - 1.009, 0], 0.091, 0.19, "#ffbd42");
  for (const sign of [-1, 1]) {
    s.box([x, y - 0.49, sign * 0.356], [0.16, 0.16, 0.016], golden, [
      0,
      0,
      Math.PI / 4,
    ]);
    s.box(
      [x, y - 0.49, sign * 0.369],
      [0.072, 0.072, 0.013],
      "#c9382d",
      [0, 0, Math.PI / 4],
      false,
    );
    for (const k of [-1, 1])
      s.stroke(
        [x + k * 0.116, y - 0.193, sign * 0.15],
        [x + k * 0.214, y - 0.318, sign * 0.25],
        [x + k * 0.244, y - 0.49, sign * 0.253],
        [x + k * 0.214, y - 0.66, sign * 0.25],
        [x + k * 0.116, y - 0.794, sign * 0.15],
      );
  }
}

// The opposing walls lean away from each other on the globe. Keep
// the ends inside both facades and use the same curve for every knot.
export const wireHeight = (x: number) => 4.8 + x * x * 0.0132;
export function cable(s: Sketch, lanterns: boolean) {
  const y = wireHeight;
  for (let j = -19; j < 19; j++) {
    const x = j * 0.5;
    s.stroke([x, y(x), 0], [x + 0.5, y(x + 0.5), 0]);
  }
  if (!lanterns) return;
  // Group at similar suspension heights to move a whole row in the breeze
  // without giving every little lantern its own paint and outline draw.
  const rows = [
    [-3, -1.5, 0, 1.5, 3],
    [-4.5, 4.5],
    [-6, 6],
    [-7.5, 7.5],
  ].map((xs) => {
    const lamps = new Sketch();
    const anchor = y(xs[0]);
    for (const x of xs) lantern(lamps, x, y(x) - anchor);
    const row = lamps.finish();
    row.position.y = anchor;
    s.group.add(row);
    return row;
  });
  return (time: number) => {
    for (const [i, row] of rows.entries())
      row.rotation.x =
        0.093 * Math.sin(1.76 * time + i * 0.37) +
        0.048 * Math.cos(2.63 * time + i);
  };
}

export function parkBench(s: Sketch) {
  for (const side of [-1, 1]) {
    s.box([side * 0.73, 0.24, 0], [0.067, 0.54, 0.55], iron);
    s.box([side * 0.73, 0.66, -0.27], [0.07, 0.83, 0.08], iron, [-0.12, 0, 0]);
  }
  for (let i = 0; i < 4; i++) {
    s.box([0, 0.48, -0.18 + 0.143 * i], [2.1, 0.065, 0.13], "#d88758");
    s.box(
      [0, 0.63 + i * 0.126, -0.23 - i * 0.018],
      [2.1, 0.11, 0.072],
      "#d88758",
    );
  }
}
export function garden(s: Sketch, seed: number) {
  const rand = random(123 + seed);
  const palette = [paper, "#ffdc61", "#e77178", "#f3956f"];
  for (let j = 0; j < 61; j++) {
    const x = rand() * 4.89 - 2.45,
      z = rand() * 1.7 - 0.85;
    const base = -(x * x + z * z) / 56 - 0.016;
    const h = 0.18 + rand() * 0.21;
    const top: Point = [x, base + h, z];
    for (let k = 0; k < 4; k++) {
      const a = k * 1.64 + rand();
      s.panel(
        [
          [x - 0.04, base - 0.03, z],
          [
            x + 0.18 * Math.sin(a),
            base + 0.061 + rand() * 0.113,
            z + 0.167 * Math.cos(a),
          ],
          [x + 0.04, base - 0.03, z],
        ],
        k % 2 ? "#436e50" : "#79a962",
        false,
      );
    }
    if (j % 3 === 0) continue;
    s.stroke([x - 0.04, base, z], top);
    const t = rand() * 0.72;
    const petal = (a: number, r: number, dy: number): Point => [
      x + r * Math.cos(a),
      base + h - r * Math.sin(a) * (0.19 + 0.21 * Math.sin(j)) + dy,
      z + r * Math.sin(a) * 0.96,
    ];
    const color = palette[(j + seed) % 4];
    for (let k = 0; k < 6; k++) {
      const a = t + (k * Math.PI) / 3;
      s.panel(
        [
          top,
          petal(a - 0.52, 0.062, 0),
          petal(a - 0.38, 0.085, 0.02),
          petal(a + 0.26, 0.087, 0.023),
          petal(a + 0.52, 0.058, 0),
        ],
        color,
        false,
      );
    }
    s.cylinder([x, base + h + 0.015, z], 0.062, 0.032, "#d89037");
  }
}
