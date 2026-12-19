import {
  DodecahedronGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Group,
  Matrix4,
  SphereGeometry,
  Vector3,
} from "three";
import { paper, pen, random, Sketch, type Point } from "./ink";
import { R } from "./navigation";

const boulder = new DodecahedronGeometry(1);
const round = new SphereGeometry(1, 12, 7);
const water = "#62bbbc",
  mint = "#a7e8cf";
const tau = Math.PI * 2;

// The water is level. The stone bank grows taller towards the far ends,
// where the surface of the globe curves away underneath it.
function bank(s: Sketch) {
  const rand = random(48);
  const shore = (a: number, r: number, h = 0): Point => {
    const k = r * (1 + 0.064 * Math.sin(3 * a) + 0.043 * Math.sin(5 * a));
    return [3.24 * k * Math.cos(a), h, 2.75 * k * Math.sin(a)];
  };
  for (let i = 0; i < 38; i++) {
    const a = (i * tau) / 38,
      b = a + tau / 38;
    s.panel(
      [[0, 0.053, 0], shore(a, 0.88, 0.053), shore(b, 0.88, 0.053)],
      water,
      false,
    );
    s.panel(
      [
        shore(a, 0.88, 0.053),
        shore(b, 0.88, 0.053),
        shore(b, 1, 0.053),
        shore(a, 1, 0.053),
      ],
      "#4d919a",
      false,
    );
    const [x, , z] = shore(a, 1);
    const base = -(x * x + z * z) / (2 * R);
    const size = 0.193 + rand() * 0.117;
    s.shape(
      boulder,
      [x, base + 0.07, z],
      [size + 0.12, size - base * 0.89, size],
      rand() > 0.5 ? "#7d8d85" : "#a1aaa1",
      [0, Math.PI / 2 - a, (rand() - 0.5) * 0.31],
    );
    if (i % 7 < 3) continue;
    for (let k = 0; k < 5; k++) {
      const [u, , v] = shore(a + 0.13 * rand(), 1.09 + rand() * 0.046);
      const h = 0.21 + rand() * 0.76,
        lean = (rand() - 0.5) * 0.17;
      s.panel(
        [
          [u - 0.076, base - 0.17, v],
          [u + lean, base + h, v - 0.09],
          [u + 0.066, base - 0.17, v],
        ],
        k % 2 ? "#40805a" : "#90ae62",
        false,
      );
      if (h > 0.68)
        s.cylinder([u + lean, base + h, v - 0.096], 0.057, 0.207, "#ab5b3d");
    }
  }
  for (let j = 0; j < 54; j++) {
    const [x, , z] = shore(rand() * tau, Math.sqrt(rand()) * 0.85);
    const r = 0.066 + rand() * 0.27;
    s.panel(
      [
        [x - r, 0.06, z],
        [x, 0.06, z - 0.028],
        [x + r, 0.06, z],
        [x + r * 0.26, 0.06, z + 0.018],
      ],
      j % 3 ? mint : "#51999f",
      false,
    );
  }
  for (let i = 0; i < 13; i++) {
    const [x, , z] = shore(i * 0.195 + 1.31, 0.705 + rand() * 0.133);
    s.cylinder([x, 0.074, z], 0.18 + rand() * 0.18, 0.018, "#5c9f61");
    if (i % 4 === 0) {
      s.shape(
        round,
        [x, 0.124, z],
        [0.096, 0.064, 0.091],
        "#f5a09d",
        undefined,
        false,
      );
      s.cylinder([x, 0.185, z], 0.059, 0.035, "#ffdc7e");
    }
  }
}

function wake() {
  const s = new Sketch();
  for (let j = 0; j < 34; j++) {
    if (j % 11 < 2 || j === 6) continue;
    const point = (a: number, r: number): Point => [
      r * Math.cos(a),
      0,
      r * Math.sin(a),
    ];
    const a = (j * tau) / 34,
      b = a + tau / 34;
    s.panel(
      [point(a, 0.956), point(a, 1), point(b, 1), point(b, 0.956)],
      j % 4 ? paper : mint,
      false,
    );
  }
  return s.finish();
}

