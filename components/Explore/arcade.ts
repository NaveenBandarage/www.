import type { Group } from "three";
import { Sketch, paint, pen, paper, print, type Point } from "./ink";

const red = "#d94d49",
  yellow = "#ffc049",
  mint = "#86cfbb",
  sea = "#237688",
  blue = "#305481";
const turn = Math.PI / 2;
const colors = [yellow, red, mint, blue];

function midway() {
  // Prizes hang from two rails, staggered so their ears break the silhouette.
  return paint(720, 264, (c) => {
    const dot = (x: number, y: number, w: number, h: number, fill: string) => {
      c.beginPath();
      c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = pen;
      c.lineWidth = 2;
      c.stroke();
    };
    c.fillStyle = pen;
    c.fillRect(0, 0, 720, 264);
    for (let j = 0; j < 2; j++) {
      c.fillStyle = "#514264";
      c.fillRect(0, j * 126 + 10, 720, 108);
      for (let i = 0; i < 10; i++) {
        const x = 36 + i * 72 + (j === 0 ? -5 : 7),
          y = j * 121 + 57;
        const color = ["#e8b575", "#de7d8a", mint, paper, "#6987a8"][
          (i + 3 * j) % 5
        ];
        c.save();
        c.translate(x, y);
        c.rotate(Math.sin(i + j) * 0.186);
        c.beginPath();
        c.moveTo(0, -18);
        c.lineTo(0, -63);
        c.stroke();
        dot(0, 20, 20, 25, color);
        dot(0, 22, 13, 14, paper);
        for (const k of [-1, 1]) {
          dot(k * 13, 39, 10, 8, color);
          dot(k * 20, 18, 8, 13, color);
          const bunny = (i + j) % 3 === 0;
          dot(k * 17, bunny ? -27 : -20, 10, bunny ? 19 : 10, color);
          dot(k * 17, bunny ? -27 : -20, 5, bunny ? 14 : 6, "#eea681");
        }
        dot(0, -6, 26, 23, color);
        dot(0, 1, 12, 9, paper);
        dot(0, -2, 4, 3, pen);
        for (const k of [-1, 1]) {
          dot(k * 11, -8, 2, 4, pen);
          c.fillStyle = red;
          c.fillRect(k * 18 - 3, -1, 6, 3);
        }
        c.restore();
      }
    }
  });
}

