#!/usr/bin/env bash
# Builds desktop/dist/MillCamera-Windows.zip (Windows 10/11, 64-bit).
set -euo pipefail
cd "$(dirname "$0")/.."

(cd ../frontend && PUBLIC_URL=. REACT_APP_BACKEND_URL= GENERATE_SOURCEMAP=false yarn build)
rm -rf renderer && cp -r ../frontend/build renderer && rm -rf ../frontend/build
node scripts/clean-html.js renderer/index.html

mkdir -p vendor
[ -f vendor/ffmpeg.exe ] || {
  cp -r node_modules/ffmpeg-static vendor/ffmpeg-static
  (cd vendor/ffmpeg-static && rm -f ffmpeg ffmpeg.exe && NODE_PATH=../../node_modules npm_config_platform=win32 npm_config_arch=x64 node install.js)
  mv vendor/ffmpeg-static/ffmpeg.exe vendor/ffmpeg.exe
  rm -rf vendor/ffmpeg-static
}

rm -rf dist
yarn electron-builder --win zip --x64 --publish never
rm -rf dist/win-unpacked
