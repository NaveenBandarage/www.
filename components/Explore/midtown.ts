import { glaze, pane, type Reflection } from "./glass";
import { archway } from "./masonry";
import { Sketch, paint, paper, pen, print, random, type Brush } from "./ink";

const brass = "#d99a4e",
  light = "#ffdc87",
  cherry = "#bd413e",
  navy = "#293c59",
  bronze = "#634246";
const turn = Math.PI / 2;

function marquee() {
  return paint(768, 120, (c) => {
    c.fillStyle = "#ffedc5";
    c.fillRect(0, 0, 768, 120);
    c.fillStyle = "#b19080";
    for (let i = 0; i <= 4; i++) c.fillRect(0, i * 30, 768, 1.4);
    c.fillStyle = pen;
    c.textAlign = "center";
    c.font = "900 45px Arial";
    c.fillText("THE LAST LOCAL", 384, 54);
    c.font = "bold 30px Arial";
    c.fillText("MATINEE   2:15    •    TONIGHT   8:00", 384, 100);
    c.fillStyle = cherry;
    c.font = "bold 60px sans-serif";
    for (const x of [53, 715]) c.fillText("★", x, 79);
  });
}

// Poster for the neighborhood's own late show. The train and the moon
// reappear on the neon blade that faces both avenues.
function poster(c: Brush, x: number, night: boolean) {
  c.save();
  c.translate(x, 35);
  const sky = night ? "#376487" : "#d95a36";
  c.fillStyle = brass;
  c.fillRect(-5, -5, 162, 223);
  c.fillStyle = paper;
  c.fillRect(0, 0, 152, 213);
  c.fillStyle = sky;
  c.fillRect(5, 5, 142, 202);
  c.fillStyle = "#ffcc72";
  c.beginPath();
  c.arc(82, 74, 51, 0, 2 * Math.PI);
  c.fill();
  c.fillStyle = pen;
  for (let i = 0; i < 11; i++) {
    const h = 15 + Math.sin(i * 4) * 17 + 28;
    c.fillRect(6 + i * 12.8, 148 - h, 13, h);
  }
  c.fillRect(5, 145, 142, 62);
  c.fillStyle = paper;
  c.font = "bold 24px Georgia";
  c.fillText("THE LAST", 76, 174);
  c.font = "bold 30px Georgia";
  c.fillText("LOCAL", 76, 200);
  c.translate(72, 89);
  c.rotate(-0.24);
  c.fillStyle = pen;
  c.fillRect(-66, 15, 129, 14);
  c.fillRect(-58, 15, 9, 26);
  c.fillStyle = night ? "#ed6546" : "#5a9f96";
  c.fillRect(-65, -11, 123, 31);
  c.strokeRect(-65, -11, 123, 31);
  c.fillStyle = paper;
  for (let i = 0; i < 9; i++) c.fillRect(-60 + i * 13, -6, 8, 11);
  c.fillStyle = brass;
  c.fillRect(-64, 9, 122, 4);
  c.restore();
}

