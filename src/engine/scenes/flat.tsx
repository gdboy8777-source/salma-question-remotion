import type { SceneDef } from "../types";
import { INK, Sofa } from "../furniture";
import { frand } from "../math";

const Back: SceneDef["Back"] = ({ ctx }) => {
  const f = ctx.f;
  const b = ctx.blackout;
  const fanBlur = 1 - Math.min(1, b * 1.6);
  const fanA = 25;
  const spin = f * 17;
  const sec = ((f / 30) * 6) % 360;
  return (
    <g>
      <defs>
        <linearGradient id="fl-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e3d2b4" />
          <stop offset="1" stopColor="#c9b390" />
        </linearGradient>
        <linearGradient id="fl-dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b3f78" />
          <stop offset="0.7" stopColor="#e8946a" />
          <stop offset="1" stopColor="#f7c98a" />
        </linearGradient>
      </defs>
      <rect x={-400} y={-300} width={2720} height={1020} fill="#efe3cd" />
      <rect x={-400} y={640} width={2720} height={90} fill="#5f9a96" stroke={INK} strokeWidth={4} />
      <rect x={-400} y={630} width={2720} height={14} fill="#f6efe2" stroke={INK} strokeWidth={4} />
      <rect x={-400} y={724} width={2720} height={700} fill="url(#fl-floor)" />
      <g stroke={INK} strokeOpacity={0.12} strokeWidth={3}>
        {[780, 850, 940, 1050].map((y) => (
          <line key={y} x1={-400} x2={2320} y1={y} y2={y} />
        ))}
        {[-300, 100, 480, 800, 1100, 1400, 1760, 2200].map((x) => (
          <line key={x} x1={960 + (x - 960) * 0.6} y1={724} x2={x * 1.15 - 140} y2={1380} />
        ))}
      </g>
      <line x1={-400} x2={2320} y1={724} y2={724} stroke={INK} strokeWidth={6} />

      {/* ceiling + fan */}
      <rect x={-400} y={-300} width={2720} height={330} fill="#f4ecdc" />
      <line x1={960} y1={30} x2={960} y2={74} stroke={INK} strokeWidth={6} />
      <g transform={`translate(960,84)`}>
        <g opacity={fanBlur * 0.55}>
          <ellipse rx={190} ry={26} fill="#a8a29a" />
        </g>
        <g opacity={1 - fanBlur} transform={`rotate(${fanA})`}>
          {[0, 120, 240].map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <ellipse cx={100} cy={0} rx={96} ry={14} fill="#7a6a5a" stroke={INK} strokeWidth={4} transform="scale(1,0.35)" />
            </g>
          ))}
        </g>
        <g opacity={fanBlur} transform={`rotate(${spin})`}>
          {[0, 120, 240].map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <ellipse cx={100} cy={0} rx={96} ry={14} fill="#7a6a5a" stroke={INK} strokeWidth={4} opacity={0.35} transform="scale(1,0.35)" />
            </g>
          ))}
        </g>
        <ellipse rx={30} ry={14} fill="#c9a064" stroke={INK} strokeWidth={5} />
      </g>

      {/* main door (left) */}
      <g>
        <rect x={60} y={250} width={200} height={510} fill="#4b3a3e" stroke={INK} strokeWidth={6} />
        <rect x={72} y={262} width={176} height={498} fill="#1d2038" />
        <rect x={72 + 176 * (1 - (1 - ctx.doorOpen * 0.88))} y={262} width={176 * (1 - ctx.doorOpen * 0.88)} height={498} fill="#8a6a4a" stroke={INK} strokeWidth={5} />
        {ctx.doorOpen < 0.3 && (
          <g>
            <rect x={90} y={290} width={130} height={170} rx={6} fill="#7a5a3c" stroke={INK} strokeWidth={4} />
            <rect x={90} y={490} width={130} height={240} rx={6} fill="#7a5a3c" stroke={INK} strokeWidth={4} />
            <circle cx={226} cy={500} r={8} fill="#e6c36c" stroke={INK} strokeWidth={3} />
          </g>
        )}
        <rect x={116} y={210} width={108} height={36} rx={5} fill="#fffaf0" stroke={INK} strokeWidth={4} />
        <text x={170} y={235} fontSize={22} fontWeight={700} textAnchor="middle" fill={INK}>
          ৩-বি
        </text>
      </g>

      {/* window with grill + Dhaka skyline */}
      <g>
        <rect x={320} y={200} width={250} height={320} fill="url(#fl-dusk)" stroke={INK} strokeWidth={8} />
        <g fill="#2a2640" opacity={0.92}>
          <rect x={330} y={360} width={46} height={160} />
          <rect x={382} y={320} width={54} height={200} />
          <rect x={442} y={390} width={40} height={130} />
          <rect x={488} y={340} width={70} height={180} />
          <rect x={340} y={420} width={20} height={100} />
        </g>
        {Array.from({ length: 22 }).map((_, i) => (
          <rect key={i} x={336 + (i % 6) * 36 + (i > 11 ? 8 : 0)} y={340 + Math.floor(i / 6) * 40 + (i % 3) * 10} width={8} height={10} fill="#ffe08a" opacity={(0.5 + 0.5 * frand("wl", i + Math.floor(f / 40))) * (1 - b)} />
        ))}
        <g stroke={INK} strokeWidth={5}>
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={370 + i * 50} x2={370 + i * 50} y1={206} y2={514} />
          ))}
          <line x1={320} x2={570} y1={300} y2={300} />
          <line x1={320} x2={570} y1={420} y2={420} />
        </g>
        <path d="M 296,190 Q 340,350 300,540 L 270,540 L 270,190 Z" fill="#c9573b" stroke={INK} strokeWidth={5} />
        <path d="M 594,190 Q 550,350 590,540 L 620,540 L 620,190 Z" fill="#c9573b" stroke={INK} strokeWidth={5} />
        <rect x={304} y={518} width={274} height={16} rx={4} fill="#c9b390" stroke={INK} strokeWidth={5} />
      </g>

      {/* calendar */}
      <g>
        <rect x={640} y={250} width={110} height={150} rx={4} fill="#fffaf0" stroke={INK} strokeWidth={5} />
        <rect x={640} y={250} width={110} height={34} fill="#3b9a5a" stroke={INK} strokeWidth={5} />
        <text x={695} y={275} fontSize={20} fontWeight={700} textAnchor="middle" fill="#fff3df">
          বৈশাখ
        </text>
        <g fill={INK} opacity={0.5}>
          {Array.from({ length: 12 }).map((_, i) => (
            <rect key={i} x={654 + (i % 4) * 22} y={298 + Math.floor(i / 4) * 28} width={12} height={12} rx={2} />
          ))}
        </g>
      </g>

      {/* family photo frames above the sofa */}
      {[
        { x: 790, y: 200, w: 120, h: 150 },
        { x: 930, y: 170, w: 160, h: 120 },
        { x: 1110, y: 210, w: 110, h: 140 },
      ].map((p, i) => (
        <g key={i}>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="#a07a4a" stroke={INK} strokeWidth={5} />
          <rect x={p.x + 10} y={p.y + 10} width={p.w - 20} height={p.h - 20} fill={["#cfe0ea", "#e8d7b8", "#d9e3c4"][i]} stroke={INK} strokeWidth={3} />
          <circle cx={p.x + p.w / 2 - 14} cy={p.y + p.h / 2 - 8} r={14} fill="#b07a4d" stroke={INK} strokeWidth={3} />
          <circle cx={p.x + p.w / 2 + 16} cy={p.y + p.h / 2 - 2} r={12} fill="#d8a678" stroke={INK} strokeWidth={3} />
          <path d={`M ${p.x + 18},${p.y + p.h - 12} q ${p.w / 4},-34 ${p.w / 2 - 12},-10 q ${p.w / 6},-18 ${p.w / 3},10 Z`} fill="#6b8d5a" opacity={0.7} />
        </g>
      ))}

      {/* wall clock */}
      <g transform="translate(1340,200)">
        <circle r={58} fill="#fffaf0" stroke={INK} strokeWidth={7} />
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={0} y1={-46} x2={0} y2={-52} stroke={INK} strokeWidth={4} transform={`rotate(${i * 30})`} />
        ))}
        <line x1={0} y1={0} x2={0} y2={-30} stroke={INK} strokeWidth={6} strokeLinecap="round" transform={`rotate(${40 + f / 30})`} />
        <line x1={0} y1={0} x2={0} y2={-42} stroke={INK} strokeWidth={4} strokeLinecap="round" transform={`rotate(${190 + f / 5})`} />
        <line x1={0} y1={8} x2={0} y2={-46} stroke="#d9503f" strokeWidth={2} transform={`rotate(${sec})`} />
        <circle r={5} fill={INK} />
      </g>

      {/* kitchen archway with bead curtain */}
      <g>
        <rect x={1290} y={300} width={190} height={430} fill="#f2b87a" stroke={INK} strokeWidth={6} />
        <rect x={1300} y={312} width={170} height={418} fill="#ffd9a0" opacity={0.65 * (1 - b * 0.6)} />
        <rect x={1296} y={300} width={178} height={30} fill="#c9573b" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 9 }).map((_, i) => (
          <g key={i} transform={`rotate(${Math.sin(f / 24 + i) * 1.2},${1306 + i * 19},330)`}>
            <line x1={1306 + i * 19} x2={1306 + i * 19} y1={330} y2={640 + (i % 3) * 20} stroke="#d9a050" strokeWidth={3} strokeDasharray="6 5" />
          </g>
        ))}
      </g>
      {/* wall shelf with trophies and books */}
      <g>
        <rect x={1560} y={380} width={300} height={14} fill="#7a4d2e" stroke={INK} strokeWidth={4.5} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={1574 + i * 22} y={330 + (i % 2) * 8} width={18} height={50 - (i % 2) * 8} fill={["#d9503f", "#3b6ea5", "#3b9a5a", "#e3a83b"][i]} stroke={INK} strokeWidth={3} />
        ))}
        <path d="M 1760,380 L 1752,340 Q 1790,320 1828,340 L 1820,380 Z" fill="#e3b94a" stroke={INK} strokeWidth={4} />
        <path d="M 1777,380 L 1777,392 M 1803,380 L 1803,392" stroke={INK} strokeWidth={3} />
      </g>
    </g>
  );
};

