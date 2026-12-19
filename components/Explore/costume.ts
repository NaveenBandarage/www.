import type { Bone } from "three";
import type { figure } from "./figure";
import type { Role } from "./residents";

type Tailor = Pick<ReturnType<typeof figure>, "oval" | "form">;
interface Sleeve {
  sign: number;
  elbow: Bone;
  strap?: Bone;
  brush?: Bone;
}

const night = "#292738",
  paper = "#fff0cb",
  cherry = "#c74043",
  yellow = "#ffc74c";

export function workClothes(
  role: Role,
  { oval, form }: Tailor,
  head: Bone,
  body: Bone,
  sides: Sleeve[],
  gear: Bone | undefined,
  hair: string,
  trim: string,
) {
  const right = sides[1].elbow;
  const left = sides[0].elbow;
  if (role === "dj") {
    // Five-panel cap worn backwards, padded headphones and cord.
    oval(head, night, [0, 0.24, 0], [0.166, 0.094, 0.183], 0.78);
    oval(head, trim, [0, 0.206, 0.15], [0.146, 0.014, 0.123], 0.66);
    oval(head, trim, [0, 0.334, 0.008], [0.022, 0.012, 0.022]);
    oval(head, paper, [0, 0.219, -0.171], [0.062, 0.025, 0.009], 0.42);
    for (const { sign } of sides) {
      oval(head, night, [0.151 * sign, 0.107, 0.01], [0.038, 0.067, 0.064]);
      oval(head, paper, [0.18 * sign, 0.107, 0.01], [0.017, 0.048, 0.046]);
      oval(head, cherry, [0.196 * sign, 0.107, 0.01], [0.006, 0.018, 0.019]);
    }
    form(
      body,
      night,
      [
        [0.105, 0.006, 0.006, -0.124, 0.092],
        [0.185, 0.006, 0.006, -0.13, 0.156],
        [0.358, 0.006, 0.006, -0.12, 0.2],
        [0.54, 0.006, 0.006, -0.023, 0.164],
      ],
      1,
      6,
    );
    oval(body, yellow, [-0.01, 0.255, -0.124], [0.076, 0.08, 0.007]);
    oval(body, night, [-0.01, 0.255, -0.129], [0.043, 0.044, 0.007]);
  }
  if (role === "birder" || role === "photo") {
    if (role === "birder") {
      oval(head, "#a68c5c", [0, 0.203, 0], [0.242, 0.027, 0.263], 0.65);
      oval(head, "#ccae7d", [0, 0.264, 0], [0.164, 0.102, 0.17], 0.69);
      oval(head, trim, [0, 0.24, 0], [0.168, 0.019, 0.171], 0.62);
      for (const { sign } of sides) {
        form(head, hair, [
          [0.05, 0.01, 0.006, -0.132, sign * 0.039],
          [0.056, 0.023, 0.011, -0.138, sign * 0.022],
          [0.063, 0.019, 0.01, -0.141, sign * 0.018],
          [0.068, 0.01, 0.006, -0.141, sign * 0.013],
        ]);
        oval(
          body,
          trim,
          [0.094 * sign, 0.118, -0.114],
          [0.073, 0.077, 0.028],
          0.4,
        );
        oval(
          body,
          "#b5ad73",
          [0.094 * sign, 0.18, -0.134],
          [0.073, 0.023, 0.014],
          0.43,
        );
      }
    } else {
      for (const { sign } of sides) {
        oval(
          head,
          hair,
          [0.113 * sign, 0.092, 0.089],
          [0.066, 0.165, 0.094],
          0.85,
        );
        oval(head, yellow, [0.139 * sign, 0.065, -0.024], [0.01, 0.026, 0.013]);
      }
      oval(head, "#d58a3b", [0, 0.255, 0], [0.181, 0.086, 0.18], 0.72);
      oval(head, night, [0, 0.34, 0], [0.016, 0.016, 0.017]);
    }
    for (const { sign, strap } of sides) {
      if (strap) {
        form(
          strap,
          night,
          [
            [-0.33, 0.008, 0.006],
            [0, 0.012, 0.008],
          ],
          0.62,
          7,
        );
        oval(strap, "#b19459", [0, -0.235, 0], [0.014, 0.017, 0.01], 0.42);
      }
      form(body, night, [
        [0.375, 0.012, 0.012, -0.111, 0.116 * sign],
        [0.384, 0.013, 0.013, -0.103, 0.119 * sign],
        [0.417, 0.011, 0.011, -0.055, 0.079 * sign],
      ]);
    }
    if (!gear) return;
    if (role === "photo") {
      oval(gear, night, [0, 0, 0], [0.124, 0.083, 0.051], 0.38);
      oval(gear, "#b5c6bf", [0, 0.055, -0.004], [0.123, 0.028, 0.05], 0.36);
      oval(gear, night, [0, 0.089, -0.008], [0.039, 0.023, 0.046], 0.36);
      oval(gear, night, [0, 0, -0.068], [0.066, 0.065, 0.06], 0.49);
      oval(gear, "#819eac", [0, 0, -0.119], [0.049, 0.05, 0.015]);
      oval(gear, "#324356", [0, 0, -0.131], [0.036, 0.036, 0.008]);
      oval(gear, paper, [-0.02, 0.015, -0.139], [0.011, 0.011, 0.003]);
    } else {
      oval(gear, night, [0, 0, -0.017], [0.06, 0.021, 0.029]);
      for (const { sign } of sides) {
        const x = 0.058 * sign;
        oval(gear, night, [x, 0, 0], [0.053, 0.055, 0.098], 0.65);
        oval(gear, "#4a5855", [x, 0, -0.047], [0.061, 0.064, 0.062], 0.6);
        oval(gear, "#7caab3", [x, 0, -0.109], [0.049, 0.049, 0.009]);
        oval(gear, paper, [x + 0.014, 0.018, -0.117], [0.012, 0.011, 0.005]);
      }
    }
  }
  if (role === "sweets") {
    // Bent paper soda cap and a red bow tie.
    form(
      head,
      paper,
      [
        [0.19, 0.17, 0.177],
        [0.248, 0.168, 0.184],
        [0.345, 0.103, 0.158],
        [0.359, 0.024, 0.146],
      ],
      0.48,
    );
    form(
      head,
      cherry,
      [
        [0.194, 0.174, 0.182],
        [0.217, 0.174, 0.186],
      ],
      0.48,
    );
    for (const { sign } of sides) {
      oval(
        body,
        trim,
        [sign * 0.045, 0.365, -0.124],
        [0.042, 0.035, 0.018],
        0.57,
      );
      for (let i = 1; i <= 3; i++)
        form(body, trim, [
          [-0.07, 0.01, 0.007, -0.13, i * sign * 0.039],
          [0.006, 0.01, 0.008, -0.144, i * sign * 0.039],
          [0.167, 0.01, 0.008, -0.112, i * sign * 0.039],
          [0.323, 0.01, 0.008, -0.114, i * sign * 0.039],
        ]);
    }
    // Stick points up with forearm rotated forward.
    oval(right, paper, [0, -0.293, -0.125], [0.008, 0.008, 0.181], 0.55);
    for (let j = 0; j < 5; j++) {
      const v = j * Math.PI * 0.4;
      oval(
        right,
        j % 2 ? "#faadc3" : "#fdcdd0",
        [0.049 * Math.sin(v), -0.286 + 0.058 * Math.cos(v), -0.312 - j * 0.026],
        [0.102, 0.1, 0.144],
      );
    }
  }
  if (role === "flowers" || role === "artist") {
    const apron = role === "flowers" ? trim : "#e6c699";
    form(
      body,
      apron,
      [
        [-0.194, 0.19, 0.061, -0.107],
        [-0.071, 0.194, 0.06, -0.113],
        [0.095, 0.179, 0.052, -0.096],
        [0.203, 0.128, 0.036, -0.099],
        [0.31, 0.112, 0.029, -0.101],
      ],
      0.59,
    );
    oval(body, "#614849", [0, 0.073, -0.151], [0.101, 0.058, 0.009], 0.48);
    for (const { sign } of sides)
      form(body, apron, [
        [0.27, 0.021, 0.015, -0.118, 0.084 * sign],
        [0.35, 0.023, 0.014, -0.121, 0.116 * sign],
        [0.41, 0.02, 0.025, -0.059, 0.094 * sign],
      ]);
  }
  if (role === "flowers") {
    for (let i = 0; i < 7; i++) {
      const x = Math.sin(i * 2.6) * 0.084,
        y = Math.cos(i * 2.6) * 0.078;
      const flower = ["#f55945", "#fda5a2", paper][i % 3];
      for (let k = 0; k < 4; k++)
        oval(
          left,
          flower,
          [
            x + Math.sin(k * 1.57) * 0.032,
            -0.27 + y + 0.029 * Math.cos(k * 1.57),
            -0.238 - i * 0.012,
          ],
          [0.038, 0.042, 0.04],
          1,
          8,
        );
      oval(
        left,
        yellow,
        [x, -0.27 + y, -0.27 - i * 0.012],
        [0.022, 0.024, 0.021],
        1,
        8,
      );
      oval(
        left,
        "#497649",
        [x * 0.54, -0.27 + y * 0.54, -0.134],
        [0.026, 0.029, 0.102],
        1,
        8,
      );
    }
    oval(head, "#ff9a63", [0.118, 0.215, -0.08], [0.046, 0.048, 0.031]);
  }
  if (role === "artist") {
    oval(head, night, [0.019, 0.258, 0], [0.189, 0.099, 0.197], 0.81);
    oval(head, night, [0.038, 0.354, 0], [0.012, 0.022, 0.012]);
    oval(head, cherry, [0, 0.202, 0], [0.166, 0.022, 0.18], 0.51);
    oval(left, "#daaf7c", [0.044, -0.36, -0.009], [0.136, 0.173, 0.013]);
    const colors = [cherry, "#2f7292", "#f9ce43", paper];
    colors.forEach((tone, i) => {
      oval(
        left,
        tone,
        [
          0.048 + 0.09 * Math.sin(i * 1.41),
          -0.36 + 0.125 * Math.cos(i * 1.41),
          -0.025,
        ],
        [0.025, 0.024, 0.011],
      );
      oval(
        body,
        tone,
        [0.08 * Math.sin(i * 1.3), 0.02 + i * 0.055, -0.151],
        [0.018, 0.012, 0.008],
      );
    });
    const brush = sides[1].brush;
    if (brush) {
      oval(brush, night, [0, -0.055, 0], [0.012, 0.158, 0.012], 0.78);
      oval(brush, "#e8c362", [0, -0.163, 0], [0.017, 0.029, 0.017], 0.55);
      oval(brush, cherry, [0, -0.194, 0], [0.019, 0.037, 0.022]);
    }
  }
}
