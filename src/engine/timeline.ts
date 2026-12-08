import type { Action, CastMember, CharSpec, Emotion, GestureName, Hand, MouthShape, Pt, PropKind, SceneDef, Spot, Story } from "./types";
import { SCENES } from "./scenes";
import { STORY_BY_KEY } from "./stories";
import { castStory } from "./cast";
import { clamp, dist, frand } from "./math";
import { Dims, FORE, PROP_INFO, TORSO, UPPER, depthScale, dims, headCenterY, sitPelvis, standPelvis } from "./skeleton";
import { Ell, MoveRec, PostLike, bodyEll, pointBlocked, ellRectSep, ellSep, findPath, makeGeo, moverRect, planSteps, pointAtArc, arcAt, sitFracAt, standPointFor, trackPos, SEAT_FOOT_X, MoveGeo } from "./nav";
import type { Profile } from "./profiles";
import { ReactKind, chooseGesture, listenerReaction } from "./behaviour";
import { buildCamera } from "./camera";

// ───────────────────────── records ─────────────────────────
export interface Issue {
  level: "error" | "warn";
  msg: string;
}
export interface LineRec {
  id: number;
  who: string;
  to: string[];
  start: number;
  end: number;
  text: string;
  emo?: Emotion;
  emo2?: Emotion;
  mix?: number;
  visemes: MouthShape[];
  cue: boolean; // timing comes from supplied audio
}
export interface NarrRec {
  f0: number;
  f1: number;
  text: string;
  cue: boolean;
}
export type { MoveRec } from "./nav";
export interface PostRec extends PostLike {
  who: string;
  spot?: string;
  stand: Pt; // floor point in front of the seat – feet stay planted here while sitting down / rising
}
export interface HoldRec {
  who: string;
  pid: number;
  kind: PropKind;
  hand: Hand | "both";
  f0: number;
  f1: number;
}
export interface ExchRec {
  from: string;
  to: string;
  kind: PropKind;
  pid: number;
  f0: number;
  fT: number;
  f1: number;
  M: Pt;
  giverHand: Hand | "both";
  recvHand: Hand | "both";
}
export type UseKind = "drink" | "wipe" | "count" | "eat" | "write";
export interface UseRec {
  who: string;
  kind: UseKind;
  hand: Hand; // active hand
  other?: Hand; // supporting hand (plate / notebook)
  f0: number;
  f1: number;
  bites?: number;
}
export interface ReachRec {
  who: string;
  hand: Hand;
  kind: "take" | "put" | "door" | "pick";
  f0: number;
  fT: number;
  f1: number;
  at: Pt;
  pid?: number;
  prop?: PropKind;
}
export interface SurfaceRec {
  pid: number;
  kind: PropKind;
  at: Pt;
  f0: number;
  f1: number;
  fallFrom?: { who: string; hand: Hand };
}
export interface ReactRec {
  who: string;
  kind: ReactKind;
  f0: number;
  f1: number;
}
export interface LookRec {
  who: string;
  f0: number;
  f1: number;
  target: string;
  why?: string;
}
export interface EmoRec {
  who: string;
  f: number;
  emo: Emotion;
  emo2?: Emotion;
  mix?: number;
}
export interface EventRec {
  name: string;
  f: number;
}
export interface GestRec {
  who: string;
  f0: number;
  f1: number;
  g: GestureName;
  hand: Hand | "both";
  pointAt?: string;
  ph: number;
  size: number;
}
export interface LeanRec {
  who: string;
  f0: number;
  f1: number;
  amt: number; // -1 back … 1 toward
  toward: string;
}
export interface MindRec {
  who: string;
  f0: number;
  f1: number;
  goal: string;
  attention: string | null;
  role: "speaker" | "listener" | "mover" | "task" | "noticing" | "yielding";
}
export interface SyncRec {
  what: string;
  frame: number;
  drift: number; // frames the action chain was late for the audio cue
}
export interface CamKey {
  f: number;
  cx: number;
  cy: number;
  z: number;
}
export interface InitState {
  pos: Pt;
  sit: boolean;
  seat: number;
  spot: Spot;
  appear: number;
  floats: boolean;
  stand: Pt;
}
export interface AudioCues {
  cues: { start: number; end: number }[];
  durationFrames: number;
  src?: string;
}
export interface CompileOpts {
  audio?: AudioCues;
}

export interface Track {
  moves: MoveRec[];
  posts: PostRec[];
  holds: HoldRec[];
  looks: LookRec[];
  emos: EmoRec[];
  gests: GestRec[];
  reacts: ReactRec[];
  uses: UseRec[];
  reaches: ReachRec[];
  leans: LeanRec[];
}

export interface Timeline {
  story: Story;
  scene: SceneDef;
  seed: number;
  cast: CastMember[];
  names: Record<string, string>;
  profiles: Record<string, Profile>;
  duration: number;
  lines: LineRec[];
  narr: NarrRec[];
  exch: ExchRec[];
  events: EventRec[];
  init: Record<string, InitState>;
  dims: Record<string, Dims>;
  by: Record<string, Track>;
  camera: CamKey[];
  issues: Issue[];
  defTarget: Record<string, string>;
  surface: SurfaceRec[];
  minds: MindRec[];
  sync: SyncRec[];
  audio?: AudioCues;
  recomposed: number;
}

export const textFrames = (text: string) => Math.max(28, Math.ceil([...text].length * 2.15) + 10);

// ───────────────────────── Bangla → visemes ─────────────────────────
const V_A = new Set([..."অআা"]);
const V_E = new Set([..."ইঈিীএঐেৈ"]);
const V_O = new Set([..."উঊুূওঔোৌৃ"]);
const V_CLOSED = new Set([..."পফবভমঁ"]);
const V_TEETH = new Set([..."সশষজঝচছতথদধ"]);
const PUNCT = new Set([..." ।?!…,-—"]);

export function visemes(text: string): MouthShape[] {
  const out: MouthShape[] = [];
  const push = (s: MouthShape) => {
    if (out[out.length - 1] !== s) out.push(s);
  };
  for (const ch of text) {
    if (V_A.has(ch)) push("A");
    else if (V_E.has(ch)) push("E");
    else if (V_O.has(ch)) push("O");
    else if (V_CLOSED.has(ch)) push("closed");
    else if (PUNCT.has(ch)) push("closed");
    else if (V_TEETH.has(ch)) push("teeth");
  }
  return out.length ? out : ["closed"];
}

