import stylelint from "stylelint";

// Wraps a stylelint rule so each personal rule only supplies its name and a (root, report) visitor.
export const personalRule = (name, visit) => {
  const ruleName = `personal/${name}`;
  const rule = (primary) => (root, result) => {
    if (!primary) return;
    visit(root, (node, message) => stylelint.utils.report({ ruleName, result, node, message }));
  };
  rule.ruleName = ruleName;
  rule.messages = {};
  rule.meta = { fixable: false };
  return stylelint.createPlugin(ruleName, rule);
};
