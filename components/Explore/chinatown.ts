import { Sketch, paint, pen, paper, type Point } from "./ink";
import { lantern } from "./props";

const jade = "#166855",
  turquoise = "#49a486",
  gold = "#ffbf4d",
  lac = "#b7292c",
  orange = "#ee4b34";

export function gatewayPost(s: Sketch) {
  s.cylinder([0, 2.15, 0], 0.52, 5.38, lac);
  for (const y of [-0.19, 0.176, 3.23, 3.506, 4.36, 4.62]) {
    s.cylinder([0, y, 0], 0.61, 0.144, gold);
  }
  for (const [y, w, h] of [
    [-0.293, 0.99, 0.41],
    [0.02, 0.92, 0.19],
    [0.172, 0.73, 0.118],
    [0.258, 0.64, 0.089],
  ]) {
    s.box([0, y, 0], [w, h, w], "#b99e80");
  }
  s.box([0, 3.45, 0], [0.684, 0.28, 0.722], jade);
  for (let j = 0; j < 3; j++) {
    s.box(
      [0, 3.75 + j * 0.28, 0],
      [1.24 + j * 0.51, 0.191, 0.777 + j * 0.239],
      j % 2 ? lac : jade,
    );
    s.box(
      [0, 3.884 + j * 0.28, 0],
      [1.04 + j * 0.54, 0.065, 0.665 + j * 0.228],
      gold,
    );
  }
}

// Rolled roof edges lift away from the ridge, with a darker underside,
// a curved gold drip moulding and individual green tiles across each face.
function eaves(s: Sketch, x: number, y: number, w: number, h: number) {
  const n = Math.ceil(w / 0.19);
  const corner = (t: number, dir: number): Point => [
    x + t * w,
    y + h * 0.72 * t ** 6,
    dir * h * 1.305,
  ];
  const peak = (t: number): Point => [
    x + t * w * 0.825,
    y + h * (1 + 0.47 * t ** 6),
    0,
  ];
  for (const side of [-1, 1]) {
    for (let j = -n; j < n; j++) {
      const u = j / n,
        v = (j + 1) / n;
      const a = corner(u, side),
        b = corner(v, side);
      s.panel([a, b, peak(v), peak(u)], j % 2 === 0 ? jade : "#258371", false);
      s.stroke(a, peak(u));
      s.panel(
        [a, b, [b[0], b[1] - 0.103, b[2]], [a[0], a[1] - 0.103, a[2]]],
        gold,
        false,
      );
      s.stroke(a, b);
      s.stroke(peak(u), peak(v));
    }
    const [u, v] = peak(side);
    s.cylinder([u, v + 0.09, 0], 0.114, 0.336, gold, undefined, true);
    for (const dir of [-1, 1]) {
      const c = corner(side, dir);
      s.panel([c, peak(side), [c[0], y, 0]], jade);
      s.stroke(
        c,
        [c[0] + side * 0.21, c[1] + 0.352, c[2]],
        [c[0] + side * 0.12, c[1] + 0.51, c[2]],
      );
    }
  }
  s.box([x, y - 0.128, 0], [w * 1.73, 0.22, h * 1.93], lac);
  for (let j = -n + 2; j < n - 1; j += 2) {
    s.box([x + (j * w) / n, y - 0.19, 0], [0.152, 0.138, h * 2.23], turquoise);
  }
}

export function gateway(s: Sketch) {
  const plaque = paint(512, 132, (c) => {
    c.fillStyle = "#143e50";
    c.fillRect(0, 0, 512, 132);
    c.strokeStyle = gold;
    c.lineWidth = 5;
    c.strokeRect(5, 5, 502, 122);
    c.fillStyle = gold;
    c.font = "900 74px serif";
    c.textAlign = "center";
    c.fillText("唐  人  街", 256, 77, 367);
    c.fillStyle = paper;
    c.font = "800 29px sans-serif";
    c.fillText("C H I N A T O W N", 256, 113);
    for (const x of [41, 471]) {
      c.beginPath();
      c.arc(x, 66, 19, 0, 2 * Math.PI);
      c.stroke();
      c.fillStyle = gold;
      c.font = "bold 25px serif";
      c.fillText("✦", x, 73);
    }
  });
  s.box([0, 4.526, 0], [9.87, 0.96, 0.447], lac);
  for (const y of [3.873, 4.954]) {
    s.box([0, y, 0], [10.81, 0.182, 0.716], gold);
    s.box([0, y + 0.094, 0], [10.63, 0.153, 0.833], jade);
  }
  for (const k of [-1, 1]) {
    s.decal(plaque, [0, 4.466, k * 0.399], 3.975, 1.032, [
      0,
      k < 0 ? Math.PI : 0,
      0,
    ]);
    for (let j = 0; j < 6; j++) {
      const x = k * (2.196 + j * 0.38);
      s.box([x, 4.476, 0], [0.295, 0.295, 0.563], gold, [0, 0, Math.PI / 4]);
      s.box(
        [x, 4.476, 0],
        [0.165, 0.165, 0.595],
        jade,
        [0, 0, Math.PI / 4],
        false,
      );
    }
    s.box([k * 4.02, 3.477, 0], [2.056, 0.245, 0.512], orange, [
      0,
      0,
      -k * 0.48,
    ]);
    eaves(s, k * 4.358, 4.842, 1.743, 0.723);
  }
  eaves(s, 0, 5.328, 3.189, 0.938);
  const string = new Sketch();
  for (const x of [-2.804, 2.804]) lantern(string, x, 0);
  const pair = string.finish();
  pair.position.y = 3.806;
  s.group.add(pair);
  return (time: number) => {
    pair.rotation.x =
      Math.sin(time * 1.7) * 0.14 + Math.sin(time * 3.48) * 0.029;
  };
}

export function verticalSign(s: Sketch, tea: boolean) {
  const color = tea ? jade : lac;
  const sign = paint(128, 544, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 128, 544);
    c.strokeStyle = gold;
    c.lineWidth = 5;
    c.strokeRect(6, 6, 116, 532);
    c.font = "bold 84px serif";
    c.textAlign = "center";
    c.fillStyle = paper;
    const title = tea ? "茗香茶樓" : "手工拉麵";
    for (let j = 0; j < 4; j++) c.fillText(title[j], 64, 106 + 107 * j);
    c.fillStyle = gold;
    c.font = "bold 34px sans-serif";
    c.fillText(tea ? "TEA" : "BOWL", 64, 500, 99);
  });
  s.orient(-Math.PI * 0.5);
  const x = tea ? 2.616 : -2.55;
  for (const y of [3.33, 5.956])
    s.box([x, y, 4.15], [0.118, 0.155, 1.282], pen);
  s.box([x, 4.643, 4.546], [0.218, 3.719, 0.918], gold);
  for (const k of [-1, 1]) {
    s.decal(sign, [x + k * 0.115, 4.641, 4.546], 0.883, 3.68, [
      0,
      (k * Math.PI) / 2,
      0,
    ]);
  }
  s.orient(0);
}
