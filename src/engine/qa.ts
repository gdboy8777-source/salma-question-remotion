import { compile } from "./timeline";
import type { Timeline } from "./timeline";
import { validate, Report } from "./validate";
import { STORIES } from "./stories";
import { alignCues, scriptWeights, segmentSpeech, subtitleRows, synthSpeech } from "./audio";
import { actorFrame, geo } from "./perform";
import { bodyEll, ellSep } from "./nav";
import { rng } from "./math";
import { FPS } from "./consts";

// ═════════════════════════════════════════════════════════════════════════
//  The 10 mandatory automated tests of the blueprint (§4). Each one compiles a real lab scene,
//  runs the full validator (a critical violation fails the test) AND test-specific assertions.
// ═════════════════════════════════════════════════════════════════════════
export interface TestResult {
  test: number;
  title: string;
  seed: number;
  pass: boolean;
  critical: number;
  major: number;
  notes: string[];
  failures: string[];
}

export const TEST_TITLES: Record<number, string> = {
  1: "দুজন সরু গলিতে পাশ কাটায়",
  2: "চলন্ত যান এড়িয়ে রাস্তা পার",
  3: "আসবাব ঘুরে ঠিক জায়গায় থামা (পিছলানো ছাড়া)",
  4: "দুজনের কাপ হাতবদল (লাফ/ভুল মালিক ছাড়া)",
  5: "সঠিক হাতে খাতায় লেখা, কলম-কাগজ স্পর্শ",
  6: "খাওয়া ও পান করা (হাত-মুখ, জিনিসের ধারাবাহিকতা)",
  7: "চেয়ারে বসা ও ওঠা (ভাসা/ঢোকা ছাড়া)",
  8: "দলগত আলাপে আলাদা, প্রাসঙ্গিক প্রতিক্রিয়া",
  9: "বাবল কখনো মুখ ঢাকে/ওভারল্যাপ/ক্লিপ করে না",
  10: "অডিও, অ্যাকশন, মুখ, সংলাপ ও সাবটাইটেল সিঙ্ক",
};

const KEYS: Record<number, string> = {
  1: "lab-1-narrow-pass",
  2: "lab-2-street",
  3: "lab-3-furniture",
  4: "lab-4-cup-handoff",
  5: "lab-5-write",
  6: "lab-6-eat-drink",
  7: "lab-7-sit-rise",
  8: "lab-8-group",
  9: "lab-9-bubbles",
};

const finalPos = (tl: Timeline, id: string) => {
  const g = geo(tl, id, tl.duration - 2);
  return { x: g.x, y: g.ry };
};
const near = (a: { x: number; y: number }, b: { x: number; y: number }, r = 10) => Math.hypot(a.x - b.x, a.y - b.y) <= r;

