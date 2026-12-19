import { pen, random, type Sketch, type Point } from "./ink";

const coping = "#d9b896";
const steel = "#455364";

function waterTower(s: Sketch, h: number) {
  for (const x of [-0.84, 0.84])
    for (const z of [-0.84, 0.84]) {
      s.box([x, h + 0.69, z], [0.122, 1.42, 0.122], steel, undefined, false);
      s.box([x, h + 0.079, z], [0.29, 0.16, 0.29], "#948c85", undefined, false);
      s.box(
        [0, h + 0.729, z],
        [0.069, 2.036, 0.065],
        pen,
        [0, 0, x > 0 ? 0.954 : -0.954],
        false,
      );
      s.box(
        [x, h + 0.729, 0],
        [0.069, 2.036, 0.065],
        pen,
        [z > 0 ? 0.954 : -0.954, 0, 0],
        false,
      );
    }
  for (const z of [-0.8, 0, 0.8])
    s.box([0, h + 1.254, z], [2.407, 0.145, 0.17], steel, undefined, false);
  s.cylinder([0, h + 0.64, 0], 0.26, 1.29, "#706661");
  s.cylinder([0, h + 1.342, 0], 2.348, 0.126, "#5f4941");
  // Staves and roof seams follow the drum. Pick a plank tone in the sun
  // or in shade instead of wrapping the tank with a single solid color.
  const tones = ["#a66647", "#b5714d", "#cc8a56", "#ae6849", "#bb7d58"];
  const shade = ["#774841", "#815046", "#865446", "#94584a", "#80534c"];
  const point = (k: number, y: number, r: number): Point => [
    Math.sin((k * Math.PI) / 16) * r,
    h + y,
    Math.cos((k * Math.PI) / 16) * r,
  ];
  const rand = random(333);
  for (let k = 0; k < 32; k++) {
    const dark = Math.sin(((k - 4) * Math.PI) / 16) < -0.12;
    s.panel(
      [
        point(k, 1.33, 1.216),
        point(k + 1, 1.33, 1.216),
        point(k + 1, 3.647, 1.216),
        point(k, 3.647, 1.216),
      ],
      (dark ? shade : tones)[Math.floor(rand() * 5)],
      false,
    );
    if (k % 2) s.stroke(point(k, 1.35, 1.217), point(k, 3.615, 1.217));
    s.panel(
      [point(k, 3.635, 1.398), point(k + 1, 3.635, 1.398), [0, h + 4.428, 0]],
      dark ? "#425363" : "#728691",
      false,
    );
    if (k % 4 === 0) s.stroke(point(k, 3.634, 1.4), [0, h + 4.43, 0]);
  }
  for (const y of [1.39, 1.65, 1.988, 2.516, 3.116, 3.55, 3.622]) {
    for (let k = 0; k < 16; k++)
      s.panel(
        [
          point(k * 2, y, 1.249),
          point(k * 2 + 2, y, 1.249),
          point(k * 2 + 2, y + 0.046, 1.249),
          point(k * 2, y + 0.046, 1.249),
        ],
        pen,
        false,
      );
  }
  s.cylinder([0, h + 3.64, 0], 2.766, 0.079, steel);
  s.cylinder([0, h + 4.433, 0], 0.21, 0.222, steel);
  for (const x of [-0.197, 0.197]) {
    s.box([x, h + 1.942, 1.421], [0.042, 3.858, 0.046], pen, undefined, false);
    for (const y of [1.4, 3.21])
      s.box([x, h + y, 1.301], [0.049, 0.058, 0.25], pen, undefined, false);
  }
  for (let n = 0; n < 16; n++)
    s.box(
      [0, h + 0.204 + n * 0.232, 1.424],
      [0.376, 0.042, 0.043],
      steel,
      undefined,
      false,
    );
}

export function rooftop(
  s: Sketch,
  h: number,
  i: number,
  water: boolean,
  lot: number,
) {
  const cap = ["#56404a", "#435559", "#844e41", "#7d908e"][i % 4];
  const trim = i % 2 ? "#d6ab86" : coping;
  // Pressed metal cornice and a parapet around a recessed tar roof.
  s.box([0, h - 0.051, 0], [7.47, 0.132, 7.47], trim);
  s.box([0, h + 0.076, 0], [7.372, 0.172, 7.372], cap, undefined, false);
  s.box([0, h + 0.204, 0], [7.78, 0.098, 7.78], trim);
  s.box([0, h + 0.29, 0], [7.68, 0.084, 7.68], cap, undefined, false);
  s.box([0, h + 0.331, 0], [7.24, 0.019, 7.24], "#605c63", undefined, false);
  for (let side = 0; side < 4; side++) {
    s.orient((side * Math.PI) / 2);
    s.box([0, h + 0.402, 3.508], [7.204, 0.159, 0.17], cap, undefined, false);
    s.box([0, h + 0.505, 3.508], [7.243, 0.059, 0.208], trim, undefined, false);
    for (let j = -8; j <= 8; j++) {
      const prominent = j % 4 === 0;
      s.box(
        [j * 0.425, h + (prominent ? -0.017 : 0.077), 3.737],
        [
          prominent ? 0.189 : 0.118,
          prominent ? 0.323 : 0.168,
          prominent ? 0.28 : 0.157,
        ],
        trim,
        undefined,
        false,
      );
    }
  }
  s.orient(((lot % 4) * Math.PI) / 2);
  // Brick chimney and terracotta flue pots.
  const top = h + 1.28 + (i % 3) * 0.193;
  s.box(
    [-2.49, (top + h + 0.35) / 2, -2.36],
    [0.814, top - h - 0.35, 0.642],
    "#9f604a",
  );
  s.box([-2.49, top, -2.36], [0.931, 0.113, 0.73], trim);
  for (const x of [-2.69, -2.286]) {
    s.cylinder([x, top + 0.212, -2.36], 0.236, 0.421, "#b96144");
    s.cylinder([x, top + 0.395, -2.36], 0.266, 0.073, "#c77954");
    s.cylinder([x, top + 0.431, -2.36], 0.193, 0.014, pen);
  }
  if (water) waterTower(s, h + 0.349);
  else {
    // A vented mechanical penthouse with a duct and intake grille.
    s.box([0.814, h + 0.912, 0.315], [2.372, 1.158, 1.945], "#a9a29a");
    s.box([0.814, h + 1.515, 0.315], [2.51, 0.121, 2.06], "#686a75");
    s.box(
      [0.324, h + 0.943, 1.31],
      [0.964, 0.73, 0.063],
      pen,
      undefined,
      false,
    );
    for (let j = 0; j < 8; j++)
      s.box(
        [0.324, h + 0.625 + 0.087 * j, 1.356],
        [0.945, 0.032, 0.076],
        "#949796",
        undefined,
        false,
      );
    s.box([-1.136, h + 0.68, 0.49], [1.66, 0.523, 0.685], "#9da7a9");
    for (const x of [-1.88, -1.19, -0.56])
      s.box(
        [x, h + 0.682, 0.487],
        [0.047, 0.555, 0.735],
        "#595866",
        undefined,
        false,
      );
    s.cylinder([-1.947, h + 0.934, 0.491], 0.379, 1.021, "#7f8d92");
    s.cylinder([-1.947, h + 1.479, 0.491], 0.633, 0.194, steel);
  }
  s.orient(0);
}
