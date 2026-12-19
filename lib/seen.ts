import type { Book } from "../data/books";
import type { Movie } from "../data/movies";

export interface SeenEntry {
  id: string;
  title: string;
  kind: "film" | "book" | "article" | "manga";
  date?: string;
  year?: number;
  cover?: string;
  href?: string;
  detail: string;
  source?: string;
}

export function collectionEntries(
  movies: Movie[],
  books: Book[],
  posters: Record<string, string>,
): SeenEntry[] {
  return [
    ...movies.map((movie): SeenEntry => ({
      id: `film:${movie.id}`,
      title: movie.title,
      kind: "film",
      // A ticket purchase is not evidence of a viewing on that day.
      ...(movie.watchedDate ? { date: movie.watchedDate } : {}),
      ...(movie.watchedDate || movie.watchedYear || movie.purchasedDate
        ? {
            year: Number(
              movie.watchedDate?.slice(0, 4) ??
                movie.watchedYear ??
                movie.purchasedDate?.slice(0, 4),
            ),
          }
        : {}),
      ...(movie.poster || posters[movie.id]
        ? { cover: movie.poster ?? posters[movie.id] }
        : {}),
      ...(movie.href ? { href: movie.href } : {}),
      detail: movie.watchedDate
        ? movie.seenInTheatres
          ? "Watched in theatres"
          : movie.watchedAtHome
            ? "Watched at home"
            : "Watched"
        : (movie.dateNote ??
          (movie.purchasedDate
            ? `Viewing date unknown · Ticket purchased ${movie.purchasedDate}`
            : movie.timing === "opening-week"
              ? "Watched opening week · Exact date unknown"
              : movie.timing === "around-release"
                ? "Watched around release · Exact date unknown"
                : "Watched · Date unknown")),
    })),
    ...books
      .filter((book) => book.status === "read")
      .map((book): SeenEntry => ({
        id: `book:${book.id}`,
        title: book.title,
        kind: "book",
        ...(book.readDate ? { date: book.readDate } : {}),
        ...(book.readDate || book.readYear
          ? { year: Number(book.readDate?.slice(0, 4) ?? book.readYear) }
          : {}),
        ...(book.coverSrc ? { cover: book.coverSrc } : {}),
        href: "/books",
        detail: `Read · ${book.author}`,
      })),
  ];
}

export function dateInNewYork(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function calendarWeeks(year: number) {
  let week = seenWeek(`${year}-01-01`);
  const weeks: { start: string; days: (string | null)[] }[] = [];
  while (week.days[0] <= `${year}-12-31`) {
    weeks.push({
      start: week.days[0],
      days: week.days.map((day) => (day.startsWith(`${year}-`) ? day : null)),
    });
    week = seenWeek(week.next);
  }
  return weeks;
}

export function groupByDay(entries: SeenEntry[]) {
  const days = new Map<string, SeenEntry[]>();
  for (const entry of entries) {
    if (!entry.date) continue;
    const day = days.get(entry.date) ?? [];
    day.push(entry);
    days.set(entry.date, day);
  }
  return days;
}

// Calendar arithmetic stays in UTC after choosing the New York civil date.
export function seenWeek(date: string) {
  const monday = new Date(`${date}T00:00:00Z`);
  const weekday = (monday.getUTCDay() + 6) % 7;
  monday.setUTCDate(monday.getUTCDate() - weekday);
  const offset = (days: number) =>
    new Date(monday.getTime() + days * 86_400_000).toISOString().slice(0, 10);
  // ISO weeks belong to the year containing their Thursday.
  const thursday = offset(3);
  const firstDay = Date.UTC(Number(thursday.slice(0, 4)), 0, 1);
  return {
    number:
      1 + Math.floor((Date.parse(thursday) - firstDay) / (7 * 86_400_000)),
    days: Array.from({ length: 7 }, (_, index) => offset(index)),
    previous: offset(weekday - 7),
    next: offset(weekday + 7),
  };
}

export function seenDate(
  today: string,
  year: string | string[] | undefined,
  date: string | string[] | undefined,
) {
  if (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    date >= "2000-01-01" &&
    date <= "2100-12-31" &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  )
    return date;
  if (
    typeof year !== "string" ||
    !/^\d{4}$/.test(year) ||
    Number(year) < 2000 ||
    Number(year) > 2100 ||
    year === today.slice(0, 4)
  )
    return today;
  return year < today.slice(0, 4) ? `${year}-12-31` : `${year}-01-01`;
}