function foyer() {
  return paint(768, 320, (c) => {
    c.fillStyle = bronze;
    c.fillRect(0, 0, 768, 320);
    c.fillStyle = pen;
    c.fillRect(0, 240, 768, 80);
    c.fillRect(13, 11, 742, 250);
    c.lineWidth = 2.8;
    c.strokeStyle = pen;
    c.textAlign = "center";
    for (let i = 0; i < 4; i++) {
      const x = 211 + i * 87;
      c.fillStyle = brass;
      c.fillRect(x, 23, 82, 297);
      c.fillStyle = navy;
      c.fillRect(x + 6, 30, 70, 204);
      c.fillStyle = "#e69a59";
      c.fillRect(x + 8, 31, 66, 43);
      c.fillStyle = "#fae098";
      c.fillRect(x + 8, 31, 66, 13);
      c.fillStyle = "#783839";
      c.fillRect(x + 7, 149, 68, 56);
      for (let j = 0; j < 7; j++) {
        c.fillStyle = "#cb7449";
        c.fillRect(x + 10 + j * 9, 164, 2, 42);
      }
      c.fillStyle = "#ad7951";
      c.fillRect(x + 6, 144, 70, 5);
      c.fillStyle = "#e5c599";
      c.fillRect(x + 19, 104, 44, 3);
      pane(c, x + 6, 30, 70, 204, 0.45);
      c.fillStyle = "#99623c";
      c.fillRect(x + 9, 250, 64, 43);
      c.fillStyle = pen;
      c.fillRect(x + 8, 78, 66, 7);
      c.fillStyle = "#e8aa76";
      c.fillRect(x + 6, 156, 70, 7);
      c.fillStyle = light;
      c.fillRect(x + (i % 2 ? 12 : 62), 132, 8, 56);
    }
    poster(c, 35, false);
    poster(c, 581, true);
    const shade = c.createLinearGradient(0, 0, 0, 185);
    shade.addColorStop(0, "#181325ac");
    shade.addColorStop(1, "#20133100");
    c.fillStyle = shade;
    c.fillRect(0, 0, 768, 185);
  });
}

function blade() {
  return paint(192, 768, (c) => {
    c.fillStyle = cherry;
    c.fillRect(0, 0, 192, 768);
    c.lineWidth = 6;
    c.strokeStyle = light;
    c.strokeRect(11, 10, 170, 748);
    c.textAlign = "center";
    c.font = "900 131px Georgia";
    for (const [i, letter] of Array.from("COMET").entries()) {
      c.fillStyle = bronze;
      c.fillText(letter, 101, 144 + 142 * i, 135);
      c.fillStyle = "#fff0a7";
      c.fillText(letter, 95, 137 + 142 * i, 135);
    }
  });
}

