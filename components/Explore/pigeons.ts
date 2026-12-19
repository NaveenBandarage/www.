import { Group, MathUtils, Matrix4, Plane, Vector3 } from "three";
import { figure, joint } from "./figure";
import { along, nearest, R, stops } from "./navigation";

const { damp, smoothstep } = MathUtils;
const tau = Math.PI * 2;
const ink = "#2d3049";
const feet = "#ef8560";

// One skeleton per pigeon. The short upper wing folds against the breast,
// with a second hinge for the long primary feathers on the downstroke.
function pigeon(index: number) {
  const mesh = new Group();
  const body = joint(mesh, 0, 0.143, 0);
  const head = joint(body, 0, 0.046, -0.081);
  const tail = joint(body, 0, 0.012, 0.087);
  const sides = [-1, 1].map((sign) => {
    const leg = joint(body, 0.038 * sign, -0.049, 0.014);
    const wing = joint(body, 0.063 * sign, 0.04, -0.047);
    return { sign, leg, wing, tip: joint(wing, 0.14 * sign, 0, 0.011) };
  });
  const { form, oval, stroke, finish, coverage } = figure(mesh);
  const coat = ["#acb4c5", "#848ca6", "#b7b7c6"][index];
  oval(body, coat, [0, 0, 0], [0.093, 0.097, 0.158], 1, 10);
  form(head, "#526078", [
    [-0.058, 0.065, 0.069, 0.021],
    [0.028, 0.072, 0.068, -0.012],
    [0.095, 0.053, 0.052, -0.035],
  ]);
  oval(head, "#429588", [0, 0.031, -0.012], [0.073, 0.019, 0.069]);
  oval(head, "#67517e", [0, 0.052, -0.019], [0.069, 0.015, 0.064]);
  oval(head, "#4b5069", [0, 0.108, -0.039], [0.069, 0.068, 0.071]);
  form(
    head,
    "#ffbb45",
    [
      [0.08, 0.012, 0.038, -0.126],
      [0.093, 0.023, 0.047, -0.127],
      [0.111, 0.015, 0.018, -0.108],
    ],
    0.85,
    7,
  );
  oval(head, "#fff7e4", [0, 0.112, -0.106], [0.012, 0.01, 0.022]);
  oval(
    tail,
    index === 0 ? "#fffaea" : "#58617c",
    [0, 0, 0.087],
    [0.069, 0.019, 0.092],
    0.59,
    8,
  );
  for (const { sign, leg, wing, tip } of sides) {
    const x = sign * 0.064;
    oval(head, "#ffbf55", [x, 0.118, -0.061], [0.009, 0.016, 0.016]);
    oval(head, ink, [x * 1.086, 0.118, -0.064], [0.007, 0.011, 0.01]);
    oval(head, "#fff9e8", [x * 1.162, 0.123, -0.065], [0.002, 0.0038, 0.0044]);
    stroke(leg, feet, 0.008, [
      [0, 0, 0],
      [0, -0.06, 0.009],
      [0, -0.089, -0.008],
    ]);
    for (const toe of [-1, 1])
      stroke(leg, feet, 0.007, [
        [0, -0.086, 0],
        [0.019 * toe, -0.088, -0.051],
      ]);
    oval(
      wing,
      "#808da9",
      [sign * 0.065, 0, 0.032],
      [0.109, 0.028, 0.082],
      0.78,
      10,
    );
    for (const band of [0.088, 0.126])
      oval(
        wing,
        ink,
        [sign * band, 0.014, 0.026],
        [0.012, 0.012, 0.067],
        0.59,
        8,
      );
    for (let k = 0; k < 5; k++) {
      const length = 0.219 - 0.019 * k;
      oval(
        tip,
        k === 0 ? ink : "#525d77",
        [sign * length * 0.435, -0.004 * k, -0.047 + 0.034 * k],
        [length * 0.55, 0.014, 0.026],
        0.66,
        7,
      );
    }
  }
  const skeleton = finish();
  function pose(t: number, flight: number, height: number, roll: number) {
    const peck =
      Math.max(0, Math.sin(t * 3.17 + 0.85 * Math.cos(1.7 * t))) ** 5 *
      (1 - flight);
    const flap = Math.sin(t * (31 + index));
    body.position.y = 0.144 + height - 0.032 * peck + 0.036 * flight * flap;
    body.rotation.x = -0.52 * peck + 0.16 * flight;
    body.rotation.z = roll;
    head.rotation.x = -0.77 * peck - 0.15 * flight;
    head.rotation.y = 0.54 * Math.sin(t * 2.18) * (1 - flight) * (1 - peck);
    head.position.z = -0.083 - 0.013 * Math.cos(4 * t);
    tail.rotation.x = -0.185 + 0.32 * flight;
    tail.scale.x = 1 + 0.58 * flight;
    for (const { sign, leg, wing, tip } of sides) {
      leg.rotation.x = -1.66 * flight;
      wing.rotation.order = "YZX";
      wing.rotation.y = sign * (-1.34 + 1.26 * flight);
      wing.rotation.z = sign * (-0.213 + flight * (0.52 + flap * 1.04));
      wing.rotation.x = -1.12 * (1 - flight);
      tip.rotation.y = sign * (-0.111 + 0.059 * flight);
      tip.rotation.z =
        sign * (flight * (-0.32 - 0.47 * Math.cos(t * (31 + index))));
      tip.scale.x = 0.54 + 0.46 * flight;
    }
  }
  return { mesh, pose, coverage, dispose: () => skeleton.dispose() };
}

