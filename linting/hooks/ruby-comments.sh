#!/bin/bash
# Personal PostToolUse hook (Edit|Write): lint edited prepared911 Ruby files for comment rules
# (word limit, no Jira keys, no TODOs), reporting only lines changed vs HEAD.
# Exit 2 + stderr => feedback goes back to the agent. Disable with PERSONAL_LINT=0.
[ "${PERSONAL_LINT:-1}" = "0" ] && exit 0

file=$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))' 2>/dev/null)
case "$file" in
  */workspace/prepared911/apps/ruby/api/*.rb) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${file%%/apps/ruby/api/*}/apps/ruby/api" || exit 0

out=$(RBENV_VERSION="${PERSONAL_LINT_RUBY:-3.4.12}" rubocop \
  -c "$here/../ruby/rubocop.personal.yml" \
  --only Personal/CommentWordLimit,Personal/NoJiraKeyInComment,Personal/NoTodoComment \
  --format json "$file" 2>/dev/null \
  | python3 "$here/lib/changed_lines.py" --format rubocop --file "$file")

if [ -n "$out" ]; then
  {
    echo "Personal comment rules (changed lines only). Fix these:"
    echo "$out" | sed 's/^/  /'
  } >&2
  exit 2
fi
exit 0