const layers: SceneDef["layers"] = (ctx) => {
  const f = ctx.f;
  const b = ctx.blackout;
  const ball = (f * 6) % 220;
  return [
    {
      key: "sofa",
      y: 878,
      node: <Sofa x={960} y={880} w={560} color="#9a4f45" />,
    },
    {
      key: "tv",
      y: 830,
      node: (
        <g>
          <rect x={1560} y={706} width={300} height={124} fill="#7a4d2e" stroke={INK} strokeWidth={5} />
          <rect x={1572} y={722} width={134} height={96} fill="#5a3a22" stroke={INK} strokeWidth={4} />
          <rect x={1716} y={722} width={134} height={96} fill="#5a3a22" stroke={INK} strokeWidth={4} />
          <rect x={1540} y={690} width={340} height={22} rx={5} fill="#a4713f" stroke={INK} strokeWidth={5} />
          {/* TV showing a cricket match */}
          <rect x={1580} y={500} width={260} height={176} rx={8} fill="#1d1d24" stroke={INK} strokeWidth={6} />
          <rect x={1594} y={514} width={232} height={146} fill={b > 0.5 ? "#101015" : "#3f8a4a"} />
          {b <= 0.5 && (
            <g opacity={1 - b * 2}>
              <ellipse cx={1710} cy={600} rx={96} ry={34} fill="#6aa856" stroke="#fff3df" strokeWidth={2} />
              <rect x={1704} y={590} width={12} height={22} fill="#e8d9b8" />
              {[0, 1, 2, 3, 4].map((i) => (
                <circle key={i} cx={1640 + i * 36 + Math.sin(f / 8 + i) * 4} cy={598 + (i % 2) * 18} r={5} fill={i % 2 ? "#3b6ea5" : "#d9503f"} />
              ))}
              <circle cx={1626 + ball} cy={560 + Math.sin(ball / 30) * 14} r={3.5} fill="#fff" />
              <rect x={1594} y={632} width={232} height={28} fill="rgba(20,20,40,0.78)" />
              <text x={1710} y={653} fontSize={19} fontWeight={700} textAnchor="middle" fill="#ffe08a">
                বাংলাদেশ ১৪২/৩ · ১৮.২ ওভার
              </text>
            </g>
          )}
          <circle cx={1840} cy={668} r={4} fill={b > 0.5 ? "#555" : "#59e07a"} />
          <rect x={1690} y={676} width={40} height={14} fill="#3a2f40" stroke={INK} strokeWidth={3} />
        </g>
      ),
    },
    {
      key: "table",
      y: 985,
      node: (
        <g>
          <rect x={826} y={950} width={16} height={36} fill="#7a4d2e" stroke={INK} strokeWidth={4} />
          <rect x={1078} y={950} width={16} height={36} fill="#7a4d2e" stroke={INK} strokeWidth={4} />
          <rect x={800} y={922} width={320} height={30} rx={8} fill="#b88459" stroke={INK} strokeWidth={5} />
          <rect x={806} y={930} width={308} height={8} fill="#8f6440" opacity={0.6} />
          {/* tea + jhalmuri */}
          {[860, 1060].map((cx) => (
            <g key={cx}>
              <path d={`M ${cx - 20},922 L ${cx + 20},922 L ${cx + 15},896 L ${cx - 15},896 Z`} fill="#f6efe2" stroke={INK} strokeWidth={3.5} />
              <path d={`M ${cx + 18},902 q 14,2 0,14`} fill="none" stroke={INK} strokeWidth={3} />
              <ellipse cx={cx} cy={898} rx={14} ry={3.5} fill="#b5632f" />
            </g>
          ))}
          <path d="M 930,922 L 1000,922 L 990,898 L 940,898 Z" fill="#d9503f" stroke={INK} strokeWidth={4} />
          {Array.from({ length: 9 }).map((_, i) => (
            <circle key={i} cx={942 + i * 6} cy={896 - (i % 3) * 3} r={4} fill={["#f3e4b8", "#d9503f", "#3f9a4a"][i % 3]} />
          ))}

        </g>
      ),
    },
  ];
};

