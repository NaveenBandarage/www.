import type { MeshBasicMaterial } from "three";
import { glaze, pane, type Reflection } from "./glass";
import { paint, pen, random, type Brush, type Sketch } from "./ink";

const marble = "#dec7a4",
  bronze = "#8b6049",
  gold = "#ecc275",
  glass = "#294b63",
  nickel = "#9ab3b9";
const lobbyTop = 3.14;

function ashlar(c: Brush, w: number, h: number, course: number, base: string) {
  const rand = random(5214);
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < h / course; j++) {
    const v = j * course;
    for (let k = -1; k * course * 2 < w; k++) {
      const u = k * course * 2 + (j % 2) * course;
      c.fillStyle = rand() < 0.5 ? "#723f3115" : "#ffe3aa24";
      c.fillRect(u, v, course * 2, course);
      c.fillStyle = "#4c394143";
      c.fillRect(u, v, 1, course);
      c.fillStyle = "#503c463d";
      c.fillRect(u, v, course * 2, 1);
      c.fillStyle = "#ffefb756";
      c.fillRect(u, v + 1, course * 2, 0.8);
      for (let k = 0; k < 9; k++) {
        c.fillStyle = k % 2 ? "#651a0d18" : "#fffbcb35";
        c.fillRect(
          u + rand() * course * 2,
          v + rand() * course,
          rand() * 5,
          rand() * 2,
        );
      }
    }
  }
}

// A recessed bank of paired sashes on the stone building. On the newer
// offices, a glass curtain wall continues across the whole floor plate.
function offices(spire: boolean, bays: number, floors: number) {
  const rand = random(687 + floors * 17 + bays);
  const spacing = spire ? 56 : 61;
  const w = bays * spacing,
    h = 100 * floors;
  return paint(w, h, (c) => {
    const rect = (x: number, y: number, b: number, d: number, tone: string) => {
      c.fillStyle = tone;
      c.fillRect(x, y, b, d);
    };
    if (spire) ashlar(c, w, h, 24, marble);
    else rect(0, 0, w, h, "#254555");
    for (let j = 0; j < floors; j++) {
      for (let b = 0; b < bays; b++) {
        c.save();
        c.translate(b * spacing, j * 100);
        const warm = rand() < 0.172;
        const inset = spire ? 7 : 1;
        const width = spacing - inset * 2;
        const dark = spire ? "#28334a" : "#24445b";
        if (spire) {
          rect(1, 0, spacing - 12, 100, "#6e483c50");
          rect(4, 0, spacing - 10, 100, "#694e48");
          rect(5, 0, spacing - 10, 100, "#524454");
          rect(6, 72, spacing - 12, 19, "#7a6152");
          for (let k = 0; k < 5; k++) {
            rect(9 + k * 8, 73, 5, 15, "#433644");
            rect(9 + k * 8, 73, 1, 15, "#d69f61");
          }
          rect(5, 92, spacing - 10, 2, "#caa576");
        } else {
          rect(0, 79, spacing, 20, "#256070");
          rect(0, 77, spacing, 2, "#b8cdd1");
          rect(0, 81, spacing, 13, "#537e88");
          rect(0, 94, spacing, 3, "#203747");
          rect(0, 96, spacing, 2, "#97b8c0");
        }
        const y = spire ? 1 : 3,
          height = spire ? 68 : 72;
        rect(inset - 1, y - 1, width + 2, height + 2, pen);
        const window = c.createLinearGradient(0, y, 0, y + height);
        const tone = rand();
        window.addColorStop(0, warm ? "#734830" : dark);
        window.addColorStop(
          0.36,
          warm ? "#fad489" : tone < 0.37 ? "#3f5a6e" : "#477488",
        );
        window.addColorStop(1, warm ? "#a6654e" : dark);
        c.fillStyle = window;
        c.fillRect(inset, y, width, height);
        // Desks, interior columns, reflections in the drop ceiling and shades.
        rect(inset + 1, y + 6, width - 4, 2, warm ? "#fffcca" : "#bad3df65");
        if (rand() > 0.38) {
          rect(inset + width * 0.65, y, 2.5, height, dark + "9c");
          rect(inset + width * 0.37, y + 6, 2, height, dark + "62");
        }
        for (let k = 0; k < 4; k++) {
          const height = rand() * 14 + 2;
          rect(
            inset + (width * k) / 4,
            69 - height,
            width * 0.248,
            height,
            "#182e42c2",
          );
        }
        if (rand() < 0.4) {
          const end = rand() * 46 + 10;
          rect(inset, y, width, end, warm ? "#daa368" : "#71929d");
          for (let k = 3; k < end; k += 4)
            rect(inset, y + k, width, 1, "#26344d93");
        }
        pane(c, inset, y, width, height, warm ? 0.16 : spire ? 0.43 : 0.77);
        if (spire) {
          rect(spacing / 2 - 1.25, 1, 2.5, 69, "#393943");
          rect(spacing / 2 - 1, 2, 0.8, 68, "#cdb395");
          rect(inset, 34, width, 2.3, "#323547");
          rect(inset, 35, width, 0.72, "#cac2a9");
          rect(inset, 1, width, 7, "#14172c5e");
        } else {
          rect(0, 0, 2, 100, "#25404e");
          rect(1, 0, 1, 100, "#bad7d1");
          rect(inset, 1, width, 3, "#1f304247");
        }
        c.restore();
      }
    }
    const soot = c.createLinearGradient(0, 0, 0, h);
    soot.addColorStop(0, "#2722404a");
    soot.addColorStop(0.093, "#42374c00");
    soot.addColorStop(0.61, "#42406000");
    soot.addColorStop(1, "#2a213247");
    c.fillStyle = soot;
    c.fillRect(0, 0, w, h);
  });
}

