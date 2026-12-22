// Tests should prove how the UI behaves, not how it is styled.
// Add a styling matcher to MATCHER_MESSAGES, or a state hint to CLASS_STATE_HINTS; each carries the reason it fails.
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

const WHY_STYLE =
  "Tests assert behavior, not styling. A class or style value says how it is written, so it breaks on a harmless restyle (a CSS Modules or Tailwind migration) and proves nothing a user sees. It also gives false confidence: a class name can pass while the real state, such as the disabled attribute, is missing.";
const INSTEAD = "Assert what the user perceives: role, accessible name, text, or state. If styling is the requirement, cover it in visual review.";

const STYLING_ATTRIBUTES = new Set(["class", "style", "width", "height"]);
// Radix Themes renders its presentation props (color, scale) as data attributes. data-radius is left out: apps use it for their own values.
const RADIX_PRESENTATION_ATTRIBUTE = /^data-(accent-color|gray-color|scaling|panel-background|has-background|is-root-theme)$/;
const isStylingAttribute = (name) => STYLING_ATTRIBUTES.has(name) || RADIX_PRESENTATION_ATTRIBUTE.test(name);

// A class named for a state has a matcher that asserts the state itself. `negated` is for `.not.toHaveClass`.
const CLASS_STATE_HINTS = [
  {
    pattern: /disabled/i,
    fix: (negated) => (negated ? "expect(el).toBeEnabled()" : "expect(el).toBeDisabled()"),
  },
  {
    pattern: /hidden|invisible|sr-only|d-none/i,
    fix: (negated) => (negated ? "expect(el).toBeVisible()" : "expect(el).not.toBeVisible()"),
  },
  {
    pattern: /active|selected|current/i,
    fix: (negated) => `expect(el).toHaveAttribute("aria-selected", "${negated ? "false" : "true"}") (aria-current or aria-pressed for a link or toggle)`,
  },
  {
    pattern: /error|invalid/i,
    fix: (negated) => (negated ? "expect(el).toBeValid()" : "expect(el).toBeInvalid()"),
  },
];

const MATCHER_MESSAGES = {
  toHaveStyle: `toHaveStyle asserts a style value. ${WHY_STYLE} ${INSTEAD}`,
};

const DOM_MEMBER_MESSAGES = {
  classList: `classList reads CSS classes. ${WHY_STYLE} ${INSTEAD}`,
  className: `className reads CSS classes. ${WHY_STYLE} ${INSTEAD}`,
};

const matcherName = (callee) => {
  if (callee.type !== "MemberExpression" || callee.computed) return null;
  return callee.property.name;
};

const isNegated = (callee) =>
  callee.object.type === "MemberExpression" && !callee.object.computed && callee.object.property.name === "not";

const classLiterals = (args) =>
  args.filter((arg) => arg.type === "Literal" && typeof arg.value === "string").map((arg) => arg.value);

const toHaveClassMessage = (node) => {
  const classes = classLiterals(node.arguments).join(" ");
  const hint = CLASS_STATE_HINTS.find(({ pattern }) => pattern.test(classes));
  const base = `toHaveClass asserts a CSS class. ${WHY_STYLE}`;
  if (!hint) return `${base} ${INSTEAD}`;
  return `${base} This class names a state, so assert the state: ${hint.fix(isNegated(node.callee))}.`;
};

export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    if (!TEST_FILE.test(context.filename)) return {};
    return {
      CallExpression(node) {
        const name = matcherName(node.callee);
        if (!name) return;

        if (name === "toHaveClass") {
          context.report({ node: node.callee.property, message: toHaveClassMessage(node) });
          return;
        }
        if (Object.hasOwn(MATCHER_MESSAGES, name)) {
          context.report({ node: node.callee.property, message: MATCHER_MESSAGES[name] });
          return;
        }
        if (name === "toHaveAttribute") {
          const [attribute] = node.arguments;
          if (attribute?.type === "Literal" && isStylingAttribute(attribute.value)) {
            context.report({
              node: node.callee.property,
              message: `toHaveAttribute("${attribute.value}") asserts styling. ${WHY_STYLE} ${INSTEAD}`,
            });
          }
        }
      },
      MemberExpression(node) {
        if (node.computed || !Object.hasOwn(DOM_MEMBER_MESSAGES, node.property.name)) return;
        context.report({ node: node.property, message: DOM_MEMBER_MESSAGES[node.property.name] });
      },
    };
  },
};
