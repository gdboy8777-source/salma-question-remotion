import React from "react";
import { frand, shade } from "./math";

export const INK = "#2b1d33";
const SW = 5;

// ───────────── furniture ─────────────
export const Bench: React.FC<{ x: number; y: number; w?: number; h?: number; wood?: string }> = ({ x, y, w = 300, h = 88, wood = "#9a6a43" }) => (
  <g>
    <rect x={x - w / 2 + 16} y={y - h + 14} width={18} height={h - 14} fill={shade(wood, -28)} stroke={INK} strokeWidth={4} />
    <rect x={x + w / 2 - 34} y={y - h + 14} width={18} height={h - 14} fill={shade(wood, -28)} stroke={INK} strokeWidth={4} />
    <rect x={x - w / 2} y={y - h} width={w} height={18} rx={4} fill={wood} stroke={INK} strokeWidth={SW} />
    <rect x={x - w / 2 + 6} y={y - h + 18} width={w - 12} height={7} fill={shade(wood, -40)} />
  </g>
);

export const Stool: React.FC<{ x: number; y: number; h?: number; color?: string }> = ({ x, y, h = 48, color = "#a4713f" }) => (
  <g>
    <rect x={x - 30} y={y - h + 10} width={10} height={h - 10} fill={shade(color, -30)} stroke={INK} strokeWidth={3.5} />
    <rect x={x + 20} y={y - h + 10} width={10} height={h - 10} fill={shade(color, -30)} stroke={INK} strokeWidth={3.5} />
    <rect x={x - 42} y={y - h} width={84} height={14} rx={6} fill={color} stroke={INK} strokeWidth={4.5} />
  </g>
);

export const Counter: React.FC<{ x: number; y: number; w: number; h?: number; color?: string; top?: string }> = ({ x, y, w, h = 160, color = "#8a5a38", top = "#b88459" }) => (
  <g>
    <rect x={x - w / 2} y={y - h} width={w} height={h} fill={color} stroke={INK} strokeWidth={SW} />
    <g stroke={INK} strokeOpacity={0.25} strokeWidth={3}>
      {Array.from({ length: Math.floor(w / 90) }).map((_, i) => (
        <line key={i} x1={x - w / 2 + 90 * (i + 1)} x2={x - w / 2 + 90 * (i + 1)} y1={y - h + 14} y2={y} />
      ))}
    </g>
    <rect x={x - w / 2 - 14} y={y - h - 16} width={w + 28} height={22} rx={5} fill={top} stroke={INK} strokeWidth={SW} />
  </g>
);

export const Sofa: React.FC<{ x: number; y: number; w?: number; color?: string }> = ({ x, y, w = 560, color = "#9a4f45" }) => (
  <g>
    <rect x={x - w / 2} y={y - 210} width={w} height={150} rx={30} fill={shade(color, -18)} stroke={INK} strokeWidth={SW} />
    <rect x={x - w / 2 - 28} y={y - 140} width={44} height={140} rx={18} fill={shade(color, -8)} stroke={INK} strokeWidth={SW} />
    <rect x={x + w / 2 - 16} y={y - 140} width={44} height={140} rx={18} fill={shade(color, -8)} stroke={INK} strokeWidth={SW} />
    <rect x={x - w / 2 + 12} y={y - 96} width={w - 24} height={26} rx={12} fill={color} stroke={INK} strokeWidth={SW} />
    <rect x={x - w / 2 + 6} y={y - 70} width={w - 12} height={70} rx={14} fill={shade(color, 10)} stroke={INK} strokeWidth={SW} />
    {[0.25, 0.5, 0.75].map((k) => (
      <line key={k} x1={x - w / 2 + w * k} x2={x - w / 2 + w * k} y1={y - 66} y2={y - 6} stroke={INK} strokeOpacity={0.3} strokeWidth={3} />
    ))}
    <rect x={x - w / 2 + 14} y={y - 8} width={20} height={14} fill={INK} />
    <rect x={x + w / 2 - 34} y={y - 8} width={20} height={14} fill={INK} />
  </g>
);

