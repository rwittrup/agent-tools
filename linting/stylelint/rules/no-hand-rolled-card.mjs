import { personalRule } from "./helpers.mjs";

const BORDER = /^border(-width|-style|-color)?$/;
const BACKGROUND = /^background(-color)?$/;
const PADDING = /^padding(-(top|right|bottom|left|inline|block)(-(start|end))?)?$/;
const isThemeFile = (root) => /[\\/]theme[\\/]/.test(root.source?.input.file ?? "");

export default personalRule("no-hand-rolled-card", (root, report) => {
  if (isThemeFile(root)) return;
  root.walkRules((rule) => {
    const decls = (rule.nodes ?? []).filter((n) => n.type === "decl");
    const radius = decls.find((d) => d.prop === "border-radius");
    if (!radius) return;
    const has = (pattern) => decls.some((d) => pattern.test(d.prop));
    // Padding tells a card, which insets content, from a dot, a divider or a pill.
    if (!has(BORDER) || !has(BACKGROUND) || !has(PADDING)) return;
    report(
      radius,
      "A border, border-radius, background and padding together rebuild a card by hand, and each copy drifts in padding, radius and theme colors. Use ui-core FlexBox or Box with the border, borderRadius and background props, or share one card component.",
    );
  });
});
