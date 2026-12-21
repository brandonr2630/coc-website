#!/usr/bin/env bash
# Bump the service-worker cache version (coc-bible-vN) to one past origin/master.
# Reads the version from origin/master, never the local file, because another PR
# may already have bumped it. Safe to re-run: it always sets master + 1.
# Usage (from anywhere in the repo, Git Bash on Windows works):  .github/scripts/bump-sw.sh
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
git fetch --quiet origin master

current=$(git show origin/master:service-worker.js | sed -n "s/.*coc-bible-v\([0-9][0-9]*\).*/\1/p" | head -n 1)
if [ -z "$current" ]; then
  echo "bump-sw: no coc-bible-vN found in origin/master:service-worker.js" >&2
  exit 1
fi
next=$((current + 1))

local_now=$(sed -n "s/.*coc-bible-v\([0-9][0-9]*\).*/\1/p" service-worker.js | head -n 1)
sed -i.bak "s/coc-bible-v[0-9][0-9]*/coc-bible-v${next}/" service-worker.js && rm -f service-worker.js.bak
# The reader's CSS/JS URLs carry the same number (?v=N) so browsers never mix old and new files
for f in bible-reader.html service-worker.js; do
  sed -i.bak -E "s#(/(css|js)/[A-Za-z0-9_.-]+\.(css|js))\?v=[0-9]+#\1?v=${next}#g" "$f" && rm -f "$f.bak"
done

echo "bump-sw: master v${current}, local was v${local_now:-?}, now v${next}"
