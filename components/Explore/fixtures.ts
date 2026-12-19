import { Sketch, print, paint, pen, paper, type Point } from "./ink";
import type { MeshBasicMaterial } from "three";

const brass = "#dca956",
  red = "#d94f41",
  iron = "#375263",
  blue = "#367996",
  wood = "#a67252";

export function parkLamp(s: Sketch) {
  const pole = "#324446";
  s.cylinder([0, 1.36, 0], 0.138, 2.76, pole);
  s.cylinder([0, 0.366, 0], 0.298, 0.793, pole);
  s.cylinder([0, 0.897, 0], 0.266, 0.334, pole, undefined, true);
  for (const y of [0.114, 0.668, 2.27, 2.614])
    s.cylinder([0, y, 0], 0.23, 0.065, pole);
  s.cylinder([0, 2.92, 0], 0.404, 0.573, "#fff1bc");
  for (let j = 0; j < 5; j++) {
    const t = j * Math.PI * 0.4;
    s.box(
      [0.197 * Math.sin(t), 2.92, 0.197 * Math.cos(t)],
      [0.04, 0.583, 0.04],
      pole,
    );
  }
  s.cylinder([0, 3.218, 0], 0.552, 0.091, pole);
  s.cylinder([0, 3.389, 0], 0.506, 0.277, pole, undefined, true);
  s.cylinder([0, 3.55, 0], 0.094, 0.148, brass);
}

export function boardwalkRailing(s: Sketch, lifebuoy: boolean) {
  for (let i = -1; i <= 1; i++) {
    s.cylinder([i * 1.5, 0.438, 0], 0.18, 1.133, wood);
    s.cylinder([i * 1.5, 0.99, 0], 0.19, 0.121, iron);
    s.cylinder([i * 1.5, 0.84, 0], 0.195, 0.12, paper);
    s.cylinder([i * 1.5, 0.724, 0], 0.195, 0.14, red);
  }
  for (const h of [0.39, 0.869])
    for (let j = -6; j < 6; j++) {
      const y = h - 0.18 * Math.sin((Math.PI * (j + 6)) / 6) ** 2;
      const dy = h - 0.18 * Math.sin((Math.PI * (j + 7)) / 6) ** 2 - y;
      s.box([j * 0.25 + 0.125, y + dy * 0.5, 0], [0.279, 0.041, 0.045], paper, [
        0,
        0,
        Math.atan2(dy, 0.25),
      ]);
    }
  if (lifebuoy) {
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      const p: Point = [0.25 * Math.sin(a), 0.578 + 0.25 * Math.cos(a), 0.142];
      s.box(
        p,
        [0.114, 0.113, 0.109],
        i % 5 < 2 ? paper : red,
        [0, 0, -a],
        false,
      );
      s.stroke(
        [0.308 * Math.sin(a), 0.578 + 0.308 * Math.cos(a), 0.201],
        [
          0.308 * Math.sin(a + 0.315),
          0.578 + 0.308 * Math.cos(a + 0.315),
          0.201,
        ],
      );
    }
  }
}

export function umbrella(
  s: Sketch,
  x: number,
  y: number,
  z: number,
  color: string,
  r = 1.15,
) {
  s.cylinder([x, y * 0.5, z], 0.054, y, iron);
  const n = 14;
  const pt = (a: number, d: number, h: number): Point => [
    x + r * d * Math.cos(a),
    y + h,
    z + r * d * Math.sin(a),
  ];
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n,
      b = ((i + 1) * Math.PI * 2) / n;
    const stripe = i % 2 ? paper : color;
    s.panel(
      [[x, y + 0.38, z], pt(a, 0.71, 0.188), pt(b, 0.71, 0.188)],
      stripe,
      false,
    );
    s.panel(
      [pt(a, 0.71, 0.188), pt(b, 0.71, 0.188), pt(b, 1, 0), pt(a, 1, 0)],
      stripe,
      false,
    );
    s.panel(
      [
        pt(a, 1, 0),
        pt(b, 1, 0),
        pt(b, 1, -0.124),
        pt((a + b) / 2, 0.983, -0.2),
        pt(a, 1, -0.124),
      ],
      stripe,
    );
    s.stroke([x, y + 0.38, z], pt(a, 0.71, 0.188), pt(a, 1, 0));
  }
  s.cylinder([x, y + 0.426, z], 0.091, 0.121, brass);
}

