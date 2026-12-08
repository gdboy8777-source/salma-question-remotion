import type { Action, Emotion, GestureName, Story } from "./types";
import { LAB_STORIES } from "./testStories";
import { CHAPTERS } from "../story/chapters";

// ───────────────────────────────────────────────────────────────────────────
//  STORIES = pure data. A story talks about ROLES (not fixed characters):
//  the cast of each slot is picked from a pool of archetypes + a seed,
//  so the same story can be shot again and again with different people.
// ───────────────────────────────────────────────────────────────────────────

type Extra = { emo?: Emotion; g?: GestureName; pointAt?: string };
const say = (who: string, to: string | string[], text: string, x: Extra = {}): Action => ({ t: "say", who, to, text, ...x });
const nar = (text: string, dur?: number): Action => ({ t: "narrate", text, dur });
const wait = (frames: number): Action => ({ t: "wait", frames });

const teaStall: Story = {
  key: "tea-stall",
  title: "চায়ের দোকানের সকাল",
  en: "Morning at the tea stall",
  scene: "tea-stall",
  logline: "কাউন্টারের ওপারে চা বানানো, কাপ হাতবদল, বেঞ্চে খবরের কাগজ — প্রত্যেকে নিজের জায়গায়, নিজের কাজে।",
  roles: [
    { id: "seller", pool: ["chaiwala"], spot: "counter" },
    { id: "reader", pool: ["uncle", "grandpa"], spot: "bench-R", props: ["newspaper"] },
    { id: "guest", pool: ["rickshaw", "farmer", "officeman"], spot: "front-counter", props: ["money"], hidden: true },
  ],
  beats: [
    nar("সকাল আটটা। রহমানিয়া চা স্টলে কেটলি থেকে ধোঁয়া উঠছে, আর বেঞ্চে বসে খবরের কাগজ পড়ছেন একজন মুরুব্বি।"),
    say("reader", "seller", "আরে {seller}, শুনেছ? কাগজে লিখেছে, চালের দাম নাকি আবার বাড়বে!", { emo: "worried" }),
    say("seller", "reader", "কী বলেন মুরুব্বি! আমার দোকানে তো চিনির দামই সামলাতে পারি না!", { emo: "surprised", g: "explain" }),
    { t: "par", actions: [{ t: "enter", who: "guest", from: "right", to: "front-counter" }, nar("এমন সময় ক্লান্ত পায়ে এক পথচারী এসে দাঁড়াল দোকানের সামনে।")] },
    say("guest", "seller", "ভাই, এক কাপ দুধ-চা দেন তো। সকাল থেকে পেটে এক ফোঁটা পানিও পড়েনি!", { emo: "tired" }),
    say("seller", "guest", "এই যে, এক্ষুনি দিচ্ছি। কেটলিতে গরম চা তৈরিই আছে!", { emo: "happy", g: "open" }),
    { t: "take", who: "seller", prop: "cup", from: "cups" },
    { t: "give", from: "seller", to: "guest", prop: "cup", by: "none" },
    { t: "use", who: "guest", kind: "drink" },
    say("guest", "seller", "আহ্! এই না হলে সকাল!", { emo: "happy" }),
    say("reader", "guest", "শুনেছেন ভাই, চালের দাম নাকি আবার বাড়ছে?", { emo: "worried" }),
    say("guest", "reader", "দাম বাড়ুক মুরুব্বি, চা তো খেতেই হবে! হা হা হা!", { emo: "laugh" }),
    say("seller", "guest", "ভাই, চা-বিস্কুট মিলিয়ে দশ টাকা।"),
    { t: "give", from: "guest", to: "seller", prop: "money", by: "none" },
    { t: "use", who: "seller", kind: "count" },
    say("seller", ["guest", "reader"], "আবার আসবেন, ভাই!", { emo: "happy", g: "wave" }),
    nar("চা আর গল্প — দুটো মিলেই বাংলার সকাল।"),
  ],
};

