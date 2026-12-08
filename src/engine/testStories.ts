import type { Action, Emotion, GestureName, Story } from "./types";

// ───────────────────────────────────────────────────────────────────────────
//  QA lab stories – one per mandatory test of the blueprint (§4).
// ───────────────────────────────────────────────────────────────────────────
type Extra = { emo?: Emotion; emo2?: Emotion; mix?: number; g?: GestureName; pointAt?: string };
const say = (who: string, to: string | string[], text: string, x: Extra = {}): Action => ({ t: "say", who, to, text, ...x });
const nar = (text: string, dur?: number): Action => ({ t: "narrate", text, dur });

export const LAB_STORIES: Story[] = [
  {
    key: "lab-1-narrow-pass",
    title: "টেস্ট ১ · সরু গলিতে পাশ কাটানো",
    en: "Two people pass in a narrow lane",
    scene: "lane",
    logline: "দুজন উল্টো দিক থেকে একই সরু গলিতে হাঁটে — গায়ে গা না লাগিয়ে পাশ কাটায়।",
    lab: { test: 1, title: "Narrow-path pass" },
    roles: [
      { id: "a", pool: ["rickshaw", "farmer", "officeman"], spot: "lane-L" },
      { id: "b", pool: ["mother", "youngWoman", "hijabi"], spot: "lane-R" },
    ],
    beats: [
      { t: "par", actions: [{ t: "walk", who: "a", to: "lane-R" }, { t: "walk", who: "b", to: "lane-L" }] },
      say("a", "b", "ইশ, গলিটা কত সরু! আপনি আগে যান।", { emo: "embarrassed" }),
      say("b", "a", "ধন্যবাদ ভাই, আপনিও ভালো থাকবেন।", { emo: "relieved" }),
    ],
  },
  {
    key: "lab-2-street",
    title: "টেস্ট ২ · চলন্ত গাড়ি এড়িয়ে রাস্তা পার",
    en: "Crossing a street with moving vehicles",
    scene: "street",
    logline: "পথচারী সিএনজি আর রিকশার ফাঁক বুঝে রাস্তা পার হয় — গাড়ির ভেতর দিয়ে নয়।",
    lab: { test: 2, title: "Street crossing" },
    roles: [
      { id: "walker", pool: ["officeman", "youngWoman", "farmer", "uncle"], spot: "near-L" },
      { id: "friend", pool: ["mother", "teenGirl", "hijabi"], spot: "far-R" },
    ],
    beats: [
      nar("দুপুরের মোড়। দুই লেনে সিএনজি আর রিকশা ছুটছে।", 60),
      { t: "walk", who: "walker", to: "far-L" },
      say("friend", "walker", "এই যে এদিকে! সাবধানে এসো।", { emo: "worried", g: "beckon" }),
      { t: "walk", who: "walker", to: "near-R" },
      say("walker", "friend", "বাপ রে, কী ভিড়! এবার ওপারে যাই।", { emo: "relieved" }),
    ],
  },
  {
    key: "lab-3-furniture",
    title: "টেস্ট ৩ · আসবাব ঘুরে সঠিক জায়গায় থামা",
    en: "Walking around furniture to the right place",
    scene: "flat",
    logline: "মা রান্নাঘর থেকে সোফা আর টেবিল ঘুরে ঠিক জায়গায় গিয়ে থামে।",
    lab: { test: 3, title: "Furniture walk-around" },
    roles: [
      { id: "mom", pool: ["mother"], spot: "kitchen-door" },
      { id: "dad", pool: ["officeman", "uncle"], spot: "sofa-R" },
    ],
    beats: [
      { t: "walk", who: "mom", to: "mid" },
      say("mom", "dad", "খেলা পরে দেখো, আমি এখানেই আছি।", { emo: "neutral" }),
      { t: "walk", who: "mom", to: "by-tv" },
      say("dad", "mom", "আরে, টিভির সামনে দাঁড়িয়ো না!", { emo: "irritated" }),
      { t: "walk", who: "mom", to: "kitchen-door" },
    ],
  },
  {
    key: "lab-4-cup-handoff",
    title: "টেস্ট ৪ · দুজনের কাপ হাতবদল",
    en: "Cup handed over, then handed back",
    scene: "lane",
    logline: "একজন কাপ বাড়িয়ে দেয়, অন্যজন হাতে নিয়ে আবার ফেরত দেয় — কাপ কখনো লাফায় না।",
    lab: { test: 4, title: "Cup handoff both ways" },
    roles: [
      { id: "a", pool: ["mother", "youngWoman"], spot: "by-table", props: ["cup"] },
      { id: "b", pool: ["uncle", "officeman", "farmer"], spot: "table-far" },
    ],
    beats: [
      say("a", "b", "নিন, গরম চা। হাত পুড়িয়ে ফেলবেন না!", { emo: "happy" }),
      { t: "give", from: "a", to: "b", prop: "cup" },
      say("b", "a", "আহ্, দারুণ! একটু ধরুন তো, আমি জুতোটা ঠিক করি।", { emo: "joy" }),
      { t: "give", from: "b", to: "a", prop: "cup" },
      say("a", "b", "এই নিন, আপনার কাপ।", { emo: "forced-smile" }),
    ],
  },
  {
    key: "lab-5-write",
    title: "টেস্ট ৫ · খাতায় লেখা",
    en: "Writing in a notebook",
    scene: "lane",
    logline: "বাঁ হাতে খাতা, ডান হাতে কলম — কলমের ডগা ঠিক পাতার ওপর।",
    lab: { test: 5, title: "Notebook writing" },
    roles: [{ id: "writer", pool: ["teenBoy", "teenGirl", "officeman"], spot: "by-table", props: ["notebook", "pen"] }],
    beats: [
      nar("বিকেলের গলিতে একজন মন দিয়ে হিসাব লিখছে।", 50),
      { t: "write", who: "writer", dur: 150 },
      say("writer", [], "হুম, হিসাবটা মিলে গেছে।", { emo: "relieved" }),
    ],
  },
  {
    key: "lab-6-eat-drink",
    title: "টেস্ট ৬ · খাওয়া ও পান করা",
    en: "Eating and drinking with prop continuity",
    scene: "lane",
    logline: "কাপ টেবিলে রেখে থালা থেকে পিঠা খায়; তারপর কাপ তুলে চুমুক দেয়।",
    lab: { test: 6, title: "Eat and drink" },
    roles: [{ id: "eater", pool: ["boyChild", "girlChild", "teenBoy"], spot: "by-table", props: ["plate", "cup"] }],
    beats: [
      { t: "put", who: "eater", prop: "cup", at: "table" },
      { t: "eat", who: "eater", bites: 2 },
      { t: "put", who: "eater", prop: "plate", at: "table-L" },
      { t: "take", who: "eater", prop: "cup", from: "table" },
      { t: "use", who: "eater", kind: "drink" },
      say("eater", [], "আহ্, কী মজা!", { emo: "joy" }),
    ],
  },
  {
    key: "lab-7-sit-rise",
    title: "টেস্ট ৭ · মোড়ায় বসা ও ওঠা",
    en: "Sitting on a stool and rising again",
    scene: "lane",
    logline: "হেঁটে এসে মোড়ার সামনে দাঁড়ায়, পা মাটিতে রেখেই বসে; কথা শেষে আবার উঠে হাঁটে।",
    lab: { test: 7, title: "Sit and rise" },
    roles: [
      { id: "sitter", pool: ["uncle", "grandpa", "farmer"], spot: "lane-L" },
      { id: "mate", pool: ["youngWoman", "teenGirl"], spot: "by-table" },
    ],
    beats: [
      { t: "sit", who: "sitter", spot: "stool" },
      say("sitter", "mate", "একটু বসে নিই, পা ধরে গেছে।", { emo: "tired" }),
      say("mate", "sitter", "জিরিয়ে নিন চাচা, তাড়া নেই।", { emo: "happy" }),
      { t: "stand", who: "sitter" },
      { t: "walk", who: "sitter", to: "lane-R" },
    ],
  },
  {
    key: "lab-8-group",
    title: "টেস্ট ৮ · দলগত আলাপ — আলাদা প্রতিক্রিয়া",
    en: "Group conversation with varied reactions",
    scene: "courtyard",
    logline: "তিনজনের কথাবার্তা — সন্দেহ, লজ্জা, অবিশ্বাস, স্বস্তি; কেউ একসাথে মাথা নাড়ে না।",
    lab: { test: 8, title: "Group conversation" },
    roles: [
      { id: "nani", pool: ["grandma"], spot: "pidi" },
      { id: "mother", pool: ["mother", "youngWoman"], spot: "door-step" },
      { id: "kid", pool: ["boyChild", "girlChild", "teenBoy"], spot: "yard-center" },
    ],
    beats: [
      say("nani", ["mother", "kid"], "ডিম তো পাঁচটা ছিল, এখন দেখছি তিনটা! কে নিল?", { emo: "suspicious" }),
      say("kid", "nani", "আমি... মানে... আমি শুধু একটা নিয়েছিলাম।", { emo: "embarrassed", g: "adjust" }),
      say("mother", "kid", "একটা? সত্যি বলছিস?", { emo: "disbelief" }),
      say("kid", ["nani", "mother"], "আচ্ছা, দুটো। কিন্তু ক্ষুধা পেয়েছিল!", { emo: "nervous", emo2: "forced-smile", mix: 0.4 }),
      say("nani", "kid", "এত ক্ষুধা! আমি রাগ করিনি, বুঝলি?", { emo: "restrained-anger", emo2: "relieved", mix: 0.3 }),
      say("mother", ["nani", "kid"], "যাক, তাহলে আজ সবাই মিলে খিচুড়ি খাব।", { emo: "joy" }),
    ],
  },
  {
    key: "lab-9-bubbles",
    title: "টেস্ট ৯ · বাবল-সেফটি (লম্বা সংলাপ, ঘেঁষাঘেঁষি)",
    en: "Bubble stress test with long lines",
    scene: "lane",
    logline: "তিনজন কাছাকাছি, লম্বা সংলাপ ও ক্যামেরা বদল — কোনো বাবল মুখ ঢাকে না।",
    lab: { test: 9, title: "Bubble safety" },
    roles: [
      { id: "a", pool: ["uncle", "officeman"], spot: "by-table" },
      { id: "b", pool: ["mother", "youngWoman"], spot: "table-far" },
      { id: "c", pool: ["teenBoy", "boyChild"], spot: "lane-R" },
    ],
    beats: [
      say("a", ["b", "c"], "শোনো সবাই, আজ বিকেলে পাড়ার মাঠে বড় একটা খেলা হবে, আর জিতলে সবাইকে মিষ্টি খাওয়াব!", { emo: "joy", g: "explain" }),
      say("b", "a", "মিষ্টি ভালো কথা, কিন্তু আগে বলুন কারা কারা খেলবে আর রেফারি কে থাকবে?", { emo: "suspicious" }),
      say("c", ["a", "b"], "আমি খেলব! আমি গোলকিপার হব, কেউ গোল দিতে পারবে না, দেখে নিয়ো তোমরা!", { emo: "happy", g: "chest" }),
      { t: "walk", who: "c", to: { near: "b", gap: 290 } },
      say("a", "c", "ঠিক আছে, তুমিই গোলকিপার। কিন্তু প্রথমে মাঠের পাশে জল রেখে এসো।", { emo: "neutral" }),
      say("b", ["a", "c"], "আর আমি দেখব কেউ যেন ঝগড়া না করে।", { emo: "forced-smile" }),
    ],
  },
];
