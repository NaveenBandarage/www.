import { glaze, pane, type Reflection } from "./glass";
import { archway, masonry } from "./masonry";
import { MeshBasicMaterial } from "three";
import { type Point, Brush, paint, paper, pen, random, Sketch } from "./ink";

const rust = "#b44339",
  mustard = "#f8b84e",
  blue = "#475e82",
  sage = "#397668";

// Street murals are drawn on the closed rolling gates next to the apartments.
function mural(c: Brush, variant: number) {
  const path = (color: string, d: string, weight = 4) => {
    const p = new Path2D(d);
    c.fillStyle = color;
    c.fill(p);
    if (weight) {
      c.strokeStyle = pen;
      c.lineWidth = weight;
      c.stroke(p);
    }
  };
  const round = (x: number, y: number, r: number, fill: string) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const colors = [rust, blue, sage, "#d5836b"];
  c.fillStyle = colors[variant];
  c.fillRect(0, 0, 280, 182);
  round(139, 89, 78, [mustard, "#f0bdb2", "#abdccb", "#f4de90"][variant]);
  for (const offset of [0, 232]) {
    c.fillStyle = paper;
    c.fill(
      new Path2D(
        `M${offset + 22} 17 l5 19 13 3 -14 5 -4 16 -4 -16 -11 -5 12 -4Z`,
      ),
    );
  }
  if (variant === 0) {
    // A bodega cat guarding the last slice.
    path(
      paper,
      "M55 117 Q37 92 49 62 L39 21 L91 45 Q120 36 154 46 L196 19 L190 68 Q206 100 181 123 Q147 150 92 138Z",
    );
    path(rust, "M44 29 L75 46 L52 60Z", 0);
    path(pen, "M158 45 L192 24 L187 71 L171 60Z", 0);
    for (const x of [76, 141]) {
      path(pen, `M${x} 70 q19 -7 32 5 q-11 18 -31 1Z`, 2);
      round(x + 15, 73, 3.5, paper);
    }
    path(pen, "M113 83 Q122 79 131 83 L122 91Z", 2);
    c.stroke(
      new Path2D(
        "M101 94 Q112 103 122 89 Q134 103 142 95 M62 87 L13 78 M60 96 L14 97 M176 84 L218 74 M177 92 L224 96",
      ),
    );
    path(mustard, "M124 111 L236 105 Q226 132 194 161Z");
    path(
      "#de8a50",
      "M233 98 Q252 99 236 126 Q200 182 189 162 Q185 157 202 147 Q220 130 233 98Z",
      3,
    );
    round(202, 119, 10, rust);
    round(170, 118, 7, rust);
    path(
      paper,
      "M52 182 Q53 137 85 123 C121 100 130 152 105 159 L105 182 M168 182 L170 162 C165 139 202 135 209 163 L217 182",
    );
  } else if (variant === 1) {
    // Night train over the river.
    for (let j = 0; j < 14; j++) {
      const x = j * 20,
        h = 34 + Math.sin(72 * j) * 24;
      c.fillStyle = pen;
      c.fillRect(x, 182 - h, 24, h);
      c.fillStyle = mustard;
      for (let k = 8; k < h; k += 12) c.fillRect(x + 3, 182 - h + k, 6, 4);
    }
    path(pen, "M0 125 Q130 94 280 45 L280 77 Q143 111 0 141Z", 0);
    c.save();
    c.translate(44, 61);
    c.rotate(-0.246);
    for (let j = 0; j < 3; j++) {
      const x = 76 * j - 16;
      path(paper, `M${x} 6 h54 q12 2 12 14 v31 h-66Z`, 3);
      c.fillStyle = pen;
      c.fillRect(x + 2, 37, 62, 4);
      for (let k = 0; k < 3; k++) c.fillRect(x + 7 + 18 * k, 15, 12, 16);
    }
    c.restore();
  } else if (variant === 2) {
    path(
      paper,
      "M46 149 Q64 103 93 93 Q100 57 138 44 Q160 32 193 60 L231 65 L198 76 Q216 137 167 147 Q134 159 96 137 L35 168Z",
    );
    path(blue, "M21 155 Q57 101 119 94 Q164 90 135 124 Q113 144 62 149Z");
    path(
      pen,
      "M154 47 Q171 13 132 17 Q102 12 97 32 L92 60 Q104 73 159 46 L201 42 Q214 27 154 47Z",
    );
    path(mustard, "M192 58 L238 65 L196 79Z");
    round(171, 68, 8, pen);
    round(173, 65, 2.5, paper);
    c.stroke(
      new Path2D("M120 151 L118 168 L129 168 M155 151 L153 168 L169 168"),
    );
  } else {
    path(
      sage,
      "M140 53 Q129 12 75 12 Q82 51 140 53 M142 56 Q159 11 211 26 Q177 64 142 56Z",
    );
    path(
      rust,
      "M140 52 C226 16 232 118 184 157 Q166 171 139 160 Q109 172 90 156 C23 84 83 18 140 52Z",
    );
    path(paper, "M89 90 Q79 67 104 62 Q86 79 98 94Z", 0);
    for (const x of [116, 162]) round(x, 103, 6, pen);
    c.stroke(new Path2D("M124 120 Q138 133 154 120"));
  }
  for (let i = 0; i < 182; i += 8) {
    c.fillStyle = "#28223345";
    c.fillRect(0, i, 280, 1.2);
    c.fillStyle = "#fffceb26";
    c.fillRect(0, i + 1.1, 280, 1);
  }
}
function apartment(variant: number, residential: boolean) {
  return paint(768, 384, (c) => {
    c.scale(1.5, 1.5);
    const r = random(926 + variant);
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
    masonry(
      c,
      512,
      256,
      ["#9b503e", "#b87762", "#ba845f", "#aa6344"][variant],
      variant + 3,
    );
    const shade = c.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, "#28152b77");
    shade.addColorStop(0.21, "#47293300");
    shade.addColorStop(0.75, "#35283f00");
    shade.addColorStop(1, "#251e3688");
    c.fillStyle = shade;
    c.fillRect(0, 0, 512, 256);
    rect(0, 0, 512, 17, "#4726324e");
    rect(0, 246, 512, 10, pen);
    if (!residential) {
      rect(15, 43, 306, 213, pen);
      c.save();
      c.translate(28, 62);
      mural(c, variant);
      c.restore();
      rect(12, 36, 315, 19, pen);
      rect(14, 38, 311, 12, "#898686");
      rect(15, 40, 309, 2, "#c2bab4");
    } else {
      rect(0, 208, 330, 48, "#714737");
      for (const x of [32, 193]) {
        rect(x, 40, 116, 154, pen);
        rect(x + 7, 48, 102, 135, "#29384d");
        rect(x + 16, 90, 52, 89, "#3f5361");
        rect(x + 15, 113, 78, 69, "#34394c");
        rect(x + 24, 84, 73, 4, "#b17b54");
        rect(x + 78, 65, 2, 65, "#223545");
        pane(c, x + 7, 48, 102, 135, 0.48);
        rect(x - 7, 31, 130, 13, pen);
        rect(x - 5, 33, 126, 8, paper);
        rect(x - 10, 185, 136, 16, pen);
        rect(x - 8, 188, 132, 10, "#dbc6a2");
        rect(
          x + 7,
          48,
          102,
          29 + Math.floor(39 * r()),
          variant % 2 ? "#edb26c" : "#e2cfac",
        );
        rect(x + 56, 45, 6, 137, pen);
        rect(x + 6, 109, 106, 7, pen);
        for (let i = 0; i < 9; i++) rect(x + 8 + 12 * i, 117, 4, 67, pen);
        rect(x, 120, 116, 6, pen);
        if (variant === 1 && x === 193) {
          // A red tabby watching the sidewalk on the sill.
          c.fillStyle = "#de8251";
          c.strokeStyle = pen;
          c.lineWidth = 2.8;
          const cat = new Path2D(
            "M225 183 Q222 168 231 162 Q224 155 226 135 L238 142 Q246 140 254 142 L264 134 Q269 157 260 162 Q271 173 270 183Z",
          );
          c.fill(cat);
          c.stroke(cat);
          c.stroke(
            new Path2D(
              "M237 151h2 M253 151h2 M244 156l2 1 2 -1 M246 143v4 M252 144l-1 2 M240 144l1 2",
            ),
          );
          rect(234, 179, 10, 5, paper);
          rect(252, 179, 10, 5, paper);
          continue;
        }
        if (r() < 0.31) continue;
        rect(x + 12, 158, 94, 27, pen);
        rect(x + 15, 161, 88, 21, "#bd6342");
        for (let j = 0; j < 23; j++) {
          const u = x + 15 + r() * 87,
            y = 157 - r() * 22;
          c.fillStyle = j % 2 ? "#508560" : "#387655";
          c.beginPath();
          c.ellipse(u, y, 7, 13, r() - 0.5, 0, Math.PI * 2);
          c.fill();
          if (r() < 0.46) {
            c.fillStyle = r() < 0.7 ? "#f98571" : paper;
            c.beginPath();
            c.arc(u, y - 8, 5, 0, 2 * Math.PI);
            c.fill();
          }
        }
      }
      for (let i = 0; i < 3; i++) {
        const x = 10 + 105 * i;
        rect(x, 219, 86, 32, pen);
        for (let j = 0; j < 8; j++) rect(x + 6 + 10 * j, 221, 3, 31, "#826861");
      }
    }
    // Recessed lobby, transom, apartment buzzers and a few handbills.
    rect(350, 25, 140, 231, "#63363b66");
    const arched = variant === 0 || variant === 3;
    if (arched) {
      // Fanlight, paired doors and fluted stone pilasters.
      for (const [radius, fill] of [
        [65, paper],
        [59, pen],
        [48, "#f7ad62"],
      ] as const) {
        c.fillStyle = fill;
        c.beginPath();
        c.arc(417, 84, radius, Math.PI, 2 * Math.PI);
        c.fill();
      }
      c.lineWidth = 4;
      c.strokeStyle = pen;
      for (let j = 1; j < 6; j++) {
        const angle = (j * Math.PI) / 6;
        c.beginPath();
        c.moveTo(417, 84);
        c.lineTo(417 + Math.cos(angle) * 50, 84 - Math.sin(angle) * 50);
        c.stroke();
      }
      rect(352, 82, 130, 174, paper);
      for (const x of [352, 468]) {
        rect(x + 4, 86, 4, 158, "#be9a7c");
        for (const y of [81, 233]) rect(x - 3, y, 20, 8, "#dbc6a2");
      }
      rect(365, 82, 103, 174, pen);
      for (const x of [369, 418]) {
        rect(x, 87, 45, 169, variant === 0 ? "#963d3b" : "#283d59");
        rect(x + 4, 94, 37, 101, pen);
        rect(x + 8, 97, 29, 93, "#456779");
        rect(x + 8, 97, 29, 24, "#bb7748");
        pane(c, x + 8, 97, 29, 93, 0.45);
        rect(x + 20, 95, 4, 94, pen);
        for (const y of [123, 161]) rect(x + 7, y, 31, 4, pen);
        rect(x + 4, 202, 37, 40, pen);
        rect(x + 7, 205, 31, 35, variant === 0 ? "#752b36" : "#283d59");
        rect(x === 369 ? 37 + x : x + 2, 160, 6, 26, mustard);
      }
      rect(394, 60, 46, 22, pen);
    } else {
      rect(365, 30, 106, 226, pen);
      rect(374, 38, 87, 34, "#fbe0a4");
      rect(372, 80, 90, 181, variant % 2 ? "#745042" : "#38766d");
      rect(380, 89, 74, 92, pen);
      rect(384, 93, 66, 84, "#324255");
      rect(384, 93, 66, 33, "#966e52");
      pane(c, 384, 93, 66, 84, 0.5);
      for (let i = 393; i < 451; i += 15) rect(i, 91, 4, 87, pen);
      rect(379, 126, 73, 3, pen);
      rect(381, 198, 70, 45, pen);
      rect(385, 202, 62, 37, variant % 2 ? "#684235" : "#2b5c58");
      rect(398, 211, 36, 6, mustard);
      rect(446, 168, 5, 26, "#e8c279");
    }
    rect(338, 125, 20, 45, pen);
    rect(340, 128, 16, 38, "#9e9282");
    for (let j = 0; j < 5; j++) rect(342, 133 + j * 6, 7, 3, paper);
    if (!arched) {
      rect(355, 22, 129, 9, pen);
      rect(356, 21, 126, 7, paper);
    }
    c.fillStyle = arched ? paper : pen;
    c.font = arched ? "bold 18px Georgia" : "bold 24px Georgia";
    c.textAlign = "center";
    c.fillText(String(146 + variant * 15), 418, arched ? 77 : 64);
    for (const [x, y] of [
      [323, 91],
      [475, 122],
      [317, 168],
    ]) {
      c.save();
      c.translate(x, y);
      c.rotate(r() * 0.33 - 0.17);
      rect(0, 0, 29, 40, r() < 0.5 ? paper : "#e8b1a0");
      rect(3, 4, 24, 6, pen);
      rect(4, 12, 17, 13, blue);
      for (let i = 0; i < 3; i++) rect(3, 27 + 3 * i, 19 + r() * 6, 1.5, pen);
      c.restore();
    }
  });
}

