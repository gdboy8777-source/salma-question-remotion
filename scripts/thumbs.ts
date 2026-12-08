// Renders the five channel-style thumbnails (1920×1080 PNG + 1280×720 JPG for YouTube) → thumbnails/
// Run:  npm run thumbs
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import sharp from "sharp";
import { THUMBS } from "../src/thumbs/defs";

async function main() {
  fs.mkdirSync("thumbnails/1920x1080-png", { recursive: true });
  fs.mkdirSync("thumbnails/1280x720-jpg", { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve("src/thumbs/index.ts"), publicDir: path.resolve("public") });
  for (const t of THUMBS) {
    const composition = await selectComposition({ serveUrl, id: t.id });
    const png = `thumbnails/1920x1080-png/${t.file}.png`;
    await renderStill({ composition, serveUrl, output: png, frame: 0, imageFormat: "png" });
    await sharp(png).resize(1280, 720).jpeg({ quality: 92, mozjpeg: true }).toFile(`thumbnails/1280x720-jpg/${t.file}.jpg`);
    console.log("rendered", t.file);
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
