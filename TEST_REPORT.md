# Studio verification — Les couleurs

## Phase 3 · character and sound review

Baseline: the clean local and remote Phase 2 branch both pointed to `40de7584d0c56a9ae8c739ab7ac176c8d3cc1fd5`; no Phase 3 branch existed. Work is local on `phase3/character-and-sound`. Before editing, the original 8 unit/session tests and 12 production Chromium tests passed (48.6 s for the browser suite). The baseline motion recording showed a fixed mouth through speech, a moving shoulder but no independent wrist, and a travelling dab rather than physical contact. The useful parts were the teacher’s immediate control, the original sculpt, the server-synchronized stroke and the illustrated fallback.

**Start the review with [Ludo speaking and painting with sound (9.37 s)](docs/review/phase3/speech-and-stroke.webm).** The tab picture and classroom digital output were recorded together. Watch the chin during the pause between the two greeting phrases, then the pickup, contact and lift on the apple. This take uses the same word and shape as the V0.2 motion review.

### Final regression results · 2026-12-02

| Check | Phase 3 candidate `0.3.0-dev.0` |
| --- | --- |
| Types and build | `npm run typecheck` passed; `npm run build` also passed in the browser suite’s production pretest. All 34 `public/` files matched `dist/`. Vite’s size advisory remains on the lazy live chunk: **984.88 kB minified / 271.36 kB gzip**. No runtime dependency was added. |
| Reducer, direction, audio envelope and sessions | **13/13 passed; zero skipped.** Covered priorities, answer-neutral gaze, speech bursts and silence, mix validation, pause/resume at the held stroke offset, real Socket.IO pairing, single-controller ownership and playback status cleared on screen detachment. |
| Production Chromium | **17/17 passed in 1.4 min**, one worker. All 12 baseline scenarios ran alongside five character/audio scenarios. Tests exercised live output, replay, duck/recovery, all four faders, stop/mute, suspension and failed decode; changing pigment mid-stroke; pausing/skipping praise; restarting painting; consecutive sessions; reconnect without stale feedback; illustrated and OS-reduced-motion modes. |
| Teaching and contact | A local click changed a sampled canvas pixel to the selected pigment. On each of the four reliefs, sampled bristle-to-path errors during the middle of application were below **0.11 scene units**. A new pigment changed the next take, while the preceding take retained its colour. No timed gesture advanced the step. |
| Projection and remote | **1280×720, 1366×768, 1920×1080, 2560×1440** fit without scrolling, windowed and in native Fullscreen API state. A touch-enabled phone context paired by decoded QR or manual code and selected physical pots and canvas after fullscreen/resize. Denied fullscreen offered the escapable viewport fallback. No GLB, live renderer, classroom bundle or audio clip was fetched by the tested phone route. |

### Visual and listening evidence

![Same apple midway through application: V0.2 on the left, Phase 3 on the right](docs/review/phase3/brush-comparison.webp)

Both panels are the same-sized crop of the 1280×720 browser recordings: 15.45 s in V0.2 and 8.13 s in the synchronized Phase 3 take. In V0.2 a red dab floats ahead of the brush. In Phase 3 the wrist has carried the bristles to the paint boundary, and the caption describes the stroke while it is happening.

| Moment | Observed evidence |
| --- | --- |
| Comparison | [Before](docs/review/phase3/before.webp) · [V0.2 recording](docs/review/phase3/before-motion.mp4) · [Phase 3 recording](docs/review/phase3/after-motion.webm). The video tracks show the actual browser at 1280×720; the separate [digital mixer excerpt](docs/review/phase3/classroom-mix.webm) is Opus tapped at the classroom output, with no microphone or speaker recording. |
| Direction | [Welcome](docs/review/phase3/welcome.webp) · [discovery](docs/review/phase3/discovery.webp) · [speech](docs/review/phase3/speech.webp) · [brush contact](docs/review/phase3/paint.webp). The original fox/beret, word on slate, four answer pots, warm palette and camera are retained. A new opening control plays the greeting on demand. |
| Teaching | [Question](docs/review/phase3/question.webp) · [retry](docs/review/phase3/retry.webp) · [correct answer](docs/review/phase3/correct.webp) · [collective praise](docs/review/phase3/celebration.webp) · [calm](docs/review/phase3/calm.webp) · [conclusion](docs/review/phase3/conclusion.webp). The question stays readable, with neutral bristles and no answer-directed gaze before a correct choice or teacher reveal. |
| Teacher / display | [Sound desk](docs/review/phase3/phone-mixer.webp) on a 393×852 emulated phone; the thumb dock stays accessible. In [standalone Windows Chrome](docs/review/phase3/windows-fullscreen.png) a local click expanded the live document from a 1600×1000 window to the 1920×1080 screen; Escape restored the original bounds and label ([raw geometry](docs/review/phase3/windows-native.json)). |

