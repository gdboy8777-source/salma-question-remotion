import type { Timeline, CamKey } from "./timeline";
import { bubbleWindow, frameOf, geo } from "./perform";
import { clamp, easeInOut, lerp } from "./math";
import { cameraProject, layoutBubbles } from "./bubbles";

// ───────────────────────── automatic camera director ─────────────────────────
function frameShot(tl: Timeline, ids: string[], f: number, solo: number, mul: number): { cx: number; cy: number; z: number } {
  const vis = ids.filter((i) => tl.by[i] && f >= tl.init[i].appear);
  if (!vis.length) return { cx: 960, cy: 560, z: 1 };
  const gs = vis.map((i, k) => ({ g: geo(tl, i, f), w: k === 0 ? 1.4 : 1 }));
  const xs = gs.map((o) => o.g.x);
  const span = Math.max(...xs) - Math.min(...xs);
  const wsum = gs.reduce((n, o) => n + o.w, 0);
  const mx = gs.reduce((n, o) => n + o.g.x * o.w, 0) / wsum;
  const feet = gs.reduce((n, o) => n + o.g.y, 0) / gs.length;
  const z0 = vis.length === 1 ? solo : clamp((1920 * 0.86) / (span + 540), 1.04, 1.5);
  const z = Math.max(1, z0 * mul); // never wider than the painted scene
  const h = 540 / z;
  const lo = feet + 50 - h;
  const hi = feet - 560 + h;
  const cy = clamp((lo + hi) / 2, h - 40, 1080 - h + 40);
  const cx = clamp(mx, tl.scene.bounds.x0 + 960 / z - 60, tl.scene.bounds.x1 - 960 / z + 60);
  return { cx, cy, z };
}

function build(tl: Timeline, mul: Record<string, number>): CamKey[] {
  type Shot = { a: number; b: number; ids: string[]; solo: number; mul: number };
  const shots: Shot[] = [];
  for (const l of tl.lines) {
    const listeners = l.to.filter((n) => tl.by[n]);
    shots.push({ a: l.start - 12, b: l.end + 8, ids: [l.who, ...listeners], solo: 1.34, mul: mul["l" + l.id] ?? 1 });
  }
  for (const e of tl.exch) shots.push({ a: e.f0 - 8, b: e.f1 + 6, ids: [e.from, e.to], solo: 1.3, mul: mul["e" + e.pid + e.f0] ?? 1 });
  for (const id of Object.keys(tl.by)) {
    for (const m of tl.by[id].moves) if (m.kind === "walk" && m.f1 - m.f0 > 36) shots.push({ a: m.f0 - 4, b: m.f1, ids: [id], solo: 1.12, mul: mul["m" + id + m.f0] ?? 1 });
    for (const u of tl.by[id].uses) if (u.kind === "write" || u.kind === "eat" || u.kind === "drink") shots.push({ a: u.f0 - 6, b: u.f1 + 6, ids: [id], solo: 1.3, mul: mul["u" + id + u.f0] ?? 1 });
  }
  shots.sort((p, q) => p.a - q.a);
  const wide = { cx: 960, cy: 560, z: 1 };
  const keys: CamKey[] = [{ f: 0, ...wide }];
  let last = 0;
  for (const s of shots) {
    const a = Math.max(s.a, last + 8);
    const b = Math.max(s.b, a + 10);
    if (a - last > 70) {
      keys.push({ f: last + 14, ...wide });
      keys.push({ f: a - 14, ...wide });
    }
    const mid = Math.round((a + b) / 2);
    const c = frameShot(tl, s.ids, mid, s.solo, s.mul);
    keys.push({ f: a, ...c });
    keys.push({ f: b, ...c });
    last = b;
  }
  keys.push({ f: Math.max(last + 20, tl.duration - 50), ...wide, z: 1.04 });
  keys.push({ f: tl.duration, ...wide, z: 1.07 });
  const out: CamKey[] = [];
  for (const k of keys) {
    const prev = out[out.length - 1];
    if (prev && k.f <= prev.f) out.push({ ...k, f: prev.f + 1 });
    else out.push(k);
  }
  return out;
}

export function cameraAt(tl: Timeline, f: number) {
  const K = tl.camera;
  let i = 0;
  while (i < K.length - 2 && f >= K[i + 1].f) i++;
  const a = K[i];
  const b = K[i + 1] ?? a;
  const u = easeInOut(clamp((f - a.f) / Math.max(1, b.f - a.f), 0, 1));
  return { cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), z: lerp(a.z, b.z, u) };
}

/** lines whose speech bubbles cannot be placed safely at some frame of their on-screen life */
export function failingLines(tl: Timeline): { lineId: number; f: number; why: string }[] {
  const bad: { lineId: number; f: number; why: string }[] = [];
  const seen = new Set<string>();
  for (const l of tl.lines) {
    const win = bubbleWindow(tl, l);
    for (let f = win.appear; f <= win.vanish; f += 2) {
      if (f < 0 || f >= tl.duration) continue;
      const cam = cameraAt(tl, f);
      const lay = layoutBubbles(tl, frameOf(tl, f), cameraProject(cam), cam.z);
      for (const x of lay.failed) {
        const k = x.lineId + ":" + Math.floor(f / 24);
        if (!seen.has(k)) {
          seen.add(k);
          bad.push({ lineId: x.lineId, f, why: x.why });
        }
      }
    }
  }
  return bad;
}

/**
 * Build the shot list, then RE-CHECK every bubble against the real camera path.
 * Shots whose bubbles cannot be placed safely are recomposed (pulled back) – never silently accepted.
 */
export function buildCamera(tl: Timeline): CamKey[] {
  const mul: Record<string, number> = {};
  let keys = build(tl, mul);
  tl.camera = keys;
  for (let iter = 0; iter < 6; iter++) {
    const bad = failingLines(tl);
    if (!bad.length) break;
    for (const b of bad) {
      // the bubble may be fine in its own shot but lose its safe spot while the camera glides to the neighbouring shot
      const dn = (k: string) => (mul[k] = Math.max(0.6, (mul[k] ?? 1) * 0.88));
      for (const l of tl.lines) if (b.f >= l.start - 18 && b.f <= l.end + 16) dn("l" + l.id);
      for (const e of tl.exch) if (b.f >= e.f0 - 16 && b.f <= e.f1 + 14) dn("e" + e.pid + e.f0);
      for (const id of Object.keys(tl.by)) {
        for (const u of tl.by[id].uses) if (b.f >= u.f0 - 14 && b.f <= u.f1 + 14) dn("u" + id + u.f0);
        for (const m of tl.by[id].moves) if (m.kind === "walk" && b.f >= m.f0 - 14 && b.f <= m.f1 + 14) dn("m" + id + m.f0);
      }
    }
    tl.recomposed++;
    keys = build(tl, mul);
    tl.camera = keys;
  }
  return keys;
}
