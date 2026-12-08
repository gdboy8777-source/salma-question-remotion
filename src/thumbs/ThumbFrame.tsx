import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { loadFont } from "@remotion/google-fonts/AnekBangla";
import { compile } from "../engine/compile";
import type { Timeline } from "../engine/timeline";
import { EpisodeFrame } from "../engine/Episode";
import { SEED, buildPlan } from "../story/plan";

const { fontFamily: HEAD } = loadFont("normal", { weights: ["800"], subsets: ["bengali", "latin"] });

export interface Cam {
  cx: number;
  cy: number;
  z: number;
}

export interface ThumbProps {
  chapter: string; // chapter key, e.g. "c09-reversal"
  frame: number; // chapter-local frame
  cam: Cam;
  /** headline lines (big, cream) */
  lines?: string[];
  /** small badge (red pill, top-left) */
  badge?: string;
  /** small second row under the headline (smaller, golden) */
  sub?: string;
  /** optional mood grade overlay colour */
  mood?: string;
  /** headline font size (default 176) */
  size?: number;
  /** bare frame for exploration (no text) */
  bare?: boolean;
}

const cache = new Map<string, Timeline>();
function timelineFor(key: string): Timeline {
  let tl = cache.get(key);
  if (!tl) {
    const c = buildPlan().chapters.find((x) => x.story.key === key);
    if (!c) throw new Error("unknown chapter " + key);
    tl = compile(c.story.key, SEED, { audio: { cues: c.cues, durationFrames: c.dur } });
    if (tl.duration !== c.dur) tl = { ...tl, duration: c.dur };
    cache.set(key, tl);
  }
  return tl;
}

const INK = "#2a1d3a";
const CREAM = "#fff6e2";
const GOLD = "#ffc83d";

const Outlined: React.FC<{ text: string; size: number; color: string; stroke: number; shadow?: number }> = ({ text, size, color, stroke, shadow = 10 }) => (
  <div
    style={{
      position: "relative",
      fontFamily: HEAD,
      fontWeight: 800,
      fontSize: size,
      lineHeight: 1.18,
      whiteSpace: "nowrap",
    }}
  >
    {/* hard drop shadow */}
    <span style={{ position: "absolute", left: shadow, top: shadow, color: INK, WebkitTextStroke: `${stroke}px ${INK}`, strokeLinejoin: "round" }}>{text}</span>
    <span style={{ position: "absolute", left: 0, top: 0, color: INK, WebkitTextStroke: `${stroke}px ${INK}`, strokeLinejoin: "round" }}>{text}</span>
    <span style={{ position: "relative", color }}>{text}</span>
  </div>
);

export const ThumbFrame: React.FC<ThumbProps> = ({ chapter, frame, cam, lines = [], badge, sub, mood, bare, size = 176 }) => {
  const tl = useMemo(() => timelineFor(chapter), [chapter]);
  return (
    <AbsoluteFill style={{ background: "#120d1c", overflow: "hidden" }}>
      <EpisodeFrame tl={tl} f={frame} handheld={0} bubbles={false} boil grain debug={false} fadeIn={1} fadeOut={1} camOverride={cam} hideNarr />
      {!bare && (
        <>
          {mood && <AbsoluteFill style={{ background: mood, mixBlendMode: "multiply" }} />}
          {/* vignette + bottom shade so the headline always reads */}
          <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(24,12,34,0.55) 100%)" }} />
          <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(26,14,36,0.78) 0%, rgba(26,14,36,0.45) 22%, rgba(26,14,36,0) 48%)" }} />
          {badge && (
            <div
              style={{
                position: "absolute",
                left: 78,
                top: 70,
                padding: "6px 52px 14px",
                borderRadius: 999,
                background: "#d9503f",
                border: `10px solid ${INK}`,
                boxShadow: `0 8px 0 ${INK}`,
                color: CREAM,
                fontFamily: HEAD,
                fontWeight: 800,
                fontSize: 62,
                lineHeight: 1.3,
              }}
            >
              {badge}
            </div>
          )}
          <div style={{ position: "absolute", left: 66, bottom: 56, display: "flex", flexDirection: "column", gap: 0 }}>
            {sub && <Outlined text={sub} size={84} color={GOLD} stroke={20} shadow={8} />}
            {lines.map((l, i) => (
              <Outlined key={i} text={l} size={size} color={CREAM} stroke={34} shadow={12} />
            ))}
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
