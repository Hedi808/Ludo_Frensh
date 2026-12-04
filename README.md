# LudoFrench · Le monde de Ludo

One teacher, one projection and one **Pavé tactile**. Children aged 4–8 explore nine French subjects through a picture atlas and Ludo’s painting studio. They listen, point and answer together; the teacher decides when to turn the page. No student accounts or individual devices.

## Install and start

Install **Node.js 22.12 or newer**, including npm. Use [`fix/illustrated-quality-mode`](https://github.com/Hedi808/Ludo_Frensh/tree/fix/illustrated-quality-mode) for the complete six-phase classroom pilot build. The previously published [`phase3/character-and-sound`](https://github.com/Hedi808/Ludo_Frensh/tree/phase3/character-and-sound) branch retains the V0.3 candidate; its implementation checkpoint is [`819976a`](https://github.com/Hedi808/Ludo_Frensh/commit/819976a095dac0400be303bf3013520a502d74f3). [`phase2/living-studio`](https://github.com/Hedi808/Ludo_Frensh/tree/phase2/living-studio) retains V0.2 and `main` retains V0.1.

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
4. Look for **Connecté** on both screens. Slide on the pad to aim at a subject on the Accueil; tap once to open it. Choose **Découvrir** to turn the first page. Ordinary use works on local HTTP and does not request sensor permission.

Use **Leçon** for private teaching prompts, direct subject or answer selection, celebration, sound and restart. The **Pavé tactile** is the default input. **Spot lumineux** follows the cursor. **Retour à l’accueil** on the projection or phone returns to the nine subjects without losing the room. Keyboard users can Tab to any portal, press Enter/Space and navigate lessons with the arrow keys.

**If pairing fails:** keep the classroom page open, check the current code, use the displayed computer address, and allow Node on the computer’s **private** network firewall. School guest networks may isolate clients. Only one phone controls a session; disconnect the old remote before switching phones. If audio is blocked after a refresh, click **Activer le son en classe** on the computer.

### Teach with the atlas

| Sujet | Activités de classe |
| --- | --- |
| L’alphabet | One uppercase/lowercase pair at a time from A to Z. Ludo says the French letter name once; the example word and picture stay on screen. Replay, random discovery and matching cases are available. |
| Les nombres | Count groups of 1–10 apples; choose a number, match a quantity or assemble the number sequence. |
| Les couleurs | Explore the 17-colour **Nuancier**, play three classroom games, open the **Cahier de coloriage**, or visit the original **Chevalet de Ludo**. |
| Les animaux | Ten animals; find the matching picture, or choose **Associer** to name the animal from its portrait and Ludo’s spoken clue. |
| Les formes | Six shapes; match an everyday object such as a clock or pennant to its shape. |
| Les fruits | Eight fruits; identify their pictures and use colour and shape clues to find the fruit in this basket. |
| Les jours de la semaine | Select a calendar block, find the day before/after another, or assemble the whole week. No day is labelled “today”. |
| Les saisons | Four illustrated landscapes; identify seasons and match flowers, a parasol, leaves and a scarf to their pictured environments. Conditions vary by place. |
| Le corps humain | Seventeen external parts on Camille, including front/back and enlarged detail views. Select a part to hear it, point to a named region, or match a highlight to its word. |

**Découvrir** and **Écouter Ludo** are repeatable. Feedback does not turn the page: use **Suivant** or **Terminer** when the class is ready. Both the atlas and the colouring book work at every quality without starting WebGL. Only **Chevalet de Ludo** requests the live renderer. All vocabulary and prompts have local French speech; if an atlas recording cannot decode, the classroom tries an installed local French voice, otherwise text and replay remain available.

### Teach colours and draw together

**Accueil → Les couleurs** opens on *rouge*. Choose a labelled swatch or turn the page. Ludo says the colour name once, presents its painted sample and a matching object. Returning from the colouring book or easel restores the word silently; **Écouter Ludo** deliberately repeats it. **Les 12 couleurs** contains rouge, bleu, jaune, vert, orange, violet, rose, marron, noir, blanc, gris and turquoise. **Les nuances** adds beige, bleu clair, bleu foncé, vert clair and vert foncé without crowding the first palette.

- **Trouver la couleur**: hear a colour and choose its swatch.
- **Quelle couleur ?**: look at the illustrated object and choose the word for its colour.
- **Associer les couleurs**: look at a paint sample and choose the matching object. A friendly retry or celebration leaves the question on screen.

In **Cahier de coloriage**, open the model title for all eight sheets, or use its arrows: maison, arbre, soleil et nuages, papillon, poisson, fleur, voiture, chat. Every page keeps its own work while the room exists. Choose **Remplir** to colour one enclosed area. Drag a mouse, pen or finger with **Pinceau**, or erase parts of previous brush marks with **Gomme**. Choose **Fin**, **Moyen** or **Large**. The outline and underlying fills survive erasing. Use **Annuler le geste** and **Rétablir** to revisit edits; **Effacer → Oui, effacer** clears only the current page. Cancelling leaves it untouched.

**On the phone:** use the usual Pavé tactile to select colours, templates and tools. To fill, aim and tap. To draw or erase, aim at the sheet and **tap once to lower the tool, slide on the pad, tap again to lift it**. Leaving the sheet lifts the tool. Completing all fill regions celebrates; for a freehand picture choose **Mon dessin est prêt**. Reloading or changing quality preserves completed edits; in-progress marks are cancelled on interruption. Closing the server ends the in-memory room and its drawings.

<details><summary>Archived Phase 4 motion pilot and optional TLS setup</summary>

Motion is deferred. The normal server does not advertise it, accept absolute aim or offer a movement tab. The retained pilot is exposed only on an explicitly configured `LF_MOTION_REVIEW=1` server (including its separate regression fixture). The steps below apply to that pilot only.

### Aim with your wrist

1. Pair on **trusted HTTPS** (setup below). On the phone, open **Mouvement → Activer le mouvement**. Allow orientation access if the browser asks. Opening the link or switching tabs alone never requests permission.
2. Hold the phone comfortably, screen facing up enough to see the button. Point the **top edge of the display** at the middle of the projection. Hold still and tap **Calibrer**. The cream ring with a gold centre marks your aim.
3. Turn your wrist left/right or raise/lower the top edge. Movement only aims. Touch **Sélectionner / Peindre** to activate the lesson control under the ring. In the painting demonstration, select a pictured pot, then the paper. An empty area does nothing. The phone confirms when a press was forwarded; the projection shows the actual result.
4. To correct drift, point at the middle again and press **Recentrer**. Under **Réglages de la visée**, adjust sensitivity, the neutral zone or either axis; **Recalibrer** pauses aiming until you choose a new centre. A screen rotation requires fresh calibration. Volume, mute and spotlight are available without switching back to the lesson.
5. Choose **Pavé tactile** at any time, including after denial or missing readings. Pairing and lesson progress stay in place. Leaving motion mode, locking/backgrounding the phone or losing the connection stops the sensor. After returning/rejoining, explicitly enable and calibrate again. If a browser stops reporting while held very still, reactivate and move the phone gently.

### Trusted HTTPS for a LAN phone

`http://localhost` on the computer can be a secure context; **`http://<computer-LAN-IP>` on the phone is not**. HTTP remains useful for the lesson and touchpad. `PUBLIC_ORIGIN` alone changes an advertised address; it does **not** enable encryption. Use the phone’s top-level Safari/Chrome browser rather than an embedded QR-reader view.

For local development on devices you administer, install [mkcert](https://github.com/FiloSottile/mkcert#installation) on the computer. In PowerShell, from the project directory:

```powershell
$lan = Read-Host 'IPv4 address of the computer on the phone network'
$dir = Join-Path $env:LOCALAPPDATA 'LudoFrench\dev-tls'
New-Item -ItemType Directory -Force $dir | Out-Null
mkcert -install
$env:LF_TLS_CERT = Join-Path $dir 'classroom.pem'
$env:LF_TLS_KEY  = Join-Path $dir 'classroom-key.pem'
mkcert -cert-file $env:LF_TLS_CERT -key-file $env:LF_TLS_KEY localhost 127.0.0.1 $lan
$env:PUBLIC_ORIGIN = "https://${lan}:5443"
npm run dev -- --port 5443
```

- The certificate must cover the **exact IP or DNS name** in the QR code. Open `https://localhost:5443/` on the computer. On the phone, scan the new QR or open `https://<computer-LAN-IP>:5443/teacher` and enter its code. Both devices must see a valid certificate with **no warning**. A changed DHCP address may need a new certificate and pairing URL.
- Transfer **only the public `rootCA.pem`** from the directory printed by `mkcert -CAROOT`, through a trusted channel. On iOS install the profile, then enable [full trust for the root](https://support.apple.com/en-us/102390) under **General → About → Certificate Trust Settings**. On Android, install it as a **CA certificate** in security/credential settings, as permitted by device policy; browser/profile trust can vary. Remove the development CA from test devices after the pilot. Keep the CA key and server key private, outside the repository and all served directories.
- On managed school devices, use an IT-issued certificate trusted by those devices, or a trusted HTTPS reverse proxy that also forwards `/socket.io/` upgrades. If the phone cannot trust the certificate or the network isolates clients, use the touchpad on a reachable network. Do not accept a certificate warning or disable browser security to enable sensors.
- The same TLS variables work with `npm run build` then `npm start -- --port 5443`. For a transport check from a second terminal: `node scripts/check-controller-tls.mjs https://<computer-LAN-IP>:5443 <path-to-public-rootCA.pem>`. It checks both pages, the advertised origin, HTTPS polling, WebSocket upgrades, pairing and pointer delivery. This does not test the phone’s hardware or install trust on it.

</details>

### Production build

```sh
npm run build
npm start
```

This uses the same port and routes. Stop the development server first, or pass a different port, e.g. `npm start -- --port 5180`. One Node process serves the UI and Socket.IO; publishing `dist/` alone (including on GitHub Pages) will not run a paired session.

`PORT` sets the listener (default `5173`). If a VPN or extra network adapter gives the QR code the wrong address, set `PUBLIC_ORIGIN` in the launching shell to the computer’s **phone-reachable origin**, including scheme and port, then restart and pair again. An HTTPS reverse proxy must forward both HTTP requests and `/socket.io/` WebSocket upgrades to this process.

## Teach in the living studio

Choose **Les couleurs → Chevalet de Ludo** for the original four-pot walkthrough:

1. On the computer, click **Écouter Ludo**. His mouth and chin follow the French recording; the class can listen before the teacher chooses **Commencer**.
2. From the phone, advance to *jaune*, open the demonstration and select a pigment. Ludo steps to the easel, dips the held brush into a matching sample, marks the relief and lifts the bristles. **Pause des animations**, **Repeindre** and **Effacer la toile** remain teacher actions.
3. During a question, Ludo attends to the class. An incorrect choice gets a gentle nod; a correct choice gets a short acknowledgment. Use **Passer le geste** to interrupt a flourish without changing the answer or lesson step.
4. Under **Son de la classe**, open **Réglages du son** for voice, effects, atmosphere and music. Ambience and the music box start off. **Mode calme** keeps pronunciation and selection available while suppressing decorative sound and motion. **Ludo parle** on the phone reports actual classroom playback.

In the **Peindre** demonstration, the box to the left of the paper holds **12 colours and five shades**. On short screens, switch between **Couleurs** and **Nuances**. Pick a well on the projection, aim and tap it with the **Pavé tactile**, or choose it under **Leçon** on the phone. This loads the brush and says the name. The picture keeps its colour until you touch the paper or choose **Repeindre**. The four pots on the bench still teach the original four words. For freehand drawing and saved template pages, open the **Cahier de coloriage** instead.

This working version uses one **neural** French voice (Kokoro `ff_siwis`). Playback needs the classroom server, not an internet TTS connection. [Listen to the review set](docs/review/phase7/AUDITION.md) · [Generation and credits](docs/review/phase7/VOICE.md).

**Archived Phase 3 audio and motion:** [Ludo greets the class and paints an apple (9.37 s)](docs/review/phase3/speech-and-stroke.webm). For comparison: [V0.2 motion](docs/review/phase3/before-motion.mp4) · [Phase 3 classroom walkthrough](docs/review/phase3/after-motion.webm) · [Classroom audio excerpt](docs/review/phase3/classroom-mix.webm) · [Animation and sound reference](ANIMATION_AUDIO.md).

Use **Commencer** or the phone’s **Suivant** to discover the four words. During discovery, **Ouvrir la démonstration** lets the group choose a pot, colour the shape, pause mid-stroke, repeat or clear the canvas. In **Jeu**, accept the class’s spoken choice by touching a physical pot, its nameplate or its colour on the phone. Reveal/hide the answer as needed. **Réviser les couleurs** is available after the last response and at the conclusion. No animation advances the lesson.

Use **Réglages de l’atelier** on the computer to choose Haute, Équilibrée (default), Légère or Illustrée. You can switch mid-lesson without refreshing or pairing again. In **Illustrée**, click or tap the pot itself, then the paper on the easel to paint; the phone touchpad and keyboard-accessible captions work too. The settings panel identifies the active mode and tells you when a requested 3D preset is still loading. The illustration stays interactive during that handoff.

The lightweight phone UI never loads the GLB or Three.js. **Pause des animations** holds Ludo and the paint stroke; **Arrêter le son** interrupts playback independently.

**Plein écran** belongs to the whole classroom. Click it locally on Accueil, in a lesson, at the easel, in the drawing book or in a classroom dialog. **Quitter le plein écran** or **Échap** returns to the window. Navigating subjects preserves native fullscreen. The phone cannot supply browser activation for the projector. In an iframe without fullscreen permission, on an unsupported mobile browser or after rejection, the distinct **Mode immersif dans la fenêtre** leaves browser chrome in place. Open the classroom URL directly for native fullscreen where supported. See [Phase 6 verification](TEST_REPORT.md#phase-6-colours-colouring-and-fullscreen).

| Classroom browser | What to expect |
| --- | --- |
| Standalone Windows Chrome | Native enter/exit and Escape verified against the actual window and monitor bounds. The classroom moves with its browser: place the window on the intended display first. |
| Other desktop browsers / Safari | The app checks the actual standard or prefixed API. A WebKit-only path was exercised with simulated events; physical Safari and Firefox were not part of the browser run. |
| Restricted viewer or device without element fullscreen | Use the labelled in-window mode or open the classroom directly in a supported browser. Pairing and the phone pad do not depend on native fullscreen. |

| Surface | Implemented |
| --- | --- |
| Classroom | Full-viewport physical slate, live articulated Ludo, raycast paint pots, fillable reliefs, illustrated fallback, four guided questions, revision and celebration. |
| Phone | Private teaching notes, navigation, sound and the relative touchpad with tap-to-select and spotlight. |
| Synchronization | QR or manual pairing, server-owned lesson state, one active teacher, reload recovery and automatic reconnection after a dropped connection. |

**Visual review:** [V0.2 classroom](docs/review/phase3/before.webp) → [Phase 3 classroom](docs/review/phase3/welcome.webp) · [Native Windows fullscreen](docs/review/phase3/windows-fullscreen.png) · [Brush contact](docs/review/phase3/paint.webp) · [Phone mixer](docs/review/phase3/phone-mixer.webp). The test report also retains the V0.1 and V0.2 evidence.

## Reproduce the checks

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

`npm test` covers the registry, books, paper journal, colour reducers, direction, audio, pointer math, retained sensor lifecycle and rooms. `test:e2e` builds for production and runs independent classroom and phone contexts. Leave **4179** free for normal classrooms and **4180** for the isolated motion-pilot regression fixture. See [Phase 6 verification](TEST_REPORT.md#phase-6-colours-colouring-and-fullscreen), [reviewed screenshots](docs/review/phase6/README.md) and the [physical classroom checklist](TASKS.md#next-one-real-classroom-pilot).

## Repository guide

| Path | Purpose |
| --- | --- |
| `src/classroom/`, `src/teacher/` | Projector and smartphone interfaces. |
| `shared/subjects.ts`, `shared/book.ts`, `src/universe/`, `public/atlas/` | Curriculum, exercises, Accueil, picture book, body diagram and local illustrations. |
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

Use this build on a **trusted classroom LAN**. Sessions live in memory; stopping the server ends them. A brief connection loss or tab reload can resume the subject, page, exercise and answer while that server remains running. The remote cannot bypass a browser’s local audio-permission gesture.

The automated mobile checks use touch-enabled Chromium emulation. Physical iPhone/Android pairing and sleep/wake on school Wi-Fi, back-row projector legibility, speaker/pronunciation review and a full lesson on the oldest classroom computer are still pending. The [Phase 3 performance comparison](TEST_REPORT.md#controlled-rendering-comparison) measures repeated idle, speech, paint, reward and cursor workloads on one Intel UHD system. It does not establish sustained projector frame rates.

Further reading: [Project vision](PROJECT_VISION.md) · [Architecture](ARCHITECTURE.md) · [Design system](DESIGN_SYSTEM.md) · [Verification, measurements and manual checklist](TEST_REPORT.md) · [Milestone checklist](TASKS.md).
