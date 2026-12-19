import { shopSign } from "./blades";
import { backWalls } from "./streetside";
import {
  shops,
  store,
  shopfront,
  awningGeometry,
  awningSheet,
} from "./storefront";
import { apartments, windowTrim, fireEscape, ironShadow } from "./tenement";
import { glaze, streetscape } from "./glass";
import { rooftop } from "./rooftop";
import { MeshBasicMaterial } from "three";
import { Sketch, paint, pen } from "./ink";

function facade(i: number, floors: number) {
  const height = 284 + floors * 155;
  return paint(768, Math.round(1.5 * height), (c) => {
    c.scale(1.5, 1.5);
    apartments(c, i, floors, shops[i][2]);
    c.translate(0, height - 274);
    store(c, i);
  });
}

export function shopsBuilder(reflection = streetscape()) {
  const textures = new Map<
    number,
    { wall: MeshBasicMaterial; canopy: MeshBasicMaterial }
  >();
  const shadows = new Map<number, ReturnType<typeof ironShadow>>();
  const bend = awningGeometry();
  const back = backWalls(reflection);
  return (
    s: Sketch,
    i: number,
    water: boolean,
    entrance: number,
    lot: number,
  ) => {
    const floors = [2, 2, 3, 1, 2, 2, 2, 3, 2, 1, 3][i];
    const height = 3.89 + floors * 2.16;
    if (!textures.has(i))
      textures.set(i, {
        wall: glaze(facade(i, floors), reflection),
        canopy: awningSheet(i),
      });
    const texture = textures.get(i)!;
    s.box([0, height / 2 - 0.21, 0], [7.18, height + 0.42, 7.18], shops[i][2]);
    s.box([0, -0.384, 0], [7.23, 0.46, 7.23], "#424452");
    for (let side = 0; side < 4; side++) {
      s.orient((side * Math.PI) / 2);
      s.decal(texture.wall, [0, height / 2 - 0.13, 3.601], 7.18, height + 0.26);
      windowTrim(s, i, floors, height);
      if (side !== entrance) {
        const residential =
          side === 2 || (side === 1 ? lot % 3 !== 0 : lot % 3 === 0);
        back(s, lot + 3 * side, residential, side === 1 && residential);
      } else {
        shopSign(
          s,
          i,
          entrance === 3 ? -2.43 : floors === 1 ? 2.47 : -2.37,
          shops[i][1],
        );
        shopfront(s, i, texture.canopy, bend);
      }
      if (side % 2 === 0 && floors >= 2) {
        if (!shadows.has(floors)) shadows.set(floors, ironShadow(floors));
        shadows.get(floors)!(s);
        fireEscape(s, i, floors);
      }
    }
    s.orient(0);
    rooftop(s, height, i, water, lot);
    return height;
  };
}
