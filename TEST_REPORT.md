# LudoFrench verification — Le monde de Ludo

## Phase 7 · neural narration and the original easel

See the [Phase 7 review](docs/review/phase7/README.md) for the current run, per-file voice inventory, listening review, measured paint workload and matched Cahier images. Earlier phase reports below describe their respective checkpoints.

## Six-phase classroom pilot release audit — 2026-12-04

| Release check | Result |
| --- | --- |
| `npm run typecheck` | Passed with no TypeScript errors. |
| `npm test` | **54/54 passed** in 3.130 s; zero failed, cancelled or skipped. |
| `npm run build` | Passed; 1,902 modules, Vite build 2.44 s. The existing lazy live-studio chunk size advisory remains (984.88 kB minified / 271.36 kB gzip). |
| `npm run test:e2e` | **78/78 passed** in 7.2 min on one Chromium worker, without retries or skips. The console-colour warning from Node concerned test output formatting. |

The production smoke check visited all nine subjects, paired a phone-sized browser by manual code on non-loopback HTTP, selected a subject with the Pavé tactile and reconnected the phone. All **329 shipped MP3s** decoded with measurable signal, and all **36 shipped SVG/WebP images** decoded. No unexpected page, console or HTTP errors were observed in those checks. The standalone Windows Chrome check again expanded a 1600×1000 window and its document to the 1920×1080 display; OS Escape restored the original bounds. The [visual review](docs/review/phase6/README.md) and earlier checkpoints below retain the detailed evidence. Physical phones, school Wi-Fi, back-row visibility, speaker pronunciation and sustained classroom hardware performance remain pilot checks.

## Phase 6: colours, colouring and fullscreen

**Entry and original activity.** `Accueil → Les couleurs` opens the nuancier, with two separate entrances: **Cahier de coloriage** and **Chevalet de Ludo**. The original four pots, raycasts, illustrated fallback, guided questions and timed demonstration remain at the easel. No pairing change or motion permission is required.

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed, zero TypeScript errors. |
| `npm test` | **54/54** unit/integration tests, 3.142 s. 46 retained + 8 added; zero failures, cancellations, skips or TODOs. |
| `npm run build` | Passed; Vite transformed 1,902 modules in 2.51 s. The lazy drawing UI is 12.54 kB / 5.07 kB gzip. The existing size advisory applies to the separate live 3D studio chunk (984.88 kB / 271.36 kB gzip). |
| `npm run test:e2e` | **78/78 passed in 7.2 min** on one production Chromium worker. All 66 previous scenarios and 12 Phase 6 scenarios passed, with no retries or skips. |

**Regression investigated:** one intermediate 78-scenario run timed out in the retained animal speech-fallback test *before opening Animals*. Its trace captured the portal still `disabled` when `focus()` ran. By the next keyboard event the room was ready but the portal never had focus; no speech path had been exercised. The setup now asserts readiness, actual keyboard focus and arrival in Animals, then checks the same decode fallback, speech indicator, mute cancellation and next word. Three focused repetitions passed (18.4 s); no assertion was removed and no retry was enabled.

**Vocabulary and games.** The tests check all 17 French entries, exact pigment values and local specimen identities, choice validity, wrong/right feedback, no automatic advancement and the complete 17-question pass for each drill. One accepted selection requests one pronunciation. The production speech fallback test forces undecodable name clips and counts the actual calls to a simulated local French voice: opening on rouge, deliberately selecting each of 17 swatches, then replaying the last one gave **19 calls**. A settings rerender, a round trip through the colouring book and a reload produced no extras. A live cue check had previously found a second *bleu* on returning from the book; restoring the unchanged word now sends no voice cue. Separately, the real **54 colour MP3s** (70 replay keys) all fetched and decoded in Chromium with measurable signal (1.33–6.52 s; minimum peak 0.377). Decode and dispatch are tested; an educator has not yet assessed pronunciation over classroom speakers.

**Paper and input.** Tested all 17 colours, eight independent templates, fill boundaries and completion, brush/eraser, all widths, undo/redo, reversible clear and cancellation. Browser assertions sample the actual ink buffer and displayed pixels, including an erased section next to surviving ink, a captured stroke leaving the page, changing pigment mid-stroke and drawing again after fullscreen, resize and reload. A mobile test disabled WebGL, used touch on a DPR-2 page, then rotated and switched through all four presets. A paired HTTP pad lowered, dragged and lifted the brush, filled, undid, redid and cleared; the three colour games were also answered with the pad and touchscreen. The room tests reject non-projector edits, the wrong template and stale revisions.

**Pairing and reconnect.** On the production preview (`http://localhost:5189/`) a separate phone-sized context used the advertised non-loopback HTTP `/teacher` address and manually entered the six digits. The QR image rendered, the phone reported an insecure context, the Pavé tactile was primary, and no movement control was offered. After both devices reloaded, the fish retained its fills and the reconnected pad undid the brush mark. No unexpected console or page errors in that run. [Recorded outcome](docs/review/phase6/http-smoke.json). The retained suite covers the QR-link path, token ownership and transport interruption; these are not optical QR scans or school-Wi-Fi tests.

**Fullscreen diagnosis.** Standard desktop Chrome could already enter fullscreen. The earlier controller required a positive optional capability flag even when the method worked, treated *any* fullscreen element as the entire application and was not available during shell loading or inside modal dialogs. The shell now requests `#root` during local activation, checks the actual fullscreen element on standard or prefixed events and labels a denied/unsupported in-window fallback separately.

