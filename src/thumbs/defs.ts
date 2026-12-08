import type { ThumbProps } from "./ThumbFrame";

export interface ThumbDef {
  id: string;
  file: string; // output name (without extension)
  title: string; // human title (for the gallery)
  props: ThumbProps;
}

const BADGE = "সত্যি গল্প";

export const THUMBS: ThumbDef[] = [
  {
    id: "Thumb1",
    file: "thumbnail-1-choritrohin",
    title: "ধরা পড়ে আমাকেই বলল চরিত্রহীন!",
    props: { chapter: "c09-reversal", frame: 330, cam: { cx: 1380, cy: 645, z: 2.0 }, badge: BADGE, lines: ["ধরা পড়ে আমাকেই", "বলল চরিত্রহীন!"], size: 162 },
  },
  {
    id: "Thumb2",
    file: "thumbnail-2-ami-janitam-na",
    title: "“আমি জানতাম না” — ওপাশের নারী",
    props: { chapter: "c24-woman-cries", frame: 100, cam: { cx: 805, cy: 640, z: 2.3 }, badge: BADGE, sub: "ওপাশের নারী কাঁদছিল", lines: ["“আমি জানতাম না”"], size: 170 },
  },
  {
    id: "Thumb3",
    file: "thumbnail-3-bhul-naki-oporadh",
    title: "ভুল নাকি অপরাধ?",
    props: { chapter: "c27-meeting-2", frame: 300, cam: { cx: 1050, cy: 690, z: 1.55 }, badge: BADGE, sub: "দুই পরিবারের বৈঠক", lines: ["ভুল নাকি", "অপরাধ?"], size: 176 },
  },
  {
    id: "Thumb4",
    file: "thumbnail-4-puthul-shujog",
    title: "পুতুল এনে বলল, “আরেকবার সুযোগ দে”",
    props: { chapter: "c29-visit", frame: 300, cam: { cx: 960, cy: 560, z: 1.7 }, badge: BADGE, lines: ["পুতুল এনে বলল,", "“আরেকবার সুযোগ দে”"], size: 150 },
  },
  {
    id: "Thumb5",
    file: "thumbnail-5-manush-ki-bolbe",
    title: "“মানুষ কী বলবে?”",
    props: { chapter: "c30-people-will-say", frame: 200, cam: { cx: 560, cy: 650, z: 2.2 }, badge: BADGE, sub: "মা বললেন—", lines: ["“মানুষ কী বলবে?”"], size: 176 },
  },
];
