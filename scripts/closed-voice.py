"""Render short English meditation cues with the local Cloudy Caramel-2 install."""

import io
import json
from pathlib import Path
import secrets
import signal
import subprocess
import sys
import tempfile

# The engine and its weights stay outside the website and its build output.
sys.path.insert(0, str(Path.home() / ".local/share/closed/caramel-2"))
from caramel import CaramelEngine, SAMPLE_RATE
import numpy as np
import soundfile as sf


def render(lines, tone, gap):
    engine = CaramelEngine()
    pause = np.zeros(round(SAMPLE_RATE * gap), dtype="float32")
    samples = []
    with tempfile.TemporaryDirectory(prefix="closed-voice-") as folder:
        path = Path(folder) / "cue.wav"
        for line in lines:
            engine.generate(line, voice="caramel-2-male", style=tone,
                            seed=secrets.randbelow(2**30), best_of=2, output=path)
            cue, rate = sf.read(path, dtype="float32")
            if rate != SAMPLE_RATE or not np.isfinite(cue).all() or np.max(np.abs(cue)) < 0.001:
                raise ValueError("Invalid voice recording")
            # Slow down the speech without lowering the voice's pitch.
            raw = subprocess.run([
                "ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(path),
                "-af", "atempo=0.87,volume=-3dB", "-f", "f32le", "-"
            ], check=True, stdout=subprocess.PIPE).stdout
            if samples:
                samples.append(pause)
            samples.append(np.frombuffer(raw, dtype="<f4"))

    out = io.BytesIO()
    sf.write(out, np.concatenate(samples), SAMPLE_RATE, format="WAV", subtype="PCM_16")
    sys.stdout.buffer.write(out.getvalue())


if __name__ == "__main__":
    # Let the temporary directory unwind when a listener cancels a take.
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(1))
    render(**json.load(sys.stdin))