// Small, irregular folds keep the silhouettes readable against windows.
// The clothes share the apartment mesh, including the linework and pegs.
function washDay(s: Sketch, seed: number) {
  const r = random(seed + 728);
  const sag = (x: number) => 5.34 + 0.054 * x * x;
  const rope: Point[] = [];
  for (const x of [-2.96, 2.96]) {
    s.box([x, sag(x), 3.94], [0.064, 0.066, 0.701], pen);
    s.stroke([x, sag(x), 4.24], [x, sag(x) - 0.45, 3.6]);
  }
  for (let i = -8; i <= 8; i++) {
    const x = (2.96 * i) / 8;
    rope.push([x, sag(x), 4.24]);
  }
  s.stroke(...rope);
  const colors = [paper, "#de6148", "#75b6c3", "#37577b", "#ffd368"];
  const items = [-2.36, -1.25, -0.41, 0.54, 1.49, 2.39];
  for (const [i, x] of items.entries()) {
    const color = colors[(seed + i * 3) % colors.length];
    const lean = r() * 0.12 - 0.06;
    const breeze = 0.07 + r() * 0.14;
    const point = (u: number, v: number, w = 0): Point => [
      x + u + lean * v,
      sag(x + u) - v,
      4.24 + breeze * v + w,
    ];
    const cloth = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      fill: string,
      z = 0,
      ink = true,
    ) =>
      s.panel(
        [
          point(x0, y0, z),
          point(x1, y0, z),
          point(x1, y1, z),
          point(x0, y1, z),
        ],
        fill,
        ink,
      );
    const sock = i === 2 || i === 4;
    const shirt = i === 0 || i === 3;
    const width = sock ? 0.184 : shirt ? 0.346 : 0.377;
    for (const sign of [-1, 1]) {
      s.box(
        point(width * sign * 0.81, 0.018, 0.012),
        [0.041, 0.119, 0.049],
        "#e5bc84",
        [0.05, 0, lean],
      );
      if (sock) {
        const u = 0.135 * sign;
        cloth(u - 0.077, 0, u + 0.077, 0.32, color);
        cloth(u - 0.074, 0.302, u + 0.143, 0.417, color, 0.007);
        cloth(u - 0.077, 0.066, u + 0.077, 0.103, paper, 0.009, false);
      }
      if (shirt) {
        s.panel(
          [
            point(sign * 0.336, 0),
            point(sign * 0.58, 0.105),
            point(sign * 0.506, 0.357),
            point(sign * 0.328, 0.264),
          ],
          color,
        );
      }
    }
    if (sock) continue;
    const h = shirt ? 0.809 : 0.935;
    cloth(-width, 0, width, h, color);
    const trim = color === paper ? blue : paper;
    if (shirt) {
      s.panel(
        [
          point(-0.148, 0, 0.008),
          point(0, 0.121, 0.008),
          point(0.148, 0, 0.008),
        ],
        trim,
      );
      for (let j = 0; j < 2; j++)
        cloth(
          -width,
          0.26 + j * 0.091,
          width,
          0.303 + j * 0.091,
          trim,
          0.015,
          false,
        );
    } else {
      cloth(-width, h - 0.145, width, h - 0.067, trim, 0.01, false);
      cloth(-width, h - 0.204, width, h - 0.175, trim, 0.01, false);
    }
    s.panel(
      [
        point(-width + 0.008, h - 0.013, 0.007),
        point(-0.179, h - 0.013, 0.007),
        point(-0.238, 0.393, 0.007),
      ],
      "#333455",
      false,
    );
  }
}

