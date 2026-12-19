# /// script
# requires-python = ">=3.12,<3.14"
# dependencies = ["mlx-whisper==0.4.3"]
# ///

from difflib import SequenceMatcher
import json
from pathlib import Path
import re
import sys

from mlx_whisper import transcribe


WORDS = re.compile(r"[^\W_]+(?:['’][^\W_]+)*")


def tokens(text):
    return [word.lower().replace("’", "'") for word in WORDS.findall(text)]


def align(text, segments):
    blocks = [{"text": line, "words": []} for line in text.splitlines() if line.strip()]
    source = [(word, block, index) for block, entry in enumerate(blocks)
              for index, word in enumerate(tokens(entry["text"]))]
    timed = []
    for segment in segments:
        for word in segment["words"]:
            items = tokens(word["word"])
            start, end = word["start"], word["end"]
            for index, item in enumerate(items):
                timed.append((item, start + (end - start) * index / len(items),
                              start + (end - start) * (index + 1) / len(items)))
    matches = SequenceMatcher(None, [item[0] for item in source],
                              [item[0] for item in timed], autojunk=False)
    for tag, start, end, audio_start, audio_end in matches.get_opcodes():
        # A single substituted word still has a useful timestamp when its
        # neighbors match. Skip larger mismatches to avoid highlighting guesses.
        if tag != "equal" and not (tag == "replace" and end - start == audio_end - audio_start == 1):
            continue
        for offset in range(end - start):
            _, block, index = source[start + offset]
            _, begins, finishes = timed[audio_start + offset]
            blocks[block]["words"].append([index, round(begins * 1000), round(finishes * 1000)])
    return blocks


def main():
    for post in json.load(sys.stdin):
        print(f"Timing {post['slug']}", flush=True)
        result = transcribe(post["audio"], path_or_hf_repo="mlx-community/whisper-small.en-mlx",
                            language="en", verbose=None, word_timestamps=True,
                            condition_on_previous_text=False)
        blocks = align(post["text"], result["segments"])
        if not any(block["words"] for block in blocks):
            raise RuntimeError(f"No word timings found for {post['slug']}")
        Path(post["output"]).write_text(json.dumps(blocks, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
