#!/usr/bin/env bash
# Builds the React UI into desktop/renderer.
set -euo pipefail
cd "$(dirname "$0")/.."

(cd ../frontend && CI=false PUBLIC_URL=. REACT_APP_BACKEND_URL= GENERATE_SOURCEMAP=false yarn build)
rm -rf renderer && cp -r ../frontend/build renderer && rm -rf ../frontend/build
node scripts/clean-html.js renderer/index.html
