import type { Mover, Pt, Rect, SceneDef, Spot } from "./types";
import { clamp, dist, lerp } from "./math";

// ═════════════════════════════════════════════════════════════════════════
//  Movement foundation (blueprint §2-B)
//  • full body footprint (ellipse on the floor plane), not just the root point
//  • grid A* + string pulling around furniture / people
//  • trapezoid speed profile (anticipation → accelerate → cruise → decelerate)
//  • foot-step planner: every foot is planted at a WORLD position, so no sliding
// ═════════════════════════════════════════════════════════════════════════

export interface Ell {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const bodyEll = (x: number, y: number, w: number, s: number): Ell => ({ x, y, rx: 44 * w * s, ry: 16 * s });

/** normalised separation of two floor ellipses; < 1 means the bodies intersect */
export function ellSep(a: Ell, b: Ell, margin = 0): number {
  const rx = a.rx + b.rx + margin;
  const ry = a.ry + b.ry + margin * 0.4;
  return Math.hypot((a.x - b.x) / rx, (a.y - b.y) / ry);
}

export function ellRectSep(e: Ell, r: Rect, shrink = 6): number {
  const x0 = r.x + shrink;
  const y0 = r.y + shrink;
  const x1 = r.x + r.w - shrink;
  const y1 = r.y + r.h - shrink;
  if (x1 <= x0 || y1 <= y0) return 9;
  const cx = clamp(e.x, x0, x1);
  const cy = clamp(e.y, y0, y1);
  return Math.hypot((e.x - cx) / e.rx, (e.y - cy) / e.ry);
}

export const moverRect = (m: Mover, f: number): Rect => {
  const p = m.at(f);
  return { x: p.x - m.w / 2, y: p.y - m.d / 2, w: m.w, h: m.d };
};

// ───────── path finding ─────────
const CELL = 14;

class Heap {
  private a: { k: number; v: number }[] = [];
  get size() {
    return this.a.length;
  }
  push(v: number, k: number) {
    const a = this.a;
    a.push({ k, v });
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].k <= a[i].k) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): number {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].k < a[m].k) m = l;
        if (r < a.length && a[r].k < a[m].k) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top.v;
  }
}

export interface PathOpts {
  rx: number;
  ry: number;
  dyn: Ell[]; // other people (already inflated with personal space) to route around
  direct?: boolean; // floating decks etc. – straight line
}

export function inWalkBand(scene: SceneDef, p: Pt) {
  return p.y >= scene.floor.y0 - 8 && p.y <= scene.floor.y1 + 2;
}

export function pointBlocked(scene: SceneDef, p: Pt, o: PathOpts, free: Pt[], freeR = 50): boolean {
  for (const q of free) if (dist(p, q) < freeR) return false;
  if (!inWalkBand(scene, p)) return true;
  const e: Ell = { x: p.x, y: p.y, rx: o.rx * 1.1 + 4, ry: o.ry * 1.1 + 3 };
  for (const r of scene.blocked) if (ellRectSep(e, r, 6) < 1) return true;
  for (const d of o.dyn) if (ellSep({ x: p.x, y: p.y, rx: o.rx, ry: o.ry }, d) < 1) return true;
  return false;
}

