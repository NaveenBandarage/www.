import type { MeshBasicMaterial } from "three";
import { Sketch, pen, type Point } from "./ink";
import { R, quarter } from "./navigation";

const granite = "#be9679",
  sun = "#eed0a2",
  soot = "#675158",
  iron = "#4d555f";
export const pierAt = 13.62,
  pierSide = 5.12;
const halfDepth = 0.81;

export function bridgePier(s: Sketch, k: number) {
  const x = 0;
  s.box([x, 4.85, 0], [1.38, 11.18, 1.62], granite);
  for (const [y, w, h] of [
    [-0.21, 1.68, 1.16],
    [0.46, 1.74, 0.19],
    [0.68, 1.5, 0.16],
    [4.56, 1.53, 0.4],
    [7.91, 1.63, 0.28],
    [10.26, 1.78, 0.36],
    [10.6, 1.56, 0.32],
  ]) {
    s.box([x, y, 0], [w, h, w + 0.2], y === 4.56 ? soot : sun);
  }
  for (let j = 0; j < 19; j++) {
    const y = 1.08 + j * 0.46;
    for (const dir of [-1, 1]) {
      const z = dir * (halfDepth + 0.006);
      s.stroke([x - 0.69, y, z], [x + 0.69, y, z], [x + 0.691, y, -z]);
      const joint = x + (j % 2 ? 0.24 : -0.25);
      s.stroke([joint, y, z], [joint, y + 0.45, z]);
    }
    s.stroke([x - k * 0.695, y, -0.81], [x - k * 0.695, y, 0.81]);
  }
  for (const z of [-0.73, 0.73]) {
    s.box([x, z > 0 ? 11.54 : 11.61, z * 0.8], [0.07, 2.21, 0.07], iron);
    s.cylinder([x, 12.72, z * 0.8], 0.135, 0.24, "#e2ad58", undefined, true);
  }
}

// One tower straddles each end of the span. The twin pointed openings
// sit over a continuous girder so the road through the middle stays open.
export function bridgeTower(
  s: Sketch,
  outbound: MeshBasicMaterial,
  inbound: MeshBasicMaterial,
) {
  for (const k of [-1, 1]) {
    for (const dir of [-1, 1]) {
      const p = (u: number, y: number, z: number): Point => [
        k * 2.53 + dir * u,
        y,
        z,
      ];
      // Arch profiles spring out from a vertical jamb. Each coloured
      // segment has a return into the reveal, visible from below.
      const profile = [
        [1.87, 7.32],
        [1.81, 7.81],
        [1.64, 8.25],
        [1.41, 8.63],
        [1.03, 9.02],
        [0.56, 9.41],
        [0, 9.74],
      ];
      for (let j = 1; j < profile.length; j++) {
        const [a, b] = profile[j - 1],
          [c, d] = profile[j];
        s.panel(
          [p(a, b, -0.71), p(a, b, 0.71), p(c, d, 0.71), p(c, d, -0.71)],
          soot,
        );
        for (const face of [-1, 1]) {
          const z = face * 0.71;
          s.panel(
            [p(a, b, z), p(c, d, z), p(c, 9.88, z), p(a, 9.88, z)],
            granite,
            false,
          );
          const u = (j - 1) / 6,
            v = j / 6;
          s.panel(
            [
              p(a, b, z * 1.023),
              p(c, d, z * 1.023),
              p(c + 0.28 * (1 - v), d + 0.24 * v, z * 1.023),
              p(a + 0.28 * (1 - u), b + 0.24 * u, z * 1.023),
            ],
            j % 2 ? sun : "#d6ab81",
          );
        }
      }
      s.box(p(2.1, 5.98, 0), [0.52, 2.85, 1.45], granite);
      s.box(p(2, 7.28, 0), [0.57, 0.25, 1.66], sun);
    }
  }
  s.box([0, 6.45, 0], [1.04, 3.86, 1.5], granite);
  s.box([0, 9.13, 0], [1.92, 1.54, 1.33], granite);
  s.box([0, 9.99, 0], [9.24, 0.5, 1.59], sun);
  s.box([0, 10.36, 0], [11.52, 0.21, 1.88], soot);
  s.box([0, 10.55, 0], [10.93, 0.17, 1.7], sun);
  s.box([0, 4.65, 0], [10, 0.73, 1.58], iron);
  for (const z of [-0.81, 0.81]) {
    s.decal(z > 0 ? outbound : inbound, [0, 4.65, z], 4.3, 0.59, [
      0,
      z < 0 ? Math.PI : 0,
      0,
    ]);
    for (const y of [4.286, 5.008]) s.box([0, y, z], [10.5, 0.11, 0.185], pen);
    for (const dir of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const x = dir * (2.42 + j * 0.44);
        s.box([x, 4.65, z], [0.091, 0.793, 0.08], "#99958a", [
          0,
          0,
          (j % 2 ? 1 : -1) * 0.58,
        ]);
      }
    }
  }
}

// Cable endpoints must land on both tilted towers, even though the
// two local verticals diverge by more than thirty degrees.
export function suspension(s: Sketch) {
  const angle = (quarter / 2 - pierAt) / R;
  const run = (R + 10.67) * Math.sin(angle),
    rise = (R + 10.67) * Math.cos(angle) - R;
  for (const sign of [-1, 1]) {
    const x = sign * 4.91;
    const cable = (u: number, off = 0): Point => [
      x + off,
      5.91 + (rise - 5.91) * u * u,
      u * run,
    ];
    const rail = (u: number): Point => [x, 4.58 - 1.55 * u * u, u * 8.91];
    for (let j = -11; j < 11; j++) {
      const u = j / 11,
        v = (j + 1) / 11;
      const [a, b, c] = cable(u),
        [d, e, f] = cable(v);
      s.box(
        [a, (b + e) / 2, (c + f) / 2],
        [0.145, 0.141, Math.hypot(e - b, f - c) + 0.028],
        iron,
        [-Math.atan2(e - b, f - c), 0, 0],
      );
      s.stroke(cable(u, 0.13), cable(v, 0.13));
      if (Math.abs(u) < 0.785) {
        const top = cable(u);
        const bottom = rail(top[2] / 8.91);
        s.stroke(
          top,
          bottom,
          [bottom[0] + 0.034, bottom[1], bottom[2]],
          [d + 0.034, top[1], top[2]],
        );
      }
      const r = rail(u),
        t = rail(v);
      const truss = (drop: number, thickness: number, angle = 0) => {
        const slope = t[1] - r[1] + angle,
          length = t[2] - r[2];
        s.box(
          [x, (r[1] + t[1]) * 0.5 - drop, (t[2] + r[2]) * 0.5],
          [0.135, thickness, Math.hypot(slope, length) + 0.014],
          iron,
          [-Math.atan2(slope, length), 0, 0],
        );
      };
      truss(0, 0.118);
      truss(0.534, 0.089);
      truss(0.267, 0.064, j % 2 ? 0.53 : -0.53);
      if (!(j % 3))
        s.box([x, r[1] - 0.27, r[2]], [0.164, 0.63, 0.135], "#738084");
    }
    for (const k of [-1, 1]) {
      for (let j = 0; j < 9; j++)
        s.stroke(cable(k), rail(k * (0.08 + j * 0.11)));
    }
  }
}
