import { useEffect, useMemo, useRef, useState } from "react";
import { Player, PlayerRef } from "@remotion/player";
import { Timeline, actorFrame, compile } from "./engine/compile";
import type { AudioCues } from "./engine/timeline";
import { validate } from "./engine/validate";
import { LAB_STORIES, STORIES } from "./engine/stories";
import { SCENES } from "./engine/scenes";
import { CharacterView } from "./engine/CharacterView";
import { PROP_INFO } from "./engine/skeleton";
import { ARCHETYPES } from "./engine/cast";
import { EpisodeProps, EpisodeView, FPS, H, W } from "./engine/Episode";
import { analyzeAudioFile, scriptWeights, subtitleRows, toSRT, toVTT } from "./engine/audio";
import { TestResult, runAll } from "./engine/qa";

type Take = { id: number; storyKey: string; seed: number; title: string; castSummary: string; score: number };
const TAKES_KEY = "chhaya-kat-takes-v3";

function Toggle({ on, set, label, hint }: { on: boolean; set: (v: boolean) => void; label: string; hint: string }) {
  return (
    <button onClick={() => set(!on)} className="flex items-center gap-3 text-left cursor-pointer" aria-pressed={on}>
      <span className="relative inline-block w-12 h-7 rounded-full border-[3px] border-ink transition-colors shrink-0" style={{ background: on ? "#2f7f7a" : "#e9dcc6" }}>
        <span className="absolute top-[1px] w-4 h-4 rounded-full bg-ink transition-all" style={{ left: on ? 22 : 2 }} />
      </span>
      <span>
        <span className="block font-bold leading-tight">{label}</span>
        <span className="block text-xs opacity-70 leading-tight">{hint}</span>
      </span>
    </button>
  );
}

function Avatar({ tl, id }: { tl: Timeline; id: string }) {
  const ap = tl.init[id].appear;
  const f = Math.min(tl.duration - 6, ap < 90000 ? ap + 44 : 220);
  const a = actorFrame(tl, id, f);
  return (
    <svg viewBox="-170 -590 340 630" className="w-full h-44" aria-label={a.spec.name}>
      <CharacterView a={{ ...a, x: 0, y: 0, s: a.spec.scale, visible: true }} f={f} />
    </svg>
  );
}

const sevStyle = {
  critical: { bg: "#f8d9d3", dot: "#d9503f", label: "Critical" },
  major: { bg: "#fbefc8", dot: "#c9941f", label: "Major" },
  minor: { bg: "#e8eef0", dot: "#6b7f8c", label: "Minor" },
} as const;
const statusStyle = {
  pass: { bg: "#dff0d8", dot: "#2f7f4a", label: "পাস" },
  warn: { bg: "#fbefc8", dot: "#c9941f", label: "সতর্ক" },
  fail: { bg: "#f8d9d3", dot: "#d9503f", label: "Critical" },
} as const;

