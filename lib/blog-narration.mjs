import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMdx from "remark-mdx";

const parser = unified().use(remarkParse).use(remarkMdx);
const textBlocks = new Set(["heading", "paragraph"]);

function imageDescription(node) {
  for (const name of ["caption", "alt"]) {
    const value = node.attributes.find((attribute) => attribute.name === name)?.value;
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function inlineText(node) {
  if (node.type === "text" || node.type === "inlineCode") return node.value;
  if (node.type === "break") return " ";
  if (node.type === "image") return node.alt ?? "";
  if (node.name === "BlogImage") return imageDescription(node);
  if (node.name === "BlogXPost") return "";
  return node.children?.map(inlineText).join("") ?? "";
}

function spokenBlocks(node) {
  if (textBlocks.has(node.type)) return [inlineText(node)];
  if (node.name === "BlogImage") return [imageDescription(node)];
  if (node.name === "BlogXPost" || node.name === "figure") return [];
  return node.children?.flatMap(spokenBlocks) ?? [];
}

export function getNarrationText(title, content) {
  return [title, ...spokenBlocks(parser.parse(content))]
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((block) => (/[.!?…][”’"')]*$/u.test(block) ? block : `${block}.`))
    .join("\n");
}

export function narrationTextHash(text) {
  return createHash("sha256").update(text).digest("hex");
}

export function narrationDirectory(slug) {
  return path.join(process.cwd(), "public", "blog", slug);
}

export async function readNarration(slug) {
  const directory = narrationDirectory(slug);
  try {
    const manifest = JSON.parse(await readFile(path.join(directory, "narration.json"), "utf8"));
    if (!/^narration-[a-f0-9]{16}\.mp3$/.test(manifest?.file)) return null;
    const file = await stat(path.join(directory, manifest.file));
    if (!file.isFile() || file.size === 0) return null;
    const timings = manifest.file.replace(/\.mp3$/, ".json");
    if (manifest.timings === timings) {
      const timingFile = await stat(path.join(directory, timings)).catch((error) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      if (timingFile?.isFile() && timingFile.size > 0) return manifest;
    }
    return { file: manifest.file, textHash: manifest.textHash };
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return null;
    throw error;
  }
}
