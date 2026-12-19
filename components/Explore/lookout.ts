import { CylinderGeometry, Matrix4 } from "three";
import { paint, paper, pen, random, Sketch } from "./ink";
import type { Block } from "./navigation";

const stone = "#ad9f89",
  trim = "#ead5ab",
  slate = "#35465a",
  verdigris = "#34837d";
const turn = Math.PI / 2;
export const deckHeight = 1.07;
export const deckWidth = 6.48;
const wing = deckWidth / 2;
const steps = 8;
const rise = 0.176,
  run = 0.246;

function masonry() {
  return paint(640, 405, (c) => {
    const rng = random(8475);
    c.fillStyle = stone;
    c.fillRect(0, 0, 640, 405);
    for (let j = 0; j < 15; j++) {
      let x = j % 2 ? -45 : -7;
      while (x < 640) {
        const w = 44 + Math.floor(rng() * 63);
        c.fillStyle = rng() > 0.42 ? "#907b673d" : "#ffdfaf62";
        c.fillRect(x + 1, 27 * j + 1, w - 3, 25);
        c.strokeStyle = "#52373999";
        c.lineWidth = 1.6;
        c.strokeRect(x, 27 * j, w, 27);
        c.fillStyle = "#fbe2bc86";
        c.fillRect(x + 1, 27 * j + 1, w - 2, 2);
        x += w;
      }
    }
    for (const x of [160, 320, 480]) {
      c.beginPath();
      c.arc(x, 147, 49, Math.PI, 2 * Math.PI);
      c.lineTo(x + 49, 309);
      c.lineTo(x - 49, 309);
      c.closePath();
      c.fillStyle = trim;
      c.fill();
      c.lineWidth = 3;
      c.stroke();
      c.beginPath();
      c.arc(x, 147, 37, Math.PI, 2 * Math.PI);
      c.lineTo(x + 37, 300);
      c.lineTo(x - 37, 300);
      c.closePath();
      c.fillStyle = pen;
      c.fill();
      c.fillStyle = "#557083";
      c.fillRect(x - 32, 158, 64, 132);
      c.fillStyle = "#f1c582";
      c.fillRect(x - 33, 161, 25, 98);
      c.fillRect(x + 7, 170, 24, 105);
      c.fillStyle = pen;
      c.fillRect(x - 34, 204, 68, 7);
      c.fillRect(x - 34, 261, 68, 6);
    }
  });
}

// Both stairs use the tower's own tangent plane. Their final riser and
// the deck share a height so the player can cross the whole terrace.
export function terrace(s: Sketch, m: Matrix4, blocks: Block[]) {
  const half = 1.145;
  s.box(
    [0, (deckHeight - 0.78) * 0.5, 0],
    [deckWidth, deckHeight + 0.5, deckWidth],
    stone,
  );
  s.box(
    [0, deckHeight - 0.095, 0],
    [deckWidth + 0.11, 0.19, deckWidth + 0.11],
    trim,
  );
  for (let k = 0; k < 4; k++) {
    const wall = m.clone().multiply(new Matrix4().makeRotationY(k * turn));
    s.orient(k * turn);
    const entry = k === 0 || k === 3;
    if (entry) {
      for (let j = 1; j <= steps; j++) {
        const depth = 0.073 + j * run,
          z = wing + depth * 0.5 - 0.067;
        const h = deckHeight - rise * j;
        s.box(
          [0, (h - 0.74) / 2, z],
          [half * 2, 0.74 + h, depth],
          j % 2 ? stone : "#c2b39a",
        );
        s.box(
          [0, h - 0.038, z + depth * 0.5],
          [half * 2 + 0.012, 0.076, 0.058],
          trim,
        );
        blocks.push({
          inverse: wall
            .clone()
            .multiply(new Matrix4().makeTranslation(0, 0, z))
            .invert(),
          width: half * 2,
          depth,
          height: h,
          stair: true,
        });
      }
    }
    const z = wing - 0.153;
    for (const side of [-1, 1]) {
      const end = wing - (k % 2 ? 0.207 : 0);
      const width = entry ? end - half : end;
      const x = side * (end - width * 0.5);
      const shift = k % 2 ? 0.58 : 0;
      s.box([x, deckHeight + 0.232, z], [width, 0.458, 0.343], stone);
      s.box([x, deckHeight + 0.471, z], [width, 0.103, 0.411], trim);
      blocks.push({
        inverse: wall
          .clone()
          .multiply(new Matrix4().makeTranslation(x, 0, z))
          .invert(),
        width,
        depth: 0.367,
        height: deckHeight + 0.741,
      });
      for (let j = 0; j < (entry ? 3 : 4); j++) {
        const dx = side * (wing - 0.269 - j * 0.792 - shift);
        if (Math.abs(dx) < 0.23 || (entry && Math.abs(dx) < half + 0.15))
          continue;
        s.box([dx, deckHeight + 0.62, z], [0.46, 0.266, 0.365], stone);
        s.box([dx, deckHeight + 0.788, z], [0.525, 0.071, 0.432], trim);
      }
    }
    for (let j = 0; j < 6; j++) {
      const y = -0.335 + j * 0.222;
      s.stroke([-wing, y, wing + 0.01], [wing, y, wing + 0.01]);
      for (let i = -3; i < 3; i++) {
        const x = i * 1.05 + (j % 2 ? 0.22 : 0.68);
        s.stroke([x, y, wing + 0.012], [x, y + 0.221, wing + 0.012]);
      }
    }
  }
  s.orient(0);
  for (let i = -3; i <= 3; i++) {
    s.stroke(
      [-wing, deckHeight + 0.006, i * 0.838],
      [wing, deckHeight + 0.006, i * 0.838],
    );
    s.stroke(
      [i * 0.838, deckHeight + 0.006, -wing],
      [i * 0.838, deckHeight + 0.006, wing],
    );
  }
}

