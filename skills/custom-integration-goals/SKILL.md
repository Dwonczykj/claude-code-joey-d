---
name: custom-integration-goals
description: TEMPORARY (written 2026-11-12). The client goals and evidence for the custom-integrations work, from the Notion "Custom integration Gaps" page. Call it from any orchestrator building on custom integrations to check progress against each goal, or to record a new example request as evidence.
---

# Custom integration goals (temporary)

Written 2026-11-12 for the day's build. Delete or replace once the goals below are done.

## What to do when called

1. Read `evidence.md` in this folder. It holds the goals in priority order, the Notion source, what the code did on 2026-11-12, and what each goal still needs.
2. Name which goal (G1 to G6) the work in hand moves. If it moves none, say so.
3. For that goal, re-check the status against the code before you report it. The status lines in `evidence.md` are a snapshot, and some are marked UNVERIFIED. Use the "How to re-check" commands there.
4. Report per goal: done, in progress, not started, or UNVERIFIED, with one line of evidence each (a file, an OpenSpec change, or a PR).
5. If the caller brings a new example request, add it to the "Example requests" section of `evidence.md` under the goal it supports. Keep one line per example, with its date.

## Rules

- The Notion page is the source. If it and `evidence.md` disagree, the page wins, and you update `evidence.md`.
- Do not mark a goal done from memory. Show the code or the merged PR.
- Auth decisions (the sign-in dialog) wait for the Claude Design redesign. Do not hand them to a build session until that is done.
