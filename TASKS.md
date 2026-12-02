# First milestone — Les couleurs

- [x] Inspect repository, load design/game/React/testing skills, verify both browser MCPs, and actually export a scripted Blender GLB.
- [x] Plan the studio, lesson loop, remote controls, pairing and two-client tests. Document image generation failure and Blender alternative.
- [x] Author and render the original studio, Ludo, paint pots, and local pronunciation assets.
- [x] Implement authoritative lesson state, session creation, manual/QR pairing, and reconnect.
- [x] Build classroom, activity feedback, celebrations, and teacher controller with touchpad.
- [x] Test independent clients, rendered views, blocked audio, disconnection, and reset. Refine findings.
- [x] Finish reproducible run instructions, architecture, and status.

## Verification record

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

## V0.1 checkpoint

- Verified a clean `npm ci` from the release files, followed by type checking, all 6 lesson/session tests, the production build and all 5 independent-client browser scenarios. Also paired a phone-sized Chrome client to the running development server via the advertised LAN origin.
- Resolved the `ws` advisory [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) by pinning the affected `engine.io-client@6.6.8` dependency to the same patched `ws@8.23.1` already used by the server. The resulting lockfile passed `npm audit` with zero reported vulnerabilities. Revisit the scoped override when upgrading Engine.IO.
- Verified the self-contained mascot GLB and the twelve MP3 streams. Kept the Blender source, voice-generation script, production plates, model and project docs. Release screenshots are in [`docs/screenshots/`](docs/screenshots/); the phone capture masks its class code.

## Next: one real classroom pilot

- [ ] Scan the printed-on-screen QR with a physical iPhone and Android phone on the school Wi-Fi. Check the school firewall, device sleep/wake and actual wireless range.
- [ ] Check word size, colour discrimination and the volume of French consonants from the back row with the intended projector and speakers.
- [ ] Have a French-speaking teacher approve the examples and pacing; replace the **temporary synthesized voice** with recorded narration before a wider release.

No image-generation credential is needed to run or extend this slice. A server restart intentionally ends its in-memory sessions; no student data is collected.
