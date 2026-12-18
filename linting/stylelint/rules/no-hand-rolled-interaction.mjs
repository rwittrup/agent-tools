import { personalRule } from "./helpers.mjs";

const FOCUS_RING_PROPS = /^(outline|outline-offset|outline-color|box-shadow)$/;

export default personalRule("no-hand-rolled-interaction", (root, report) => {
  root.walkDecls("all", (decl) => {
    if (decl.value.trim() !== "unset") return;
    report(
      decl,
      "all: unset strips a native element back to nothing so the component can rebuild button behavior by hand. Render Interactable (or Button) instead, which brings the reset, focus ring, hover and keyboard handling from ui-core.",
    );
  });

  root.walkRules((rule) => {
    if (!rule.selector.includes(":focus-visible")) return;
    const focusRing = rule.nodes?.find((n) => n.type === "decl" && FOCUS_RING_PROPS.test(n.prop));
    if (!focusRing) return;
    report(
      focusRing,
      `A custom :focus-visible ${focusRing.prop} gives this element its own focus ring, which drifts from the rest of the app and from theme changes. Use Interactable or Button so the focus ring is the ui-core one.`,
    );
  });
});
