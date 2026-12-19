import {
  Matrix4,
  Mesh,
  DodecahedronGeometry,
  SphereGeometry,
  PlaneGeometry,
  Vector3,
} from "three";
import { paint, paper, pen, print, random, Sketch, type Point } from "./ink";
import { R } from "./navigation";
import { umbrella } from "./fixtures";

const coral = "#d84a3c",
  sea = "#31818b";
function shoreline() {
  const sand = paint(768, 768, (c) => {
    const rand = random(92);
    c.translate(384, 384);
    c.beginPath();
    for (let i = 0; i < 180; i++) {
      const t = (i * Math.PI) / 90;
      const r = 351 + 11 * Math.cos(t * 6) + 6 * Math.sin(t * 4) + rand() * 9;
      c.lineTo(Math.cos(t) * r, Math.sin(t) * r);
    }
    c.fillStyle = "#f1d496";
    c.fill();
    c.clip();
    for (let j = 0; j < 1670; j++) {
      c.fillStyle = j % 2 ? "#d1ac75" : "#ffecb1";
      c.fillRect(
        rand() * 768 - 384,
        rand() * 768 - 384,
        rand() * 7 + 1,
        rand() + 1,
      );
    }
    for (let j = 0; j < 39; j++) {
      c.save();
      c.translate(rand() * 749 - 384, rand() * 748 - 384);
      c.rotate(rand() * Math.PI);
      c.beginPath();
      c.ellipse(0, 0, 6, 4, 0, 0, Math.PI * 2);
      c.fillStyle = j % 2 ? paper : "#e9a487";
      c.fill();
      c.strokeStyle = "#977253";
      c.stroke();
      c.restore();
    }
    for (let j = 0; j < 27; j++) {
      c.save();
      c.translate(
        -82 + 43 * Math.sin(j * 0.226) + (j % 2 ? 5 : -5),
        250 - j * 15,
      );
      c.rotate(Math.cos(j * 0.226) * 0.48);
      c.fillStyle = "#dbb376";
      c.beginPath();
      c.ellipse(0, 0, 3.1, 5.9, 0, 0, Math.PI * 2);
      c.fill();
      c.fillRect(-2.6, 6, 5.1, 4.72);
      c.restore();
    }
    for (const [depth, color] of [
      [0, "#dcbe88"],
      [16, paper],
      [20, "#9cdccd"],
      [47, "#5cb5ba"],
    ] as const) {
      c.beginPath();
      c.moveTo(410, -400);
      for (let j = -400; j <= 400; j += 7)
        c.lineTo(
          140 +
            depth +
            Math.sin(j * 0.059) * 16 +
            Math.sin(j * 0.017) * 39 +
            rand() * 8,
          j,
        );
      c.lineTo(410, 409);
      c.fillStyle = color;
      c.fill();
    }
    for (let i = 0; i < 43; i++) {
      c.fillStyle = i % 2 ? "#329aa9" : "#b2e7d6";
      c.beginPath();
      c.ellipse(
        231 + rand() * 143,
        rand() * 709 - 359,
        2.8,
        rand() * 21 + 4,
        rand() * 0.21,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  });
  const geo = new PlaneGeometry(12.4, 12.4, 30, 30);
  const p = geo.attributes.position,
    v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), R, -p.getY(i)).setLength(R - 0.006);
    p.setXYZ(i, v.x, v.y - R, v.z);
  }
  return new Mesh(geo, sand);
}