export function findPath(scene: SceneDef, a: Pt, b: Pt, o: PathOpts): Pt[] | null {
  if (o.direct) return [a, b];
  const free = [a, b];
  const xmin = -340;
  const xmax = 2260;
  const ymin = Math.min(scene.floor.y0 - 12, a.y, b.y) - 30;
  const ymax = Math.max(scene.floor.y1 + 6, a.y, b.y) + 30;
  const cols = Math.ceil((xmax - xmin) / CELL);
  const rows = Math.ceil((ymax - ymin) / CELL);
  const cx = (i: number) => xmin + i * CELL;
  const cy = (j: number) => ymin + j * CELL;
  const blocked = new Int8Array(cols * rows).fill(-1); // -1 unknown, 0 free, 1 blocked
  const isBlocked = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= cols || j >= rows) return true;
    const k = j * cols + i;
    if (blocked[k] < 0) blocked[k] = pointBlocked(scene, { x: cx(i), y: cy(j) }, o, free) ? 1 : 0;
    return blocked[k] === 1;
  };
  const toCell = (p: Pt) => ({ i: Math.round((p.x - xmin) / CELL), j: Math.round((p.y - ymin) / CELL) });
  const s = toCell(a);
  const g = toCell(b);
  const key = (i: number, j: number) => j * cols + i;
  const gScore = new Float32Array(cols * rows).fill(Infinity);
  const from = new Int32Array(cols * rows).fill(-1);
  const heap = new Heap();
  gScore[key(s.i, s.j)] = 0;
  heap.push(key(s.i, s.j), 0);
  const goalK = key(g.i, g.j);
  let found = false;
  const closed = new Uint8Array(cols * rows);
  while (heap.size) {
    const cur = heap.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (cur === goalK) {
      found = true;
      break;
    }
    const ci = cur % cols;
    const cj = (cur - ci) / cols;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = ci + di;
        const nj = cj + dj;
        if (isBlocked(ni, nj)) continue;
        if (di && dj && (isBlocked(ci + di, cj) || isBlocked(ci, cj + dj))) continue; // no corner cutting
        const nk = key(ni, nj);
        const ng = gScore[cur] + (di && dj ? 1.414 : 1) * CELL;
        if (ng < gScore[nk]) {
          gScore[nk] = ng;
          from[nk] = cur;
          heap.push(nk, ng + Math.hypot(ni - g.i, nj - g.j) * CELL * 1.02);
        }
      }
    }
  }
  if (!found) return null;
  const raw: Pt[] = [];
  for (let k = goalK; k !== -1; k = from[k]) {
    const i = k % cols;
    raw.push({ x: cx(i), y: cy((k - i) / cols) });
  }
  raw.reverse();
  raw[0] = { ...a };
  raw[raw.length - 1] = { ...b };
  // string pulling
  const segFree = (p: Pt, q: Pt) => {
    const n = Math.max(1, Math.ceil(dist(p, q) / 5));
    for (let t = 1; t < n; t++) if (pointBlocked(scene, { x: lerp(p.x, q.x, t / n), y: lerp(p.y, q.y, t / n) }, o, free)) return false;
    return true;
  };
  const out: Pt[] = [raw[0]];
  let i = 0;
  while (i < raw.length - 1) {
    let j = raw.length - 1;
    while (j > i + 1 && !segFree(raw[i], raw[j])) j--;
    out.push(raw[j]);
    i = j;
  }
  return out;
}

// ───────── motion along a path ─────────
export interface MoveGeo {
  path: Pt[];
  cum: number[];
  len: number;
  t0: number; // frame the body starts to travel (after the anticipation lead)
  T: number;
  ta: number;
  td: number;
  v: number;
}

export function makeGeo(path: Pt[], t0: number, vmax: number): MoveGeo {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + dist(path[i - 1], path[i]));
  const len = cum[cum.length - 1];
  const ta = 8;
  const td = 11;
  let v = vmax;
  let T: number;
  if (len <= (vmax * (ta + td)) / 2) {
    v = len / ((ta + td) / 2);
    T = ta + td;
  } else T = len / vmax + (ta + td) / 2;
  return { path, cum, len, t0, T, ta, td, v };
}

export function arcAt(g: MoveGeo, f: number): number {
  const t = f - g.t0;
  if (t <= 0) return 0;
  if (t >= g.T) return g.len;
  const { ta, td, v } = g;
  if (t < ta) return (0.5 * v * t * t) / ta;
  const tc = g.T - ta - td;
  const sa = 0.5 * v * ta;
  if (t < ta + tc) return sa + v * (t - ta);
  const u = t - ta - tc;
  return sa + v * tc + v * u - (0.5 * v * u * u) / td;
}