| Evidence | Scope and result |
| --- | --- |
| Browser-native Fullscreen API, Playwright Chromium | Entered on Accueil; root stayed native through all nine subjects, exercises, nuancier, cahier, easel, settings, pairing dialog and return home at 1280×720, 1366×768 and 1920×1080 in Low/Balanced/High/Illustré. Exited by button and Escape. Entered during a deliberately delayed classroom load and remained native when all nine portals appeared. The nested-element and missing-flag cases still use Chromium’s actual fullscreen method. |
| Independent Windows Chrome window, no CDP, kiosk or F11 | Started on Accueil at `(45,45)`, **1600×1000**. An OS mouse click on the local button expanded both window and document to **1920×1080 at (0,0)**. OS Escape restored the original position, size and enter label. [Image](docs/review/phase6/windows-fullscreen.png) · [geometry](docs/review/phase6/windows-native.json). Chrome’s accessibility tree reported the address bar visible; the window capture shows no tabs or address bar and the measured document fills the monitor. |
| Restricted and simulated paths | Tested a policy-restricted iframe, an injected rejected request, and a simulated prefixed-only API including its asynchronous error event. The fallback does not claim native fullscreen. The prefixed simulation is not a physical Safari test. |

The Windows checker waits for real Accueil portals and re-resolves the button so it cannot click the obsolete loading position. Some diagnostic launches could not see the page controls in Windows UI Automation and correctly sent **no input**. The saved geometry and capture are from an actual completed run of the checker on the final production preview.

**Manual browser check for the classroom pilot.** Start in an ordinary, non-maximized window with the projector desktop selected. On Accueil click **Plein écran** on the computer. Verify the page fills that display, the tab strip is gone and the button reads **Quitter le plein écran**. Open Les couleurs, fill a house window, open and close Réglages, then return to Accueil. The page should remain fullscreen throughout. Press physical **Échap**: the tab strip, original window bounds and **Plein écran** label should return. Reopen the house and verify the same window is still coloured. If the app reports *mode immersif dans la fenêtre*, record that as a fallback, not a native pass. Use this same checklist with the actual school browser and projector; the recorded native run above used OS-level input on the review computer.

**Visual review and fixes.** Inspected the [66 full-size desktop captures and narrow layouts](docs/review/phase6/README.md), including four coloured sheets and all three tool selections in both Balanced and Illustré. Reviewed [all 17 illustrations with their swatches](docs/review/phase6/colour-plates.webp), the [template gallery](docs/review/phase6/gallery.webp) and [actual freehand drawing](docs/review/phase6/freehand-fish.webp). The exercise example stays above its choices. A first narrow capture exposed the *turquoise* label extending past its tile; the final mobile palette has room for the whole word and the tests check its bounds. Two input issues found during verification were also corrected: the first toolbar tap after a touch stroke could disappear into a compatibility gesture, and a rapid fill could pick the previous pigment before the room echo. Cancellation is scoped to the paper; desk selections take effect immediately and are reconciled with the server acknowledgement.

**Measured ink workload.** Headed Windows Chrome 158.0.8127.37, Intel UHD / ANGLE D3D11, 1280×720 viewport, DPR 2. Each sample moved a captured pointer through 240 points on one brush stroke. These are browser animation-frame intervals, not phone latency or a sustained FPS guarantee.

| Preset | Duration | Ink buffer | p95 / maximum frame interval | DOM mutations / ink packets during moves | Ink packets after lift |
| --- | ---: | --- | --- | --- | ---: |
| Low | 2.161 s | 652×428 | 16.5 / 16.7 ms | 0 / 0 | 1 |
| Balanced | 2.035 s | 1303×855 | 8.5 / 16.7 ms | 0 / 0 | 1 |

Neither run requested the studio GLB or reported a ≥50 ms main-thread task. [Raw measurements](docs/review/phase6/paper-performance.json). Reproduce with `node scripts/measure-paper.mjs http://localhost:5189/ <output.json>` against a running production server.

**Phase 6 file inventory** (in addition to the preserved, uncommitted earlier phases):

| Files | Purpose |
| --- | --- |
| `shared/{pigments,subjects,book,lesson,cueSheet}.ts` | Curriculum, three exercise forms, teacher progression, desk commands, one-shot voice and reaction routing. |
| `shared/{templates,paper,protocol}.ts`, `server/{sessions,realtime}.ts`, `src/lib/room.ts` | Eight original SVG geometries, action journal, revision checks, screen ownership, separate page reads/writes and desk acknowledgements. |
| `src/coloring/{ColoringStudio,PaperSurface,Swatches}.tsx`, `usePaper.ts`, `coloring.css` | Studio UI, specimen art, captured strokes, pixel scaling, protected outlines, optimistic edits and responsive controls. |
| `src/universe/BookStage.tsx`, `src/classroom/{Classroom,Pointer,StudioSettings,feedback}.tsx`, `src/teacher/{BookGuide,Teacher,Touchpad}.tsx` | Lesson entrances, classroom hit routing, private guide, pad gestures and Ludo feedback. |
| `src/main.tsx`, `src/classroom/{ClassroomShell.tsx,usePresentation.ts,classroom.css}`, `src/ui/{Primitives.tsx,base.css}` | Persistent presentation state, reusable button, modal/loading access and root sizing. |
| `art/{pigment-plates.ts,atlas-lines.ts,atlas-voice.ps1}`, `public/atlas/pigments.svg`, `public/audio/atlas/`, `src/lib/atlasNarration.json` | Reproducible colour-matched specimens and local French recordings. |
| `tests/phase6.test.ts`, `tests/e2e/phase6.spec.ts`; existing lesson, direction, session, atlas, classroom and studio-device fixtures | New assertions and authentic entry into the preserved easel in older tests. |
| `scripts/{measure-paper.mjs,check-native-window.ps1}`, existing performance/character/studio/AV review scripts, `docs/review/phase6/` | Headed drawing measurements, native-window proof, adapted review entry paths and screenshots. |
| `README.md`, `ARCHITECTURE.md`, `ASSET_MANIFEST.md`, `TASKS.md`, `TEST_REPORT.md` | Teacher instructions, technical contracts, provenance, results and remaining pilot work. |

