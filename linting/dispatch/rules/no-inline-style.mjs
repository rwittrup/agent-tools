const isCustomProperty = (property) =>
  property.type === "Property" && property.key.type === "Literal" && String(property.key.value).startsWith("--");

// style={{ "--row-height": h }} passes a value to a stylesheet and is the supported way to do it.
const onlyCustomProperties = (expression) =>
  expression?.type === "ObjectExpression" && expression.properties.length > 0 && expression.properties.every(isCustomProperty);

export default {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(context.filename)) return {};
    return {
      JSXAttribute(node) {
        if (node.name.name !== "style" || node.value?.type !== "JSXExpressionContainer") return;
        if (onlyCustomProperties(node.value.expression)) return;
        context.report({
          node,
          message:
            "Do not use an inline style prop. Inline styles bypass ui-core tokens and theming, so a theme change misses them. Use ui-core props (FlexBox, Box, TextColor, Gap) or a class in the stylesheet. To pass a dynamic value, set a CSS custom property: style={{ \"--name\": value }}.",
        });
      },
    };
  },
};
