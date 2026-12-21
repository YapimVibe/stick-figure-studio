#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../"
export NODE_PATH="$PWD/node_modules"
if [ -d "$PWD/kit/.browsers" ]; then export PLAYWRIGHT_BROWSERS_PATH="$PWD/kit/.browsers"; fi
node skills/stick-figure/engine/tools/check-locomotion.cjs
node Stick-Figure-Director-Rig/test.cjs
node skills/stick-figure/engine/tools/check-acting.cjs
node skills/stick-figure/engine/tools/check-sequence.cjs
node skills/stick-figure/engine/tools/check-daily.cjs
node skills/stick-figure/engine/tools/check-ring.cjs
node skills/stick-figure/engine/tools/check-stunts.cjs
node skills/stick-figure/engine/tools/check-workshop.cjs
node skills/stick-figure/engine/tools/check-rigid.cjs
node skills/stick-figure/engine/tools/check-harbor.cjs
node skills/stick-figure/engine/tools/check-drama.cjs
