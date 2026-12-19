import { vent } from "./steam";
import { bollard, pennants, pole as strandEnd, kite, surf } from "./boardwalk";
import { arcade } from "./arcade";
import { carousel } from "./carousel";
import {
  arbor,
  arborPost,
  arborDepth,
  arborSpan,
  border,
  drift,
} from "./grove";
import { belvedere, terrace, deckWidth, deckHeight } from "./lookout";
import { gateway, gatewayPost, verticalSign } from "./chinatown";
import { brownstone } from "./brownstone";
import {
  bridgeTower,
  bridgePier,
  suspension,
  pierAt,
  pierSide,
} from "./bridge";
import { cinema, library, librarySteps, hotel } from "./midtown";
import { curbObjects } from "./curb";
import { beach, shore, tidepool } from "./beach";
import { pond, picnic, fountain } from "./park";
import { Group, type Material, Matrix4, Plane, Vector3 } from "three";
import { along, Block, frame, quarter, R, stops } from "./navigation";
import { Sketch, print, pen } from "./ink";
import { cab, cabWindows } from "./cab";
import { wheel, elevated } from "./landmarks";
import {
  parkLamp,
  boardwalkRailing,
  treats,
  ticketBooth,
  guide,
} from "./fixtures";
import { trees } from "./trees";
import { streetscape, type Daylight } from "./glass";
import { shopsBuilder } from "./architecture";
import { towerBuilder } from "./towers";
import {
  cable,
  parkBench,
  garden,
  hydrant,
  signal,
  sneakers,
  subway,
  subwaySign,
} from "./props";
import { streetShadows } from "./shadows";
import { lightAt } from "./sidewalk";
import { streets, pavementLight } from "./streets";

