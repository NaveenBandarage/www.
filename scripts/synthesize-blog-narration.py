# /// script
# requires-python = ">=3.12,<3.14"
# dependencies = ["mlx-audio==0.6.10"]
# ///

import json
from pathlib import Path
import re
import subprocess
import sys
import textwrap

from huggingface_hub import snapshot_download
import mlx.core as mx
from mlx_audio.tts.utils import load_model
from mlx_audio.utils import load_audio
import numpy as np


def split_for_speech(text):
    text = re.sub(r"\(([^()]+[.!?])\)", r"\1", text)
    text = re.sub(r"\bBtw\b[ \t]*,?[ \t]*(?=\w)", "By the way, ", text, flags=re.IGNORECASE)
    for index, paragraph in enumerate(text.splitlines()):
        chunk = ""
        for sentence in re.split(r"(?<=[.!?…])\s+", paragraph):
            for part in textwrap.wrap(
                sentence, width=620, break_long_words=False, break_on_hyphens=False
            ):
                if chunk and len(chunk) + len(part) + 1 > 620:
                    yield chunk, 0.24
                    chunk = ""
                chunk = f"{chunk} {part}".strip()
        if chunk:
            yield chunk, 0.65 if index == 0 else 0.48


def trim_segment_edges(samples, sample_rate):
    # Keep quiet consonants and breaths close to speech. Use the same padding
    # at each cut so the model's variable tail silence does not dictate pacing.
    frame_size = round(sample_rate * 0.02)
    padded = np.pad(samples, (0, -samples.size % frame_size))
    levels = np.sqrt(np.mean(padded.reshape(-1, frame_size) ** 2, axis=1))
    active = np.flatnonzero(levels > max(0.0018, float(levels.max()) * 0.018))
    if active.size == 0:
        raise RuntimeError("The model returned silent audio")
    start = max(0, active[0] * frame_size - round(sample_rate * 0.08))
    end = min(samples.size, (active[-1] + 1) * frame_size + round(sample_rate * 0.12))
    trimmed = samples[start:end].copy()
    fade_size = min(round(sample_rate * 0.012), trimmed.size // 2)
    if fade_size:
        fade = np.linspace(0, 1, fade_size, dtype="<f4")
        trimmed[:fade_size] *= fade
        trimmed[-fade_size:] *= fade[::-1]
    return trimmed


def render(model, reference, transcript, text, output):
    mx.random.seed(75)
    with subprocess.Popen(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le",
         "-ar", str(model.sample_rate), "-ac", "1", "-i", "pipe:0",
         "-af", "atempo=0.91,loudnorm=I=-18:TP=-1.5:LRA=11", "-ar", "24000",
         "-c:a", "libmp3lame", "-b:a", "80k", "-f", "mp3", output],
        stdin=subprocess.PIPE,
    ) as encoder:
        with encoder.stdin as stream:
            for chunk, pause in split_for_speech(text):
                results = model.generate(
                    chunk, lang_code="english", ref_audio=reference,
                    ref_text=transcript, temperature=0.72,
                )
                written = False
                for result in results:
                    samples = np.asarray(result.audio, dtype="<f4")
                    if samples.size == 0 or not np.isfinite(samples).all():
                        raise RuntimeError("The model returned invalid audio")
                    stream.write(trim_segment_edges(samples, model.sample_rate).tobytes())
                    written = True
                if not written:
                    raise RuntimeError("The model returned no audio")
                stream.write(np.zeros(round(model.sample_rate * pause), dtype="<f4").tobytes())
        if encoder.wait() != 0:
            raise RuntimeError("FFmpeg could not encode the MP3")


def main():
    plan = json.load(sys.stdin)
    checkpoint = snapshot_download(plan["model"], revision=plan["revision"])
    model = load_model(checkpoint)
    reference = load_audio(plan["reference"], sample_rate=model.sample_rate)
    transcript = Path(plan["transcript"]).read_text(encoding="utf-8").strip()
    for post in plan["posts"]:
        print(f"Narrating {post['slug']}", flush=True)
        render(model, reference, transcript, post["text"], post["output"])


if __name__ == "__main__":
    main()
