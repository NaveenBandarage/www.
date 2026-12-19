import {
  BufferGeometry,
  Float32BufferAttribute,
  type MeshBasicMaterial,
} from "three";
import { R } from "./navigation";
import { glaze, pane, type Reflection } from "./glass";
import { Sketch, type Point, pen, paper, paint } from "./ink";

// A flat contact patch at the bottom of each ten-sided tire. The body
// sits on a tangent plane while the street drops away below both axles.
const tireWidth = 0.724;
const chrome = "#b0bcbb",
  gold = "#f9b833",
  sun = "#ffce4c",
  shade = "#dd8a2b",
  glass = "#394c5e";
type Row = [
  height: number,
  halfWidth: number,
  back: number,
  front: number,
  bevel: number,
];

// Loft a cab from horizontal octagons. Each row sets its own corner chamfer
// so the hood and trunk can turn inward independently of the cabin.
function body(s: Sketch, rows: Row[], paint: string[]) {
  let last: Point[] = [];
  for (const [i, [y, w, z0, z1, b]] of rows.entries()) {
    const ring: Point[] = [
      [-w + b, y, z0],
      [w - b, y, z0],
      [w, y, z0 + b],
      [w, y, z1 - b],
      [w - b, y, z1],
      [-w + b, y, z1],
      [-w, y, z1 - b],
      [-w, y, z0 + b],
    ];
    if (i > 0) {
      for (let k = 0; k < 8; k++) {
        const next = (k + 1) % 8;
        s.panel(
          [last[k], last[next], ring[next], ring[k]],
          paint[i - 1],
          false,
        );
        if (k === 3 || k === 4 || k === 7) s.stroke(last[k], ring[k]);
      }
    }
    if (i === 0 || i === rows.length - 1 || i === 2) s.stroke(...ring, ring[0]);
    last = ring;
  }
  s.panel(last, sun);
}

