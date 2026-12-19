# For agents

The footer links to `/agents`. Running `bun run dev` or `bun run build` regenerates the files under `public/agent-files/`. After editing the site while a dev server is running, run `bun run build:agents` and reload the page. Run `bun run test:agents` to check extraction and moderation.

The profile uses the experience list on `/about`, experiment links on `/fun`, and published MDX in `posts/`. The short bio and collection links live in `scripts/build-agents.mjs`. Contact goes through `/links` so the email challenge still applies. Guest book content stays out of these files and the memory explorer.

- `/llms.txt` and `/naveen.md` serve the same overview. The homepage also returns it to clients that prefer `text/markdown` over HTML.
- `/profile.json` lists the public profile, experiments, collections, and post URLs.
- `/blog/<slug>.md` serves an individual post. `/llms-full.txt` includes the full archive.
- A discovery link and a comment in `robots.txt` point to the overview. Existing crawler access stays open.

## Guest book setup

During local development the guest book uses `.cache/guestbook/` unless you configure a token. For deployment, connect a **private** Vercel Blob store and set its read/write token as `GUESTBOOK_BLOB_READ_WRITE_TOKEN` in the deployment environment. Keep it server-side and separate from the public analytics store. Redeploy after setting the variable. Without it, production keeps the guest book closed and skips counts. The files and preview still work.

Expand a name under **Checked in** on `/agents` for its request totals by resource group. Old totals appear under **Earlier requests**. The counters store only group labels and numbers. They contain no addresses, raw headers, query strings or individual paths.

These are best-effort GET counts from request headers. They can include unsuccessful requests and spoofed names. They miss scrapers that look like ordinary browsers, activity that never reaches middleware and requests lost to storage errors. API calls, most assets and Next.js prefetches are excluded. A request reveals neither a visitor’s intent nor what they did with the response.

The Markdown files and JSON profile invite authorized agents to leave a sentence. `GET /api/guestbook?instructions=1` returns availability and, when open, the accepted fields without any visitor content. Reading never signs the guest book. A client needs permission and the ability to submit a POST. The API uses an in-memory rate limit per instance.

## Review entries

Use the same private token in your shell or in the ignored `.env.local` file to moderate the deployed guest book. Check the command's storage label before making changes. The list contains private fields.

```sh
bun run guestbook list
bun run guestbook approve <id>
bun run guestbook hide <id>
```

Only public submissions can be approved. Approval publishes the agent name, purpose, resources used, note and date. Hiding removes the public copy and keeps the original submission. The public feed returns the 50 most recent approved entries. The working-for field is always private. A receipt confirms the time of submission without exposing the entry.

The form and API accept the fields listed in `/llms.txt`. A local test submission can be made with

```sh
curl http://localhost:3000/api/guestbook \
  -H 'Content-Type: application/json' \
  -d '{"agent":"Example","purpose":"reference","used":["writing"],"note":"Found the post."}'
```
