import { type Sketch, type Point, type Brush, random, sheet } from "./ink";

// The intrados at the top of the doorway is visible from the bottom stair.
// Build the arch as individually cut stones with deeper keystone and joints.
export function archway(
  s: Sketch,
  x: number,
  y: number,
  z: number,
  r: number,
  width: number,
  depth: number,
  tint: string,
  edge: string,
  blocks = 13,
) {
  const span = Math.PI / blocks;
  for (let n = 0; n < blocks; n++) {
    const key = n === Math.floor(blocks / 2);
    const outer = r + width * (key ? 1.34 : 1);
    const inner = r - (key ? 0.017 : 0);
    const a = n * span + 0.005,
      b = (n + 1) * span - 0.005;
    const point = (angle: number, radius: number, d: number): Point => [
      x + Math.cos(angle) * radius,
      y + Math.sin(angle) * radius,
      z + d,
    ];
    const front = depth + (key ? 0.048 : 0);
    const u = point(a, inner, front),
      v = point(a, outer, front);
    const l = point(b, inner, front),
      h = point(b, outer, front);
    s.panel([u, v, h, l], key ? "#efc49a" : tint, false);
    s.panel([point(a, inner, 0), point(b, inner, 0), l, u], edge, false);
    s.panel(
      [point(a, outer, 0), point(b, outer, 0), h, v],
      n < blocks * 0.8 ? tint : edge,
      false,
    );
  }
}

// Mortar, the darker lip below each course, chipped faces and fine flecks.
// Reuse a section of running bond instead of painting thousands of bricks
// every time a wall is opened. The wash and rain marks span the whole face.
export function masonry(
  c: Brush,
  w: number,
  h: number,
  base: string,
  seed: number,
) {
  const rand = random(4353 + seed);
  const tile = sheet(512, 288, (t) => {
    t.fillStyle = base;
    t.fillRect(0, 0, 512, 288);
    t.fillStyle = "#fff0d58a";
    t.fillRect(0, 0, 512, 288);
    for (let row = 0; row < 24; row++) {
      const y = row * 12;
      for (let k = -1; k < 16; k++) {
        const x = 32 * k + 16 * (row % 2);
        t.fillStyle = "#39263880";
        t.fillRect(x + 0.5, y, 31.5, 11.7);
        t.fillStyle = base;
        t.fillRect(x + 1, y + 1, 30.7, 10);
        const tone = rand();
        t.fillStyle =
          tone < 0.16
            ? "#561f2a48"
            : tone < 0.45
              ? "#4d20372b"
              : tone < 0.64
                ? "#ffdb9e47"
                : tone < 0.85
                  ? "#fff3bf23"
                  : "#b46d491a";
        t.fillRect(x + 1, y + 1, 30.7, 10);
        t.fillStyle = "#ffefbd48";
        t.fillRect(x + 2, y + 1, rand() * 14 + 13, 0.94);
        if (rand() < 0.08) t.fillRect(x + 1, y + 1, rand() * 5, rand() * 5);
        for (let j = 0; j < 4; j++) {
          t.fillStyle = j % 2 ? "#ffeac532" : "#54344332";
          t.fillRect(
            x + 2 + rand() * 23,
            y + 2 + rand() * 8,
            rand() * 5 + 0.6,
            rand() * 1.7 + 0.5,
          );
        }
      }
    }
  });
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 144)
    for (let x = 0; x < w; x += 256) c.drawImage(tile, x, y, 256, 144);
  const wash = c.createLinearGradient(0, 0, w, h * 0.21);
  wash.addColorStop(0, "#34243f46");
  wash.addColorStop(0.46, "#fffde000");
  wash.addColorStop(0.88, "#ffdd9d25");
  wash.addColorStop(1, "#48334630");
  c.fillStyle = wash;
  c.fillRect(0, 0, w, h);
  for (let n = 0; n < 180; n++) {
    c.fillStyle = n % 3 ? "#5230400a" : "#ffdfbd0b";
    c.fillRect(rand() * w, rand() * h - 30, rand() * 12 + 1, rand() * 75 + 3);
  }
}
