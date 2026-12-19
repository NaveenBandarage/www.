// Draw the distant scenery once on a small pixel grid.
export function park(
  width: number,
  height: number,
  snow: boolean,
  sky = document.createElement("canvas"),
) {
  const h = (sky.height = 100);
  const w = (sky.width = Math.min(
    2048,
    Math.round((width * h) / Math.max(1, height)),
  ));
  const ctx = sky.getContext("2d")!;
  let seed = 84;
  function random(max: number) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * max);
  }
  function box(x: number, y: number, a: number, b: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  }
  const blue = ctx.createLinearGradient(0, 0, 0, h);
  blue.addColorStop(0, snow ? "#648adc" : "#50b9fc");
  blue.addColorStop(0.7, snow ? "#ffbcad" : "#a3e6ff");
  blue.addColorStop(1, snow ? "#ffe2a1" : "#ffe39e");
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, w, h);
  for (let x = -30; x < w; x += 48 + random(70)) {
    const y = random(24) + 14;
    for (let i = 0; i < 9; i++) {
      const rise = random(7) + Math.min(i, 8 - i) * 2;
      box(x + i * 6, y - rise, 13, rise + 4, snow ? "#f4bfc8" : "#d4f2ff");
      box(
        x + i * 6 + 1,
        y - rise - 2,
        12,
        rise + 3,
        snow ? "#ffe7dc" : "#fffdf1",
      );
    }
    box(x + 46, y + 7, 17, 1, "#effbff");
  }
  if (snow) {
    for (let x = -4; x < w; x += 8 + random(7)) {
      const y = 50 + random(22);
      const shade = random(2) ? "#888bc3" : "#7979a5";
      box(x, y, 14, 38, shade);
      box(x + 9, y, 5, 38, "#555f94");
      box(x + 3, y - 3, 6, 4, shade);
      for (let j = 2; j < 30; j += 4)
        for (let k = 1; k < 9; k += 3)
          if (random(3)) box(x + k, y + j, 2, 2, "#ffd58b");
    }
    // An old apartment block, rooftop tank and a stepped skyscraper.
    function apartments(x: number, y: number) {
      box(x, y, 32, 48, "#a26154");
      box(x + 21, y, 11, 48, "#764c53");
      box(x - 1, y, 34, 2, "#fbfbff");
      box(x - 1, y + 2, 34, 2, "#603e4e");
      for (let a = 0; a < 5; a++)
        for (let b = 0; b < 5; b++) {
          box(
            x + 2 + a * 6,
            y + 6 + b * 7,
            3,
            4,
            random(4) ? "#4b4a64" : "#ffda8a",
          );
          box(x + 2 + a * 6, y + 10 + b * 7, 3, 1, "#b9cce5");
        }
      box(x + 10, y - 9, 1, 9, "#47465b");
      box(x + 18, y - 9, 1, 9, "#47465b");
      box(x + 8, y - 16, 13, 12, "#663f44");
      box(x + 9, y - 15, 8, 10, "#c37c50");
      for (let i = 1; i < 5; i++)
        box(x + 6 + i * 2, y - 15 - i, 17 - i * 4, 1, "#484353");
      for (let i = 0; i < 3; i++) box(x + 8, y - 14 + i * 4, 13, 1, "#543e47");
    }
    apartments(w * 0.12, 57);
    apartments(w * 0.78, 64);
    const tower = w * 0.71;
    for (let i = 0; i < 5; i++) {
      box(tower + i * 2, 46 - i * 5, 18 - i * 4, 36, "#577fa8");
      box(tower + i * 2, 46 - i * 5, 11 - 2 * i, 35, "#749ec0");
    }
    box(tower + 8, 15, 1, 17, "#4f789d");
    box(tower + 8, 15, 1, 2, "#fff6be");
  } else {
    // Distant tree line, with gaps for the roofs along the street.
    for (let x = -6; x < w; x += 6 + random(5)) {
      const top = 33 + random(26);
      for (let y = top; y < 86; y += 2) {
        const span = Math.floor((y - top) * 0.22) + random(3);
        box(x - span, y, span * 2 + 1, 2, "#397372");
        box(x - span, y, span, 2, "#589578");
      }
    }
  }
  // Maples in layers with dappled sun on their crowns.
  function leaves(x: number, y: number, r: number, color: string) {
    for (let i = -r; i <= r; i += 2) {
      const span = Math.round(Math.sqrt(r * r - i * i));
      box(x - span, y + i, span * 2, 2, color);
    }
  }
  for (let x = -8; x < w + 14; x += (snow ? 13 : 7) + random(7)) {
    const y = 76 + random(6) - Math.pow(Math.abs(x / w - 0.5) * 2, 3) * 23;
    if (snow) {
      // Stepped fir branches and drifts on the shaded side of the park.
      const top = y - 13 - random(15);
      for (let tier = 0; tier < 4; tier++) {
        const base = top + tier * 7;
        const width = 6 + tier * 2;
        for (let j = 0; j < width; j++) {
          box(x - j, base + j * 2, 2 * j + 1, 2, "#123951");
          box(x - j, base + j * 2, 1 + j, 2, "#216067");
          if (j < width * 0.48) {
            box(x - j, base + j * 2, 2 * j + 1, 2, "#a8c9e8");
            box(x - j, base + j * 2, 1 + j, 2, "#faffff");
          }
        }
      }
      continue;
    }
    const radius = 9 + random(10);
    const gold = random(8) === 1;
    leaves(x, y, radius, "#154d51");
    for (let i = 0; i < 10; i++) {
      const a = x + random(radius * 2) - radius,
        b = y - random(radius);
      leaves(a, b, 7, gold ? "#b86137" : "#217550");
      leaves(a - 1, b - 3, 5, gold ? "#f7993c" : "#41a74d");
      box(a - 4, b - 7, 5, 2, gold ? "#ffcd57" : "#8ecf47");
      box(a - 5, b - 5, 2, 2, gold ? "#ffdc63" : "#b0df56");
    }
  }
  // Small clapboard houses, with a gabled porch facing the field.
  if (!snow) {
    const siding = ["#fff4d4", "#aecedc", "#e6a47c", "#f5deaa"];
    const roofs = ["#415470", "#904437", "#394966"];
    const drawWindow = (x: number, y: number) => {
      box(x - 1, y - 1, 9, 11, "#fff9df");
      box(x, y, 7, 9, "#214161");
      box(x + 1, y + 1, 6, 6, "#6bb6d2");
      box(x + 3, y, 1, 9, "#f4fbef");
      box(x, y + 4, 7, 1, "#f4fbef");
      box(x - 2, y + 10, 11, 1, "#76584c");
    };
    for (let i = -Math.ceil(w / 180); i <= Math.ceil(w / 180); i++) {
      const x = Math.round(w / 2) + i * 90 - 32 + random(8);
      // Break up the row with stands of trees and a mix of roof heights.
      if (i % 4 === 0 && w > 420) {
        for (let j = 0; j < 4; j++) {
          const trunk = x + j * 21;
          const top = 25 + random(21);
          box(trunk, top + 14, 5, 42, "#744330");
          leaves(trunk, top + 15, 18, "#1a5e40");
          leaves(trunk - 4, top + 8, 15, "#43943e");
          leaves(trunk - 6, top + 3, 11, "#79b642");
          leaves(trunk - 9, top, 6, "#aacc47");
        }
        continue;
      }
      const y = 42 + random(16);
      const wall = siding[random(siding.length)];
      const roof = roofs[random(roofs.length)];
      ctx.save();
      if (random(2)) {
        ctx.translate(2 * x + 58, 0);
        ctx.scale(-1, 1);
      }
      box(x, y, 58, 40, wall);
      for (let j = 0; j < 31; j += 3) box(x, y + j, 58, 1, "#94554933");
      box(x + 44, y - 21, 7, 22, "#a15843");
      box(x + 43, y - 22, 9, 3, "#572e30");
      for (let t = 0; t < 16; t++) {
        box(x + t - 3, y - t, 64 - t * 2, 1, roof);
        if (t % 4 === 0) box(x + t - 3, y - t, 64 - t * 2, 1, "#1424414f");
      }
      box(x - 3, y, 64, 2, "#fff7db");
      box(x, y + 2, 58, 3, "#30293559");
      box(x + 3, y, 26, 38, wall);
      box(x + 29, y, 3, 38, "#3d354750");
      for (let t = 0; t <= 16; t++) {
        box(x + t, y + 1 - t, 33 - t * 2, 2, wall);
        box(x + t - 1, y - t, 4, 2, roof);
        box(x + 30 - t, y - t, 4, 2, roof);
      }
      drawWindow(x + 12, y - 3);
      drawWindow(x + 35, y + 6);
      drawWindow(x + 47, y + 6);
      box(x + 9, y + 14, 14, 22, "#fff6e3");
      box(x + 11, y + 16, 10, 19, "#9c4635");
      box(x + 13, y + 18, 6, 5, "#6bb6d2");
      box(x + 18, y + 26, 2, 2, "#ffcf53");
      box(x + 34, y + 22, 21, 15, "#ffffff");
      for (let j = 0; j < 4; j++) box(x + 35, y + 23 + j * 3, 19, 2, "#bbc9ce");
      ctx.restore();
      const tree = x + 69 + random(7);
      const crown = 41 + random(14);
      box(tree - 2, crown, 5, 42, "#76472c");
      leaves(tree, crown, 15, "#204e43");
      leaves(tree + 4, crown - 5, 13, "#348349");
      leaves(tree - 5, crown - 9, 12, "#77ad3d");
      leaves(tree, crown - 15, 9, "#96c749");
      for (let j = 0; j < 8; j++)
        leaves(tree + random(24) - 12, 72 + random(7), 6, "#418044");
    }
  }
  // Lights, slatted fence, pennants and spectators.
  for (const x of snow ? [w * 0.078, w * 0.922] : []) {
    box(x - 1, 32, 3, 54, "#294861");
    box(x - 1, 32, 1, 54, "#8694a2");
    box(x - 10, 23, 21, 12, "#24344e");
    box(x - 9, 24, 19, 9, "#63778b");
    for (let i = -8; i < 9; i += 5)
      for (let j = 25; j <= 30; j += 5) {
        box(x + i, j, 3, 3, "#ffde88");
        box(x + i, j, 3, 2, "#fffefa");
      }
  }
  box(0, 81, w, 19, "#704145");
  for (let x = 0; x < w; x += 5) {
    box(x, 81, 4, 16, random(3) ? "#bd704b" : "#cf8354");
    box(x, 81, 4, 1, snow ? "#ffffff" : "#ffc080");
  }
  for (let y = 84; y < 98; y += 9) box(0, y, w, 2, "#905345");
  const flags = ["#ff544b", "#ffd04c", "#48baff", "#fff3cf"];
  for (let x = 0; x < w; x++) {
    const y = (snow ? 67 : 69) + Math.sin((Math.PI * (x % 90)) / 90) * 7;
    box(x, y, 1, 1, "#27364b");
    if (x % 9 === 4)
      for (let i = 0; i < 4; i++)
        box(x - 3 + i, y + i + 1, 7 - 2 * i, 1, flags[random(4)]);
  }
  for (let x = 0; x < w; x += 5) {
    if (Math.abs(x / w - 0.5) < 0.15 || random(6) === 0) continue;
    const y = 84 + random(5);
    box(x, y, 5, 6, "#363958");
    box(x, y + 1, 4, 4, flags[random(4)]);
    box(x, y - 3, 4, 4, random(2) ? "#ffc090" : "#a95634");
    box(x - 1, y - 4, 5, 2, random(2) ? "#452b3e" : "#ef493d");
  }
  box(0, 95, w, 5, snow ? "#99b3d5" : "#256350");
  box(0, 96, w, 2, snow ? "#f6fdff" : "#8ac44a");
  if (snow) {
    for (let x = 0; x < w; x += 6) leaves(x, 101, 4 + random(5), "#eff5ff");
  }
  return sky;
}
