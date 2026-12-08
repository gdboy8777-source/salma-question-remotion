import type { Hand, Pt } from "./types";
import { ik2 } from "./math";
import { Dims, FORE, SHIN, THIGH, UPPER, headCenterY, shoulderPos } from "./skeleton";

// ═════════════════════════════════════════════════════════════════════════
//  Shared rig solver: the renderer AND the validator use exactly these functions, so what the
//  validator measures (hand-to-mouth, pen-to-paper, planted feet…) is what is drawn.
// ═════════════════════════════════════════════════════════════════════════

export interface FootView {
  x: number; // local units, relative to the root (feet baseline)
  y: number; // + = towards camera (depth), − = lifted
  lift: number;
  pitch: number;
  planted: boolean;
  wx: number; // world position (planted feet must not move)
  wy: number;
}

export interface HeadParams {
  px: number;
  lean: number;
  turn: number;
  tilt: number;
  nodY: number;
  bob: number;
  breath: number;
  shakeX: number;
  eyeY: number;
  P: number;
  d: Dims;
  /** optional: lets the face-shift depend on headwear (hijab opening / glasses) */
  spec?: { hair: string; glasses: boolean };
}

/** how far the face features slide sideways when the head turns (same value for drawing and validation) */
export const faceShiftX = (turn: number, spec?: { hair: string; glasses: boolean }) =>
  turn * (spec && (spec.hair === "hijab" || spec.hair === "ghomta") ? 13 : spec?.glasses ? 22 : 26);

export const headXY = (h: HeadParams) => ({ hx: h.px + h.turn * 8 + h.shakeX + h.lean * 1.1, hy: headCenterY(h.d, h.P) + h.bob + h.nodY + h.breath });

/** mouth centre in the character's local space (after head turn / tilt / nod) */
export function mouthLocal(h: HeadParams): Pt {
  const { hx, hy } = headXY(h);
  const fx = faceShiftX(h.turn, h.spec);
  const fy = h.eyeY * 8;
  const qx = fx;
  const qy = 66 + fy;
  const r = (h.tilt * Math.PI) / 180;
  const dx = qx - 0;
  const dy = qy - 100;
  const rx = dx * Math.cos(r) - dy * Math.sin(r);
  const ry = dx * Math.sin(r) + dy * Math.cos(r) + 100;
  return { x: hx + rx * h.d.head, y: hy + ry * h.d.head };
}

export const shoulderAt = (d: Dims, S: 1 | -1, P: number, bodyTurn: number, lean: number): Pt => {
  const p = shoulderPos(d, S, P, bodyTurn);
  return { x: p.x + lean, y: p.y };
};

export interface LegSolve {
  S: 1 | -1;
  hip: Pt;
  knee: Pt;
  foot: Pt; // IK end (clamped if out of reach)
  want: Pt;
  reachable: boolean;
}

export interface LegIn {
  d: Dims;
  px: number;
  P: number;
  sit: number;
  sitFace: 1 | -1;
  face: 1 | -1;
  feet: { L: FootView; R: FootView };
}

export function solveLegs(a: LegIn): LegSolve[] {
  const toeFace = a.sit > 0.5 ? a.sitFace : a.face;
  return ([-1, 1] as const).map((S) => {
    const hip = { x: a.px + S * 20 * a.d.w, y: -a.P };
    const ft = S > 0 ? a.feet.R : a.feet.L;
    const want = { x: ft.x, y: ft.y - ft.lift * 20 };
    const bend = (toeFace > 0 ? -1 : 1) as 1 | -1;
    const r = ik2(hip, want, THIGH * a.d.leg, SHIN * a.d.leg, bend);
    return { S, hip, knee: r.joint, foot: r.end, want, reachable: r.reachable };
  });
}

export interface ArmSolve {
  h: Hand;
  sh: Pt;
  joint: Pt;
  end: Pt;
  want: Pt;
  reachable: boolean;
}

export interface ArmIn {
  d: Dims;
  P: number;
  bodyTurn: number;
  lean: number;
  arms: { L: Pt; R: Pt };
}

export function solveArms(a: ArmIn): Record<Hand, ArmSolve> {
  const out = {} as Record<Hand, ArmSolve>;
  for (const h of ["L", "R"] as Hand[]) {
    const S: 1 | -1 = h === "R" ? 1 : -1;
    const sh = shoulderAt(a.d, S, a.P, a.bodyTurn, a.lean);
    const off = a.arms[h];
    const want = { x: sh.x + off.x, y: sh.y + off.y };
    const r = ik2(sh, want, UPPER * a.d.arm, FORE * a.d.arm, (S > 0 ? -1 : 1) as 1 | -1);
    out[h] = { h, sh, joint: r.joint, end: r.end, want, reachable: r.reachable };
  }
  return out;
}

/** hand → world position given the actor's root and scale */
export const toWorld = (root: Pt, s: number, p: Pt): Pt => ({ x: root.x + p.x * s, y: root.y + p.y * s });
