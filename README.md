# LudoFrench V0.2 · L’atelier vivant

One teacher, one projected studio, one phone remote. Children aged 4–8 learn **rouge, bleu, jaune, vert** by listening, pointing and speaking together. The teacher controls the pace; children need neither accounts nor devices.

## Install and start

Install **Node.js 22.12 or newer**, including npm. V0.2 is on [`phase2/living-studio`](https://github.com/Hedi808/Ludo_Frensh/tree/phase2/living-studio); `main` retains the [V0.1 checkpoint](https://github.com/Hedi808/Ludo_Frensh/commit/321f45c7b05b4d9113754b2f93651d063a85338b).

```sh
git clone --branch phase2/living-studio https://github.com/Hedi808/Ludo_Frensh.git
cd Ludo_Frensh
npm ci
npm run dev
```

On the classroom computer, open **[http://localhost:5173](http://localhost:5173)**. Put that browser window on the TV/projector and use **Plein écran**. Keep the terminal running throughout the lesson; stop it with `Ctrl+C`. The lesson serves its own images, fonts and French audio. No API keys, database, Blender installation or external media services are required to run it.

If port 5173 is occupied, use `npm run dev -- --port 5182` and the address printed by that process.

### Connect the teacher’s smartphone

1. Connect the phone to the same trusted local network as the computer. An Ethernet-connected computer and a Wi-Fi phone also work if the network allows them to reach each other.
2. On the **classroom screen**, click **Télécommande** (QR icon; accessible name “Connecter le téléphone”). This local gesture also allows classroom audio playback.
3. Scan the displayed QR code with the phone’s camera and open the link. **Manual fallback:** open the exact address ending in `/teacher` shown in the dialog or terminal, then enter the six-digit class code. Do **not** use `localhost` on the phone: it refers to the phone itself.
4. Look for the green **Connecté** indicator on both screens. Tap **Suivant**: both screens should advance to *rouge*. **Prononcer** plays the word through the classroom speakers.

Use **Leçon** for private teaching prompts, navigation, answer reveal, celebration, sound and restart. Switch to **Pavé tactile** to move the projected cursor; tap to select a lesson control. **Spot lumineux** follows the cursor. On the computer, the chapter rail and left/right arrow keys also navigate the lesson.

**If pairing fails:** keep the classroom page open, check the current code, use the displayed computer address, and allow Node on the computer’s **private** network firewall. School guest networks may isolate clients. Only one phone controls a session; disconnect the old remote before switching phones. If audio is blocked after a refresh, click **Activer le son en classe** on the computer.

### Production build

```sh
npm run build
npm start
```

This uses the same port and routes. Stop the development server first, or pass a different port, e.g. `npm start -- --port 5180`. One Node process serves the UI and Socket.IO; publishing `dist/` alone (including on GitHub Pages) will not run a paired session.

`PORT` sets the listener (default `5173`). If a VPN or extra network adapter gives the QR code the wrong address, set `PUBLIC_ORIGIN` in the launching shell to the computer’s **phone-reachable origin**, including scheme and port, then restart and pair again. An HTTPS reverse proxy must forward both HTTP requests and `/socket.io/` WebSocket upgrades to this process.

## Teach in the living studio

Use **Commencer** or the phone’s **Suivant** to discover the four words. During discovery, **Ouvrir la démonstration** lets the group choose a pot, colour the shape, pause mid-stroke, repeat or clear the canvas. In **Jeu**, accept the class’s spoken choice by touching a physical pot, its nameplate or its colour on the phone. Reveal/hide the answer as needed. **Réviser les couleurs** is available after the last response and at the conclusion. No animation advances the lesson.

Use **Réglages de l’atelier** on the computer to choose Haute, Équilibrée (default), Légère or Illustrée. The illustrated mode has the same educational controls without WebGL. The lightweight phone UI never loads the GLB or Three.js. **Pause des animations** holds Ludo and the paint stroke; **Arrêter le son** interrupts playback independently.

Fullscreen requires a **local click** on the classroom computer. Open the classroom URL directly and click **Plein écran**. If browser policy, an embedded viewer, or a missing API prevents entry, a French notice explains the in-window fallback, where browser bars remain visible. The phone cannot grant fullscreen permission. On standalone Windows Chrome, the [whole-window check](TEST_REPORT.md#fullscreen-diagnosis-fix-and-independent-proof) verified that tabs and the address bar disappeared at 1920×1080 and that Escape restored the window and button label.

| Surface | Implemented |
| --- | --- |
| Classroom | Full-viewport physical slate, live articulated Ludo, raycast paint pots, fillable reliefs, illustrated fallback, four guided questions, revision and celebration. |
| Phone | Actual connection status, private teaching notes, next/previous, pronunciation, answer choices, reveal, touchpad, spotlight, mute and volume. |
| Synchronization | QR or manual pairing, server-owned lesson state, one active teacher, reload recovery and automatic reconnection after a dropped connection. |

**Visual review:** [V0.1 classroom](docs/screenshots/classroom.png) → [V0.2 live studio](docs/review/phase2/classroom.png) · [Native Windows fullscreen](docs/review/phase2/windows-fullscreen.png) · [Paint demonstration](docs/review/phase2/painting.png) · [Phone remote](docs/review/phase2/teacher.png). Review captures mask the phone’s pairing code.

## Reproduce the checks

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

`npm test` runs the lesson and socket-session suites. `test:e2e` builds for production, starts a temporary server on **4179** (leave that port free) and tests independent classroom and phone browser contexts. It decodes the QR image and checks pairing, touch, audio, reconnect, native and fallback fullscreen, and painting sampled from the rendered pixels. Routine captures and failure traces stay out of Git. See the [checkpoint test results](TEST_REPORT.md) and [physical-device checklist](TASKS.md#next-one-real-classroom-pilot).

## Repository guide

| Path | Purpose |
| --- | --- |
| `src/classroom/`, `src/teacher/` | Projector and smartphone interfaces. |
| `src/studio/`, `public/studio/` | Classroom-only live renderer, articulated GLB, baked room, matching illustrations and reflection atlas. |
| `src/lib/`, `src/ui/` | Client connection, audio mixer and shared UI components. |
| `shared/`, `server/` | Lesson rules, typed protocol, HTTP and real-time room management. |
| `public/art/`, `public/audio/`, `public/marque.svg` | Shipped teaching plates, paint pots, pronunciation and brand mark. |
| `art/` | Blender generator, exported mascot, and Windows voice-generation script. |
| `tests/`, `tests/e2e/` | Unit, socket integration and Playwright browser coverage. |
| `docs/screenshots/` | V0.1 browser captures; not served as runtime assets. |

### Art and sound

- `art/ludo.glb` preserves the original sculpt. `blender -b --python-exit-code 1 -P art/studio.py -- --live` generates the Phase 2 studio plates and optimized articulated GLB. `node art/bake_softboxes.mjs` regenerates the local reflection atlas. See [asset inventory and licences](ASSET_MANIFEST.md).
- `public/audio/` holds twelve local MP3s (179,383 bytes total). The **temporary French voice performance** uses Microsoft Hortense. `art/voice.ps1` can regenerate the clips on Windows with French desktop speech and ffmpeg installed. Feedback chimes use Web Audio.

## Known limits and next checks

This slice supports one module on a **trusted classroom LAN**. Sessions live in memory; stopping the server ends them. A brief connection loss or tab reload can resume the current session while that server remains running. The remote cannot bypass a browser’s local audio-permission gesture.

The automated mobile checks use touch-enabled Chromium emulation. Physical iPhone/Android pairing and sleep/wake on school Wi-Fi, back-row projector legibility, speaker/pronunciation review and a full lesson on the oldest classroom computer are still pending. The [performance measurements](TEST_REPORT.md#performance-measurements) cover short, warmed-up intro samples on one Intel UHD GPU. They do not establish sustained projector frame rates.

Further reading: [Project vision](PROJECT_VISION.md) · [Architecture](ARCHITECTURE.md) · [Design system](DESIGN_SYSTEM.md) · [Verification, measurements and manual checklist](TEST_REPORT.md) · [Milestone checklist](TASKS.md).
