const excluded =
  /\b(erotica|pornographic|pornography|hentai|smut|adult|ecchi)\b/i;
const day = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
// Credentials and the private review queue are inaccessible to content scripts.
chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
chrome.alarms.create("retry", { periodInMinutes: 5 });
let serial = Promise.resolve();
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  serial = serial.catch(() => {}).then(() => handle(message, sender));
  serial.then(respond, (error) =>
    respond({ error: error.message || "Could not update reading activity" }),
  );
  return true;
});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== "retry") return;
  serial = serial.catch(() => {}).then(retry);
});
async function state() {
  return {
    queue: [],
    endpoint: "https://naveenbandarage.com/api/reading",
    token: "",
    ...(await chrome.storage.local.get(["queue", "endpoint", "token"])),
  };
}
function validEndpoint(value) {
  const url = new URL(value);
  if (
    ![
      "https://naveenbandarage.com",
      "https://www.naveenbandarage.com",
    ].includes(url.origin) &&
    !(
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname)
    )
  )
    throw new Error("Use your website or a local development server");
  if (
    url.username ||
    url.password ||
    url.pathname !== "/api/reading" ||
    url.search ||
    url.hash
  )
    throw new Error("Endpoint must end in /api/reading");
  return url.href;
}
async function handle(message, sender) {
  if (message.type === "capture") return capture(message, sender);
  if (!sender.url?.startsWith(chrome.runtime.getURL("")))
    throw new Error("Request denied");
  const data = await state();
  if (message.type === "load") return data;
  if (message.type === "configure") {
    const endpoint = validEndpoint(message.endpoint);
    if (typeof message.token !== "string" || message.token.length < 32)
      throw new Error("Use a sync token of at least 32 characters");
    await chrome.storage.local.set({ endpoint, token: message.token });
    return { ok: true };
  }
  const item = data.queue.find((entry) => entry.key === message.key);
  if (!item) throw new Error("Entry no longer in the queue");
  if (message.type === "discard") {
    if (item.publishedId)
      throw new Error("Unpublish this entry before removing it");
    await chrome.storage.local.set({
      queue: data.queue.filter((entry) => entry.key !== item.key),
    });
    return { ok: true };
  }
  if (message.type === "publish") {
    if (item.source === "mangafire") {
      item.title = String(message.title || "").trim();
      item.genres = String(message.genres || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      if (
        !item.title ||
        !item.genres.length ||
        excluded.test(item.title) ||
        item.genres.some((genre) => excluded.test(genre))
      )
        throw new Error(
          "Add the title and non-explicit genres from the series page",
        );
    }
    item.approved = true;
    await send(item, data).catch((error) => {
      item.error = error.message;
    });
  } else if (message.type === "unpublish") {
    if (item.publishedId)
      await request(data, "DELETE", {
        id: item.publishedId,
        year: Number(item.date.slice(0, 4)),
      });
    delete item.publishedId;
    item.approved = false;
    delete item.error;
  }
  await chrome.storage.local.set({ queue: data.queue });
  return { ok: true };
}
async function capture(message, sender) {
  if (!sender.tab || sender.frameId !== 0) throw new Error("Unsupported page");
  const url = new URL(sender.url);
  url.search = "";
  url.hash = "";
  let item;
  if (
    url.hostname === "mangadex.org" &&
    /^\/chapter\/[a-f0-9-]{36}$/.test(url.pathname)
  ) {
    const sourceId = url.pathname.split("/")[2];
    const response = await fetch(
      `https://api.mangadex.org/chapter/${sourceId}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error("Could not classify chapter");
    const chapter = await response.json();
    const mangaId = chapter.data?.relationships?.find(
      (rel) => rel.type === "manga",
    )?.id;
    if (!/^[a-f0-9-]{36}$/.test(mangaId || ""))
      throw new Error("Could not classify series");
    const mangaResponse = await fetch(
      `https://api.mangadex.org/manga/${mangaId}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!mangaResponse.ok) throw new Error("Could not classify series");
    const manga = (await mangaResponse.json()).data?.attributes;
    const genres = (manga?.tags || [])
      .map((tag) => tag.attributes?.name?.en)
      .filter(Boolean);
    const title = manga?.title?.en || Object.values(manga?.title || {})[0];
    if (
      !["safe", "suggestive"].includes(manga?.contentRating) ||
      !title ||
      excluded.test(title) ||
      genres.some((genre) => excluded.test(genre))
    )
      return { excluded: true };
    item = {
      source: "mangadex",
      sourceId,
      title,
      url: url.href,
      rating: manga.contentRating,
      genres,
      chapter: chapter.data?.attributes?.chapter
        ? `Chapter ${chapter.data.attributes.chapter}`
        : "Chapter",
    };
  } else if (
    url.hostname === "mangafire.to" &&
    /^\/read\/[a-z0-9._/-]+$/i.test(url.pathname)
  ) {
    const title = String(message.title || "").slice(0, 240);
    const genres = Array.isArray(message.genres)
      ? message.genres.filter((value) => typeof value === "string").slice(0, 60)
      : [];
    if (excluded.test(title) || genres.some((genre) => excluded.test(genre)))
      return { excluded: true };
    item = {
      source: "mangafire",
      sourceId: url.pathname,
      title,
      url: url.href,
      rating: "reviewed",
      genres,
    };
  } else throw new Error("Unsupported page");
  const data = await state(),
    key = `${item.source}:${item.sourceId}:${day()}`;
  if (!data.queue.some((entry) => entry.key === key)) {
    // Never evict pending reviews or the IDs required to unpublish old entries.
    if (data.queue.length >= 500) throw new Error("Review queue is full");
    data.queue.unshift({ ...item, key, date: day(), approved: false });
    await chrome.storage.local.set({ queue: data.queue });
  }
  return { ok: true };
}
async function request(data, method, body) {
  if (!data.token || data.token.length < 32)
    throw new Error("Add your sync token in settings");
  const response = await fetch(validEndpoint(data.endpoint), {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.token}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Sync failed");
  return result;
}
async function send(item, data) {
  const result = await request(data, "POST", {
    source: item.source,
    sourceId: item.sourceId,
    title: item.title,
    url: item.url,
    date: item.date,
    rating: item.rating,
    genres: item.genres,
    chapter: item.chapter,
    reviewed: true,
  });
  item.publishedId = result.id;
  delete item.error;
}
async function retry() {
  const data = await state();
  for (const item of data.queue.filter(
    (entry) => entry.approved && !entry.publishedId,
  )) {
    try {
      await send(item, data);
    } catch (error) {
      item.error = error.message;
    }
  }
  await chrome.storage.local.set({ queue: data.queue });
}
