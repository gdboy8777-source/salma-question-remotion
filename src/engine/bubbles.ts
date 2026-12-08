import type { Pt, Rect } from "./types";
import type { Timeline, LineRec } from "./timeline";
import { ActorFrame, FrameData, handWorldOf, headWorld } from "./perform";
import { headCenterY } from "./skeleton";
import { solveArms } from "./rig";
import { H, W } from "./consts";

// ═════════════════════════════════════════════════════════════════════════
//  Speech-bubble safety (blueprint §2-F): measured text, face-safe regions, no overlaps,
//  frame-safe placement, tails attached to the right speaker. Used by the renderer AND the validator.
// ═════════════════════════════════════════════════════════════════════════

export const BUBBLE_FONT_PX = 38;
export const NAME_PX = 24;
const FONT_FAMILY = '"Hind Siliguri", "Noto Sans Bengali", sans-serif';
export const MARGIN = 30;
const PADX = 24;
const PADY = 14;
const BORDER = 5;
const LINE_H = Math.round(BUBBLE_FONT_PX * 1.45);
const NAME_H = 32;
const TAIL = 36;

export type Measurer = (text: string, px: number, weight: number) => number;

let canvasCtx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
const browserMeasurer: Measurer = (text, px, weight) => {
  if (!canvasCtx) {
    if (typeof OffscreenCanvas !== "undefined") canvasCtx = new OffscreenCanvas(8, 8).getContext("2d");
    else if (typeof document !== "undefined") canvasCtx = document.createElement("canvas").getContext("2d");
  }
  if (!canvasCtx) return text.length * px * 0.62; // conservative fallback (only used where no canvas exists)
  canvasCtx.font = `${weight} ${px}px ${FONT_FAMILY}`;
  return canvasCtx.measureText(text).width;
};
let measurer: Measurer = browserMeasurer;
const cache = new Map<string, number>();
/** swap the text-measuring backend (the Node QA runner registers a real-font canvas) */
export const setMeasurer = (m: Measurer) => {
  measurer = m;
  cache.clear();
};
export const measure = (text: string, px: number, weight: number) => {
  const k = `${px}|${weight}|${text}`;
  let v = cache.get(k);
  if (v === undefined) {
    v = measurer(text, px, weight);
    cache.set(k, v);
  }
  return v;
};

