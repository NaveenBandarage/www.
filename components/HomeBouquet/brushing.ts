const brushRadius = 19;
const maxVelocity = 210;

export function enableBrushing(svg: SVGSVGElement) {
  // Sample the resting curve once so a recoiling flower can't hit the mouse again.
  const flowers = Array.from(
    svg.querySelectorAll<SVGGElement>("[data-flower]"),
    (group) => {
      const stem = group.querySelector("path")!;
      const length = stem.getTotalLength();
      const points = [0.4, 0.6, 0.8, 1].map((t) =>
        stem.getPointAtLength(t * length),
      );
      return { group, points, angle: 0, velocity: 0 };
    },
  );

  let frame = 0;
  let lastFrame = 0;
  let previous: PointerEvent | undefined;

  function settle(now: number) {
    const dt = Math.max(0, Math.min((now - lastFrame) / 1000, 1 / 30));
    lastFrame = now;
    frame = 0;
    let moving = false;
    for (const flower of flowers) {
      if (!flower.angle && !flower.velocity) continue;
      // Damped spring in degrees. Individual rotate composes with the CSS breeze.
      flower.velocity -= (180 * flower.angle + 12 * flower.velocity) * dt;
      flower.angle += flower.velocity * dt;
      if (Math.abs(flower.velocity) < 0.25 && Math.abs(flower.angle) < 0.03) {
        flower.angle = 0;
        flower.velocity = 0;
        flower.group.style.removeProperty("rotate");
      } else {
        flower.group.style.rotate = `${flower.angle}deg`;
        moving = true;
      }
    }
    if (moving) frame = requestAnimationFrame(settle);
  }

  function brush(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    const from = previous;
    previous = event;
    if (!from || event.timeStamp - from.timeStamp > 120) return;

    const bounds = svg.getBoundingClientRect();
    const scale = bounds.width / svg.viewBox.baseVal.width;
    if (!scale) return;
    const x = (from.clientX - bounds.left) / scale;
    const y = (from.clientY - bounds.top) / scale;
    const dx = (event.clientX - from.clientX) / scale;
    const dy = (event.clientY - from.clientY) / scale;
    const distanceSquared = dx * dx + dy * dy;
    if (!distanceSquared) return;

    // Ignore movement elsewhere on the page before testing individual stems.
    const { width, height } = svg.viewBox.baseVal;
    if (
      Math.max(x, x + dx) < 0 ||
      Math.min(x, x + dx) > width ||
      Math.max(y, y + dy) < 0 ||
      Math.min(y, y + dy) > height
    )
      return;

    // Test the whole sweep so a fast pass between pointer events still catches petals.
    for (const flower of flowers) {
      let strength = 0;
      let side = 0;
      for (const point of flower.points) {
        const px = point.x - x;
        const py = point.y - y;
        const t = Math.max(
          0,
          Math.min(1, (px * dx + py * dy) / distanceSquared),
        );
        const distance = Math.hypot(px - dx * t, py - dy * t);
        const weight = 1 - distance / brushRadius;
        if (weight > strength) {
          strength = weight;
          side = px < 0 ? -1 : 1;
        }
      }
      if (!strength) continue;
      const push = Math.abs(dx) >= Math.abs(dy) ? dx : side * Math.abs(dy);
      const velocity = flower.velocity + push * strength * 8;
      flower.velocity = Math.max(-maxVelocity, Math.min(maxVelocity, velocity));
      if (!frame) {
        lastFrame = performance.now();
        frame = requestAnimationFrame(settle);
      }
    }
  }

  window.addEventListener("pointermove", brush, { passive: true });
  return () => {
    window.removeEventListener("pointermove", brush);
    cancelAnimationFrame(frame);
    for (const { group } of flowers) group.style.removeProperty("rotate");
  };
}
