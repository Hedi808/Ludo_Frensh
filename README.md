# LudoFrench · Ludo prend la parole (Phase 3 checkpoint)

One teacher, one projected studio, one phone remote. Children aged 4–8 learn **rouge, bleu, jaune, vert** by listening, pointing and speaking together. The teacher controls the pace; children need neither accounts nor devices.

## Install and start

Install **Node.js 22.12 or newer**, including npm. Use the published [`phase3/character-and-sound`](https://github.com/Hedi808/Ludo_Frensh/tree/phase3/character-and-sound) branch for the V0.3 candidate. Its verified checkpoint is [`819976a`](https://github.com/Hedi808/Ludo_Frensh/commit/819976a095dac0400be303bf3013520a502d74f3). [`phase2/living-studio`](https://github.com/Hedi808/Ludo_Frensh/tree/phase2/living-studio) retains V0.2 and `main` retains V0.1.

```sh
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

For a short Phase 3 walkthrough:

1. On the computer, click **Écouter Ludo**. His mouth and chin follow the French recording; the class can listen before the teacher chooses **Commencer**.
2. From the phone, advance to *jaune*, open the demonstration and select a pigment. Ludo steps to the easel, dips the held brush into a matching sample, marks the relief and lifts the bristles. **Pause des animations**, **Repeindre** and **Effacer la toile** remain teacher actions.
3. During a question, Ludo attends to the class. An incorrect choice gets a gentle nod; a correct choice gets a short acknowledgment. Use **Passer le geste** to interrupt a flourish without changing the answer or lesson step.
4. Under **Son de la classe**, open **Réglages du son** for voice, effects, atmosphere and music. Ambience and the music box start off. **Mode calme** keeps pronunciation and selection available while suppressing decorative sound and motion. **Ludo parle** on the phone reports actual classroom playback.

**Watch with sound:** [Ludo greets the class and paints an apple (9.37 s)](docs/review/phase3/speech-and-stroke.webm). For comparison: [V0.2 motion](docs/review/phase3/before-motion.mp4) · [Phase 3 classroom walkthrough](docs/review/phase3/after-motion.webm) · [Classroom audio excerpt](docs/review/phase3/classroom-mix.webm) · [Animation and sound reference](ANIMATION_AUDIO.md).

Use **Commencer** or the phone’s **Suivant** to discover the four words. During discovery, **Ouvrir la démonstration** lets the group choose a pot, colour the shape, pause mid-stroke, repeat or clear the canvas. In **Jeu**, accept the class’s spoken choice by touching a physical pot, its nameplate or its colour on the phone. Reveal/hide the answer as needed. **Réviser les couleurs** is available after the last response and at the conclusion. No animation advances the lesson.

Use **Réglages de l’atelier** on the computer to choose Haute, Équilibrée (default), Légère or Illustrée. The illustrated mode has the same educational controls without WebGL. The lightweight phone UI never loads the GLB or Three.js. **Pause des animations** holds Ludo and the paint stroke; **Arrêter le son** interrupts playback independently.

Fullscreen requires a **local click** on the classroom computer. Open the classroom URL directly and click **Plein écran**. If browser policy, an embedded viewer, or a missing API prevents entry, a French notice explains the in-window fallback, where browser bars remain visible. The phone cannot grant fullscreen permission. On standalone Windows Chrome, the [whole-window check](TEST_REPORT.md#fullscreen-diagnosis-fix-and-independent-proof) verified that tabs and the address bar disappeared at 1920×1080 and that Escape restored the window and button label.

| Surface | Implemented |
| --- | --- |
| Classroom | Full-viewport physical slate, live articulated Ludo, raycast paint pots, fillable reliefs, illustrated fallback, four guided questions, revision and celebration. |
| Phone | Actual connection status, private teaching notes, next/previous, pronunciation, answer choices, reveal, touchpad, spotlight, mute and volume. |
| Synchronization | QR or manual pairing, server-owned lesson state, one active teacher, reload recovery and automatic reconnection after a dropped connection. |

**Visual review:** [V0.2 classroom](docs/review/phase3/before.webp) → [Phase 3 classroom](docs/review/phase3/welcome.webp) · [Native Windows fullscreen](docs/review/phase3/windows-fullscreen.png) · [Brush contact](docs/review/phase3/paint.webp) · [Phone mixer](docs/review/phase3/phone-mixer.webp). The test report also retains the V0.1 and V0.2 evidence.

## Reproduce the checks

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

`npm test` runs the lesson, direction, envelope and socket-session checks. `test:e2e` builds for production, starts a temporary server on **4179** (leave that port free) and tests independent classroom and phone browser contexts. It decodes the QR image and checks pairing, touch, real audio output, reconnect, native and fallback fullscreen, and painting sampled from rendered pixels. Routine captures and failure traces stay out of Git. See the [checkpoint test results](TEST_REPORT.md) and [physical-device checklist](TASKS.md#next-one-real-classroom-pilot).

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

- `art/ludo.glb` preserves the original sculpt. `blender -b --python-exit-code 1 -P art/studio.py -- --live` generates the studio plates and the current articulated GLB. `node art/bake_softboxes.mjs` regenerates the local reflection atlas. See [asset inventory and licences](ASSET_MANIFEST.md).
- `public/audio/` retains the twelve original MP3s. Three directed Hortense takes are under `directed/`. `art/direct-voice.ps1` builds these takes and their [catalogue](src/lib/narration.json); `art/voice.ps1` is the original generator. A French-speaking teacher still needs to approve diction and pacing.

## Known limits and next checks

This slice supports one module on a **trusted classroom LAN**. Sessions live in memory; stopping the server ends them. A brief connection loss or tab reload can resume the current session while that server remains running. The remote cannot bypass a browser’s local audio-permission gesture.

The automated mobile checks use touch-enabled Chromium emulation. Physical iPhone/Android pairing and sleep/wake on school Wi-Fi, back-row projector legibility, speaker/pronunciation review and a full lesson on the oldest classroom computer are still pending. The [Phase 3 performance comparison](TEST_REPORT.md#controlled-rendering-comparison) measures repeated idle, speech, paint, reward and cursor workloads on one Intel UHD system. It does not establish sustained projector frame rates.

Further reading: [Project vision](PROJECT_VISION.md) · [Architecture](ARCHITECTURE.md) · [Design system](DESIGN_SYSTEM.md) · [Verification, measurements and manual checklist](TEST_REPORT.md) · [Milestone checklist](TASKS.md).
