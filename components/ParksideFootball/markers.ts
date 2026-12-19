// Paint overlays after the players so a defender can't hide the ball icon.
const ink = "#081934";
const gold = "#ffda39";
const cyan = "#6fefff";

function polygon(c: CanvasRenderingContext2D, points: number[], color: string) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.lineJoin = "round";
  c.stroke();
}

export function possession(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  polygon(c, [-13, -10, 13, -10, 13, 5, 0, 15, -13, 5], gold);
  c.rotate(-0.53);
  c.beginPath();
  c.ellipse(0, -1, 9, 5.2, 0, 0, 2 * Math.PI);
  c.fillStyle = "#b74414";
  c.fill();
  c.lineWidth = 1.6;
  c.stroke();
  c.beginPath();
  c.moveTo(-5, -1);
  c.lineTo(5, -1);
  for (const x of [-3, 0, 3]) {
    c.moveTo(x, -3);
    c.lineTo(x, 1);
  }
  c.strokeStyle = "#fff8db";
  c.stroke();
  c.restore();
}

export function receiverBadge(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  index: number,
  window: string,
  edge: number,
  r: number,
) {
  c.save();
  c.translate(x, y);
  const color =
    window === "Open" ? "#67ff98" : window === "Lob" ? gold : "#fff";
  if (edge)
    polygon(
      c,
      [edge * r * 0.62, -8, edge * (r + 9), 0, edge * r * 0.62, 8],
      color,
    );
  else polygon(c, [-7, r - 4, 7, r - 4, 0, r + 6], color);
  c.beginPath();
  c.ellipse(0, 0, r, r, 0, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 2.4;
  c.stroke();
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "900 " + Math.round(r * 1.4) + "px Arial, sans-serif";
  c.fillText(String(index), 0, 1);
  c.restore();
}

export function catchTarget(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  progress: number,
  swat: boolean,
) {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.45);
  const color = swat ? "#59ffab" : gold;
  for (const [width, stroke] of [
    [6, ink],
    [3, color],
  ] as const) {
    c.beginPath();
    c.ellipse(0, 0, r, r, 0, 0, Math.PI * 2);
    for (let i = 0; i < 4; i++) {
      c.moveTo(r * 0.58, 0);
      c.lineTo(r + 5, 0);
      c.rotate(Math.PI / 2);
    }
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
  c.beginPath();
  c.ellipse(
    0,
    0,
    r + 6,
    r + 6,
    0,
    -Math.PI / 2,
    (2 * progress - 0.5) * Math.PI,
  );
  c.strokeStyle = "#ffffff";
  c.lineWidth = 3;
  c.stroke();
  c.restore();
}

export function nameplate(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  font: number,
  cooldown: number,
) {
  c.save();
  c.font = "900 " + font + "px Arial, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const half = Math.max(25, c.measureText(text).width / 2 + 9);
  const h = font * 0.68;
  const px = Math.min(c.canvas.clientWidth - half - 5, Math.max(half + 5, x));
  c.translate(px, Math.min(y, c.canvas.clientHeight - h - 9));
  polygon(c, [-half + 4, -h, half, -h, half - 4, h, -half, h], ink);
  c.fillStyle = "#fff";
  c.fillText(text, 0, 0.8);
  const width = (half * 2 - 6) / 6;
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i + 1 <= 6 * (1 - cooldown) + 0.001 ? cyan : "#345071";
    c.fillRect(-half + 1 + i * width, h - 0.5, width - 1.25, 3);
  }
  c.restore();
}
