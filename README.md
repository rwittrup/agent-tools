# agent-tools

Harness-agnostic skills and agents for planning, implementation, validation, and review workflows.

## Referencing skills and agents

Reference skills and agents **by name only** (e.g. **commit-formatting**, **implementer**, **code-reviewer-high-level**).

Do not hardcode filesystem paths or harness-specific roots. Each harness maps names to its own skill and agent locations.

See `.cursor/rules/skill-and-agent-references.mdc` for the full convention.

## linting

Personal lint rules and agent hooks for the prepared911 monorepo, kept here so they apply only to me and never touch the team's tracked config.

```
linting/
├── README.md                  # the rules and hooks in detail
├── settings.local.json        # Claude Code hook config (PostToolUse on Edit|Write)
├── jira-project-keys.txt      # project keys banned from comments (RSP, INT); read by both linters
├── ruby/                      # RuboCop pieces
│   ├── rubocop.personal.yml   # inherits prepared911's .rubocop.yml, enables the personal cops
│   └── cop/                   # CommentWordLimit, NoJiraKeyInComment, NoTodoComment
├── dispatch/                  # ESLint pieces for turbo/apps/dispatch
│   ├── eslint.personal.config.mjs
│   ├── plugin.mjs
│   └── rules/                 # the same three rules, in JS
└── hooks/
    ├── ruby-comments.sh       # PostToolUse hook for Ruby files
    ├── dispatch-comments.sh   # PostToolUse hook for Dispatch TS/TSX files
    └── lib/changed_lines.py   # keeps only personal-rule offenses on lines changed vs HEAD
```

- **`settings.local.json`** is symlinked to `~/workspace/prepared911/.agent/settings.local.json` (`.claude` there points at `.agent`). That path is gitignored in prepared911, so nothing here shows up in its `git status`. Editing the file in this repo changes the live config; there is no copy to keep in sync.
- **`ruby/`** and **`dispatch/`** hold the personal RuboCop and ESLint configs and rules. `rubocop.personal.yml` is not used by prepared911's pre-commit or CI, so a personal cop never fails anyone else's build.
- **`hooks/`** lint a file the agent just edited (Ruby under `apps/ruby/api/`, TS/TSX under `turbo/apps/dispatch/src/`) and exit 2 with the offenses on changed lines, which sends them back to the agent in the same turn. Set `PERSONAL_LINT=0` to turn them off. See [`linting/README.md`](linting/README.md) for the rules.

See [`linting/README.md`](linting/README.md) for the list of rules and hooks.

### How the link is created

`sync-linting.sh` creates the symlink. The `.githooks/pre-commit` hook runs it when a commit touches `linting/`; it is separate from `sync-skills-and-agents.sh`, which handles skills, agents and rules. To (re)link by hand:

```shell
./sync-linting.sh -v
```

It is idempotent, replaces a wrong-target symlink, refuses to overwrite a regular file, and does nothing if `~/workspace/prepared911/.agent` does not exist. Set `PREPARED911_AGENT_DIR` to link into a different checkout.

### Adding a rule

1. Add the cop under `linting/ruby/cop/` and enable it in `ruby/rubocop.personal.yml`. For Dispatch, add the rule under `dispatch/rules/` and register it in `dispatch/plugin.mjs` and `dispatch/eslint.personal.config.mjs`.
2. Add the cop name or rule id to the `--only` list in the hook if it is a Ruby cop. Hooks keep only `Personal/*` and `personal/*` offenses on changed lines. Register any new hook script in `settings.local.json`.
3. Restart Claude Code in prepared911 so it reloads the hooks.

To try a rule on prepared911 code by hand, run from `apps/ruby/api`:

```shell
RBENV_VERSION=3.4.12 rubocop -c ~/workspace/agent-tools/linting/ruby/rubocop.personal.yml --only Personal/CommentWordLimit,Personal/NoJiraKeyInComment,Personal/NoTodoComment <files>
```