Review used Playwright MCP and Chrome DevTools MCP, plus repeatable headed Playwright capture. The first brush solve missed its intended contact by ~0.6 scene units. Correcting the Blender wrist pivot fixed the detached brush. The tallest sun/leaf details still exceeded fixed arm reach, so Ludo takes an extra step rather than stretching the mesh. A moving ground matte removed the old shadow left behind by the step. Answer stills caught the brush reverting to red after *bleu*; the final correct-answer still shows the blue bristles, and retries keep them neutral. The text fade now starts at 80% opacity. In calm/reduced motion the acknowledgment is stationary and confetti is absent. The larger collective ribbon can briefly overlap the top of the decorative speech balloon; the teaching text and all four choices remain visible.

### Digital audio and playback

The **19.52 s** Phase 3 walkthrough and **16.73 s** V0.2 clip are silent screen recordings. The separate **16.38 s**, 48 kHz Opus excerpt includes the concluding line. `ffmpeg -i docs/review/phase3/classroom-mix.webm -af ebur128=peak=true -f null -` measured **−18.3 LUFS integrated, 6.8 LU loudness range, −3.6 dB true peak (relative to full scale)**. There was headroom in this recording; it is not a listening evaluation or a worst-case peak guarantee.

The additional synchronized WebM contains both VP9 video and Opus audio. Its [greeting trace](docs/review/phase3/speech-trace.json) sampled the digital output and the rendered jaw together 491 times. The output first crossed RMS 0.008 at 398 ms on the review clock; the jaw first exceeded 5% at 415 ms. Mean jaw opening in the quietest/loudest signal quartiles was **0% / 91.9%**. The final sample had silent output and 1% jaw opening as it settled. This tests amplitude-following on that take; these threshold crossings are not a phoneme score or a projection-to-speaker latency measurement. [Clip catalogue and fallback text](src/lib/narration.json).

### Controlled rendering comparison

The first unguarded pass is preserved: [V0.2](docs/review/phase3/initial-runs/benchmark-before.json) and [Phase 3](docs/review/phase3/initial-runs/benchmark-after.json). In Phase 3 one Balanced idle sample ended at **947×532** instead of 1280×720; two pointer samples averaged **0.99 submissions/s** with ~1,008 ms medians. That run did not capture tab visibility and cannot distinguish display throttling from an app stall. It is not used as the matched comparison. The follow-up harness checks every sampled buffer, records visibility changes, uses a temporary screen wake lock and requests the same foreground conditions for both revisions. It does not change the shipped renderer’s cadence or adaptive scaling.

**Method.** Headed Chrome on Windows, Intel UHD / ANGLE D3D11, 1280×720 CSS pixels at device DPR 1. For each workload: 3 s warm-up and two contiguous 12 s windows. Each quality gets a fresh browser context. High requests 60 Hz, Balanced 40 Hz, Low 22 Hz. High and Balanced draw 1280×720; Low requests 0.85 DPR for 1088×612. The same paired controller sends *jaune* every 900 ms for speech, repaints the sun every 2.05 s, celebrates every 1.8 s or sends relative cursor motion every 40 ms. No performance test runs concurrently on the other revision.

“FPS” here means default-framebuffer submissions per second, not frames shown by the physical display. p50/p95 are intervals between submissions. A late interval exceeds 1.5× that preset’s nominal budget. Estimated missed slots sum `max(0, round(interval / budget) − 1)`; these are not GPU timer queries. CDP main-task and script times are accumulated per sample, with script time included in main time. Draw calls and triangles are the renderer’s most recent reported frame, not all shadow passes or a GPU-duration measurement. `poseMeanMs` is the sampled CPU time spent composing the Phase 3 puppet, including its active brush solve, divided by rendered frames. V0.2 has no equivalent pose probe.