export function cinema(s: Sketch, reflection: Reflection) {
  s.box([0, 3.969, 0], [7.18, 8.98, 7.18], "#823e44");
  const doors = glaze(foyer(), reflection),
    name = blade(),
    board = marquee();
  const bulbs: ((color: string) => void)[][] = [[], [], []];
  for (let k = 0; k < 4; k++) {
    s.orient(k * turn);
    s.decal(doors, [0, 1.185, 3.615], 7.18, 2.99);
    for (const x of [-1.664, -0.852, -0.044, 0.774, 1.596]) {
      s.box([x, 1.246, 3.682], [0.046, 2.559, 0.139], brass, undefined, false);
    }
    for (const sign of [-1, 1]) {
      const x = 2.554 * sign;
      s.box([x, 2.041, 3.723], [1.644, 0.071, 0.219], brass);
      s.box(
        [x, 2.004, 3.761],
        [1.369, 0.049, 0.118],
        "#ffeda8",
        undefined,
        false,
      );
      for (const d of [-0.749, 0.749])
        s.box(
          [x + d, 1.123, 3.683],
          [0.048, 1.752, 0.11],
          bronze,
          undefined,
          false,
        );
      s.box([x, 0.239, 3.689], [1.566, 0.053, 0.127], brass, undefined, false);
      for (const d of [0.298, 1.253]) {
        s.box(
          [sign * d, 1.135, 3.716],
          [0.048, 0.45, 0.058],
          brass,
          undefined,
          false,
        );
        for (const y of [0.931, 1.339])
          s.box(
            [sign * d, y, 3.661],
            [0.044, 0.058, 0.134],
            light,
            undefined,
            false,
          );
      }
    }
    s.box([0, 3.1, 3.646], [7.227, 0.934, 0.14], bronze, undefined, false);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.982;
      s.box([x, 3.174, 3.724], [0.899, 0.463, 0.03], pen, undefined, false);
      for (let slat = 0; slat < 6; slat++)
        s.box(
          [x, 2.991 + slat * 0.071, 3.756],
          [0.869, 0.031, 0.065],
          "#a35e49",
          undefined,
          false,
        );
      s.box([x, 5.84, 3.608], [0.786, 4.392, 0.076], navy);
      for (let a = -1; a <= 1; a++)
        s.box(
          [x + a * 0.188, 5.864, 3.661],
          [0.05, 3.63 - Math.abs(a) * 0.43, 0.076],
          a === 0 ? light : brass,
          undefined,
          false,
        );
    }
    s.box([0, 7.915, 3.626], [7.29, 0.119, 0.167], brass);
    if (k === 1 || k === 2) continue;
    // A cantilevered, double-sided reader board with chaser bulbs.
    s.overhang([0, 2.947, 4.28], [7.237, 1.274, 1.531]);
    for (const y of [2.44, 3.47]) {
      s.box([0, y, 4.25], [7.18, 0.144, 1.41], cherry);
      s.box([0, y, 4.981], [7.21, 0.12, 0.063], brass);
    }
    s.box([0, 2.956, 4.265], [6.98, 0.967, 1.339], bronze);
    s.decal(board, [0, 2.951, 4.956], 6.855, 0.843);
    for (let group = 0; group < 3; group++)
      bulbs[group].push(
        s.swatch(() => {
          for (const y of [2.439, 3.47])
            for (let j = group; j < 33; j += 3)
              s.box(
                [(j - 16) * 0.213, y, 5.026],
                [0.081, 0.078, 0.047],
                light,
                undefined,
                false,
              );
        }),
      );
    for (let j = -4; j <= 4; j++) {
      s.box(
        [j * 0.754, 2.363, 4.254],
        [0.069, 0.034, 0.984],
        light,
        undefined,
        false,
      );
    }
    for (const side of [-1, 1])
      s.stroke([side * 2.873, 4.32, 3.68], [side * 2.873, 3.49, 4.8]);
  }
  s.orient(0);
  for (const [y, w] of [
    [8.1, 7.42],
    [8.34, 7.55],
    [8.47, 7.81],
  ])
    s.box([0, y, 0], [w, 0.17, w], y > 8.4 ? light : brass);
  s.box([0, 9.12, 0], [5.77, 1.33, 5.77], bronze);
  s.box([0, 9.867, 0], [6.01, 0.177, 6.01], brass);
  s.orient(-Math.PI / 4);
  const z = Math.SQRT2 * 3.59 + 0.385;
  for (const y of [4.45, 8.277])
    s.box([0, y, z - 0.479], [0.138, 0.115, 1.761], pen);
  s.box([0, 6.17, z], [1.38, 5.348, 0.51], bronze);
  s.decal(name, [0, 6.17, z + 0.27], 1.339, 5.321);
  for (const sign of [-1, 1])
    s.box([sign * 0.708, 6.154, z], [0.053, 5.4, 0.57], light);
  for (let k = 0; k < 6; k++)
    s.box([0, 9.064, z], [0.091, 1.71 - k * 0.085, 0.109], light, [
      0,
      0,
      (k * Math.PI) / 6,
    ]);
  s.cylinder([0, 9.064, z + 0.094], 0.697, 0.305, cherry, [turn, 0, 0]);
  s.cylinder([0, 9.064, z + 0.267], 0.405, 0.06, "#fff2b2", [turn, 0, 0]);
  s.orient(0);
  let tick = -1;
  return (time: number) => {
    const frame = Math.floor(time * 4) % 3;
    if (frame === tick) return;
    tick = frame;
    bulbs.forEach((strip, i) =>
      strip.forEach((repaint) =>
        repaint(
          i === tick ? "#fffbe6" : i === (tick + 1) % 3 ? "#ffcb68" : "#db8447",
        ),
      ),
    );
  };
}

