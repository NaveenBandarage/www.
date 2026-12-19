import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { buildImages } from "../scripts/build-images.mjs";

test("generates responsive files and refreshes the manifest as sources change", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "site-images-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const gallery = path.join(root, "public/gallery");
  const photo = path.join(gallery, "test photo.jpg");
  await mkdir(gallery, { recursive: true });

  const writePhoto = (background) =>
    sharp({ create: { width: 480, height: 380, channels: 3, background } })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toFile(photo);

  await writePhoto("blue");
  const key = "/gallery/test photo.jpg";
  const first = (await buildImages(root))[key];
  assert.deepEqual(first.widths, [160, 240, 360, 380]);

  const thumbnail = path.join(root, `public/_images/${first.hash}-160.webp`);
  const { width, height, format, exif } = await sharp(thumbnail).metadata();
  assert.deepEqual(
    { width, height, format, exif },
    {
      width: 160,
      height: 202,
      format: "webp",
      exif: undefined,
    },
  );
  assert.deepEqual((await buildImages(root))[key], first);

  await writePhoto("red");
  assert.notEqual((await buildImages(root))[key].hash, first.hash);

  await rm(photo);
  assert.deepEqual(await buildImages(root), {});
  assert.equal(
    await readFile(path.join(root, "lib/generated/image-variants.js"), "utf8"),
    "const variants = {};\nexport default variants;\n",
  );
});

test("reuses a full-size WebP that the photo importer has already optimized", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "site-images-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const gallery = path.join(root, "public/gallery");
  await mkdir(gallery, { recursive: true });
  await sharp({
    create: { width: 480, height: 320, channels: 3, background: "red" },
  })
    .webp()
    .toFile(path.join(gallery, "imported.webp"));

  const imported = (await buildImages(root))["/gallery/imported.webp"];
  assert.equal(imported.originalWidth, 480);
  assert.deepEqual(imported.widths, [160, 240, 360]);
});
