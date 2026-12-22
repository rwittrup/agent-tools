// Personal ESLint config: only the personal comment rules, none of the repo's rules.
// Run from turbo/apps/dispatch so the TypeScript parser resolves from its node_modules:
//   node_modules/.bin/eslint -c <this file> --format json <files>
import path from "node:path";
import { createRequire } from "node:module";
import personal from "./plugin.mjs";

const require = createRequire(path.join(process.cwd(), "package.json"));
const tsParser = require("@typescript-eslint/parser");

export default [
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { personal },
    rules: {
      "personal/comment-word-limit": ["error", { max: 20 }],
      "personal/no-absence-assertions-in-tests": "error",
      "personal/no-deprecated-ui-core": "error",
      "personal/no-inline-style": "error",
      "personal/no-jira-key-in-comment": "error",
      "personal/no-pill-for-static-status": "error",
      "personal/no-sleep-in-tests": "error",
      "personal/no-source-reading-in-tests": "error",
      "personal/no-styling-assertions-in-tests": "error",
      "personal/no-todo-comment": "error",
      "personal/prefer-ui-core-elements": "error",
    },
  },
];
