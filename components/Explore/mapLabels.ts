export interface Projection {
  x: number;
  y: number;
  facing: number;
}

// Lay out the front hemisphere in screen coordinates. Keep the outer labels
// anchored to the skyline, then move the central one clear of them and the pin.
export function placeLabels(
  points: Projection[],
  pin: Projection,
  width: number,
  height: number,
) {
  const short = height <= 520;
  const compact = short || width <= 720;
  const span = compact ? 130 : 166;
  const gap = compact ? 44 : 51;
  const top = short ? 82 : width < 375 ? 124 : 103;
  const bottom = height - (short ? 76 : 132);
  const bound = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(value, max));
  const placed: Projection[] = [];
  if (pin.facing > 0) placed.push(pin);
  for (const point of points
    .filter((p) => p.facing > -0.125)
    .sort((a, b) => a.facing - b.facing)) {
    point.x = bound(point.x, span / 2 + 3, width - span / 2 - 3);
    point.y = bound(point.y, top, bottom);
    let cost = Infinity;
    let x = point.x,
      y = point.y;
    // On short landscape screens there may be no vertical room, so try
    // neighboring columns as well. Prefer staying on the same meridian.
    for (let k = 0; k <= 20; k++) {
      const dx = (Math.ceil(k / 2) * (k % 2 ? 1 : -1) * span) / 4;
      if (Math.abs(dx) * 1.35 >= cost) break;
      const left = point.x + dx;
      if (left < span / 2 + 3 || left > width - span / 2 - 3) continue;
      let below = point.y,
        above = point.y;
      for (let i = 0; i < placed.length; i++) {
        for (const obstacle of placed) {
          if (
            Math.abs(left - obstacle.x) >=
            (obstacle === pin ? span / 2 + 10 : span)
          )
            continue;
          const padding = obstacle === pin ? 38 : gap;
          if (Math.abs(below - obstacle.y) < padding)
            below = obstacle.y + padding;
          if (Math.abs(above - obstacle.y) < padding)
            above = obstacle.y - padding;
        }
      }
      for (const row of [below, above]) {
        const distance = Math.abs(dx) * 1.35 + Math.abs(row - point.y);
        if (row < top || row > bottom || distance >= cost) continue;
        x = left;
        y = row;
        cost = distance;
      }
    }
    point.x = x;
    point.y = y;
    placed.push(point);
  }
}