export function belvedere(s: Sketch) {
  const texture = masonry();
  const w = 2.572,
    half = w / 2;
  s.box([0, 3.37, 0], [w, 4.697, w], stone);
  for (let i = 0; i < 4; i++) {
    s.orient(i * turn);
    s.decal(texture, [0, 3.45, half + 0.011], w, 4.162);
    s.box([0, 2.31, half + 0.081], [2.018, 0.158, 0.317], trim);
    for (const k of [-1, 1]) {
      s.box([k * 1.163, 3.334, 1.245], [0.292, 4.456, 0.229], trim);
      for (let j = 0; j < 10; j++)
        s.stroke(
          [k * 1.035, 1.443 + j * 0.414, 1.37],
          [k * 1.31, 1.443 + j * 0.414, 1.37],
        );
    }
    for (let j = -2; j <= 2; j++) {
      s.box([j * 0.527, 5.218, half + 0.073], [0.157, 0.284, 0.317], stone);
      s.box([j * 0.527, 5.723, half + 0.073], [0.322, 0.403, 0.293], trim);
    }
  }
  s.orient(0);
  s.box([0, 5.461, 0], [3.025, 0.19, 3.025], trim);
  s.box([0, 1.231, 0], [2.741, 0.34, 2.745], trim);
  s.cylinder([0, 6.206, 0], 2.305, 1.455, stone);
  for (let j = 0; j < 10; j++) {
    s.orient((2 * Math.PI * j) / 10);
    s.box([0, 6.298, 1.08], [0.371, 0.77, 0.054], slate);
    s.box([0, 6.207, 1.135], [0.35, 0.042, 0.028], trim);
    s.box([0, 6.311, 1.132], [0.037, 0.74, 0.028], trim);
  }
  s.orient(0);
  s.cylinder([0, 6.912, 0], 2.786, 0.208, trim);
  const roof = new CylinderGeometry(0.935, 1.764, 0.825, 10);
  s.shape(roof, [0, 7.372, 0], [1, 1, 1], verdigris);
  roof.dispose();
  s.cylinder([0, 6.977, 0], 3.535, 0.127, slate);
  s.cylinder([0, 8.823, 0], 1.985, 2.163, slate, undefined, true);
  s.cylinder([0, 10.128, 0], 0.071, 1.879, pen);
  s.cylinder([0, 11.102, 0], 0.168, 0.247, "#eab05b", undefined, true);
  const flag = new Sketch();
  flag.panel(
    [
      [0, 0, 0],
      [1.653, -0.306, 0],
      [0, -0.65, 0],
    ],
    "#e74b37",
  );
  flag.panel(
    [
      [0.152, -0.14, 0.008],
      [0.586, -0.326, 0.008],
      [0.152, -0.525, 0.008],
    ],
    paper,
    false,
  );
  const fabric = flag.finish();
  fabric.position.y = 10.939;
  s.group.add(fabric);
  return (time: number) => {
    fabric.rotation.y =
      -0.43 + 0.274 * Math.sin(time * 2.9) + 0.071 * Math.cos(time * 6);
    fabric.rotation.z = 0.028 * Math.cos(time * 3.47);
  };
}