const courtyard: Story = {
  key: "courtyard",
  title: "পরীক্ষার ফল",
  en: "The exam result",
  scene: "courtyard",
  logline: "রোদেলা উঠানে মটরশুঁটি ছাড়াতে ছাড়াতে নানির গল্প, রান্নাঘর থেকে আসা পিঠার থালা — আর ছুটে আসা শিশু।",
  roles: [
    { id: "nani", pool: ["grandma"], spot: "pidi", props: ["bowl"] },
    { id: "mother", pool: ["mother"], spot: "kitchen", props: ["plate"] },
    { id: "kid", pool: ["boyChild", "girlChild"], spot: "yard-right", hidden: true },
  ],
  beats: [
    nar("দুপুরবেলা। উঠানে নরম রোদ, বারান্দার সামনে পিঁড়িতে বসে {nani} মটরশুঁটি ছাড়াচ্ছেন।"),
    say("nani", "hens", "ওরে, মুরগির বাচ্চাগুলো আবার ছড়িয়ে পড়ল দেখছি!", { emo: "grumpy" }),
    say("mother", "nani", "আম্মা, পিঠা প্রায় হয়ে এল। একটু অপেক্ষা করেন।", { emo: "happy" }),
    { t: "par", actions: [{ t: "enter", who: "kid", from: "right", to: { near: "nani", gap: 290 } }, nar("হঠাৎ উঠানের মুখে স্কুলব্যাগ কাঁধে ছুটে এল {kid}।")] },
    say("kid", "nani", "নানু নানু! জানো, আজ পরীক্ষায় আমি অঙ্কে একশোতে একশো পেয়েছি!", { emo: "happy", g: "explain" }),
    say("nani", "kid", "বলিস কী! আমার সোনা মানিক! কাছে আয়, দেখি তোকে।", { emo: "surprised" }),
    say("mother", "kid", "আগে হাত-মুখ ধুয়ে নে, তোর জন্য গরম পিঠা বানিয়েছি।", { emo: "happy" }),
    { t: "give", from: "mother", to: "kid", prop: "plate" },
    say("kid", "mother", "ওয়াও! ধন্যবাদ মা! পিঠার গন্ধেই পেট ভরে গেল!", { emo: "laugh" }),
    say("nani", "kid", "পিঠা খাবি, কিন্তু আগে বল — কাল থেকে পড়াশোনা আরও করবি তো?", { emo: "grumpy" }),
    say("kid", "nani", "আচ্ছা নানু, কথা দিলাম!", { emo: "shy", g: "chest" }),
    nar("উঠানে সেদিন পিঠার গন্ধ আর হাসির আওয়াজ ছড়িয়ে পড়ল।"),
  ],
};