**Results:** all **18 windows per revision** met the buffer and visibility checks on Chrome **158.0.8127.37**. Each arrow compares the same workload and preset. Ranges are the two sample results; late/missed counts are summed over the two windows. Raw per-window measurements: [V0.2](docs/review/phase3/benchmark-before.json) · [final Phase 3](docs/review/phase3/benchmark-after.json).

| Preset / workload | Submissions/s (V0.2 → Phase 3) | p50 interval (ms) | p95 interval (ms) | Late / missed slots |
| --- | --- | --- | --- | --- |
| Balanced · idle | 40.0 → 40.0 | 25.0–25.1 → 25.0 | 32.0–33.2 → 25.7–33.2 | 0/0 → 3/3 |
| Balanced · speech | 41.6–41.7 → 40.9–42.4 | 22.6–24.4 → 24.9 | 32.1–32.9 → 29.4–33.3 | 0/0 → 1/16 |
| Balanced · paint | 40.2 → 41.1–41.3 | 24.9 → 23.3–24.3 | 29.6–31.3 → 30.7–32.5 | 0/0 → 0/0 |
| Balanced · reward | 40.4 → 40.2–40.5 | 25.0 → 25.0 | 25.6–33.0 → 25.8–33.2 | 2/2 → 3/3 |
| Balanced · pointer | 56.0–56.2 → 38.4–40.0 | 17.0–17.4 → 25.0 | 31.0–32.5 → 25.6–26.3 | 1/1 → 2/21 |
| High · idle | 62.4–62.5 → 62.5–62.6 | 16.7 → 16.7 | 17.1–17.2 → 17.3–17.5 | 0/0 → 24/25 |
| High · paint | 61.2–62.6 → 62.0–62.7 | 16.7 → 16.6–16.7 | 17.1–17.8 → 17.2 | 1/10 → 1/10 |
| Low · idle | 22.2 → 22.2 | 45.1–45.2 → 45.3 | 56.0 → 56.4–56.8 | 0/0 → 0/0 |
| Low · paint | 22.3 → 23.1–23.2 | 45.1–45.4 → 45.1–45.5 | 56.2–57.4 → 57.2–57.4 | 0/0 → 0/0 |

| Preset / workload | Draw calls | Triangles | Mean main / script ms per 12 s (V0.2 → Phase 3) | Phase 3 pose CPU ms/frame |
| --- | --- | --- | --- | --- |
| Balanced · idle | 14 → 25 | 89,346 → 89,348 | 482/244 → 730/311 | 0.024–0.046 |
| Balanced · speech | 14 → 25 | 89,416 → 89,418 | 650/321 → 873/411 | 0.047–0.059 |
| Balanced · paint | 16 → 27 | 94,148 → 100,262 | 551/283 → 713/420 | 0.053–0.082 |
| Balanced · reward | 14 → 25 | 89,346 → 89,348 | 1,492/242 → 1,104/332 | 0.041–0.053 |
| Balanced · pointer | 14 → 25 | 89,346 → 89,348 | 976/343 → 1,071/312 | 0.028–0.043 |
| High · idle | 14 → 25 | 89,346 → 89,348 | 797/403 → 1,130/496 | 0.036–0.041 |
| High · paint | 16 → 26–27 | 94,148 → 95,818–100,262 | 825/442 → 926/542 | 0.047–0.066 |
| Low · idle | 14 → 25 | 89,346 → 89,348 | 289/138 → 311/166 | 0.037–0.052 |
| Low · paint | 16 → 27–28 | 94,148 → 100,262–100,430 | 327/160 → 410/222 | 0.076–0.088 |

**Interpretation.** Most idle frames gained eleven draw calls because more clay parts now move separately; visible idle geometry grew by just two triangles for the shadow quad. Painting adds the easel cup and, during contact, a small wet mark. Balanced paint kept its intended cadence with zero late intervals in both revisions. Remote cursor movement no longer redraws the studio on every event over an unchanged target, so its typical rate moved toward 40 rather than 56 submissions/s. These are workload and invalidation differences, not a GPU speedup.