function readingRoom() {
  return paint(664, 556, (c) => {
    c.fillStyle = "#d9be93";
    c.fillRect(0, 0, 664, 556);
    c.strokeStyle = "#896f616e";
    c.lineWidth = 2;
    for (let j = 0; j < 16; j++) {
      for (let k = 0; k < 7; k++)
        c.strokeRect(k * 112 - (j % 2) * 56, j * 36, 112, 36);
    }
    for (const x of [134, 332, 530]) {
      c.save();
      c.translate(x, 139);
      c.fillStyle = navy;
      c.beginPath();
      c.arc(0, 0, 76, Math.PI, 2 * Math.PI);
      c.lineTo(76, 343);
      c.lineTo(-76, 343);
      c.closePath();
      c.fill();
      c.strokeStyle = pen;
      c.lineWidth = 8;
      c.stroke();
      c.save();
      c.clip();
      const rand = random(x * 91);
      const light = c.createLinearGradient(0, -75, 0, 210);
      light.addColorStop(0, "#34556c");
      light.addColorStop(0.52, "#493446");
      light.addColorStop(1, "#cf8145");
      c.fillStyle = light;
      c.fillRect(-78, -77, 156, 301);
      // Stacks and reading lights inside the tall windows, behind the
      // reflection and the leaded glazing.
      const cloth = [
        "#974a36",
        "#47414a",
        "#413036",
        "#457977",
        "#a26444",
        "#823244",
      ];
      for (let n = 0; n < 4; n++) {
        const v = 89 + n * 30;
        for (let x = -76; x < 76; x += 6) {
          const h = rand() * 13 + 11;
          c.fillStyle = cloth[Math.floor(rand() * cloth.length)];
          c.fillRect(x, v - h, 5.7, h);
          c.fillStyle = "#efd18385";
          c.fillRect(x + 0.5, v - 6, 4, 1.4);
        }
        c.fillStyle = "#261f31";
        c.fillRect(-76, v, 152, 5);
      }
      for (const u of [-37, 37]) {
        c.fillStyle = pen;
        c.fillRect(u - 1, -70, 2, 98);
        c.fillStyle = "#b77346";
        c.fillRect(u - 7, 22, 14, 6);
        c.fillStyle = "#ffd774";
        c.beginPath();
        c.arc(u, 35, 12, 0, 2 * Math.PI);
        c.fill();
        c.fillStyle = "#fff3c5";
        c.beginPath();
        c.arc(u, 38, 8, 0, 2 * Math.PI);
        c.fill();
      }
      pane(c, -76, -76, 152, 276, 0.58);
      c.restore();
      c.fillStyle = pen;
      for (let j = -2; j <= 2; j++)
        c.fillRect(j * 24 - 2, -Math.sqrt(76 ** 2 - (24 * j) ** 2), 5, 305);
      for (let j = 0; j < 8; j++) c.fillRect(-76, j * 30, 152, 5);
      for (const side of [-1, 1]) {
        c.fillStyle = bronze;
        c.fillRect(side < 0 ? -72 : 3, 213, 69, 204);
        c.fillStyle = navy;
        c.fillRect(side * 36 - 27, 222, 54, 94);
        c.fillStyle = "#b68657";
        c.fillRect(side * 36 - 27, 261, 54, 4);
        pane(c, side * 36 - 27, 222, 54, 94, 0.44);
        c.fillStyle = brass;
        c.fillRect(side * 12 - 2, 286, 5, 46);
        c.fillRect(side * 36 - 27, 342, 54, 5);
        c.fillStyle = light;
        c.fillRect(side * 36 - 27, 227, 54, 9);
      }
      c.fillStyle = brass;
      c.fillRect(-74, 189, 148, 20);
      c.restore();
    }
  });
}

// Each tread is tangent to the same point as the library. Below the last
// tread the stone continues far enough to meet the globe at all four corners.
export const librarySteps = [
  { width: 8.16, height: 0.124 },
  { width: 8.57, height: -0.017 },
  { width: 8.98, height: -0.158 },
  { width: 9.39, height: -0.299 },
];

