// Director's review frames: renders real frames (headless Chrome, exactly what the final render shows) for every chapter
// and builds contact sheets so the whole film can be audited quickly.   Output: out/stills/*.jpg + out/sheets/sheet-N.jpg
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import sharp from "sharp";
import { buildPlan } from "../src/story/plan";

async function main() {
const { chapters } = buildPlan();
const only = process.argv[2] ? process.argv[2].split(",").map(Number) : null; // optional: chapter numbers (1-based)
fs.mkdirSync("out/stills", { recursive: true });
fs.mkdirSync("out/sheets", { recursive: true });

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "SalmaQuestion" });

const shots: { f: number; label: string; file: string }[] = [];
for (const c of chapters) {
  if (only && !only.includes(c.index + 1)) continue;
  const n = c.cues.length;
  const fs3 = new Set<number>([c.cues[0].start + 36, Math.round(c.dur * 0.5), c.cues[n - 1].start + Math.round((c.cues[n - 1].end - c.cues[n - 1].start) * 0.5)]);
  [...fs3]
    .map((x) => Math.max(8, Math.min(c.dur - 8, x)))
    .sort((a, b) => a - b)
    .forEach((lf, k) => {
      const f = c.start + lf;
      shots.push({ f, label: `${String(c.index + 1).padStart(2, "0")}.${k + 1} ${c.story.key} f${f}`, file: `out/stills/${String(c.index + 1).padStart(2, "0")}-${k + 1}.jpg` });
    });
}
for (const s of shots) {
  await renderStill({ composition, serveUrl, output: s.file, frame: s.f, imageFormat: "jpeg", jpegQuality: 88 });
  process.stdout.write(`still ${s.label}\n`);
}

// contact sheets – 3 × 4 per sheet
const W = 640;
const Hh = 360;
for (let p = 0; p * 12 < shots.length; p++) {
  const part = shots.slice(p * 12, p * 12 + 12);
  const comps = await Promise.all(
    part.map(async (s, i) => {
      const img = await sharp(s.file).resize(W, Hh).jpeg({ quality: 80 }).toBuffer();
      const label = Buffer.from(`<svg width="${W}" height="30" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#000" opacity="0.65"/><text x="8" y="21" font-size="18" font-family="monospace" fill="#fff">${s.label}</text></svg>`);
      const withLabel = await sharp(img).composite([{ input: label, top: 0, left: 0 }]).toBuffer();
      return { input: withLabel, left: (i % 3) * W, top: Math.floor(i / 3) * Hh };
    })
  );
  await sharp({ create: { width: W * 3, height: Hh * Math.ceil(part.length / 3), channels: 3, background: "#111" } })
    .composite(comps)
    .jpeg({ quality: 82 })
    .toFile(`out/sheets/sheet-${p + 1}.jpg`);
}
console.log(`done: ${shots.length} stills`);

}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
