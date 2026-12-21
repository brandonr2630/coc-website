#!/usr/bin/env bash
# Check that the live site serves the service-worker version in this checkout.
# Usage: .github/scripts/check-live.sh [site]   (default https://toddsroadcoctt.org)
# Exit 0 when it matches; 1 with a plain-language reason when not. In GitHub Actions the reason
# also becomes an annotation (::error title=…::). Used by .github/workflows/deploy-followup.yml.
set -uo pipefail

SITE="${1:-${SITE:-https://toddsroadcoctt.org}}"
TRIES="${TRIES:-6}"
WAIT="${WAIT:-30}"
cd "$(git rev-parse --show-toplevel)"
expected=$(grep -o "coc-bible-v[0-9]*" service-worker.js | head -1)

annotate() {   # level, title, message
  if [ -n "${GITHUB_ACTIONS:-}" ]; then echo "::$1 title=$2::$3"; else echo "$2: $3"; fi
}

reason=""; kind=""
for attempt in $(seq 1 "$TRIES"); do
  body=$(mktemp)
  # -w prints the status even on failure; curl's own exit code tells "couldn't connect" apart
  status=$(curl -sS -L --max-time 20 -o "$body" -w '%{http_code}' -H 'Cache-Control: no-cache' \
             "$SITE/service-worker.js?check=${GITHUB_RUN_ID:-local}-$attempt" 2>"$body.err")
  rc=$?
  if [ $rc -ne 0 ] || [ "$status" = "000" ]; then
    kind=unreachable; reason=$(tr -d '\r' < "$body.err" | tail -1)
    echo "attempt $attempt: could not connect (curl exit $rc: ${reason:-no detail})"
  elif [ "$status" != "200" ]; then
    kind=http; reason="HTTP $status"
    echo "attempt $attempt: the site answered $reason"
  else
    live=$(grep -o "coc-bible-v[0-9]*" "$body" | head -1)
    if [ "$live" = "$expected" ]; then
      echo "attempt $attempt: live site is on $expected"
      rm -f "$body" "$body.err"
      # The page's own CSS/JS (precached by the worker): a missing one would break the site
      missing=""
      for asset in $(sed -n "s#^ *'\(/\(css\|js\)/[^']*\)',.*#\1#p" service-worker.js); do
        code=$(curl -s -o /dev/null --max-time 20 -w '%{http_code}' "$SITE$asset")
        echo "  $asset → HTTP $code"
        [ "$code" = "200" ] || missing="$missing $asset ($code)"
      done
      if [ -n "$missing" ]; then
        annotate error "Files missing on the live site" \
          "The new version is live but these files did not load:$missing. Pages would load without their styles or code. Run a full redeploy: Actions → Deploy to cPanel → Run workflow."
        exit 1
      fi
      exit 0
    fi
    kind=version; reason="${live:-no version found}"
    echo "attempt $attempt: expected $expected, live site serves $reason"
  fi
  rm -f "$body" "$body.err"
  [ "$attempt" -lt "$TRIES" ] && sleep "$WAIT"
done

case "$kind" in
  unreachable)
    annotate error "GitHub could not reach the site" \
      "No connection to $SITE after $TRIES tries ($reason). Open the site in a browser: if it loads, the deploy is probably fine and GreenGeeks' firewall is blocking GitHub's servers (the same cause as SSH timeouts on deploy). Ask GreenGeeks to allow GitHub Actions' IP ranges (listed at https://api.github.com/meta). If it does not load, the site is down: contact GreenGeeks." ;;
  http)
    annotate error "The site answered with an error" \
      "$SITE/service-worker.js returned $reason after $TRIES tries. 403 usually means a firewall or security rule blocked the request; 5xx means a server problem at GreenGeeks. Check the site in a browser." ;;
  version)
    annotate error "The deploy is not live" \
      "The live site serves $reason but this commit should have put $expected live. Run a full redeploy: Actions → Deploy to cPanel → Run workflow." ;;
esac
exit 1
