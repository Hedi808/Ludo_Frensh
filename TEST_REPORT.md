# V0.2 checkpoint — Les couleurs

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
