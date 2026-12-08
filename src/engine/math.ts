import type { Pt } from "./types";

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** 0→1 ramp between frames a..b with ease */
export const ramp = (f: number, a: number, b: number) => easeInOut(clamp((f - a) / Math.max(1, b - a), 0, 1));

/** envelope: rises a→b, holds, falls c→d */
export const pulse = (f: number, a: number, b: number, c: number, d: number) => ramp(f, a, b) * (1 - ramp(f, c, d));

// deterministic RNG
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length) % arr.length],
    chance: (p: number) => next() < p,
    range: (a2: number, b2: number) => a2 + next() * (b2 - a2),
  };
}

export const frand = (key: string, n: number) => {
  // stable pseudo-random in [0,1) from key+index
  return rng(hashStr(key) + n * 7919).next();
};

/**
 * Two-bone IK. `bend` chooses which side the joint (elbow / knee) pops out to.
 * Returns the joint and the actual end point (clamped if the target is out of reach).
 */
export function ik2(a: Pt, target: Pt, l1: number, l2: number, bend: 1 | -1) {
  const dx = target.x - a.x;
  const dy = target.y - a.y;
  const d = Math.max(0.001, Math.hypot(dx, dy));
  const dc = clamp(d, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.4);
  const cosA = (l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc);
  const A = Math.acos(clamp(cosA, -1, 1));
  const base = Math.atan2(dy, dx);
  const ang = base + bend * A;
  const joint = { x: a.x + Math.cos(ang) * l1, y: a.y + Math.sin(ang) * l1 };
  const end = { x: a.x + (dx / d) * dc, y: a.y + (dy / d) * dc };
  return { joint, end, reachable: d <= l1 + l2 };
}

export const shade = (hex: string, amt: number) => {
  const h = hex.startsWith("#") ? hex : "#888888";
  const n = parseInt(h.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
};
