import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  Vector3,
  type MeshBasicMaterial,
} from "three";
import { paint, sheet, random, paper, pen, type Brush } from "./ink";
import { R } from "./navigation";

// Six intersecting avenues leave eight triangular courtyards. Join each
// of the three curbs to the middle on the sphere, and project onto one
// continuous tangent plane for the cobbles, planking and little trails.
export function yard(
  material: MeshBasicMaterial,
  x: number,
  y: number,
  z: number,
  roadEdge: number,
) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const radius = R - 0.013;
  // A short overlap sits underneath each sidewalk.
  const inset = (roadEdge - 0.11) / R;
  const along = Math.asin(Math.tan(inset)),
    low = Math.sin(inset);
  const centre = new Vector3(1, 1, 1).normalize(),
    p = new Vector3();
  const steps = 18,
    division = 32;
  function vertex() {
    positions.push(p.x * x * radius, p.y * y * radius, p.z * z * radius);
    uv.push(
      0.5 + ((p.x - p.z) * R) / Math.SQRT2 / 35,
      0.5 + ((2 * p.y - p.x - p.z) * R) / Math.sqrt(6) / 35,
    );
  }
  p.copy(centre);
  vertex();
  for (let side = 0; side < 3; side++) {
    for (let k = 0; k < division; k++) {
      const a = along + ((Math.PI / 2 - 2 * along) * k) / division;
      const high = Math.cos(a) * Math.cos(inset),
        across = Math.sin(a) * Math.cos(inset);
      const end = new Vector3(
        ...[
          [low, high, across],
          [across, low, high],
          [high, across, low],
        ][side],
      );
      const left = 1 + (side * division + k) * steps;
      const right = 1 + ((side * division + k + 1) % (3 * division)) * steps;
      indices.push(0, left, right);
      for (let j = 0; j < steps; j++) {
        p.lerpVectors(centre, end, (j + 1) / steps).normalize();
        vertex();
        if (j)
          indices.push(
            left + j - 1,
            left + j,
            right + j,
            left + j - 1,
            right + j,
            right + j - 1,
          );
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  return new Mesh(geo, material);
}

function stone(c: Brush) {
  const rand = random(3747);
  c.fillStyle = "#918a86";
  c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 79; i++) {
    const y = i * 13;
    for (let j = 0; j < 35; j++) {
      const x = j * 31 - (i % 2) * 15;
      const value = rand();
      c.fillStyle =
        value < 0.67 ? "#b8b2a5" : value < 0.88 ? "#aaa39a" : "#c3b6a6";
      c.fillRect(x, y, 30.3, 12.39);
      if (rand() < 0.57) {
        c.fillStyle = "#e9d6bb8f";
        c.fillRect(x + 1, y + 0.16, 13 + 16 * rand(), 1.36);
      }
      if (rand() < 0.22) {
        c.fillStyle = "#8d8184";
        c.fillRect(x + 1, y + 11, 9, 1.27);
      }
    }
  }
  for (let i = 0; i < 122; i++) {
    const x = rand() * 1024,
      y = rand() * 1024;
    c.fillStyle = i % 3 ? "#59434e23" : "#fff0bf26";
    c.beginPath();
    c.ellipse(x, y, 3 + rand() * 25, 3 + rand() * 12, rand(), 0, Math.PI * 2);
    c.fill();
  }
  // Lines of drain grilles and scraps along the rear access lanes.
  for (let j = 0; j < 3; j++) {
    c.save();
    c.translate(512, 512);
    c.rotate((j * 2 * Math.PI) / 3);
    c.fillStyle = "#796f71";
    c.fillRect(-280, 175, 560, 12);
    c.fillStyle = "#908a80";
    c.fillRect(-280, 176, 560, 9);
    for (const x of [-211, -83, 107, 229]) {
      c.fillStyle = "#62646a";
      c.fillRect(x, 173, 26, 16);
      c.fillStyle = pen;
      for (let h = 0; h < 6; h++) c.fillRect(x + 2 + 4 * h, 175, 2, 12);
      c.fillStyle = "#bba689";
      c.fillRect(x + 7, 171, 5, 3);
    }
    for (let i = 0; i < 42; i++) {
      c.save();
      c.translate(rand() * 651 - 326, 169 + rand() * 81);
      c.rotate(rand() * Math.PI * 2);
      const scrap = i % 5 === 0;
      c.fillStyle = scrap ? paper : i % 3 ? "#c28354" : "#817f57";
      if (scrap) {
        c.fillRect(0, 0, 7, 11);
        c.fillStyle = i % 2 ? "#73868e" : "#b46356";
        c.fillRect(0, 1, 7, 3);
        c.fillRect(2, 6, 5, 1);
      } else {
        c.beginPath();
        c.ellipse(0, 0, 3, 1.5, 0.3, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    c.restore();
  }
}

function wharf(c: Brush) {
  const rand = random(8312);
  for (let i = 0; i < 50; i++) {
    const x0 = i % 2 ? -48 : -84;
    for (let x = x0; x < 1024; x += 116) {
      const y = i * 8.74;
      c.fillStyle = ["#c79267", "#bd8965", "#d09c73", "#c29071"][
        Math.floor(rand() * 4)
      ];
      c.fillRect(x, y, 116, 9.1);
      c.strokeStyle = "#734946";
      c.lineWidth = 0.71;
      c.strokeRect(x, y, 116, 8.74);
      c.fillStyle = "#6e5251";
      for (const end of [3, 112]) c.fillRect(x + end, y + 3, 1, 1);
      c.fillStyle = "#ffdeac78";
      c.fillRect(x + rand() * 44, y + 1 + rand() * 4, 6 + rand() * 57, 0.98);
    }
  }
  for (const y of [409, 430]) {
    c.fillStyle = "#905f51";
    c.fillRect(0, y, 1024, 8);
    c.fillStyle = "#daad77";
    c.fillRect(0, y + 1, 1024, 2);
    c.fillStyle = "#463d41";
    for (let x = 17; x < 1024; x += 29) c.fillRect(x, y + 4, 2, 2);
  }
}

export function paving(meadow: HTMLCanvasElement) {
  const base = sheet(1024, 1024, stone);
  const court = (park: boolean, beach: boolean) => {
    return paint(1024, 1024, (c) => {
      c.drawImage(base, 0, 0);
      if (beach) wharf(c);
      if (!park) return;
      // The park corner is the right-hand vertex of every east-side plot.
      c.save();
      c.beginPath();
      c.moveTo(1024, 0);
      for (let k = 0; k <= 130; k++) {
        const y = 8 * k;
        const x =
          655 -
          0.12 * y +
          63 * Math.sin(y * 0.009) +
          14 * Math.cos(y * 0.037) +
          4 * Math.sin(y * 0.39);
        c.lineTo(x, y);
      }
      c.lineTo(1024, 1024);
      c.closePath();
      c.strokeStyle = "#958258";
      c.lineWidth = 31;
      c.stroke();
      c.strokeStyle = "#d3bd88";
      c.lineWidth = 28;
      c.stroke();
      c.clip();
      c.drawImage(meadow, 0, 0);
      c.restore();
    });
  };
  return [
    court(false, false),
    court(true, false),
    court(false, true),
    court(true, true),
  ];
}
