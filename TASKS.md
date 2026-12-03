# LudoFrench checkpoints — Les couleurs

## V0.3 candidate · Phase 3 branch checkpoint

- [x] Verify `40de758`, create the local Phase 3 branch, capture V0.2 motion and run its 8 + 12 baseline tests.
- [x] Export and inspect face, tail, foot and brush-hand pivots; correct the wrist origin and verify fixed-length contact on all four reliefs.
- [x] Implement playback-driven speech, the classroom mix, local voice catalogue and teacher-controlled calm/skip. Preserve offline pronunciation and original recordings.
- [x] Exercise interruptions, reconnect, reduced motion and illustrated mode in production browsers. Final build: 13/13 lesson/direction/session tests and 17/17 production Chromium scenarios passed.
- [x] Compare the same apple mid-stroke, capture synchronized picture/sound and the phone controls, verify standalone fullscreen, and measure 18 matched windows per revision. Record CPU/geometry deltas, the long intervals and the [remaining classroom checks](TEST_REPORT.md#physical-review-still-needed).
- [x] Verify the published checkpoint on [`phase3/character-and-sound`](https://github.com/Hedi808/Ludo_Frensh/tree/phase3/character-and-sound): [`819976a095dac0400be303bf3013520a502d74f3`](https://github.com/Hedi808/Ludo_Frensh/commit/819976a095dac0400be303bf3013520a502d74f3). The commit contains Phase 3 character and sound work; its original subject refers to Phase 2. See [checkpoint verification](TEST_REPORT.md#checkpoint-disposition).
- [ ] Complete the [physical classroom pilot](#next-one-real-classroom-pilot) and record any visible interruptions on the target projector computer.

## V0.2 — Phase 2 branch checkpoint

- [x] Baseline code/asset audit; capture V0.1, run its 6 unit/integration and 5 browser tests, branch locally from the published checkpoint.
- [x] Diagnose native fullscreen separately from viewport mode. Verify actual standalone Windows Chrome window bounds, missing browser bars and OS Escape; cover forbidden embeds and rejected requests.
- [x] Replace the website frame with a slate, live fox, easel, pigment reliefs and workbench. Check all four required projector resolutions, windowed and native.
- [x] Create Blender runtime assets, rigid pivots, matching illustrated set, portable softbox reflections and four quality choices. Verify WebGL2 absence and context loss.
- [x] Connect local and phone raycasts, real painting, pause/repeat/reset, revision, answer hiding and interruptible audio to the authoritative lesson state.
- [x] Run Phase 2 integration/browser checks, compare rendered evidence, record measured GPU performance and document asset provenance.
- [x] Verify the release files from a clean lockfile install: TypeScript and production build passed; 8/8 lesson/session tests and 12/12 Chromium scenarios passed. Review assets and run the redacted credential scan.
- [x] Keep the V0.2 checkpoint on [`phase2/living-studio`](https://github.com/Hedi808/Ludo_Frensh/tree/phase2/living-studio), with the V0.1 commit preserved on `main`. See [test results and fullscreen evidence](TEST_REPORT.md).
- [ ] Run the physical classroom pilot below and record the devices, software versions and findings.

## V0.1 record

- [x] Inspect repository, load design/game/React/testing skills, verify both browser MCPs, and actually export a scripted Blender GLB.
- [x] Plan the studio, lesson loop, remote controls, pairing and two-client tests. Document image generation failure and Blender alternative.
- [x] Author and render the original studio, Ludo, paint pots, and local pronunciation assets.
- [x] Implement authoritative lesson state, session creation, manual/QR pairing, and reconnect.
- [x] Build classroom, activity feedback, celebrations, and teacher controller with touchpad.
- [x] Test independent clients, rendered views, blocked audio, disconnection, and reset. Refine findings.
- [x] Finish reproducible run instructions, architecture, and status.

### V0.1 verification record

| Check | Result |
| --- | --- |
| Environment | Windows; Node 24.22.1, npm 11.19.1, Blender 5.3.0. An actual scripted mesh export produced a valid GLB. Both requested browser MCPs responded. |
| Build and rules | `npm run build` passed strict TypeScript checking and Vite production bundling. `npm test`: 6/6 passed, including real server/socket pairs and single-controller ownership. |
| Independent clients | `npm run test:e2e`: 5/5 production-browser scenarios passed. QR pixels decoded to the actual join URL; invalid and valid manual codes tested. |
| Lesson and controls | Four words and all activity rounds; private prompts, playback, retry, correct choice, reveal, next/previous, chapter jump, fullscreen, celebration, cancel/confirm restart and leave verified. |
| Touch and audio | Real Chromium touch events moved the cursor to a projected pot; a tap selected it. Spotlight, mute/volume, local audio activation after reload, MP3 fetch/decode and playback-driven feedback verified. |
| Recovery | Dropped the live WebSocket and verified automatic rejoin without reload. Reloaded both clients separately; the same code and lesson returned. Missing classroom disables remote commands. |
| Layout and console | 1440×900, 1280×720, 1024×768, 1920×1080, 844×390 and 393×852; no horizontal overflow, blank view or framework overlay. Main production flows completed without application console warnings/errors. Reduced motion checked. |
| MCP cross-check | Playwright classroom plus Chrome DevTools phone emulation. The phone browser reached the advertised Wi-Fi IP, paired, and advanced the separate classroom browser. This was device emulation, not a physical phone test. |

During development a hook-signature change left one hot-reloaded tab stale. A clean reload restored its session. Development pages now reset their component state on Fast Refresh and dispose replaced socket instances; the production build has no HMR runtime.

### V0.1 checkpoint

- Verified a clean `npm ci` from the release files, followed by type checking, all 6 lesson/session tests, the production build and all 5 independent-client browser scenarios. Also paired a phone-sized Chrome client to the running development server via the advertised LAN origin.
- Resolved the `ws` advisory [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) by pinning the affected `engine.io-client@6.6.8` dependency to the same patched `ws@8.23.1` already used by the server. The resulting lockfile passed `npm audit` with zero reported vulnerabilities. Revisit the scoped override when upgrading Engine.IO.
- Verified the self-contained mascot GLB and the twelve MP3 streams. Kept the Blender source, voice-generation script, production plates, model and project docs. Release screenshots are in [`docs/screenshots/`](docs/screenshots/); the phone capture masks its class code.

## Next: one real classroom pilot

- [ ] Pair a physical iPhone (Safari) and Android phone (Chrome) by QR and by manual code on the school Wi-Fi. Check the firewall, one-handed touchpad input, sleep/wake and reconnection at classroom distance.
- [ ] Check word size, colour discrimination and the volume of French consonants from the back row with the intended projector and speakers.
- [ ] Have a French-speaking teacher approve the examples and pacing; replace the **temporary synthesized voice** with recorded narration before a wider release.
- [ ] On the actual projector, enter fullscreen locally, exit with Escape, and retry a remote selection. Run a full lesson on the oldest target computer and compare Balanced, Low and Illustrated.

No image-generation credential is needed to run or extend this slice. A server restart intentionally ends its in-memory sessions; no student data is collected.