**Limits and classroom acceptance.** Drawings belong to the in-memory room; restarting the server or expiring the room ends them. Each sheet allows 192 actions plus an undoable clear at capacity; strokes store at most 512 coordinate pairs. Test a full lesson on the actual projector and Wi-Fi with physical iOS Safari and Android Chrome, a back-row visibility check, and speaker/colour-vocabulary review with a French-speaking teacher. Test sustained drawing on the classroom Intel/RTX machines. Browser capture sizes and a short local GPU workload do not substitute for those checks.

## Post-Phase 5 · alphabet voice and guessing games

| Final command | Result |
| --- | --- |
| `npm run typecheck` | Passed strict TypeScript checking. |
| `npm test` | **46/46 passed** (43 previous + 3 new); no failures, cancellations or skips; 2.878 s. |
| `npm run build` | Passed. Vite's existing lazy live-studio chunk size advisory remains. |
| `npm run test:e2e` | **66/66 passed in 5.7 min**, one Chromium worker, no retries or skips. All 58 previous scenarios and all 8 new scenarios passed. |

**Alphabet.** The previous discovery script contained two mentions, e.g. `A. A comme un avion.` The same text drove both the MP3 and synthesis fallback. The registry now separates the printed pair and example from `spokenText`. Only the 26 letter takes were regenerated. All 26 decoded with measurable signal. The authoring voice’s phoneme events for each input were compared with French letter spelling (Hortense Desktop, `fr-FR`): all matched, allowing the optional unstressed schwa in *double vé*. This check caught *ix* being pronounced as the Roman numeral nine; the speech input is now *ixe*.

The production browser test counts both voice cues and actual calls to a mocked French `speechSynthesis.speak`: **30 letter actions → 30 utterances**, covering A–Z, previous/next and two deliberate replays. Settings changes, mute/unmute and reload add none. A separate development-browser probe wrapped the real classroom in React Strict Mode and mocked `sound.say` itself. Two effect setups and one cleanup yielded one introduction, one A, one B, one previous A and one explicitly replayed A. Rerendering added no call. A real MP3 replay also produced measurable output and the **Ludo parle** indicator.

**Layout and pictures.** Before the fix, at 1280×720 the sample slot was 213 px high but its SVG took its width-derived 474 px height; the answer tiles painted over the drawing. The quiz page now reserves distinct grid tracks with bounded inner rows for both samples and choices. At ten exercise configurations the browser checks image bounds, visible hit areas, undistorted scale, choice sizes and overflow at **1280×720, 1366×768 and 1920×1080**, windowed and native fullscreen, under **Low, Balanced, High and Illustré** (240 configurations). No 3D renderer is needed in the book.

The animal clue game previously produced no sample. Its current question, answer and local SVG portrait come from the same typed animal entry. Both animal games cycle through all ten. Each portrait’s actual screenshot pixels are compared with its decoded local artwork; the exported artwork is also checked against the original named atlas symbol. Missing portraits leave text and selectable answers; an obsolete failed audio request cannot speak after the class has moved on.

**Reviewed browser captures:** [A a](docs/review/lesson-fixes/alphabet-A.webp), [W w during pronunciation](docs/review/lesson-fixes/alphabet-W-speaking.webp), [season question and choices](docs/review/lesson-fixes/question-saison.webp), [chat](docs/review/lesson-fixes/animal-chat.webp), [lion](docs/review/lesson-fixes/animal-lion.webp), [éléphant](docs/review/lesson-fixes/animal-elephant.webp), [poisson](docs/review/lesson-fixes/animal-poisson.webp). All ten animal clue screens were visually inspected. Running `npm run test:e2e -- tests/e2e/lesson-fixes.spec.ts` writes a fresh set under the OS temp directory `opencode/lf-lesson-fixes/`. Physical classroom speakers, projector and native educator review remain manual checks.

**Files in this fix:** `shared/{alphabet,animals,subjects,book}.ts`; `src/universe/{Art,BookStage}.tsx`, `src/universe/atlas.css`; `art/export-animals.ts`, `art/atlas-voice.ps1`; `public/atlas/animals/*.svg` (10), `public/audio/atlas/alphabet-mot-{0..25}.mp3`, `src/lib/atlasNarration.json`; `tests/lesson-fixes.test.ts`, `tests/e2e/lesson-fixes.spec.ts`; the seven review WebPs, `ASSET_MANIFEST.md`, `README.md` and this report. No runtime dependency, pairing protocol or rendering preset was changed.

## Phase 5 educational universe

