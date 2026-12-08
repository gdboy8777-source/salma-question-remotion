import type { Pt } from "./types";
import type { Timeline } from "./timeline";
import { ActorFrame, actorFrame, bubbleWindow, feetAt, handWorldOf, headWorld, frameOf, geo, surfaceAt } from "./perform";
import { cameraAt } from "./camera";
import { cameraProject, faceRect, layoutBubbles } from "./bubbles";
import { solveArms, solveLegs, mouthLocal } from "./rig";
import { UPPER, FORE, headCenterY } from "./skeleton";
import { PEN_TIP, pageWorld } from "./perform";
import { bodyEll, ellRectSep, ellSep, moverRect } from "./nav";
import { dist } from "./math";
import { subtitleRows } from "./audio";

export type Severity = "critical" | "major" | "minor";
export interface Violation {
  sev: Severity;
  check: string;
  msg: string;
  frame?: number;
}
export interface Check {
  id: string;
  title: string;
  hint: string;
  status: "pass" | "warn" | "fail";
  detail: string[];
  violations: Violation[];
}
export interface Report {
  checks: Check[];
  violations: Violation[];
  critical: number;
  major: number;
  minor: number;
  ready: boolean;
  fails: number; // = critical (kept for the UI)
  warns: number;
  score: number;
}

class Bag {
  v: Violation[] = [];
  private runs = new Map<string, { last: number; idx: number }>();
  constructor(private check: string) {}
  add(sev: Severity, msg: string, frame?: number) {
    this.v.push({ sev, check: this.check, msg, frame });
  }
  /** collapse consecutive frames of the same problem into ONE violation (counts real incidents, not frames) */
  run(key: string, sev: Severity, msg: string, frame: number, gap = 7) {
    const r = this.runs.get(key);
    if (r && frame - r.last <= gap) {
      r.last = frame;
      this.v[r.idx].msg = msg + ` (ফ্রেম ${this.v[r.idx].frame}–${frame})`;
      return;
    }
    this.v.push({ sev, check: this.check, msg: msg + ` (ফ্রেম ${frame})`, frame });
    this.runs.set(key, { last: frame, idx: this.v.length - 1 });
  }
}

const mk = (id: string, title: string, hint: string, bag: Bag, okNote = "সব ঠিক আছে"): Check => {
  const worst = bag.v.some((x) => x.sev === "critical") ? "fail" : bag.v.length ? "warn" : "pass";
  const tag = { critical: "✗ [Critical] ", major: "! [Major] ", minor: "· [Minor] " };
  return { id, title, hint, status: worst, detail: bag.v.length ? bag.v.map((x) => tag[x.sev] + x.msg) : [okNote], violations: bag.v };
};