export function shore(s: Sketch) {
  s.group.add(shoreline());
}
export function beach(s: Sketch) {
  umbrella(s, 0, 2.767, -0.22, coral, 1.4);
  for (const k of [-1, 1]) {
    s.box([k * 0.542, 0.824, -0.462], [0.102, 1.93, 0.104], paper, [
      0.19,
      0,
      k * 0.11,
    ]);
    s.box([k * 0.542, 0.824, 0.462], [0.102, 1.93, 0.104], paper, [
      -0.19,
      0,
      k * 0.11,
    ]);
    s.box([k * 0.538, 1.928, 0], [0.079, 0.689, 0.787], paper);
    s.box([k * 0.558, 2.22, 0.012], [0.122, 0.11, 0.97], coral);
    s.box(
      [k * 0.459, 0.778, 1.077],
      [0.089, 1.959, 0.089],
      paper,
      [-0.588, 0, 0],
    );
  }
  for (let i = 0; i < 6; i++)
    s.box(
      [0, 0.131 + i * 0.275, 1.52 - i * 0.182],
      [0.923, 0.083, 0.195],
      i % 2 ? paper : coral,
    );
  s.box([0, 1.679, 0], [1.288, 0.127, 1.395], paper);
  s.box([0, 1.969, -0.444], [1.078, 0.683, 0.089], paper);
  s.box([0, 1.923, 0.586], [1.179, 0.384, 0.082], coral);
  s.decal(print("LIFEGUARD", coral), [0, 1.934, 0.635], 1.152, 0.36);
  // A finned board resting in the sand.
  const point = (h: number, w: number, d = 0): Point => [
    0.875 + h * 0.189 + w,
    h - 0.04,
    0.359 + d - h * 0.12,
  ];
  const outline: Point[] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI) / 13;
    outline.push(point(0.929 + 0.996 * Math.cos(a), 0.275 * Math.sin(a)));
  }
  s.panel(outline, sea);
  s.panel(
    [
      point(0.009, -0.039, 0.013),
      point(0.009, 0.039, 0.013),
      point(1.87, 0.039, 0.013),
      point(1.87, -0.039, 0.013),
    ],
    paper,
    false,
  );
  for (const h of [0.263, 0.421, 1.251])
    s.panel(
      [
        point(h, -0.187, 0.018),
        point(h + 0.048, -0.187, 0.018),
        point(h + 0.097, 0.208, 0.018),
        point(h + 0.041, 0.208, 0.018),
      ],
      "#e8a339",
      false,
    );
  for (const k of [-1, 1]) {
    s.cylinder([-1.05 + k * 0.215, 0.087, 0.76], 0.369, 0.42, "#d4ac6e");
    s.cylinder([-1.05 + k * 0.215, 0.317, 0.76], 0.425, 0.075, "#f5cf83");
    for (let j = 0; j < 5; j++)
      s.box(
        [
          -1.05 + k * 0.215 + 0.14 * Math.cos(j * 1.26),
          0.394,
          0.76 + 0.14 * Math.sin(j * 1.26),
        ],
        [0.087, 0.093, 0.085],
        "#f0c884",
      );
  }
  s.cylinder([-1.05, 0.318, 0.726], 0.388, 0.72, "#ecc280");
  s.cylinder([-1.05, 0.787, 0.726], 0.018, 0.348, pen);
  s.panel(
    [
      [-1.05, 0.962, 0.726],
      [-1.05, 0.83, 0.726],
      [-1.29, 0.92, 0.726],
    ],
    coral,
  );
}

function sandCrab() {
  const body = new Sketch();
  const shell = new SphereGeometry(1, 8, 6);
  const shadow = "#99514a";
  body.shape(
    shell,
    [0, 0.125, 0],
    [0.188, 0.099, 0.133],
    coral,
    undefined,
    false,
  );
  body.shape(
    shell,
    [0, 0.104, 0.066],
    [0.146, 0.058, 0.104],
    "#ffab60",
    undefined,
    false,
  );
  const sides = [-1, 1].map((sign) => {
    for (let j = 0; j < 3; j++) {
      const z = (j - 1) * 0.076;
      body.stroke(
        [0.1 * sign, 0.117, z],
        [0.244 * sign, 0.091, z * 1.48],
        [0.254 * sign, 0.019, z * 1.88],
      );
      body.box([0.207 * sign, 0.102, z * 1.33], [0.128, 0.027, 0.034], shadow, [
        0,
        0,
        -sign * 0.22,
      ]);
    }
    body.cylinder([0.062 * sign, 0.218, 0.076], 0.029, 0.134, coral);
    body.shape(
      shell,
      [0.066 * sign, 0.273, 0.079],
      [0.049, 0.05, 0.046],
      paper,
      undefined,
      false,
    );
    body.shape(
      shell,
      [0.063 * sign, 0.276, 0.117],
      [0.024, 0.031, 0.014],
      pen,
      undefined,
      false,
    );
    const claw = new Sketch();
    claw.box([0.05 * sign, 0.039, 0], [0.057, 0.157, 0.063], coral, [
      0,
      0,
      -sign * 0.659,
    ]);
    claw.shape(
      shell,
      [0.096 * sign, 0.128, 0],
      [0.079, 0.069, 0.06],
      coral,
      undefined,
      false,
    );
    for (const k of [-1, 1])
      claw.cylinder(
        [0.096 * sign + k * 0.039, 0.19, 0],
        0.077,
        0.121,
        coral,
        [0, 0, -k * 0.27],
        true,
      );
    const arm = claw.finish();
    arm.position.set(sign * 0.139, 0.148, 0.143);
    body.group.add(arm);
    return arm;
  });
  shell.dispose();
  return { mesh: body.finish(), sides };
}

