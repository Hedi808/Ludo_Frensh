# Architecture

## Phase 3 performance direction

The existing teacher/screen session and reducer still decide lesson state. Additive validated commands set the four mix values, calm preference and optional music; `skip` is ephemeral. A successful command may produce a semantic beat through `shared/cueSheet.ts`. The server sends the snapshot before its cues. Rejoining sends a snapshot without regenerating beats, narration or rewards. `audio:speaking` is an edge-triggered boolean accepted only from the bound classroom screen and cleared on detachment. No frame data or PCM crosses the connection.

`feedback.tsx` consumes live views and cues in socket order so an interruption invalidates even an unresolved audio decode. React subscribes to actual voice edges; R3F samples the local envelope and the lesson clock on its bounded frame loop. `direction.ts` decides intent, `actor.ts` composes the joints, and `brushWork.ts` solves the reach. Illustrated mode uses the same stroke timing and speech indicators. Only the classroom imports the mixer and voice catalogue; only live rendering imports Three. [Detailed hierarchy and lifecycle](ANIMATION_AUDIO.md).

```text
classroom /                     one HTTP origin                     phone /teacher
React HUD + R3F / illustrated   ← Socket.IO / in-memory room →      React remote + pad
Web Audio mixer                 authoritative lesson reducer       no audio playback
```

**One process, two surfaces.** `server/index.ts` attaches Socket.IO to the HTTP server. In development Vite runs as middleware; production serves `dist`. The routes load separate UI bundles. QR encoding is lazy-loaded only when pairing opens. No database, user records, external fonts, or runtime art-generation service.

## Ownership

- `shared/lesson.ts`: vocabulary, teacher prompts, ten steps, four activity rounds, input validation and pure progression rules. A command returns a new serializable state and, when needed, one-shot cues. Restart preserves audio settings and pairing.
- `shared/protocol.ts`: typed join, command, snapshot, pointer and cue contracts. The full snapshot is small enough to avoid a patch protocol.
- `server/sessions.ts`, `server/realtime.ts`: cryptographically generated six-digit room codes and per-role resume secrets. Only a socket bound to a room can send commands. One active screen and teacher. Teacher claims use the displayed code; competing phones cannot take over an active teacher. Failed code attempts are throttled. Secrets are not broadcast to peers.
- `src/lib/room.ts`: per-tab resume ticket in `sessionStorage`; joins on every transport connect, disables offline commands and applies a fresh snapshot. No queued offline navigation. Explicit disconnect releases the phone. On server restart the classroom creates a new session; the teacher rejoins using its new code.
- `src/classroom/`: separate stage, palette, path, pairing dialog, pointer and feedback. No renderer-owned progression. `src/lib/sound.ts` decodes local MP3 buffers only after a classroom gesture; one mixer enforces volume, interruption and mute. Remote commands with locked audio surface a local activation button.
- `src/teacher/`: join form, private lesson guidance, remote tools and relative touchpad. Native dialog confirmation for destructive navigation. The projector never sees the teacher’s notes.

## Messages

| Input | Server behaviour | Visible result |
|---|---|---|
| `room:join` | Create/resume screen or claim/resume teacher; acknowledge ticket + view | Both clients see actual presence and current step |
| `command` | Validate, reduce once, broadcast `view`, then transient `cue` | Navigation, reveal, retry, correct, mute, spotlight, restart |
| `pointer:move` | Clamp normalized deltas; volatile latest coordinates to screen | Cursor moves independent of React rendering |
| `pointer:tap` | Send current coordinates to screen | Hit-test allowlisted lesson buttons or raycast live pot/sheet proxies; setup dialogs excluded |
| `audio:ready` | Accept readiness only from classroom socket | Remote knows if a local audio gesture is needed |
| `audio:speaking` | Accept playback transitions only from the bound screen | Phone reports an active classroom voice; no audio renderer on the remote |
| `room:leave` / disconnect | Notify peer, clear abandoned spotlight; retain lesson | Controls reflect availability; reconnect rehydrates without replaying sounds |

