import { personalRule } from "./helpers.mjs";

// Block names ui-core gives its components (pr-<name>, pr-<name>__part). Apps also use a pr- prefix of their own, such as
// pr-responder-call-overview, so only these are matched. Add a name here when ui-core adds a component.
const UI_CORE_BLOCKS = [
  "accordion",
  "badge",
  "banner",
  "breadcrumb",
  "button",
  "button-group",
  "button-icon-with-progress",
  "button-progress-overlay",
  "callout",
  "checkbox-card",
  "checkbox-card-group",
  "checkbox-description",
  "checkbox-visual",
  "circle",
  "collapsible",
  "combobox",
  "command",
  "container",
  "context-menu",
  "context-menu-checkbox-item",
  "context-menu-content",
  "context-menu-item",
  "context-menu-radio-item",
  "context-menu-submenu",
  "context-menu-switch-item",
  "counter",
  "data-list",
  "drop-target",
  "elevation",
  "empty-state",
  "file-upload-area",
  "file-upload-card",
  "icon",
  "icon-button",
  "icon-button-progress-overlay",
  "icon-button-wrapper",
  "icon-toggle",
  "image",
  "input",
  "label",
  "list-group",
  "list-item",
  "loading-indicator",
  "menu",
  "menu-checkbox-item",
  "menu-content",
  "menu-item",
  "menu-radio-item",
  "menu-segmented-item",
  "menu-submenu",
  "menu-switch-item",
  "message",
  "message-toolbar-portal",
  "modal",
  "navbar",
  "overflow",
  "pill",
  "popover-manager",
  "progress-bar",
  "progress-circular",
  "progress-circular-arc",
  "radio-card",
  "radio-group-item",
  "radio-item",
  "scrollable",
  "scrollable-error-indicator",
  "scrollable-loading-indicator",
  "secret",
  "segmented-control",
  "select",
  "separator",
  "sidebar",
  "sidebar-collapse",
  "sidebar-content",
  "sidebar-expand",
  "sidebar-expandable-item",
  "sidebar-footer",
  "sidebar-group",
  "sidebar-header",
  "sidebar-item",
  "sidebar-item-list",
  "sidebar-label",
  "sidebar-nested-group",
  "sidebar-section",
  "sidebar-separator",
  "slider",
  "slider-range",
  "snackbar",
  "snackbar-container",
  "split-button",
  "status-dot",
  "submit-btn",
  "switch",
  "switch-visual",
  "tab-menu",
  "tab-nav",
  "table",
  "tabs",
  "text-area",
  "themed-switch",
  "toggle-group",
  "toolbar",
  "tooltip",
  "tooltip-trigger",
  "typography",
  "virtualized-list",
  "voice-animation"
];
// ui-core's own class names: CoreText (.text, .text--*), Radix Themes (.rt-*, .radix-themes) and ui-core components.
const INTERNAL_CLASS = new RegExp(
  `\\.(?:text(?![\\w-])|text--[\\w-]+|rt-[\\w-]+|radix-themes(?![\\w-])|pr-(?:${UI_CORE_BLOCKS.join("|")})(?![a-z0-9-]))`,
);

const ancestry = (rule) => {
  const selectors = [];
  for (let node = rule; node && node.type === "rule"; node = node.parent) selectors.push(node.selector);
  return selectors;
};

const WHY =
  "A selector on a ui-core or Radix class couples this stylesheet to their markup, and an !important fights the component's own !important styles, so the override is hard to review and breaks when ui-core changes.";
const INSTEAD =
  "Use the component's props (CoreText type, ButtonSize, FlexBox gap), re-point a token on a wrapper (--text-body-base, --font-size-*), or ask ui-core for the variant.";

export default personalRule("no-ui-core-overrides", (root, report) => {
  root.walkRules((rule) => {
    const internal = ancestry(rule).find((selector) => INTERNAL_CLASS.test(selector));
    if (!internal) return;
    const decls = (rule.nodes ?? []).filter((n) => n.type === "decl");
    if (decls.length === 0) return;
    const important = decls.find((d) => d.important);
    const target = important ?? decls[0];
    const matched = internal.match(INTERNAL_CLASS)[0];
    report(
      target,
      `${important ? "!important on " : ""}${target.prop} styles ${matched}, a ui-core or Radix class. ${WHY} ${INSTEAD}`,
    );
  });
});
