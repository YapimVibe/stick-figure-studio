#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
renderer="$(cd ../.. && pwd)/skills/stick-figure/engine/tools/render.js"
for camera in sabit sahne; do
  (cd "$camera" && node "$renderer" segments 0)
  mv "$camera/seg/shot_00.mp4" "$camera.mp4"
done
