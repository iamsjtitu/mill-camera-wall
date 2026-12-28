#!/usr/bin/env bash
# Downloads the pinned official cloudflared for Windows into desktop/vendor and verifies it.
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=2026.12.2
SHA256=6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264
mkdir -p vendor
if ! echo "$SHA256  vendor/cloudflared.exe" | sha256sum -c --status 2>/dev/null; then
  curl -fsSL --retry 3 -o vendor/cloudflared.exe \
    "https://github.com/cloudflare/cloudflared/releases/download/$VERSION/cloudflared-windows-amd64.exe"
  echo "$SHA256  vendor/cloudflared.exe" | sha256sum -c
fi
