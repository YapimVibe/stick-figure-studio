#!/usr/bin/env bash
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$KIT/.."
npm run setup
say() { printf '\033[1m%s\033[0m\n' "$*"; }
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

CURL=(curl -fL --retry 3 --connect-timeout 20)
fetch() {
  local out="$1"; shift
  local url
  for url in "$@"; do
    if "${CURL[@]}" -o "$out.part" "$url"; then mv "$out.part" "$out"; return 0; fi
  done
  rm -f "$out.part"
  return 1
}

if [ "${1:-}" = "--voice" ] || [ "${1:-}" = "--stick" ]; then
  # kokoro-onnx needs Python 3.10 to 3.13 (macOS's own python3 is 3.9)
  voice_ok() { "$1" -c 'import sys; sys.exit(0 if (3, 10) <= sys.version_info[:2] <= (3, 13) else 1)' 2>/dev/null; }
  VPY=""
  for c in python3.13 python3.12 python3.11 python3.10 python3 \
           "$HOME"/.local/share/uv/python/cpython-3.1[0-3]*/bin/python3; do
    p=$(command -v "$c" 2>/dev/null) || continue
    if voice_ok "$p"; then VPY="$p"; break; fi
  done
  if [ -z "$VPY" ] && command -v uv >/dev/null; then
    VPY=$(uv python find '>=3.10,<3.14' 2>/dev/null) || VPY=""
  fi
  [ -n "$VPY" ] || { echo "the voice needs Python 3.10 to 3.13. Mac: brew install python@3.12  (or: uv python install 3.12)"; exit 1; }

  if [ -x "$KIT/.venv/bin/python" ] && ! voice_ok "$KIT/.venv/bin/python"; then
    say "kit/.venv runs Python $("$KIT/.venv/bin/python" -c 'import sys; print("%d.%d" % sys.version_info[:2])'), incompatible with voice tools. Move this venv aside first."
    exit 1
  fi
  if [ ! -x "$KIT/.venv/bin/python" ]; then
    say "making kit/.venv with $("$VPY" --version)"
    "$VPY" -m venv "$KIT/.venv"
  fi
  "$KIT/.venv/bin/python" -m pip install -q --timeout 30 --retries 5 --upgrade pip
  "$KIT/.venv/bin/python" -m pip install -q --timeout 30 --retries 5 numpy scipy soundfile kokoro-onnx sherpa-onnx
  M="$KIT/models"
  mkdir -p "$M"
  say "downloading the voice and word-timing models (about 1 GB, once)"
  K=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
  [ -s "$M/kokoro-v1.0.onnx" ] || fetch "$M/kokoro-v1.0.onnx" "$K/kokoro-v1.0.onnx"
  [ -s "$M/voices-v1.0.bin" ] || fetch "$M/voices-v1.0.bin" "$K/voices-v1.0.bin"
  P=sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8
  if [ ! -s "$M/$P/tokens.txt" ]; then
    fetch "$TMP/p.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$P.tar.bz2"
    rm -rf "$TMP/p" && mkdir "$TMP/p" && tar xjf "$TMP/p.tar.bz2" -C "$TMP/p"
    rm -rf "${M:?}/$P" && mv "$TMP/p/$P" "$M/$P"
  fi
fi
say "ready"
