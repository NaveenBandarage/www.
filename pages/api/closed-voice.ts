import type { NextApiRequest, NextApiResponse } from "next";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { prepareVoice } from "../../components/Closed/voice";

export const config = {
  api: { bodyParser: { sizeLimit: "5kb" }, responseLimit: "20mb" },
};

let generating = false;

// This personal install is available only on the Mac. No cloud fallback.
function localRequest(req: NextApiRequest) {
  if (process.env.VERCEL || process.platform !== "darwin") return false;
  const address = req.socket.remoteAddress?.replace(/^::ffff:/, "");
  const host = req.headers.host ?? "";
  return (
    (address === "::1" || address === "127.0.0.1") &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) &&
    req.headers.origin === "http://" + host
  );
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  if (
    !localRequest(req) ||
    req.headers["content-type"]?.split(";")[0] !== "application/json"
  )
    return res.status(403).end();
  const home = join(homedir(), ".local/share/closed/caramel-2");
  const python = join(home, ".venv/bin/python");
  if (
    !existsSync(python) ||
    !existsSync(join(home, "weights/model.safetensors"))
  )
    return res.status(503).end();
  let plan: ReturnType<typeof prepareVoice>;
  try {
    plan = prepareVoice(req.body?.text, req.body?.tone, req.body?.gap);
  } catch {
    return res.status(400).end();
  }
  if (generating) return res.status(429).end();
  generating = true;
  try {
    const wav = await new Promise<Buffer>((resolve, reject) => {
      const child = execFile(
        python,
        [join(process.cwd(), "scripts/closed-voice.py")],
        {
          encoding: "buffer",
          maxBuffer: 20 * 1024 * 1024,
          timeout: 180000,
        },
        (error, stdout) => {
          res.off("close", stop);
          if (error || stdout.toString("ascii", 0, 4) !== "RIFF")
            reject(new Error("No recording"));
          else resolve(stdout);
        },
      );
      function stop() {
        child.kill();
      }
      res.once("close", stop);
      // No script text in logs, URLs, command-line arguments or public files.
      child.stdin.on("error", stop);
      child.stdin.end(JSON.stringify(plan));
    });
    if (!res.destroyed) {
      res.setHeader("Content-Type", "audio/wav");
      res.status(200).send(wav);
    }
  } catch {
    if (!res.destroyed) res.status(500).end();
  } finally {
    generating = false;
  }
}
