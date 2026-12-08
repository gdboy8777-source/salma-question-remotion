import React from "react";
import type { SceneDef } from "../types";
import { Birds, INK, Kash, Palm, Tree, Cloud } from "../furniture";
import { frand } from "../math";

const BOAT_X = 1300;
const DECK_Y = 776;
const bob = (f: number) => Math.sin(f / 22) * 5;

const Back: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <defs>
        <linearGradient id="gh-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d6aa0" />
          <stop offset="0.55" stopColor="#ee8a6b" />
          <stop offset="1" stopColor="#f9d39a" />
        </linearGradient>
        <linearGradient id="gh-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2b27a" />
          <stop offset="0.35" stopColor="#8f9fc0" />
          <stop offset="1" stopColor="#4f6f93" />
        </linearGradient>
        <radialGradient id="gh-sun">
          <stop offset="0" stopColor="#fff0b0" stopOpacity={0.95} />
          <stop offset="0.4" stopColor="#ffd98a" stopOpacity={0.45} />
          <stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="gh-land" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#97a45a" />
          <stop offset="1" stopColor="#6f8248" />
        </linearGradient>
      </defs>
      <rect x={-400} y={-300} width={2720} height={780} fill="url(#gh-sky)" />
      <circle cx={1500} cy={440} r={330} fill="url(#gh-sun)" />
      <circle cx={1500} cy={440} r={82} fill="#ffe3a0" stroke="#fff3c8" strokeWidth={4} />
      <Cloud x={300} y={150} f={f} s={1.4} speed={0.08} color="#ffd7c0" />
      <Cloud x={1100} y={260} f={f} s={1.1} speed={0.06} color="#ffc9ae" />
      <Cloud x={1750} y={120} f={f} s={1} speed={0.1} color="#ffd7c0" />
      <Birds f={f} y={250} n={6} speed={1.5} color="#3a2f40" />
      {/* far bank */}
      <path d="M -400,470 Q 100,430 500,462 T 1300,452 T 2320,466 L 2320,500 L -400,500 Z" fill="#3f5a4a" />
      {Array.from({ length: 14 }).map((_, i) => (
        <circle key={i} cx={-200 + i * 190} cy={452 + frand("fb", i) * 14} r={34 + frand("fbr", i) * 22} fill="#355040" />
      ))}
      <Palm x={420} y={480} h={170} f={f} lean={12} />
      <Palm x={1750} y={482} h={190} f={f} ph={2} lean={-14} />
      {/* river */}
      <rect x={-400} y={470} width={2720} height={420} fill="url(#gh-water)" />
      <g stroke="#fff0c8" strokeLinecap="round">
        {Array.from({ length: 22 }).map((_, i) => {
          const wy = 490 + i * 16;
          const w = 40 + frand("sr", i) * 120 - i * 2;
          const wob = Math.sin(f / 16 + i) * 26;
          return <line key={i} x1={1500 + wob - w / 2} x2={1500 + wob + w / 2} y1={wy} y2={wy} strokeWidth={3 + i * 0.1} opacity={0.5 - i * 0.012} />;
        })}
      </g>
      <g stroke="#ffffff" strokeOpacity={0.3} strokeWidth={2.5} fill="none" strokeLinecap="round">
        {Array.from({ length: 26 }).map((_, i) => {
          const wx = ((frand("wv", i) * 2800 + f * (0.4 + (i % 3) * 0.15)) % 2800) - 300;
          const wy = 500 + frand("wvy", i) * 340;
          return <path key={i} d={`M ${wx},${wy} q 14,-7 28,0 t 28,0`} />;
        })}
      </g>
      {/* distant sail boats */}
      {[0, 1, 2].map((i) => {
        const bx = ((f * (0.35 + i * 0.12) + i * 700) % 2700) - 300;
        const by = 520 + i * 22;
        return (
          <g key={i} transform={`translate(${bx},${by}) scale(${0.45 + i * 0.1})`}>
            <path d="M -60,0 Q 0,18 70,-8 L 60,-16 L -52,-14 Z" fill="#3a2f40" />
            <path d="M 0,-14 L 0,-110 L 50,-20 Z" fill={["#f6e3c0", "#e8a98a", "#d9d2c0"][i]} stroke="#3a2f40" strokeWidth={3} />
          </g>
        );
      })}
      {/* land: left bank + near bank */}
      <path d="M -400,790 L 960,790 Q 1000,800 1020,872 L 1100,892 L 2320,892 L 2320,1300 L -400,1300 Z" fill="url(#gh-land)" stroke={INK} strokeWidth={5} />
      <g stroke="#566a3a" strokeOpacity={0.5} strokeWidth={3}>
        {Array.from({ length: 24 }).map((_, i) => {
          const gx = -150 + frand("gg", i) * 2100;
          const gy = 900 + frand("ggy", i) * 140;
          return <path key={i} d={`M ${gx},${gy} l -5,-16 l 6,8 l 3,-16 l 4,16 l 6,-8 l -4,16`} fill="#7f9650" />;
        })}
      </g>
      {/* brick ghat steps going down into the river */}
      <g>
        {[
          { x: 470, y: 790, w: 530, c: "#c4b8a2" },
          { x: 640, y: 816, w: 360, c: "#b9ad96" },
          { x: 790, y: 842, w: 210, c: "#aea28b" },
        ].map((s, i) => (
          <g key={i}>
            <rect x={s.x} y={s.y} width={s.w} height={26} fill={s.c} stroke={INK} strokeWidth={5} />
            <rect x={s.x} y={s.y + 26} width={s.w} height={4} fill="#8a7f6c" />
            <g stroke={INK} strokeOpacity={0.25} strokeWidth={2.5}>
              {Array.from({ length: Math.floor(s.w / 70) }).map((_, k) => (
                <line key={k} x1={s.x + 40 + k * 70} x2={s.x + 40 + k * 70} y1={s.y + 2} y2={s.y + 24} />
              ))}
            </g>
          </g>
        ))}
        <rect x={452} y={760} width={20} height={60} fill="#8a6a3c" stroke={INK} strokeWidth={4} />
      </g>
      {/* mooring pole */}
      <rect x={992} y={720} width={18} height={140} rx={5} fill="#7a5a34" stroke={INK} strokeWidth={4.5} />
      <Tree x={180} y={800} s={1.7} f={f} color="#3f7a46" />
      <Kash x={1380} y={925} f={f} n={7} />
      <Kash x={1800} y={940} f={f} n={9} />
    </g>
  );
};