export function tidepool(s: Sketch, m: Matrix4) {
  const rand = random(852);
  const stone = new DodecahedronGeometry(1);
  const point = new Vector3();
  for (let i = 0; i <= 38; i++) {
    const t = i * 0.056 - 1.061;
    const r = (355 + 11 * Math.cos(t * 6) + 6 * Math.sin(t * 4)) * (12.4 / 768);
    const scale = 0.152 + rand() * 0.185;
    point.set(Math.cos(t) * r, R, Math.sin(t) * r).setLength(R - 0.042);
    s.shape(
      stone,
      [point.x, point.y - R, point.z],
      [scale * 1.46, scale * 0.81, scale * 1.18],
      i % 3 ? "#857e76" : "#b3a78e",
      [0.1, t, 0.08],
    );
    if (i % 3 === 1) {
      for (let k = 0; k < 7; k++) {
        const x = point.x + 0.21 + rand() * 0.3,
          y = point.y - R - 0.091,
          z = point.z + rand() * 0.43 - 0.223;
        s.panel(
          [
            [x - 0.059, y, z],
            [x + rand() * 0.31, y + 0.252 + rand() * 0.57, z + 0.077],
            [x + 0.058, y, z + 0.039],
          ],
          k % 2 ? "#779052" : "#c2b457",
          false,
        );
      }
    }
  }
  stone.dispose();
  const crab = sandCrab(),
    inverse = m.clone().invert();
  s.group.add(crab.mesh);
  let last = 0,
    scurry = 0,
    side = 1;
  return (time: number, up: Vector3) => {
    const dt = Math.min(0.072, time - last);
    last = time;
    if (!s.group.visible) return;
    point.copy(up).multiplyScalar(R).applyMatrix4(inverse);
    const x = 2.036 + 0.237 * Math.sin(time * 0.893);
    const d = Math.hypot(point.x - x, point.z - scurry);
    if (d < 1.28 && point.y > -0.9) {
      side = point.z > scurry ? -1 : 1;
    }
    const running = d < 1.28 || Math.sin(time * 1.534) > 0.66;
    if (running) scurry += side * dt * (d < 1.28 ? 1.458 : 0.609);
    scurry = Math.max(-1.423, Math.min(1.635, scurry));
    if (scurry === -1.423 || scurry === 1.635) side = -Math.sign(scurry);
    const beat = running ? Math.sin(29 * time) : 0;
    crab.mesh.position.set(
      x,
      -(x * x + scurry * scurry) / (2 * R) + 0.012 * beat,
      scurry,
    );
    crab.mesh.rotation.set(
      0,
      -1.57 + 0.13 * Math.sin(2.04 * time),
      beat * 0.065,
    );
    for (const [i, arm] of crab.sides.entries()) {
      arm.rotation.z =
        (i ? 1 : -1) *
        ((d < 2 ? 0.76 : 0.2) * Math.cos(time * 5.9 + i) - 0.365);
    }
  };
}
