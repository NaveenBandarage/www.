import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeReading,
  publicUrl,
  readingEntry,
} from "../lib/reading-events.mjs";
import { authorizedReading, readingId } from "../lib/reading-store.mjs";
import { verifyMangaDex } from "../lib/mangadex.mjs";
const id = "11111111-1111-4111-8111-111111111111";
const dex = {
  source: "mangadex",
  sourceId: id,
  title: "A public series",
  date: "2026-11-20",
  url: `https://mangadex.org/chapter/${id}`,
  rating: "safe",
  genres: ["Adventure"],
};

test("explicit, unknown and invalid metadata fails closed; rejected fields never enter the public record", () => {
  const event = normalizeReading(
    { ...dex, token: "private", body: "private article text" },
    "2026-11-30",
  );
  assert.equal(event.token, undefined);
  assert.equal(event.body, undefined);
  for (const rating of ["erotica", "pornographic", "unknown", undefined])
    assert.throws(() => normalizeReading({ ...dex, rating }, "2026-11-30"));
  for (const genre of ["Smut", "Hentai", "Ecchi", "Adult"])
    assert.throws(() =>
      normalizeReading({ ...dex, genres: [genre] }, "2026-11-30"),
    );
  for (const date of ["2026-02-30", "2027-01-01", "not-a-date"])
    assert.throws(() => normalizeReading({ ...dex, date }, "2026-11-30"));
  assert.throws(() =>
    normalizeReading({ ...dex, genres: undefined }, "2026-11-30"),
  );
  assert.equal(
    publicUrl("https://example.com/post?token=private#secret"),
    "https://example.com/post",
  );
  for (const url of [
    "javascript:alert(1)",
    "http://example.com",
    "https://user:pass@example.com",
    "https://127.0.0.1/private",
    "https://192.168.1.1/private",
    "https://device.local/private",
  ])
    assert.equal(publicUrl(url), null);
});
test("MangaFire needs explicit review and nonempty non-explicit genres", () => {
  const fire = {
    ...dex,
    source: "mangafire",
    sourceId: "/read/story.1/en/chapter-2",
    url: "https://mangafire.to/read/story.1/en/chapter-2",
    rating: "reviewed",
    reviewed: true,
  };
  assert.equal(normalizeReading(fire, "2026-11-30").reviewed, true);
  assert.throws(() =>
    normalizeReading({ ...fire, reviewed: false }, "2026-11-30"),
  );
  assert.throws(() => normalizeReading({ ...fire, genres: [] }, "2026-11-30"));
  assert.throws(() =>
    normalizeReading({ ...fire, genres: ["Smut"] }, "2026-11-30"),
  );
});
test("Still requires approval, projects minimal metadata and describes opened activity accurately", () => {
  const still = {
    ...dex,
    source: "still",
    sourceId: "article-1",
    url: "https://example.com/post?utm_source=rss",
    reviewed: true,
  };
  const event = normalizeReading(still, "2026-11-30");
  assert.deepEqual(Object.keys(event).sort(), [
    "date",
    "reviewed",
    "source",
    "sourceId",
    "title",
    "url",
  ]);
  assert.throws(() =>
    normalizeReading({ ...still, reviewed: false }, "2026-11-30"),
  );
  assert.equal(readingEntry(event, readingId(event)).detail, "Opened in Still");
  assert.equal(
    readingId(event),
    readingId({ ...event, title: "Edited title" }),
  );
  assert.notEqual(
    readingId(event),
    readingId({ ...event, date: "2026-11-21" }),
  );
});
test("sync authorization rejects absent, weak or incorrect secrets", () => {
  const previous = process.env.SEEN_SYNC_TOKEN;
  try {
    delete process.env.SEEN_SYNC_TOKEN;
    assert.equal(authorizedReading("Bearer undefined"), false);
    process.env.SEEN_SYNC_TOKEN = "short";
    assert.equal(authorizedReading("Bearer short"), false);
    process.env.SEEN_SYNC_TOKEN = "test-".repeat(10);
    assert.equal(
      authorizedReading(`Bearer ${process.env.SEEN_SYNC_TOKEN}`),
      true,
    );
    assert.equal(authorizedReading("Bearer wrong"), false);
    assert.equal(authorizedReading(undefined), false);
  } finally {
    if (previous === undefined) delete process.env.SEEN_SYNC_TOKEN;
    else process.env.SEEN_SYNC_TOKEN = previous;
  }
});
test("server replaces forged MangaDex metadata with upstream ratings, tags, title and chapter", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url);
    return Response.json({
      result: "ok",
      data: url.includes("/chapter/")
        ? {
            relationships: [{ type: "manga", id }],
            attributes: { chapter: "5" },
          }
        : {
            attributes: {
              title: { en: "Verified title" },
              contentRating: "erotica",
              tags: [{ attributes: { name: { en: "Smut" } } }],
            },
          },
    });
  });
  const event = await verifyMangaDex({
    ...dex,
    rating: "safe",
    genres: ["Adventure"],
  });
  assert.equal(event.title, "Verified title");
  assert.equal(event.rating, "erotica");
  assert.equal(event.chapter, "Chapter 5");
  assert.throws(() => normalizeReading(event, "2026-11-30"));
  assert.equal(calls.length, 2);
});
