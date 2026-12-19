import { glaze, pane, type Reflection } from "./glass";
import { archway, masonry } from "./masonry";
import { Matrix4 } from "three";
import { paint, pen, paper, random, Sketch, type Brush } from "./ink";
import type { Block } from "./navigation";

function arch(
  c: Brush,
  x: number,
  y: number,
  r: number,
  h: number,
  color: string,
) {
  c.beginPath();
  c.arc(x, y, r, Math.PI, Math.PI * 2);
  c.lineTo(x + r, y + h);
  c.lineTo(x - r, y + h);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = pen;
  c.lineWidth = 2.3;
  c.stroke();
}

function townhouse(terracotta: boolean, front: boolean) {
  const noise = random((terracotta ? 125 : 76) + (front ? 33 : 228));
  const brick = terracotta ? "#b96148" : "#945950",
    cap = terracotta ? "#ffcd95" : "#d9a782";
  return paint(720, 900, (c) => {
    c.save();
    c.scale(1.4, 1.4);
    masonry(c, 515, 643, brick, terracotta ? 217 : 54);
    c.restore();
    // Rusticated blocks along the basement. Recess the small vents into the
    // darker plinth to make the foundation meet the curved street.
    c.fillStyle = terracotta ? "#a5644d" : "#814f46";
    c.fillRect(0, 797, 720, 103);
    for (let j = 0; j < 4; j++) {
      for (let k = -1; k < 9; k++) {
        const x = k * 86 + (j % 2) * 43;
        c.fillStyle = "#4828377a";
        c.fillRect(x, 799 + j * 28, 85, 27);
        c.fillStyle = terracotta ? "#ac7052" : "#925c4f";
        c.fillRect(x + 1, 800 + j * 28, 83, 25);
        c.fillStyle = "#f6cb9856";
        c.fillRect(x + 2, 801 + j * 28, 81, 2);
      }
    }
    for (const x of [134, 586]) {
      c.fillStyle = pen;
      c.fillRect(x - 54, 814, 108, 44);
      for (let k = 0; k < 10; k++) {
        c.fillStyle = "#917870";
        c.fillRect(x - 48 + 10 * k, 817, 3, 39);
      }
    }
    const cornice = c.createLinearGradient(0, 0, 0, 84);
    cornice.addColorStop(0, "#311731ad");
    cornice.addColorStop(1, "#27183200");
    c.fillStyle = cornice;
    c.fillRect(0, 0, 720, 84);
    for (const y of [0, 258, 507, 805]) {
      c.fillStyle = "#421e3946";
      c.fillRect(0, y, 720, y === 0 ? 33 : 15);
    }
    for (let level = 0; level < 3; level++) {
      const y = level * 249 + 98;
      for (const x of [134, 360, 586]) {
        if (front && level === 2 && x === 360) continue;
        c.save();
        c.translate(x, y);
        arch(c, -8, 12, 69, 134, "#3b203f60");
        c.fillStyle = "#59243563";
        c.fillRect(-90, 122, 159, 24);
        arch(c, 6, 6, 69, 132, "#693b43");
        arch(c, 0, 0, 63, 129, cap);
        arch(c, 0, 0, 54, 125, "#533e45");
        const lit = noise() > 0.71;
        arch(c, 0, 0, 48, 113, lit ? "#fbd88c" : "#4d6073");
        c.fillStyle = lit ? "#c97448" : "#30394d";
        c.fillRect(-48, 50, 96, 67);
        c.fillStyle = lit ? "#9a493c" : "#253245";
        for (let k = 0; k < 10; k++)
          c.fillRect(-48 + 9 * k, 87 + noise() * 22, 9, 30);
        c.fillStyle = lit ? "#fbe9a4" : "#395061";
        c.fillRect(-42, 59, 14, 16);
        c.save();
        // Clip to the arched path before mapping the moving reflection.
        c.clip();
        pane(c, -48, -49, 96, 165, lit ? 0.21 : 0.52);
        c.restore();
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-48, 0);
        c.lineTo(48, 0);
        c.moveTo(0, -48);
        c.lineTo(0, 117);
        for (const side of [-1, 1]) {
          c.moveTo(0, 0);
          c.lineTo(side * 33, -34);
        }
        c.stroke();
        // Roller shades break up the rhythm of the identical openings.
        const shade = Math.floor(noise() * 12);
        if (shade > 2) {
          c.fillStyle = noise() > 0.6 ? "#daab79" : "#f6c891";
          c.fillRect(-48, 0, 96, shade * 6);
          for (let j = 0; j < shade; j++) {
            c.fillStyle = "#77434083";
            c.fillRect(-48, j * 6, 96, 1.5);
          }
        }
        c.fillStyle = "#553e43";
        c.fillRect(-50, 49, 100, 6);
        if ((level === 2 && x === 586) || (level === 1 && x === 134 && front)) {
          // Two ears, a crooked tail and a pair of eyes on the sill.
          c.fillStyle = pen;
          c.beginPath();
          c.ellipse(-18, 105, 14, 20, 0, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.arc(-17, 88, 13, 0, 2 * Math.PI);
          c.fill();
          c.beginPath();
          c.moveTo(-30, 87);
          c.lineTo(-31, 70);
          c.lineTo(-19, 78);
          c.lineTo(-5, 69);
          c.lineTo(-4, 87);
          c.closePath();
          c.fill();
          c.beginPath();
          c.moveTo(-14, 112);
          c.bezierCurveTo(10, 125, 26, 117, 16, 99);
          c.lineWidth = 6;
          c.stroke();
          for (const dx of [-23, -11]) {
            c.fillStyle = "#ffe788";
            c.fillRect(dx, 85, 3, 4);
          }
        }
        c.fillStyle = pen;
        c.fillRect(-50, 116, 100, 7);
        c.restore();
      }
    }
    if (!front) return;
    arch(c, 360, 605, 99, 192, "#673c40");
    arch(c, 360, 605, 94, 186, cap);
    arch(c, 360, 605, 78, 185, pen);
    arch(c, 360, 605, 71, 177, "#ffdc88");
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      c.moveTo(360, 605);
      c.lineTo(
        360 + Math.cos((Math.PI * i) / 8) * 72,
        605 - Math.sin((Math.PI * i) / 8) * 72,
      );
    }
    c.lineWidth = 5;
    c.stroke();
    for (const k of [-1, 1]) {
      const x = 360 + 36 * k;
      c.fillStyle = terracotta ? "#165451" : "#622c39";
      c.fillRect(x - 35, 604, 70, 185);
      c.strokeRect(x - 35, 604, 70, 185);
      c.fillStyle = "#41435b";
      c.fillRect(x - 22, 626, 44, 76);
      c.fillStyle = "#d08a57";
      c.fillRect(x - 21, 627, 42, 21);
      pane(c, x - 22, 626, 44, 76);
      c.fillStyle = pen;
      c.fillRect(x - 21, 647, 42, 3);
      c.fillRect(x - 1, 626, 2, 74);
      c.fillStyle = "#dbab7a";
      c.fillRect(x - 11, 734, 22, 4);
      c.strokeRect(x - 22, 626, 44, 76);
      c.strokeRect(x - 21, 724, 42, 45);
      c.fillStyle = "#f4c56c";
      c.fillRect(x - k * 24 - 2, 705, 5, 18);
      c.fillStyle = paper;
      c.fillRect(x - 20, 627, 25, 2);
    }
    c.fillStyle = "#84453b";
    c.fillRect(326, 578, 68, 23);
    c.font = "bold 21px Georgia, serif";
    c.fillStyle = paper;
    c.textAlign = "center";
    c.fillText(terracotta ? "214" : "115", 360, 597);
  });
}

