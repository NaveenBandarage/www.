import {
  CylinderGeometry,
  IcosahedronGeometry,
  type MeshBasicMaterial,
} from "three";
import { type Point, Sketch, paint, paper, pen, print, random } from "./ink";
const metal = "#566478",
  red = "#cf5044",
  yellow = "#f8bd53",
  blue = "#325f8e";

function edition(night: boolean) {
  return paint(210, 272, (c) => {
    const accent = night ? "#48647d" : red;
    c.fillStyle = paper;
    c.fillRect(0, 0, 210, 272);
    c.fillStyle = pen;
    c.font = "bold 33px Georgia,serif";
    c.textAlign = "center";
    c.fillText(night ? "Night Owl" : "The Block", 105, 40);
    c.fillRect(9, 49, 192, 3);
    c.fillStyle = accent;
    c.fillRect(11, 60, 188, 104);
    c.fillStyle = yellow;
    c.beginPath();
    c.arc(128, 100, 29, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = pen;
    for (let i = 0; i < 10; i++) {
      const h = i === 3 ? 79 : 21 + 30 * Math.cos(i * 5) ** 2;
      c.fillRect(11 + i * 19, 164 - h, 18, h);
      c.fillStyle = paper;
      for (let row = 11; row < h - 5; row += 15)
        c.fillRect(17 + i * 19, 164 - row, 5, 5);
      c.fillStyle = pen;
    }
    c.fillRect(76, 70, 3, 22);
    c.font = "900 24px Arial";
    c.fillText(night ? "AFTER HOURS" : "ON THE BLOCK", 105, 194, 193);
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 8; i++)
        c.fillRect(
          11 + 65 * k,
          201 + i * 8,
          i === 7 ? 32 : 59 - (i % 3) * 4,
          3,
        );
  });
}

// Two neighboring vending boxes, each stocked with a different edition.
function news(s: Sketch, prints: MeshBasicMaterial[]) {
  for (const sign of [-1, 1]) {
    const x = sign * 0.326,
      color = sign < 0 ? red : yellow;
    s.box([x, 0.175, 0], [0.38, 0.39, 0.354], color);
    s.box([x, 0.031, 0], [0.524, 0.097, 0.47], metal);
    s.box([x, 0.737, 0], [0.604, 0.843, 0.48], color);
    s.box([x, 1.162, 0], [0.627, 0.059, 0.517], color);
    s.box([x, 0.69, 0.244], [0.516, 0.613, 0.044], pen);
    s.decal(prints[sign < 0 ? 0 : 1], [x, 0.688, 0.269], 0.416, 0.541);
    s.box([x - 0.186, 1.078, 0.247], [0.131, 0.08, 0.035], pen);
    s.box(
      [x - 0.186, 1.092, 0.267],
      [0.084, 0.014, 0.011],
      paper,
      undefined,
      false,
    );
    s.box([x + 0.051, 1.07, 0.286], [0.204, 0.034, 0.107], metal);
    for (const y of [0.45, 0.85])
      s.box([x - 0.284, y, 0.241], [0.044, 0.139, 0.031], metal);
  }
}

function mailbox(s: Sketch) {
  for (const x of [-0.314, 0.314])
    for (const z of [-0.228, 0.228])
      s.box([x, 0.235, z], [0.084, 0.523, 0.082], blue);
  s.cylinder([0, 1.03, 0], 0.596, 0.736, blue, [0, 0, Math.PI / 2]);
  s.box([0, 0.714, 0], [0.738, 0.65, 0.601], blue);
  s.box([0, 1.04, 0.315], [0.641, 0.183, 0.105], blue);
  s.box([0, 1.063, 0.371], [0.562, 0.059, 0.018], pen);
  s.box([0, 1.007, 0.381], [0.381, 0.023, 0.069], metal);
  s.box([0, 0.694, 0.308], [0.442, 0.259, 0.019], paper);
  s.stroke([-0.218, 0.817, 0.32], [0, 0.669, 0.32], [0.218, 0.817, 0.32]);
  s.stroke([-0.218, 0.568, 0.32], [-0.063, 0.712, 0.32]);
  s.stroke([0.218, 0.568, 0.32], [0.063, 0.712, 0.32]);
  for (const x of [-0.373, 0.373]) {
    s.box([x, 0.74, 0], [0.011, 0.291, 0.431], paper);
    s.box([x * 1.025, 0.75, 0], [0.013, 0.026, 0.343], red, undefined, false);
    s.box([x * 1.025, 0.676, 0], [0.013, 0.054, 0.343], blue, undefined, false);
  }
}