### Final verification

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed strict TypeScript checking with no errors. |
| `npm test` | **43/43 passed**: 29 retained and 14 Phase 5 checks. Zero failed, cancelled or skipped; final run **2.558 s**. |
| `npm run build` | Passed TypeScript and Vite production bundling (1,891 modules). Vite still reports its size advisory for the lazy live-studio chunk, **984.80 kB minified / 271.33 kB gzip**. |
| `npm run test:e2e` | **58/58 passed in 4.9 min**, one Chromium worker, no retries or skips. **19 Phase 5** and all **39 prior scenarios**; 48 on the normal classroom listener and 10 on the explicitly enabled motion-pilot listener. |

The incoming local review build had **29 unit/integration** and **39 Chromium** scenarios, including the illustrated fix and the motion pilot. Phase 5 uses a real Accueil selection to enter the existing studio. The old studio scenarios now take that extra setup step, and open **Leçon** where a test needs private tools. The ten retained motion scenarios run on a separate opt-in server; no sensor permission is requested by the normal phone UI.

**Curriculum and interaction.** Verified the registry and articles, A–Z and number boundaries, all 88 discovery entries, every target in each book’s find/match pass, and both complete order sequences. Checked *après mardi* and *avant vendredi*, the four seasons, all seventeen body regions, delayed/stale choices, switching, preserving the mix, ending and restarting. Answers and audio never advance a page. Revisited the existing four-colour studio, including actual raycasts and the illustrated paper.

**Visual and device coverage.** Production Playwright Chromium with independently paired projector and phone contexts. The classroom is checked at 1280×720, 1366×768 and 1920×1080 in native fullscreen and windowed under each of the four quality preferences (24 portal/layout combinations), plus narrow 393×852 touch. The prior studio tests also cover 2560×1440. A first visual pass exposed a grid-track minimum that clipped the bottom shelf; the corrected layout fits all nine portals. Browser checks exercised a labelled body region with a touchpad drag and tap, interrupted the phone WebSocket, continued in the same book and returned to Accueil. A no-WebGL browser can use the atlas and still enter the illustrated colour studio. The full-body « les mains » callout played measurable local audio. With an undecodable clip and **no** French system voice, the word, replay and navigation remained available and the next clip played. A separate simulated local French voice covered the synthesis path and cancellation on mute.

**Production preview on 5187.** Both `/` and `/teacher` returned HTTP 200. A fresh classroom showed nine portals; a phone-sized browser followed the advertised non-loopback HTTP link (`isSecureContext === false`), joined on **Pavé tactile** and showed no **Mouvement** button. It opened **Les saisons** and advanced to **le printemps**. The projector then rendered « Bravo à toute la classe ! » at the atlas finale and « Bravo les artistes ! » at the studio finale. **Retour à l’accueil** brought both views back to the same paired room. No page or console errors during that run. These are browser contexts on the review computer, not physical phone or school-network evidence.

**Body-map regression and fix.** A 57-scenario run passed, but a subsequent shuffled face question exposed a decorative SVG line intercepting a click on another part (56 passed, one timeout). The trace identified the intercepting stroke. Only the native answer buttons now take pointer hits, and numbered labels are placed on the feature’s side in anatomical order. Block layout also keeps the complete label inside its SVG box. The added browser scenario visits **all 17** point-and-find questions, hit-tests the upper, centre and lower area of every offered button, submits a wrong choice, then alternates between the pictured part and its numbered callout for the correct choice. The four focused scenarios passed in **21.6 s**, including real local audio and both finale captions.

The review images (`accueil.webp`, `corps.webp`, `camille-question.webp`, `pad.webp` and four season views) are reproducible via `npm run test:e2e -- tests/e2e/atlas.spec.ts` in the OS temp directory under `opencode/lf5-review/`. Pairing codes are masked. The home design uses the existing rounded typography, original fox, three shelves, nine named portals and an original local landscape; the unavailable image service supplied no reference or final assets.

### Phase 5 performance

Headed Windows Chrome 158.0.8127.37, 1280×720, DPR 1, visible window with focus emulation, wake lock and native occlusion disabled. The book benchmark measures browser `requestAnimationFrame` intervals, not GPU submissions or end-to-end phone latency. The relative-motion workload uses the same paired Socket.IO path as the pad.

| Atlas workload, 8 s per sample | p95 interval | Maximum interval | Main-thread task time |
| --- | --- | --- | --- |
| Accueil, initial / follow-up | 10.2 / 10.3 ms | 14.2 / 14.8 ms | 159 / 185 ms |
| Camille, idle control | 10.2 ms | 12.0 ms | 119 ms |
| Camille with pad movement, initial / follow-up | 10.3 / 10.3 ms | **493.9 / 14.9 ms** | 282 / 342 ms |

The first moving-pointer sample had a substantial interruption. The follow-up added an idle body-page control and measured delivered pointer updates: **171 updates in 8.0 s**, longest update gap **48.5 ms**. All windows stayed visible, fetched no studio GLB and contained zero WebGL canvases; the long-task observer reported no ≥50 ms main-thread tasks. The original 493.9 ms interval was not reproduced; its cause is **unconfirmed**, not attributed to JS, the GPU or Wi-Fi. Include this case in the projector pilot.

In the separate **Balanced colour studio**, actual framebuffer submissions with pad movement held **39.98 / 40.01 fps** over two 12 s windows on Intel UHD. p95 was **30.1 / 30.2 ms**, maximum **31.0 / 30.9 ms**, at the original 25 draw calls / 89,348 triangles. These short captures are not sustained RTX or physical-projector results. Reproduce with `node scripts/measure-atlas.mjs <origin> <report.json>` and `node scripts/measure-performance.mjs <origin> <report.json> pad`.

### Phase 5 file inventory

