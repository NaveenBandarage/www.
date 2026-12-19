import {
  CircleGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
} from "three";
import { paint, pen } from "./ink";

// A single travelling token and a burst of inked highlights, shared by
// the six stops. The endpoint follows the pack, even during a sprint.
export function pickup(
  scene: Scene,
  shape: CircleGeometry,
  material: MeshBasicMaterial,
) {
  const token = new Mesh(shape, material);
  const glints = new InstancedMesh(
    new PlaneGeometry(),
    paint(64, 64, (c) => {
      c.fillStyle = "#ffe379";
      c.strokeStyle = pen;
      c.lineWidth = 3;
      const star = new Path2D(
        "M30 2 Q36 25 62 33 Q38 36 33 62 Q27 39 2 33 Q27 27 30 2 Z",
      );
      c.fill(star);
      c.stroke(star);
      c.fillStyle = "#fffbea";
      c.beginPath();
      c.arc(32, 32, 6, 0, Math.PI * 2);
      c.fill();
    }),
    9,
  );
  glints.frustumCulled = false;
  token.visible = glints.visible = false;
  scene.add(token, glints);
  const start = new Vector3(),
    position = new Vector3(),
    size = new Vector3(),
    rotation = new Quaternion(),
    transform = new Matrix4();
  let began = -10;
  function collect(from: Vector3, time: number) {
    start.copy(from);
    began = time;
  }
  function update(
    time: number,
    hidden: boolean,
    up: Vector3,
    right: Vector3,
    camera: Quaternion,
    pack: Vector3,
  ) {
    const t = (time - began) / 0.482;
    glints.visible = token.visible = !hidden && t >= 0 && t < 1;
    if (!token.visible) return;
    const arc = Math.sin(Math.PI * t);
    const u = MathUtils.smoothstep(t, 0.026, 1);
    token.position
      .lerpVectors(start, pack, u)
      .addScaledVector(right, 0.59 * arc)
      .addScaledVector(up, 0.88 * arc);
    token.quaternion.copy(camera);
    token.rotateZ(0.66 * arc);
    token.scale.setScalar(0.48 * (1 - u) + 0.081 * arc);
    for (let i = 0; i < glints.count; i++) {
      const a = i * 2.399;
      const spread = 0.172 + 0.42 * t;
      const s =
        (0.046 + 0.071 * (i % 3)) *
        Math.sin(Math.PI * Math.min(1, t * (1 + 0.123 * (i % 3))));
      position
        .copy(token.position)
        .addScaledVector(right, Math.sin(a) * spread)
        .addScaledVector(up, Math.cos(a) * spread - 0.09 * t);
      rotation.setFromAxisAngle(up, 0.31 * Math.sin(a + t)).multiply(camera);
      transform.compose(position, rotation, size.set(s, s * 1.31, s));
      glints.setMatrixAt(i, transform);
    }
    glints.instanceMatrix.needsUpdate = true;
  }
  return {
    update,
    collect,
    pending: (time: number) => time - began < 0.5,
    get active() {
      return token.visible;
    },
  };
}

export function tokenArt() {
  return paint(256, 256, (c) => {
    for (const [r, color] of [
      [122, pen],
      [115, "#cb6726"],
      [107, "#ffe779"],
      [91, "#a66023"],
      [86, "#ffc339"],
    ] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(128, 128, r, 0, Math.PI * 2);
      c.fill();
    }
    c.font = "900 145px sans-serif";
    c.fillStyle = pen;
    c.textAlign = "center";
    c.fillText("Y", 128, 181);
    c.fillStyle = "#fff1a4";
    c.fillText("Y", 126, 174);
    c.strokeStyle = "white";
    c.lineWidth = 8;
    c.beginPath();
    c.arc(128, 128, 108, 3.43, 4.87);
    c.stroke();
  });
}
