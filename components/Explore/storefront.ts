import {
  BufferGeometry,
  Float32BufferAttribute,
  type MeshBasicMaterial,
} from "three";
import { pane } from "./glass";
import { type Sketch, type Brush, pen, paper, paint, random } from "./ink";
import { display } from "./window";

export const shops = [
  ["RAY’S PIZZA", "#b83f35", "#bb684b"],
  ["CORNER DELI", "#216857", "#ad5440"],
  ["BAGELS", "#2e4764", "#dba671"],
  ["RECORDS", "#a53a46", "#86a9a2"],
  ["LAUNDRY", "#337697", "#c39074"],
  ["麵館  NOODLES", "#a82b32", "#dbab7d"],
  ["鮮果  MARKET", "#257562", "#b9674d"],
  ["BOOKS", "#803848", "#a8ab91"],
  ["COFFEE", "#274556", "#985348"],
  ["ICE CREAM", "#d55c62", "#ebc795"],
  ["茶樓  TEA HOUSE", "#11594e", "#c77750"],
];

const glazing = [19, 114, 307, 402];
const brass = "#dea756";
const curb = "#4e4849";
const timber = "#734337";
const frame = (i: number) =>
  [0, 5, 7, 8, 10].includes(i) ? timber : "#365055";
const address = (i: number) => String(118 + i * 17);

export function store(c: Brush, i: number) {
  const [shop, awning] = shops[i];
  const metal = frame(i);
  const rand = random(i * 184 + 1141);
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    color = paper,
    width = 470,
    face = "Arial,sans-serif",
  ) => {
    c.fillStyle = color;
    c.font = "900 " + size + "px " + face;
    c.textAlign = "center";
    c.fillText(value, x, y, width);
  };
  rect(0, 0, 512, 277, metal);
  rect(8, 48, 496, 215, pen);
  glazing.forEach((x, n) => {
    display(c, i, n, x, awning, rand);
    rect(x, 232, 89, 31, metal);
    rect(x + 3, 235, 83, 24, "#fff1bd5b");
    rect(x + 3, 235, 82, 23, "#2a1c29ab");
    rect(x + 5, 237, 78, 20, metal);
    rect(x + 6, 238, 76, 1, "#ffd69752");
    if (n === 0 || n === 3) {
      rect(x + 12, 239, 66, 16, "#27293777");
      for (let k = 0; k < 4; k++)
        rect(x + 13, 240 + k * 4, 64, 1.4, "#c7c2ae8a");
    }
  });
  // Daylight in the doorway. A transom number, hanging enamel sign,
  // counter, warm ceiling lights, gold vinyl lettering and a brass kickplate.
  rect(209, 61, 92, 217, metal);
  rect(214, 67, 82, 177, pen);
  const room = c.createLinearGradient(0, 74, 0, 238);
  room.addColorStop(0, "#221d30");
  room.addColorStop(0.46, "#71493b");
  room.addColorStop(0.61, "#342b35");
  room.addColorStop(1, "#786257");
  c.fillStyle = room;
  c.fillRect(218, 72, 74, 165);
  for (const x of [223, 284]) {
    rect(x, 94, 3, 113, "#151e2c");
    rect(x - 3, 113, 10, 4, "#ffd085");
    rect(x - 2, 117, 8, 1, paper);
  }
  rect(218, 177, 74, 5, "#db995f");
  rect(218, 182, 74, 31, "#412c2c");
  for (let x = 219; x < 292; x += 6) rect(x, 182, 1, 31, "#98604a");
  for (const y of [213, 225, 234]) rect(218, y, 74, 1, "#3c3543");
  pane(c, 218, 72, 74, 165, 0.37);
  rect(216, 86, 78, 6, metal);
  rect(216, 91, 78, 1, brass);
  text(address(i), 255, 84, 11);
  c.strokeStyle = paper;
  c.lineWidth = 0.84;
  c.beginPath();
  c.moveTo(233, 133);
  c.lineTo(255, 116);
  c.lineTo(277, 133);
  c.stroke();
  c.save();
  c.translate(255, 139);
  c.rotate(-0.043);
  rect(-27, -10, 54, 20, pen);
  rect(-26, -9, 52, 18, paper);
  rect(-25, -8, 50, 16, awning);
  text("OPEN", 0, 5, 13);
  c.restore();
  text("D A I L Y", 255, 161, 4.8, paper, 43);
  rect(214, 249, 82, 17, "#b98952");
  rect(214, 249, 82, 2, "#f1cc85");
  // Window decals and takeout notices.
  rect(315, 161, 16, 20, "#faf2d9");
  text("A", 323, 174, 14, "#2067a2");
  rect(317, 177, 12, 1.3, "#377ab3");
  for (let k = 0; k < 3; k++) {
    rect(315 + k * 11, 184, 9, 6, ["#22639a", "#e8ad58", "#d26a51"][k]);
    rect(316 + k * 11, 187, 7, 1, paper);
  }
  rect(0, -3, 512, 66, awning);
  const paint = c.createLinearGradient(0, 0, 0, 64);
  paint.addColorStop(0, "#2d18398f");
  paint.addColorStop(0.3, "#ffde9d0f");
  paint.addColorStop(0.9, "#3e1c2936");
  paint.addColorStop(1, "#161e37aa");
  c.fillStyle = paint;
  c.fillRect(0, 0, 512, 64);
  rect(10, 6, 492, 1.6, paper);
  rect(10, 51, 492, 1.6, paper);
  const font = [1, 3, 4, 5, 6].includes(i)
    ? "Arial,sans-serif"
    : "Georgia,serif";
  text(shop, 255, 45.5, 43, "#281730ab", 391, font);
  text(shop, 256, 43, 43, paper, 391, font);
  const ornament = ["★", "✦", "●", "◉", "✧", "◆", "✣", "❖", "★", "♥", "✤"][i];
  for (const x of [30, 482]) text(ornament, x, 39, 26);
}

