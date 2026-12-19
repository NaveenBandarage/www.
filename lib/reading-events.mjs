// The public boundary: only these fields can leave the owner's local readers.
const blocked =
  /\b(erotica|pornographic|pornography|hentai|smut|adult|ecchi)\b/i;
export const validDay = (date) =>
  typeof date === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  Number.isFinite(Date.parse(`${date}T00:00:00Z`)) &&
  new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
const text = (value, max) =>
  typeof value === "string" && value.trim().length <= max
    ? value.replace(/[\u0000-\u001f\u007f]/g, "").trim()
    : "";
export function publicUrl(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      !url.hostname.includes(".") ||
      /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.(local|internal|test)$/.test(
        url.hostname,
      )
    )
      return null;
    url.search = "";
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}
export function normalizeReading(
  input,
  today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date()),
) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Invalid reading entry");
  const { source, date } = input;
  const sourceId = text(input.sourceId, 400),
    title = text(input.title, 240),
    url = publicUrl(input.url);
  if (
    !["still", "mangadex", "mangafire"].includes(source) ||
    !sourceId ||
    !title ||
    !url ||
    !validDay(date) ||
    date < "2000-01-01" ||
    date > today
  )
    throw new Error("Invalid reading entry");
  if (blocked.test(title)) throw new Error("Explicit content is excluded");
  if (source === "still") {
    if (input.reviewed !== true)
      throw new Error("Still feed must be approved for publishing");
    return { source, sourceId, title, url, date, reviewed: true };
  }
  if (
    !Array.isArray(input.genres) ||
    input.genres.length > 60 ||
    input.genres.some(
      (genre) =>
        typeof genre !== "string" || genre.length > 80 || blocked.test(genre),
    )
  )
    throw new Error("Explicit or unclassified content is excluded");
  const genres = input.genres.map((genre) => text(genre, 80)).filter(Boolean);
  const parsed = new URL(url);
  if (
    source === "mangadex" &&
    (parsed.hostname !== "mangadex.org" ||
      !/^\/chapter\/[a-f0-9-]{36}$/.test(parsed.pathname) ||
      !["safe", "suggestive"].includes(input.rating))
  )
    throw new Error(
      "Only verified non-explicit MangaDex chapters can be published",
    );
  if (
    source === "mangafire" &&
    (parsed.hostname !== "mangafire.to" ||
      !/^\/read\/[a-z0-9._/-]+$/i.test(parsed.pathname) ||
      input.reviewed !== true ||
      input.rating !== "reviewed" ||
      !genres.length)
  )
    throw new Error(
      "MangaFire chapters require genre checks and manual review",
    );
  const chapter = text(input.chapter, 80);
  return {
    source,
    sourceId,
    title,
    url,
    date,
    genres,
    rating: input.rating,
    reviewed: true,
    ...(chapter ? { chapter } : {}),
  };
}

export function readingEntry(event, id) {
  return {
    id: `reading:${id}`,
    title: event.title,
    kind: event.source === "still" ? "article" : "manga",
    date: event.date,
    year: Number(event.date.slice(0, 4)),
    href: event.url,
    source: { still: "Still", mangadex: "MangaDex", mangafire: "MangaFire" }[
      event.source
    ],
    detail:
      event.source === "still"
        ? "Opened in Still"
        : event.chapter
          ? `Read · ${event.chapter}`
          : "Read",
  };
}
