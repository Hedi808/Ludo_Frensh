# Studio assets and provenance

## Phase 7 · local French voice and easel

`public/audio/` now contains **329 newly synthesized MP3s** by Kokoro-82M v1.0 / `ff_siwis`, one French adult voice. The 314 atlas files retain their 368 replay keys; the studio retains all 12 primaries and three backup files. See [voice identity, licences and regeneration](docs/review/phase7/VOICE.md), [per-file old/new inventory](docs/review/phase7/voice-inventory.json) and [redistributed credit](public/audio/CREDITS.txt). The Hortense notes and PowerShell renderers below describe historical assets; do not use them to refresh this set. Foley, music, GLB and illustrated plates have no replacements in this phase.

The easel's wells and names are built from `shared/pigments.ts`. The same registry supplies the phone swatches, live materials and illustrated sheet fill. The extra colours add no models or textures.

## Phase 6 additions

- `public/atlas/pigments.svg`: **17 original paper-cut specimens, 10,323 bytes**. `node --import tsx art/pigment-plates.ts` draws each dominant shape with the same RGB as its teaching entry. `shared/templates.ts` contains the eight original line drawings; region geometry is shared by rendering and hit testing. The book reuses Ludo's existing poses; no new GLB, remote image or third-party art pack.
- `art/atlas-voice.ps1 -ColoursOnly` renders just the new French colour vocabulary and prompts with the existing local Hortense voice. **70 new replay keys / 54 distinct MP3 files / 848,520 bytes**. The atlas total is now **368 keys / 314 files / 4,815,016 bytes**. The Phase 5 counts below describe that checkpoint. Existing voice-review and distribution caveats still apply.

## Phase 5 · picture atlas

| Assets | Source and use |
| --- | --- |
| `public/atlas/pictures.svg`, `meadow.svg` | Original local vector artwork from `art/atlas-pictures.mjs`: 67 reusable symbols (vocabulary, tools, portals and four seasonal environments) and the layered Accueil landscape. Text labels, buttons and exercises remain live HTML. Regenerate with `node art/atlas-pictures.mjs`. |
| `public/atlas/ludo-{welcome,point,think,kind,cheer,bow}.webp` | Six transparent, 540×590 poses rendered from **the existing `public/studio/atelier.glb`**, using its vertex colours and named joints. Authoring only: `node art/render-atlas.mjs` uses `art/atlas-poses.js`, Three and local Playwright Chromium. This neither edits the studio GLB nor introduces a runtime 3D dependency in the atlas. The six poses and two original SVGs total **250,355 bytes**. |
| `public/atlas/animals/*.svg` | Ten standalone local portraits (**22,284 bytes** altogether). `node --import tsx art/export-animals.ts` takes each entry in `shared/animals.ts` and exports its identically named original symbol from `pictures.svg`, including its paints and title. No third-party animal images or sounds. |
| `src/universe/BodyMap.tsx` | Original front/back clothed illustration of Camille, enlarged detail crops and anatomy-specific highlights. The SVG and hit positions share a coordinate system. No third-party anatomical imagery. |
| `public/audio/atlas/*.mp3`, `src/lib/atlasNarration.json` | **298 replay keys → 260 distinct local takes, 3,966,496 bytes of MP3**. Repeated prompts share a recording. `art/atlas-lines.ts` derives the exact text from the registry/question builder; `art/atlas-voice.ps1` reads it with Microsoft Hortense Desktop and encodes 24 kHz mono MP3 with ffmpeg. Use `art/atlas-voice.ps1 -LettersOnly` to regenerate only the 26 discovery clips and their catalogue entries. `shared/alphabet.ts` supplies one French letter name per take; the printed example is not recorded with it. |

The image generation service could not authenticate during the review; no generated or unlicensed stock image is being claimed. The atlas artwork and character poses were authored locally. The same **temporary synthetic-voice** distribution and French educator review caveats as Phase 3 apply. No commercial voice clearance or physical speaker review is claimed.