export const Cot: React.FC<{ x: number; y: number; w?: number; mattress?: string }> = ({ x, y, w = 420, mattress = "#f1e7da" }) => (
  <g>
    <rect x={x - w / 2} y={y - 250} width={26} height={250} rx={5} fill="#7a4d2e" stroke={INK} strokeWidth={SW} />
    <rect x={x + w / 2 - 26} y={y - 130} width={26} height={130} rx={5} fill="#7a4d2e" stroke={INK} strokeWidth={SW} />
    <rect x={x - w / 2 + 16} y={y - 100} width={w - 32} height={22} fill="#8a5a38" stroke={INK} strokeWidth={SW} />
    <rect x={x - w / 2 + 20} y={y - 126} width={w - 40} height={30} rx={8} fill={mattress} stroke={INK} strokeWidth={SW} />
    <rect x={x - w / 2 + 40} y={y - 160} width={110} height={42} rx={20} fill="#fffaf0" stroke={INK} strokeWidth={SW} />
    <rect x={x - w / 2 + 26} y={y - 78} width={14} height={78} fill="#7a4d2e" stroke={INK} strokeWidth={4} />
    <rect x={x + w / 2 - 40} y={y - 78} width={14} height={78} fill="#7a4d2e" stroke={INK} strokeWidth={4} />
  </g>
);

// ───────────── nature ─────────────
export const Palm: React.FC<{ x: number; y: number; h?: number; f: number; ph?: number; lean?: number }> = ({ x, y, h = 520, f, ph = 0, lean = 30 }) => {
  const sway = Math.sin(f / 46 + ph) * 3;
  const tx = x + lean;
  const ty = y - h;
  return (
    <g>
      <path d={`M ${x - 14},${y} Q ${x + lean * 0.2},${y - h * 0.5} ${tx - 8},${ty} L ${tx + 8},${ty} Q ${x + lean * 0.2 + 22},${y - h * 0.5} ${x + 14},${y} Z`} fill="#8a6a46" stroke={INK} strokeWidth={4} />
      <g stroke={INK} strokeOpacity={0.3} strokeWidth={3}>
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={i} x1={x - 12 + lean * 0.18 * (i / 9)} x2={x + 12 + lean * 0.18 * (i / 9)} y1={y - 40 - i * (h / 10)} y2={y - 34 - i * (h / 10)} />
        ))}
      </g>
      <g transform={`translate(${tx},${ty}) rotate(${sway})`}>
        {[-150, -112, -74, -34, 6, 40, 78, 118, 156].map((a, i) => (
          <path key={i} transform={`rotate(${a - 90})`} d="M 0,0 Q 60,-26 150,-6 Q 70,-4 0,8 Z" fill={i % 2 ? "#4f8a4a" : "#3f7a46"} stroke={INK} strokeWidth={3.5} />
        ))}
        <circle cx={-8} cy={10} r={11} fill="#7a6a2e" stroke={INK} strokeWidth={3} />
        <circle cx={9} cy={12} r={11} fill="#7a6a2e" stroke={INK} strokeWidth={3} />
      </g>
    </g>
  );
};

export const BananaPlant: React.FC<{ x: number; y: number; s?: number; f: number; ph?: number }> = ({ x, y, s = 1, f, ph = 0 }) => {
  const sw = Math.sin(f / 40 + ph) * 3;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M -16,0 L -10,-150 L 10,-150 L 16,0 Z" fill="#9bb268" stroke={INK} strokeWidth={4} />
      {[-70, -35, 0, 35, 70].map((a, i) => (
        <g key={i} transform={`translate(0,-150) rotate(${a + sw * (i % 2 ? 1 : -1)})`}>
          <path d="M 0,0 Q -26,-100 -6,-190 Q 30,-110 0,0 Z" fill={i % 2 ? "#5d9a4a" : "#6aa84f"} stroke={INK} strokeWidth={3.5} />
          <line x1={0} y1={-6} x2={-4} y2={-170} stroke={INK} strokeOpacity={0.35} strokeWidth={2.5} />
        </g>
      ))}
      <g transform="translate(18,-120)">
        <path d="M 0,0 q 8,26 -2,54 q -12,-26 2,-54 Z M 8,4 q 12,22 4,48" fill="#e0c24a" stroke={INK} strokeWidth={3} />
      </g>
    </g>
  );
};