const GAIT: Record<string, string> = { brisk: "দ্রুত", relaxed: "ঢিলেঢালা", shuffle: "ধীর-টেনে", bouncy: "লাফানো", heavy: "ভারী", measured: "মাপা" };
const TEMP: Record<string, string> = { calm: "শান্ত", fiery: "তেজি", shy: "লাজুক", jolly: "হাসিখুশি", stern: "গম্ভীর" };
const EYE: Record<string, string> = { steady: "স্থির চোখাচোখি", average: "মাঝারি", avoidant: "চোখ এড়ায়" };

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Studio() {
  const ref = useRef<PlayerRef | null>(null);
  const [storyKey, setStoryKey] = useState("tea-stall");
  const [seed, setSeed] = useState(7);
  const [handheld, setHandheld] = useState(1);
  const [bubbles, setBubbles] = useState(true);
  const [boil, setBoil] = useState(true);
  const [grain, setGrain] = useState(true);
  const [debug, setDebug] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [takes, setTakes] = useState<Take[]>([]);
  const [audio, setAudio] = useState<AudioCues | null>(null);
  const [audioMsg, setAudioMsg] = useState("");
  const [qa, setQa] = useState<TestResult[] | null>(null);
  const [qaBusy, setQaBusy] = useState(false);

  const tl = useMemo(() => compile(storyKey, seed, audio ? { audio } : {}), [storyKey, seed, audio]);
  const report = useMemo(() => validate(tl), [tl]);
  const story = tl.story;
  const scene = tl.scene;
  const props: EpisodeProps = useMemo(() => ({ tl, handheld, bubbles, boil, grain, debug }), [tl, handheld, bubbles, boil, grain, debug]);

  useEffect(() => {
    try {
      setTakes(JSON.parse(localStorage.getItem(TAKES_KEY) ?? "[]") as Take[]);
    } catch {
      setTakes([]);
    }
  }, []);
  const saveTakes = (t: Take[]) => {
    setTakes(t);
    localStorage.setItem(TAKES_KEY, JSON.stringify(t));
  };
  const saveTake = () =>
    saveTakes([{ id: Date.now(), storyKey, seed, title: `${story.title} · সিড ${seed}`, castSummary: tl.cast.map((c) => `${c.spec.name} (${c.spec.archetypeLabel})`).join(", "), score: report.score }, ...takes]);

  const seek = (f: number) => {
    ref.current?.seekTo(Math.max(0, f));
    ref.current?.play();
  };
  const reroll = () => setSeed(Math.floor(Math.random() * 900000) + 100);
  const surprise = () => {
    const s = STORIES[Math.floor(Math.random() * STORIES.length)];
    pick(s.key);
    reroll();
  };
  const pick = (k: string) => {
    setStoryKey(k);
    setAudio(null);
    setAudioMsg("");
  };

  const onAudio = async (file: File | undefined) => {
    if (!file) return;
    setAudioMsg("অডিও বিশ্লেষণ হচ্ছে…");
    try {
      const base = compile(storyKey, seed);
      const cues = await analyzeAudioFile(file, scriptWeights(base));
      setAudio(cues);
      setAudioMsg(`অডিও ${(cues.durationFrames / FPS).toFixed(1)}s · ${cues.cues.length}টি বাক্য-অংশ মাস্টার টাইমলাইন হয়েছে`);
    } catch {
      setAudioMsg("অডিও পড়া যায়নি — অন্য ফাইল চেষ্টা করো");
    }
  };

  const runQa = () => {
    setQaBusy(true);
    setTimeout(() => {
      setQa(runAll([3, 7, 42]));
      setQaBusy(false);
    }, 40);
  };

  const transcript = useMemo(() => {
    const rows: { f: number; kind: "narr" | "line"; who?: string; text: string; color?: string }[] = [];
    for (const n of tl.narr) rows.push({ f: n.f0, kind: "narr", text: n.text });
    for (const l of tl.lines) {
      const c = tl.cast.find((x) => x.id === l.who)!;
      rows.push({ f: l.start, kind: "line", who: c.spec.name + " · " + c.spec.archetypeLabel, text: l.text, color: c.spec.color });
    }
    return rows.sort((a, b) => a.f - b.f);
  }, [tl]);

  const qaSummary = qa ? { pass: qa.filter((r) => r.pass).length, total: qa.length } : null;

  return (
    <div className="min-h-screen paper-dots">
      <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur border-b-[3px] border-ink">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2 font-display font-bold text-xl">
            <span className="inline-block w-8 h-8 rounded-full bg-mustard border-[3px] border-ink relative">
              <span className="absolute left-1.5 top-2.5 w-1.5 h-1.5 rounded-full bg-ink" />
              <span className="absolute right-1.5 top-2.5 w-1.5 h-1.5 rounded-full bg-ink" />
            </span>
            ছায়া-কাট <span className="text-teal">Studio</span>
            <span className="text-xs bg-rose text-cream rounded-full px-2 py-0.5 ml-1">v3</span>
          </a>
          <nav className="hidden md:flex gap-5 font-semibold text-sm">
            <a href="#stage" className="hover:text-rose">স্টেজ</a>
            <a href="#gate" className="hover:text-rose">রিলিজ-গেট</a>
            <a href="#cast" className="hover:text-rose">কাস্ট</a>
            <a href="#qa" className="hover:text-rose">QA ল্যাব</a>
            <a href="#script" className="hover:text-rose">স্ক্রিপ্ট</a>
            <a href="#about" className="hover:text-rose">কী বদলাল</a>
          </nav>
          <div className={"pill text-sm font-bold " + (report.ready ? "!bg-[#dff0d8]" : "!bg-[#f8d9d3]")}>{report.ready ? "✅ রেডি" : `⛔ ${report.critical} Critical`}</div>
        </div>
      </header>

      <main id="top" className="max-w-7xl mx-auto px-5 py-8 space-y-14">
        <section className="max-w-4xl">
          <p className="font-display uppercase tracking-widest text-sm text-teal font-bold mb-2">Remotion · SVG cut-out · মানুষের মতো আচরণ</p>
          <h1 className="text-4xl md:text-6xl font-bold leading-tight">
            পা মাটিতে গাঁথা, হাত সত্যিই ছোঁয়, <span className="text-rose">বাবল কখনো মুখ ঢাকে না।</span>
          </h1>
          <p className="mt-4 text-lg opacity-80 leading-relaxed">
            এই সংস্করণে {ARCHETYPES.length} আর্কিটাইপের প্রতিটি মানুষের আছে নিজস্ব আচরণ-প্রোফাইল (হাঁটার ধরন, প্রভাবশালী হাত, চোখাচোখি, ব্যক্তিগত দূরত্ব)। চলাফেরা এখন বাধা-সচেতন, জিনিস হাত থেকে হাতে পরিষ্কার স্পর্শে বদলায়, আর প্রতিটি রেন্ডারের আগে ইঞ্জিন নিজেই ভুল গুনে দেখে — Critical থাকলে “রেডি” বলে না।
          </p>
        </section>

        <section id="stage" className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {STORIES.map((s) => {
              const sc = SCENES[s.scene];
              const on = s.key === storyKey;
              return (
                <button key={s.key} onClick={() => pick(s.key)} className="card text-left p-4 cursor-pointer transition-transform hover:-translate-y-0.5" style={{ background: on ? "#fff1c9" : undefined, outline: on ? "4px solid #2f7f7a" : "none" }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="pill !py-0 text-sm">{sc.time}</span>
                    <span className="text-xs font-display opacity-60">{sc.en}</span>
                  </div>
                  <div className="mt-2 text-xl font-bold">{s.title}</div>
                  <div className="text-sm font-semibold text-teal">{sc.name}</div>
                  <p className="text-sm opacity-75 mt-1 leading-snug">{sc.blurb}</p>
                </button>
              );
            })}
          </div>
          <details className="card p-4">
            <summary className="font-bold cursor-pointer">🧪 QA ল্যাব-দৃশ্য (ব্লুপ্রিন্টের ১০টি বাধ্যতামূলক টেস্টের জন্য) — ক্লিক করে বেছে নাও</summary>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
              {LAB_STORIES.map((s) => (
                <button key={s.key} onClick={() => pick(s.key)} className="card !shadow-[3px_4px_0_#2b1d33] text-left p-3 cursor-pointer" style={{ background: s.key === storyKey ? "#fff1c9" : undefined }}>
                  <div className="font-bold leading-snug">{s.title}</div>
                  <p className="text-xs opacity-70 mt-1">{s.logline}</p>
                </button>
              ))}
            </div>
          </details>

          <div className="grid lg:grid-cols-[1fr_330px] gap-6 items-start">
            <div className="card p-3 !shadow-[8px_9px_0_#2b1d33]">
              <Player
                key={storyKey + "-" + seed + "-" + (audio ? audio.durationFrames : 0)}
                ref={ref}
                component={EpisodeView}
                inputProps={props}
                durationInFrames={tl.duration}
                compositionWidth={W}
                compositionHeight={H}
                fps={FPS}
                controls
                loop
                clickToPlay
                acknowledgeRemotionLicense
                style={{ width: "100%", aspectRatio: "16 / 9", borderRadius: 18 }}
              />
              <div className="flex flex-wrap items-center gap-3 mt-3 px-1">
                <button className="btn" onClick={reroll}>🎲 নতুন কাস্ট</button>
                <button className="btn btn-ghost" onClick={surprise}>✨ যেকোনো গল্প, নতুন মুখ</button>
                <button className="btn btn-ghost" onClick={saveTake}>💾 টেক সেভ</button>
                <button className="btn btn-ghost" onClick={() => download(`${storyKey}-${seed}.srt`, toSRT(subtitleRows(tl)))}>⬇ SRT</button>
                <button className="btn btn-ghost" onClick={() => download(`${storyKey}-${seed}.vtt`, toVTT(subtitleRows(tl)))}>⬇ VTT</button>
                <label className="ml-auto flex items-center gap-2 text-sm font-semibold">
                  সিড
                  <input type="number" value={seed} onChange={(e) => setSeed(Math.max(0, Math.floor(Number(e.target.value) || 0)))} className="w-28 border-[3px] border-ink rounded-lg px-2 py-1 bg-cream font-display" />
                </label>
              </div>
              <p className="px-2 pt-2 text-sm opacity-75">
                {story.logline} · দৈর্ঘ্য ≈ {Math.round(tl.duration / 30)} সেকেন্ড · {tl.lines.length}টি সংলাপ{tl.recomposed ? ` · ক্যামেরা ${tl.recomposed} বার নতুন করে সাজানো` : ""}
              </p>
            </div>

            <aside className="card p-5 space-y-4">
              <h3 className="font-bold text-lg">অডিও (মাস্টার টাইমলাইন)</h3>
              <label className="block">
                <span className="text-sm opacity-75 block mb-1">ন্যারেশন/সংলাপের অডিও দিলে তার আসল দৈর্ঘ্য ও বিরতি ধরে সব সিন, মুখ, অঙ্গভঙ্গি ও সাবটাইটেল সাজে।</span>
                <input type="file" accept="audio/*" onChange={(e) => void onAudio(e.target.files?.[0])} className="text-sm w-full" />
              </label>
              {audioMsg && <p className="text-sm font-semibold text-teal">{audioMsg}</p>}
              {audio && (
                <button className="btn btn-ghost !py-1 text-sm" onClick={() => { setAudio(null); setAudioMsg(""); }}>
                  অডিও সরাও
                </button>
              )}
              <hr className="border-ink/30" />
              <h3 className="font-bold text-lg">ক্যামেরা ও লুক</h3>
              <label className="block">
                <span className="font-bold block">হ্যান্ডহেল্ড কাঁপুনি</span>
                <input type="range" min={0} max={2} step={0.1} value={handheld} onChange={(e) => setHandheld(Number(e.target.value))} className="w-full" />
                <span className="text-xs opacity-70">বাবল কাঁপুনির সময়ও মুখ এড়িয়ে চলে</span>
              </label>
              <Toggle on={bubbles} set={setBubbles} label="স্পিচ-বাবল" hint="আসল টেক্সট মেপে, মুখ-সেফ জায়গায়" />
              <Toggle on={boil} set={setBoil} label="লাইন-বয়েল" hint="হাতে-আঁকা কাঁপা রেখা" />
              <Toggle on={grain} set={setGrain} label="ফিল্ম গ্রেইন" hint="হালকা দানা" />
              <Toggle on={debug} set={setDebug} label="ডিবাগ ওভারলে" hint="পায়ের ছাপ, পোঁতা-পা (সবুজ), ব্লক-জোন, চলন্ত যানের ফুটপ্রিন্ট" />
            </aside>
          </div>
        </section>

        <section id="gate" className="space-y-5">
          <div className="flex flex-wrap items-end gap-6">
            <div className="max-w-2xl">
              <h2 className="text-3xl md:text-4xl font-bold">রিলিজ-গেট (প্রি-ফ্লাইট)</h2>
              <p className="opacity-75 mt-1">ইঞ্জিন পুরো টাইমলাইন ২ ফ্রেম পরপর স্ক্যান করে প্রকৃত <b>ঘটনা</b> গোনে (ক্যাটাগরি নয়)। Critical থাকলে এই গেট কখনো “রেডি” বলে না।</p>
            </div>
            <div className="ml-auto flex items-center gap-4">
              <div className="w-24 h-24 rounded-full border-[4px] border-ink grid place-items-center text-3xl font-bold font-display" style={{ background: `conic-gradient(${report.ready ? "#2f7f7a" : "#d9503f"} ${report.score * 3.6}deg, #e9dcc6 0)` }}>
                <span className="w-[74px] h-[74px] rounded-full bg-cream grid place-items-center">{report.score}</span>
              </div>
              <div className="text-sm">
                <div className="font-bold text-base">{report.ready ? "✅ রিলিজের জন্য প্রস্তুত (০ Critical)" : `⛔ রিলিজ আটকানো — ${report.critical}টি Critical`}</div>
                <div className="opacity-80">
                  <span className="font-bold" style={{ color: "#d9503f" }}>{report.critical} Critical</span> · <span className="font-bold" style={{ color: "#c9941f" }}>{report.major} Major</span> · {report.minor} Minor
                </div>
              </div>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {report.checks.map((c) => {
              const st = statusStyle[c.status];
              const isOpen = open === c.id;
              return (
                <button key={c.id} onClick={() => setOpen(isOpen ? null : c.id)} className="card text-left p-4 cursor-pointer" style={{ background: st.bg }}>
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 w-3.5 h-3.5 rounded-full shrink-0 border-2 border-ink" style={{ background: st.dot }} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold leading-snug">{c.title}</span>
                        <span className="text-xs font-display font-bold opacity-70">{c.violations.length ? `${c.violations.length}টি` : st.label}</span>
                      </div>
                      {isOpen && <p className="text-sm opacity-75 mt-1">{c.hint}</p>}
                      <ul className="text-sm mt-2 space-y-1">
                        {c.detail.slice(0, isOpen ? 30 : 2).map((d, i) => (
                          <li key={i} className="leading-snug">{d}</li>
                        ))}
                      </ul>
                      {!isOpen && c.detail.length > 2 && <span className="text-xs opacity-60">… আরও {c.detail.length - 2}টি (ক্লিক করো)</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 flex-wrap text-xs">
            {(["critical", "major", "minor"] as const).map((k) => (
              <span key={k} className="pill !py-0" style={{ background: sevStyle[k].bg }}>
                {sevStyle[k].label}: {k === "critical" ? "শরীর/বস্তুতে ঢোকা, পিছলানো/ভাসা, অসম্ভব নাগাল, টেলিপোর্ট, মুখে বাবল, অডিও গরমিল → রিলিজ বন্ধ" : k === "major" ? "অস্বাভাবিক নড়াচড়া, রোবটিক অঙ্গভঙ্গি, ইউনিসন → প্রোডাকশনের আগে ঠিক" : "ছোটখাটো পালিশ/নথিবদ্ধ তথ্য"}
              </span>
            ))}
          </div>
        </section>

        <section id="cast" className="space-y-5">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold">
              এই টেকের কাস্ট <span className="text-sm font-display opacity-60">· সিড {seed}</span>
            </h2>
            <p className="opacity-75 mt-1">চেহারার সাথে প্রত্যেকের আচরণ-প্রোফাইলও আলাদা, আর সিড একই থাকলে প্রতিটি দৃশ্যে একই থাকে।</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tl.cast.map((c) => {
              const spot = scene.spots.find((s) => s.id === c.spot);
              const p = c.profile;
              return (
                <div key={c.id} className="card p-4 flex flex-col">
                  <div className="rounded-xl bg-paper border-[3px] border-ink px-2 pt-2" style={{ boxShadow: `inset 0 -10px 0 ${c.spec.color}22` }}>
                    <Avatar tl={tl} id={c.id} />
                  </div>
                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    <span className="text-xl font-bold">{c.spec.name}</span>
                    <span className="pill !py-0 text-sm" style={{ background: c.spec.color + "33" }}>{c.spec.archetypeLabel}</span>
                  </div>
                  <div className="text-xs opacity-60 font-display mt-0.5">role: {c.id} · {c.spec.age} · {c.spec.build} · {c.spec.outfit} · {c.spec.hair}</div>
                  <div className="flex flex-wrap gap-1.5 mt-2 text-xs">
                    <span className="pill !py-0">{TEMP[p.temperament]}</span>
                    <span className="pill !py-0">হাঁটা: {GAIT[p.gait]}</span>
                    <span className="pill !py-0">প্রধান হাত: {p.dominant === "R" ? "ডান" : "বাঁ"}</span>
                    <span className="pill !py-0">{EYE[p.eyeStyle]}</span>
                    <span className="pill !py-0">দূরত্ব {Math.round(p.space)}px</span>
                    <span className="pill !py-0">অঙ্গভঙ্গি {Math.round(p.gestureRate * 100)}%</span>
                  </div>
                  <p className="text-sm mt-2 leading-snug"><b>কেন এখানে:</b> {spot?.why}{c.hidden ? " (পরে দৃশ্যে ঢোকে)" : ""}</p>
                  {c.props.length > 0 && <p className="text-sm mt-1"><b>হাতে:</b> {c.props.map((x) => PROP_INFO[x].label).join(", ")}</p>}
                </div>
              );
            })}
          </div>
        </section>

        <section id="qa" className="space-y-5">
          <div className="flex flex-wrap items-end gap-4">
            <div className="max-w-2xl">
              <h2 className="text-3xl md:text-4xl font-bold">QA ল্যাব — ১০টি বাধ্যতামূলক টেস্ট</h2>
              <p className="opacity-75 mt-1">প্রতিটি টেস্ট আলাদা ল্যাব-দৃশ্য কম্পাইল করে পুরো ভ্যালিডেটর চালায়; একটি Critical ঘটলেই টেস্ট ফেল। এখানে ৩টি সিডে চলে (টার্মিনালে <code>npx tsx scripts/qa.ts</code> দিলে ৫টি সিড)।</p>
            </div>
            <button className="btn ml-auto" onClick={runQa} disabled={qaBusy}>{qaBusy ? "চলছে…" : "▶ সব টেস্ট চালাও"}</button>
          </div>
          {qa && qaSummary && (
            <div className="card p-4 space-y-3">
              <div className="font-bold text-lg">{qaSummary.pass === qaSummary.total ? "✅" : "⛔"} {qaSummary.pass}/{qaSummary.total} পাস</div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b-[3px] border-ink"><th className="py-1 pr-3">#</th><th className="pr-3">টেস্ট</th>{[3, 7, 42].map((s) => <th key={s} className="pr-3">সিড {s}</th>)}</tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((t) => (
                      <tr key={t} className="border-b border-ink/20 align-top">
                        <td className="py-1.5 pr-3 font-bold">{t}</td>
                        <td className="pr-3">{qa.find((r) => r.test === t)?.title}</td>
                        {[3, 7, 42].map((s) => {
                          const r = qa.find((x) => x.test === t && x.seed === s);
                          return (
                            <td key={s} className="pr-3">
                              {r?.pass ? <span className="font-bold text-leaf">PASS</span> : <span className="font-bold text-rose">FAIL</span>}
                              {r && !r.pass && <div className="text-xs text-rose max-w-[220px]">{r.failures.slice(0, 2).join(" · ")}</div>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <details>
                <summary className="cursor-pointer font-semibold">পরিমাপের নোট</summary>
                <ul className="text-sm mt-2 space-y-1">
                  {qa.filter((r) => r.seed === 7).flatMap((r) => r.notes.map((n, i) => <li key={r.test + "-" + i}><b>টেস্ট {r.test}:</b> {n}</li>))}
                </ul>
              </details>
            </div>
          )}
        </section>

        <section id="script" className="space-y-5">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold">স্ক্রিপ্ট → অভিনয়</h2>
            <p className="opacity-75 mt-1">যেকোনো লাইনে ক্লিক করলে ভিডিও সেখান থেকে চলবে।</p>
          </div>
          <div className="card p-4 max-h-[460px] overflow-y-auto space-y-2">
            {transcript.map((r, i) =>
              r.kind === "narr" ? (
                <button key={i} onClick={() => seek(r.f)} className="block w-full text-left rounded-xl px-4 py-2 bg-ink text-cream cursor-pointer">
                  <span className="text-mustard font-bold mr-3 text-sm">ধারাভাষ্য · {(r.f / 30).toFixed(1)}s</span>
                  {r.text}
                </button>
              ) : (
                <button key={i} onClick={() => seek(r.f - 14)} className="block w-full text-left rounded-xl px-4 py-2 border-[3px] border-ink bg-cream cursor-pointer" style={{ borderLeftColor: r.color, borderLeftWidth: 10 }}>
                  <span className="font-bold mr-3 text-sm" style={{ color: r.color }}>{r.who} · {(r.f / 30).toFixed(1)}s</span>
                  {r.text}
                </button>
              )
            )}
          </div>
        </section>

        <section id="about" className="space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold">ব্লুপ্রিন্ট অনুযায়ী কী বদলাল</h2>
          <div className="grid md:grid-cols-2 gap-4 text-sm leading-relaxed">
            {[
              ["A · চরিত্র-পরিচয়", "প্রতিটি মানুষের স্থায়ী আচরণ-প্রোফাইল: প্রভাবশালী হাত, হাঁটার ধরন, গতি, অঙ্গভঙ্গির হার, চোখাচোখির ধরন, ব্যক্তিগত দূরত্ব, প্রতিক্রিয়ার দেরি, ব্লিংক-ছন্দ, ভঙ্গি (slouch), মুখের অসমতা।"],
              ["B · চলাচল ও সংঘর্ষ", "পুরো শরীরের ফুটপ্রিন্ট; গ্রিড A* + স্ট্রিং-পুলিং; অন্য মানুষ ও চলন্ত যান এড়িয়ে ঘুরে যাওয়া বা অপেক্ষা (yield); পথ না পেলে থেমে অপেক্ষা ও রিপোর্ট; ত্বরণ-মন্দন-অ্যান্টিসিপেশন; পা এখন বিশ্ব-অবস্থানে গাঁথা (হিল-টু-টো, ওজন-স্থানান্তর, কাঁধ-হিপ উল্টো দোল, বিপরীত-হাতে দোলানো), বসা/ওঠায়ও পা নড়ে না।"],
              ["C · বস্তুর সঙ্গে আচরণ", "ধরা/রাখা/তোলা/ফেলা, হাতবদলে দুই হাত মিললে তবেই মালিকানা বদল, কাপ কাত করে চুমুক, খাওয়া (থালা→কামড়→চিবানো→গেলা), খাতায় প্রভাবশালী হাতে লেখা (কলমের ডগা পাতায়), দরজার হাতল, IK-নাগালের বাইরে হাত বাড়ায় না (দরকারে এগিয়ে আসে)।"],
              ["D · সচেতনতা ও সামাজিক আচরণ", "বক্তা/শ্রোতা ভূমিকা, কেউ ঢুকলে/ফেললে/বজ্র পড়লে আলাদা দেরিতে তাকানো ও চমকানো, শ্রোতার বৈচিত্র্যময় প্রতিক্রিয়া (নড়ে/ভুরু/হাসি/ধীর পলক/ঝুঁকে আসা), একই মুহূর্তে ইউনিসন নয়, সামনে ঝোঁকা/পিছিয়ে যাওয়া।"],
              ["E · মুখ ও শরীরী ভাষা", "মিশ্রণযোগ্য মুখ-নিয়ন্ত্রণ (আলাদা ভুরু/চোখের পাতা, গাল-ওঠা, ঠোঁট-বাঁক, চোয়াল/চিবানো), ১০টি সূক্ষ্ম আবেগ (সন্দেহ, অবিশ্বাস, লজ্জা, স্বস্তি, জোর-করা হাসি, সংযত রাগ…) ও মিশ্র আবেগ; অর্থ+আবেগ+স্বভাব থেকে অঙ্গভঙ্গি (গোনা, হাত-ভাঁজ, চশমা ঠিক, অস্থির আঙুল), নীরবতাও অভিনয়।"],
              ["F · ক্যামেরা ও বাবল", "আসল টেক্সট-মাপ (canvas), ফেস-সেফ রিজিয়ন, হাত/জিনিস/ধারাভাষ্য-বার এড়ানো, বাবল-লেজ ঠিক বক্তার দিকে, ক্যামেরা-পথ ধরে পুনরায় যাচাই; জায়গা না পেলে শট নতুন করে সাজানো (zoom-out) — চুপচাপ মেনে নেওয়া হয় না।"],
              ["G · অডিও-চালিত সময়", "অডিও দিলে তার আসল দৈর্ঘ্য ও বিরতি (শক্তি-ভিত্তিক বিভাজন) মাস্টার টাইমলাইন; লাইন, মুখ, অঙ্গভঙ্গি, সাবটাইটেল তার সাথে; অ্যাকশন পিছিয়ে পড়লে দেরি গুনে Major/Critical; SRT/VTT আলাদা এক্সপোর্ট।"],
              ["সীমাবদ্ধতা (সৎভাবে)", "২D রিগে আঙুল নেই — গ্রিপ স্টাইলাইজড; পথ-পরিকল্পনা ক্রমানুসারে (par-এর ভাইবোন পরে পরিকল্পিত হয়ে আগেরজনকে এড়ায়); `take` স্টক-পয়েন্ট (কাপ-তাক, সবজির ঝুড়ি) থেকে নতুন জিনিস সৃষ্টি করে; অডিও-সেগমেন্ট শনাক্তকরণ শক্তি-ভিত্তিক, ভিন্ন সংখ্যা এলে পাঠ-ওজনে মেলানো হয়; পাশ কাটানোর সময় ২D-তে ছবির সিলুয়েট ঢাকাঢাকি হতে পারে (মেঝের পায়ের ছাপ কখনো ঢোকে না)।"],
            ].map(([t, d]) => (
              <div key={t} className="card p-4">
                <div className="font-bold text-lg mb-1">{t}</div>
                <p className="opacity-80">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="takes" className="space-y-5">
          <h2 className="text-3xl md:text-4xl font-bold">সেভ করা টেক</h2>
          {takes.length === 0 ? (
            <div className="card p-6 text-center opacity-70">এখনও কোনো টেক সেভ করা হয়নি — ওপরে “💾 টেক সেভ” চাপো।</div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {takes.map((t) => (
                <div key={t.id} className="card p-4 flex items-start gap-3">
                  <div className="flex-1">
                    <div className="font-bold">{t.title}</div>
                    <div className="text-sm opacity-75 leading-snug">{t.castSummary}</div>
                    <div className="text-xs opacity-60 mt-1 font-display">স্কোর {t.score}</div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button className="btn !py-1 text-sm" onClick={() => { pick(t.storyKey); setSeed(t.seed); window.scrollTo({ top: 0, behavior: "smooth" }); }}>লোড</button>
                    <button className="btn btn-ghost !py-1 text-sm" onClick={() => saveTakes(takes.filter((x) => x.id !== t.id))}>মুছো</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t-[3px] border-ink mt-16 py-8 text-center text-sm opacity-70">ছায়া-কাট Studio v3 · Remotion + SVG · সব ভিজ্যুয়াল কোডে আঁকা, কোনো স্টক অ্যাসেট নেই</footer>
    </div>
  );
}
