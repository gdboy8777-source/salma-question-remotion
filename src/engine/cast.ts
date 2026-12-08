import type { CastMember, CharSpec, Story } from "./types";
import { hashStr, rng, shade } from "./math";
import { makeProfile } from "./profiles";

type R = ReturnType<typeof rng>;

const SKIN = ["#f0cca6", "#e6bd92", "#d8a678", "#c68e5f", "#b07a4d", "#9a6a43", "#82563a"];
const HAIR = ["#1d1520", "#2b1d33", "#33241f", "#3d2b22"];
const GREY = ["#a39ca6", "#b9b4bd", "#8f8a95"];
const SHIRT = ["#7f9a55", "#3b6ea5", "#c9573b", "#e3a83b", "#2f7f7a", "#8e5aa8", "#d9708a", "#4a5d8f", "#5a8f5a", "#d6c8a8", "#c46a3a"];
const SHIRT_QUIET = ["#dfe8f2", "#b8d0e6", "#e9e1d3", "#9fc3a8", "#d9d2c0", "#c5d3e8"];
const PANT = ["#2e3a4f", "#3a3a3f", "#4a3b32", "#2f4a5a", "#51423a"];
const LUNGI = ["#3b5b8c", "#2e6b57", "#7a3d4d", "#5b4a8c", "#8a5a2c", "#2f4f6f", "#a14f3b"];
const SAREE = ["#a14f63", "#d9503f", "#2f7f7a", "#e3a83b", "#6a4c93", "#2e7d5b", "#c0396b", "#ce7b2d", "#3b6ea5"];
const SAREE_QUIET = ["#9aa8b5", "#b7a58f", "#a39ca6", "#c8bfae", "#8fa39a"];
const KAMEEZ = ["#d9708a", "#3b8f8a", "#e3a83b", "#8e5aa8", "#c9573b", "#4a78b8", "#6aa56a", "#e58a5a"];
const GAMCHHA = ["#d9503f", "#b5423a", "#c4583a", "#3b6ea5"];
const BUBBLE = ["#a14f63", "#2f7f7a", "#7f9a55", "#3b6ea5", "#c9573b", "#8e5aa8", "#b5832a", "#4a5d8f"];

const NAMES = {
  m: ["রহিম", "জামাল", "সোহেল", "মিজান", "কবির", "শফিক", "রফিক", "নাসির", "হাসান", "বাবুল", "আনোয়ার", "মান্নান", "তারেক", "ফারুক", "সুমন", "করিম", "জসিম", "লিটন"],
  f: ["আমিনা", "রোকেয়া", "সালমা", "নাজমা", "শিউলি", "ফাতেমা", "রেহানা", "মর্জিনা", "সুমি", "রুনা", "লিপি", "জরিনা", "পারুল", "মনোয়ারা"],
  cm: ["রনি", "সাজু", "টুটুল", "বাপ্পি", "রাব্বি", "শান্ত", "পলাশ", "নয়ন"],
  cf: ["মিম", "তিথি", "পুতুল", "রিয়া", "নুসরাত", "মিতু", "সুবর্ণা", "প্রীতি"],
  em: ["আব্দুল", "ইব্রাহিম", "সামাদ", "মোতালেব", "ওসমান"],
  ef: ["দাদি", "নানি"],
};

type Gen = (r: R) => Partial<CharSpec>;
interface Arch {
  name?: string;
  label: string;
  tags: string[];
  age: CharSpec["age"];
  gender: "m" | "f";
  gen: Gen;
}

const darkSkin = (r: R) => r.pick(SKIN.slice(3));
const anySkin = (r: R) => r.pick(SKIN);

const labour: Gen = (r) => {
  const band = r.chance(0.6);
  const gam = r.pick(GAMCHHA);
  return {
    skin: darkSkin(r),
    build: r.pick(["slim", "mid"] as const),
    scale: r.range(0.96, 1.04),
    hair: band ? "gamchha-head" : "short",
    hairColor: r.pick(HAIR),
    beard: r.pick(["moustache", "stubble", "none", "moustache"] as const),
    outfit: "lungi-genji",
    top: r.pick(["#e8e2d2", "#c9c2b0", "#9fb6c8", "#b8b0a0", "#d9d2c0"]),
    bottom: r.pick(LUNGI),
    accent: gam,
    footwear: r.pick(["barefoot", "sandal"] as const),
    gamchha: !band && r.chance(0.7),
    wrinkles: false,
  };
};

