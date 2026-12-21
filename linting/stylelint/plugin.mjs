import noHandRolledCard from "./rules/no-hand-rolled-card.mjs";
import noHandRolledInteraction from "./rules/no-hand-rolled-interaction.mjs";
import noHandRolledTextWrapping from "./rules/no-hand-rolled-text-wrapping.mjs";
import noRawDesignValues from "./rules/no-raw-design-values.mjs";
import noRawTypeAndSpacing from "./rules/no-raw-type-and-spacing.mjs";
import noUiCoreOverrides from "./rules/no-ui-core-overrides.mjs";

export default [
  noHandRolledCard,
  noHandRolledInteraction,
  noHandRolledTextWrapping,
  noRawDesignValues,
  noRawTypeAndSpacing,
  noUiCoreOverrides,
];