// Draw each awning as one fitted piece of canvas with a scalloped valance.
// Washing the folds across the stripes keeps the light continuous.
export function awningSheet(i: number) {
  const shade = shops[i][1];
  const stripes = [21, 17, 15, 9, 21, 13, 17, 9, 9, 19, 13][i];
  const solid = [3, 5, 7, 8, 10].includes(i);
  return paint(512, 96, (c) => {
    c.scale(0.5, 0.5);
    const step = 1024 / stripes;
    for (let j = 0; j < stripes; j++) {
      const x = step * j;
      c.fillStyle = solid || j % 2 === 0 ? shade : paper;
      c.beginPath();
      c.moveTo(x - 0.6, 0);
      c.lineTo(x + step + 0.6, 0);
      c.lineTo(x + step + 0.6, 160);
      c.quadraticCurveTo(x + step * 0.5, solid ? 165 : 211, x - 0.6, 160);
      c.fill();
      const fold = c.createLinearGradient(x, 0, x + step, 0);
      fold.addColorStop(0, "#29192d5e");
      fold.addColorStop(0.075, "#3520321a");
      fold.addColorStop(0.44, "#ffedbf1b");
      fold.addColorStop(0.9, "#fff8e314");
      fold.addColorStop(1, "#25203830");
      c.fillStyle = fold;
      c.fill();
      c.strokeStyle = "#ffffff63";
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x + 3, 0);
      c.lineTo(x + 3, 155);
      c.quadraticCurveTo(x + step * 0.5, solid ? 159 : 205, x + step - 3, 155);
      c.stroke();
    }
    const sun = c.createLinearGradient(0, 0, 0, 146);
    sun.addColorStop(0, "#24162999");
    sun.addColorStop(0.3, "#3c203513");
    sun.addColorStop(0.78, "#ffdeb524");
    sun.addColorStop(0.93, "#ffefb34f");
    sun.addColorStop(1, "#2f1b3438");
    c.fillStyle = sun;
    c.fillRect(0, 0, 1024, 146);
    if (solid) {
      c.fillStyle = paper;
      c.fillRect(0, 121, 1024, 3);
      c.fillRect(0, 128, 1024, 1);
      c.font = "bold 23px Arial,sans-serif";
      c.textAlign = "center";
      c.fillText("N E W   Y O R K", 512, 105);
    }
  });
}