The averages hide real interruptions: one Phase 3 Balanced speech interval reached **429.3 ms**, and a pointer interval reached **438.0 ms**. High paint showed a **179.0 ms** gap (V0.2: **183.9 ms**). The trace does not attribute those gaps to a particular subsystem. The navigation-to-first-live-frame markers were **779 → 773 ms** Balanced, **628 → 596 ms** High and **599 → 608 ms** Low. Each is one local navigation per preset, not a startup distribution. Keep Low and Illustrated available; neither these measurements nor the four layout checks establish multi-hour or physical-projector performance.

### Reproduce the Phase 3 review

Run `npm run typecheck`, `npm test`, then `npm run test:e2e` (production server on 4179). To repeat the evidence pass, start a separate production server, then use `node scripts/review-character.mjs http://localhost:5185`. Use `node scripts/measure-performance.mjs <origin> <report.json>` sequentially for the two checkouts under the same conditions; `node scripts/compare-performance.mjs <before.json> <after.json>` prints the paired tables and rejects a mismatched buffer/visibility run. `powershell -NoProfile -File scripts/check-native-window.ps1 -Origin http://localhost:5185 -OutputDir docs/review/phase3` verifies the OS window. Screen recordings and measurement files are not shipped to students.

`node scripts/record-av.mjs http://localhost:5185` reproduces the combined A/V example and greeting trace using a dedicated Chrome classroom tab and its digital mixer. It does not use the microphone or capture a monitor.

### Physical review still needed

- [ ] Use the intended projector and physical Escape key, check back-row readability and brush contact, and run a whole class on the oldest target GPU.
- [ ] Test QR/manual pairing, touchpad, sleep/wake and reconnect on **physical iPhone/Safari and Android/Chrome** over school Wi-Fi. Automated phone checks use separate Chromium contexts with mobile emulation.
- [ ] Ask a French-speaking educator to listen on the actual speakers for consonants, voice warmth, pacing, repetition and balance against effects. Digital output tests cannot establish subjective quality, acoustic delay or classroom comfort. Review system-voice distribution terms before commercial use.

### Checkpoint disposition

**Ready for owner review as a local V0.3 candidate.** There is no known blocker in the tested Colors lesson. The illustrated renderer intentionally presents a speech indicator and synchronized painted region rather than an articulated 3D face. In live mode the mouth reflects energy rather than phonemes, and colour application is a guided relief fill rather than freehand drawing. The equipment and educator checks above remain open before wider classroom use.

The candidate consists of unstaged edits and new files on `phase3/character-and-sound`; HEAD is still the V0.2 baseline `40de758`. No Phase 3 commit, tag or push was made. `phase2/living-studio` and `main` retain their published checkpoints.

## V0.2 checkpoint (historical)

