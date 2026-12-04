# Phase 7 review · voice and easel

**Review first:** [play the delivered voice](audition.html) · [open the full paint box](images/full-palette.webp) · [see a turquoise take in Balanced](images/easel-balanced-1366.webp).

## Painting and classroom controls

The original Chevalet still teaches four objects. In its demonstration, the box on the chalkboard side now holds all **17** entries from `shared/pigments.ts`. The four physical pots and their original hit targets remain on the bench. `Color` still describes the four teaching objects and answers; `Hue` describes the loaded brush and the colour captured by a paint take. Neither selecting a well nor opening its compact bank sends a clear or paint command. The original sheet, brush path, server clock, pause/resume, explicit repaint and private clear are retained. The single live sample cup shares the brush material; extra wells add no WebGL meshes. The illustrated version reveals the same registry ink through the existing SVG clip.

| Classroom review | Evidence |
| --- | --- |
| 1280×720 Low · pink apple | [Projection](images/easel-low-1280.webp) |
| 1366×768 Balanced · turquoise relief, brush and cup | [Projection](images/easel-balanced-1366.webp) |
| 1920×1080 High · dark-blue relief, native fullscreen | [Projection](images/easel-high-1920.webp) |
| 1366×768 Illustré · before / after applying paint | [Empty paper and all wells](images/full-palette.webp) · [Turquoise sheet](images/easel-illustrated-1366.webp) |
| Portrait | [393×852](images/easel-393x852.webp) · [360×640](images/easel-360x640.webp) |
| Landscape | [844×390](images/easel-844x390.webp) · [667×375](images/easel-667x375.webp) · [Different brush, same dry sheet](images/easel-667-shades.webp) |
| Private phone palette | [17 wells and teacher paint/clear actions](images/phone-tools.webp) |
| Lesson during neural playback | [L’alphabet](images/voice-alphabet.webp) · [the recording being played](../../../public/audio/atlas/alphabet-intro.mp3) |

The short-screen base and shade banks keep the paper alongside the rack. Desktop text and the actual compositor hit tests were checked, including the long word *turquoise*. Emulated touch painted the real sheet at 393×852 and 844×390. The 393 px phone controller’s smallest measured well was 115.8 × 44 CSS pixels; no measured well label overran its tile. All four renderers were exercised with the original pad and sheet targets. A fresh Chrome DevTools MCP session also selected and painted *bleu foncé* in live mode: 17 wells, selected ink and rendered ink agreed, no warning/error console messages in that capture.

## Cahier · matched regression scene

[Published release screenshot](images/cahier-before.png) · [Phase 7 screenshot](images/cahier-after.png). Both are the opening *La maison* page, at 1366×768, French locale, reduced motion, fonts loaded, pointer at (0, 0). Independently decoded RGB: **0 of 1,049,088 pixels changed**. The RGB SHA-256 for both is `0b93c1f7edc8aee8e27e7527161aea06aee3263ebc4b52e41059a1a0f2f84ef5`.

No changes to `src/coloring/`, `shared/paper.ts`, `shared/templates.ts`, the shared pigment registry, or the existing colouring-book tests. The eight template pages, fills, brush, eraser, three widths, per-template history, undo/redo, confirmed clear, persistence and pad behaviour are covered by the original Phase 6 suite.

## Reproduce the evidence

- `node --import tsx scripts/review-easel.mjs http://localhost:5198 OUTPUT_DIR` against a running production server captures the easel, Cahier and a lesson while actual speech energy is present. The saved release baseline predates all edits.
- `node scripts/measure-performance.mjs http://localhost:5198 report.json easel` measures real framebuffer submissions on Low/Balanced/High. It warms the scene, selects successive wells and repaints from a paired controller. Keep the browser visible; see [raw windows](performance.json).
- [Voice authoring and credits](VOICE.md) · [listening guide](AUDITION.md) · [329-file before/after inventory](voice-inventory.json) · [decoded measurements](audio-check.json) · [constrained French recognition](pronunciation-check.json).
- [Full file-by-file Git status](git-status.txt). The baseline is `59f21d5933de89d45670776fa45afa1117a4ab96`.

## Voice delivery and listening findings

**329 of 329 replacements**: 314 atlas MP3s (3,711,352 bytes, 368 replay keys) and 15 studio primary/backup MP3s (166,548 bytes across the 12 studio keys and three backup paths). No missing, retained Hortense or failed speech files. The delivered speech totals **3,877,900 bytes**, down from 5,088,149. The existing atlas key/text/path manifest, sound mixer and Foley code are unchanged. Normal classroom playback does not require an external voice service.

All 329 decoded with FFmpeg and Web Audio. The independent FFmpeg pass measured **0.307–5.131 s** decoded duration, **−25.15 to −20.35 LUFS** and **−2.69 dBTP maximum**, with no clipping. The final 10 ms of every file were at or below −46.4 dBFS RMS. Different short syllables retain their dynamics. A post-encode loudness audit matters: a valid filename, sensible IPA string and normal peak do not by themselves establish a good take.

