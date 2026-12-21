#!/usr/bin/env bash
# Rebuild the Tiptap bundle used by the notes editor.
# Usage: .github/scripts/tiptap/build.sh   (needs Node; writes tiptap-<version>.min.js at the repo root)
# To upgrade: bump every @tiptap/* version in package.json to the same number, run this, update
# TIPTAP_SRC in bible-reader.html and the SHELL list in service-worker.js, delete the old file, bump the SW.
set -euo pipefail
cd "$(dirname "$0")"
npm ci --no-audit --no-fund >/dev/null 2>&1 || npm install --no-audit --no-fund >/dev/null
version=$(node -p "JSON.parse(require('fs').readFileSync('node_modules/@tiptap/core/package.json','utf8')).version")
root="$(git rev-parse --show-toplevel)"
out="$root/tiptap-$version.min.js"
npx esbuild entry.js --bundle --minify --format=iife --global-name=Tiptap --legal-comments=eof \
  --banner:js="/* Tiptap $version (MIT) bundle for the COC notes editor. Built by .github/scripts/tiptap/build.sh. Do not edit. */" \
  --outfile="$out"
echo "built $out ($(wc -c < "$out") bytes)"
