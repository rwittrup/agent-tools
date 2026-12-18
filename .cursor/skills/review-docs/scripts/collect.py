#!/usr/bin/env python3
"""Print JSON facts about each doc under a directory. Run from inside the target repo."""
import argparse, fnmatch, json, os, re, shutil, subprocess, sys

DEFAULT_EXCLUDES = ["*/adr/*", "*/[0-9][0-9][0-9][0-9]-*.md", "*GLOSSARY.md", "*/validation/*"]
CODE_DIRS = ["apps", "turbo", "protos", "sql", "architecture", ".github"]
STALE_HEADING = re.compile(r"(?im)^#+ .*(?:code map|in-flight|upcoming|planned|open questions|todo).*$")


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True).stdout


def grep_found(needles, paths, tmp):
    """One git grep for all needles. Returns {needle: [files]}."""
    if not needles:
        return {}
    with open(tmp, "w") as fh:
        fh.write("\n".join(needles) + "\n")
    if shutil.which("rg"):
        cmd = ["rg", "-o", "-F", "--no-heading", "--no-line-number", "--with-filename", "-f", tmp, "--", *paths]
    else:
        cmd = ["git", "grep", "-I", "-o", "-F", "-f", tmp, "--", *paths]
    out = subprocess.run(cmd, capture_output=True, text=True).stdout
    found = {}
    for line in out.splitlines():
        path, _, hit = line.partition(":")
        path = os.path.normpath(path)
        found.setdefault(hit, set()).add(path)
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("docs_dir")
    ap.add_argument("--author", help="substring of the git author name whose files list first")
    ap.add_argument("--exclude", action="append", default=[], help="extra glob to skip")
    a = ap.parse_args()
    os.chdir(git("rev-parse", "--show-toplevel").strip())
    skip = DEFAULT_EXCLUDES + a.exclude
    files = [f for f in git("ls-files", a.docs_dir).splitlines()
             if f.endswith((".md", ".tsv")) and not any(fnmatch.fnmatch(f, g) for g in skip)]
    texts = {f: open(f, errors="ignore").read() for f in files}
    tokens = {f: set(re.findall(r"`([^`\n]{3,80})`", t)) for f, t in texts.items()}
    idents = {f: sorted(t for t in toks if re.fullmatch(r"[A-Z]\w*(::[A-Z]\w+)+|[a-z]+[A-Z]\w+|[a-z]+(-[a-z]+){2,}", t))[:60]
              for f, toks in tokens.items()}
    tmp = os.path.join(os.environ.get("TMPDIR", "/tmp"), "review-docs-needles.txt")
    all_names = [os.path.basename(p) for p in git("ls-files").splitlines()]
    def needle(f):
        base = os.path.basename(f)
        return base if all_names.count(base) == 1 else "/".join(f.split("/")[-2:])
    inbound = grep_found(sorted({needle(f) for f in files}), ["."], tmp)
    merged_prs = set(re.findall(r"\(#(\d+)\)", git("log", "--format=%s")))
    last = lambda i: i.split("::")[-1]
    known = grep_found(sorted({last(i) for v in idents.values() for i in v}), CODE_DIRS, tmp)
    out = []
    for f in files:
        text = texts[f]
        log = git("log", "--format=%an|%ad", "--date=short", "--", f).strip().splitlines()
        author, created = log[-1].split("|") if log else ("", "")
        broken = sorted({m for m in re.findall(r"\]\((?!https?:|#|mailto:)([^)#\s]+)", text)
                         if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f), m)))})
        paths = sorted(t for t in tokens[f] if re.fullmatch(r"[\w./@-]+/[\w./-]+\.\w+", t))
        out.append({
            "file": f,
            "lines": text.count("\n"),
            "created_by": author,
            "created": created,
            "last_modified": log[0].split("|")[1] if log else "",
            "inbound_internal": sorted(p for p in inbound.get(needle(f), set()) - {f} if p.startswith(a.docs_dir.rstrip("/") + "/")),
            "inbound_external": sorted(p for p in inbound.get(needle(f), set()) - {f} if not p.startswith(a.docs_dir.rstrip("/") + "/")),
            "authored_by_priority_author": bool(a.author) and a.author.lower() in author.lower(),
            "broken_links": broken,
            "missing_paths": [p for p in paths if not os.path.exists(p) and not any(os.path.exists(os.path.join(d, p)) for d in CODE_DIRS)],
            "missing_identifiers": [i for i in idents[f] if last(i) not in known],
            "pr_refs_not_on_trunk": sorted({n for n in re.findall(r"#(\d{4,6})\b", text) if n not in merged_prs}),
            "pr_refs_total": len(re.findall(r"#\d{4,6}\b", text)),
            "snapshot_markers": re.findall(r"(?i)snapshot (?:taken|as of)[^\n]{0,30}|as of \d{4}-\d\d-\d\d|taken \d{4}-\d\d-\d\d", text)[:3],
            "stale_headings": STALE_HEADING.findall(text) and [m.group(0) for m in STALE_HEADING.finditer(text)],
        })
    out.sort(key=lambda r: (not r["authored_by_priority_author"], -r["lines"]))
    json.dump(out, sys.stdout, indent=2)
    print()


main()