export function buildCity(daylight?: Daylight) {
  const world = streets();
  const bridgeClip = new Plane();
  const blocks: Block[] = [];
  const animated: ((time: number, up: Vector3) => void)[] = [];
  const signals: ((time: number) => void)[] = [];
  const pieces: {
    group: Group;
    block?: Block;
    center: Vector3;
    crown?: Vector3;
    overhangs: Block[];
  }[] = [];
  const shadows = streetShadows();
  const curb = curbObjects();
  const canopyDepth = { value: 0 };
  const reflection = streetscape(daylight);
  const tower = towerBuilder(reflection);
  const shops = shopsBuilder(reflection),
    tree = trees(canopyDepth);
  const windows = cabWindows(reflection);
  const taxi = print("TAXI", "#ffcd38", pen, 200, 72),
    subwayBoard = subwaySign();
  const signs = stops.map((s) => print(s.street, "#107357", undefined, 480));
  const labels = stops.map((s) =>
    print("↑  " + s.name, "#136859", undefined, 480),
  );
  const tokenPositions = stops.map(({ up }, i) =>
    i === 0 ? along(up, stops[1].up, 11.65, 0.56) : up.clone(),
  );

  function add(
    s: Sketch,
    m: Matrix4,
    w = 0,
    d = 0,
    h = 0,
    cast = true,
    crown?: Vector3,
  ) {
    const group = s.finish();
    group.applyMatrix4(m);
    world.add(group);
    const center = group.position.clone().normalize();
    const block: Block | undefined = w
      ? { inverse: m.clone().invert(), width: w, depth: d, height: h }
      : undefined;
    if (block) {
      blocks.push(block);
      if (cast) shadows.box(m, w, d, h);
    }
    const overhangs = s.overhangs.map(({ local, width, height, depth }) => ({
      inverse: local.premultiply(m).invert(),
      width,
      height: height * 0.5,
      depth,
    }));
    pieces.push({ group, center, block, crown, overhangs });
    return block;
  }
  let index = 0;
  function plant(m: Matrix4, size: number, kind?: number) {
    const s = new Sketch();
    tree(s, size, kind);
    index++;
    shadows.crown(m, size, index);
    add(
      s,
      m,
      0.32,
      0.32,
      2.6 * size,
      true,
      new Vector3(0, 2.91 * size, 0).applyMatrix4(m),
    );
  }
  function building(m: Matrix4, style: number, water: boolean, entrance = 0) {
    const s = new Sketch();
    // Give the alleys their own identities, independent of the shop out front.
    const lot = Math.abs(
      Math.round(
        m.elements[12] * 11 + m.elements[13] * 37 + m.elements[14] * 79,
      ),
    );
    const h = shops(s, style, water, entrance, lot);
    if (style === 10 || (style === 5 && entrance === 0))
      verticalSign(s, style === 10);
    add(s, m, 7.22, 7.22, h + 1);
    if (style === 6) {
      const shop = m
        .clone()
        .multiply(new Matrix4().makeRotationY((entrance * Math.PI) / 2));
      const ahead = new Vector3(0, 0, -1).transformDirection(shop);
      for (const sign of [-1, 1]) {
        const normal = new Vector3(sign * 1.953, 0, 4.048)
          .applyMatrix4(shop)
          .normalize();
        const produce = new Sketch();
        curb.fruit(produce, sign < 0 ? 0 : 1);
        add(produce, frame(normal, ahead), 2.037, 0.736, 0.972);
      }
    }
  }
  const axes = stops.map((s) => s.up);
  for (let i = 0; i < axes.length; i++) {
    const a = axes[i];
    const exits = axes.filter((b) => b.dot(a) === 0);
    for (let j = 0; j < 4; j++) {
      const b = exits[j],
        side = b.clone().cross(a);
      const at = (dist: number, x: number) => {
        const up = along(a, b, dist, x);
        return frame(
          up,
          b
            .clone()
            .multiplyScalar(Math.cos(dist / R))
            .addScaledVector(a, -Math.sin(dist / R)),
        );
      };
      // One clockwise corner belongs to each exit.
      const corner = a
        .clone()
        .multiplyScalar(Math.sqrt(1 - 2 * Math.sin(9.86 / R) ** 2))
        .addScaledVector(side, Math.sin(9.86 / R))
        .addScaledVector(b, Math.sin(9.86 / R));
      const m = frame(corner, b);
      if (i === 1 && j !== 0) {
        const house = new Sketch();
        if (j === 1) {
          library(house, reflection);
          const inverse = m.clone().invert();
          for (const { width, height } of librarySteps)
            blocks.push({ inverse, width, depth: width, height, stair: true });
          for (let face = 0; face < 4; face++) {
            const wall = m
              .clone()
              .multiply(new Matrix4().makeRotationY((face * Math.PI) / 2));
            for (const x of [-3.132, -1.044, 1.044, 3.132]) {
              const base = wall
                .clone()
                .multiply(new Matrix4().makeTranslation(x, 0, 3.848));
              blocks.push({
                inverse: base.invert(),
                width: 0.612,
                depth: 0.593,
                height: 5.72,
              });
            }
          }
        }
        if (j === 2) animated.push(cinema(house, reflection));
        if (j === 3) hotel(house, reflection);
        add(house, m, 7.22, 7.22, [0, 8.64, 9.95, 15][j]);
      } else if (i === 5 && (j === 1 || j === 3)) {
        const brick = new Sketch();
        brownstone(brick, m, blocks, j === 1, reflection);
        add(brick, m, 7.22, 7.22, 8.756);
      } else if (i === 2 && j === 2) {
        const lake = new Sketch();
        animated.push(pond(lake, m));
        add(lake, m);
        plant(at(14.82, 9.5), 1.59, 3);
        plant(at(7.32, 14.7), 1.29);
      } else if (i === 2 && j === 3) {
        const lunch = new Sketch();
        picnic(lunch);
        add(lunch, m);
        plant(at(12.6, 11.55), 1.37, 4);
        plant(at(8.22, 13.678), 0.89);
      } else if (i === 2 && j === 1) {
        const jets = new Sketch();
        animated.push(fountain(jets));
        add(jets, m, 4.034, 4.034, 0.536)!.round = true;
        blocks.push({
          inverse: m.clone().invert(),
          width: 1.24,
          depth: 1.24,
          height: 2.54,
          round: true,
        });
        plant(at(13.512, 11.678), 1.35, 3);
      } else if (i === 3 && j === 1) {
        const ride = new Sketch();
        animated.push(carousel(ride));
        add(ride, m, 7.54, 7.54, 4.47, false)!.round = true;
        shadows.crown(m, 2.341, 932, 3.74);
        shadows.crown(m, 2.227, 976, 0.31);
      } else if (i === 3 && j === 3) {
        const booth = new Sketch();
        animated.push(arcade(booth));
        add(booth, m, 7.192, 7.192, 4.278);
      } else if (i === 3 && j === 2) {
        const hut = new Sketch(),
          sand = new Sketch();
        shore(sand);
        animated.push(surf(sand), tidepool(sand, m));
        const tether = new Sketch();
        animated.push(kite(tether));
        add(tether, at(12.87, 8.07), 0.087, 0.087, 1.41);
        add(sand, m);
        beach(hut);
        const seat = m.clone().multiply(new Matrix4().makeRotationY(-0.73));
        add(hut, seat, 1.375, 1.46, 2.3);
        for (const [x, z, w, d, h] of [
          [0, 1.14, 1.01, 0.86, 1.32],
          [0.975, 0.26, 0.57, 0.11, 1.82],
          [-1.07, 0.75, 0.81, 0.43, 0.636],
        ]) {
          const origin = seat
            .clone()
            .multiply(new Matrix4().makeTranslation(x, 0, z));
          blocks.push({
            inverse: origin.clone().invert(),
            width: w,
            depth: d,
            height: h,
          });
          shadows.box(origin, w, d, h);
        }
      } else if (i === 2) {
        const base = new Sketch();
        terrace(base, m, blocks);
        const platform = add(base, m, deckWidth, deckWidth, deckHeight)!;
        platform.stair = true;
        const turret = new Sketch();
        animated.push(belvedere(turret));
        add(
          turret,
          m.clone().multiply(new Matrix4().makeTranslation(1.36, 0, -1.36)),
          2.7,
          2.7,
          9.68,
        );
        plant(at(14.39, 7.25), 1.31, 4);
      } else if (i === 3 && j === 0) {
        const s = new Sketch();
        animated.push(wheel(s));
        add(s, frame(corner, a.clone().negate()), 5.37, 2.86, 8);
      } else {
        const style = [
          [1, 4, 0, 8],
          [2, 7, 3, 8],
          [],
          [9, 9, 3, 0],
          [5, 6, 10, 7],
          [8, 3, 4, 1],
        ][i][j];
        building(
          m,
          style,
          (i + j) % 3 === 0 || (i === 0 && j === 2),
          (i !== 4 && (i + j) % 3 === 0) || (i === 0 && j === 0) ? 3 : 0,
        );
      }

      if (i === 2) {
        for (const k of [-1, 1]) {
          const greenery = new Sketch();
          border(greenery, j, j * 819 + 162 + k * 72);
          const loc = at(k === 1 ? 16.12 : 12.56, k * 5.681);
          if (k < 0) loc.multiply(new Matrix4().makeRotationY(Math.PI));
          add(greenery, loc);
          shadows.box(loc, 1.1, 4.34, 0.45);
        }
        if (j === 2) {
          const shaded = new Sketch(),
            arch = at(9.21, 0);
          arbor(shaded);
          add(shaded, arch);
          for (const z of [-arborDepth, arborDepth]) {
            for (let k = -10; k < 10; k++) {
              const hoop = (t: number): [number, number, number] => [
                arborSpan * Math.sin(t),
                2.31 + Math.cos(t) * 2.13,
                z,
              ];
              shadows.rod(
                arch,
                hoop((k * Math.PI) / 20),
                hoop(((k + 1) * Math.PI) / 20),
                0.13,
              );
            }
            for (const x of [-arborSpan, arborSpan]) {
              const post = new Sketch();
              arborPost(post);
              add(
                post,
                arch.clone().multiply(new Matrix4().makeTranslation(x, 0, z)),
                0.58,
                0.58,
                2.44,
              );
            }
          }
          for (const x of [
            -3.95, -2.72, -2.2, -1.67, -0.62, 0.81, 1.336, 2.309, 3.283, 3.71,
            4.22,
          ]) {
            const h = 2.47 + 1.93 * Math.sqrt(1 - (x / arborSpan) ** 2);
            for (let k = -2; k <= 2; k++) {
              const spread = Math.cos(x * 72 + k * 9);
              const leaf = arch
                .clone()
                .multiply(
                  new Matrix4().makeTranslation(x + 0.2 * spread, 0, k * 0.653),
                );
              shadows.crown(
                leaf,
                0.268 + 0.105 * Math.sin(k * 3 + x * 6),
                k * 87 + x * 321,
                h,
              );
            }
            shadows.rod(arch, [x, h, -1.55], [x, h, 1.55], 0.072);
          }
        }
        if (j === 2 || j === 0) {
          const wind = new Sketch();
          animated.push(drift(wind, j === 0));
          add(wind, at(13.75, 0));
          plant(at(14.55, -5.67), 1.321, j === 0 ? 4 : 3);
          plant(at(17.92, 5.37), 1.158, j === 0 ? 4 : 3);
        }
      }
      if (i === 2 && j !== 2) {
        const bench = new Sketch(),
          flowers = new Sketch();
        parkBench(bench);
        garden(flowers, j);
        add(
          bench,
          (j === 0 ? at(7.045, 5.74) : at(8.4, 5.2)).multiply(
            new Matrix4().makeRotationY(-Math.PI / 2),
          ),
          2.15,
          0.64,
          1.04,
        );
        add(
          flowers,
          at(7.6, 7.35).multiply(new Matrix4().makeRotationY(-Math.PI / 2)),
        );
      }
      if (i === 4 && j === 0) {
        const gate = new Sketch(),
          base = at(7.66, 0);
        animated.push(gateway(gate));
        add(gate, base);
        shadows.box(base, 10.79, 1.78, 5.49, 3.86);
        for (const side of [-1, 1]) {
          const post = new Sketch();
          gatewayPost(post);
          add(
            post,
            base
              .clone()
              .multiply(new Matrix4().makeTranslation(side * 4.915, 0, 0)),
            0.97,
            0.97,
            4.67,
          );
        }
      }
      if (i === 5 && b === axes[4]) {
        // The bridge carries its own directional signs on the girders.
        const plaque = (name: string) =>
          print(
            name.toUpperCase().split("").join(" "),
            "#255356",
            "#fff4d5",
            504,
            69,
          );
        const outbound = plaque(stops[4].name);
        const inbound = plaque(stops[i].name);
        for (const d of [pierAt, quarter - pierAt]) {
          const tower = new Sketch();
          bridgeTower(tower, outbound, inbound);
          const base = at(d, 0);
          add(tower, base);
          shadows.box(base, 10.3, 1.66, 5.04, 4.24);
          shadows.box(base, 10.3, 1.66, 10.64, 9.67);
          for (const side of [-1, 1]) {
            const foot = base
              .clone()
              .multiply(new Matrix4().makeTranslation(pierSide * side, 0, 0));
            const pier = new Sketch();
            bridgePier(pier, side);
            add(pier, foot, 1.68, 1.93, 10.72);
          }
        }
        const span = new Sketch();
        suspension(span);
        // When the camera swings up beneath the truss, cut both its ink
        // and fill behind the player without hiding the far side.
        add(span, at(quarter / 2, 0));
        span.group.traverse((obj) => {
          if ("material" in obj)
            (obj.material as Material).clippingPlanes = [bridgeClip];
        });
      }
      if (i === 5 && j % 2 === 0) {
        const train = new Sketch();
        animated.push(elevated(train, at(8, 0), j === 2));
        add(train, at(8, 0));
        shadows.box(at(8, 0), 14, 2, 4.9, 4.36);
        for (const k of [-1, 1])
          blocks.push({
            inverse: at(8, k * 4.91).invert(),
            width: 0.58,
            depth: 1.4,
            height: 4.46,
          });
      }
      if (i === 4 || i === 0 || i === 1) {
        const wire = new Sketch();
        const sway = cable(wire, i === 4);
        if (sway) animated.push(sway);
        if (i === 0 && j % 2 === 0)
          animated.push(sneakers(wire, j === 0 ? -1.32 : 1.77));
        add(wire, at(11, 0));
      }
      const facingIn = new Matrix4().makeRotationY(-Math.PI / 2);
      if (i === 3) {
        const string = new Sketch(),
          post = new Sketch();
        animated.push(pennants(string, j));
        // Hang all four wires in one plane so their ends share a corner.
        const wire = at(0, 0).multiply(
          new Matrix4().makeTranslation(0, -0.54, -strandEnd),
        );
        add(string, wire);
        bollard(post);
        add(
          post,
          wire.clone().multiply(new Matrix4().makeTranslation(strandEnd, 0, 0)),
          0.24,
          0.24,
          4.82,
        );
        const stand = new Sketch();
        if (j === 0) {
          ticketBooth(stand);
          add(stand, at(8.6, 5.62).multiply(facingIn), 1.69, 1.4, 2.8);
        } else if (j === 2) {
          const blade = new Sketch();
          guide(blade, signs[i]);
          add(blade, at(6.7, 5.08), 0.19, 0.19, 1.53);
        } else {
          treats(stand, j === 3 ? 1 : 0);
          add(stand, at(7.74, 5.1).multiply(facingIn), 1.78, 0.82, 1.13);
        }
        for (const y of [11.27, 14.51]) {
          const railing = new Sketch();
          boardwalkRailing(railing, y < 12);
          add(railing, at(y, 5.44).multiply(facingIn), 3.17, 0.23, 1.01);
        }
      } else if (i === 2) {
        const lamp = new Sketch();
        parkLamp(lamp);
        add(lamp, at(5.93, 4.85), 0.26, 0.26, 3.62);
        if (j === 1 || j === 3) {
          const blade = new Sketch();
          guide(blade, signs[i]);
          add(blade, at(10.25, 4.81), 0.19, 0.19, 1.53);
        } else if (j === 2) plant(at(12.21, 4.7), 1.063, 3);
      } else {
        const light = new Sketch();
        const change = signal(light, signs[i]);
        const avenue = side.x ? 0 : side.y ? 1 : 2;
        signals.push((time) => change(lightAt(time, avenue)));
        const pole = at(5.15, 5.15);
        shadows.box(pole, 3.1, 0.135, 4.64, 4.51, -1.48);
        shadows.box(pole, 0.54, 0.43, 4.62, 3.38, -2.83);
        shadows.box(pole, 2.46, 0.16, 3.84, 3.34);
        add(light, pole, 0.26, 0.26, 4.8);
        if (j % 2 === 0) {
          const s = new Sketch();
          hydrant(s);
          add(s, at(6.57, 4.18), 0.42, 0.42, 0.97);
        }
        if ((j + i) % 3 === 0) {
          const s = new Sketch();
          cab(s, taxi, windows);
          const car = at(7.92, -2.54);
          add(s, car, 1.76, 3.98, 1.54);
          if (i !== 5) {
            const stack = new Sketch();
            animated.push(vent(stack, 4 * i + j));
            add(stack, at(11.14, -2.827), 0.771, 0.771, 2.4)!.round = true;
          }
        }
        if ((j + i) % 4 === 0) {
          const s = new Sketch();
          subway(s, subwayBoard);
          add(
            s,
            at(10.32, 5.12).multiply(new Matrix4().makeRotationY(-Math.PI / 2)),
            3.96,
            1.48,
            1.08,
          );
        } else if (i !== 1 || j === 0)
          plant(at(11.8, 4.56), 0.84, i === 4 ? 3 : undefined);
      }
      if (i < axes.indexOf(b)) {
        const bridge = i === 4 && b === axes[5];
        for (const k of [-1, 1]) {
          const mid = at(quarter / 2, k * 9.77).multiply(
            new Matrix4().makeRotationY((-k * Math.PI) / 2),
          );
          if ((i === 0 && j === 0 && k === -1) || (i === 1 && k === 1)) {
            const s = new Sketch();
            const h = tower(s, j === 0);
            add(s, mid, 6.5, 6.5, h);
          } else if (i === 2 || b === axes[2] || (i + j + k) % 3 === 0) {
            plant(mid, 1.52);
            plant(at(19, 7 * k), 1.11);
            plant(at(25.2, 7.8 * k), 0.88);
          } else building(mid, (i * 2 + j + (k + 1) * 2) % 10, k === 1);
          if (bridge) {
            // Keep the steelwork silhouetted against the sky.
            plant(at(16.65, k * 8.12), 0.71);
          } else plant(at(16.24, k * 4.61), 1 + (j % 3) * 0.1);
          if (k === -1) {
            const furniture = new Sketch();
            const kind = (3 * i + j) % 4;
            const place = at(kind === 0 ? 23.76 : 20.04, -5.043).multiply(
              new Matrix4().makeRotationY(1.284),
            );
            if (kind === 0 && b !== axes[2]) {
              curb.news(furniture);
              add(furniture, place, 1.26, 0.6, 1.189);
            } else if (kind === 1 || kind === 2 || b === axes[2]) {
              curb.bike(furniture, j % 2 ? "#c94236" : "#49a798", (a, b, d) =>
                shadows.rod(place, a, b, d),
              );
              add(furniture, place, 1.79, 0.39, 0.913, false);
            } else {
              curb.mail(furniture);
              add(furniture, place, 0.738, 0.697, 1.28);
            }
          }
          if (k === 1 && !bridge) {
            const s = new Sketch();
            s.cylinder([0, 1.68, 0], 0.115, 3.49, pen);
            s.box([0, 3.11, 0], [3, 0.72, 0.12], "#136859");
            s.decal(labels[axes.indexOf(b)], [0, 3.11, 0.07], 3, 0.72);
            s.decal(labels[i], [0, 3.11, -0.07], 3, 0.72, [0, Math.PI, 0]);
            for (const h of [0.25, 0.377, 1.681])
              s.cylinder([0, h, 0], 0.14, 0.064, "#9d988e");
            add(s, at(20.7, 4.3), 0.17, 0.17, 3.47);
          }
        }
      }
    }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) {
        const center = new Vector3(x, y, z).normalize();
        const m = frame(center, axes[1]);
        if (x === 1 || y === -1) plant(m, 1.78);
        else {
          const s = new Sketch();
          add(s, m, 6, 6, tower(s, false, false));
        }
      }
  pavementLight(world, blocks);
  // Complete the shadow geometry once the locals' props are in place.
  const steps = blocks.filter((b) => b.stair);
  return {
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
  };
}
