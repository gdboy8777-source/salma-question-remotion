import React from "react";
import type { SceneDef } from "../types";
import { Basket, Hilsa, INK, Sign } from "../furniture";
import { frand } from "../math";

const Extras: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {Array.from({ length: 9 }).map((_, i) => {
      const dir = i % 2 ? 1 : -1;
      const sp = 1.1 + frand("ex", i) * 0.9;
      const x = dir === 1 ? ((f * sp + i * 330) % 2700) - 350 : 2350 - ((f * sp + i * 330) % 2700);
      const y = 742 + (i % 3) * 8;
      const swing = Math.sin(f / 4 + i) * 7;
      const c = ["#7a5a8c", "#4a7a8c", "#a0553b", "#5a8a5a", "#c49a3b", "#3b4a6b", "#8a3b4a", "#6a6a8c", "#b86a3b"][i];
      const skin = ["#d8a678", "#b07a4d", "#c68e5f", "#e6bd92"][i % 4];
      const s = 0.62 + (i % 3) * 0.04;
      return (
        <g key={i} transform={`translate(${x},${y}) scale(${s * dir},${s})`} opacity={0.88}>
          <path d={`M -8,-90 L ${-14 + swing},0`} stroke={INK} strokeWidth={14} strokeLinecap="round" />
          <path d={`M 8,-90 L ${14 - swing},0`} stroke={INK} strokeWidth={14} strokeLinecap="round" />
          <path d="M -34,-92 L 34,-92 L 28,-190 L -28,-190 Z" fill={c} stroke={INK} strokeWidth={5} />
          <circle cx={4} cy={-226} r={32} fill={skin} stroke={INK} strokeWidth={5} />
          <path d="M -26,-236 Q 4,-268 36,-236 Q 4,-246 -26,-236 Z" fill={i % 3 === 0 ? "#f1ece0" : "#2b1d33"} stroke={INK} strokeWidth={3} />
          {i % 4 === 1 && <path d="M 20,-170 L 36,-128" stroke={INK} strokeWidth={12} strokeLinecap="round" />}
        </g>
      );
    })}
  </g>
);

const Back: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <defs>
        <linearGradient id="bz-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c8b490" />
          <stop offset="1" stopColor="#a8926f" />
        </linearGradient>
        <linearGradient id="bz-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8f897c" />
          <stop offset="1" stopColor="#6f6a60" />
        </linearGradient>
      </defs>
      {/* far shops */}
      <rect x={-400} y={-300} width={2720} height={1100} fill="url(#bz-wall)" />
      {[
        { x: -100, w: 420, c: "#3b9a5a", t: "মুদি দোকান" },
        { x: 340, w: 380, c: "#d9503f", t: "কাপড়" },
        { x: 740, w: 440, c: "#3b6ea5", t: "চাল-ডাল-তেল" },
        { x: 1200, w: 380, c: "#e3a83b", t: "ফল-মূল" },
        { x: 1600, w: 520, c: "#8e5aa8", t: "মোবাইল ঘর" },
      ].map((s, i) => (
        <g key={i}>
          <rect x={s.x} y={330} width={s.w} height={400} fill="#d7c3a0" stroke={INK} strokeWidth={5} />
          <rect x={s.x + 20} y={470} width={s.w - 40} height={260} fill="#4a3f46" stroke={INK} strokeWidth={4} />
          <path d={`M ${s.x - 10},${440} L ${s.x + s.w + 10},${440} L ${s.x + s.w - 10},${480} L ${s.x + 10},${480} Z`} fill={s.c} stroke={INK} strokeWidth={4} />
          <Sign x={s.x + s.w / 2} y={385} w={s.w - 70} h={58} text={s.t} bg={s.c} fg="#fff3df" size={34} />
          {Array.from({ length: 5 }).map((_, k) => (
            <rect key={k} x={s.x + 34 + k * ((s.w - 90) / 5)} y={560 + (k % 2) * 20} width={36} height={44} rx={5} fill={["#e3a83b", "#d9503f", "#f1ece0", "#3f9a4a"][(k + i) % 4]} stroke={INK} strokeWidth={3} opacity={0.8} />
          ))}
        </g>
      ))}
      <Extras f={f} />
      <g transform="translate(0,-150)">
        <VegStall f={f} />
        <FishStall f={f} />
      </g>
      {/* tin roof / tarps overhead */}
      <rect x={-400} y={-300} width={2720} height={530} fill="#57525c" />
      <g stroke={INK} strokeOpacity={0.35} strokeWidth={4}>
        {Array.from({ length: 30 }).map((_, i) => (
          <line key={i} x1={-300 + i * 90} x2={-300 + i * 90} y1={-300} y2={230} />
        ))}
      </g>
      <rect x={-400} y={200} width={2720} height={34} fill="#3a363f" stroke={INK} strokeWidth={5} />
      {/* bunting flags */}
      <path d="M -100,250 Q 480,330 960,250 T 2020,250" fill="none" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 30 }).map((_, i) => {
        const bx = -80 + i * 70;
        const by = 250 + Math.sin((bx / 960) * Math.PI) * 38 + 2;
        return <path key={i} d={`M ${bx},${by} l 24,0 l -12,${26 + Math.sin(f / 14 + i) * 3} Z`} fill={["#d9503f", "#e3a83b", "#3b9a5a", "#3b6ea5", "#fff3df"][i % 5]} stroke={INK} strokeWidth={2.5} />;
      })}
      {[260, 1000, 1500].map((bx, i) => (
        <g key={i}>
          <line x1={bx} y1={230} x2={bx} y2={280} stroke={INK} strokeWidth={3} />
          <circle cx={bx} cy={292} r={13} fill="#fff1b8" stroke={INK} strokeWidth={3} />
          <circle cx={bx} cy={292} r={60} fill="#fff1b8" opacity={0.18} />
        </g>
      ))}
      {/* wet concrete floor + puddles */}
      <rect x={-400} y={780} width={2720} height={600} fill="url(#bz-floor)" />
      <rect x={-400} y={774} width={2720} height={10} fill={INK} opacity={0.5} />
      <g fill="#b9cbd6" opacity={0.5}>
        <ellipse cx={900} cy={990} rx={120} ry={16} />
        <ellipse cx={1320} cy={900} rx={80} ry={11} />
        <ellipse cx={560} cy={1030} rx={90} ry={12} />
      </g>
      <g stroke={INK} strokeOpacity={0.15} strokeWidth={3}>
        {[850, 920, 1000].map((y) => (
          <line key={y} x1={-400} x2={2320} y1={y} y2={y} />
        ))}
      </g>
      {/* scraps of veg on the ground */}
      <g>
        <ellipse cx={780} cy={1000} rx={14} ry={8} fill="#6aa84f" stroke={INK} strokeWidth={2.5} />
        <ellipse cx={1180} cy={965} rx={12} ry={7} fill="#d9503f" stroke={INK} strokeWidth={2.5} />
      </g>
    </g>
  );
};