const ghat: Story = {
  key: "ghat",
  title: "শেষ খেয়া",
  en: "The last ferry",
  scene: "ghat",
  logline: "গোধূলির ঘাটে নৌকা দুলছে, মাঝি নিজের নৌকায় দাঁড়িয়ে — ভাড়া হাতবদল, ছুটে আসা একজন ছোট্ট যাত্রী।",
  roles: [
    { id: "boatman", pool: ["boatman"], spot: "boat-stand", props: ["oar"] },
    { id: "passenger", pool: ["youngWoman", "hijabi", "mother", "officeman", "farmer"], spot: "ghat-B", props: ["bag", "money"] },
    { id: "kid", pool: ["boyChild", "girlChild", "teenBoy"], spot: "bank-C", hidden: true },
  ],
  beats: [
    nar("গোধূলির আলোয় নদীর জল লাল হয়ে আছে। ঘাটে বাঁধা নৌকায় মাঝি শেষ যাত্রীর অপেক্ষা করছে।"),
    say("boatman", "passenger", "ওপারে যাবেন নাকি? শেষ খেয়া কিন্তু এখনই ছাড়ছি!", { emo: "happy", g: "beckon" }),
    say("passenger", "boatman", "হ্যাঁ ভাই, যাব। ভাড়া কত?"),
    say("boatman", "passenger", "বিশ টাকা। আকাশের অবস্থা ভালো না, তাড়াতাড়ি উঠে পড়ুন।", { emo: "worried", g: "point", pointAt: "sky" }),
    { t: "give", from: "passenger", to: "boatman", prop: "money", by: "none" },
    say("boatman", "passenger", "ঠিক আছে, আল্লাহ ভরসা।", { emo: "happy" }),
    { t: "par", actions: [{ t: "enter", who: "kid", from: "right", to: "bank-C" }, nar("ঠিক তখনই পাড় ধরে ছুটে এল এক ছোট্ট যাত্রী।")] },
    say("kid", "boatman", "মাঝিচাচা, আমাকেও নেবে? মা ওপারে অপেক্ষা করছে!", { emo: "worried", g: "explain" }),
    say("boatman", "kid", "ছোট মানুষ, তোমার ভাড়া লাগবে না। উঠে বসো, কিন্তু একদম নড়বে না!", { emo: "laugh", g: "beckon" }),
    say("passenger", "boatman", "দেরি করবেন না ভাই, মেঘ কিন্তু ঘনিয়ে আসছে।", { emo: "worried" }),
    { t: "par", actions: [{ t: "sit", who: "boatman", spot: "stern-sit" }, nar("দূরে সূর্য ডুবছে, আর ছোট্ট নৌকা ধীরে ধীরে ঢেউয়ের দিকে এগোল।")] },
    wait(30),
  ],
};

const bazaar: Story = {
  key: "bazaar",
  title: "বাজারের দরদাম",
  en: "Bargaining at the bazaar",
  scene: "bazaar",
  logline: "দুই দোকানি, একজন ক্রেতা — দাম নিয়ে টানাটানি, টাকা আর থলের লেনদেন, ভিড়ের মধ্যেও সবাই নিজের জায়গায়।",
  roles: [
    { id: "vendor", pool: ["vegseller", "vegsellerwoman"], spot: "veg-stall" },
    { id: "fishmonger", pool: ["fishseller"], spot: "fish-stall" },
    { id: "shopper", pool: ["mother", "hijabi", "youngWoman"], spot: "cust-A", props: ["basket", "money"], hidden: true },
  ],
  beats: [
    nar("বাজারের সকাল। ইলিশের গন্ধ, সবজির হাঁকডাক, আর দরদামের তুমুল কোলাহল।"),
    say("vendor", "crowd", "টাটকা সবজি! লাল টমেটো! আসুন আসুন, সস্তায় দিচ্ছি!", { emo: "happy", g: "beckon" }),
    { t: "par", actions: [{ t: "enter", who: "shopper", from: "left", to: "cust-A" }, nar("ঝুড়ি হাতে এক ক্রেতা এসে দাঁড়াল সবজির দোকানের সামনে।")] },
    say("shopper", "vendor", "ভাই, টমেটো কত করে কেজি?"),
    say("vendor", "shopper", "আশি টাকা, আপা। একদম টাটকা!", { emo: "happy", g: "open" }),
    say("shopper", "vendor", "কী! আশি? গত সপ্তাহেই তো ষাট ছিল!", { emo: "surprised" }),
    say("vendor", "shopper", "বৃষ্টিতে ক্ষেত ভেসে গেছে, কী করব বলুন? আপনার জন্য সত্তর।", { emo: "worried", g: "shrug" }),
    say("fishmonger", "shopper", "আপা, ইলিশ নেবেন? আজ সকালেই এসেছে পদ্মার ইলিশ!", { emo: "happy", g: "wave" }),
    say("shopper", "vendor", "একটু দাঁড়ান ভাই। ষাট হলে দুই কেজি নেব।", { emo: "grumpy" }),
    say("vendor", "shopper", "আচ্ছা আচ্ছা, আপনার জন্যই ষাট! আর কাউকে বলবেন না কিন্তু।", { emo: "laugh", g: "chest" }),
    { t: "give", from: "shopper", to: "vendor", prop: "money" },
    { t: "put", who: "vendor", prop: "money", at: "veg" },
    { t: "take", who: "vendor", prop: "bag", from: "veg" },
    { t: "give", from: "vendor", to: "shopper", prop: "bag", by: "receiver" },
    say("shopper", "vendor", "ধন্যবাদ ভাই, পরের সপ্তাহে আবার আসব।", { emo: "happy" }),
    say("fishmonger", "shopper", "আর আমার ইলিশ পড়েই রইল আপা!", { emo: "sad", g: "open" }),
    say("shopper", "fishmonger", "পরের বার, ইনশাআল্লাহ! হা হা হা!", { emo: "laugh" }),
    nar("বাজারের শব্দে আবার সব মিশে গেল — দরদাম চলতেই থাকল।"),
  ],
};