export function wrap(text: string, maxW: number): string[] {
  const words = text.split(" ").filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (measure(t, BUBBLE_FONT_PX, 600) <= maxW || !cur) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export interface BubbleBox {
  w: number;
  h: number;
  lines: string[];
}

/** bubble dimensions from the REAL measured width of each wrapped line */
export function bubbleSize(text: string, name: string, maxText: number): BubbleBox {
  const lines = wrap(text, maxText);
  const textW = Math.max(...lines.map((l) => measure(l, BUBBLE_FONT_PX, 600)), measure(name, NAME_PX, 700));
  return { w: Math.ceil(textW) + PADX * 2 + BORDER * 2 + 6, h: lines.length * LINE_H + NAME_H + PADY * 2 + BORDER * 2, lines };
}

export const textInset = { x: PADX + BORDER, y: PADY + BORDER + NAME_H, lineH: LINE_H };

export interface PlacedBubble {
  lineId: number;
  who: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  tail: { bx: number; by: number; tx: number; ty: number; side: "bottom" | "left" | "right" };
}

export interface Layout {
  placed: PlacedBubble[];
  failed: { lineId: number; why: string }[];
  faces: { id: string; r: Rect }[];
  avoid: { what: string; r: Rect }[];
}

const hit = (a: Rect, b: Rect, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
const inside = (r: Rect, m: number) => r.x >= m && r.y >= m && r.x + r.w <= W - m && r.y + r.h <= H - m;

export function faceRect(a: ActorFrame, project: (p: Pt) => Pt, z: number, tl: Timeline, f: number): Rect {
  const hc = project(headWorld(tl, a.id, f));
  const r = 112 * a.s * z * a.d.head;
  const hair = a.spec.hair === "hijab" || a.spec.hair === "ghomta" ? 1.18 : a.spec.hair === "bun" || a.spec.hair === "tupi" ? 1.12 : 1.04;
  return { x: hc.x - r, y: hc.y - r * 1.02 * hair, w: r * 2, h: r * (1.02 * hair + 1.0) };
}

/** hands + props that matter during an interaction – a bubble must not hide them */
export function handRects(tl: Timeline, fd: FrameData, project: (p: Pt) => Pt, z: number): { what: string; r: Rect }[] {
  const out: { what: string; r: Rect }[] = [];
  const f = fd.f;
  for (const a of fd.actors) {
    if (!a.visible) continue;
    const T = tl.by[a.id];
    const busy =
      tl.exch.some((e) => (e.from === a.id || e.to === a.id) && f >= e.f0 - 4 && f <= e.f1 + 4) ||
      T.uses.some((u) => f >= u.f0 && f <= u.f1 && (u.kind === "write" || u.kind === "eat" || u.kind === "drink")) ||
      T.reaches.some((r) => f >= r.f0 && f <= r.f1);
    if (!busy) continue;
    const sol = solveArms(a);
    for (const h of ["L", "R"] as const) {
      const w = project({ x: a.x + sol[h].end.x * a.s, y: a.y + sol[h].end.y * a.s });
      const rr = 44 * a.s * z;
      out.push({ what: `${tl.names[a.id]} এর হাত/জিনিস`, r: { x: w.x - rr, y: w.y - rr, w: rr * 2, h: rr * 2 } });
    }
  }
  return out;
}

export function layoutBubbles(tl: Timeline, fd: FrameData, project: (p: Pt) => Pt, z: number, margin = MARGIN): Layout {
  const f = fd.f;
  const faces = fd.actors.filter((a) => a.visible).map((a) => ({ id: a.id, r: faceRect(a, project, z, tl, f) }));
  const avoid = handRects(tl, fd, project, z);
  if (fd.narr) avoid.push({ what: "ধারাভাষ্য-বার", r: { x: 100, y: H - 150, w: W - 200, h: 150 } });
  const placed: PlacedBubble[] = [];
  const failed: Layout["failed"] = [];
  const lines = [...fd.lines].sort((a, b) => a.start - b.start);
  for (const line of lines) {
    const res = placeOne(tl, fd, line, faces, avoid, placed, project, z, margin);
    if (res.ok) placed.push(res.b);
    else failed.push({ lineId: line.id, why: res.why });
  }
  return { placed, failed, faces, avoid };
}

function placeOne(tl: Timeline, fd: FrameData, line: LineRec, faces: Layout["faces"], avoid: Layout["avoid"], placed: PlacedBubble[], _project: (p: Pt) => Pt, _z: number, margin: number): { ok: true; b: PlacedBubble } | { ok: false; why: string } {
  const sp = fd.actors.find((a) => a.id === line.who);
  if (!sp || !sp.visible) return { ok: false, why: "বক্তা দৃশ্যে নেই" };
  const name = tl.names[line.who];
  const myFace = faces.find((x) => x.id === line.who)!.r;
  const hcx = myFace.x + myFace.w / 2;
  const topY = myFace.y;
  const botY = myFace.y + myFace.h;
  const sizes = [560, 700, 440, 820].map((m) => bubbleSize(line.text, name, m));
  const cands: ((b: BubbleBox) => { x: number; y: number; tail: PlacedBubble["tail"] })[] = [];
  const above = (dx: number, extra: number, tipDx: number) => (b: BubbleBox) => {
    const y = topY - 8 - TAIL - b.h - extra;
    const x = hcx - b.w / 2 + dx;
    return { x, y, tail: { bx: 0, by: y + b.h, tx: hcx + tipDx, ty: topY - 4, side: "bottom" as const } };
  };
  const KS = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
  for (const extra of [0, 46, 110, 190, 290]) for (const tipDx of [0, 52, -52]) for (const k of KS) cands.push(above(k * 60, extra, tipDx));
  const side = (dir: -1 | 1, frac: number) => (b: BubbleBox) => {
    const x = dir < 0 ? myFace.x - TAIL - b.w - 6 : myFace.x + myFace.w + TAIL + 6;
    const tipY = myFace.y + myFace.h * frac;
    const y = tipY - b.h / 2;
    return { x, y, tail: { bx: dir < 0 ? x + b.w : x, by: tipY, tx: dir < 0 ? myFace.x + 6 : myFace.x + myFace.w - 6, ty: tipY, side: dir < 0 ? ("right" as const) : ("left" as const) } };
  };
  for (const frac of [0.5, 0.72, 0.9, 0.3]) cands.push(side(1, frac), side(-1, frac));
  void botY;
  let lastWhy = "কোনো নিরাপদ জায়গা নেই";
  for (const sz of sizes) {
    for (const c of cands) {
      const p = c(sz);
      let x = p.x;
      const y = p.y;
      if (p.tail.side === "bottom" && (p.tail.tx < x + 56 || p.tail.tx > x + sz.w - 56)) continue; // tail must stay under the bubble
      void 0;
      if (p.tail.side === "bottom") x = Math.max(margin, Math.min(W - margin - sz.w, x));
      const r: Rect = { x, y, w: sz.w, h: sz.h };
      if (!inside(r, margin)) {
        lastWhy = "ফ্রেমের বাইরে চলে যায়";
        continue;
      }
      const tail = { ...p.tail };
      if (tail.side === "bottom") {
        tail.bx = Math.max(x + 50, Math.min(x + sz.w - 50, tail.tx));
        tail.by = y + sz.h;
      }
      // never cover a face – the speaker's own or anybody else's
      const faceHit = faces.find((fc) => hit(r, fc.r, 12));
      if (faceHit) {
        lastWhy = `${tl.names[faceHit.id]}-র মুখ ঢেকে যায়`;
        continue;
      }
      const av = avoid.find((a2) => hit(r, a2.r, 6));
      if (av) {
        lastWhy = `${av.what} ঢেকে যায়`;
        continue;
      }
      const ov = placed.find((q) => hit(r, { x: q.x, y: q.y, w: q.w, h: q.h }, 14));
      if (ov) {
        lastWhy = "আরেকটি বাবলের সাথে ওভারল্যাপ";
        continue;
      }
      // the tail (its centre line) must not cut across another person's face either
      let tailHit: (typeof faces)[number] | undefined;
      for (let u = 0.15; u <= 1; u += 0.1) {
        const px = tail.bx + (tail.tx - tail.bx) * u;
        const py = tail.by + (tail.ty - tail.by) * u;
        tailHit = faces.find((fc) => fc.id !== line.who && px > fc.r.x - 6 && px < fc.r.x + fc.r.w + 6 && py > fc.r.y - 6 && py < fc.r.y + fc.r.h + 6);
        if (tailHit) break;
      }
      if (tailHit) {
        lastWhy = `লেজ ${tl.names[tailHit.id]}-র মুখের ওপর দিয়ে যায়`;
        continue;
      }
      return { ok: true, b: { lineId: line.id, who: line.who, x, y, w: sz.w, h: sz.h, lines: sz.lines, tail } };
    }
  }
  return { ok: false, why: lastWhy };
}

/** project a world point with a plain camera (no handheld) */
export const cameraProject = (cam: { cx: number; cy: number; z: number }) => (p: Pt): Pt => ({ x: W / 2 + (p.x - cam.cx) * cam.z, y: H / 2 + (p.y - cam.cy) * cam.z });

export { handWorldOf, headCenterY };
