#!/usr/bin/env bash
# Symlink linting/settings.local.json into the prepared911 checkout so edits here
# take effect there. The destination is gitignored in prepared911.
#
# Idempotent: a correct link is left alone, a wrong-target symlink is replaced.
# A regular file at the destination is never overwritten (error instead).
# Skipped quietly if the prepared911 checkout has no .agent directory.
#
# Default: quiet (errors only; one line if the link changed). -v for detail.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="${REPO_ROOT}/linting/settings.local.json"
DEST_PARENT="${PREPARED911_AGENT_DIR:-${HOME}/workspace/prepared911/.agent}"
DEST="${DEST_PARENT}/settings.local.json"

VERBOSE=0
case "${1:-}" in
  -v | --verbose) VERBOSE=1 ;;
  -h | --help)
    echo "Usage: sync-linting.sh [-v|--verbose]"
    echo "  linting/settings.local.json -> \$PREPARED911_AGENT_DIR/settings.local.json"
    echo "  (default dir: ~/workspace/prepared911/.agent)"
    exit 0
    ;;
  "") ;;
  *) echo "error: unknown option: $1 (try --help)" >&2; exit 1 ;;
esac

vlog() { [[ "$VERBOSE" -eq 1 ]] && echo "$*" || true; }

[[ -e "$SRC" ]] || { echo "error: source missing: $SRC" >&2; exit 1; }

if [[ ! -d "$DEST_PARENT" ]]; then
  vlog "skip: $DEST_PARENT not found"
  exit 0
fi

if [[ -L "$DEST" ]]; then
  if [[ "$(readlink "$DEST")" == "$SRC" ]]; then
    vlog "ok (already linked): $DEST -> $SRC"
    exit 0
  fi
  rm "$DEST"
elif [[ -e "$DEST" ]]; then
  echo "error: exists and is not a symlink: $DEST (move its contents into $SRC first)" >&2
  exit 1
fi

ln -s "$SRC" "$DEST"
echo "Linked $DEST -> $SRC"
