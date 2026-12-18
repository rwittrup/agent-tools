// Mirrors the @deprecated members of TextType in packages/ui-core/src/components/text/models.ts.
const REPLACEMENTS = {
  H1: "Display",
  H2: "Heading",
  H3: "Subheading",
  H4: "Title",
  Large: "BodyLarge",
  Regular: "BodyBase",
  Small: "BodySmall",
  Tagline: "Overline",
  Mono: "MonoMedium",
};

export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    return {
      MemberExpression(node) {
        if (node.object.type !== "Identifier" || node.object.name !== "TextType") return;
        const name = node.computed ? node.property.value : node.property.name;
        if (!Object.hasOwn(REPLACEMENTS, name)) return;
        context.report({
          node,
          message: `TextType.${name} is deprecated. Use TextType.${REPLACEMENTS[name]}.`,
        });
      },
    };
  },
};
