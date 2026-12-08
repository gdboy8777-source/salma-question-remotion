import type { SceneDef } from "../types";
import { Cot, INK, Rain } from "../furniture";

const Back: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  const open = ctx.doorOpen;
  const panelW = 220 * (1 - open * 0.9);
  const flicker = 1 + Math.sin(f / 5.5) * 0.04 + Math.sin(f / 2.3) * 0.02;
  return (
    <g>
      <defs>
        <linearGradient id="rh-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#18203d" />
          <stop offset="1" stopColor="#27345a" />
        </linearGradient>
        <radialGradient id="rh-lamp">
          <stop offset="0" stopColor="#ffc97a" stopOpacity={0.55} />
          <stop offset="0.5" stopColor="#ffc97a" stopOpacity={0.16} />
          <stop offset="1" stopColor="#ffc97a" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="rh-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a98a63" />
          <stop offset="1" stopColor="#7e6140" />
        </linearGradient>
        <clipPath id="rh-win">
          <rect x={1010} y={130} width={280} height={290} />
        </clipPath>
        <clipPath id="rh-doorclip">
          <rect x={1620} y={330} width={220} height={470} />
        </clipPath>
      </defs>
      {/* mud-plastered wall + tin-shed roof beams */}
      <rect x={-400} y={-300} width={2720} height={1100} fill="#d6c2a0" />
      <rect x={-400} y={560} width={2720} height={240} fill="#b89b78" />
      <g stroke={INK} strokeOpacity={0.14} strokeWidth={3}>
        {Array.from({ length: 24 }).map((_, i) => (
          <line key={i} x1={-300 + i * 100} x2={-300 + i * 100} y1={-300} y2={800} />
        ))}
      </g>
      <rect x={-400} y={40} width={2720} height={30} fill="#6b4a2e" stroke={INK} strokeWidth={5} />
      <rect x={-400} y={560} width={2720} height={10} fill="#8a6a48" stroke={INK} strokeWidth={4} />
      <rect x={-400} y={800} width={2720} height={600} fill="url(#rh-floor)" />
      <g stroke={INK} strokeOpacity={0.16} strokeWidth={3}>
        {[850, 920, 1010, 1120].map((y) => (
          <line key={y} x1={-400} x2={2320} y1={y} y2={y} />
        ))}
      </g>
      <line x1={-400} x2={2320} y1={800} y2={800} stroke={INK} strokeWidth={6} />
      {/* straw mat on floor */}
      <g>
        <path d="M 640,1000 L 1000,1000 L 1040,1060 L 600,1060 Z" fill="#c9a064" stroke={INK} strokeWidth={4} />
        <g stroke={INK} strokeOpacity={0.25} strokeWidth={2.5}>
          {Array.from({ length: 6 }).map((_, i) => (
            <line key={i} x1={650 + i * 60} y1={1002} x2={620 + i * 70} y2={1058} />
          ))}
        </g>
      </g>

      {/* window with rain + lightning */}
      <g>
        <rect x={1010} y={130} width={280} height={290} fill="url(#rh-sky)" />
        <g clipPath="url(#rh-win)">
          <Rain f={f} x={1010} y={130} w={280} h={290} n={26} speed={14} opacity={0.75} seed="win" />
          <path d="M 1010,420 L 1060,300 L 1120,420 Z" fill="#101833" opacity={0.7} />
          <path d="M 1150,420 L 1240,260 L 1300,420 Z" fill="#101833" opacity={0.55} />
          <rect x={1010} y={130} width={280} height={290} fill="#fff" opacity={ctx.flash * 0.7} />
        </g>
        <rect x={1010} y={130} width={280} height={290} fill="none" stroke={INK} strokeWidth={8} />
        <path d="M 1150,130 V 420 M 1010,275 H 1290" stroke={INK} strokeWidth={7} />
        <g stroke="#7a8a6a" strokeWidth={3} opacity={0.8}>
          {[1050, 1090, 1190, 1230, 1260].map((x) => (
            <line key={x} x1={x} x2={x} y1={134} y2={416} />
          ))}
        </g>
        <rect x={996} y={420} width={308} height={16} rx={4} fill="#a88259" stroke={INK} strokeWidth={5} />
      </g>

      {/* wall decor: calendar, hand-fan, framed picture */}
      <g>
        <rect x={640} y={150} width={150} height={190} rx={6} fill="#f6efe2" stroke={INK} strokeWidth={5} />
        <rect x={660} y={174} width={110} height={100} fill="#9bb57a" stroke={INK} strokeWidth={4} />
        <path d="M 660,274 L 700,220 L 730,252 L 748,232 L 770,274 Z" fill="#6b8d5a" />
        <circle cx={738} cy={198} r={12} fill="#f6c453" />
        <path d="M 670,296 H 760 M 670,314 H 730" stroke={INK} strokeWidth={4} opacity={0.5} />
        <rect x={1420} y={170} width={120} height={160} rx={4} fill="#fffaf0" stroke={INK} strokeWidth={5} />
        <rect x={1420} y={170} width={120} height={36} fill="#d9503f" stroke={INK} strokeWidth={5} />
        <text x={1480} y={197} fontSize={20} fontWeight={700} textAnchor="middle" fill="#fff3df">
          শ্রাবণ
        </text>
        <g fill={INK} opacity={0.45}>
          {Array.from({ length: 12 }).map((_, i) => (
            <rect key={i} x={1434 + (i % 4) * 26} y={222 + Math.floor(i / 4) * 30} width={14} height={14} rx={3} />
          ))}
        </g>
        {/* hand fan (haat-pakha) */}
        <g transform="translate(1000,520)">
          <circle r={44} fill="#e3c27a" stroke={INK} strokeWidth={5} />
          <path d="M 0,0 L 0,-44 M 0,0 L 31,-31 M 0,0 L -31,-31 M 0,0 L 44,0 M 0,0 L -44,0" stroke={INK} strokeWidth={2.5} opacity={0.5} />
          <rect x={-6} y={42} width={12} height={46} rx={5} fill="#8a5a38" stroke={INK} strokeWidth={4} />
        </g>
        {/* hurricane lantern on a bracket */}
        <path d="M 860,250 H 900 M 880,250 V 285" stroke={INK} strokeWidth={5} />
        <path d="M 866,285 H 894 L 900,340 H 860 Z" fill="#ffd98a" stroke={INK} strokeWidth={5} />
        <circle cx={880} cy={316} r={22 * flicker} fill="#fff3c4" opacity={0.7} />
        <rect x={858} y={338} width={44} height={10} rx={3} fill={INK} />
      </g>

      {/* shelf with rice pot & clay pitcher */}
      <g>
        <rect x={1380} y={470} width={220} height={14} fill="#7a4d2e" stroke={INK} strokeWidth={4.5} />
        <path d="M 1410,470 L 1500,470 L 1490,410 Q 1455,396 1420,410 Z" fill="#a8764e" stroke={INK} strokeWidth={4.5} />
        <ellipse cx={1455} cy={410} rx={36} ry={7} fill="#6b3e3a" stroke={INK} strokeWidth={3.5} />
        <path d="M 1530,470 L 1580,470 L 1572,430 L 1538,430 Z" fill="#c9ced2" stroke={INK} strokeWidth={4} />
      </g>

      {/* door (swings open to the rainy night) */}
      <g>
        <rect x={1608} y={318} width={244} height={482} fill="#4b3a3e" stroke={INK} strokeWidth={6} />
        <rect x={1620} y={330} width={220} height={470} fill="#0d1430" />
        <g clipPath="url(#rh-doorclip)">
          <Rain f={f * 1.3} x={1620} y={330} w={220} h={470} n={16} speed={22} opacity={0.5 * Math.min(1, open * 2)} seed="door" />
          <rect x={1620} y={330} width={220} height={470} fill="#fff" opacity={ctx.flash * 0.5 * open} />
        </g>
        <g>
          <rect x={1840 - panelW} y={330} width={panelW} height={470} fill="#6e8f86" stroke={INK} strokeWidth={5} />
          {panelW > 80 && (
            <g stroke={INK} strokeWidth={4} fill="#5d7e76">
              <rect x={1840 - panelW + 18} y={356} width={panelW - 36} height={190} rx={6} />
              <rect x={1840 - panelW + 18} y={570} width={panelW - 36} height={190} rx={6} />
              <circle cx={1840 - panelW + 22} cy={570} r={9} fill="#e6c36c" />
            </g>
          )}
        </g>
        {/* puddle splashes at the threshold */}
        {open > 0.2 && (
          <g fill="none" stroke="#9fb6d8" strokeWidth={2.5} opacity={0.7}>
            {[0, 1, 2].map((i) => {
              const t = ((f + i * 9) % 27) / 27;
              return <ellipse key={i} cx={1680 + i * 55} cy={796} rx={4 + t * 22} ry={1.5 + t * 6} opacity={1 - t} />;
            })}
          </g>
        )}
      </g>
      {/* lantern glow */}
      <circle cx={880} cy={340} r={780 * flicker} fill="url(#rh-lamp)" />
    </g>
  );
};

