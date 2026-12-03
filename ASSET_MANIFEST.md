# Studio assets and provenance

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

The fox, reliefs, set dressing and brush sounds are project-authored. No third-party character or stock-image licence is being asserted. The repository does not currently grant a general open-source licence for the project artwork. Review the temporary system-voice distribution terms before a commercial release, or supply approved recordings. Third-party software retains its upstream licence: Three.js, React, React Three Fiber and meshoptimizer are MIT; Lucide uses its upstream ISC/MIT notices; Fredoka and Nunito Sans are bundled through Fontsource under the SIL Open Font License. Their notices are supplied by their npm packages. The procedurally generated lighting environment uses Three's `RoomEnvironment`; no downloaded HDRI is used.
