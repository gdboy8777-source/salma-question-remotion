// ─────────────────────────────────────────────────────────────────────────────
//  "সালমার প্রশ্ন" – the shot-by-shot script.
//
//  Every `N(...)` (narration) and `S(...)` (spoken line) is ONE audio unit.  The
//  units, read in order (depth-first), are exactly the order in which the narrator
//  speaks them in Narration.wav – scripts/align.ts lays them on the real audio.
//  Everything else (enter / walk / give / gesture / emote …) is acting that is
//  triggered at the moment its unit begins (`cue`).
// ─────────────────────────────────────────────────────────────────────────────
import type { Action, Emotion, GestureName, PropKind, RoleSlot, SceneId, Story } from "../engine/types";

type X = { emo?: Emotion; emo2?: Emotion; mix?: number; g?: GestureName; pointAt?: string };
const cue = (off = 0): Action => ({ t: "cue", off });
const par = (...actions: Action[]): Action => ({ t: "par", actions });
const seq = (...actions: Action[]): Action => ({ t: "seq", actions });
const wait = (frames: number): Action => ({ t: "wait", frames });

/** narration unit; optional acting that starts exactly when the narrator starts the sentence */
const bg = (...actions: Action[]): Action => ({ t: "bg", actions });
const N = (text: string, ...acts: Action[]): Action => (acts.length ? seq(cue(), bg(...acts), { t: "narrate", text }) : { t: "narrate", text });
/** spoken line; optional acting that starts a moment before the line */
const S = (who: string, to: string | string[], text: string, x: X = {}, ...acts: Action[]): Action => {
  const line: Action = { t: "say", who, to, text, ...x };
  return acts.length ? seq(cue(-10), bg(...acts), line) : line;
};

const enter = (who: string, from: string, to: string | { near: string; gap?: number }): Action => ({ t: "enter", who, from, to });
const walk = (who: string, to: string | { near: string; gap?: number }): Action => ({ t: "walk", who, to });
const sit = (who: string, spot: string): Action => ({ t: "sit", who, spot });
const stand = (who: string): Action => ({ t: "stand", who });
const emo = (who: string, e: Emotion): Action => ({ t: "emote", who, emo: e });
const g = (who: string, gg: GestureName, dur = 56, pointAt?: string): Action => ({ t: "gesture", who, g: gg, dur, pointAt });
const react = (who: string, kind: "nod" | "shake" | "laugh" | "gasp" | "sigh" | "tilt", dur = 26): Action => ({ t: "react", who, kind, dur });
const look = (who: string, at: string, dur = 60): Action => ({ t: "look", who, at, dur });
const give = (from: string, to: string, prop: PropKind, by: "giver" | "receiver" | "none" = "giver"): Action => ({ t: "give", from, to, prop, by });
const use = (who: string, kind: "drink" | "wipe" | "count"): Action => ({ t: "use", who, kind });

const R = (id: string, arch: string, spot: string, props: PropKind[] = [], hidden = false): RoleSlot => ({ id, pool: [arch], spot, props, hidden });

// colour grades ---------------------------------------------------------------
const AFTERNOON = { warm: "rgba(255,196,120,0.16)", dark: 0.3 };
const DUSK = { warm: "rgba(255,150,90,0.20)", dark: 0.42, tint: "rgb(244,206,178)" };
const NIGHT = { warm: "rgba(80,100,190,0.32)", dark: 0.66, tint: "rgb(122,134,196)" };
const COOL = { warm: "rgba(190,215,240,0.14)", dark: 0.36 };
const FLASH = { warm: "rgba(255,226,170,0.18)", dark: 0.18 };

const ch = (key: string, title: string, scene: SceneId, roles: RoleSlot[], beats: Action[], grade?: Story["grade"], logline = ""): Story => ({ key, title, en: key, scene, logline, roles, beats, grade });

