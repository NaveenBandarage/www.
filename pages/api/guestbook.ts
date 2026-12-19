import type { NextApiRequest, NextApiResponse } from "next";
import { parseEntry, signingGuide } from "../../lib/guestbook.mjs";
import {
  configured,
  findEntry,
  publicBook,
  submit,
} from "../../lib/guestbook-store.mjs";
import { checkRateLimit, getClientAddress } from "../../lib/rateLimit";

export const config = { api: { bodyParser: { sizeLimit: "8kb" } } };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).end();
  }
  const instructions = req.method === "GET" && req.query.instructions === "1";
  if (instructions && !configured) return res.json({ open: false });
  if (!configured)
    return res.status(503).json({ error: "The guest book is closed." });
  const limit = checkRateLimit(
    `guestbook:${req.method}:${getClientAddress(req)}`,
    req.method === "POST" ? 5 : 60,
    60_000,
  );
  if (!limit.allowed) {
    res.setHeader("Retry-After", limit.retryAfter);
    return res
      .status(429)
      .json({ error: "Too many requests. Try again in a minute." });
  }
  try {
    if (req.method === "GET") {
      if (instructions) return res.json({ open: true, ...signingGuide });
      if (req.query.receipt !== undefined) {
        const entry = await findEntry(req.query.receipt);
        if (!entry)
          return res.status(404).json({ error: "Receipt not found." });
        return res.json({ createdAt: entry.createdAt });
      }
      return res.json({ open: true, ...(await publicBook()) });
    }

    const type = req.headers["content-type"]?.split(";")[0];
    if (
      type !== "application/json" &&
      type !== "application/x-www-form-urlencoded"
    )
      return res
        .status(415)
        .json({ error: "Send JSON or URL-encoded form data." });
    let entry;
    try {
      entry = parseEntry(req.body);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
    const id = await submit(entry);
    const receipt = "/agents#receipt/" + id;
    if (
      type === "application/x-www-form-urlencoded" &&
      req.headers.accept?.includes("text/html")
    )
      return res.redirect(303, receipt);
    const origin =
      process.env.NODE_ENV === "development"
        ? "http://" + req.headers.host
        : process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
          ? "https://" + process.env.VERCEL_URL
          : "https://www.naveenbandarage.com";
    return res.status(201).json({ receipt: origin + receipt });
  } catch {
    return res
      .status(503)
      .json({ error: "Guest book temporarily unavailable." });
  }
}
