import { uiCoreImports } from "./ui-core-imports.mjs";

// Mirrors the @deprecated members of TextType in packages/ui-core/src/components/text/models.ts.
const TEXT_TYPE_REPLACEMENTS = {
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

// Boolean `small` is a deprecated alias for `size` on these components.
const SMALL_PROP_REPLACEMENTS = {
  Button: "size={ButtonSize.Small}",
  IconButton: "size={IconButtonSize.Small}",
};

export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    const imports = uiCoreImports();
    return {
      ImportDeclaration: imports.collect,
      MemberExpression(node) {
        if (node.object.type !== "Identifier" || node.object.name !== "TextType") return;
        const name = node.computed ? node.property.value : node.property.name;
        if (!Object.hasOwn(TEXT_TYPE_REPLACEMENTS, name)) return;
        context.report({
          node,
          message: `TextType.${name} is deprecated. Use TextType.${TEXT_TYPE_REPLACEMENTS[name]}.`,
        });
      },
      JSXOpeningElement(node) {
        const component = imports.importedName(node.name);
        if (!Object.hasOwn(SMALL_PROP_REPLACEMENTS, component)) return;
        const small = node.attributes.find((a) => a.type === "JSXAttribute" && a.name.name === "small");
        if (!small) return;
        context.report({
          node: small,
          message: `The small prop on ${component} is deprecated. Use ${SMALL_PROP_REPLACEMENTS[component]}.`,
        });
      },
    };
  },
};