Final Windows fr-FR recognition from the **delivered MP3s**, with 26 letter choices: **24/26** names, **24/26** “Montre la lettre…” prompts, **26/26** minuscule questions. W, X and Y matched in all three sets. The 79-choice vocabulary check matched **77/79**. Review these six disagreements on ordinary classroom speakers:

| Take | Expected | Recognizer returned |
| --- | --- | --- |
| [Letter T](../../../public/audio/atlas/alphabet-mot-19.mp3) / [letter U](../../../public/audio/atlas/alphabet-mot-20.mp3) | T / U | D / P |
| [Find E](../../../public/audio/atlas/alphabet-find-4.mp3) / [find P](../../../public/audio/atlas/alphabet-find-15.mp3) | E / P | Z / B |
| [Colour](../../../public/audio/atlas/couleurs-mot-0.mp3) / [shape](../../../public/audio/atlas/formes-mot-5.mp3) | rouge / le cœur | orange / le carré |

The recognizer also confused several letters on the released voice. Its results are useful listening leads, **not** a human pronunciation or naturalness verdict. A French-speaking educator, the school speakers/projector and physical phones on the classroom network remain acceptance checks.

## Verification on Windows

- TypeScript: `npm run typecheck`, exit 0. Unit/integration: `npm test`, **57 passed**, zero failed/skipped (3.568 s). Production: `npm run build`, exit 0, **1,906 modules**, 2.45 s Vite build. The pre-existing >500 kB advisory remains for lazy `LiveStudio` (984.84 kB minified, 271.33 kB gzip). No change to npm dependencies or to the GLB.
- Final `npm run test:e2e`: **87/87 passed in 8.4 min**, one Chromium worker, no retries or skips. This includes all 78 release tests, the entire unchanged Phase 6 suite, and nine added browser cases. An earlier run exposed a genuine master-volume race: Home then Right could send 85% instead of 5% while waiting for the zero-volume snapshot. The private phone slider now keeps its latest local thumb position until acknowledgement; the actual mix remains room-owned. Both the original motion test and a new delayed-reply test pass without changing any previous test.
- Size comparison against a separate read-only archive build of the published commit, with the same Vite dependencies: summed gzip size of **all** JS chunks 424,583 → 425,658 B (+1,075 B); CSS 15,404 → 17,221 B (+1,817 B). MP3s decreased by **1,210,249 B**. Review files and neural weights are outside the production build.
- The new browser checks sample the **composited** apple when applying all 17 inks in each mode. Unlit SVG is compared to registry RGB including the native paper hover film; lit clay must be near and closest to the intended pigment, including neighbouring light/dark shades. Mouse, touch, phone pad, a broken/rejoined phone WebSocket, native fullscreen, cold decode and silent rerenders are exercised. WAN requests were blocked while local HTTP and the classroom socket remained available. No external request, emergency voice invocation or audio console error in the normal-playback check.
- On the production projection the phone's 80% and 40% settings produced measured master gains of **0.672 and 0.336**; mute produced **zero destination RMS**. This is a digital mixer measurement, not a classroom speaker sound-pressure reading.

| Headed Chrome 158 · Intel UHD / ANGLE D3D11 · 1280×720, DPR 1 | Framebuffer submissions/s (two 12 s windows) | p95 interval (ms) | Longest interval (ms) |
| --- | --- | --- | --- |
| Low · 1088×612 buffer | 21.43 / 22.37 | 58.0 / 55.5 | 529.3 / 515.7 |
| Balanced · 1280×720 | 41.18 / 41.18 | 33.5 / 33.7 | 35.3 / 37.5 |
| High · 1280×720 | 62.84 / 63.06 | 20.4 / 20.4 | 21.8 / 21.6 |

All six windows stayed visible at their intended buffer size. Additional invalidations can place submissions above the nominal 22/40/60 Hz cadences. Illustré used the existing plate and SVG with no live canvas. The Low samples contained occasional long gaps; the averages should not be read as a sustained minimum frame rate. Physical back-row readability, school Wi-Fi and a full-class-duration run remain unmeasured.

**Low follow-up:** [Two additional 17-colour windows](performance-low-repeat.json) showed 20.60 / 22.60 submissions/s, 497.7 / 455.0 ms maxima, no hidden edges and no observed ≥50 ms main-thread tasks. To isolate the palette change, the same four-pot colour/repaint workload was run serially on builds of both revisions. The [unchanged release](low-four-before.json) reached 22.82 / 21.62 submissions/s with 468.9 / 503.4 ms maxima; [this branch](low-four-after.json) reached 21.83 / 18.90 with 510.8 / 511.7 ms maxima. Both kept the 1088×612 buffer and both reported zero main-thread long tasks. Thus the occasional half-second Low gap also occurs on the baseline; its cause is unconfirmed. Reproduce with `node scripts/measure-performance.mjs URL OUTPUT four-pot low`.