// An Art Deco lobby for the street-facing towers. The fan light, etched
// doors and radiator grilles share one painted sheet behind the canopy.
function lobby() {
  return paint(768, 400, (c) => {
    const stone = "#d7bf9d";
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
    ashlar(c, 768, 400, 43, stone);
    rect(0, 0, 768, 15, pen);

    rect(0, 351, 768, 49, pen);
    rect(208, 22, 352, 378, pen);
    for (const sign of [-1, 1]) {
      c.save();
      c.translate(384, 0);
      c.scale(sign, 1);
      for (const x of [106, 191]) {
        rect(x, 23, 19, 334, gold);
        rect(x + 3, 23, 4, 334, "#fff4be");
        rect(x + 14, 25, 3, 334, "#8e6247");
      }
      rect(0, 135, 103, 265, gold);
      rect(8, 145, 86, 191, glass);
      rect(12, 148, 78, 169, pen);
      rect(17, 153, 68, 159, glass);
      rect(17, 153, 68, 47, "#d78d51");
      rect(17, 156, 68, 25, "#fac57a");
      rect(17, 264, 68, 17, "#a17853");
      rect(17, 267, 68, 3, "#edbf77");
      rect(17, 281, 68, 32, "#5a5456");
      for (const x of [30, 58, 80]) rect(x, 181, 2, 83, "#d2b278");
      pane(c, 17, 153, 68, 159, 0.42);
      rect(17, 199, 68, 7, pen);
      rect(12, 341, 80, 31, "#876447");
      rect(18, 226, 11, 58, pen);
      rect(21, 228, 5, 52, gold);
      for (const x of [135, 263, 311]) {
        const w = x === 135 ? 44 : 39;
        rect(x, 60, w, 273, pen);
        rect(x + 5, 68, w - 10, 78, gold);
        rect(x + 4, 154, w - 8, 169, glass);
        pane(c, x + 4, 154, w - 8, 169, 0.43);
        for (let k = 0; k < 3; k++) rect(x + 7 + 10 * k, 65, 3, 265, pen);
        for (let k = 0; k < 7; k++) rect(x, 76 + 37 * k, w, 2, pen);
      }
      for (let i = 0; i < 8; i++) {
        c.strokeStyle = gold;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(0, 109);
        c.lineTo(13 * i, 33);
        c.stroke();
      }
      rect(224, 153, 22, 78, pen);
      rect(227, 158, 16, 68, "#ffe7a3");
      c.restore();
    }
    const shade = c.createLinearGradient(0, 86, 0, 243);
    shade.addColorStop(0, "#211d2e8a");
    shade.addColorStop(1, "#30264200");
    c.fillStyle = shade;
    c.fillRect(151, 86, 459, 158);
    c.fillStyle = "#ffe5a1";
    c.font = "700 19px Georgia,serif";
    c.textAlign = "center";
    c.fillText("F I F T H", 384, 88);
  });
}

