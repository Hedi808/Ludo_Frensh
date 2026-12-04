# Directing Ludo

Ludo is a rod puppet made of rigid clay pieces. The useful unit of direction is a teacher action: *point out the yellow pot*, *show the sun taking colour*, *listen to the class*. The renderer can finish a gesture; it cannot finish a lesson.

## State, clocks and interruption

| Owner | Responsibility |
| --- | --- |
| `shared/lesson.ts`, server session | Word, question, answer, pigment, stroke, mix, calm and pause. A stroke carries its original colour, take, elapsed time and server start time. Changing the brush colour does not repaint an existing take. |
| `shared/cueSheet.ts` → `cue` | Timestamped one-shots for an accepted action. A snapshot is never converted to applause or narration. An initial greeting is remembered for that classroom in tab storage. |
| `src/studio/direction.ts` | Selects a gesture, expression and focus from live cues and lesson state. Phase timing uses the anchored server clock. |
| `src/studio/actor.ts` | Blends rest transforms, gaze, face, weight, tail and gesture on the bounded Fiber loop. No React state writes per animation frame. |
| `src/lib/sound.ts` | Owns the classroom AudioContext, decoded clips, playback position and start/end status. The phone receives a boolean playback edge, not amplitude updates. |

**Priority:** freeze/skip → active painting and finish → recent correct/collective/finale → gentle retry → the first pointing beat of a selected colour → active speech/listening → local hover and instructional gesture → idle. Mouth motion is a separate layer, so collective praise can coexist with speech. Skip discards decorative cues and stops sound without advancing the lesson; pause holds the authoritative stroke. Reduced motion and teacher calm replace expressive motion with static or smaller poses. A missing event after reconnect means no one-shot, even if the stored answer was correct.

| Situation | Pose and focus |
| --- | --- |
| Welcome | Orient to the audience; brief wrist wave with anticipation and a delayed follow-through. Then breathing, an occasional blink and a slow tail movement. |
| Discovery/revision | Turn toward the selected pot, aim the brush, then invite a response. The raised relief settles onto the easel. |
| Guided question | Think, then listen toward the audience. Only explicit hover/selection/reveal may direct attention to a pot. The bristles stay unpainted for a pending question or retry; only an accepted answer or teacher reveal gives them that colour. |
| Answer / conclusion | Retry: small encouraging nod. Correct: lifted free arm and a short seal. Collective effort: a restrained ribbon and paper pieces. Conclusion: bow. |
| Painting | Two small steps, dip, carry, contact, sweep and lift. The wet relief dries to matte. On interruption the hand blends out while navigation stays immediately available. |

**Runtime inventory:** the 12 gesture IDs are `idle`, `wave`, `point`, `listen`, `invite`, `think`, `paint`, `sign` (lift/finish), `cheer`, `bow`, `encourage` and `look`. The eight facial goals are neutral, happy, curious, thinking, encouraging, surprised, celebrating and attentive. Focus resolves independently to the audience, the canvas or one explicitly selected/hovered colour. These are procedural poses and targets, not twelve clips in the GLB.

## Rig and brush calibration

The head has independently hinged brows, ears, mouth and jaw. Each glossy bead eye carries its glints; a translated bead suggests gaze, and a crease replaces it at the closed part of a blink. There are no separate anatomical eyeballs/pupils, phoneme shapes, skeleton or prerecorded motion clips. Small facial offsets preserve the muzzle, beret and silhouette. The wrist is defined in **Ludo-local** coordinates and then reparented to the shoulder with its world matrix preserved. The paw, thumb, ferrule, bristles and tip stay attached to the wrist. Each leg and foot shares a stride pivot; the moving ground matte replaces the previous baked character shadow.

`brushWork.ts` samples 49 rows per relief on first use. It casts toward the actual raised mesh, finds a path on the relief face (or crosses the sheet between disconnected details), and caches the points. A two-link shoulder–wrist solve targets the authored end of the bristles. Segment lengths remain fixed. The first 32% of the existing 1.95 s take prepares and carries the brush; the middle 58% reveals the shape; the final 10% lifts away. A small easel-side cup shares the selected pot’s geometry. The four original answer pots and their collision proxies remain on the bench. In illustrated mode the same fill fraction reveals an SVG region; no simulated live jaw or hand is claimed.

## Voice and sound

The current 329 local takes use Kokoro `ff_siwis` (fr-FR); see the [authoring and licence notes](docs/review/phase7/VOICE.md). The teaching timeline and mixer use the same semantic cues as before. In paint mode the brush and single sample cup take any of the 17 registry inks. The relief uses the colour captured at **Peindre**, independently of a later palette choice.

The [catalogue](src/lib/narration.json) points only to local files. An unresolved decode has a generation number: mute, stop, navigation or a later play invalidates it. Source start and `onended` edges drive speech indicators. Trimming and bounded gain happen before envelope extraction. The engine measures RMS in ~15 ms PCM windows, smooths attack/release, interpolates levels using `AudioContext.currentTime` relative to the source’s start, and damps the visual jaw. Silent gaps close the mouth. This approximates mouth **opening**, not French visemes, phoneme alignment or hardware output latency. A suspended context stops playback; a local gesture can resume it.

```text
voice source → clip fade → narration bus ───────────────────────┐
Foley / room air / music box → independent buses → duck gain ──┼→ master → compressor → classroom speakers
```

Voice onset ducks the nonvoice mix toward 0.32; it recovers after the source ends. Clip fades avoid abrupt edges. Effects are reusable, generated 24 kHz samples: wood taps for navigation, ceramic partials for pot selection, a dip and filtered brush noise for paint, softer notes for retry/reveal, and separate participation and finale cadences. At most five current effects and two optional beds are retained, with ended nodes disconnected. `Arrêter le son` parks the beds and cancels pending plays. Both ambience and music start silent. Calm keeps educational voice; operating-system reduced motion also quiets decorative audio. No microphone input is required.

For a new lesson, supply local voice lines, metadata, rights and fallback; define semantic beats for **accepted** commands; add targetable pivots only where the artwork benefits. Verify silence after interruption, release on reload, gaze before a reveal, brush contact and keyboard/illustrated completion. See [measured results and the physical review checklist](TEST_REPORT.md).

The brush noise shares the visual contact/lift landmarks (`PAINT_MARK_IN`, `PAINT_MARK_OUT`). Pause stops the source. A live resume command during an unfinished stroke enters the sound at the held server-clock offset; rejoining a room does not replay it.
