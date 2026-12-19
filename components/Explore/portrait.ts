import type { Bone } from "three";
import type { figure } from "./figure";
import type { Style } from "./player";

interface Eye {
  sign: number;
  eye: Bone;
  pupil: Bone;
  brow: Bone;
}
const ink = "#282539";

export function facialFeatures(
  style: Style,
  head: Bone,
  mouth: Bone,
  sides: Eye[],
  {
    form,
    oval,
    stroke,
  }: Pick<ReturnType<typeof figure>, "form" | "oval" | "stroke">,
  hair: string,
  skin: string,
) {
  const closeCrop =
    style === "birder" ||
    style === "commuter" ||
    style === "dj" ||
    style === "artist";
  const swept = style === "photo" || style === "scarf" || style === "flowers";
  const cheerful =
    style === "flowers" || style === "sweets" || style === "student";
  const older = style === "birder";
  const glasses = style === "artist" || style === "commuter";
  const round = cheerful || style === "beanie";
  head.scale.set(
    older ? 0.994 : style === "artist" ? 1.08 : swept ? 0.955 : 1,
    older ? 1.044 : round ? 0.969 : 1,
    1,
  );
  // Chin, cheeks, temples and the swept-back hairline, relative to the neck.
  form(
    head,
    skin,
    [
      [0.004, older ? 0.047 : 0.025, 0.028, -0.087],
      [0.022, closeCrop ? 0.081 : 0.066, 0.075, -0.059],
      [0.061, round || older ? 0.115 : 0.105, 0.112, -0.03],
      [0.113, 0.127, 0.13, -0.012],
      [0.19, 0.131, 0.134],
      [0.245, 0.093, 0.105],
      [0.271, 0.049, 0.061],
    ],
    0.9,
    24,
  );
  form(
    head,
    hair,
    [
      [0.037, 0.053, 0.049, 0.085],
      [0.055, 0.112, 0.083, 0.065],
      [0.106, 0.145, 0.104, 0.062],
      [0.177, 0.152, 0.154, 0.012],
      [0.218, 0.148, 0.159],
      [0.26, 0.125, 0.141, 0.006],
      [0.292, 0.081, 0.097, 0.012],
      [0.305, 0.031, 0.043, 0.016],
    ],
    0.93,
    24,
  );
  // Asymmetric tufts break up the head contour from every camera angle.
  if (!closeCrop)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const x = 0.116 * Math.sin(a),
        z = 0.119 * Math.cos(a);
      const low =
        z < -0.045
          ? 0.156 + 0.018 * Math.cos(i * 5)
          : (swept ? 0.003 : 0.034) + 0.025 * Math.sin(i * 1.6);
      form(
        head,
        hair,
        [
          [low, 0.003, 0.003, z * 1.18, x * 1.19 - 0.018],
          [low + 0.041, 0.032, 0.031, z * 1.14, x * 1.1],
          [0.192, 0.05, 0.044, z * 0.91, x * 0.93],
          [0.252, 0.03, 0.028, z * 0.66, x * 0.7],
        ],
        1,
        8,
      );
    }
  if (style === "dj") {
    for (let j = 0; j < 9; j++) {
      const t = j * 0.35 - 1.4;
      oval(
        head,
        hair,
        [
          0.116 * Math.sin(t),
          0.16 + 0.014 * Math.cos(j * 2),
          -0.111 * Math.cos(t),
        ],
        [0.037, 0.038, 0.036],
        1,
        9,
      );
    }
  } else if (!closeCrop) {
    for (const x of [-0.095, -0.065, -0.024, 0.029, 0.074, 0.096]) {
      const dir = swept ? Math.sign(x) : -1;
      const low = swept
        ? 0.184 - 0.071 * Math.pow(Math.abs(x) * 10, 2)
        : style === "sweets"
          ? 0.147 + Math.sin(x * 132) * 0.007
          : style === "beanie"
            ? 0.153
            : 0.156 + 0.019 * Math.sin(x * 54);
      const z = -0.151 + x * x * 3.9;
      form(
        head,
        hair,
        [
          [low, 0.002, 0.003, z, x + dir * 0.022],
          [low + 0.024, 0.021, 0.014, z + 0.003, x + dir * 0.009],
          [0.21, 0.037, 0.031, z + 0.017, x],
          [0.252, 0.031, 0.027, z + 0.044, x - dir * 0.014],
        ],
        1,
        9,
      );
    }
  } else {
    for (const sign of [-1, 1]) {
      form(head, hair, [
        [0.062, 0.013, 0.012, -0.038, sign * 0.128],
        [0.142, 0.023, 0.061, -0.018, sign * 0.123],
        [0.196, 0.037, 0.066, 0.011, sign * 0.108],
      ]);
    }
  }
  if (style === "explorer") {
    stroke(head, "#211d30", 0.014, [
      [-0.152, 0.179, -0.002],
      [-0.126, 0.261, 0.001],
      [-0.069, 0.301, 0.006],
      [0, 0.312, 0.008],
      [0.071, 0.301, 0.006],
      [0.126, 0.261, 0.001],
      [0.152, 0.179, -0.002],
    ]);
    for (const k of [-1, 1]) {
      stroke(head, "#564357", 0.005, [
        [k * 0.018, 0.239, 0.151],
        [k * 0.035, 0.229, 0.157],
        [k * 0.046, 0.217, 0.154],
      ]);
      stroke(head, "#211e31", 0.004, [
        [k * 0.066, 0.158, 0.161],
        [k * 0.045, 0.097, 0.165],
        [k * 0.043, 0.054, 0.157],
      ]);
    }
    // A loose lock swept to one side and a tousled nape.
    form(
      head,
      hair,
      [
        [0.237, 0.056, 0.055, 0.038, 0.021],
        [0.287, 0.059, 0.036, 0.022, 0.024],
        [0.311, 0.037, 0.013, 0.026, 0.01],
        [0.324, 0.004, 0.005, 0.03, -0.029],
      ],
      1,
      9,
    );
    for (const k of [-1, 1]) {
      form(
        head,
        hair,
        [
          [0.014, 0.005, 0.004, 0.131, 0.061 * k],
          [0.054, 0.032, 0.02, 0.128, 0.043 * k],
          [0.113, 0.051, 0.033, 0.12, 0.041 * k],
        ],
        1,
        9,
      );
    }
  }
  for (const { sign, eye, pupil, brow } of sides) {
    oval(head, skin, [sign * 0.125, 0.089, 0.007], [0.025, 0.034, 0.022]);
    oval(head, "#b56757", [sign * 0.144, 0.09, -0.002], [0.006, 0.016, 0.012]);
    eye.rotation.z =
      sign * (older ? -0.126 : cheerful ? -0.075 : swept ? 0.11 : 0.045);
    eye.scale.x = older ? 0.91 : cheerful ? 1.063 : 1;
    oval(eye, "#fff9e7", [0, 0, -0.003], [0.026, 0.014, 0.005], 1, 10);
    oval(pupil, ink, [0, 0.002, -0.009], [0.013, 0.015, 0.004], 1, 10);
    oval(
      pupil,
      style === "photo" || style === "artist" ? "#50918a" : "#a46444",
      [0, -0.005, -0.012],
      [0.007, 0.004, 0.001],
      1,
      8,
    );
    oval(
      pupil,
      "#fffcdf",
      [-0.005, 0.008, -0.013],
      [0.0036, 0.0037, 0.0015],
      1,
      7,
    );
    form(
      eye,
      ink,
      [
        [0.008, 0.033, 0.004, -0.008, sign * 0.003],
        [0.014, 0.031, 0.004, -0.008, sign * 0.004],
        [0.018, 0.014, 0.003, -0.006, -sign * 0.002],
      ],
      1,
      9,
    );
    if (swept)
      form(
        eye,
        ink,
        [
          [0.009, 0.005, 0.003, -0.009, sign * 0.024],
          [0.019, 0.002, 0.001, -0.009, sign * 0.034],
        ],
        1,
        6,
      );
    form(
      brow,
      style === "birder" ? "#d2c1a5" : hair,
      [
        [-0.004, 0.022, 0.004, -0.002],
        [0.002, 0.03, 0.004, -0.002, sign * 0.002],
        [closeCrop ? 0.012 : 0.006, 0.014, 0.003, -0.002, sign * 0.006],
      ],
      0.8,
      9,
    );
    if (style === "sweets" || style === "explorer" || style === "student")
      for (let i = 0; i < 3; i++) {
        const a = 0.058 + 0.011 * i;
        oval(
          head,
          "#a85543",
          [a * sign, 0.078 - 0.003 * (i % 2), -0.129 + 0.007 * i],
          [0.0024, 0.0023, 0.002],
          1,
          6,
        );
      }
    if (glasses) {
      // Open frames, curved towards the sides of the face.
      const rx = 0.042,
        ry = style === "artist" ? 0.039 : 0.031;
      stroke(
        head,
        ink,
        0.0038,
        Array.from({ length: 25 }, (_, j) => {
          const a = (j * Math.PI) / 12;
          const x = 0.054 + rx * Math.sin(a);
          return [x * sign, 0.108 - ry * Math.cos(a), -0.171 + x * 0.31];
        }),
      );
      stroke(head, ink, 0.0038, [
        [0.096 * sign, 0.111, -0.141],
        [0.12 * sign, 0.111, -0.118],
        [0.141 * sign, 0.111, 0.007],
      ]);
    }
  }
  if (glasses) oval(head, ink, [0, 0.113, -0.166], [0.017, 0.004, 0.004]);
  form(head, skin, [
    [0.068, 0.012, 0.008, -0.138],
    [0.077, 0.012, older ? 0.024 : 0.015, -0.141],
    [0.104, 0.007, 0.006, -0.138],
  ]);
  const lip =
    style === "commuter" || style === "dj" || style === "birder"
      ? "#391f2a"
      : "#70303c";
  oval(mouth, lip, [0, 0, 0], [0.017, 0.0037, 0.005]);
  for (const sign of [-1, 1]) {
    form(
      mouth,
      lip,
      [
        [-0.002, 0.005, 0.003, -0.001, 0.012 * sign],
        [0.002, 0.005, 0.003, -0.001, 0.016 * sign],
        [0.006, 0.001, 0.002, 0.002, 0.023 * sign],
      ],
      1,
      7,
    );
  }

  const aperture = older
    ? 0.66
    : style === "commuter"
      ? 0.8
      : cheerful
        ? 1.1
        : 0.96;
  return (
    time: number,
    gaze: number,
    attention: number,
    speech: number,
    moving: number,
  ) => {
    const blink = Math.min(1, Math.abs(((time + 1.9) % 4.57) - 2.28) * 14);
    const smile = attention * (0.66 + 0.34 * Math.sin(time * 2));
    const glance =
      0.005 *
      Math.tanh(6 * Math.sin(time * 1.06)) *
      (1 - attention) *
      (1 - moving);
    mouth.scale.x = 0.92 + 0.3 * smile + 0.084 * speech * Math.cos(time * 12);
    // Group syllables into short phrases. Leave little rests between them.
    const phrase = 0.7 + 0.3 * Math.sin(time * 5.1);
    const vowel = 0.5 + 0.5 * Math.sin(time * 21 + 1.4 * Math.sin(time * 3.6));
    mouth.scale.y = 0.85 + speech * phrase * (0.14 + 2.7 * vowel);
    mouth.rotation.z = smile * 0.035;
    for (const { sign, eye, pupil, brow } of sides) {
      pupil.position.x = -0.002 * sign + glance + gaze * 0.014;
      eye.scale.y = 0.12 + blink * (aperture - 0.12 - 0.165 * smile);
      brow.position.y =
        0.137 +
        0.006 * smile +
        0.004 * speech * Math.sin(time * 7 + sign) +
        0.003 * Math.sin(time * 2.1);
      brow.rotation.z =
        sign * ((older ? -0.13 : 0.012) + 0.17 * speech * Math.cos(time * 4.1));
    }
  };
}