const VegStall: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {/* blue-white tarp awning */}
    <g>
      <path d="M 60,330 L 780,330 L 820,470 L 20,470 Z" fill="#3b6ea5" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={i} d={`M ${60 + i * 90},330 L ${100 + i * 90},330 L ${80 + i * 100 - 10},470 L ${40 + i * 100 - 10},470 Z`} fill="#f3efe4" opacity={0.9} />
      ))}
      <path d="M 20,470 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 40,0" fill="#3b6ea5" stroke={INK} strokeWidth={4} />
      <rect x={34} y={330} width={14} height={620} fill="#a07a4a" stroke={INK} strokeWidth={4.5} />
      <rect x={770} y={330} width={14} height={620} fill="#a07a4a" stroke={INK} strokeWidth={4.5} />
    </g>
    <Sign x={420} y={455} w={320} h={54} text="তাজা সবজি" bg="#3f9a4a" fg="#fff3df" size={34} rot={-1} />
    {/* traditional hanging balance (dari-palla) */}
    <g transform={`translate(640,480)`}>
      <line x1={0} y1={0} x2={0} y2={34} stroke={INK} strokeWidth={4} />
      <g transform={`translate(0,34) rotate(${Math.sin(f / 26) * 4})`}>
        <line x1={-70} y1={0} x2={70} y2={0} stroke="#7a5a34" strokeWidth={8} strokeLinecap="round" />
        {[-70, 70].map((px) => (
          <g key={px}>
            <path d={`M ${px},0 L ${px - 26},58 M ${px},0 L ${px + 26},58`} stroke={INK} strokeWidth={2.5} />
            <path d={`M ${px - 32},58 Q ${px},82 ${px + 32},58 Z`} fill="#c9ced2" stroke={INK} strokeWidth={3.5} />
          </g>
        ))}
      </g>
    </g>
  </g>
);