export function timeAtArc(g: MoveGeo, s: number): number {
  let lo = 0;
  let hi = g.T;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (arcAt(g, g.t0 + mid) < s) lo = mid;
    else hi = mid;
  }
  return g.t0 + hi;
}

export function pointAtArc(g: MoveGeo, s: number): Pt {
  const { cum, path } = g;
  if (s <= 0) return path[0];
  if (s >= g.len) return path[path.length - 1];
  let i = 1;
  while (i < cum.length - 1 && cum[i] < s) i++;
  const u = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  return { x: lerp(path[i - 1].x, path[i].x, u), y: lerp(path[i - 1].y, path[i].y, u) };
}

export function dirAtArc(g: MoveGeo, s: number): Pt {
  const a = pointAtArc(g, Math.max(0, s - 6));
  const b = pointAtArc(g, Math.min(g.len, s + 26));
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}

// ───────── footsteps ─────────
export interface Step {
  S: 1 | -1;
  lift: number;
  land: number;
  from: Pt;
  to: Pt;
}

/**
 * Alternating foot placements. Foot k lands at arc q_k = L·k/M while the body is half a step behind it,
 * so hips stay centred between the feet. The last two landings close the stance at the destination.
 */
export function planSteps(g: MoveGeo, lat: (p: Pt) => number, stepLen: number, lead: 1 | -1): { steps: Step[]; M: number } {
  const L = g.len;
  const M = Math.max(2, Math.round(L / Math.max(20, stepLen)));
  const foot = (S: 1 | -1, p: Pt): Pt => ({ x: p.x + S * lat(p), y: p.y });
  const prev: Record<string, Pt> = { "1": foot(1, g.path[0]), "-1": foot(-1, g.path[0]) };
  const T: number[] = [g.t0];
  for (let k = 1; k <= M; k++) T.push(timeAtArc(g, (L * k) / M - L / (2 * M)));
  T.push(g.t0 + g.T);
  const steps: Step[] = [];
  for (let k = 1; k <= M + 1; k++) {
    const S = (lead * (k % 2 === 1 ? 1 : -1)) as 1 | -1;
    const arc = k <= M ? (L * k) / M : L;
    const to = foot(S, pointAtArc(g, arc));
    const lift = k === 1 ? g.t0 : lerp(T[k - 1], T[k], 0.14);
    const land = Math.max(lift + 3, T[k]);
    steps.push({ S, lift, land, from: prev[String(S)], to });
    prev[String(S)] = to;
  }
  return { steps, M };
}

export interface FootState {
  p: Pt;
  lift: number; // 0..1 swing height envelope
  pitch: number; // radians, + = toe up (heel strike), − = heel up (toe-off)
  planted: boolean;
}

export function footAt(steps: Step[], S: 1 | -1, f: number, rest: Pt): FootState {
  let pos = rest;
  for (const st of steps) {
    if (st.S !== S) continue;
    if (f < st.lift) {
      const k = st.lift - f;
      return { p: st.from, lift: 0, pitch: k < 4 ? -0.62 * (1 - k / 4) : 0, planted: true };
    }
    if (f < st.land) {
      const u = (f - st.lift) / Math.max(1, st.land - st.lift);
      const e = u * u * (3 - 2 * u);
      const pitch = u < 0.25 ? lerp(-0.62, 0, u / 0.25) : u > 0.72 ? lerp(0, 0.42, (u - 0.72) / 0.28) : 0;
      return { p: { x: lerp(st.from.x, st.to.x, e), y: lerp(st.from.y, st.to.y, e) }, lift: Math.sin(Math.PI * u), pitch, planted: false };
    }
    pos = st.to;
    const k = f - st.land;
    if (k < 4) return { p: pos, lift: 0, pitch: 0.42 * (1 - k / 4), planted: true };
  }
  return { p: pos, lift: 0, pitch: 0, planted: true };
}

