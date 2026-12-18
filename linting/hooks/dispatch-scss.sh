#!/bin/bash
# Personal PostToolUse hook (Edit|Write): lint edited Dispatch SCSS files for personal rules
# (hand-rolled interaction, hand-rolled text wrapping, raw design values), reporting only lines changed vs HEAD.
# Exit 2 + stderr => feedback goes back to the agent. Disable with PERSONAL_LINT=0.
# Needs `npm install` in linting/stylelint once; skips quietly if that has not been done.
[ "${PERSONAL_LINT:-1}" = "0" ] && exit 0

file=$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))' 2>/dev/null)
case "$file" in
  */workspace/prepared911/turbo/apps/dispatch/src/*.scss) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
stylelint_dir="$here/../stylelint"
[ -x "$stylelint_dir/node_modules/.bin/stylelint" ] || exit 0

# stylelint prints its JSON report to stderr when there are errors, so write it to a file instead.
report=$(mktemp)
trap 'rm -f "$report"' EXIT
"$stylelint_dir/node_modules/.bin/stylelint" --config "$stylelint_dir/stylelint.personal.config.mjs" \
  --allow-empty-input --formatter json --output-file "$report" "$file" >/dev/null 2>&1
out=$(python3 "$here/lib/changed_lines.py" --format stylelint --file "$file" < "$report")

if [ -n "$out" ]; then
  {
    echo "Personal SCSS rules (changed lines only). Fix these:"
    echo "$out" | sed 's/^/  /'
  } >&2
  exit 2
fi
exit 0
