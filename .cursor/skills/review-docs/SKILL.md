---
name: review-docs
description: Review a docs directory for files that are obsolete, superseded, or restate code, and report findings (delete, trim, update) as JSON. Use when asked to clean up, audit, or prune docs, or to find docs that could mislead developers and agents.
---

# Review docs

Goal: docs must not go stale and mislead developers or agents. Code should document itself, so a doc earns its place only by saying what the code cannot.

Input: a docs directory (for example `docs/uncad`), and optionally an author whose files go first. Review every file, not just that author's. Default exclusions: ADRs, `GLOSSARY.md`, validation kits. Other `glossary.md` files are not excluded.

Report only. Do not edit or delete.

A doc is a candidate when it is dated or snapshot state, superseded by an ADR or the code, restates code, tracks work that belongs in Jira, or links to things that no longer exist.

## Steps

1. Collect leads (run from the target repo):

   ```bash
   python3 -I <skill-dir>/scripts/collect.py <docs-dir> [--author <name>]
   ```

   Prints one JSON array, one object per file: author, dates, size, `inbound_internal` and `inbound_external` references, broken links, backticked paths and identifiers not found in the code, PR numbers not on trunk, snapshot markers and stale headings. `authored_by_priority_author` files sort first. Leads, not verdicts.

2. Read each candidate and check its claims against the code. Skim the rest.
3. Write the findings to the path the caller gave (default `findings.json`) and check it:

   ```bash
   python3 -I <skill-dir>/scripts/validate.py findings.json
   ```

## Output

A JSON array, one finding per file:

```json
{"file": "docs/x/y.md", "change": "delete|trim|update", "value": "high|medium|low", "reason": "...", "evidence": ["..."], "target": "sections or lines, for trim and update"}
```

- `delete`: the whole file is stale or restates code. `trim`: part of it is worth keeping. `update`: it is right but has wrong details.
- `value` is how safe the change is and how small:
  - `high`: no `inbound_external` refs, and one of: snapshot or dated state, fully restates code, or fully superseded by an ADR or the code.
  - `medium`: has inbound refs to repoint, or some content is unique, or the change is a handful of section edits.
  - `low`: heavily referenced, mostly unique content, or a large edit.
