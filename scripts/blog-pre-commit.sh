#!/bin/sh
set -eu

if [ "${BLOG_NARRATION_SKIP:-0}" = "1" ]; then exit 0; fi

export PATH="/opt/homebrew/bin:$HOME/.local/bin:$PATH"
repo=$(git rev-parse --show-toplevel)
cd "$repo"
[ -f scripts/narrate-posts.mjs ] || exit 0
reference=${NAVEEN_VOICE_REFERENCE:-"$repo/../naveen-model-training/.voice-private/naveen-conversational.wav"}
exec node scripts/narrate-posts.mjs --staged "$reference"
