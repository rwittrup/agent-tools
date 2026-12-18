import { personalRule } from "./helpers.mjs";

const RADIX_SCALES =
  "gray|slate|mauve|sage|olive|sand|tomato|red|ruby|crimson|pink|plum|purple|violet|iris|indigo|blue|cyan|teal|jade|green|grass|bronze|gold|brown|orange|amber|yellow|lime|mint|sky|black|white";
const RAW_PALETTE = new RegExp(`var\\(\\s*--(?:${RADIX_SCALES})-a?\\d{1,2}\\b`);
const HEX_COLOR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/;
const LITERAL_COLOR_FUNCTION = /\b(?:rgba?|hsla?)\(\s*\d/;
const FALLBACK_LITERAL = /var\(\s*--[\w-]+\s*,\s*(?:#|rgba?\(|hsla?\()/;

// Quoted strings and url() can hold "#123" or "#anchor", which are not colors.
const withoutStringsAndUrls = (value) => value.replace(/"[^"]*"|'[^']*'|url\([^)]*\)/g, "");

const WHY =
  "Raw colors bypass ui-core theming, so a brand or dark-mode change misses them.";
const INSTEAD =
  "Use a semantic token (var(--color-text-*), var(--color-background-*), var(--color-border-*)) or the ui-core prop (TextColor, Background, Border).";

// Theme files are where the raw palette and token values are defined.
const isThemeFile = (root) => /[\\/]theme[\\/]/.test(root.source?.input.file ?? "");

export default personalRule("no-raw-design-values", (root, report) => {
  if (isThemeFile(root)) return;
  root.walkDecls((decl) => {
    const value = withoutStringsAndUrls(decl.value);
    if (FALLBACK_LITERAL.test(value)) {
      report(
        decl,
        `A var() fallback with a literal color hides a token that may not exist, so the literal always applies. ${WHY} ${INSTEAD} If the token is undefined, define it or pick one that is.`,
      );
    } else if (RAW_PALETTE.test(value)) {
      report(decl, `${value.match(RAW_PALETTE)[0]}) is a raw palette step, not a semantic token. ${WHY} ${INSTEAD}`);
    } else if (HEX_COLOR.test(value) || LITERAL_COLOR_FUNCTION.test(value)) {
      report(decl, `${decl.prop} uses a literal color. ${WHY} ${INSTEAD}`);
    }
  });
});
