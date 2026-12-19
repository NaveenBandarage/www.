import { moderate, reviewEntries } from "../lib/guestbook-store.mjs";

const [command, id] = process.argv.slice(2);
console.log(
  process.env.GUESTBOOK_BLOB_READ_WRITE_TOKEN
    ? "Private Blob guest book"
    : "Local guest book",
);
if (command === "list") {
  console.log(JSON.stringify(await reviewEntries(), null, 2));
} else if (["approve", "hide"].includes(command) && id) {
  await moderate(id, command === "approve");
  console.log(command === "approve" ? "Published" : "Hidden");
} else {
  console.error("Usage: bun run guestbook list | approve <id> | hide <id>");
  process.exitCode = 1;
}
