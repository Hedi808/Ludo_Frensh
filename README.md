# LudoFrench V0.1 · Les couleurs

One teacher, one projected studio, one phone remote. Children aged 4–8 learn **rouge, bleu, jaune, vert** by listening, pointing and speaking together. The teacher controls the pace; children need neither accounts nor devices.

## Install and start

Install **Node.js 22.12 or newer**, including npm. From a terminal:

```sh
git clone https://github.com/Hedi808/Ludo_Frensh.git
cd Ludo_Frensh
npm ci
npm run dev
```

On the classroom computer, open **[http://localhost:5173](http://localhost:5173)**. Put that browser window on the TV/projector and use **Plein écran**. Keep the terminal running throughout the lesson; stop it with `Ctrl+C`. The lesson serves its own images, fonts and French audio. No API keys, database, Blender installation or external media services are required to run it.

### Connect the teacher’s smartphone

1. Connect the phone to the same trusted local network as the computer. An Ethernet-connected computer and a Wi-Fi phone also work if the network allows them to reach each other.
2. On the **classroom screen**, click **Connecter le téléphone**. This local gesture also allows classroom audio playback.
3. Scan the displayed QR code with the phone’s camera and open the link. **Manual fallback:** open the exact address ending in `/teacher` shown in the dialog or terminal, then enter the six-digit class code. Do **not** use `localhost` on the phone: it refers to the phone itself.
4. Look for **Connecté** on the phone and **Téléphone connecté** on the classroom screen. Tap **Suivant**: both screens should advance to *rouge*. **Prononcer** plays the word through the classroom speakers.

Use **Leçon** for private teaching prompts, navigation, answer reveal, celebration, sound and restart. Switch to **Pavé tactile** to move the projected cursor; tap to select a lesson control. **Spot lumineux** follows the cursor. On the computer, the chapter rail and left/right arrow keys also navigate the lesson.

**If pairing fails:** keep the classroom page open, check the current code, use the displayed computer address, and allow Node on the computer’s **private** network firewall. School guest networks may isolate clients. Only one phone controls a session; disconnect the old remote before switching phones. If audio is blocked after a refresh, click **Activer le son en classe** on the computer.

### Production build

```sh
npm run build
npm start
```

This uses the same port and routes. Stop the development server first, or pass a different port, e.g. `npm start -- --port 5180`. One Node process serves the UI and Socket.IO; publishing `dist/` alone (including on GitHub Pages) will not run a paired session.

`PORT` sets the listener (default `5173`). If a VPN or extra network adapter gives the QR code the wrong address, set `PUBLIC_ORIGIN` in the launching shell to the computer’s **phone-reachable origin**, including scheme and port, then restart and pair again. An HTTPS reverse proxy must forward both HTTP requests and `/socket.io/` WebSocket upgrades to this process.

## What’s in this checkpoint

| Surface | Implemented |
| --- | --- |
| Classroom | Fullscreen studio, original fox mascot, illustrated colour examples, pronunciation, four “find the colour” rounds, gentle retry, reveal, celebration and restart. |
| Phone | Actual connection status, private teaching notes, next/previous, pronunciation, answer choices, reveal, touchpad, spotlight, mute and volume. |
| Synchronization | QR or manual pairing, server-owned lesson state, one active teacher, reload recovery and automatic reconnection after a dropped connection. |

**Screenshots from the running application:** [Classroom introduction](docs/screenshots/classroom.png) · [Colour discovery](docs/screenshots/discovery.png) · [Teacher remote](docs/screenshots/teacher.png).
The session code is masked in the published phone capture.

## Reproduce the checks

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

`npm test` runs the lesson and socket-session suites. `test:e2e` runs its own production build, starts a temporary server on **4179** (leave that port free) and tests independent classroom and phone browser contexts. It decodes the actual QR image and exercises touch, pronunciation, teacher actions, reset, reconnection, fullscreen and responsive layouts. Test captures go to `<OS temp>/opencode/ludofrench-qa/`; only the selected checkpoint images above are versioned. See [TASKS.md](TASKS.md) for detailed verification and outstanding classroom checks.

## Repository guide

| Path | Purpose |
| --- | --- |
| `src/classroom/`, `src/teacher/` | Projector and smartphone interfaces. |
| `src/lib/`, `src/ui/` | Client connection, audio mixer and shared UI components. |
| `shared/`, `server/` | Lesson rules, typed protocol, HTTP and real-time room management. |
| `public/art/`, `public/audio/`, `public/marque.svg` | Shipped teaching plates, paint pots, pronunciation and brand mark. |
| `art/` | Blender generator, exported mascot, and Windows voice-generation script. |
| `tests/`, `tests/e2e/` | Unit, socket integration and Playwright browser coverage. |
| `docs/screenshots/` | V0.1 browser captures; not served as runtime assets. |

### Art and sound

- `art/ludo.glb` is a self-contained, Draco-compressed glTF 2.0 model (674,864 bytes). The browser uses baked renders: five studio WebPs (430,426 bytes total) and four transparent pots (31,414 bytes). This keeps the classroom usable without WebGL. To regenerate, run `blender -b -P art/studio.py` with Blender 5.3; it replaces the model and plates.
- `public/audio/` holds twelve local MP3s (179,383 bytes total). The **temporary French voice performance** uses Microsoft Hortense. `art/voice.ps1` can regenerate the clips on Windows with French desktop speech and ffmpeg installed. Feedback chimes use Web Audio.
- The original studio was authored in Blender after the image-generation service returned a credential error. Neither service access nor the initial Blender smoke-test file is needed by the application.

## Known limits and next checks

V0.1 supports one lesson on one server on a **trusted classroom LAN**. Sessions live in memory; stopping the server ends them. A brief connection loss or tab reload can resume the current session while that server remains running. The remote cannot bypass a browser’s local audio-permission gesture.

The automated mobile checks use touch-enabled Chromium emulation. A physical iPhone/Android pairing trial, school Wi-Fi sleep/wake checks, back-row projector legibility and speaker/pronunciation review are still needed. Have a French-speaking teacher validate the pacing and approve or replace the temporary narration before a wider rollout.

Further reading: [Project vision](PROJECT_VISION.md) · [Architecture](ARCHITECTURE.md) · [Design system](DESIGN_SYSTEM.md) · [Milestone checklist](TASKS.md).
