// A test must exercise the code, not read its source text.
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

const FS_READERS = new Set(["readFileSync", "readFile", "readdirSync", "readdir"]);
const OWN_DIRECTORY = /\b(import\.meta\.dirname|import\.meta\.url|__dirname)\b/;

const WHY_SOURCE =
  "Tests assert behavior, not file contents. Reading source text checks what is written, so it passes for code that is broken and fails for code that is fine.";

const calleeName = (callee) => {
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" && !callee.computed) return callee.property.name;
  return null;
};

export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    if (!TEST_FILE.test(context.filename)) return {};
    return {
      CallExpression(node) {
        const name = calleeName(node.callee);
        if (!FS_READERS.has(name)) return;
        const reachesOwnSource = node.arguments.some((arg) => OWN_DIRECTORY.test(context.sourceCode.getText(arg)));
        if (!reachesOwnSource) return;
        context.report({
          node,
          message: `${name} reads files next to the test. ${WHY_SOURCE} Render the component and assert what it does. To stop a deprecated API creeping back, use a lint rule.`,
        });
      },
    };
  },
};
