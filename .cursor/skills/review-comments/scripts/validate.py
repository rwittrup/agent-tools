#!/usr/bin/env python3
"""Check a review-comments findings file against the output contract."""
import json, sys

VALUES = ["high", "medium", "low"]
KEYS = {"file": str, "line": int, "type": str, "value": str, "comment": str, "why": str, "suggestion": str}

data = json.load(open(sys.argv[1]))
errs = []
if not isinstance(data, list):
    sys.exit("top level must be an array")
for i, f in enumerate(data):
    for k, t in KEYS.items():
        if not isinstance(f.get(k), t) or f.get(k) in ("", None):
            errs.append(f"[{i}] missing or invalid {k}")
    if f.get("value") not in VALUES:
        errs.append(f"[{i}] value must be one of {VALUES}")
rank = [VALUES.index(f["value"]) for f in data if f.get("value") in VALUES]
if rank != sorted(rank):
    errs.append("findings must be ordered high, medium, low")
print("\n".join(errs) or f"ok: {len(data)} findings")
sys.exit(1 if errs else 0)
