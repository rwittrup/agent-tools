import { personalRule } from "./helpers.mjs";

const TYPE_PROPS = /^font-size$/;
const SPACING_PROPS = /^(gap|row-gap|column-gap|margin(-(top|right|bottom|left|inline|block)(-(start|end))?)?|padding(-(top|right|bottom|left|inline|block)(-(start|end))?)?)$/;
const LITERAL_LENGTH = /(?<![\w.-])-?(?:\d+\.?\d*|\.\d+)(?:px|rem|em)\b/g;

// Quoted strings and url() are not lengths. A var() without a fallback holds no literal.
const withoutNoise = (value) =>
  value.replace(/"[^"]*"|'[^']*'|url\([^)]*\)/g, "").replace(/var\(\s*--[\w-]+\s*\)/g, "");

const isHairline = (literal) => /^-?1px$/.test(literal);

const INSTEAD = {
  type: "Use CoreText with a type (TextType.BodyBase, Subheading) or a ui-core size token (var(--font-size-*), var(--text-*)), so the size follows the brand scale.",
  spacing:
    "Use a spacing token (var(--spacing-*)) or the ui-core gap, padding and margin props on FlexBox or Box, so spacing follows the shared scale.",
};

const isThemeFile = (root) => /[\\/]theme[\\/]/.test(root.source?.input.file ?? "");

export default personalRule("no-raw-type-and-spacing", (root, report) => {
  if (isThemeFile(root)) return;
  root.walkDecls((decl) => {
    const kind = TYPE_PROPS.test(decl.prop) ? "type" : SPACING_PROPS.test(decl.prop) ? "spacing" : null;
    if (!kind) return;
    const literal = (withoutNoise(decl.value).match(LITERAL_LENGTH) ?? []).find((l) => !isHairline(l));
    if (!literal) return;
    report(
      decl,
      `${decl.prop} uses the literal ${literal}. A hand-picked ${kind === "type" ? "font size" : "length"} drifts from the design scale and does not follow density or brand changes. ${INSTEAD[kind]}`,
    );
  });
});
