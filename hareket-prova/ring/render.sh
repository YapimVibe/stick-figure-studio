#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
repo="$(cd ../../ && pwd)"
export NODE_PATH="$repo/node_modules"
if [ -d "$repo/kit/.browsers" ]; then export PLAYWRIGHT_BROWSERS_PATH="$repo/kit/.browsers"; fi
python3 paketle.py
for mode in sabit sahne; do
  (cd "$mode"
    node "$repo/skills/stick-figure/engine/tools/render.js" segments 0
    ffmpeg -v error -y -i seg/shot_00.mp4 -c copy -movflags +faststart "../$mode.mp4"
  )
done
