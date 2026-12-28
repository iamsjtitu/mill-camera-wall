#!/usr/bin/env bash
# Builds desktop/dist/MillCamera-Windows.zip (Windows 10/11, 64-bit).
set -euo pipefail
cd "$(dirname "$0")/.."

bash scripts/build-renderer.sh

mkdir -p vendor
[ -f vendor/ffmpeg.exe ] || {
  cp -r node_modules/ffmpeg-static vendor/ffmpeg-static
  (cd vendor/ffmpeg-static && rm -f ffmpeg ffmpeg.exe && NODE_PATH=../../node_modules npm_config_platform=win32 npm_config_arch=x64 node install.js)
  mv vendor/ffmpeg-static/ffmpeg.exe vendor/ffmpeg.exe
  rm -rf vendor/ffmpeg-static
}

bash scripts/fetch-cloudflared.sh

rm -rf dist
yarn electron-builder --win zip --x64 --publish never
rm -rf dist/win-unpacked
