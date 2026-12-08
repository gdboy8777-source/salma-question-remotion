// Synthesised, ultra-quiet sound-effect bed (no third-party samples):
//   room / outdoor ambience per scene · footsteps from the real planned foot-plants · phone buzz, door, thunder, clinks.
// The finished bed is normalised against the narration itself: its RMS is ≈ 8–10× lower (≥ 18 dB) than the voice and its
// peaks are limited well below the voice's – viewers asked for non-disturbing SFX.   Output: public/sfx.wav
import fs from "node:fs";
import { SFX_HINTS } from "../src/story/chapters";
import { PRE, FPS } from "../src/story/plan";
import { buildPlan, compileChapter } from "./node-env";

const SR = 24000;
const { chapters, total } = buildPlan();
const N = Math.ceil((total / FPS + 1) * SR);
const mix = new Float32Array(N);

// ───────── tiny DSP kit ─────────
let seed = 12345;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = (n: number) => Float32Array.from({ length: n }, () => rnd() * 2 - 1);
const lp = (x: Float32Array, fc: number) => {
  const a = 1 - Math.exp((-2 * Math.PI * fc) / SR);
  let y = 0;
  const o = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) o[i] = y += a * (x[i] - y);
  return o;
};
const hp = (x: Float32Array, fc: number) => {
  const l = lp(x, fc);
  return x.map((v, i) => v - l[i]);
};
const band = (x: Float32Array, a: number, b: number) => hp(lp(x, b), a);
const norm = (x: Float32Array, rms = 0.1) => {
  let s = 0;
  for (let i = 0; i < x.length; i += 7) s += x[i] * x[i];
  const r = Math.sqrt(s / Math.ceil(x.length / 7)) || 1;
  return x.map((v) => (v * rms) / r);
};
const addAt = (sig: Float32Array, startSec: number, gain: number) => {
  const s0 = Math.round(startSec * SR);
  for (let i = 0; i < sig.length; i++) {
    const k = s0 + i;
    if (k >= 0 && k < N) mix[k] += sig[i] * gain;
  }
};
const fadeEnds = (x: Float32Array, sec: number) => {
  const f = Math.round(sec * SR);
  for (let i = 0; i < Math.min(f, x.length); i++) {
    x[i] *= i / f;
    x[x.length - 1 - i] *= i / f;
  }
  return x;
};

// ───────── ambience beds ─────────
const lfo = (n: number, period: number, depth: number, phase = 0) => Float32Array.from({ length: n }, (_, i) => 1 - depth + depth * (0.5 + 0.5 * Math.sin((2 * Math.PI * i) / SR / period + phase)));
const windFast = (n: number) => {
  const l = lfo(n, 7.3, 0.6);
  return norm(lp(noise(n), 420).map((v, i) => v * l[i]), 0.08);
};
const rain = (n: number) => {
  const hiss = band(noise(n), 1500, 7500);
  const rumble = lp(noise(n), 220);
  const l = lfo(n, 5.1, 0.25);
  return norm(hiss.map((v, i) => (v * 1 + rumble[i] * 0.9) * l[i]), 0.1);
};
const roomTone = (n: number) => {
  const a = lp(noise(n), 260);
  const hum = Float32Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * 98 * i) / SR) * 0.35);
  return norm(a.map((v, i) => v + hum[i] * 0.25), 0.05);
};
const streetHum = (n: number) => {
  const l = lfo(n, 11, 0.5, 1);
  return norm(lp(noise(n), 300).map((v, i) => v * l[i]), 0.05);
};
const crowd = (n: number, voices = 6, level = 0.1) => {
  const out = new Float32Array(n);
  for (let v = 0; v < voices; v++) {
    const lo = 180 + rnd() * 250;
    const b = band(noise(n), lo, lo * (3 + rnd() * 2));
    const f = 2.2 + rnd() * 2.8;
    const ph = rnd() * 6.28;
    const slow = lfo(n, 3 + rnd() * 5, 0.8, rnd() * 6);
    for (let i = 0; i < n; i++) out[i] += b[i] * Math.pow(Math.abs(Math.sin((2 * Math.PI * f * i) / SR + ph + Math.sin(i / SR / 1.7) * 2)), 1.4) * slow[i];
  }
  return norm(out, level);
};
const water = (n: number) => {
  const l = lfo(n, 3.4, 0.9);
  return norm(lp(noise(n), 700).map((v, i) => v * l[i] * l[i]), 0.06);
};
const crickets = (n: number) => {
  const out = new Float32Array(n);
  for (let k = 0; k < 3; k++) {
    const f0 = 4100 + k * 260;
    const rate = 1.7 + k * 0.45;
    const ph = rnd() * 6;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const gate = Math.sin(2 * Math.PI * rate * t + ph) > 0.25 ? 1 : 0;
      const pulse = Math.sin(2 * Math.PI * 28 * t) > 0 ? 1 : 0.15;
      out[i] += Math.sin(2 * Math.PI * f0 * t) * gate * pulse * 0.2;
    }
  }
  return lp(out, 6000);
};