const pipe = new CylinderGeometry(0.5, 0.5, 1, 6);
function bicycle(
  s: Sketch,
  color: string,
  shadow: (a: Point, b: Point, d: number) => void,
) {
  // Tubing in the side elevation. Wheels are open between the spokes.
  function tube(
    x: number,
    y: number,
    u: number,
    v: number,
    z: number,
    d: number,
    c: string,
  ) {
    shadow([x, y, z], [u, v, z], d);
    s.shape(
      pipe,
      [(x + u) / 2, (y + v) / 2, z],
      [d, Math.hypot(x - u, y - v), d],
      c,
      [0, 0, -Math.atan2(u - x, v - y)],
      false,
    );
  }
  for (const x of [-0.55, 0.55]) {
    const wheel = (i: number, r: number): Point => [
      x + Math.sin((i * Math.PI) / 12) * r,
      0.35 + Math.cos((i * Math.PI) / 12) * r,
      0.081,
    ];
    for (let k = 0; k < 24; k++) {
      shadow(wheel(k, 0.338), wheel(k + 1, 0.338), 0.044);
      s.panel(
        [
          wheel(k, 0.356),
          wheel(k + 1, 0.356),
          wheel(k + 1, 0.317),
          wheel(k, 0.317),
        ],
        pen,
        false,
      );
      if (k % 2 === 0) s.stroke([x, 0.35, 0.082], wheel(k, 0.321));
    }
    s.cylinder([x, 0.35, 0.083], 0.081, 0.082, metal, [Math.PI / 2, 0, 0]);
  }
  for (const [x, y, u, v] of [
    [-0.55, 0.35, -0.179, 0.83],
    [-0.55, 0.35, -0.031, 0.309],
    [-0.179, 0.83, -0.031, 0.309],
    [-0.031, 0.309, 0.362, 0.801],
    [0.362, 0.801, -0.19, 0.797],
    [0.368, 0.875, 0.55, 0.35],
  ])
    tube(x, y, u, v, 0.11, 0.046, color);
  tube(-0.149, 0.73, -0.205, 0.94, 0.122, 0.04, metal);
  tube(0.372, 0.851, 0.331, 0.996, 0.102, 0.04, metal);
  s.box([-0.184, 0.93, 0.117], [0.229, 0.065, 0.124], pen, [0, 0, -0.043]);
  s.cylinder([0.332, 0.989, 0.095], 0.043, 0.448, metal, [Math.PI / 2, 0, 0]);
  for (const z of [-0.128, 0.312])
    s.box([0.289, 0.99, z], [0.133, 0.043, 0.054], pen);
  s.cylinder([-0.031, 0.309, 0.126], 0.206, 0.041, pen, [Math.PI / 2, 0, 0]);
  s.cylinder([-0.031, 0.309, 0.151], 0.149, 0.018, metal, [Math.PI / 2, 0, 0]);
  tube(-0.031, 0.309, 0.1, 0.255, 0.17, 0.03, pen);
  s.box([0.096, 0.254, 0.211], [0.108, 0.035, 0.088], pen);
  for (const x of [-0.316, 0.316]) tube(x, 0, x, 0.73, -0.08, 0.077, metal);
  tube(-0.316, 0.727, 0.316, 0.727, -0.08, 0.077, metal);
  s.stroke(
    [0.236, 0.8, 0.14],
    [0.347, 0.694, -0.164],
    [0.282, 0.61, -0.167],
    [0.204, 0.607, 0.154],
    [0.236, 0.8, 0.14],
  );
}

