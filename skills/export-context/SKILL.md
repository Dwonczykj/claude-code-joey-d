---
name: export-context
description: Turn your own Claude history into a reviewed, redacted context pack (workstreams, outcomes, how you measured them, open questions with your answers) that you approve before anything is uploaded. Use when the user says "export my context", "build my context pack", "/export-context", or their company asks them to hand over how they do their job.
user_invocable: true
---

# Export context

Builds a context pack from the author's own Claude history so a successor or colleague can learn how they did their job: what they worked on, what happened, and how they knew. The author owns the pack. Nothing leaves the machine until they have read a summary and said yes.

`SKILL_DIR` is the folder holding this file (normally `~/.claude/skills/export-context`). Scripts are in `$SKILL_DIR/scripts`, need python3 (stdlib only), and write to `~/.context-pack/` (override with `CONTEXT_PACK_DIR`). That folder is outside Documents, Desktop and iCloud on purpose, because those sync off the machine.

## Rules

1. Never print or paste raw transcript lines. Work from the redacted digests and counts the scripts produce. Digests are redacted for keys, emails, ids and health words, but not for people's or companies' names, so say so to the author.
2. Model steps run only in this session or in Claude subagents. Do not send digests to any other model or service. No network calls except `gh` (read-only), read-only connector calls for IDs found in sessions, and the final upload after approval.
3. Never read `.env*`, key files or credentials, and never run a script that loads them.
4. If `leakscan.py` reports anything critical, stop, tell the author which file and category, and do not continue until it is clean. If you notice health information about a person, drop it and tell the author.
5. Write `approved.txt` only after the author has read `review.md` and said yes in this chat. Never on their behalf. Upload is a second, separate yes.
6. Answers are the author's words. Save them verbatim with `answer.py`. Never fill a gap with a guess: write "unknown".

## Steps

**1. Scope.** Run `python3 $SKILL_DIR/scripts/scope.py list`. Ask the author (AskUserQuestion, multi-select) which project folders are work only; skip anything personal. Ask: their name for the pack; whether to include Cowork sessions (yes if they mostly use Cowork); the one GitHub repo `ORG/REPO` their PR numbers belong to, if any; their ticket prefixes (for example `PRE,ENT`); the upload bucket `gs://BUCKET/PREFIX` if they know it. Save with `scope.py set` (see its docstring).

**2. Digest.** Run `python3 $SKILL_DIR/scripts/extract.py`, then `python3 $SKILL_DIR/scripts/leakscan.py` (must exit 0). Read `~/.context-pack/review.md` and tell the author in plain words: sessions read, size in and out, what was dropped, what was redacted. Raw transcripts are never copied.

**3. Name connectors.** `review.md` lists connector ids it could not name. Ask the author what each is. Save as `~/.context-pack/connectors.json` (`{"first 8 characters": "Name"}`) and re-run step 2.

**4. Cluster.** Run `python3 $SKILL_DIR/scripts/cluster.py`. Groups flagged `recurring` are repeating jobs (workflow candidates). Groups flagged `oversized` are programmes of work: do not bundle them whole.

**5. Enrich.** If a repo is in scope and `gh auth status` passes, run `python3 $SKILL_DIR/scripts/enrich.py`. Then, for each connector the author used (see "Connectors used" in `review.md`), fetch read-only facts for the ticket or record IDs in cluster keys and save them as `~/.context-pack/enrich/tickets.json`: `{"ID": {"title","status","started","completed","project","url","done_when"}}`, where `done_when` is the ticket's own "Done when" line. For Linear, call `get_issue` with `fields` set to id, title, description, status, startedAt, completedAt, project, url. Ask before using any connector that holds messages or customer records. Then re-run `cluster.py` so GitHub's PR-to-ticket links merge related work.

**6. Ask the author.** Run `python3 $SKILL_DIR/scripts/questions.py`. Ask the questions in batches of four with AskUserQuestion, giving short answer options plus the free-text "Other" box. Save each answer with `python3 $SKILL_DIR/scripts/answer.py QUESTION_ID "answer"`. When an answer hides a detail the pack needs (passed, failed, decided, dropped), ask a follow-up for the date, the figure, or the reason, and save that too. Ask about the author's recurring jobs: what each is for, who uses its output, how they know it worked.

**7. Workstream summaries.** For the top 15 clusters by hours that are not recurring or oversized and have a PR or ticket key: `python3 $SKILL_DIR/scripts/bundle.py NAME cluster ID 60000`, then start one Sonnet subagent with `templates/recover.prompt.md` (put the bundle path in it) and save its answer to `~/.context-pack/summaries/NAME.md`. The subagent reads only that one file. For an oversized programme, ask the author for one session or PR to start from and use `bundle.py NAME seed SESSION8`. A workstream can span several clusters; if a summary says "unknown" for something another cluster holds, bundle that cluster too.

**8. Workflow cards (experimental, not yet run end to end).** For each `recurring` cluster and each job the author described in step 6, write `~/.context-pack/pack/workflows/NAME.md` from `templates/workflow-card.md`, using the author's answers and the digests' commands, skills and connectors. Read the first one back to the author before writing more.

**9. Assemble (experimental, not yet run end to end).** Optional. Write `pack/AGENTS.md`, `TIMELINE.md`, `projects/*.md` (from `templates/dossier.md`) and `metrics/*.md` (from `templates/metric-entry.md`) from the summaries and answers. Every figure carries a trust grade and a source, or the word "unverified". Start with one project and show it to the author.

**10. Review and approve.** Tell the author what will be uploaded (the files `ship.py` lists) and that digests are left out unless they choose to include them. They read `review.md`, `summaries/`, `answers.jsonl` and anything in `pack/`, and can ask you to delete or edit any of it. Re-run `leakscan.py`. Ask: "Approve this pack for upload?" On a yes, run `touch ~/.context-pack/approved.txt`.

**11. Ship.** Run `python3 $SKILL_DIR/scripts/ship.py` (add `--include-digests` only if the author asked). It refuses without approval or on a leak. Show the zip contents and manifest. Then ask a separate question, "Upload to <bucket>?" and only on a yes run it again with `--upload`. If no bucket is set, print the command and stop.

**12. Withdraw.** If the author changes their mind after upload, they can delete their zip with `gcloud storage rm gs://BUCKET/PREFIX/FILE.zip`. If the bucket keeps old versions, ask its owner to purge them.

## What is not covered

Work done outside Claude (calls, meetings, Slack) appears only through the author's answers. Chat in claude.ai is not on disk, so a person who only uses chat has little to export. One GitHub repo per pack. Cowork sessions have no titles. People's and companies' names are not redacted. Grouping sessions into workstreams is a heuristic: check it. Claude Code deletes old transcripts after a retention period, so run this soon and then every few months.
