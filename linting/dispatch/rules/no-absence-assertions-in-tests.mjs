// An absence assertion is fine as one step of a change (empty list, add item, list has one).
// It is not fine as the whole point of a test, which is how a "don't use the old thing" test gets written.
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

const WHY_ABSENCE =
  "A test whose point is that something is absent cannot tell a correct absence from a bug (wrong selector, broken render), and it describes what the code no longer does instead of what it should do. It is usually written to pin down a refactor.";
const INSTEAD =
  "Assert the behavior the user gets (what is shown, its role, text or state). Keep an absence check only as a step before a change the test then makes, such as an interaction, rerender or waitFor.";

const TEST_FUNCTIONS = new Set(["it", "test"]);
const CHANGE_STEP =
  /\b(user|userEvent|fireEvent|rerender|unmount|act|waitFor\w*|findBy\w+|findAllBy\w+)\b\s*[.(]/;

const isNegated = (callee) =>
  callee.object.type === "MemberExpression" && !callee.object.computed && callee.object.property.name === "not";

const isTestCall = (node) => {
  let callee = node.callee;
  if (callee.type === "MemberExpression" && !callee.computed) callee = callee.object;
  return callee.type === "Identifier" && TEST_FUNCTIONS.has(callee.name);
};

const enclosingTestBody = (node) => {
  for (let current = node.parent; current; current = current.parent) {
    if (current.type !== "CallExpression" || !isTestCall(current)) continue;
    return current.arguments.find((arg) => /Function/.test(arg.type)) ?? null;
  }
  return null;
};

export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    if (!TEST_FILE.test(context.filename)) return {};
    return {
      CallExpression(node) {
        const callee = node.callee;
        if (callee.type !== "MemberExpression" || callee.computed) return;
        if (callee.property.name !== "toBeInTheDocument" || !isNegated(callee)) return;

        const body = enclosingTestBody(node);
        if (body && CHANGE_STEP.test(context.sourceCode.getText(body))) return;

        context.report({
          node: callee.property,
          message: `.not.toBeInTheDocument() in a test with no change step. ${WHY_ABSENCE} ${INSTEAD}`,
        });
      },
    };
  },
};
