#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
repo="$(cd ../../ && pwd)"
export NODE_PATH="$repo/node_modules"
if [ -d "$repo/kit/.browsers" ]; then export PLAYWRIGHT_BROWSERS_PATH="$repo/kit/.browsers"; fi
for mode in sabit sahne; do
  (cd "$mode" && node "$repo/skills/stick-figure/engine/tools/render.js" "${1:-segments}" "${2:-0,1,2,3,4,5,6,7,8,9}")
done
if [[ ${1:-segments} == segments && -z ${2:-} ]]; then
  for mode in sabit sahne; do
    (cd "$mode/seg"
      printf 'file %s\n' shot_0{0,1,2,3,4,5,6,7,8,9}.mp4 > clips.txt
      ffmpeg -v error -y -f concat -i clips.txt -c copy -bsf:v 'setts=pts=round(PTS*30*TB)/(30*TB):dts=round(DTS*30*TB)/(30*TB):duration=1/(30*TB)' -movflags +faststart "../../$mode.mp4"
    )
  done
fi
