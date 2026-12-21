#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
repo="$(cd ../../ && pwd)"
export NODE_PATH="$repo/node_modules"
if [ -d "$repo/kit/.browsers" ]; then export PLAYWRIGHT_BROWSERS_PATH="$repo/kit/.browsers"; fi
for mode in sabit sahne; do
  (cd "$mode" && node "$repo/skills/stick-figure/engine/tools/render.js" "${1:-segments}" "${2:-0,1,2,3}")
done
if [[ ${1:-segments} == segments ]]; then
  for mode in sabit sahne; do
    ( cd "$mode/seg"
      for i in 0 1 2 3; do [[ -s "shot_0$i.mp4" ]] || exit 0; done
      printf 'file %s\n' shot_0{0,1,2,3}.mp4 > clips.txt
      ffmpeg -v error -y -f concat -i clips.txt -c copy -movflags +faststart "../../$mode.mp4"
    )
  done
fi