export function treats(s: Sketch, flavor: number) {
  const shade = flavor ? blue : red;
  umbrella(s, 0, 2.07, -0.24, shade);
  s.box([0, 0.654, 0], [1.569, 0.755, 0.786], shade);
  s.box([0, 0.991, 0], [1.651, 0.093, 0.871], paper);
  for (const k of [-1, 1]) {
    s.box([k * 0.798, 0.278, 0], [0.04, 0.302, 0.371], iron);
    s.cylinder([k * 0.801, 0.271, 0], 0.594, 0.104, pen, [0, 0, Math.PI * 0.5]);
    s.cylinder([k * 0.862, 0.271, 0], 0.452, 0.071, paper, [
      0,
      0,
      Math.PI * 0.5,
    ]);
    s.cylinder([k * 0.903, 0.271, 0], 0.126, 0.052, shade, [
      0,
      0,
      Math.PI * 0.5,
    ]);
    s.cylinder([k * 0.389, 1.065, 0], 0.492, 0.067, "#bab5a5");
    s.cylinder([k * 0.389, 1.133, 0], 0.084, 0.086, iron);
  }
  for (let j = 0; j < 11; j++)
    s.box(
      [j * 0.141 - 0.705, 0.873, 0.413],
      [0.079, 0.14, 0.052],
      paper,
      undefined,
      false,
    );
  s.decal(
    print(flavor ? "LEMONADE" : "COTTON CANDY", paper, shade, 384, 92),
    [0, 0.584, 0.406],
    1.434,
    0.35,
  );
}

// A little screen print for the far side of the booth. Reuse the same
// wheel colours on the poster and the skyline just beyond it.
function pierPoster() {
  return paint(320, 448, (c) => {
    const navy = "#233d60",
      lemon = "#ffd767";
    const circle = (x: number, y: number, r: number, fill: string) => {
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.fillStyle = fill;
      c.fill();
    };
    c.fillStyle = paper;
    c.fillRect(0, 0, 320, 448);
    c.save();
    c.beginPath();
    c.rect(11, 11, 298, 426);
    c.clip();
    c.fillStyle = "#64bfc4";
    c.fillRect(11, 11, 298, 426);
    circle(102, 225, 94, lemon);
    c.fillStyle = "#f5f4dc";
    c.fill(
      new Path2D(
        "M-10 191 L60 188 Q67 167 93 180 Q99 156 121 176 L172 182 L127 187 L143 191 Z",
      ),
    );
    for (const x of [69, 95, 117]) {
      const y = 221 + Math.sin(x) * 13;
      c.lineWidth = 3;
      c.strokeStyle = navy;
      c.stroke(new Path2D(`M${x} ${y} q5 -1 9 4 q5 -7 11 -6`));
    }
    c.translate(228, 238);
    for (const [r, fill] of [
      [118, navy],
      [112, red],
      [106, paper],
    ] as const) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * Math.PI);
      c.lineWidth = 6;
      c.strokeStyle = fill;
      c.stroke();
    }
    for (let j = 0; j < 14; j++) {
      const angle = (j * Math.PI) / 7;
      const x = 115 * Math.sin(angle),
        y = 115 * Math.cos(angle);
      c.strokeStyle = navy;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(x, y);
      c.stroke();
      c.fillStyle = navy;
      c.fillRect(x - 11, y - 2, 22, 23);
      c.fillStyle = j % 2 ? lemon : red;
      c.fillRect(x - 9, y + 10, 18, 9);
      c.fillStyle = paper;
      c.fillRect(x - 7, y + 1, 14, 7);
    }
    c.lineWidth = 13;
    c.stroke(new Path2D("M-69 148L0 0L64 148"));
    circle(0, 0, 23, navy);
    circle(0, 0, 17, red);
    circle(0, 0, 8, lemon);
    c.translate(-228, -238);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = [blue, paper, navy, blue][i];
      c.beginPath();
      c.moveTo(0, 450);
      for (let x = 0; x <= 320; x += 3)
        c.lineTo(x, 306 + i * 16 + 9 * Math.sin(x * 0.058 + i));
      c.lineTo(320, 450);
      c.fill();
    }
    c.fillStyle = navy;
    c.fillRect(0, 365, 320, 88);
    c.textAlign = "center";
    c.font = "900 62px Georgia";
    for (const [dy, fill] of [
      [4, navy],
      [0, red],
    ] as const) {
      c.fillStyle = fill;
      c.strokeStyle = paper;
      c.lineWidth = 6;
      for (const [word, y] of [
        ["CONEY", 66],
        ["ISLAND", 119],
      ] as const) {
        c.strokeText(word, 160, y + dy, 276);
        c.fillText(word, 160, y + dy, 276);
      }
    }
    c.font = "bold 30px Arial";
    c.fillStyle = lemon;
    c.fillText("★  SURF AVE  ★", 160, 400, 269);
    c.fillStyle = paper;
    c.font = "bold 19px Arial";
    c.fillText("BROOKLYN  •  NEW YORK", 160, 425);
    c.restore();
  });
}