const Overlay: SceneDef["Overlay"] = ({ ctx }) => {
  const b = ctx.blackout;
  if (b < 0.01) return null;
  const f = ctx.f;
  const flick = 1 + Math.sin(f / 2.7) * 0.04 + Math.sin(f / 1.3) * 0.02;
  const r = 440 * ctx.candle * flick;
  const lx = ctx.lightAt?.x ?? 960;
  const ly = ctx.lightAt?.y ?? 700;
  return (
    <g>
      <defs>
        <radialGradient id="fl-hole">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.55" stopColor="#555" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <radialGradient id="fl-glow">
          <stop offset="0" stopColor="#ffb347" stopOpacity={0.5} />
          <stop offset="1" stopColor="#ffb347" stopOpacity={0} />
        </radialGradient>
        <mask id="fl-mask">
          <rect x={-500} y={-400} width={3000} height={1800} fill="#fff" />
          {ctx.candle > 0.01 && <circle cx={lx} cy={ly} r={Math.max(1, r)} fill="url(#fl-hole)" />}
        </mask>
      </defs>
      <rect x={-500} y={-400} width={3000} height={1800} fill="#0c1128" opacity={b * 0.8} mask="url(#fl-mask)" />
      {ctx.candle > 0.01 && <circle cx={lx} cy={ly} r={Math.max(1, r)} fill="url(#fl-glow)" />}
    </g>
  );
};

