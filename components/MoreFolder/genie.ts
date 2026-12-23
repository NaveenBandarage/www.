function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

// Project a horizontal strip into a trapezoid. Its top and bottom can narrow
// independently, but both converge on the same folder center.
function project(top: number, bottom: number, anchor: number, height: number) {
  const perspective = (top / bottom - 1) / height;
  return `matrix3d(${top},0,0,0, ${anchor * perspective},${top / bottom},0,${perspective}, 0,0,1,0, ${anchor * (1 - top)},0,0,1)`;
}

export function measureGenie(
  panel: HTMLElement,
  icon: HTMLElement,
  below: boolean,
) {
  const surface = panel.firstElementChild as HTMLElement;
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const x = icon.offsetLeft - panel.offsetLeft;
  const y = icon.offsetTop - panel.offsetTop;
  const targetWidth = icon.offsetWidth;
  const targetHeight = icon.offsetHeight;
  const anchor = x + targetWidth / 2;
  // Use layout coordinates so reversing a running animation never measures
  // the transformed window. All per-frame work below is write-only.
  const strips = Array.from(
    surface.querySelectorAll<HTMLElement>("[data-strip]"),
    (element) => ({
      element,
      left: element.offsetLeft,
      top: element.offsetTop - surface.scrollTop,
      size: element.offsetHeight,
    }),
  );

  return (progress: number) => {
    if (progress >= 0.99 || !height || width <= targetWidth) {
      panel.style.transform = "";
      surface.style.clipPath = "";
      delete panel.dataset.warp;
      for (const { element } of strips) element.style.transform = "";
      return;
    }
    const p = Math.max(0, progress);
    const narrow = targetWidth / width;
    // The near edge docks first. The far edge lingers as the neck forms.
    const fraction = (distance: number) =>
      narrow + (1 - narrow) * smooth((p - 0.4 * (1 - distance)) / 0.6);
    const wide = fraction(1);
    const near = smooth((p - 0.26) / 0.66);
    const far = 1 - (1 - p) ** 2;
    const top = y * (1 - (below ? near : far));
    const bottom =
      height + (y + targetHeight - height) * (1 - (below ? far : near));
    const shift = (x * (1 - wide)) / (1 - narrow);
    panel.dataset.warp = "";
    panel.style.transform = `translate3d(${shift}px,${top}px,0) scale(${wide},${(bottom - top) / height})`;

    // The outer transform handles the widest section. Bend the remaining
    // silhouette and contents in those local coordinates.
    const pivot = (anchor - shift) / wide;
    const scaleAt = (row: number) => {
      const t = smooth(row / height);
      return fraction(below ? t : 1 - t) / wide;
    };
    const left = [],
      right = [];
    for (let i = 0; i <= 28; i++) {
      const row = (height * i) / 28;
      const scale = scaleAt(row);
      left.push(`${pivot * (1 - scale)}px ${row}px`);
      right.push(`${pivot + (width - pivot) * scale}px ${row}px`);
    }
    surface.style.clipPath = `polygon(${left.join(",")},${right.reverse().join(",")})`;
    for (const { element, left, top, size } of strips) {
      element.style.transform = project(
        scaleAt(top),
        scaleAt(top + size),
        pivot - left,
        size,
      );
    }
  };
}