const tread = 0.236;
function stoop(s: Sketch, m: Matrix4, blocks: Block[], stone: string) {
  // The outer stair is below the tangent plane, but above the globe.
  // Nested volumes leave a deep landing directly behind the top riser.
  for (let j = 0; j < 7; j++) {
    const z = 5.53 - tread * j,
      height = -0.391 + 0.171 * j;
    const depth = z - 3.54,
      mid = 3.54 + depth / 2;
    const inverse = m
      .clone()
      .multiply(new Matrix4().makeTranslation(0, 0, mid))
      .invert();
    blocks.push({ inverse, width: 1.76, depth, height, stair: true });
    s.box([0, (height - 0.78) * 0.5, mid], [1.76, height + 0.78, depth], stone);
    s.box(
      [0, height - 0.023, z],
      [1.836, 0.047, 0.073],
      "#e4b895",
      undefined,
      false,
    );
    s.box(
      [0, height - 0.068, z],
      [1.784, 0.045, 0.024],
      "#825649",
      undefined,
      false,
    );
    for (const k of [-1, 1]) {
      const x = k * 0.818;
      s.box(
        [x, height + 0.191, z - 0.093],
        [0.079, 0.072, 0.081],
        "#67423e",
        undefined,
        false,
      );
      s.box(
        [x, height + 0.54, z - 0.09],
        [0.069, 0.058, 0.07],
        "#aa7b51",
        undefined,
        false,
      );
      s.box([x, height + 0.37, z - 0.092], [0.047, 0.747, 0.049], pen);
      if (j === 0 || j === 6) {
        s.box([x, height + 0.29, z - 0.092], [0.185, 0.64, 0.184], stone);
        s.cylinder(
          [x, height + 0.856, z - 0.092],
          0.18,
          0.19,
          "#d4a15c",
          undefined,
          true,
        );
      }
    }
  }
  for (const x of [-0.818, 0.818]) {
    s.overhang([x, 0.547, 4.589], [0.214, 2.08, 1.99]);
    s.overhang([x, 1.919, 3.916], [0.25, 0.459, 0.289]);
    s.box([x, 0.867, 4.722], [0.091, 0.079, 1.88], pen, [0.627, 0, 0]);
    blocks.push({
      inverse: m
        .clone()
        .multiply(new Matrix4().makeTranslation(x, 0, 4.585))
        .invert(),
      width: 0.16,
      depth: 1.94,
      height: 1.36,
    });
    s.box([x, 1.92, 3.91], [0.157, 0.31, 0.214], "#ffe093");
    for (const y of [1.74, 2.1])
      s.box([x, y, 3.913], [0.227, 0.052, 0.28], pen);
  }
}