export const Tree: React.FC<{ x: number; y: number; s?: number; f: number; ph?: number; color?: string }> = ({ x, y, s = 1, f, ph = 0, color = "#4f8a4a" }) => {
  const sw = Math.sin(f / 52 + ph) * 2;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M -22,0 L -14,-190 L 14,-190 L 24,0 Z" fill="#7a5a3c" stroke={INK} strokeWidth={4.5} />
      <g transform={`translate(${sw},0)`}>
        <circle cx={0} cy={-290} r={120} fill={shade(color, -10)} stroke={INK} strokeWidth={5} />
        <circle cx={-90} cy={-230} r={80} fill={color} stroke={INK} strokeWidth={5} />
        <circle cx={96} cy={-236} r={84} fill={color} stroke={INK} strokeWidth={5} />
        <circle cx={-20} cy={-330} r={70} fill={shade(color, 18)} />
      </g>
    </g>
  );
};

export const Kash: React.FC<{ x: number; y: number; f: number; n?: number }> = ({ x, y, f, n = 6 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const sw = Math.sin(f / 30 + i) * 4;
      const hh = 90 + frand("kash", i) * 60;
      return (
        <g key={i} transform={`translate(${x + i * 16 - n * 8},${y}) rotate(${sw + (i - n / 2) * 4})`}>
          <line x1={0} y1={0} x2={0} y2={-hh} stroke="#9aa86a" strokeWidth={4} />
          <ellipse cx={0} cy={-hh - 16} rx={11} ry={28} fill="#fbf7ee" stroke={INK} strokeWidth={3} />
        </g>
      );
    })}
  </g>
);

export const Cloud: React.FC<{ x: number; y: number; s?: number; f: number; speed?: number; color?: string }> = ({ x, y, s = 1, f, speed = 0.15, color = "#ffffff" }) => {
  const cx = ((x + f * speed + 400) % 2800) - 400;
  return (
    <g transform={`translate(${cx},${y}) scale(${s})`} opacity={0.92}>
      <ellipse cx={0} cy={0} rx={110} ry={34} fill={color} />
      <ellipse cx={-50} cy={-22} rx={52} ry={34} fill={color} />
      <ellipse cx={30} cy={-34} rx={62} ry={40} fill={color} />
    </g>
  );
};

export const Birds: React.FC<{ f: number; y: number; n?: number; speed?: number; color?: string }> = ({ f, y, n = 5, speed = 1.6, color = INK }) => (
  <g stroke={color} strokeWidth={3} fill="none" strokeLinecap="round">
    {Array.from({ length: n }).map((_, i) => {
      const bx = ((f * speed + i * 140 + frand("bird", i) * 300) % 2600) - 300;
      const by = y + Math.sin(f / 30 + i) * 14 + i * 22 * (i % 2 ? 1 : -0.6);
      const flap = Math.sin(f / 3 + i) * 7;
      return <path key={i} d={`M ${bx - 16},${by + flap} Q ${bx - 6},${by - 6} ${bx},${by} Q ${bx + 6},${by - 6} ${bx + 16},${by + flap}`} />;
    })}
  </g>
);

