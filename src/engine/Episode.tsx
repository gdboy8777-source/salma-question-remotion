import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, useCurrentFrame } from "remotion";
import { noise2D } from "@remotion/noise";
import type { Pt } from "./types";
import type { Timeline } from "./timeline";
import { bubbleWindow, frameOf, FrameData } from "./perform";
import { cameraAt } from "./camera";
import { CharacterView, PropArt } from "./CharacterView";
import { depthScale } from "./skeleton";
import { FONT } from "./fonts";
import { BUBBLE_FONT_PX, NAME_PX, PlacedBubble, layoutBubbles, textInset } from "./bubbles";
import { FPS, H, W } from "./consts";

/** interpolate() that never throws: a too-short window gets its input range repaired (strictly increasing). */
const si = (f: number, input: number[], output: number[], opts?: Parameters<typeof interpolate>[3]) => {
  const inp = input.slice();
  for (let i = 1; i < inp.length; i++) if (!(inp[i] > inp[i - 1])) inp[i] = inp[i - 1] + 0.01;
  return interpolate(f, inp, output, opts);
};

export { FPS, H, W };

export type EpisodeProps = {
  tl: Timeline;
  handheld: number;
  bubbles: boolean;
  boil: boolean;
  grain: boolean;
  debug: boolean;
  fadeIn?: number;
  fadeOut?: number;
  /** still-frame / thumbnail use: fixed camera instead of the automatic director */
  camOverride?: { cx: number; cy: number; z: number };
  hideNarr?: boolean;
};

function handheldAt(tl: Timeline, f: number, i: number) {
  const t = f / 30;
  const dx = (noise2D("hx", t * 0.55, 0) * 11 + noise2D("hx2", t * 1.9, 5) * 4.5) * i;
  const dy = (noise2D("hy", t * 0.6, 1) * 9 + noise2D("hy2", t * 2.3, 7) * 3.5) * i;
  const rot = (noise2D("hr", t * 0.45, 2) * 0.55 + noise2D("hr2", t * 1.7, 9) * 0.18) * i;
  const zoom = 1 + (noise2D("hz", t * 0.35, 3) * 0.006 + Math.sin(t * 1.3) * 0.0025) * i;
  let kx = 0;
  let ky = 0;
  let kr = 0;
  for (const e of tl.events) {
    if (e.name !== "thunder" && e.name !== "door-open" && e.name !== "blackout") continue;
    const hit = f - e.f;
    if (hit >= 0 && hit < 26) {
      const d = Math.exp(-hit / 6) * Math.sin(hit * 1.7) * i;
      kx += d * 14;
      ky += d * 9;
      kr += d * 0.7;
    }
  }
  return { dx: dx + kx, dy: dy + ky, rot: rot + kr, zoom };
}