const flat: Story = {
  key: "flat",
  title: "লোডশেডিং",
  en: "Load-shedding evening",
  scene: "flat",
  logline: "ক্রিকেট ম্যাচের শেষ বলে হঠাৎ কারেন্ট চলে যায় — মোমের আলোয় পুরো পরিবার একসাথে।",
  roles: [
    { id: "dad", pool: ["officeman", "uncle"], spot: "sofa-R", props: ["phone"] },
    { id: "kid", pool: ["teenBoy", "teenGirl", "boyChild", "girlChild"], spot: "sofa-L" },
    { id: "mom", pool: ["mother"], spot: "kitchen-door", props: ["cup"] },
  ],
  beats: [
    { t: "par", actions: [nar("সন্ধ্যা সাতটা। ঢাকার ছোট্ট ফ্ল্যাটে বাংলাদেশের খেলা চলছে — শেষ ওভার, জিততে দরকার মাত্র সাত রান!"), { t: "look", who: "dad", at: "tv", dur: 70 }, { t: "look", who: "kid", at: "tv", dur: 70 }] },
    say("dad", "kid", "দেখ দেখ, এবার নির্ঘাত চার মারবে!", { emo: "happy", g: "explain" }),
    say("kid", "dad", "না বাবা, এবার ছক্কা! লিখে রাখো!", { emo: "happy", g: "explain" }),
    say("mom", "dad", "খেলা পরে দেখো, আগে চা-টা খেয়ে নাও। ঠান্ডা হয়ে যাচ্ছে।", { emo: "neutral" }),
    { t: "give", from: "mom", to: "dad", prop: "cup" },
    say("dad", "mom", "আহ্, বাঁচালে! তোমার হাতের চা-ই আলাদা।", { emo: "happy" }),
    { t: "use", who: "dad", kind: "drink" },
    say("kid", "mom", "আর আমার চা কই, মা?", { g: "open" }),
    say("mom", "kid", "আগে হোমওয়ার্ক দেখা, তারপর চা!", { emo: "grumpy" }),
    { t: "par", actions: [{ t: "look", who: "mom", at: "tv", dur: 40 }, say("dad", "kid", "ওই যে বল উঠেছে — মার মার মার—!", { emo: "surprised" })] },
    { t: "event", name: "blackout" },
    wait(24),
    say("dad", "kid", "আরে! কারেন্ট চলে গেল!", { emo: "angry" }),
    say("kid", "dad", "ধুর! শেষ বলটাই মিস হয়ে গেল!", { emo: "sad" }),
    say("mom", "kid", "চুপ করো তো। দাঁড়াও, মোমবাতি আনছি।", { emo: "neutral" }),
    { t: "walk", who: "mom", to: "kitchen-door" },
    { t: "take", who: "mom", prop: "candle", from: "kitchen" },
    { t: "par", actions: [{ t: "event", name: "candle" }, { t: "walk", who: "mom", to: { near: "dad", gap: 245 } }] },
    say("mom", ["dad", "kid"], "এই যে আলো। আজ আর টিভি নয়, সবাই মিলে গল্প করো।", { emo: "happy" }),
    say("kid", "dad", "বাবা, তুমি ছোটবেলায় লোডশেডিংয়ে কী করতে?"),
    say("dad", "kid", "জোনাকি ধরতাম রে! আর ভূতের গল্প বলতাম, হা হা!", { emo: "laugh" }),
    nar("অন্ধকার হলেও মোমের আলোয় পুরো পরিবার সেদিন একসাথে হাসল।"),
  ],
};

