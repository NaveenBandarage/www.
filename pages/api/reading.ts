import type { NextApiRequest, NextApiResponse } from "next";
import {
  authorizedReading,
  deleteReading,
  loadReading,
  readingConfigured,
  saveReading,
} from "../../lib/reading-store.mjs";
import { verifyMangaDex } from "../../lib/mangadex.mjs";
import { checkRateLimit, getClientAddress } from "../../lib/rateLimit";

export const config = { api: { bodyParser: { sizeLimit: "8kb" } } };
let cached: { entries: unknown[]; until: number } | undefined;
let pending: Promise<unknown[]> | undefined;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    try {
      if (!cached || cached.until <= Date.now()) {
        pending ??= loadReading().finally(() => {
          pending = undefined;
        });
        cached = { entries: await pending, until: Date.now() + 30_000 };
      }
      return res.status(200).json({ entries: cached.entries });
    } catch {
      return res
        .status(503)
        .json({ error: "Reading feed temporarily unavailable" });
    }
  }
  if (!["POST", "DELETE"].includes(req.method ?? "")) {
    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).end();
  }
  if (!authorizedReading(req.headers.authorization))
    return res.status(401).json({ error: "Invalid sync token" });
  if (!readingConfigured())
    return res.status(503).json({ error: "Reading storage is not configured" });
  const limit = checkRateLimit(`reading:${getClientAddress(req)}`, 60, 60_000);
  if (!limit.allowed) {
    res.setHeader("Retry-After", limit.retryAfter);
    return res.status(429).json({ error: "Try again in a minute" });
  }
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
    return res.status(400).json({ error: "Invalid reading entry" });
  try {
    if (req.method === "DELETE") {
      await deleteReading(req.body.id, req.body.year);
      cached = undefined;
      return res.status(200).json({ ok: true });
    }
    const input =
      req.body.source === "mangadex"
        ? await verifyMangaDex(req.body)
        : req.body;
    const saved = await saveReading(input);
    cached = undefined;
    return res.status(200).json(saved);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not save reading entry";
    if (/Invalid|excluded|require|Only verified|Missing MangaDex/.test(message))
      return res.status(400).json({ error: message });
    return res
      .status(503)
      .json({ error: "Reading sync temporarily unavailable" });
  }
}