export const CHAPTERS: Story[] = [
  // ───────────────────────── 1 · hook ─────────────────────────
  ch(
    "c01-hook",
    "মেসেজ",
    "flat",
    [R("salma", "salma", "mid", ["phone"]), R("rafiq", "rafiqHome", "by-tv", [], true)],
    [
      N("স্বামীর ফোনে অন্য মেয়ের মেসেজ দেখে আমি প্রথমে চিৎকার করি নাই।", enter("rafiq", "door", { near: "salma", gap: 330 }), emo("salma", "worried")),
      N("শুধু জিজ্ঞেস করছিলাম,"),
      S("salma", "rafiq", "এই মেয়েটা কে?", { emo: "suspicious", g: "open" }),
      N("রফিক জবাব দেওয়ার বদলে ফোনটা আমার হাত থেকে কেড়ে নিল।", give("salma", "rafiq", "phone", "receiver"), emo("rafiq", "irritated")),
      N("তারপর এমন কথা বলল, যেন অপরাধটা আমি করেছি। বলল,", emo("rafiq", "angry"), g("rafiq", "point", 60, "salma")),
      S("rafiq", "salma", "তোর নিজের চরিত্র ঠিক আছে তো? আমার ফোন ধরার সাহস পাস কই থেইকা?", { emo: "angry", g: "point", pointAt: "salma" }),
      wait(10),
    ],
    AFTERNOON,
    "ফ্ল্যাশ-ফরোয়ার্ড: ফোন কেড়ে নেওয়ার মুহূর্ত"
  ),

  // ───────────────────────── 2 · who we are ─────────────────────────
  ch(
    "c02-intro",
    "পরিচয়",
    "courtyard",
    [R("salma", "salma", "door-step"), R("rafiq", "rafiqHome", "yard-center"), R("tuli", "tuli", "yard-right", [], true)],
    [
      N("আমার নাম সালমা। রফিকের সঙ্গে বিয়ের ছয় বছর হইছে।", g("salma", "chest", 60), emo("salma", "happy"), walk("rafiq", { near: "salma", gap: 230 }), emo("rafiq", "happy")),
      N("আমাদের একটা মেয়ে আছে, নাম তুলি।", enter("tuli", "right", { near: "rafiq", gap: 170 }), emo("tuli", "joy"), g("salma", "open", 60)),
      wait(20),
    ],
    AFTERNOON,
    "উঠানে ছোট্ট সুখী সংসার"
  ),
  ch(
    "c03-bazaar",
    "বাজারের কাপড়ের দোকান",
    "bazaar",
    [R("rafiq", "rafiq", "cust-B", ["bag"], true), R("v1", "vegsellerwoman", "veg-stall"), R("v2", "fishseller", "fish-stall")],
    [
      N("রফিক বাজারে কাপড়ের দোকানে কাজ করে।", enter("rafiq", "left", "cust-B"), g("v1", "beckon", 70), g("v2", "wave", 60)),
      wait(40),
    ],
    FLASH,
    "বাজারের ব্যস্ত সকালে রফিক"
  ),
  ch(
    "c04-poor",
    "অভাবের সংসার",
    "courtyard",
    [R("salma", "salma", "kitchen", ["money"]), R("tuli", "tuli", "door-step")],
    [N("সংসারে অভাব ছিল, কিন্তু কোনোমতে চলতাম।", emo("salma", "worried"), use("salma", "count"), look("tuli", "salma", 80), emo("tuli", "neutral")), wait(20)],
    AFTERNOON,
    "টাকা গুনে সংসার চালানো"
  ),
  ch(
    "c05-good-man",
    "ভালো মানুষ",
    "tea-stall",
    [R("rafiq", "rafiqPanjabi", "front-counter", [], true), R("seller", "chaiwala", "counter"), R("reader", "uncle", "bench-R", ["newspaper"])],
    [
      N("বাইরে থেকে রফিককে সবাই ভালো মানুষই জানত।", enter("rafiq", "left", "front-counter"), emo("rafiq", "happy"), g("seller", "wave", 60), emo("seller", "happy")),
      N("মসজিদে যেত, মানুষের সঙ্গে মিষ্টি করে কথা বলত।", seq({ t: "take", who: "seller", prop: "cup", from: "cups" }, give("seller", "rafiq", "cup", "none")), g("rafiq", "talk", 90), emo("rafiq", "happy"), react("reader", "nod", 30)),
      wait(24),
    ],
    FLASH,
    "সবার কাছে ভদ্র রফিক"
  ),
  ch(
    "c06-change",
    "বদলে যাওয়া",
    "courtyard",
    [R("rafiq", "rafiqHome", "yard-right", ["phone"]), R("salma", "salma", "door-step")],
    [N("কিন্তু কয়েক মাস ধরে তার আচরণ বদলাইতে শুরু করছিল।", emo("rafiq", "happy"), g("rafiq", "fidget", 70), emo("salma", "suspicious"), look("salma", "rafiq", 110)), wait(20)],
    DUSK,
    "গোধূলিতে ফোনে মগ্ন রফিক, দূরে সালমার সন্দেহ"
  ),
  ch(
    "c07-night-yard",
    "রাতের উঠান",
    "courtyard",
    [R("rafiq", "rafiqHome", "door-step", ["phone"]), R("salma", "salma", "kitchen")],
    [
      N("রাতে ফোন নিয়ে উঠানে চলে যেত।", walk("rafiq", "yard-right"), look("salma", "rafiq", 90), emo("salma", "worried")),
      N("আমি কাছে গেলেই কথা থামিয়ে দিত।", walk("salma", { near: "rafiq", gap: 250 }), emo("rafiq", "nervous"), g("rafiq", "fidget", 70)),
      N("জিজ্ঞেস করলে বলত, দোকানের হিসাব।", emo("rafiq", "forced-smile"), g("rafiq", "explain", 70), emo("salma", "suspicious")),
      wait(16),
    ],
    NIGHT,
    "আড়াল করা ফোনালাপ"
  ),

  // ───────────────────────── 3 · the message ─────────────────────────
  ch(
    "c08-message",
    "মেসেজ আসে",
    "flat",
    [R("salma", "salma", "sofa-L", ["phone"]), R("rafiq", "rafiqHome", "by-tv", [], true)],
    [
      N("একদিন বিকেলে রফিক গোসল করতে গেলে ফোনে একটা মেসেজ আসে।", emo("salma", "neutral"), look("salma", "tv", 70)),
      N("স্ক্রিনে লেখা, “কাল তোমারে না দেখে মনটা খারাপ ছিল। আজ দেখা করবা?”", emo("salma", "surprised"), react("salma", "gasp", 22)),
      N("আমি ফোন খুলি নাই, শুধু স্ক্রিনে ভেসে ওঠা কথাটুকু পড়ছিলাম।", emo("salma", "sad")),
      N("রফিক ঘরে ঢুকে আমার হাতে ফোন দেখে কেড়ে নিল।", seq(enter("rafiq", "door", { near: "salma", gap: 260 }), give("salma", "rafiq", "phone", "receiver")), emo("rafiq", "angry")),
      wait(6),
      N("আমি জিজ্ঞেস করলাম,", { t: "stand", who: "salma" }),
      S("salma", "rafiq", "মেসেজটা কার?", { emo: "suspicious" }),
      N("সে বলল,"),
      S("rafiq", "salma", "দোকানের কাস্টমার।", { emo: "irritated", g: "shrug" }),
      N("আমি বললাম,"),
      S("salma", "rafiq", "কাস্টমার আবার দেখা করার কথা কয়?", { emo: "disbelief", g: "open" }),
      N("এইটুকু শুনেই সে রেগে গেল। বলল,", emo("rafiq", "angry")),
      S("rafiq", "salma", "তুই আমারে নজরদারি করিস?", { emo: "angry", g: "point", pointAt: "salma" }),
      S("rafiq", "salma", "সংসারে থাকতে হলে স্বামীর ওপর বিশ্বাস রাখতে হয়।", { emo: "angry", g: "explain" }),
    ],
    AFTERNOON,
    "ফোনে ভেসে ওঠা মেসেজ, কেড়ে নেওয়া, প্রথম মুখোমুখি"
  ),
  ch(
    "c09-reversal",
    "উল্টো অভিযোগ",
    "flat",
    [R("rafiq", "rafiqHome", "mid", ["phone"]), R("salma", "salma", "by-tv")],
    [
      N("তারপর উল্টো আমার ফোন চাইল।", g("rafiq", "beckon", 60), emo("rafiq", "angry"), walk("rafiq", { near: "salma", gap: 330 })),
      N("আমার পুরনো স্কুলের এক সহপাঠী জমির কাগজের একটা তথ্য জানতে মেসেজ দিয়েছিল। আমি শুধু বলেছিলাম, কাগজটা আমার ভাইয়ের কাছে আছে।", g("salma", "explain", 150), emo("salma", "worried")),
      N("রফিক সেই মেসেজ দেখিয়ে বলল,", g("rafiq", "point", 50, "salma")),
      S("rafiq", "salma", "তুইও তো পুরুষ মানুষের লগে কথা কস।", { emo: "angry", g: "point", pointAt: "salma" }),
      S("rafiq", "salma", "তোর চরিত্র আগে ঠিক কর।", { emo: "angry", g: "open" }),
      N("আমি অবাক হয়ে গেলাম।", emo("salma", "surprised"), react("salma", "gasp", 26)),
      N("একজনের সাধারণ মেসেজ আর গোপনে দেখা করার কথা কি এক জিনিস?", walk("rafiq", "kitchen-door"), emo("salma", "disbelief"), g("salma", "open", 80)),
      N("কিন্তু সে এমনভাবে কথা বলল, যেন দোষটা আমারই।", sit("salma", "sofa-M"), emo("salma", "sad"), react("salma", "sigh", 30), look("rafiq", "salma", 40)),
      wait(24),
    ],
    AFTERNOON,
    "দোষ উল্টে দেওয়া — সালমা স্তব্ধ"
  ),
  ch(
    "c10-mother-in-law",
    "শাশুড়ির বিচার",
    "courtyard",
    [R("shashuri", "shashuri", "pidi"), R("rafiq", "rafiqHome", "yard-center"), R("salma", "salma", "kitchen")],
    [
      N("এরপর রফিক তার মায়ের কাছে গিয়ে বলল, আমি নাকি অন্য পুরুষের সঙ্গে কথা বলি, তার ফোন ঘাঁটি, তাকে শান্তিতে থাকতে দিই না।", walk("rafiq", { near: "shashuri", gap: 200 }), g("rafiq", "explain", 150), emo("rafiq", "irritated"), emo("shashuri", "suspicious"), emo("salma", "sad"), look("salma", "rafiq", 120)),
      N("শাশুড়ি আমাকে ডেকে বললেন,", g("shashuri", "beckon", 50), walk("rafiq", "yard-right"), walk("salma", { near: "shashuri", gap: 260 })),
      S("shashuri", "salma", "সংসার করতে হইলে স্বামীর ওপর সন্দেহ করা যায় না।", { emo: "grumpy", g: "point", pointAt: "salma" }),
      N("আমি বললাম,"),
      S("salma", "shashuri", "সন্দেহ করতেছি না, শুধু প্রশ্ন করছি।", { emo: "worried", g: "open" }),
      N("কিন্তু কেউ আমার কথা শুনল না।", react("shashuri", "shake", 30), emo("shashuri", "grumpy"), emo("rafiq", "irritated"), emo("salma", "sad"), react("salma", "sigh", 30)),
      wait(16),
    ],
    AFTERNOON,
    "ছেলের পক্ষে মা — একা সালমা"
  ),
  ch(
    "c11-two-days",
    "দুই দিন",
    "rainy-home",
    [R("salma", "salma", "cot-edge"), R("tuli", "tuli", "mid")],
    [
      N("দুই দিন রফিক বাড়ি ফিরল না।", { t: "event", name: "thunder" }, emo("salma", "sad"), look("salma", "door", 90)),
      N("তুলি বারবার জিজ্ঞেস করত,", walk("tuli", { near: "salma", gap: 190 }), look("tuli", "door", 60)),
      S("tuli", "salma", "আম্মা, আব্বা কি আমার ওপর রাগ করছে?", { emo: "sad", g: "open" }),
      N("আমি কোনো জবাব দিতে পারতাম না।", emo("salma", "sad"), react("salma", "sigh", 40), g("salma", "fold", 60)),
      wait(24),
    ],
    NIGHT,
    "বৃষ্টির রাতে মেয়ের প্রশ্ন"
  ),
  ch(
    "c12-return",
    "ফিরে এসে",
    "courtyard",
    [R("rafiq", "rafiqHome", "yard-center", [], true), R("salma", "salma", "door-step")],
    [
      N("পরে রফিক ফিরে এসে বলল, আমি যদি আর কথা না বাড়াই, সে সব ভুলে যাবে।", enter("rafiq", "right", { near: "salma", gap: 340 }), emo("rafiq", "forced-smile"), g("rafiq", "explain", 120)),
      N("আমি জিজ্ঞেস করলাম,"),
      S("salma", "rafiq", "তুমি কি সত্যি কইবা, ওই মেয়ের সঙ্গে তোমার কী সম্পর্ক?", { emo: "restrained-anger", g: "open" }),
      N("সে রেগে বলল,", emo("rafiq", "angry")),
      S("rafiq", "salma", "তোর মতো মেয়ের সঙ্গে সংসার করাই ভুল হইছে।", { emo: "angry", g: "point", pointAt: "salma" }),
      S("rafiq", "salma", "চাইলে বাপের বাড়ি চলে যা।", { emo: "angry", g: "shrug" }),
      wait(10),
    ],
    DUSK,
    "ফিরে এসে আরও কঠোর রফিক"
  ),
  ch(
    "c13-leaving",
    "বাপের বাড়ির পথে",
    "courtyard",
    [R("salma", "salma", "door-step", ["phone"]), R("rafiq", "rafiqHome", "yard-center"), R("tuli", "tuli", "kitchen"), R("bhai", "bhai", "yard-right", [], true)],
    [
      N("আমি আর তর্ক করলাম না। বড় ভাইকে ফোন দিলাম।", emo("salma", "restrained-anger"), emo("rafiq", "irritated"), g("rafiq", "fold", 90)),
      N("ভাই এসে আমাকে আর তুলিকে বাপের বাড়ি নিয়ে গেল।", enter("bhai", "left", { near: "salma", gap: 250 }), emo("bhai", "worried"), look("tuli", "salma", 90)),
      N("যাওয়ার সময় রফিক বলল,", look("rafiq", "salma", 80), emo("rafiq", "angry")),
      S("rafiq", "salma", "মানুষের কাছে আমার বদনাম করবি?", { emo: "angry", g: "point", pointAt: "salma" }),
      N("আমি বললাম,", look("salma", "rafiq", 80)),
      S("salma", "rafiq", "আমি মিথ্যা বলব না, সত্যিটাও লুকামু না।", { emo: "restrained-anger", g: "chest" }),
      bg(walk("bhai", "exit:left:930"), seq(wait(12), walk("salma", "exit:left:1000")), seq(wait(34), walk("tuli", "exit:left:860"))),
      wait(60),
    ],
    DUSK,
    "প্রস্থান — মাথা উঁচু করে"
  ),
  ch(
    "c14-lane",
    "চলার পথ",
    "lane",
    [R("bhai", "bhai", "lane-R", [], true), R("salma", "salma", "table-far", ["bag"], true), R("tuli", "tuli", "by-table", [], true)],
    [N("বাপের বাড়িতে গিয়ে ভাবছিলাম, ছয় বছরের সংসারে এমন কী কমতি ছিল যে রফিক আরেকজনের কাছে গোপনে গেল?", par(enter("bhai", "left", "lane-R"), seq(wait(45), enter("salma", "left", "table-far")), seq(wait(85), enter("tuli", "left", "by-table"))), emo("salma", "sad")), wait(20)],
    COOL,
    "গলিপথে ভাইয়ের সঙ্গে সালমা ও তুলি"
  ),
  ch(
    "c15-why",
    "কেন",
    "courtyard",
    [R("salma", "salma", "yard-center"), R("maa", "maa", "pidi"), R("tuli", "tuli", "yard-right")],
    [
      N("নিজের কোনো কষ্ট থাকলে সে আমারে বলতে পারত।", emo("salma", "sad"), g("salma", "open", 70), look("maa", "salma", 90), emo("maa", "worried")),
      N("কিন্তু সে কথা না বলে আমার চরিত্র নিয়েই প্রশ্ন তুলল।", emo("salma", "restrained-anger"), react("salma", "shake", 30), walk("tuli", { near: "salma", gap: 150 })),
      wait(20),
    ],
    COOL,
    "বাপের বাড়ির উঠানে সালমার ভাবনা"
  ),

  // ───────────────────────── 4 · the other woman ─────────────────────────
  ch(
    "c16-call-rings",
    "অচেনা নম্বর",
    "courtyard",
    [R("salma", "salma", "yard-center", ["phone"]), R("maa", "maa", "pidi"), R("tuli", "tuli", "yard-right")],
    [
      N("এর কয়েক দিন পর অচেনা নম্বর থেকে ফোন এল।", emo("salma", "surprised"), look("salma", "door", 40), look("maa", "salma", 60)),
      N("এক নারী জিজ্ঞেস করলেন,", emo("salma", "nervous"), g("salma", "fidget", 50)),
    ],
    DUSK,
    "অচেনা নম্বরের ফোন"
  ),
  ch("c17-woman-asks", "ওপাশের নারী", "flat", [R("woman", "otherWoman", "mid", ["phone"])], [S("woman", [], "আপনি কি রফিকের স্ত্রী?", { emo: "nervous", g: "fidget" }), wait(8)], AFTERNOON, "ফোনের ওপাশে অচেনা নারী"),
  ch("c18-salma-yes", "জি", "courtyard", [R("salma", "salma", "yard-center", ["phone"]), R("maa", "maa", "pidi")], [S("salma", [], "জি।", { emo: "worried" }), N("তিনি কিছুক্ষণ চুপ থেকে বললেন,", emo("salma", "worried"))], DUSK, "সালমার সংক্ষিপ্ত উত্তর"),
  ch(
    "c19-woman-says",
    "রফিকের মিথ্যা",
    "flat",
    [R("woman", "otherWoman", "mid", ["phone"])],
    [N("রফিক নাকি তাঁকে বলেছে, আমাদের সংসার অনেক আগেই শেষ। শুধু মেয়ের জন্য একই বাড়িতে থাকি।", emo("woman", "sad"), g("woman", "explain", 120), walk("woman", "sofa-M")), wait(10)],
    AFTERNOON,
    "নারীর স্বীকারোক্তি"
  ),
  ch("c20-shock", "স্বাভাবিক সংসার", "courtyard", [R("salma", "salma", "yard-center", ["phone"]), R("maa", "maa", "pidi")], [N("তিনি জানতেন না, রফিক এখনো আমার সঙ্গে স্বাভাবিক সংসার করতেছে।", emo("salma", "disbelief"), react("salma", "gasp", 26), emo("maa", "worried")), wait(20)], DUSK, "আসল সত্য প্রকাশ"),
  ch(
    "c21-screenshots",
    "মেসেজের ছবি",
    "rainy-home",
    [R("salma", "salma", "cot-edge", ["phone"])],
    [N("পরে তিনি রফিকের পাঠানো কয়েকটা মেসেজের ছবি পাঠালেন। সেখানে রফিক লিখেছে, সে নাকি শিগগিরই আমার কাছ থেকে আলাদা হবে।", emo("salma", "sad"), react("salma", "shake", 30), look("salma", "lamp", 80)), wait(16)],
    NIGHT,
    "রাতে ফোনের ছবি দেখে সালমা"
  ),
  ch(
    "c22-lies-flashback",
    "অথচ সেই সময়ে",
    "courtyard",
    [R("rafiq", "rafiqHome", "yard-center", ["money", "bag"]), R("salma", "salma", "kitchen"), R("maa", "maa", "pidi")],
    [
      N("অথচ ওই সময়েই সে আমার সঙ্গে তুলির স্কুলের খরচ নিয়ে কথা বলেছে,", walk("rafiq", { near: "salma", gap: 260 }), g("rafiq", "explain", 80), emo("rafiq", "happy"), emo("salma", "happy")),
      N("আমার মায়ের ওষুধ কিনে দিয়েছে,", seq(give("rafiq", "salma", "money", "none"), walk("rafiq", { near: "maa", gap: 250 }))),
      N("আর নতুন ঘর তোলার স্বপ্ন দেখিয়েছে।", give("rafiq", "maa", "bag", "none"), g("rafiq", "open", 70), emo("rafiq", "happy"), emo("maa", "happy")),
      wait(10),
    ],
    FLASH,
    "ফ্ল্যাশব্যাক: মিষ্টি মুখে অভিনয়"
  ),
  ch(
    "c23-salma-replies",
    "আপনাকেও মিথ্যা বলেছে",
    "rainy-home",
    [R("salma", "salma", "cot-edge", ["phone"])],
    [
      N("আমি ওই নারীকে গালি দিই নাই। বললাম,", emo("salma", "neutral")),
      S("salma", [], "আপনাকেও সে মিথ্যা বলছে।", { emo: "restrained-anger", g: "open" }),
      S("salma", [], "আমার সঙ্গে তার সংসার শেষ হয় নাই।", { emo: "restrained-anger", g: "chest" }),
      wait(10),
    ],
    NIGHT,
    "সালমার শান্ত দৃঢ়তা"
  ),
  ch(
    "c24-woman-cries",
    "আমি জানতাম না",
    "flat",
    [R("woman", "otherWoman", "sofa-M", ["phone"])],
    [
      N("ওপাশ থেকে তিনি কাঁদতে কাঁদতে বললেন,", emo("woman", "sad"), react("woman", "sigh", 40)),
      S("woman", [], "আমি সত্যিটা জানতাম না।", { emo: "sad", g: "chest" }),
      S("woman", [], "জানলে এই সম্পর্কে জড়াইতাম না।", { emo: "sad", g: "open" }),
      wait(10),
    ],
    NIGHT,
    "কান্নায় ভেঙে পড়া নারী"
  ),
  ch(
    "c25-understand",
    "সুবিধামতো মিথ্যা",
    "rainy-home",
    [R("salma", "salma", "cot-edge", ["phone"])],
    [
      N("তখন বুঝলাম, রফিক শুধু আমার কাছেই না, ওই নারীর কাছেও নিজের সুবিধামতো মিথ্যা বলেছে।", emo("salma", "disbelief"), react("salma", "nod", 30), emo("salma", "restrained-anger")),
      N("পরে রফিকের এক পরিচিত মানুষের কাছ থেকে ওই নারী আমার নম্বর পেয়েছিলেন।", react("salma", "tilt", 40), look("salma", "door", 60)),
      wait(20),
    ],
    NIGHT,
    "সালমার উপলব্ধি"
  ),

  // ───────────────────────── 5 · the family meeting ─────────────────────────
  ch(
    "c26-meeting-1",
    "দুই পরিবারের বৈঠক",
    "flat",
    [R("elder", "murubbi", "sofa-L"), R("shashuri", "shashuri", "kitchen-door"), R("rafiq", "rafiqPanjabi", "sofa-R"), R("bhai", "bhai", "by-tv"), R("salma", "salma", "mid", ["phone"])],
    [
      N("কয়েক দিন পর দুই পরিবারের বড়রা বসল। রফিকও ছিল।", emo("elder", "neutral"), emo("rafiq", "irritated")),
      N("শুরুতেই সে বলল, আমি নাকি সংসার ভাঙতে চাই, তাই অন্য মেয়েকে দিয়ে মিথ্যা কথা বলাচ্ছি।", emo("rafiq", "angry"), g("rafiq", "point", 100, "salma"), look("elder", "rafiq", 80), look("shashuri", "salma", 80)),
      N("আমি তর্ক না করে ওই নারীর পাঠানো মেসেজগুলো দেখালাম। নম্বর আর তারিখসহ কথাগুলো ছিল।", give("salma", "elder", "phone", "giver"), look("rafiq", "elder", 60)),
      N("রফিক প্রথমে বলল, ছবি বানানো। পরে ওই নারী ফোনে একই কথা বললে সে চুপ হয়ে গেল।", react("rafiq", "shake", 30), g("rafiq", "shrug", 60), emo("rafiq", "nervous"), react("elder", "nod", 30)),
      wait(10),
    ],
    AFTERNOON,
    "প্রমাণ হাতে সালমা"
  ),
  ch(
    "c27-meeting-2",
    "ভুল নাকি অপরাধ",
    "flat",
    [R("elder", "murubbi", "sofa-L"), R("shashuri", "shashuri", "kitchen-door"), R("rafiq", "rafiqPanjabi", "sofa-R"), R("bhai", "bhai", "by-tv"), R("salma", "salma", "mid")],
    [
      N("তার মা বললেন,", g("shashuri", "talk", 40)),
      S("shashuri", "salma", "পুরুষ মানুষের একটু-আধটু ভুল হইতেই পারে।", { emo: "grumpy", g: "explain" }),
      S("shashuri", "salma", "সংসার করতে গেলে মেয়েদের অনেক কিছু সহ্য করতে হয়।", { emo: "grumpy", g: "point", pointAt: "salma" }),
      N("আমি বললাম,", emo("salma", "restrained-anger")),
      S("salma", ["shashuri", "elder"], "ভুল একবার হইতে পারে।", { emo: "restrained-anger", g: "explain" }),
      S("salma", ["shashuri", "elder"], "কিন্তু মাসের পর মাস মিথ্যা বলা, আর নিজের দোষ ঢাকতে বউয়ের চরিত্রে দাগ লাগানো কি ভুল?", { emo: "angry", g: "open" }),
      S("salma", ["rafiq", "elder"], "আমি প্রশ্ন করছি, আর সে আমারে অপরাধী বানাইছে।", { emo: "angry", g: "point", pointAt: "rafiq" }),
      S("salma", ["shashuri", "elder"], "আমি কি বউ বলেই সব অপবাদ সহ্য করব?", { emo: "sad", emo2: "angry", mix: 0.4, g: "chest" }),
      N("রফিক মাথা নিচু করে বসে ছিল। আমি তাকে জিজ্ঞেস করলাম,", emo("rafiq", "embarrassed"), react("rafiq", "sigh", 40)),
      S("salma", "rafiq", "তুমি যদি আমার ফোনে এমন মেসেজ পাইতা, আমি যদি তোমারে চরিত্রহীন বলতাম, তুমি কি মেনে নিতে?", { emo: "restrained-anger", g: "open" }),
      N("সে কোনো উত্তর দিল না।", emo("rafiq", "embarrassed"), look("elder", "rafiq", 80)),
      wait(24),
    ],
    AFTERNOON,
    "সালমার প্রশ্ন — রফিকের নীরবতা"
  ),
  ch(
    "c28-meeting-3",
    "সালমার শর্ত",
    "flat",
    [R("elder", "murubbi", "sofa-L"), R("shashuri", "shashuri", "kitchen-door"), R("rafiq", "rafiqPanjabi", "sofa-R"), R("bhai", "bhai", "by-tv"), R("salma", "salma", "mid")],
    [
      N("সেদিনই আমি তালাকের সিদ্ধান্ত নিই নাই। আবার সব ভুলে তার কাছে ফিরেও যাই নাই।", emo("salma", "neutral"), g("salma", "open", 90)),
      N("আমি বললাম, তুলি আমার সঙ্গে থাকবে।", g("salma", "chest", 60), emo("salma", "restrained-anger"), react("bhai", "nod", 26)),
      N("রফিক যদি সত্যিই সংসার বাঁচাতে চায়, তবে ওই সম্পর্ক শেষ করতে হবে, নিজের মিথ্যা স্বীকার করতে হবে, আর কথায় নয়, কাজে প্রমাণ করতে হবে যে সে বদলাতে চায়।", g("salma", "count", 200), look("rafiq", "salma", 80), emo("rafiq", "embarrassed"), react("elder", "nod", 30)),
      N("শুধু কান্না করে ক্ষমা চাইলে ভাঙা বিশ্বাস ফেরত আসে না।", g("salma", "explain", 80), emo("salma", "sad"), react("shashuri", "sigh", 30)),
      wait(24),
    ],
    AFTERNOON,
    "শর্ত ঠিক করে দেওয়া"
  ),

  // ───────────────────────── 6 · weeks later ─────────────────────────
  ch(
    "c29-visit",
    "পুতুল",
    "courtyard",
    [R("salma", "salma", "door-step"), R("tuli", "tuli", "yard-right"), R("rafiq", "rafiqHome", "yard-center", ["doll"], true)],
    [
      N("কয়েক সপ্তাহ পর রফিক মেয়েকে দেখতে এল। তুলির জন্য একটা পুতুল এনেছিল।", enter("rafiq", "left", "yard-center"), emo("rafiq", "forced-smile"), emo("tuli", "surprised")),
      N("তুলি বাবাকে দেখে দৌড়ে গেল, আর আমি দূর থেকে দাঁড়িয়ে রইলাম।", seq(walk("tuli", { near: "rafiq", gap: 300 }), give("rafiq", "tuli", "doll", "giver")), emo("tuli", "joy"), emo("salma", "restrained-anger"), g("salma", "fold", 120)),
      N("যাওয়ার সময় রফিক বলল,", walk("rafiq", { near: "salma", gap: 400 }), emo("rafiq", "sad")),
      S("rafiq", "salma", "সালমা, আরেকবার সুযোগ দে।", { emo: "sad", g: "open" }),
      N("আমি বললাম,", emo("salma", "neutral")),
      S("salma", "rafiq", "সুযোগ চাইলে আগে বুঝতে হবে, তুমি কী ভাঙছ।", { emo: "restrained-anger", g: "explain" }),
      S("salma", "rafiq", "আমারে শুধু বউ ভাবলে হবে না, মানুষ হিসাবেও সম্মান দিতে হবে।", { emo: "restrained-anger", g: "chest" }, walk("rafiq", "exit:left:960")),
      wait(20),
    ],
    AFTERNOON,
    "পুতুল, সুযোগ চাওয়া — সালমার শর্ত"
  ),
  ch(
    "c30-people-will-say",
    "মানুষ কী বলবে",
    "courtyard",
    [R("maa", "maa", "pidi"), R("salma", "salma", "door-step")],
    [
      N("আমার মা একদিন বললেন,", walk("salma", { near: "maa", gap: 260 }), emo("maa", "worried")),
      S("maa", "salma", "মানুষ কী বলবে? মেয়েমানুষের সংসার আলাদা হইলে কথা তো উঠবেই।", { emo: "worried", g: "open" }),
      N("আমি বললাম,"),
      S("salma", "maa", "মানুষ তো আমারে চরিত্রহীন বলার সময়ও চুপ ছিল।", { emo: "restrained-anger", g: "open" }),
      S("salma", "maa", "এখন তারা যা খুশি বলুক।", { emo: "neutral", g: "shrug" }),
      S("salma", "maa", "আমার মেয়ে যেন বড় হয়ে না শেখে, স্বামী অন্যায় করলে স্ত্রীরেই মাথা নিচু করে থাকতে হয়।", { emo: "sad", emo2: "restrained-anger", mix: 0.5, g: "chest" }),
      wait(20),
    ],
    COOL,
    "মায়ের উদ্বেগ, মেয়ের সিদ্ধান্ত"
  ),
  ch(
    "c31-ending",
    "সম্মান",
    "ghat",
    [R("salma", "salma", "ghat-A"), R("tuli", "tuli", "ghat-B", ["doll"]), R("boatman", "boatman", "boat-stand", ["oar"])],
    [
      N("আমি জানি না, রফিক আর আমি কোনোদিন আগের মতো একসঙ্গে থাকতে পারব কি না।", emo("salma", "sad"), look("salma", "sky", 120), g("boatman", "wave", 60)),
      N("কিন্তু একটা কথা বুঝেছি, সংসার টিকিয়ে রাখার দায়িত্ব শুধু একজনের না।", emo("salma", "neutral"), g("salma", "explain", 100), walk("salma", { near: "tuli", gap: 190 })),
      N("পরকীয়া করে ধরা পড়ার পর নিজের স্ত্রীকে চরিত্রহীন বলা কোনো ভুলের আড়াল না, এটা আরেকটা অন্যায়।", emo("salma", "restrained-anger"), g("salma", "open", 120), emo("tuli", "happy")),
      N("যে নারী নিজের সম্মান রক্ষার জন্য প্রশ্ন করে, সে সংসার ভাঙতে চায় না।", emo("salma", "neutral"), g("salma", "chest", 80), look("tuli", "salma", 80)),
      N("সে শুধু চায়, সংসারের ভেতর তারও মানুষ হিসেবে সম্মান থাকুক।", emo("salma", "happy"), emo("tuli", "joy"), g("salma", "open", 100)),
      wait(70),
    ],
    undefined,
    "গোধূলির ঘাটে সালমা ও তুলি — সমাপ্তি"
  ),
];

/** very quiet, sparse sound cues placed on a chapter's unit (index inside the chapter, frame offset) */
export const SFX_HINTS: Record<string, { unit: number; off: number; kind: "buzz" | "knock" | "door" | "ring" | "hush" | "thunder" }[]> = {
  "c01-hook": [{ unit: 0, off: 20, kind: "door" }],
  "c08-message": [
    { unit: 0, off: 50, kind: "buzz" },
    { unit: 3, off: 6, kind: "door" },
  ],
  "c11-two-days": [{ unit: 0, off: 4, kind: "thunder" }],
  "c13-leaving": [{ unit: 1, off: 0, kind: "buzz" }],
  "c16-call-rings": [{ unit: 0, off: 40, kind: "ring" }],
  "c21-screenshots": [{ unit: 0, off: 60, kind: "buzz" }],
};
