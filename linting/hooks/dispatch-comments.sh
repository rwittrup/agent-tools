#!/bin/bash
# Personal PostToolUse hook (Edit|Write): lint edited Dispatch TS/TSX files for personal rules
# (comments, deprecated ui-core, inline style, Pill, raw elements, test assertions), reporting only lines changed vs HEAD.
# Exit 2 + stderr => feedback goes back to the agent. Disable with PERSONAL_LINT=0.
[ "${PERSONAL_LINT:-1}" = "0" ] && exit 0

file=$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))' 2>/dev/null)
case "$file" in
  */workspace/prepared911/turbo/apps/dispatch/src/*.ts | */workspace/prepared911/turbo/apps/dispatch/src/*.tsx) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
dispatch_dir="${file%%/src/*}"
cd "$dispatch_dir" || exit 0
[ -x node_modules/.bin/eslint ] || exit 0

out=$(node_modules/.bin/eslint -c "$here/../dispatch/eslint.personal.config.mjs" \
  --no-warn-ignored --format json "$file" 2>/dev/null \
  | python3 "$here/lib/changed_lines.py" --format eslint --file "$file")

if [ -n "$out" ]; then
  {
    echo "Personal lint rules (changed lines only). Fix these:"
    echo "$out" | sed 's/^/  /'
  } >&2
  exit 2
fi
exit 0
