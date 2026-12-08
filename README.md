# সালমার প্রশ্ন — Remotion 2D animation

A fully code-made (React · SVG · Remotion) 2D animated film for the Bangla narration *"সালমার প্রশ্ন"* (7 min 14 s).

* **Style** – the approved *ছায়া-কাট* cut-out engine (`src/engine`): thick ink outlines, flat warm palette, boiling line, paper grain, rigged characters with real foot-planting, lip-sync visemes, emotions and gestures. Nothing else was substituted.
* **New cast** – `src/story/cast-extra.ts` (Salma, Rafiq in 3 outfits, Tuli, mother-in-law, brother, Salma's mother, the other woman, the village elder).
* **Script → film** – `src/story/chapters.ts` holds the shot-by-shot storyboard (31 scenes). Every narration/dialogue unit is laid on the real recording by `scripts/align.ts` (pause detection + dynamic programming), so lip-sync, bubbles, captions, camera cuts and acting beats all follow the actual audio.
* **SFX** – `scripts/sfx.ts` synthesises ambience, footsteps (on the rig's real foot-plants), phone buzz, door, thunder. The bed is normalised **≈ 12× quieter (RMS) than the narration**, peaks limited to 1/10 of the voice peak (see `out/sfx-report.txt` in the run artifacts).
* **Everything heavy runs on GitHub Actions** (`.github/workflows/render.yml`): install → align → validate → SFX → review stills → sharded render → ffmpeg concat + mux → verification → GitHub Release.

## Run
Actions → *Render "সালমার প্রশ্ন"* → **Run workflow**
* `audit` – alignment report, engine validation, SFX level audit, storyboard, review contact-sheets.
* `full` – the above + the complete 1920×1080 render (published as artifact `final-video` and as Release `v1`).

No credentials live in this repository; the workflow uses only the built-in `GITHUB_TOKEN`.
