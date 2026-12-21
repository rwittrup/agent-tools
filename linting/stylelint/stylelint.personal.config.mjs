// Personal stylelint config: only the personal rules, none of the repo's.
//   node_modules/.bin/stylelint --config <this file> --formatter json <files>
import plugins from "./plugin.mjs";

export default {
  plugins,
  customSyntax: "postcss-scss",
  rules: {
    "personal/no-hand-rolled-card": true,
    "personal/no-hand-rolled-interaction": true,
    "personal/no-hand-rolled-text-wrapping": true,
    "personal/no-raw-design-values": true,
    "personal/no-raw-type-and-spacing": true,
    "personal/no-ui-core-overrides": true,
  },
};
