import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Euler,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";

export const pen = "#293043";
export const paper = "#fff4d9";
export type Point = [number, number, number];
export type Brush = CanvasRenderingContext2D;

export function sheet(w: number, h: number, draw: (ctx: Brush) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  draw(ctx);
  return canvas;
}

export function paint(w: number, h: number, draw: (ctx: Brush) => void) {
  // Paint large surfaces straight into smaller buffers on phones. Keep signs,
  // faces and shop text at full resolution. Temporary sheets used as sources
  // by drawImage retain their original, unscaled coordinate systems.
  const compact =
    typeof window !== "undefined" &&
    Math.min(window.innerWidth, window.innerHeight) <= 540;
  const scale = compact && w * h > 512 * 768 ? 2 / 3 : 1;
  const width = Math.round(w * scale);
  const height = Math.round(h * scale);
  const texture = new CanvasTexture(
    sheet(width, height, (c) => {
      if (scale !== 1) c.scale(width / w, height / h);
      draw(c);
    }),
  );
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return new MeshBasicMaterial({
    map: texture,
    side: DoubleSide,
    alphaTest: 0.42,
  });
}

export function print(text: string, bg: string, fg = paper, w = 384, h = 96) {
  return paint(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = fg;
    c.lineWidth = 2;
    c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "900 " + Math.floor(h * 0.7) + "px Arial, sans-serif";
    c.fillText(text, w / 2, h * 0.54, w * 0.9);
  });
}

const cube = new BoxGeometry();
const plane = new PlaneGeometry();
const edges = new WeakMap<BufferGeometry, EdgesGeometry>();
const barrel = new CylinderGeometry(0.5, 0.5, 1, 10);
const tip = new CylinderGeometry(0.025, 0.5, 1, 10);
const matrix = (at: Point, scale: Point, rot: Point) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...rot)),
    new Vector3(...scale),
  );

// Bake the flat color, shadow tone and ink strokes together per city block.
// A whole fire escape or taxi costs a single fill draw and one line draw.
export class Sketch {
  group = new Group();
  // Camera-only volumes for awnings, signs and canopies. Leave the space
  // beneath open to pedestrians, including the walking and NPC path tests.
  readonly overhangs: {
    local: Matrix4;
    width: number;
    depth: number;
    height: number;
  }[] = [];
  overhang(center: Point, size: Point) {
    this.overhangs.push({
      local: new Matrix4()
        .makeTranslation(...center)
        .premultiply(this.transform),
      width: size[0],
      height: size[1],
      depth: size[2],
    });
  }
  private points: number[] = [];
  private indices: number[] = [];
  private colors: number[] = [];
  private outlines: number[] = [];
  private transform = new Matrix4();
  private vertices?: Float32BufferAttribute;
  private fill?: Float32BufferAttribute;

  // Record a range within the shared vertex buffer. Only repaint when the
  // signal changes, without splitting each bulb into a separate draw call.
  swatch(draw: () => void) {
    const start = this.colors.length / 3;
    draw();
    const end = this.colors.length / 3;
    let hidden = false;
    return (color: string, hide = false) => {
      if (!this.fill) return;
      const c = new Color(color);
      for (let i = start; i < end; i++) this.fill.setXYZ(i, c.r, c.g, c.b);
      this.fill.needsUpdate = true;
      if (this.vertices && hidden !== hide) {
        for (let i = start; i < end; i++)
          this.vertices.setZ(i, this.vertices.getZ(i) + (hide ? -0.16 : 0.16));
        this.vertices.needsUpdate = true;
        hidden = hide;
      }
    };
  }

  orient(angle: number) {
    this.transform.makeRotationY(angle);
  }