const layers: SceneDef["layers"] = () => [
  { key: "cot", y: 852, node: <Cot x={290} y={880} w={430} /> },
  {
    key: "pitcher",
    y: 905,
    node: (
      <g transform="translate(760,905)">
        <path d="M -34,0 Q -52,-40 -22,-74 L -14,-92 L 14,-92 L 22,-74 Q 52,-40 34,0 Z" fill="#b07048" stroke={INK} strokeWidth={5} />
        <ellipse cx={0} cy={-92} rx={16} ry={5} fill="#5a3a2e" stroke={INK} strokeWidth={3.5} />
        <path d="M -30,-40 Q 0,-30 30,-40" fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={3} />
      </g>
    ),
  },
];

const Front: SceneDef["Front"] = ({ ctx }) => {
  const sway = Math.sin(ctx.f / 38) * 2.5;
  return (
    <g opacity={0.95}>
      <g transform="translate(40,1050)">
        <path d="M -60,0 L 60,0 L 46,150 L -46,150 Z" fill="#6b3e3a" stroke={INK} strokeWidth={6} />
        <rect x={-70} y={-14} width={140} height={26} rx={8} fill="#7e4a42" stroke={INK} strokeWidth={6} />
        <g transform={`rotate(${sway},0,-10)`}>
          {[-40, -15, 12, 38].map((a, i) => (
            <path key={i} transform={`rotate(${a})`} d="M 0,-10 Q -30,-90 -4,-170 Q 34,-90 0,-10 Z" fill={i % 2 ? "#4f8a4a" : "#3f7a46"} stroke={INK} strokeWidth={4} />
          ))}
        </g>
      </g>
    </g>
  );
};

