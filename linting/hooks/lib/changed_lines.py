#!/usr/bin/env python3
"""Filter linter JSON on stdin down to offenses on lines changed vs HEAD.

usage: changed_lines.py --format rubocop|eslint|stylelint --file <path>

Only personal rules are kept (cop names starting "Personal/", rule ids starting "personal/").
A file git does not track yet counts as entirely changed. An offense is kept when its
line range overlaps a changed line. Prints one line per kept offense; exit 2 if any.
"""
import argparse, json, os, re, subprocess, sys


def changed_ranges(path):
    """Return list of (start, end) changed line ranges, or None for 'all lines'."""
    d = os.path.dirname(path)

    def git(*args):
        return subprocess.run(["git", "-C", d, *args], capture_output=True, text=True)

    if git("rev-parse", "--is-inside-work-tree").returncode != 0:
        return None
    if git("ls-files", "--error-unmatch", path).returncode != 0:
        return None  # untracked: everything is new
    diff = git("diff", "-U0", "HEAD", "--", path)
    if diff.returncode != 0:
        return None
    ranges = []
    for m in re.finditer(r"^@@ -\S+ \+(\d+)(?:,(\d+))? @@", diff.stdout, re.M):
        start, count = int(m.group(1)), int(m.group(2) if m.group(2) is not None else 1)
        if count > 0:
            ranges.append((start, start + count - 1))
    return ranges


def offenses(fmt, data):
    if fmt == "rubocop":
        for f in data.get("files", []):
            for o in f.get("offenses", []):
                if o["cop_name"].startswith("Personal/"):
                    loc = o["location"]
                    yield loc["start_line"], loc["last_line"], loc["start_column"], o["cop_name"], o["message"]
    elif fmt == "stylelint":
        for f in data:
            for w in f.get("warnings", []):
                if w.get("rule", "").startswith("personal/"):
                    yield w["line"], w.get("endLine", w["line"]), w.get("column", 1), w["rule"], w["text"].removesuffix(f" ({w['rule']})")
    else:
        for f in data:
            for m in f.get("messages", []):
                if (m.get("ruleId") or "").startswith("personal/"):
                    yield m["line"], m.get("endLine", m["line"]), m.get("column", 1), m["ruleId"], m["message"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--format", required=True, choices=["rubocop", "eslint", "stylelint"])
    ap.add_argument("--file", required=True)
    a = ap.parse_args()
    try:
        data = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0
    ranges = changed_ranges(a.file)
    hit = False
    for start, end, col, rule, msg in sorted(offenses(a.format, data)):
        if ranges is not None and not any(start <= r1 and r0 <= end for r0, r1 in ranges):
            continue
        print(f"{a.file}:{start}:{col}: {rule}: {msg}")
        hit = True
    return 2 if hit else 0


sys.exit(main())