export const flat: SceneDef = {
  id: "flat",
  name: "ঢাকার ফ্ল্যাট",
  en: "Dhaka flat · living room",
  blurb: "সোফা, সিলিং ফ্যান, ক্রিকেট চলা টিভি, গ্রিলের জানালায় ঢাকার স্কাইলাইন — আর হঠাৎ লোডশেডিং",
  time: "সন্ধ্যা",
  floor: { y0: 800, y1: 1020, s0: 0.92, s1: 1.06 },
  bounds: { x0: 0, x1: 1920 },
  spots: [
    { id: "sofa-L", kind: "sit", x: 800, y: 880, seatH: 96, face: 1, why: "সোফার বাঁ-পাশে বসে টিভি দেখছে", roles: ["family", "customer", "elder", "father", "kid"] },
    { id: "sofa-M", kind: "sit", x: 960, y: 880, seatH: 96, face: 1, why: "সোফার মাঝখানে বসে আছে", roles: ["family", "customer", "elder", "father", "kid"] },
    { id: "sofa-R", kind: "sit", x: 1120, y: 880, seatH: 96, face: -1, why: "সোফার ডান-পাশে বসে আছে", roles: ["family", "customer", "elder", "father", "kid"] },
    { id: "kitchen-door", kind: "stand", x: 1380, y: 830, face: -1, why: "রান্নাঘর থেকে বেরিয়েছে, হাতে কাজ", roles: ["mother", "family", "female"] },
    { id: "by-tv", kind: "stand", x: 1560, y: 965, face: -1, why: "টিভির পাশে দাঁড়িয়ে খেলা দেখছে", roles: ["family", "kid", "customer", "father"] },
    { id: "mid", kind: "stand", x: 600, y: 975, face: 1, why: "ঘরের মাঝখানে, সবার মুখোমুখি", roles: ["*"] },
  ],
  blocked: [
    { x: 650, y: 670, w: 620, h: 212 },
    { x: 800, y: 922, w: 320, h: 64 },
    { x: 1540, y: 500, w: 340, h: 332 },
  ],
  points: {
    tv: { x: 1710, y: 590 },
    door: { x: 160, y: 480 },
    window: { x: 440, y: 360 },
    kitchen: { x: 1340, y: 610 },
    clock: { x: 1340, y: 200 },
    table: { x: 960, y: 930 },
  },
  entrances: { door: { x: 170, y: 810 } },
  Back,
  layers,
  Overlay,
  grade: { warm: "rgba(255,214,150,0.12)", dark: 0.3 },
};
