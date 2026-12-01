#!/usr/bin/env bash
# Usage: codex-review-state.sh <owner/repo> <pr-number>. Prints "codex <review> still <status>" for each review
# Codex's latest summary comment on the PR lists as not finished. Codex edits that one comment in place,
# carrying its state in a codex-review-state:v1 marker. Exit 0 when Codex has posted a summary, 3 when it has
# posted none, 2 when gh fails or a summary carries no readable state.
set -uo pipefail
repo=${1:?usage: codex-review-state.sh <owner/repo> <pr-number>}
num=${2:?usage: codex-review-state.sh <owner/repo> <pr-number>}
rows=$(gh api --paginate "repos/$repo/issues/$num/comments" \
  --jq '.[] | select(.user.login == "chatgpt-codex-connector[bot]") | .id as $id | .body
        | capture("codex-review-state:v1 (?<s>\\{.*\\}) -->").s | fromjson | to_entries[]
        | select(.value.status != null) | "\($id)\t\(.key)\t\(.value.status)"') || { echo "codex-review-state: gh failed" >&2; exit 2; }
if [ -z "$rows" ]; then
  # A summary comment whose state marker we can't read is a failure, not "Codex never started".
  summaries=$(gh api --paginate "repos/$repo/issues/$num/comments" \
    --jq '[.[] | select(.user.login == "chatgpt-codex-connector[bot]" and (.body | contains("codex-pull-request-review-summary")))] | length' \
    | awk '{ n += $1 } END { print n + 0 }') || { echo "codex-review-state: gh failed" >&2; exit 2; }
  [ "$summaries" -eq 0 ] || { echo "codex-review-state: Codex summary has no readable state marker" >&2; exit 2; }
  exit 3
fi
printf '%s\n' "$rows" | awk -F'\t' 'NF { if ($1 + 0 > max + 0) { max = $1; out = "" } if ($1 == max && $3 != "completed" && $3 != "failed") out = out "codex " $2 " still " $3 "\n" }
  END { printf "%s", out }'
