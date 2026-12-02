# L’atelier de Ludo

## Phase 3 motion and sound direction

Keep the V0.2 slate, honey button, enamel labels, Fredoka and Nunito Sans. The new foreground action is the fox’s performance. A beat has an anticipation, a readable held pose, and a return. Pupils, brow and ears have smaller travel than the head. The brush stays in the paw; the paint’s leading edge follows its tip. The word on the slate remains at least 80% opaque during a change. Four slow light grains are confined to the window during the welcome; active teaching quiets them.

The only new opening action is **Écouter Ludo**, beside **Commencer**. A small voice mark appears in the existing speech balloon only during playback. An answer earns a small seal near the easel; manual group praise and the conclusion get a short ribbon. In calm/reduced mode keep a static acknowledgment without confetti. On the phone the four labelled faders sit inside a closed-by-default sound panel; previous/next keep their thumb dock. [Screens and motion review](TEST_REPORT.md).

## Established layout — the living studio (Phase 2)

One full-bleed miniature stage. The word lives **on a hanging slate**; answers are **actual pots on a carpenter’s workbench**, with small ivory enamel nameplates. Ludo and the easel share the children's eye line. Use the green slate `#214d49`, warm chalk `#fff8df`, honey action `#ffce63`, eucalyptus woodwork, and the existing vermilion/cobalt/sunflower/clover pigments. Preserve Fredoka for words and Nunito Sans for directions. No website header band, hero container, answer-card grid or bottom footer band on the projector.

Brand, chapter progress and local utilities are small floating edge controls. A short direct instruction, one main action, an identifiable object example and all four pots stay in the same frame. During painting a small lens move draws attention to the easel. The nameplates, outline, vocabulary and feedback work without a colour-only signal. Keyboard users can choose the same pots and canvas using focused buttons.

On the phone, keep private notes above contextual classroom actions and previous/next within a fixed thumb dock. Painting colours and clear/repeat are shown only in demonstration mode. Motion uses a held rest pose, brief gestures, a brush stroke and short celebration; there is no countdown or continuous music. Teacher pause and OS reduced motion take precedence over decorative animation.

The inventory and review below describe the **preserved V0.1 reference**, not the Phase 2 layout. See [actual comparisons](TEST_REPORT.md) and the [asset manifest](ASSET_MANIFEST.md).

## Design brief and implementation inventory

A small stop-motion painter’s studio, presented like a double-page picture book. The hero is the world itself, not a catalogue or landing page. Clay, turned wood, glassy paint, a tilted French beret, and a brilliant paintbrush give the lesson its visual identity.

```text
flower / LudoFrench | Écran de classe                  pair • fullscreen
┌────────────────────────────────────────────────────────────────────┐
│ L’atelier de Ludo                 Bonjour !                        │
│ Les                               fox + brush + wooden easel       │
│ couleurs                          sunlit studio / pots / window    │
│ one spoken invitation                                              │
│ Commencer →                                                        │
└────────────────────────────────────────────────────────────────────┘
Notre palette                                      Touchez pour écouter
   pot / rouge       pot / bleu       pot / jaune       pot / vert
Introduction —— Découverte —— Jeu —— Bravo !                    ‹    ›
```

- Paper `#fbfaf7`, ink `#2b283d`, iris `#5549cd`, honey plaster `#ffe7ad`, terracotta `#ec644e`, leaf `#438f65`. Palette tiles use lightly tinted paper and darker matching ink; labels and object silhouettes accompany colour.
- Self-hosted Fredoka for the wordmark, colour names and lesson title. Nunito Sans for controls, notes and navigation. Sentence case. The big headings keep their natural rounded shapes and tight optical spacing. No all-caps marketing text.
- One spacious landscape story window; left-align text, reserve the right for Ludo. One short row of paint samples. A quiet, navigable four-chapter rail. On narrow screens make room for the artwork and wrap the palette two by two.
- Controls have a solid 2–4 px lower edge, generous pointer targets, rounded outline icons, visible focus, and a short pressed movement. Reserve the brightest action colour for what happens next. No continuous background music or animated distractions.
- A brief scene entrance, speaking-pot movement, a transient pointer and opt-in spotlight. Confetti is short and non-blocking. Reduced motion replaces movement with a stationary acknowledgement.
- Phone: same ink, type and paint, but a one-column lesson cue, a generous next button, and dedicated touchpad mode. Native dialogs keep setup and reset outside the lesson.
- All words, buttons, speech bubbles, accessibility labels, status and feedback are live DOM. Studio images use natural lighting with no colour wash over the mascot. Baked 3D means identical artwork on an integrated-GPU school laptop and a high-end projector.

## Asset provenance

The built-in image tool failed with `Invalid credential` at concept generation. No image-generated art or accepted external concept exists. The text-and-layout brief above is the design reference. The alternative is original, reproducible Blender art. No CLI image service, API key, placeholder illustration or stock character is required.

## Visual review of the built lesson

The Blender plates and actual browser screenshots were opened and compared against the studio brief. There is no external concept image to claim a pixel match against. The Playwright and Chrome DevTools paths were used; the separate Browser/IAB plugin was not installed.

| Design check | Rendered finding and resolution |
| --- | --- |
| Projector hierarchy | At 1440×900 the two-line title, single invitation and start control sit on uninterrupted honey plaster. The mascot and easel have a separate visual field. The four speaking pots and chapter rail fit the same viewport. |
| Physical materials and palette | The initial lighting proof muted red and blue too much. The final Blender colour transform preserves the saturated pigments and the soft contact shadows. The stage edge blends into the set without a wash over Ludo. |
| Child-readable word examples | The easel now changes with every colour. Inspecting the introductory painting also exposed a dark geometry seam; rebuilding the hill contour removed it. |
| Tactile palette and answer feedback | Four labelled, raised paint pots match the studio props. Selection adds an outline and a check, not colour alone. After a reveal the hint reads “Réponse révélée”, instead of asking for another selection. |
| Framing on small screens | A short landscape frame initially cropped Ludo’s beret and feet. It now contains the whole miniature. Portrait uses a stacked story window and 2×2 palette. |
| Practical remote | At 393×852 the next action, teaching cue, playback, spotlight and celebration are readable, with destructive actions lower down. The touchpad is a separate large gesture surface. |

The introductory visible copy matches the design inventory. Session status, audio permission help, game feedback, and reconnection notices are conditional functional text. The pots replace the preliminary paint-dollop idea so the teaching controls are the same objects children see on Ludo’s workbench.
