# Working on LudoFrench

The classroom is a teacher-led group experience. Keep teaching prompts private to the phone; no student identities, timers or automatic lesson progression.

- `shared/lesson.ts` is authoritative. Add validated commands and pure state transitions there. Never advance a lesson from a renderer or animation callback. Socket membership, role binding and resume credentials stay server-side.
- `src/studio/` is a lazy classroom-only dependency. Do not import Three, Fiber, the GLB or the audio mixer into the teacher route. Use refs for frame-rate transforms. Keep semantic label buttons in both render modes.
- All procedural assets are reproducible with Blender. `blender -b --python-exit-code 1 -P art/studio.py -- --live` builds Phase 2. Do not replace `art/ludo.glb` or the V0.1 plates when rebuilding live assets. Review any camera change against the photographed room, collision proxies and printed labels together.
- Fullscreen is a local browser operation. Derive native state from the DOM, distinguish viewport fallback, and keep the local control off the remote allowlist.
- Verification: `npm run typecheck`, `npm test`, `npm run test:e2e`. The browser suite starts its own production server on 4179. `scripts/review-studio.mjs` samples the headed render loop; `scripts/check-native-window.ps1` checks the actual standalone Windows Chrome window. Do not publish live room codes, private IP addresses or browser profiles in review images.
- V0.2 belongs on `phase2/living-studio`. Preserve `main` at the V0.1 checkpoint unless the owner separately authorizes a merge. Never force-push a checkpoint.