export function ticketBooth(s: Sketch) {
  s.box([0, 1.077, 0], [1.64, 2.186, 1.389], red);
  s.box([0, 1.525, 0.701], [1.42, 1.013, 0.119], pen);
  s.box([0, 1.492, 0.766], [1.299, 0.851, 0.024], "#53758a");
  for (let i = -3; i <= 3; i++)
    s.box([i * 0.19, 1.49, 0.801], [0.031, 0.89, 0.038], iron);
  s.box([0, 1.011, 0.759], [1.784, 0.11, 0.483], paper);
  s.box([0, 2.203, 0], [1.892, 0.214, 1.676], paper);
  s.box([0, 2.46, 0], [1.754, 0.591, 1.51], blue);
  const sign = print("TICKETS", blue, paper);
  s.decal(sign, [0, 2.47, 0.779], 1.71, 0.524);
  s.decal(sign, [0, 2.47, -0.779], 1.71, 0.524, [0, Math.PI, 0]);
  const poster = pierPoster();
  for (const side of [-1, 0, 1]) {
    s.orient(side ? (side * Math.PI) / 2 : Math.PI);
    const z = side ? 0.823 : 0.697;
    s.box([0, 1.149, z], [1.15, 1.577, 0.049], pen);
    s.decal(poster, [0, 1.149, z + 0.03], 1.069, 1.498);
    for (const y of [0.32, 1.969])
      s.box([0, y, z + 0.026], [1.195, 0.075, 0.086], brass);
    for (const x of [-0.609, 0.609])
      s.box([x, 1.136, z], [0.062, 1.753, 0.064], paper);
  }
  s.orient(0);
  for (let i = -5; i <= 5; i++) {
    s.cylinder([i * 0.155, 2.75, 0.796], 0.091, 0.082, i % 2 ? paper : brass, [
      Math.PI / 2,
      0,
      0,
    ]);
    s.box(
      [i * 0.15, 0.391, 0.705],
      [0.083, 0.791, 0.041],
      paper,
      undefined,
      false,
    );
  }
}

export function artistStand() {
  const s = new Sketch();
  for (const side of [-1, 1])
    s.box([0.16 * side, 0.725, 0], [0.043, 1.505, 0.052], wood, [
      0,
      0,
      side * 0.218,
    ]);
  s.box([0, 0.633, -0.146], [0.054, 1.359, 0.054], wood, [0.221, 0, 0]);
  s.box([0, 0.911, 0.018], [0.729, 0.047, 0.159], wood);
  s.box([0, 1.158, 0], [0.663, 0.481, 0.059], paper);
  s.decal(
    paint(320, 228, (c) => {
      c.fillStyle = paper;
      c.fillRect(0, 0, 320, 228);
      c.fillStyle = "#82cacc";
      c.fillRect(12, 12, 296, 202);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = [iron, "#c77d60", "#dfa969", blue][i];
        c.fillRect(14 + i * 74, 39 + i * 17, 71, 166 - i * 17);
        c.fillStyle = brass;
        for (let k = 0; k < 5; k++)
          c.fillRect(22 + i * 74, 51 + i * 17 + k * 17, 18, 10);
      }
      c.fillStyle = mint;
      c.fillRect(12, 118, 295, 23);
      c.fillStyle = paper;
      c.fillRect(118, 78, 188, 38);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = pen;
        c.fillRect(128 + i * 22, 82, 16, 23);
      }
      c.fillStyle = red;
      c.beginPath();
      c.arc(224, 178, 17, 0, Math.PI * 2);
      c.fill();
    }),
    [0, 1.158, 0.035],
    0.651,
    0.469,
  );
  s.box([0, 1.42, 0.052], [0.152, 0.082, 0.079], wood);
  return s.finish();
}
const mint = "#3c776d";

export function guide(s: Sketch, sign: MeshBasicMaterial) {
  s.cylinder([0, 0.699, 0], 0.088, 1.478, wood);
  s.box([0, 1.318, 0], [1.715, 0.475, 0.122], wood);
  for (const k of [-1, 1])
    s.decal(sign, [0, 1.318, k * 0.067], 1.68, 0.427, [
      0,
      k < 0 ? Math.PI : 0,
      0,
    ]);
}
