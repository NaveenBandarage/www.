import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, list, put, BlobPreconditionFailedError } from "@vercel/blob";
import { requestGroup } from "./agent-request.mjs";

const prefix = "guestbook/v1/";
const token = process.env.GUESTBOOK_BLOB_READ_WRITE_TOKEN;
const local = path.join(process.cwd(), ".cache", "guestbook");
export const configured = Boolean(
  token || (process.env.NODE_ENV !== "production" && !process.env.VERCEL),
);

async function read(key) {
  if (!configured) throw new Error("Guest book storage is unavailable");
  if (token) {
    const result = await get(prefix + key, {
      access: "private",
      token,
      useCache: false,
      // Compressed Blob responses have weak ETags that conditional writes reject.
      headers: { "Accept-Encoding": "identity" },
    });
    if (!result) return null;
    if (result.statusCode !== 200) throw new Error("Cannot read guest book");
    return {
      data: await new Response(result.stream).json(),
      etag: result.blob.etag,
    };
  }
  // A key names one file inside the local directory. Resolving it folds away
  // "..", and refusing anything outside keeps a crafted key from reading or
  // overwriting other files.
  const file = path.resolve(local, key);
  if (!file.startsWith(local + path.sep))
    throw new Error("Invalid guest book key");
  try {
    return { data: JSON.parse(await readFile(file, "utf8")) };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function write(key, data, etag = undefined) {
  if (!configured) throw new Error("Guest book storage is unavailable");
  const json = JSON.stringify(data);
  if (token) {
    await put(prefix + key, json, {
      access: "private",
      token,
      addRandomSuffix: false,
      contentType: "application/json",
      ...(etag ? { ifMatch: etag } : {}),
    });
    return;
  }
  // Same containment rule as read.
  const filename = path.resolve(local, key);
  if (!filename.startsWith(local + path.sep))
    throw new Error("Invalid guest book key");
  await mkdir(path.dirname(filename), { recursive: true });
  const tmp = filename + "." + randomUUID();
  await writeFile(tmp, json, { mode: 0o600 });
  await rename(tmp, filename);
}

// Serialize local updates. On Vercel, retry concurrent writes against the latest ETag.
let pending = Promise.resolve();
function update(key, change) {
  const operation = pending.then(async () => {
    for (let attempt = 0; ; attempt++) {
      const previous = await read(key);
      try {
        await write(key, change(previous?.data), previous?.etag);
        return;
      } catch (error) {
        if (
          attempt >= 3 ||
          (previous && !(error instanceof BlobPreconditionFailedError))
        )
          throw error;
      }
    }
  });
  pending = operation.catch(() => {});
  return operation;
}

function breakdown(value) {
  // Original counters had no resource information.
  return typeof value === "number"
    ? { "Earlier requests": value }
    : (value ?? {});
}

export function countVisit(agent, pathname, markdown = false) {
  const group = requestGroup(pathname, markdown);
  return update("counts.json", (counts = {}) => {
    const groups = breakdown(counts[agent]);
    groups[group] = (groups[group] || 0) + 1;
    counts[agent] = groups;
    return counts;
  });
}

export async function submit(entry) {
  const id = randomUUID();
  await write("entries/" + id + ".json", {
    ...entry,
    id,
    createdAt: new Date().toISOString(),
  });
  return id;
}

export async function findEntry(id) {
  if (
    typeof id !== "string" ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)
  )
    return null;
  return (await read("entries/" + id + ".json"))?.data || null;
}

// Only the local review command can change this projection. Never include on_behalf_of.
export async function moderate(id, approve) {
  const entry = await findEntry(id);
  if (!entry) throw new Error("Unknown entry");
  if (approve && entry.visibility !== "public")
    throw new Error("Cannot publish a private entry");
  const { agent, purpose, used, note, createdAt } = entry;
  await update("approved.json", (entries = {}) => {
    if (approve) entries[id] = { agent, purpose, used, note, createdAt };
    else delete entries[id];
    return entries;
  });
}

export async function publicBook() {
  const [counts, approved] = await Promise.all([
    read("counts.json"),
    read("approved.json"),
  ]);
  return {
    checkIns: Object.entries(counts?.data ?? {})
      .map(([agent, value]) => {
        const groups = breakdown(value);
        const visits = Object.values(groups).reduce(
          (sum, count) => sum + count,
          0,
        );
        return { agent, visits, groups };
      })
      .sort((a, b) => b.visits - a.visits),
    entries: Object.values(approved?.data ?? {})
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50),
  };
}

export async function reviewEntries() {
  const ids = [];
  if (token) {
    let cursor;
    do {
      const page = await list({ prefix: prefix + "entries/", token, cursor });
      ids.push(
        ...page.blobs.map((blob) => path.basename(blob.pathname, ".json")),
      );
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  } else {
    await mkdir(path.join(local, "entries"), { recursive: true });
    ids.push(
      ...(await readdir(path.join(local, "entries"))).map((file) =>
        path.basename(file, ".json"),
      ),
    );
  }
  const approved = (await read("approved.json"))?.data ?? {};
  const entries = [];
  for (const id of ids) {
    const entry = await findEntry(id);
    if (entry) entries.push({ ...entry, approved: Boolean(approved[id]) });
  }
  return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
