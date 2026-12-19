import { masonry } from "./masonry";
import { FrontSide, Mesh } from "three";
import { type Brush, Sketch, paint, pen, paper, random } from "./ink";
import { pane } from "./glass";

const bays = [42, 210, 378];
const courses = 155;
const unit = 7.18 / 512;
const limestone = [
  "#e9c49c",
  "#dcae88",
  "#f2d3ad",
  "#bfd2ca",
  "#ede0c2",
  "#e5c4a6",
];
const iron = ["#324457", "#37323c", "#375955", "#374655", "#493940"];
const cooling = (i: number, floor: number, col: number) =>
  (i + floor * 4 + col * 2) % 7 < 2;
const garden = (i: number, floor: number, col: number) =>
  (i * 7 + floor * 3 + col * 5) % 9 === 5;

function room(c: Brush, rand: () => number) {
  const warm = rand() < 0.25;
  const window = c.createLinearGradient(0, 3, 0, 101);
  window.addColorStop(0, warm ? "#a8674e" : "#20263e");
  window.addColorStop(0.44, warm ? "#ffdb8a" : "#34495f");
  window.addColorStop(1, warm ? "#e59159" : "#4a5460");
  c.fillStyle = window;
  c.fillRect(6, 5, 77, 98);
  // Interior silhouettes, pendants and the occasional leafy houseplant.
  c.fillStyle = warm ? "#92574d" : "#293747";
  for (let j = 0; j < 6; j++) c.fillRect(7 + j * 12, 80 - rand() * 13, 11, 39);
  const x = 22 + rand() * 46;
  if (warm) {
    c.fillStyle = "#4f3844";
    c.fillRect(x, 7, 1.2, 22);
    c.beginPath();
    c.moveTo(x - 6, 26);
    c.lineTo(x + 6, 26);
    c.lineTo(x + 12, 37);
    c.lineTo(x - 12, 37);
    c.fill();
    c.fillStyle = paper;
    c.fillRect(x - 10, 36, 20, 3);
  } else if (rand() < 0.68) {
    c.fillStyle = "#193338";
    for (let n = 0; n < 11; n++) {
      c.beginPath();
      c.ellipse(
        x - 8 + rand() * 16,
        74 - rand() * 18,
        2 + rand() * 2,
        6 + rand() * 5,
        rand() * 2 - 1,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
    c.fillRect(x - 1, 61, 2, 21);
    c.fillStyle = "#985c4a";
    c.fillRect(x - 8, 80, 16, 12);
  }
  pane(c, 6, 5, 77, 98, warm ? 0.19 : 0.52);
  if (rand() < 0.59) {
    const h = 9 + Math.floor(rand() * 14) * 4;
    c.fillStyle = rand() < 0.55 ? "#d6b292" : "#aab1b1";
    c.fillRect(6, 5, 77, h);
    for (let v = 6; v < h + 5; v += 4) {
      c.fillStyle = "#493e5366";
      c.fillRect(7, v, 75, 1.4);
      c.fillStyle = "#fff2cb85";
      c.fillRect(7, v + 1, 75, 0.6);
    }
    c.fillStyle = "#3c3640";
    c.fillRect(66, 6 + h, 1, 11);
    c.fillRect(65, 16 + h, 3, 3);
  } else {
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side === 1 ? 6 : 83, 0);
      c.scale(side, 1);
      const width = 11 + rand() * 17;
      c.fillStyle = rand() < 0.48 ? "#ffe2bcbe" : "#bc7e69ba";
      c.beginPath();
      c.moveTo(0, 6);
      c.lineTo(width, 6);
      c.quadraticCurveTo(width * 0.87, 56, 5, 65);
      c.lineTo(width * 0.72, 102);
      c.lineTo(0, 102);
      c.fill();
      c.fillStyle = "#87495263";
      c.fillRect(4, 5, 2.5, 96);
      c.restore();
    }
  }
}

