# Architecture

## Phase 6 · colour activities, paper and presentation

The `couleurs` subject now opens a **nuancier** using the same `BookState`, turn-validated picks, question generation and semantic voice cues as the other books. `shared/pigments.ts` is the source for the 12 main colours, five shades, object, phrase, RGB and art identity. `Lesson.colorPage` selects `nuancier`, `cahier` or `chevalet`. The four physical studio pots are still the original `Color` type; their GLB geometry, raycasts, plates and animated brush clock are unchanged.

`Lesson.desk` holds the teacher's template, colour, tool and width. The projector applies local tool selections immediately, then retires each override after the server's ordered acknowledgement. A stroke captures its tool and colour at pointer-down. The paired touchpad uses the existing classroom coordinates and the same paper input, with tap-to-lower/lift in freehand mode. There is no new controller or sensor permission.

`shared/templates.ts` supplies closed paths in 640×420 paper units. The bottom SVG layer owns the region hits and fills; a transparent, DPR-aware 2D ink canvas sits below protected line art. Higher regions mask outlines behind them. The inverse SVG screen transform maps local and remote input after resize/fullscreen. Ink uses pointer capture, coalesced samples where available and at most one incremental paint per animation frame. Erasing uses destination-out on the ink layer only. The retained vector journal is replayed on restore, undo/redo and resolution changes; Low caps backing resolution at DPR 1, other modes at 2 (3072 px maximum width).

Each room keeps independent, revisioned page journals **outside the lightweight presence/lesson snapshot**. Only its bound projector can read the active page or commit an edit; relative moves never send artwork. A commit is acknowledged, stale revisions are rejected, and the projector reads the authoritative page after reconnect or a conflict. At most 512 coordinate pairs per stroke; long gestures progressively reduce intermediate samples while retaining their endpoints. Each template allows 192 actions before requiring an undo or clear. A clear is undoable; at capacity subsequent drawing on a cleared page releases the earlier journal. Completion cues arise only from an accepted final fill, never from reconstructing a page.

`ClassroomShell` owns a single presentation controller around lazy lesson content. Its shared local button also appears in classroom dialogs. Native state means the browser's standard or WebKit fullscreen element **equals `#root`**. A usable request method does not require a positive optional capability flag; an explicit policy denial is respected. Window fallback is separately labelled and never reports an active native toggle. The shell survives book, game, canvas, renderer and dialog transitions.

## Phase 5 educational universe

New rooms begin at `subject: 'accueil'`. Phase 5 registered 88 vocabulary entries in eight shared books and integrated the specialised ten-step colour studio. Phase 6 adds the nuancier and drawing book as described above.

`openSubject` is accepted only on Accueil. `home` and a new visit reset activity-specific work while retaining the room, settings and mixer. The authoritative `Lesson.book` holds phase, word index, drill, round, accepted ordering prefix, answer state, seed and turn. `shared/lesson.ts` routes validated commands into the colour transitions, the book transitions or common classroom controls. A pure seeded choice builder visits every entry once per find/match pass. A `bookPick` must match its subject, current turn, entry bounds and (during practice) offered choices. A duplicate cannot fill the next ordering slot or score a second success. Teachers can revisit a word, retry, skip a question, change drill or finish early. Neither a correct answer, an audio callback nor an animation changes pages. No student scores are collected.

All nine portals, answers, calendar blocks, diagram callouts and body hit regions are actual buttons on the existing `data-remote` allowlist. The pad, keyboard, touchscreen and mouse therefore select the same actions. The screen and phone read the same room snapshot; reconnect restores the active book and sequence without replaying a cue. Setup dialogs and the native fullscreen gesture remain local. The atlas needs no WebGL context under any quality setting. Exiting the live studio invalidates its ready epoch so that on **re-entry** the illustrated plate and hit areas remain active until a new live frame exists.

On Camille’s diagram the SVG artwork and leader lines ignore pointer events. Only the native buttons in the SVG `foreignObject` regions accept hits, including the larger numbered callouts. A shuffled set of answers cannot put a decorative line in front of another answer's hit area.

