import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
const source = await readFile(
  new URL("../extensions/seen-tracker/background.js", import.meta.url),
  "utf8",
);
function worker(
  fetcher = async () => {
    throw new Error("Unexpected network request");
  },
) {
  const data = {},
    listeners = {};
  const chrome = {
    storage: {
      local: {
        setAccessLevel: (options) => {
          data.access = options.accessLevel;
        },
        get: async (keys) =>
          Object.fromEntries(
            keys.filter((key) => key in data).map((key) => [key, data[key]]),
          ),
        set: async (values) => Object.assign(data, structuredClone(values)),
      },
    },
    alarms: {
      create: () => {},
      onAlarm: {
        addListener: (fn) => {
          listeners.alarm = fn;
        },
      },
    },
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      onMessage: {
        addListener: (fn) => {
          listeners.message = fn;
        },
      },
    },
  };
  vm.runInNewContext(source, {
    chrome,
    URL,
    Intl,
    Date,
    Promise,
    AbortSignal,
    fetch: fetcher,
  });
  return {
    data,
    send: (message, sender = { url: "chrome-extension://test/review.html" }) =>
      new Promise((resolve) => listeners.message(message, sender, resolve)),
  };
}
const sender = {
  url: "https://mangafire.to/read/story.1/en/chapter-2",
  tab: { id: 1 },
  frameId: 0,
};

test("extension keeps credentials private and rejects unsupported origins and explicit candidates", async () => {
  const extension = worker();
  assert.equal(extension.data.access, "TRUSTED_CONTEXTS");
  assert.match(
    (await extension.send({ type: "load" }, sender)).error,
    /denied/,
  );
  assert.match(
    (
      await extension.send(
        { type: "capture" },
        { ...sender, url: "https://evil.example/read/story" },
      )
    ).error,
    /Unsupported/,
  );
  assert.equal(
    (
      await extension.send(
        { type: "capture", title: "Private title", genres: ["Smut"] },
        sender,
      )
    ).excluded,
    true,
  );
  assert.equal(extension.data.queue, undefined);
  assert.match(
    (
      await extension.send({
        type: "configure",
        endpoint: "https://evil.example/api/reading",
        token: "x".repeat(32),
      })
    ).error,
    /website/,
  );
});
test("chapter visits require approval; approved offline posts retain a retry queue and stable date", async () => {
  let fail = true;
  const calls = [];
  const extension = worker(async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body), method: options.method });
    return fail
      ? Response.json({ error: "offline" }, { status: 503 })
      : Response.json({ id: "a".repeat(64) });
  });
  await extension.send({
    type: "configure",
    endpoint: "http://localhost:3001/api/reading",
    token: "x".repeat(32),
  });
  await extension.send(
    { type: "capture", title: "A series", genres: ["Adventure"] },
    sender,
  );
  await extension.send(
    { type: "capture", title: "A series", genres: ["Adventure"] },
    sender,
  );
  assert.equal(extension.data.queue.length, 1);
  assert.equal(calls.length, 0);
  const key = extension.data.queue[0].key;
  await extension.send({
    type: "publish",
    key,
    title: "A series",
    genres: "Adventure",
  });
  assert.equal(calls.length, 1);
  assert.equal(extension.data.queue[0].approved, true);
  assert.equal(extension.data.queue[0].error, "offline");
  fail = false;
  await extension.send({
    type: "publish",
    key,
    title: "A series",
    genres: "Adventure",
  });
  assert.equal(extension.data.queue[0].publishedId, "a".repeat(64));
  assert.equal(calls[0].body.date, calls[1].body.date);
  await extension.send({ type: "unpublish", key });
  assert.equal(calls[2].method, "DELETE");
  assert.equal(extension.data.queue[0].approved, false);
});

test("capture adapter waits for visible time, extracts review metadata and resets after client navigation", async () => {
  const script = await readFile(
    new URL("../extensions/seen-tracker/capture.js", import.meta.url),
    "utf8",
  );
  let tick;
  const messages = [];
  const location = {
    href: "https://mangafire.to/read/story.1/en/chapter-2",
    pathname: "/read/story.1/en/chapter-2",
    hostname: "mangafire.to",
  };
  const document = {
    hidden: true,
    querySelector: () => ({ textContent: "A series" }),
    querySelectorAll: () => [{ textContent: "Adventure" }],
  };
  vm.runInNewContext(script, {
    location,
    document,
    setInterval: (fn) => {
      tick = fn;
    },
    chrome: {
      runtime: {
        sendMessage: async (message) => {
          messages.push(message);
          return { ok: true };
        },
      },
    },
  });
  for (let index = 0; index < 20; index++) tick();
  assert.equal(
    messages.length,
    0,
    "hidden tabs do not count as reading activity",
  );
  document.hidden = false;
  for (let index = 0; index < 14; index++) tick();
  assert.equal(messages.length, 0);
  tick();
  await Promise.resolve();
  assert.equal(messages.length, 1);
  assert.equal(messages[0].title, "A series");
  assert.deepEqual(Array.from(messages[0].genres), ["Adventure"]);
  for (let index = 0; index < 20; index++) tick();
  assert.equal(messages.length, 1, "same visit sends one candidate");
  location.href = "https://mangafire.to/read/story.1/en/chapter-3";
  location.pathname = "/read/story.1/en/chapter-3";
  for (let index = 0; index < 15; index++) tick();
  await Promise.resolve();
  assert.equal(
    messages.length,
    2,
    "SPA chapter navigation starts a fresh candidate",
  );
});