// ───────── one-shot foley ─────────
const env = (n: number, tau: number) => Float32Array.from({ length: n }, (_, i) => Math.exp(-i / SR / tau));
const step = (soft: number, click: number) => {
  const n = Math.round(0.11 * SR);
  const th = lp(noise(n), 380).map((v, i) => v * env(n, 0.02)[i]);
  const bo = Float32Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * 75 * i) / SR) * Math.exp(-i / SR / 0.03));
  const ck = hp(noise(n), 2200).map((v, i) => v * env(n, 0.004)[i] * click);
  return Float32Array.from({ length: n }, (_, i) => (th[i] * 2.2 + bo[i] * 0.9) * soft + ck[i]);
};
const chirp = (f0: number, f1: number, dur: number) => {
  const n = Math.round(dur * SR);
  return Float32Array.from({ length: n }, (_, i) => {
    const u = i / n;
    const f = f0 + (f1 - f0) * u;
    return Math.sin(2 * Math.PI * f * (i / SR)) * Math.sin(Math.PI * u) ** 2;
  });
};
const bird = () => {
  const notes = 2 + Math.floor(rnd() * 3);
  const base = 2800 + rnd() * 1500;
  const parts: Float32Array[] = [];
  for (let k = 0; k < notes; k++) {
    parts.push(chirp(base + k * 120, base + 600 - k * 150, 0.09 + rnd() * 0.05));
    parts.push(new Float32Array(Math.round(0.05 * SR)));
  }
  const out = new Float32Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};
const cluck = () => {
  const pulses = 2 + Math.floor(rnd() * 2);
  const n = Math.round((0.12 * pulses + 0.05) * SR);
  const out = new Float32Array(n);
  for (let p = 0; p < pulses; p++) {
    const s0 = Math.round(p * 0.12 * SR);
    const f = 380 + rnd() * 120;
    const m = Math.round(0.07 * SR);
    for (let i = 0; i < m && s0 + i < n; i++) {
      const t = i / SR;
      const saw = ((t * f) % 1) * 2 - 1;
      out[s0 + i] += saw * Math.sin((Math.PI * i) / m) ** 2;
    }
  }
  return band(out, 500, 1800);
};
const buzz = () => {
  const one = (d: number) => {
    const n = Math.round(d * SR);
    return Float32Array.from({ length: n }, (_, i) => {
      const t = i / SR;
      const am = 0.55 + 0.45 * Math.sin(2 * Math.PI * 48 * t);
      return (Math.sin(2 * Math.PI * 168 * t) + 0.5 * Math.sin(2 * Math.PI * 336 * t)) * am * Math.sin((Math.PI * i) / n) ** 0.5;
    });
  };
  const out = new Float32Array(Math.round(0.9 * SR));
  out.set(one(0.22), 0);
  out.set(one(0.22), Math.round(0.32 * SR));
  return lp(out, 1400);
};
const ring = () => {
  const out = new Float32Array(Math.round(1.6 * SR));
  [0, 0.18, 0.36, 0.8, 0.98, 1.16].forEach((t0, k) => {
    const f = k % 3 === 2 ? 660 : 880;
    for (let i = 0; i < 0.14 * SR; i++) out[Math.round(t0 * SR) + i] += Math.sin((2 * Math.PI * f * i) / SR) * Math.exp(-i / SR / 0.06);
  });
  return out;
};
const door = () => {
  const n = Math.round(0.95 * SR);
  const creak = Float32Array.from({ length: n }, (_, i) => {
    const t = i / SR;
    const f = 130 - 40 * Math.sin(Math.PI * Math.min(1, t / 0.7)) + 14 * Math.sin(2 * Math.PI * 9 * t);
    const saw = ((t * f) % 1) * 2 - 1;
    return saw * Math.sin(Math.PI * Math.min(1, t / 0.7)) ** 1.5 * (t < 0.7 ? 1 : 0);
  });
  const thud = lp(noise(n), 260).map((v, i) => (i > 0.72 * SR ? v * Math.exp(-(i - 0.72 * SR) / SR / 0.05) * 2.5 : 0));
  const c = band(creak, 260, 1300);
  return Float32Array.from({ length: n }, (_, i) => c[i] * 1.4 + thud[i]);
};
const thunder = () => {
  const n = Math.round(3.2 * SR);
  const a = lp(noise(n), 150);
  const b = lp(noise(n), 55);
  return Float32Array.from({ length: n }, (_, i) => {
    const t = i / SR;
    const e = Math.min(1, t / 0.25) * Math.exp(-t / 1.1) * (0.7 + 0.3 * Math.sin(t * 9));
    return (a[i] * 1.2 + b[i] * 3) * e;
  });
};
const clink = () => {
  const n = Math.round(0.3 * SR);
  return Float32Array.from({ length: n }, (_, i) => (Math.sin((2 * Math.PI * 2800 * i) / SR) + 0.6 * Math.sin((2 * Math.PI * 4130 * i) / SR)) * Math.exp(-i / SR / 0.05));
};

