import { createHash, randomUUID } from "node:crypto";
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const raster = /\.(avif|jpe?g|png|webp)$/i;
const photoWidths = [160, 240, 360, 540, 800, 1200];
const imageWidths = new Map([
  ["gallery", photoWidths],
  ["blog", [360, 540, 800, 1200, 1600]],
  ["outfits", photoWidths],
  ["books", [96, 160, 240, 360]],
  ["uses", [96, 160, 240, 360, 540, 800]],
]);
const smallWidths = [96, 160, 240, 360];
const webpOptions = { quality: 76 };

async function listImages(directory, recursive = false) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    (error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    },
  );
  const images = [];
  for (const entry of entries) {
    const file = path.join(directory, entry.name);
    if (entry.isFile() && raster.test(entry.name)) images.push(file);
    if (recursive && entry.isDirectory()) {
      images.push(...(await listImages(file, true)));
    }
  }
  return images;
}

async function writeAtomically(file, bytes) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, bytes);
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function buildImages(root = process.cwd()) {
  const publicDirectory = path.join(root, "public");
  const output = path.join(publicDirectory, "_images");
  const manifest = path.join(root, "lib/generated/image-variants.js");
  await mkdir(output, { recursive: true });
  await mkdir(path.dirname(manifest), { recursive: true });

  const existing = new Set(await readdir(output));
  const files = await listImages(publicDirectory);
  for (const directory of imageWidths.keys()) {
    files.push(
      ...(await listImages(path.join(publicDirectory, directory), true)),
    );
  }

  const variants = {};
  for (const file of files.sort()) {
    const relative = path
      .relative(publicDirectory, file)
      .split(path.sep)
      .join("/");
    const directory = relative.split("/")[0];
    const limits = imageWidths.get(directory) ?? smallWidths;
    const source = await readFile(file);
    const image = sharp(source);
    const metadata = await image.metadata();
    if (metadata.pages > 1) continue;

    const originalWidth =
      limits === photoWidths &&
      metadata.format === "webp" &&
      (metadata.orientation ?? 1) === 1 &&
      Math.max(metadata.width, metadata.height) <= 2400
        ? metadata.width
        : undefined;
    const maximumWidth = Math.min(metadata.autoOrient.width, limits.at(-1));
    const widths = [...limits.filter((width) => width < maximumWidth)];
    if (originalWidth !== maximumWidth) widths.push(maximumWidth);
    const hash = createHash("sha256")
      .update(JSON.stringify([sharp.versions, webpOptions]))
      .update(source)
      .digest("hex")
      .slice(0, 20);

    for (const width of widths) {
      const filename = `${hash}-${width}.webp`;
      if (existing.has(filename)) continue;
      const bytes = await image
        .clone()
        .autoOrient()
        .resize({ width, withoutEnlargement: true })
        .webp(webpOptions)
        .toBuffer();
      await writeAtomically(path.join(output, filename), bytes);
      existing.add(filename);
    }
    variants[`/${relative}`] = { hash, widths, originalWidth };
  }

  const manifestSource = `const variants = ${JSON.stringify(variants, null, 2)};\nexport default variants;\n`;
  const previous = await readFile(manifest, "utf8").catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (previous !== manifestSource) await writeAtomically(manifest, manifestSource);
  return variants;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const variants = await buildImages();
  console.log(
    `Prepared responsive images for ${Object.keys(variants).length} sources.`,
  );
}
