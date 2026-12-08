import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import sharp from "sharp";
// usage: tsx scripts/_explore.ts '[{"chapter":"c09-reversal","frame":200,"cam":{"cx":960,"cy":560,"z":1}}, ...]'
async function main() {
  const jobs = JSON.parse(process.argv[2]);
  fs.mkdirSync("out/explore", { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve("src/thumbs/index.ts"), publicDir: path.resolve("public") });
  const files: string[] = [];
  let i = 0;
  for (const j of jobs) {
    const props = { bare: true, cam: { cx: 960, cy: 560, z: 1 }, ...j };
    const composition = await selectComposition({ serveUrl, id: "ThumbExplore", inputProps: props });
    const file = `out/explore/${i++}.jpg`;
    await renderStill({ composition, serveUrl, output: file, frame: 0, imageFormat: "jpeg", jpegQuality: 80, inputProps: props });
    files.push(file);
    console.log("ok", file, j.chapter, j.frame);
  }
  const W = 640, H = 360;
  const comps = await Promise.all(files.map(async (f, k) => ({ input: await sharp(f).resize(W, H).toBuffer(), left: (k % 3) * W, top: Math.floor(k / 3) * H })));
  await sharp({ create: { width: W * 3, height: H * Math.ceil(files.length / 3), channels: 3, background: "#111" } }).composite(comps).jpeg({ quality: 85 }).toFile("out/explore/sheet.jpg");
}
main().catch((e) => { console.error(e); process.exit(1); });