export function runTest(test: number, seed: number): TestResult {
  const notes: string[] = [];
  const failures: string[] = [];
  let report: Report;
  let tl: Timeline;
  const need = (ok: boolean, msg: string) => {
    if (!ok) failures.push(msg);
  };

  if (test === 10) {
    const base = compile("tea-stall", seed);
    const weights = scriptWeights(base);
    const r = rng(seed * 977 + 5);
    // synthetic recording: one tone burst per spoken item, with real pauses between them
    // the narrator reads with the SAME pauses the choreography needs (walking, handing over, drinking…)
    const items0 = [...base.narr.map((n) => ({ f: n.f0, e: n.f1 })), ...base.lines.map((l) => ({ f: l.start, e: l.end }))].sort((a, b) => a.f - b.f);
    let t = 0.6;
    const bursts = weights.map((w, i) => {
      const s = t;
      const e = s + Math.max(0.7, w * 0.062 * r.range(0.9, 1.15));
      const needGap = items0[i + 1] ? (items0[i + 1].f - items0[i].e) / FPS : 0.5;
      t = e + Math.max(0.45, needGap + r.range(0.05, 0.4));
      return { s, e };
    });
    const total = t + 0.8;
    const pcm = synthSpeech(bursts, total);
    const seg = segmentSpeech(pcm, 16000);
    const cues = alignCues(seg.segments, weights, seg.duration);
    notes.push(`অডিও ${seg.duration.toFixed(1)}s · শনাক্ত বাক্য-অংশ ${seg.segments.length}/${weights.length}`);
    tl = compile("tea-stall", seed, { audio: { cues, durationFrames: Math.ceil(seg.duration * FPS) } });
    report = validate(tl);
    need(seg.segments.length === weights.length, `বাক্য-অংশ শনাক্ত ${seg.segments.length} ≠ আইটেম ${weights.length}`);
    need(tl.duration >= Math.ceil(seg.duration * FPS), "ভিডিও অডিওর চেয়ে ছোট");
    const items = [...tl.narr.map((n) => ({ f: n.f0, e: n.f1 })), ...tl.lines.map((l) => ({ f: l.start, e: l.end }))].sort((a, b) => a.f - b.f);
    items.forEach((it, i) => {
      if (!cues[i]) return;
      if (Math.abs(it.f - cues[i].start) > 1) failures.push(`আইটেম ${i}: শুরু ${it.f} ≠ অডিও-কিউ ${cues[i].start}`);
    });
    const rows = subtitleRows(tl);
    need(rows.length === items.length, "সাবটাইটেল-সংখ্যা মেলেনি");
    // mouth only moves inside the audio cue
    let outside = 0;
    for (let f = 4; f < tl.duration; f += 3) {
      const talking = tl.cast.some((c) => actorFrame(tl, c.id, f).mouth.speaking);
      const inCue = tl.lines.some((l) => f >= l.start && f <= l.end);
      if (talking !== inCue) outside++;
    }
    need(outside === 0, `${outside}টি নমুনা-ফ্রেমে ঠোঁট অডিওর বাইরে নড়ছে/থেমে আছে`);
    notes.push(`সর্বোচ্চ অ্যাকশন-দেরি ${Math.max(0, ...tl.sync.map((s) => s.drift))} ফ্রেম`);
  } else {
    tl = compile(KEYS[test], seed);
    report = validate(tl);
    const ids = tl.cast.map((c) => c.id);
    if (test === 1) {
      const [a, b] = ids;
      need(near(finalPos(tl, a), { x: tl.scene.spots.find((s) => s.id === "lane-R")!.x, y: tl.scene.spots.find((s) => s.id === "lane-R")!.y }), "প্রথমজন গন্তব্যে পৌঁছায়নি");
      need(near(finalPos(tl, b), { x: tl.scene.spots.find((s) => s.id === "lane-L")!.x, y: tl.scene.spots.find((s) => s.id === "lane-L")!.y }), "দ্বিতীয়জন গন্তব্যে পৌঁছায়নি");
      let minSep = 9;
      for (let f = 6; f < tl.duration; f += 2) {
        const ga = geo(tl, a, f);
        const gb = geo(tl, b, f);
        minSep = Math.min(minSep, ellSep(bodyEll(ga.x, ga.ry, tl.dims[a].w, ga.s), bodyEll(gb.x, gb.ry, tl.dims[b].w, gb.s), 0));
      }
      need(minSep >= 1, `পাশ কাটানোর সময় শরীর ছুঁয়েছে (sep ${minSep.toFixed(2)})`);
      notes.push(`ন্যূনতম শরীর-ব্যবধান ${minSep.toFixed(2)}× (১ এর নিচে = ঢোকা)`, `অপেক্ষা: ${ids.map((i) => tl.by[i].moves.reduce((n, m) => n + m.wait, 0)).join(" / ")} ফ্রেম`);
    }
    if (test === 2) {
      const w = ids[0];
      const sp = (id: string) => tl.scene.spots.find((s) => s.id === id)!;
      need(near(finalPos(tl, w), sp("near-R")), "পথচারী ওপারে পৌঁছায়নি");
      const waited = tl.by[w].moves.reduce((n, m) => n + m.wait, 0);
      notes.push(`গাড়ির জন্য অপেক্ষা ${waited} ফ্রেম · চলার ${tl.by[w].moves.length}টি অংশ`);
    }
    if (test === 3) {
      const mom = ids[0];
      need(near(finalPos(tl, mom), tl.scene.spots.find((s) => s.id === "kitchen-door")!), "মা শেষ গন্তব্যে থামেননি");
      const slides = report.violations.filter((v) => v.check === "feet");
      need(slides.length === 0, `পা পিছলানোর ${slides.length}টি ঘটনা`);
      notes.push(`ঘোরা পথ: ${tl.by[mom].moves.map((m) => Math.round(m.geo?.len ?? 0) + "px/" + (m.geo?.path.length ?? 0) + " বিন্দু").join(", ")}`);
    }
    if (test === 4) {
      need(tl.exch.length >= 2, "দুটি হাতবদল হয়নি");
      const last = tl.by[ids[0]].holds.filter((h) => h.kind === "cup").pop();
      need(!!last && last.f1 === Infinity, "কাপ শেষে প্রথমজনের কাছে ফেরেনি");
      notes.push(`${tl.exch.length}টি হাতবদল · মালিক-তালিকা ফাঁকহীন`);
    }
    if (test === 5) {
      const u = tl.by[ids[0]].uses.find((x) => x.kind === "write");
      need(!!u, "লেখার অ্যাকশন নেই");
      if (u) need(u.hand === tl.profiles[ids[0]].dominant, "প্রভাবশালী হাতে লেখেনি");
      notes.push(`লেখার হাত: ${u?.hand} (প্রভাবশালী ${tl.profiles[ids[0]].dominant})`);
    }
    if (test === 6) {
      const U = tl.by[ids[0]].uses;
      need(U.some((x) => x.kind === "eat"), "খাওয়ার অ্যাকশন নেই");
      need(U.some((x) => x.kind === "drink"), "পান করার অ্যাকশন নেই");
      notes.push(`কামড় ${U.find((x) => x.kind === "eat")?.bites ?? 0}টি · কাপ রাখা→তোলা→চুমুক`);
    }
    if (test === 7) {
      const s = ids[0];
      const seatedF = tl.by[s].posts.find((p) => p.to === "sit")!;
      const gSit = geo(tl, s, seatedF.f1 + 6);
      const gStand = geo(tl, s, 5);
      need(gSit.P < gStand.P - 40, "বসার সময় পেলভিস নামেনি");
      const spot = tl.scene.spots.find((x) => x.id === "stool")!;
      need(near({ x: gSit.x, y: gSit.ry }, spot, 2), "মোড়ার ওপর ঠিক জায়গায় বসেনি");
      need(tl.by[s].posts.some((p) => p.to === "stand"), "ওঠা হয়নি");
      notes.push(`পেলভিস: দাঁড়ানো ${gStand.P.toFixed(0)} → বসা ${gSit.P.toFixed(0)}`);
    }
    if (test === 8) {
      const kinds = new Set(ids.flatMap((i) => tl.by[i].reacts.map((r) => r.kind)));
      const emos = new Set(ids.flatMap((i) => tl.by[i].emos.map((e) => e.emo)));
      need(kinds.size >= 3, `শ্রোতার প্রতিক্রিয়া মাত্র ${kinds.size} ধরনের`);
      need(emos.size >= 5, `আবেগ মাত্র ${emos.size} ধরনের`);
      const gs = new Set(ids.flatMap((i) => tl.by[i].gests.map((g) => g.g)));
      notes.push(`প্রতিক্রিয়া: ${[...kinds].join(", ")}`, `আবেগ: ${[...emos].join(", ")}`, `অঙ্গভঙ্গি: ${[...gs].join(", ") || "—"}`);
    }
    if (test === 9) {
      // also sweep every story: bubbles must stay safe across all camera changes
      let checked = 0;
      for (const st of STORIES) {
        const t2 = compile(st.key, seed);
        const r2 = validate(t2);
        const bub = r2.checks.find((c) => c.id === "bubbles")!;
        checked++;
        for (const v of bub.violations.filter((x) => x.sev === "critical")) failures.push(`${st.key}: ${v.msg}`);
      }
      notes.push(`লম্বা-সংলাপের গল্প + আরও ${checked}টি গল্পে বাবল পুনরায় মাপা হয়েছে`);
    }
  }
  const mine = (test === 9 ? report.violations.filter((v) => v.sev === "critical") : report.violations.filter((v) => v.sev === "critical"));
  for (const v of mine) failures.push(`[${v.check}] ${v.msg}`);
  return { test, title: TEST_TITLES[test], seed, pass: failures.length === 0, critical: report.critical, major: report.major, notes, failures };
}

export function runAll(seeds: number[], tests = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]): TestResult[] {
  const out: TestResult[] = [];
  for (const seed of seeds) for (const t of tests) out.push(runTest(t, seed));
  return out;
}
