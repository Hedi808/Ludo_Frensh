"""Authoring only. Render complete fr-FR utterances; install only a verified complete set.

Usage and asset/voice credits: docs/review/phase7/VOICE.md. No runtime model or API.
"""

import argparse
from dataclasses import dataclass
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import subprocess as sp

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro
from phonemizer.backend import EspeakBackend

ROOT = Path(__file__).resolve().parents[1]
BASE = "59f21d5933de89d45670776fa45afa1117a4ab96"
MODEL = (
    "kokoro-v1.0.onnx",
    "beb0d1848dee9a49da392cc3df26958d46cfa35d321edf434f52949153f0df3a",
)
STYLES = (
    "voices-v1.0.bin",
    "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
)
VOICE = "ff_siwis"
SOURCE = "Kokoro-82M v1.0 / ff_siwis (fr-FR), neural synthesis"
RIGHTS = "Kokoro weights: Apache-2.0. French voice data: SIWIS French Speech Synthesis Database, CC BY 4.0. See ASSET_MANIFEST.md."
# Letter NAMES, not the two printed glyphs or their example words. Override
# ambiguous G2P spellings (e.g. E, W, X) in discovery AND the full questions.
ABC = [
    p.replace("_", " ")
    for p in "a be se de ø ɛf ʒe aʃ i ʒi ka ɛl ɛm ɛn o pe ky ɛʁ ɛs te y ve dubləve iks i_ɡʁɛk zɛd".split()
]