## Published Phase 3 checkpoint · [819976a](https://github.com/Hedi808/Ludo_Frensh/commit/819976a095dac0400be303bf3013520a502d74f3)

| Production asset | V0.2 | Phase 3 | Reason |
| --- | ---: | ---: | --- |
| `public/studio/atelier.glb` | 1,437,736 B | **1,465,056 B** | 62 nodes / 30 meshes / 63,888 exported vertices / 102,024 triangles across all variants. Twelve new rigid pivots plus closed-lid curves; no skins, morphs or animation clips. Meshopt compression and the shared vertex-colour material remain. |
| `public/studio/room.webp` | 113,944 B | **111,240 B** | Same 1920×1080 lens and room, with the fixed fox shadow removed. A small runtime contact matte follows Ludo’s step. |
| Complete `public/studio/` | 2,598,394 B | **2,623,010 B** | No new plate set, textures or external probes; all six illustrated plates and the local 108,118 B reflection atlas are retained. |
| Shipped speech | 179,383 B | **273,133 B** | Twelve unchanged MP3s plus three directed takes (93,750 B). The mixer synthesizes effects, air and music; no downloaded sound pack. |
| Lazy live JS (minified / gzip, decimal kB) | 978.90 / 268.69 | **984.88 / 271.36** | The character and brush code add 2.67 kB gzip. Vite still warns about the live chunk’s size. |
| Classroom route JS (minified / gzip, decimal kB) | 25.86 / 9.49 | **37.78 / 13.43** | Includes local audio synthesis, the voice catalogue and direction of transient feedback; the live 3D chunk is separate. |
| Teacher route JS (minified / gzip, decimal kB) | 16.55 / 6.08 | **18.29 / 6.61** | Includes the sound desk; excludes shared app chunks, the 3D renderer and audio engine. |

`BrushWrist` owns the paw, thumb and brush; `BrushPigment` remains attached. New `Jaw`, `Mouth`, `BrowL/R`, `LidL/R` and `EarL/R` sit under `Head`; the existing `EyeL/R` move the bead eyes with their highlights. `TailBase` and `FootL/R` are body children. See [pivot conventions and limitations](ANIMATION_AUDIO.md). `art/ludo.glb` remains the original unmodified model. The earlier studio is recoverable from `40de758`.

**Rebuild:** `blender -b --factory-startup --python-exit-code 1 -P art/studio.py -- --live`. When the illustrated plates already exist and only the rig or its ground shadow changed, append `--geometry-only --refresh-room`. `powershell -NoProfile -File art/direct-voice.ps1` regenerates the three new takes and `src/lib/narration.json` using French desktop speech, ffmpeg and ffprobe. Each catalogue entry records ID, French text, context, path, measured container duration, source and rights caveat, plus original fallback data where applicable. Playback timing uses the trimmed decoded buffer instead of container duration.

The new Foley, music-box motif and room air are project-authored synthesis in `src/lib/foley.ts`. All 15 catalogue files were probed as mono MP3; the 12 original files matched the baseline Git blobs byte for byte. The Hortense system voice remains subject to its platform terms; commercial distribution and native-speaker sign-off remain open. No paid service, external model or voice cloning was used. Review videos, screenshots and the digital mixer excerpt are documentation, never runtime downloads.

## V0.2 inventory (historical)

All scene content is local. There is no asset CDN, paid generation call, online voice service or remote decoder at runtime.