export function pigeons(world: Group) {
  // Only one intersection is within sight. Share three rigs across all six.
  const flock = [-0.43, 0.02, 0.32].map((angle, i) => {
    const bird = pigeon(i);
    world.add(bird.mesh);
    return {
      ...bird,
      angle,
      radius: [2.49, 2.92, 2.185][i],
      phase: 0,
      cruise: false,
      heading: 0,
    };
  });
  const center = new Vector3(),
    axis = new Vector3(),
    side = new Vector3();
  const radial = new Vector3(),
    tangent = new Vector3(),
    normal = new Vector3();
  const basis = new Matrix4();
  let district = -1,
    time = 0;

  function update(
    up: Vector3,
    dt: number,
    zoom: number,
    reduced: boolean,
    foreground?: Plane,
  ) {
    if (!reduced) time += dt;
    const i = nearest(up);
    if (i !== district) {
      district = i;
      const from = stops[i].up;
      const to = stops.find((s) => s.up.dot(from) === 0).up;
      along(from, to, i === 0 ? 10.62 : 0, 0, center);
      axis
        .copy(to)
        .projectOnPlane(center)
        .normalize()
        .multiplyScalar(i === 0 ? -1 : 1);
      side.crossVectors(axis, center);
      for (const bird of flock) {
        bird.phase = bird.heading = 0;
        bird.cruise = false;
      }
    }
    for (const [j, bird] of flock.entries()) {
      const { mesh, radius, angle } = bird;
      const arc = radius / R;
      const point = (theta: number) => {
        radial
          .copy(axis)
          .multiplyScalar(Math.cos(theta))
          .addScaledVector(side, Math.sin(theta));
        normal
          .copy(center)
          .multiplyScalar(Math.cos(arc))
          .addScaledVector(radial, Math.sin(arc));
      };
      point(angle);
      const range = normal.distanceTo(up) * R;
      mesh.visible = range < 23 && zoom < 0.47;
      if (!mesh.visible) continue;
      if (reduced) {
        bird.phase = 0;
        bird.cruise = false;
      }
      const atRest = bird.phase === 0 && !bird.cruise;
      // Stagger the launch. Stay aloft for another circuit if someone
      // is still standing where the bird is about to land.
      if (!reduced && (!atRest || range < 1.87 + j * 0.127)) {
        bird.phase += dt * (1.88 + 0.08 * j);
        if (bird.phase >= tau) {
          bird.phase -= tau;
          if (!bird.cruise) bird.phase = 0;
        }
      }
      if (bird.phase > Math.PI && bird.phase < Math.PI + 0.2)
        bird.cruise = range < 3.56;
      const p = bird.phase;
      const lift =
        (bird.cruise && p < Math.PI ? 1 : smoothstep(p, 0, 1.46)) *
        (bird.cruise ? 1 : smoothstep(tau - p, 0, 1.55));
      const flight = bird.cruise
        ? 1
        : smoothstep(Math.min(p, tau - p), 0, 0.29);
      const height = (2.86 + 0.29 * j) * lift;
      // Launch and brake almost vertically to clear the parked cab,
      // the record table and the people around each crossing.
      const brake = bird.cruise
        ? 0
        : 0.84 * smoothstep(Math.abs(p - Math.PI), 0, 1.67);
      const theta = angle + p - brake * Math.sin(p);
      point(theta);
      tangent
        .copy(axis)
        .multiplyScalar(-Math.sin(theta))
        .addScaledVector(side, Math.cos(theta));
      if (foreground) {
        const center = radial.copy(normal).multiplyScalar(R + height + 0.144);
        bird.coverage.value = smoothstep(
          foreground.distanceToPoint(center),
          0,
          0.68,
        );
      }
      mesh.position.copy(normal).multiplyScalar(R);
      basis.makeBasis(
        radial.crossVectors(tangent, normal),
        normal,
        tangent.negate(),
      );
      mesh.quaternion.setFromRotationMatrix(basis);
      bird.heading = damp(
        bird.heading,
        p || bird.cruise ? 0 : [1.16, -0.27, -2.37][j],
        16,
        dt,
      );
      mesh.rotateY(bird.heading);
      bird.pose((reduced ? 0 : time) + j * 1.543, flight, height, -0.23 * lift);
    }
  }
  return { update, dispose: () => flock.forEach((p) => p.dispose()) };
}