const rainyHome: Story = {
  key: "rainy-home",
  title: "রাতের অপেক্ষা",
  en: "Waiting on a rainy night",
  scene: "rainy-home",
  logline: "বৃষ্টির রাতে ঘরে দুজন অপেক্ষা করছে; দরজা খুলে ভেজা মানুষটি ঢুকতেই গামছা হাতবদল হয়।",
  roles: [
    { id: "elder", pool: ["grandma"], spot: "cot-edge", props: ["stick"] },
    { id: "host", pool: ["mother", "youngWoman"], spot: "mid", props: ["towel"] },
    { id: "returner", pool: ["rickshaw", "farmer", "officeman", "uncle"], spot: "by-door", props: ["umbrella"], hidden: true },
  ],
  beats: [
    nar("শ্রাবণের রাত। টিনের চালে ঝমঝম বৃষ্টি, আর হারিকেনের আলোয় ঘরে দুজন অপেক্ষা করছে।"),
    say("elder", "host", "এত রাত হয়ে গেল, {returner} এখনো ফিরল না কেন?", { emo: "grumpy" }),
    say("host", "elder", "বৃষ্টির জন্য হয়তো দেরি হচ্ছে, চিন্তা করবেন না।", { emo: "worried" }),
    say("elder", "host", "চিন্তা? আমার না! শুধু ভাত ঠান্ডা হচ্ছে…", { emo: "grumpy" }),
    { t: "event", name: "thunder" },
    wait(30),
    {
      t: "par",
      actions: [
        { t: "event", name: "door-open" },
        nar("হঠাৎ দরজায় ধাক্কা — আর বৃষ্টির শব্দ ছাপিয়ে কারও পায়ের আওয়াজ।", 90),
        { t: "look", who: "elder", at: "door", dur: 70 },
        { t: "look", who: "host", at: "door", dur: 70 },
        { t: "seq", actions: [wait(26), { t: "enter", who: "returner", from: "door", to: "by-door" }] },
      ],
    },
    { t: "event", name: "door-close" },
    say("returner", "elder", "আসসালামু আলাইকুম! রাস্তায় হাঁটুজল ছিল।", { emo: "tired" }),
    say("host", "returner", "ইশ, পুরো ভিজে গেছো! এই নাও গামছা।", { emo: "worried" }),
    { t: "give", from: "host", to: "returner", prop: "towel" },
    { t: "use", who: "returner", kind: "wipe" },
    say("elder", "host", "যাক, এবার ভাত বাড়ো।", { emo: "happy" }),
    say("host", "elder", "জি, এক্ষুনি বাড়ছি।", { emo: "happy" }),
    nar("বৃষ্টি তখনও থামেনি — কিন্তু ঘরটা ভরে উঠল ভাতের ওমে।"),
  ],
};

export const STORIES: Story[] = [teaStall, courtyard, ghat, bazaar, flat, rainyHome];
export { LAB_STORIES };
export const STORY_BY_KEY: Record<string, Story> = Object.fromEntries([...STORIES, ...LAB_STORIES, ...CHAPTERS].map((s) => [s.key, s]));