const fruit = new IcosahedronGeometry(1, 0);
function produce(s: Sketch, label: MeshBasicMaterial, seed: number) {
  const rand = random(seed + 398);
  const wood = "#be8151";
  for (const x of [-0.94, 0.94])
    for (const z of [-0.273, 0.273])
      s.box([x, 0.387, z], [0.083, 0.81, 0.094], wood);
  for (const y of [0.143, 0.356, 0.569]) {
    s.box([0, y, 0], [1.978, 0.174, 0.622], y > 0.2 ? "#a56b4a" : wood);
    for (const x of [-0.947, 0.947])
      s.box([x, y, 0], [0.077, 0.186, 0.71], "#dc9a5e");
  }
  s.decal(label, [0, 0.392, 0.317], 1.632, 0.357);
  for (const [i, color] of ["#d8533f", "#f9a32d", "#94b451"].entries()) {
    const center = (i - 1) * 0.669;
    s.box([center, 0.744, 0], [0.643, 0.182, 0.702], "#53754a", [0.28, 0, 0]);
    s.box(
      [center, 0.738, 0.34],
      [0.641, 0.143, 0.043],
      "#ebac70",
      [0.28, 0, 0],
    );
    for (const x of [-0.318, 0.318])
      s.box(
        [x + center, 0.824, 0],
        [0.037, 0.219, 0.721],
        "#e59e62",
        [0.28, 0, 0],
      );
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 4; col++) {
        const x = center - 0.212 + 0.14 * col + 0.033 * (rand() - 0.5);
        const z = -0.241 + row * 0.151 + 0.035 * rand();
        const y = 0.858 - z * 0.286 + rand() * 0.023;
        const r = 0.074 + rand() * 0.019;
        s.shape(fruit, [x, y, z], [r, r, r], color, [0, rand() * 2, 0], false);
        if (rand() < 0.59) {
          s.stroke([x, y + r * 0.79, z], [x + 0.011, y + r + 0.035, z]);
          s.panel(
            [
              [x, y + r + 0.012, z],
              [x + 0.023, y + r + 0.051, z - 0.026],
              [x + 0.067, y + r + 0.051, z - 0.023],
              [x + 0.047, y + r + 0.017, z + 0.011],
            ],
            "#446c49",
            false,
          );
        }
        if (row === 3)
          s.stroke(
            [x - r * 0.85, y + 0.02, z + 0.019],
            [x - r * 0.68, y + 0.066, z + 0.011],
            [x, y + r, z + 0.02],
          );
      }
    s.box([center, 0.948, -0.265], [0.032, 0.541, 0.023], wood);
    s.box([center, 1.154, -0.258], [0.297, 0.177, 0.026], paper, [0, 0, 0.065]);
    // Little hand-painted price cards.
    s.stroke(
      [center - 0.024, 1.184, -0.239],
      [center, 1.206, -0.239],
      [center, 1.103, -0.239],
      [center - 0.023, 1.103, -0.239],
      [center + 0.026, 1.103, -0.239],
    );
    s.stroke(
      [center - 0.081, 1.204, -0.239],
      [center - 0.114, 1.187, -0.239],
      [center - 0.079, 1.142, -0.239],
      [center - 0.107, 1.117, -0.239],
    );
    s.stroke([center - 0.099, 1.211, -0.239], [center - 0.099, 1.103, -0.239]);
  }
}

export function curbObjects() {
  const covers = [edition(false), edition(true)];
  const labels = ["FRESH FRUIT", "生 鮮 水 果"].map((t) =>
    print(t, red, paper, 384, 84),
  );
  return {
    news: (s: Sketch) => news(s, covers),
    mail: mailbox,
    bike: bicycle,
    fruit: (s: Sketch, index: number) => produce(s, labels[index % 2], index),
  };
}
