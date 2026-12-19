import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Sphere,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NotEqualStencilFunc,
  ReplaceStencilOp,
  Vector3,
} from "three";
import type { Point } from "./ink";
import { R } from "./navigation";

type Vertex = [number, number];

// The same distant key light is used by the character shader. Its projection
// on each tangent plane gives one consistent direction, even upside down.
const sun = new Vector3(0.63, 0.26, -0.79).normalize();

export function streetShadows() {
  const vertices: number[] = [],
    indices: number[] = [];
  function polygon(m: Matrix4, border: Vertex[], center: Vertex) {
    // Subdivide the fan into short strips to hug the surface of the globe.
    const steps = Math.max(
      1,
      Math.ceil(
        Math.max(
          ...border.map(([x, z]) => Math.hypot(x - center[0], z - center[1])),
        ) / 0.99,
      ),
    );
    const point = new Vector3();
    const sample = (p: Vertex, t: number) =>
      point
        .set(
          center[0] + t * (p[0] - center[0]),
          0,
          center[1] + t * (p[1] - center[1]),
        )
        .applyMatrix4(m)
        .setLength(R + 0.012)
        .toArray();
    const start = vertices.length / 3;
    vertices.push(...sample(center, 0));
    for (let i = 0; i < border.length; i++) {
      const left = start + 1 + i * steps;
      const right = start + 1 + ((i + 1) % border.length) * steps;
      indices.push(start, left, right);
      for (let j = 0; j < steps; j++) {
        vertices.push(...sample(border[i], (j + 1) / steps));
        if (j)
          indices.push(
            left + j - 1,
            left + j,
            right + j,
            left + j - 1,
            right + j - 1,
            right + j,
          );
      }
    }
  }

  function ray(m: Matrix4, h: number): Vertex {
    const d = sun
      .clone()
      .transformDirection(m.clone().invert())
      .multiplyScalar(-0.86 * h);
    return [d.x, d.z];
  }
  function box(
    m: Matrix4,
    w: number,
    d: number,
    h: number,
    base = 0,
    x = 0,
    z = 0,
  ) {
    const [u, v] = ray(m, Math.min(h, 7.8));
    const [a, b] = ray(m, base);
    const sx = Math.sign(u) || 1,
      sz = Math.sign(v) || 1;
    const hw = (sx * w) / 2,
      hd = (sz * d) / 2;
    // Six points on the silhouette of the projected prism.
    const hull: Vertex[] = [
      [a - hw, b - hd],
      [a + hw, b - hd],
      [u + hw, v - hd],
      [u + hw, v + hd],
      [u - hw, v + hd],
      [a - hw, b + hd],
    ];
    const border: Vertex[] = [];
    for (let i = 0; i < hull.length; i++) {
      const p = hull[i],
        q = hull[(i + 1) % hull.length];
      const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.05);
      for (let j = 0; j < n; j++)
        border.push([
          p[0] + x + ((q[0] - p[0]) * j) / n,
          p[1] + z + ((q[1] - p[1]) * j) / n,
        ]);
    }
    polygon(m, border, [x + (a + u) / 2, z + (b + v) / 2]);
  }
  // Thin open forms, such as a bike frame, need their own silhouettes.
  function rod(
    m: Matrix4,
    [x, y, z]: Point,
    [u, v, w]: Point,
    diameter: number,
  ) {
    const [a, b] = ray(m, y),
      [c, d] = ray(m, v);
    const x0 = x + a,
      z0 = z + b,
      x1 = u + c,
      z1 = w + d;
    const length = Math.hypot(x1 - x0, z1 - z0);
    if (length < 0.0001) return;
    const dx = ((z0 - z1) * diameter) / (2 * length),
      dz = ((x1 - x0) * diameter) / (2 * length);
    polygon(
      m,
      [
        [x0 + dx, z0 + dz],
        [x0 - dx, z0 - dz],
        [x1 - dx, z1 - dz],
        [x1 + dx, z1 + dz],
      ],
      [(x0 + x1) / 2, (z0 + z1) / 2],
    );
  }
  function crown(
    m: Matrix4,
    scale: number,
    seed: number,
    height = 3.34 * scale,
  ) {
    const [x, z] = ray(m, height);
    const leaves: Vertex[] = [];
    const segments = scale < 0.45 ? 13 : 64;
    for (let i = 0; i < segments; i++) {
      const t = (i * 2 * Math.PI) / segments;
      const edge =
        (1.61 +
          0.125 * Math.sin(t * 7 + seed) +
          0.082 * Math.sin(t * 19) +
          0.064 * Math.sin(t * 31 + seed)) *
        scale;
      leaves.push([x + edge * Math.cos(t), z + 0.92 * edge * Math.sin(t)]);
    }
    polygon(m, leaves, [x, z]);
  }
  // A street-level camera sees only a small cap of the planet. Group
  // triangles by octant and dominant axis, sharing one position buffer.
  const batches: { mesh: Mesh; axis: Vector3; arc: number }[] = [];
  function finish() {
    const positions = new Float32BufferAttribute(vertices, 3);
    const regions = Array.from({ length: 24 }, () => [] as number[]);
    for (let j = 0; j < indices.length; j += 3) {
      const k = indices[j] * 3;
      const x = vertices[k],
        y = vertices[k + 1],
        z = vertices[k + 2];
      const u = Math.abs(x),
        v = Math.abs(y),
        w = Math.abs(z);
      const major = u > v && u > w ? 0 : v > w ? 1 : 2;
      const octant = Number(x > 0) + 2 * Number(y > 0) + 4 * Number(z > 0);
      regions[major * 8 + octant].push(
        indices[j],
        indices[j + 1],
        indices[j + 2],
      );
    }
    vertices.length = indices.length = 0;
    // Stencil keeps overlapping silhouettes a single flat wash of ink.
    const material = new MeshBasicMaterial({
      color: "#24374b",
      transparent: true,
      opacity: 0.36,
      side: DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: NotEqualStencilFunc,
      stencilZPass: ReplaceStencilOp,
    });
    const group = new Group(),
      v = new Vector3();
    for (const region of regions) {
      if (!region.length) continue;
      const axis = new Vector3();
      for (const i of region) axis.add(v.fromBufferAttribute(positions, i));
      axis.normalize();
      let min = 1;
      for (const i of region)
        min = Math.min(
          min,
          axis.dot(v.fromBufferAttribute(positions, i).normalize()),
        );
      const arc = Math.acos(min);
      const geo = new BufferGeometry();
      geo.setAttribute("position", positions);
      geo.setIndex(region);
      geo.boundingSphere = new Sphere(
        axis.clone().multiplyScalar((R + 0.012) * min),
        (R + 0.012) * Math.sin(arc) + 0.015,
      );
      const mesh = new Mesh(geo, material);
      group.add(mesh);
      batches.push({ mesh, axis, arc });
    }
    return group;
  }
  function cull(eye: Vector3) {
    const distance = eye.length();
    const horizon = Math.acos(Math.min(1, (R - 0.055) / distance)) + 0.085;
    for (const { mesh, axis, arc } of batches)
      mesh.visible =
        axis.dot(eye) > distance * Math.cos(Math.min(Math.PI, horizon + arc));
  }
  return { box, rod, crown, finish, cull };
}
