# The classroom voice

**Kokoro-82M v1.0 · `ff_siwis` · fr-FR.** This is an adult French **neural** voice. The old recordings were produced with Microsoft Hortense Desktop on Windows. No authorized neural-service credentials were configured for this checkout. The new model runs on a CPU at authoring time; the children hear its delivered recordings. [Audition](AUDITION.md) · [Old/new inventory](voice-inventory.json) · [Decoded-file audit](audio-check.json).

## Provenance

- [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M): Apache-2.0 weights. [Voice list](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md): `ff_siwis`, French female voice, trained on less than 11 hours; upstream specifically notes limitations on very short utterances.
- [The SIWIS French Speech Synthesis Database](https://doi.org/10.7488/ds/1705), Yamagishi, Honnet, Garner & Lazaridis (2017), University of Edinburgh / CSTR. [DataCite licence record](https://api.datacite.org/dois/10.7488/ds/1705): **CC BY 4.0**. The professional performer recorded the **source corpus**; she did not record the LudoFrench curriculum. [Credit supplied with the MP3s](../../../public/audio/CREDITS.txt).
- [Pinned ONNX export and voice bank](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1). The authoring script verifies the full-precision `kokoro-v1.0.onnx` and `voices-v1.0.bin` against their SHA-256 values before inference. No weights, source corpus, Python packages or API credentials belong in `public/` or the JS build.

## What plays, and when

| Location | Contract |
| --- | --- |
| `shared/book.ts`, `shared/alphabet.ts` → `src/lib/atlasNarration.json` | 368 atlas replay keys map to 314 files. Shared prompts are recorded once. Uppercase and lowercase are display forms of one entry. The discovery clip contains one name; the example picture/word is for the page. |
| `shared/lesson.ts` → `src/lib/narration.json` | 12 studio primaries, including the three directed lines, plus three local backup takes. The four sculpted teaching pots keep their voice IDs. Each additional easel ink resolves to the matching recorded colour name from the atlas. |
| Projector `src/lib/sound.ts` | First local gesture unlocks Web Audio. Fetch and decode **on demand**, no full-catalogue preload. Up to 24 promises/takes are cached. A new request, mute, stop or navigation invalidates superseded reads. Voice has its own bus, fade and envelope; it ducks effects/music through the original mix. |
| Room / phone | Accepted actions emit cues. Rendering and reconnect snapshots do not regenerate narration. The phone reports playback and controls volume/replay; the computer supplies the sound. Only if an atlas MP3 fails does the existing emergency path try an **installed local** French system voice. This fallback is not the neural recording. |
| Sound design | Foley, ambience and music are synthesized separately in `src/lib/foley.ts`. They were not re-recorded or regenerated. |

Normal lessons and playback require only the running classroom server and the local connection. “Offline” means without **internet**, not without the classroom server. A cold phone cannot pair to an unreachable computer.

## Regenerate outside the build

From the project root, with Python 3.11+ and `ffmpeg`/`ffprobe` on `PATH` (the reviewed environment used Python 3.13 and FFmpeg 9.0.1):

```powershell
$work = Join-Path $env:LOCALAPPDATA 'LudoFrench\voice-authoring'
New-Item -ItemType Directory -Force $work | Out-Null
python -m venv "$work\venv"
$py = Join-Path $work 'venv\Scripts\python.exe'
& $py -m pip install 'kokoro-onnx==0.4.9' 'onnxruntime==1.32.0' 'numpy==2.5.5' 'phonemizer-fork==3.3.2' 'espeakng-loader==0.2.4'
$release = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1'
foreach ($name in 'kokoro-v1.0.onnx','voices-v1.0.bin') {
  curl.exe --fail --location "$release/$name" -o "$work\$name"
}
& $py art/narrate.py --models $work --out "$work\takes"
# Compare and audition the takes before installing a replacement set.
& $py art/narrate.py --out "$work\takes" --install
& $py art/check_narration.py docs/review/phase7/audio-check.json
```

The render enumerates the **existing mappings**, including local backups, and records the corresponding old Git blobs from `59f21d5`. It fails on conflicting text, unmapped phonemes, invalid audio or missing paths. Install is a separate operation that checks the entire staged set against the current catalogue and per-file digests **before copying**. It updates the studio duration/source metadata and inventory, not the atlas key map. The older PowerShell voice generators describe the released six-phase assets; running them would switch assets back to Hortense.

The model receives phonemes, not eSpeak audio. Explicit French names protect against readings such as a Roman numeral for X. Sentence punctuation and context are part of prosody; words are never assembled from recorded syllables. Native playback rate and pitch are retained. Mastering removes edge silence with consonant/breath margins, fades the edges, measures loudness and applies one bounded static gain. Encoding is local, mono, 24 kHz, 64 kb/s MP3. The existing classroom mixer then applies its usual per-clip gain, master volume and limiter.

Some very short names are directed next to a French carrier phrase. Only the requested word or complete question is delivered. A token-duration estimate locates the boundary, then **several contiguous quiet RMS windows** must confirm it. If no suitable break exists the authoring tool renders a new standalone take instead of cutting through speech. `discardedContext` in the inventory identifies the takes that used this method. The independent decoded audit also checks energy over the last 10 ms, not just a peak or a final zero sample.

The classroom files are the selected performances, not a promise that a new synthesis run will be byte-identical. Three same-voice pickups (Q alone, E in the minuscule question, and violet) were selected from the recording sessions, then included in the full inventory, re-decoded and re-tested. They are marked `pickup`; Q’s pre-encode gain measurement was not archived. All three have final file checksums and were included in the post-encode audit.

## Acceptance

File integrity, acoustic measurements and constrained French recognition answer different questions. [The recognizer worksheet](pronunciation-check.json) records what the local engine actually returned; a matched key is not a listening test. A French-speaking teacher should review the alphabet, lexical distinctions, phrasing, warmth and speaker intelligibility using the [audition page](audition.html) before classroom approval.

To reproduce the closed-choice probe on Windows with a locally installed fr-FR recognizer: `powershell -File scripts/check-french-names.ps1 -OutputFile french-check.json`. Its 450 ms silence on either side is for the recognizer only, not present in the classroom MP3s.