// ───────────── animals ─────────────
export const Hen: React.FC<{ x: number; y: number; f: number; ph?: number; s?: number; wander?: number; chick?: boolean }> = ({ x, y, f, ph = 0, s = 1, wander = 70, chick }) => {
  const ox = Math.sin(f / 85 + ph) * wander;
  const dir = Math.cos(f / 85 + ph) >= 0 ? 1 : -1;
  const peck = Math.pow(Math.max(0, Math.sin(f / 6 + ph * 3)), 2) * 14;
  const k = chick ? 0.45 : 1;
  return (
    <g transform={`translate(${x + ox},${y}) scale(${dir * s * k},${s * k})`}>
      <path d="M -34,-36 Q -50,-70 -30,-80 Q -34,-56 -18,-50 Z" fill="#8a3b2b" stroke={INK} strokeWidth={3} />
      <ellipse cx={0} cy={-32} rx={36} ry={28} fill={chick ? "#f3d36a" : "#b5532f"} stroke={INK} strokeWidth={4} />
      <path d="M -10,-30 Q 6,-14 24,-34" fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={3} />
      <g transform={`translate(26,${-52 + peck}) rotate(${peck * 1.5})`}>
        <circle r={14} fill={chick ? "#f3d36a" : "#b5532f"} stroke={INK} strokeWidth={4} />
        <path d="M 12,-2 L 26,2 L 12,6 Z" fill="#e3a83b" stroke={INK} strokeWidth={2.5} />
        <circle cx={4} cy={-4} r={2.6} fill={INK} />
        {!chick && <path d="M -4,-14 q 0,-10 6,-6 q 2,-8 6,-2" fill="#d9503f" stroke={INK} strokeWidth={2.5} />}
      </g>
      <path d="M -6,-6 V 6 M 8,-6 V 6" stroke="#e3a83b" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};

export const Crow: React.FC<{ x: number; y: number; f: number; ph?: number; dir?: 1 | -1 }> = ({ x, y, f, ph = 0, dir = 1 }) => {
  const hop = Math.pow(Math.max(0, Math.sin(f / 40 + ph)), 6) * 8;
  const tilt = Math.sin(f / 18 + ph) * 8;
  return (
    <g transform={`translate(${x},${y - hop}) scale(${dir},1)`}>
      <ellipse cx={0} cy={-22} rx={30} ry={18} fill="#2a2630" stroke={INK} strokeWidth={3} />
      <path d="M -26,-24 L -52,-14 L -26,-14 Z" fill="#2a2630" stroke={INK} strokeWidth={3} />
      <g transform={`translate(24,-38) rotate(${tilt})`}>
        <circle r={12} fill="#2a2630" stroke={INK} strokeWidth={3} />
        <path d="M 10,-2 L 26,3 L 10,6 Z" fill="#6b6570" stroke={INK} strokeWidth={2.5} />
        <circle cx={4} cy={-3} r={2.4} fill="#fff" />
      </g>
      <path d="M -4,-6 V 4 M 8,-6 V 4" stroke={INK} strokeWidth={3} />
    </g>
  );
};

export const Cat: React.FC<{ x: number; y: number; f: number; dir?: 1 | -1; color?: string }> = ({ x, y, f, dir = 1, color = "#d98a45" }) => {
  const tail = Math.sin(f / 14) * 10;
  const breathe = Math.sin(f / 18) * 1.5;
  return (
    <g transform={`translate(${x},${y}) scale(${dir},1)`}>
      <path d={`M -40,-14 Q -78,-22 ${-72 + tail},-60`} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d={`M -40,-14 Q -78,-22 ${-72 + tail},-60`} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" />
      <ellipse cx={0} cy={-26 + breathe} rx={44} ry={26 - breathe} fill={color} stroke={INK} strokeWidth={4} />
      <g transform="translate(36,-40)">
        <path d="M -16,-10 L -14,-30 L -2,-18 Z M 16,-10 L 14,-30 L 2,-18 Z" fill={color} stroke={INK} strokeWidth={3} />
        <circle r={19} fill={color} stroke={INK} strokeWidth={4} />
        <path d="M 4,-4 q 4,-4 8,0 M -12,-4 q 4,-4 8,0" stroke={INK} strokeWidth={2.5} fill="none" />
        <path d="M -3,6 l 3,3 l 3,-3" stroke={INK} strokeWidth={2.2} fill="none" />
      </g>
    </g>
  );
};

export const Goat: React.FC<{ x: number; y: number; f: number; dir?: 1 | -1 }> = ({ x, y, f, dir = 1 }) => {
  const chew = Math.sin(f / 4) * 2;
  const head = Math.sin(f / 60) * 6;
  return (
    <g transform={`translate(${x},${y}) scale(${dir},1)`}>
      <rect x={-34} y={-46} width={9} height={46} fill="#f2ece0" stroke={INK} strokeWidth={3.5} />
      <rect x={20} y={-46} width={9} height={46} fill="#f2ece0" stroke={INK} strokeWidth={3.5} />
      <ellipse cx={0} cy={-64} rx={52} ry={30} fill="#f6f0e4" stroke={INK} strokeWidth={4.5} />
      <g transform={`translate(52,${-84 + head}) rotate(${head})`}>
        <path d="M -6,-12 q -8,-26 -22,-30" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
        <ellipse rx={20} ry={17} fill="#f6f0e4" stroke={INK} strokeWidth={4} />
        <ellipse cx={14} cy={8 + chew} rx={10} ry={9} fill="#e8dcc8" stroke={INK} strokeWidth={3.5} />
        <circle cx={4} cy={-4} r={2.6} fill={INK} />
        <path d="M 8,18 q 2,14 -2,16" stroke={INK} strokeWidth={3} fill="none" />
        <path d="M -10,-2 q -18,6 -24,18 q 16,-2 24,-10 Z" fill="#e8dcc8" stroke={INK} strokeWidth={3} />
      </g>
      <path d="M -50,-70 q -12,-6 -10,-18" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
    </g>
  );
};

// ───────────── vehicles ─────────────
const Wheel: React.FC<{ cx: number; cy: number; r: number; rot: number; spokes?: number }> = ({ cx, cy, r, rot, spokes = 10 }) => (
  <g transform={`translate(${cx},${cy}) rotate(${rot})`}>
    <circle r={r} fill="none" stroke={INK} strokeWidth={9} />
    <circle r={r - 3} fill="none" stroke="#7a7480" strokeWidth={3} />
    {Array.from({ length: spokes }).map((_, i) => (
      <line key={i} x1={0} y1={0} x2={Math.cos((i / spokes) * Math.PI * 2) * (r - 4)} y2={Math.sin((i / spokes) * Math.PI * 2) * (r - 4)} stroke="#9a94a0" strokeWidth={1.6} />
    ))}
    <circle r={6} fill="#e3a83b" stroke={INK} strokeWidth={3} />
  </g>
);

/** colourful Dhaka rickshaw, side view. dir = 1 → faces right */
export const Rickshaw: React.FC<{ x: number; y: number; f: number; dir?: 1 | -1; moving?: boolean; hood?: string; puller?: boolean }> = ({ x, y, f, dir = 1, moving = true, hood = "#d9503f", puller = true }) => {
  const rot = moving ? f * 9 * dir : 0;
  const bob = moving ? Math.sin(f / 3) * 1.5 : 0;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${dir},1)`}>
      <Wheel cx={-70} cy={-46} r={46} rot={rot} />
      <Wheel cx={92} cy={-34} r={34} rot={rot * 1.3} spokes={8} />
      <path d="M -110,-96 L -20,-96 L -20,-150 L -110,-150 Z" fill="#3b8f8a" stroke={INK} strokeWidth={4.5} />
      <path d="M -104,-104 L -26,-104 L -26,-142 L -104,-142 Z" fill="#e3a83b" stroke={INK} strokeWidth={3} />
      <circle cx={-65} cy={-123} r={13} fill="#d9503f" stroke={INK} strokeWidth={3} />
      <path d="M -65,-136 q 10,12 0,26 q -10,-14 0,-26" fill="#fff3df" opacity={0.85} />
      <path d="M -112,-150 Q -112,-232 -48,-232 Q 14,-232 20,-150 Z" fill={hood} stroke={INK} strokeWidth={4.5} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M ${-100 + i * 26},-152 Q ${-96 + i * 24},-210 ${-62 + i * 18},-228`} fill="none" stroke={i % 2 ? "#fff3df" : "#e3a83b"} strokeWidth={4} />
      ))}
      <path d="M -108,-96 L 40,-96 L 60,-70 L -108,-70 Z" fill="#c9573b" stroke={INK} strokeWidth={4} />
      <path d="M 40,-96 L 76,-120 L 86,-96 Z" fill="#7a4d2e" stroke={INK} strokeWidth={4} />
      <rect x={22} y={-118} width={36} height={14} rx={5} fill="#7a4d2e" stroke={INK} strokeWidth={4} />
      <path d="M 92,-34 L 78,-150 L 112,-170" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d="M -70,-46 L -60,-72 L 40,-72 L 92,-34" fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {puller && (
        <g transform={`translate(52,${-120})`}>
          <path d="M -10,0 L -4,-60 L 16,-60 L 24,0 Z" fill="#c9c2b0" stroke={INK} strokeWidth={3.5} />
          <circle cx={6} cy={-82} r={22} fill="#b07a4d" stroke={INK} strokeWidth={4} />
          <path d="M -14,-90 Q 6,-112 28,-90 Q 6,-98 -14,-90 Z" fill="#d9503f" stroke={INK} strokeWidth={3} />
          <path d="M 20,-56 L 62,-44" stroke="#b07a4d" strokeWidth={9} strokeLinecap="round" />
          <path d="M 0,-4 L 22,40" stroke="#3b5b8c" strokeWidth={13} strokeLinecap="round" />
          <path d="M 0,-4 L -10,40" stroke="#3b5b8c" strokeWidth={13} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

/** green CNG auto-rickshaw */
export const CNG: React.FC<{ x: number; y: number; f: number; dir?: 1 | -1 }> = ({ x, y, f, dir = 1 }) => {
  const bob = Math.sin(f / 2.2) * 1.4;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${dir},1)`}>
      <path d="M -120,-40 L -120,-150 Q -120,-190 -80,-190 L 20,-190 Q 60,-190 74,-150 L 110,-96 L 120,-60 L 120,-40 Z" fill="#3b9a5a" stroke={INK} strokeWidth={5} />
      <path d="M -108,-150 Q -108,-176 -80,-176 L 16,-176 Q 44,-176 56,-150 Z" fill="#d6ecf5" stroke={INK} strokeWidth={4} />
      <rect x={-116} y={-122} width={150} height={44} fill="#2f7f4a" stroke={INK} strokeWidth={4} />
      <text x={-40} y={-92} fontSize={30} fontWeight={700} textAnchor="middle" fill="#fff3df">CNG</text>
      <rect x={96} y={-92} width={20} height={14} rx={4} fill="#ffe08a" stroke={INK} strokeWidth={3} />
      <Wheel cx={-70} cy={-30} r={30} rot={f * 11 * dir} spokes={6} />
      <Wheel cx={78} cy={-30} r={30} rot={f * 11 * dir} spokes={6} />
    </g>
  );
};

// ───────────── signs & small things ─────────────
export const Sign: React.FC<{ x: number; y: number; w: number; h: number; text: string; bg?: string; fg?: string; size?: number; rot?: number }> = ({ x, y, w, h, text, bg = "#e3a83b", fg = "#2b1d33", size = 40, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={bg} stroke={INK} strokeWidth={5} />
    <rect x={-w / 2 + 8} y={-h / 2 + 8} width={w - 16} height={h - 16} rx={4} fill="none" stroke={fg} strokeOpacity={0.5} strokeWidth={2.5} />
    <text x={0} y={size * 0.34} fontSize={size} fontWeight={700} textAnchor="middle" fill={fg}>
      {text}
    </text>
  </g>
);

export const Steam: React.FC<{ x: number; y: number; f: number; n?: number; color?: string }> = ({ x, y, f, n = 3, color = "#ffffff" }) => (
  <g fill={color}>
    {Array.from({ length: n }).map((_, i) => {
      const t = ((f + i * 13) % 40) / 40;
      return <circle key={i} cx={x + Math.sin(t * 6 + i) * 8} cy={y - t * 60} r={5 + t * 12} opacity={(1 - t) * 0.5} />;
    })}
  </g>
);

export const TinRoof: React.FC<{ x: number; y: number; w: number; h?: number; color?: string; slope?: number }> = ({ x, y, w, h = 90, color = "#a8a29a", slope = 30 }) => (
  <g>
    <path d={`M ${x},${y} L ${x + w},${y} L ${x + w + slope},${y + h} L ${x - slope},${y + h} Z`} fill={color} stroke={INK} strokeWidth={5} />
    <g stroke={INK} strokeOpacity={0.28} strokeWidth={3}>
      {Array.from({ length: Math.floor(w / 28) }).map((_, i) => (
        <line key={i} x1={x + 14 + i * 28} y1={y + 4} x2={x + 14 + i * 28 - slope * 0.5 + (i * 28 - w / 2) * 0.0} y2={y + h - 3} />
      ))}
    </g>
    <path d={`M ${x - slope},${y + h} L ${x + w + slope},${y + h}`} stroke={INK} strokeWidth={6} />
  </g>
);

export const Rain: React.FC<{ f: number; x: number; y: number; w: number; h: number; n: number; speed: number; opacity?: number; seed?: string }> = ({ f, x, y, w, h, n, speed, opacity = 0.6, seed = "r" }) => (
  <g opacity={opacity} stroke="#cfe0ff" strokeWidth={2.5} strokeLinecap="round">
    {Array.from({ length: n }).map((_, i) => {
      const rx = x + frand(seed + "x", i) * w;
      const off = frand(seed + "y", i) * h;
      const sp = speed * (0.8 + frand(seed + "s", i) * 0.5);
      const ry = y + ((f * sp + off) % (h + 40)) - 20;
      return <line key={i} x1={rx} y1={ry} x2={rx - 6} y2={ry + 22} />;
    })}
  </g>
);

export const Basket: React.FC<{ x: number; y: number; w?: number; items?: "tomato" | "potato" | "chili" | "eggplant" | "greens" | "pumpkin" | "lemon"; }> = ({ x, y, w = 130, items = "tomato" }) => {
  const col = { tomato: "#d9503f", potato: "#b99564", chili: "#3f9a4a", eggplant: "#6a3b8a", greens: "#3f8a46", pumpkin: "#e08a2e", lemon: "#cfd94a" }[items];
  const n = Math.floor(w / 26);
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => (
        <circle key={i} cx={x - w / 2 + 18 + i * ((w - 36) / Math.max(1, n - 1))} cy={y - 40 - (i % 2) * 10} r={items === "chili" ? 9 : 17} fill={col} stroke={INK} strokeWidth={3} />
      ))}
      {Array.from({ length: n - 1 }).map((_, i) => (
        <circle key={"b" + i} cx={x - w / 2 + 32 + i * ((w - 36) / Math.max(1, n - 1))} cy={y - 56} r={items === "chili" ? 9 : 16} fill={col} stroke={INK} strokeWidth={3} />
      ))}
      <path d={`M ${x - w / 2},${y - 36} L ${x + w / 2},${y - 36} L ${x + w / 2 - 12},${y} L ${x - w / 2 + 12},${y} Z`} fill="#c9a064" stroke={INK} strokeWidth={4} />
      <g stroke={INK} strokeOpacity={0.3} strokeWidth={2.5}>
        <path d={`M ${x - w / 2 + 4},${y - 22} H ${x + w / 2 - 4} M ${x - w / 2 + 8},${y - 10} H ${x + w / 2 - 8}`} />
      </g>
    </g>
  );
};

export const Hilsa: React.FC<{ x: number; y: number; rot?: number; s?: number }> = ({ x, y, rot = 0, s = 1 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -46,0 Q -10,-24 40,-4 Q -10,22 -46,0 Z" fill="#cfd8de" stroke={INK} strokeWidth={3.5} />
    <path d="M 40,-4 L 62,-18 L 58,0 L 62,16 Z" fill="#aab6bf" stroke={INK} strokeWidth={3} />
    <path d="M -34,-4 Q -10,-14 28,-4" fill="none" stroke="#f3f7fa" strokeWidth={4} opacity={0.7} />
    <circle cx={-30} cy={-3} r={3.2} fill={INK} />
    <path d="M -40,6 q 6,4 10,-2" stroke="#c9573b" strokeWidth={3} fill="none" />
  </g>
);