export function validate(tl: Timeline, opts: { step?: number } = {}): Report {
  const step = opts.step ?? 2;
  const scene = tl.scene;
  const ids = tl.cast.map((c) => c.id);
  const name = (id: string) => tl.names[id];
  const checks: Check[] = [];
  const frames: number[] = [];
  for (let f = 4; f < tl.duration; f += step) frames.push(f);
  const alive = (id: string, f: number) => f >= tl.init[id].appear + 4;

  // 1 ─ reason to exist
  {
    const bag = new Bag("exist");
    const notes: string[] = [];
    for (const c of tl.cast) {
      const spot = scene.spots.find((s) => s.id === c.spot);
      if (!spot) {
        bag.add("critical", `${name(c.id)}: স্পট "${c.spot}" নেই`);
        continue;
      }
      const ok = spot.roles.includes("*") || spot.roles.some((r) => c.spec.tags.includes(r));
      if (!ok) bag.add("major", `${name(c.id)} (${c.spec.archetypeLabel}) এই জায়গায় থাকার যুক্তি নেই: "${spot.why}"`);
      else notes.push(`${name(c.id)} (${c.spec.archetypeLabel}) — ${spot.why}`);
    }
    const ch = mk("exist", "প্রত্যেকের থাকার যুক্তি আছে", "প্রতিটি চরিত্র তার ভূমিকার সঙ্গে মানানসই জায়গায় থাকে।", bag);
    if (!bag.v.length) ch.detail = notes;
    checks.push(ch);
  }

  // 2 ─ bodies never intersect (full footprint, every frame, also while moving)
  {
    const bag = new Bag("bodies");
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const A = ids[i];
        const B = ids[j];
        for (const f of frames) {
          if (!alive(A, f) || !alive(B, f)) continue;
          const ga = geo(tl, A, f);
          const gb = geo(tl, B, f);
          const ea = bodyEll(ga.x, ga.ry, tl.dims[A].w, ga.s);
          const eb = bodyEll(gb.x, gb.ry, tl.dims[B].w, gb.s);
          const sa = ga.sit > 0.4 ? 1.2 : 1;
          const sb = gb.sit > 0.4 ? 1.2 : 1;
          if (ellSep({ ...ea, rx: ea.rx * sa }, { ...eb, rx: eb.rx * sb }, 0) < 1) bag.run(`${A}${B}`, "critical", `${name(A)} ↔ ${name(B)}-র শরীর একটার ভেতর আরেকটা ঢুকেছে`, f);
          // personal space: lingering too close without an exchange
          const inEx = tl.exch.some((e) => ((e.from === A && e.to === B) || (e.from === B && e.to === A)) && f >= e.f0 - 30 && f <= e.f1 + 30);
          const still = !ga.moving && !gb.moving;
          const m = 0.25 * (tl.profiles[A].space + tl.profiles[B].space) * ((ga.s + gb.s) / 2);
          if (!inEx && still && ellSep(ea, eb, m) < 1) bag.run(`ps${A}${B}`, "minor", `${name(A)} ↔ ${name(B)} একে-অপরের ব্যক্তিগত দূরত্বের ভেতরে`, f, 40);
          // a face hidden behind the other body while both stand still
          if (still) {
            const ha = headWorld(tl, A, f);
            const hb = headWorld(tl, B, f);
            const ra = 100 * ga.s * tl.dims[A].head;
            const rb = 100 * gb.s * tl.dims[B].head;
            if (dist(ha, hb) < (ra + rb) * 0.9) bag.run(`face${A}${B}`, "major", `${name(A)} ↔ ${name(B)}-র মুখ একটার ওপর আরেকটা`, f);
          }
        }
      }
    checks.push(mk("bodies", "কারও শরীর কারও ভেতরে ঢোকে না (পুরো ফুটপ্রিন্ট, চলার সময়ও)", "প্রতি ২ ফ্রেমে প্রতিটা জোড়ার মেঝে-উপবৃত্ত (শরীরের পুরো মাপ) মেলানো হয়; হাঁটছে বলে ছাড় নেই।", bag));
  }

  // 3 ─ furniture, walls, vehicles
  {
    const bag = new Bag("obstacles");
    const insideSpotZone = (p: Pt) => scene.spots.some((s) => dist(p, s) < 72 && scene.blocked.some((r) => s.x > r.x && s.x < r.x + r.w && s.y > r.y && s.y < r.y + r.h));
    for (const id of ids) {
      for (const f of frames) {
        if (!alive(id, f)) continue;
        const g = geo(tl, id, f);
        const e = bodyEll(g.x, g.ry, tl.dims[id].w, g.s);
        if (g.sit < 0.2 && !insideSpotZone({ x: g.x, y: g.ry }) && !(g.moving && g.moving.kind === "rise")) {
          const bad = scene.blocked.find((r) => ellRectSep(e, r, 6) < 0.97);
          if (bad && !g.moving?.floats) bag.run(`blk${id}`, "critical", `${name(id)} আসবাব/দেয়ালের ভেতর দিয়ে গেছে`, f);
        }
        for (const m of scene.movers ?? []) {
          if (ellRectSep(e, moverRect(m, f), 0) < 1) bag.run(`mv${id}${m.id}`, "critical", `${name(id)} ${m.label}-র ভেতর দিয়ে হেঁটেছে`, f);
        }
      }
    }
    checks.push(mk("obstacles", "আসবাব, দেয়াল ও চলন্ত যানবাহনের ভেতর কেউ ঢোকে না", "প্রতিটা দৃশ্যের blocked আয়তক্ষেত্র ও চলন্ত যানের (প্রতি-ফ্রেম) পায়ের ছাপ শরীরের উপবৃত্তের সাথে মেলানো হয়।", bag));
  }

  // 4 ─ floor + path honesty
  {
    const bag = new Bag("floor");
    for (const id of ids) {
      for (const f of frames) {
        if (!alive(id, f)) continue;
        const g = geo(tl, id, f);
        if (g.moving?.floats || g.x < scene.bounds.x0 - 160 || g.x > scene.bounds.x1 + 160) continue;
        const onSpot = scene.spots.some((s) => Math.abs(s.x - g.x) < 70 && Math.abs(s.y - g.ry) < 70);
        if (!onSpot && (g.ry < scene.floor.y0 - 14 || g.ry > scene.floor.y1 + 14)) bag.run(`fl${id}`, "major", `${name(id)} মেঝের বাইরে হাঁটছে`, f);
      }
    }
    for (const id of ids) for (const m of tl.by[id].moves) if (m.wait > 0) bag.add("minor", `${name(id)} পথ খালি হওয়ার জন্য ${m.wait} ফ্রেম অপেক্ষা করেছে (yield) — স্বাভাবিক আচরণ, শুধু নথিবদ্ধ`, m.f0);
    checks.push(mk("floor", "সবাই মেঝেতে (বা নিজের স্পটে) দাঁড়িয়ে; পথ না পেলে অপেক্ষা", "পা মেঝের সীমা ছাড়ায় না; অপেক্ষা করলে সেটাও নথিবদ্ধ থাকে।", bag));
  }

  // 5 ─ grounded feet: no sliding, no floating, no stretched legs
  {
    const bag = new Bag("feet");
    for (const id of ids) {
      let prev: ReturnType<typeof feetAt> | null = null;
      for (let f = 6; f < tl.duration; f++) {
        if (!alive(id, f)) {
          prev = null;
          continue;
        }
        const cur = feetAt(tl, id, f);
        if (prev) {
          for (const S of ["L", "R"] as const) {
            const a = prev.feet[S];
            const b = cur.feet[S];
            if (a.planted && b.planted && a.lift === 0 && b.lift === 0) {
              const dx = Math.hypot(b.wx - a.wx, b.wy - a.wy);
              const floatMove = cur.g.y - cur.g.ry - (prev.g.y - prev.g.ry);
              if (Math.abs(dx - Math.abs(floatMove)) > 0.9 && dx > 0.9) bag.run(`slide${id}${S}`, "critical", `${name(id)}-র ${S === "L" ? "বাঁ" : "ডান"} পা মাটিতে পোঁতা অবস্থায় পিছলে গেছে (${dx.toFixed(1)}px/ফ্রেম)`, f, 3);
            }
          }
        }
        if (f % 3 === 0) {
          const a = {
            d: tl.dims[id],
            px: 0,
            P: cur.g.P,
            sit: cur.g.sit,
            sitFace: tl.init[id].spot.face,
            face: 1 as const,
            feet: cur.feet,
          };
          for (const l of solveLegs(a)) {
            const gap = Math.hypot(l.foot.x - l.want.x, l.foot.y - l.want.y);
            if (gap > 3 && cur.feet[l.S > 0 ? "R" : "L"].planted) bag.run(`leg${id}${l.S}`, "critical", `${name(id)}-র পা নাগাল ছাড়া (${gap.toFixed(0)}px) — পা মাটি ছুঁতে পারছে না/ভেসে আছে`, f, 6);
          }
        }
        prev = cur;
      }
    }
    checks.push(mk("feet", "পা মাটিতে গাঁথা — পিছলানো বা ভাসা নেই", "প্রতিটি ফ্রেমে প্রতিটি পায়ের বিশ্ব-অবস্থান মাপা হয়; পোঁতা পা নড়লে বা IK-তে নাগাল না পেলে ধরা পড়ে।", bag));
  }

  // 6 ─ hands: real contact, real reach, tool use
  {
    const bag = new Bag("hands");
    const af = (id: string, f: number) => actorFrame(tl, id, f);
    const hand = (a: ActorFrame, h: "L" | "R") => {
      const sol = solveArms(a);
      return { p: { x: a.x + sol[h].end.x * a.s, y: a.y + sol[h].end.y * a.s }, ok: sol[h].reachable, sol };
    };
    for (const e of tl.exch) {
      const A = af(e.from, e.fT);
      const B = af(e.to, e.fT);
      const gh = (e.giverHand === "both" ? "R" : e.giverHand) as "L" | "R";
      const rh = (e.recvHand === "both" ? "L" : e.recvHand) as "L" | "R";
      const ha = hand(A, gh);
      const hb = hand(B, rh);
      const gap = dist(ha.p, hb.p);
      if (gap > 26 * A.s) bag.add("critical", `${name(e.from)} → ${name(e.to)}: হাতবদলের মুহূর্তে হাত মেলেনি (${gap.toFixed(0)}px) — মালিকানা বদলের আগে স্পর্শ নেই`, e.fT);
      if (!ha.ok) bag.add("critical", `${name(e.from)}: দেওয়ার হাত নাগালের বাইরে (বাহু অস্বাভাবিক লম্বা হচ্ছে)`, e.fT);
      if (!hb.ok) bag.add("critical", `${name(e.to)}: নেওয়ার হাত নাগালের বাইরে`, e.fT);
    }
    for (const id of ids) {
      for (const r of tl.by[id].reaches) {
        const a = af(id, r.fT);
        const hh = hand(a, r.hand);
        if (!hh.ok || dist(hh.p, r.at) > 16 * a.s) bag.add("critical", `${name(id)}: ${r.kind === "put" ? "জিনিস রাখার" : r.kind === "door" ? "দরজার হাতল ধরার" : "জিনিস তোলার"} সময় হাত লক্ষ্যে পৌঁছায়নি (${dist(hh.p, r.at).toFixed(0)}px, নাগাল ${hh.ok ? "ঠিক" : "নেই"})`, r.fT);
      }
      for (const u of tl.by[id].uses) {
        if (u.kind === "write" && u.other) {
          for (const q of [0.3, 0.55, 0.8]) {
            const f = Math.round(u.f0 + (u.f1 - u.f0) * q);
            const a = af(id, f);
            const pen = hand(a, u.hand);
            const nb = hand(a, u.other);
            const sw = pageSweepAt(f, u.f0, u.f1);
            const S = u.hand === "R" ? 1 : -1;
            const tip = { x: pen.p.x + -S * PEN_TIP.x * a.s, y: pen.p.y + PEN_TIP.y * a.s };
            const want = pageWorld(nb.p, a.s, a.face, sw.u, sw.v);
            if (!pen.ok || !nb.ok) bag.add("critical", `${name(id)}: লেখার সময় হাত নাগালের বাইরে`, f);
            else if (dist(tip, want) > 7 * a.s) bag.add("critical", `${name(id)}: কলমের ডগা পাতা ছুঁয়ে নেই (${dist(tip, want).toFixed(0)}px দূরে)`, f);
            if (u.hand !== tl.profiles[id].dominant) bag.add("major", `${name(id)} প্রভাবশালী হাতে লিখছে না`, f);
          }
        }
        if (u.kind === "drink") {
          const f = Math.round(u.f0 + (u.f1 - u.f0) * 0.52);
          const a = af(id, f);
          const hh = hand(a, u.hand);
          const hv = a.holds.find((x) => x.kind === "cup");
          const rot = ((hv?.rot ?? 0) * Math.PI) / 180;
          const rim = { x: hh.p.x + Math.sin(rot) * 22 * a.s, y: hh.p.y - Math.cos(rot) * 22 * a.s };
          const m = mouthLocal(a);
          const mw = { x: a.x + m.x * a.s, y: a.y + m.y * a.s };
          if (!hh.ok || dist(rim, mw) > 22 * a.s) bag.add("critical", `${name(id)}: চুমুক দেওয়ার সময় কাপের কিনারা মুখে পৌঁছায়নি (${dist(rim, mw).toFixed(0)}px)`, f);
          if (Math.abs(hv?.rot ?? 0) < 25) bag.add("critical", `${name(id)}: চুমুকের সময় কাপ কাত হয়নি`, f);
        }
        if (u.kind === "eat" && u.other) {
          const bites = u.bites ?? 1;
          for (let k = 0; k < bites; k++) {
            const t0 = u.f0 + k * 78;
            const fb = Math.round(t0 + 78 * 0.5);
            const a = af(id, fb);
            const hh = hand(a, u.hand);
            const m = mouthLocal(a);
            const mw = { x: a.x + m.x * a.s, y: a.y + m.y * a.s };
            if (!hh.ok || dist(hh.p, mw) > 30 * a.s) bag.add("critical", `${name(id)}: কামড়ের সময় হাত মুখে পৌঁছায়নি (${dist(hh.p, mw).toFixed(0)}px)`, fb);
            const fg = Math.round(t0 + 78 * 0.22);
            const ag = af(id, fg);
            const hg = hand(ag, u.hand);
            const pl = hand(ag, u.other);
            if (dist(hg.p, pl.p) > 60 * ag.s) bag.add("critical", `${name(id)}: থালা থেকে খাবার তোলার সময় হাত থালায় পৌঁছায়নি`, fg);
            if (!ag.bite) bag.add("critical", `${name(id)}: খাবারের টুকরো হাতে নেই (ধারাবাহিকতা ভাঙা)`, fg);
            const fc = Math.round(t0 + 78 * 0.74);
            if (af(id, fc).chew < 0.05 && af(id, fc + 4).chew < 0.05 && af(id, fc - 4).chew < 0.05) bag.add("major", `${name(id)}: চিবানোর অ্যানিমেশন নেই`, fc);
          }
        }
      }
    }
    checks.push(mk("hands", "হাত সত্যিই পৌঁছায়, ছোঁয়, ধরে — হাতবদল, লেখা, খাওয়া, পান করা", "রেন্ডারের একই IK সলভার দিয়ে হাতের আসল প্রান্ত মাপা হয়: হাতবদলে হাত-হাত স্পর্শ, কলমের ডগা-পাতা, কাপের কিনারা-মুখ, হাত-মুখ।", bag, tl.exch.length || tl.by[ids[0]].uses.length ? "সব স্পর্শ-বিন্দু পরীক্ষা পাস" : "এই গল্পে হাতের কাজ নেই"));
  }

  // 7 ─ prop ownership & continuity
  {
    const bag = new Bag("props");
    const pids = new Set<number>();
    for (const id of ids) for (const h of tl.by[id].holds) pids.add(h.pid);
    for (const s of tl.surface) pids.add(s.pid);
    for (const pid of pids) {
      const iv: { a: number; b: number; who: string }[] = [];
      for (const id of ids) for (const h of tl.by[id].holds) if (h.pid === pid) iv.push({ a: h.f0, b: h.f1, who: name(id) });
      for (const s of tl.surface) if (s.pid === pid) iv.push({ a: s.f0, b: s.f1, who: "টেবিল/মেঝে" });
      iv.sort((x, y) => x.a - y.a);
      for (let i = 1; i < iv.length; i++) {
        const gap = iv[i].a - iv[i - 1].b;
        if (gap > 1) bag.add("critical", `জিনিস #${pid} ${gap} ফ্রেম কারও হাতে/তলে নেই (${iv[i - 1].who} → ${iv[i].who}) — অদৃশ্য/টেলিপোর্ট`, iv[i - 1].b);
        if (gap < -1) bag.add("critical", `জিনিস #${pid} একসাথে দুই মালিকের (${iv[i - 1].who} ও ${iv[i].who})`, iv[i].a);
      }
      // position continuity: no snapping between consecutive frames
      let last: Pt | null = null;
      for (let f = 2; f < tl.duration; f += 2) {
        let p: Pt | null = null;
        for (const id of ids) {
          const h = tl.by[id].holds.find((x) => x.pid === pid && f >= x.f0 && f < x.f1);
          if (!h || !alive(id, f)) continue;
          const a = actorFrame(tl, id, f);
          const sol = solveArms(a);
          const L = { x: a.x + sol.L.end.x * a.s, y: a.y + sol.L.end.y * a.s };
          const R = { x: a.x + sol.R.end.x * a.s, y: a.y + sol.R.end.y * a.s };
          p = h.hand === "both" ? { x: (L.x + R.x) / 2, y: (L.y + R.y) / 2 } : h.hand === "L" ? L : R;
        }
        if (!p) {
          const sp = surfaceAt(tl, f).find((x) => x.pid === pid);
          if (sp) p = sp.fall < 1 && sp.from ? { x: sp.from.x + (sp.at.x - sp.from.x) * sp.fall, y: sp.from.y + (sp.at.y - sp.from.y) * sp.fall * sp.fall } : sp.at;
        }
        if (p && last && dist(p, last) > 150) bag.run(`snap${pid}`, "critical", `জিনিস #${pid} হঠাৎ ${dist(p, last).toFixed(0)}px লাফিয়েছে (অবজেক্ট স্ন্যাপ)`, f, 4);
        last = p ?? last;
      }
    }
    checks.push(mk("props", "জিনিসের মালিকানা ও অবস্থান ধারাবাহিক — টেলিপোর্ট নেই", "প্রতিটি জিনিসের ধারক-তালিকা ফাঁক/ওভারল্যাপ ছাড়া জোড়া লাগে; প্রতি ২ ফ্রেমে তার অবস্থান লাফায় না।", bag, `${pids.size}টি জিনিস পরীক্ষা পাস`));
  }

  // 8 ─ speaker faces the listener
  {
    const bag = new Bag("facing");
    for (const l of tl.lines) {
      const tgt = l.to.find((n) => tl.by[n]);
      if (!tgt) continue;
      let bad = 0;
      for (const u of [0.45, 0.6, 0.75, 0.9]) {
        const f = Math.round(l.start + (l.end - l.start) * u);
        const a = actorFrame(tl, l.who, f);
        const dx = geo(tl, tgt, f).x - geo(tl, l.who, f).x;
        if (Math.abs(dx) > 160 && Math.sign(a.turn) !== Math.sign(dx) && Math.abs(a.turn) > 0.15) bad++;
      }
      if (bad >= 3) bag.add("major", `${name(l.who)} "${l.text.slice(0, 18)}…" বলার সময় ${name(tgt)}-র দিকে মুখ ঘোরায়নি`, l.start);
    }
    checks.push(mk("facing", "কথা বলার সময় শ্রোতার দিকে মুখ-চোখ-শরীর ঘোরে", "বক্তা-শ্রোতা একে-অপরের দিকে; মাঝেমধ্যে স্বাভাবিক চোখ সরানো থাকে।", bag));
  }

  // 9 ─ camera + bubbles (hard layout constraints)
  {
    const bag = new Bag("bubbles");
    let checked = 0;
    for (const l of tl.lines) {
      let firstBad = "";
      const win = bubbleWindow(tl, l);
      for (let f = win.appear; f <= win.vanish; f += 2) {
        if (f < 0 || f >= tl.duration) continue;
        const cam = cameraAt(tl, f);
        const project = cameraProject(cam);
        const fd = frameOf(tl, f);
        const lay = layoutBubbles(tl, fd, project, cam.z, 20);
        checked++;
        const mine = lay.placed.find((b) => b.lineId === l.id);
        if (!mine) {
          bag.run(`nb${l.id}`, "critical", `"${l.text.slice(0, 14)}…" — নিরাপদ বাবল-জায়গা নেই: ${lay.failed.find((x) => x.lineId === l.id)?.why ?? "বক্তা ফ্রেমে নেই"}`, f, 5);
          continue;
        }
        const sp = fd.actors.find((a) => a.id === l.who)!;
        const faces = fd.actors.filter((a) => a.visible).map((a) => ({ a, r: faceRect(a, project, cam.z, tl, f) }));
        for (const b of lay.placed) {
          if (b.x < 20 || b.y < 20 || b.x + b.w > 1900 || b.y + b.h > 1060) bag.run(`clip${b.lineId}`, "critical", `বাবল ফ্রেমের বাইরে কেটে গেছে ("${tl.lines[b.lineId].text.slice(0, 12)}…")`, f, 5);
          const fh = faces.find(({ r }) => b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y);
          if (fh) bag.run(`fc${b.lineId}${fh.a.id}`, "critical", `বাবল ${name(fh.a.id)}-র মুখ ঢেকেছে`, f, 5);
          for (const o of lay.placed) if (o.lineId > b.lineId && b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y) bag.run(`ov${b.lineId}${o.lineId}`, "critical", "দুটি বাবল একে অপরের ওপর", f, 5);
        }
        const sr = faces.find((x) => x.a.id === sp.id)!.r;
        const tipOk = mine.tail.tx > sr.x - 30 && mine.tail.tx < sr.x + sr.w + 30 && mine.tail.ty > sr.y - 40 && mine.tail.ty < sr.y + sr.h + 40;
        if (!tipOk) {
          if (!firstBad) firstBad = "x";
          bag.run(`tail${l.id}`, "critical", `বাবলের লেজ ভুল বক্তার দিকে (${name(l.who)})`, f, 5);
        }
      }
    }
    for (const l of tl.lines) {
      const f = Math.round((l.start + l.end) / 2);
      const cam = cameraAt(tl, f);
      const h = headWorld(tl, l.who, f);
      const sx = 960 + (h.x - cam.cx) * cam.z;
      const sy = 540 + (h.y - cam.cy) * cam.z;
      if (!(sx > 60 && sx < 1860 && sy > 60 && sy < 1020)) bag.add("major", `"${l.text.slice(0, 16)}…" বলার সময় ${name(l.who)} ফ্রেমের বাইরে`, f);
    }
    if (tl.recomposed) bag.add("minor", `ক্যামেরা ${tl.recomposed} বার নতুন করে সাজানো হয়েছে যাতে বাবল নিরাপদ জায়গা পায়`);
    checks.push(mk("bubbles", "বাবল কখনো মুখ ঢাকে না, ওভারল্যাপ/ক্লিপ করে না, লেজ ঠিক বক্তার দিকে", `${checked}টি ফ্রেমে ক্যামেরা-পথ ধরে বাবল পুনরায় মেপে দেখা হয়েছে (আসল টেক্সট-মাপ, ফেস-সেফ রিজিয়ন)।`, bag));
  }

  // 10 ─ turn taking
  {
    const bag = new Bag("turns");
    const sorted = [...tl.lines].sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) if (sorted[i].start < sorted[i - 1].end) bag.add("major", `দুজন একসাথে কথা বলছে`, sorted[i].start);
    checks.push(mk("turns", "কথার পালা মেনে চলে", "সংলাপ পালা করে আসে।", bag, `${tl.lines.length}টি সংলাপ`));
  }

  // 11 ─ audio / action / face / subtitle synchronisation
  {
    const bag = new Bag("sync");
    for (const s of tl.sync) {
      if (s.drift > 15) bag.add("critical", `${s.what}: অডিও-কিউয়ের চেয়ে অ্যাকশন ${s.drift} ফ্রেম পিছিয়ে — বড় অডিও/অ্যাকশন গরমিল`, s.frame);
      else if (s.drift > 6) bag.add("major", `${s.what}: অ্যাকশন ${s.drift} ফ্রেম দেরিতে`, s.frame);
    }
    const rows = subtitleRows(tl);
    for (const l of tl.lines) {
      const r = rows.find((x) => x.start === l.start && x.text === l.text);
      if (!r) bag.add("critical", `সাবটাইটেল সংলাপের সাথে মেলে না`, l.start);
      const mid = Math.round((l.start + l.end) / 2);
      if (!actorFrame(tl, l.who, mid).mouth.speaking) bag.add("critical", `${name(l.who)}-র ঠোঁট সংলাপের সময় নড়ছে না`, mid);
      for (const o of ids) if (o !== l.who && l.start > 2 && actorFrame(tl, o, l.start + 2).mouth.speaking && !tl.lines.some((x) => x.who === o && l.start + 2 >= x.start && l.start + 2 <= x.end)) bag.add("critical", `${name(o)}-র ঠোঁট কথা না বলেও নড়ছে`, l.start);
      for (const g of tl.by[l.who].gests) if (g.f0 >= l.start - 6 && g.f1 <= l.end + 12 === false && g.f0 < l.end && g.f0 > l.start - 20 && g.f1 > l.end + 14) bag.add("major", `${name(l.who)}-র অঙ্গভঙ্গি কথার সীমা ছাড়িয়ে গেছে`, g.f0);
    }
    if (tl.audio) {
      if (tl.duration < tl.audio.durationFrames) bag.add("critical", `ভিডিও (${tl.duration}) অডিওর (${tl.audio.durationFrames} ফ্রেম) চেয়ে ছোট`);
      for (const l of tl.lines) if (!l.cue) bag.add("major", `"${l.text.slice(0, 14)}…" অডিও-কিউ ছাড়া আনুমানিক সময়ে চলছে`, l.start);
    }
    checks.push(mk("sync", "অডিও, অ্যাকশন, মুখ, সংলাপ ও সাবটাইটেল সিঙ্কে", tl.audio ? "অডিওর আসল দৈর্ঘ্য ও বিরতি মাস্টার টাইমলাইন; লাইন-শুরু কিউয়ের সাথে মেলানো হয়।" : "অডিও দেওয়া হয়নি — টেক্সট-ভিত্তিক সময় ব্যবহার হচ্ছে; অডিও দিলে এখানে আসল সিঙ্ক যাচাই হবে।", bag));
  }

  // 12 ─ performance variety: distinct people, no unison, no robotic repetition
  {
    const bag = new Bag("performance");
    for (let i = 0; i < tl.cast.length; i++)
      for (let j = i + 1; j < tl.cast.length; j++) {
        const a = tl.cast[i];
        const b = tl.cast[j];
        let same = 0;
        for (const k of ["skin", "top", "hair", "outfit", "build"] as const) if (a.spec[k] === b.spec[k]) same++;
        if (same >= 4) bag.add("major", `${a.spec.name} আর ${b.spec.name} দেখতে প্রায় একই`);
        const pa = a.profile;
        const pb = b.profile;
        if (pa.gait === pb.gait && pa.temperament === pb.temperament && pa.dominant === pb.dominant && pa.eyeStyle === pb.eyeStyle) bag.add("minor", `${a.spec.name} আর ${b.spec.name}-র আচরণ-প্রোফাইল প্রায় একই`);
      }
    for (const id of ids) {
      const g = tl.by[id].gests;
      for (let i = 2; i < g.length; i++) if (g[i].g === g[i - 1].g && g[i].g === g[i - 2].g) bag.add("major", `${name(id)} টানা তিনবার একই অঙ্গভঙ্গি ("${g[i].g}") করেছে — রোবটিক`, g[i].f0);
    }
    const all = ids.flatMap((id) => tl.by[id].reacts.filter((r) => r.kind !== "laugh").map((r) => ({ id, ...r })));
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) if (all[i].id !== all[j].id && all[i].kind === all[j].kind && Math.abs(all[i].f0 - all[j].f0) < 6) bag.add("major", `${name(all[i].id)} ও ${name(all[j].id)} একই মুহূর্তে একই প্রতিক্রিয়া ("${all[i].kind}") দিয়েছে — ইউনিসন`, all[i].f0);
    for (const l of tl.lines) {
      const ls = l.to.filter((n) => tl.by[n]);
      if (ls.length >= 2 && l.text.split(/[।?!]/).filter(Boolean).length >= 2) {
        const kinds = ls.map((n) => tl.by[n].reacts.filter((r) => r.f0 >= l.start - 12 && r.f0 <= l.end + 20).map((r) => r.kind).join(","));
        if (kinds.every((k) => k === kinds[0]) && kinds[0] !== "") bag.add("major", `"${l.text.slice(0, 14)}…" — সব শ্রোতার প্রতিক্রিয়া হুবহু এক`, l.start);
      }
    }
    checks.push(mk("performance", "চরিত্ররা আলাদা মানুষ — অঙ্গভঙ্গি ও প্রতিক্রিয়া বৈচিত্র্যময়, ইউনিসন নেই", "চেহারা + আচরণ-প্রোফাইল (হাঁটার ধরন, প্রভাবশালী হাত, চোখাচোখি, দূরত্ব) আলাদা কি না; অঙ্গভঙ্গি পুনরাবৃত্তি ও একসাথে-মাথা-নাড়া ধরা হয়।", bag));
  }

  // 13 ─ script logic from the compiler
  {
    const bag = new Bag("script");
    for (const i of tl.issues) bag.add(i.level === "error" ? "critical" : "minor", i.msg);
    checks.push(mk("script", "স্ক্রিপ্ট যুক্তিসঙ্গত — জিনিস, হাত, নাগাল, নিরাপদ পথ", "যে জিনিস হাতে নেই তা দেওয়া যায় না; নাগালের বাইরে হাত বাড়ানো যায় না; নিরাপদ পথ না থাকলে থেমে অপেক্ষা করে ও এখানে রিপোর্ট হয়।", bag));
  }

  const violations = checks.flatMap((c) => c.violations);
  const critical = violations.filter((v) => v.sev === "critical").length;
  const major = violations.filter((v) => v.sev === "major").length;
  const minor = violations.filter((v) => v.sev === "minor").length;
  const score = Math.max(0, Math.round(100 - critical * 12 - major * 4 - minor * 0.5));
  return { checks, violations, critical, major, minor, ready: critical === 0, fails: critical, warns: major + minor, score };
}

function pageSweepAt(f: number, f0: number, f1: number) {
  const prog = Math.min(1, Math.max(0, (f - (f0 + 10)) / Math.max(1, f1 - 10 - (f0 + 10))));
  const line = Math.floor(prog * 6.5);
  const within = ((f - (f0 + 10)) % 24) / 24;
  const u = (within < 0.5 ? within * 2 : 2 - within * 2) * 46 - 23;
  const v = -26 + line * 9 + Math.sin(f * 0.9) * 1.2;
  return { u, v: Math.min(30, Math.max(-30, v)) };
}

export { UPPER, FORE, headCenterY, handWorldOf };