// ───────── move records & tracks (shared by compiler and evaluator) ─────────
export interface MoveRec {
  who: string;
  kind: "walk" | "sit" | "rise";
  f0: number; // start incl. anticipation lead
  f1: number; // body has arrived
  from: Pt;
  to: Pt;
  fromFloats: boolean;
  floats: boolean;
  geo?: MoveGeo;
  steps: Step[];
  M: number;
  wait: number; // frames spent yielding before the move (reported, not hidden)
}

export interface TrackInit {
  pos: Pt;
  floats: boolean;
}

export function trackPos(init: TrackInit, moves: MoveRec[], f: number) {
  let pos = init.pos;
  let floats = init.floats;
  let moving: MoveRec | null = null;
  let dir: Pt = { x: 1, y: 0 };
  let arc = 0;
  for (const m of moves) {
    if (m.geo) dir = dirAtArc(m.geo, m.geo.len);
    else dir = { x: m.to.x >= m.from.x ? 1 : -1, y: 0 };
    if (f >= m.f1) {
      pos = m.to;
      floats = m.floats;
    } else if (f >= m.f0) {
      if (m.geo) {
        arc = arcAt(m.geo, f);
        pos = pointAtArc(m.geo, arc);
        dir = dirAtArc(m.geo, arc);
      } else {
        const u = clamp((f - m.f0) / Math.max(1, m.f1 - m.f0), 0, 1);
        const e = u * u * (3 - 2 * u);
        pos = { x: lerp(m.from.x, m.to.x, e), y: lerp(m.from.y, m.to.y, e) };
      }
      floats = m.fromFloats && m.floats;
      moving = m;
      break;
    } else break;
  }
  return { pos, floats, moving, dir, arc };
}

// ───────── seat helpers ─────────
export const SEAT_FOOT_X = 58;

/** Floor point where a person stands right in front of a seat (feet stay planted while sitting down / rising). */
export function standPointFor(scene: SceneDef, spot: Spot, w = 1, s = 1): Pt {
  const f = spot.face;
  const cands: Pt[] = [
    { x: spot.x + f * SEAT_FOOT_X, y: spot.y + 20 },
    { x: spot.x + f * SEAT_FOOT_X, y: spot.y + 44 },
    { x: spot.x - f * SEAT_FOOT_X, y: spot.y + 20 },
    { x: spot.x - f * SEAT_FOOT_X, y: spot.y + 44 },
    { x: spot.x, y: spot.y + 58 },
    { x: spot.x + f * 96, y: spot.y + 34 },
  ];
  if (spot.floats) return cands[0];
  const e = (p: Pt): Ell => ({ x: p.x, y: p.y, rx: 44 * w * s * 1.1, ry: 16 * s * 1.1 });
  for (const c of cands) {
    if (c.y > scene.floor.y1 + 4) continue;
    if (!scene.blocked.some((r) => !(spot.x > r.x && spot.x < r.x + r.w && spot.y > r.y && spot.y < r.y + r.h) && ellRectSep(e(c), r, 6) < 1)) return c;
  }
  return cands[1];
}

export interface PostLike {
  f0: number;
  f1: number;
  to: "sit" | "stand";
  seat: number;
}

/** 0 = standing … 1 = seated, plus the seat height currently in use */
export function sitFracAt(initSit: boolean, initSeat: number, posts: PostLike[], f: number) {
  let v = initSit ? 1 : 0;
  let seat = initSeat;
  for (const p of posts) {
    if (p.to === "sit") seat = p.seat;
    const target = p.to === "sit" ? 1 : 0;
    if (f >= p.f1) v = target;
    else if (f >= p.f0) {
      const u = clamp((f - p.f0) / Math.max(1, p.f1 - p.f0), 0, 1);
      v = lerp(v, target, u * u * (3 - 2 * u));
      break;
    } else break;
  }
  return { sit: v, seat };
}

export const smooth01 = (u: number) => {
  const x = clamp(u, 0, 1);
  return x * x * (3 - 2 * x);
};
