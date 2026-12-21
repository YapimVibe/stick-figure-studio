#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
repo="$(cd ../ && pwd)"
export NODE_PATH="$repo/node_modules"
if [ -d "$repo/kit/.browsers" ]; then export PLAYWRIGHT_BROWSERS_PATH="$repo/kit/.browsers"; fi
for mode in sabit takip; do
  (cd "$mode" && node "$repo/skills/stick-figure/engine/tools/render.js" "${1:-segments}" "${2:-0}")
done
if [[ ${1:-segments} == segments ]]; then
  mv sabit/seg/shot_00.mp4 Karsilastirma.mp4
  mv takip/seg/shot_00.mp4 Sahil.mp4
fi
