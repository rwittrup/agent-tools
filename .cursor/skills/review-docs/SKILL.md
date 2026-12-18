---
name: review-docs
description: Review a docs directory for files that are obsolete, superseded, or restate code, and report findings (delete, trim, update) as JSON. Use when asked to clean up, audit, or prune docs, or to find docs that could mislead developers and agents.
---

# Review docs

Goal: docs must not go stale and mislead developers or agents. Code should document itself, so a doc earns its place only by saying what the code cannot.

Input: a docs directory (for example `docs/uncad`). Optional: an author whose files go first.

## Requirements

- Skip what the user excludes. Default exclusions: ADRs, `GLOSSARY.md`, validation kits.
- Review the authored files first, then the rest.
- A doc is a candidate when it is dated or snapshot state, superseded by an ADR or the code, restates code, tracks work that belongs in Jira, or links to things that no longer exist.
- Report only. Do not edit or delete.

## Steps

1. `python3 -I <skill-dir>/scripts/collect.py <docs-dir> [--author <name>]` prints one JSON object per file: author, dates, size, inbound references, broken links, backticked paths and identifiers that no longer exist in the code, PR-number count, snapshot markers. Treat it as leads, not verdicts.
2. Read the candidates it surfaces. Check claims against the code before judging.
3. Write the findings file and run `python3 -I <skill-dir>/scripts/validate.py findings.json`.

## Output

A JSON array, one finding per file:

```json
{"file": "docs/x/y.md", "change": "delete|trim|update", "value": "high|medium|low", "reason": "...", "evidence": ["..."], "target": "sections or lines, for trim and update"}
```

`value` is how confident you are that the change is safe, and how small and simple it is. High: nothing links to it and the code or an ADR already says it. Low: referenced elsewhere, partly unique content, or a large edit.