// ───────────────────────── compile ─────────────────────────
interface Item {
  pid: number;
  kind: PropKind;
  hand: Hand | "both";
}
interface St {
  pos: Pt;
  sit: boolean;
  spot: Spot | null;
  visible: boolean;
  floats: boolean;
  inv: Item[];
  seat: number;
  stand: Pt;
}
interface Conflict {
  f: number;
  ell: Ell;
  who: string;
}

const SENT = /[^।?!…]+[।?!…]*/g;
const DELAYS = [0, 6, 12, 18, 24, 36, 48, 60, 80, 100, 130, 160, 200, 240];

export function compile(storyKey: string, seed: number, opts: CompileOpts = {}): Timeline {
  const story = STORY_BY_KEY[storyKey] ?? STORY_BY_KEY["tea-stall"];
  const baseScene = SCENES[story.scene];
  const scene = story.grade ? { ...baseScene, grade: story.grade } : baseScene;
  const cast = castStory(story, seed);
  const ids = cast.map((c) => c.id);
  const specOf: Record<string, CharSpec> = Object.fromEntries(cast.map((c) => [c.id, c.spec]));
  const prof: Record<string, Profile> = Object.fromEntries(cast.map((c) => [c.id, c.profile]));
  const names: Record<string, string> = Object.fromEntries(cast.map((c) => [c.id, c.spec.name]));
  const tpl = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => names[k] ?? k);
  const issues: Issue[] = [];
  const D: Record<string, Dims> = Object.fromEntries(cast.map((c) => [c.id, dims(c.spec)]));

  const by: Record<string, Track> = {};
  const init: Record<string, InitState> = {};
  const st: Record<string, St> = {};
  const lines: LineRec[] = [];
  const narr: NarrRec[] = [];
  const exch: ExchRec[] = [];
  const events: EventRec[] = [];
  const surface: SurfaceRec[] = [];
  const minds: MindRec[] = [];
  const sync: SyncRec[] = [];
  const gHist: Record<string, GestureName[]> = {};
  const lastReact: Record<string, ReactKind | undefined> = {};
  const usedReact: { kind: ReactKind; f: number }[] = [];
  let pidCounter = 1;
  let cueIdx = 0;
  const openHold: Record<number, HoldRec> = {};
  const audio = opts.audio;
  const pending = new Set<string>(); // par-siblings whose walk is not planned yet: they will yield / reroute when they are planned

  const sc = (id: string, p: Pt) => depthScale(scene, p.y) * specOf[id].scale;
  const clampY = (y: number) => clamp(y, scene.floor.y0 - 6, scene.floor.y1);

  // ── holds / hands
  const addHold = (who: string, kind: PropKind, hand: Hand | "both", f0: number, pid?: number): Item => {
    const item: Item = { pid: pid ?? pidCounter++, kind, hand };
    const rec: HoldRec = { who, pid: item.pid, kind, hand, f0, f1: Infinity };
    by[who].holds.push(rec);
    openHold[item.pid] = rec;
    st[who].inv.push(item);
    return item;
  };
  const closeHold = (who: string, item: Item, f: number) => {
    openHold[item.pid].f1 = f;
    st[who].inv = st[who].inv.filter((i) => i.pid !== item.pid);
  };
  const occupied = (who: string): Set<Hand> => {
    const o = new Set<Hand>();
    for (const i of st[who].inv) {
      if (PROP_INFO[i.kind].mode === "one") o.add(i.hand as Hand);
      else {
        o.add("L");
        o.add("R");
      }
    }
    return o;
  };
  const other = (h: Hand): Hand => (h === "L" ? "R" : "L");
  const pickHand = (who: string, kind: PropKind, prefer?: Hand): Hand | "both" => {
    const info = PROP_INFO[kind];
    if (info.mode !== "one") return "both";
    const occ = occupied(who);
    const dom = prof[who].dominant;
    const pref = prefer ?? (info.role === "dom" ? dom : info.role === "off" ? other(dom) : info.pref);
    if (!occ.has(pref)) return pref;
    if (!occ.has(other(pref))) return other(pref);
    issues.push({ level: "error", msg: `${names[who]}-র দুই হাতই ব্যস্ত, তবু "${info.label}" নিতে হচ্ছে` });
    return pref;
  };

  // ── initial state
  for (const c of cast) {
    by[c.id] = { moves: [], posts: [], holds: [], looks: [], emos: [], gests: [], reacts: [], uses: [], reaches: [], leans: [] };
    gHist[c.id] = [];
    const spot = scene.spots.find((s) => s.id === c.spot);
    if (!spot) {
      issues.push({ level: "error", msg: `"${c.id}": স্পট "${c.spot}" এই দৃশ্যে নেই` });
      continue;
    }
    const sit = spot.kind === "sit";
    const seat = spot.seatH ?? 0;
    const stand = standPointFor(scene, spot, D[c.id].w, c.spec.scale * depthScale(scene, spot.y));
    st[c.id] = { pos: { x: spot.x, y: spot.y }, sit, spot, visible: !c.hidden, floats: !!spot.floats, inv: [], seat, stand };
    init[c.id] = { pos: { x: spot.x, y: spot.y }, sit, seat, spot, appear: c.hidden ? 99999 : 0, floats: !!spot.floats, stand };
    for (const p of c.props) addHold(c.id, p, pickHand(c.id, p), -1);
  }
  const addEmo = (who: string, f: number, emo: Emotion, emo2?: Emotion, mix?: number) => by[who]?.emos.push({ who, f, emo, emo2, mix });
  for (const c of cast) addEmo(c.id, 0, "neutral");

  // ── spatial queries at an arbitrary frame (used for collision-aware planning)
  const ellOf = (id: string, f: number): Ell | null => {
    if (!init[id] || f < init[id].appear || pending.has(id)) return null;
    const p = trackPos(init[id], by[id].moves, f);
    const sit = sitFracAt(init[id].sit, init[id].seat, by[id].posts, f).sit;
    const e = bodyEll(p.pos.x, p.pos.y, D[id].w, sc(id, p.pos));
    return sit > 0.4 ? { ...e, rx: e.rx * 1.25, ry: e.ry * 1.2 } : e;
  };
  const soft = (e: Ell, who: string, id: string, on: boolean): Ell => {
    const m = on ? 0.3 * (prof[who].space + prof[id].space) * 0.5 * (e.ry / 16) : 0;
    return { x: e.x, y: e.y, rx: e.rx + 6 + m, ry: e.ry + 4 + m * 0.35 };
  };
  const firstConflict = (who: string, mv: MoveRec): Conflict | null => {
    const d = D[who];
    for (let f = mv.f0; f <= mv.f1 + 1; f += 2) {
      const p = mv.geo ? pointAtArc(mv.geo, arcAt(mv.geo, f)) : mv.to;
      const me = bodyEll(p.x, p.y, d.w, sc(who, p));
      for (const o of ids) {
        if (o === who) continue;
        const e = ellOf(o, f);
        if (e && ellSep(me, e, 4) < 1) return { f, ell: e, who: o };
      }
      for (const m of scene.movers ?? []) {
        const r = moverRect(m, f);
        if (ellRectSep({ ...me, rx: me.rx + 26, ry: me.ry + 12 }, r, 0) < 1) return { f, ell: { x: r.x + r.w / 2, y: r.y + r.h / 2, rx: r.w / 2, ry: r.h / 2 }, who: m.label };
      }
    }
    return null;
  };

  const buildMove = (who: string, path: Pt[], t0: number, floatsFrom: boolean, floatsTo: boolean, wait: number): MoveRec => {
    const d = D[who];
    const p = prof[who];
    const a = path[0];
    const b = path[path.length - 1];
    const sMin = Math.min(sc(who, a), sc(who, b));
    const geo: MoveGeo = makeGeo(path, t0 + 6, 6.2 * sMin * p.speed);
    const lat = (q: Pt) => (20 * d.w + 8) * sc(who, q);
    const { steps, M } = planSteps(geo, lat, 62 * d.leg * p.stepScale * sMin, p.leadFoot);
    return { who, kind: "walk", f0: t0, f1: Math.ceil(geo.t0 + geo.T), from: a, to: b, fromFloats: floatsFrom, floats: floatsTo, geo, steps, M, wait };
  };

  const riseUp = (who: string, t: number): number => {
    const s = st[who];
    if (!s.sit) return t;
    const from = { ...s.pos };
    by[who].posts.push({ who, f0: t, f1: t + 16, to: "stand", seat: s.seat, stand: s.stand });
    by[who].moves.push({ who, kind: "rise", f0: t, f1: t + 16, from, to: { ...s.stand }, fromFloats: s.floats, floats: s.floats, steps: [], M: 0, wait: 0 });
    s.sit = false;
    s.pos = { ...s.stand };
    return t + 16;
  };

  /** obstacle-aware walk: A* around furniture/people, then yield (wait) or reroute if someone/something is in the way */
  const walkTo = (who: string, dest: Pt, t: number, spot: Spot | null): number => {
    const s = st[who];
    let tt = t;
    if (s.sit) tt = riseUp(who, tt);
    if (dist(s.pos, dest) < 4) {
      s.spot = spot;
      return tt;
    }
    const floatsDest = !!spot?.floats;
    const direct = s.floats || floatsDest;
    const sc1 = sc(who, dest);
    const d = D[who];
    const o = { rx: 44 * d.w * sc1, ry: 16 * sc1 };
    const start = { ...s.pos };
    let best: { mv: MoveRec; conf: Conflict | null } | null = null;
    let firstBlock: string | null = null;
    outer: for (const delay of DELAYS) {
      const t0 = tt + delay;
      for (const softOn of [true, false]) {
        const extra: Ell[] = [];
        for (let it = 0; it < 3; it++) {
          const dyn: Ell[] = [];
          for (const id of ids) {
            if (id === who) continue;
            for (const dt of [0, 36]) {
              const e = ellOf(id, t0 + dt);
              if (e) dyn.push(soft(e, who, id, softOn));
            }
          }
          const path = findPath(scene, start, dest, { ...o, dyn: dyn.concat(extra), direct });
          if (!path) break;
          const mv = buildMove(who, path, t0, s.floats, floatsDest, delay);
          const c = firstConflict(who, mv);
          if (!c) {
            best = { mv, conf: null };
            break outer;
          }
          if (delay === 0 && !firstBlock) firstBlock = c.who;
          if (!best || (best.conf && c.f > best.conf.f)) best = { mv, conf: c };
          if (direct) break;
          extra.push({ x: c.ell.x, y: c.ell.y, rx: c.ell.rx + 10, ry: c.ell.ry + 8 });
        }
      }
    }
    if (!best) {
      issues.push({ level: "error", msg: `${names[who]}: কোনো পথই পাওয়া গেল না — দাঁড়িয়ে অপেক্ষা করছে` });
      s.spot = spot;
      return tt + 20;
    }
    let mv = best.mv;
    if (best.conf) {
      // no safe route: stop before the obstacle and wait, and let the validator report it
      const c = best.conf;
      const g = mv.geo!;
      const sc2 = clamp(arcAt(g, c.f - 8) - 36, 0, g.len);
      const bl = names[c.who] ?? c.who;
      issues.push({ level: "error", msg: `${names[who]}-র নিরাপদ পথ নেই — ${bl} আটকে আছে; সে ${Math.round(sc2)}px গিয়ে থেমে অপেক্ষা করছে` });
      if (sc2 < 12) {
        s.spot = spot;
        return tt + 20;
      }
      const pts: Pt[] = [g.path[0]];
      for (let i = 1; i < g.path.length; i++) if (g.cum[i] < sc2) pts.push(g.path[i]);
      pts.push(pointAtArc(g, sc2));
      mv = buildMove(who, pts, mv.f0, s.floats, false, mv.wait);
    }
    if (mv.wait > 0) {
      if (firstBlock && ids.includes(firstBlock)) by[who].looks.push({ who, f0: tt + 2, f1: mv.f0 + 4, target: firstBlock, why: "yield" });
      minds.push({ who, f0: tt, f1: mv.f0, goal: "পথ খালি হওয়ার অপেক্ষা (yield)", attention: firstBlock, role: "yielding" });
    }
    by[who].moves.push(mv);
    minds.push({ who, f0: mv.f0, f1: mv.f1, goal: "হেঁটে যাচ্ছে", attention: null, role: "mover" });
    s.pos = { ...mv.to };
    s.floats = mv.floats;
    s.spot = spot;
    return mv.f1;
  };

  const sitDown = (who: string, spot: Spot, t: number): number => {
    const s = st[who];
    let tt = t;
    const stand = standPointFor(scene, spot, D[who].w, sc(who, { x: spot.x, y: spot.y }));
    if (s.sit && s.spot?.id === spot.id) return tt;
    if (s.sit) tt = riseUp(who, tt);
    if (dist(s.pos, stand) > 6) tt = walkTo(who, stand, tt, spot.floats ? spot : null);
    const target = { x: spot.x, y: spot.y };
    by[who].moves.push({ who, kind: "sit", f0: tt, f1: tt + 18, from: { ...s.pos }, to: target, fromFloats: !!spot.floats, floats: !!spot.floats, steps: [], M: 0, wait: 0 });
    by[who].posts.push({ who, f0: tt, f1: tt + 18, to: "sit", spot: spot.id, seat: spot.seatH ?? 50, stand: s.pos });
    s.stand = { ...s.pos };
    s.pos = target;
    s.sit = true;
    s.spot = spot;
    s.seat = spot.seatH ?? 50;
    s.floats = !!spot.floats;
    return tt + 20;
  };

  const resolveDest = (who: string, to: string | { near: string; gap?: number }): { pt: Pt; spot: Spot | null } | null => {
    if (typeof to === "string" && to.startsWith("exit:")) {
      const [nm, dy] = to.slice(5).split(":");
      const ent = scene.entrances[nm];
      if (ent) return { pt: { x: ent.x, y: dy ? clampY(Number(dy)) : ent.y }, spot: null };
      issues.push({ level: "error", msg: `walk: \"${to}\" নামে প্রস্থানপথ নেই` });
      return null;
    }
    if (typeof to === "string") {
      const sp = scene.spots.find((s) => s.id === to);
      if (sp) return { pt: { x: sp.x, y: sp.y }, spot: sp };
      issues.push({ level: "error", msg: `walk: স্পট "${to}" নেই` });
      return null;
    }
    const tg = st[to.near];
    if (!tg) {
      issues.push({ level: "error", msg: `walk: "${to.near}" নামে কেউ নেই` });
      return null;
    }
    const avg = (sc(who, st[who].pos) + sc(to.near, tg.pos)) / 2;
    // respect both people's personal-space preference (blueprint §2-B)
    const minGap = 44 * (D[who].w + D[to.near].w) * avg + 0.5 * (prof[who].space + prof[to.near].space) * avg;
    const gap = Math.max(to.gap ?? 230 * avg, minGap);
    const side = st[who].pos.x >= tg.pos.x ? 1 : -1;
    return { pt: { x: tg.pos.x + side * gap, y: clampY(tg.pos.y + (tg.sit ? 40 : 24)) }, spot: null };
  };

  const isActor = (n: string) => ids.includes(n);
  const visibleOthers = (who: string) => ids.filter((i) => i !== who && st[i]?.visible);

  // ── reach geometry (compile-time estimate of where a hand can go)
  const shoulderWorldY = (who: string, p: Pt, sit: boolean, seat: number) => {
    const d = D[who];
    const s = sc(who, p);
    const P = sit ? sitPelvis(seat / s) : standPelvis(d);
    return p.y - (P + TORSO * d.torso) * s;
  };
  /** make sure a target can really be reached; walk closer if it can't (never stretch an arm) */
  const reachFix = (who: string, at: Pt, t: number, what: string): number => {
    const s = st[who];
    const sx = sc(who, s.pos);
    const d = D[who];
    const R = (UPPER + FORE) * d.arm * sx * 0.88;
    const dy = at.y - shoulderWorldY(who, s.pos, s.sit, s.seat);
    const dx = Math.max(0, Math.abs(at.x - s.pos.x) - 36 * d.w * sx);
    if (Math.hypot(dx, dy) <= R) return t;
    if (s.sit || Math.abs(dy) > R * 0.95) {
      issues.push({ level: "error", msg: `${names[who]} ${what}: লক্ষ্য নাগালের বাইরে (${s.sit ? "বসা অবস্থায়" : "উচ্চতা"})` });
      return t;
    }
    const need = 36 * d.w * sx + Math.sqrt(Math.max(0, R * R - dy * dy)) * 0.92;
    const dir = s.pos.x >= at.x ? 1 : -1;
    return walkTo(who, { x: at.x + dir * need, y: s.pos.y }, t, null);
  };

  const planGestures = (who: string, text: string, start: number, end: number, emo?: Emotion, manual?: GestureName, pointAt?: string) => {
    const occ = occupied(who);
    const free: Hand[] = (["R", "L"] as Hand[]).filter((h) => !occ.has(h));
    if (!free.length) return;
    const p = prof[who];
    const sentences = text.match(SENT) ?? [text];
    const total = sentences.reduce((n, s) => n + [...s].length, 0) || 1;
    let cursor = start;
    sentences.forEach((s, i) => {
      const len = Math.round(((end - start) * [...s].length) / total);
      const a = cursor;
      const b = cursor + len;
      cursor = b;
      const hh = gHist[who];
      const tired = !!manual && hh.length >= 2 && hh[hh.length - 1] === manual && hh[hh.length - 2] === manual; // never the same gesture three times in a row
      const useManual = manual && !tired && (i === 0 || manual === "explain" || manual === "open" || manual === "talk");
      const g = chooseGesture({ profile: p, emo, sentence: s, index: i, history: gHist[who], freeHands: free.length, glasses: specOf[who].glasses, seed: who + start, manual: useManual ? manual : undefined });
      if (!g || b - a < 12) return;
      if (hh.length >= 2 && hh[hh.length - 1] === g && hh[hh.length - 2] === g) return; // stillness instead of a robotic third repeat
      gHist[who].push(g);
      const both = g === "shrug" || g === "clap" || g === "fold";
      const handPref = p.dominant;
      const hand: Hand | "both" = both ? "both" : free.includes(handPref) && (free.length === 1 || frand(who + start, i) < 0.72) ? handPref : free[0];
      by[who].gests.push({ who, f0: a + 2, f1: b - 4, g, hand, pointAt: g === "point" ? pointAt : undefined, ph: frand(who, i + start) * 6, size: p.gestureSize });
    });
  };

  const noticeNewcomer = (newcomer: string, t: number) => {
    for (const o of visibleOthers(newcomer)) {
      const speaking = lines.some((l) => l.who === o && t >= l.start && t <= l.end);
      const lat = prof[o].reactLatency + Math.round(frand(o + newcomer, 3) * 6);
      const f0 = t + 12 + lat;
      by[o].looks.push({ who: o, f0, f1: f0 + (speaking ? 14 : 30 + Math.round(frand(o, 5) * 18)), target: newcomer, why: "notice" });
      minds.push({ who: o, f0, f1: f0 + 30, goal: "নতুন কেউ এল — দেখছে", attention: newcomer, role: "noticing" });
      if (!speaking && prof[o].expressiveness > 1) {
        let bf = f0 + 2;
        for (let k = 0; k < 4 && usedReact.some((u) => u.kind === "brow" && Math.abs(u.f - bf) < 10); k++) bf += 8;
        usedReact.push({ kind: "brow", f: bf });
        by[o].reacts.push({ who: o, kind: "brow", f0: bf, f1: bf + 20 });
      }
    }
  };

  const doRaw = (a: Action, t: number): number => {
    switch (a.t) {
      case "narrate": {
        const cue = audio?.cues[cueIdx++];
        if (cue) {
          if (t > cue.start + 2) sync.push({ what: "narration", frame: cue.start, drift: t - cue.start });
          narr.push({ f0: cue.start, f1: cue.end, text: tpl(a.text), cue: true });
          return cue.end;
        }
        const dur = a.dur ?? Math.ceil(textFrames(a.text) * 0.82) + 16;
        narr.push({ f0: t, f1: t + dur, text: tpl(a.text), cue: false });
        return t + dur;
      }
      case "say": {
        if (!st[a.who]) return t;
        const text = tpl(a.text);
        let tt = t;
        let dur = textFrames(text);
        let start = tt + 8;
        let end = start + dur;
        const cue = audio?.cues[cueIdx++];
        if (cue) {
          if (tt + 8 < cue.start) tt = cue.start - 8;
          else if (tt + 8 > cue.start + 1) sync.push({ what: `"${text.slice(0, 18)}…"`, frame: cue.start, drift: tt + 8 - cue.start });
          start = cue.start;
          end = cue.end;
          dur = end - start;
        }
        let to: string[];
        if (a.to === undefined) to = ids.filter((i) => i !== a.who && st[i]?.visible);
        else to = Array.isArray(a.to) ? a.to : [a.to];
        const rec: LineRec = { id: lines.length, who: a.who, to, start, end, text, emo: a.emo, emo2: a.emo2, mix: a.mix, visemes: visemes(text), cue: !!cue };
        lines.push(rec);
        if (a.emo) {
          addEmo(a.who, start - 4, a.emo, a.emo2, a.mix ?? 0.35);
          addEmo(a.who, end + 22, "neutral");
        }
        planGestures(a.who, text, start, end, a.emo, a.g, a.pointAt);
        minds.push({ who: a.who, f0: start, f1: end, goal: "কথা বলছে", attention: to[0] ?? null, role: "speaker" });
        const listeners = to.filter((n) => isActor(n) && st[n]?.visible);
        const sentences = text.match(SENT) ?? [text];
        const total = sentences.reduce((n, s) => n + [...s].length, 0) || 1;
        let cur = start;
        listeners.forEach((l) => {
          minds.push({ who: l, f0: start - 6, f1: end + 6, goal: "শুনছে", attention: a.who, role: "listener" });
          const pl = prof[l];
          if (pl.leanIn > 0.55 && (text.includes("?") || (a.emo && a.emo !== "neutral"))) by[l].leans.push({ who: l, f0: start + 8 + pl.reactLatency, f1: end + 8, amt: 0.35 + 0.5 * pl.leanIn, toward: a.who });
          if ((a.emo === "angry" || a.emo === "restrained-anger") && pl.temperament === "shy") by[l].leans.push({ who: l, f0: start + 6, f1: end + 10, amt: -0.55, toward: a.who });
        });
        if (a.emo === "angry" || a.emo === "joy" || a.emo === "surprised") by[a.who].leans.push({ who: a.who, f0: start, f1: end, amt: 0.4, toward: to[0] ?? a.who });
        sentences.forEach((s, i) => {
          cur += Math.round((dur * [...s].length) / total);
          listeners.forEach((l, li) => {
            const kind = listenerReaction({ profile: prof[l], speakerEmo: a.emo, sentence: s, last: i === sentences.length - 1, seed: l + text, index: i, lastKind: lastReact[l] });
            if (!kind) return;
            let f0 = cur - 9 + Math.round(prof[l].reactLatency * 0.7) + li * 5;
            // never let two listeners react with the same gesture in the same instant
            for (let k = 0; k < 4 && usedReact.some((u) => u.kind === kind && Math.abs(u.f - f0) < 9); k++) f0 += 7;
            usedReact.push({ kind, f: f0 });
            lastReact[l] = kind;
            const dur2 = { nod: 18, tilt: 38, brow: 22, smile: 36, slowblink: 16, leanin: 40, shake: 26, gasp: 22, sigh: 24, laugh: 26, startle: 18, back: 24 }[kind];
            by[l].reacts.push({ who: l, kind, f0, f1: f0 + dur2 });
          });
        });
        if (a.emo === "laugh" || a.emo === "joy") {
          listeners.forEach((l, li) => by[l].reacts.push({ who: l, kind: "laugh", f0: start + 14 + prof[l].reactLatency + li * 4, f1: end + 14 + li * 4 }));
          by[a.who].reacts.push({ who: a.who, kind: "laugh", f0: end - 22, f1: end + 12 });
        }
        if (a.emo === "surprised") listeners.forEach((l, li) => by[l].reacts.push({ who: l, kind: "gasp", f0: start + 4 + prof[l].reactLatency + li * 3, f1: start + 26 + prof[l].reactLatency + li * 3 }));
        return end + 8;
      }
      case "emote":
        addEmo(a.who, t, a.emo);
        return t;
      case "enter": {
        const s = st[a.who];
        if (!s) return t;
        const ent = scene.entrances[a.from];
        if (!ent) {
          issues.push({ level: "error", msg: `enter: "${a.from}" নামে প্রবেশপথ নেই` });
          return t;
        }
        init[a.who].appear = t;
        init[a.who].pos = { ...ent };
        init[a.who].sit = false;
        init[a.who].floats = false;
        s.pos = { ...ent };
        s.visible = true;
        s.sit = false;
        s.floats = false;
        const d = resolveDest(a.who, a.to);
        if (!d) return t;
        noticeNewcomer(a.who, t);
        return walkTo(a.who, d.pt, t, d.spot);
      }
      case "walk": {
        if (!st[a.who]) return t;
        const d = resolveDest(a.who, a.to);
        if (!d) return t;
        return walkTo(a.who, d.pt, t, d.spot);
      }
      case "sit": {
        const s = st[a.who];
        const spot = scene.spots.find((x) => x.id === a.spot);
        if (!s || !spot || spot.kind !== "sit") {
          issues.push({ level: "error", msg: `sit: "${a.spot}" বসার জায়গা নয়` });
          return t;
        }
        return sitDown(a.who, spot, t);
      }
      case "stand": {
        const s = st[a.who];
        if (!s || !s.sit) return t;
        return riseUp(a.who, t);
      }
      case "give": {
        const faceClear = (idA: string, pA: Pt, idB: string, pB: Pt) => {
          const sa = sc(idA, pA);
          const sb = sc(idB, pB);
          const hA = pA.y + headCenterY(D[idA], standPelvis(D[idA])) * sa;
          const hB = pB.y + headCenterY(D[idB], st[idB].sit ? sitPelvis(st[idB].seat / sb) : standPelvis(D[idB])) * sb;
          const r = (100 * sa * D[idA].head + 100 * sb * D[idB].head) * 0.95;
          return Math.sqrt(Math.max(0, r * r - (hA - hB) * (hA - hB)));
        };
        const A = st[a.from];
        const B = st[a.to];
        if (!A || !B) return t;
        const item = A.inv.find((i) => i.kind === a.prop);
        if (!item) {
          issues.push({ level: "error", msg: `${names[a.from]} "${PROP_INFO[a.prop].label}" দেবে, কিন্তু তার হাতে সেটা নেই` });
          return t;
        }
        let tt = t;
        const sA = sc(a.from, A.pos);
        const sB = sc(a.to, B.pos);
        const gapFor = (id: string, s: number) => {
          const d = D[id];
          const reach = (UPPER + FORE) * d.arm * s * 0.8;
          const o = 50 * d.w * s * 0.9;
          const dv = 70 * s;
          return o + Math.sqrt(Math.max(0, reach * reach - dv * dv));
        };
        const gap = Math.min(250 * ((sA + sB) / 2), 2 * Math.min(gapFor(a.from, sA), gapFor(a.to, sB)));
        const by2 = a.by ?? "giver";
        if (by2 !== "none") {
          const mover = by2 === "giver" ? a.from : a.to;
          const otherId = by2 === "giver" ? a.to : a.from;
          const mv = st[mover];
          const ot = st[otherId];
          const keepY = !!(ot.spot?.counter || mv.spot?.counter);
          if (Math.abs(mv.pos.x - ot.pos.x) > gap * 1.08 || (!keepY && Math.abs(mv.pos.y - ot.pos.y) > 90)) {
            if (mv.sit) issues.push({ level: "warn", msg: `${names[mover]} বসা অবস্থায় হাতবদলের জন্য এগোতে পারছে না` });
            else {
              const side = mv.pos.x >= ot.pos.x ? 1 : -1;
              const dest = { x: ot.pos.x + side * gap, y: clampY(!keepY && Math.abs(mv.pos.y - ot.pos.y) > 90 ? ot.pos.y + 14 : mv.pos.y) };
              tt = walkTo(mover, dest, tt, null);
            }
          }
        }
        // both arms must really reach the contact point – if the two shoulders are too far apart, the mobile partner steps closer
        const recvHand0 = pickHand(a.to, a.prop, A.pos.x > B.pos.x ? "R" : "L");
        const sideOf = (h: Hand | "both", pos: Pt, other2: Pt): 1 | -1 => (h === "both" ? (other2.x >= pos.x ? 1 : -1) : h === "R" ? 1 : -1);
        const geoShoulders = (pA: Pt = A.pos, pB: Pt = B.pos) => {
          const sa = sc(a.from, pA);
          const sb = sc(a.to, pB);
          const offA = 36 * D[a.from].w * sa;
          const offB = 36 * D[a.to].w * sb;
          const RA = (UPPER + FORE) * D[a.from].arm * sa;
          const RB = (UPPER + FORE) * D[a.to].arm * sb;
          // the REAL hands decide which shoulder is used (a right hand across the body reaches less far)
          const sA = sideOf(item.hand, pA, pB);
          const sB2 = sideOf(recvHand0, pB, pA);
          const shA = { x: pA.x + sA * offA * 1.3, y: shoulderWorldY(a.from, pA, A.sit, A.seat) };
          const shB = { x: pB.x + sB2 * offB * 1.3, y: shoulderWorldY(a.to, pB, B.sit, B.seat) };
          return { shA, shB, RA, RB, offA, offB, sa, sb };
        };
        let gs = geoShoulders();
        const lim = (g2: typeof gs) => 0.9 * (g2.RA + g2.RB);
        if (dist(gs.shA, gs.shB) > lim(gs)) {
          const cands = [a.to, a.from].filter((id) => !st[id].sit && !st[id].spot?.counter);
          const mover = cands[0];
          if (mover) {
            const fixedId = mover === a.to ? a.from : a.to;
            const side = st[mover].pos.x >= st[fixedId].pos.x ? 1 : -1;
            search: for (const kf of [1, 0.8, 0.62, 0]) for (const dyOff of [0, 36, 72]) {
              for (let dx = 0; dx <= 440; dx += 6) {
                const np = { x: st[fixedId].pos.x + side * dx, y: clampY(st[mover].pos.y + dyOff) };
                if (pointBlocked(scene, np, { rx: 44 * D[mover].w * sc(mover, np), ry: 16 * sc(mover, np), dyn: [] }, [])) continue;
                // never stand so close that one face hides the other (e.g. customer right in front of a counter seller)
                if (dx < kf * faceClear(mover, np, fixedId, st[fixedId].pos)) continue;
                // a seated partner: never stand inside the seated body either
                if (st[fixedId].sit && dx < 44 * (D[mover].w + D[fixedId].w) * ((sc(mover, np) + sc(fixedId, st[fixedId].pos)) / 2) + 14) continue;
                const t2 = mover === a.to ? geoShoulders(A.pos, np) : geoShoulders(np, B.pos);
                if (dist(t2.shA, t2.shB) <= lim(t2) * 0.97) {
                  tt = walkTo(mover, np, tt, null);
                  gs = geoShoulders();
                  break search;
                }
              }
            }
          }
          if (dist(gs.shA, gs.shB) > lim(gs) * 1.06) issues.push({ level: "error", msg: `${names[a.from]} ও ${names[a.to]}-র হাতবদল: দুজনের কাঁধ এত দূরে যে হাত পৌঁছায় না` });
        }
        const pa = A.pos;
        const pb = B.pos;
        const tA = gs.RA / (gs.RA + gs.RB);
        const M: Pt = { x: gs.shA.x + (gs.shB.x - gs.shA.x) * tA, y: gs.shA.y + (gs.shB.y - gs.shA.y) * tA + 14 * ((gs.sa + gs.sb) / 2) };
        void pa;
        void pb;
        const f0 = tt + 2;
        const fT = f0 + 18;
        const f1 = fT + 16;
        closeHold(a.from, item, fT);
        const nearHand: Hand = A.pos.x > B.pos.x ? "R" : "L";
        const recvHand = recvHand0;
        void nearHand;
        addHold(a.to, a.prop, recvHand, fT, item.pid);
        exch.push({ from: a.from, to: a.to, kind: a.prop, pid: item.pid, f0, fT, f1, M, giverHand: item.hand, recvHand });
        by[a.from].looks.push({ who: a.from, f0: f0 - 6, f1: f1 + 4, target: a.to, why: "handoff" });
        by[a.to].looks.push({ who: a.to, f0: f0 - 4, f1: f1 + 4, target: a.from, why: "handoff" });
        return f1;
      }
      case "take": {
        const s = st[a.who];
        if (!s) return t;
        let at: Pt | undefined = scene.points[a.from];
        let rest: SurfaceRec | undefined;
        if (a.from === "floor") {
          rest = [...surface].reverse().find((r) => r.kind === a.prop && r.f1 === Infinity);
          at = rest?.at;
        } else rest = surface.find((r) => r.kind === a.prop && r.f1 === Infinity && at && dist(r.at, at) < 40);
        if (!at) {
          issues.push({ level: "error", msg: `take: "${a.from}" নামে বিন্দু নেই` });
          return t;
        }
        let tt = reachFix(a.who, at, t, `"${PROP_INFO[a.prop].label}" নিতে`);
        const hand = pickHand(a.who, a.prop, at.x >= s.pos.x ? "R" : "L");
        const f0 = tt;
        const fT = tt + 16;
        const f1 = tt + 34;
        by[a.who].reaches.push({ who: a.who, hand: hand === "both" ? "R" : hand, kind: rest ? "pick" : "take", f0, fT, f1, at, prop: a.prop, pid: rest?.pid });
        if (rest) rest.f1 = fT;
        addHold(a.who, a.prop, hand, fT, rest?.pid);
        if (scene.points[a.from]) by[a.who].looks.push({ who: a.who, f0: f0 - 4, f1: fT + 4, target: a.from, why: "task" });
        return f1;
      }
      case "put": {
        const s = st[a.who];
        const item = s?.inv.find((i) => i.kind === a.prop);
        const at0 = scene.points[a.at];
        if (!s || !item || !at0) {
          issues.push({ level: "error", msg: `put: ${names[a.who]} "${PROP_INFO[a.prop].label}" রাখতে পারছে না (জিনিস বা জায়গা নেই)` });
          return t;
        }
        const at = at0;
        const tt = reachFix(a.who, at, t, `"${PROP_INFO[a.prop].label}" রাখতে`);
        const f0 = tt;
        const fT = tt + 18;
        const f1 = tt + 34;
        by[a.who].reaches.push({ who: a.who, hand: item.hand === "both" ? "R" : (item.hand as Hand), kind: "put", f0, fT, f1, at, prop: a.prop, pid: item.pid });
        closeHold(a.who, item, fT);
        surface.push({ pid: item.pid, kind: a.prop, at, f0: fT, f1: Infinity });
        by[a.who].looks.push({ who: a.who, f0: f0 - 4, f1: fT + 6, target: a.at, why: "task" });
        return f1;
      }
      case "drop": {
        const s = st[a.who];
        const item = s?.inv.find((i) => i.kind === a.prop);
        if (!s || !item) {
          issues.push({ level: "error", msg: `drop: ${names[a.who]}-র হাতে "${PROP_INFO[a.prop].label}" নেই` });
          return t;
        }
        const face = specOf[a.who].gender === "f" ? 1 : -1;
        const at = { x: s.pos.x + face * 34 * sc(a.who, s.pos), y: s.pos.y + 6 };
        closeHold(a.who, item, t + 4);
        surface.push({ pid: item.pid, kind: a.prop, at, f0: t + 4, f1: Infinity, fallFrom: { who: a.who, hand: item.hand === "both" ? "R" : (item.hand as Hand) } });
        by[a.who].reacts.push({ who: a.who, kind: "startle", f0: t + 4, f1: t + 22 });
        by[a.who].looks.push({ who: a.who, f0: t + 8, f1: t + 40, target: "floor-drop-" + item.pid, why: "dropped" });
        for (const o of visibleOthers(a.who)) {
          const f0 = t + 8 + prof[o].reactLatency;
          by[o].looks.push({ who: o, f0, f1: f0 + 28, target: a.who, why: "heard-drop" });
          by[o].reacts.push({ who: o, kind: "startle", f0, f1: f0 + 18 });
        }
        return t + 22;
      }
      case "use": {
        const kindMap = { drink: "cup", wipe: "towel", count: "money" } as const;
        const item = st[a.who]?.inv.find((i) => i.kind === kindMap[a.kind]);
        if (!item) {
          issues.push({ level: "error", msg: `${names[a.who]}-র হাতে "${PROP_INFO[kindMap[a.kind]].label}" নেই (${a.kind})` });
          return t;
        }
        const dur = a.kind === "drink" ? 70 : a.kind === "wipe" ? 80 : 40;
        by[a.who].uses.push({ who: a.who, kind: a.kind, hand: item.hand === "both" ? "R" : (item.hand as Hand), f0: t, f1: t + dur });
        minds.push({ who: a.who, f0: t, f1: t + dur, goal: a.kind, attention: null, role: "task" });
        return t + dur;
      }
      case "eat": {
        const plate = st[a.who]?.inv.find((i) => i.kind === "plate");
        if (!plate || plate.hand === "both") {
          issues.push({ level: "error", msg: `${names[a.who]} খাবে, কিন্তু হাতে থালা নেই` });
          return t;
        }
        const eatHand = other(plate.hand as Hand);
        if (occupied(a.who).has(eatHand)) issues.push({ level: "error", msg: `${names[a.who]}-র খাওয়ার হাত খালি নেই` });
        const bites = a.bites ?? 2;
        const dur = bites * 78 + 10;
        by[a.who].uses.push({ who: a.who, kind: "eat", hand: eatHand, other: plate.hand as Hand, f0: t, f1: t + dur, bites });
        minds.push({ who: a.who, f0: t, f1: t + dur, goal: "খাচ্ছে", attention: null, role: "task" });
        return t + dur;
      }
      case "write": {
        const nb = st[a.who]?.inv.find((i) => i.kind === "notebook");
        const pen = st[a.who]?.inv.find((i) => i.kind === "pen");
        if (!nb || !pen || nb.hand === "both" || pen.hand === "both" || nb.hand === pen.hand) {
          issues.push({ level: "error", msg: `${names[a.who]} লিখবে, কিন্তু দুই হাতে খাতা-কলম ঠিকমতো নেই` });
          return t;
        }
        const dur = a.dur ?? 130;
        by[a.who].uses.push({ who: a.who, kind: "write", hand: pen.hand as Hand, other: nb.hand as Hand, f0: t, f1: t + dur });
        minds.push({ who: a.who, f0: t, f1: t + dur, goal: "লিখছে", attention: null, role: "task" });
        return t + dur;
      }
      case "door": {
        const s = st[a.who];
        const at = scene.points.handle;
        if (!s || !at) {
          issues.push({ level: "error", msg: `door: এই দৃশ্যে দরজার হাতল-বিন্দু ("handle") নেই` });
          return t;
        }
        const tt = reachFix(a.who, at, t, "দরজার হাতল ধরতে");
        const hand = pickHand(a.who, "stick", at.x >= s.pos.x ? "R" : "L");
        const h: Hand = hand === "both" ? "R" : hand;
        const fT = tt + 16;
        by[a.who].reaches.push({ who: a.who, hand: h, kind: "door", f0: tt, fT, f1: tt + 34, at });
        events.push({ name: a.op === "open" ? "door-open" : "door-close", f: fT + 2 });
        return tt + 40;
      }
      case "react":
        by[a.who]?.reacts.push({ who: a.who, kind: a.kind, f0: t, f1: t + (a.dur ?? 24) });
        return t;
      case "look":
        by[a.who]?.looks.push({ who: a.who, f0: t, f1: t + a.dur, target: a.at, why: "script" });
        return t;
      case "event": {
        events.push({ name: a.name, f: t });
        const dur = { blackout: 18, candle: 20, lights: 18, "door-open": 14, "door-close": 22, thunder: 22 }[a.name];
        const src = a.name === "thunder" ? scene.points.sky : a.name === "door-open" ? scene.points.door : a.name === "blackout" ? scene.points.lamp ?? scene.points.tv : undefined;
        if (src && a.name !== "candle" && a.name !== "lights" && a.name !== "door-close") {
          const key = Object.keys(scene.points).find((k) => scene.points[k] === src);
          for (const o of visibleOthers("")) {
            const f0 = t + 3 + prof[o].reactLatency + Math.round(frand(o + a.name, t) * 5);
            if (key) by[o].looks.push({ who: o, f0, f1: f0 + 30, target: key, why: a.name });
            if (a.name === "thunder") by[o].reacts.push({ who: o, kind: "startle", f0, f1: f0 + 20 });
          }
        }
        return t + dur;
      }
      case "wait":
        return t + a.frames;
      case "bg": {
        // acting that runs alongside the audio without holding the script clock (each actor still finishes its own chain first)
        doA({ t: "par", actions: a.actions }, t);
        return t;
      }
      case "cue": {
        const c = audio?.cues[cueIdx];
        return c ? Math.max(t, c.start + (a.off ?? 0)) : t;
      }
      case "gesture": {
        if (!st[a.who]) return t;
        const occ = occupied(a.who);
        const free: Hand[] = (["R", "L"] as Hand[]).filter((h) => !occ.has(h));
        const both = a.g === "shrug" || a.g === "clap" || a.g === "fold";
        if (!free.length || (both && free.length < 2)) return t;
        const hand: Hand | "both" = both ? "both" : free.includes(prof[a.who].dominant) ? prof[a.who].dominant : free[0];
        by[a.who].gests.push({ who: a.who, f0: t, f1: t + (a.dur ?? 50), g: a.g, hand, pointAt: a.g === "point" ? a.pointAt : undefined, ph: frand(a.who, t) * 6, size: prof[a.who].gestureSize });
        return t;
      }
      case "par": {
        const movers = a.actions.filter((x) => x.t === "walk" || x.t === "enter").map((x) => (x as { who: string }).who);
        movers.forEach((m) => pending.add(m));
        const ends = a.actions.map((x) => {
          if (x.t === "walk" || x.t === "enter") pending.delete((x as { who: string }).who);
          return doA(x, t);
        });
        movers.forEach((m) => pending.delete(m));
        return Math.max(t, ...ends);
      }
      case "seq": {
        let tt = t;
        for (const x of a.actions) tt = doA(x, tt);
        return tt;
      }
      default:
        return t;
    }
  };

  // per-actor "busy until": an actor never starts a new movement before the previous one is over
  const busy: Record<string, number> = {};
  const whoOf = (a: Action): string[] => {
    if (a.t === "give") return [a.from, a.to];
    if (a.t === "walk" || a.t === "enter" || a.t === "sit" || a.t === "stand" || a.t === "take" || a.t === "put" || a.t === "use" || a.t === "eat" || a.t === "write" || a.t === "door" || a.t === "drop") return [a.who];
    return [];
  };
  const doA = (a: Action, t: number): number => {
    const ws = whoOf(a);
    const t0 = ws.length ? Math.max(t, ...ws.map((w) => busy[w] ?? 0)) : t;
    const r = doRaw(a, t0);
    for (const w of ws) busy[w] = Math.max(busy[w] ?? 0, r);
    return r;
  };

  let t = audio ? 2 : 12;
  for (const b of story.beats) t = doA(b, t);
  const duration = Math.max(t + 44, audio?.durationFrames ?? 0);
  if (audio && cueIdx < audio.cues.length) issues.push({ level: "warn", msg: `অডিওতে ${audio.cues.length - cueIdx}টি বাড়তি বাক্য-অংশ আছে, স্ক্রিপ্টে নেই` });
  if (audio && cueIdx > audio.cues.length) issues.push({ level: "error", msg: `অডিওতে ${cueIdx - audio.cues.length}টি সংলাপের জন্য সময়-চিহ্ন নেই — সেগুলো আনুমানিক সময়ে চলছে` });

  // default gaze partner = nearest other actor present at the start
  const defTarget: Record<string, string> = {};
  for (const id of ids) {
    const mine = init[id]?.pos ?? { x: 0, y: 0 };
    let bestId = ids.find((x) => x !== id) ?? id;
    let bd = Infinity;
    for (const o of ids) {
      if (o === id) continue;
      const dd = Math.abs((init[o]?.pos.x ?? 0) - mine.x);
      if (dd < bd) {
        bd = dd;
        bestId = o;
      }
    }
    defTarget[id] = bestId;
  }

  const tl: Timeline = { story, scene, seed, cast, names, profiles: prof, duration, lines, narr, exch, events, init, dims: D, by, camera: [], issues, defTarget, surface, minds, sync, audio, recomposed: 0 };
  tl.camera = buildCamera(tl);
  return tl;
}

export { SEAT_FOOT_X };
