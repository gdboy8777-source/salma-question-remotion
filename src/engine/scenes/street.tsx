import type { Mover, SceneDef } from "../types";
import { CNG, Cloud, INK, Rickshaw, Sign } from "../furniture";

// Two lanes of traffic between two pavements. The vehicles are real moving obstacles:
// their floor footprint is known for every frame, so pedestrians must yield, never walk through.
export const STREET_MOVERS: Mover[] = [
  { id: "cng", label: "সিএনজি", w: 260, d: 56, at: (f) => ({ x: -330 + ((f * 13 + 400) % 2600), y: 924 }) },
  { id: "rickshaw", label: "রিকশা", w: 230, d: 50, at: (f) => ({ x: 2300 - ((f * 8 + 900) % 2700), y: 876 }) },
];

const Back: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <defs>
        <linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8cc3e0" />
          <stop offset="1" stopColor="#f6e6c4" />
        </linearGradient>
      </defs>
      <rect x={-400} y={-300} width={2720} height={1000} fill="url(#st-sky)" />
      <Cloud x={420} y={150} f={f} s={1.3} speed={0.08} />
      <Cloud x={1400} y={230} f={f} s={1} speed={0.06} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const w = 300 + (i % 3) * 40;
        const x = -60 + i * 300;
        const h = 300 + ((i * 53) % 4) * 40;
        const c = ["#d98a6a", "#e3c46a", "#7fb0a0", "#c9769a", "#8ea5d6", "#d6a46a", "#a3c27a"][i];
        return (
          <g key={i}>
            <rect x={x} y={760 - h} width={w - 14} height={h} fill={c} stroke={INK} strokeWidth={5} />
            {[0, 1, 2].map((r) =>
              [0, 1].map((cc) => <rect key={r + "-" + cc} x={x + 40 + cc * 120} y={760 - h + 40 + r * 90} width={70} height={56} fill="#fff3df" stroke={INK} strokeWidth={4} />)
            )}
            <rect x={x + w / 2 - 40} y={700} width={60} height={60} fill="#6b3e3a" stroke={INK} strokeWidth={4} />
          </g>
        );
      })}
      <Sign x={900} y={556} w={240} h={60} text="দোকান" bg="#e3a83b" size={36} />
      {/* far pavement */}
      <rect x={-400} y={760} width={2720} height={90} fill="#c9c2b0" stroke={INK} strokeWidth={5} />
      {/* road */}
      <rect x={-400} y={850} width={2720} height={118} fill="#6f6a72" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 16 }).map((_, i) => (
        <rect key={i} x={-300 + i * 170} y={906} width={90} height={8} fill="#f4efe0" />
      ))}
      {/* near pavement */}
      <rect x={-400} y={968} width={2720} height={150} fill="#d8cfba" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 24 }).map((_, i) => (
        <path key={i} d={`M ${-300 + i * 120},968 l -20,150`} stroke={INK} strokeOpacity={0.18} strokeWidth={3} />
      ))}
    </g>
  );
};

const layers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    ...STREET_MOVERS.map((m) => {
      const p = m.at(f);
      return {
        key: "mv-" + m.id,
        y: p.y + 30,
        node: m.id === "cng" ? <CNG x={p.x} y={p.y + 30} f={f} dir={1} /> : <Rickshaw x={p.x} y={p.y + 24} f={f} dir={-1} />,
      };
    }),
    {
      key: "pole",
      y: 832,
      node: (
        <g>
          <rect x={940} y={560} width={24} height={272} fill="#6b6b78" stroke={INK} strokeWidth={5} />
          <rect x={900} y={548} width={104} height={26} rx={10} fill="#ffe08a" stroke={INK} strokeWidth={5} />
        </g>
      ),
    },
  ];
};

export const street: SceneDef = {
  id: "street",
  name: "রাস্তার মোড়",
  en: "Street crossing",
  blurb: "দুই লেনের রাস্তা — সিএনজি আর রিকশা চলছে, পথচারীকে অপেক্ষা করে পার হতে হয়",
  time: "দুপুর",
  floor: { y0: 800, y1: 1020, s0: 0.92, s1: 1.04 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "near-L", kind: "stand", x: 420, y: 996, face: 1, why: "রাস্তা পার হওয়ার জন্য কাছের ফুটপাতে দাঁড়িয়ে", roles: ["*"] },
    { id: "near-R", kind: "stand", x: 1500, y: 994, face: -1, why: "ফুটপাতে দাঁড়িয়ে ওপারের দিকে চেয়ে আছে", roles: ["*"] },
    { id: "far-L", kind: "stand", x: 520, y: 820, face: 1, why: "ওপারের ফুটপাতে দোকানের সামনে", roles: ["*"] },
    { id: "far-R", kind: "stand", x: 1380, y: 818, face: -1, why: "ওপারের ফুটপাতে অপেক্ষা করছে", roles: ["*"] },
  ],
  blocked: [{ x: 934, y: 790, w: 36, h: 44 }],
  points: { shop: { x: 940, y: 590 }, sky: { x: 960, y: 150 }, road: { x: 960, y: 900 } },
  entrances: { left: { x: -120, y: 996 }, right: { x: 2040, y: 996 } },
  Back,
  layers,
  grade: { warm: "rgba(255,240,190,0.1)", dark: 0.18 },
  movers: STREET_MOVERS,
};