export function apartments(c: Brush, i: number, floors: number, brick: string) {
  const rand = random(i + 700);
  const h = floors * courses + 10;
  masonry(c, 512, h, brick, i);
  const trim = limestone[i % limestone.length];
  const shade = c.createLinearGradient(0, 0, 0, 41);
  shade.addColorStop(0, "#332034b5");
  shade.addColorStop(0.39, "#48293c66");
  shade.addColorStop(1, "#38264500");
  c.fillStyle = shade;
  c.fillRect(0, 0, 512, 41);
  for (let floor = 0; floor < floors; floor++) {
    for (const [col, x] of bays.entries()) {
      c.save();
      c.translate(x, 32 + floor * courses);
      const rect = (
        x: number,
        y: number,
        w: number,
        h: number,
        color: string,
      ) => {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      };
      // Sun on the top arris and a soft stain below the sill.
      rect(-11, 106, 103, 17, "#36213444");
      for (let k = 0; k < 23; k++)
        rect(
          rand() * 101 - 6,
          109,
          1 + rand() * 2,
          rand() * 22 + 8,
          "#5c354525",
        );
      rect(-8, 0, 98, 111, "#472e4147");
      rect(-12, -8, 103, 18, "#48263967");
      for (let j = 0; j < 13; j++) {
        rect(-7 + j * 8, -12, 7.1, 13, "#6d343f6e");
        rect(-6 + j * 8, -11, 6, 10, "#ffcf994a");
      }
      rect(-3, -1, 95, 108, "#502f39");
      rect(0, 0, 89, 106, trim);
      rect(2, 1, 85, 102, "#533e43");
      rect(5, 5, 79, 98, "#242638");
      room(c, rand);
      const sash = i % 3 === 0 ? "#e9dcc1" : "#3c4251";
      for (const u of [5, 80, 43]) {
        if (u === 43 && i % 3 === 2) continue;
        rect(u - 1, 5, 4.5, 98, "#282839");
        rect(u, 5, 2.4, 98, sash);
      }
      rect(6, 50, 77, 6, pen);
      rect(6, 51, 77, 2.7, sash);
      rect(5, 3, 79, 3, sash);
      rect(2, 3, 85, 10, "#25253c63");
      rect(76, 3, 10, 100, "#39283947");
      rect(-4, 101, 97, 6, pen);
      if (cooling(i, floor, col)) rect(7, 87, 64, 33, "#3123397c");
      c.restore();
    }
  }
}

// The painted openings and the architectural relief use the same local
// units. The sheet extends below grade to meet a spherical sidewalk.
export function windowTrim(s: Sketch, i: number, floors: number, roof: number) {
  const trim = limestone[i % limestone.length];
  const scale = (roof + 0.26) / (284 + floors * courses);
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
  for (let floor = 0; floor < floors; floor++) {
    const top = roof - (32 + floor * courses) * scale;
    const sill = top - 104 * scale;
    for (const [col, bay] of bays.entries()) {
      const x = (bay + 44.5 - 256) * unit;
      // The sides of the recess, stepped capstone and sloped drip edge.
      for (const edge of [-1, 1]) {
        block(
          x + edge * 0.623,
          (top + sill) * 0.5,
          3.63,
          0.065,
          top - sill,
          0.095,
          i % 2 ? trim : "#ad674c",
        );
      }
      block(x, sill - 0.064, 3.676, 1.45, 0.113, 0.212, trim);
      block(x, sill - 0.005, 3.689, 1.49, 0.042, 0.24, "#fbe2ba");
      block(x, top + 0.011, 3.652, 1.43, 0.129, 0.155, trim);
      if (i % 3 !== 1) {
        block(x, top + 0.084, 3.68, 1.508, 0.049, 0.227, trim);
        block(x, top + 0.052, 3.73, 0.191, 0.205, 0.116, "#efcea6");
      }
      if (cooling(i, floor, col)) {
        block(x, sill + 0.182, 3.763, 0.845, 0.361, 0.405, "#d5cbbb");
        block(x - 0.073, sill + 0.186, 3.973, 0.608, 0.253, 0.02, "#485361");
        for (let slat = 0; slat < 6; slat++) {
          block(
            x - 0.072,
            sill + 0.078 + slat * 0.042,
            3.989,
            0.601,
            0.02,
            0.024,
            "#a5adab",
          );
        }
        block(x + 0.318, sill + 0.212, 3.974, 0.087, 0.148, 0.024, "#818581");
        block(x + 0.32, sill + 0.166, 3.989, 0.058, 0.02, 0.013, "#fdaf65");
        for (const side of [-1, 1]) {
          block(
            x + side * 0.423,
            sill + 0.182,
            3.811,
            0.014,
            0.207,
            0.202,
            "#7a807f",
          );
          s.box(
            [x + side * 0.285, sill - 0.162, 3.772],
            [0.032, 0.418, 0.044],
            pen,
            [0.85, 0, 0],
            false,
          );
        }
      } else if (garden(i, floor, col)) {
        const rand = random(floor * 42 + bay);
        block(x, sill + 0.037, 3.745, 1.04, 0.196, 0.254, "#a95842");
        block(x, sill + 0.14, 3.741, 1.097, 0.054, 0.29, "#df8057");
        for (let plant = 0; plant < 9; plant++) {
          const u = x - 0.466 + plant * 0.115;
          const y = sill + 0.18 + rand() * 0.147;
          s.box(
            [u, y, 3.756 + rand() * 0.08],
            [0.147, 0.188, 0.166],
            plant % 3 ? "#4a745b" : "#73924b",
            [rand(), rand(), rand()],
            false,
          );
          if (plant % 2 === 0)
            s.box(
              [u, y + 0.098, 3.82],
              [0.108, 0.079, 0.09],
              i % 2 ? "#f7ba45" : "#fa6f67",
              [rand(), rand(), rand()],
              false,
            );
        }
      }
    }
  }
}

