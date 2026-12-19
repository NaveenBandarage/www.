import { type Brush, paint, sheet, paper, random } from "./ink";

type Surface = "street" | "park" | "boardwalk";
type Pt = [number, number];
const charcoal = "#4d5d63";
const white = "#f7f1dc";

// Distances in this texture are in world metres. Rotate the same hand-drawn
// corner around an intersection so the stripes align with the four exits.
export function pavement(
  crossing: boolean,
  surface: Surface,
  half: number,
  length: number,
  transition = false,
) {
  const park = surface === "park",
    wood = surface === "boardwalk";
  const seed = (crossing ? 32 : 47) + (park ? 91 : wood ? 42 : 0);
  const rand = random(seed);
  const width = surface === "street" ? 1024 : 768;
  const scale = width / (half * 2);
  const low = crossing ? -half : 0,
    high = crossing ? half : length;
  const curb = 3.65;
  return paint(width, Math.round(length * scale), (c) => {
    c.scale(scale, scale);
    c.translate(half, -low);
    function rect(x: number, y: number, w: number, h: number, fill: string) {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    }
    function stroke(pts: Pt[], color: string, w: number, fill?: string) {
      c.beginPath();
      for (const [x, y] of pts) c.lineTo(x, y);
      if (fill) {
        c.closePath();
        c.fillStyle = fill;
        c.fill();
      }
      if (w) {
        c.strokeStyle = color;
        c.lineWidth = w;
        c.stroke();
      }
    }
    function disk(x: number, y: number, r: number, fill: string) {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    // Uneven brush edges and flaked paint break the perfectly straight UVs.
    function stripe(x: number, y: number, w: number, h: number, fill: string) {
      const pts: Pt[] = [];
      for (let i = 0; i <= 8; i++)
        pts.push([x + rand() * 0.018, y + (h * i) / 8]);
      for (let i = 8; i >= 0; i--)
        pts.push([x + w - rand() * 0.018, y + (h * i) / 8]);
      stroke(pts, "", 0, fill);
      for (let i = 0; i < w * h * 36; i++) {
        const a = x + rand() * w,
          b = y + rand() * h;
        rect(a, b, 0.008 + rand() * 0.045, 0.006 + rand() * 0.023, "#65808270");
      }
      if (w > 0.3) {
        for (let j = 0; j < 3; j++) {
          const a = j === 1 ? x : x + w,
            b = y + h * rand(),
            dir = j === 1 ? 1 : -1;
          stroke(
            [
              [a, b],
              [a + 0.07 * dir, b + 0.033],
              [a + 0.035 * dir, b + 0.055],
              [a, b + 0.12],
            ],
            "",
            0,
            "#789193",
          );
        }
      }
    }
    function studdedRamp() {
      rect(curb + 0.07, curb + 0.15, 0.74, 1.62, "#bc754f");
      rect(curb + 0.12, curb + 0.18, 0.66, 1.54, "#d79354");
      for (let j = 0; j < 12; j++)
        for (let k = 0; k < 5; k++) {
          const u = curb + 0.18 + 0.13 * k,
            v = curb + 0.25 + 0.127 * j;
          disk(u, v, 0.031, "#885b46");
          disk(u - 0.008, v - 0.011, 0.024, "#f7bd66");
        }
    }
    function sidewalk() {
      const start = crossing ? curb : 0;
      const size = high - start;
      rect(curb, start, half - curb, size, "#d2d6c4");
      for (let y = start; y < high; y += 1.36) {
        for (const x of [curb + 0.15, curb + 1.44]) {
          if (rand() > 0.62)
            rect(x, y, 1.28, 1.35, rand() > 0.4 ? "#d8dbc9" : "#c6cdbc");
          stroke(
            [
              [x, y],
              [x + 0.55, y + 0.009],
              [x + 1.29, y],
            ],
            "#707978",
            0.014,
          );
          if (rand() > 0.67)
            stroke(
              [
                [x + 0.5, y],
                [x + 0.45, y + 0.09],
                [x + 0.62, y + 0.18],
                [x + 0.65, y + 0.34],
              ],
              "#747b73",
              0.014,
            );
        }
      }
      // Gutter with a rolled lip, block joints and a thin reflected edge.
      rect(curb - 0.22, start, 0.25, size, "#435f6936");
      rect(curb - 0.043, start, 0.24, size, "#535e64");
      rect(curb - 0.018, start, 0.18, size, "#a8b4aa");
      rect(curb + 0.043, start, 0.113, size, paper);
      rect(curb + 0.159, start, 0.02, size, charcoal);
      rect(curb + 1.44, start, 0.012, size, "#818985");
      for (let y = start + 0.21; y < high; y += 0.98 + rand() * 0.17) {
        stroke(
          [
            [curb - 0.025, y + 0.027],
            [curb + 0.148, y],
          ],
          charcoal,
          0.016,
        );
      }
      if (crossing) {
        rect(-curb - 0.18, curb, 0.2, half - curb, charcoal);
        rect(-curb - 0.15, curb, 0.13, half - curb, paper);
        studdedRamp();
        stripe(-curb, 3.895, curb * 2, 0.07, white);
        for (let i = -3.34; i < 3.5; i += 0.69)
          stripe(i, 4.12, 0.421, 1.63 + rand() * 0.052, white);
        stripe(-curb, 5.98, curb * 2, 0.098, white);
      } else {
        stripe(3.33, 0, 0.086, length, white);
        stripe(0.055, 0, 0.083, length, "#ffce74");
        for (let i = 0; i < length; i += 3.7)
          stripe(1.75, i, 0.102, 1.43, white);
        rect(3.06, 3.09, 0.5, 0.78, "#394c55");
        rect(3.074, 3.11, 0.46, 0.73, "#6f8082");
        for (let k = 0; k < 7; k++)
          rect(3.095, 3.15 + 0.1 * k, 0.414, 0.062, "#37444c");
        // Road crew paint, a drain number and an old asphalt repair.
        stroke(
          [
            [2.19, 7.45],
            [2.41, 7.51],
            [2.54, 7.43],
            [2.49, 6.97],
          ],
          "#ffc367",
          0.032,
        );
        stroke(
          [
            [2.27, 7],
            [2.49, 6.97],
            [2.63, 7.1],
          ],
          "#ffc367",
          0.032,
        );
      }
    }
    if (wood) {
      rect(-half, low, 2 * half, length, "#996e55");
      for (let row = 0; row < Math.ceil(length / 0.27); row++) {
        const y = low + row * 0.27;
        for (let x = -half - (row % 3) * 1.35; x < half; x += 4.28) {
          const tint = ["#cc996c", "#c18e68", "#c8956b", "#d4a778", "#d3a378"][
            Math.floor(rand() * 5)
          ];
          rect(x + 0.008, y + 0.01, 4.26, 0.25, tint);
          rect(x + 0.01, y + 0.014, 4.25, 0.013, "#f8ce98");
          for (let j = 0; j < 6; j++) {
            const xx = x + rand() * 3.35,
              yy = y + 0.04 + rand() * 0.165;
            stroke(
              [
                [xx, yy],
                [xx + 0.21, yy + 0.009],
                [xx + rand() * 0.67 + 0.21, yy - 0.01],
              ],
              "#82574359",
              0.011,
            );
          }
          for (const u of [x + 0.08, x + 4.2])
            for (const v of [y + 0.075, y + 0.195])
              disk(u, v, 0.018, "#755443");
          if (rand() > 0.58) {
            const a = x + 0.37 + rand() * 3;
            stroke(
              [
                [a, y + 0.137],
                [a + 0.16, y + 0.085],
                [a + 0.35, y + 0.141],
                [a + 0.12, y + 0.18],
              ],
              "#965f4c",
              0.013,
              tint,
            );
          }
        }
      }
      for (const x of [-3.43, 3.43]) {
        rect(x, low, 0.16, length, "#815b51");
        rect(x + 0.024, low, 0.1, length, "#c99465");
        for (let y = low + 0.35; y < high; y += 0.81)
          disk(x + 0.08, y, 0.023, "#5b5149");
      }
    } else if (park) {
      rect(-half, low, 2 * half, length, grass);
      function path() {
        c.save();
        c.beginPath();
        for (const side of [-1, 1]) {
          for (let i = 0; i <= 40; i++) {
            const y = low + ((side === 1 ? i : 40 - i) * length) / 40;
            c.lineTo(
              side *
                (3.08 +
                  rand() * 0.12 +
                  0.32 * Math.sin(y * 0.71) * Math.sin((i * Math.PI) / 40)),
              y,
            );
          }
        }
        c.closePath();
        c.lineWidth = 0.27;
        c.strokeStyle = "#7da376";
        c.stroke();
        c.lineWidth = 0.123;
        c.strokeStyle = "#ece0ab";
        c.stroke();
        c.fillStyle = "#d8c89d";
        c.fill();
        c.restore();
      }
      path();
      if (crossing) {
        c.save();
        c.rotate(Math.PI / 2);
        path();
        c.restore();
      }
      // Wheel ruts and broken arcs of leaves run down the edge of the path.
      for (const side of [-1, 1]) {
        for (let i = 0; i < 92; i++) {
          const y = low + 0.5 + (length - 1) * rand();
          const x = side * (2.31 + 0.125 * Math.cos(y * 1.12));
          const color = i % 3 ? "#a88d5c5f" : "#f3e0bcab";
          stroke(
            [
              [x, y],
              [x + 0.016, y + 0.178],
              [x + 0.035, y + 0.256],
            ],
            color,
            0.024,
          );
          const u = x + side * (0.11 + rand() * 0.71),
            v = y + 0.1;
          if (i % 4 === 0)
            stroke(
              [
                [u - 0.052, v],
                [u + 0.024, v - 0.029],
                [u + 0.115, v + 0.047],
                [u + 0.04, v + 0.035],
              ],
              "#b381455e",
              0.011,
              i % 8 ? "#d19d60" : "#c6b46c",
            );
        }
      }
      for (let j = 0; j < 1250; j++) {
        const x = (rand() - 0.5) * half * 2,
          y = low + length * rand();
        const edge = crossing
          ? Math.min(Math.abs(x), Math.abs(y))
          : Math.abs(x);
        if (edge > 3.46) {
          const col = rand() > 0.42 ? "#62895d" : "#daeb88";
          stroke(
            [
              [x - 0.056, y - 0.06],
              [x, y],
              [x + 0.026, y - 0.072],
            ],
            col,
            0.018,
          );
          if (rand() < 0.06) {
            disk(x, y, 0.058, rand() < 0.5 ? paper : "#f4a58e");
            disk(x, y, 0.024, "#e7a738");
          }
        } else rect(x, y, 0.024 + rand() * 0.047, 0.012, "#a58b6260");
      }
    } else {
      rect(-half, low, half * 2, length, "#758f93");
      for (let i = 0; i < 12; i++) {
        const x = (rand() - 0.5) * 6.9,
          y = low + length * rand();
        if (y > high - 1) continue;
        stroke(
          [
            [x, y],
            [x + 0.38, y - 0.02],
            [x + 0.29, y + 0.28],
            [x + 0.91, y + 0.28],
            [x + 0.91, y + 0.93],
            [x - 0.06, y + 0.92],
          ],
          "#47596487",
          0.011,
          "#637d822e",
        );
      }
      c.save();
      for (let i = 0; i < (crossing ? 4 : 2); i++) {
        sidewalk();
        if (crossing) c.rotate(Math.PI / 2);
        else c.scale(-1, 1);
      }
      c.restore();
      const x = -1.38,
        y = crossing ? -0.88 : 6.82;
      manhole(c, x, y);
      if (!crossing) {
        // A thin utility trench running across both lanes.
        stroke(
          [
            [-3.6, 9.7],
            [-1.88, 9.66],
            [-1.91, 9.41],
            [1.61, 9.54],
            [1.55, 9.87],
            [3.54, 9.86],
          ],
          "#415a62c4",
          0.023,
        );
        stroke(
          [
            [-3.6, 9.79],
            [-1.81, 9.75],
            [-1.84, 9.47],
            [1.53, 9.61],
            [1.47, 9.94],
            [3.54, 9.93],
          ],
          "#4f6570c4",
          0.019,
        );
      }
    }
    if (transition) {
      // Mark the end of the asphalt before a park path or the boardwalk.
      rect(-curb, high - 2.33, 2 * curb, 2.33, "#758f93");
      stripe(-curb, high - 2.3, curb * 2, 0.071, white);
      for (let i = -3.34; i < 3.5; i += 0.69)
        stripe(i, high - 2.09, 0.42, 1.12 + rand() * 0.06, white);
      rect(-half, high - 0.881, half * 2, 0.881, "#465961");
      for (let j = 0; j < 16; j++) {
        const x = -half + j * 0.8;
        rect(
          x + 0.01,
          high - 0.839,
          0.772,
          0.816,
          j % 3 ? "#c8c4ac" : "#d2d0b9",
        );
        rect(x + 0.01, high - 0.83, 0.772, 0.054, paper);
        rect(x + 0.01, high - 0.122, 0.772, 0.08, "#9c9c8a");
        if (j === 3 || j === 12) {
          rect(x + 0.06, high - 0.72, 0.661, 0.536, "#da9856");
          for (let r = 0; r < 4; r++)
            for (let k = 0; k < 5; k++) {
              disk(
                x + 0.12 + k * 0.13,
                high - 0.65 + r * 0.13,
                0.032,
                "#935c42",
              );
              disk(
                x + 0.113 + k * 0.13,
                high - 0.66 + r * 0.13,
                0.023,
                "#f6c465",
              );
            }
        }
      }
    }
    for (let i = 0; i < 1600; i++) {
      const x = rand() * 12.8 - half,
        y = rand() * length + low;
      rect(
        x,
        y,
        0.013 + rand() ** 7 * 0.18,
        0.01 + rand() * 0.016,
        rand() > 0.5 ? "#24384939" : "#ffeed459",
      );
      if (i % 103 === 0 && !wood && !park) {
        stroke(
          [
            [x, y],
            [x + 0.12, y + 0.04],
            [x + 0.17, y + 0.13],
            [x + 0.29, y + 0.19],
          ],
          "#404f5988",
          0.013,
        );
      }
    }
  });
}

function manhole(c: Brush, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.rotate(0.319);
  for (const [r, col] of [
    [0.531, "#526a6e"],
    [0.488, "#343f4b"],
    [0.458, "#9a9f93"],
    [0.443, "#414e58"],
    [0.406, "#798991"],
    [0.321, "#414e58"],
    [0.305, "#61717b"],
  ] as const) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  }
  for (let j = 0; j < 16; j++) {
    c.fillStyle = "#3e4c56";
    c.fillRect(-0.016, 0.345, 0.033, 0.033);
    c.rotate(Math.PI / 8);
  }
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      if (i * i + j * j > 6 || j === 0) continue;
      c.fillRect(i * 0.09 - 0.031, j * 0.09 - 0.024, 0.064, 0.054);
    }
  }
  c.font = "bold .105px Arial";
  c.textAlign = "center";
  c.fillStyle = "#313e4b";
  c.fillText("N.Y.C.", 0, 0.041);
  c.restore();
}

