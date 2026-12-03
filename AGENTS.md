# Working on LudoFrench

The classroom is a teacher-led group experience. Keep teaching prompts private to the phone; no student identities, timers or automatic lesson progression.

- `shared/lesson.ts` is authoritative. Add validated commands and pure state transitions there. Never advance a lesson from a renderer or animation callback. Socket membership, role binding and resume credentials stay server-side.
- Phase 3 has three independent clocks: server-anchored lesson/paint time, local pose interpolation, and the current Web Audio source’s clock. Use `shared/cueSheet.ts` for live performance beats and `src/studio/direction.ts` for priorities. Never replay one-shots from a rejoin snapshot. Never infer a correct pot’s location for an unanswered question.
- Keep Phase 3 on its published branch, `phase3/character-and-sound`; the [verified checkpoint](TEST_REPORT.md#checkpoint-disposition) is the V0.3 candidate. See [animation/audio contracts](ANIMATION_AUDIO.md) before modifying a pivot, voice, sound bus or painting timeline.
- `src/studio/` is a lazy classroom-only dependency. Do not import Three, Fiber, the GLB or the audio mixer into the teacher route. Use refs for frame-rate transforms. Keep semantic label buttons in both render modes.
- `blender -b --python-exit-code 1 -P art/studio.py -- --live` builds the current articulated cast and its studio plates. Do not replace `art/ludo.glb` or the V0.1 plates when rebuilding live assets. Review any camera change against the rendered room, collision proxies and printed labels together. Narration is generated separately by the local scripts under `art/`.
- Fullscreen is a local browser operation. Derive native state from the DOM, distinguish viewport fallback, and keep the local control off the remote allowlist.
- Verification: `npm run typecheck`, `npm test`, `npm run test:e2e`. The browser suite starts its own production server on 4179. `scripts/review-character.mjs` captures motion and mixer output; `scripts/measure-performance.mjs` samples each renderer under matched workloads; `scripts/check-native-window.ps1` checks the standalone Windows Chrome window. Do not publish live room codes, private IP addresses or browser profiles in review images.
- V0.2 belongs on `phase2/living-studio`. Preserve `main` at the V0.1 checkpoint unless the owner separately authorizes a merge. Never force-push a checkpoint.