export function library(s: Sketch, reflection: Reflection) {
  const stone = "#e2caa5",
    trim = "#f6e3bd";
  for (const { width, height } of librarySteps) {
    s.box([0, (height - 1.04) * 0.5, 0], [width, height + 1.04, width], stone);
  }
  const room = glaze(readingRoom(), reflection);
  const title = print("PUBLIC  LIBRARY", stone, bronze, 612, 57);
  s.box([0, 3.067, 0], [7.17, 7.2, 7.17], stone);
  for (let k = 0; k < 4; k++) {
    s.orient(k * turn);
    s.decal(room, [0, 2.727, 3.6], 7.11, 5.939);
    for (const x of [-2.12, 0, 2.12]) {
      archway(s, x, 4.211, 3.599, 0.795, 0.172, 0.202, trim, "#907662", 17);
      for (const side of [-1, 1]) {
        s.box(
          [x + side * 0.124, 1.156, 3.735],
          [0.039, 0.488, 0.05],
          brass,
          undefined,
          false,
        );
        for (const y of [0.928, 1.38])
          s.box(
            [x + side * 0.124, y, 3.664],
            [0.043, 0.048, 0.165],
            bronze,
            undefined,
            false,
          );
      }
      s.box([x, 2.096, 3.688], [1.642, 0.168, 0.155], brass, undefined, false);
      s.box([x, 2.208, 3.714], [1.705, 0.049, 0.184], trim, undefined, false);
    }
    for (let j = -3; j <= 3; j++) {
      const x = j * 1.044;
      if (j === 0 || Math.abs(j) === 2) continue;
      s.cylinder([x, 2.974, 3.848], 0.578, 5.43, stone);
      for (const y of [0.34, 5.52]) {
        s.cylinder([x, y, 3.848], 0.771, 0.161, trim);
        s.box(
          [x, y + (y < 1 ? -0.17 : 0.157), 3.848],
          [0.789, 0.158, 0.786],
          trim,
        );
      }
      for (const a of [-0.166, 0, 0.166])
        s.stroke(
          [x + a, 0.54, 4.141 - a * a * 2],
          [x + a, 5.36, 4.141 - a * a * 2],
        );
    }
    s.decal(title, [0, 6.082, 3.672], 5.579, 0.441);
    for (let j = -12; j <= 12; j++)
      s.box(
        [j * 0.287, 6.48, 3.861],
        [0.145, 0.188, 0.226],
        stone,
        undefined,
        false,
      );
  }
  s.orient(0);
  for (const [y, w] of [
    [5.797, 8.498],
    [6.603, 8.16],
    [6.831, 8.42],
    [7.076, 7.743],
  ])
    s.box([0, y, 0], [w, 0.173, w], trim);
  // Set back the glass roof behind the parapet.
  s.box([0, 7.407, 0], [6.18, 0.659, 6.18], stone);
  s.box([0, 7.784, 0], [6.462, 0.105, 6.462], trim);
  for (const sign of [-1, 1]) {
    s.box([0, 8.23, sign * 1.245], [4.971, 0.114, 2.69], "#799292", [
      sign * 0.354,
      0,
      0,
    ]);
    for (let j = -3; j <= 3; j++)
      s.box([j * 0.748, 8.292, sign * 1.245], [0.085, 0.092, 2.69], "#456460", [
        sign * 0.354,
        0,
        0,
      ]);
  }
}

