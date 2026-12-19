import { satchel, seams } from "./traveler";
import { handleLens, handleStand } from "./grip";
import { facialFeatures } from "./portrait";
import { workClothes } from "./costume";
import { Group, MathUtils } from "three";
import type { Role } from "./residents";
import { figure, joint } from "./figure";
import { legPose, hipHeight, segment } from "./stride";

const ink = "#282539",
  cream = "#fff1d2";
const navy = "#364057",
  sea = "#297a83",
  gold = "#ffbd4b";

interface CharacterPose {
  angle: number;
  time: number;
  speed?: number;
  phase?: number;
  lift?: number;
  air?: number;
  lead?: number;
  vertical?: number;
  lean?: number;
  gaze?: number;
  engaged?: number;
  speech?: number;
  greeting?: number;
  compression?: number;
  anticipation?: number;
}

const wardrobe = {
  commuter: {
    hair: "#483227",
    skin: "#88503f",
    jacket: "#37435b",
    trim: "#252638",
    denim: "#474957",
  },
  student: {
    hair: "#2a2830",
    skin: "#da986f",
    jacket: "#ad4747",
    trim: "#eab96c",
    denim: "#566476",
  },
  dj: {
    hair: "#292338",
    skin: "#9c5846",
    jacket: "#785691",
    trim: "#ffbd4b",
    denim: "#36445b",
  },
  photo: {
    hair: "#38262d",
    skin: "#d49268",
    jacket: "#b1ceca",
    trim: "#226783",
    denim: "#293454",
  },
  birder: {
    hair: "#c6bab0",
    skin: "#935641",
    jacket: "#698655",
    trim: "#394a3c",
    denim: "#988169",
  },
  sweets: {
    hair: "#b45431",
    skin: "#ffd0a1",
    jacket: "#fff0cb",
    trim: "#be434b",
    denim: "#48758a",
  },
  flowers: {
    hair: "#292837",
    skin: "#e6a280",
    jacket: "#e79183",
    trim: "#537161",
    denim: "#434863",
  },
  artist: {
    hair: "#432e2c",
    skin: "#c07859",
    jacket: "#487c99",
    trim: "#e6b36e",
    denim: "#704d41",
  },
  explorer: {
    hair: "#332d40",
    skin: "#e2a380",
    jacket: "#da6144",
    trim: "#aa473b",
    denim: "#46566b",
  },
  beanie: {
    hair: "#553631",
    skin: "#a7624c",
    jacket: "#e8af53",
    trim: "#a76939",
    denim: "#394355",
  },
  scarf: {
    hair: "#262636",
    skin: "#e7ab87",
    jacket: "#477975",
    trim: "#891f31",
    denim: "#55485d",
  },
};