const Hull: React.FC<{ front?: boolean; f: number }> = ({ front, f }) => {
  const dy = bob(f);
  const y0 = DECK_Y + dy;
  if (!front) {
    return (
      <g>
        {/* far gunwale + interior */}
        <path d={`M 1000,${y0 - 74} Q 1150,${y0 - 36} ${BOAT_X + 20},${y0 - 30} Q 1500,${y0 - 36} 1620,${y0 - 96} L 1620,${y0 - 80} Q 1500,${y0 - 20} ${BOAT_X + 20},${y0 - 14} Q 1150,${y0 - 20} 1000,${y0 - 58} Z`} fill="#4a321f" stroke={INK} strokeWidth={5} />
        <path d={`M 1040,${y0 - 40} Q 1300,${y0 - 6} 1590,${y0 - 70} L 1590,${y0 + 6} L 1040,${y0 + 6} Z`} fill="#6b4a2e" />
        {/* thwarts (seats) at height 54 */}
        {[1280, 1470].map((tx) => (
          <rect key={tx} x={tx - 52} y={y0 - 56} width={104} height={11} rx={3} fill="#a4713f" stroke={INK} strokeWidth={4} />
        ))}
        {/* canopy (chhoi) over the stern */}
        <path d={`M 1380,${y0 - 20} Q 1380,${y0 - 230} 1500,${y0 - 232} Q 1620,${y0 - 230} 1620,${y0 - 40} Z`} fill="#2a2018" stroke={INK} strokeWidth={5} />
        <path d={`M 1366,${y0 - 14} Q 1360,${y0 - 252} 1500,${y0 - 252} Q 1640,${y0 - 252} 1634,${y0 - 40} L 1618,${y0 - 40} Q 1624,${y0 - 232} 1500,${y0 - 232} Q 1382,${y0 - 232} 1384,${y0 - 14} Z`} fill="#c9a064" stroke={INK} strokeWidth={5} />
        <g stroke={INK} strokeOpacity={0.35} strokeWidth={3}>
          {Array.from({ length: 6 }).map((_, i) => (
            <path key={i} d={`M ${1384 + i * 40},${y0 - 30 - (i % 2) * 6} Q ${1380 + i * 41},${y0 - 200} ${1500 + (i - 3) * 8},${y0 - 246}`} fill="none" />
          ))}
        </g>
        {/* mast + patched sail */}
        <rect x={1156} y={y0 - 380} width={12} height={372} fill="#7a5a34" stroke={INK} strokeWidth={4} />
        <g transform={`rotate(${Math.sin(f / 30) * 1.2},1162,${y0 - 370})`}>
          <path d={`M 1170,${y0 - 370} L 1170,${y0 - 90} L 1290,${y0 - 92} Q 1260,${y0 - 250} 1170,${y0 - 370} Z`} fill="#f2e6cf" stroke={INK} strokeWidth={4.5} />
          <rect x={1196} y={y0 - 250} width={46} height={40} fill="#d9a07a" stroke={INK} strokeWidth={3} />
          <rect x={1210} y={y0 - 170} width={40} height={34} fill="#9fb6c8" stroke={INK} strokeWidth={3} />
        </g>
        {/* oar leaning on the stern */}
        <line x1={1580} y1={y0 - 60} x2={1650} y2={y0 + 40} stroke="#8a5a38" strokeWidth={9} strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      <path d={`M 996,${y0 - 76} Q 1150,${y0 - 24} ${BOAT_X + 20},${y0 - 14} Q 1500,${y0 - 24} 1626,${y0 - 100} Q 1630,${y0 + 6} 1560,${y0 + 30} Q 1300,${y0 + 52} 1060,${y0 + 30} Q 1000,${y0 - 10} 996,${y0 - 76} Z`} fill="#7a4f2e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M 1000,${y0 - 62} Q 1150,${y0 - 10} ${BOAT_X + 20},${y0} Q 1500,${y0 - 10} 1620,${y0 - 86}`} fill="none" stroke="#d9503f" strokeWidth={9} />
      <path d={`M 1010,${y0 - 40} Q 1150,${y0 + 8} ${BOAT_X + 20},${y0 + 16} Q 1480,${y0 + 8} 1600,${y0 - 52}`} fill="none" stroke="#f3e4b8" strokeWidth={5} />
      <g stroke={INK} strokeOpacity={0.3} strokeWidth={3}>
        <path d={`M 1050,${y0 + 20} Q 1300,${y0 + 40} 1550,${y0 + 20}`} fill="none" />
      </g>
      <circle cx={1040} cy={y0 - 40} r={7} fill="#f3e4b8" stroke={INK} strokeWidth={3} />
      <circle cx={1590} cy={y0 - 56} r={7} fill="#f3e4b8" stroke={INK} strokeWidth={3} />
      {/* water ripple around the hull */}
      <g stroke="#fff6dc" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.7}>
        <path d={`M 1010,${y0 + 38} q 30,-8 60,0 t 60,0`} />
        <path d={`M 1420,${y0 + 44} q 30,-8 60,0 t 60,0 t 60,0`} />
      </g>
      <path d={`M 1004,${y0 - 50} Q 990,${y0 - 10} 996,${y0 + 20}`} fill="none" stroke={INK} strokeWidth={3.5} />
    </g>
  );
};

