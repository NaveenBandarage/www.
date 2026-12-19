"""Build the local Closed catalogue using the same Caramel install as the editor."""

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path.home() / ".local/share/closed/caramel-2"))
from caramel import CaramelEngine, SAMPLE_RATE
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/closed/guides"
CATALOGUE = ROOT / "components/Closed/guides.json"


def prepare(path):
    wave, rate = sf.read(path, dtype="float32")
    if rate != SAMPLE_RATE or not np.isfinite(wave).all() or np.max(np.abs(wave)) < 0.001:
        raise ValueError(f"Invalid recording {path}")
    # Match spoken levels across takes. Leave headroom for the spatial mix.
    gain = min(0.105 / np.sqrt(np.mean(wave**2)), 0.74 / np.max(np.abs(wave)))
    raw = subprocess.check_output([
        "ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(path),
        "-af", f"atempo=0.84,volume={gain}", "-ac", "1", "-ar", "24000", "-f", "f32le", "-"
    ])
    cue = np.frombuffer(raw, dtype="<f4").copy()
    cue[:240] *= np.linspace(0, 1, 240)
    cue[-1440:] *= np.linspace(1, 0, 1440)
    return cue


def render(folder, ids):
    engine = None
    for index, guide in enumerate(json.loads(CATALOGUE.read_text())):
        key = guide["id"]
        if ids and key not in ids:
            continue
        samples = np.zeros(guide["duration"] * 60 * 24000, dtype="<f4")
        last = 0
        for second, text in guide["cues"]:
            seed = guide.get("takes", {}).get(str(second), 52819 + index * 1000 + second)
            path = folder / f"{key}{second}.wav"
            if not path.exists():
                if engine is None:
                    engine = CaramelEngine()
                engine.generate(text, voice="caramel-2-male", style="thinking",
                                seed=seed, best_of=3, output=path)
            cue = prepare(path)
            start = second * 24000
            if start < last or start + len(cue) >= len(samples):
                raise ValueError(f"Check spacing in {key} at {second}s")
            samples[start:start + len(cue)] = cue
            last = start + len(cue)
        # Constant bitrate keeps seeking accurate across long stretches of silence.
        subprocess.run([
            "ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", "24000",
            "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "80k",
            "-metadata", "artist=Closed", "-metadata", "title=" + guide["title"],
            str(OUTPUT / f"{key}.mp3")
        ], input=samples.tobytes(), check=True)
        print("Rendered", key, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("ids", nargs="*", help="Optional guide IDs to rebuild")
    parser.add_argument("--takes", type=Path, help="Reuse reviewed WAV takes from this directory")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as temp:
        render(args.takes or Path(temp), args.ids)
