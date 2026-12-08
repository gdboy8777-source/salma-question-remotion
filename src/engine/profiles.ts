import type { CharSpec, Hand } from "./types";
import { hashStr, rng } from "./math";

/**
 * Persistent performance profile of one person (blueprint §2-A).
 * Derived ONLY from the character spec (which itself is seed-driven), so the same
 * person behaves the same way in every scene and every re-render – deterministic.
 */
export type GaitStyle = "brisk" | "relaxed" | "shuffle" | "bouncy" | "heavy" | "measured";
export type Temperament = "calm" | "fiery" | "shy" | "jolly" | "stern";
export type EyeContact = "steady" | "average" | "avoidant";

export interface Profile {
  dominant: Hand; // hand used for pens, spoons, money, cups
  gait: GaitStyle;
  temperament: Temperament;
  eyeStyle: EyeContact;
  speed: number; // walking speed multiplier
  stepScale: number; // step length multiplier
  gestureRate: number; // 0..1 – chance a sentence gets a gesture at all
  gestureSize: number; // amplitude multiplier
  expressiveness: number; // face deviation multiplier
  eyeContact: number; // 0..1 – fraction of time holding the partner's eyes
  space: number; // personal-space radius in floor px at scale 1 (beyond the body)
  reactLatency: number; // frames before noticing an event
  blinkPeriod: number;
  fidget: number; // 0..1 how often hands/weight shift when idle
  slouch: number; // -1 upright … 1 hunched
  leanIn: number; // 0..1 tendency to lean toward the speaker
  asym: number; // permanent facial asymmetry (-1..1)
  bounce: number; // vertical bounce amplitude multiplier while walking
  armSwing: number;
  leadFoot: 1 | -1;
  nodder: number; // how readily this listener nods
}

export function makeProfile(spec: CharSpec): Profile {
  const r = rng(hashStr(spec.id + "|" + spec.name + "|" + spec.archetype) ^ 0x9e3779b9);
  const elder = spec.age === "elder";
  const child = spec.age === "child";
  const stocky = spec.build === "stocky";
  const temperament: Temperament = r.pick(
    elder ? (["calm", "stern", "jolly", "fiery"] as const) : child ? (["jolly", "shy", "fiery", "calm"] as const) : (["calm", "fiery", "shy", "jolly", "stern"] as const)
  );
  const gait: GaitStyle = elder
    ? r.pick(["shuffle", "measured"] as const)
    : child
      ? r.pick(["bouncy", "brisk"] as const)
      : stocky
        ? r.pick(["heavy", "relaxed", "measured"] as const)
        : r.pick(["brisk", "relaxed", "measured", "bouncy"] as const);
  const speedBase = { brisk: 1.18, relaxed: 0.94, shuffle: 0.68, bouncy: 1.1, heavy: 0.84, measured: 0.98 }[gait];
  const shy = temperament === "shy";
  const fiery = temperament === "fiery";
  const jolly = temperament === "jolly";
  const stern = temperament === "stern";
  const eyeStyle: EyeContact = shy ? "avoidant" : stern || fiery ? "steady" : r.pick(["steady", "average", "average", "avoidant"] as const);
  return {
    dominant: r.chance(0.88) ? "R" : "L",
    gait,
    temperament,
    eyeStyle,
    speed: speedBase * r.range(0.94, 1.06),
    stepScale: { brisk: 1.1, relaxed: 1, shuffle: 0.62, bouncy: 0.92, heavy: 0.9, measured: 0.98 }[gait] * r.range(0.96, 1.04),
    gestureRate: clamp01((shy ? 0.35 : stern ? 0.45 : jolly || fiery ? 0.92 : 0.65) + r.range(-0.1, 0.1)),
    gestureSize: (shy ? 0.7 : fiery ? 1.25 : jolly ? 1.1 : 0.95) * r.range(0.92, 1.08),
    expressiveness: (shy ? 0.8 : stern ? 0.7 : fiery || jolly ? 1.3 : 1) * r.range(0.92, 1.08),
    eyeContact: eyeStyle === "steady" ? 0.82 : eyeStyle === "average" ? 0.62 : 0.38,
    space: (shy ? 120 : stern ? 105 : jolly ? 62 : 84) * (child ? 0.7 : 1) * r.range(0.92, 1.08),
    reactLatency: Math.round((child ? 4 : elder ? 12 : 7) + r.range(0, 7) + (stern ? 3 : 0)),
    blinkPeriod: Math.round((shy ? 70 : stern ? 125 : 96) * r.range(0.85, 1.15)),
    fidget: clamp01((shy ? 0.85 : fiery ? 0.6 : stern ? 0.12 : 0.35) + r.range(-0.1, 0.12)),
    slouch: elder ? r.range(0.3, 0.9) : shy ? r.range(0.2, 0.7) : r.range(-0.5, 0.35),
    leanIn: clamp01((jolly ? 0.7 : shy ? 0.2 : stern ? 0.25 : 0.5) + r.range(-0.12, 0.12)),
    asym: r.range(-0.6, 0.6),
    bounce: { brisk: 1, relaxed: 0.7, shuffle: 0.35, bouncy: 1.6, heavy: 1.15, measured: 0.8 }[gait],
    armSwing: { brisk: 1.2, relaxed: 0.9, shuffle: 0.4, bouncy: 1.3, heavy: 0.85, measured: 0.95 }[gait],
    leadFoot: r.chance(0.5) ? 1 : -1,
    nodder: clamp01((jolly ? 0.8 : stern ? 0.3 : 0.55) + r.range(-0.15, 0.15)),
  };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
