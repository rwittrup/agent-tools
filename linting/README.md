# Linting rules and hooks

Personal rules for the prepared911 monorepo. They run as Claude Code hooks while an agent edits files, and they can also be run by hand. They are not part of prepared911's tracked config, pre-commit or CI.

See the [top-level README](../README.md#linting) for how `settings.local.json` is linked into prepared911 and how to add a rule.

| Rule | Where | Enforced by | Status |
|---|---|---|---|
| [Comment word limit](#comments) | Ruby (`apps/ruby/api/**/*.rb`) | `Personal/CommentWordLimit` cop via `hooks/comment-word-limit.sh` | Active |
| [Comments describe why, not what](#comments) | Ruby and Dispatch | Guidance only | Not enforced |

# Comments

Goal: keep comments short, and make names do the documenting. A long comment is usually narrating the code, and a better method or variable name would make it unnecessary.

## Comment word limit (enforced, Ruby)

A block of consecutive comment lines may not exceed **20 words**.

- **Cop:** `Personal/CommentWordLimit` in `ruby/cop/comment_word_limit.rb`. The limit is `Max` in `ruby/rubocop.personal.yml`.
- **Hook:** `hooks/comment-word-limit.sh`, registered in `settings.local.json` as a `PostToolUse` hook on `Edit|Write`. After the agent edits a `.rb` file under `apps/ruby/api/`, the hook lints that file. On an offense it exits 2 and prints the offending lines, which goes back to the agent in the same turn so it can fix them.
- **Message:** `Comment is N words (max 20). Shorten it, or rename code so it needs no comment.`

What counts:

| Counted | Not counted |
|---|---|
| Each block of consecutive `#` lines, as one comment | Directive comments: `frozen_string_literal:`, `encoding:`, `rubocop:`, `:nodoc:`, `:doc:`, `typed:`, `# == Schema`, shebangs |
| Words in prose lines | YARD tag lines that start with `@` (`@param`, `@return`, ...) |

Notes:

- The hook lints the whole edited file, not only the changed lines. Existing long comments in a file the agent touches will be reported too.
- Turn the hook off for a session with `PERSONAL_LINT=0`.
- The hook uses standalone `rubocop` under Ruby 3.4.12 because the API's pinned 3.4.13 has no bundle installed here. Override with `PERSONAL_LINT_RUBY`.
- To run the cop by hand, from `apps/ruby/api`:

  ```shell
  RBENV_VERSION=3.4.12 rubocop -c ~/workspace/agent-tools/linting/ruby/rubocop.personal.yml \
    --only Personal/CommentWordLimit <files>
  ```

## Comments describe why, not what (guidance only)

Do not add a comment that restates what the code does. Name variables, methods and classes so the code reads on its own. Comment only what the code cannot say: why a decision was made, a constraint, a surprising behavior, or a ticket reference.

This cannot be checked mechanically, so no hook enforces it. The word limit above is the only mechanical backstop.

## Not covered yet

- Dispatch (TypeScript). There is no equivalent ESLint rule or hook.
- Changed-lines-only reporting for the Ruby hook.
