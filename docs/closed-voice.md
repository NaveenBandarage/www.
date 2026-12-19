# Closed voice guide

Open [Voice guide](http://localhost:3146/closed#voice) on the Mac, or choose **Library → Voice guide**. Play *Arrive* for a sample. Choose **Create your own** to edit the script, set the delivery and spacing, then generate a take. Use **Download WAV** before closing the guide or generating another take.

The male English voice comes from [Cloudy's Caramel-2](https://cloudy.so/caramel). Short lines work best. The model treats `<p:200>`, `<p:500>` and `<p:900>` as approximate pauses. For a measured pause, start another line and choose the spacing in seconds. Listen back for skipped words and hesitations. Each new take uses a different seed.

Generation only accepts same-origin requests over HTTP on the Mac's loopback interface. The server runs one local job at a time and releases the model when the job finishes. Only the demo is in the site's public folder. Scripts and generated takes are transient. Starting playback adds a practice name to the local journal, without the script.

## Recreate the local install on another Apple Silicon Mac

The current Mac is already set up. For a fresh install, use Git, uv and FFmpeg. Keep the model outside the website. These are the versions used for the sample.

```sh
mkdir -p "$HOME/.local/share/closed"
cd "$HOME/.local/share/closed"
git clone https://github.com/naklecha/caramel-2.git
cd caramel-2
git checkout --detach f44268ee688ffb1d857c65905e0e35a5e5dd30f8
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/hf download naklecha/caramel-2 --revision c9d3330b16626cbbf49339387c67386326aed792 --local-dir weights --include config.json tokenizer.json model.safetensors vocoder.safetensors voices.safetensors
```

To run the local preview from the website root, use `NEXT_DIST_DIR=.next/closed-voiced bunx next dev -p 3146` when that port is free. No model server or Cloudy account is required.

## Closed originals

Open [Library](http://localhost:3146/closed#guides) to play the four locally narrated sessions. Today also offers *Right Here* on ZEN and *Unfold* on FLOW. The movement practice is spoken and seated. Timer still offers unguided sessions.

The menu beneath the player switches between the paired soundscape, your room, saved mixes, and other presets. The speaker and slider affect only the backdrop. Pause stops both layers. The editor uses the same spatial player, and its download contains the voice alone.

The [catalogue](../components/Closed/guides.json) gives each cue a start time in seconds. To regenerate the narration on this Mac from the repository root, run the command below. Include one or more IDs to rebuild only those tracks, or omit the IDs for all four.

```sh
~/.local/share/closed/caramel-2/.venv/bin/python scripts/render-closed-guides.py here tide unfold distance
```

The renderer uses a fixed seed for each line. The optional `takes` map records selected replacement seeds by cue time. Review the spoken words after changing a script. Background loops are mixed at playback and require no re-render.