`src/universe/Art.tsx` displays the original Ludo sculpt in pre-rendered poses. The book sends the existing welcome/word/ask/retry/correct/finale beats. New narration uses the classroom mixer, volume, ducking, cancellation and real playback edges. A failed book clip can use an installed, local French synthesis voice; a failed or unavailable fallback leaves the printed word and replay control. No audio renderer, live scene or voice asset is sent to the phone. See [art inventory](ASSET_MANIFEST.md) and [Phase 5 tests](TEST_REPORT.md#phase-5-educational-universe).

### Deferred motion and removal boundary

The normal server sets `motionReview: false`; the default phone opens the pad and cannot mount the sensor panel. `pointer:aim` is rejected before it can move the pointer or arm a motion press. The original motion implementation and its regression tests remain available on an isolated opt-in listener (`LF_MOTION_REVIEW=1`, port 4180 during E2E). No motion permission or HTTPS is involved in ordinary use. If the pilot is retired permanently, the optional `MotionPanel` import, `src/teacher/motion/`, motion-specific controls/styles, absolute-aim/press protocol branches and pilot tests/fixture can be removed together. Keep the relative `pointer:move`/`pointer:tap` path, shared position and reset handling, `ClassroomPointer`, `remoteControlAt`, `hitStudio`, room authentication and optional general-purpose TLS listener.

## Phase 4 wireless motion controller

Historical pilot contract; disabled in the normal Phase 5 classroom.

The teacher chooses the input device; the classroom still decides what a point hits. Neither input starts a second socket, synthesizes mouse movement, nor owns lesson state. The bright reticle and the phone’s miniature aiming guide use DOM/CSS only. No student or sensor telemetry is stored.

**Phone-local lifecycle.** `src/teacher/motion/sensor.ts` adapts `window.deviceorientation` to an injected clock and listener host. It checks `isSecureContext` and the event constructor first. The call to `DeviceOrientationEvent.requestPermission()` (when present) happens synchronously on **Activer le mouvement**, with no absolute flag. No `DeviceMotionEvent`, compass heading, absolute-event listener, geolocation or magnetometer request. A generation counter discards late permission results. Only finite, in-range alpha/beta/gamma readings replace the most recent sample. One timer samples it at 34 ms; React receives state changes, not readings. Three seconds without a valid sample disables selection and removes the timer and listeners. Screen rotation invalidates calibration even if the browser only reports the angle change on the next reading. Leaving the mode, page hiding or a lost connection releases the service. A resume ticket restores the room, never a previous neutral pose or button press.

**Geometry.** `mapping.ts` transforms the display’s top edge by the W3C intrinsic Z–X′–Y″ rotation, including the display angle (`screen.orientation.angle`, legacy `window.orientation` fallback). Calibration takes the current forward unit vector, a horizontal right vector, and their perpendicular up vector. New rays are projected into this basis; `atan2` yields signed horizontal and vertical deflections. The zero of alpha cancels. Crossing 359°→0° is continuous, and rolling a portrait phone around its pointing axis does not translate the pointer. A near-vertical initial ray cannot define a stable horizontal axis: the UI asks the teacher to lower the phone.

Browser contracts: [DeviceOrientationEvent](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent), [user activation and optional absolute permission](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static), [axis definitions and feature detection](https://developer.mozilla.org/en-US/docs/Web/API/Device_orientation_events/Detecting_device_orientation).

At sensitivity 1, after subtracting a continuous 0.8° neutral zone, ±26° horizontally / ±18° vertically reaches the corresponding edge. Per-axis inversion, adjustable gain (0.5–2×), dead zone (0–4°), `[0,1]` clamping and an elapsed-time exponential filter (`1 − exp(−dt/48ms)` by default) are independent of viewport pixels. Recentring replaces the basis and resets the filter to `(0.5, 0.5)`. Only tuning persists on the phone; raw orientation and calibration do not.

**Delivery and selection.** `MotionPanel.tsx` sends changed normalized positions, or a stationary heartbeat about every 750 ms. `server/pointer.ts` rechecks the bound teacher and current screen for input and for any trailing delivery. It keeps only the resulting point and one pending timer; accepted deltas accumulate, absolute positions replace. Outbound movement is volatile and capped at about 31/s (32 ms, allowing scheduling margin for the 34 ms producer). Moves do not publish room views. A motion press latches its aim at finger-down and commits on the native button click; keyboard activation uses the current point. The packet includes its own point, monotonically increasing press number, current transport ID and server-anchored time. The server checks ownership, finite unit coordinates, connection, recent aiming at this screen, age (1.5 s), ordering and a 200 ms double-press guard. An accepted press forwards one expiring `tap`. Its acknowledgement means **forwarded**, not a guaranteed hit. Neither endpoint retries an unconfirmed action; a lost final volatile move cannot select the wrong pot.

**Shared hit path.** The pointer layer fills the classroom, not the browser window. `Pointer.tsx` maps a unit point through its **current bounding rectangle** into CSS client coordinates, including an offset/resized presentation. Selection resolves the existing `data-remote` button or the shaped native label in `remoteControlAt`; a foremost live canvas uses `hitStudio` with its own current bounds. Disabled elements, empty bench and open dialogs do not activate. Hovering never dispatches a command. An explicit idle, a motion heartbeat timeout or transport loss hides stale aim/hover. See [trusted LAN setup](README.md#trusted-https-for-a-lan-phone) and [test results](TEST_REPORT.md#phase-4-wireless-motion-controller).

## Phase 3 performance direction

The existing teacher/screen session and reducer still decide lesson state. Additive validated commands set the four mix values, calm preference and optional music; `skip` is ephemeral. A successful command may produce a semantic beat through `shared/cueSheet.ts`. The server sends the snapshot before its cues. Rejoining sends a snapshot without regenerating beats, narration or rewards. `audio:speaking` is an edge-triggered boolean accepted only from the bound classroom screen and cleared on detachment. No frame data or PCM crosses the connection.

`feedback.tsx` consumes live views and cues in socket order so an interruption invalidates even an unresolved audio decode. React subscribes to actual voice edges; R3F samples the local envelope and the lesson clock on its bounded frame loop. `direction.ts` decides intent, `actor.ts` composes the joints, and `brushWork.ts` solves the reach. Illustrated mode uses the same stroke timing and speech indicators. Only the classroom imports the mixer and voice catalogue; only live rendering imports Three. [Detailed hierarchy and lifecycle](ANIMATION_AUDIO.md).

```text
classroom /                     one HTTP(S) origin                  phone /teacher
React HUD + R3F / illustrated   ← Socket.IO / in-memory room →      React remote + pad / motion
Web Audio mixer                 authoritative lesson reducer       no audio playback
```

**One process, two surfaces.** `server/index.ts` attaches Socket.IO to the same HTTP or TLS listener as the pages. In development Vite runs as middleware; production serves `dist`. The routes load separate UI bundles. QR encoding is lazy-loaded only when pairing opens. No database, user records, external fonts, or runtime art-generation service.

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
| `pointer:aim` | Validate absolute unit coordinates and coalesce latest point | Move the same reticle; no lesson action |
| `pointer:select` | Validate and deduplicate a fresh press carrying its point | One `tap` through the same hit path; forwarding receipt to phone |
| `pointer:idle` | Cancel pending movement and retire motion aim | Remove stale hover/reticle when motion stops |
| `audio:ready` | Accept readiness only from classroom socket | Remote knows if a local audio gesture is needed |
| `audio:speaking` | Accept playback transitions only from the bound screen | Phone reports an active classroom voice; no audio renderer on the remote |
| `room:leave` / disconnect | Notify peer, clear abandoned spotlight; retain lesson | Controls reflect availability; reconnect rehydrates without replaying sounds |

On a teacher detachment the idle event carries the new centred origin; this keeps the screen and the relative pad synchronized even if a fast reconnect batches the intervening presence updates. A mode-only idle carries no origin, so a switch back to the pad can continue from the last aim point.

## Lifetime and limits

No persistent student or lesson analytics. Rooms expire 90 minutes after both peers disconnect. This is a single-node classroom service, intentionally not a multi-tenant internet deployment. The QR encodes the configured public origin or a LAN-reachable hostname, never a resume secret. Use HTTPS at a reverse proxy for hosted use.

## V0.1 renderer (historical)

The fixed teaching camera needs no physics or orbit control. Blender bakes original geometry, materials and soft shadows into an introductory studio plate, four word-specific teaching plates and four transparent swatches. During discovery the fox turns towards the easel, the brush tip matches the word, and the painting becomes an apple, sky, sun or leaf. Only the current plate is requested. The complete opening studio image is about 100 KB; the four transparent pots total about 31 KB. The Draco-compressed GLB is an authoring handoff; it is **not** sent to the browser. DOM overlays retain accessible text, keyboard focus, smooth CSS interaction, and reduced-motion support. A future live R3F scene can consume the same state/cue interface without changing the classroom protocol.

The phone batches relative pointer movement at up to ~30 Hz. Pointer pixels update through CSS properties on the classroom overlay rather than rerendering the lesson. Page exit releases its socket; returning from a browser back/forward cache reconnects. Join acknowledgements are idempotent for the already-bound client. A transport interruption triggers a fresh snapshot rather than replaying commands from the outage.

## Phase 2 — live presentation

The previous renderer description records the V0.1 baseline. The new default is **balanced live 3D**, with the matching illustrated set already visible while the renderer/GLB load. `StudioSurface` owns capability checks, a renderer error boundary, context-loss recovery and local quality choice. `LiveStudio` owns an orthographic R3F canvas, local meshopt decoder, runtime materials, studio lighting, semantic proxies and render instrumentation. The room shell is a lens-matched Blender render; the fox, easel, stool, artist palette, paint pots and painted reliefs are actual meshes. This hybrid preserves soft contact shadows at a modest draw-call cost. A prefiltered local reflection atlas avoids a costly environment convolution on the projector GPU. No physics or free-orbit camera is needed.

`actor.ts` maps the current lesson, voice, focus and transient cues to a pose, without owning lesson state. Render-on-demand is invalidated at bounded rates, stops continuous drawing when paused/backgrounded, and skips idle motion under reduced motion. High/balanced/low vary DPR, antialiasing, shadow maps and update cadence. Sustained slow rendering reduces internal resolution. Viewport and CSS dimensions stay independent of drawing-buffer resolution.

**Pointer path:** touchpad deltas or motion aim → bounded room position → CSS classroom coordinates → DOM hit test. A labelled lesson button takes its existing command path. If the foremost element is the scene canvas, `src/studio/input.ts` forwards the same local CSS point to the renderer. The renderer reads the **current canvas bounding rect** and casts an NDC ray through pot/sheet proxies. Both local and remote selection emit checked `swatch`/`applyPaint` intents. Focused and hovered objects lift. No remote click reaches fullscreen, settings or modal controls.

**Additive lesson contract:** the ten existing guide steps are unchanged. `activity` selects the guide, an optional demonstration within discovery, or revision. `pigment`, `paused`, and `stroke` are serializable room state. Paint has server-stamped start time, accumulated elapsed time and take number. `pause` freezes it, `applyPaint` repeats it, and navigation cancels it. Views carry `serverTime`; clients anchor to `performance.now()` rather than assuming phones and computers share a clock. The 1.95-second fill never advances a lesson. `stopSound` interrupts speech/effects including pending decodes. The existing authentication and session transport remain in place.

**Fullscreen:** `usePresentation.ts` distinguishes browser-owned root fullscreen, in-window immersion and ordinary window mode. Only a trusted local activation requests fullscreen. Actual change/error events, Promise rejection and Escape update local state. See the [Phase 6 verification](TEST_REPORT.md#phase-6-colours-colouring-and-fullscreen) for the headed Windows check.