def sha(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def save(p, data):
    p.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def catalog():
    studio = json.loads(
        (ROOT / "src/lib/narration.json").read_text(encoding="utf-8-sig")
    )
    atlas = json.loads(
        (ROOT / "src/lib/atlasNarration.json").read_text(encoding="utf-8-sig")
    )
    lines = {}

    def add(key, spec):
        path = spec["path"]
        row = lines.setdefault(path, {"text": spec["text"], "keys": []})
        if (
            not re.fullmatch(r"/audio/(?:[\w-]+/)*[\w-]+\.mp3", path)
            or row["text"] != spec["text"]
        ):
            raise ValueError(f"Conflicting or invalid path: {path}")
        row["keys"].append(key)

    for key, item in {**atlas, **studio}.items():
        add(key, item)
        if item.get("fallback"):
            add(key + ":fallback", item["fallback"])
    disk = {
        "/" + p.relative_to(ROOT / "public").as_posix()
        for p in (ROOT / "public/audio").rglob("*.mp3")
    }
    if disk != set(lines):
        raise ValueError("Speech inventory and manifests disagree")
    return lines, studio


@dataclass(frozen=True)
class Line:
    # Only body + punctuation are delivered. Optional neighbouring phrases
    # give the network prosodic context, not extra spoken words for the child.
    body: str
    punctuation: str = ""
    left: str = ""
    right: str = ""


class NoBreak(ValueError):
    """This delivery has no safe inter-phrase edit; use a whole new take."""


def phone_line(key, text, backend):
    def g2p(s):
        return (
            backend.phonemize(
                [s.replace("’", "'").replace("«", "“").replace("»", "”")], strip=True
            )[0]
            .replace("-", "")
            .replace("yˈit", "ɥˈit")
        )

    letter = re.fullmatch(r"atlas/alphabet-(mot|find|match)-(\d+)", key)
    if letter:
        index = int(letter[2])
        name = ABC[index]
        glyph = chr(65 + index)
        accented = re.sub(r"([aeiøyɛo])(?!.*[aeiøyɛo])", r"ˈ\1", name)
        if letter[1] == "mot":
            if glyph in "AP":
                return Line(accented, ".", left="də lalfabˈɛ : ")
            if glyph in "BCJUV":
                return Line(name, "?", left="ʁəɡˈaʁd sˈa. ")
            if glyph in "FKLMNORSTX":
                return Line(accented, ".", left="ʁepetˈɔ̃ ɑ̃sˈɑ̃bl : ")
            if glyph in "IQ":
                return Line(accented, ".", left="vwasˈi la lˈɛtʁ : ")
            if glyph == "E":
                return Line("“" + name + "”", ".")
            return Line(name, ".")
        head, trail = re.fullmatch(r"(.+?)\s+[A-Z]\s*([?.!])", text).groups()
        head = g2p(head)
        if letter[1] == "match":
            return Line(head + (". " + name if glyph == "T" else " " + accented), trail)
        if glyph in "QTU":
            return Line(head + " " + accented, trail, right=" pʁɑ̃ tɔ̃ tˈɑ̃.")
        if glyph == "M":
            return Line(head + " " + name, trail, right=" kɔm dɑ̃z œ̃ mˈo.")
        if glyph == "J":
            return Line(head + " : " + accented, "?")
        if glyph == "E":
            return Line(head + " : " + name, trail)
        return Line(head + " " + name, trail)
    word = text.rstrip(".!?").casefold().replace("’", "'")
    if word in ["le dos", "trois", "dix", "l'été"]:
        return Line(g2p(word), ".", right=" kɔm dɑ̃z œ̃ mˈo.")
    if word == "un":
        return Line(g2p(word), " !", left="lydˈo tə dˈi : ")
    if word in ["bleu", "huit"]:
        return Line(g2p(word), "…")
    if word == "deux":
        return Line(g2p(word), ".")
    if word == "blanc":
        return Line(g2p(word), " !")
    if word == "le cou":
        return Line(g2p(word), " !", right=" pa də pʁesipitɑsjˈɔ̃ !")
    if word == "rouge":
        return Line(g2p(word), ".")
    return Line(g2p(text))


def render(engine, session, line):
    phones = line.left + line.body + line.punctuation + line.right
    unknown = set(phones) - engine.tokenizer.vocab.keys()
    if unknown:
        raise ValueError(f"Unmapped phonemes {unknown!r}: {phones}")
    tokens = engine.tokenizer.tokenize(phones)
    if not 0 < len(tokens) <= 510:
        raise ValueError("Invalid utterance length")
    # Full-precision export: float32 speed; one inference, native prosody.
    inputs = {
        "input_ids": np.array([[0, *tokens, 0]], dtype=np.int64),
        "style": engine.get_voice_style(VOICE)[len(tokens) - 1],
        "speed": np.array([1.0], dtype=np.float32),
    }
    wave, durations = session.run(["waveform", "duration"], inputs)
    wave = wave.ravel()
    d = durations.ravel()
    if not line.left and not line.right:
        return wave
    step = len(wave) / d.sum()

    def edge(n):
        return int(step * d[: n + 1].sum())  # includes initial pad token

    def quiet_boundary(a, b, threshold, min_windows):
        # Token durations locate a band, not a sample-accurate edit. Require a
        # contiguous quiet interval (overlapping 10 ms RMS windows). A single
        # low sample or a clock estimate is never permission to cut voiced audio.
        j = np.arange(max(0, a), min(len(wave) - 240, b), 120)
        power = np.array([np.mean(wave[i : i + 240] ** 2) for i in j])
        quiet = np.flatnonzero(power < threshold**2)
        runs = np.split(quiet, np.where(np.diff(quiet) > 1)[0] + 1)
        run = max(runs, key=len)
        if len(run) < min_windows:
            raise NoBreak("No quiet boundary for " + phones)
        return int(j[run[len(run) // 2]] + 120)

    if line.left:
        mid = edge(len(line.left))
        return wave[quiet_boundary(mid - 5040, mid - 600, 0.007, 4) :]
    a = len(line.body)
    return wave[
        : quiet_boundary(
            edge(a) - 2780, edge(a + len(line.punctuation) + 2) - 720, 0.006, 5
        )
    ]


def master(wave, sr):
    if sr != 24000 or not np.all(np.isfinite(wave)):
        raise ValueError("Invalid synthesis")
    # Preserve consonant onsets and breath tails, removing only edge silence.
    hits = np.flatnonzero(abs(wave) > 0.0018)
    if not len(hits):
        raise ValueError("Empty synthesis")
    wave = wave[max(0, hits[0] - 1320) : hits[-1] + 2641].copy()
    fade = min(96, len(wave) // 2)
    wave[:fade] *= np.linspace(0, 1, fade)
    wave[-fade:] *= np.linspace(1, 0, fade)
    # Measure, then apply ONE bounded static gain. No dynamic compression,
    # time-stretch or pitch shifting. Pad the METER only for sub-400 ms words.
    pcm = [
        "ffmpeg",
        "-hide_banner",
        "-nostats",
        "-f",
        "f32le",
        "-ar",
        "24000",
        "-ac",
        "1",
        "-i",
        "pipe:0",
    ]
    metered = np.pad(wave, (0, max(0, 10800 - len(wave))))
    log = sp.run(
        pcm
        + ["-af", "loudnorm=I=-20:TP=-2:LRA=11:print_format=json", "-f", "null", "-"],
        input=metered.astype("<f4").tobytes(),
        capture_output=True,
        check=True,
    ).stderr.decode()
    measured = float(json.loads(log[log.rindex("{") : log.rindex("}") + 1])["input_i"])
    if not math.isfinite(measured):
        raise ValueError("Ungateable utterance")
    db = min(8.0, max(-8.0, -20.0 - measured), -2.5 - 20 * math.log10(max(abs(wave))))
    return (wave * 10 ** (db / 20)).astype("<f4"), round(measured + db, 2)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--models", type=Path)
    a.add_argument("--out", required=True, type=Path)
    a.add_argument("--install", action="store_true")
    args = a.parse_args()
    out = args.out.resolve()
    if out == ROOT or ROOT in out.parents:
        raise ValueError("Keep authoring output outside the checkout")
    lines, studio = catalog()
    inventory = out / "voice-inventory.json"
    if args.install:
        report = json.loads(inventory.read_text(encoding="utf8"))
        rows = {r["path"]: r for r in report["files"]}
        if set(rows) != set(lines):
            raise ValueError("Incomplete set; nothing installed")
        for p, r in rows.items():
            if (
                sha(out / p[1:]) != r["sha256"]
                or r["text"] != lines[p]["text"]
                or r["keys"] != lines[p]["keys"]
            ):
                raise ValueError("Changed take or mapping: " + p)
        for p in rows:
            shutil.copyfile(out / p[1:], ROOT / ("public" + p))
        for spec in studio.values():
            spec.update(
                source=SOURCE, rights=RIGHTS, duration=rows[spec["path"]]["seconds"]
            )
            if spec["fallback"]:
                spec["fallback"]["duration"] = rows[spec["fallback"]["path"]]["seconds"]
        save(ROOT / "src/lib/narration.json", studio)
        review = ROOT / "docs/review/phase7"
        review.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(inventory, review / inventory.name)
        print(f"{len(rows)} local recordings installed")
        return
    if not args.models:
        a.error("--models is required to render")
    for n, digest in (MODEL, STYLES):
        if sha(args.models / n) != digest:
            raise ValueError("Model digest mismatch: " + n)
    ort.set_seed(7)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 4
    opts.inter_op_num_threads = 1
    sess = ort.InferenceSession(
        str(args.models / MODEL[0]), opts, providers=["CPUExecutionProvider"]
    )
    engine = Kokoro.from_session(sess, str(args.models / STYLES[0]))
    backend = EspeakBackend(
        language="fr-fr",
        preserve_punctuation=True,
        with_stress=True,
        language_switch="remove-flags",
    )
    base = {}
    for row in sp.check_output(
        ["git", "ls-tree", "-rl", BASE, "public/audio"], cwd=ROOT, encoding="utf8"
    ).splitlines():
        meta, p = row.split("\t", 1)
        base[p.removeprefix("public")] = meta.split()[2:]
    report = {
        "oldRevision": BASE,
        "oldVoice": "Microsoft Hortense Desktop (fr-FR)",
        "newVoice": SOURCE,
        "modelSha256": MODEL[1],
        "voicesSha256": STYLES[1],
        "files": [],
    }
    for i, (p, line) in enumerate(sorted(lines.items())):
        plan = phone_line(line["keys"][0], line["text"], backend)
        phones = plan.body + plan.punctuation
        try:
            wave = render(engine, sess, plan)
            if (plan.left or plan.right) and (
                len(wave) < 3600 or np.max(abs(wave)) < 0.03
            ):
                raise NoBreak("Empty contextual take")
        except NoBreak:
            # Never force a cut. Render the same entire word/prompt on its own.
            plan = Line(plan.body, plan.punctuation)
            wave = render(engine, sess, plan)
        wave, lufs = master(wave, 24000)
        target = out / p[1:]
        target.parent.mkdir(parents=True, exist_ok=True)
        sp.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-f",
                "f32le",
                "-ar",
                "24000",
                "-ac",
                "1",
                "-i",
                "pipe:0",
                "-map_metadata",
                "-1",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "64k",
                str(target),
            ],
            input=wave.tobytes(),
            check=True,
        )
        seconds = float(
            sp.check_output(
                [
                    "ffprobe",
                    "-v",
                    "error",
                    "-show_entries",
                    "format=duration",
                    "-of",
                    "csv=p=0",
                    str(target),
                ],
                encoding="utf8",
            ).strip()
        )
        old_hash, old_bytes = base[p]
        report["files"].append(
            dict(
                path=p,
                **line,
                phonemes=phones,
                oldGitBlob=old_hash,
                oldBytes=int(old_bytes),
                sha256=sha(target),
                bytes=target.stat().st_size,
                seconds=round(seconds, 3),
                masterLUFS=lufs,
            )
        )
        if plan.left or plan.right:
            report["files"][-1]["discardedContext"] = {
                "before": plan.left,
                "after": plan.right,
            }
        if i % 40 == 0:
            print(f"{i + 1}/{len(lines)}: {p}", flush=True)
    save(inventory, report)
    print("Complete. Use --install to publish the validated set locally.")


if __name__ == "__main__":
    main()