const Overlay: SceneDef["Overlay"] = ({ ctx }) => {
  if (ctx.flash < 0.02) return null;
  return <rect x={-500} y={-400} width={3000} height={1800} fill="#e6eeff" opacity={ctx.flash * 0.28} />;
};

export const rainyHome: SceneDef = {
  id: "rainy-home",
  name: "বৃষ্টির রাতের ঘর",
  en: "Rainy night · tin-shed home",
  blurb: "টিনের চালে বৃষ্টি, হারিকেনের আলো, খাট, মাটির কলসি, বজ্রপাত আর দরজা খুলে কারও ঢোকা",
  time: "বৃষ্টির রাত",
  floor: { y0: 800, y1: 1020, s0: 0.9, s1: 1.05 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "cot-edge", kind: "sit", x: 410, y: 856, seatH: 102, face: 1, why: "খাটের কিনারায় বসে, দরজার দিকে চেয়ে অপেক্ষা করছে", roles: ["elder", "family", "mother"] },
    { id: "mid", kind: "stand", x: 900, y: 950, face: -1, why: "ঘরের মাঝখানে, ভাত বাড়ার জায়গায়", roles: ["*"] },
    { id: "by-door", kind: "stand", x: 1420, y: 940, face: -1, why: "দরজার কাছে, কেউ এলে সবার আগে দেখা যায়", roles: ["*"] },
  ],
  blocked: [
    { x: 70, y: 620, w: 460, h: 260 },
    { x: 730, y: 810, w: 60, h: 100 },
    { x: 1608, y: 318, w: 244, h: 482 },
  ],
  points: {
    door: { x: 1730, y: 560 },
    lamp: { x: 880, y: 320 },
    window: { x: 1150, y: 280 },
    cot: { x: 300, y: 760 },
  },
  entrances: { door: { x: 1730, y: 812 } },
  Back,
  layers,
  Front,
  Overlay,
  grade: { warm: "rgba(255,190,110,0.10)", dark: 0.45 },
};
