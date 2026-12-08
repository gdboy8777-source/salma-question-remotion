import type { SceneDef } from "../types";
import { Bench, Cat, CNG, Counter, Crow, INK, Palm, Rickshaw, Sign, Steam, TinRoof, Tree, Cloud, BananaPlant } from "../furniture";
import { frand } from "../math";

const Back: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  return (
    <g>
      <defs>
        <linearGradient id="ts-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a9d8ea" />
          <stop offset="1" stopColor="#fbe7bd" />
        </linearGradient>
        <linearGradient id="ts-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c2a274" />
          <stop offset="1" stopColor="#a58056" />
        </linearGradient>
      </defs>
      <rect x={-400} y={-300} width={2720} height={1000} fill="url(#ts-sky)" />
      <Cloud x={300} y={120} f={f} s={1.2} speed={0.12} />
      <Cloud x={1300} y={200} f={f} s={0.9} speed={0.09} />
      <Cloud x={1750} y={90} f={f} s={1} speed={0.14} />
      {/* far tree line + palms */}
      <g opacity={0.9}>
        <Tree x={1000} y={650} s={0.7} f={f} color="#6aa056" />
        <Tree x={1180} y={655} s={0.55} f={f} ph={2} color="#5a9250" />
        <Palm x={1560} y={650} h={380} f={f} ph={1} lean={-26} />
        <Palm x={1650} y={650} h={440} f={f} ph={3} lean={30} />
      </g>
      {/* far buildings with Bangla signs */}
      <g>
        <rect x={1060} y={300} width={330} height={360} fill="#d8c6a8" stroke={INK} strokeWidth={5} />
        <rect x={1400} y={250} width={300} height={410} fill="#b9c8cf" stroke={INK} strokeWidth={5} />
        <rect x={1710} y={340} width={300} height={320} fill="#e1b9a0" stroke={INK} strokeWidth={5} />
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <g key={`${r}${c}`}>
              <rect x={1090 + c * 100} y={330 + r * 90} width={60} height={56} fill="#7d93a3" stroke={INK} strokeWidth={4} />
              <rect x={1430 + c * 92} y={290 + r * 100} width={56} height={62} fill="#8fa3ad" stroke={INK} strokeWidth={4} />
            </g>
          ))
        )}
        <Sign x={1225} y={560} w={230} h={64} text="ফার্মেসি" bg="#3b9a5a" fg="#fff3df" size={38} />
        <Sign x={1550} y={575} w={250} h={60} text="মোবাইল রিচার্জ" bg="#d9503f" fg="#fff3df" size={32} />
        <Sign x={1860} y={590} w={220} h={56} text="সেলুন" bg="#3b6ea5" fg="#fff3df" size={34} />
        <rect x={1710} y={350} width={300} height={22} fill="#a8a29a" stroke={INK} strokeWidth={4} />
      </g>
      {/* road */}
      <rect x={-400} y={640} width={2720} height={150} fill="#6b6670" />
      <rect x={-400} y={634} width={2720} height={12} fill="#9a948a" stroke={INK} strokeWidth={3} />
      <g stroke="#e8dfb8" strokeWidth={6} strokeDasharray="60 50" opacity={0.7}>
        <line x1={-400} x2={2320} y1={716} y2={716} />
      </g>
      <Rickshaw x={((f * 3.2 + 200) % 2700) - 350} y={772} f={f} dir={1} hood="#d9503f" />
      <CNG x={2400 - ((f * 4.6 + 900) % 2900)} y={706} f={f} dir={-1} />
      <Rickshaw x={((f * 2.4 + 1500) % 2800) - 400} y={700} f={f} dir={1} hood="#3b6ea5" puller />
      {/* dirt ground */}
      <rect x={-400} y={790} width={2720} height={600} fill="url(#ts-ground)" />
      <g stroke="#7a5a3c" strokeOpacity={0.25} strokeWidth={3}>
        {[830, 880, 940, 1010].map((y, i) => (
          <path key={y} d={`M ${-100 + i * 60},${y} q 80,-8 160,0 M ${700 + i * 90},${y + 12} q 70,-8 140,0 M ${1500 - i * 70},${y} q 60,-6 120,0`} fill="none" />
        ))}
      </g>

      {/* ───── the tea stall hut ───── */}
      <g>
        <rect x={150} y={250} width={780} height={560} fill="#c8a86a" stroke={INK} strokeWidth={5} />
        <g stroke={INK} strokeOpacity={0.2} strokeWidth={3}>
          {Array.from({ length: 22 }).map((_, i) => (
            <line key={i} x1={150 + i * 36} x2={150 + i * 36} y1={250} y2={810} />
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={"h" + i} x1={150} x2={930} y1={270 + i * 46} y2={270 + i * 46} />
          ))}
        </g>
        {/* shelves + jars */}
        {[410, 540].map((sy, si) => (
          <g key={sy}>
            <rect x={190} y={sy} width={700} height={14} fill="#7a4d2e" stroke={INK} strokeWidth={4} />
            {Array.from({ length: 9 }).map((_, i) => {
              const c = ["#d9503f", "#e3a83b", "#3b9a5a", "#3b6ea5", "#c9573b", "#8e5aa8"][(i + si * 2) % 6];
              return (
                <g key={i}>
                  <rect x={206 + i * 76} y={sy - 66} width={56} height={66} rx={8} fill="#e8eef0" fillOpacity={0.85} stroke={INK} strokeWidth={4} />
                  <rect x={204 + i * 76} y={sy - 78} width={60} height={14} rx={4} fill={c} stroke={INK} strokeWidth={3.5} />
                  <circle cx={234 + i * 76} cy={sy - 28} r={16} fill="#d6a64f" stroke={INK} strokeWidth={3} opacity={0.9} />
                </g>
              );
            })}
          </g>
        ))}
        {/* hanging chips packets */}
        <path d="M 200,300 Q 520,340 880,300" fill="none" stroke={INK} strokeWidth={3} />
        {Array.from({ length: 14 }).map((_, i) => {
          const px = 215 + i * 49;
          const py = 300 + Math.sin((i / 14) * Math.PI) * 28 + 6;
          const c = ["#d9503f", "#e3a83b", "#3b9a5a", "#3b6ea5", "#8e5aa8"][i % 5];
          return (
            <g key={i} transform={`translate(${px},${py}) rotate(${Math.sin(f / 18 + i) * 4})`}>
              <path d="M -10,0 L 10,0 L 12,44 L -12,44 Z" fill={c} stroke={INK} strokeWidth={3} />
              <circle cy={22} r={5} fill="#fff3df" opacity={0.8} />
            </g>
          );
        })}
        {/* banana bunch */}
        <g transform={`translate(880,330) rotate(${Math.sin(f / 30) * 1.5})`}>
          <line x1={0} y1={-60} x2={0} y2={0} stroke={INK} strokeWidth={4} />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M ${-30 + i * 20},0 q -8,40 6,78 q 12,-36 4,-78`} fill="#e8c84a" stroke={INK} strokeWidth={3} />
          ))}
        </g>
        {/* posts */}
        <rect x={118} y={180} width={26} height={630} rx={6} fill="#a07a4a" stroke={INK} strokeWidth={5} />
        <rect x={930} y={180} width={26} height={630} rx={6} fill="#a07a4a" stroke={INK} strokeWidth={5} />
        <TinRoof x={50} y={140} w={960} h={110} slope={26} color="#aeb0ad" />
        <Sign x={530} y={308} w={420} h={64} text="রহমানিয়া চা স্টল" bg="#e3a83b" fg="#2b1d33" size={38} />
        <Crow x={300} y={142} f={f} ph={1.5} />
        <Crow x={760} y={142} f={f} ph={4} dir={-1} />
        {/* menu board */}
        <g>
          <rect x={700} y={430} width={150} height={100} fill="#2e3a2f" stroke={INK} strokeWidth={5} />
          <text x={775} y={466} fontSize={26} textAnchor="middle" fill="#f6efe2" fontWeight={700}>
            চা ১০ ৳
          </text>
          <text x={775} y={500} fontSize={22} textAnchor="middle" fill="#f6efe2">
            দুধ চা ২০ ৳
          </text>
        </g>
      </g>
      {/* chulha with kettle (steam!) on the left end of the counter */}
      <g transform="translate(250,640)">
        <path d="M -52,0 L 52,0 L 44,-50 L -44,-50 Z" fill="#9a6a43" stroke={INK} strokeWidth={4.5} />
        <ellipse cx={0} cy={-50} rx={44} ry={9} fill="#2a2630" stroke={INK} strokeWidth={4} />
        <path d="M -14,-6 Q 0,-44 14,-6 Z" fill="#ff9a3b" opacity={0.9 + Math.sin(f / 2) * 0.1} />
        <path d="M -34,-58 L 34,-58 L 28,-122 Q 0,-140 -28,-122 Z" fill="#c9ced2" stroke={INK} strokeWidth={4.5} />
        <path d="M 30,-100 L 62,-122 L 66,-114 L 34,-86 Z" fill="#c9ced2" stroke={INK} strokeWidth={4} />
        <path d="M -28,-126 Q 0,-170 28,-126" fill="none" stroke={INK} strokeWidth={5} />
        <Steam x={64} y={-122} f={f} n={4} />
      </g>
    </g>
  );
};

const layers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  return [
    {
      key: "counter",
      y: 800,
      node: (
        <g>
          <Counter x={520} y={800} w={660} h={150} />
          {/* tea glasses + biscuit jar on the counter */}
          {[470, 515, 560, 605].map((gx) => (
            <g key={gx}>
              <path d={`M ${gx - 12},${634} L ${gx + 12},${634} L ${gx + 9},${608} L ${gx - 9},${608} Z`} fill="#e8eef0" fillOpacity={0.75} stroke={INK} strokeWidth={3} />
              <path d={`M ${gx - 10},${626} L ${gx + 10},${626} L ${gx + 9},${634} L ${gx - 9},${634} Z`} fill="#b5632f" />
            </g>
          ))}
          <g>
            <rect x={660} y={586} width={52} height={50} rx={8} fill="#e8eef0" fillOpacity={0.85} stroke={INK} strokeWidth={4} />
            <rect x={658} y={576} width={56} height={14} rx={4} fill="#d9503f" stroke={INK} strokeWidth={3.5} />
            <circle cx={686} cy={612} r={13} fill="#d6a64f" stroke={INK} strokeWidth={3} />
          </g>
          <Steam x={470} y={606} f={f} n={2} color="#fff" />
        </g>
      ),
    },
    {
      key: "bench",
      y: 923,
      node: (
        <g>
          <Bench x={1120} y={925} w={330} h={88} />
          <Cat x={1370} y={975} f={f} dir={-1} />
        </g>
      ),
    },
  ];
};

const Front: SceneDef["Front"] = ({ ctx }) => {
  const f = ctx.f;
  const sway = Math.sin(f / 40) * 2;
  return (
    <g opacity={0.95}>
      <g transform={`translate(30,1100) rotate(${sway},0,0)`}>
        <BananaPlant x={0} y={60} s={1.3} f={f} />
      </g>
      <rect x={1820} y={620} width={26} height={600} fill="#a07a4a" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 3 }).map((_, i) => (
        <path key={i} d={`M 1833,${700 + i * 40} q 60,${20 + frand("tsf", i) * 20} 120,0`} fill="none" stroke={INK} strokeWidth={4} />
      ))}
    </g>
  );
};

export const teaStall: SceneDef = {
  id: "tea-stall",
  name: "চায়ের দোকান",
  en: "Roadside tea stall",
  blurb: "সকালবেলার বাঁশের বেড়ার চায়ের দোকান, পেছনে রিকশা-সিএনজি-র রাস্তা",
  time: "সকাল",
  floor: { y0: 820, y1: 1020, s0: 0.92, s1: 1.04 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "counter", kind: "stand", x: 520, y: 790, face: 1, counter: true, why: "কাউন্টারের পেছনে দাঁড়িয়ে চা বানায়, কেটলি হাতের নাগালে", roles: ["seller"] },
    { id: "bench-L", kind: "sit", x: 1050, y: 925, seatH: 88, face: -1, why: "চা খেতে বেঞ্চে বসেছে", roles: ["customer", "elder", "passerby", "family"] },
    { id: "bench-R", kind: "sit", x: 1200, y: 925, seatH: 88, face: -1, why: "বেঞ্চের অন্য মাথায় বসে খবরের কাগজ দেখছে", roles: ["customer", "elder", "passerby", "family"] },
    { id: "front-counter", kind: "stand", x: 700, y: 940, face: -1, why: "চা কিনতে কাউন্টারের সামনে দাঁড়িয়েছে", roles: ["customer", "passerby", "kid", "family"] },
    { id: "street", kind: "stand", x: 1520, y: 960, face: -1, why: "রাস্তা দিয়ে যেতে যেতে থেমেছে", roles: ["customer", "passerby", "kid", "family", "passenger"] },
  ],
  blocked: [
    { x: 190, y: 640, w: 700, h: 170 },
    { x: 955, y: 836, w: 330, h: 92 },
    { x: 118, y: 180, w: 30, h: 640 },
    { x: 930, y: 180, w: 30, h: 640 },
  ],
  points: {
    kettle: { x: 314, y: 560 },
    cups: { x: 560, y: 616 },
    road: { x: 1100, y: 690 },
    sign: { x: 530, y: 300 },
    sky: { x: 960, y: 150 },
  },
  entrances: { left: { x: -120, y: 960 }, right: { x: 2040, y: 960 } },
  Back,
  layers,
  Front,
  grade: { warm: "rgba(255,226,160,0.12)", dark: 0.25 },
};