const FishStall: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <g>
      <path d="M 1140,330 L 1860,330 L 1900,470 L 1100,470 Z" fill="#e08a2e" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={i} d={`M ${1140 + i * 90},330 L ${1180 + i * 90},330 L ${1160 + i * 100},470 L ${1120 + i * 100},470 Z`} fill="#fff1d0" opacity={0.85} />
      ))}
      <path d="M 1100,470 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 50,0 q 25,26 40,0" fill="#e08a2e" stroke={INK} strokeWidth={4} />
      <rect x={1114} y={330} width={14} height={620} fill="#a07a4a" stroke={INK} strokeWidth={4.5} />
      <rect x={1850} y={330} width={14} height={620} fill="#a07a4a" stroke={INK} strokeWidth={4.5} />
    </g>
    <Sign x={1500} y={455} w={340} h={54} text="টাটকা ইলিশ" bg="#2e6b9a" fg="#fff3df" size={34} rot={1} />
    <g transform={`translate(1760,484) rotate(${Math.sin(f / 30) * 2})`}>
      <line x1={0} y1={-30} x2={0} y2={0} stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={14} r={13} fill="#fff1b8" stroke={INK} strokeWidth={3} />
    </g>
  </g>
);

const layers: SceneDef["layers"] = () => {
  return [
    {
      key: "veg",
      y: 830,
      node: (
        <g>
          <rect x={110} y={700} width={620} height={130} fill="#9a6a43" stroke={INK} strokeWidth={5} />
          <rect x={96} y={684} width={648} height={22} rx={5} fill="#c49a64" stroke={INK} strokeWidth={5} />
          <Basket x={190} y={684} w={130} items="tomato" />
          <Basket x={340} y={684} w={130} items="potato" />
          <Basket x={490} y={684} w={130} items="chili" />
          <Basket x={640} y={684} w={130} items="eggplant" />
          <Basket x={560} y={830} w={110} items="pumpkin" />
          <Basket x={230} y={830} w={110} items="greens" />
        </g>
      ),
    },
    {
      key: "fish",
      y: 830,
      node: (
        <g>
          <rect x={1190} y={700} width={620} height={130} fill="#6b8a9a" stroke={INK} strokeWidth={5} />
          <rect x={1176} y={684} width={648} height={22} rx={5} fill="#c9ced2" stroke={INK} strokeWidth={5} />
          {/* ice tray with hilsa */}
          <path d="M 1230,684 L 1700,684 L 1680,640 L 1250,640 Z" fill="#dff1f8" stroke={INK} strokeWidth={4.5} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={1280 + i * 90} cy={648} r={14} fill="#f3fbff" stroke={INK} strokeWidth={2.5} />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <Hilsa key={i} x={1290 + i * 110} y={662} rot={i % 2 ? 6 : -4} s={1.1} />
          ))}
          <g>
            <path d="M 1730,684 L 1790,684 L 1782,630 L 1738,630 Z" fill="#2e6b9a" stroke={INK} strokeWidth={4} />
            <Hilsa x={1760} y={642} rot={-30} s={0.8} />
          </g>
        </g>
      ),
    },
  ];
};

export const bazaar: SceneDef = {
  id: "bazaar",
  name: "বাজার",
  en: "Neighbourhood bazaar",
  blurb: "টিনের ছাউনি, সবজি আর ইলিশের দোকান, দাঁড়িপাল্লা, ভিড়ের মানুষ ও দোকানের বাংলা সাইনবোর্ড",
  time: "সকাল",
  floor: { y0: 820, y1: 1020, s0: 0.92, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "veg-stall", kind: "stand", x: 420, y: 826, face: 1, counter: true, why: "নিজের সবজির দোকানের পেছনে দাঁড়িয়ে বিক্রি করছে", roles: ["seller"] },
    { id: "fish-stall", kind: "stand", x: 1500, y: 826, face: -1, counter: true, why: "মাছের দোকানের পেছনে দাঁড়িয়ে বিক্রি করছে", roles: ["seller"] },
    { id: "cust-A", kind: "stand", x: 840, y: 950, face: -1, why: "সবজি কেনার জন্য দোকানের সামনে এসে দাঁড়িয়েছে", roles: ["customer", "passerby", "family", "kid", "passenger"] },
    { id: "cust-B", kind: "stand", x: 1080, y: 965, face: 1, why: "বাজার করতে এসে মাঝের পথে থেমেছে", roles: ["*"] },
    { id: "cust-C", kind: "stand", x: 1260, y: 940, face: 1, why: "মাছ কেনার জন্য দোকানের সামনে", roles: ["customer", "passerby", "family", "kid", "passenger"] },
  ],
  blocked: [
    { x: 96, y: 684, w: 648, h: 146 },
    { x: 1176, y: 684, w: 648, h: 146 },
  ],
  points: {
    scale: { x: 640, y: 540 },
    veg: { x: 470, y: 654 },
    fish: { x: 1500, y: 660 },
    crowd: { x: 960, y: 700 },
  },
  entrances: { left: { x: -120, y: 970 }, right: { x: 2040, y: 970 } },
  Back,
  layers,
  grade: { warm: "rgba(255,230,170,0.08)", dark: 0.32 },
};
