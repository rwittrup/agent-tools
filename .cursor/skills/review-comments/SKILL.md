---
name: review-comments
description: Review code comments an engineer recently added and list the ones likely unnecessary, redundant or prone to go stale, as JSON findings. Use when asked to clean up, audit or review comments, or to make code self-documenting.
---

# Review comments

Goal: code is self-documenting. A comment stays only if it states a durable "why". Findings are suggestions; this skill edits nothing.

Remove or fix a comment that:
- restates what the code does (rename instead)
- duplicates another comment
- will go stale (ticket numbers, rollout or flag state, "for now", lists of callers)
- documents a bug, TODO or decision instead of fixing or finishing it
- cites a name, path or claim that the code does not back

## Steps

1. Collect candidates (deterministic; run from the target repo):

   ```bash
   python3 -I <skill-dir>/scripts/collect.py --flagged-only --compact [--since "2 weeks ago"] [--author <name>] [--ref HEAD] [paths...]
   ```

   Prints one line per flagged comment block: `file:line [signals] dup:<other sites> text || next code line`. Drop `--compact` for full JSON. Signals: `ticket_ref`, `todo`, `stale_words`, `rollout_state`, `env_claim`, `caller_list`, `keep_in_sync`, `restates_code`, `duplicate`, `dangling_ref`, `doc_tag_only`. Signals are hints; you decide.

2. Read each flagged candidate in its file. Skip unflagged ones unless obviously redundant. Drop any block that explains concurrency, platform quirks, or non-obvious intent.

3. Write findings to a file and check it:

   ```bash
   python3 -I <skill-dir>/scripts/validate.py findings.json
   ```

## Output

A JSON array, ordered by `value` (high first):

```json
[{"file": "path", "line": 12, "type": "restates_code", "value": "high",
  "comment": "the comment text", "why": "one sentence", "suggestion": "delete | shorten to ... | rename x to y"}]
```

- `type`: `duplicate_code`, `duplicates_comment`, `restates_code`, `likely_stale`, `documents_todo_or_bug`, `dangling_reference`, or a new snake_case type when none fit.
- `value`: how safe the removal is, and how small the change.
  - `high`: certain it is safe; delete or one-line edit.
  - `medium`: probably safe; needs a rename, a pointer moved, or a quick check.
  - `low`: judgement call or needs a code change (test, refactor) first.
