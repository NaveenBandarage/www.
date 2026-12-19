import { pen, paper, type Point, type Sketch } from "./ink";

const gold = "#ffc350",
  tomato = "#df4936",
  green = "#6ba859";
const face: Point = [0, 0, Math.PI / 2];

// Projecting signs can be recognised edge-on as the player approaches a shop.
export function shopSign(s: Sketch, shop: number, x: number, color: string) {
  const y = 3.41,
    z = 4.86;
  s.overhang([x, 3.488, 4.583], [0.345, 1.863, 1.954]);
  s.box([x, y + 0.21, 3.7], [0.22, 1.54, 0.173], pen);
  s.box([x, y + 0.94, 4.46], [0.094, 0.092, 1.85], pen);
  s.stroke([x, y + 0.96, 4.61], [x, y + 1.45, 3.62]);
  for (const side of [-1, 1])
    s.box([x, y + 0.7, z + side * 0.197], [0.04, 0.47, 0.044], pen);
  const disk = (
    a: number,
    b: number,
    radius: number,
    ink: string,
    depth = 0.12,
    offset = 0,
  ) => {
    s.cylinder([x + offset, y + b, z + a], radius * 2, depth, ink, face);
  };
  const band = (
    a: number,
    b: number,
    w: number,
    h: number,
    ink: string,
    angle = 0,
    d = 0.16,
  ) => {
    s.box([x, y + b, z + a], [d, h, w], ink, [angle, 0, 0]);
  };
  switch (shop) {
    case 0:
      for (const offset of [-0.053, 0.053])
        s.panel(
          [
            [x + offset, y + 0.52, z - 0.576],
            [x + offset, y + 0.52, z + 0.576],
            [x + offset, y - 0.774, z - 0.035],
          ],
          gold,
        );
      band(0, 0.55, 1.25, 0.192, "#d17a44");
      band(0, 0.618, 1.15, 0.07, "#f5c374");
      for (const [a, b, r] of [
        [-0.24, 0.213, 0.133],
        [0.147, 0.312, 0.083],
        [0.127, 0.024, 0.114],
        [-0.08, -0.297, 0.059],
      ])
        disk(a, b, r, tomato, 0.127);
      disk(-0.05, 0.054, 0.047, paper, 0.14);
      break;
    case 1:
      disk(0, 0.085, 0.571, "#da813c", 0.131);
      band(0, -0.23, 1.159, 0.391, color, 0, 0.16);
      band(0, -0.414, 1.135, 0.11, "#ca6b36", 0, 0.186);
      band(0.022, -0.236, 1.106, 0.133, tomato, 0, 0.194);
      for (let i = 0; i < 6; i++)
        disk(i * 0.194 - 0.486, -0.115, 0.101, green, 0.188);
      band(0, 0.026, 1.141, 0.13, gold, 0, 0.205);
      for (let i = 0; i < 5; i++)
        band(
          i * 0.178 - 0.36,
          0.298 + 0.08 * Math.sin(i * 1.3),
          0.075,
          0.028,
          paper,
          i * 1.7,
          0.159,
        );
      break;
    case 2:
      disk(0, 0, 0.611, "#cc7939", 0.15);
      disk(0, 0.041, 0.486, "#eaae58", 0.157);
      disk(0, 0, 0.202, pen, 0.16);
      for (let i = 0; i < 10; i++)
        band(
          0.337 * Math.cos(i * 0.628),
          0.374 * Math.sin(i * 0.628),
          0.064,
          0.035,
          paper,
          i * 1.4,
          0.175,
        );
      break;
    case 3:
      disk(0, 0, 0.635, pen);
      disk(0, 0, 0.391, "#434158", 0.159);
      disk(0, 0, 0.248, tomato, 0.18);
      disk(0, 0, 0.059, paper, 0.19);
      for (const [a, b] of [
        [-0.36, 0.321],
        [0.36, -0.321],
      ])
        band(a, b, 0.258, 0.033, paper, -0.76, 0.168);
      break;
    case 4:
      band(0, 0, 1.013, 1.256, paper);
      disk(0, -0.08, 0.43, color, 0.21);
      disk(0, -0.08, 0.335, "#8dd1db", 0.23);
      disk(0.13, 0.026, 0.104, paper, 0.245);
      band(0.207, 0.489, 0.393, 0.09, color, 0, 0.201);
      disk(-0.35, 0.49, 0.045, tomato, 0.217);
      break;
    case 5:
    case 10:
    case 8:
      if (shop === 8) {
        disk(0.435, -0.106, 0.242, paper);
        disk(0.435, -0.106, 0.139, color, 0.153);
      }
      band(0, -0.242, 0.825, 0.542, paper);
      band(0, -0.29, 0.848, 0.135, color, 0, 0.19);
      band(0, -0.496, 0.669, 0.114, paper);
      band(0, 0.02, shop === 5 ? 1.168 : 0.947, 0.134, paper);
      for (const a of [-0.22, 0, 0.22]) {
        band(a, 0.24, 0.056, 0.246, paper, -0.24, 0.064);
        band(a, 0.469, 0.056, 0.226, paper, 0.25, 0.064);
      }
      break;
    case 6:
      disk(-0.132, -0.084, 0.435, tomato);
      disk(0.132, -0.041, 0.43, tomato, 0.138);
      band(0, 0.395, 0.059, 0.36, pen, -0.24);
      band(0.195, 0.472, 0.363, 0.159, green, -0.44);
      disk(-0.278, 0.061, 0.096, paper, 0.163);
      break;
    case 7:
      for (let j = 0; j < 3; j++) {
        const r = j % 2 ? -0.06 : 0.088;
        band(r, (j - 1) * 0.339, 1, 0.307, [color, green, tomato][j], r);
        band(r + 0.038, (j - 1) * 0.339, 0.901, 0.198, paper, r, 0.175);
      }
      break;
    default:
      s.cylinder([x, y - 0.29, z], 0.747, 0.962, gold, [Math.PI, 0, 0], true);
      disk(0, 0.225, 0.446, "#f58d9a");
      disk(0.133, 0.492, 0.212, paper, 0.15);
      disk(0.042, 0.644, 0.094, tomato, 0.168);
  }
}
