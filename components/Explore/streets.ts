import { paving, yard } from "./yards";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from "three";
import { along, type Block, quarter, R, stops } from "./navigation";
import { pavement, meadow } from "./pavement";

const half = 6.4;
const edge = R * Math.asin(Math.tan(half / R));
const end = quarter / 2;
// Using the two signed distances to the intersecting circles instead of
// longitude/latitude avoids singularities and matches every curb at the seams.
function patch(
  material: MeshBasicMaterial,
  coord: (x: number, v: number) => Vector3,
) {
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const n = 24;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / n;
      const a = coord((u * 2 - 1) * half, v).multiplyScalar(R);
      p.push(a.x, a.y, a.z);
      uv.push(u, 1 - v);
      const k = j * (n + 1) + i;
      if (i && j) index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return new Mesh(g, material);
}
export function streets() {
  const city = new Group();
  const streets = (["street", "park", "boardwalk"] as const).map((surface) => ({
    junction: pavement(true, surface, half, half * 2),
    road: pavement(false, surface, half, end - edge),
  }));
  const trailhead = pavement(false, "street", half, end - edge, true);
  const surfaces = paving(meadow());
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) {
        const material = surfaces[Number(x > 0) + 2 * Number(y < 0)];
        city.add(yard(material, x, y, z, half));
      }
  for (const [id, { up: a }] of stops.entries()) {
    const { junction, road } = streets[id === 2 ? 1 : id === 3 ? 2 : 0];
    const exits = stops.filter(({ up: b }) => a.dot(b) === 0);
    const b = exits[0].up,
      side = new Vector3().crossVectors(b, a);
    city.add(
      patch(junction, (x, v) => {
        const h = Math.sin(x / R),
          d = Math.sin(((2 * v - 1) * half) / R);
        return a
          .clone()
          .multiplyScalar(Math.sqrt(1 - h * h - d * d))
          .addScaledVector(b, d)
          .addScaledVector(side, h);
      }),
    );
    for (const { up: b } of exits)
      city.add(
        patch(
          id !== 2 && id !== 3 && (b === stops[2].up || b === stops[3].up)
            ? trailhead
            : road,
          (x, v) => {
            const start = R * Math.asin(Math.sin(half / R) / Math.cos(x / R));
            return along(a, b, start + (end - start) * v, x);
          },
        ),
      );
  }
  return city;
}

// Bake indirect shade from the façades and street furniture into the existing
// pavement vertices. Use the same world-space distances on both sides of a
// junction, including the courtyards. This requires no per-frame shadow map.
export function pavementLight(world: Group, blocks: Block[]) {
  const sources = blocks
    .filter((b) => b.height > 0.26 && !b.stair)
    .map((b) => {
      const span = Math.min(b.width, b.depth);
      const reach = Math.min(3.9, 0.67 + span * 0.29 + b.height * 0.14);
      const strength = Math.min(0.62, 0.21 + span * 0.14, b.height * 0.38);
      const center = new Vector3().setFromMatrixPosition(
        b.inverse.clone().invert(),
      );
      return {
        b,
        reach,
        strength,
        center,
        radius: Math.hypot(b.width, b.depth) * 0.5 + reach + 0.4,
      };
    });
  for (const ground of world.children) {
    if (
      !(ground instanceof Mesh) ||
      !(ground.material instanceof MeshBasicMaterial)
    )
      continue;
    const g: BufferGeometry = ground.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const sphere = g.boundingSphere!;
    const sourcesHere = sources.filter(
      (s) => sphere.center.distanceTo(s.center) <= sphere.radius + s.radius,
    );
    const p = g.getAttribute("position");
    const paint = new Float32BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      let shade = 0;
      for (const { b, reach, strength } of sourcesHere) {
        const m = b.inverse.elements;
        const u = Math.abs(x * m[0] + y * m[4] + z * m[8] + m[12]);
        if (u > b.width * 0.5 + reach) continue;
        const v = Math.abs(x * m[2] + y * m[6] + z * m[10] + m[14]);
        if (v > b.depth * 0.5 + reach) continue;
        const d = b.round
          ? Math.max(0, Math.sqrt(u * u + v * v) - b.width * 0.5)
          : Math.sqrt(
              Math.max(0, u - b.width * 0.5) ** 2 +
                Math.max(0, v - b.depth * 0.5) ** 2,
            );
        if (d < reach) shade = Math.max(shade, strength * (1 - d / reach) ** 2);
      }
      // Warm pavement in direct light. Sky fill stays blue in the shade.
      const light =
        1 +
        0.038 * Math.sin(x * 0.37 + y * 0.68) * Math.cos(z * 0.73 - x * 0.28);
      paint.setXYZ(
        i,
        light * 1.072 - shade,
        light * 1.021 - 0.91 * shade,
        light * 0.979 - 0.61 * shade,
      );
    }
    g.setAttribute("color", paint);
    ground.material.vertexColors = true;
  }
}
