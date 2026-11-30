---
name: switch-claude
description: Move every recent orchestrator session (sf:orchestrate or sf:room builds) to this Claude seat in one go. Finds orchestrators active in the last 12 hours on any seat, lets Joey pick which to bring over (all by default), then starts one Sonnet 5.5 high session per pick that runs resume-desktop-session on it and carries on orchestrating, restarting every open room child from where it left off. Use when Joey says "switch claude", "/switch-claude", "move my rooms to this seat", or "bring all my orchestrators over".
argument-hint: "[hours, default 12]"
---

# switch-claude

A launcher for `resume-desktop-session`, run once per orchestrator. This session only finds, asks and starts; each started session does the resume and the orchestrating.

## Step 1: name this session

Call `set_session_title` (`ccd_session_mgmt`) on `self` with `switch-claude <YYYY-MM-DD HH:MM>`, so the sidebar shows what this launcher was.

## Step 1b: read the prime-switch index

If `~/FyxerGh/build-room/SWITCH-INDEX.md` exists and is under 48 hours old, read it first. Tell Joey which orchestrators it marks `blocked` or `no reply`, and carry each room's `checkpoint.md` path into that orchestrator's `prompt` in Step 4 ("read `<path>` first; it is the last checkpoint"). If it is missing or older, carry on with the disk scan below.

## Step 2: find the orchestrators

```bash
~/.claude/skills/switch-claude/orchestrators.sh [hours]
```

TSV, newest first: `local id, cliSessionId, title, cwd, last active, open children, total children, room`. An orchestrator is whatever a build room (`~/FyxerGh/build-room/<room>/`) names: `orchestratorSessionId` in its `tickets.json`, or the session on its ledger's `Lineage:` line. Only rooms whose board moved in the window count. Each id is followed through the `link.sh` chain to its latest copy, so an orchestrator started by an earlier one is still found; archived sessions are left out. Sessions with children but no room are not orchestrators. None found: say so, offer a longer window, and stop. Use the room name in labels when the title doesn't say which room it is.

## Step 3: pick

Defaults to all, so ask in two steps with `AskUserQuestion`:

1. Single-select: "Continue all N orchestrators?" with `All N (Recommended)` and `Let me pick`.
2. Only on `Let me pick`: multi-select, four orchestrators per question, up to four questions (the 16 newest; say how many were left out). Label is the title without `-(resumed)`, cut to fit; the description is `<open>/<total> open children, active <relative time>`.

In either step, mark any orchestrator active under 10 minutes ago as `still live?` in its description. It may be running on the other seat, and two processes writing one transcript is the collision `resume-desktop-session` warns about.

## Step 4: start one session per pick

Joey's pick is the go-ahead, so start them all in one message, one `start_session` call each:

- `initiation: "user_asked"`, `context: "fresh"`, `model: "claude-sonnet-5-5"`, `effort: "high"`, `use_worktree: false`
- `title`: the orchestrator's title without `-(resumed)`
- `prompt`:

  > Run `/resume-desktop-session <local id>` and follow it through Step 4. Then carry on as the orchestrator: read the room's state board (`~/FyxerGh/build-room/<feature>/progress.md` and `ledger.md`) and, for every child that is not completed, check its worktree with `git -C <worktree> status` and its PR with `gh pr view`, then restart it as a new session that picks up from its last report. Joey has already approved restarting the open children (via switch-claude), so do not wait for a yes on that; Step 4's "wait for a yes" is answered. Link each restarted child with `link.sh`. If the orchestrator or a child was active in the last few minutes, ask Joey to stop the original before you continue it. Keep orchestrating from there as the room's workflow says.

- `background`: "Joey switched Claude seats. The orchestrator `<title>` (`<local id>`, cwd `<cwd>`) and its room children were started on the other seat; transcripts and worktrees are shared on disk, and `resume-desktop-session` rebuilds the tree from desktop metadata. This session takes over that orchestrator on this seat and continues the build."

A call that is refused (for example a model or effort above this session's) is reported, not retried with other settings.

## Step 5: report

A table: orchestrator, open children, the new session as a link (`[title](#local_<id>)`), and any `still live?` flag with "stop the original on the other seat first". Nothing more; each session reports back on its own.
