// Shared helpers for the personal comment rules.
import fs from "node:fs";

const KEYS_FILE = new URL("../../jira-project-keys.txt", import.meta.url);

export function jiraKeyPattern() {
  const keys = fs
    .readFileSync(KEYS_FILE, "utf8")
    .split("\n")
    .map((l) => l.replace(/#.*/, "").trim())
    .filter(Boolean);
  return new RegExp(`\\b(?:${keys.join("|")})-\\d+\\b`);
}

// Directive comments that are tooling instructions, not prose.
export const DIRECTIVE =
  /^\s*(?:eslint-|@ts-|biome-ignore|prettier-ignore|istanbul |c8 |#region|#endregion|\/\s*<reference|@vitest-environment|@jest-environment|webpackChunkName)/;

// Text lines of a comment, without comment markers (// , /* */, leading * of JSDoc).
export function textLines(comment) {
  return comment.value.split("\n").map((l) => l.replace(/^\s*\*+\s?/, "").trim());
}

// Groups consecutive `//` comments into one block; each `/* */` comment is its own block.
export function blocks(comments) {
  const out = [];
  for (const c of comments) {
    const prev = out.at(-1)?.at(-1);
    if (c.type === "Line" && prev?.type === "Line" && c.loc.start.line === prev.loc.end.line + 1) {
      out.at(-1).push(c);
    } else {
      out.push([c]);
    }
  }
  return out;
}

// Reports one problem per matching line, located on the line that matched.
export function reportMatchingLines(context, regexp, messageFor) {
  for (const comment of context.sourceCode.getAllComments()) {
    const lines = comment.value.split("\n");
    lines.forEach((text, i) => {
      const m = regexp.exec(text);
      if (!m) return;
      const line = comment.loc.start.line + i;
      context.report({
        loc: { start: { line, column: 0 }, end: { line, column: text.length } },
        message: messageFor(m[0]),
      });
    });
  }
}