function upperWindows() {
  return paint(608, 713, (c) => {
    const rand = random(84);
    c.fillStyle = "#7ba4a2";
    c.fillRect(0, 0, 608, 713);
    for (let y = 0; y < 713; y += 19) {
      for (let x = -(y % 2) * 19; x < 608; x += 38) {
        c.fillStyle = rand() > 0.42 ? "#24435429" : "#b7c9a926";
        c.fillRect(x, y, 37, 18);
      }
    }
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 5; j++) {
        const x = 31 + j * 115,
          y = 13 + 116 * i;
        c.fillStyle = "#41636c";
        c.fillRect(x + 9, y + 5, 89, 106);
        c.fillStyle = "#fee3b0";
        c.fillRect(x - 4, y - 3, 96, 101);
        c.fillStyle = pen;
        c.fillRect(x, y, 88, 96);
        const warm = rand() > 0.62;
        const room = c.createLinearGradient(x, y, x, y + 94);
        room.addColorStop(0, warm ? "#ac5a42" : "#232439");
        room.addColorStop(0.7, warm ? "#ffc670" : "#436077");
        room.addColorStop(1, warm ? "#6d3e40" : "#303c51");
        c.fillStyle = room;
        c.fillRect(x + 4, y + 4, 80, 87);
        c.fillStyle = "#392e3e";
        c.fillRect(x + 14, y + 73, 47, 19);
        c.fillRect(x + 56, y + 56, 2, 29);
        c.fillStyle = warm ? "#fff1aa" : "#6b7a83";
        c.fillRect(x + 49, y + 51, 16, 12);
        pane(c, x + 4, y + 4, 80, 87, warm ? 0.16 : 0.48);
        c.fillStyle = rand() > 0.45 ? "#b25549" : "#e1ac86";
        for (let m = 0; m < 2; m++) {
          c.save();
          c.translate(x + 4 + m * 80, y + 4);
          c.scale(m ? -1 : 1, 1);
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(21 + rand() * 12, 0);
          c.lineTo(9, 61);
          c.lineTo(18, 87);
          c.lineTo(0, 87);
          c.fill();
          c.restore();
        }
        c.fillStyle = "#2e203555";
        c.fillRect(x, y, 88, 14);
        c.fillStyle = pen;
        c.fillRect(x + 41, y, 5, 96);
        c.fillRect(x, y + 30, 88, 4);
        c.fillStyle = "#f8d9a8";
        c.fillRect(x - 6, y + 96, 100, 7);
      }
    }
  });
}
function reception() {
  return paint(700, 340, (c) => {
    const wall = c.createLinearGradient(0, 0, 0, 340);
    wall.addColorStop(0, "#2f2730");
    wall.addColorStop(0.35, "#e8924d");
    wall.addColorStop(0.71, "#62443c");
    wall.addColorStop(1, "#252132");
    c.fillStyle = wall;
    c.fillRect(0, 0, 700, 340);
    for (let j = 0; j < 70; j++) {
      c.fillStyle = "#6c3c329a";
      c.fillRect(j * 10, 127, 3, 96);
    }
    c.fillStyle = bronze;
    c.fillRect(174, 112, 352, 79);
    c.fillStyle = "#ffdf8c";
    c.font = "italic bold 42px Georgia";
    c.textAlign = "center";
    c.fillText("June", 350, 165);
    c.fillStyle = "#433039";
    c.fillRect(0, 190, 700, 74);
    c.fillStyle = "#f5c281";
    c.fillRect(0, 191, 700, 7);
    c.fillStyle = "#a97c60";
    c.fillRect(0, 205, 700, 5);
    for (let j = 0; j < 7; j++) {
      const x = 50 + j * 100;
      for (let i = 0; i < 3; i++) {
        c.fillStyle = bronze;
        c.fillRect(x + 15 * i - 15, 0, 1, 74 + i * 8);
        c.fillStyle = light;
        c.beginPath();
        c.arc(x + 15 * i - 15, 72 + i * 8, 6, 0, 2 * Math.PI);
        c.fill();
      }
      pane(c, x - 47, 15, 94, 294, 0.42);
      c.fillStyle = "#172c37";
      c.fillRect(x - 50, 0, 5, 340);
      c.fillRect(x - 48, 105, 96, 6);
      c.fillStyle = "#d59d55";
      c.fillRect(x - 47, 105, 94, 2);
      c.fillStyle = "#273e40";
      c.fillRect(x - 48, 301, 96, 39);
    }
  });
}

