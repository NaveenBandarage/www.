import { stand } from "./sidelines";
import {
  defense as schemes,
  offense as concepts,
  lineIds,
  duty,
  positions,
  blockPath,
  runPoints,
  routePoints,
} from "./proBook.mjs";
import { directionalCoverage } from "./playbook.mjs";
import { catchTarget, nameplate, possession, receiverBadge } from "./markers";
import { athlete } from "./athlete";
import {
  ballPosition,
  blockPoint,
  isRun,
  canPass,
  Game,
  kickDepth,
  postLine,
  lengthOf,
  widthOf,
  eligible,
  running,
  targetBlocked,
  pressure,
  teams,
  playColors,
  type Point,
  hangTime,
  fieldGoal,
  roster,
  throwWindow,
  route,
  swatReady,
  swatActive,
} from "./game";
import { park } from "./park";

const ink = "#102039",
  yellow = "#ffda42";
export function createField(
  canvas: HTMLCanvasElement,
  snow: boolean,
  reduceMotion: boolean,
) {
  const ctx = canvas.getContext("2d")!;
  let w = 0,
    h = 0,
    sky: HTMLCanvasElement;
  function resize(force = false) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    // Bound the backing store on large Retina displays and avoid allocating
    // it again on the observer's initial notification.
    const ratio = Math.min(
      2,
      window.devicePixelRatio || 1,
      Math.sqrt(4_000_000 / (width * height)),
    );
    const pixels = Math.max(1, Math.round(width * ratio));
    if (!force && w === width && h === height && canvas.width === pixels)
      return;
    w = width;
    h = height;
    canvas.width = pixels;
    canvas.height = Math.max(1, Math.round(h * ratio));
    ctx.scale(ratio, ratio);
    ctx.imageSmoothingEnabled = false;
    sky = park(w, h * 0.31, snow, sky);
  }
  const homeStand = stand("#1e63ce", yellow, snow);
  const stands = new Map<number, HTMLCanvasElement>();
  const targets: { x: number; y: number; index: number }[] = [];
  function target(x: number, y: number) {
    return targets
      .filter((p) => Math.hypot(p.x - x, p.y - y) < 35)
      .sort(
        (a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
      )[0]?.index;
  }
  let center = 0,
    camera = 0,
    previousTime = 0;
  function draw(game: Game) {
    const g = game.lastPlay ?? game;
    const goal = lengthOf(g),
      sideline = widthOf(g),
      count = g.attack.length;
    const pro = !!g.pro;
    targets.length = 0;
    if (!w || !h) return;
    const kick = g.kick?.stage === "flight" ? g.kick : null;
    const air = g.kickoff === "air";
    const setup = g.kickoff === "setup";
    const flight = Math.min(
      1,
      air
        ? g.elapsed / hangTime(g)
        : kick
          ? kick.elapsed / 1.35
          : g.pass
            ? g.pass.elapsed / g.pass.duration
            : 0,
    );
    const ball = ballPosition(g);
    // Follow with a short, bounded lag so a cut doesn't jerk the entire
    // field sideways. Preserve the same framing on the whistle and pause.
    const aimY =
      setup || air
        ? g.attack[0].y +
          3 +
          (reduceMotion ? 0 : 0.65 * Math.sin(Math.PI * flight) ** 2)
        : Math.min(goal, ball.y + 3);
    const aimX = ball.x * (kick?.stage === "flight" ? 0.25 : 0.73);
    const time = g.kick?.stage === "flight" ? g.kick.elapsed : g.elapsed;
    const dt = time - previousTime;
    previousTime = time;
    if (!time || dt < 0 || reduceMotion) {
      center = aimX;
      camera = aimY;
    } else if (dt > 0) {
      const ease = (
        current: number,
        desired: number,
        rate: number,
        limit: number,
      ) =>
        desired +
        Math.max(
          -limit,
          Math.min(limit, (current - desired) * Math.exp(-dt * rate)),
        );
      center = ease(center, aimX, 10, 1.6);
      camera = ease(camera, aimY, 16, 0.85);
    }
    const scale = pro
      ? Math.min(w / 47, h / 14)
      : Math.min(w / (w < h ? 27 : 31), h / 10.5);
    const horizon = h * (pro ? 0.218 : 0.305);
    const focal = pro ? 18 : 12;
    const x = (side: number, y: number) =>
      w / 2 + ((side - center) * scale) / (1 + (y - camera) / focal);
    const screen = (y: number) =>
      horizon + (h * (pro ? 0.475 : 0.4)) / (1 + (y - camera) / focal);
    const size = (y: number) =>
      (pro
        ? Math.min(h * 0.00455, w * 0.00288)
        : Math.min(h * 0.00605, w * 0.00615)) /
      (1 + (y - camera) / (pro ? 36 : 28));
    function line(
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      width: number,
    ) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    function stripe(y: number, color: string, width: number) {
      if (y > camera - 6 && y < goal + 6)
        line(
          x(-sideline, y),
          screen(y),
          x(sideline, y),
          screen(y),
          color,
          width,
        );
    }
    function patch(
      left: number,
      right: number,
      near: number,
      far: number,
      color: string,
    ) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x(left, near), screen(near));
      ctx.lineTo(x(right, near), screen(near));
      ctx.lineTo(x(right, far), screen(far));
      ctx.lineTo(x(left, far), screen(far));
      ctx.fill();
    }
    function oval(a: number, b: number, rx: number, ry: number, color: string) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(a, b, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(sky, 0, 0, w, horizon + 2);
    ctx.fillStyle = snow ? "#abc5e2" : "#538443";
    ctx.fillRect(0, horizon, w, h);
    const near = camera - (pro ? 8 : 6);
    for (let y = goal + 5; y >= near - 5; y -= 5) {
      patch(
        -sideline,
        sideline,
        Math.max(y, near),
        y + 5,
        y >= goal || y < 0
          ? snow
            ? "#7496c5"
            : y >= goal
              ? g.offense
                ? "#2159b0"
                : teams[g.opponent].shade
              : "#2354a3"
          : y % 10
            ? snow
              ? "#e8f2ff"
              : "#68a73d"
            : snow
              ? "#d9e9fb"
              : "#609c39",
      );
    }
    // Short flecks on the field stay anchored as the camera travels.
    for (let i = 0; i < 1450; i++) {
      const y = ((i * 13.7257) % (goal + 10)) - 5;
      if (y < near) continue;
      const a = x(((i * 3.219) % (sideline * 2)) - sideline, y);
      ctx.fillStyle = snow
        ? i % 2
          ? "#ffffff"
          : "#4780b928"
        : i % 2
          ? "#ffff9c38"
          : "#16552730";
      ctx.fillRect(a, screen(y), size(y) * 1.8, Math.max(1, size(y) * 0.7));
    }
    for (const i of [-1, 1]) {
      if (!snow) {
        // A narrow track just beyond the cones frames the sidelines.
        patch(
          i * (sideline + 3.5),
          i * (sideline + 6.8),
          near,
          goal + 5,
          "#425e43",
        );
        patch(
          i * (sideline + 3.7),
          i * (sideline + 6.6),
          near,
          goal + 5,
          "#899181",
        );
        for (let y = goal + 4; y > near; y -= 3) {
          patch(
            i * (sideline + 3.7),
            i * (sideline + 6.6),
            y,
            y + 0.07,
            "#59635a",
          );
        }
      }
      patch(
        i * sideline,
        i * (sideline + 0.4),
        near,
        goal + 5,
        snow ? "#ffffff" : "#edffdd",
      );
      patch(
        i * (sideline + 0.4),
        i * (sideline + 0.8),
        near,
        goal + 5,
        snow ? "#7596b4" : "#387840",
      );
    }
    for (let y = goal; y >= Math.max(0, near); y--) {
      const u = size(y);
      if (y % 5 === 0) stripe(y, snow ? "#95afcf" : "#fffcebd9", 1 + u * 0.8);
      for (const i of [-1, 1]) {
        if (y % 5)
          for (const side of [pro ? 3 : 5, sideline - 1]) {
            line(
              x(i * side, y),
              screen(y),
              x(i * (side - 0.55), y),
              screen(y),
              snow ? "#8eaace" : "#ffffffdb",
              u * 0.7,
            );
          }
        if (y > 0 && y < goal && y % 10 === 0) {
          ctx.save();
          ctx.translate(x(i * (sideline - 3), y), screen(y));
          ctx.scale(1, 0.63);
          ctx.fillStyle = snow ? "#6986ad" : "#fffff3ed";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = "900 " + Math.round(u * 15) + "px Arial, sans-serif";
          ctx.fillText(String(Math.min(y, goal - y)), 0, 0);
          ctx.restore();
        }
      }
    }
    let awayStand = stands.get(g.opponent);
    if (!awayStand) {
      const rival = teams[g.opponent];
      awayStand = stand(rival.kit, rival.trim, snow);
      stands.set(g.opponent, awayStand);
    }
    // Bleachers beyond the uprights stay visible when the goal line
    // fills the field. Leave a clear alley for the posts and field goals.
    const back = goal + (pro ? 14 : 12);
    const seatScale = (x(4.65, back) - x(0, back)) / 32;
    const seatY = screen(back);
    for (const side of [-1, 1]) {
      for (let j = 0; j < (pro ? 3 : 2); j++) {
        const seatX = x(side * (9.4 + j * 9.9), back);
        if (seatX + 32 * seatScale < 0 || seatX - 32 * seatScale > w) continue;
        ctx.drawImage(
          g.offense ? homeStand : awayStand,
          seatX - 32 * seatScale,
          seatY - 33 * seatScale,
          64 * seatScale,
          33 * seatScale,
        );
      }
      const home = side < 0 !== !!g.offense;
      for (let y = goal - 5; y > near + 1 && y > 0; y -= 10) {
        const a = x(side * (sideline + 6), y);
        const b = screen(y);
        const u = Math.min(size(y) * 0.92, (x(4.8, y) - x(0, y)) / 31);
        if (a + 32 * u < 0 || a - 32 * u > w || u < 0.25) continue;
        ctx.drawImage(
          home ? homeStand : awayStand,
          a - 32 * u,
          b - 33 * u,
          64 * u,
          33 * u,
        );
      }
    }
    // Paint the end zone and the home crest into the turf plane.
    const mid = goal / 2;
    if (mid > near + 2) {
      const radius = x(3.7, mid) - x(0, mid);
      ctx.save();
      ctx.translate(x(0, mid), screen(mid));
      ctx.scale(
        radius,
        Math.max(2, (screen(mid - 3.7) - screen(mid + 3.7)) / 2),
      );
      oval(0, 0, 1, 1, "#fffbe276");
      oval(0, 0, 0.91, 0.91, "#1055bca0");
      ctx.beginPath();
      for (let j = 0; j < 10; j++) {
        const theta = (Math.PI * j) / 5,
          rad = j % 2 ? 0.38 : 0.79;
        ctx.lineTo(Math.sin(theta) * rad, -Math.cos(theta) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffdd4bca";
      ctx.fill();
      ctx.restore();
    }
    const endLettering = goal + (pro ? 6.8 : 4.2);
    if (endLettering > near) {
      ctx.save();
      ctx.translate(x(0, endLettering), screen(endLettering));
      ctx.scale(pro ? 2.2 : 1.4, 0.52);
      ctx.font =
        "italic 950 " +
        Math.round(size(endLettering) * (pro ? 26 : 22)) +
        "px Parkside, sans-serif";
      ctx.fillStyle = snow ? "#244d87b0" : "#ffffffbf";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        (g.offense ? "Comets" : teams[g.opponent].name).toUpperCase(),
        0,
        0,
        x(sideline * 0.68, goal + 3) - x(-sideline * 0.68, goal + 3),
      );
      ctx.restore();
    }
    for (const side of [-1, 1]) {
      const a = x(side * (sideline - 0.1), goal),
        b = screen(goal),
        u = size(goal);
      ctx.fillStyle = "#b73516";
      ctx.fillRect(a - 2 * u, b - 9 * u, 4 * u, 9 * u);
      ctx.fillStyle = "#ff8c27";
      ctx.fillRect(a - 2 * u, b - 9 * u, 2.6 * u, 9 * u);
      ctx.fillStyle = "#fff6d6";
      ctx.fillRect(a - 2 * u, b - 7.5 * u, 4 * u, 1.5 * u);
    }
    // Pairs of training cones mark the yard lines outside the chalk.
    for (let y = goal; y >= Math.max(0, near); y -= 10) {
      const u = size(y);
      for (const side of [-1, 1]) {
        const a = x((sideline + 1.5) * side, y),
          b = screen(y);
        oval(a + u, b, 4 * u, u, "#21432c77");
        ctx.fillStyle = "#a63521";
        ctx.fillRect(a - 3 * u, b - u, 6 * u, 1.4 * u);
        ctx.fillStyle = "#ff6722";
        ctx.fillRect(a - 2 * u, b - 3 * u, 4 * u, 2 * u);
        ctx.fillStyle = "#fff6d6";
        ctx.fillRect(a - 1.5 * u, b - 4 * u, 3 * u, u);
        ctx.fillStyle = "#ff8e2a";
        ctx.fillRect(a - u, b - 6 * u, 2 * u, 2 * u);
      }
    }
    const post = x(0, postLine(g)),
      base = screen(postLine(g)),
      u = size(postLine(g)) * 1.3;
    for (const color of ["#985622", "#ffdf42"]) {
      const weight = u * (color === "#ffdf42" ? 1.7 : 2.8);
      line(post, base, post, base - 18 * u, color, weight);
      line(
        post - 19 * u,
        base - 18 * u,
        post + 19 * u,
        base - 18 * u,
        color,
        weight,
      );
      for (const side of [-1, 1])
        line(
          post + side * 19 * u,
          base - 18 * u,
          post + side * 19 * u,
          base - 44 * u,
          color,
          weight,
        );
    }
    line(post, base, post, base - 9 * u, "#df3937", u * 5);
    if (!g.kickoff) {
      stripe(g.line, "#1a62d9", 3);
      stripe(g.target, yellow, 3);
      // A sideline chain marker is readable even on snowy turf.
      for (const side of [-1, 1]) {
        const y = g.target;
        if (y < near) continue;
        const u = Math.max(1, size(y));
        const a = x(side * (sideline + 1), y),
          b = screen(y);
        line(a, b, a, b - u * 14, ink, 2.8 * u);
        line(a, b, a, b - u * 14, "#ff752c", 1.6 * u);
        oval(a, b - 14 * u, 3.6 * u, 3.6 * u, ink);
        oval(a, b - 14 * u, 2.7 * u, 2.7 * u, "#ff752c");
        oval(a, b - 14 * u, 1.5 * u, 1.5 * u, yellow);
      }
    }
    if (setup) {
      const a = x(g.lane * 6, g.landing),
        b = screen(g.landing),
        s = size(g.landing);
      ctx.save();
      ctx.strokeStyle = "#184a97";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.ellipse(a, b, 16 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    function assignment(points: Point[], color: string, block = false) {
      const width = Math.max(2.5, Math.min(w / 165, h / 85, 5));
      let a = 0,
        b = 0,
        angle = 0;
      ctx.save();
      ctx.beginPath();
      for (const [i, p] of points.entries()) {
        const px = x(p.x, p.y),
          py = screen(p.y);
        if (i === 0) ctx.moveTo(px, py);
        else {
          if (px !== a || py !== b) angle = Math.atan2(py - b, px - a);
          ctx.lineTo(px, py);
        }
        a = px;
        b = py;
      }
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = "#0c183cb0";
      ctx.lineWidth = width + 2.5;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.translate(a, b);
      ctx.rotate(angle);
      ctx.scale(width, width);
      ctx.beginPath();
      if (block) {
        ctx.rect(-0.45, -1.8, 0.9, 3.6);
      } else {
        ctx.moveTo(2, 0);
        ctx.lineTo(-1.7, -1.9);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-1.7, 1.9);
        ctx.closePath();
      }
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = "#0c183cb0";
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }
    if (g.phase === "ready" && !g.huddle) {
      const { primary, alternate, block, zone } = playColors;
      if (setup) {
        assignment([g.attack[0], { x: g.lane * 6, y: 16 }], primary);
      } else if (g.special && g.offense) {
        const safe = g.returnCall === 2;
        const wall = !fieldGoal(g) && g.returnCall === 0;
        for (let i = 1; i < count; i++) {
          const p = g.defense[i];
          const side = Math.sign(p.x);
          if (wall) assignment([p, { x: p.x * 0.75, y: p.y + 6 }], block, true);
          else if (safe)
            assignment(
              [p, i <= 2 ? g.attack[i] : { x: side * 5, y: g.line - 2 }],
              alternate,
            );
          else
            assignment(
              [
                p,
                { x: side * (pro ? Math.abs(p.x) * 0.7 : 1.2), y: g.line - 3 },
              ],
              primary,
            );
        }
      } else if (g.special && !g.kickCall) {
        assignment(
          [g.attack[0], { x: 0, y: Math.min(goal + 3, g.line + 30) }],
          primary,
        );
      } else if (pro) {
        const spot = ([x, y]: number[]) => ({
          x,
          y: Math.min(goal + 8, g.line + y),
        });
        if (!g.offense) {
          const concept =
            concepts[g.special ? (g.kickCall === 2 ? 23 : 0) : g.play];
          const shift = g.protection === 1 ? -1 : g.protection === 2 ? 1 : 0;
          for (const i of lineIds) {
            const p = g.attack[i];
            const path = blockPath(
              g.special ? 0 : g.play,
              i,
              g.flipped,
              shift,
              g.crossed,
            ).map(spot);
            path[0] = p;
            assignment(path, block, true);
          }
          if (targetBlocked(g, 5))
            assignment([g.attack[5], spot([0, -2])], block, true);
          if (g.special && g.kickCall === 2) {
            const side = g.flipped ? -1 : 1;
            assignment(
              [g.attack[0], spot([side * 9, -3]), spot([side * 10, 9])],
              primary,
            );
          } else if (!g.special && running(g))
            assignment(runPoints(g.play, g.flipped).map(spot), primary);
          else
            for (const i of eligible(g)) {
              if (targetBlocked(g, i)) continue;
              const path = routePoints(
                g.special ? 0 : g.play,
                g.flipped,
                i,
                g.hot[i - 1],
                g.attack[3].x,
              ).map(spot);
              path[0] = g.attack[i];
              assignment(
                path,
                i === concept.primary ? primary : i === 5 ? zone : alternate,
              );
            }
        } else {
          const call = schemes[g.coverage];
          for (const i of call.rush)
            assignment(
              [g.defense[i], spot([g.defense[i].x * 0.65, -1.8])],
              primary,
            );
          call.man.forEach((i, n) =>
            assignment([g.defense[i], g.attack[n + 1]], alternate),
          );
          for (const [i, side, depth] of call.zones) {
            const end = spot([
              side,
              call.behavior === "sticks"
                ? Math.max(3, g.target - g.line) + (depth > 10 ? 3 : -0.75)
                : depth,
            ]);
            oval(
              x(side, end.y),
              screen(end.y),
              size(end.y) * (depth > 10 ? 34 : 23),
              size(end.y) * 9,
              "#34bffea6",
            );
            assignment([g.defense[i], end], zone);
          }
        }
      } else if (!g.offense) {
        for (const i of [3, 4]) {
          const side = i === 3 ? -1 : 1;
          const pull = g.play === 14 && side === (g.flipped ? 1 : -1);
          assignment(
            [
              g.attack[i],
              pull
                ? { x: -side * 2.2, y: g.line + 5 }
                : { x: blockPoint(g, i).x + side * 0.65, y: g.line + 2.4 },
            ],
            block,
            true,
          );
        }
        if (g.special ? g.kickCall === 2 : isRun(g.play)) {
          const dir = g.flipped ? -1 : 1;
          const wide =
            (g.special
              ? 4.75
              : g.play === 5
                ? 0
                : g.play === 14 || g.play === 20
                  ? 2
                  : g.play === 11 || g.play === 17
                    ? 8
                    : g.play === 10
                      ? 6
                      : 4.75) * dir;
          const path: Point[] = [g.attack[0]];
          if (g.play === 17 || g.play === 20)
            path.unshift(g.attack[g.flipped ? 2 : 1]);
          if (g.play === 10) path.push({ x: -dir * 1.5, y: g.line - 2 });
          path.push(
            {
              x: wide,
              y: g.line + (g.play === 11 || g.play === 17 ? 0.25 : 2),
            },
            { x: wide, y: Math.min(goal + 2, g.line + 11) },
          );
          assignment(path, primary);
        } else {
          for (const i of [1, 2]) {
            const path: Point[] = [g.attack[i]];
            const duration = g.play === 0 ? 3.65 : 3;
            for (let t = 1; t <= duration * 20; t++)
              path.push(route(g, i, t / 20));
            const first = g.flipped ? 1 : 2;
            assignment(path, i === first ? primary : alternate);
          }
        }
      } else {
        for (const i of [3, 4]) {
          const sign = i === 3 ? -1 : 1;
          if (g.coverage === 14)
            assignment(
              [g.defense[i], { x: -sign * 1.4, y: g.line + 1.3 }, g.attack[0]],
              primary,
            );
          else if (g.front)
            assignment(
              [
                g.defense[i],
                { x: sign * (g.front === 1 ? 0.9 : 5.4), y: g.line - 1.6 },
              ],
              primary,
            );
          else if (g.coverage === 8)
            assignment(
              [g.defense[i], { x: sign * 5.2, y: g.line - 2 }],
              primary,
            );
          else if (g.coverage === 6 && i === 4)
            assignment(
              [g.defense[i], { x: 5, y: g.line - 1 }, g.attack[0]],
              primary,
            );
          else assignment([g.defense[i], g.attack[i]], primary);
        }
        for (const i of [1, 2]) {
          if (g.coverage === 12 && i === (g.coverageSide < 0 ? 1 : 2)) {
            const y = Math.min(goal + 1, g.line + 4);
            oval(
              x(g.coverageSide * 9, y),
              screen(y),
              22 * size(y),
              7 * size(y),
              "#34bffe70",
            );
            assignment([g.defense[i], { x: g.coverageSide * 9, y }], zone);
          } else if (g.coverage === 13) {
            const dir = i === 1 ? -1 : 1;
            assignment(
              [
                g.defense[i],
                { x: dir * 3, y: g.line + 4 },
                { x: dir * 7, y: g.line + 9 },
              ],
              alternate,
            );
          } else if (g.coverage === 11 && i === (g.coverageSide < 0 ? 1 : 2)) {
            assignment([g.defense[i], g.attack[0]], primary);
          } else if ([2, 4, 5, 10].includes(g.coverage)) {
            const p = {
              x: i === 1 ? -8 : 8,
              y:
                g.coverage === 10
                  ? g.target
                  : Math.min(goal + 2, g.line + (g.coverage === 5 ? 9 : 14)),
            };
            const s = size(p.y);
            oval(x(p.x, p.y), screen(p.y), 17 * s, 6 * s, "#0285d660");
            assignment([g.defense[i], p], zone);
          } else assignment([g.defense[i], g.attack[i]], alternate);
        }
        if (directionalCoverage(g.coverage))
          assignment(
            [
              g.defense[0],
              {
                x: g.coverageSide * 8,
                y: Math.min(
                  goal + 2,
                  g.line + (g.coverage === 9 ? 11 : g.coverage === 12 ? 13 : 6),
                ),
              },
            ],
            zone,
          );
        if (g.coverage === 10)
          assignment([g.defense[0], { x: 0, y: g.target }], zone);
        if (g.coverage === 1) assignment([g.defense[0], g.attack[0]], primary);
        if (g.coverage === 3 || g.coverage === 5)
          assignment(
            [g.defense[0], { x: 0, y: g.line + (g.coverage === 3 ? 8 : 1) }],
            zone,
          );
      }
    }
    const badges: {
      x: number;
      y: number;
      index: number;
      window: string;
      edge: number;
      r: number;
    }[] = [];
    let label: { x: number; y: number; name: string } | undefined;
    const players = [...g.attack, ...g.defense]
      .map((p, i) => ({ p, i: i % count, front: i >= count }))
      .sort((a, b) => b.p.y - a.p.y);
    for (const { p, i, front } of players) {
      const blue = front === Boolean(g.offense);
      const active =
        blue && i === (front ? g.selected : (g.pass?.receiver ?? g.runner));
      if (active) {
        const y = Math.max(camera - 5, p.y);
        label = {
          x: x(p.x, y),
          y:
            g.offense && p.y >= camera - 5
              ? screen(y) - size(y) * 26 - 26
              : screen(y) + size(y) * 5,
          name: pro
            ? g.kickoff
              ? front
                ? "COVER"
                : "RET"
              : g.special && !front && i === 0
                ? fieldGoal(g)
                  ? "K"
                  : "P"
                : positions[front ? 1 : 0][i]
            : roster[0][i],
        };
      }
      // Keep receiver keys clickable at the edge even when the camera
      // follows a scrambling quarterback away from the opposite sideline.
      const depth = Math.max(p.y, near);
      const a = x(p.x, depth),
        b = screen(depth),
        s = size(depth);
      if (
        !g.kickoff &&
        blue &&
        !front &&
        (canPass(g) ||
          (g.phase === "ready" &&
            (g.special ? g.kickCall === 1 : !running(g)))) &&
        eligible(g).includes(i) &&
        !targetBlocked(g, i)
      ) {
        const r = Math.max(10, Math.min(pro && w < 600 ? 12 : 16, h * 0.034));
        const edge = a < r + 10 ? -1 : a > w - r - 10 ? 1 : 0;
        const marker = Math.min(w - r - 11, Math.max(r + 11, a));
        let top = Math.max(r + 6, Math.min(h - r - 10, b - 26 * s - r - 4));
        for (const other of badges) {
          if (
            Math.abs(other.x - marker) < 2 * r + 4 &&
            Math.abs(other.y - top) < 2 * r + 6
          )
            top = top > 3 * r + 12 ? top - 2 * r - 7 : top + 2 * r + 7;
        }
        badges.push({
          x: marker,
          y: top,
          index: i,
          window: canPass(g) ? throwWindow(g, i) : "Ready",
          edge,
          r,
        });
        targets.push(
          { x: marker, y: top, index: i },
          { x: a, y: b - 12 * s, index: i },
        );
      }
      if (p.y < near || a < -22 * s || a > w + 22 * s || b > h + 30 * s)
        continue;
      const carrying =
        !front && i === g.runner && !g.pass && !air && !setup && !kick;
      const down = front
        ? i === g.evaded || g.tackler === i
        : carrying && g.tackler != null;
      const spinning = carrying && g.spin > 0;
      if (!reduceMotion && active && carrying && g.boost > 1.75) {
        for (let j = 0; j < 5; j++) {
          const t = (g.elapsed * 4 + j * 0.2) % 1;
          const side = j % 2 ? 1 : -1;
          const px =
            a + (side * (5 + 2 * t) - Math.sin(p.heading) * 10 * t) * s;
          line(
            px,
            b - 1.5 * s + t * s * 8 * Math.cos(p.heading),
            px + Math.sin(p.heading) * 3 * s,
            b - 1.5 * s + (t * 8 - 3) * s * Math.cos(p.heading),
            yellow,
            s * (1 - t) + 0.5,
          );
        }
      }
      if (active) {
        oval(a, b, 12 * s, 4 * s, ink);
        oval(a, b, 11.5 * s, 3.6 * s, swatReady(g) ? "#55ffa5" : "#66edff");
        oval(a, b, 10 * s, 2.5 * s, "#1aafc7");
      }
      oval(a + s, b, 8 * s, 2 * s, snow ? "#23457e60" : "#07362980");
      ctx.save();
      ctx.translate(a, b);
      ctx.scale(s, s);
      athlete(
        ctx,
        spinning
          ? { ...p, heading: p.heading + (Math.PI * 2 * g.spin) / 0.42 }
          : p,
        i,
        blue,
        g.opponent,
        carrying,
        down || (active && g.dive > 0),
        active && swatActive(g)
          ? 1
          : !front && (air ? i === 0 : g.pass?.receiver === i)
            ? Math.sin((Math.PI * Math.max(0, flight - 0.66)) / 0.34) ** 2
            : 0,
        !front && i === 0 && g.pass
          ? Math.sin(Math.PI * Math.min(1, flight / 0.42))
          : 0,
        pro,
        pro &&
          !g.kickoff &&
          (front ? i >= 7 : i >= 6) &&
          (g.phase === "ready" ||
            (!!g.contact?.[front ? i : g.pickups?.[i]] && g.elapsed < 2)),
        front !== !!g.pickReturn,
      );
      ctx.restore();
      if (g.phase === "ready" && g.offense && front && !g.special && !g.kickoff)
        targets.push({ x: a, y: b - 12 * s, index: i });
    }
    if (snow) {
      const t = reduceMotion ? 0 : g.elapsed;
      for (let i = 0; i < w * 0.16; i++) {
        const speed = 1 + (i % 3);
        const px = (i * 179.62 + t * speed * 7) % w,
          py = (i * 99.37 + t * speed * 22) % h;
        ctx.fillStyle = i % 2 ? "#ffffffbf" : "#ffffff8a";
        ctx.fillRect(px, py, speed, speed);
      }
    }
    const destination =
      g.pass?.end ?? (air ? { x: g.lane * 6, y: g.landing } : null);
    if (destination && destination.y > camera - 6) {
      const r = Math.max(14, Math.min(34, size(destination.y) * 12));
      catchTarget(
        ctx,
        Math.max(r + 7, Math.min(w - r - 7, x(destination.x, destination.y))),
        screen(destination.y),
        r,
        flight,
        swatReady(g) || swatActive(g),
      );
    }
    for (const badge of badges)
      receiverBadge(
        ctx,
        badge.x,
        badge.y,
        badge.index,
        badge.window,
        badge.edge,
        badge.r,
      );
    if (label) {
      const font = Math.max(11, Math.min(16, Math.round(h * 0.034)));
      if (pro && g.offense && !g.special && !g.kickoff && g.phase === "ready")
        label.name += " · " + duty(g.coverage, g.selected);
      if (pro && !g.offense && canPass(g) && pressure(g) < 3.6)
        label.name =
          g.pressured < 0 ? "◀ Rush!" : g.pressured > 0 ? "Rush! ▶" : "Rush!";
      ctx.font = "900 " + font + "px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const left = label.x < 24,
        right = label.x > w - 24,
        below = label.y > h;
      const text =
        (left ? "◀ " : "") +
        label.name.toUpperCase() +
        (right ? " ▶" : below ? " ▼" : "");
      nameplate(
        ctx,
        label.x,
        Math.max(4, label.y) + font * 0.94,
        text,
        font,
        g.boost / (g.offense ? 1.6 : 2.5),
      );
    }
    if (!air && !g.pass && !kick) {
      const y = Math.max(camera - 5, ball.y);
      const scale = Math.max(0.69, Math.min(1.1, h / 410));
      const px = x(ball.x, y);
      // Offset at the line so the icon does not cover the center or a route.
      const spread =
        !setup &&
        (pro || !g.offense) &&
        (g.phase === "ready" || (pro && canPass(g)));
      const py =
        screen(y) - (spread ? 13 : 26) * size(y) - (spread ? 0 : 17 * scale);
      possession(
        ctx,
        Math.min(w - 16, Math.max(16, px + (spread ? size(y) * 14 : 0))),
        Math.max(14, Math.min(h - 20, py)),
        scale,
      );
    }
    // The tucked ball is drawn by the carrier's arm, in the same transform.
    if (!g.pass && !kick && !setup && !air) return;
    const s = Math.max(
      1.8,
      size(Math.min(ball.y, goal + 4)) *
        (air ? 1 + Math.sin(Math.PI * flight) : 1),
    );
    const a = x(ball.x, ball.y),
      b = screen(ball.y);
    ctx.save();
    if (g.pass || kick || air) oval(a, b, 4 * s, 1.5 * s, "#07362977");
    const kickHeight =
      kick && kick.distance + g.line - kickDepth(g) >= postLine(g)
        ? Math.sin(Math.PI * flight * 0.68) * h * 0.45
        : Math.sin(Math.PI * flight) * h * 0.52;
    const tuck = Math.max(0, (flight - 0.85) / 0.15);
    ctx.translate(
      a + ((g.pass ? 1 - flight : 0) + (g.pass || air ? tuck : 0)) * s * 4.95,
      b -
        (air
          ? Math.sin(Math.PI * flight) * h * 0.32 + (2 + flight * 10) * s
          : kick
            ? kickHeight
            : (setup ? 2 : 14 - 2 * tuck) * s +
              Math.sin(Math.PI * flight) *
                h *
                (g.pass?.loft ? 0.4 : pro ? 0.165 : 0.26)),
    );
    ctx.rotate(g.pass || kick || air ? flight * 12 : -0.75);
    oval(0, 0, s * 5.45, s * 3.55, yellow);
    oval(0, 0, s * 4.8, s * 2.9, ink);
    oval(0, 0, s * 4, s * 2.2, "#ad5028");
    line(-2 * s, 0, 2 * s, 0, "#fff6ed", s * 0.7);
    for (let i = -1; i <= 1; i++) line(i * s, -s, i * s, s, "#fff6ed", s * 0.5);
    ctx.restore();
  }
  return { resize, draw, target };
}
