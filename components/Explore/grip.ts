import { Bone, Quaternion, Vector3 } from "three";
import type { Role } from "./residents";

interface Sleeve {
  sign: number;
  arm: Bone;
  elbow: Bone;
  strap?: Bone;
  brush?: Bone;
}
const down = new Vector3(0, -1, 0);
const line = new Vector3(),
  pole = new Vector3(),
  upper = new Vector3(),
  fore = new Vector3();
const shoulder = new Quaternion(),
  lower = new Quaternion();
const target = new Vector3(),
  offset = new Vector3();
const rotation = new Quaternion();

// Two-bone reach in the torso frame. Select the outward solution for
// each elbow so the forearms don't cross as the hands rise to the face.
function hold({ sign, arm, elbow }: Sleeve, hand: Vector3, amount = 1) {
  const a = 0.254,
    b = 0.292;
  line.subVectors(hand, arm.position);
  const d = Math.max(0.06, Math.min(line.length(), a + b - 0.002));
  line.normalize();
  pole
    .set(sign * 0.74, -1, 0.035)
    .projectOnPlane(line)
    .normalize();
  const projection = (d * d + a * a - b * b) / (2 * d);
  upper
    .copy(line)
    .multiplyScalar(projection)
    .addScaledVector(pole, Math.sqrt(a * a - projection * projection));
  fore.copy(line).multiplyScalar(d).sub(upper);
  shoulder.setFromUnitVectors(down, upper.normalize());
  lower.setFromUnitVectors(down, fore.normalize());
  arm.quaternion.slerp(shoulder, amount);
  lower.premultiply(shoulder.invert());
  elbow.quaternion.slerp(lower, amount);
}

export function handleLens(
  gear: Bone,
  head: Bone,
  arms: Sleeve[],
  camera: boolean,
  study: number,
) {
  // The viewfinder is above the camera lens. Binoculars meet both eyes.
  offset
    .set(0, camera ? 0.04 : 0.105, camera ? -0.212 : -0.251)
    .applyQuaternion(head.quaternion)
    .add(head.position);
  gear.position.set(0, 0.069, -0.257).lerp(offset, study);
  gear.position.z -= 0.114 * Math.sin(study * Math.PI);
  gear.rotation.set(-0.21, 0, 0);
  gear.quaternion.slerp(head.quaternion, study);
  for (const side of arms) {
    target
      .set(0.137 * side.sign, -0.019, -0.005)
      .applyQuaternion(gear.quaternion)
      .add(gear.position);
    hold(side, target);
    const strap = side.strap;
    if (strap) {
      target
        .set(0.098 * side.sign, 0.005, 0.023)
        .applyQuaternion(gear.quaternion)
        .add(gear.position)
        .sub(strap.position);
      strap.scale.y = target.length() / 0.33;
      strap.quaternion.setFromUnitVectors(down, target.normalize());
    }
  }
}

export function handleStand(
  role: Role,
  hips: Bone,
  body: Bone,
  arms: Sleeve[],
  time: number,
  task: number,
) {
  if (role !== "dj" && role !== "artist") return;
  const brush = arms[1].brush;
  brush?.quaternion.identity();
  if (!task) return;
  // Release the desk before looking all the way over a shoulder.
  task *= Math.max(0, 1 - Math.abs(hips.rotation.y) * 1.24);
  // The equipment is stationary in the local street frame, even when the
  // person's torso rocks to the beat. Convert contact points back to bones.
  rotation.multiplyQuaternions(hips.quaternion, body.quaternion).invert();
  offset
    .copy(body.position)
    .applyQuaternion(hips.quaternion)
    .add(hips.position);
  for (const side of arms) {
    const sign = side.sign;
    if (role === "artist") {
      if (sign < 0) continue;
      const x = 0.101 * Math.sin(time * 2.37);
      target.set(
        0.247 + 0.92 * x,
        1.073 + 0.104 * Math.sin(time * 4.08),
        -0.408 + 0.37 * x,
      );
    } else {
      const beat = time * 5.55;
      const mixer = sign === 1 ? 0.5 + 0.5 * Math.sin(beat * 0.35) : 0;
      target.set(
        sign * (0.435 - 0.315 * mixer + 0.031 * Math.cos(beat)),
        1.045 + 0.025 * mixer,
        -0.421 + 0.069 * Math.sin(beat * sign),
      );
    }
    target.sub(offset).applyQuaternion(rotation);
    hold(side, target, task);
    if (side.brush) {
      target
        .set(0.37, 0.223 + 0.11 * Math.sin(time * 4.08), -0.915)
        .normalize()
        .applyQuaternion(rotation)
        .applyQuaternion(shoulder.copy(side.arm.quaternion).invert())
        .applyQuaternion(lower.copy(side.elbow.quaternion).invert());
      side.brush.quaternion.slerp(lower.setFromUnitVectors(down, target), task);
    }
  }
}