const ARCHS: Record<string, Arch> = {
  rickshaw: { label: "রিকশাওয়ালা", tags: ["customer", "worker", "male", "passerby", "passenger"], age: "adult", gender: "m", gen: labour },
  farmer: { label: "কৃষক", tags: ["customer", "worker", "male", "passerby", "passenger"], age: "adult", gender: "m", gen: labour },
  boatman: { label: "মাঝি", tags: ["boatman", "male", "worker"], age: "adult", gender: "m", gen: labour },
  chaiwala: {
    label: "চা-ওয়ালা",
    tags: ["seller", "male"],
    age: "adult",
    gender: "m",
    gen: (r) => ({
      skin: anySkin(r),
      build: r.pick(["mid", "stocky"] as const),
      scale: r.range(0.97, 1.03),
      hair: r.pick(["short", "bald", "short"] as const),
      hairColor: r.pick(HAIR),
      beard: r.pick(["moustache", "none", "moustache"] as const),
      glasses: r.chance(0.2),
      outfit: "lungi-shirt",
      top: r.pick(SHIRT),
      bottom: r.pick(LUNGI),
      accent: r.pick(GAMCHHA),
      footwear: "sandal",
      gamchha: r.chance(0.7),
    }),
  },
  vegseller: {
    label: "সবজি-বিক্রেতা",
    tags: ["seller", "male"],
    age: "adult",
    gender: "m",
    gen: (r) => ({
      skin: darkSkin(r),
      build: r.pick(["mid", "stocky"] as const),
      hair: r.pick(["short", "tupi", "gamchha-head"] as const),
      hairColor: r.pick(HAIR),
      beard: r.pick(["moustache", "beard", "none"] as const),
      outfit: "lungi-shirt",
      top: r.pick(SHIRT),
      bottom: r.pick(LUNGI),
      accent: r.pick(GAMCHHA),
      footwear: "sandal",
      gamchha: r.chance(0.5),
    }),
  },
  fishseller: {
    label: "মাছ-বিক্রেতা",
    tags: ["seller", "male"],
    age: "adult",
    gender: "m",
    gen: (r) => ({
      skin: darkSkin(r),
      build: r.pick(["mid", "stocky"] as const),
      hair: r.pick(["short", "gamchha-head"] as const),
      hairColor: r.pick(HAIR),
      beard: r.pick(["moustache", "stubble"] as const),
      outfit: "lungi-genji",
      top: r.pick(["#d9d2c0", "#9fb6c8", "#c9c2b0"]),
      bottom: r.pick(LUNGI),
      accent: r.pick(GAMCHHA),
      footwear: "barefoot",
      gamchha: false,
    }),
  },
  vegsellerwoman: {
    label: "সবজি-বিক্রেতা (খালা)",
    tags: ["seller", "female"],
    age: "adult",
    gender: "f",
    gen: (r) => ({
      skin: darkSkin(r),
      build: r.pick(["mid", "stocky"] as const),
      scale: 0.95,
      hair: "ghomta",
      hairColor: r.pick(HAIR),
      outfit: "saree",
      top: r.pick(SHIRT),
      bottom: r.pick(SAREE),
      accent: r.pick(SAREE),
      footwear: "sandal",
    }),
  },
  officeman: {
    label: "অফিসযাত্রী",
    tags: ["customer", "male", "family", "passerby", "passenger", "father"],
    age: "adult",
    gender: "m",
    gen: (r) => ({
      skin: anySkin(r),
      build: r.pick(["slim", "mid"] as const),
      hair: "short",
      hairColor: r.pick(HAIR),
      beard: r.pick(["none", "none", "stubble", "moustache"] as const),
      glasses: r.chance(0.45),
      outfit: "shirt-pant",
      top: r.pick(SHIRT_QUIET),
      bottom: r.pick(PANT),
      accent: r.pick(["#a14f3b", "#2f4f6f", "#5b4a8c"]),
      footwear: "shoes",
    }),
  },
  uncle: {
    label: "মধ্যবয়সী চাচা",
    tags: ["customer", "male", "family", "passerby", "passenger", "father", "elder-ish"],
    age: "adult",
    gender: "m",
    gen: (r) => ({
      skin: anySkin(r),
      build: r.pick(["mid", "stocky"] as const),
      hair: r.pick(["tupi", "short", "short"] as const),
      hairColor: r.pick([...HAIR, ...GREY]),
      beard: r.pick(["beard", "moustache", "stubble"] as const),
      beardColor: r.pick(["#2b1d33", "#8f8a95", "#b9b4bd"]),
      glasses: r.chance(0.35),
      outfit: "panjabi",
      top: r.pick(["#e8e0cf", "#7fb0b5", "#b6c7a0", "#d6b88a", "#c9d3e6", "#e6c9c0"]),
      bottom: r.pick(["#f2ece0", "#e8e0cf", ...LUNGI.slice(0, 3)]),
      accent: "#f5f1e6",
      footwear: "sandal",
      wrinkles: r.chance(0.3),
    }),
  },
  grandpa: {
    label: "দাদু",
    tags: ["customer", "male", "family", "elder", "passerby"],
    age: "elder",
    gender: "m",
    gen: (r) => ({
      skin: anySkin(r),
      build: "slim",
      scale: 0.93,
      hair: r.pick(["tupi", "bald", "tupi"] as const),
      hairColor: r.pick(GREY),
      beard: "beard",
      beardColor: "#e8e4ea",
      glasses: r.chance(0.65),
      wrinkles: true,
      outfit: "panjabi",
      top: r.pick(["#f1ece0", "#e8e4d6", "#d9e3e8"]),
      bottom: r.pick(["#f2ece0", "#a8b8a0", "#5b6b8c"]),
      accent: "#ffffff",
      footwear: "sandal",
    }),
  },
  boyChild: {
    label: "ছেলে (শিশু)",
    tags: ["kid", "family", "passerby", "male"],
    age: "child",
    gender: "m",
    gen: (r) => {
      const uni = r.chance(0.5);
      return {
        skin: anySkin(r),
        build: "slim",
        scale: r.range(0.62, 0.7),
        hair: "crop",
        hairColor: r.pick(HAIR),
        outfit: uni ? "uniform-boy" : "tshirt-pant",
        top: uni ? "#f3f0ea" : r.pick(SHIRT),
        bottom: uni ? "#2b3f6e" : r.pick(["#5b6b8c", "#6b4f3a", "#2f4a5a"]),
        accent: "#d9503f",
        footwear: "sandal",
        backpack: r.chance(0.7),
      };
    },
  },
  girlChild: {
    label: "মেয়ে (শিশু)",
    tags: ["kid", "family", "passerby", "female"],
    age: "child",
    gender: "f",
    gen: (r) => ({
      skin: anySkin(r),
      build: "slim",
      scale: r.range(0.6, 0.68),
      hair: "twin",
      hairColor: r.pick(HAIR),
      ribbon: r.pick(["#d9503f", "#e3a83b", "#3b6ea5", "#d9708a"]),
      outfit: "frock",
      top: r.pick(KAMEEZ),
      bottom: r.pick(KAMEEZ),
      accent: "#fff3df",
      footwear: "sandal",
      backpack: r.chance(0.4),
    }),
  },
  teenBoy: {
    label: "স্কুলের ছেলে",
    tags: ["kid", "teen", "family", "passerby", "male"],
    age: "teen",
    gender: "m",
    gen: (r) => {
      const uni = r.chance(0.5);
      return {
        skin: anySkin(r),
        build: r.pick(["slim", "mid"] as const),
        scale: r.range(0.86, 0.94),
        hair: "short",
        hairColor: r.pick(HAIR),
        outfit: uni ? "uniform-boy" : "tshirt-pant",
        top: uni ? "#f3f0ea" : r.pick(SHIRT),
        bottom: uni ? "#2b3f6e" : r.pick(["#3b4a6b", "#2f3a4f", "#5b4a3a"]),
        accent: "#d9503f",
        footwear: "shoes",
        backpack: true,
      };
    },
  },
  teenGirl: {
    label: "স্কুলের মেয়ে",
    tags: ["kid", "teen", "family", "passerby", "female"],
    age: "teen",
    gender: "f",
    gen: (r) => {
      const uni = r.chance(0.6);
      return {
        skin: anySkin(r),
        build: "slim",
        scale: r.range(0.84, 0.92),
        hair: r.pick(["braid", "braid", "hijab"] as const),
        hairColor: r.pick(HAIR),
        ribbon: "#d9503f",
        outfit: uni ? "uniform-girl" : "salwar",
        top: uni ? "#cfe0f2" : r.pick(KAMEEZ),
        bottom: uni ? "#2b5ea8" : r.pick(["#f2ece0", "#3b4a6b"]),
        accent: uni ? "#ffffff" : r.pick(KAMEEZ),
        footwear: "shoes",
        backpack: true,
      };
    },
  },
  mother: {
    label: "মা",
    tags: ["family", "mother", "female", "customer", "passerby", "passenger"],
    age: "adult",
    gender: "f",
    gen: (r) => ({
      skin: anySkin(r),
      build: r.pick(["mid", "stocky", "slim"] as const),
      scale: 0.96,
      hair: r.pick(["bun", "ghomta", "bun"] as const),
      hairColor: r.pick(HAIR),
      outfit: "saree",
      top: r.pick(SHIRT),
      bottom: r.pick(SAREE),
      accent: r.pick(SAREE),
      footwear: "sandal",
    }),
  },
  youngWoman: {
    label: "তরুণী",
    tags: ["family", "female", "customer", "passerby", "passenger", "young"],
    age: "adult",
    gender: "f",
    gen: (r) => ({
      skin: anySkin(r),
      build: r.pick(["slim", "mid"] as const),
      scale: 0.96,
      hair: r.pick(["long", "braid", "long"] as const),
      hairColor: r.pick(HAIR),
      outfit: "salwar",
      top: r.pick(KAMEEZ),
      bottom: r.pick(["#f2ece0", "#3b4a6b", "#2f4f6f"]),
      accent: r.pick(KAMEEZ),
      footwear: "sandal",
    }),
  },
  hijabi: {
    label: "হিজাবি নারী",
    tags: ["family", "female", "customer", "passerby", "passenger"],
    age: "adult",
    gender: "f",
    gen: (r) => ({
      skin: anySkin(r),
      build: r.pick(["slim", "mid"] as const),
      scale: 0.96,
      hair: "hijab",
      hairColor: r.pick(["#3b6ea5", "#2f7f7a", "#8e5aa8", "#a14f63", "#4a5d8f", "#e8e0cf"]),
      outfit: "salwar",
      top: r.pick(KAMEEZ),
      bottom: r.pick(["#f2ece0", "#3b4a6b"]),
      accent: r.pick(KAMEEZ),
      footwear: "shoes",
    }),
  },
  grandma: {
    label: "দাদি / নানি",
    tags: ["family", "elder", "female", "passerby"],
    age: "elder",
    gender: "f",
    gen: (r) => ({
      skin: anySkin(r),
      build: r.pick(["slim", "mid"] as const),
      scale: 0.9,
      hair: r.pick(["bun", "ghomta"] as const),
      hairColor: r.pick(GREY),
      glasses: r.chance(0.7),
      wrinkles: true,
      outfit: "saree",
      top: r.pick(["#a14f63", "#6b6f8c", "#8e7a5a"]),
      bottom: r.pick(SAREE_QUIET),
      accent: r.pick(["#a14f63", "#5b7a9c", "#8a6a3b"]),
      footwear: "sandal",
    }),
  },
};