**Checkpoint:** [`phase2/living-studio`](https://github.com/Hedi808/Ludo_Frensh/tree/phase2/living-studio), based directly on [V0.1](https://github.com/Hedi808/Ludo_Frensh/commit/321f45c7b05b4d9113754b2f93651d063a85338b). The school-hardware pilot remains open.

## Checkpoint results · 2026-12-02

The release checks ran from a fresh export of the Git index on Windows (Node 24.22.1, npm 11.19.1), with no pre-existing `node_modules`, build output or local project configuration. Playwright 1.65.2 used its full Chromium 159.0.8154.6 build and started its own production server on port 4179.

| Check | Result |
| --- | --- |
| `npm ci` and `npm audit` | Lockfile install passed. Audit reported **0 known vulnerabilities**. npm emitted an advisory about esbuild’s postinstall allowlist; no policy change was required to build. |
| `npm run typecheck` | Passed with no TypeScript errors. |
| `npm test` | **8/8 passed:** six lesson tests and two session tests, including real Socket.IO clients. No skips. |
| `npm run build` (via `pretest:e2e`) | Passed. Vite warned about the lazy 3D chunk: 978.90 kB minified, 268.69 kB gzip. All 31 files from `public/` matched the build output byte for byte. |
| `npm run test:e2e` | **12/12 passed in 50.0 s**, with one worker, no retries or skips. Coverage includes fullscreen entry, Escape and denial; pairing and reconnect; 3D selection and rendered paint; zero-scroll layout; and illustrated fallback. |

Gitleaks 8.30.1 found no secrets in the release files. The selected phone screenshot masks its pairing code. The checkpoint includes both Blender generators and the production assets; dependency caches, bundles, profiles, traces and redundant screenshots are excluded. The standalone Windows fullscreen proof and performance samples below were retained from the implementation review.

## Fullscreen: diagnosis, fix and independent proof

V0.1's local click **did** reach `requestFullscreen()` with a trusted event and transient user activation. In a top-level Windows Chrome test `fullscreenchange` fired and `fullscreenElement` became `HTML`. There was no evidence that the audio unlock listener consumed activation or that an overlay intercepted that click. We cannot attribute the report on the user's own machine to a specific cause without its browser/embedding context.

A reproducible defect was the denied/unsupported path. In a real `Permissions-Policy: fullscreen=()` embedded view the method still existed, `fullscreenEnabled` was false, and V0.1 stayed windowed with only an F11 hint. It had no explicit in-window mode, availability/activation check or `fullscreenerror` handling. A second diagnostic trap: setting a fullscreen element in a browser controlled through DevTools did **not** prove that the host window covered the monitor.

`src/classroom/usePresentation.ts` now requests native fullscreen synchronously from the local control with `navigationUI: 'hide'`, tracks standard/prefixed change/error events and actual element state, handles rejection and Escape, and exposes a distinct, escapable French-labelled viewport fallback. That fallback cannot hide browser chrome. Remote hits are restricted to lesson buttons and scene geometry.

The standalone and headed measurements below were taken during Phase 2 implementation; the production browser suite also exercises fullscreen at checkpoint time.

| Independent test | Observed result |
| --- | --- |
| Playwright/Chrome DOM | Real local button → actual `document.fullscreenElement`, correct label; exit and Escape → null and restored label. Both the policy-denied and rejected-Promise tests activate the fallback. |
| Headed CDP window | DOM state changed; outer window remained 1280×800 logical pixels. **Not** evidence of hidden tabs. [Raw CDP measurements](docs/review/phase2/headed-measurements.json). |
| Standalone installed Windows Chrome, no CDP/kiosk/fullscreen startup flag | Windows UI Automation located the actual control. A guarded OS mouse click expanded the live scene from physical **1600×1000 at (45,45)** to **1920×1080 at (0,0)**. The document occupied the entire monitor. The [full-window capture](docs/review/phase2/windows-fullscreen.png) shows neither tabs nor address bar. OS Escape restored the previous physical bounds and “Plein écran” label. [Window evidence](docs/review/phase2/windows-native.json). |

Chrome left an address-bar accessibility node present during the transition; its `IsOffscreen` flag alone was not a reliable visibility check. Use document geometry **and the captured enclosing window**, not that flag or a button icon alone. The Windows probe refuses to send input if another application owns the foreground/hit point. The first probe aborted safely; the final per-monitor-DPI-aware probe verified its own window before clicking.

## Verification history

During implementation (Windows, Node 24.22.1, React 19.3.1, Fiber 9.8.2, Three r182, Blender 5.3.0), the unmodified V0.1 baseline passed 6/6 unit/integration and 5/5 browser tests. Phase 2 subsequently passed 8/8 unit/integration and 12/12 production browser tests.

After a final audio-only adjustment (a new word preserves its accompanying chime, while explicit stop still cancels both), the production build and the three affected narration, interruption and reload workflows were rerun: **3/3 passed** in 20.7 s.

### Changed file groups

- **Classroom:** `Classroom.tsx`, `Stage.tsx`, `Palette.tsx`, `Path.tsx`, `Pointer.tsx`, `feedback.tsx`, `classroom.css`; new `usePresentation.ts` and `StudioSettings.tsx`.
- **Rendering:** new `src/studio/{StudioSurface,LiveStudio}.tsx`, `actor.ts`, `input.ts`, `settings.ts`; `art/studio.py`, new `art/living_studio.py`, `art/bake_softboxes.mjs` and `public/studio/`.
- **Lesson / remote:** `shared/lesson.ts`, `shared/protocol.ts`, `server/realtime.ts`, `server/sessions.ts`, `src/lib/{room,sound,studioClock}.ts`, `Teacher.tsx`, `PaintTools.tsx`, `teacher.css`. The existing touchpad transport and QR implementation are retained.
- **Verification / dependencies:** `tests/lesson.test.ts`, `tests/sessions.test.ts`, `tests/e2e/`, `playwright.config.ts`, `scripts/`, `docs/review/phase2/`, `package*.json`, `.gitattributes`.
- **Documentation:** `README.md`, `PROJECT_VISION.md`, `ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `TASKS.md`, `AGENTS.md`, `ASSET_MANIFEST.md` and this report.

### Coverage

| Coverage | Evidence / result |
| --- | --- |
| Pure lesson rules + actual socket sessions | **8/8 passed**. Existing step bounds and educational sequence, retry/reveal, restart/mix preservation, validated input, idle expiry, duplicate controller rejection, cross-room separation, unbound socket commands, reconnect. Added pause/elapsed-time paint replay and revision/hide-answer assertions. |
| Existing browser workflows | All five retained. Decode the actual QR pixels, manual invalid/valid codes, two independent browser contexts, all words/questions, private controls, mute/volume, pronunciation, touch gestures, reload, locked audio, dropped WebSocket, confirmed restart/leave and keyboard fallback. The old WebP-filename assertion now verifies the actual teaching mesh or its matching fallback plate. |
| Local 3D selection | Mouse hover and click **on the mesh**, not its DOM label. Selecting green and clicking the physical canvas changed an actual sampled rendered pixel from unpainted paper to green, with green greater than both red and blue. |
| Remote 3D selection | Relative phone pointer → wrong physical pot → encouragement; native fullscreen → correct physical pot; Escape + resize → a different pot and the canvas. The separate phone downloaded no renderer chunk or GLB. |
| Demonstration and revision | Open demo, select pigment, paint, pause partway, reload phone, resume from held progress, repeat, clear, return; reveal/hide and revision; interruption of pronunciation. Renderer mood assertions include painting, encouragement and held pose. |
| Projector fit | **1280×720, 1366×768, 1920×1080, 2560×1440**, both ordinary and actual Fullscreen API state. Checked document scroll extents, objective/feedback/choice bounds and hit-testing of all four answers. Also retained the V0.1 narrow, portrait and short-landscape smoke checks. |
| Rendering fallback | Switch high/balanced/low/illustrated, persist illustrated across reload, intentionally lose the live WebGL context, boot without WebGL2, keyboard-select paint, apply a region with reduced motion. |
| Browser and tools | Playwright MCP classroom and Chrome DevTools MCP phone paired over the advertised LAN origin. Changing the colour lesson and painting the sun on the phone updated the classroom. Final production inspection recorded no application console errors/warnings and no failed resource responses. The full Chromium channel is used for WebGL tests. |

### Problems found during testing

- An early per-corner illumination bake made the face faceted and pigment rims dark. Replaced it with vertex albedo × averaged AO, smooth realtime shading, a dedicated glaze and softbox reflections. The original baked classroom remains the artistic reference.
- The first headless-shell run emitted graphics-driver `ReadPixels` messages from screen capture and missed one short celebration. The browser suite now uses full Chromium; the transient assertion observes the reward concurrently with the command. Only the explicit native screenshot-readback diagnostic is separated from application warnings. Shader/program errors are **not** filtered.
- Intel/ANGLE emitted shader compile warnings in Three's **runtime PMREM GGX convolution**. The shader name and translated source identified the offending pass. Baking a small local HDR CubeUV reflection atlas removes that pass and its startup stalls/warnings from the shipped app. A stale development prebundle briefly kept r184 warnings alive after changing dependencies; fresh production builds use r182.
- On a cold development run the matching full-scene plate is used until the GLB is ready. This is intentional; checking only the first screenshot cannot establish that live 3D loaded. Tests verify the actual renderer, raycasts and rendered colour.

## Performance measurements

The [recorded samples](docs/review/phase2/headed-measurements.json) are from the Phase 2 visual review: a **headed production** build on Windows Chrome 158.0.8127.37 with **Intel UHD Graphics, Direct3D11**. For each preset, `scripts/review-studio.mjs` waits for over 35 introductory-scene frames, then divides the change in the R3F frame counter by the elapsed wall-clock time between two reports at least four seconds apart. The scene includes idle mascot motion. These are capped render-loop updates, not a count of frames presented by the monitor; timer scheduling and additional invalidations can put a short sample above its nominal cadence.

| Setting | Frames / interval | Observed rate | Drawing buffer | DPR |
| --- | ---: | ---: | --- | ---: |
| High | 267 / 4.273 s | **62.5 fps** | 1583×890 | 1.25 |
| Balanced | 174 / 4.348 s | **40.0 fps** | 1583×890 | 1.25 |
| Low | 96 / 4.315 s | **22.3 fps** | 1076×605 | 0.85 |

Logical viewport 1266×650, composition lens approximately 1266×712. Renderer instrumentation reported **14 draw calls and 89,346 triangles** for the visible introduction. Low limits cadence/DPR and omits live shadow maps. Each preset has one short sample on one machine; there are no frame-time percentiles, extended thermal runs, or FPS measurements at 2560×1440. The four-resolution browser test verifies layout, not rendering speed.

One cold local **Chrome DevTools production trace**, 1440×810, no network or CPU throttling: **LCP 209 ms**, **CLS 0.00**, first live-cast frame marker **647 ms** from navigation. The LCP is the initial visible presentation, not the time to interactive 3D. These are local lab measurements. The live engine chunk is ~979 kB minified / ~269 kB gzip; Vite flags its size. It is lazy-loaded only for a classroom with live graphics. The model is 1,437,736 bytes; the room plate is 113,944 bytes; the reflection atlas is 108,118 bytes.

## Before / after visual review

| Surface | Before | Phase 2 |
| --- | --- | --- |
| Classroom / Ludo | [V0.1 baseline](docs/screenshots/classroom.png) | [Live studio](docs/review/phase2/classroom.png): lesson on physical slate; original fox, four interactive pots and printed nameplates share the set. |
| Fullscreen | [V0.1 DOM fullscreen capture](docs/review/phase2/before-native.png) | [Whole standalone Windows window](docs/review/phase2/windows-fullscreen.png). |
| Teaching interaction | [V0.1 colour example](docs/screenshots/discovery.png) | [Painted sun](docs/review/phase2/painting.png): a selected pigment fills the relief and changes the brush tip. |
| Smartphone | [V0.1 remote](docs/screenshots/teacher.png) | [Phase 2 remote](docs/review/phase2/teacher.png): fixed thumb navigation, private demonstration controls, selected pigment, pause and stop. Pairing digits redacted for the capture only. |

## Reproduction and remaining physical checks

`npm ci`, `npm run typecheck`, `npm test`, `npx playwright install chromium`, `npm run test:e2e`. The browser suite owns port 4179. For measurements, run a production server, then `node scripts/review-studio.mjs http://localhost:5183`. On a Windows desktop with installed Chrome, `powershell -NoProfile -File scripts/check-native-window.ps1 -Origin http://localhost:5183` tests a dedicated window and records physical bounds and Escape restoration. Substitute the actual running origin. Neither script provisions a browser permission or sends a fullscreen command from the phone.

- [ ] Move the actual classroom window to the TV/projector; click the local control, confirm that display's browser bars disappear, check all answers from the back row, and exit with physical Escape.
- [ ] Scan the QR with **physical iPhone/Safari and Android/Chrome** on the school's Wi-Fi. Verify manual pairing, one-handed reach, target accuracy, sleep/wake, distance and reconnect through the school firewall. Mobile tests here were emulated.
- [ ] Listen to each French word through the intended speakers. Teacher review of consonants, pace, volume and comfort is still required. Technical inspection of the baseline *rouge* MP3 found 1.56 s duration, mean −27.9 dBFS, peak −11.6 dBFS; the runtime now trims trailing silence and applies bounded gain. No listening-panel or native-speaker approval is implied.
- [ ] Run an entire class on the oldest available integrated GPU. Compare low/illustrated when necessary, accessibility with the actual group, and the effects of reduced motion. No physical-projector, real-student, Safari/Firefox or multi-hour thermal benchmark was performed.

Painting uses controlled regions and a fixed camera; room architecture is pre-rendered while the cast, props and teaching surface are live. Sessions remain in memory and are lost on server restart. These are deliberate slice limits. No paid image/voice generation was used; the existing Blender identity and the locally produced art are the source of truth. No blocking browser error remained in the tested flows.