export function fireEscape(s: Sketch, i: number, floors: number) {
  s.overhang([1.14, 5.08, 4.116], [3.98, 2.17, 1.118]);
  s.overhang([2.634, 3.857, 4.613], [0.617, 2.51, 0.191]);
  const frame = iron[i % iron.length];
  const bar = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = frame,
    angle = 0,
  ) => {
    s.box([x, y, z], [w, h, d], color, [0, 0, angle], false);
  };
  // Leave a stairwell between the upper landing and the outside rail.
  for (let floor = 0; floor < floors; floor++) {
    const y = 4.04 + floor * 2.16;
    for (const z of [3.68, 4.025, 4.54]) bar(1.14, y, z, 3.91, 0.1, 0.065);
    for (let j = 0; j < 31; j++) {
      const x = -0.76 + j * 0.1266;
      const cut = floor > 0 && x > 0.078 && x < 2.28;
      bar(
        x,
        y + 0.032,
        cut ? 3.847 : 4.11,
        0.047,
        0.031,
        cut ? 0.394 : 0.9,
        "#535769",
      );
    }
    for (const x of [-0.79, 3.07]) {
      bar(x, y, 4.1, 0.083, 0.106, 0.947);
      bar(x, y + 0.408, 4.541, 0.057, 0.835, 0.062);
      s.box(
        [x, y - 0.308, 4.047],
        [0.057, 1.058, 0.059],
        frame,
        [0.93, 0, 0],
        false,
      );
      bar(x, y - 0.361, 3.663, 0.109, 0.772, 0.107);
      bar(x, y + 0.798, 4.114, 0.058, 0.057, 0.93);
      for (const z of [3.72, 3.91, 4.103, 4.3])
        bar(x, y + 0.399, z, 0.029, 0.788, 0.03);
    }
    for (const step of [0.147, 0.723, 0.823])
      bar(1.14, y + step, 4.544, 3.93, 0.04, 0.053);
    for (let k = 1; k < 25; k++) {
      const x = -0.79 + k * 0.1544;
      bar(x, y + 0.408, 4.544, 0.023, 0.79, 0.024);
      if (k % 6 === 0) bar(x, y + 0.42, 4.55, 0.053, 0.856, 0.053);
    }
    if (floor) {
      for (const z of [4.048, 4.476]) {
        bar(1.166, y - 1.067, z, 0.062, 3.048, 0.044, frame, -0.7854);
        bar(1.166, y - 0.43, z, 0.034, 3.048, 0.035, frame, -0.7854);
        for (let k = 0; k < 5; k++)
          bar(0.12 + k * 0.527, y - 1.8 + k * 0.527, z, 0.03, 0.653, 0.026);
      }
      for (let k = 0; k < 10; k++) {
        bar(
          0.191 + k * 0.216,
          y - 2.015 + k * 0.216,
          4.264,
          0.225,
          0.044,
          0.453,
          "#495264",
        );
      }
    }
  }
  // Folded drop ladder suspended above the sidewalk.
  for (const x of [2.378, 2.89]) {
    bar(x, 3.939, 4.64, 0.047, 2.588, 0.058);
    for (const y of [4.045, 4.854]) bar(x, y, 4.591, 0.093, 0.096, 0.19);
  }
  for (let n = 0; n < 11; n++)
    bar(2.634, 2.694 + 0.244 * n, 4.645, 0.51, 0.032, 0.031);
}

// Project the same geometry used for the landings and balusters onto the
// brick. Each height needs just one cutout shared by both sides of every
// block. The nearly horizontal light throws a second pattern of rails onto
// the windows without rendering a live shadow map of the whole planet.
export function ironShadow(floors: number) {
  const metal = new Sketch();
  fireEscape(metal, 0, floors);
  const group = metal.finish();
  const bottom = 3.8,
    top = 3.89 + 2.16 * floors;
  const width = 5.22,
    height = top - bottom,
    center = 0.83;
  const material = paint(512, Math.ceil((512 * height) / width), (c) => {
    c.scale(512 / width, 512 / width);
    c.translate(width / 2 - center, top);
    c.fillStyle = "#201831";
    for (const mesh of group.children) {
      if (!(mesh instanceof Mesh)) continue;
      const geometry = mesh.geometry;
      const p = geometry.getAttribute("position");
      const indices = geometry.getIndex();
      const x = new Float32Array(p.count),
        y = new Float32Array(p.count);
      for (let j = 0; j < p.count; j++) {
        const away = p.getZ(j) - 3.6;
        x[j] = p.getX(j) - 0.61 * away;
        y[j] = -p.getY(j) + 0.78 * away;
      }
      c.beginPath();
      for (let j = 0; j < indices.count; j += 3) {
        const a = indices.getX(j),
          b = indices.getX(j + 1),
          d = indices.getX(j + 2);
        if ((x[b] - x[a]) * (y[d] - y[a]) > (y[b] - y[a]) * (x[d] - x[a]))
          continue;
        c.moveTo(x[a], y[a]);
        c.lineTo(x[b], y[b]);
        c.lineTo(x[d], y[d]);
        c.closePath();
      }
      c.fill();
      geometry.dispose();
      mesh.material.dispose();
    }
  });
  material.transparent = true;
  material.depthWrite = false;
  material.alphaTest = 0;
  material.opacity = 0.32;
  material.side = FrontSide;
  return (s: Sketch) =>
    s.decal(material, [center, bottom + height / 2, 3.609], width, height);
}
