const ELEMENTS = {
  button:
    "Raw <button> needs hand-written reset and focus styles, and those drift from ui-core. Use Button for an action, or Interactable to make custom content clickable. Both bring the standard focus, hover and keyboard behavior.",
  heading: (tag) =>
    `Raw <${tag}> needs custom typography CSS that drifts from ui-core. Use CoreText with headingLevel={HeadingLevel.${tag.toUpperCase()}} and a TextType, which keeps the heading semantics and follows theme changes.`,
};

export default {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(context.filename)) return {};
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier") return;
        const tag = node.name.name;
        if (tag === "button") context.report({ node, message: ELEMENTS.button });
        else if (/^h[1-6]$/.test(tag)) context.report({ node, message: ELEMENTS.heading(tag) });
      },
    };
  },
};
