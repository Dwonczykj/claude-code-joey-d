#!/usr/bin/env bash
# Usage: pr-wait.sh <pr-url> [sha]. Polls pr-done.sh every 30 seconds while it reports only waiting (exit 3),
# or while the PR's head is still behind <sha> (the commit just pushed), then prints its output and exits with
# its status. Run it in the background to wake a waiting loop.
set -uo pipefail
url=${1:?usage: pr-wait.sh <pr-url> [sha]}
sha=${2:-}
repo=$(echo "$url" | sed -E 's#^https://github.com/([^/]+/[^/]+)/pull/.*#\1#')
while :; do
  if [ -n "$sha" ]; then
    # Wait only while the PR's head is still behind the pushed commit; a later push carries on.
    head=$(gh pr view "$url" --json headRefOid --jq .headRefOid 2>/dev/null)
    if [ "$head" != "$sha" ] && [ "$(gh api "repos/$repo/compare/$sha...$head" --jq .status 2>/dev/null)" = "behind" ]; then
      sleep 30; continue
    fi
  fi
  out=$(bash "$(dirname "$0")/pr-done.sh" "$url" 2>&1); status=$?
  [ "$status" -eq 3 ] || { printf '%s\n' "$out"; exit "$status"; }
  sleep 30
done
