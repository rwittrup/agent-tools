# Linting rules and hooks

Personal rules for the prepared911 monorepo. They run as Claude Code hooks while an agent edits files, and can also be run by hand. They are not part of prepared911's tracked config, pre-commit or CI.

See the [top-level README](../README.md#linting) for how `settings.local.json` is linked into prepared911 and how to add a rule.

| Rule | Ruby (`apps/ruby/api`) | Dispatch (`turbo/apps/dispatch/src`) |
|---|---|---|
| [Comment word limit](#comment-word-limit) | `Personal/CommentWordLimit` | `personal/comment-word-limit` |
| [No Jira keys in comments](#no-jira-keys-in-comments) | `Personal/NoJiraKeyInComment` | `personal/no-jira-key-in-comment` |
| [No TODO comments](#no-todo-comments) | `Personal/NoTodoComment` | `personal/no-todo-comment` |
| [No deprecated ui-core APIs](#no-deprecated-ui-core-apis) | not applicable | `personal/no-deprecated-ui-core` |
| [No inline style](#no-inline-style) | not applicable | `personal/no-inline-style` |
| [No Pill for static status](#no-pill-for-static-status) | not applicable | `personal/no-pill-for-static-status` |
| [Prefer ui-core elements](#prefer-ui-core-elements) | not applicable | `personal/prefer-ui-core-elements` |
| [No styling assertions in tests](#no-styling-assertions-in-tests) | not applicable | `personal/no-styling-assertions-in-tests` |
| [No source reading in tests](#no-source-reading-in-tests) | not applicable | `personal/no-source-reading-in-tests` |
| [No absence assertions in tests](#no-absence-assertions-in-tests) | not applicable | `personal/no-absence-assertions-in-tests` |
| [No sleep in tests](#no-sleep-in-tests) | not applicable | `personal/no-sleep-in-tests` |
| [No hand-rolled card](#no-hand-rolled-card-scss) | not applicable | stylelint `personal/no-hand-rolled-card` |
| [No hand-rolled interaction](#no-hand-rolled-interaction-scss) | not applicable | stylelint `personal/no-hand-rolled-interaction` |
| [No hand-rolled text wrapping](#no-hand-rolled-text-wrapping-scss) | not applicable | stylelint `personal/no-hand-rolled-text-wrapping` |
| [No raw design values](#no-raw-design-values-scss) | not applicable | stylelint `personal/no-raw-design-values` |
| [No raw type and spacing](#no-raw-type-and-spacing-scss) | not applicable | stylelint `personal/no-raw-type-and-spacing` |
| [No ui-core overrides](#no-ui-core-overrides-scss) | not applicable | stylelint `personal/no-ui-core-overrides` |
| [Comments describe why, not what](#comments-describe-why-not-what-guidance-only) | guidance only | guidance only |

# How the hooks work

Three `PostToolUse` hooks on `Edit|Write` are registered in `settings.local.json`:

| Hook | Runs on | Linter |
|---|---|---|
| `hooks/ruby-comments.sh` | `.rb` under `apps/ruby/api/` | RuboCop with `ruby/rubocop.personal.yml` |
| `hooks/dispatch-comments.sh` | `.ts` / `.tsx` under `turbo/apps/dispatch/src/` | ESLint with `dispatch/eslint.personal.config.mjs` |
| `hooks/dispatch-scss.sh` | `.scss` under `turbo/apps/dispatch/src/` | stylelint with `stylelint/stylelint.personal.config.mjs` |

Each hook lints the edited file, then pipes the JSON result through `hooks/lib/changed_lines.py`, which keeps only:

1. **Personal rules.** `Personal/*` cops and `personal/*` ESLint rules. Anything else (repo rules, unused-directive warnings) is dropped.
2. **Lines changed vs `HEAD`.** The changed lines come from `git diff -U0 HEAD`. A file git does not track yet counts as entirely changed. An offense is kept if its line range overlaps a changed line, so editing one line of a long comment block reports that whole block. Old violations elsewhere in the file stay quiet.

On any kept offense the hook exits 2 and prints them, which goes back to the agent in the same turn. Manual runs of the cop or rule are not filtered and report everything.

Notes:

- Set `PERSONAL_LINT=0` to turn both hooks off.
- The Ruby hook uses standalone `rubocop` under Ruby 3.4.12, since the API's pinned 3.4.13 has no bundle installed here. Override with `PERSONAL_LINT_RUBY`.
- The Dispatch config contains only the personal rules, not the repo's. It runs `node_modules/.bin/eslint` from `turbo/apps/dispatch` and loads the TypeScript parser from there, so the repo's rules and `eslint-suppressions.json` have no effect on it.
- The baseline is `HEAD`, so lines changed earlier in the same uncommitted work still count as changed. After a commit they stop being flagged.
- Run by hand:

  ```shell
  # Ruby, from apps/ruby/api
  RBENV_VERSION=3.4.12 rubocop -c ~/workspace/agent-tools/linting/ruby/rubocop.personal.yml \
    --only Personal/CommentWordLimit,Personal/NoJiraKeyInComment,Personal/NoTodoComment <files>

  # Dispatch, from turbo/apps/dispatch
  node_modules/.bin/eslint -c ~/workspace/agent-tools/linting/dispatch/eslint.personal.config.mjs <files>
  ```

# Code

## No deprecated ui-core APIs

Dispatch code must not use deprecated ui-core APIs. Use the replacement named in the message. This is the lint rule to use instead of a unit test that greps source files for deprecated names.

| Flagged | Use |
|---|---|
| `TextType.H1`–`H4`, `Large`, `Regular`, `Small`, `Tagline`, `Mono` | The replacement named in the message, e.g. `TextType.H1` → `TextType.Display` |
| `<Button small>` | `size={ButtonSize.Small}` |
| `<IconButton small>` | `size={IconButtonSize.Small}` |

The `TextType` list is in `dispatch/rules/no-deprecated-ui-core.mjs`, copied from the `@deprecated` tags in `packages/ui-core/src/components/text/models.ts`. Add to it, or to `SMALL_PROP_REPLACEMENTS`, when ui-core deprecates something else. `TextType.X` and `TextType["X"]` are caught, not destructured or aliased uses. Components are matched by their `@prepared/ui-core` import, so a local `Button` is ignored and `import { Button as B }` is caught.

## No inline style

A JSX `style` prop is flagged, because inline styles bypass ui-core tokens and theming. Use ui-core props (`FlexBox`, `Box`, `TextColor`, `Gap`) or a stylesheet class. Not flagged: a `style` object made only of CSS custom properties, `style={{ "--row-height": h }}`, which is the supported way to pass a dynamic value to a stylesheet. Test files are skipped.

## No Pill for static status

A ui-core `Pill` with no `onClick`, `href`, `dismissible` or `onDismiss` (and no spread props) is flagged. Pill is for interactive or dismissible labels. Use `Badge` for a non-interactive status indicator. Test files are skipped.

## Prefer ui-core elements

A raw `<button>` or `<h1>`–`<h6>` in JSX is flagged. Use `Button` or `Interactable` for clickable things, and `CoreText` with `headingLevel` for headings, so focus, hover and typography come from ui-core. Test files are skipped.

## No styling assertions in tests

Dispatch tests (`*.test.*`, `*.spec.*`) must assert how the UI behaves, not how it is styled. Class names couple a test to the styling implementation, so a refactor such as a CSS Modules or Tailwind migration breaks tests while the app still works. They also give false confidence: `toHaveClass("btn-disabled")` passes when the `disabled` attribute is missing and the button is still clickable.

Flagged: `toHaveClass`, `toHaveStyle`, `.classList`, `.className`, and `toHaveAttribute` on `class`, `style`, `width`, `height` or a Radix presentation attribute (`data-accent-color`, `data-gray-color`, `data-scaling`, `data-panel-background`, `data-has-background`, `data-is-root-theme`). If styling is the requirement, cover it in visual review.

When the class argument names a state, the message gives the matching assertion:

| Fragile | Resilient |
|---|---|
| `toHaveClass("is-disabled")` | `toBeDisabled()` |
| `not.toHaveClass("hidden")` | `toBeVisible()` |
| `toHaveClass("active")` | `toHaveAttribute("aria-selected", "true")` |
| `toHaveClass("input-error")` | `toBeInvalid()` |

Any other class gets the general message: assert role, accessible name, text or state. Add a state to `CLASS_STATE_HINTS` in `dispatch/rules/no-styling-assertions-in-tests.mjs`, or a matcher to `MATCHER_MESSAGES`.

Finding an element by class selector (`querySelector(".submit-btn")`) is not flagged, because it is sometimes the only practical way to reach one. Prefer `getByRole` where it works.

## No source reading in tests

A test must not read the source text of the code it covers. `readFileSync`, `readFile` and `readdir*` pointed at `import.meta.dirname`, `import.meta.url` or `__dirname` are flagged, because reading source checks what is written, so it passes for broken code and fails for fine code. Render the component and assert what it does. Use a lint rule such as [No deprecated ui-core APIs](#no-deprecated-ui-core-apis) to stop an API creeping back. Reading a fixture by a path that does not start from the test's own directory is not flagged.

## No absence assertions in tests

A Dispatch test must not exist only to prove something is absent. It passes whether the absence is correct or the selector is wrong or the render broke, and it says what the code no longer does, not what it should do. Agents write these when told to refactor or to stop using something ("don't use the old component"). Nobody would write that test first, and it states no requirement.

Flagged: `.not.toBeInTheDocument()` inside a test that has no change step. Not flagged: an absence check that is one step of a change, where the same test also uses `user`/`userEvent`/`fireEvent`, `rerender`, `unmount`, `act`, `waitFor*` or `findBy*` (for example, list starts empty, add an item, list has one). `toBeNull()` and `toHaveLength(0)` are not flagged, since an empty starting state is a legitimate check. Test files only.

## No sleep in tests

A Dispatch test must not wait a fixed amount of real time. It is slow when the guess is long and flaky when it is short, and when the sleep is followed by an absence assertion it cannot tell a correct absence from a bug.

Flagged in `*.test.*` / `*.spec.*`: `new Promise((r) => setTimeout(r, n))`, and `sleep(n)`, `delay(n)`, `wait(n)`, `pause(n)`, `waitForTimeout(n)` with a numeric literal. Not flagged: `setTimeout` outside a Promise executor, `vi.advanceTimersByTime`.

Instead: wait on a condition (`findBy*`, `waitFor`), or when the delay is the behavior (such as a tooltip's `delayDuration`), use `vi.useFakeTimers({ shouldAdvanceTime: true })`, `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })` and `act(() => vi.advanceTimersByTime(ms))`. Existing code has about 156 sleeps in 99 files; the hooks only report changed lines, so run the rule by hand to audit the rest.

# SCSS

SCSS rules run through stylelint (with `postcss-scss`), which prepared911 does not have, so it is installed here. Run `npm install` once in `linting/stylelint/`. Until then `hooks/dispatch-scss.sh` skips quietly. The config has only the personal rules. `no-raw-design-values` skips files under a `theme/` directory, where token values are defined.

Run by hand, from `turbo/apps/dispatch`:

```shell
~/workspace/agent-tools/linting/stylelint/node_modules/.bin/stylelint \
  --config ~/workspace/agent-tools/linting/stylelint/stylelint.personal.config.mjs 'src/**/*.scss'
```

Each rule's message says why, so the agent learns the intent. Add a rule under `stylelint/rules/` with `personalRule(name, visit)` and register it in `stylelint/plugin.mjs` and the config.

## No hand-rolled interaction (SCSS)

`personal/no-hand-rolled-interaction` flags `all: unset`, and a `:focus-visible` rule that sets `outline*` or `box-shadow`. Both rebuild button behavior by hand and drift from the rest of the app. Use `Interactable` or `Button`, which bring the reset, focus ring, hover and keyboard handling.

## No hand-rolled text wrapping (SCSS)

`personal/no-hand-rolled-text-wrapping` flags `white-space: pre-wrap`, `overflow-wrap`, `word-break` and `word-wrap`. The same wrapping rule gets copied from view to view. Use the ui-core `WhiteSpace` prop (`WhiteSpace.PreWrap`) on `Box` or `FlexBox`, or share one component. `text-overflow: ellipsis` is not flagged yet.

## No raw design values (SCSS)

`personal/no-raw-design-values` flags, in declarations:

| Flagged | Why |
|---|---|
| `var(--slate-a2)` and other raw palette steps (`--gray-N`, `--red-N`, and the other Radix scales) | A raw step is not a semantic token, so theme changes miss it |
| `var(--token, #hex)` or an `rgb()` fallback | The literal hides a token that may not exist, so it always applies |
| `#hex`, `rgb()`, `rgba()`, `hsl()`, `hsla()` literals | Bypass ui-core theming |

Use a semantic token (`var(--color-text-*)`, `var(--color-background-*)`, `var(--color-border-*)`) or the ui-core prop (`TextColor`, `Background`, `Border`). Quoted strings and `url()` are ignored, and `rgba(var(--x), 0.5)` is not flagged.

## No hand-rolled card (SCSS)

`personal/no-hand-rolled-card` flags a rule that sets a border, `border-radius`, a background and padding together. Each copy of a hand-built card drifts in padding, radius and theme colors. Use `FlexBox` or `Box` with the `border`, `borderRadius` and `background` props, or share one card component. Padding is required so a dot, divider or pill with a border, radius and fill is not flagged. Files under `theme/` are skipped.

## No raw type and spacing (SCSS)

`personal/no-raw-type-and-spacing` flags a literal `px`, `rem` or `em` length in `font-size`, `gap`, `margin*` and `padding*`. Use `CoreText` with a type, or `var(--font-size-*)` and `var(--text-*)`, for type, and `var(--spacing-*)` or the `FlexBox` and `Box` gap, padding and margin props for spacing. A lone `1px`, `0`, `var(--token)` and unitless multipliers (`calc(var(--font-size-2) * 1.5)`) are not flagged. A `var()` fallback that holds a literal is. Files under `theme/` are skipped. `width`, `height` and `line-height` are not covered yet.

## No ui-core overrides (SCSS)

`personal/no-ui-core-overrides` flags a rule whose selector, or a parent selector, targets a ui-core or Radix class: `.text`, `.text--*`, `.rt-*`, `.radix-themes`, or a ui-core component block such as `.pr-tabs` or `.pr-tooltip-trigger`. An override couples the stylesheet to markup it does not own, and an `!important` fights ui-core's own `!important` styles. The report lands on the `!important` declaration when there is one, otherwise on the first declaration. Use the component's props, re-point a token on a wrapper (`--text-body-base`, `--font-size-*`), or ask ui-core for the variant.

The ui-core component names are a list in `stylelint/rules/no-ui-core-overrides.mjs`, because apps also use a `pr-` prefix (`pr-responder-call-overview` is not ui-core). Add a name when ui-core adds a component.

# Comments

Goal: keep comments short, and make names do the documenting. A long comment is usually narrating the code, and a better method or variable name would make it unnecessary.

## Comment word limit

A block of consecutive comment lines may not exceed **20 words**. The limit is `Max` in `ruby/rubocop.personal.yml` and `max` in `dispatch/eslint.personal.config.mjs`.

Message: `Comment is N words (max 20). Shorten it, or rename code so it needs no comment.`

| Counted | Not counted |
|---|---|
| Ruby: each block of consecutive `#` lines | Ruby directives: `frozen_string_literal:`, `encoding:`, `rubocop:`, `:nodoc:`, `:doc:`, `typed:`, `# == Schema`, shebangs |
| Dispatch: each block of consecutive `//` lines, and each `/* */` or JSDoc comment on its own | Dispatch directives: `eslint-*`, `@ts-*`, `biome-ignore`, `prettier-ignore`, `istanbul`, `c8`, `#region`, `/// <reference>` |
| Words in prose lines | YARD / JSDoc tag lines that start with `@` (`@param`, `@return`, ...) |

## No Jira keys in comments

A comment must not reference a Jira ticket such as `RSP-123` or `INT-45`. The ticket belongs in the commit or PR title, and the comment should say why the code is the way it is. This applies everywhere, including specs and tests (no "Known bug RSP-123" comments).

Message: ``Do not reference Jira ticket `RSP-123` in a comment. Put it in the commit or PR title and keep the comment about why.``

Which keys: `jira-project-keys.txt`, one per line, read by both the cop and the ESLint rule. It currently lists `RSP` and `INT`. Add a project key there to extend the rule to it. A generic `[A-Z]+-\d+` pattern is deliberately not used, because it also matches `UTF-8`, `SHA-256`, `AES-256`, `UTC-5` and similar.

## No TODO comments

A comment must not contain the word `TODO` (case-sensitive, whole word). Do the work now, or raise it with the user, instead of leaving a marker in the code. `FIXME` is not covered.

Message: `Do not leave TODO comments. Do the work now, or raise it with the user.`

## Comments describe why, not what (guidance only)

Do not add a comment that restates what the code does. Name variables, methods and classes so the code reads on its own. Comment only what the code cannot say: why a decision was made, a constraint, or a surprising behavior.

This cannot be checked mechanically, so no hook enforces it. The word limit is the only mechanical backstop.

## Not covered yet

- Other Dispatch-style apps in `turbo/` (beacon, etc.) and non-Dispatch TypeScript packages.
- Ruby outside `apps/ruby/api/`, and other languages.
