// Node-side environment for the engine: real Bangla font metrics for speech-bubble layout.
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { setMeasurer } from "../src/engine/bubbles";
import { compile } from "../src/engine/compile";
import type { Timeline } from "../src/engine/timeline";
import { ChapterPlan, SEED, buildPlan } from "../src/story/plan";

GlobalFonts.registerFromPath("scripts/fonts/HindSiliguri-600.ttf", "Hind Siliguri");
GlobalFonts.registerFromPath("scripts/fonts/HindSiliguri-700.ttf", "Hind Siliguri");
const ctx = createCanvas(16, 16).getContext("2d");
setMeasurer((text, px, weight) => {
  ctx.font = `${weight} ${px}px "Hind Siliguri"`;
  return ctx.measureText(text).width;
});

export function compileChapter(c: ChapterPlan): Timeline {
  const tl = compile(c.story.key, SEED, { audio: { cues: c.cues, durationFrames: c.dur } });
  return tl.duration !== c.dur ? { ...tl, duration: c.dur } : tl;
}

export { buildPlan };