const layers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  const dy = bob(f);
  return [
    { key: "boat-back", y: DECK_Y + dy - 3, node: <Hull f={f} /> },
    { key: "boat-front", y: DECK_Y + dy + 3, node: <Hull front f={f} /> },
    {
      key: "rope",
      y: DECK_Y + dy + 4,
      node: <path d={`M 1006,${DECK_Y + dy - 40} Q 1000,${DECK_Y - 10} 1004,780`} fill="none" stroke="#e8d9b8" strokeWidth={4} />,
    },
  ];
};

const Front: SceneDef["Front"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g opacity={0.95}>
      <Kash x={60} y={1120} f={f} n={9} />
      <Kash x={1860} y={1130} f={f} n={8} />
    </g>
  );
};

export const ghat: SceneDef = {
  id: "ghat",
  name: "নদীর ঘাট",
  en: "River ghat at sunset",
  blurb: "গোধূলির নদী, ইটের ঘাট, দেশি নৌকা (ছই, পাল, বৈঠা), কাশফুল আর বটগাছ",
  time: "বিকেল / গোধূলি",
  floor: { y0: 800, y1: 1020, s0: 0.9, s1: 1.04 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "ghat-A", kind: "stand", x: 560, y: 880, face: 1, why: "ঘাটের মাথায় দাঁড়িয়ে নৌকার জন্য অপেক্ষা করছে", roles: ["passenger", "passerby", "customer", "family", "kid"] },
    { id: "ghat-B", kind: "stand", x: 880, y: 864, face: 1, why: "ঘাটের শেষ ধাপে, নৌকায় ওঠার জন্য", roles: ["passenger", "passerby", "customer", "family", "kid"] },
    { id: "boat-stand", kind: "stand", x: 1130, y: DECK_Y, face: -1, why: "নিজের নৌকার গলুইয়ে দাঁড়িয়ে যাত্রী ডাকছে", roles: ["boatman"], floats: true },
    { id: "stern-sit", kind: "sit", x: 1470, y: DECK_Y, seatH: 54, face: -1, why: "নৌকার পাটাতনে বসে বৈঠা ধরে আছে", roles: ["boatman", "passenger", "customer"], floats: true },
    { id: "mid-sit", kind: "sit", x: 1280, y: DECK_Y, seatH: 54, face: -1, why: "নৌকার মাঝখানে যাত্রী হয়ে বসেছে", roles: ["passenger", "customer", "family", "kid"], floats: true },
    { id: "bank-C", kind: "stand", x: 1300, y: 950, face: -1, why: "নদীর পাড়ে কাশবনের কাছে দাঁড়িয়ে নৌকা দেখছে", roles: ["*"] },
  ],
  blocked: [
    { x: 992, y: 700, w: 20, h: 160 },
    { x: 100, y: 500, w: 160, h: 300 },
  ],
  points: {
    sun: { x: 1500, y: 430 },
    river: { x: 1400, y: 560 },
    boat: { x: 1300, y: 700 },
    sky: { x: 900, y: 200 },
  },
  entrances: { left: { x: -120, y: 900 }, right: { x: 2040, y: 960 } },
  Back,
  layers,
  Front,
  floatAt: bob,
  grade: { warm: "rgba(255,170,110,0.18)", dark: 0.3 },
};
