#!/usr/bin/env python3
"""Validate a review-docs findings file. Exit 1 on any problem."""
import json, os, subprocess, sys

CHANGES, VALUES = {"delete", "trim", "update"}, {"high", "medium", "low"}
f = json.load(open(sys.argv[1]))
root = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip()
errs = []
if not isinstance(f, list):
    errs.append("top level must be an array")
    f = []
for i, x in enumerate(f):
    for k in ("file", "change", "value", "reason"):
        if not x.get(k):
            errs.append(f"[{i}] missing {k}")
    if x.get("change") not in CHANGES:
        errs.append(f"[{i}] change must be one of {sorted(CHANGES)}")
    if x.get("value") not in VALUES:
        errs.append(f"[{i}] value must be one of {sorted(VALUES)}")
    if x.get("change") in ("trim", "update") and not x.get("target"):
        errs.append(f"[{i}] {x.get('change')} needs a target")
    if x.get("file") and not os.path.exists(os.path.join(root, x["file"])):
        errs.append(f"[{i}] {x['file']} does not exist")
print("\n".join(errs) or f"ok: {len(f)} findings")
sys.exit(1 if errs else 0)
