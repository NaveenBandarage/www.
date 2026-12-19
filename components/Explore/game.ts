import { pickup, tokenArt } from "./pickup";
import {
  CircleGeometry,
  InstancedMesh,
  Fog,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Plane,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
  MathUtils,
  Texture,
  Material,
  BufferGeometry,
} from "three";
import {
  groundAt,
  sightLine,
  nearest,
  R,
  start,
  stops,
  walk,
  waypoint,
} from "./navigation";
import { placeLabels } from "./mapLabels";
import { buildCity } from "./city";
import { locals } from "./locals";
import { conversation, residents } from "./residents";
import { pedestrians } from "./pedestrians";
import { pigeons } from "./pigeons";
import { walkSpeed, runSpeed, nextStride } from "./stride";
import { steering, jumpCycle, shortestTurn, pivot } from "./steering";
import { createPlayer } from "./player";
import { citySky } from "./sky";

interface Events {
  graphicsLost?: (lost: boolean) => void;
  district: (name: string) => void;
  footfall?: (district: number, speed: number, impact: boolean) => void;
  collect: (name: string, count: number) => void;
  overview: (active: boolean) => void;
  label: (id: number, x: number, y: number, visible: boolean) => void;
  guidance: (id: number, bearing: number) => void;
  moved: () => void;
  marker: (id: number, x: number, y: number, near: boolean) => void;
  dialogue: (speaker: number, line: string, last: boolean) => void;
}
const clamp = MathUtils.clamp;
const controlled = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
  "Space",
  "KeyQ",
  "KeyE",
  "KeyF",
  "Enter",
  "KeyM",
  "Escape",
];

