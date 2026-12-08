import type { CharSpec, Emotion, GestureName, Hand, Pt, PropKind, SceneDef } from "./types";
import { clamp, lerp } from "./math";

// ───────── skeleton constants (local units, origin = feet) ─────────
export const HIP_H = 170;
export const TORSO = 118;
export const HEAD_UP = 117;
export const UPPER = 72;
export const FORE = 66;
export const THIGH = 86;
export const SHIN = 86;

export interface Dims {
  leg: number;
  torso: number;
  head: number;
  w: number;
  arm: number;
  belly: number;
}

export function dims(spec: CharSpec): Dims {
  const age = spec.age;
  const leg = age === "child" ? 0.84 : age === "teen" ? 0.95 : age === "elder" ? 0.96 : 1;
  const torso = age === "child" ? 0.9 : age === "teen" ? 0.97 : age === "elder" ? 0.95 : 1;
  const head = age === "child" ? 1.12 : age === "teen" ? 1.04 : 1;
  const arm = age === "child" ? 0.86 : age === "teen" ? 0.95 : 1;
  const w = spec.build === "slim" ? 0.88 : spec.build === "stocky" ? 1.2 : 1;
  const belly = spec.build === "stocky" ? 1 : spec.build === "mid" ? 0.35 : 0;
  return { leg, torso, head, w, arm, belly };
}

export const standPelvis = (d: Dims) => HIP_H * d.leg;
export const sitPelvis = (seatLocal: number) => seatLocal + 13;

export function shoulderPos(d: Dims, s: 1 | -1, P: number, bodyTurn: number): Pt {
  return { x: s * 50 * d.w * Math.cos(bodyTurn * 0.9) + bodyTurn * 8, y: -(P + TORSO * d.torso) };
}

export function headCenterY(d: Dims, P: number) {
  return -(P + TORSO * d.torso + HEAD_UP + (d.head - 1) * 60);
}

export function depthScale(scene: SceneDef, y: number) {
  const { y0, y1, s0, s1 } = scene.floor;
  return lerp(s0, s1, clamp((y - y0) / (y1 - y0), 0, 1));
}

// ───────── emotions → blendable face controls ─────────
export type MouthRest = "smile" | "frown" | "flat" | "o" | "laugh";

/** Continuous facial controls. Every emotion is a point in this space, so emotions can be mixed. */
export interface Face {
  browLy: number; // negative = raised
  browLa: number; // degrees, positive = inner end raised (worry), negative = lowered (anger)
  browRy: number;
  browRa: number;
  lidL: number; // 0 open … 1 closed (negative = wide)
  lidR: number;
  smile: number; // -1 frown … 1 broad smile
  skew: number; // -1 left corner up … 1 right corner up
  mouthW: number;
  cheek: number; // cheek raise (genuine smile crinkles the lower lid)
  blush: number;
  o: number; // round mouth opening
}

const F = (browLy: number, browLa: number, browRy: number, browRa: number, lidL: number, lidR: number, smile: number, skew = 0, mouthW = 1, cheek = 0, blush = 0.25, o = 0): Face => ({
  browLy, browLa, browRy, browRa, lidL, lidR, smile, skew, mouthW, cheek, blush, o,
});

export const FACES: Record<Emotion, Face> = {
  neutral: F(0, 0, 0, 0, 0.05, 0.05, -0.02, 0, 1, 0, 0.25),
  happy: F(-5, 7, -5, 7, 0.18, 0.18, 0.7, 0, 1.05, 0.4, 0.5),
  worried: F(-7, 15, -7, 15, 0.12, 0.12, -0.35, 0, 0.9, 0, 0.2),
  grumpy: F(3, -13, 3, -13, 0.32, 0.32, -0.4, 0, 0.95, 0, 0.15),
  surprised: F(-16, 2, -16, 2, -0.15, -0.15, 0, 0, 0.8, 0, 0.3, 1),
  tired: F(0, 9, 0, 9, 0.45, 0.45, -0.06, 0, 0.95, 0, 0.2),
  sad: F(-4, 16, -4, 16, 0.3, 0.3, -0.45, 0, 0.9, 0, 0.15),
  laugh: F(-8, 8, -8, 8, 0.4, 0.4, 1, 0, 1.1, 0.8, 0.6),
  shy: F(-3, 10, -3, 10, 0.2, 0.2, 0.45, 0.2, 0.9, 0.1, 0.8),
  angry: F(6, -18, 6, -18, 0.3, 0.3, -0.5, 0, 0.85, 0, 0.3),
  irritated: F(2, -8, 1, -6, 0.25, 0.22, -0.25, -0.3, 0.8, 0, 0.2),
  suspicious: F(-1, -10, -9, 6, 0.38, 0.16, -0.1, 0.35, 0.9, 0, 0.15),
  disbelief: F(-12, 4, -3, -6, -0.05, 0.12, -0.15, -0.4, 0.85, 0, 0.25, 0.18),
  embarrassed: F(-4, 12, -4, 12, 0.25, 0.25, 0.25, 0.3, 0.9, 0.1, 1),
  nervous: F(-6, 13, -6, 13, -0.02, -0.02, -0.12, 0.1, 0.85, 0, 0.35),
  relieved: F(-3, 9, -3, 9, 0.38, 0.38, 0.35, 0, 1, 0.2, 0.35),
  "forced-smile": F(-2, 5, -1, 4, 0.1, 0.1, 0.62, 0, 1.2, 0, 0.2),
  joy: F(-9, 8, -9, 8, 0.42, 0.42, 1, 0, 1.15, 1, 0.6, 0.1),
  disappointed: F(-2, 14, -2, 14, 0.35, 0.35, -0.5, 0, 0.9, 0, 0.2),
  "restrained-anger": F(5, -12, 5, -12, 0.22, 0.22, -0.12, 0, 0.75, 0, 0.3),
};

