#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
renderer="$(cd ../.. && pwd)/skills/stick-figure/engine/tools/render.js"
labels=(ziyaret arkadaslar sohbet)
ids="${1:-0,1,2}"
[[ "$ids" =~ ^[012](,[012])*$ ]] || { echo '0, 1 veya 2 numaralı provaları seçin.' >&2; exit 1; }
IFS=, read -ra shots <<< "$ids"
for camera in sabit sahne; do
  (cd "$camera" && node "$renderer" segments "$ids")
  for i in "${shots[@]}"; do
    f="$camera/seg/shot_0$i.mp4"
    if [[ -s "$f" ]]; then mv "$f" "${labels[i]}-$camera.mp4"; fi
  done
done