const BubbleSvg: React.FC<{ b: PlacedBubble; tl: Timeline; f: number }> = ({ b, tl, f }) => {
  const line = tl.lines[b.lineId];
  const { appear, vanish } = bubbleWindow(tl, line);
  const color = tl.cast.find((c) => c.id === b.who)!.spec.color;
  const pop = spring({ frame: f - appear, fps: FPS, config: { damping: 11, stiffness: 190, mass: 0.6 } });
  const out = si(f, [line.end + 2, vanish], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.quad) });
  const scale = (0.45 + pop * 0.55) * (0.92 + out * 0.08);
  const words = b.lines.join(" ").split(" ");
  const prog = si(f, [line.start, line.start + (line.end - line.start) * 0.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shown = Math.ceil(prog * words.length);
  let wi = 0;
  const { tail } = b;
  const tailPath =
    tail.side === "bottom"
      ? `M ${tail.bx - 26},${b.y + b.h - 2} L ${tail.tx},${tail.ty} L ${tail.bx + 26},${b.y + b.h - 2} Z`
      : tail.side === "right"
        ? `M ${b.x + b.w - 2},${tail.by - 22} L ${tail.tx},${tail.ty} L ${b.x + b.w - 2},${tail.by + 22} Z`
        : `M ${b.x + 2},${tail.by - 22} L ${tail.tx},${tail.ty} L ${b.x + 2},${tail.by + 22} Z`;
  return (
    <g opacity={out} transform={`translate(${tail.tx} ${tail.ty}) scale(${scale}) translate(${-tail.tx} ${-tail.ty})`}>
      <rect x={b.x + 6} y={b.y + 7} width={b.w} height={b.h} rx={30} fill="rgba(43,29,51,0.9)" />
      <path d={tailPath} fill="#fffaf0" stroke="#2b1d33" strokeWidth={5} strokeLinejoin="round" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={30} fill="#fffaf0" stroke="#2b1d33" strokeWidth={5} />
      {tail.side === "bottom" && <rect x={tail.bx - 22} y={b.y + b.h - 6} width={44} height={9} fill="#fffaf0" />}
      <text x={b.x + textInset.x} y={b.y + textInset.y - 8} fontFamily={FONT} fontWeight={700} fontSize={NAME_PX} fill={color}>
        {tl.names[b.who]}
      </text>
      {b.lines.map((ln, li) => {
        const ws = ln.split(" ");
        return (
          <text key={li} x={b.x + textInset.x} y={b.y + textInset.y + (li + 1) * textInset.lineH - 14} fontFamily={FONT} fontWeight={600} fontSize={BUBBLE_FONT_PX} fill="#2b1d33" xmlSpace="preserve">
            {ws.map((w, k) => {
              const vis = wi++ < shown;
              return (
                <tspan key={k} opacity={vis ? 1 : 0}>
                  {w}
                  {k < ws.length - 1 ? " " : ""}
                </tspan>
              );
            })}
          </text>
        );
      })}
    </g>
  );
};

/** one rendered frame – a pure function of (timeline, frame), so renderer, QA and still-frame inspection all agree */
export const EpisodeFrame: React.FC<EpisodeProps & { f: number }> = ({ tl, f, handheld, bubbles, boil, grain, debug, fadeIn = 10, fadeOut = 16, camOverride, hideNarr }) => {
  const scene = tl.scene;
  const fd: FrameData = frameOf(tl, f);
  const cam = camOverride ?? cameraAt(tl, f);
  const hd = handheldAt(tl, f, handheld);
  const z = cam.z * hd.zoom;

  const layerTransform = (depth: number) => {
    const zd = 1 + (z - 1) * depth;
    const cxd = W / 2 + (cam.cx - W / 2) * depth;
    const cyd = H / 2 + (cam.cy - H / 2) * depth;
    return `translate(${W / 2 + hd.dx}px, ${H / 2 + hd.dy}px) rotate(${hd.rot}deg) scale(${zd}) translate(${-cxd}px, ${-cyd}px)`;
  };
  const project = (pt: Pt): Pt => {
    const r = (hd.rot * Math.PI) / 180;
    const x = (pt.x - cam.cx) * z;
    const y = (pt.y - cam.cy) * z;
    return { x: W / 2 + hd.dx + x * Math.cos(r) - y * Math.sin(r), y: H / 2 + hd.dy + x * Math.sin(r) + y * Math.cos(r) };
  };

  const boilId = `boil-${Math.floor(f / 3) % 3}`;
  const fade = si(f, [0, Math.max(1, fadeIn)], [0, 1], { extrapolateRight: "clamp" }) * si(f, [tl.duration - fadeOut, tl.duration - 1], [1, 0], { extrapolateLeft: "clamp" });

  // props resting on tables / the floor, sorted into the depth list (a cup on a counter stays in front of the counter)
  const surfaceItems = fd.props.map((p) => {
    const inRect = scene.blocked.find((r) => p.at.x >= r.x && p.at.x <= r.x + r.w && p.at.y >= r.y - 30 && p.at.y <= r.y + r.h);
    const sy = inRect ? inRect.y + inRect.h + 0.5 : p.at.y + 0.5;
    const sc = depthScale(scene, p.at.y);
    const pos = p.from && p.fall < 1 ? { x: p.from.x + (p.at.x - p.from.x) * p.fall, y: p.from.y + (p.at.y - p.from.y) * p.fall * p.fall } : p.at;
    return {
      key: "prop-" + p.pid,
      y: sy,
      node: (
        <g transform={`translate(${pos.x},${pos.y}) scale(${sc})`}>
          <PropArt kind={p.kind} f={f} floorDy={20} />
        </g>
      ),
    };
  });

  const items: { key: string; y: number; node: React.ReactNode }[] = [
    ...scene.layers(fd.ctx).map((l) => ({ key: l.key, y: l.y, node: l.node })),
    ...surfaceItems,
    ...fd.actors
      .filter((a) => a.visible)
      .map((a) => ({
        key: "actor-" + a.id,
        y: a.y,
        node: (
          <g filter={boil ? `url(#${boilId})` : undefined}>
            <CharacterView a={a} f={f} />
          </g>
        ),
      })),
  ].sort((p, q) => p.y - q.y);

  const Back = scene.Back;
  const Front = scene.Front;
  const Overlay = scene.Overlay;
  const svgBase: React.CSSProperties = { position: "absolute", left: 0, top: 0, overflow: "visible" };
  const layout = bubbles ? layoutBubbles(tl, fd, project, z, 30) : null;

  return (
    <AbsoluteFill style={{ background: "#120d1c", overflow: "hidden", fontFamily: FONT }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          {[0, 1, 2].map((s) => (
            <filter key={s} id={`boil-${s}`} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.018 0.022" numOctaves={2} seed={s * 7 + 3} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={3.6} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
          <filter id="grain-f" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={Math.floor(f / 2) % 9} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
      </svg>

      <AbsoluteFill style={{ opacity: fade }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: layerTransform(1) }}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={svgBase}>
            <Back ctx={fd.ctx} />
            {items.map((it) => (
              <g key={it.key}>{it.node}</g>
            ))}
            {Overlay && <Overlay ctx={fd.ctx} />}
            {debug && (
              <g>
                {scene.spots.map((s) => (
                  <g key={s.id}>
                    <circle cx={s.x} cy={s.y} r={10} fill={s.kind === "sit" ? "#e3a83b" : "#2f7f7a"} stroke="#fff" strokeWidth={3} />
                    <text x={s.x + 14} y={s.y + 6} fontSize={22} fill="#fff" stroke="#000" strokeWidth={0.8}>
                      {s.id}
                    </text>
                  </g>
                ))}
                {scene.blocked.map((r, i) => (
                  <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill="rgba(217,80,63,0.15)" stroke="#d9503f" strokeWidth={3} strokeDasharray="10 8" />
                ))}
                {(scene.movers ?? []).map((m) => {
                  const p = m.at(f);
                  return <rect key={m.id} x={p.x - m.w / 2} y={p.y - m.d / 2} width={m.w} height={m.d} fill="rgba(227,168,59,0.25)" stroke="#e3a83b" strokeWidth={3} />;
                })}
                {fd.actors
                  .filter((a) => a.visible)
                  .map((a) => (
                    <g key={a.id}>
                      <ellipse cx={a.x} cy={a.y} rx={44 * a.s * a.d.w} ry={16 * a.s} fill="rgba(47,127,122,0.4)" stroke="#2f7f7a" strokeWidth={3} />
                      {(["L", "R"] as const).map((S) => (
                        <circle key={S} cx={a.feet[S].wx} cy={a.feet[S].wy} r={6} fill={a.feet[S].planted ? "#4f8a4a" : "#d9503f"} stroke="#fff" strokeWidth={2} />
                      ))}
                    </g>
                  ))}
              </g>
            )}
          </svg>
        </div>

        {Front && (
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: layerTransform(1.45), pointerEvents: "none" }}>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={svgBase}>
              <Front ctx={fd.ctx} />
            </svg>
          </div>
        )}

        <AbsoluteFill style={{ background: `radial-gradient(ellipse at 45% 45%, ${scene.grade.warm} 0%, rgba(0,0,0,0) 55%, rgba(43,24,52,${scene.grade.dark}) 100%)`, mixBlendMode: "multiply" }} />
        {tl.story.grade?.tint && <AbsoluteFill style={{ background: tl.story.grade.tint, mixBlendMode: "multiply" }} />}
        {grain && (
          <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.08, mixBlendMode: "multiply" }}>
            <rect width={W} height={H} filter="url(#grain-f)" />
          </svg>
        )}

        {layout && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
            {layout.placed.map((b) => (
              <BubbleSvg key={b.lineId} b={b} tl={tl} f={f} />
            ))}
          </svg>
        )}

        {fd.narr && !hideNarr && (
          <div
            style={{
              position: "absolute",
              left: 120,
              right: 120,
              bottom: 46,
              display: "flex",
              justifyContent: "center",
              opacity: si(f, (() => { const a = fd.narr.f0, b = fd.narr.f1, m = Math.min(10, Math.max(1, Math.floor((b - a) / 2))); return [a, a + m, b - m, b]; })(), [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              transform: `translateY(${si(f, [fd.narr.f0, fd.narr.f0 + 12], [18, 0], { extrapolateRight: "clamp" })}px)`,
            }}
          >
            <div style={{ background: "rgba(24,16,30,0.82)", color: "#fff3df", border: "3px solid #e3a83b", borderRadius: 18, padding: "12px 30px", fontSize: 36, fontWeight: 600, lineHeight: 1.45, textAlign: "center", maxWidth: 1500 }}>
              <span style={{ color: "#e3a83b", fontWeight: 700, marginRight: 14, fontSize: 26 }}>ধারাভাষ্য</span>
              {fd.narr.text}
            </div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const EpisodeView: React.FC<EpisodeProps> = (props) => {
  const f = useCurrentFrame();
  return (
    <>
      <EpisodeFrame {...props} f={f} />
      {props.tl.audio?.src && <Audio src={props.tl.audio.src} />}
    </>
  );
};
