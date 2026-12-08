import React from "react";
import { Composition } from "remotion";
import { ThumbFrame, ThumbProps } from "./ThumbFrame";
import { THUMBS } from "./defs";

const defaults: ThumbProps = { chapter: "c01-hook", frame: 100, cam: { cx: 960, cy: 560, z: 1 }, bare: true };

export const ThumbRoot: React.FC = () => (
  <>
    <Composition id="ThumbExplore" component={ThumbFrame as React.FC<any>} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={defaults} />
    {THUMBS.map((t) => (
      <Composition key={t.id} id={t.id} component={ThumbFrame as React.FC<any>} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={t.props} />
    ))}
  </>
);
