// Same public records as Seen; never fetch local reader libraries or private queues.
export function addReadingMemory(seed, entries) {
  if (!Array.isArray(entries)) throw new Error("Invalid public reading feed");
  const result = structuredClone(seed);
  result.nodes = result.nodes.filter(
    (node) => !node.id.startsWith("website:reading:"),
  );
  result.edges = result.edges.filter(
    (edge) => !edge.from.startsWith("website:reading:"),
  );
  if (!result.nodes.some((node) => node.id === "website:reading"))
    result.nodes.push({
      id: "website:reading",
      type: "folder",
      title: "reading log/",
      parent: null,
    });
  for (const entry of entries) {
    if (
      !/^reading:[a-f0-9]{64}$/.test(entry.id) ||
      !["article", "manga"].includes(entry.kind) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) ||
      typeof entry.title !== "string" ||
      typeof entry.detail !== "string" ||
      !entry.href?.startsWith("https://")
    )
      throw new Error("Invalid public reading record");
    const key = entry.id.slice("reading:".length);
    const id = `website:reading:${key}`;
    const sourceId = `website:reading:source:${key}`;
    const content = `${entry.title}. ${entry.detail} on ${entry.date}. Source: ${entry.source}.`;
    result.nodes.push(
      {
        id: sourceId,
        title: `${entry.title} — reading source`,
        type: "source",
        parent: "sources",
        content: `https://naveenbandarage.com/movies?year=${entry.year}\n${entry.href}\n\n${content}`,
        kind: "Published website content",
        scope: "Published website",
        evidence: "Public reading log",
      },
      {
        id,
        title: entry.title,
        type: "memory",
        parent: "website:reading",
        content,
        source_ids: [sourceId],
        tags: ["reading", entry.kind],
        kind: "Published website content",
        scope: "Published website",
        evidence: "Public reading log",
      },
    );
    result.edges.push({ from: id, to: sourceId, type: "supported_by" });
  }
  return result;
}