export function hotel(s: Sketch, reflection: Reflection) {
  const blue = "#397674",
    teal = "#70a197",
    port = "#a44344",
    fascia = "#fac475";
  const hall = glaze(reception(), reflection);
  const upper = glaze(upperWindows(), reflection),
    sign = print("HOTEL   JUNE", port, paper, 480, 78);
  s.box([0, 5.503, 0], [7.17, 12.06, 7.17], teal);
  for (let k = 0; k < 4; k++) {
    s.orient(k * turn);
    s.decal(upper, [0, 7.47, 3.604], 7.146, 8.11);
    s.box([0, 1.59, 3.613], [7.19, 3.987, 0.096], blue);
    s.decal(hall, [0, 1.126, 3.678], 6.256, 3.108);
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * 0.893;
      s.box([x, 1.23, 3.729], [0.061, 2.889, 0.142], blue, undefined, false);
      s.box([x, 1.23, 3.807], [0.026, 2.889, 0.029], brass, undefined, false);
      if (j > 1 && j < 6) {
        s.box(
          [x + (j % 2 ? -0.082 : 0.082), 1.048, 3.764],
          [0.056, 0.49, 0.113],
          brass,
          undefined,
          false,
        );
      }
    }
    for (let row = 0; row < 6; row++) {
      const y = 11.525 - ((row * 116 + 110) * 8.11) / 713;
      for (let col = 0; col < 5; col++) {
        const x = ((col - 2) * 115 * 7.146) / 608;
        s.box(
          [x, y, 3.682],
          [1.217, 0.063, 0.179],
          "#efd09a",
          undefined,
          false,
        );
        s.box(
          [x, y + 1.127, 3.663],
          [1.173, 0.053, 0.142],
          teal,
          undefined,
          false,
        );
        if ((row + col) % 3 === 0) {
          s.box(
            [x, y + 0.278, 3.789],
            [1.016, 0.039, 0.044],
            pen,
            undefined,
            false,
          );
          for (let u = -4; u <= 4; u++)
            s.box(
              [x + u * 0.122, y + 0.145, 3.783],
              [0.023, 0.282, 0.026],
              pen,
              undefined,
              false,
            );
        }
      }
    }
    for (let i = 0; i < 5; i++)
      s.box(
        [(i - 2) * 0.647, 2.446, 4.272],
        [0.091, 0.041, 0.937],
        "#ffda8d",
        undefined,
        false,
      );
    for (const sign of [-1, 1]) {
      s.box([sign * 3.386, 5.793, 3.684], [0.183, 11.723, 0.188], blue);
      s.overhang([sign * 1.864, 1.46, 3.841], [0.332, 3.707, 0.449]);
      s.cylinder([sign * 1.864, 1.46, 3.807], 0.303, 3.689, brass);
      s.box([sign * 1.864, 1.775, 3.965], [0.194, 0.467, 0.168], light);
      if (k === 1 || k === 2) continue;
      s.box(
        [sign * 2.432, 4.213, 4.634],
        [0.054, 2.757, 0.054],
        brass,
        [-0.834, 0, 0],
      );
      s.panel(
        [
          [sign * 2.432, 5.133, 5.66],
          [sign * 2.432, 4.19, 4.61],
          [sign * 2.432, 2.91, 4.61],
          [sign * 2.432, 3.885, 5.66],
        ],
        port,
      );
      s.panel(
        [
          [sign * 2.432, 4.657, 5.684],
          [sign * 2.432, 4.012, 5.318],
          [sign * 2.432, 3.853, 5.214],
          [sign * 2.432, 4.433, 5.684],
        ],
        fascia,
      );
    }
    s.overhang([0, 2.811, 4.309], [3.7, 0.786, 1.568]);
    s.box([0, 2.81, 4.296], [3.56, 0.62, 1.389], port);
    s.decal(sign, [0, 2.81, 4.999], 3.511, 0.593);
    for (const h of [2.493, 3.133])
      s.box([0, h, 4.288], [3.651, 0.078, 1.51], fascia);
  }
  s.orient(0);
  for (const h of [3.537, 11.646, 11.854])
    s.box([0, h, 0], [7.72, 0.16, 7.72], fascia);
  for (const [h, w] of [
    [12.48, 6.24],
    [13.46, 4.51],
    [14.48, 2.77],
  ]) {
    s.box([0, h, 0], [w, 1.06, w], blue);
    s.box([0, h + 0.38, 0], [w + 0.172, 0.082, w + 0.172], fascia);
  }
  s.cylinder([0, 15.97, 0], 0.137, 2.19, brass);
  s.cylinder([0, 17.119, 0], 0.28, 0.255, light);
}