  shape(
    g: BufferGeometry,
    at: Point,
    size: Point,
    color: string,
    rot: Point = [0, 0, 0],
    outline = true,
  ) {
    const m = matrix(at, size, rot).premultiply(this.transform);
    const p = g.getAttribute("position"),
      normal = g.getAttribute("normal");
    const v = new Vector3(),
      n = new Vector3(),
      tint = new Color(color);
    // Preserve the source indices, including splits along hard normals.
    // A cylinder or curved ornament only needs one transform per vertex.
    const offset = this.points.length / 3;
    for (let i = 0; i < (g.index?.count ?? p.count); i++)
      this.indices.push(offset + (g.index ? g.index.getX(i) : i));
    for (let id = 0; id < p.count; id++) {
      v.fromBufferAttribute(p, id).applyMatrix4(m);
      n.fromBufferAttribute(normal, id).transformDirection(m);
      const k =
        n.y > 0.6
          ? 1.1
          : n.y < -0.6
            ? 0.51
            : n.x * 0.7 + n.z * 0.3 < -0.1
              ? 0.65
              : 0.97;
      this.points.push(v.x, v.y, v.z);
      this.colors.push(tint.r * k, tint.g * k, tint.b * (0.8 * k + 0.2));
    }
    if (!outline) return;
    if (!edges.has(g)) edges.set(g, new EdgesGeometry(g, 35));
    const lines = edges.get(g)!.getAttribute("position");
    for (let i = 0; i < lines.count; i++) {
      v.fromBufferAttribute(lines, i).applyMatrix4(m);
      this.outlines.push(v.x, v.y, v.z);
    }
  }
  // A convex, two-sided patch for hand-shaped panels and reflections.
  panel(points: Point[], fill: string, outline = true) {
    const tint = new Color(fill);
    const v = new Vector3();
    const first = this.points.length / 3;
    for (const point of points) {
      v.set(...point).applyMatrix4(this.transform);
      this.points.push(v.x, v.y, v.z);
      this.colors.push(tint.r, tint.g, tint.b);
    }
    for (let i = first + 2; i < first + points.length; i++)
      this.indices.push(first, i - 1, i, first, i, i - 1);
    if (outline) this.stroke(...points, points[0]);
  }
  box(p: Point, size: Point, color: string, rot?: Point, ink = true) {
    this.shape(cube, p, size, color, rot, ink);
  }
  cylinder(
    p: Point,
    width: number,
    height: number,
    color: string,
    rot?: Point,
    cone = false,
  ) {
    this.shape(cone ? tip : barrel, p, [width, height, width], color, rot);
  }
  stroke(...pts: Point[]) {
    const v = new Vector3();
    for (let i = 1; i < pts.length; i++)
      for (const j of [i - 1, i]) {
        v.set(...pts[j]).applyMatrix4(this.transform);
        this.outlines.push(v.x, v.y, v.z);
      }
  }
  decal(
    mat: MeshBasicMaterial,
    p: Point,
    w: number,
    h: number,
    rot: Point = [0, 0, 0],
    surface: BufferGeometry = plane,
  ) {
    const mesh = new Mesh(surface, mat);
    mesh.applyMatrix4(matrix(p, [w, h, 1], rot).premultiply(this.transform));
    this.group.add(mesh);
    return mesh;
  }
  finish() {
    if (this.points.length) {
      const geo = new BufferGeometry();
      this.vertices = new Float32BufferAttribute(this.points, 3);
      geo.setAttribute("position", this.vertices);
      geo.setIndex(this.indices);
      this.fill = new Float32BufferAttribute(this.colors, 3);
      geo.setAttribute("color", this.fill);
      this.group.add(
        new Mesh(
          geo,
          new MeshBasicMaterial({
            vertexColors: true,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1,
          }),
        ),
      );
    }
    if (this.outlines.length) {
      const geo = new BufferGeometry();
      const { positions, indices } = brushLines(this.outlines);
      geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      this.group.add(
        new LineSegments(geo, new LineBasicMaterial({ color: pen })),
      );
    }
    this.points = [];
    this.indices = [];
    this.colors = [];
    this.outlines = [];
    return this.group;
  }
}

export function random(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// The offset is baked in local space, so a pen stroke stays on the same
// edge as the camera moves. Keep very short trim and railings single-line.
function brushLines(lines: number[]) {
  const positions: number[] = [],
    indices: number[] = [];
  const rand = random(lines.length + 42);
  const p = new Vector3(),
    start = new Vector3(),
    end = new Vector3(),
    last = new Vector3();
  const delta = new Vector3(),
    shadow = new Vector3();
  for (let k = 0; k < lines.length; k += 6) {
    start.fromArray(lines, k);
    end.fromArray(lines, k + 3);
    const length = start.distanceTo(end);
    const n = length < 0.27 ? 1 : Math.min(48, Math.ceil(length / 0.176));
    const roughness = Math.min(0.0054, length * 0.0045);
    const double = length > 0.26 && rand() < 0.52;
    shadow
      .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
      .normalize()
      .multiplyScalar(0.009);
    last.copy(start);
    let previous = positions.length / 3;
    positions.push(start.x, start.y, start.z);
    for (let j = 1; j <= n; j++) {
      p.lerpVectors(start, end, j / n);
      if (j < n) {
        delta.set(rand() - 0.5, rand() - 0.5, rand() - 0.5);
        p.addScaledVector(delta, 2 * roughness);
      }
      const next = positions.length / 3;
      indices.push(previous, next);
      positions.push(p.x, p.y, p.z);
      previous = next;
      if (double && rand() > 0.19) {
        const press = rand() * 0.77 + 0.6;
        indices.push(next + 1, next + 2);
        positions.push(
          last.x + shadow.x,
          last.y + shadow.y,
          last.z + shadow.z,
          p.x + press * shadow.x,
          p.y + press * shadow.y,
          p.z + press * shadow.z,
        );
      }
      last.copy(p);
    }
  }
  return { positions, indices };
}
