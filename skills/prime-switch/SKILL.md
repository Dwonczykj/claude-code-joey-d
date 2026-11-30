---
name: prime-switch
description: Run BEFORE switching Claude seats. Tells every active orchestrator (sf:orchestrate or sf:room builds) to stop cleanly, commit and push its branches, update Linear and PRs, and write a checkpoint note, then collects the notes into one Notion index page and a local index file that switch-claude reads first on the new seat. Use when Joey says "prime switch", "/prime-switch", "get ready to switch claude", "save everything to the cloud before I switch", or "checkpoint all orchestrators".
argument-hint: "[hours, default 24]"
---

# prime-switch

The pre-switch half of `switch-claude`. This session only finds, asks, messages and collects. Each orchestrator does its own checkpoint, because only it knows its children, branches and tickets.

Rules for every step: never merge a PR, never force-push, push only `joeydwonczyk/*` branches, no PII in Linear or Notion text, no secrets anywhere.

## Step 1: name this session

Call `set_session_title` (`ccd_session_mgmt`) on `self` with `prime-switch <YYYY-MM-DD HH:MM>`.

## Step 2: find the orchestrators

```bash
~/.claude/skills/switch-claude/orchestrators.sh [hours]
```

Same TSV as `switch-claude`: `local id, cliSessionId, title, cwd, last active, open children, total children, room`. None found: say so, offer a longer window, stop.

## Step 3: confirm

This messages live sessions and pushes branches, so ask once with `AskUserQuestion`: "Checkpoint all N orchestrators now?" with `All N (Recommended)` and `Let me pick` (same pick flow as `switch-claude` Step 3). Show a table first: title, room, open children, last active.

## Step 4: message each orchestrator

Send one `send_message` (`ccd_session_mgmt`) per pick, to its `local id`:

> Joey is switching Claude seats. Checkpoint now, then stop. Do not start new work or new child sessions.
> 1. Let children in their current turn finish or park; do not restart any.
> 2. For every worktree in the room, run `git -C <worktree> status`. Commit uncommitted work as a `wip(checkpoint):` commit and push the branch (no force, no merge).
> 3. For every ticket, make its Linear status and its PR link current, with one comment: what is done, what is next.
> 4. Write `~/FyxerGh/build-room/<room>/checkpoint.md` with: goal in one line; a table of children (ticket, branch, worktree, PR, state: done / in flight / not started, next step); decisions Joey made that are not yet in a ticket or spec; open questions for Joey; the exact command or step to continue.
> 5. Reply `CHECKPOINT DONE <room>` and the path, or `CHECKPOINT BLOCKED <reason>`.

Then wait for the replies. They arrive as session notes. A pick that has not replied after about 10 minutes is reported as `no reply`, not retried; its on-disk transcript is still there for `switch-claude`.

## Step 5: collect

For each reply, read its `checkpoint.md`. Check one thing yourself per room: `gh pr list --head <branch>` for a child marked in flight, to confirm the push landed. A claimed push that did not land is a `BLOCKED` row.

## Step 6: write the index

One file, `~/FyxerGh/build-room/SWITCH-INDEX.md`, overwritten each run:

- Top line: date, time, and "written by prime-switch".
- One section per orchestrator: title, `local id`, `cliSessionId`, room, status (`done`, `blocked`, `no reply`), link to its `checkpoint.md`, and its PRs and Linear tickets as links.
- A closing list of everything Joey must decide.

Then create one Notion page with the same content (`notion-create-pages`), titled `Switch index <YYYY-MM-DD>`, as a private draft unless Joey names a parent. Set its Date property to today. Add the Notion URL to the top of `SWITCH-INDEX.md`.

## Step 7: report

Tell Joey: how many checkpointed, how many blocked or silent and why, the Notion link, and "on the new seat run `/switch-claude`; it reads `~/FyxerGh/build-room/SWITCH-INDEX.md` first". Say plainly what was not pushed.