import { STORY_ARCHS } from "../story/cast-extra";
Object.assign(ARCHS, STORY_ARCHS(anySkin));

export const ARCHETYPES = Object.keys(ARCHS);
export const archLabel = (id: string) => ARCHS[id]?.label ?? id;
export const archTags = (id: string) => ARCHS[id]?.tags ?? [];

export function makeCharacter(archId: string, seed: number, id: string, used: Set<string>): CharSpec {
  const a = ARCHS[archId];
  const r = rng(seed ^ hashStr(id + archId));
  const g = a.gen(r);
  const top = g.top ?? r.pick(SHIRT);
  const pool =
    a.age === "child" ? (a.gender === "m" ? NAMES.cm : NAMES.cf) : a.age === "elder" ? (a.gender === "m" ? NAMES.em : NAMES.ef) : a.gender === "m" ? NAMES.m : NAMES.f;
  let name = a.name ?? r.pick(pool);
  for (let i = 0; !a.name && i < 12 && used.has(name); i++) name = r.pick(pool);
  used.add(name);
  return {
    id,
    name,
    archetype: archId,
    archetypeLabel: a.label,
    tags: a.tags,
    age: a.age,
    gender: a.gender,
    build: g.build ?? "mid",
    scale: g.scale ?? 1,
    skin: g.skin ?? SKIN[2],
    hair: g.hair ?? "short",
    hairColor: g.hairColor ?? HAIR[0],
    beard: g.beard ?? "none",
    beardColor: g.beardColor ?? "#2b1d33",
    glasses: g.glasses ?? false,
    wrinkles: g.wrinkles ?? false,
    outfit: g.outfit ?? "shirt-pant",
    top,
    topLight: shade(top.startsWith("#") ? top : "#888888", 38),
    bottom: g.bottom ?? "#3a3a3f",
    accent: g.accent ?? "#d9503f",
    footwear: g.footwear ?? "sandal",
    gamchha: g.gamchha ?? false,
    backpack: g.backpack ?? false,
    ribbon: g.ribbon,
    color: g.color ?? r.pick(BUBBLE),
  };
}

/** Cast a story: every slot gets an archetype from its pool + a unique look, driven by `seed`. */
export function castStory(story: Story, seed: number): CastMember[] {
  const used = new Set<string>();
  const r = rng(seed * 31 + hashStr(story.key));
  const usedArch = new Set<string>();
  return story.roles.map((slot) => {
    let arch = r.pick(slot.pool);
    for (let i = 0; i < 6 && usedArch.has(arch) && slot.pool.length > 1; i++) arch = r.pick(slot.pool);
    usedArch.add(arch);
    const spec = makeCharacter(arch, seed + hashStr(slot.id), slot.id, used);
    return { id: slot.id, spec, spot: slot.spot, props: slot.props ?? [], hidden: !!slot.hidden, profile: makeProfile(spec) };
  });
}