export type Style = keyof typeof wardrobe;
export function createPlayer(style: Style = "explorer") {
  const { hair, skin, jacket, trim, denim } = wardrobe[style];
  const main = style === "explorer";
  const role: Role | undefined =
    style === "commuter" ||
    style === "student" ||
    style === "beanie" ||
    style === "scarf" ||
    style === "explorer"
      ? undefined
      : style;
  const mesh = new Group();
  const hips = joint(mesh, 0, 0.85, 0);
  const body = joint(hips, 0, 0.075, 0);
  const head = joint(body, 0, 0.47, -0.014);
  const mouth = joint(head, 0, style === "birder" ? 0.039 : 0.046, -0.137);
  const pack = joint(body, 0, 0.302, 0.117);
  const bag = main ? satchel(pack) : undefined;
  const gear =
    role === "photo" || role === "birder" ? joint(body, 0, 0, 0) : undefined;
  const sides = [-1, 1].map((sign) => {
    const eye = joint(head, sign * 0.054, 0.107, -0.128);
    eye.rotation.y = -sign * 0.34;
    const pupil = joint(eye, 0, 0, 0);
    const brow = joint(head, sign * 0.052, 0.141, -0.137);
    brow.rotation.y = eye.rotation.y;
    const arm = joint(body, sign * 0.181, 0.352, 0);
    const elbow = joint(arm, 0, -0.254, 0);
    const strap = gear ? joint(body, sign * 0.116, 0.38, -0.111) : undefined;
    const brush =
      role === "artist" && sign === 1 ? joint(elbow, 0, -0.292, 0) : undefined;
    const thigh = joint(hips, sign * 0.087, 0, 0);
    const knee = joint(thigh, 0, -segment, 0);
    const foot = joint(knee, 0, -segment, 0);
    return {
      sign,
      eye,
      brow,
      pupil,
      arm,
      elbow,
      strap,
      brush,
      thigh,
      knee,
      foot,
    };
  });
  const { oval, form, stroke, finish, coverage } = figure(mesh);

  const expression = facialFeatures(
    style,
    head,
    mouth,
    sides,
    { oval, form, stroke },
    hair,
    skin,
  );
  for (const { sign } of sides) {
    if (main) {
      // Folded headphones with brass pivots
      oval(
        head,
        ink,
        [sign * 0.145, 0.092, 0.002],
        [0.023, 0.055, 0.052],
        0.72,
      );
      oval(head, trim, [sign * 0.167, 0.093, 0.002], [0.014, 0.043, 0.043]);
      oval(head, gold, [sign * 0.181, 0.097, 0.003], [0.005, 0.019, 0.019]);
    }
  }
  if (main)
    for (const { sign } of sides)
      form(
        head,
        ink,
        [
          [0.09, 0.009, 0.021, 0.008, 0.16 * sign],
          [0.175, 0.01, 0.021, 0.009, 0.158 * sign],
          [0.237, 0.01, 0.019, 0.01, 0.135 * sign],
          [0.278, 0.01, 0.019, 0.011, 0.097 * sign],
          [0.303, 0.016, 0.019, 0.012, 0.055 * sign],
          [0.316, 0.028, 0.018, 0.012, 0.023 * sign],
        ],
        0.68,
        10,
      );

  if (style === "student") {
    oval(head, trim, [0, 0.256, 0], [0.166, 0.091, 0.182], 0.75);
    oval(head, trim, [0, 0.192, -0.154], [0.149, 0.015, 0.119], 0.64);
    oval(head, jacket, [0, 0.245, -0.167], [0.038, 0.032, 0.01]);
    oval(body, "#efe3c0", [-0.034, 0.11, 0.171], [0.196, 0.149, 0.077], 0.48);
    oval(body, navy, [-0.03, 0.167, 0.234], [0.186, 0.07, 0.026], 0.44);
    form(body, navy, [
      [-0.003, 0.023, 0.023, -0.139, 0.149],
      [0.118, 0.023, 0.018, -0.138, 0.081],
      [0.288, 0.022, 0.02, -0.117, -0.06],
      [0.378, 0.025, 0.018, -0.111, -0.133],
      [0.407, 0.023, 0.026, -0.043, -0.139],
    ]);
  }
  if (style === "commuter") {
    oval(body, cream, [0, 0.318, -0.11], [0.085, 0.084, 0.024], 0.63);
    form(
      body,
      "#bc5148",
      [
        [0.021, 0.012, 0.006, -0.145],
        [0.061, 0.038, 0.008, -0.14],
        [0.31, 0.02, 0.015, -0.128],
        [0.382, 0.026, 0.018, -0.11],
      ],
      0.51,
    );
    const arm = sides[1].elbow;
    oval(arm, "#443437", [0.012, -0.382, 0], [0.029, 0.059, 0.093], 0.45);
    oval(arm, "#814932", [0.02, -0.535, 0], [0.078, 0.146, 0.209], 0.42);
    oval(arm, "#b9794c", [0.09, -0.48, 0], [0.017, 0.082, 0.206], 0.39);
    oval(arm, gold, [0.11, -0.556, 0], [0.008, 0.028, 0.028], 0.43);
  }
  if (style === "beanie") {
    oval(head, navy, [0, 0.226, 0], [0.165, 0.123, 0.178], 0.76);
    oval(head, sea, [0, 0.2, 0], [0.173, 0.036, 0.181], 0.55);
    oval(head, cream, [0, 0.35, 0], [0.046, 0.043, 0.044]);
  }
  if (style === "scarf" || style === "flowers") {
    oval(head, hair, [0, 0.26, 0.136], [0.086, 0.083, 0.098]);
    oval(body, trim, [0, 0.423, 0], [0.177, 0.071, 0.145], 0.72);
    oval(body, trim, [0.097, 0.274, -0.128], [0.049, 0.155, 0.022], 0.55);
  }
  if (role)
    workClothes(role, { oval, form }, head, body, sides, gear, hair, trim);
  form(body, skin, [
    [0.35, 0.072, 0.067],
    [0.504, 0.064, 0.06, -0.02],
  ]);
  oval(hips, denim, [0, 0.009, 0], [0.18, 0.109, 0.118], 0.66);
  // Windbreaker with a dropped shoulder and folds above the ribbed hem.
  form(
    body,
    jacket,
    [
      [-0.101, 0.172, 0.119],
      [-0.062, 0.18, 0.127],
      [0.003, 0.195, 0.144, 0.006],
      [0.029, 0.185, 0.14],
      [0.053, 0.189, 0.134],
      [0.196, 0.161, 0.113],
      [0.312, 0.192, 0.119],
      [0.356, 0.198, 0.11],
      [0.39, 0.156, 0.104],
      [0.41, 0.082, 0.073],
    ],
    0.86,
    18,
  );
  oval(body, trim, [0, -0.078, 0], [0.181, 0.032, 0.125], 0.44);
  oval(body, trim, [0, 0.382, 0.071], [0.208, 0.074, 0.113], 0.71);
  oval(body, jacket, [0, 0.414, 0.062], [0.207, 0.047, 0.114], 0.72);
  oval(body, cream, [0, 0.36, -0.082], [0.063, 0.052, 0.028]);
  form(
    body,
    ink,
    [
      [-0.09, 0.006, 0.005, -0.132],
      [0.015, 0.006, 0.005, -0.142],
      [0.18, 0.006, 0.004, -0.115],
      [0.343, 0.006, 0.004, -0.121],
    ],
    1,
    6,
  );
  oval(body, cream, [-0.092, 0.269, -0.111], [0.032, 0.023, 0.006], 0.52);
  if (main) {
    for (const { sign } of sides) {
      form(
        body,
        navy,
        [
          [0.085, 0.017, 0.02, 0.048, sign * 0.165],
          [0.168, 0.021, 0.021, -0.08, sign * 0.146],
          [0.307, 0.025, 0.022, -0.096, sign * 0.138],
          [0.376, 0.026, 0.035, -0.07, sign * 0.134],
          [0.414, 0.027, 0.085, 0.011, sign * 0.132],
        ],
        0.54,
      );
      oval(
        body,
        cream,
        [sign * 0.134, 0.235, -0.11],
        [0.018, 0.013, 0.006],
        0.41,
      );
    }
    bag?.draw({ oval, form, stroke });
  }
  for (const { sign, arm, elbow, thigh, knee, foot } of sides) {
    if (main) seams({ stroke }, body, head, sign, elbow, thigh, arm);
    // Oversized sleeves, with a separate bend at each elbow.
    form(arm, jacket, [
      [-0.274, 0.066, 0.072],
      [-0.214, 0.078, 0.08],
      [-0.146, 0.074, 0.079],
      [-0.063, 0.085, 0.09],
      [-0.015, 0.08, 0.082],
      [0.031, 0.058, 0.061],
      [0.048, 0.018, 0.019],
    ]);
    form(arm, cream, [
      [-0.16, 0.081, 0.085],
      [-0.127, 0.081, 0.086],
    ]);
    form(elbow, jacket, [
      [-0.222, 0.049, 0.052],
      [-0.187, 0.061, 0.066],
      [-0.152, 0.072, 0.075],
      [-0.134, 0.068, 0.064],
      [-0.056, 0.074, 0.078],
      [0.002, 0.072, 0.069],
      [0.035, 0.05, 0.046],
    ]);
    oval(elbow, trim, [0, -0.219, 0], [0.055, 0.032, 0.053], 0.61);
    oval(elbow, skin, [0, -0.288, 0], [0.033, 0.062, 0.044], 0.74);
    oval(elbow, skin, [-sign * 0.026, -0.28, -0.038], [0.016, 0.035, 0.018]);
    for (let j = 0; j < 3; j++)
      oval(
        elbow,
        skin,
        [0, -0.332 + j * 0.005, -0.024 + j * 0.024],
        [0.023, 0.032, 0.013],
        0.9,
        8,
      );

    form(
      thigh,
      denim,
      [
        [-0.368, 0.094, 0.105, -0.007],
        [-0.332, 0.096, 0.106, -0.004],
        [-0.205, 0.088, 0.106],
        [-0.1, 0.097, 0.121],
        [0.02, 0.091, 0.105],
        [0.057, 0.071, 0.075],
      ],
      0.72,
    );
    if (!main) {
      form(
        knee,
        denim,
        [
          [-0.373, 0.072, 0.076],
          [-0.297, 0.067, 0.081],
          [-0.142, 0.076, 0.091],
          [0.018, 0.091, 0.103],
          [0.09, 0.087, 0.095],
        ],
        0.79,
      );
    } else {
      oval(
        thigh,
        navy,
        [sign * 0.089, -0.227, 0.011],
        [0.022, 0.084, 0.079],
        0.38,
      );
      oval(
        thigh,
        "#59677a",
        [sign * 0.101, -0.182, 0.011],
        [0.021, 0.027, 0.083],
        0.39,
      );
      form(knee, skin, [
        [-0.326, 0.035, 0.042],
        [-0.213, 0.048, 0.052, 0.008],
        [-0.129, 0.06, 0.066, 0.01],
        [-0.04, 0.056, 0.064],
        [0.024, 0.062, 0.065],
        [0.09, 0.067, 0.078],
      ]);
      form(knee, cream, [
        [-0.394, 0.041, 0.046],
        [-0.255, 0.051, 0.052],
        [-0.229, 0.054, 0.054],
      ]);
      for (const y of [-0.256, -0.278])
        form(
          knee,
          trim,
          [
            [y, 0.052, 0.054],
            [y + 0.009, 0.053, 0.055],
          ],
          1,
          12,
        );
    }
    form(
      foot,
      ink,
      [
        [-0.094, 0.065, 0.143, -0.061],
        [-0.071, 0.069, 0.145, -0.061],
        [-0.054, 0.068, 0.142, -0.061],
      ],
      0.68,
    );
    oval(foot, cream, [0, -0.051, -0.062], [0.069, 0.023, 0.145], 0.51);
    form(
      foot,
      navy,
      [
        [-0.041, 0.068, 0.142, -0.061],
        [-0.01, 0.066, 0.139, -0.06],
        [0.011, 0.059, 0.083, -0.016],
        [0.066, 0.055, 0.066, 0.005],
      ],
      0.68,
    );
    oval(foot, cream, [0, -0.018, -0.153], [0.064, 0.026, 0.054], 0.71);
    oval(foot, gold, [0, 0.013, 0.069], [0.038, 0.023, 0.008], 0.43);
    for (let i = 0; i < 3; i++)
      oval(
        foot,
        cream,
        [0, 0.016 - i * 0.01, -0.081 - i * 0.019],
        [0.042, 0.006, 0.009],
      );
  }
  const skeleton = finish();

  function draw({
    angle,
    time,
    speed = 0,
    phase = 0,
    lift = 0,
    air = 0,
    lead = 1,
    vertical = 0,
    lean = 0,
    gaze = 0,
    engaged = 0,
    speech = 0,
    greeting = 0,
    compression = 0,
    anticipation = 0,
  }: CharacterPose) {
    const amount = MathUtils.smoothstep(speed, 0, 1.42);
    const run = MathUtils.smoothstep(speed, 2.25, 4.4);

    const cycle = phase * Math.PI * 2;
    const bounce = Math.cos(2 * cycle) * amount * (1 - air);
    const swing = Math.sin(cycle) * amount * (1 - air);
    const breath = Math.sin(time * 2.36);
    const rest = (1 - amount) * (1 - air);
    const balance = rest * (0.016 + 0.017 * Math.sin(time * 1.37));
    const shift = balance - 0.026 * swing;
    hips.position.set(
      shift * Math.cos(angle),
      lift + MathUtils.lerp(hipHeight(phase, speed, compression), 0.812, air),
      shift * Math.sin(angle),
    );
    const twist = Math.cos(cycle - 0.15) * amount * (1 - air);
    hips.rotation.set(0, -angle - 0.056 * twist, 0);
    body.rotation.set(
      -0.038 -
        0.18 * run -
        0.085 * air +
        0.011 * breath -
        compression * 1.15 -
        anticipation,
      0.157 * twist + 1.7 * balance,
      0.041 * swing + lean + 0.86 * balance,
    );
    head.rotation.set(
      0.08 +
        0.11 * run +
        0.029 * Math.sin(time * 9) * speech -
        0.02 * bounce -
        0.027 * air * vertical,
      -gaze - 0.067 * twist + 0.063 * Math.sin(time * 1.2) * (1 - amount),
      -0.67 * body.rotation.z,
    );
    expression(time, gaze, engaged, speech, amount);
    pack.position.y =
      0.303 +
      0.004 * breath -
      0.012 * Math.cos(2 * cycle - 0.64) * amount * (1 - air) +
      0.14 * compression +
      0.0038 * air * vertical;
    pack.rotation.set(
      0.04 + 0.024 * bounce + 0.019 * air * vertical,
      0.036 * swing,
      0.033 * swing,
    );
    bag?.move(time, swing, bounce, lean, air * vertical);
    const task = 1 - engaged;
    const study =
      role === "photo" || role === "birder"
        ? task * MathUtils.smoothstep(Math.cos(time * 1.07), -0.16, 0.54)
        : 0;
    const spin = role === "dj" ? task : 0;
    body.rotation.x -= 0.18 * spin;
    body.rotation.z += 0.035 * spin * Math.sin(time * 5.55);
    head.rotation.x -=
      spin * (0.32 + 0.074 * Math.sin(time * 11)) +
      (role === "artist" ? 0.15 * task : 0);
    head.rotation.z += 0.056 * speech * Math.sin(time * 3.2);
    head.rotation.y += study * 0.134 * Math.sin(time * 1.7);
    for (const { sign, arm, elbow, thigh, knee, foot } of sides) {
      const leg = legPose(phase, speed, sign, air, vertical, compression, lead);
      thigh.rotation.set(leg.hip, 0, sign * 0.016 - balance / 0.775);

      knee.rotation.x = leg.knee;
      foot.rotation.set(
        leg.ankle,
        -sign * (0.09 + rest * 0.042),
        balance / 0.775,
      );
      arm.rotation.set(
        -0.11 -
          leg.arm -
          0.183 * run +
          0.035 * breath +
          sign * (rest * 0.084 - lead * air * 0.816),
        -sign * (0.084 * amount + 0.153 * run),
        sign * (0.123 + 0.084 * amount + 0.63 * air + rest * 0.018 * breath),
      );
      elbow.rotation.x =
        0.214 +
        0.21 * amount +
        0.98 * run -
        0.27 * air * run -
        0.21 * leg.arm +
        0.106 * rest * (0.5 - sign * 0.5);
      elbow.rotation.z = 0;
      if (style === "commuter" && sign === 1) {
        arm.rotation.x *= 0.32;
        arm.rotation.z = 0.18;
        elbow.rotation.x = 0.09;
      }
      if (role) {
        const beat = Math.sin(time * 5.55);
        const sweep = Math.sin(time * 2.66 + sign);
        const hand = (
          reach: number,
          bend: number,
          side: number,
          curl = 0,
          weight = 1,
        ) => {
          arm.rotation.x = MathUtils.lerp(arm.rotation.x, reach, weight);
          arm.rotation.z = MathUtils.lerp(arm.rotation.z, side * sign, weight);
          elbow.rotation.x = MathUtils.lerp(elbow.rotation.x, bend, weight);
          elbow.rotation.z = MathUtils.lerp(
            elbow.rotation.z,
            curl * sign,
            weight,
          );
        };
        if (
          (role === "flowers" && sign === -1) ||
          (role === "artist" && sign === -1)
        )
          hand(0.035 + 0.066 * sweep, 1.55 + 0.04 * sweep, 0.279, -0.138);
        if (role === "sweets" && sign === 1)
          hand(-0.14 + 0.05 * sweep, 1.28 + 0.05 * sweep, 0.39, 0.019);
        // Keep the occupied hand on the prop. A greeting settles into smaller
        // palm-up gestures during conversation.
        if (
          sign === (role === "sweets" ? -1 : 1) &&
          !gear &&
          role !== "artist"
        ) {
          hand(
            0.22 + 0.13 * sweep,
            1.14 + 0.25 * beat,
            0.35 + 0.14 * sweep,
            -0.16,
            speech,
          );
          hand(1.23, 1.48, 0.78, 0.41 * Math.sin(time * 15), greeting);
        }
      }
    }
    if (gear) handleLens(gear, head, sides, role === "photo", study);
    else if (role) handleStand(role, hips, body, sides, time, task);
  }
  return {
    mesh,
    pack,
    draw,
    coverage,
    earn: bag?.earn,
    dispose: () => skeleton.dispose(),
  };
}
