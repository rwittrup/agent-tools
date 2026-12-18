#!/usr/bin/env python3
"""List comment blocks an author added recently and still on --ref, with heuristic signals."""
import argparse, collections, json, re, subprocess, sys

COMMENT = re.compile(r"^\s*(#|//|\*|/\*\*?|\{/\*)")
SKIP = re.compile(r"rubocop:|eslint|biome-ignore|@ts-|frozen_string|^\s*#\s*(==|import\b|!)|^\s*#\s{2}\w+\s+:\w+|<reference|prettier-ignore")
TICKET = re.compile(r"\b[A-Z][A-Z0-9]+-\d+\b")
TODO = re.compile(r"\b(TODO|FIXME|HACK|XXX)\b")
STALE = re.compile(r"\b(for now|until|currently|temporar\w*|no longer|follow-up|not yet|only while|while the flag|once .{0,30}(lands|ships))\b", re.I)
SYNC = re.compile(r"keep (the two|them|it) in (sync|step)|keep the two|in sync", re.I)
DOC_TAG = re.compile(r"^\s*(#|\*|//)?\s*@(param|return|option)\b")
PATH_REF = re.compile(r"(?<![\w/.])((?:[\w.-]+/)+[\w.-]+\.\w+)")
CONST_REF = re.compile(r"\b([A-Z][A-Za-z0-9]+(?:::[A-Z][A-Za-z0-9]+)+)\b")


def git(*a):
    r = subprocess.run(["git", *a], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else ""


def words(s):
    s = re.sub(r"([a-z])([A-Z])", r"\1 \2", s).replace("_", " ")
    return re.findall(r"[a-z0-9]+", s.lower())


def strip_marker(line):
    return re.sub(r"^\s*(#|//|\*/?|/\*\*?|\{/\*)\s?", "", line).rstrip(" */}").strip()


def added_comments(args):
    log = git("log", args.ref, f"--since={args.since}", "-i", f"--author={args.author}", "--no-merges",
              "--format=format:@@C", "-p", "-U0", "--", *args.paths)
    out, f = collections.defaultdict(set), None
    for line in log.splitlines():
        if line.startswith("+++ b/"):
            f = line[6:]
        elif line.startswith("+") and not line.startswith("+++") and f and COMMENT.match(line[1:]):
            out[f].add(line[1:])
    return out


def blocks(path, texts, ref):
    src = git("show", f"{ref}:{path}").splitlines()
    res, i = [], 0
    while i < len(src):
        if COMMENT.match(src[i]):
            j = i
            while j + 1 < len(src) and COMMENT.match(src[j + 1]):
                j += 1
            lines = src[i:j + 1]
            if any(l in texts for l in lines) and not any(SKIP.search(l) for l in lines):
                nxt = next((l.strip() for l in src[j + 1:j + 4] if l.strip() and not COMMENT.match(l)), "")
                res.append((i + 1, j + 1, lines, nxt))
            i = j + 1
        else:
            i += 1
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--since", default="2 weeks ago")
    ap.add_argument("--author", default=(git("config", "user.name").split() or [""])[-1])
    ap.add_argument("--ref", default="HEAD")
    ap.add_argument("paths", nargs="*")
    args = ap.parse_args()
    if not args.author:
        sys.exit("pass --author")

    cands = []
    for path, texts in sorted(added_comments(args).items()):
        for start, end, lines, nxt in blocks(path, texts, args.ref):
            text = " ".join(filter(None, (strip_marker(l) for l in lines)))
            cands.append({"file": path, "line": start, "end_line": end, "text": text, "next_code": nxt, "signals": []})

    # duplicate: two blocks share a 7-word sequence
    index = collections.defaultdict(set)
    grams = []
    for n, c in enumerate(cands):
        w = words(c["text"])
        g = {" ".join(w[k:k + 7]) for k in range(len(w) - 6)}
        grams.append(g)
        for x in g:
            index[x].add(n)
    for n, c in enumerate(cands):
        same = sorted({m for x in grams[n] for m in index[x]} - {n})
        if same:
            c["signals"].append("duplicate")
            c["duplicate_of"] = [f'{cands[m]["file"]}:{cands[m]["line"]}' for m in same]

    seen = {}
    def exists(kind, ref):
        if (kind, ref) not in seen:
            seen[(kind, ref)] = bool(git("ls-files", "--", f"*{ref}") if kind == "path"
                                     else git("grep", "-lF", ref.split("::")[-1], args.ref, "--", "*.rb"))
        return seen[(kind, ref)]

    for c in cands:
        t, s = c["text"], c["signals"]
        if TICKET.search(t): s.append("ticket_ref")
        if TODO.search(t): s.append("todo")
        if STALE.search(t): s.append("stale_words")
        if SYNC.search(t): s.append("keep_in_sync")
        cw, nw = set(words(t)), set(words(c["next_code"]))
        if nw and len(words(t)) <= 14 and len(cw & nw) / len(nw) >= 0.6:
            s.append("restates_code")
        if t.startswith("@param") or t.startswith("@return"):
            s.append("doc_tag_only")
        dangling = [p for p in PATH_REF.findall(t) if not exists("path", p)] + \
                   [k for k in CONST_REF.findall(t) if not exists("const", k)]
        if dangling:
            s.append("dangling_ref"); c["dangling"] = dangling

    json.dump({"ref": args.ref, "since": args.since, "author": args.author,
               "candidates": cands}, sys.stdout, indent=1)
    print()


main()