function duck(adult: boolean) {
  const s = new Sketch(),
    color = adult ? "#957257" : "#efb241";
  s.shape(round, [0, 0.083, 0], [0.195, 0.146, 0.287], color, undefined, false);
  s.shape(
    round,
    [0, 0.115, 0.188],
    [0.12, 0.079, 0.185],
    adult ? "#5d5454" : color,
    [-0.39, 0, 0],
    false,
  );
  s.shape(
    round,
    [0, 0.213, -0.144],
    [0.139, 0.117, 0.136],
    adult ? paper : color,
    undefined,
    false,
  );
  s.shape(
    round,
    [0, 0.311, -0.17],
    [0.149, 0.149, 0.153],
    adult ? "#327565" : "#ffdb67",
    undefined,
    false,
  );
  s.box([0, 0.282, -0.356], [0.155, 0.059, 0.152], "#e58a38");
  for (const k of [-1, 1]) {
    s.shape(
      round,
      [k * 0.14, 0.122, 0.01],
      [0.083, 0.088, 0.19],
      adult ? "#526f86" : "#ffdc73",
      [0.076, 0, 0],
      false,
    );
    s.shape(
      round,
      [k * 0.107, 0.346, -0.264],
      [0.024, 0.026, 0.026],
      pen,
      undefined,
      false,
    );
    s.stroke(
      [k * 0.178, 0.133, -0.142],
      [k * 0.217, 0.122, 0.018],
      [k * 0.163, 0.12, 0.186],
    );
  }
  const bird = s.finish();
  const root = new Group(),
    rings = wake();
  root.add(bird, rings);
  root.scale.setScalar(adult ? 1.12 : 0.63);
  return { root, bird, rings };
}

export function pond(s: Sketch, frame: Matrix4) {
  bank(s);
  const inverse = frame.clone().invert();
  const local = new Vector3();
  const family = Array.from({ length: 4 }, (_, i) => duck(i === 0));
  const splash = wake();
  s.group.add(splash, ...family.map(({ root }) => root));
  let lap = 0.36,
    last = 0;
  return (time: number, up: Vector3) => {
    const dt = Math.min(0.12, time - last);
    last = time;
    if (!s.group.visible) return;
    local.copy(up).multiplyScalar(R).applyMatrix4(inverse);
    const wading =
      local.y > -0.4 && Math.hypot(local.x / 3.1, local.z / 2.57) < 1;
    const lead = family[0].root;
    const close =
      wading &&
      Math.hypot(local.x - lead.position.x, local.z - lead.position.z) < 1.39;
    lap += dt * (close ? 1.28 : 0.34);
    for (const [j, { root, bird, rings }] of family.entries()) {
      const t = lap - j * 0.42;
      const w = 1.81 + 0.127 * Math.sin(j * 2 + t * 1.2);
      root.position.set(w * Math.sin(t), 0.064, 1.36 * Math.cos(t));
      root.rotation.y = Math.atan2(-w * Math.cos(t), 1.36 * Math.sin(t));
      bird.position.y = Math.sin(time * 3.88 + j) * 0.013;
      bird.rotation.z = 0.052 * Math.sin(time * 4 + j);
      bird.rotation.x =
        -0.32 * Math.max(0, Math.cos(time * 0.98 + j * 2)) ** 12;
      const r = 0.31 + ((time * 0.33 + j * 0.12) % 0.295);
      rings.scale.set(r, 1, r * 1.179);
    }
    splash.visible = wading;
    if (wading) {
      splash.position.set(local.x, 0.072, local.z);
      splash.scale.setScalar(0.33 + ((time * 0.62) % 0.42));
    }
  };
}

