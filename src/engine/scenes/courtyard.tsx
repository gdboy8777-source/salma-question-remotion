import type { SceneDef } from "../types";
import { BananaPlant, Birds, Cloud, Goat, Hen, INK, Palm, Stool, Steam, TinRoof, Tree } from "../furniture";
import { frand } from "../math";

const Back: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <defs>
        <linearGradient id="cy-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fcbea" />
          <stop offset="1" stopColor="#e9f3dc" />
        </linearGradient>
        <linearGradient id="cy-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfae80" />
          <stop offset="1" stopColor="#b48e61" />
        </linearGradient>
      </defs>
      <rect x={-400} y={-300} width={2720} height={1100} fill="url(#cy-sky)" />
      <Cloud x={200} y={130} f={f} s={1.3} speed={0.1} />
      <Cloud x={1200} y={90} f={f} s={1} speed={0.12} />
      <Cloud x={1700} y={200} f={f} s={0.8} speed={0.08} />
      <Birds f={f} y={190} n={4} speed={1.2} />
      {/* far green belt: fields + trees + palms */}
      <rect x={-400} y={560} width={2720} height={240} fill="#9cc272" />
      <path d="M -400,600 Q 300,540 900,590 T 2320,570 L 2320,800 L -400,800 Z" fill="#86b061" stroke={INK} strokeOpacity={0.4} strokeWidth={3} />
      <g stroke="#6a9a4a" strokeWidth={3} opacity={0.6}>
        {Array.from({ length: 40 }).map((_, i) => (
          <path key={i} d={`M ${-300 + i * 70},${640 + (i % 3) * 30} q 12,-14 24,0`} fill="none" />
        ))}
      </g>
      <Tree x={880} y={640} s={0.8} f={f} color="#5d9a4a" />
      <Palm x={1030} y={700} h={470} f={f} ph={0.5} lean={30} />
      <Palm x={1120} y={690} h={400} f={f} ph={2} lean={-24} />
      <Palm x={1800} y={700} h={500} f={f} ph={1} lean={20} />
      <BananaPlant x={800} y={780} s={1.1} f={f} />
      <BananaPlant x={1420} y={785} s={0.95} f={f} ph={2} />
      {/* bamboo fence */}
      <g>
        {Array.from({ length: 30 }).map((_, i) => (
          <rect key={i} x={800 + i * 26} y={730} width={14} height={72} rx={4} fill="#b99a5a" stroke={INK} strokeWidth={3.5} />
        ))}
        <rect x={790} y={750} width={760} height={9} fill="#9a7a42" stroke={INK} strokeWidth={3} />
        <rect x={790} y={782} width={760} height={9} fill="#9a7a42" stroke={INK} strokeWidth={3} />
      </g>
      {/* ───── mud house with tin roof (left) ───── */}
      <g>
        <rect x={-120} y={380} width={880} height={420} fill="#c9a57a" stroke={INK} strokeWidth={5} />
        <g stroke="#a07a52" strokeOpacity={0.35} strokeWidth={3}>
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M -100,${420 + i * 42} q 200,-14 400,0 t 440,6`} fill="none" />
          ))}
        </g>
        <rect x={-120} y={770} width={880} height={32} fill="#a07a52" stroke={INK} strokeWidth={5} />
        {/* window with shutters */}
        <rect x={160} y={470} width={150} height={150} fill="#2a2630" stroke={INK} strokeWidth={6} />
        <g stroke="#7a8a6a" strokeWidth={5}>
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={186 + i * 30} x2={186 + i * 30} y1={476} y2={614} />
          ))}
        </g>
        <path d="M 160,470 L 118,484 L 118,630 L 160,620 Z" fill="#6e8f86" stroke={INK} strokeWidth={5} />
        <path d="M 310,470 L 352,484 L 352,630 L 310,620 Z" fill="#6e8f86" stroke={INK} strokeWidth={5} />
        {/* door */}
        <rect x={510} y={450} width={150} height={322} fill="#241d2b" stroke={INK} strokeWidth={6} />
        <path d="M 510,450 L 470,468 L 470,780 L 510,772 Z" fill="#6e8f86" stroke={INK} strokeWidth={5} />
        <circle cx={484} cy={620} r={7} fill="#e6c36c" />
        <path d="M 540,560 q 20,-16 40,0 v 200 h -40 Z" fill="#3a2f40" opacity={0.7} />
        {/* roof with veranda overhang */}
        <TinRoof x={-180} y={300} w={1000} h={120} slope={34} color="#b3a9a0" />
        <rect x={722} y={412} width={22} height={372} rx={6} fill="#b99a5a" stroke={INK} strokeWidth={5} />
        <rect x={-40} y={412} width={22} height={372} rx={6} fill="#b99a5a" stroke={INK} strokeWidth={5} />
        {/* hanging chilli & garlic string by the door */}
        <g transform={`translate(430,470) rotate(${Math.sin(f / 30) * 2})`}>
          <line x1={0} y1={0} x2={0} y2={90} stroke={INK} strokeWidth={3} />
          {Array.from({ length: 6 }).map((_, i) => (
            <path key={i} d={`M ${(i % 2 ? 6 : -6)},${12 + i * 14} q ${(i % 2 ? 12 : -12)},6 0,18`} fill="#d9503f" stroke={INK} strokeWidth={2.5} />
          ))}
        </g>
      </g>
      {/* ───── kitchen hut (right) ───── */}
      <g>
        <rect x={1520} y={500} width={420} height={300} fill="#c2996c" stroke={INK} strokeWidth={5} />
        <path d="M 1480,510 L 1730,390 L 1980,510 Z" fill="#8a6a3e" stroke={INK} strokeWidth={5} />
        <g stroke={INK} strokeOpacity={0.3} strokeWidth={3}>
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={i} x1={1500 + i * 38} y1={512} x2={1730 + (i - 6) * 8} y2={400} />
          ))}
        </g>
        <rect x={1600} y={560} width={150} height={240} fill="#241d2b" stroke={INK} strokeWidth={6} />
        <ellipse cx={1675} cy={760} rx={46 + Math.sin(f / 3) * 3} ry={20} fill="#ff8a3b" opacity={0.5} />
        <ellipse cx={1675} cy={760} rx={22} ry={10} fill="#ffd36a" opacity={0.7} />
        <rect x={1810} y={560} width={80} height={80} fill="#241d2b" stroke={INK} strokeWidth={5} />
        <Steam x={1720} y={410} f={f} n={5} color="#d8d4d0" />
      </g>
      {/* ground */}
      <rect x={-400} y={800} width={2720} height={600} fill="url(#cy-ground)" />
      <g fill="#8fb361" stroke={INK} strokeOpacity={0.45} strokeWidth={2.5}>
        {Array.from({ length: 16 }).map((_, i) => {
          const gx = frand("gr", i) * 2000 - 50;
          const gy = 810 + frand("gry", i) * 200;
          return <path key={i} d={`M ${gx},${gy} l -6,-16 l 6,8 l 4,-18 l 4,18 l 6,-8 l -6,16 Z`} />;
        })}
      </g>
      <g fill="#a2784e" opacity={0.5}>
        {Array.from({ length: 10 }).map((_, i) => (
          <ellipse key={i} cx={frand("lf", i) * 1900} cy={840 + frand("lfy", i) * 170} rx={9} ry={4} transform={`rotate(${frand("lfr", i) * 180},${frand("lf", i) * 1900},${840 + frand("lfy", i) * 170})`} />
        ))}
      </g>
      {/* paddy drying on a mat – flat on the ground, in the foreground */}
      <g>
        <path d="M 760,1010 L 1020,1010 L 1060,1060 L 720,1060 Z" fill="#d6b25a" stroke={INK} strokeWidth={4} />
        {Array.from({ length: 40 }).map((_, i) => (
          <circle key={i} cx={750 + frand("pd", i) * 290} cy={1016 + frand("pdy", i) * 38} r={3} fill="#e8d38a" />
        ))}
      </g>
    </g>
  );
};

const layers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    {
      key: "pidi",
      y: 893,
      node: <Stool x={690} y={895} h={46} />,
    },
    {
      key: "pole",
      y: 800,
      node: (
        <g>
          <rect x={1010} y={520} width={22} height={280} rx={6} fill="#b99a5a" stroke={INK} strokeWidth={5} />
          <path d="M 1021,540 Q 880,580 742,540" fill="none" stroke={INK} strokeWidth={3.5} />
          <g transform={`translate(880,566) rotate(${Math.sin(f / 26) * 3})`}>
            <path d="M -48,0 L 48,0 L 56,130 L -56,130 Z" fill="#d9503f" stroke={INK} strokeWidth={4} />
            <path d="M -50,112 H 54" stroke="#ecd0a3" strokeWidth={8} />
            <path d="M -20,0 V 130 M 20,0 V 130" stroke="#fff3df" strokeWidth={3} opacity={0.5} />
          </g>
          <g transform={`translate(960,556) rotate(${Math.sin(f / 22 + 1) * 3})`}>
            <path d="M -26,0 L 26,0 L 28,92 L -28,92 Z" fill="#3b5b8c" stroke={INK} strokeWidth={4} />
            <path d="M -26,20 H 28 M -27,44 H 28 M -28,68 H 28 M -9,0 V 92 M 9,0 V 92" stroke="#fff3df" strokeWidth={2.5} opacity={0.7} />
          </g>
        </g>
      ),
    },
    {
      key: "tree",
      y: 800,
      node: <Tree x={1280} y={800} s={1.15} f={f} ph={1} color="#4f9a46" />,
    },
    {
      key: "chula",
      y: 840,
      node: (
        <g transform="translate(1470,842)">
          <path d="M -46,0 L 46,0 L 38,-54 L -38,-54 Z" fill="#a8764e" stroke={INK} strokeWidth={4.5} />
          <ellipse cx={0} cy={-54} rx={38} ry={8} fill="#2a2630" stroke={INK} strokeWidth={4} />
          <path d="M -26,-92 Q 0,-130 26,-92 L 22,-56 L -22,-56 Z" fill="#6b3e3a" stroke={INK} strokeWidth={4} />
          <rect x={-52} y={-30} width={22} height={12} fill="#7a4d2e" stroke={INK} strokeWidth={3} />
          <Steam x={0} y={-96} f={f} n={4} />
        </g>
      ),
    },
    {
      key: "goat",
      y: 902,
      node: (
        <g>
          <rect x={1870} y={800} width={14} height={100} fill="#8a5a38" stroke={INK} strokeWidth={4} />
          <path d="M 1877,830 Q 1840,860 1816,890" stroke={INK} strokeWidth={3.5} fill="none" />
          <Goat x={1810} y={902} f={f} dir={-1} />
        </g>
      ),
    },
    {
      key: "hens",
      y: 935,
      node: (
        <g>
          <Hen x={1060} y={938} f={f} ph={0.4} wander={90} />
          <Hen x={1000} y={968} f={f} ph={2} wander={60} chick />
          <Hen x={1130} y={975} f={f} ph={3.2} wander={70} chick />
          <Hen x={1190} y={958} f={f} ph={1.1} wander={60} chick />
        </g>
      ),
    },
  ];
};

const Front: SceneDef["Front"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g opacity={0.95}>
      <g transform={`translate(1860,1100)`}>
        <BananaPlant x={0} y={40} s={1.4} f={f} ph={1} />
      </g>
    </g>
  );
};

export const courtyard: SceneDef = {
  id: "courtyard",
  name: "গ্রামের উঠান",
  en: "Village courtyard",
  blurb: "মাটির ঘর, টিনের চাল, রান্নাঘর, মুরগি-ছাগল, নারকেল গাছ আর দুপুরের রোদ",
  time: "দুপুর",
  floor: { y0: 800, y1: 1020, s0: 0.9, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "pidi", kind: "sit", x: 690, y: 895, seatH: 46, face: 1, why: "বারান্দার সামনে রোদে পিঁড়িতে বসে কাজ করছে", roles: ["elder", "family", "mother"] },
    { id: "door-step", kind: "stand", x: 585, y: 818, face: 1, why: "ঘরের দরজার সামনে, ভেতর থেকে বেরিয়েছে", roles: ["family", "mother", "elder", "kid"] },
    { id: "kitchen", kind: "stand", x: 1640, y: 830, face: -1, why: "রান্নাঘরের দরজায় – চুলায় কাজ করছিল", roles: ["family", "mother", "female"] },
    { id: "yard-center", kind: "stand", x: 1020, y: 935, face: -1, why: "উঠানের মাঝখানে, সবার সামনে", roles: ["*"] },
    { id: "yard-right", kind: "stand", x: 1340, y: 950, face: -1, why: "উঠানের ডানদিকে গাছের ছায়ায়", roles: ["*"] },
  ],
  blocked: [
    { x: -120, y: 380, w: 880, h: 420 },
    { x: 1520, y: 500, w: 420, h: 300 },
    { x: 1250, y: 640, w: 60, h: 160 },
    { x: 1430, y: 790, w: 80, h: 58 },
    { x: 1760, y: 840, w: 140, h: 70 },
  ],
  points: {
    door: { x: 590, y: 600 },
    kitchen: { x: 1700, y: 650 },
    hens: { x: 1100, y: 940 },
    sky: { x: 1000, y: 200 },
    path: { x: 1960, y: 900 },
  },
  entrances: { right: { x: 2040, y: 960 }, left: { x: -120, y: 960 } },
  Back,
  layers,
  Front,
  grade: { warm: "rgba(255,236,170,0.10)", dark: 0.2 },
};
