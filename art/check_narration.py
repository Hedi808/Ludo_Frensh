"""Measure the decoded delivery files, independently of the synthesis/mixer gain.

python art/check_narration.py REPORT.json   (numpy, ffmpeg and ffprobe)
"""

import json
import math
from pathlib import Path
import subprocess as sp
import sys

import numpy as np

root = Path(__file__).resolve().parents[1]
rows = json.loads(
    (root / "docs/review/phase7/voice-inventory.json").read_text(encoding="utf8")
)["files"]
measures = []
for row in rows:
    f = str(root / "public" / row["path"].lstrip("/"))
    (stream,) = json.loads(
        sp.check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", f])
    )["streams"]
    if (
        stream["codec_name"],
        stream["sample_rate"],
        stream["channels"],
        stream["bit_rate"],
    ) != ("mp3", "24000", 1, "64000"):
        raise ValueError("Unexpected encoding: " + f)
    pcm = np.frombuffer(
        sp.check_output(
            ["ffmpeg", "-v", "error", "-xerror", "-i", f, "-f", "f32le", "pipe:1"]
        ),
        "<f4",
    )
    hits = np.flatnonzero(abs(pcm) > 0.002)
    if not np.all(np.isfinite(pcm)) or not len(hits):
        raise ValueError("Invalid PCM: " + f)
    # A 400 ms integrated-loudness block is longer than some letters. Pad the
    # meter input, never the file. Read the input measurements, not the filter output.
    log = sp.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-i",
            f,
            "-af",
            "apad=whole_dur=0.45,loudnorm=I=-20:TP=-2:LRA=11:print_format=json",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        check=True,
    ).stderr.decode()
    meter = json.loads(log[log.rindex("{") : log.rindex("}") + 1])
    tp = float(meter["input_tp"])
    lufs = float(meter["input_i"])
    if not math.isfinite(lufs) or tp >= 0:
        raise ValueError("Silent or clipping: " + f)
    tail_rms = round(10 * math.log10(max(1e-12, float(np.mean(pcm[-240:] ** 2)))), 2)
    if tail_rms > -32:
        raise ValueError("Voiced tail ends abruptly: " + f)
    measures.append(
        dict(
            path=row["path"],
            seconds=round(len(pcm) / 24000, 3),
            LUFS=lufs,
            dBTP=tp,
            headMs=round(hits[0] / 24, 1),
            tailMs=round((len(pcm) - 1 - hits[-1]) / 24, 1),
            final10msRMSdBFS=tail_rms,
        )
    )


def extremes(metric):
    ordered = sorted(measures, key=lambda r: r[metric])
    return {
        k: {"value": r[metric], "path": r["path"]}
        for k, r in [("min", ordered[0]), ("max", ordered[-1])]
    }


report = dict(
    files=len(rows),
    encoding="MP3 / 24000 Hz / mono / 64000 bit/s",
    oldBytes=sum(r["oldBytes"] for r in rows),
    newBytes=sum(r["bytes"] for r in rows),
    edgeThreshold="First/last decoded sample exceeding 0.002 FS",
    **{
        k: extremes(k)
        for k in ("seconds", "LUFS", "dBTP", "headMs", "tailMs", "final10msRMSdBFS")
    },
)
Path(sys.argv[1]).write_text(
    json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
)
print(json.dumps(report, ensure_ascii=True))