| Area | Created or changed |
| --- | --- |
| Curriculum and rooms | New `shared/subjects.ts`, `shared/book.ts`; extended `shared/lesson.ts`, `shared/cueSheet.ts`, `shared/protocol.ts`, `server/{index,pointer,realtime,sessions}.ts`. |
| Classroom and phone | New `src/universe/{Accueil,Art,BodyMap,BookStage}.tsx`, `src/universe/atlas.css`, `src/teacher/BookGuide.tsx`; updated `index.html`, `src/classroom/{Classroom,StudioSettings,feedback}.tsx`, `src/studio/settings.ts`, `src/teacher/Teacher.tsx`, `src/lib/sound.ts`. |
| Art and speech | `art/{atlas-pictures.mjs,atlas-poses.js,render-atlas.mjs,atlas-lines.ts,atlas-voice.ps1}`, `public/atlas/`, `public/audio/atlas/`, `src/lib/atlasNarration.json`. No source studio plate, sculpt or original recording replaced. |
| Verification | New `tests/atlas.test.ts`, `tests/atlas-room.test.ts`, `tests/e2e/atlas.spec.ts`, `scripts/measure-atlas.mjs`; updated `tests/{lesson,direction,sessions,pointer}.test.ts`, `tests/e2e/{classroom,studio,direction,quality,motion}.spec.ts`, `tests/e2e/studioDevices.ts`, `playwright.config.ts`, `scripts/{measure-performance,review-studio,review-character,record-av,check-controller-tls}.mjs`. |
| Documentation | `README.md`, `ARCHITECTURE.md`, `ASSET_MANIFEST.md`, `TASKS.md`, `TEST_REPORT.md`. |

**Working tree at handoff:** `fix/illustrated-quality-mode` at `33f3cdd6a2358e354ff76158efcc5582d8bd00a7`. The listed Phase 5 changes, the earlier Illustré fix and the deferred Phase 4 work are local, with modified and untracked files and nothing staged. No branch or history changes were made.

**Still needed:** a native French educator’s pronunciation/word-picture review, back-row legibility and pacing with a real class, physical phone sleep/wake and touch on school Wi-Fi, and a sustained run on the actual projector, Intel UHD and MSI RTX 3050 computer. The illustrated atlas uses baked Ludo poses and playback indication; the live articulated painting performance belongs to the colour studio. The application remains a single-process, in-memory classroom service.

## Phase 4 wireless motion controller

Review build on top of the uncommitted illustrated fix. The incoming baseline was **13/13 unit/session and 29/29 production Chromium**. Production code listens to the phone’s actual `deviceorientation` event. Only the automated tests supply synthetic poses. No physical phone, school access point or projector was available for this review.

### Controller checks

