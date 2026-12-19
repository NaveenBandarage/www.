# Seen and reading sync

The Seen page is `/movies`. It opens on the current Monday–Sunday week in New York. Use the arrows to move a week at a time and Today to return. Tap the month or the cover stack to browse the archive, choose a year and month, or jump to a dated entry’s week. Links such as `/movies?year=2027` and `/movies?date=2026-12-08` work directly. Open an entry for details. Escape closes the dialog and returns focus. Seen uses white paper by default and remembers its own dark mode setting under About.

Films come from `data/movies.ts`; only `watchedDate` places a film in a day. A ticket purchase never supplies a viewing date. Finished books come from `data/books.ts`; add an actual `readDate: "YYYY-MM-DD"` to place one in a day. Year-only items appear under “Exact dates unknown” in the archive. Choose “Year unknown” for items without a year. No example reading history is published.

## Server setup

1. Create a **private Vercel Blob store**, separate from the existing public analytics store. Connect its read/write token as `SEEN_BLOB_READ_WRITE_TOKEN` in Vercel and, to test sync locally, in this project's ignored `.env.local`.
2. Generate a random token of at least 32 characters (`openssl rand -hex 32`). Set it as `SEEN_SYNC_TOKEN` on the server. Use the same token in Still and the extension. Never use a `NEXT_PUBLIC_` variable for either secret.
3. Restart local Next after adding environment variables; redeploy for production. The public `GET /api/reading` serves only published metadata. Authenticated `POST` and `DELETE` use `Authorization: Bearer <token>`.

Entries are independently stored under deterministic IDs, so repeated posts overwrite the same event and concurrent chapter posts do not overwrite each other. The public endpoint caches reads in-process for 30 seconds; Seen refreshes each minute and on window focus. Network failures retain the previous reading view and show a status. Writes require a token and are rate limited. The in-process rate limit is a backstop, not a distributed quota.

Public metadata is restricted to title, source, actual activity day, chapter label, and a link. Query strings, fragments, bodies, highlights, newsletter content and credentials are never served. A link's path still needs to be suitable for public sharing; approve public sources only.

## Still (`../aesthetic-rss`)

The integration lives in that project's `src/seen-sync.js`. It runs in Electron's main process, with no token exposed to publisher pages. Newly marked reads receive a `readAt` timestamp in `src/library.js`, retained through feed refreshes. Existing undated reads are not backfilled from publication dates. Still marks articles read when opened, so Seen correctly labels this **Opened in Still**, rather than claiming completion.

After restarting Still with these changes, create `~/Library/Application Support/still-rss/seen-sync.json` locally:

```json
{
  "enabled": true,
  "endpoint": "https://naveenbandarage.com/api/reading",
  "token": "YOUR_PRIVATE_SYNC_TOKEN",
  "approvedFeedUrls": ["https://example.com/public-feed.xml"]
}
```

Use the exact public feed URLs from Still's subscriptions. Nothing syncs until explicitly enabled with approved feeds. Newsletter and administrative messages are excluded even if a feed is approved. This setup file stays in your app data directory; don't commit it. For local testing use `http://localhost:3001/api/reading` (adjust to your dev port).

Still sends future dated reads immediately, retries every minute while running, and keeps successful acknowledgements in `seen-published.json` to survive restarts. Marking an article unread, removing its feed from `approvedFeedUrls`, or removing it from the library retracts its public entry on the next sync. Leave sync enabled while retracting entries; disabling sync or quitting Still stops all network work, including removals. Deleting acknowledgements loses the IDs needed to retract old entries. Feed/title edits update the same dated event.

## MangaDex / MangaFire extension

Open Chrome or Edge's extensions page, enable Developer mode, choose **Load unpacked**, and select `extensions/seen-tracker` in this repository. Open its popup or options page, enter your website's `/api/reading` endpoint and private token, and save.

Chapter pages become private review candidates after 30 seconds in a visible tab, including MangaDex client navigation. This is a visit signal, not proof of reading. Use **Mark read & publish** only after reading. **Keep private** discards a candidate locally. **Unpublish** retracts a published entry. Approved failed posts retry every five minutes; private candidates never retry as published items. The queue is capped at 500 and does not evict pending reviews or unpublish IDs.

- **MangaDex:** the extension looks up chapter/series metadata. The server independently fetches the same metadata and accepts only `safe` / `suggestive`, rejecting erotica, pornography and explicit genres. Unclassified or unavailable metadata stays unpublished.
- **MangaFire:** page markup is an adapter, not an authoritative rating API. Inspect the series page and confirm the title and comma-separated genres in the review queue before publishing. Missing genres and explicit genre labels are rejected. This manual check reduces accidental publication; it cannot guarantee that site tags classify every title correctly. Do not publish uncertain titles. The adapter has fixture coverage but still needs a live reading-session check against the current site markup.

The extension reads only supported chapter pages, never browser history, cookies or unrelated sites. Tokens and the queue use extension storage restricted to trusted extension contexts. Network requests originate in the extension worker with explicit host permissions; tokens are never passed into reader pages. It has no external libraries or remotely hosted code. The unpacked extension is a local artifact; it has not been submitted to an extension store.

## Memory and verification

`build:memory` consumes the same public reading store as Seen. `/memory` also refreshes public readings from `/api/reading` on each visit; it keeps the baked records if that refresh fails. Stable IDs preserve visitors' pins, archives, revisions and imported workspaces. Unpublished records leave the default public tree; an existing visitor's browser may retain an archived historical record, as with other removed site content. Revocation cannot erase copies visitors already saved.

Run `bun run test:seen`, `bun run build:memory`, `bun run test:memory`, and `bun run typecheck`. In `../aesthetic-rss`, run `npm test` and `npm run check`. Live sync requires the two server secrets, the local Still config and a loaded extension. Tests use isolated fixtures and never publish your private reading library.

References: [Chrome extension network requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests), [Chrome storage](https://developer.chrome.com/docs/extensions/reference/api/storage), [MangaDex API](https://api.mangadex.org/docs/), [Vercel Blob SDK](https://vercel.com/docs/vercel-blob/using-blob-sdk).
