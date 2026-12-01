#!/usr/bin/env bash
# Usage: pr-done.sh <pr-url>. Exit 0 when the PR is merged, closed, or approved on its head with
# nothing open and no merge conflict; exit 1 listing each open item; exit 3 listing them when every one is
# only waiting (an approval, a person's re-review, Codex, a pending check, mergeability GitHub has not yet
# computed, a thread handed off); exit 2 when gh fails. Needs only
# an authenticated gh. A thread whose first comment's URL is a line of .claude/pr-loop.handoff, at the root of the
# current worktree, is reported as waiting on hand-off: the loop could not do a step on it and passed it back.
set -uo pipefail
url=${1:?usage: pr-done.sh <pr-url>}
repo=$(echo "$url" | sed -E 's#^https://github.com/([^/]+/[^/]+)/pull/[0-9]+.*#\1#')
num=$(echo "$url" | sed -E 's#^https://github.com/[^/]+/[^/]+/pull/([0-9]+).*#\1#')
fail() { echo "pr-done: gh failed: $1" >&2; exit 2; }

pr=$(gh pr view "$url" --json state,headRefOid,mergeable,mergeStateStatus,baseRefName \
  --jq '[.state, .headRefOid, .mergeable, .mergeStateStatus, .baseRefName] | join("|")') || fail "pr view"
IFS="|" read -r state head mergeable merge_state base <<< "$pr"
if [ "$state" != "OPEN" ]; then echo "done: PR is $state"; exit 0; fi

# One line per review that sets a verdict, oldest first; awk keeps each reviewer's latest.
reviews=$(gh api --paginate "repos/$repo/pulls/$num/reviews" \
  --jq '.[] | select(.state == "APPROVED" or .state == "CHANGES_REQUESTED" or .state == "DISMISSED")
        | [.user.login, .user.type, .state, .commit_id] | @tsv') || fail "reviews"
latest=$(printf '%s\n' "$reviews" | awk -F'\t' 'NF { last[$1] = $0 } END { for (u in last) print last[u] }')

open=""
add() { open="$open$1"$'\n'; }

# GitHub computes mergeability lazily after a push to the PR or its base, so UNKNOWN is waiting, not a failure.
if [ "$mergeable" = "CONFLICTING" ] || [ "$merge_state" = "DIRTY" ]; then
  add "merge conflict with $base: merge $base into the branch and resolve"
elif [ "$mergeable" = "UNKNOWN" ] || [ "$merge_state" = "UNKNOWN" ]; then
  add "mergeability still being computed"
fi

printf '%s\n' "$latest" | awk -F'\t' -v head="$head" '$3 == "APPROVED" && $4 == head && ($2 == "User" || $1 == "qodo-code-review[bot]")' |
  grep -q . || add "no approval on head ${head:0:10} from a person or Qodo"
# A change request on the head is to fix; one on an earlier commit waits for that person to re-review.
while IFS=$'\t' read -r login type st commit; do
  [ "$type" = "User" ] && [ "$st" = "CHANGES_REQUESTED" ] || continue
  if [ "$commit" = "$head" ]; then add "changes requested by $login"; else add "re-review pending from $login"; fi
done <<< "$latest"

threads=$(gh api graphql --paginate -F owner="${repo%/*}" -F name="${repo#*/}" -F num="$num" -f query='
  query($owner: String!, $name: String!, $num: Int!, $endCursor: String) {
    repository(owner: $owner, name: $name) { pullRequest(number: $num) {
      reviewThreads(first: 100, after: $endCursor) { pageInfo { hasNextPage endCursor }
        nodes { isResolved path comments(first: 1) { nodes { author { login } url } } } } } } }' \
  --jq '.data.repository.pullRequest.reviewThreads.nodes[] | select(.isResolved | not)
        | "\(.comments.nodes[0].url)\tunresolved thread by \(.comments.nodes[0].author.login // "unknown") on \(.path): \(.comments.nodes[0].url)"') || fail "threads"
handoff="$(git rev-parse --show-toplevel 2>/dev/null)/.claude/pr-loop.handoff"
while IFS=$'\t' read -r thread_url line; do
  [ -n "$thread_url" ] || continue
  if [ -f "$handoff" ] && tr -d '[:blank:]\r' < "$handoff" | grep -Fxq -- "$thread_url"; then
    add "waiting on hand-off: $thread_url"
  else
    add "$line"
  fi
done <<< "$threads"

# A review Codex's latest summary lists as running is not done.
codex=$(bash "$(dirname "$0")/codex-review-state.sh" "$repo" "$num")
case $? in 0|3) ;; *) fail "codex summary" ;; esac
if [ -n "$codex" ]; then add "$codex"; fi

# gh pr checks exits 1 for a failing check and 8 for a pending one, so those statuses are expected;
# any other status, or output that is not a check line, is a failed read rather than green.
checks=$(gh pr checks "$url" --json name,bucket \
  --jq '.[] | select(.bucket == "fail" or .bucket == "pending" or .bucket == "cancel") | "check \(.bucket): \(.name)"' 2>&1)
rc=$?
case "$checks" in
  *"no checks reported"*) checks="check pending: no checks reported yet" ;;
  *) if [ "$rc" -ne 0 ] && { [ "$rc" -ne 1 ] && [ "$rc" -ne 8 ] || [ -z "$checks" ] || printf '%s\n' "$checks" | grep -qv '^check '; }; then
       fail "checks ($checks)"; fi ;;
esac
if [ -n "$checks" ]; then add "$checks"; fi

if [ -z "$open" ]; then echo "done: approved on ${head:0:10}, no open threads, checks green"; exit 0; fi
printf '%s' "$open"
if printf '%s' "$open" | grep -qvE '^(no approval on head |re-review pending from |codex .* still |check pending: |mergeability still being computed$|waiting on hand-off: )'; then exit 1; fi
exit 3
