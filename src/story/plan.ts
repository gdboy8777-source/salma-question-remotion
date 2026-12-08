import type { Action, Story } from "../engine/types";
import { CHAPTERS } from "./chapters";
import cuesJson from "../../public/cues.json";

export const FPS = 30;
/** half a second of silence before the narrator starts */
export const PRE = 18;
/** quiet tail after the last word */
export const TAIL = 66;
export const SEED = 7;

export interface Unit {
  kind: "nar" | "say";
  text: string;
  who?: string;
}

/** narration + dialogue units of a beat list in the exact order the engine consumes audio cues */
export function unitsOf(beats: Action[], out: Unit[] = []): Unit[] {
  for (const a of beats) {
    if (a.t === "narrate") out.push({ kind: "nar", text: a.text });
    else if (a.t === "say") out.push({ kind: "say", text: a.text, who: a.who });
    else if (a.t === "par" || a.t === "seq") unitsOf(a.actions, out);
  }
  return out;
}

export interface ChapterPlan {
  story: Story;
  index: number;
  start: number; // global frame
  dur: number;
  cues: { start: number; end: number }[]; // chapter-local frames
  fadeIn: number;
  fadeOut: number;
}

interface CuesFile {
  durationSec: number;
  units: { start: number; end: number }[];
}
const CUES = cuesJson as unknown as CuesFile;

export const totalUnits = CHAPTERS.reduce((n, c) => n + unitsOf(c.beats).length, 0);

export function buildPlan(): { chapters: ChapterPlan[]; total: number } {
  const total = Math.round((CUES.durationSec || 434.16) * FPS) + PRE + TAIL;
  const rows: { s: number; e: number }[][] = [];
  let idx = 0;
  for (const c of CHAPTERS) {
    const n = unitsOf(c.beats).length;
    const slice = CUES.units.slice(idx, idx + n).map((u) => ({ s: Math.round(u.start * FPS) + PRE, e: Math.round(u.end * FPS) + PRE }));
    // missing cues (should not happen) fall back to a sequential estimate so the render never crashes
    while (slice.length < n) {
      const last = slice[slice.length - 1] ?? { s: (rows.flat().pop()?.e ?? PRE) + 10, e: (rows.flat().pop()?.e ?? PRE) + 40 };
      slice.push({ s: last.e + 8, e: last.e + 60 });
    }
    rows.push(slice);
    idx += n;
  }
  // chapter boundaries sit in the pause between two chapters (or 0.9 s before the first word when the pause is long)
  const starts: number[] = [0];
  for (let i = 1; i < rows.length; i++) {
    const prevEnd = rows[i - 1][rows[i - 1].length - 1].e;
    const first = rows[i][0].s;
    const gap = first - prevEnd;
    let b = gap > 54 ? first - 27 : prevEnd + Math.max(0, Math.floor(gap / 2));
    b = Math.max(b, starts[i - 1] + 45);
    starts.push(b);
  }
  const chapters: ChapterPlan[] = CHAPTERS.map((story, i) => {
    const start = starts[i];
    const end = i + 1 < starts.length ? starts[i + 1] : total;
    return {
      story,
      index: i,
      start,
      dur: end - start,
      cues: rows[i].map((r) => ({ start: r.s - start, end: r.e - start })),
      fadeIn: i === 0 ? 14 : 5,
      fadeOut: i === CHAPTERS.length - 1 ? 40 : 5,
    };
  });
  return { chapters, total };
}