The nine files under `public/studio/` are production inputs: the GLB, reflection atlas, room plate and six illustrated plates total **2,598,394 bytes**. They are checked in so `npm run build` works without Blender or a graphics bake. The original `art/ludo.glb`, `public/art/`, `public/audio/` and `art/voice.ps1` are preserved from [V0.1](https://github.com/Hedi808/Ludo_Frensh/commit/321f45c7b05b4d9113754b2f93651d063a85338b). Review screenshots and fullscreen/performance records under `docs/` are evidence only; the app never loads them.

| Asset | Source / format | Use |
| --- | --- | --- |
| `art/ludo.glb` | Original V0.1 Blender sculpt; glTF 2.0, Draco, 674,864 bytes | Preserved authoring reference. 80 nodes, 76 meshes, 17 materials, 233,804 triangles. No skins or clips. Head, beret and brush had separate parent nodes; the arms and eyes did not have animation pivots. |
| `public/studio/atelier.glb` | Derived from the **same sculpt**, through `art/studio.py` + `art/living_studio.py`; 1,437,736 bytes | 38 nodes, 18 meshes, 101,080 total triangles across all variants; 63,526 exported vertices. Includes Ludo, the four pots, easel, stool, palette and reliefs. Meshopt, one shared source material, vertex albedo × averaged baked ambient occlusion. Most canvas variants are invisible in any given frame. |
| `public/studio/softboxes.hdr` | Original procedurally lit reflection atlas, prefiltered from Three's `RoomEnvironment`, 336×256, 108,118 bytes | Local radiance texture for soft clay and lacquer reflections. `node art/bake_softboxes.mjs` regenerates it offline after installing Playwright Chromium. Removes runtime environment-convolution shader compilation. |
| `public/studio/room.webp` | 1920×1080 Cycles render, 113,944 bytes | Fixed-camera environment: hanging slate, paneled wall, arched window, plants, shelf/sketchbooks, workbench and spare brushes. Includes soft contact shadows; **no visible mascot, interactive pots, stool, palette, easel or teaching relief**. These are supplied by the live mesh set. |
| `public/studio/illustrated.webp`, `illustrated-{rouge,bleu,jaune,vert}.webp`, `illustrated-empty.webp` | Six full-scene, lens-matched Blender plates | Fast first paint and functional illustrated mode, including a blank canvas for colouring. |
| `public/art/*.webp` | Original V0.1 Blender teaching plates and four transparent pots | Preserved. Remote pot icons, join artwork and last-resort image backup. |
| `public/audio/*.mp3` | Twelve original local French clips rendered with Microsoft Hortense via `art/voice.ps1` | Speech is **temporary synthetic narration**. Runtime trim/level management does not overwrite the files. A speaker and native-language review is pending. Web Audio synthesizes the reward bells and brush sound. |
| `public/marque.svg` | Project's original four-petal mark | Classroom and remote identity. |

## Runtime rig and lens

Blender is Z-up, -Y front; glTF exports Y-up. The orthographic camera has a 16-unit horizontal span, at Three coordinates `(0, 8.45, 18)`, looking at `(0, 2.65, 0)`. Each live pot root has a stable `Pot_<colour>` name. `Head`, `EyeL`, `EyeR`, `BrushArm`, `FreeArm`, `BrushPigment`, `WelcomePainting` and `Shape_<colour>` are rigid, artist-aligned pivots. No skeleton or prerecorded animation clips are claimed. The rest matrices are preserved when the generator reparents shapes. The renderer applies small reversible offsets to the pivots.

For a full rebuild: `blender -b --factory-startup --python-exit-code 1 -P art/studio.py -- --live`. With unchanged camera/set, `--live --geometry-only` reuses existing matching plates. Blender evaluates modifiers, decimates high-density pieces, joins geometry by movable part, bakes AO and exports compressed geometry. `art/studio.py` without `--live` is the original V0.1 plate exporter.

## Licensing notes

The fox, reliefs, set dressing and brush sounds are project-authored. No third-party character or stock-image licence is being asserted. The repository does not currently grant a general open-source licence for the project artwork. The system-voice distribution caveat applies to the historical Hortense clips; see the Phase 7 credits above for the current MP3s. Third-party software retains its upstream licence: Three.js, React, React Three Fiber and meshoptimizer are MIT; Lucide uses its upstream ISC/MIT notices; Fredoka and Nunito Sans are bundled through Fontsource under the SIL Open Font License. Their notices are supplied by their npm packages. The procedurally generated lighting environment uses Three's `RoomEnvironment`; no downloaded HDRI is used.
