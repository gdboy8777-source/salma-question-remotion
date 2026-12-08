// Production audit: compiles every chapter against the real audio cues and runs the engine's own validator
// (collisions, reach, hand ownership, bubble placement, lip-sync, etc.).  Writes out/check-report.txt.
import fs from "node:fs";
import { buildPlan, compileChapter } from "./node-env";
import { validate } from "../src/engine/validate";

fs.mkdirSync("out", { recursive: true });
const { chapters, total } = buildPlan();
const lines: string[] = [];
let errors = 0;
let criticals = 0;
for (const c of chapters) {
  const t0 = Date.now();
  let tl;
  try {
    tl = compileChapter(c);
  } catch (e) {
    lines.push(`✗ ${c.story.key}: COMPILE CRASH ${(e as Error).stack}`);
    errors++;
    continue;
  }
  const rep = validate(tl, { step: 3 });
  const iss = tl.issues.filter((i) => i.level === "error");
  const warn = tl.issues.filter((i) => i.level === "warn");
  const crit = rep.violations.filter((v) => v.sev === "critical");
  const major = rep.violations.filter((v) => v.sev === "major");
  errors += iss.length;
  criticals += crit.length;
  const sec = (c.dur / 30).toFixed(1);
  lines.push(`${iss.length || crit.length ? "✗" : major.length || warn.length ? "~" : "✓"} ${String(c.index + 1).padStart(2)} ${c.story.key.padEnd(22)} ${sec.padStart(5)}s  scene=${c.story.scene}  compile-errors=${iss.length} warn=${warn.length} critical=${crit.length} major=${major.length}  (${Date.now() - t0}ms)`);
  for (const i of iss) lines.push(`      ERROR  ${i.msg}`);
  for (const i of warn.slice(0, 4)) lines.push(`      warn   ${i.msg}`);
  for (const v of crit.slice(0, 8)) lines.push(`      CRIT   [${v.check}] f${v.frame ?? "-"} ${v.msg}`);
  for (const v of major.slice(0, 5)) lines.push(`      major  [${v.check}] f${v.frame ?? "-"} ${v.msg}`);
  const late = tl.sync.filter((s) => s.drift > 8);
  for (const s of late.slice(0, 4)) lines.push(`      sync   ${s.what} late by ${s.drift}f`);
}
const head = `chapters ${chapters.length} | total ${(total / 30).toFixed(1)}s | compile errors ${errors} | critical ${criticals}\n\n`;
fs.writeFileSync("out/check-report.txt", head + lines.join("\n") + "\n");
console.log(head + lines.join("\n"));
