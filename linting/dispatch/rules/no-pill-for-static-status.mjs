import { uiCoreImports } from "./ui-core-imports.mjs";

const INTERACTIVE_PROPS = new Set(["onClick", "href", "dismissible", "onDismiss"]);

export default {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(context.filename)) return {};
    const imports = uiCoreImports();
    return {
      ImportDeclaration: imports.collect,
      JSXOpeningElement(node) {
        if (imports.importedName(node.name) !== "Pill") return;
        const hasSpread = node.attributes.some((a) => a.type === "JSXSpreadAttribute");
        const interactive = node.attributes.some((a) => a.type === "JSXAttribute" && INTERACTIVE_PROPS.has(a.name.name));
        if (hasSpread || interactive) return;
        context.report({
          node,
          message:
            "Pill is for interactive or dismissible labels. This one has no onClick, href or onDismiss, so it only displays status. Use Badge for a non-interactive status indicator, so users are not led to expect it can be clicked.",
        });
      },
    };
  },
};
