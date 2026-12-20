import { createHash, timingSafeEqual } from "node:crypto";
import { get, list, put, del } from "@vercel/blob";
import { normalizeReading, readingEntry } from "./reading-events.mjs";
const prefix = "seen/v1/";
export const readingId = (event) =>
  createHash("sha256")
    .update(`${event.source}\0${event.sourceId}\0${event.date}`)
    .digest("hex");
export const readingConfigured = () =>
  Boolean(process.env.SEEN_BLOB_READ_WRITE_TOKEN);
export function authorizedReading(header) {
  const secret = process.env.SEEN_SYNC_TOKEN;
  if (!secret || secret.length < 32 || typeof header !== "string") return false;
  const expected = Buffer.from(`Bearer ${secret}`),
    received = Buffer.from(header);
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}
export async function saveReading(input) {
  const event = normalizeReading(input),
    id = readingId(event);
  await put(
    `${prefix}${event.date.slice(0, 4)}/${id}.json`,
    JSON.stringify(event),
    {
      access: "private",
      token: process.env.SEEN_BLOB_READ_WRITE_TOKEN,
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    },
  );
  return { id, entry: readingEntry(event, id) };
}
export async function deleteReading(id, year) {
  if (!/^[a-f0-9]{64}$/.test(id) || !/^20\d{2}$/.test(String(year)))
    throw new Error("Invalid reading ID");
  await del(`${prefix}${year}/${id}.json`, {
    token: process.env.SEEN_BLOB_READ_WRITE_TOKEN,
  });
}
export async function loadReading() {
  if (!readingConfigured()) return [];
  const token = process.env.SEEN_BLOB_READ_WRITE_TOKEN;
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix, token, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const entries = [];
  // Bound concurrent Blob reads for a growing library.
  for (let offset = 0; offset < blobs.length; offset += 20) {
    const batch = await Promise.all(
      blobs.slice(offset, offset + 20).map(async (blob) => {
        const result = await get(blob.pathname, {
          access: "private",
          token,
          useCache: false,
        });
        if (!result || result.statusCode !== 200)
          throw new Error("Reading entry unavailable");
        const raw = await new Response(result.stream).json();
        // Reapply filtering on reads, including if filtering rules change later.
        try {
          const event = normalizeReading(raw);
          return readingEntry(event, readingId(event));
        } catch {
          return null;
        }
      }),
    );
    entries.push(...batch.filter(Boolean));
  }
  return entries.sort(
    (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
  );
}
