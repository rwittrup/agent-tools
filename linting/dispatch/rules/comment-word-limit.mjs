import { blocks, DIRECTIVE, textLines } from "./comments.mjs";

export default {
  meta: { type: "suggestion", schema: [{ type: "object", properties: { max: { type: "integer" } }, additionalProperties: false }] },
  create(context) {
    const max = context.options[0]?.max ?? 20;
    return {
      "Program:exit"() {
        const comments = context.sourceCode.getAllComments().filter((c) => !DIRECTIVE.test(c.value));
        for (const block of blocks(comments)) {
          const count = block
            .flatMap(textLines)
            .filter((l) => l && !l.startsWith("@"))
            .reduce((n, l) => n + l.split(/\s+/).length, 0);
          if (count <= max) continue;
          context.report({
            loc: { start: block[0].loc.start, end: block.at(-1).loc.end },
            message: `Comment is ${count} words (max ${max}). Shorten it, or rename code so it needs no comment.`,
          });
        }
      },
    };
  },
};