## Lifetime and limits

No persistent student or lesson analytics. Rooms expire 90 minutes after both peers disconnect. This is a single-node classroom service, intentionally not a multi-tenant internet deployment. The QR encodes the configured public origin or a LAN-reachable hostname, never a resume secret. Use HTTPS at a reverse proxy for hosted use.

## V0.1 renderer (historical)

The fixed teaching camera needs no physics or orbit control. Blender bakes original geometry, materials and soft shadows into an introductory studio plate, four word-specific teaching plates and four transparent swatches. During discovery the fox turns towards the easel, the brush tip matches the word, and the painting becomes an apple, sky, sun or leaf. Only the current plate is requested. The complete opening studio image is about 100 KB; the four transparent pots total about 31 KB. The Draco-compressed GLB is an authoring handoff; it is **not** sent to the browser. DOM overlays retain accessible text, keyboard focus, smooth CSS interaction, and reduced-motion support. A future live R3F scene can consume the same state/cue interface without changing the classroom protocol.

The phone batches relative pointer movement at up to ~30 Hz. Pointer pixels update through CSS properties on the classroom overlay rather than rerendering the lesson. Page exit releases its socket; returning from a browser back/forward cache reconnects. Join acknowledgements are idempotent for the already-bound client. A transport interruption triggers a fresh snapshot rather than replaying commands from the outage.

## Phase 2 — live presentation

The previous renderer description records the V0.1 baseline. The new default is **balanced live 3D**, with the matching illustrated set already visible while the renderer/GLB load. `StudioSurface` owns capability checks, a renderer error boundary, context-loss recovery and local quality choice. `LiveStudio` owns an orthographic R3F canvas, local meshopt decoder, runtime materials, studio lighting, semantic proxies and render instrumentation. The room shell is a lens-matched Blender render; the fox, easel, stool, artist palette, paint pots and painted reliefs are actual meshes. This hybrid preserves soft contact shadows at a modest draw-call cost. A prefiltered local reflection atlas avoids a costly environment convolution on the projector GPU. No physics or free-orbit camera is needed.

`actor.ts` maps the current lesson, voice, focus and transient cues to a pose, without owning lesson state. Render-on-demand is invalidated at bounded rates, stops continuous drawing when paused/backgrounded, and skips idle motion under reduced motion. High/balanced/low vary DPR, antialiasing, shadow maps and update cadence. Sustained slow rendering reduces internal resolution. Viewport and CSS dimensions stay independent of drawing-buffer resolution.

**Pointer path:** touchpad deltas → original server clamp → CSS viewport coordinates → DOM hit test. A labelled lesson button takes its existing command path. If the foremost element is the scene canvas, `src/studio/input.ts` forwards the same local CSS point to the renderer. The renderer reads the **current canvas bounding rect** and casts an NDC ray through pot/sheet proxies. Both local and remote selection emit checked `swatch`/`applyPaint` intents. Focused and hovered objects lift. No remote click reaches fullscreen, settings or modal controls.

**Additive lesson contract:** the ten existing guide steps are unchanged. `activity` selects the guide, an optional demonstration within discovery, or revision. `pigment`, `paused`, and `stroke` are serializable room state. Paint has server-stamped start time, accumulated elapsed time and take number. `pause` freezes it, `applyPaint` repeats it, and navigation cancels it. Views carry `serverTime`; clients anchor to `performance.now()` rather than assuming phones and computers share a clock. The 1.95-second fill never advances a lesson. `stopSound` interrupts speech/effects including pending decodes. The existing authentication and session transport remain in place.

**Fullscreen:** `usePresentation.ts` distinguishes browser-owned native fullscreen, application viewport fallback and ordinary window mode. Only a trusted local activation requests `navigationUI: 'hide'`; the browser has the last word. Actual change/error events, Promise rejection and Escape update the local state. See [test report](TEST_REPORT.md) for the headed Windows diagnosis.