export function backWalls(reflection: Reflection) {
  const walls = new Map<number, MeshBasicMaterial>();
  return (s: Sketch, i: number, residential: boolean, laundry: boolean) => {
    if (laundry) washDay(s, i);
    const variant = (i % 4) + (residential ? 4 : 0);
    if (!walls.has(variant)) {
      const exterior = glaze(apartment(i % 4, residential), reflection);
      walls.set(variant, exterior);
    }
    s.decal(walls.get(variant)!, [0, 1.66, 3.632], 7.18, 3.78);
    s.box([0, 3.681, 3.632], [7.183, 0.28, 0.079], "#775546", undefined, false);
    s.box([0, 3.54, 3.684], [7.19, 0.153, 0.24], "#eed4a7");
    if (!residential) {
      s.box([-1.19, 2.89, 3.736], [4.4, 0.176, 0.25], "#66707a");
      for (const x of [-3.29, 0.872]) {
        s.box(
          [x, 1.233, 3.679],
          [0.101, 3.024, 0.123],
          "#313845",
          undefined,
          false,
        );
        s.box(
          [x, 1.23, 3.749],
          [0.037, 2.994, 0.053],
          "#75777e",
          undefined,
          false,
        );
      }
      for (const x of [-2.86, 0.515])
        s.box([x, 0.204, 3.69], [0.225, 0.081, 0.105], pen, undefined, false);
    } else {
      for (const x of [-2.328, -0.07]) {
        s.box([x, 3.019, 3.704], [1.862, 0.155, 0.224], "#e2c7a1");
        s.box([x, 0.697, 3.709], [1.879, 0.144, 0.222], "#ddc295");
        for (const side of [-1, 1]) {
          s.box(
            [x + side * 0.815, 1.853, 3.677],
            [0.062, 2.203, 0.087],
            "#754a45",
            undefined,
            false,
          );
          s.box(
            [x + side * 0.637, 0.583, 3.701],
            [0.116, 0.191, 0.148],
            "#906951",
            undefined,
            false,
          );
        }
        for (let j = -4; j <= 4; j++)
          s.box(
            [x + j * 0.168, 1.325, 3.754],
            [0.022, 1.096, 0.024],
            pen,
            undefined,
            false,
          );
        s.box([x, 1.803, 3.756], [1.625, 0.051, 0.039], pen, undefined, false);
      }
    }
    const arch = i % 4 === 0 || i % 4 === 3;
    if (!arch) s.box([2.27, 3.15, 3.78], [1.91, 0.146, 0.48], "#eccead");
    s.box([2.27, -0.275, 3.788], [1.86, 0.57, 0.39], "#949692");
    s.box([2.27, -0.368, 4.076], [1.95, 0.45, 0.22], "#827e7a");
    if (arch) {
      archway(s, 2.265, 2.336, 3.63, 0.764, 0.153, 0.13, "#e7cda0", "#875145");
      for (const x of [1.45, 3.073]) {
        s.box(
          [x, 1.207, 3.696],
          [0.147, 2.23, 0.124],
          "#e7cda0",
          undefined,
          false,
        );
        s.box(
          [x, 2.324, 3.717],
          [0.218, 0.12, 0.181],
          "#ffedca",
          undefined,
          false,
        );
      }
      for (const x of [2.163, 2.334])
        s.box(
          [x, 0.987, 3.703],
          [0.056, 0.358, 0.092],
          mustard,
          undefined,
          false,
        );
      for (const x of [1.21, 3.31]) {
        s.box([x, 1.97, 3.739], [0.18, 0.281, 0.211], "#ffeba7");
        s.box([x, 2.139, 3.739], [0.258, 0.074, 0.271], pen);
        s.box([x, 1.814, 3.739], [0.226, 0.052, 0.248], pen);
      }
    } else {
      for (const x of [1.584, 2.941])
        s.box(
          [x, 1.439, 3.683],
          [0.085, 2.954, 0.149],
          "#3a3942",
          undefined,
          false,
        );
      s.box(
        [2.7, 0.845, 3.71],
        [0.049, 0.367, 0.084],
        mustard,
        undefined,
        false,
      );
      for (const x of [1.89, 2.6])
        s.box([x, 2.735, 3.654], [0.044, 0.525, 0.043], pen);
      s.box([2.27, 3.018, 3.731], [0.44, 0.205, 0.26], "#f8d589");
      s.box([2.27, 3.118, 3.731], [0.53, 0.052, 0.34], pen);
    }
    for (const x of [-3.35, 3.42]) {
      s.cylinder([x, 1.7, 3.689], 0.106, 3.73, "#686879");
      for (const y of [0.54, 2.5]) s.cylinder([x, y, 3.689], 0.13, 0.066, pen);
    }
  };
}
