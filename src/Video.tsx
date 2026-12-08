import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { compile } from "./engine/compile";
import type { Timeline } from "./engine/timeline";
import { EpisodeFrame } from "./engine/Episode";
import { ChapterPlan, PRE, SEED, buildPlan } from "./story/plan";

/** narration is the master clock – every chapter's timeline is compiled against the real audio cues */
const cache = new Map<string, Timeline>();
function timelineFor(c: ChapterPlan): Timeline {
  let tl = cache.get(c.story.key);
  if (!tl) {
    tl = compile(c.story.key, SEED, { audio: { cues: c.cues, durationFrames: c.dur } });
    // never let the acting run past the chapter's slice of the narration
    if (tl.duration !== c.dur) tl = { ...tl, duration: c.dur };
    cache.set(c.story.key, tl);
  }
  return tl;
}

const Chapter: React.FC<{ c: ChapterPlan }> = ({ c }) => {
  const f = useCurrentFrame();
  const tl = useMemo(() => timelineFor(c), [c]);
  return <EpisodeFrame tl={tl} f={f} handheld={0.55} bubbles boil grain debug={false} fadeIn={c.fadeIn} fadeOut={c.fadeOut} />;
};

export const Video: React.FC = () => {
  const plan = useMemo(() => buildPlan(), []);
  return (
    <AbsoluteFill style={{ background: "#120d1c" }}>
      {plan.chapters.map((c) => (
        <Sequence key={c.story.key} from={c.start} durationInFrames={c.dur} name={`${String(c.index + 1).padStart(2, "0")} ${c.story.title}`}>
          <Chapter c={c} />
        </Sequence>
      ))}
      {/* narration: full volume. Sound-effects: a pre-mixed, very quiet bed (≈ 10× below the voice) */}
      <Sequence from={PRE} name="narration">
        <Audio src={staticFile("narration.wav")} volume={1} />
      </Sequence>
      <Audio src={staticFile("sfx.wav")} volume={1} />
    </AbsoluteFill>
  );
};
