#!/usr/bin/env bash
set -euo pipefail

URL=${1:?usage: ./.lh.sh <url>}
OUT_DIR=${LH_OUT_DIR:-.lh}
mkdir -p "$OUT_DIR"

# Use the repository's installed Lighthouse (13.x) so results stay comparable
# across runs and no major version is pulled in implicitly.
LH=(npx --no-install lighthouse)

for f in mobile desktop; do
  for i in 1 2 3; do
    flags=(--chrome-flags="--headless=new")
    if [ "$f" = desktop ]; then
      flags+=(--preset=desktop)
    fi
    "${LH[@]}" "$URL" --only-categories=performance --quiet \
      --output=json --output-path="$OUT_DIR/$f-$i.json" "${flags[@]}"
  done
  echo "$f median: $(for i in 1 2 3; do jq '.categories.performance.score*100|round' "$OUT_DIR/$f-$i.json"; done | sort -n | sed -n 2p)"
done

echo "--- mobile fixes, biggest first ---"
jq -r '[.audits[] | select(.score!=null and .score<1 and .metricSavings!=null)]
  | sort_by(-((.metricSavings.LCP//0)+(.metricSavings.FCP//0)+(.metricSavings.TBT//0)))
  | .[] | "\(.id) \(.metricSavings) \(.title)"' "$OUT_DIR/mobile-3.json"
