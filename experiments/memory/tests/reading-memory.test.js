import test from "node:test";
import assert from "node:assert/strict";
import { addReadingMemory } from "../src/reading-memory.js";
import { initialWorkspace } from "../src/personal-memory.js";
import { memoryAt, validateMemory } from "../src/memory.js";
const base = {
  agent: { id: "personal", name: "Naveen" },
  nodes: [{ id: "sources", type: "folder", title: "sources/" }],
  edges: [],
};
const event = {
  id: `reading:${"a".repeat(64)}`,
  title: "An article",
  kind: "article",
  date: "2026-11-20",
  year: 2026,
  href: "https://example.com/story",
  source: "Still",
  detail: "Opened in Still",
};

test("live public reading supports additions, updates and removals without erasing visitor corrections", () => {
  const first = validateMemory(addReadingMemory(base, [event]));
  const record = first.nodes.find((node) => node.type === "memory");
  const source = first.nodes.find((node) => node.id === record.source_ids[0]);
  assert.match(source.content, /https:\/\/example.com\/story/);
  assert.match(record.content, /Opened in Still on 2026-11-20/);
  record.pinned = true;
  record.revisions.push({
    at: "2026-11-21T00:00:00Z",
    content: "My correction",
    source_ids: record.source_ids,
    status: "active",
  });
  const next = validateMemory(
    addReadingMemory(first, [{ ...event, title: "Edited article" }]),
  );
  const merged = initialWorkspace(first, next);
  const updated = merged.nodes.find((node) => node.id === record.id);
  assert.equal(updated.pinned, true);
  assert.equal(updated.revisions[0].content, "My correction");
  assert.match(memoryAt(updated).content, /Edited article/);
  const removed = initialWorkspace(
    merged,
    validateMemory(addReadingMemory(base, [])),
  );
  assert.ok(removed.nodes.find((node) => node.id === record.id).archived_at);
  const imported = { ...first, agent: { ...first.agent, imported: true } };
  assert.equal(initialWorkspace(imported, next), imported);
  assert.deepEqual(
    validateMemory(
      addReadingMemory(next, [{ ...event, title: "Edited article" }]),
    ),
    next,
  );
});
