#!/bin/bash
# Personal PostToolUse hook (Edit|Write): lint edited Ruby files in prepared911 for long comments.
# Exit 2 + stderr => feedback goes back to the agent. Disable with PERSONAL_LINT=0.
[ "${PERSONAL_LINT:-1}" = "0" ] && exit 0

file=$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))' 2>/dev/null)
case "$file" in
  */workspace/prepared911/apps/ruby/api/*.rb) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0

api_dir="${file%%/apps/ruby/api/*}/apps/ruby/api"
cd "$api_dir" || exit 0

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
out=$(RBENV_VERSION="${PERSONAL_LINT_RUBY:-3.4.12}" rubocop \
  -c "$here/../ruby/rubocop.personal.yml" \
  --only Personal/CommentWordLimit --format emacs "$file" 2>/dev/null | grep "Personal/CommentWordLimit")

if [ -n "$out" ]; then
  {
    echo "Personal comment rule (max 20 words per comment block). Shorten these, or rename code so it needs no comment:"
    echo "$out" | sed 's/^/  /'
  } >&2
  exit 2
fi
exit 0
