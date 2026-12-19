async function dex(path) {
  const response = await fetch(`https://api.mangadex.org/${path}`, {
    signal: AbortSignal.timeout(8000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("MangaDex metadata unavailable");
  const data = await response.json();
  if (data.result !== "ok" || !data.data)
    throw new Error("MangaDex metadata unavailable");
  return data.data;
}
// Ignore page-supplied titles, ratings and tags. Fetch authoritative metadata.
export async function verifyMangaDex(input) {
  if (
    typeof input.sourceId !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      input.sourceId,
    )
  )
    throw new Error("Invalid MangaDex chapter");
  const chapter = await dex(`chapter/${input.sourceId}`);
  const mangaId = chapter.relationships?.find(
    (item) => item.type === "manga",
  )?.id;
  if (!mangaId || !/^[a-f0-9-]{36}$/i.test(mangaId))
    throw new Error("Missing MangaDex series");
  const manga = await dex(`manga/${mangaId}`);
  const title =
    manga.attributes?.title?.en ??
    Object.values(manga.attributes?.title ?? {})[0];
  return {
    ...input,
    title,
    url: `https://mangadex.org/chapter/${input.sourceId}`,
    rating: manga.attributes?.contentRating,
    genres: (manga.attributes?.tags ?? [])
      .map((tag) => tag.attributes?.name?.en)
      .filter(Boolean),
    chapter: chapter.attributes?.chapter
      ? `Chapter ${chapter.attributes.chapter}`
      : "Chapter",
    reviewed: true,
  };
}
