// Use calendar dates in the listener's time zone, including on DST boundaries.
export function dayKey(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shiftDay(date: Date, offset: number) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + offset,
    12,
  );
}
export function phase(date: Date) {
  const days =
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12) -
      Date.UTC(2000, 0, 6, 18, 14)) /
    86400000;
  return (((days / 29.53059) % 1) + 1) % 1;
}
export function phaseName(date: Date) {
  return [
    "New moon",
    "Waxing crescent",
    "First quarter",
    "Waxing gibbous",
    "Full moon",
    "Waning gibbous",
    "Last quarter",
    "Waning crescent",
  ][Math.round(phase(date) * 8) % 8];
}
// Each group spans a sixth of the dial. Keep the original five labels
// so earlier check-ins can still be read and edited.
export const moodGroups = [
  {
    color: "#76d6ad",
    level: 3,
    labels: ["Calm", "Peaceful", "Relaxed", "Present", "Grateful", "Hopeful"],
  },
  {
    color: "#ff914c",
    level: 3,
    labels: ["Happy", "Joyful", "Loved", "Playful", "Excited", "Inspired"],
  },
  {
    color: "#c0dd58",
    level: 4,
    labels: [
      "Energized",
      "Focused",
      "Curious",
      "Motivated",
      "Alert",
      "Restless",
    ],
  },
  {
    color: "#ff795c",
    level: 1,
    labels: [
      "Stressed",
      "Anxious",
      "Irritated",
      "Frustrated",
      "Angry",
      "Overwhelmed",
    ],
  },
  {
    color: "#88b8fa",
    level: 0,
    labels: ["Sad", "Disappointed", "Lonely", "Hurt", "Drained", "Tired"],
  },
  {
    color: "#c6a0ed",
    level: 2,
    labels: ["Bored", "Distracted", "Unsure", "Pensive", "Quiet", "At ease"],
  },
];
export const moods = moodGroups.flatMap((group) => group.labels);

export function moodIndex(step: number) {
  return ((Math.round(step) % moods.length) + moods.length) % moods.length;
}

export function checkInDay(journal: Journal, day: Date) {
  const key = dayKey(day);
  return (
    1 + Object.keys(journal).filter((d) => d < key && journal[d].mood).length
  );
}
interface Daily {
  mood?: string;
  practices?: string[];
}
export type Journal = Record<string, Daily>;
const key = "closed.journal.v1";
let sessionJournal: Journal | undefined;
export function readJournal(): Journal {
  if (sessionJournal) return sessionJournal;
  try {
    const entries = JSON.parse(localStorage.getItem(key) || "{}");
    const result: Journal = {};
    for (const [date, item] of Object.entries<Daily>(entries)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !item) continue;
      result[date] = {
        mood: moods.includes(item.mood) ? item.mood : undefined,
        practices: Array.isArray(item.practices)
          ? item.practices.filter((s) => typeof s === "string")
          : [],
      };
    }
    return result;
  } catch {
    return {};
  }
}
export function record(date: Date, patch: Daily) {
  const all = readJournal(),
    keyDate = dayKey(date);
  all[keyDate] = { ...all[keyDate], ...patch };
  try {
    localStorage.setItem(key, JSON.stringify(all));
  } catch {
    sessionJournal = all;
  }
  return all;
}
export function logPractice(name: string) {
  const now = new Date();
  const current = readJournal()[dayKey(now)]?.practices ?? [];
  return record(now, { practices: [name, ...current] });
}
export function streak(journal: Journal, date: Date) {
  let count = 0;
  const start = journal[dayKey(date)]?.practices?.length ? 0 : -1;
  while (journal[dayKey(shiftDay(date, start - count))]?.practices?.length)
    count++;
  return count;
}
