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
├── settings.local.json   # Claude Code hook config (PostToolUse on Edit|Write)
├── ruby/                 # RuboCop pieces
│   ├── rubocop.personal.yml   # inherits prepared911's .rubocop.yml, adds personal cops
│   └── cop/comment_word_limit.rb   # Personal/CommentWordLimit: comment block over 20 words
└── hooks/
    └── comment-word-limit.sh  # runs the cop on the file the agent just edited
```

- **`settings.local.json`** is symlinked to `~/workspace/prepared911/.agent/settings.local.json` (`.claude` there points at `.agent`). That path is gitignored in prepared911, so nothing here shows up in its `git status`. Editing the file in this repo changes the live config; there is no copy to keep in sync.
- **`ruby/`** holds the personal RuboCop config and cops. `rubocop.personal.yml` is not used by prepared911's pre-commit or CI, so a personal cop never fails anyone else's build.
- **`hooks/comment-word-limit.sh`** lints an edited `.rb` file under `apps/ruby/api/` and exits 2 with the offenses, which sends them back to the agent in the same turn. Set `PERSONAL_LINT=0` to turn it off. It uses standalone `rubocop` under Ruby 3.4.12 (`PERSONAL_LINT_RUBY` overrides this).

See [`linting/README.md`](linting/README.md) for the list of rules and hooks.

### How the link is created

`sync-linting.sh` creates the symlink. The `.githooks/pre-commit` hook runs it when a commit touches `linting/`; it is separate from `sync-skills-and-agents.sh`, which handles skills, agents and rules. To (re)link by hand:

```shell
./sync-linting.sh -v
```

It is idempotent, replaces a wrong-target symlink, refuses to overwrite a regular file, and does nothing if `~/workspace/prepared911/.agent` does not exist. Set `PREPARED911_AGENT_DIR` to link into a different checkout.

### Adding a rule

1. Add the cop under `linting/ruby/cop/` and enable it in `ruby/rubocop.personal.yml`.
2. Add or extend a script in `hooks/`, and register it in `settings.local.json`.
3. Restart Claude Code in prepared911 so it reloads the hooks.

To try a rule on prepared911 code by hand, run from `apps/ruby/api`:

```shell
RBENV_VERSION=3.4.12 rubocop -c ~/workspace/agent-tools/linting/ruby/rubocop.personal.yml --only Personal/CommentWordLimit <files>
```