export function play(canvas: HTMLCanvasElement, events: Events) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    stencil: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.localClippingEnabled = true;
  const scene = new Scene(),
    camera = new PerspectiveCamera(56, 1, 0.055, 350);
  const sky = citySky(() => {
    resized = true;
  });
  scene.add(sky.mesh);
  const fog = new Fog("#deebf3", 12, 42);
  scene.fog = fog;
  const {
    world,
    reflection,
    canopyDepth,
    bridgeClip,
    blocks,
    steps,
    pieces,
    tokenPositions,
    signals,
    animated,
    shadows,
  } = buildCity(sky.daylight);
  const player = createPlayer();
  const birds = pigeons(world);
  const people = pedestrians(world, blocks);
  const neighbors = locals(world, blocks, shadows);
  world.add(shadows.finish());
  const visited = new Set<number>();
  let destination = -1,
    speaker = -1,
    framing = 0,
    shoulder = 0,
    rise = 0,
    line = 0,
    speakingUntil = 0;
  let script: string[] = [];
  const shot = new Vector3(),
    aim = new Vector3(),
    glance = new Vector3();
  const shotOrientation = new Quaternion(),
    shotBasis = new Matrix4();
  let cameraSide = 1,
    gaze = 0;
  const art = tokenArt();
  const tokenShape = new CircleGeometry(0.46, 36);
  const capture = pickup(scene, tokenShape, art);
  const bagPosition = new Vector3();
  const coins = tokenPositions.map((up) => {
    const coin = new Mesh(tokenShape, art);
    coin.position.copy(up).multiplyScalar(R + 1.2);
    scene.add(coin);
    return coin;
  });
  const pins = stops.map(() => ({ x: 0, y: 0, facing: 0 }));
  const location = { x: 0, y: 0, facing: 0 };
  scene.add(world, player.mesh);
  const pose = start(),
    keys = new Set<string>();
  let reduced = false,
    map = false,
    zoom = 0,
    yawTotal = 0,
    phase = 0,
    look = 0,
    angle = 0.24,
    time = 0,
    velocityX = 0,
    velocityY = 0,
    lean = 0,
    driftX = 0,
    driftY = 0,
    lastStep = -1,
    compression = 0,
    anticipation = 0,
    air = 0,
    lead = 1,
    running = 0;
  let elevation = 0,
    eyeLevel = 0,
    grounded = true,
    lift = 0,
    vertical = 0,
    found = 0,
    current = nearest(pose.up),
    moved = false;
  let last = performance.now(),
    raf = 0,
    drag: number | undefined,
    lastX = 0,
    lastY = 0;
  let sprint = 0,
    stickX = 0,
    stickY = 0;
  const steer = steering();
  const jumps = jumpCycle();
  let pendingX = 0,
    pendingY = 0;
  const mapRotation = new Quaternion();
  const up = new Vector3(),
    back = new Vector3(),
    right = new Vector3(),
    focus = new Vector3(),
    head = new Vector3(),
    speakerFace = new Vector3(),
    sample = new Vector3();
  const basis = new Matrix4();
  const foreground = new Plane();
  let width = 0,
    height = 0,
    resized = false;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    resized = true;
    width = w;
    height = h;
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.85 ? 68 : 59;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        1.65,
        Math.sqrt(3400000 / (w * h)),
      ),
    );
    renderer.setSize(w, h, false);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  function resetInput() {
    steer.reset();
    jumps.cancel();
    pendingX = pendingY = 0;
    keys.clear();
    sprint = stickX = stickY = 0;
    drag = undefined;
  }
  function nextLine() {
    if (map || !grounded) return;
    if (speaker < 0) {
      const i = neighbors.nearestResident(pose.up);
      if (i < 0) return;
      speaker = i;
      resetInput();
      velocityX = velocityY = 0;
      const target = neighbors.cast[i].normal;
      const tangent = glance.copy(target).projectOnPlane(pose.up).normalize();
      cameraSide = tangent.dot(right) >= 0 ? 1 : -1;
      script = conversation(residents[i], !coins[i].visible, visited.has(i));
      line = 0;
    } else if (++line >= script.length) {
      visited.add(speaker);
      endTalk();
      return;
    }
    speakingUntil = time + script[line].length * 0.039;
    events.dialogue(speaker, script[line], line === script.length - 1);
  }
  function endTalk() {
    speaker = -1;
    resetInput();
    events.dialogue(-1, "", false);
    canvas.focus({ preventScroll: true });
  }
  function overview(value: boolean) {
    if (speaker >= 0) return;
    resetInput();
    if (value) mapRotation.identity();
    velocityX = velocityY = running = driftX = driftY = lean = 0;
    map = value;
    events.overview(map);
  }
  function guide(i: number) {
    destination = i;
    if (map) overview(false);
    events.guidance(i, 0);
    if (i >= 0 || document.activeElement === document.body)
      canvas.focus({ preventScroll: true });
  }
  function jump() {
    if (speaker < 0 && !map) jumps.press();
  }
  function keydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || !controlled.includes(e.code))
      return;
    const activate = e.code === "Enter" || e.code === "Space";
    if (
      activate &&
      (e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLAnchorElement)
    )
      return;
    if (speaker >= 0) {
      e.preventDefault();
      if (!e.repeat && (activate || e.code === "KeyF")) nextLine();
      if (e.code === "Escape") endTalk();
      return;
    }
    if (e.code === "KeyF" || e.code === "Enter") {
      e.preventDefault();
      if (!e.repeat) nextLine();
      return;
    }
    e.preventDefault();
    if (e.code === "KeyM" && !e.repeat) overview(!map);
    if (e.code === "Escape") {
      if (map) overview(false);
      else if (destination >= 0) guide(-1);
    }
    if (e.code === "Space" && !e.repeat) jump();
    keys.add(e.code);
  }
  function keyup(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  function pointerDown(e: PointerEvent) {
    if (speaker >= 0 || e.button !== 0 || drag !== undefined) return;
    canvas.focus({ preventScroll: true });
    drag = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(drag);
  }
  function orbit(x: number, y: number) {
    if (map) {
      const screenUp = pose.ahead.clone().applyQuaternion(mapRotation);
      const screenRight = pose.ahead
        .clone()
        .cross(pose.up)
        .applyQuaternion(mapRotation);
      mapRotation.premultiply(new Quaternion().setFromAxisAngle(screenUp, -x));
      mapRotation
        .premultiply(new Quaternion().setFromAxisAngle(screenRight, -y))
        .normalize();
    } else {
      pose.ahead.applyAxisAngle(pose.up, x);
      angle = shortestTurn(angle + x);
      const cs = Math.cos(x),
        sn = Math.sin(x);
      const vx = velocityX;
      velocityX = vx * cs + velocityY * sn;
      velocityY = velocityY * cs - vx * sn;
      yawTotal += x;
      look = clamp(look + y, camera.aspect < 0.85 ? -0.61 : -0.49, 0.87);
    }
  }
  function pointerMove(e: PointerEvent) {
    if (drag !== e.pointerId) return;
    pendingX += (e.clientX - lastX) * 0.006;
    pendingY += (e.clientY - lastY) * 0.004;
    lastX = e.clientX;
    lastY = e.clientY;
  }
  function pointerUp(e: PointerEvent) {
    if (drag === e.pointerId) drag = undefined;
  }
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  // Three rebuilds the GL resources when the browser restores a tab.
  // Retain the simulation and force a redraw even on the paused globe.
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      cancelAnimationFrame(raf);
      resetInput();
      events.graphicsLost?.(true);
    },
    options,
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      resetInput();
      resized = true;
      last = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(render);
      events.graphicsLost?.(false);
    },
    options,
  );
  window.addEventListener("keydown", keydown, options);
  window.addEventListener("keyup", keyup, options);
  window.addEventListener("blur", resetInput, options);
  canvas.addEventListener("pointerdown", pointerDown, options);
  canvas.addEventListener("pointermove", pointerMove, options);
  canvas.addEventListener("lostpointercapture", pointerUp, options);

  const key = (...codes: string[]) =>
    Number(codes.some((code) => keys.has(code)));
  function update(dt: number) {
    if (jumps.begin(dt, grounded, phase)) {
      vertical = 6.6;
      grounded = false;
    }
    const followPointer = reduced ? 1 : 1 - Math.exp(-28 * dt);
    const pX = pendingX * followPointer,
      pY = pendingY * followPointer;
    if (pX || pY) {
      orbit(pX, pY);
      pendingX -= pX;
      pendingY -= pY;
      if (Math.abs(pendingX) + Math.abs(pendingY) < 0.00005)
        pendingX = pendingY = 0;
    }
    if (speaker >= 0) {
      compression = MathUtils.damp(compression, 0, 19, dt);
      air = 0;
      const target = neighbors.cast[speaker].normal;
      const delta =
        Math.atan2(target.dot(right), target.dot(pose.ahead)) - angle;
      angle +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-10 * dt));
      anticipation = MathUtils.damp(anticipation, 0, 16, dt);
      lean = MathUtils.damp(lean, 0, 16, dt);
      running = MathUtils.damp(running, 0, 16, dt);
      driftX = MathUtils.damp(driftX, 0, 10, dt);
      driftY = MathUtils.damp(driftY, 0, 10, dt);
      return;
    }
    const dx = key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft") + stickX;
    const dy = key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown") + stickY;
    const yaw = key("KeyQ") - key("KeyE");
    if (map) {
      if (dx || dy || yaw) orbit((dx + yaw) * dt * 2, dy * dt * 2);
      return;
    }
    if (yaw) orbit(yaw * dt * 2.25, 0);
    const intent = steer.step(
      dx,
      dy,
      Boolean(yaw || pX || drag !== undefined),
      dt,
      reduced,
    );
    if (intent.yaw) orbit(intent.yaw, 0);
    const mag = Math.hypot(dx, dy);
    if (mag && !moved) {
      moved = true;
      events.moved();
    }
    const pace = key("ShiftLeft", "ShiftRight")
      ? runSpeed
      : MathUtils.lerp(walkSpeed, runSpeed, sprint);
    const step = pivot(angle, intent.x, intent.y, dt);
    angle = step.angle;
    const drive = grounded ? step.drive : 1;
    const target = (pace * drive) / Math.max(1, mag);
    const rate = !grounded
      ? 4
      : mag > 0
        ? (pace > walkSpeed ? 8.7 : 11.5) + 8 * (1 - drive)
        : 13.5;
    const bias = clamp((mag * target - running) * 0.049, -0.081, 0.12);
    anticipation = MathUtils.damp(anticipation, reduced ? 0 : bias, 12, dt);
    velocityX = MathUtils.damp(velocityX, intent.x * target, rate, dt);
    velocityY = MathUtils.damp(velocityY, intent.y * target, rate, dt);
    if (!mag && Math.hypot(velocityX, velocityY) < 0.025)
      velocityX = velocityY = 0;
    const turn = step.turn;
    lean = MathUtils.damp(lean, reduced ? 0 : -0.13 * Math.sin(turn), 10, dt);
    const before = elevation;
    vertical -= 18 * dt;
    const height = before + vertical * dt;
    const distance = walk(
      pose,
      velocityX * dt,
      velocityY * dt,
      blocks,
      Math.max(before, height),
    );
    const floor = groundAt(
      pose.up,
      before > 0 ? blocks : steps,
      before,
      grounded,
    );
    const impact = height <= floor && !grounded && vertical < -2.2;
    // Follow a descending tread without triggering the jump animation on
    // each step. A larger drop still enters free fall.
    if (
      height <= floor ||
      (grounded && vertical <= 0 && before - floor < 0.142)
    ) {
      elevation = floor;
      vertical = 0;
      grounded = true;
    } else {
      elevation = height;
      grounded = false;
    }
    lift = elevation - floor;
    const jumpPose = jumps.pose(dt, grounded, lift, vertical, impact);
    air = jumpPose.air;
    lead = jumpPose.lead;
    compression = reduced ? 0 : jumpPose.compression;
    const previous = phase;
    phase = nextStride(phase, distance, running, jumpPose);
    const contact = Math.floor(2 * previous) !== Math.floor(2 * phase);
    if (
      impact ||
      (grounded && contact && running > 0.45 && time - lastStep > 0.133)
    ) {
      events.footfall?.(current, running, impact);
      lastStep = time;
    }
    running = MathUtils.damp(running, distance / dt, 32, dt);
    if (running < 0.01) running = 0;
    const follow = reduced ? 0 : Math.min(1, running / 2);
    driftX = MathUtils.damp(driftX, velocityX * follow, 7, dt);
    driftY = MathUtils.damp(driftY, velocityY * follow, 7, dt);
    const district = nearest(pose.up);
    if (district !== current) {
      current = district;
      events.district(stops[current].name);
    }
    coins.forEach((coin, i) => {
      if (coin.visible && pose.up.distanceTo(tokenPositions[i]) * R < 1.08) {
        coin.visible = false;
        if (!reduced) capture.collect(coin.position, time);
        player.earn?.(i, time + (reduced ? 0 : 0.394));
        events.collect(stops[i].name, ++found);
        if (destination === i) guide(-1);
      }
    });
  }

  function render(now: number) {
    const idle =
      !keys.size &&
      !stickX &&
      !stickY &&
      drag === undefined &&
      !pendingX &&
      !pendingY &&
      !resized;
    // The overview pauses the city. Keep the final frame until a gesture,
    // key or resize changes the projection, even if opened mid-jump.
    if (idle && map && zoom === 1) {
      last = now;
      raf = requestAnimationFrame(render);
      return;
    }
    // Keep the idle street inexpensive on high-refresh displays.
    if (
      idle &&
      !jumps.active &&
      !capture.active &&
      !lift &&
      !vertical &&
      running < 0.01 &&
      framing === Number(speaker >= 0) &&
      zoom === Number(map) &&
      now - last < 32
    ) {
      raf = requestAnimationFrame(render);
      return;
    }
    resized = false;
    const dt = clamp((now - last) / 1000, 0, 0.08);
    last = now;
    time += dt;
    for (let t = 0; t < dt; t += 1 / 90) update(Math.min(1 / 90, dt - t));
    zoom = reduced ? Number(map) : MathUtils.damp(zoom, Number(map), 6, dt);
    if (Math.abs(zoom - Number(map)) < 0.001) zoom = Number(map);
    const blend = zoom * zoom * (3 - 2 * zoom);
    up.copy(pose.up);
    back.copy(pose.ahead).negate();
    right.crossVectors(up, back);
    basis.makeBasis(right, up, back);
    // Leave enough room below the lens when looking up at the cornices,
    // including after a portrait-to-landscape rotation.
    let tilt = Math.max(-0.335, (camera.aspect < 0.85 ? 0.315 : 0.159) + look);
    const cameraDistance = camera.aspect < 0.85 ? 4.05 : 3.48;
    const globeDistance =
      52 /
      Math.sin(
        Math.atan(
          Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect),
        ),
      );
    // Follow the ground fully on steps and platforms. Only a jump
    // gets vertical damping, keeping the horizon steady over the arc.
    if (!map)
      eyeLevel = MathUtils.damp(eyeLevel, elevation - lift * 0.58, 15, dt);
    focus.copy(up).multiplyScalar(R + 1.68 + eyeLevel);
    const offset = Math.min(0.63, camera.aspect * 0.77) - driftX * 0.053;
    const lag = Math.max(-0.065, driftY * 0.062);
    function positionCamera(range: number) {
      camera.position
        .copy(focus)
        .addScaledVector(right, offset * range)
        .addScaledVector(back, (cameraDistance * Math.cos(tilt) + lag) * range)
        .addScaledVector(up, cameraDistance * Math.sin(tilt) * range);
    }
    positionCamera(1);
    let wall = 0,
      rail = 0;
    if (!map && speaker < 0 && !reduced) {
      sample.copy(up).multiplyScalar(R + 1.08 + elevation);
      for (const { block, center } of pieces) {
        if (
          !block ||
          block.height < 1.12 ||
          block.width < 0.7 ||
          center.dot(up) < 0.91
        )
          continue;
        const hit = sightLine(sample, camera.position, block, 0.19);
        if (hit === 1) continue;
        if (block.height > 2)
          wall = Math.max(wall, 1 - MathUtils.smoothstep(hit, 0.46, 1));
        else rail = Math.max(rail, 1 - MathUtils.smoothstep(hit, 0.27, 0.78));
      }
    }
    shoulder = MathUtils.damp(shoulder, wall, wall > shoulder ? 13 : 5.8, dt);
    rise = MathUtils.damp(rise, rail, rail > rise ? 12 : 5.2, dt);
    if (shoulder + rise > 0.0001) {
      tilt = Math.min(1.25, tilt + 0.104 * shoulder + 0.464 * rise);
      focus.addScaledVector(up, -0.337 * shoulder - 0.078 * rise);
      positionCamera(1 - 0.336 * shoulder);
    }
    camera.position.lerp(
      sample.copy(up).multiplyScalar(globeDistance),
      blend * blend,
    );
    camera.quaternion.setFromRotationMatrix(basis);
    camera.rotateX(-MathUtils.lerp(tilt, Math.PI / 2, 1 - (1 - blend) ** 3));
    if (blend > 0) {
      const rot = new Quaternion().slerp(mapRotation, blend);
      camera.position.applyQuaternion(rot);
      camera.quaternion.premultiply(rot);
    }
    // Slide into a side-on two-shot. Choose the side nearest the current
    // viewing direction, and leave the lower part of the frame for captions.
    const engaged = Number(speaker >= 0);
    framing = reduced ? engaged : MathUtils.damp(framing, engaged, 7, dt);
    if (Math.abs(framing - engaged) < 0.001) framing = engaged;
    if (speaker >= 0) {
      const npc = neighbors.cast[speaker];
      const axis = glance.copy(npc.normal).projectOnPlane(up).normalize();
      const separation = up.distanceTo(npc.normal) * R;
      const portrait = camera.aspect < 0.89;
      const halfWidth =
        Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      const depth = portrait
        ? 1.09 + 0.82 * separation
        : Math.max(
            1.72,
            (separation * 0.5 + 0.27) / (0.78 * halfWidth) + separation * 0.23,
          );
      // Keep the resident in focus on tall phones, with the player's shoulder
      // at the near edge. On wide screens, fit both characters in safe bounds.
      const span = portrait ? 0.9 : 0.46;
      const across = portrait
        ? Math.min(0.54, (halfWidth * 1.1) / Math.max(0.66, separation))
        : 0.9;
      aim
        .copy(up)
        .multiplyScalar(R + (portrait ? 1.04 : 1.165))
        .addScaledVector(axis, separation * span);
      shot
        .crossVectors(axis, up)
        .multiplyScalar(cameraSide * across)
        .addScaledVector(axis, -Math.sqrt(1 - across * across))
        .multiplyScalar(depth)
        .add(aim)
        .addScaledVector(up, portrait ? 0.59 : 0.38);
      shotOrientation.setFromRotationMatrix(shotBasis.lookAt(shot, aim, up));
    }
    if (framing > 0) {
      camera.position.lerp(shot, framing);
      camera.quaternion.slerp(shotOrientation, framing);
    }
    fog.near = MathUtils.lerp(12, globeDistance - 18, blend * blend);
    fog.far = MathUtils.lerp(42, globeDistance + 29, blend * blend);
    const avatar = player.mesh;
    avatar.position.copy(up).multiplyScalar(R + elevation - lift);
    avatar.quaternion.setFromRotationMatrix(basis);
    // Clear the near field during conversation without pausing people on
    // their routes. Use the farther face to cover both sides of the shot.
    foreground.setFromNormalAndCoplanarPoint(
      camera.getWorldDirection(glance),
      camera.position,
    );
    if (speaker >= 0) {
      const npc = neighbors.cast[speaker];
      speakerFace
        .copy(npc.normal)
        .multiplyScalar(R + 1.535 * npc.person.height);
    }
    const nearLimit = framing
      ? Math.max(
          foreground.distanceToPoint(speakerFace),
          foreground.distanceToPoint(sample.copy(up).multiplyScalar(R + 1.53)),
        )
      : 0.77;
    foreground.constant -= MathUtils.lerp(0.77, nearLimit, framing);
    birds.update(up, map ? 0 : dt, blend, reduced, foreground);
    people.update(up, map || reduced ? 0 : dt, blend, reduced, foreground);
    for (const signal of signals) signal(people.time);
    neighbors.update(
      up,
      map ? 0 : dt,
      blend,
      reduced,
      speaker,
      time < speakingUntil,
    );
    const nearby = neighbors.nearestResident(up);
    const resident = neighbors.cast[current];
    const distance = resident.normal.distanceTo(up) * R;
    let headTurn = 0;
    if (!map && framing < 0.1 && distance < 12 && !lift) {
      camera.updateMatrixWorld();
      const screen = sample
        .copy(resident.normal)
        .multiplyScalar(R + 1.95 * resident.person.height)
        .project(camera);
      const close = nearby === current;
      const onscreen =
        screen.z <= 1 &&
        screen.z >= -1 &&
        Math.abs(screen.x) < 0.96 &&
        Math.abs(screen.y) < 0.95;
      events.marker(
        onscreen || close ? current : -1,
        onscreen ? 0.5 + 0.5 * screen.x : screen.x < 0 ? 0.17 : 0.83,
        onscreen ? 0.5 - 0.5 * screen.y : 0.49,
        close,
      );
      const diff =
        Math.atan2(
          resident.normal.dot(right),
          resident.normal.dot(pose.ahead),
        ) - angle;
      const bearing = Math.atan2(Math.sin(diff), Math.cos(diff));
      headTurn =
        clamp(bearing, -0.54, 0.54) *
        (1 - MathUtils.smoothstep(Math.abs(bearing), 1.6, 2.47)) *
        (1 - MathUtils.smoothstep(distance, 1.8, 4.5));
    } else events.marker(-1, 0, 0, false);
    gaze = reduced ? 0 : MathUtils.damp(gaze, headTurn, 7, dt);
    player.draw({
      angle,
      speed: running,
      phase,
      lift,
      vertical,
      time: reduced ? 0 : time,
      lean,
      gaze,
      compression,
      air,
      lead,
      anticipation,
    });
    if (capture.active || capture.pending(time)) {
      player.pack.getWorldPosition(bagPosition);
      bagPosition.addScaledVector(back, 0.23);
      capture.update(
        time,
        reduced || map || speaker >= 0,
        up,
        right,
        camera.quaternion,
        bagPosition,
      );
    }
    if (destination >= 0 && !map && speaker < 0) {
      const token = coins[destination].visible;
      const end = token
        ? tokenPositions[destination]
        : neighbors.cast[destination].normal;
      if (!token && up.distanceTo(end) * R < 2.62) guide(-1);
      else {
        const point = waypoint(pose, destination, end);
        events.guidance(
          destination,
          Math.atan2(point.dot(right), point.dot(pose.ahead)),
        );
      }
    }
    if (map && blend > 0.81) {
      camera.updateMatrixWorld();
      const project = (
        axis: Vector3,
        point: typeof location,
        distance: number,
      ) => {
        point.facing = axis.dot(camera.position) / globeDistance;
        sample.copy(axis).multiplyScalar(distance).project(camera);
        point.x = ((sample.x + 1) * width) / 2;
        point.y = ((1 - sample.y) * height) / 2;
      };
      project(up, location, R + 2);
      location.facing -= R / globeDistance;
      stops.forEach(({ up }, i) => project(up, pins[i], R + 6));
      placeLabels(pins, location, width, height);
      events.label(-1, location.x, location.y, location.facing > 0);
      pins.forEach(({ x, y, facing }, i) =>
        events.label(i, x, y, facing > -0.125),
      );
    }
    coins.forEach((coin, i) => {
      const normal = tokenPositions[i];
      coin.position
        .copy(normal)
        .multiplyScalar(
          R + 0.77 + (reduced ? 0 : 0.067 * Math.sin(time * 3 + i)) + blend * 5,
        );
      coin.quaternion.copy(camera.quaternion);
      if (!reduced) coin.rotateY(0.42 * Math.sin(3.14 * time + i));
      // Keep a token behind the walker out of the foreground, and let
      // nearby characters' faces and hands stay clear of the artwork.
      const depth = normal.dot(pose.ahead) * R;
      const size =
        MathUtils.smoothstep(depth, -1.7, 0.1) *
        (0.45 + 0.45 * MathUtils.smoothstep(depth, 1, 8));
      coin.scale.setScalar(
        (1 - framing) * size * (1 - MathUtils.smoothstep(blend, 0.36, 0.81)),
      );
    });
    // When there is less space than the closest shoulder shot, clip the
    // foreground up to the obstruction. Leave a margin for the backpack.
    let obstruction = 0;
    focus.copy(avatar.position).addScaledVector(up, 1.08 + lift);
    // Check both ends of a conversation. A thin post beside the resident
    // can cross their face while leaving the player's sight line clear.
    const speaking = speaker >= 0 && framing > 0.1;
    const depth = sample
      .copy(focus)
      .sub(camera.position)
      .dot(camera.getWorldDirection(glance));
    head.copy(focus).addScaledVector(up, 0.47);
    const headDepth = sample.copy(head).sub(camera.position).dot(glance);
    for (const { block, center, group, crown, overhangs } of pieces) {
      group.visible = blend > 0.08 || center.dot(up) > 0.29;
      if (!block || blend > 0.08 || center.dot(up) < 0.91) continue;
      // Keep the bare branches out of the foreground when the whole
      // crown has passed behind the player and through the near fade.
      if (
        crown &&
        sample.copy(crown).sub(camera.position).dot(glance) < depth - 0.28
      ) {
        group.visible = false;
        continue;
      }
      // Look over a cab or bench. A near-plane cut through a low object
      // would expose its hollow interior. Keep the whole silhouette instead.
      if (block.height < 1.75 && framing < 0.1) continue;
      if (
        speaking &&
        sightLine(speakerFace, camera.position, block, 0.16) < 1
      ) {
        group.visible = false;
        continue;
      }
      // The near plane is measured along the view axis. Cast to both
      // heights so we also catch the hem of an awning when tilting down.
      for (const cover of overhangs) {
        const bottom = -cover.height - 0.065;
        const shoulderHit = sightLine(
          focus,
          camera.position,
          cover,
          0.095,
          bottom,
        );
        const headHit = sightLine(head, camera.position, cover, 0.095, bottom);
        obstruction = Math.max(
          obstruction,
          (1 - shoulderHit) * depth,
          (1 - headHit) * headDepth,
        );
      }
      const facade = block.width > 5 && block.depth > 5 && block.height > 4;
      const hit = sightLine(
        focus,
        camera.position,
        block,
        facade ? 0.224 : 0.218,
      );
      if (facade) {
        const faceHit = sightLine(head, camera.position, block, 0.213);
        obstruction = Math.max(obstruction, (1 - faceHit) * headDepth);
      }
      if (hit === 1) continue;
      if (block.width < 0.63 || hit < 0.23 || framing > 0.1)
        group.visible = false;
      else obstruction = Math.max(obstruction, (1 - hit) * depth);
    }
    const near = Math.max(
      0.055,
      Math.min(depth - 0.41, headDepth - 0.285, obstruction),
    );
    if (Math.abs(near - camera.near) > 0.0001) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    for (const move of animated) move(people.time, up);
    canopyDepth.value = blend > 0.08 ? 0 : Math.max(0, depth - 0.057);
    bridgeClip.setFromNormalAndCoplanarPoint(glance, camera.position);
    bridgeClip.constant -= canopyDepth.value;
    sky.update(camera, basis, yawTotal, blend, reduced ? 0 : dt);
    shadows.cull(camera.position);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(render);
  }
  raf = requestAnimationFrame(render);
  return {
    toggleMap: () => overview(!map),
    guide,
    nextLine,
    endTalk,
    jump,
    motion: (value: boolean) => {
      reduced = value;
    },
    stick: (x: number, y: number, amount = 0) => {
      sprint = amount;
      stickX = x;
      stickY = y;
    },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      listeners.abort();
      sky.dispose();
      reflection.street.dispose();
      const dispose = new Set<BufferGeometry | Material | Texture>();
      scene.traverse((obj) => {
        if (obj instanceof InstancedMesh) obj.dispose();
        if ("geometry" in obj) {
          const mesh = obj as Mesh<BufferGeometry, MeshBasicMaterial>;
          dispose.add(mesh.geometry);
          dispose.add(mesh.material);
          if (mesh.material.map) dispose.add(mesh.material.map);
        }
      });
      dispose.forEach((v) => v.dispose());
      birds.dispose();
      people.dispose();
      neighbors.dispose();
      player.dispose();
      renderer.dispose();
    },
  };
}
