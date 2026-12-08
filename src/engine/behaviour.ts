import type { Emotion, GestureName } from "./types";
import type { Profile } from "./profiles";
import { rng, hashStr } from "./math";

// ═════════════════════════════════════════════════════════════════════════
//  Behaviour layer helpers (blueprint §2-D / §2-E): deterministic, personality-driven choices.
// ═════════════════════════════════════════════════════════════════════════

export type ReactKind = "nod" | "shake" | "laugh" | "gasp" | "sigh" | "tilt" | "brow" | "smile" | "slowblink" | "leanin" | "startle" | "back";

export interface GestureCtx {
  profile: Profile;
  emo?: Emotion;
  sentence: string;
  index: number;
  history: GestureName[];
  freeHands: number;
  glasses: boolean;
  seed: string;
  manual?: GestureName;
}

const BIG: GestureName[] = ["explain", "open", "shrug", "point", "beckon", "wave", "clap"];

/** Meaning + emotion + personality → gesture (or stillness). Never repeats the previous gesture by default. */
export function chooseGesture(c: GestureCtx): GestureName | null {
  const r = rng(hashStr(c.seed) + c.index * 131);
  const t = c.sentence;
  if (c.manual) return c.freeHands < 2 && (c.manual === "shrug" || c.manual === "clap" || c.manual === "fold") ? "open" : c.manual;
  if (r.next() > c.profile.gestureRate) return null; // stillness is acting too
  const w: Partial<Record<GestureName, number>> = { talk: 1, open: 0.7 };
  const q = t.includes("?");
  const ex = t.includes("!");
  if (q) {
    w.open = 1.5;
    w.talk = 0.5;
    if (c.glasses) w.adjust = 0.5;
  }
  if (ex) w.explain = 1.6;
  if (/আমি|আমার|আমাকে|আমরা/.test(t)) w.chest = 1.7;
  if (/[০-৯0-9]|এক|দুই|তিন|চার|পাঁচ|দশ|বিশ|ষাট|সত্তর|আশি|শো/.test(t)) w.count = 2.6;
  if (/জানি না|কী করব|হয়তো|বোধহয়|কী বলেন/.test(t)) w.shrug = 2.1;
  const emo = c.emo;
  if (emo === "restrained-anger" || emo === "suspicious" || emo === "disbelief" || emo === "irritated") {
    w.fold = 2.2;
    w.explain = (w.explain ?? 0.2) * 0.6;
    w.open = 0.4;
  }
  if (emo === "nervous" || emo === "embarrassed" || emo === "shy" || emo === "forced-smile") {
    w.fidget = 1.9;
    w.adjust = (w.adjust ?? 0) + 1.2;
    w.scratch = 0.7;
    w.explain = 0.2;
  }
  if (emo === "angry") w.explain = (w.explain ?? 0.5) * 2;
  if (emo === "joy" || emo === "happy" || emo === "laugh") w.open = (w.open ?? 0.7) * 1.5;
  if (emo === "sad" || emo === "disappointed" || emo === "tired") {
    w.fidget = 0.9;
    w.talk = 0.5;
    w.explain = 0.1;
  }
  const shy = c.profile.temperament === "shy";
  const keys = Object.keys(w) as GestureName[];
  let total = 0;
  const weights = keys.map((k) => {
    let x = w[k] ?? 0;
    if (BIG.includes(k)) x *= shy ? 0.55 : c.profile.gestureSize;
    if ((k === "shrug" || k === "fold" || k === "clap") && c.freeHands < 2) x = 0;
    const last = c.history[c.history.length - 1];
    if (k === last) x *= 0.12;
    else if (c.history.slice(-3).includes(k)) x *= 0.55;
    total += x;
    return x;
  });
  if (total <= 0) return null;
  let pick = r.next() * total;
  for (let i = 0; i < keys.length; i++) {
    pick -= weights[i];
    if (pick <= 0) return keys[i];
  }
  return keys[0];
}

export interface ReactCtx {
  profile: Profile;
  speakerEmo?: Emotion;
  sentence: string;
  last: boolean;
  seed: string;
  index: number;
  lastKind?: ReactKind;
}

/** Listener micro-reaction at the end of a sentence (or none). */
export function listenerReaction(c: ReactCtx): ReactKind | null {
  const r = rng(hashStr(c.seed) + c.index * 977);
  const p = c.profile;
  const q = c.sentence.includes("?");
  const ex = c.sentence.includes("!");
  const e = c.speakerEmo;
  if (q && r.chance(0.7)) return "tilt";
  const chance = 0.25 + 0.5 * p.nodder * p.expressiveness * (c.last ? 0.5 : 1);
  if (!r.chance(Math.min(0.9, chance))) return null;
  const pool: [ReactKind, number][] = [
    ["nod", 1.2 * p.nodder + 0.2],
    ["slowblink", p.temperament === "calm" || p.temperament === "stern" ? 1 : 0.2],
    ["brow", ex || e === "surprised" ? 1.6 : 0.3],
    ["smile", e === "happy" || e === "joy" || e === "laugh" || e === "relieved" ? 1.6 : 0.2],
    ["leanin", p.leanIn * (e === "sad" || e === "worried" || e === "nervous" ? 1.5 : 0.5)],
    ["shake", (e === "angry" || e === "disappointed" || e === "worried" || e === "sad") && p.temperament !== "shy" ? 0.9 : 0],
  ];
  let total = 0;
  const ws = pool.map(([k, w]) => {
    const x = k === c.lastKind ? w * 0.2 : w;
    total += x;
    return x;
  });
  let pick = r.next() * total;
  for (let i = 0; i < pool.length; i++) {
    pick -= ws[i];
    if (pick <= 0) return pool[i][0];
  }
  return "nod";
}

/** the listener mirrors the speaker only partially, and in a personality-coloured way */
export function empathyOf(listenerEmo: Emotion, speakerEmo: Emotion, p: Profile): Emotion {
  if (listenerEmo !== "neutral" && listenerEmo !== "happy") return listenerEmo;
  const map: Partial<Record<Emotion, Emotion>> = {
    surprised: "surprised",
    laugh: "happy",
    joy: "happy",
    worried: "worried",
    nervous: "worried",
    angry: p.temperament === "fiery" ? "irritated" : "worried",
    "restrained-anger": "suspicious",
    sad: "sad",
    disappointed: "sad",
    happy: "happy",
    shy: "happy",
    embarrassed: "happy",
    suspicious: "suspicious",
    disbelief: "disbelief",
    relieved: "relieved",
    "forced-smile": "suspicious",
  };
  return map[speakerEmo] ?? listenerEmo;
}
