import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calendarWeeks,
  collectionEntries,
  dateInNewYork,
  groupByDay,
  seenWeek,
  seenDate,
} from "../lib/seen.ts";

test("Monday-first calendar includes each day once, including leap years and partial boundary weeks", () => {
  for (const year of [2024, 2026, 2027, 2028]) {
    const weeks = calendarWeeks(year);
    assert.ok(
      weeks.every(
        (week) => new Date(`${week.start}T00:00:00Z`).getUTCDay() === 1,
      ),
    );
    const days = weeks.flatMap((week) => week.days.filter(Boolean));
    assert.equal(days.length, year % 4 === 0 ? 366 : 365);
    assert.equal(new Set(days).size, days.length);
    assert.equal(days[0], `${year}-01-01`);
    assert.equal(days.at(-1), `${year}-12-31`);
  }
  assert.deepEqual(calendarWeeks(2027)[0].days.slice(0, 4), [
    null,
    null,
    null,
    null,
  ]);
});
test("purchase dates, year-only books and reading plans never become dated watches or reads", () => {
  const entries = collectionEntries(
    [
      { id: "ticket", title: "Ticket only", purchasedDate: "2026-11-20" },
      { id: "watched", title: "Actually watched", watchedDate: "2026-11-22" },
    ],
    [
      {
        id: "year",
        title: "Year only",
        author: "A",
        isbn: "1",
        status: "read",
        readYear: 2026,
      },
      {
        id: "day",
        title: "Dated book",
        author: "A",
        isbn: "2",
        status: "read",
        readDate: "2026-11-22",
      },
      {
        id: "plan",
        title: "Not read",
        author: "A",
        isbn: "3",
        status: "want-to-read",
      },
    ],
    {},
  );
  assert.equal(entries.length, 4);
  assert.equal(entries[0].date, undefined);
  assert.match(entries[0].detail, /Ticket purchased 2026-11-20/);
  assert.equal(
    entries.find((entry) => entry.id === "book:year").date,
    undefined,
  );
  const days = groupByDay(entries);
  assert.equal(days.size, 1);
  assert.equal(days.get("2026-11-22").length, 2);
});
test("current year follows New York across UTC midnight", () => {
  assert.equal(dateInNewYork(new Date("2027-01-01T01:00:00Z")), "2026-12-31");
  assert.equal(dateInNewYork(new Date("2027-01-01T06:00:00Z")), "2027-01-01");
});

test("Seen shows a whole ISO week and steps across years without repeating days", () => {
  const week = seenWeek("2026-12-12");
  assert.equal(week.number, 50);
  assert.equal(week.days[0], "2026-12-07");
  assert.equal(week.days[6], "2026-12-13");
  const boundary = seenWeek("2027-01-01");
  assert.equal(boundary.number, 53);
  assert.equal(boundary.days[0], "2026-12-28");
  assert.equal(boundary.days[6], "2027-01-03");
  const next = seenWeek(boundary.next);
  assert.equal(next.number, 1);
  assert.equal(next.days[0], "2027-01-04");
  assert.deepEqual(seenWeek(next.previous), boundary);
  assert.equal(seenWeek("2024-12-31").number, 1);
  assert.ok(seenWeek("2024-03-01").days.includes("2024-02-29"));
});

test("Seen date links retain year previews and reject invalid dates", () => {
  const today = "2026-12-12";
  assert.equal(seenDate(today, "2026"), today);
  assert.equal(seenDate(today, "2027"), "2027-01-01");
  assert.equal(seenDate(today, "2025"), "2025-12-31");
  assert.equal(seenDate(today, "2025", "2025-07-09"), "2025-07-09");
  for (const date of ["2026-02-29", "invalid", "2200-03-04", ["2026-01-11"]])
    assert.equal(seenDate(today, undefined, date), today);
});