| Layer | Result and evidence |
| --- | --- |
| Pure rules and geometry | **18/18**: six lesson, five direction/audio, one room lifetime/privacy, six calibrated mapping tests. Mapping covers arbitrary neutral heading/pitch, both directions across 0°, sensitivity, dead zone, damping at different intervals, both inversions, saturation, recenter, both landscapes and invalid input. |
| Sensor lifecycle | **6/6** with a deterministic event/clock/permission host. Explicit/implicit permission, denial/exception, late grant after exit, duplicate enable, no valid measurements, loss of data, retry, screen rotation and hiding the page. Verified listener/timer release, aim-only output and stationary heartbeat. |
| Real Socket.IO | **5/5**, including four new pointer integrations: teacher ownership and finite unit ranges; an outbound rate-limited burst with its trailing point; point-at-press, expiry, duplicate suppression and pad handoff; a new screen/teacher transport rejecting the previous press. `npm test`: **29 passed, zero skipped** across these three layers. |
| Production browser suite | **39/39 passed in 4.4 min**, one Chromium worker, no retries or skips. All 29 earlier scenarios plus ten motion scenarios. A paired phone selected and painted in Low, Balanced, High and Illustrée, including an inset/resized classroom, fullscreen, an artificially delayed GLB and forced context loss. A touch that started over blue and ended with the wrist aimed at green selected **blue once**. Denial, missing API, HTTP, silence, mode exit, rotation and Wi-Fi rejoin exercised the fallback without re-pairing. |
| TypeScript and packaging | `npm run typecheck` and `npm run build` passed. The teacher JS chunk is **30.38 kB minified / 10.73 kB gzip**. No classroom renderer or GLB was fetched on the motion route. Vite’s existing size advisory is for the classroom-only live chunk. |
| HTTPS transport | Tested development **and** production with a certificate whose SAN included this machine’s LAN address, an ephemeral issuer trusted explicitly by the Node test client, and default hostname/certificate verification. Both served `/` and `/teacher`, advertised HTTPS, paired two clients over HTTPS polling, upgraded both to WSS and delivered a known absolute aim point. No CA was installed system-wide or on a phone. Reproduce with [the LAN guide](README.md#trusted-https-for-a-lan-phone) and `scripts/check-controller-tls.mjs`. |
| Actual HTTP LAN origin | A separate Chromium phone-sized context opened the advertised, non-loopback HTTP QR URL. `isSecureContext` was false; the paired controller displayed **Connexion HTTPS requise** and offered the pad. Loopback HTTP in the automated test runner is *not* evidence of secure LAN access. |

**How to reproduce:** `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`. The production browser suite owns port 4179. The motion-only scenarios can be selected with `npm run test:e2e -- tests/e2e/motion.spec.ts`. They use the real classroom, teacher route, Socket.IO transport and renderer hit paths. The mocked permission function checks user activation and argument count. A separate Chromium DevTools orientation override supplies browser-delivered events without a page-level sensor shim. Both methods simulate hardware.

**UI evidence:** the motion tests write `phone-ready.png`, `illustrated-aim.png` and `need-https.png` to the OS temp directory under `opencode/lf4-review/`. The room code is masked. The 393×852 ready view shows the live aim guide, recenter, spotlight, master volume/mute and a bottom thumb button. Narrow portrait (320×568) and landscape (844×390, after recalibration) retained an on-screen trigger without horizontal scrolling. A fresh production join page rendered its French heading without a framework overlay or console issues. The previously open preview tab logged transient polling failures while the in-memory server was deliberately restarted.

**Failures found during regression.** The first full run passed 35/39. A fast reconnect could reset the server to centre while the screen still held the previous touchpad position. Detachment now sends an explicit idle **with the new origin**; an ordinary mode switch hides the pointer **without** resetting touchpad position. Three other failures were observation races/assumptions: the old pause test captured the percentage before the projector had drawn its paused frame; a landscape layout check expected a ready trigger after rotation and stopping its own sensor; a virtual-device test required more angular precision than Chromium delivered. The checks now wait for the actual paused frame before comparing the *same* frozen percentage, recalibrate after rotation, and assert the highlighted pictured pot and the exact selected colour. All four scenarios passed twice consecutively (8/8) after the corrections. No original scenario or equality check was removed.

### Motion pointer performance

Matched **1280×720**, DPR 1, Balanced, Intel UHD/ANGLE D3D11, headed Chrome 158.0.8127.37. The pre-Phase-4 illustrated-fix build received relative deltas; the final build received absolute positions following the same path, submitted every 34 ms from a paired socket. Two 12-second samples per build after 3 seconds of warm-up, with focus, wake lock, unchanged drawing buffer and no hidden edges. Intervals measure actual default-framebuffer submissions, **not** sensor-to-photon latency.

| Build / input | FPS (runs 1 / 2) | p95 interval | Longest interval | Main-thread task time per 12 s |
| --- | --- | --- | --- | --- |
| Before / relative | 40.00 / 40.03 | 31.6 / 33.1 ms | 35.7 / 34.7 ms | 869 / 793 ms |
| After / absolute | 39.99 / 40.02 | 33.3 / 25.6 ms | 34.2 / 26.4 ms | 1229 / 1185 ms |

Both draws remained at **25 calls / 89,348 triangles**. Main-thread time was higher in the final samples; the short runs do not establish its cause or a sustained classroom frame rate. No final sample exceeded 1.5× Balanced’s 25 ms target. An intermediate build had one **38.5 ms** interval. The historical Phase 3 **429.3 ms speech / 438.0 ms pointer** outliers below are from a different run; this review neither reproduced nor explains them. To repeat the focused workload against a running build, use `node scripts/measure-performance.mjs <origin> <output.json> pad` or `aim`. The phone reads sensors locally; there is no 3D object, mixer or second connection on the controller.

The separate two-browser throughput check generated **389 synthetic readings in 3,111 ms**. It saw **92 outgoing aim packets (29.6/s)** and **77 projected updates (24.8/s)** after coalescing/volatile delivery. Each aim payload contained only bounded `x,y`; movement produced no lesson progression. This measures software under local test conditions, not physical Wi-Fi jitter or wrist-to-screen latency.

**Remaining physical checks:** On a trusted school LAN, pair a real iPhone/Safari and Android/Chrome, verify browser permission and certificate trust, aim at all four pots with a comfortable grip, hold still, rotate, sleep/wake and recover from Wi-Fi loss. Assess drift, smoothing and button reach with a teacher; check back-row visibility, projector scaling and frame gaps on the MSI RTX 3050 and on Intel UHD. Relative orientation is not optical tracking: a change of grip, seat or sensor drift can require **Recentrer**. A browser that omits yaw or stops delivering valid events cannot continue wrist pointing; the touchpad remains available.

### Phase 4 file inventory

| Area | Added or modified |
| --- | --- |
| Teacher | New `src/teacher/motion/mapping.ts`, `src/teacher/motion/sensor.ts`, `src/teacher/MotionPanel.tsx`; updated `Teacher.tsx`, `Touchpad.tsx`, `teacher.css` in `src/teacher/`. |
| Projector | `src/classroom/Pointer.tsx`, `src/classroom/classroom.css`. The existing live/illustrated target implementations and lesson reducer are used as-is. |
| Transport and startup | `shared/protocol.ts`, new `server/pointer.ts`, `server/realtime.ts`, `server/sessions.ts`, `server/index.ts`. |
| Verification | New `tests/mapping.test.ts`, `tests/sensor.test.ts`, `tests/pointer.test.ts`, `tests/e2e/motionDevice.ts`, `tests/e2e/motion.spec.ts`, `scripts/check-controller-tls.mjs`; updated `tests/e2e/direction.spec.ts`, `scripts/measure-performance.mjs`, `playwright.config.ts`, `package.json`. The loopback test server has its own environment, independent of the LAN TLS setup. No dependency added. |
| Guides | `README.md`, `ARCHITECTURE.md`, `TASKS.md`, `TEST_REPORT.md`. |

## Illustrated mode and graphics switching

**Bug-fix baseline:** `fix/illustrated-quality-mode` was created from the clean published Phase 3 documentation checkpoint [`33f3cdd`](https://github.com/Hedi808/Ludo_Frensh/commit/33f3cdd6a2358e354ff76158efcc5582d8bd00a7). Before source edits, typecheck and production build passed, as did **13/13 unit/session tests and 17/17 browser tests** (1.5 min). The existing illustrated test used the keyboard pot button and the **La toile** caption; it did not click the pictured paper.

**Reproduction.** At 1280×720, start discovery, open the painting demonstration, select **Illustrée**, and click the blue pot. Clicking the centre of the illustrated paper left its accessible description at `Toile : à peindre`; clicking **La toile** immediately changed it to `Toile : bleu`. Playwright input and Chrome DevTools hit inspection showed the paper resolved to the noninteractive `.stage-world`. There was no hidden WebGL canvas. The pot body resolved to the nameplate’s rectangular `::before` extension: it missed part of the lid and also selected blue in empty space beside it. The phone had the same gap: it could activate a `data-remote` button or raycast a real canvas, but neither existed at the paper coordinates.

**Fix.** The pictured pots and paper now have shaped native labels associated with the existing classroom buttons. Their SVG paths follow the 1920×1080 plate in the same transformed lens; only their painted silhouettes accept input. Mouse, touch and remote picks use the same button, disabled state and lesson command as keyboard activation. Low, Balanced and High already picked the physical objects via Three.js; those raycasts now activate the same controls. No change was required to the reducer, server, pairing protocol, audio or animation clock.

The selector previously remounted the whole surface even when reselecting the current preset, and marked a requested 3D quality active before the first frame. Now only the live layer is replaced when necessary. The illustrated layer remains usable until the room image and live cast are ready; obsolete readiness/failure callbacks cannot select a different renderer. Settings distinguish the requested preset, the active mode and a fallback diagnostic. The existing live cadences (Low 22, Balanced 40, High 60 Hz), adaptive DPR and illustrated speech/paint presentation are preserved.

### Regression results

| Check | Result |
| --- | --- |
| Commands | `npm run typecheck`, `npm test` (**13/13**), `npm run build` and `npm run test:e2e` (**29/29**, one worker, 3.5 min) passed. All 17 original E2E scenarios ran. Vite retains its size advisory for the lazy live chunk. |
| Low, Balanced, High, Illustrée | **Each passed:** rouge, bleu, jaune and vert selected from the artwork; highlighted nameplate, phone and server agreed. Direct or remote application produced the expected pigment in an actual sampled canvas pixel. Each pick emitted one command; changing pigment left the preceding take intact. Pause/resume, speech, mute/stop, skip, navigation and restart passed in all four. |
| Active switching | Started from High **and** Illustrated, began switching during partial application, and held the stroke from the phone. Low → Balanced → High → Illustrated → Low preserved pigment, take number, elapsed time and step. Resume, repaint and reselecting the current quality passed without a reload, replacement controller or duplicate apply. |
| Phone and layout | Four modes × **1280×720, 1366×768, 1920×1080, 2560×1440** × windowed/native Fullscreen API = **32** checks of zero scroll, exposed controls, object selection and a remote sheet tap. Illustrated retry/correct answers worked after a dropped controller WebSocket; the phone could not click through a setup dialog. Existing QR, manual pairing, ownership and fullscreen denial tests also passed. |
| Loading, failure and diagnostics | Held the GLB request open, painted using the visible illustration, changed the requested preset, then released the load. Also deliberately lost a live WebGL context and painted a different colour in automatic fallback. DevTools found no warnings/errors on the ordinary illustrated path; the plate and local voice loaded without a renderer chunk or GLB on illustrated startup. During the intentional context-loss test only, Three’s teardown can warn that `WEBGL_lose_context` is unavailable on the already-lost context. |

**Visual evidence:** [High: blue take paused at 62% of its clock](docs/review/illustrated-fix/high-held.webp) → [Illustrée: same held take](docs/review/illustrated-fix/illustrated-held.webp). [Direct green repaint on paper](docs/review/illustrated-fix/illustrated-repaint.webp) · [Green result retained in Low](docs/review/illustrated-fix/low-restored.webp) · [Active quality selector](docs/review/illustrated-fix/quality-selection.webp).

These are Chromium browser and touch-emulation results on the Windows Intel UHD system. Physical Safari/iPhone, Android/Chrome, classroom projector/speakers, school Wi-Fi and the MSI RTX 3050 laptop remain manual checks. This pass did not benchmark frame rate or change the published Phase 3 checkpoint below.

## Phase 3 · character and sound review

**Published V0.3 candidate:** [`phase3/character-and-sound`](https://github.com/Hedi808/Ludo_Frensh/tree/phase3/character-and-sound) at [`819976a095dac0400be303bf3013520a502d74f3`](https://github.com/Hedi808/Ludo_Frensh/commit/819976a095dac0400be303bf3013520a502d74f3).

Baseline: before Phase 3 began, the clean local and remote Phase 2 branch both pointed to `40de7584d0c56a9ae8c739ab7ac176c8d3cc1fd5`. The original 8 unit/session tests and 12 production Chromium tests passed (48.6 s for the browser suite). The baseline motion recording showed a fixed mouth through speech, a moving shoulder but no independent wrist, and a travelling dab rather than physical contact. The useful parts were the teacher’s immediate control, the original sculpt, the server-synchronized stroke and the illustrated fallback.

**Start the review with [Ludo speaking and painting with sound (9.37 s)](docs/review/phase3/speech-and-stroke.webm).** The tab picture and classroom digital output were recorded together. Watch the chin during the pause between the two greeting phrases, then the pickup, contact and lift on the apple. This take uses the same word and shape as the V0.2 motion review.

### Post-push regression results · 2026-12-02

The four commands below were rerun on the published code at `819976a` using Windows, Node 24.22.1 and Playwright 1.65.2. The benchmark and recordings below are the checkpoint’s existing evidence.

| Check | Phase 3 candidate `0.3.0-dev.0` |
| --- | --- |
| Types and build | `npm run typecheck` and the standalone `npm run build` passed. The E2E pretest also rebuilt successfully. All 34 `public/` files matched `dist/`. Vite’s size advisory remains on the lazy live chunk: **984.88 kB minified / 271.36 kB gzip**. |
| Reducer, direction, audio envelope and sessions | `npm test`: **13/13 passed; zero skipped.** Covered priorities, answer-neutral gaze, speech bursts and silence, mix validation, pause/resume at the held stroke offset, real Socket.IO pairing, single-controller ownership and playback status cleared on screen detachment. |
| Production Chromium | `npm run test:e2e`: **17/17 passed in 1.5 min**, one worker. All 12 baseline scenarios ran alongside five character/audio scenarios. Tests exercised live output, replay, duck/recovery, all four faders, stop/mute, suspension and failed decode; changing pigment mid-stroke; pausing/skipping praise; restarting painting; consecutive sessions; reconnect without stale feedback; illustrated and OS-reduced-motion modes. |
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

High paint showed a **179.0 ms** gap (V0.2: **183.9 ms**). The navigation-to-first-live-frame markers were **779 → 773 ms** Balanced, **628 → 596 ms** High and **599 → 608 ms** Low. Each is one local navigation per preset, not a startup distribution. Keep Low and Illustrated available; neither these measurements nor the four layout checks establish multi-hour or physical-projector performance.

#### Review of the long Balanced intervals

In the [published samples](docs/review/phase3/benchmark-after.json), speech repeat 2 had a **429.3 ms** maximum between WebGL submissions (p95 **33.3 ms**); pointer repeat 1 had a **438.0 ms** maximum (p95 **25.6 ms**). The other repeats peaked at **35.5 ms** and **34.1 ms**, respectively. Both affected windows stayed visible at 1280×720 with zero recorded visibility transitions. These gaps are not measurements of audio dropout, phone latency or how long the physical projector held a frame.

Balanced requests updates on a 25 ms timer. Delayed timer/frame callbacks from browser or OS scheduling, a main-thread long task (including garbage collection or layout), or a compositor/GPU-driver wait could each delay the next submission. On the pointer path, style updates precede hit-testing; on the speech path, replay replaces the audio source but normally reuses the decoded clip and envelope. A cold decode alone is a weak explanation for a second warmed speech sample and a separate pointer-only gap. Mean pose work in those two windows was **0.047 ms/frame** for speech and **0.044 ms/frame** for the pointer. The file contains window totals, not timestamped task or GPU timings, so the cause remains open.

**Follow-up if reproduced:** on the projector computer, repeat the same Balanced workloads at the same buffer size and record a Chrome Performance trace. Align the gap with timer delivery, main-thread tasks/GC/layout and compositor activity before changing renderer or audio code.

### Reproduce the Phase 3 review

Run `npm run typecheck`, `npm test`, then `npm run test:e2e` (production server on 4179). To repeat the evidence pass, start a separate production server, then use `node scripts/review-character.mjs http://localhost:5185`. Use `node scripts/measure-performance.mjs <origin> <report.json>` sequentially for the two checkouts under the same conditions; `node scripts/compare-performance.mjs <before.json> <after.json>` prints the paired tables and rejects a mismatched buffer/visibility run. `powershell -NoProfile -File scripts/check-native-window.ps1 -Origin http://localhost:5185 -OutputDir docs/review/phase3` verifies the OS window. Screen recordings and measurement files are not shipped to students.

`node scripts/record-av.mjs http://localhost:5185` reproduces the combined A/V example and greeting trace using a dedicated Chrome classroom tab and its digital mixer. It does not use the microphone or capture a monitor.

### Physical review still needed

- [ ] **Classroom projector:** enter fullscreen locally, select a pot from the phone, and exit with physical Escape. Check back-row readability and brush contact. Run a full lesson on the oldest target computer and note any visible speech or pointer stalls.
- [ ] **Physical iPhone / Safari:** on school Wi-Fi, test QR and manual pairing, one-handed touchpad selection in fullscreen, sleep/wake and reconnect.
- [ ] **Physical Android / Chrome:** repeat the same pairing, selection and recovery checks. Record phone, OS and browser versions for both; the automated phone checks used Chromium emulation.
- [ ] Have a **French-speaking educator** review wording, pronunciation and repetition pace, and listen on the intended speakers for voice/effects balance from the back row. Digital output measurements do not establish classroom intelligibility. Review system-voice distribution terms before commercial use.

### Checkpoint disposition

**Committed and pushed.** Before this documentation reconciliation the working tree was clean. The local branch tracked `origin/phase3/character-and-sound` with zero commits ahead or behind. `git ls-remote` independently confirmed the same `819976a` on GitHub. Its original subject is `Complete Phase 2 - 3D Interactive Classroom`; the parent is the actual V0.2 checkpoint, and the changes introduce the Phase 3 rig, speech animation and mixer. The subject is retained in Git history.

The local and published `phase2/living-studio` and `main` refs remain at `40de7584d0c56a9ae8c739ab7ac176c8d3cc1fd5` and `321f45c7b05b4d9113754b2f93651d063a85338b`, respectively. This is a verified **candidate**; the physical classroom and educator checks above remain open.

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