// A shared grass tile carries the brush marks into the spaces between streets.
export const grass = "#8db871";
export function meadow() {
  const rand = random(792);
  return sheet(1024, 1024, (c) => {
    c.fillStyle = grass;
    c.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 108; j++) {
      const x = rand() * 1024,
        y = rand() * 1024;
      const r = rand() ** 3 * 95 + 8;
      const color = rand() > 0.5 ? "#699e6b49" : "#afd57259";
      c.fillStyle = color;
      const path = new Path2D();
      for (let k = 0; k < 21; k++) {
        const a = (k * Math.PI) / 10.5;
        path.lineTo(
          x + r * Math.cos(a) * (0.8 + 0.35 * rand()),
          y + r * Math.sin(a) * (0.34 + 0.14 * rand()),
        );
      }
      path.closePath();
      for (const sx of [0, x < 512 ? 1024 : -1024])
        for (const sy of [0, y < 512 ? 1024 : -1024]) {
          c.save();
          c.translate(sx, sy);
          c.fill(path);
          c.restore();
        }
    }
    for (let i = 0; i < 1030; i++) {
      const x = rand() * 1024,
        y = rand() * 1024;
      c.strokeStyle = i % 3 ? "#629459" : "#c9dd82";
      c.lineWidth = 1.27;
      c.beginPath();
      c.moveTo(x - 4, y - 3);
      c.lineTo(x, y);
      c.lineTo(x + rand() * 5, y - 7);
      c.stroke();
      if (i % 13) continue;
      c.fillStyle = i % 2 ? "#f5ccb4" : "#f4efc9";
      c.beginPath();
      c.arc(x, y, 3.7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#c7984b";
      c.fillRect(x - 1, y - 1, 2, 2);
    }
  });
}