// One shared piece of glazing per car. The individual panes share a texture,
// but their normals reflect different parts of the buildings and sky.
export function cabWindows(reflection: Reflection) {
  const glass = glaze(
    paint(512, 288, (c) => {
      for (let row = 0; row < 3; row++)
        for (let side = 0; side < 2; side++) {
          c.save();
          c.translate(side * 256, row * 96);
          const tint = c.createLinearGradient(0, 0, 0, 96);
          tint.addColorStop(0, "#243144");
          tint.addColorStop(0.62, "#4c6673");
          tint.addColorStop(1, "#172537");
          c.fillStyle = tint;
          c.fillRect(0, 0, 256, 96);
          c.fillStyle = "#253345";
          const seats = row === 0 ? [55, 193] : [side ? 158 : 112];
          for (const x of seats) {
            c.beginPath();
            c.roundRect(x - 21, 32, 42, 37, 8);
            c.fill();
            c.beginPath();
            c.roundRect(x - 35, 64, 70, 45, 14);
            c.fill();
            c.fillStyle = "#172737";
            c.fillRect(x - 13, 61, 27, 4);
          }
          c.fillStyle = "#1b2736";
          c.fillRect(0, 84, 256, 12);
          if (row === 0 && side === 0) {
            c.lineWidth = 5;
            c.strokeStyle = "#172838";
            c.beginPath();
            c.arc(189, 88, 27, 0, Math.PI * 2);
            c.stroke();
            c.fillStyle = pen;
            c.fillRect(0, 0, 256, 12);
          }
          if (row === 0 && side === 1) {
            for (let y = 7; y < 91; y += 10) {
              c.fillStyle = "#d9985d78";
              c.fillRect(0, y, 256, 1.5);
            }
            c.fillStyle = "#dd5148";
            c.fillRect(103, 79, 50, 6);
          }
          if (row > 0 && !side) {
            c.fillStyle = "#151e32";
            c.fillRect(82, 0, 5, 96);
          }
          pane(c, 0, 0, 256, 96, row === 0 ? 0.48 : 0.42);
          if (!row && !side) {
            c.fillStyle = "#a7bb9b";
            c.fillRect(15, 70, 20, 13);
            c.fillStyle = "#f9c162";
            c.fillRect(36, 70, 19, 13);
          }
          c.restore();
        }
    }),
    reflection,
  );
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = [];
  function quad(row: number, col: number, corners: Point[], reverse = false) {
    const a = positions.length / 3;
    positions.push(...corners.flat());
    const x = col * 0.5 + 0.005,
      y = 1 - (row + 1) / 3 + 0.01,
      u = x + 0.49,
      v = y + 1 / 3 - 0.02;
    uv.push(x, y, u, y, u, v, x, v);
    if (reverse) indices.push(a + 2, a + 1, a, a + 3, a + 2, a);
    else indices.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  quad(0, 0, [
    front(-0.677, 0.915),
    front(0.677, 0.915),
    front(0.58, 1.353),
    front(-0.58, 1.353),
  ]);
  quad(0, 1, [
    [0.601, 0.944, -1.526],
    [-0.601, 0.944, -1.526],
    [-0.536, 1.329, -1.184],
    [0.536, 1.329, -1.184],
  ]);
  for (const k of [-1, 1]) {
    const side = (z: number, y: number): Point => [
      k * (0.827 - (y - 0.854) * 0.231),
      y,
      z,
    ];
    const row = k === 1 ? 1 : 2;
    quad(
      row,
      0,
      [
        side(-1.38, 0.932),
        side(-0.351, 0.932),
        side(-0.351, 1.333),
        side(-1.017, 1.333),
      ],
      k === 1,
    );
    quad(
      row,
      1,
      [
        side(-0.266, 0.932),
        side(0.919, 0.932),
        side(0.389, 1.333),
        side(-0.266, 1.333),
      ],
      k === 1,
    );
  }
  const surface = new BufferGeometry();
  surface.setAttribute("position", new Float32BufferAttribute(positions, 3));
  surface.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  return { surface, glass };
}

function front(x: number, y: number): Point {
  return [x, y, 1.205 - (y - 0.848) * 1.266];
}

export function cab(
  s: Sketch,
  sign: MeshBasicMaterial,
  windows?: ReturnType<typeof cabWindows>,
) {
  body(
    s,
    [
      [0.245, 0.801, -1.974, 1.958, 0.133],
      [0.389, 0.87, -2.044, 2.046, 0.098],
      [0.706, 0.875, -2.037, 2.044, 0.098],
      [0.79, 0.855, -2, 2.027, 0.109],
      [0.842, 0.801, -1.963, 1.943, 0.142],
      [0.881, 0.771, -1.604, 1.192, 0.12],
    ],
    [shade, gold, gold, sun, sun],
  );
  body(
    s,
    [
      [0.848, 0.803, -1.584, 1.183, 0.104],
      [0.981, 0.786, -1.471, 1.012, 0.094],
      [1.398, 0.69, -1.097, 0.486, 0.087],
      [1.455, 0.664, -1.01, 0.41, 0.15],
    ],
    [gold, gold, sun],
  );
  // The rubber surround sits just behind the sloping glass.
  const gasket = (x: number, y: number): Point => [
    x,
    y,
    1.199 - (y - 0.848) * 1.266,
  ];
  s.panel(
    [
      gasket(-0.705, 0.894),
      gasket(0.705, 0.894),
      gasket(0.595, 1.372),
      gasket(-0.595, 1.372),
    ],
    glass,
  );
  if (windows)
    s.decal(windows.glass, [0, 0, 0], 1, 1, undefined, windows.surface);
  const glint = (x: number, y: number): Point => [x, y, front(x, y)[2] + 0.008];
  for (const x of [-0.48, 0.046])
    s.stroke(glint(x, 0.908), glint(x + 0.11, 0.959), glint(x + 0.54, 0.976));
  s.box([0, 1.339, 0.601], [0.254, 0.082, 0.03], pen, [-0.42, 0, 0]);
  s.box([0, 1.466, -0.233], [0.837, 0.074, 0.32], pen);
  s.box([0, 1.585, -0.224], [0.792, 0.267, 0.285], paper);
  s.decal(sign, [0, 1.586, -0.079], 0.763, 0.24);
  s.decal(sign, [0, 1.586, -0.37], 0.763, 0.24, [0, Math.PI, 0]);
  for (const k of [-1, 1]) {
    const glassPanel = (z: number, y: number): Point => [
      k * (0.821 - (y - 0.854) * 0.231),
      y,
      z,
    ];
    s.panel(
      [
        glassPanel(-1.422, 0.916),
        glassPanel(-0.338, 0.916),
        glassPanel(-0.338, 1.348),
        glassPanel(-1.023, 1.348),
      ],
      glass,
    );
    s.panel(
      [
        glassPanel(-0.279, 0.916),
        glassPanel(0.958, 0.916),
        glassPanel(0.397, 1.348),
        glassPanel(-0.279, 1.348),
      ],
      glass,
    );
    s.box(
      [k * 0.832, 0.901, -0.228],
      [0.019, 0.023, 2.328],
      chrome,
      undefined,
      false,
    );
    const sx = k * 0.881;
    s.stroke(
      [sx, 0.299, -0.329],
      [sx, 0.763, -0.313],
      glassPanel(-0.319, 0.912),
    );
    s.stroke([sx, 0.322, 0.874], [sx, 0.758, 0.978], glassPanel(1.016, 0.908));
    s.stroke([sx, 0.365, -0.737], [sx, 0.581, -0.763], [sx, 0.811, -1.014]);
    for (const z of [-0.788, -0.109])
      s.box([sx, 0.755, z], [0.04, 0.043, 0.226], pen);
    s.box([k * 0.827, 0.947, 0.796], [0.197, 0.043, 0.08], pen);
    s.box([k * 0.935, 0.982, 0.802], [0.181, 0.116, 0.137], sun);
    s.box([sx, 0.553, -0.008], [0.022, 0.112, 1.979], pen);
    for (let j = 0; j < 17; j++)
      s.box(
        [k * 0.897, 0.553 + (j % 2 ? 0.028 : -0.028), -0.898 + 0.11 * j],
        [0.013, 0.053, 0.106],
        paper,
        undefined,
        false,
      );
    // Wheel wells, rubber sidewalls, inset hubs and bolts.
    for (const z of [-1.346, 1.302]) {
      const axle =
        Math.sqrt(R * R - z * z - 0.809 ** 2) -
        R +
        tireWidth * 0.5 * Math.cos(Math.PI / 10) -
        0.009;
      const hub = (x: number, r: number, d: number, c: string) =>
        s.cylinder([k * x, axle, z], r, d, c, [0, 0, Math.PI / 2]);
      // Only the upper half of the arch is part of the fender.
      const arch: Point[] = [];
      for (let j = 0; j <= 6; j++) {
        const a = (j * Math.PI) / 6;
        arch.push([
          k * 0.89,
          axle + 0.408 * Math.sin(a),
          z + 0.408 * Math.cos(a),
        ]);
      }
      s.panel(arch, "#292a39");
      hub(0.809, tireWidth, 0.242, "#30303c");
      // A small dark contact shadow makes the wheel read on bright crosswalks.
      const contact: Point[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const x = k * 0.81 + Math.cos(a) * 0.184;
        const v = z + Math.sin(a) * 0.236;
        contact.push([x, Math.sqrt((R + 0.008) ** 2 - x * x - v * v) - R, v]);
      }
      s.panel(contact, "#363b4a", false);
      hub(0.928, 0.496, 0.033, "#484854");
      hub(0.948, 0.401, 0.028, chrome);
      hub(0.968, 0.168, 0.032, "#596270");
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        s.box(
          [k * 0.965, axle + 0.138 * Math.sin(a), z + 0.138 * Math.cos(a)],
          [0.014, 0.038, 0.048],
          pen,
          [-a, 0, 0],
          false,
        );
      }
    }
    s.box([0, 0.324, k * 2.03], [1.618, 0.117, 0.105], "#414855");
    s.box([0, 0.383, k * 2.044], [1.619, 0.038, 0.085], chrome);
    s.box([0, 0.359, k * 2.113], [0.398, 0.163, 0.023], "#ffd452");
    for (let j = -3; j <= 3; j++)
      s.box(
        [j * 0.043, 0.354, k * 2.13],
        [0.026, 0.072, 0.013],
        pen,
        undefined,
        false,
      );
    s.stroke(
      [k * 0.581, 0.855, 1.863],
      [k * 0.502, 0.873, 1.356],
      [k * 0.521, 0.882, 1.189],
    );
    s.box([k * 0.629, 0.635, 2.05], [0.339, 0.208, 0.052], pen);
    s.box([k * 0.613, 0.64, 2.08], [0.272, 0.165, 0.023], "#fff4bf");
    s.box([k * 0.783, 0.632, 2.082], [0.048, 0.162, 0.021], "#f28629");
    s.box([k * 0.633, 0.656, -2.045], [0.337, 0.218, 0.047], "#b64444");
    s.box([k * 0.549, 0.672, -2.076], [0.16, 0.097, 0.025], paper);
  }
  s.panel(
    [
      [-0.619, 0.925, -1.536],
      [0.619, 0.925, -1.536],
      [0.554, 1.348, -1.16],
      [-0.554, 1.348, -1.16],
    ],
    glass,
  );
  s.box([0, 0.62, 2.049], [0.854, 0.284, 0.053], pen);
  for (let i = 0; i < 4; i++)
    s.box(
      [0, 0.52 + i * 0.066, 2.081],
      [0.782, 0.019, 0.012],
      chrome,
      undefined,
      false,
    );
  s.cylinder([0, 0.69, 2.099], 0.106, 0.029, chrome, [Math.PI * 0.5, 0, 0]);
}