// One draw call for the sloped top and the hanging hem. Bend the mesh
// exactly at the stitched line so the patterns meet around the fold.
export function awningGeometry() {
  const geo = new BufferGeometry();
  geo.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        -3.535, 0, 0, 3.535, 0, 0, -3.535, -0.367, 0.89, 3.535, -0.367, 0.89,
        -3.535, -0.667, 0.89, 3.535, -0.667, 0.89,
      ],
      3,
    ),
  );
  const fold = 46 / 192;
  geo.setAttribute(
    "uv",
    new Float32BufferAttribute([0, 1, 1, 1, 0, fold, 1, fold, 0, 0, 1, 0], 2),
  );
  geo.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]);
  geo.computeVertexNormals();
  return geo;
}

export function shopfront(
  s: Sketch,
  i: number,
  canvas: MeshBasicMaterial,
  bend: BufferGeometry,
) {
  const metal = frame(i);
  const trim = i % 3 === 2 ? "#fbe3bb" : "#caa77c";
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    paint: string,
  ) => {
    s.box([x, y, z], [w, h, d], paint, undefined, false);
  };
  const position = (px: number) => ((px - 256) * 7.18) / 512;
  // Raised jambs and corner pilasters, shop window rails, a flush entrance.
  for (const side of [-1, 1]) {
    const x = side * 3.47;
    block(x, 1.31, 3.665, 0.235, 3.15, 0.146, metal);
    block(x, 1.41, 3.748, 0.124, 2.607, 0.038, metal);
    block(x, 2.753, 3.692, 0.272, 0.18, 0.178, trim);
    block(x, 0.092, 3.682, 0.262, 0.644, 0.19, curb);
    block(x, 0.403, 3.693, 0.278, 0.075, 0.209, trim);
    block(x, 0.45, 3.78, 0.218, 0.027, 0.03, brass);
    block(side * 2.044, 0.361, 3.681, 2.655, 0.074, 0.158, metal);
    block(side * 2.044, 0.406, 3.686, 2.671, 0.024, 0.167, trim);
    block(side * 2.044, -0.144, 3.671, 2.685, 0.218, 0.144, curb);
  }
  for (const u of [111, 206, 304, 399]) {
    block(position(u), 1.258, 3.64, 0.075, 3.133, 0.091, metal);
    block(position(u) - 0.029, 1.315, 3.686, 0.009, 2.772, 0.012, trim);
  }
  block(-0.013, 0.178, 3.632, 1.179, 0.115, 0.06, "#b08049");
  block(-0.013, 0.242, 3.656, 1.177, 0.019, 0.036, "#fbd995");
  block(-0.013, -0.197, 3.688, 1.33, 0.328, 0.167, curb);
  block(-0.441, 1.318, 3.64, 0.099, 0.47, 0.051, pen);
  block(-0.441, 1.317, 3.744, 0.037, 0.387, 0.046, brass);
  for (const y of [1.138, 1.498])
    block(-0.441, y, 3.689, 0.052, 0.05, 0.138, "#f7ca7b");
  // Metal sign trim and rain hood.
  block(0, 3.769, 3.698, 7.324, 0.129, 0.236, metal);
  block(0, 3.832, 3.707, 7.386, 0.033, 0.272, trim);
  block(0, 2.888, 3.664, 7.195, 0.085, 0.147, metal);
  for (const x of [-3.53, 3.53])
    block(x, 3.336, 3.663, 0.108, 0.826, 0.163, metal);
  s.overhang([0, 2.562, 4.056], [7.118, 0.831, 0.958]);
  s.decal(canvas, [0, 2.856, 3.631], 1, 1, undefined, bend);
  block(0, 2.481, 4.486, 7.053, 0.031, 0.04, pen);
  for (const side of [-1, 1]) {
    const x = side * 3.515;
    s.panel(
      [
        [x, 2.851, 3.63],
        [x, 2.484, 4.51],
        [x, 2.484, 3.63],
      ],
      shops[i][1],
    );
    s.box([x, 2.334, 4.024], [0.029, 0.033, 0.888], pen, [-0.342, 0, 0], false);
  }
  // Bent goosenecks with enamel lamps above the hand-lettered fascia.
  for (const x of [-1.69, 0, 1.69]) {
    block(x, 3.791, 3.99, 0.043, 0.043, 0.486, pen);
    block(x, 3.733, 4.233, 0.046, 0.134, 0.046, pen);
    s.cylinder([x, 3.645, 4.233], 0.279, 0.136, metal, undefined, true);
    s.cylinder([x, 3.574, 4.233], 0.195, 0.028, "#ffeaab");
  }
}
