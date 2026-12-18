import { personalRule } from "./helpers.mjs";

export default personalRule("no-hand-rolled-text-wrapping", (root, report) => {
  root.walkDecls(/^(white-space|overflow-wrap|word-break|word-wrap)$/, (decl) => {
    if (decl.prop === "white-space" && decl.value.trim() !== "pre-wrap") return;
    report(
      decl,
      `${decl.prop}: ${decl.value} re-implements text wrapping in a stylesheet, and the same rule gets copied from view to view. Use the ui-core WhiteSpace prop (WhiteSpace.PreWrap) on Box or FlexBox, or share one component for this kind of text, so wrapping is decided in one place.`,
    );
  });
});