function entranceHall() {
  return paint(672, 400, (c) => {
    const rect = (x: number, y: number, w: number, h: number, tone: string) => {
      c.fillStyle = tone;
      c.fillRect(x, y, w, h);
    };
    rect(0, 0, 672, 400, "#183445");
    // A warm ribbed ceiling reflected in the outer glass.
    const wash = c.createLinearGradient(0, 0, 0, 338);
    wash.addColorStop(0, "#252d35");
    wash.addColorStop(0.33, "#c1814e");
    wash.addColorStop(0.35, "#674d43");
    wash.addColorStop(0.74, "#99664d");
    wash.addColorStop(1, "#23334b");
    c.fillStyle = wash;
    c.fillRect(0, 0, 672, 349);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(336, 0);
      c.scale(side, 1);
      for (let j = 0; j < 15; j++) {
        c.strokeStyle = "#4d3434";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(j * 33, 10);
        c.lineTo(j * 18, 116);
        c.stroke();
        rect(j * 24, 118, 4, 149, "#583f36");
      }
      for (let j = 0; j < 3; j++) {
        rect(j * 139 + 9, 54, 94, 6, "#fff6bc");
        rect(j * 77 + 7, 97, 53, 4, "#fffcc0");
      }
      rect(121, 112, 38, 182, "#e2c9ab");
      rect(140, 112, 19, 182, "#aa8c77");
      rect(0, 247, 126, 61, pen);
      rect(0, 241, 130, 11, gold);
      rect(0, 267, 124, 3, nickel);
      rect(192, 167, 88, 61, "#293042");
      rect(196, 171, 80, 53, "#c9c1a3");
      rect(197, 172, 36, 50, "#1c6b75");
      rect(233, 187, 31, 34, "#d57662");
      for (let j = 0; j < 11; j++) {
        c.fillStyle = j % 2 ? "#28524b" : "#476049";
        c.beginPath();
        c.ellipse(
          278 + Math.sin(j * 6) * 23,
          259 - j * 4,
          6,
          11 + j,
          Math.sin(j) * 1.3,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      rect(259, 264, 41, 42, "#bdb2a6");
      rect(0, 303, 336, 50, "#525660");
      for (let j = 0; j < 3; j++) rect(0, 312 + j * 14, 336, 2, "#2e3248");
      pane(c, 0, 15, 336, 321, 0.63);
      for (const x of [0, 117, 174, 264, 324]) {
        rect(x, 0, 8, 349, "#253e49");
        rect(x, 0, 2, 349, nickel);
      }
      rect(0, 104, 336, 11, "#263e4b");
      rect(0, 112, 336, 2, nickel);
      rect(0, 335, 336, 18, pen);
      for (let j = 0; j < 12; j++) rect(9 + j * 27, 219, 13, 6, "#cbe1da94");
      c.restore();
    }
    rect(190, 9, 292, 84, "#263442");
    c.fillStyle = "#fff0c5";
    c.textAlign = "center";
    c.font = "bold 36px Georgia,serif";
    c.fillText("P A R K", 336, 63);
  });
}

function portico(s: Sketch, w: number, deco: boolean, mat: MeshBasicMaterial) {
  const z = w / 2;
  const metal = deco ? gold : nickel;
  s.decal(mat, [0, 1.35, z + 0.04], w - 0.012, 3.576);
  for (const side of [-1, 1]) {
    for (const x of [
      deco ? 0.941 : 1.085,
      deco ? 1.663 : 2.338,
      w * 0.5 - 0.085,
    ]) {
      s.box(
        [side * x, 1.479, z + 0.101],
        [0.112, 3.367, 0.171],
        deco ? marble : "#354e5b",
      );
      s.box(
        [side * x, 1.464, z + 0.193],
        [0.031, 3.38, 0.02],
        metal,
        undefined,
        false,
      );
      s.box(
        [side * x, 0.004, z + 0.116],
        [0.175, 0.454, 0.191],
        pen,
        undefined,
        false,
      );
    }
    // Grilles, push bars and hanging lights beneath the canopy.
    const x = side * (deco ? 1.862 : 1.692);
    s.box([x, 1.729, z + 0.105], [0.115, 0.583, 0.143], "#ffe5a4");
    for (const y of [1.415, 2.035])
      s.box([x, y, z + 0.106], [0.184, 0.068, 0.204], pen);
    s.box(
      [0.167 * side, 1.02, z + 0.126],
      [0.034, 0.622, 0.052],
      metal,
      undefined,
      false,
    );
    for (const y of [0.741, 1.308])
      s.box(
        [0.167 * side, y, z + 0.082],
        [0.046, 0.038, 0.086],
        bronze,
        undefined,
        false,
      );
    const stay = deco ? 1.093 : 1.887;
    s.box(
      [side * stay, 2.658, z + 0.711],
      [0.028, 1.553, 0.028],
      pen,
      [-0.983, 0, 0],
      false,
    );
  }
  const width = deco ? 2.872 : 4.629;
  s.overhang([0, 2.215, z + 0.75], [width + 0.12, 0.39, 1.538]);
  s.box(
    [0, 2.203, z + 0.749],
    [width, 0.156, 1.434],
    deco ? "#315052" : "#304757",
  );
  s.box([0, 2.303, z + 0.761], [width + 0.074, 0.042, 1.461], metal);
  s.box(
    [0, 2.13, z + 0.759],
    [width + 0.028, 0.038, 1.437],
    metal,
    undefined,
    false,
  );
  s.box(
    [0, 2.092, z + 0.718],
    [width - 0.173, 0.045, 1.25],
    "#754a3c",
    undefined,
    false,
  );
  for (let j = -2; j <= 2; j++) {
    const x = j * width * 0.168;
    s.box(
      [x, 2.066, z + 0.739],
      [0.075, 0.029, 0.82],
      "#ffebac",
      undefined,
      false,
    );
  }
  if (deco) {
    for (let j = -6; j <= 6; j++)
      s.box(
        [j * 0.211, 2.205, z + 1.47],
        [0.055, 0.066, 0.039],
        "#ffe1a3",
        undefined,
        false,
      );
  } else {
    s.box(
      [0, 2.213, z + 1.474],
      [width - 0.235, 0.031, 0.025],
      "#fff8cf",
      undefined,
      false,
    );
  }
}

interface Tier {
  width: number;
  rise: number;
  bays: number;
  floors: number;
}

// A stepped limestone silhouette on Fifth, lighter metal mullions on Park.
const fifth: Tier[] = [
  { width: 6.4, rise: 3.01, bays: 7, floors: 2 },
  { width: 5.62, rise: 4.28, bays: 7, floors: 3 },
  { width: 4.61, rise: 5.87, bays: 5, floors: 4 },
  { width: 3.62, rise: 2.62, bays: 5, floors: 2 },
  { width: 2.32, rise: 1.63, bays: 3, floors: 1 },
];
const park: Tier[] = [
  { width: 6, rise: 6.59, bays: 7, floors: 4 },
  { width: 5.526, rise: 3.287, bays: 6, floors: 2 },
];

function relief(s: Sketch, tier: Tier, y: number, spire: boolean) {
  const { width: w, rise: h, bays, floors } = tier;
  const z = w * 0.5;
  for (let i = 0; i <= bays; i++) {
    const edge = i === bays || i === 0;
    const x = w * (i / bays - 0.5);
    if (spire) {
      const accent = i === 1 || i === bays - 1;
      const d = accent ? 0.234 : 0.131;
      const width = (w / bays) * (edge ? 0.184 : accent ? 0.246 : 0.173);
      s.box(
        [x, y + h * 0.5, z + d * 0.39],
        [width, h, d],
        marble,
        undefined,
        false,
      );
      s.box(
        [x, y + h * 0.5, z + d * 0.91],
        [width * 0.396, h, 0.026],
        "#f6deaf",
        undefined,
        false,
      );
      if (accent || edge) {
        s.box(
          [x, y + h - 0.149, z + 0.119],
          [width + 0.077, 0.401, 0.212],
          "#dec49b",
          undefined,
          false,
        );
        s.box(
          [x, y + h - 0.28, z + 0.221],
          [width + 0.089, 0.06, 0.05],
          bronze,
          undefined,
          false,
        );
      }
    } else {
      s.box(
        [x, y + h * 0.5, z + 0.041],
        [edge ? 0.097 : 0.049, h, edge ? 0.135 : 0.111],
        edge ? "#435769" : "#84a3a9",
        undefined,
        false,
      );
      if (!edge)
        s.box(
          [x, y + h * 0.5, z + 0.1],
          [0.026, h, 0.019],
          "#c4dada",
          undefined,
          false,
        );
    }
  }
  if (!spire)
    for (let j = 1; j <= floors; j++) {
      s.box(
        [0, y + h * (1 - j / floors) + (h / floors) * 0.21, z + 0.084],
        [w, 0.041, 0.174],
        "#bacbca",
        undefined,
        false,
      );
    }
}

function crown(s: Sketch, y: number, spire: boolean) {
  if (spire) {
    s.box([0, y + 0.221, 0], [1.973, 0.457, 1.973], "#ad8462");
    s.cylinder([0, y + 0.622, 0], 1.706, 0.806, "#a08b78");
    s.cylinder([0, y + 1.139, 0], 1.319, 1.184, "#596371");
    for (let i = 0; i < 12; i++) {
      s.orient((i * Math.PI) / 6);
      s.box(
        [0, y + 1.137, 0.653],
        [0.124, 1.25, 0.141],
        marble,
        undefined,
        false,
      );
    }
    s.orient(0);
    s.cylinder([0, y + 1.753, 0], 1.555, 0.119, marble);
    s.cylinder([0, y + 2.049, 0], 1.319, 0.686, "#b99265", undefined, true);
    s.cylinder([0, y + 2.657, 0], 0.372, 1.398, "#637486");
    for (let j = 0; j < 5; j++)
      s.cylinder([0, y + 2.385 + j * 0.204, 0], 0.511, 0.055, "#f4d493");
    s.cylinder([0, y + 3.976, 0], 0.123, 1.653, pen);
    s.cylinder([0, y + 4.817, 0], 0.174, 0.214, "#ff6543");
    return 2.3;
  }
  // A setback ventilated mechanical floor and screened maintenance path.
  s.box([0, y + 0.587, 0], [4.225, 1.191, 4.225], "#465765");
  for (let n = 0; n < 4; n++) {
    s.orient((n * Math.PI) / 2);
    for (let j = 0; j < 8; j++)
      s.box(
        [0, y + 0.135 + j * 0.124, 2.151],
        [4.283, 0.039, 0.119],
        nickel,
        undefined,
        false,
      );
    for (const x of [-2.107, 0, 2.107])
      s.box(
        [x, y + 0.589, 2.16],
        [0.053, 1.19, 0.151],
        "#54717b",
        undefined,
        false,
      );
    s.box([0, y + 0.308, 2.702], [5.453, 0.053, 0.075], pen, undefined, false);
    for (let x = -2.672; x < 2.7; x += 0.891)
      s.box(
        [x, y + 0.161, 2.689],
        [0.034, 0.321, 0.046],
        pen,
        undefined,
        false,
      );
  }
  s.orient(0);
  s.box([0, y + 1.206, 0], [4.435, 0.127, 4.435], nickel);
  for (const x of [-1.142, 1.142]) {
    s.cylinder([x, y + 1.361, 0.546], 1.409, 0.241, "#767e83");
    s.cylinder([x, y + 1.477, 0.546], 1.181, 0.029, pen);
    for (let j = 0; j < 3; j++)
      s.box(
        [x, y + 1.497, 0.546],
        [1.185, 0.024, 0.098],
        nickel,
        [0, (j * Math.PI) / 3, 0],
        false,
      );
  }
  return 1.286;
}

export function towerBuilder(reflection: Reflection) {
  const fronts = [
    glaze(entranceHall(), reflection),
    glaze(lobby(), reflection),
  ];
  const walls = new Map<Tier, MeshBasicMaterial>();
  const sides = [
    glaze(offices(false, 7, 2), reflection),
    glaze(offices(true, 7, 2), reflection),
  ];
  return (s: Sketch, spire: boolean, street = true) => {
    const tiers = spire ? fifth : park;
    const index = Number(spire);
    const width = tiers[0].width;
    const stone = spire ? marble : nickel;
    s.box(
      [0, 1.338, 0],
      [width, lobbyTop + 0.464, width],
      spire ? marble : glass,
    );
    s.box([0, -0.233, 0], [width + 0.052, 0.546, width + 0.052], pen);
    for (let side = 0; side < 4; side++) {
      s.orient((side * Math.PI) / 2);
      if (street && !side) portico(s, width, spire, fronts[index]);
      else {
        s.decal(sides[index], [0, 1.56, width / 2 + 0.016], width, 3.17);
        for (let j = 0; j <= 7; j++)
          s.box(
            [(j / 7 - 0.5) * width, 1.507, width * 0.5 + 0.053],
            [spire ? 0.154 : 0.086, 3.245, 0.137],
            stone,
            undefined,
            false,
          );
        s.box(
          [0, 0.052, width * 0.5 + 0.084],
          [width, 0.238, 0.171],
          pen,
          undefined,
          false,
        );
      }
    }
    s.orient(0);
    s.box([0, lobbyTop, 0], [width + 0.371, 0.174, width + 0.371], stone);
    s.box(
      [0, lobbyTop - 0.133, 0],
      [width + 0.283, 0.087, width + 0.283],
      spire ? bronze : pen,
      undefined,
      false,
    );
    let y = lobbyTop + 0.076;
    for (const tier of tiers) {
      const { width: w, rise: h, bays, floors } = tier;
      if (!walls.has(tier))
        walls.set(tier, glaze(offices(spire, bays, floors), reflection));
      s.box(
        [0, y + h / 2, 0],
        [w, h, w],
        spire ? marble : glass,
        undefined,
        false,
      );
      for (let side = 0; side < 4; side++) {
        s.orient((side * Math.PI) / 2);
        s.decal(walls.get(tier)!, [0, y + h * 0.5, w * 0.5 + 0.012], w, h);
        relief(s, tier, y, spire);
      }
      s.orient(0);
      y += h;
      s.box(
        [0, y - 0.072, 0],
        [w + 0.309, 0.097, w + 0.309],
        spire ? bronze : pen,
        undefined,
        false,
      );
      s.box([0, y + 0.009, 0], [w + 0.346, 0.098, w + 0.346], stone);
      s.box(
        [0, y + 0.087, 0],
        [w + 0.141, 0.066, w + 0.141],
        spire ? "#988371" : "#4e5967",
        undefined,
        false,
      );
      y += 0.109;
    }
    return y + crown(s, y, spire);
  };
}
