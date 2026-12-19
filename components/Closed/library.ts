import { sounds } from "./palettes";
export { sounds };
export type Sound = keyof typeof sounds;
export const vibes: Record<string, Sound[]> = {
  Standard: [
    "ocean",
    "rain-bed",
    "fire",
    "purr-shu-clean",
    "birdcalls",
    "drone",
    "kalimba",
    "reef",
    "crickets-clean",
    "bowls",
    "thunder",
    "brown",
  ],
  Meditation: [
    "bowls",
    "chimes",
    "kalimba",
    "drone",
    "beat",
    "purr-shu-clean",
    "brown",
    "rain-bed",
    "drops",
  ],
  Underwater: [
    "deep-water",
    "waves",
    "whales",
    "bubbles",
    "reef",
    "sonar",
    "beat",
    "drops",
  ],
  Nature: [
    "dawn-chorus",
    "birdcalls",
    "stream",
    "waterfall",
    "rain-bed",
    "ocean",
    "leaves",
    "frogs",
    "crickets-clean",
    "cicadas",
    "owl",
    "woodpecker",
    "thunder",
  ],
  Office: [
    "typing",
    "office",
    "pages",
    "pen",
    "ticks",
    "printer",
    "coffee",
    "aircon-vent",
    "window-rain",
    "cafe",
    "train",
  ],
};

export interface Layer {
  sound: Sound;
  /** Percentages of the entire room, independent of the device orientation. */
  x: number;
  y: number;
  volume: number;
  /** Height relative to width. Old saved rooms default to a circle. */
  aspect?: number;
  /** Distinguishes independent copies of the same recording. */
  copy?: number;
}

export interface Preset {
  name: string;
  layers: Layer[];
}

export const limit = 10;
export const clamp = (n: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, n));
export const layerKey = ({ sound, copy }: Layer) => sound + "-" + (copy ?? 0);

export function nextCopy(layers: Layer[], sound: Sound) {
  let copy = 0;
  while (layers.some((l) => l.sound === sound && (l.copy ?? 0) === copy))
    copy++;
  return copy;
}
export function place(
  layers: Layer[],
  sound: Sound,
  x: number,
  y: number,
): Layer {
  const copy = nextCopy(layers, sound);
  return {
    sound,
    x,
    y,
    volume: 60,
    aspect: Math.round(60 + Math.random() * 105) / 100,
    ...(copy ? { copy } : {}),
  };
}

// The reference room gives the broad, continuous recordings more space than
// individual notes. Let the area of the ellipse grow with the volume.
const widths: Partial<Record<Sound, number>> = {
  ocean: 0.6,
  "rain-bed": 0.56,
  fire: 0.46,
  "purr-shu-clean": 0.37,
  birdcalls: 0.39,
  drone: 0.535,
  kalimba: 0.535,
  reef: 0.48,
  "crickets-clean": 0.39,
  bowls: 0.39,
  thunder: 0.58,
  brown: 0.535,
  chimes: 0.41,
  beat: 0.436,
  waves: 0.58,
  whales: 0.58,
  sonar: 0.365,
  bubbles: 0.365,
  stream: 0.465,
  leaves: 0.49,
  frogs: 0.43,
  owl: 0.39,
  typing: 0.46,
  "aircon-vent": 0.51,
  ticks: 0.39,
  printer: 0.41,
  "window-rain": 0.535,
};
export const diameter = ({ sound, volume }: Layer) =>
  (widths[sound] ?? 0.46) * Math.sqrt(volume / 100);

// Diameter follows the square root of volume, so resizing must apply
// the inverse curve. The delta starts at the grab point, not the rim.
export function resizedVolume(volume: number, radius: number, delta: number) {
  const scale = Math.max(0, 1 + delta / Math.max(1, radius));
  return clamp(Math.round(volume * scale * scale), 1);
}

const layer = (
  sound: Sound,
  x: number,
  y: number,
  volume: number,
  aspect: number,
  copy?: number,
): Layer => ({ sound, x, y, volume, aspect, ...(copy ? { copy } : {}) });

