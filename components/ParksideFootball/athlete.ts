import { teams, type Player } from "./game";

// Project a small articulated figure in local coordinates. The feet, knees,
// elbows and hands rotate with the player's heading as they change direction.
export function athlete(
  c: CanvasRenderingContext2D,
  p: Player,
  i: number,
  blue: boolean,
  opponent: number,
  carrying: boolean,
  dive: boolean,
  catching: number,
  throwing: number,
  helmet = false,
  stance = false,
  defense = false,
) {
  const look = blue ? i % 5 : (i + 2 + opponent) % 5;
  const skin = ["#bc693e", "#ffbe82", "#874425", "#ed9855", "#ffd09a"][look];
  const hair = (
    blue
      ? ["#402537", "#e88430", "#281c27", "#512d20", "#502612"]
      : ["#352025", "#a8391b", "#2a1b30", "#783d29", "#c76c23"]
  )[look];
  const rival = teams[opponent];
  const dark = "#15182a",
    light = "#fff9e5",
    kit = blue ? "#2172f2" : rival.kit,
    shade = blue ? "#153ba4" : rival.shade,
    trim = blue ? "#66dfff" : rival.trim;
  const dir = Math.sin(p.heading),
    facing = Math.cos(p.heading);
  const pace = Math.min(1, Math.hypot(p.vx, p.vy) / 6);
  const gait = pace * Math.sin(p.step);
  const lift = 0.85 * gait * gait;
  // Lean from the feet so the upper body, arms and ball bank together.
  c.rotate(dir * pace * 0.115);
  const build = helmet
    ? i >= 6
      ? 1.12
      : 0.94
    : [1, 0.9, 0.96, 1.18, 1.12][i % 5];
  if (stance) c.scale(1.06, 0.8);
  if (dive) {
    c.translate(0, -3);
    c.rotate(dir < 0 ? -1.14 : 1.14);
  }
  type Joint = [number, number];
  function joint(side: number, height: number, forward = 0): Joint {
    return [
      side * facing * build + dir * forward,
      -height + 0.27 * (side * dir - forward * facing),
    ];
  }
  function segment(
    a: Joint,
    b: Joint,
    width: number,
    color: string,
    outline = true,
  ) {
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    if (outline) {
      c.strokeStyle = dark;
      c.lineWidth = width + 1.1;
      c.stroke();
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function oval(
    a: Joint,
    rx: number,
    ry: number,
    color: string,
    outline = true,
  ) {
    c.beginPath();
    c.ellipse(...a, rx, ry, 0, 0, Math.PI * 2);
    if (outline) {
      c.strokeStyle = dark;
      c.lineWidth = 1.2;
      c.stroke();
    }
    c.fillStyle = color;
    c.fill();
  }
  const top = 13.4 + lift;
  const sides = dir > 0 ? [1, -1] : [-1, 1];
  for (const side of sides) {
    // Swing the recovering foot up behind the hip while the other plants.
    const recovery = Math.max(0, Math.cos(p.step) * side) * pace;
    const knee = joint(
      side * 2.2,
      4.1 + recovery * 1.8 + lift,
      gait * side * 2.6 + 0.7 + recovery * 1.25,
    );
    const foot = joint(
      side * 2.65,
      1 + recovery * 3.5,
      gait * side * 4.4 - recovery * 1.5,
    );
    segment(knee, foot, 2.35, light);
    segment(joint(side * 1.5, 7 + lift), knee, 3.2, shade);
    segment(foot, [foot[0] + dir * 1.8, foot[1]], 2.15, dark);
    segment(foot, [foot[0] + dir * 1.8, foot[1]], 0.92, trim, false);
  }
  function arm(side: number) {
    const reach = dive ? 1 : Math.max(catching, side === 1 ? throwing : 0);
    const shoulder = joint(3.8 * side, top - 0.4, 0.4);
    if (carrying && side === 1) {
      // Lock the nose of the ball under the forearm in player space,
      // including when the carrier turns, spins or hits the ground.
      const elbow = joint(5.1, top - 4, -0.5);
      const hold = joint(4.95, top - 3.3, 3.35);
      const hand = joint(3.85, top - 5, 4.6);
      segment(shoulder, elbow, 2.8, kit);
      c.save();
      c.translate(...hold);
      c.rotate(-0.8 * facing - 0.34 * dir);
      oval([0, 0], 4.25, 2.7, "#9c411e");
      oval([-0.4, -0.64], 3.25, 1.4, "#c96832", false);
      segment([-1.65, -0.65], [1.65, -0.65], 0.58, light, false);
      for (const x of [-1, 0, 1])
        segment([x, -1.15], [x, -0.2], 0.36, light, false);
      c.restore();
      segment(elbow, [hold[0], hold[1] + 2.35], 1.65, skin);
      oval(hand, 1.22, 1.25, skin);
      return;
    }
    const elbow = joint(
      5.2 * side,
      top + reach + (1 - reach) * (-3.2 + gait * side * 0.65),
      -1 - side * gait * 3,
    );
    const fist = joint(
      (5.4 - 2.5 * reach) * side,
      top + 5 * reach + (1 - reach) * (-3.1 + side * gait * 1.9),
      2.3 - side * gait * 4.5 * (1 - reach),
    );
    segment(elbow, fist, 2.2, skin);
    segment(shoulder, elbow, 3.1, kit);
    oval(fist, 1.35, 1.45, skin);
    segment(
      [elbow[0] - 0.9, elbow[1] - 0.3],
      [elbow[0] + 0.9, elbow[1] - 0.3],
      0.75,
      trim,
      false,
    );
  }
  arm(carrying ? -1 : sides[0]);
  c.save();
  c.translate(dir * 0.6, -lift);
  segment([0, -8], [0, -12], 6.6 * build, shade);
  segment([-0.42, -8.5], [-0.42, -12], 5.65 * build, kit, false);
  segment([-2.9 * build, -13], [2.9 * build, -13], 2.8, kit, false);
  // Padded shoulders and contrasting sleeve bands stay visible in profile.
  for (const side of [-1, 1]) {
    const seam = 3.55 * side * build;
    oval([seam, -12.75], 1.82, 1.9, shade, false);
    oval([seam, -13.18], 1.78, 1.54, kit, false);
    segment([seam - 0.92, -12.42], [seam + 0.92, -12.42], 0.8, trim, false);
  }
  segment([-3 * build, -7], [3 * build, -7], 1, light, false);
  if (Math.abs(facing) > 0.42) {
    c.fillStyle = light;
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.font = "900 6.25px Arial, sans-serif";
    c.fillText(
      (helmet
        ? defense
          ? ["31", "21", "24", "27", "32", "54", "59", "91", "98", "95", "93"]
          : ["7", "13", "18", "11", "86", "26", "76", "61", "55", "63", "79"]
        : blue
          ? ["7", "12", "8", "54", "66"]
          : ["3", "25", "14", "59", "77"])[i],
      -dir * 0.7,
      -10.3,
      6.6,
    );
  }
  c.restore();
  arm(carrying ? 1 : sides[1]);
  c.translate(dir * 1.1, -top - 4.5);
  c.scale(helmet ? 1.08 : 1.19, helmet ? 1.06 : 1.13);
  oval([0, 0], 4.9, 5.1, skin);
  oval([0, 2.1], 4.05, 2.92, "#792d201c", false);
  for (const side of [-1, 1])
    oval([side * 4.65, 0.85], 0.92, 1.25, skin, false);
  oval(
    [-dir * 2.5, -0.5],
    4.9 * Math.max(0, Math.min(1, 0.55 + facing)),
    4.65,
    hair,
    false,
  );
  function face() {
    for (const side of [-1, 1]) {
      const x = dir * 3 + side * 1.8 * Math.max(0.45, -facing);
      if (Math.abs(x) > 4.25) continue;
      oval([x, 0.82], 1.22, 1.36, light, false);
      oval([x + dir * 0.25, 1], 0.73, 1.1, dark, false);
      oval([x + dir * 0.25 - 0.16, 0.54], 0.24, 0.25, light, false);
      if (!helmet && look === 1) {
        oval([x + side * 0.48, 2.38], 0.19, 0.18, "#9a4633", false);
        oval([x + side * 1.09, 2.18], 0.18, 0.17, "#9a4633", false);
      }
      if (!helmet && look === 3)
        segment([x - 0.85, 2.36], [x + 0.85, 2.27], 0.5, dark, false);
      segment(
        [x - 0.7, -1 - side * 0.25],
        [x + 0.7, -1 + side * 0.25],
        0.52,
        hair,
        false,
      );
    }
    const chin = dir * 3;
    if (!helmet && (look === 0 || look === 1 || look === 4)) {
      c.beginPath();
      c.moveTo(chin - 1.1, 2.93);
      c.quadraticCurveTo(chin, 4.18, chin + 1.12, 2.84);
      c.lineWidth = 0.46;
      c.strokeStyle = dark;
      c.stroke();
    } else segment([chin - 0.74, 3], [chin + 0.74, 3], 0.48, dark, false);
  }
  if (helmet) {
    // Shell, center stripe, ear guards and a two-bar face mask.
    oval([0, -2.1], 5.7, 4.5, shade);
    oval([-0.35, -2.75], 5.35, 3.64, kit, false);
    segment([-dir * 2, -6], [-dir * 3, -0.6], 1.7, light, false);
    if (facing < 0.35) {
      // Expose the face through the opening of the helmet.
      oval([dir * 2.7, 1.5], 4.38, 2.94, skin);
      face();
    }
    for (const side of [-1, 1]) {
      oval([side * 4.95, 0], 1.1, 2.5, kit);
      oval([side * 4.95, 0.6], 0.58, 0.7, light, false);
    }
    if (facing < 0.35) {
      segment([-4 + dir * 3, 2.42], [4 + dir * 3, 2.42], 0.55, dark, false);
      segment([-3.8 + dir * 3, 3.6], [3.8 + dir * 3, 3.6], 0.64, dark, false);
      for (const side of [-1, 1])
        segment(
          [side * 4.8, 0.9],
          [side * 3.6 + dir * 3, 4],
          0.73,
          dark,
          false,
        );
    } else {
      oval([dir * 3, 0.5], 5.1, 3.45, shade, false);
      segment([dir * 3, -1], [dir * 3, 3.2], 1.6, light, false);
    }
    segment([-3.6, -4], [-2.1, -5], 1.1, "#ffffff92", false);
    return;
  }
  if (facing < 0.24) face();
  if (look === 1 || look === 4) oval([-dir * 5 - 2.5, -4], 2.9, 2.6, hair);
  oval([0, -2.8], 5.2, 3, hair);
  if (look === 2 || look === 0) {
    for (let j = -2; j <= 2; j++)
      oval([j * 2, -4.25 + Math.abs(j) * 0.8], 1.78, 1.85, hair, false);
  }
  // Original silhouettes make the two routes and guards easy to tell apart.
  if (look === 1) {
    for (const side of [-1, 1]) {
      oval([side * 5.2, -2.6], 2.25, 2.7, hair);
      oval([side * 4.3, -2.4], 0.75, 1.55, trim, false);
    }
  }
  if (look === 2) {
    oval([0, -5.35], 2.88, 2.5, hair);
    segment([-2.05, -4.6], [2.05, -4.6], 1.1, trim, false);
  }
  if (look === 4) {
    oval([0, -3.6], 5.2, 3.3, kit);
    segment([-4.4, -2.4], [4.4, -2.4], 1.15, trim, false);
    oval([0, -5.3], 1.1, 0.65, light, false);
  }
  segment([-2.5, -4.6], [0.55, -5.15], 1.2, "#ffffff30", false);
  if (look === 0 || look === 3) {
    segment([-4.7, -2], [4.7, -2], 1.85, trim, false);
    if (look === 3) segment([dir * 2, -2], [dir * 7, -2.2], 1.5, kit);
  } else segment([-3, -4.65], [0.2, -5], 0.7, "#ffffff40", false);
}
