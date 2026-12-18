#!/usr/bin/env python3
"""List comment blocks an author added recently and still on --ref, with heuristic signals."""
import argparse, collections, json, re, subprocess, sys

COMMENT = re.compile(r"^\s*(#|//|\*|/\*\*?|\{/\*)")
SKIP = re.compile(r"rubocop:|eslint|biome-ignore|@ts-|frozen_string|^\s*#\s*(==|import\b|!)|^\s*#\s{2}\w+\s+:\w+|<reference|prettier-ignore")
TICKET = re.compile(r"\b[A-Z][A-Z0-9]+-\d+\b")
TODO = re.compile(r"\b(TODO|FIXME|HACK|XXX)\b")
STALE = re.compile(r"\b(for now|currently|temporar\w*|follow-up|not yet|once .{0,30}(lands|ships))\b", re.I)
ROLLOUT = re.compile(r"\b(flag|rollout|rolled out)\b.{0,80}\b(only while|is on|is off|while on|while off)\b|\b(off|on) (keeps|hides|pops|shows)\b|\bonly while\b.{0,40}\b(on|enabled)\b", re.I)
ENV = re.compile(r"\b(development|production|staging|live-dev|live-api)\b", re.I)
DECL = re.compile(r"^(?:export\s+|public\s+|private\s+|readonly\s+|const\s+|let\s+|def\s+(?:self\.)?|class\s+|module\s+|function\s+|type\s+|interface\s+|enum\s+|attr_\w+\s+:)*([A-Za-z_][\w?!]*)")
TEST_FILE = re.compile(r"(\.test\.|\.spec\.|_spec\.|/spec/|/tests?/|__tests__)")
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
    ap.add_argument("--flagged-only", action="store_true", help="omit blocks with no signal, or only doc_tag_only")
    ap.add_argument("--compact", action="store_true", help="one line per block instead of JSON")
    ap.add_argument("--width", type=int, default=160)
    ap.add_argument("paths", nargs="*")
    args = ap.parse_args()
    if not args.author:
        sys.exit("pass --author")

    cands = []
    for path, texts in sorted(added_comments(args).items()):
        for start, end, lines, nxt in blocks(path, texts, args.ref):
            text = " ".join(filter(None, (strip_marker(l) for l in lines)))
            cands.append({"file": path, "line": start, "end_line": end, "text": text, "next_code": nxt, "signals": []})

    # duplicate: two non-test blocks share a 10-word run
    N = 10
    index = collections.defaultdict(set)
    grams = []
    for n, c in enumerate(cands):
        w = words(c["text"]) if not TEST_FILE.search(c["file"]) else []
        g = {" ".join(w[k:k + N]) for k in range(len(w) - N + 1)}
        grams.append(g)
        for x in g:
            index[x].add(n)
    for n, c in enumerate(cands):
        shared = sorted(x for x in grams[n] if len(index[x]) > 1)
        if shared:
            others = sorted({m for x in shared for m in index[x]} - {n})
            c["signals"].append("duplicate")
            c["duplicate_of"] = [f'{cands[m]["file"]}:{cands[m]["line"]}' for m in others]
            c["shared_phrase"] = shared[0]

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
        if ROLLOUT.search(t): s.append("rollout_state")
        if ENV.search(t): s.append("env_claim")
        if len(set(CONST_REF.findall(t))) >= 3: s.append("caller_list")
        if SYNC.search(t): s.append("keep_in_sync")
        m = DECL.match(c["next_code"])
        name = words(m.group(1)) if m else []
        if len(name) >= 2 and len(words(t)) <= 16 and len(set(name) & set(words(t))) / len(set(name)) >= 0.75:
            s.append("restates_code")
        if t.startswith("@param") or t.startswith("@return"):
            s.append("doc_tag_only")
        dangling = [p for p in PATH_REF.findall(t) if not exists("path", p)] + \
                   [k for k in CONST_REF.findall(t) if not exists("const", k)]
        if dangling:
            s.append("dangling_ref"); c["dangling"] = dangling

    noise = {"doc_tag_only"}
    for c in cands:
        if c["signals"] == ["doc_tag_only"]:
            c["signals"] = ["doc_tag_only"]
    flagged = [c for c in cands if set(c["signals"]) - noise] if args.flagged_only else cands
    if args.compact:
        for c in flagged:
            d = f' dup:{",".join(c["duplicate_of"])}' if "duplicate_of" in c else ""
            print(f'{c["file"]}:{c["line"]} [{",".join(c["signals"])}]{d} {c["text"][:args.width]} || {c["next_code"][:50]}')
        print(f"# {len(flagged)} of {len(cands)} blocks shown", file=sys.stderr)
        return
    json.dump({"ref": args.ref, "since": args.since, "author": args.author,
               "candidates": flagged}, sys.stdout, indent=1)
    print()


main()