function smile() {
  return paint(256, 256, (c) => {
    c.fillStyle = yellow;
    c.beginPath();
    c.arc(128, 128, 117, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = pen;
    c.lineWidth = 6;
    c.stroke();
    for (const k of [-1, 1]) {
      c.fillStyle = pen;
      c.beginPath();
      c.ellipse(128 + k * 44, 110, 16, 31, 0.07 * k, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = paper;
      c.beginPath();
      c.arc(124 + k * 44, 96, 6, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#ed8052";
      c.beginPath();
      c.ellipse(128 + k * 69, 147, 22, 10, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = pen;
    c.beginPath();
    c.moveTo(81, 152);
    c.bezierCurveTo(94, 171, 153, 174, 176, 152);
    c.bezierCurveTo(160, 223, 100, 216, 81, 152);
    c.fill();
    c.fillStyle = "#e27561";
    c.beginPath();
    c.ellipse(128, 188, 19, 8, 0, 0, Math.PI * 2);
    c.fill();
  });
}

function lane(s: Sketch, x: number, k: number) {
  const paint = colors[k % 4];
  s.box([x, 0.242, 3.046], [1.06, 1.284, 1.014], paint);
  s.box([x, 0.313, 3.577], [0.757, 0.408, 0.035], pen);
  s.box([x, 0.302, 3.61], [0.525, 0.226, 0.055], "#71374b");
  s.box([x, 1.027, 3.103], [1.04, 0.063, 1.114], "#edb06b", [0.36, 0, 0]);
  for (const side of [-1, 1])
    s.box(
      [x + 0.511 * side, 1.059, 3.1],
      [0.064, 0.145, 1.173],
      red,
      [0.36, 0, 0],
    );
  for (const [dx, dy, r, tint] of [
    [0, 1.49, 0.816, red],
    [0, 1.49, 0.734, yellow],
    [0, 1.503, 0.592, blue],
    [0, 1.55, 0.483, paper],
    [0, 1.58, 0.331, red],
    [0, 1.58, 0.22, pen],
    [-0.352, 1.876, 0.179, pen],
    [0.352, 1.876, 0.179, pen],
  ] as const) {
    const z = 2.657 + (1 - r) * 0.174;
    s.cylinder([x + dx, dy, z], r, 0.11, tint, [turn, 0, 0]);
  }
}

export function arcade(s: Sketch) {
  const prizes = midway(),
    sunshine = smile();
  const header = print("SUNBEAM", red, paper, 612, 99);
  const ticket = print("★   25¢  A  PLAY   ★", pen, yellow, 420, 64);
  const legend = print("S K E E  •  B A L L", blue, paper, 512, 83);
  s.box([0, 1.393, 0], [5.23, 3.958, 5.23], sea);
  s.box([0, -0.452, 0], [7.098, 0.521, 7.098], blue);
  for (const [y, w, h, clr] of [
    [2.937, 7.622, 0.187, yellow],
    [3.283, 7.383, 0.552, red],
    [3.657, 7.734, 0.202, yellow],
    [3.813, 7.441, 0.137, blue],
  ] as const)
    s.box([0, y, 0], [w, h, w], clr);
  const rotors: Group[] = [];
  for (let j = 0; j < 4; j++) {
    s.orient(j * turn);
    const front = j === 0 || j === 3;
    if (front) {
      for (let k = -2; k <= 2; k++) lane(s, k * 1.088, k + 2);
      s.decal(legend, [0, 2.42, 2.642], 4.224, 0.677);
      s.decal(ticket, [0, 0.544, 3.66], 1.413, 0.219);
    } else {
      s.decal(prizes, [0, 1.918, 2.633], 5.279, 1.856);
      s.box([0, 0.269, 3.067], [5.259, 1.221, 0.982], blue);
      s.box([0, 0.921, 3.109], [5.414, 0.129, 1.153], yellow);
      s.decal(ticket, [0, 0.362, 3.591], 2.617, 0.414);
    }
    for (const k of [-1, 1]) {
      if (k === 1) s.box([k * 3.089, 1.29, 3.089], [0.901, 3.451, 0.901], sea);
      for (let i = 0; i < 8; i++)
        s.box(
          [k * 3.089, 0.02 + 0.343 * i, 3.548],
          [0.87, 0.128, 0.037],
          paper,
          undefined,
          false,
        );
      if (k === 1)
        for (const y of [0.115, 2.673])
          s.box([k * 3.089, y, 3.089], [0.995, 0.183, 0.997], yellow);
    }
    for (let i = -11; i <= 11; i++) {
      s.box(
        [i * 0.304, 2.826, 3.693],
        [0.305, 0.222, 0.173],
        i % 2 ? red : paper,
      );
      s.box(
        [i * 0.304, 3.651, 3.879],
        [0.105, 0.108, 0.051],
        paper,
        undefined,
        false,
      );
    }
    s.decal(header, [0, 3.318, 3.781], 3.914, 0.633);
    for (const x of [-2.713, 2.713]) {
      s.box([x, 3.32, 3.725], [0.346, 0.346, 0.12], mint, [0, 0, 0.785]);
      s.box([x, 3.32, 3.793], [0.198, 0.198, 0.042], paper, [0, 0, 0.785]);
    }
    if (!front) continue;
    const sun = s.decal(sunshine, [0, 4.799, 3.233], 2.192, 2.192);
    s.box([0, 4.314, 2.969], [0.184, 1.11, 0.184], pen);
    const rays = new Sketch();
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const pt = (angle: number, r: number): Point => [
        r * Math.sin(angle),
        r * Math.cos(angle),
        0,
      ];
      rays.panel(
        [pt(a - 0.172, 0.934), pt(a, 1.526), pt(a + 0.172, 0.932)],
        k % 2 ? red : yellow,
      );
    }
    const rotor = rays.finish();
    sun.add(rotor);
    rotor.scale.setScalar(1 / 2.192);
    rotor.position.z = -0.138;
    rotors.push(rotor);
  }
  s.orient(0);
  return (time: number) => {
    for (const rotor of rotors) rotor.rotation.z = time * 0.436;
  };
}
