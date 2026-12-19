import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import {
  getNarrationText, narrationDirectory, narrationTextHash, readNarration,
} from "../lib/blog-narration.mjs";

const model = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit";
const revision = "e7dd0585652209fa0d7783659aad4e8a324de11c";
const runner = "scripts/synthesize-blog-narration.py";

function runPython(script, input) {
  return new Promise((resolve, reject) => {
    const child = spawn("uv", ["run", script], { stdio: ["pipe", "inherit", "inherit"] });
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`Narration failed (${signal ?? code}).`));
    });
    child.stdin.on("error", reject);
    child.stdin.end(JSON.stringify(input));
  });
}

async function main() {
  const args = process.argv.slice(2);
  const staged = args[0] === "--staged";
  const [referenceArg, ...slugs] = staged ? args.slice(1) : args;
  const stagedFiles = staged ? execFileSync("git", ["diff", "--cached", "--name-only",
    "--diff-filter=AMR", "-z", "--", "posts/"], { encoding: "utf8" })
    .split("\0").filter((file) => /^posts\/[^/]+\.mdx$/.test(file)) : [];
  if (staged && !stagedFiles.length) return;
  if (!referenceArg) throw new Error("Usage: bun run blog:audio /path/to/reference.wav [post-slug ...]");
  const reference = path.resolve(referenceArg);
  const transcript = reference.replace(/\.[^.\/]+$/, "") + ".txt";
  const [sample, words, settings] = await Promise.all([
    readFile(reference), readFile(transcript, "utf8"), readFile(runner),
  ]);
  if (!sample.length || !words.trim()) throw new Error("Supply a voice recording and its transcript.");
  const voiceHash = createHash("sha256")
    .update(JSON.stringify([model, revision, words.trim()]))
    .update(settings).update(sample).digest("hex");

  const allSlugs = staged ? stagedFiles.map((file) => path.basename(file, ".mdx"))
    : (await readdir("posts")).filter((file) => file.endsWith(".mdx"))
      .map((file) => file.slice(0, -4));
  for (const slug of slugs) {
    if (!allSlugs.includes(slug)) throw new Error(`Unknown published post: ${slug}`);
  }
  const posts = [];
  for (const slug of new Set(slugs.length ? slugs : allSlugs)) {
    const postPath = `posts/${slug}.mdx`;
    const source = staged ? execFileSync("git", ["show", `:${postPath}`], { encoding: "utf8" })
      : await readFile(postPath, "utf8");
    const { data, content } = matter(source);
    const text = getNarrationText(data.title || slug, content);
    const textHash = narrationTextHash(text);
    const version = narrationTextHash(`${voiceHash}:${textHash}`).slice(0, 16);
    const file = `narration-${version}.mp3`;
    const current = await readNarration(slug);
    const reuse = current?.file === file && current.textHash === textHash;
    posts.push({ slug, text, file, textHash, reuse, ready: reuse && current.timings,
      timings: file.replace(/\.mp3$/, ".json") });
  }
  const changed = posts.filter((post) => !post.ready);
  if (!changed.length) {
    console.log("Blog audio is up to date.");
  } else {
    await generate(changed, { model, revision, reference, transcript });
  }
  if (staged) {
    const assets = posts.flatMap(({ slug, file, timings }) =>
      [file, timings, "narration.json"].map((asset) => `public/blog/${slug}/${asset}`));
    execFileSync("git", ["add", "--", ...assets], { stdio: "inherit" });
  }
}

async function generate(changed, voice) {
  await mkdir(".cache", { recursive: true });
  const staging = await mkdtemp(path.resolve(".cache", "blog-narration-"));
  try {
    const posts = changed.map((post, index) => ({ ...post,
      output: path.join(staging, `${index}.mp3`),
      timingOutput: path.join(staging, `${index}-words.json`),
    }));
    const speech = posts.filter((post) => !post.reuse);
    if (speech.length) await runPython(runner, { ...voice, posts: speech });
    await runPython("scripts/align-blog-narration.py", posts.map((post) => ({
      slug: post.slug, text: post.text, output: post.timingOutput,
      audio: post.reuse ? path.join(narrationDirectory(post.slug), post.file) : post.output,
    })));
    for (const [index, post] of posts.entries()) {
      const directory = narrationDirectory(post.slug);
      await mkdir(directory, { recursive: true });
      const manifest = path.join(staging, `${index}.json`);
      await writeFile(manifest, JSON.stringify({ file: post.file, textHash: post.textHash,
        timings: post.timings }) + "\n");
      if (!post.reuse) await rename(post.output, path.join(directory, post.file));
      await rename(post.timingOutput, path.join(directory, post.timings));
      await rename(manifest, path.join(directory, "narration.json"));
      console.log(`Ready: /blog/${post.slug}`);
    }
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

await main();
