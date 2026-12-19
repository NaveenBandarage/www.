// Keep an unbounded page coordinate. Each cover renders in its nearest
// position, so swiping past either end never requires a visible reset.
export function coverDistance(index: number, position: number, count: number) {
  const delta = index - position;
  return delta - count * Math.round(delta / count);
}

// Travel is in pages, speed in CSS pixels per second. A quick flick
// can commit a short gesture, including a last-moment reversal.
export function releaseStep(offset: number, velocity: number) {
  if (Math.abs(velocity) > 500) return Math.sign(velocity);
  return Math.abs(offset) > 0.35 ? Math.sign(offset) : 0;
}

// Project a short flick toward the bottom of the screen. A reversal can
// rescue a long drag, and a fast movement with no travel is still a tap.
export function dismissSheet(offset: number, speed: number, height: number) {
  return offset > 10 && offset + speed * 0.2 > Math.min(height * 0.32, 220);
}

// Pull directly up to a quarter of the screen. Extra travel meets
// increasing resistance, so the artwork never falls off the bottom.
export function playerPull(distance: number, height: number) {
  const limit = height * 0.25;
  if (distance <= limit) return Math.max(0, distance);
  const excess = distance - limit;
  return limit + (excess * limit) / (limit + excess);
}

export function dismissPlayer(distance: number, speed: number, height: number) {
  // Project a short flick, while allowing a deliberate reversal to cancel.
  const threshold = Math.min(160, height * 0.19);
  return distance >= 16 && speed > -400 && distance + speed * 0.16 > threshold;
}
