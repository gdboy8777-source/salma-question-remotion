import React from "react";
import { Composition } from "remotion";
import { Video } from "./Video";
import { buildPlan, FPS } from "./story/plan";
import { H, W } from "./engine/consts";

const { total } = buildPlan();

export const RemotionRoot: React.FC = () => (
  <Composition id="SalmaQuestion" component={Video} durationInFrames={total} fps={FPS} width={W} height={H} />
);
