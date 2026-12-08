// Audio-driven timing: lays every narration / dialogue unit of the storyboard onto the REAL narration
// recording.  1) energy envelope → silence runs ("pauses") 2) dynamic programming chooses, for every unit
// boundary, the pause that keeps unit durations proportional to their text length while preferring long pauses
// at sentence ends.  Output: public/cues.json (+ out/alignment-report.txt for human review).
import fs from "node:fs";
import path from "node:path";
import { CHAPTERS } from "../src/story/chapters";
import { unitsOf } from "../src/story/plan";

const wavPath = process.argv[2] ?? "public/narration.wav";

function readWav(file: string) {
  const b = fs.readFileSync(file);
  let p = 12;
  let sr = 24000;
  let ch = 1;
  let bits = 16;
  let data: Buffer | null = null;
  while (p + 8 <= b.length) {
    const id = b.toString("ascii", p, p + 4);
    const size = b.readUInt32LE(p + 4);
    if (id === "fmt ") {
      ch = b.readUInt16LE(p + 10);
      sr = b.readUInt32LE(p + 12);
      bits = b.readUInt16LE(p + 22);
    } else if (id === "data") {
      data = b.subarray(p + 8, Math.min(b.length, p + 8 + size));
      break;
    }
    p += 8 + size + (size % 2);
  }
  if (!data || bits !== 16) throw new Error("unsupported wav");
  const n = Math.floor(data.length / 2 / ch);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = data.readInt16LE(i * 2 * ch) / 32768;
  return { samples: out, sr };
}

const { samples, sr } = readWav(wavPath);
const duration = samples.length / sr;
const hop = Math.round(sr * 0.01);
const env: number[] = [];
for (let i = 0; i + hop * 2 <= samples.length; i += hop) {
  let s = 0;
  for (let k = 0; k < hop * 2; k += 2) s += samples[i + k] * samples[i + k];
  env.push(Math.sqrt(s / hop));
}
const sorted = [...env].sort((a, b) => a - b);
const p97 = sorted[Math.floor(sorted.length * 0.97)];
const thr = Math.max(p97 * 0.08, 0.003);

// pauses = runs of quiet frames ≥ 0.12 s
interface Pause {
  s: number;
  e: number;
  len: number;
}
const pauses: Pause[] = [];
let run = -1;
env.forEach((v, i) => {
  if (v < thr) {
    if (run < 0) run = i;
  } else if (run >= 0) {
    if ((i - run) * 0.01 >= 0.12) pauses.push({ s: run * 0.01, e: i * 0.01, len: (i - run) * 0.01 });
    run = -1;
  }
});
if (run >= 0) pauses.push({ s: run * 0.01, e: env.length * 0.01, len: (env.length - run) * 0.01 });

const speechStart = pauses.length && pauses[0].s < 0.05 ? pauses[0].e : 0;
const lastP = pauses[pauses.length - 1];
const speechEnd = lastP && lastP.e >= duration - 0.05 ? lastP.s : duration;
const inner = pauses.filter((p) => p.s > speechStart + 0.05 && p.e < speechEnd - 0.05);

// "spoken time" axis (all pauses removed)
let cumPause = 0;
const cand = inner.map((p) => {
  const pos = p.s - speechStart - cumPause; // spoken time that has elapsed when this pause starts
  cumPause += p.len;
  return { ...p, pos };
});
const spokenTotal = speechEnd - speechStart - cumPause;

