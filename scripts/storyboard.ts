// Generates the shot-by-shot storyboard (docs) from the actual script + the real audio timing.
import fs from "node:fs";
import { CHAPTERS } from "../src/story/chapters";
import { buildPlan, unitsOf, FPS } from "../src/story/plan";
import { SCENES } from "../src/engine/scenes";
import { castStory } from "../src/engine/cast";

const { chapters, total } = buildPlan();
const tc = (f: number) => `${Math.floor(f / FPS / 60)}:${String(Math.floor((f / FPS) % 60)).padStart(2, "0")}`;
const out: string[] = [];
out.push(`# স্টোরিবোর্ড — "সালমার প্রশ্ন"\n`);
out.push(`মোট দৈর্ঘ্য **${tc(total)}** · ${chapters.length}টি দৃশ্য · ১৯২০×১০৮০ · ৩০ fps · সময় নেওয়া হয়েছে আসল Narration.wav থেকে।\n`);
out.push(`ক্যামেরা: স্বয়ংক্রিয় পরিচালক — বক্তার ক্লোজ-আপ (১.৩×), দুজনের কথোপকথনে টু-শট, হাঁটার সময় ফলো-শট, শেষে ধীর পুল-ব্যাক। হালকা handheld কাঁপুনি, line-boil ও grain সব দৃশ্যে।\n`);
for (const c of chapters) {
  const sc = SCENES[c.story.scene];
  const cast = castStory(CHAPTERS[c.index], 7).map((m) => `${m.spec.name} (${m.spec.outfit}${m.hidden ? ", পরে প্রবেশ" : ""}${m.props.length ? ", হাতে: " + m.props.join("+") : ""})`);
  const us = unitsOf(c.story.beats);
  out.push(`\n## ${String(c.index + 1).padStart(2, "0")} · ${c.story.title}  \`${tc(c.start)}–${tc(c.start + c.dur)}\``);
  out.push(`- **লোকেশন:** ${sc.name} (${sc.en})${c.story.grade ? " · রঙ-গ্রেড: কাস্টম" : ""}`);
  out.push(`- **শট-ধারণা:** ${c.story.logline || "—"}`);
  out.push(`- **চরিত্র:** ${cast.join("; ")}`);
  out.push(`- **ডায়ালগ / ধারাভাষ্য (টাইমকোড সহ):**`);
  us.forEach((u, i) => {
    const q = c.cues[i];
    out.push(`  - \`${tc(c.start + q.start)}\` ${u.kind === "say" ? `**${u.who}** (ঠোঁট-সিঙ্ক + বাবল):` : "_ধারাভাষ্য_:"} ${u.text}`);
  });
}
fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("out/storyboard.md", out.join("\n") + "\n");
console.log("storyboard written");