export const mixFace = (a: Face, b: Face, t: number): Face => {
  const o = {} as Face;
  (Object.keys(a) as (keyof Face)[]).forEach((k) => (o[k] = lerp(a[k], b[k], t)));
  return o;
};

/** Scale a face's deviation from neutral by a personality-driven factor. */
export const scaleFace = (fc: Face, k: number): Face => {
  const n = FACES.neutral;
  const o = {} as Face;
  (Object.keys(fc) as (keyof Face)[]).forEach((key) => {
    o[key] = key === "mouthW" ? fc[key] : n[key] + (fc[key] - n[key]) * k;
  });
  return o;
};

// ───────── props ─────────
export interface PropInfo {
  mode: "one" | "both" | "lap";
  pref: Hand;
  role?: "dom" | "off"; // dominant / non-dominant hand of the holder wins over `pref`
  out: number; // hand offset outward from own shoulder
  down: number; // hand offset below shoulder
  half?: number; // for two-hand props: half distance between the hands
  label: string;
}

export const PROP_INFO: Record<PropKind, PropInfo> = {
  cup: { mode: "one", pref: "L", role: "dom", out: 30, down: 78, label: "চায়ের কাপ" },
  money: { mode: "one", pref: "R", role: "dom", out: 30, down: 92, label: "টাকা" },
  umbrella: { mode: "one", pref: "R", out: 46, down: 116, label: "ছাতা" },
  stick: { mode: "one", pref: "R", out: 46, down: 116, label: "লাঠি" },
  oar: { mode: "one", pref: "R", out: 52, down: 70, label: "বৈঠা" },
  bag: { mode: "one", pref: "L", out: 52, down: 126, label: "থলে" },
  basket: { mode: "one", pref: "L", out: 54, down: 124, label: "ঝুড়ি" },
  phone: { mode: "one", pref: "L", role: "off", out: 26, down: 66, label: "ফোন" },
  candle: { mode: "one", pref: "R", out: 28, down: 72, label: "মোমবাতি" },
  bat: { mode: "one", pref: "R", out: 46, down: 112, label: "ব্যাট" },
  fish: { mode: "one", pref: "R", out: 50, down: 118, label: "মাছ" },
  book: { mode: "one", pref: "L", out: 26, down: 84, label: "বই" },
  towel: { mode: "one", pref: "R", out: 40, down: 100, label: "গামছা" },
  plate: { mode: "one", pref: "L", role: "off", out: 26, down: 76, label: "পিঠার থালা" },
  notebook: { mode: "one", pref: "L", role: "off", out: -6, down: 80, label: "খাতা" },
  doll: { mode: "one", pref: "R", out: 34, down: 98, label: "পুতুল" },
  pen: { mode: "one", pref: "R", role: "dom", out: 30, down: 84, label: "কলম" },
  tray: { mode: "both", pref: "L", out: 0, down: 86, half: 66, label: "ট্রে" },
  newspaper: { mode: "both", pref: "L", out: 0, down: 66, half: 58, label: "খবরের কাগজ" },
  bowl: { mode: "lap", pref: "L", out: 0, down: 112, half: 58, label: "মটরশুঁটির বাটি" },
};

// ───────── gestures (offset from own shoulder, unscaled) ─────────
export const GESTURE_BOTH: GestureName[] = ["shrug", "clap", "fold"];

export function gestureOffset(g: GestureName, s: 1 | -1, f: number, ph: number, vec?: Pt): Pt {
  const a = Math.sin(f / 9 + ph);
  const b = Math.sin(f / 5.5 + ph * 1.7);
  switch (g) {
    case "talk":
      return { x: s * (54 + a * 10), y: 52 + b * 20 };
    case "open":
      return { x: s * (86 + a * 8), y: 34 + b * 10 };
    case "explain":
      return { x: s * (66 + a * 14), y: 18 + Math.sin(f / 4.2 + ph) * 34 };
    case "point": {
      const v = vec ?? { x: s, y: 0 };
      return { x: v.x * 114, y: v.y * 114 - 6 };
    }
    case "chest":
      return { x: -s * 62, y: 46 + a * 3 };
    case "shrug":
      return { x: s * 94, y: 8 + a * 2 };
    case "beckon":
      return { x: s * (70 + Math.sin(f / 3) * 18), y: -34 + Math.cos(f / 3) * 8 };
    case "wave":
      return { x: s * (96 + Math.sin(f / 3) * 14), y: -90 };
    case "scratch":
      return { x: s * (30 + Math.sin(f / 2.2) * 6), y: -116 + Math.cos(f / 2.2) * 4 };
    case "clap":
      return { x: -s * (46 - Math.abs(Math.sin(f / 2.6)) * 14), y: 48 };
    case "fan":
      return { x: s * 40, y: 40 + Math.sin(f / 3) * 14 };
    case "count": {
      const k = Math.floor((f + ph * 3) / 11) % 4; // raise one more finger-beat every 11 frames
      return { x: s * (48 + k * 5), y: 44 - k * 15 + Math.sin(f / 2) * 2 };
    }
    case "fold":
      return { x: -s * 60, y: 72 + a * 1.5 };
    case "adjust":
      return { x: s * (26 + Math.sin(f / 7) * 2), y: -102 + Math.sin(f / 5) * 3 };
    case "fidget":
      return { x: -s * (24 + Math.sin(f / 4 + ph) * 7), y: 92 + Math.sin(f / 5.3 + ph) * 6 };
    default:
      return { x: s * 16, y: 126 };
  }
}

export const MOUTH_REST_POS = 66;