// ───────── lay the bed on the real timeline ─────────
const report: string[] = [];
for (const c of chapters) {
  const tl = compileChapter(c);
  const t0 = (c.start - 12) / FPS;
  const len = Math.round(((c.dur + 24) / FPS) * SR);
  const dur = len / SR;
  const night = (c.story.grade?.dark ?? 0) >= 0.6;
  const sc = c.story.scene;
  const bed = new Float32Array(len);
  const add = (x: Float32Array, g: number) => x.forEach((v, i) => (bed[i] += v * g));
  if (sc === "courtyard") {
    if (night) {
      add(crickets(len), 0.9);
      add(windFast(len), 0.45);
    } else add(windFast(len), 1);
  } else if (sc === "flat") {
    add(roomTone(len), 1);
    add(streetHum(len), 0.6);
  } else if (sc === "rainy-home") add(rain(len), 1);
  else if (sc === "bazaar") add(crowd(len, 8, 0.1), 1);
  else if (sc === "tea-stall") {
    add(crowd(len, 4, 0.06), 0.8);
    add(streetHum(len), 0.7);
  } else if (sc === "lane") {
    add(crowd(len, 3, 0.04), 0.6);
    add(windFast(len), 0.6);
  } else if (sc === "ghat") {
    add(water(len), 1);
    add(windFast(len), 0.5);
  }
  addAt(fadeEnds(bed, 0.45), t0, 1);

  // sparse, quiet life-sounds
  const sparse = (fn: () => Float32Array, count: number, gain: number) => {
    for (let k = 0; k < count; k++) addAt(fn(), t0 + 1.5 + rnd() * Math.max(0.5, dur - 3), gain);
  };
  if (sc === "courtyard" && !night) {
    sparse(bird, Math.round(dur / 7), 0.35);
    sparse(cluck, Math.round(dur / 11), 0.3);
  }
  if (sc === "ghat") sparse(bird, Math.round(dur / 9), 0.3);
  if (sc === "tea-stall") sparse(clink, 2, 0.22);

  // footsteps — exactly where the rig plants a foot
  let steps = 0;
  for (const cm of tl.cast) {
    const foot = cm.spec.footwear;
    const soft = foot === "barefoot" ? 0.8 : foot === "shoes" ? 1.0 : 0.9;
    const click = foot === "shoes" ? 0.5 : foot === "sandal" ? 0.28 : 0.05;
    const kid = cm.spec.age === "child" ? 0.7 : 1;
    for (const m of tl.by[cm.id].moves) {
      if (m.kind !== "walk") continue;
      for (const s of m.steps) {
        if (s.land < 4 || s.land >= c.dur - 2) continue;
        if (s.land < tl.init[cm.id].appear) continue;
        const x = Math.abs(s.to.x - 960);
        const dist = x > 1100 ? 0.25 : 1; // off-screen walking is almost inaudible
        addAt(step(soft, click), (c.start + s.land) / FPS, 0.55 * kid * dist * (0.85 + rnd() * 0.3));
        steps++;
      }
    }
  }
  // hand-offs
  for (const e of tl.exch) if (e.kind === "cup" || e.kind === "money") addAt(clink(), (c.start + e.fT) / FPS, 0.12);
  // thunder / scripted cues
  for (const e of tl.events) if (e.name === "thunder") addAt(thunder(), (c.start + e.f) / FPS + 0.05, 0.9);
  for (const h of SFX_HINTS[c.story.key] ?? []) {
    const f = c.start + (c.cues[h.unit]?.start ?? 20) + h.off;
    const sig = h.kind === "buzz" ? buzz() : h.kind === "ring" ? ring() : h.kind === "door" || h.kind === "knock" ? door() : null;
    if (sig) addAt(sig, f / FPS, h.kind === "ring" ? 0.5 : 0.6);
  }
  report.push(`${c.story.key.padEnd(22)} ${sc.padEnd(11)} steps=${steps}`);
}

