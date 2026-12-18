// Tests should prove how the UI behaves, not how it is written or styled.
// Grow this rule by adding a check to CHECKS; each carries the reason it fails.
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

const WHY_STYLE =
  "Tests assert behavior, not styling. A class or style value says how it is written, so it breaks on a harmless restyle and proves nothing a user sees.";

const STYLING_ATTRIBUTES = new Set(["class", "style", "width", "height"]);

const MATCHER_MESSAGES = {
  toHaveClass: `toHaveClass asserts a CSS class. ${WHY_STYLE} Assert what the user perceives: role, accessible name, text, or state (disabled, expanded, checked). If the class is the requirement, cover it in visual review, not a unit test.`,
  toHaveStyle: `toHaveStyle asserts a style value. ${WHY_STYLE} Assert role, name, text, or state instead.`,
};

const DOM_MEMBER_MESSAGES = {
  classList: `classList reads CSS classes. ${WHY_STYLE} Assert role, name, text, or state instead.`,
  className: `className reads CSS classes. ${WHY_STYLE} Assert role, name, text, or state instead.`,
};

const SELECTOR_METHODS = new Set(["querySelector", "querySelectorAll", "closest", "matches"]);
const FS_READERS = new Set(["readFileSync", "readFile", "readdirSync", "readdir"]);
const OWN_DIRECTORY = /\b(import\.meta\.dirname|import\.meta\.url|__dirname)\b/;

const WHY_SOURCE =
  "Tests assert behavior, not file contents. Reading source text checks what is written, so it passes for code that is broken and fails for code that is fine.";

const classSelector = (selector) => /\.-?[_a-zA-Z]/.test(selector.replace(/\[[^\]]*\]/g, ""));

const matcherName = (callee) => {
  if (callee.type !== "MemberExpression" || callee.computed) return null;
  return callee.property.name;
};

const CHECKS = {
  CallExpression(context, node) {
    const name = matcherName(node.callee);
    if (!name) return;

    if (Object.hasOwn(MATCHER_MESSAGES, name)) {
      context.report({ node: node.callee.property, message: MATCHER_MESSAGES[name] });
      return;
    }

    if (name === "toHaveAttribute") {
      const [attribute] = node.arguments;
      if (attribute?.type === "Literal" && STYLING_ATTRIBUTES.has(attribute.value)) {
        context.report({
          node: node.callee.property,
          message: `toHaveAttribute("${attribute.value}") asserts styling. ${WHY_STYLE} Assert role, name, text, or state instead.`,
        });
      }
      return;
    }

    if (SELECTOR_METHODS.has(name)) {
      const [selector] = node.arguments;
      if (selector?.type === "Literal" && typeof selector.value === "string" && classSelector(selector.value)) {
        context.report({
          node: selector,
          message: `${name}("${selector.value}") finds an element by CSS class. ${WHY_STYLE} Find elements the way a user does: getByRole, getByLabelText, getByText.`,
        });
      }
    }
  },

  MemberExpression(context, node) {
    if (node.computed || !Object.hasOwn(DOM_MEMBER_MESSAGES, node.property.name)) return;
    context.report({ node: node.property, message: DOM_MEMBER_MESSAGES[node.property.name] });
  },

  CallExpressionFs(context, node) {
    const callee = node.callee;
    const name = callee.type === "Identifier" ? callee.name : matcherName(callee);
    if (!FS_READERS.has(name)) return;
    const reachesOwnSource = node.arguments.some((arg) => OWN_DIRECTORY.test(context.sourceCode.getText(arg)));
    if (!reachesOwnSource) return;
    context.report({
      node,
      message: `${name} reads files next to the test. ${WHY_SOURCE} Render the component and assert what it does. To stop a deprecated API creeping back, use a lint rule.`,
    });
  },
};

export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    if (!TEST_FILE.test(context.filename)) return {};
    return {
      CallExpression(node) {
        CHECKS.CallExpression(context, node);
        CHECKS.CallExpressionFs(context, node);
      },
      MemberExpression(node) {
        CHECKS.MemberExpression(context, node);
      },
    };
  },
};
