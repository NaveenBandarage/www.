import test from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { MockAgent, getGlobalDispatcher, setGlobalDispatcher } from "undici";
import {
  agentName,
  requestGroup,
  wantsMarkdown,
} from "../lib/agent-request.mjs";
import { invitation, parseEntry, signingGuide } from "../lib/guestbook.mjs";
import { articleMarkdown, buildAgents } from "../scripts/build-agents.mjs";
import { addSiteContent } from "../scripts/memory-site.mjs";

async function temporarySite(t) {
  const root = await mkdtemp(path.join(tmpdir(), "agents-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

test("only explicit Markdown requests override the HTML homepage", () => {
  assert.equal(wantsMarkdown("text/markdown; charset=utf-8"), true);
  assert.equal(wantsMarkdown("text/markdown, text/html;q=0.5"), true);
  for (const accept of [
    "*/*",
    "text/html,text/markdown;q=.5",
    "text/markdown;q=0",
    "text/html, */*",
  ])
    assert.equal(wantsMarkdown(accept), false);
  assert.equal(
    agentName("Mozilla/5.0 (compatible; ChatGPT-User/1.0)"),
    "ChatGPT",
  );
  assert.equal(agentName("Mozilla/5.0"), undefined);
  assert.equal(agentName("ExampleCrawler/1.0"), "Other crawlers");
});

test("requests are grouped without persisting paths or query strings", () => {
  assert.equal(requestGroup("/"), "Homepage");
  assert.equal(requestGroup("/", true), "Overview");
  assert.equal(requestGroup("/agent-files/llms.txt"), "Overview");
  assert.equal(requestGroup("/naveen.md"), "Overview");
  assert.equal(requestGroup("/llms-full.txt"), "Full archive");
  assert.equal(requestGroup("/profile.json"), "Profile JSON");
  assert.equal(requestGroup("/blog/change"), "Blog pages");
  assert.equal(requestGroup("/blog/change.md"), "Markdown posts");
  assert.equal(requestGroup("/sitemap-0.xml"), "Robots and sitemaps");
  assert.equal(requestGroup("/some/private/path?email=123"), "Other pages");
});

test("the signing guide describes accepted fields and excludes visitor content", () => {
  assert.equal(signingGuide.method, "POST");
  assert.equal(signingGuide.endpoint, "/api/guestbook");
  assert.equal(signingGuide.entries, undefined);
  assert.match(signingGuide.invitation, /permission/);
  for (const purpose of signingGuide.required.purpose)
    assert.equal(
      parseEntry({ agent: "Example", purpose, note: "Useful writing." })
        .purpose,
      purpose,
    );
});

test("Markdown preserves public links and image captions and excludes MDX expressions and props", () => {
  const md = articleMarkdown(
    `[Read](/about)

<BlogImage src="/photo.jpg" alt="My photo" caption="Caption" secret="omitted" />

<BlogXPost id="123" author="friend" />

{hiddenValue}`,
    "https://example.com/blog/test",
  );
  assert.match(md, /https:\/\/example.com\/about/);
  assert.match(md, /!\[My photo\]\(https:\/\/example.com\/photo.jpg\)/);
  assert.match(md, /Caption/);
  assert.match(md, /https:\/\/x.com\/friend\/status\/123/);
  assert.doesNotMatch(md, /omitted|hiddenValue|BlogImage/);
});

test("agent files and memory follow additions, changes and removals from public sources", async (t) => {
  const root = await temporarySite(t);
  const write = (file, text) => writeFile(path.join(root, file), text);
  const read = (file) =>
    readFile(path.join(root, "public/agent-files", file), "utf8");
  for (const dir of ["data", "pages", "drafts", "posts"])
    await mkdir(path.join(root, dir));
  await write(
    "pages/about.tsx",
    `export default function About(){return <dl><dt>2025 <Badge>Present</Badge></dt><dd><div>Engineer</div><div>Xero</div><div>NYC</div></dd></dl>}`,
  );
  const fun = (name) =>
    write(
      "pages/fun.tsx",
      `export default function Fun(){return <div><Link href="/test">{'${name}'} ↗</Link><p>Caption</p></div>}`,
    );
  await fun("One");
  await write(
    "pages/agents.tsx",
    "export default function Agents(){return <main>Public files<GuestBook/></main>}",
  );
  await write("drafts/private.mdx", "secret draft");
  const post = (title) =>
    write(
      "posts/test.mdx",
      `---\ntitle: "${title}"\ndate: "2026-12-12"\ndescription: "Summary"\n---\n\nPublic content`,
    );
  await post("First");
  await buildAgents(root);
  assert.match(await read("llms.txt"), /First/);
  assert.match(await read("blog/test.md"), /Public content/);
  for (const file of [
    "llms.txt",
    "llms-full.txt",
    "blog/test.md",
    "profile.json",
  ]) {
    const text = await read(file);
    assert.ok(text.includes(invitation));
    assert.ok(text.includes("/api/guestbook?instructions=1"));
    assert.equal(text.split(invitation).length, 2);
  }
  assert.doesNotMatch(await read("llms-full.txt"), /secret draft/);
  const memory = async () =>
    (await addSiteContent({ nodes: [], edges: [] }, root)).nodes;
  const initial = await memory();
  const source = initial.find(
    (node) => node.title === "agents — website" && node.type === "source",
  );
  assert.match(source.content, /\/agents\n\nPublic files/);
  const experiment = initial.find(
    (node) => node.title === "One" && node.type === "memory",
  );
  await fun("Two");
  await post("Updated");
  await buildAgents(root);
  const profile = JSON.parse(await read("profile.json"));
  assert.equal(profile.projects[0].title, "Two");
  assert.equal(profile.projects[0].description, "Caption");
  assert.equal(profile.writing[0].title, "Updated");
  assert.equal(
    (await memory()).find((n) => n.id === experiment.id).title,
    "Two",
  );
  await rm(path.join(root, "posts/test.mdx"));
  await rm(path.join(root, "pages/agents.tsx"));
  await buildAgents(root);
  assert.doesNotMatch(await read("llms-full.txt"), /Public content/);
  await assert.rejects(read("blog/test.md"), { code: "ENOENT" });
  assert.equal(
    (await memory()).some((n) => n.id === source.id),
    false,
  );
});

test("guest book validates form and JSON input", () => {
  const entry = { agent: " Test ", purpose: "other", used: "overview" };
  assert.deepEqual(parseEntry(entry).used, ["overview"]);
  for (const overrides of [
    { agent: " " },
    { note: "a".repeat(601) },
    { purpose: "constructor" },
    { used: ["nothing", "images"] },
    { visibility: "all" },
    { on_behalf_of: 123 },
  ])
    assert.throws(() => parseEntry({ ...entry, ...overrides }));
});

test("guest book reads request uncompressed blobs for strong ETags", async (t) => {
  const original = getGlobalDispatcher();
  const mock = new MockAgent();
  mock.disableNetConnect();
  setGlobalDispatcher(mock);
  t.after(async () => {
    setGlobalDispatcher(original);
    await mock.close();
  });
  const env = process.env;
  let store;
  try {
    process.env = {
      GUESTBOOK_BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test_fake",
    };
    store = await import("../lib/guestbook-store.mjs?blob");
  } finally {
    process.env = env;
  }
  const blobs = mock.get("https://test.private.blob.vercel-storage.com");
  for (const name of ["counts", "approved"]) {
    blobs
      .intercept({
        path: `/guestbook/v1/${name}.json?cache=0`,
        headers: { "accept-encoding": "identity" },
      })
      .reply(200, {}, { headers: { etag: '"original"' } });
  }
  assert.deepEqual(await store.publicBook(), { checkIns: [], entries: [] });
  mock.assertNoPendingInterceptors();
});

test("private entries and identifying fields never appear in the public guest book", async (t) => {
  const root = await temporarySite(t);
  const cwd = process.cwd();
  const env = process.env;
  // Load the local implementation in an isolated directory, even on a configured host.
  process.chdir(root);
  process.env = { NODE_ENV: "test" };
  let store;
  try {
    store = await import("../lib/guestbook-store.mjs?test");
  } finally {
    process.env = env;
    process.chdir(cwd);
  }
  const entry = parseEntry({
    agent: "Agent",
    purpose: "reference",
    on_behalf_of: "Confidential",
    note: "Hello",
  });
  const id = await store.submit(entry);
  const privateId = await store.submit({
    ...entry,
    visibility: "private",
    note: "Private",
  });
  assert.equal((await store.findEntry(id)).note, "Hello");
  // A receipt is only ever a UUID, so no other guest book file can be read.
  for (const receipt of [
    "../counts",
    ["../counts"],
    "/etc/passwd",
    id + "/../../../counts.json",
  ])
    assert.equal(await store.findEntry(receipt), null);
  await assert.rejects(store.moderate(privateId, true), /private/);
  assert.deepEqual((await store.publicBook()).entries, []);
  await store.moderate(id, true);
  await writeFile(
    path.join(root, ".cache/guestbook/counts.json"),
    JSON.stringify({ Claude: 2 }),
  );
  await Promise.all(
    Array.from({ length: 6 }, () =>
      store.countVisit("Claude", "/blog/example.md"),
    ),
  );
  await store.countVisit("Claude", "/", true);
  await store.countVisit("Claude", "/private/Confidential");
  const book = await store.publicBook();
  assert.deepEqual(book.checkIns, [
    {
      agent: "Claude",
      visits: 10,
      groups: {
        "Earlier requests": 2,
        "Markdown posts": 6,
        Overview: 1,
        "Other pages": 1,
      },
    },
  ]);
  assert.equal(book.entries.length, 1);
  assert.equal(book.entries[0].note, "Hello");
  assert.doesNotMatch(
    JSON.stringify(book),
    /Confidential|Private|on_behalf_of/,
  );
  await store.moderate(id, false);
  assert.deepEqual((await store.publicBook()).entries, []);
});