export function brownstone(
  s: Sketch,
  m: Matrix4,
  blocks: Block[],
  terracotta: boolean,
  reflection: Reflection,
) {
  const stone = terracotta ? "#e0ac80" : "#bf896c",
    edge = terracotta ? "#704443" : "#463b45";
  const front = glaze(townhouse(terracotta, true), reflection),
    back = glaze(townhouse(terracotta, false), reflection);
  s.box([0, 3.87, 0], [7.18, 8.96, 7.18], stone);
  for (let face = 0; face < 4; face++) {
    s.orient((face * Math.PI) / 2);
    s.decal(face === 0 ? front : back, [0, 4.025, 3.605], 7.17, 8.73);
    const ornate = face === 0 || face === 3;
    for (const y of [0.615, 3.095, 5.519]) {
      if (face === 0 && y === 3.095) {
        for (const k of [-1, 1])
          s.box([k * 2.318, y, 3.648], [2.66, 0.092, 0.124], stone);
      } else s.box([0, y, 3.648], [7.3, 0.092, 0.124], stone);
    }
    if (face === 0) {
      archway(s, 0, 2.526, 3.604, 0.774, 0.198, 0.224, stone, edge, 17);
      for (const sign of [-1, 1]) {
        const x = sign * 0.877;
        s.box(
          [x, 1.586, 3.706],
          [0.187, 1.879, 0.202],
          stone,
          undefined,
          false,
        );
        s.box(
          [x, 1.575, 3.807],
          [0.079, 1.497, 0.059],
          stone,
          undefined,
          false,
        );
        for (const y of [0.763, 2.454])
          s.box([x, y, 3.73], [0.287, 0.157, 0.291], stone);
        s.box(
          [sign * 0.121, 1.463, 3.708],
          [0.039, 0.266, 0.078],
          "#e1a953",
          undefined,
          false,
        );
        for (const y of [1.35, 1.577])
          s.box(
            [sign * 0.121, y, 3.65],
            [0.057, 0.052, 0.107],
            "#977052",
            undefined,
            false,
          );
      }
    }

    for (let j = 0; j < 3; j++) {
      const y = 6.325 - j * 2.416;
      for (const x of [-2.25, 0, 2.25]) {
        if (!x && face === 0 && j === 2) continue;
        s.box([x, y, 3.725], [1.48, 0.14, 0.277], stone);
        if (ornate) {
          archway(s, x, y + 1.119, 3.603, 0.528, 0.119, 0.132, stone, edge, 11);
          for (const side of [-1, 1]) {
            s.box(
              [x + side * 0.591, y + 0.59, 3.657],
              [0.116, 1.087, 0.128],
              stone,
              undefined,
              false,
            );
            s.box(
              [x + side * 0.588, y + 1.117, 3.684],
              [0.192, 0.075, 0.173],
              stone,
              undefined,
              false,
            );
            s.box(
              [x + side * 0.444, y - 0.129, 3.69],
              [0.137, 0.162, 0.178],
              edge,
              undefined,
              false,
            );
          }
        }
        if (j === 2) {
          for (let i = -3; i <= 3; i++)
            s.stroke([x + i * 0.21, y, 3.81], [x + i * 0.21, y + 0.437, 3.81]);
          s.box([x, y + 0.453, 3.807], [1.42, 0.047, 0.06], pen);
        }
      }
    }
    if (!ornate) continue;
    for (let i = -8; i <= 8; i++) {
      s.box([i * 0.421, 8.125, 3.743], [0.194, 0.445, 0.287], edge);
    }
  }
  s.orient(0);
  s.box([0, 8.36, 0], [7.95, 0.158, 7.95], edge);
  s.box([0, 8.545, 0], [7.63, 0.24, 7.63], stone);
  s.box([0, 8.696, 0], [7.85, 0.112, 7.85], edge);
  for (const x of [-2.55, 2.4]) {
    s.box([x, 9.227, -1.52], [0.81, 1.18, 0.766], stone);
    s.box([x, 9.812, -1.52], [0.914, 0.192, 0.871], edge);
    for (const k of [-1, 1])
      s.cylinder([x + k * 0.186, 10.09, -1.52], 0.243, 0.39, "#a36450");
  }
  stoop(s, m, blocks, stone);
}