// Public room layouts from Meditation Room by Humansize. Use the sounds that
// actually play today. The older wind layer no longer appears in the garden.
export const zen: Preset = {
  name: "Zen garden 🪏",
  layers: [
    layer("bowls", 51.5, 69.1, 32, 0.8),
    layer("stream", 73.3, 41.1, 7, 1.7),
    layer("birdcalls", 27.6, 40.8, 78, 1.01),
    layer("drone", 61, 21.5, 14, 1.14),
  ],
};
const drone: Preset = {
  name: "megadrone",
  layers: [layer("drone", 50.6, 48.8, 100, 1.46)],
};
const garden: Preset = {
  name: "lying in the garden",
  layers: [
    layer("birdcalls", 38.6, 33, 100, 0.95),
    layer("owl", 84.9, 26.3, 66, 1.12),
    layer("crickets-clean", 64.3, 43.5, 17, 0.93),
    layer("leaves", 50.1, 69.7, 26, 0.83),
  ],
};
const moss: Preset = {
  name: "sea moss and birds",
  layers: [
    layer("owl", 53.8, 43.1, 100, 0.55),
    layer("frogs", 22.4, 13.4, 17, 1.13),
    layer("leaves", 77.1, 26, 27, 0.91),
    layer("birdcalls", 30.8, 58, 27, 1.1),
    layer("sonar", 41.2, 21.4, 100, 0.65),
    layer("bubbles", 87.2, 11.6, 100, 0.79),
    layer("reef", 74.1, 61.5, 10, 1.49),
  ],
};
const wet: Preset = {
  name: "coming home wet",
  layers: [
    layer("fire", 81.5, 29.1, 47, 0.93),
    layer("rain-bed", 22.4, 48.4, 100, 1.69),
    layer("chimes", 62.5, 62.3, 60, 0.94),
    layer("purr-shu-clean", 60.2, 27, 24, 0.61),
    layer("window-rain", 83.6, 71.5, 6, 1.63),
  ],
};
const severance: Preset = {
  name: "Severance 📁",
  layers: [
    layer("aircon-vent", 65.1, 29.2, 39, 1.09),
    layer("ticks", 31.2, 29.7, 29, 0.83),
    layer("typing", 26.2, 63.8, 41, 0.67),
    layer("printer", 54.9, 67.6, 19, 0.57),
    layer("drone", 80.4, 69.8, 30, 1.32),
  ],
};
const study: Preset = {
  name: "night study",
  layers: [
    layer("birdcalls", 40.1, 73.6, 49, 0.54),
    layer("kalimba", 66.9, 24.9, 100, 0.93),
    layer("chimes", 76.8, 63.4, 75, 0.55),
    layer("drone", 26.4, 35.8, 64, 0.99),
  ],
};
const prayers: Preset = {
  name: "prayers in/to the rain",
  layers: [
    layer("brown", 85.2, 17.5, 100, 0.54),
    layer("rain-bed", 20, 69.9, 12, 0.99),
    layer("purr-shu-clean", 80.5, 64.7, 9, 1.16),
    layer("bowls", 48.3, 10.3, 60, 0.65),
    layer("chimes", 16.8, 22.7, 20, 1.89),
    layer("rain-bed", 50.7, 46.9, 60, 1.61, 1),
  ],
};
const deep: Preset = {
  name: "Deep sea exploration",
  layers: [
    layer("sonar", 56, 48.7, 20, 0.86),
    layer("bubbles", 12.1, 37, 16, 1.94),
    layer("waves", 76, 25, 15, 1.34),
    layer("beat", 76, 72.5, 18, 0.54),
    layer("reef", 26.1, 15.4, 7, 0.98),
    layer("whales", 32.1, 62.6, 36, 1.9),
    layer("drone", 57, 73.4, 11, 0.76),
  ],
};
const workout: Preset = {
  name: "workout",
  layers: [
    layer("whales", 66.3, 38.1, 100, 0.96),
    layer("drone", 40, 16.1, 100, 0.77),
    layer("thunder", 26.5, 60.5, 100, 1.13),
  ],
};
const cat: Preset = {
  name: "at home with cat",
  layers: [
    layer("drone", 26.1, 33.8, 100, 1.11),
    layer("purr-shu-clean", 77.9, 27.8, 62, 0.62),
    layer("kalimba", 60.7, 57.3, 55, 1.89),
  ],
};
const submarine: Preset = {
  name: "scary submarine",
  layers: [
    layer("sonar", 32.1, 31, 51, 0.86),
    layer("waves", 84.2, 25, 20, 1.34),
    layer("beat", 32.6, 63.3, 100, 0.54),
    layer("whales", 66.3, 64.4, 40, 1.01),
  ],
};
const diving: Preset = {
  name: "diving",
  layers: [
    layer("sonar", 69, 47.7, 75, 0.69),
    layer("bubbles", 32.6, 58.5, 28, 0.95),
  ],
};

const rainy: Preset = {
  name: "Rainy forest",
  layers: [
    layer("rain-bed", 22.6, 76.2, 40, 0.55),
    layer("fire", 23.3, 31.5, 100, 1.31),
    layer("birdcalls", 52.1, 23.3, 56, 1.19),
  ],
};

export const presets = [
  rainy,
  workout,
  moss,
  prayers,
  cat,
  severance,
  garden,
  submarine,
  deep,
  diving,
  wet,
  zen,
  drone,
  study,
];

export const popularPresets = [
  zen,
  drone,
  garden,
  moss,
  wet,
  severance,
  study,
  prayers,
  workout,
  cat,
];

// Public listen counts at the time the reference was reviewed. Personal
// listens are kept separately on this device and never sent to the service.
export const referenceListens = new Map<Preset, number>([
  [zen, 134],
  [drone, 43],
  [garden, 36],
  [moss, 33],
  [wet, 29],
  [severance, 25],
  [study, 18],
  [prayers, 15],
  [workout, 12],
  [cat, 10],
  [deep, 9],
  [submarine, 8],
  [diving, 4],
  [rainy, 0],
]);

// Treat URL fragments and local storage as untrusted. Retain v1 rooms,
// including their original sound identifiers.
export function readMix(input: unknown): Layer[] {
  if (!Array.isArray(input) || input.length > limit) return [];
  const seen = new Set<string>();
  const result: Layer[] = [];
  for (const item of input) {
    if (
      !item ||
      typeof item.sound !== "string" ||
      !Object.hasOwn(sounds, item.sound) ||
      ![item.x, item.y, item.volume].every(Number.isFinite)
    )
      continue;
    const { sound, x, y, volume, copy, aspect } = item;
    if (
      copy !== undefined &&
      (!Number.isInteger(copy) || copy < 0 || copy >= limit)
    )
      continue;
    const entry: Layer = {
      sound,
      x: clamp(x),
      y: clamp(y),
      volume: clamp(volume, 1),
    };
    if (copy) entry.copy = copy;
    if (Number.isFinite(aspect)) entry.aspect = clamp(aspect, 0.5, 2);
    const key = layerKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(entry);
  }
  return result;
}
