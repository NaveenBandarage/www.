import { CylinderGeometry, SphereGeometry } from "three";
import { Sketch, paint, paper, pen, type Point } from "./ink";

const cherry = "#ce4939",
  gold = "#f9bc53",
  teal = "#217373",
  blue = "#3c6090",
  plum = "#663e4f";
const egg = new SphereGeometry(1, 8, 6);
const tau = 2 * Math.PI;
const circle = (r: number, y: number, a: number): Point => [
  r * Math.sin(a),
  y,
  r * Math.cos(a),
];

// The carved figures ride on offset cams. Batch them in opposite pairs
// so the hand-painted saddles keep their colour as the horses rise and fall.
function pony(s: Sketch, light: boolean) {
  const mane = light ? "#a54e3d" : plum,
    coat = light ? "#fff1cb" : "#ba603d",
    saddle = light ? cherry : teal;
  const part = (
    x: number,
    y: number,
    z: number,
    l: number,
    h: number,
    w: number,
    clr: string,
    tilt = 0,
  ) => s.shape(egg, [x, y, 2.67 + z], [l, h, w], clr, [0, 0, tilt], false);
  part(0, 0, 0, 0.478, 0.246, 0.204, coat);
  part(0.325, 0.23, 0, 0.154, 0.394, 0.158, coat, -0.367);
  part(0.478, 0.52, 0, 0.245, 0.166, 0.156, coat, -0.48);
  part(
    0.661,
    0.399,
    0,
    0.124,
    0.099,
    0.123,
    light ? "#d9a980" : "#76413b",
    -0.38,
  );
  part(-0.063, 0.115, 0, 0.259, 0.174, 0.234, saddle);
  part(-0.038, 0.22, 0, 0.227, 0.088, 0.216, plum);
  for (let k = 0; k < 5; k++) {
    part(
      0.285 - k * 0.053,
      0.588 - k * 0.096,
      0,
      0.125,
      0.102,
      0.144,
      mane,
      -0.6,
    );
    part(
      -0.443 - k * 0.074,
      0.041 - 0.066 * k,
      0,
      0.191 - k * 0.018,
      0.093,
      0.117,
      mane,
      0.66,
    );
  }
  for (const k of [-1, 1]) {
    s.cylinder(
      [0.412, 0.707, 2.67 + 0.088 * k],
      0.117,
      0.251,
      coat,
      [0, 0, 0.32],
      true,
    );
    const z = k * 0.151;
    part(0.522, 0.53, z, 0.037, 0.048, 0.018, pen);
    part(0.531, 0.546, z * 1.1, 0.013, 0.012, 0.009, paper);
    part(0.04, 0.065, k * 0.222, 0.067, 0.067, 0.029, gold);
    part(0.627, 0.402, k * 0.121, 0.028, 0.133, 0.023, saddle, -0.72);
    const p = (x: number, y: number): Point => [x, y, z + 2.67];
    s.stroke(p(0.6, 0.448), p(0.27, 0.196), p(0.043, 0.365));
    s.stroke(p(0, 0.04), p(-0.07, -0.184), p(0.039, -0.181), p(0.013, 0.051));
    for (const leg of [-1, 1]) {
      const x = leg * 0.293;
      const bent = leg === k;
      const dx = bent ? 0.256 * leg : 0.067 * leg,
        dy = bent ? -0.135 : -0.313;
      const reach = bent ? 0.114 * leg : dx + leg * 0.12;
      const bottom = dy - (bent ? 0.135 : 0.202);
      const limb = (ax: number, ay: number, bx: number, by: number) => {
        const angle = Math.atan2(by - ay, bx - ax);
        part(
          x + (ax + bx) / 2,
          (ay + by) / 2,
          k * 0.108,
          Math.hypot(bx - ax, by - ay) / 2 + 0.059,
          0.074,
          0.072,
          coat,
          angle,
        );
      };
      limb(0, -0.07, dx, dy);
      limb(dx, dy, reach, bottom);
      part(
        x + reach,
        bottom - 0.032,
        k * 0.108,
        0.1,
        0.072,
        0.073,
        pen,
        -0.16 * leg,
      );
    }
  }
}
function rosette() {
  return paint(224, 122, (c) => {
    c.beginPath();
    c.ellipse(112, 61, 107, 55, 0, 0, tau);
    c.fillStyle = teal;
    c.fill();
    c.lineWidth = 7;
    c.strokeStyle = gold;
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = paper;
    c.beginPath();
    c.ellipse(112, 61, 99, 48, 0, 0, tau);
    c.stroke();
    c.textAlign = "center";
    c.fillStyle = paper;
    c.font = "900 38px Georgia, serif";
    c.fillText("CONEY", 112, 61);
    c.font = "bold 26px Georgia, serif";
    c.fillStyle = gold;
    c.fillText("I S L A N D", 112, 89);
  });
}
export function carousel(s: Sketch) {
  const rotunda = new Sketch();
  const disc = new CylinderGeometry(0.5, 0.5, 1, 36);
  for (const [y, width, h, clr] of [
    [-0.134, 7.52, 0.493, teal],
    [0.102, 7.578, 0.145, gold],
    [0.241, 7.21, 0.195, cherry],
    [0.389, 7.287, 0.118, "#e7ac66"],
    [1.81, 2.59, 2.83, teal],
    [0.627, 2.847, 0.319, cherry],
    [0.803, 2.956, 0.072, gold],
    [2.851, 2.895, 0.134, gold],
    [3.152, 7.755, 0.235, cherry],
    [3.292, 7.915, 0.098, gold],
    [3.638, 7.77, 0.631, blue],
    [3.943, 7.978, 0.114, gold],
  ] as const)
    s.shape(disc, [0, y, 0], [width, h, width], clr);
  disc.dispose();
  const sign = rosette();
  for (let j = 0; j < 24; j++) {
    const t = (j * tau) / 24,
      u = ((j + 1) * tau) / 24;
    s.panel(
      [circle(4.063, 3.957, t), circle(4.063, 3.957, u), [0, 5.724, 0]],
      j % 2 ? cherry : paper,
    );
    s.panel(
      [
        circle(3.85, 3.192, t),
        circle(3.85, 3.192, u),
        circle(3.88, 2.99, (t + u) * 0.5),
      ],
      j % 2 ? paper : gold,
    );
    s.orient(t);
    if (j % 6 === 0) s.decal(sign, [0, 3.613, 4.037], 1.954, 0.991);
    else {
      s.box([0, 3.631, 3.935], [0.288, 0.288, 0.069], paper, [
        0,
        0,
        Math.PI / 4,
      ]);
      s.box(
        [0, 3.631, 3.978],
        [0.177, 0.177, 0.064],
        gold,
        [0, 0, Math.PI / 4],
        false,
      );
    }
    if (j % 2 === 0) {
      s.box([0, 1.812, 1.291], [0.553, 1.823, 0.062], plum);
      s.box([0, 1.812, 1.325], [0.471, 1.662, 0.062], "#7dbec2");
      s.box([0, 2.64, 1.345], [0.492, 0.077, 0.089], gold);
      s.panel(
        [
          [-0.217, 1.66, 1.361],
          [-0.217, 1.985, 1.361],
          [0.216, 2.545, 1.361],
          [0.216, 2.22, 1.361],
        ],
        "#ade0d8",
        false,
      );
    }
    for (let k = -1; k < 2; k++) {
      s.shape(
        egg,
        [k * 0.329, 3.185, 3.888],
        [0.082, 0.082, 0.079],
        k ? paper : gold,
        undefined,
        false,
      );
    }
  }
  s.orient(0);
  s.cylinder([0, 5.74, 0], 0.243, 0.515, teal);
  s.shape(egg, [0, 6.038, 0], [0.245, 0.265, 0.245], gold);
  s.cylinder([0, 6.46, 0], 0.071, 1.13, pen);
  s.panel(
    [
      [0, 6.98, 0],
      [1.121, 6.744, 0],
      [0, 6.449, 0],
    ],
    cherry,
  );
  const ride = rotunda.group;
  const horses = Array.from({ length: 4 }, (_, j) => {
    const pair = new Sketch();
    for (const k of [0, 4]) {
      const a = ((j + k) * tau) / 8;
      pair.orient(a);
      pony(pair, j % 2 === 0);
      rotunda.orient(a);
      rotunda.cylinder([0, 1.794, 2.67], 0.064, 2.795, gold);
      rotunda.cylinder([0, 0.526, 2.67], 0.18, 0.134, blue);
    }
    const group = pair.finish();
    ride.add(group);
    return group;
  });
  s.group.add(rotunda.finish());
  return (time: number) => {
    ride.rotation.y = time * 0.486;
    for (let i = 0; i < horses.length; i++)
      horses[i].position.y =
        1.553 + 0.221 * Math.sin(time * 2.339 + (i * Math.PI) / 2);
  };
}
