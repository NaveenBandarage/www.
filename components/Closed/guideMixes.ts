import { type Preset, presets, zen } from "./library";
import { sameMix } from "./rooms";

const tide: Preset = {
  name: "Low tide",
  layers: [
    { sound: "ocean", x: 31, y: 50, volume: 86 },
    { sound: "waves", x: 77, y: 45, volume: 46 },
    { sound: "drone", x: 50, y: 30, volume: 18 },
  ],
};
const canopy: Preset = {
  name: "Under the trees",
  layers: [
    { sound: "leaves", x: 66, y: 41, volume: 65 },
    { sound: "stream", x: 21, y: 56, volume: 64 },
    { sound: "kalimba", x: 50, y: 72, volume: 29 },
  ],
};
const distance: Preset = {
  name: "Evening rain",
  layers: [
    { sound: "rain-bed", x: 34, y: 46, volume: 80 },
    { sound: "chimes", x: 75, y: 29, volume: 45 },
    { sound: "bowls", x: 43, y: 80, volume: 30 },
  ],
};

export const pairings: Record<string, Preset> = {
  here: zen,
  tide,
  unfold: canopy,
  distance,
};

export function guideMixes(room: Preset, saved: Preset[]) {
  const mixes = Object.values(pairings);
  for (const item of [room, ...saved, ...presets]) {
    if (
      item.layers.length &&
      !mixes.some((m) => sameMix(m.layers, item.layers))
    )
      mixes.push(item);
  }
  return mixes;
}
