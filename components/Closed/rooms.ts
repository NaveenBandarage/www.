import { readMix, type Layer, type Preset } from "./library";

export const keys = {
  presets: "closed.presets.v1",
  counts: "closed.listens.v1",
  listener: "closed.listener.v1",
  volume: "closed.volume.v1",
  theme: "closed.theme.v1",
};

const shortName = (name: string) =>
  Array.from(name.trim()).slice(0, 44).join("");
const coordinate = (n: number) => Math.round(n * 10) / 10;

export function parseRooms(input: unknown): Preset[] {
  if (!Array.isArray(input)) return [];
  return input.flatMap((item) => {
    if (typeof item?.name !== "string" || !item.name.trim()) return [];
    const layers = readMix(item.layers);
    return layers.length ? [{ name: shortName(item.name), layers }] : [];
  });
}

export function readSaved() {
  try {
    return parseRooms(JSON.parse(localStorage.getItem(keys.presets) ?? "[]"));
  } catch {
    return [];
  }
}

export function readCounts() {
  try {
    const entries: unknown = JSON.parse(
      localStorage.getItem(keys.counts) ?? "[]",
    );
    if (!Array.isArray(entries)) return new Map<string, number>();
    return new Map<string, number>(
      entries.filter(
        (entry) =>
          Array.isArray(entry) &&
          typeof entry[0] === "string" &&
          Number.isSafeInteger(entry[1]) &&
          entry[1] > 0,
      ),
    );
  } catch {
    return new Map<string, number>();
  }
}

export function sameMix(a: Layer[], b: Layer[]) {
  return (
    a.length === b.length &&
    a.every((l, i) => {
      const r = b[i];
      return (
        l.sound === r.sound &&
        (l.copy ?? 0) === (r.copy ?? 0) &&
        coordinate(l.x) === coordinate(r.x) &&
        coordinate(l.y) === coordinate(r.y) &&
        l.volume === r.volume &&
        l.aspect === r.aspect
      );
    })
  );
}

export function sharedMix(hash: string) {
  if (!hash.startsWith("#mix=") || hash.length > 12000) return null;
  try {
    const params = new URLSearchParams(hash.slice(1));
    const layers = readMix(JSON.parse(params.get("mix")));
    return layers.length
      ? { name: shortName(params.get("title") ?? ""), layers }
      : null;
  } catch {
    return null;
  }
}

export function shareHash(layers: Layer[], name: string) {
  const data = layers.map((l) => ({
    ...l,
    x: coordinate(l.x),
    y: coordinate(l.y),
  }));
  const params = new URLSearchParams({ mix: JSON.stringify(data) });
  if (name) params.set("title", name);
  return "#" + params;
}
