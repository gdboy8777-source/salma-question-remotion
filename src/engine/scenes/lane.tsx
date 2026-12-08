import type { SceneDef } from "../types";
import { INK, Stool } from "../furniture";

// A narrow alley with a table and a stool – the QA lab for passing, handing over, writing, eating, sitting.
const Back: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <defs>
        <linearGradient id="ln-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9d3e6" />
          <stop offset="1" stopColor="#f3e4c6" />
        </linearGradient>
      </defs>
      <rect x={-400} y={-300} width={2720} height={1000} fill="url(#ln-sky)" />
      {/* brick house fronts */}
      <rect x={-100} y={170} width={2120} height={700} fill="#c98a6a" stroke={INK} strokeWidth={6} />
      {Array.from({ length: 11 }).map((_, r) => (
        <path key={r} d={`M -100,${200 + r * 62} H 2020`} stroke={INK} strokeOpacity={0.14} strokeWidth={3} />
      ))}
      {[260, 700, 1480, 1780].map((x) => (
        <g key={x}>
          <rect x={x} y={330} width={130} height={170} fill="#fff3df" stroke={INK} strokeWidth={5} />
          <path d={`M ${x + 65},330 V 500 M ${x},415 H ${x + 130}`} stroke={INK} strokeWidth={4} />
        </g>
      ))}
      <rect x={1100} y={540} width={150} height={330} fill="#6b3e3a" stroke={INK} strokeWidth={6} />
      <circle cx={1226} cy={720} r={9} fill="#e3a83b" stroke={INK} strokeWidth={3} />
      {/* laundry line */}
      <path d="M 120,250 Q 520,320 920,250" stroke={INK} strokeWidth={4} fill="none" />
      {[0.2, 0.45, 0.7].map((u, i) => (
        <path key={i} d={`M ${120 + u * 800},${270 + Math.sin(u * 3) * 10} l 6,60 l 40,-4 l -10,-56 z`} fill={["#d9503f", "#e3a83b", "#3b6ea5"][i]} stroke={INK} strokeWidth={3} transform={`rotate(${Math.sin(f / 18 + i) * 3} ${120 + u * 800} 270)`} />
      ))}
      {/* cobbled lane */}
      <rect x={-400} y={866} width={2720} height={160} fill="#b8ad98" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 30 }).map((_, i) => (
        <path key={i} d={`M ${-300 + i * 90},866 l ${(i % 2) * 14 - 7},160`} stroke={INK} strokeOpacity={0.15} strokeWidth={3} />
      ))}
      <rect x={-400} y={1010} width={2720} height={110} fill="#8a8073" stroke={INK} strokeWidth={5} />
    </g>
  );
};

const layers: SceneDef["layers"] = () => [
  {
    key: "table",
    y: 884,
    node: (
      <g>
        <rect x={1040} y={768} width={250} height={18} rx={5} fill="#b88459" stroke={INK} strokeWidth={5} />
        <rect x={1062} y={786} width={16} height={96} fill="#8a5a38" stroke={INK} strokeWidth={4} />
        <rect x={1252} y={786} width={16} height={96} fill="#8a5a38" stroke={INK} strokeWidth={4} />
      </g>
    ),
  },
  { key: "stool", y: 935, node: <Stool x={1470} y={935} h={74} /> },
  {
    key: "buckets",
    y: 880,
    node: (
      <g>
        <path d="M 540,820 L 600,820 L 592,878 L 548,878 Z" fill="#4a78b8" stroke={INK} strokeWidth={4} />
        <path d="M 610,832 L 662,832 L 656,878 L 616,878 Z" fill="#d9503f" stroke={INK} strokeWidth={4} />
      </g>
    ),
  },
];

export const lane: SceneDef = {
  id: "lane",
  name: "গলি (QA ল্যাব)",
  en: "Narrow lane",
  blurb: "সরু গলি, একটা টেবিল আর মোড়া — পাশ কাটানো, হাতবদল, লেখা, খাওয়া, বসা পরীক্ষার জায়গা",
  time: "বিকেল",
  floor: { y0: 886, y1: 1000, s0: 0.98, s1: 1.02 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "lane-L", kind: "stand", x: 300, y: 940, face: 1, why: "গলির বাঁ-মাথায় দাঁড়িয়ে", roles: ["*"] },
    { id: "lane-R", kind: "stand", x: 1700, y: 944, face: -1, why: "গলির ডান-মাথায় দাঁড়িয়ে", roles: ["*"] },
    { id: "by-table", kind: "stand", x: 1010, y: 944, face: 1, why: "টেবিলের পাশে দাঁড়িয়ে", roles: ["*"] },
    { id: "table-far", kind: "stand", x: 1330, y: 944, face: -1, why: "টেবিলের অন্য পাশে দাঁড়িয়ে", roles: ["*"] },
    { id: "stool", kind: "sit", x: 1470, y: 935, seatH: 74, face: -1, why: "মোড়ায় বসে বিশ্রাম নিচ্ছে", roles: ["*"] },
  ],
  blocked: [
    { x: 1034, y: 836, w: 262, h: 46 },
    { x: 534, y: 818, w: 134, h: 64 },
  ],
  points: { table: { x: 1160, y: 764 }, "table-L": { x: 1090, y: 764 }, "table-R": { x: 1240, y: 764 }, door: { x: 1175, y: 700 }, sky: { x: 960, y: 120 } },
  entrances: { left: { x: -120, y: 944 }, right: { x: 2040, y: 944 } },
  Back,
  layers,
  grade: { warm: "rgba(255,226,170,0.1)", dark: 0.2 },
};