const units = CHAPTERS.flatMap((c) => unitsOf(c.beats));
const weight = (t: string) => Math.max(5, [...t].filter((ch) => !/[\s,।?!“”"'.\-—]/.test(ch)).length);
const w = units.map((u) => weight(u.text));
const totalW = w.reduce((a, b) => a + b, 0);
const rate = spokenTotal / totalW; // spoken seconds per weight unit
const U = units.length;
const C = cand.length;
if (C < U - 1) console.warn(`WARNING: only ${C} pauses for ${U - 1} unit boundaries`);

const strong = units.map((u) => /[।?!]\s*$|[।?!”]$/.test(u.text.trim()));
const INF = 1e18;
// dp[i][j] : unit i ends at pause j (i = 0..U-2)
const dp: Float64Array[] = [];
const bp: Int32Array[] = [];
const cost = (dSpoken: number, expect: number, j: number, i: number) => {
  const r = Math.log(Math.max(0.05, dSpoken) / Math.max(0.05, expect));
  const pauseBonus = Math.min(cand[j].len, 1.4) * (strong[i] ? 1.1 : 0.35);
  return 2.2 * r * r - pauseBonus;
};
for (let i = 0; i < U - 1; i++) {
  dp.push(new Float64Array(C).fill(INF));
  bp.push(new Int32Array(C).fill(-1));
  for (let j = 0; j < C; j++) {
    if (j < i) continue;
    if (i === 0) {
      dp[0][j] = cost(cand[j].pos, w[0] * rate, j, 0);
      continue;
    }
    let best = INF;
    let arg = -1;
    for (let k = i - 1; k < j; k++) {
      const prev = dp[i - 1][k];
      if (prev >= INF) continue;
      const d = cand[j].pos - cand[k].pos;
      const c = prev + cost(d, w[i] * rate, j, i);
      if (c < best) {
        best = c;
        arg = k;
      }
    }
    dp[i][j] = best;
    bp[i][j] = arg;
  }
}
// last unit closes at speechEnd
let bestJ = -1;
let bestC = INF;
for (let j = U - 2; j < C; j++) {
  if (dp[U - 2][j] >= INF) continue;
  const d = spokenTotal - cand[j].pos;
  const c = dp[U - 2][j] + 2.2 * Math.log(Math.max(0.05, d) / (w[U - 1] * rate)) ** 2;
  if (c < bestC) {
    bestC = c;
    bestJ = j;
  }
}
if (bestJ < 0) throw new Error("alignment failed");
const chosen: number[] = new Array(U - 1);
for (let i = U - 2, j = bestJ; i >= 0; i--) {
  chosen[i] = j;
  j = bp[i][j];
}

const out = units.map((u, i) => {
  const start = i === 0 ? speechStart : cand[chosen[i - 1]].e;
  const end = i === U - 1 ? speechEnd : cand[chosen[i]].s;
  return { start: +start.toFixed(3), end: +Math.max(start + 0.2, end).toFixed(3), text: u.text, kind: u.kind, who: u.who };
});

fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("public/cues.json", JSON.stringify({ durationSec: +duration.toFixed(3), units: out.map(({ start, end }) => ({ start, end })) }));

// human-review report: speaking rate per unit must be fairly uniform – outliers are likely mis-alignments
const rates = out.map((o, i) => w[i] / (o.end - o.start));
const med = [...rates].sort((a, b) => a - b)[Math.floor(rates.length / 2)];
const lines = out.map((o, i) => {
  const rr = rates[i] / med;
  const flag = rr < 0.6 || rr > 1.6 ? "  <<< CHECK" : "";
  const t = (x: number) => `${Math.floor(x / 60)}:${(x % 60).toFixed(2).padStart(5, "0")}`;
  return `${String(i).padStart(3)}  ${t(o.start)} → ${t(o.end)}  ${(o.end - o.start).toFixed(2).padStart(5)}s  x${rr.toFixed(2)}  ${o.kind === "say" ? "[" + o.who + "] " : "(narr) "}${o.text.slice(0, 60)}${flag}`;
});
const bad = lines.filter((l) => l.includes("CHECK")).length;
fs.writeFileSync("out/alignment-report.txt", `audio ${duration.toFixed(2)}s | speech ${speechStart.toFixed(2)}–${speechEnd.toFixed(2)} | pauses(≥0.12s) ${pauses.length} | units ${U} | median rate ${(1 / med).toFixed(3)}s/char-unit | suspicious ${bad}\n\n` + lines.join("\n") + "\n");
console.log(`aligned ${U} units on ${C} pauses; suspicious: ${bad}`);
path.basename(wavPath);