export function picnic(s: Sketch) {
  for (let j = 0; j < 10; j++)
    for (let k = 0; k < 8; k++) {
      const point = (x: number, z: number): Point => [
        x,
        -(x * x + z * z) / (2 * R) + 0.007,
        z,
      ];
      const x = (j - 5) * 0.24,
        z = (k - 4) * 0.24;
      s.panel(
        [
          point(x, z),
          point(x + 0.24, z),
          point(x + 0.24, z + 0.24),
          point(x, z + 0.24),
        ],
        j % 2 ? (k % 2 ? "#bd524c" : "#eb9f82") : k % 2 ? "#eb9f82" : paper,
        false,
      );
    }
  s.box([0.59, 0.162, 0.348], [0.694, 0.34, 0.434], "#bf8245");
  for (let k = 0; k < 4; k++)
    s.box([0.59, 0.058 + k * 0.079, 0.348], [0.705, 0.039, 0.449], "#e2b861");
  s.box([0.59, 0.351, 0.348], [0.74, 0.081, 0.473], "#dca352");
  s.stroke(
    [0.563, 0.38, 0.191],
    [0.563, 0.59, 0.224],
    [0.563, 0.61, 0.53],
    [0.563, 0.38, 0.554],
  );
  s.cylinder([-0.47, 0.021, -0.189], 0.479, 0.037, paper);
  for (let i = 0; i < 3; i++)
    s.shape(
      round,
      [-0.43 + Math.cos(i * 2) * 0.12, 0.112, -0.18 + Math.sin(i * 2) * 0.12],
      [0.091, 0.092, 0.083],
      i % 2 ? "#f7ba45" : "#ce4431",
      undefined,
      false,
    );
  for (const k of [-1, 1]) {
    s.cylinder([-0.47, 0.103, k * 0.411], 0.133, 0.21, "#d55241");
    s.cylinder([-0.47, 0.21, k * 0.411], 0.157, 0.025, paper);
  }
}

export function fountain(s: Sketch) {
  const stone = "#c79e78",
    patina = "#428378";
  for (const [y, r, h, tint] of [
    [-0.047, 4.61, 0.308, "#8c7d6e"],
    [0.151, 4.31, 0.167, stone],
    [0.303, 4.028, 0.26, "#ba8764"],
    [0.455, 4.135, 0.117, stone],
    [0.516, 3.748, 0.029, water],
    [0.648, 1.22, 0.28, patina],
    [0.78, 1.3, 0.075, "#ecbf70"],
    [1.042, 0.62, 0.49, patina],
    [1.32, 1.07, 0.17, patina],
    [1.448, 1.54, 0.126, "#d6a459"],
    [1.583, 1.87, 0.172, patina],
    [1.67, 1.785, 0.036, mint],
    [1.919, 0.39, 0.499, "#4d9286"],
    [2.16, 0.548, 0.084, "#f2bf67"],
    [2.233, 0.934, 0.133, patina],
    [2.31, 0.773, 0.036, mint],
  ] as const)
    s.cylinder([0, y, 0], r, h, tint);
  // Brass finial with a ring of jets. The same parabolas drive both the
  // drawn streams and the travelling water drops.
  s.shape(
    round,
    [0, 2.464, 0],
    [0.14, 0.15, 0.14],
    "#d8a863",
    undefined,
    false,
  );
  const path = (t: number, k: number, u = 0): Point => {
    const a = (k * tau) / 8 + u;
    const distance = 0.051 + t * 1.53;
    return [
      distance * Math.cos(a),
      2.504 + 1.844 * t - 3.82 * t * t,
      distance * Math.sin(a),
    ];
  };
  for (let k = 0; k < 8; k++) {
    for (let i = 0; i < 19; i++) {
      const a = i / 19,
        b = a + 1 / 19;
      s.panel(
        [
          path(a, k, -0.019),
          path(a, k, 0.019),
          path(b, k, 0.019),
          path(b, k, -0.019),
        ],
        "#cbfff1",
        false,
      );
      if (i === 4 || i === 7) continue;
      s.panel(
        [path(a, k), path(b, k), path(b, k, 0.007), path(a, k, 0.007)],
        "#86c9c4",
        false,
      );
    }
    const [x, , z] = path(1, k);
    s.cylinder([x, 0.544, z], 0.298, 0.025, mint);
    s.cylinder([x, 0.562, z], 0.164, 0.023, paper);
  }
  const drops = new InstancedMesh(
    round,
    new MeshBasicMaterial({ color: "#edffec" }),
    32,
  );
  drops.frustumCulled = false;
  s.group.add(drops);
  const matrix = new Matrix4();
  return (time: number) => {
    if (!s.group.visible) return;
    for (let j = 0; j < 32; j++) {
      const t = (time * 0.89 + j * 0.301) % 1;
      matrix.makeScale(0.032, 0.036 + t * 0.041, 0.032);
      matrix.setPosition(...path(t, j % 8, 0.012 * Math.sin(j * 3)));
      drops.setMatrixAt(j, matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}
