import type { AudioCues } from "./timeline";
import type { Timeline } from "./timeline";
import { FPS } from "./consts";

// ═════════════════════════════════════════════════════════════════════════
//  Audio-driven timing (blueprint §2-G).
//  The supplied audio is the MASTER timeline: its real duration and its detected speech/pause
//  structure decide when every line starts and ends – never an estimate from text length.
// ═════════════════════════════════════════════════════════════════════════

export interface Segment {
  s: number; // seconds
  e: number;
}

/** energy-based speech segmentation (works on any mono PCM) */
export function segmentSpeech(samples: Float32Array, sampleRate: number, opts: { minPause?: number; minSpeech?: number; threshold?: number } = {}): { segments: Segment[]; duration: number } {
  const hop = Math.round(sampleRate * 0.01);
  const win = hop * 2;
  const env: number[] = [];
  for (let i = 0; i + win <= samples.length; i += hop) {
    let sum = 0;
    for (let k = 0; k < win; k++) sum += samples[i + k] * samples[i + k];
    env.push(Math.sqrt(sum / win));
  }
  const sorted = [...env].sort((a, b) => a - b);
  const peak = sorted[Math.floor(sorted.length * 0.97)] || 1e-6;
  const thr = opts.threshold ?? Math.max(peak * 0.12, 0.004);
  const minPause = (opts.minPause ?? 0.28) / 0.01;
  const minSpeech = (opts.minSpeech ?? 0.12) / 0.01;
  const raw: [number, number][] = [];
  let start = -1;
  let quiet = 0;
  env.forEach((v, i) => {
    if (v >= thr) {
      if (start < 0) start = i;
      quiet = 0;
    } else if (start >= 0) {
      quiet++;
      if (quiet >= minPause) {
        raw.push([start, i - quiet]);
        start = -1;
        quiet = 0;
      }
    }
  });
  if (start >= 0) raw.push([start, env.length - 1 - quiet]);
  const segments = raw.filter(([a, b]) => b - a >= minSpeech).map(([a, b]) => ({ s: a * 0.01, e: (b + 1) * 0.01 }));
  return { segments, duration: samples.length / sampleRate };
}

/**
 * Map script items (narration + dialogue, in order) onto detected segments.
 * Equal counts → one-to-one. Otherwise the items are laid on the "spoken time" axis in proportion to their
 * text weight, so pauses between detected segments are preserved and total duration still matches the audio.
 */
export function alignCues(segments: Segment[], weights: number[], duration: number): AudioCues["cues"] {
  const sec = (v: number) => Math.round(v * FPS);
  if (!segments.length) return [];
  if (segments.length === weights.length) return segments.map((g) => ({ start: sec(g.s), end: Math.max(sec(g.s) + 6, sec(g.e)) }));
  const spoken = segments.reduce((n, g) => n + (g.e - g.s), 0);
  const total = weights.reduce((n, w) => n + w, 0) || 1;
  const at = (u: number) => {
    let rest = u * spoken;
    for (const g of segments) {
      const len = g.e - g.s;
      if (rest <= len) return g.s + rest;
      rest -= len;
    }
    return segments[segments.length - 1].e;
  };
  void duration;
  let acc = 0;
  return weights.map((w) => {
    const a = at(acc / total);
    acc += w;
    const b = at(acc / total);
    return { start: sec(a), end: Math.max(sec(a) + 6, sec(b) - 1) };
  });
}

export function scriptWeights(tl: Pick<Timeline, "lines" | "narr">): number[] {
  const items = [...tl.narr.map((n) => ({ f: n.f0, w: [...n.text].length })), ...tl.lines.map((l) => ({ f: l.start, w: [...l.text].length }))];
  return items.sort((a, b) => a.f - b.f).map((x) => Math.max(8, x.w));
}

export async function analyzeAudioFile(file: File, weights: number[]): Promise<AudioCues> {
  const buf = await file.arrayBuffer();
  const ctx = new AudioContext();
  const audio = await ctx.decodeAudioData(buf.slice(0));
  void ctx.close();
  const ch = audio.getChannelData(0);
  const { segments, duration } = segmentSpeech(ch, audio.sampleRate);
  return { cues: alignCues(segments, weights, duration), durationFrames: Math.ceil(duration * FPS), src: URL.createObjectURL(file) };
}

// ───────────────────────── subtitles (separate export) ─────────────────────────
const ts = (f: number, comma: boolean) => {
  const ms = Math.round((f / FPS) * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${p(h)}:${p(m)}:${p(s)}${comma ? "," : "."}${p(r, 3)}`;
};

export interface SubRow {
  start: number;
  end: number;
  who?: string;
  text: string;
}

export function subtitleRows(tl: Timeline): SubRow[] {
  const rows: SubRow[] = [];
  for (const n of tl.narr) rows.push({ start: n.f0, end: n.f1, text: n.text });
  for (const l of tl.lines) rows.push({ start: l.start, end: l.end + 6, who: tl.names[l.who], text: l.text });
  return rows.sort((a, b) => a.start - b.start);
}

export function toSRT(rows: SubRow[]): string {
  return rows.map((r, i) => `${i + 1}\n${ts(r.start, true)} --> ${ts(r.end, true)}\n${r.who ? r.who + ": " : ""}${r.text}\n`).join("\n");
}
export function toVTT(rows: SubRow[]): string {
  return "WEBVTT\n\n" + rows.map((r) => `${ts(r.start, false)} --> ${ts(r.end, false)}\n${r.who ? r.who + ": " : ""}${r.text}\n`).join("\n");
}

/** deterministic synthetic "speech" (tone bursts with pauses) – lets the QA suite drive the audio path without a recording */
export function synthSpeech(bursts: { s: number; e: number }[], total: number, rate = 16000): Float32Array {
  const out = new Float32Array(Math.round(total * rate));
  for (const b of bursts) {
    for (let i = Math.round(b.s * rate); i < Math.min(out.length, Math.round(b.e * rate)); i++) {
      const t = i / rate;
      const env = 0.55 + 0.45 * Math.sin(t * 17);
      out[i] = Math.sin(2 * Math.PI * 180 * t) * 0.4 * env + Math.sin(2 * Math.PI * 420 * t) * 0.15;
    }
  }
  return out;
}