// ───────── level against the narration ─────────
function readWav(file: string) {
  const b = fs.readFileSync(file);
  let p = 12;
  while (p + 8 <= b.length && b.toString("ascii", p, p + 4) !== "data") p += 8 + b.readUInt32LE(p + 4) + (b.readUInt32LE(p + 4) % 2);
  const d = b.subarray(p + 8);
  const out = new Float32Array(Math.floor(d.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = d.readInt16LE(i * 2) / 32768;
  return out;
}
const nar = readWav("public/narration.wav");
let nPeak = 0;
let nSum = 0;
let nCnt = 0;
for (let i = 0; i + 480 <= nar.length; i += 480) {
  let s = 0;
  for (let k = 0; k < 480; k++) {
    s += nar[i + k] * nar[i + k];
    nPeak = Math.max(nPeak, Math.abs(nar[i + k]));
  }
  if (Math.sqrt(s / 480) > 0.02) {
    nSum += s / 480;
    nCnt++;
  }
}
const nRms = Math.sqrt(nSum / nCnt);
let aSum = 0;
let aCnt = 0;
for (let i = 0; i + 12000 <= N; i += 12000) {
  let s = 0;
  for (let k = 0; k < 12000; k += 3) s += mix[i + k] * mix[i + k];
  s /= 4000;
  if (s > 1e-12) {
    aSum += s;
    aCnt++;
  }
}
const aRms = Math.sqrt(aSum / Math.max(1, aCnt));
const RATIO = 12; // voice RMS ÷ SFX RMS
const scale = nRms / RATIO / aRms;
const limit = nPeak / 10; // peak ceiling: SFX never louder than 1/10 of the voice's peak
let outPeak = 0;
const pcm = Buffer.alloc(N * 2 + 44);
for (let i = 0; i < N; i++) {
  const y = limit * Math.tanh((mix[i] * scale) / limit);
  outPeak = Math.max(outPeak, Math.abs(y));
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, y)) * 32767), 44 + i * 2);
}
pcm.write("RIFF", 0);
pcm.writeUInt32LE(36 + N * 2, 4);
pcm.write("WAVEfmt ", 8);
pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20);
pcm.writeUInt16LE(1, 22);
pcm.writeUInt32LE(SR, 24);
pcm.writeUInt32LE(SR * 2, 28);
pcm.writeUInt16LE(2, 32);
pcm.writeUInt16LE(16, 34);
pcm.write("data", 36);
pcm.writeUInt32LE(N * 2, 40);
fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("public/sfx.wav", pcm);
const dB = (x: number) => (20 * Math.log10(x)).toFixed(1);
const txt = `SFX LEVEL AUDIT\nnarration  : speech RMS ${nRms.toFixed(4)} (${dB(nRms)} dBFS)  peak ${nPeak.toFixed(3)}\nsfx bed    : active RMS ${(aRms * scale).toFixed(4)} (${dB(aRms * scale)} dBFS)  peak ${outPeak.toFixed(3)}\nRMS ratio  : narration is ${(nRms / (aRms * scale)).toFixed(1)}x louder (${(20 * Math.log10(nRms / (aRms * scale))).toFixed(1)} dB)\npeak ratio : narration peak is ${(nPeak / outPeak).toFixed(1)}x higher than the loudest SFX peak\n\n${report.join("\n")}\n`;
fs.writeFileSync("out/sfx-report.txt", txt);
console.log(txt);
