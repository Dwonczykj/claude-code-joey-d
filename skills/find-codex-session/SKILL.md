---
name: find-codex-session
description: Find a Codex session by its exact title and read it into the current chat. Use when the user names a Codex chat or session (for example "Design integration user mapping") and wants to continue, build on or check work against it.
---

# Find Codex session

1. Run `~/.claude/skills/find-codex-session/find-codex-session.sh "<exact session title>"`. It prints the path of the session's rollout JSONL under `~/.codex/sessions`. It looks the title up in `~/.codex/session_index.jsonl` and takes the most recently updated match. Titles must match exactly.
2. Read that file. Each line is JSON. The conversation is in the `response_item` lines with `payload.type == "message"` with role `user` or `assistant` (skip `developer`, which is the system prompt, plus tool calls and reasoning unless they matter). Extract it with `jq`, not by reading the raw file whole:
   `jq -r 'select(.type=="response_item" and .payload.type=="message" and (.payload.role=="user" or .payload.role=="assistant")) | "\(.payload.role): \(.payload.content|map(.text//"")|join(" "))"' <file>`
3. Summarise what was decided and what is still open, then carry on with the user's request using that chat as context.

If the script fails, report its message and ask for the exact title.
