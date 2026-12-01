---
name: pr-review-loop
description: Drive a pull request to a clean, approved state. Checks each Qodo, Codex and human finding against the code, fixes or closes it, pushes, and loops until a script says the PR is done. Use to review, triage, fix, answer or watch PR comments ("watch the PR", "the comments on #123", "is it ready"), and after opening or pushing any PR.
---

# PR review loop

The PR is done only when `/Users/joey/.claude/local-plugins/sf/skills/pr-review-loop/scripts/pr-done.sh <pr-url>` exits 0: merged or closed, or approved on the head commit by a person or Qodo, with no unresolved review thread, no outstanding change request from a person, no Codex review still running, no failing or pending check, and no merge conflict with the base. Otherwise it prints one line per open item and exits 1, or 3 when every item is only waiting (an approval, a person's re-review of a change request on an earlier commit, Codex, a pending check, mergeability GitHub has not yet computed). Never decide "done" yourself.

## Start

The Stop hook will not let the loop end while something is left to fix, so run in the main conversation it would block the person. Run it in a sub-agent instead:

- **Review the comments already there** ("review the comments on #123", "is it ready"): in the main conversation, show each open item with your verdict (fix, or not fixing and why) and any decision for the person, before fixing anything. Then hand the loop to the sub-agent with the verdicts and the person's answers.
- **Watch for comments still to come** ("watch the PR", after opening or pushing one): open the PR if needed, then hand off to the sub-agent straight away.

The sub-agent is one background agent on the PR's branch: the Agent tool with `run_in_background: true` and `isolation: "worktree"`, or the path of the worktree that already has the branch checked out (it then owns that worktree). A new isolated worktree starts on its own branch, so the sub-agent first runs `gh pr checkout <url>` there and confirms `git branch --show-current` is the PR's head branch before editing. Its prompt gives the full PR URL, this skill's path, and any verdicts and answers so far, and tells it to start a round at once. The main conversation relays its reports and sends back the person's answers. A message reaches the sub-agent only when its turn ends, which happens whenever the loop is only waiting, so new instructions are picked up then. When it reports that it is waiting, run `/Users/joey/.claude/local-plugins/sf/skills/pr-review-loop/scripts/pr-wait.sh <url>` from the repo root in the background; when it exits, SendMessage the sub-agent "start a round" whatever it printed. On `done` that round finds the PR done, which clears the sub-agent's `.claude/pr-loop.local`, and its final report is the one to relay. Without sub-agents, run the loop in place.

To start the loop, whoever runs it (the sub-agent, or the conversation itself when running in place) writes the PR URL to `.claude/pr-loop.local` at the root of its worktree (it is gitignored). While that file exists, a Stop hook runs `pr-done.sh` whenever the agent tries to end its turn, and sends it back to work while it exits 1. Exit 3 (only waiting) lets the turn end and keeps the file; exit 0 deletes it. To end the loop early, the person deletes the file. `pr-wait.sh` does not see that, so if "start a round" arrives and the file is gone, the loop was ended: report that and stop without editing. If the file already exists when you start, read it. If it names this PR, another loop owns the PR: report that and do not start a second one. If it names another PR, the worktree belongs to that PR's loop (or a stale one left by an interrupted loop): report the URL it holds and ask the person whether to delete it; never overwrite it yourself.

## Each round

1. Run `pr-done.sh`. If it exits 0 on a head that is not your local `HEAD`, GitHub has not caught up: end your turn as waiting. If it exits 0 on your `HEAD`, stop with the final report as your last message (see "Reports and replies").
2. Read the findings. Use the Qodo MCP's `get-pr-review-findings` (`pr_url` = the full URL) when the server is connected, and always read the unresolved GitHub review threads, which carry Qodo, Codex and human comments alike. Also read people's top-level PR comments and review bodies since the last round (`gh pr view <url> --comments`); `pr-done.sh` cannot tell whether those are answered, so answer each with a top-level comment that quotes it.
3. Validate each claim against the code (below), then fix it or close it with a reason.
   If `pr-done.sh` reports a merge conflict, fetch the base, merge it into the branch (`git merge origin/<base>`), resolve the conflicts and commit the merge. Never rebase the branch or force-push to clear a conflict: that rewrites commits others may have pushed.
4. Run the cheap checks, push, and end your turn (below).

Never wait for checks or reviews yourself, in the foreground or the background: a message reaches you only when your turn ends. After pushing (or when `pr-done.sh` exits 3), end your turn with "Waiting on:", `pr-done.sh`'s lines, and "Wake me: run `/Users/joey/.claude/local-plugins/sf/skills/pr-review-loop/scripts/pr-wait.sh <url> <sha>` in the background, then SendMessage me 'start a round'.", with `<sha>` your `git rev-parse HEAD`, so the wait cannot end on the previous head. Read any messages that arrive before starting the next round. Running in place there is no one to wake you, so first start `pr-wait.sh <url>` in the background yourself: a background command does wake the main conversation, and its exit starts the next round.

Qodo re-reviews every push by itself and Codex reviews once, when the PR opens. Never post `@qodo review`, `@codex review` or any other re-review trigger.

A question for the person (a product call, or whether to ticket a large finding) goes by SendMessage with the options and your recommendation. A reply reaches a background agent only when its turn ends, so after sending the question delete `.claude/pr-loop.local` and end your turn; never poll for the answer. When the reply arrives, write the file back and start a round.

A step a permission check refuses, such as resolving a thread, is not a question. Never retry it another way (a different API call, a script, a tool with wider scope): the refusal is the person's decision. Instead append the thread's URL (its first comment's link, one per line) to `.claude/pr-loop.handoff` at the root of your worktree (it is gitignored), report it by SendMessage, finish the rest of the round, keep `.claude/pr-loop.local`, and end your turn as waiting. `pr-done.sh` lists a thread named there as `waiting on hand-off: <url>`, which counts as waiting while it stays unresolved and drops out once it is resolved. Whoever started the loop does that step, then sends "start a round" rather than running `pr-wait.sh`, which runs from the repo root and does not see the sub-agent's hand-off file. Exit 0 deletes the hand-off file along with `.claude/pr-loop.local`.

## Validate against primary sources

Never judge a claim on plausibility. Judge it against the pushed PR head (`git fetch`, then read `origin/<branch>` or `gh pr diff`), never against uncommitted changes in the worktree or memory of the code; if the worktree has changes that are not yours, stop and report it. If the claim is about runtime behaviour, reproduce it or test the nearest reachable layer, and say which layer went unverified. Check the defaults the claim depends on.

Classify honestly: valid, invalid, or partly valid. A wrong premise often points at a real weakness; if the fix is cheap, take it rather than winning the argument. A real finding gets fixed in this PR when the fix is small, even if the bug predates the PR. An outdated thread counts only if its claim still holds on the new code.

## Fix, or decide a reason

**Valid:** change the code, add or adjust a test that would have caught it, and commit.

**Not fixing:** pick the reason that is true.

- `false_positive`: the claim is wrong, and you have the evidence.
- `intentional`: the code is deliberate and correct as written.
- `deferred`: real but too big for this PR, and the person chose a ticket for it; name the ticket. Never defer on your own: ask "fix it in this PR, or create a ticket?" first.
- `rejected`: understood and declined; say why.

Qodo "Skill insight" findings (`finding_source: "SkillsFinding"`) flag code health: fix one when it is true, and dismiss one only with concrete evidence that it is wrong (quote the line or file that shows it), never to avoid work. Informational Qodo findings never block: fix one when the fix is cheap, otherwise dismiss it.

## Close each one where it lives

- **Qodo:** a reply closes nothing. Use `pr-review-mark-implemented` (`finding_ids`, an `explanation` naming the commit SHA, an `idempotency_key`) for fixed findings and `pr-review-dismiss` (`finding_ids`, the `reason`, an `explanation` with the evidence, an `idempotency_key`) for the rest.
- **Every review thread** (Qodo, Codex, humans): reply, then resolve it.

```bash
gh api repos/OWNER/REPO/pulls/N/comments/COMMENT_ID/replies -f body="..."
gh api graphql -f query='mutation { resolveReviewThread(input:{threadId:"THREAD_ID"}) { thread { isResolved } } }'
```

If Qodo's review of the head completed with nothing blocking but its approval has not posted after 15 minutes, approve through the Qodo MCP's `litegit-approve` with an `idempotency_key` and a body saying why. If that fails, ask the person to approve.

## Before each push

Run only the cheap checks; CI runs the rest. For each package you touched: `pnpm --filter <package> typecheck`, the test files covering your change, and the type-aware lint on the changed directories (`pnpm exec oxlint <dirs> --config .oxlintrc.type-aware.json --type-aware`). Never `--no-verify`.

Push plainly; force only over your own commits, with `--force-with-lease=<branch>:<last SHA you pushed>`. If a fix makes part of the PR body stale, fetch the body, edit that part, and write it back with `gh pr edit N --body-file`.

## Reports and replies

- One SendMessage to the agent or person that started the loop per round, under about 120 words: for each item the claim, verdict and action (commit SHA, or the dismissal reason), any open question, and what `pr-done.sh` still lists. When `pr-done.sh` exits 0, the final report is your last message only, not a SendMessage too: a background agent's last message already reaches whoever started it when it stops.
- A reply gives the verdict in its first sentence, then the evidence named specifically (the file, the flag), then the commit SHA or why nothing changed. One or two short paragraphs.
- Plain British English, spaced en dashes (`–`), never em dashes, no emojis.
