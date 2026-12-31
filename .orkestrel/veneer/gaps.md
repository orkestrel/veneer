# Gaps that two applications found in `@orkestrel/veneer`

## What this file is

This file reconciles the `@orkestrel/veneer` gap records of `brokerage` and `infer-pwa` from 2026-12-30 against `@orkestrel/veneer` `0.0.2` at commit `188ddf8`. Both applications are private, so every entry carries its own measurements, neutral reproduction, and cited Veneer source lines (`src/` paths and symbols), so a session with this repository alone can work from this file.

- **`brokerage`** (private): a Vue 3 workspace application using `@orkestrel/veneer/vue` (`useEngine`, `useEngineValue`), the One Half pack (`@orkestrel/veneer/bootstrap`, `@orkestrel/veneer/styles`, `@orkestrel/veneer/onehalf`), and `app/vue/styles/frame.css`; its shell boots `Veneer` with `createBootstrapPlugins()` and `createVeneerModePlugin()`, and uses `VeneerMode`, `BootstrapDropdown`, `BootstrapModal`, `VeneerCombobox`, `VeneerConfirm`, `VeneerOverflow`, `VeneerPassword`, `VeneerCopier`, and `VeneerForm`.
- **`infer-pwa`** (private): a framework-free browser progressive web application on the default pack (`@orkestrel/veneer/bootstrap`, `@orkestrel/veneer/styles`) with custom brand tokens and page stylesheets under `app/browser/styles/`; its `Workbench` boots `Veneer` with `createBootstrapPlugins()`, `createVeneerCopierPlugin()`, `createVeneerConfirmPlugin()`, `createVeneerModePlugin()`, `createVeneerIntakePlugin()`, and `createVeneerAttachPlugin()`, and uses `VeneerMode`, `BootstrapModal`, `VeneerConfirm`, `VeneerIntake`, `VeneerAttach`, `VeneerForm`, and `VeneerCopier`.
- **Ruling status:** Every entry from `G1` to `G18` is settled, as its `Outcome` line states. `## Candidates` lists further workarounds observed in both applications' stylesheets and scripts, and none of them is measured or ruled.

## How to work it

1. Read `ROADMAP.md` in the order `ROADMAP.md` § Read order specifies: Veneer `AGENTS.md` and every scaffold file it names, `ROADMAP.md` § Product, § Tenets, and § Limits, the `guides/veneer.md` section for the touched surface, `skills/enterprise-veneer/SKILL.md` with its routed references, and each entry of `ROADMAP.md` § Triggers, § Gaps, and § Ideas named in the entry you work.
2. Reproduce the entry against real rendered output before editing any source file, and prove every closure failing first as `ROADMAP.md` § Closing a gap directs.
3. Keep `G` ids (`G1` to `G18`) and candidate ids (`C1` to `C21`) local to this file. When an entry is accepted, assign it the next unused gap number in `ROADMAP.md` § Gaps (the entries of this file take `104` to `120`), carrying the § Schema fields (`Need`, `Wanted by`, `Nearest stock`, `Addition`, and `Owner`) that every open entry in this file already carries, and apply the `gap` consistency rule.
4. Where a cited line number in `src/` moved after commit `188ddf8`, locate the named class, method, Sass selector, or token map in that file rather than relying on the line number alone.
5. Re-measure any entry in a browser test under `tests/src/` using the test helpers from `@orkestrel/test/browser` and `vitest/browser`:
   - Adopt the stylesheets in cascade order (`bootstrap`, `styles`, then the pack sheet `themes`, `onehalf`, or `highcontrast`) with `adoptSheet`, mount neutral fixture markup with `render`, and clean up with `createTeardown` from `@orkestrel/test` (see `tests/src/styles/modifiers/contrast.test.ts` and `tests/src/browser/VeneerMode.test.ts`).
   - Switch light and dark color modes with `data-bs-theme="light"` and `data-bs-theme="dark"`, switch theme packs with `data-vn-theme="onehalf"` and `data-vn-theme="highcontrast"` (or omit `data-vn-theme` for the default pack), resize viewports with `page.viewport(...)`, drive real pointer and keyboard input with `userEvent` and `pressKeys`, and emulate forced colors, reduced motion, or pointer modality with `stageMedia` and `releaseMedia`.
   - Read computed styles, tokens, contrast ratios, animations, and accessibility nodes with `readStyle`, `readToken`, `readContrast`, `measureContrast`, `readColorContrast`, `waitForAnimations`, `readProtocolNode`, and `sendProtocol`, running the narrowest matching project (`npm run test:src:styles`, `npm run test:src:onehalf`, `npm run test:src:highcontrast`, or `npm run test:src:browser`).

## Summary

The table lists every reconciled gap, its kind, its probe verdict, the work required to close it, and the application that met it.

| Id | Title | Kind | Verdict | What it takes to close | Application |
| --- | --- | --- | --- | --- | --- |
| `G1` | One Half dark controls and borders under 3:1, and `--bs-tertiary-bg` lighter than the card | design question / partial defect | settled | Nothing to build: the guide states the reason and the class to write | `brokerage` |
| `G2` | `contrast-field` writes `--bs-link-color` on a focused border | defect | closed as gap 107 | Done with `--vn-form-contrast-focus-border` | `brokerage` |
| `G3` | `--bs-code-color` under 4.5:1 on `bg-page` | defect | closed as gap 108 | Done with `contrast-code` | `infer-pwa` |
| `G4` | `btn-danger` and `btn-body` on a current list row under 3:1, and the fill that `aria-current` gives a vertical `list-group-item` | design question / defect | closed as gap 109 | Done: a white ring on the solid row, and edges under `contrast-field` | `infer-pwa`, `brokerage` |
| `G5` | A theme switch crossfades buttons and fields through colors that fail | defect | closed as gap 104 | Done in `VeneerMode` alone, with no attribute and no style rule | `infer-pwa` |
| `G6` | No purple mark or purple text | missing part | closed as gap 110 | Done with `status-dot-purple` and `data-vn-tone="purple"` | `brokerage` |
| `G7` | `steps` draws a horizontal list alone | missing part | closed as gap 111 | Done: `steps` paints a column too | `brokerage` |
| `G8` | `max-lh-6` counts the padding of a field | missing part / design question | served | Nothing to build: the frame pattern stands | `brokerage` |
| `G9` | No max-height of the viewport less an offset | missing part | closed as gap 112 | Done with `max-svh-offset` and `--vn-svh-offset` | `brokerage`, `infer-pwa` |
| `G10` | No responsive font-size utilities, and no 44-pixel touch size in both directions | missing part | closed as gap 113 | Done with `fs-BREAKPOINT-N` and `touch-target` | `brokerage`, `infer-pwa` |
| `G11` | No class for `white-space: pre-wrap`, and none that asks for a fine pointer | missing part | closed as gap 114 | Done with `text-pre-wrap` and `d-touch-none` | `infer-pwa` |
| `G12` | Unconditional focus-ring shadow utility for composite inputs | missing part | served | Nothing to build: `tags` stands, and idea 512 stays deferred | `brokerage` |
| `G13` | Late `--mode` button shows no active choice | defect | closed as gap 115 | Done with `VeneerModeInterface.refresh()` | `brokerage`, `infer-pwa` |
| `G14a` | `VeneerCombobox` two-line rich option rows | missing part | served | Nothing to build: the recipe and its proof stand | `brokerage` |
| `G14b` | `VeneerCombobox` has no least-characters (`min`) option | missing part | closed as gap 116 | Done with `min` and `data-vn-min` | `brokerage` |
| `G14c` | `VeneerCombobox` mirrors no `readonly` state and leaves `clear()` unguarded on a read-only input | missing part / defect | closed as gap 105 | Done | `brokerage` |
| `G14d` | `VeneerCombobox` overrides `<input aria-label>` with `aria-labelledby` | defect | closed as gap 106 | Done | `brokerage` |
| `G15` | Chosen `[role="option"]` painted inside Veneer engines alone | defect / design question | closed as gap 117 | Done under the `state` admission, with no engine gate | `brokerage` |
| `G16` | `VeneerOverflow` folds the current item and exports no `createVeneerOverflow` factory | missing part / defect | closed as gap 118 | Done with `createVeneerOverflow` and `pinned` | `brokerage` |
| `G17` | `VeneerAttach` remove button is `24 px` with no target-size option or coarse-pointer expansion | missing part / design question | closed as gap 119 | Done: 2.75rem under a coarse pointer or below `md` | `infer-pwa` |
| `G18` | `VeneerIntake` silently clears and drops `change` while its input is disabled | defect | closed as gap 120 | Done with the `disabled` reason | `infer-pwa` |

Record mapping for all 19 application records (`brokerage` entries 62 to 73 and `infer-pwa` rows V1 to V7): `62` → `G12`; `63` → `G9` (also met by `infer-pwa` `app/browser/styles/chat.css`); `64` → `G1`; `65` → `G2`; `66` → `G8`; `67` → split into `G14a`, `G14b`, `G14c`, `G14d`; `68` → `G15`; `69` + `V2` → paired into `G13`; `70` → `G10` (sharing the 44 px touch-target question with `V1` → `G17` and `infer-pwa` mobile button/row overrides); `71` → `G7` (sharing the vertical solid-fill question with `V5` → `G4`); `72` → `G16`; `73` → `G6`; `V3` → `G18`; `V4` → `G3`; `V6` → `G11`; `V7` → `G5`.

## Decisions for the owner

Each of the five decisions is settled on 2026-12-30: the owner gave them to Claude Fable 5.2 and Gemini 4 Carbon to rule, and both took option A of each. The text of each question stands as it was asked.

- Decision 1 adds no edge to the buttons of One Half dark, and the guide states the reason (`G1`).
- Decision 2 keeps the solid fill, draws a white ring with no class, and draws the resting edges under `contrast-field` (`G4`, `G7`).
- Decision 3 keeps the current item in the row under `pinned` alone (`G16`).
- Decision 4 adds `touch-target` at 2.75rem, and lifts the remove button of `VeneerAttach` under `(pointer: coarse), (width < 768px)` (`G10`, `G17`).
- Decision 5 paints an option on its ARIA state with no engine around it (`G15`).

### 1. One Half dark controls and `--bs-tertiary-bg` surface polarity (`G1`)

- **Option A (keep Bootstrap dark polarity and solve dark button contrast in One Half):** Keep `--bs-tertiary-bg` (`#313640`) lighter than `--bs-body-bg` (`#282c34`), direct `bg-page` (`#22252c`) for recessed page canvas and `contrast-field` for 3:1 dark borders, and either add 3:1 resting `--vn-btn-*-border` paint tokens on One Half dark `primary`, `danger`, and `secondary` buttons across rest, hover, and active states or record in `guides/veneer.md` § Theme packs that WCAG 2.2 SC 1.4.11 exempts labeled solid fills while holding `#ffffff` ink at >= 4.5:1. Cost: documenting the exemption touches guide prose alone; adding resting `--vn-btn-*-border` paint tokens (absent from `src/styles/components/_paint.scss:35-38`) updates `src/core/constants.ts`, `src/styles/_mixins.scss`, `src/styles/_defaults.scss`, `src/styles/components/_paint.scss`, `src/styles/themes/_default.scss`, `src/onehalf/_tokens.scss`, `src/highcontrast/_tokens.scss`, both pack fixtures, `buildPackBars`, and guide prose under `token`, `paint`, and `pack`; keeps idea 468 intact (mode-specific blues).
- **Option B (flip `--bs-tertiary-bg` darker than `--bs-body-bg`):** Set One Half dark `--bs-tertiary-bg` to `#21252b`. Cost: reverses Bootstrap 5.3.8 dark surface polarity for callers expecting `bg-body-tertiary` lighter than `bg-body`, and still cannot put white-label hover/active fills over 3:1 on `#282c34` (`2.70:1` ceiling on `#313640`; `3.11:1` ceiling on `#282c34`) without changing hover direction or ink color.
- **Option C (invert dark hover/active to lighten fills with dark ink):** Brighten One Half dark solid buttons on hover and press and switch labels to dark ink on bright states. Cost: departs from Bootstrap's darken-on-hover direction and retunes every dark solid button state pair.
- **Recommendation:** Take Option A. Keep `--bs-tertiary-bg` at Bootstrap dark polarity, direct `bg-page` and `contrast-field` for recessed surfaces and resting borders, and hold One Half dark button boundaries at >= 3:1 through border tokens (or document the SC 1.4.11 labeled-fill exemption).

### 2. Solid `aria-current` fill on a vertical `list-group-item` (`G4` and `G7`)

- **Option A (preserve P6 solid active fill and repair nested controls):** Keep solid `--bs-primary` fill on vertical `list-group-item[aria-current]`, request a user ruling on P5, `focus`, and ideas 475 and 476 to admit an active-surface ring token for child `:focus-visible` controls on solid active rows, stop `.contrast-field` from lifting `.btn-body` borders to `--bs-secondary-color` on active rows, scope resting `.btn-danger` and `.btn-body` active-color borders inside `src/styles/modifiers/_contrast.scss` (or an opt-in class, respecting P3 and D-6 `addition`), and keep `> .list-group-item { flex: 1 1 0; }` horizontal-gated while relaxing the remaining rules in `src/styles/components/_steps.scss` so vertical `.list-group-numbered.steps` gets completed/upcoming/invalid paint while keeping solid current fill. Cost: adds scoped focus-ring rules in `components/_paint.scss` (`focus` admission) and active-row border rules in `modifiers/_contrast.scss`; expandable vertical trace lists with rich nested controls compose `timeline` or disclosures rather than `.list-group-item[aria-current]`.
- **Option B (reopen P6 and idea 277 for non-solid vertical `aria-current` rows):** Add an opt-out class or soften vertical `aria-current` rows to a tinted surface. Cost: introduces a second selection paint beside Bootstrap's solid `.active`, contradicting P6, idea 110, and gap 69's parity proof between vertical and horizontal current steps.
- **Recommendation:** Take Option A. Preserve P6, repair child control borders and focus rings on active rows (`G4`, idea 475), and keep `flex: 1 1 0` horizontal-gated while relaxing the remaining rules on `.steps` (`G7`).

### 3. Pinning the current item in `VeneerOverflow` by default or by option (`G16`)

- **Option A (opt-in pinning):** Keep default end-to-start folding and `#mark()` (`More` taking `.active` and `aria-current="true"` when the current item folds), and add an opt-in boolean option and host presence attribute (proposed `keep?: boolean` / `data-vn-overflow-keep`) that skips the current item while folding non-current siblings from the end. Cost: one added E5 option/attribute and two documented behaviors in `VeneerOverflow`.
- **Option B (pin by default):** Skip the current item in `#narrow()` unconditionally, folding it and marking `More` only when the current item alone plus `More` exceeds row width. Cost: changes the standing gap 77 contract and invalidates existing `VeneerOverflow` proofs and `skills/enterprise-veneer/references/engines-components.md` § `VeneerOverflow`, which assert that trailing current items fold behind `More`.
- **Recommendation:** Take Option A. Ship `createVeneerOverflow` unconditionally and keep current-item pinning opt-in under E5 precedence.

### 4. Touch-target size (`44 px` vs `24 px`) and its media-query boundary (`G10` and `G17`)

- **Option A (keep `hit-area` at `24 px`, add a `44 px` utility, and expand `VeneerAttach` under `(pointer: coarse), (width < 768px)`):** Keep `.hit-area` at `24 px` (WCAG 2.2 AA floor, H16), add an opt-in `44 px` two-axis utility (`touch-target` or `hit-area-lg`) in `src/styles/utilities/_sizing.scss`, and expand `[data-vn-attach] [data-vn-files] .btn-close` to `44 × 44 px` in `src/styles/surfaces/` under `@media (pointer: coarse), (width < 768px)` (matching `src/styles/surfaces/_listbox.scss:180-185`). Cost: keeps `1280 px` desktop compact while expanding fine-pointer windows narrower than `768 px` (matching headless `390 px` viewport tests without requiring `pointer: coarse` emulation).
- **Option B (gate `VeneerAttach` on `@media (pointer: coarse)` alone):** Match `surfaces/_floater.scss` and `composables/_interval.scss`. Cost: keeps narrow desktop panes compact, yet headless `390 px` checks that omit `pointer: coarse` emulation still measure `24 × 24 px`, and touch devices that report a fine pointer miss the lift.
- **Option C (JS option on `VeneerAttachOptions` or unconditional `44 px`):** Configure remove-button size in JavaScript or enlarge desktop rows unconditionally. Cost: pushes responsive touch sizing into JS configuration or inflates desktop list rows against H16.
- **Recommendation:** Take Option A. Keep `.hit-area` at `24 px`, ship an opt-in `44 px` two-axis utility (`G10`), and expand `VeneerAttach`'s remove button in `src/styles/surfaces/` under `@media (pointer: coarse), (width < 768px)` (`G17`).

### 5. Painting `[role="option"][aria-selected="true"]` outside Veneer's four listbox engines (`G15`)

- **Option A (expand D-6 `state` admission and remove the four-host gate):** Admit `[role='option'][aria-selected='true']` and `[role='option']:is([aria-disabled='true'], :disabled)` (normal and `forced-colors: active`) on Bootstrap `.dropdown-item` and `.list-group-item` elements without requiring `data-vn-autocomplete`, `data-vn-combobox`, `data-vn-palette`, or `data-vn-tagger`, and update guide § Additions and the D-6 reader in `tests/src/styles/index.test.ts` (idea 278). Cost: adds `aria-selected` on `[role='option']` beside `aria-current`, `aria-disabled`, and `aria-busy` in D-6's `state` admission.
- **Option B (keep the four-host gate and require `.active` beside `aria-selected`):** Leave `_listbox.scss` gated and add a forced-colors rule for `.dropdown-item.active`. Cost: forces every custom listbox to maintain two selection flags that can drift (the exact duplication idea 277 declined).
- **Option C (gate standalone option paint behind an opt-in `.listbox` class):** Require an extra class on `[role='listbox']`. Cost: duplicates ARIA `role="listbox"` and diverges from `[role='option'][aria-checked]`, which already paints with no class or engine host.
- **Recommendation:** Take Option A. Expand D-6's `state` admission and drop the four-host gate in `src/styles/composables/_listbox.scss`.

## Order of work

Every group is settled on 2026-12-30, as the `Outcome` line of each entry states. The list keeps the order the work took.

1. **Browser engine defects (`G13`, `G5`, `G18`) — touches public names (`VeneerModeInterface.refresh` for `G13`, `VeneerIntakeIssue['reason']` for `G18`, `ATTRIBUTE_NAMES` registration for `G5`) and D-4 (`G5` uses no `!important`); waits for Checkpoint A.**
   - Touches `src/browser/VeneerMode.ts`, `src/browser/VeneerIntake.ts`, `src/browser/types.ts`, `src/core/constants.ts`, a narrow transient-attribute rule in `src/styles/modifiers/` (or `composables/`, with no `!important` under D-4), mirrored browser tests, `guides/veneer.md`, and `skills/enterprise-veneer/`.
2. **`VeneerCombobox` contract completion (`G14a`, `G14b`, `G14c`, `G14d`) — `G14a` touches public option `VeneerComboboxOptions.render` (Checkpoint A) and reopens idea 259 in `src/styles/composables/_listbox.scss`; `G14b` touches public option `VeneerComboboxOptions.min` and `ATTRIBUTE_NAMES` (`data-vn-min`, Checkpoint A); `G14c` and `G14d` wait for nothing.**
   - Touches `src/browser/VeneerCombobox.ts`, `src/browser/plugins.ts`, `src/browser/types.ts`, `src/core/constants.ts`, `src/styles/composables/_listbox.scss`, `tests/src/browser/VeneerCombobox.test.ts`, `tests/src/styles/`, `guides/veneer.md` § Combobox, and `skills/enterprise-veneer/references/engines-lists.md`.
3. **Small paint and utility additions (`G2`, `G3`, `G6`, `G11`) — touches a paint token (`G2`, proposed `--vn-form-focus-border-contrast`, `token`/`paint`/`pack`), public class names (`G3`, `G6`, `G11`, `CLASS_NAMES.veneer`), and public type `VeneerTone` (`G6`); waits for Checkpoint A on public names and tokens.**
   - Touches `src/core/constants.ts`, `src/styles/_defaults.scss`, `src/styles/themes/_default.scss`, `src/onehalf/_tokens.scss`, `src/highcontrast/_tokens.scss`, `src/styles/modifiers/_contrast.scss`, `src/styles/modifiers/_status.scss`, `src/styles/utilities/_text.scss`, `src/styles/utilities/_display.scss`, `src/browser/types.ts` (`VeneerTone`), pack fixtures, style tests, showcase sections, and `guides/veneer.md`.
4. **Ruling-gated engine and style changes — each waits for its ruling in `## Decisions for the owner`.**
   - **4a (`G15`, waits for Decision 5):** `src/styles/composables/_listbox.scss` (or `src/styles/components/_current.scss`), `tests/src/styles/index.test.ts` (D-6 reader), and `guides/veneer.md` § Additions.
   - **4b (`G16`, exporting `createVeneerOverflow` waits for Checkpoint A alone; pinning waits for Decision 3 and touches public option/attribute `keep` / `data-vn-overflow-keep` under Checkpoint A):** `src/browser/factories.ts`, `src/browser/index.ts`, `src/browser/VeneerOverflow.ts`, `src/browser/plugins.ts`, `src/browser/types.ts`, `src/core/constants.ts`, `tests/src/browser/VeneerOverflow.test.ts`, guide, and skill.
   - **4c (`G10` and `G17`, waits for Decision 4 on 44 px target; touches public utility classes `fs-{bp}-{1..6}` and 44 px touch-target class in `CLASS_NAMES.veneer` under Checkpoint A):** `src/styles/utilities/_text.scss`, `src/styles/utilities/_sizing.scss`, `src/styles/surfaces/`, `src/core/constants.ts`, style and `VeneerAttach` tests, showcase, guide, and skill.
   - **4d (`G4` and `G7`, waits for Decision 2; touches P3, P5, `focus`, D-6 `addition`, and any admitted active-surface ring token):** `src/styles/components/_paint.scss`, `src/styles/modifiers/_contrast.scss`, `src/styles/components/_steps.scss`, `tests/src/styles/components/steps.test.ts`, `tests/src/styles/components/current.test.ts`, `tests/src/styles/modifiers/contrast.test.ts`, showcase, and guide.
   - **4e (`G1`, waits for Decision 1; touches `token`/`paint`/`pack` if adding resting `--vn-btn-*-border` tokens):** `guides/veneer.md` § Theme packs if documenting the WCAG 2.2 SC 1.4.11 labeled-fill exemption; if adding resting `--vn-btn-*-border` paint tokens, also `src/core/constants.ts`, `src/styles/_mixins.scss`, `src/styles/_defaults.scss`, `src/styles/components/_paint.scss`, `src/styles/themes/_default.scss`, `src/highcontrast/_tokens.scss`, and `tests/fixtures/styles/highcontrast.json` beside `src/onehalf/_tokens.scss`, `tests/fixtures/styles/onehalf.json`, `tests/setupStyles.ts`, `tests/src/onehalf/index.test.ts`, and `tests/src/styles/themes/index.test.ts`.
5. **Device-gated viewport utility (`G9`) — touches a public utility class (`CLASS_NAMES.veneer`) and host tokens (`TOKEN_NAMES.veneer`, proposed `--vn-viewport-offset`, `--vn-viewport-min`, Checkpoint A); waits for deferral Q10 / gap 2 if using `dvh` (an `svh` form waits for Checkpoint A alone).**
   - Touches `src/styles/utilities/_sizing.scss`, `src/core/constants.ts`, `tests/src/styles/utilities/sizing.test.ts`, showcase, and `guides/veneer.md`.
6. **Deferred or consumer-retired framing gaps (`G8`, `G12`).**
   - `G8` (`stands in part`) uses the outer-frame pattern in `guides/veneer.md` § Growing text area for unclipped line capping, while an outer `:focus-within` ring waits for idea 512 (touches `CLASS_NAMES.veneer` under Checkpoint A when scheduled); `G12` (`retired by compromise`) was closed in `brokerage` through `.tags` (`:focus-within`), leaving single-control focus ring open.

## Not settled

The `Outcome` line of each entry settles its item here. The candidates alone stay open.

- **`G1` (One Half dark button contrast vs dark surface polarity):** Resolving whether One Half dark holds 3:1 dark button borders, inverts dark hover/active direction, or records WCAG 2.2 SC 1.4.11's labeled-fill exemption while keeping Bootstrap dark's lighter `--bs-tertiary-bg` requires an owner ruling; `brokerage` record 64's single-blue override also conflicts with idea 468.
- **`G4` and `G7` (solid `aria-current` fill on vertical list rows):** Preserving P6's solid fill and repairing nested child button borders and focus rings (P5, `focus`, ideas 475 and 476) versus reopening P6 / idea 277 to permit non-solid vertical `aria-current` rows requires an owner ruling.
- **`G9` (`100dvh` vs `100svh` under retracting mobile toolbars):** Desktop headless Chromium does not separate `100dvh` from `100vh`; confirming `dvh` offset behavior under a retracting mobile browser toolbar requires a physical-device reading (deferral Q10 / gap 2).
- **`G14a` Vue compiler warning and active-row secondary ink:** A 2026-12-30 measurement of Vue 3.5.48 with `@vitejs/plugin-vue` in Chromium confirmed that `<option>` keeps both authored `<span>` children (`childElementCount` 2 on static options and under `v-for`), settling the stripped-children question. The Vue compiler prints a warning for each `<span>` ("`<span>` cannot be child of `<option>`, according to HTML specifications. This can cause hydration errors or potentially disrupt future functionality."), and `.text-body-secondary` (`!important`) stays uninverted on `[aria-selected="true"]` rows; whether either warrants `VeneerComboboxOptions.render` or a secondary-line style rule remains open.
- **`G15` D-6 admission, `G16` default vs opt-in pinning, and `G17` touch-target media boundary:** Each crosses a standing `ROADMAP.md` boundary (D-6 / idea 278, gap 77's `#mark()` contract, and H16 / idea 130) and requires an owner ruling when closing the gap.
- **Candidates (`C1` to `C21`):** Extracted by reading both applications' stylesheets and scripts without Chromium probe runs in this round; any promoted candidate requires a failing-first probe before opening a gap.

## Paint, classes, and tokens

### G1: One Half dark controls and borders under 3:1, and `--bs-tertiary-bg` lighter than the card

- **Outcome of 2026-12-30.** Settled by decision 1, with no change to the pack. `guides/veneer.md` § Theme packs states the reason: each solid fill holds its label at 4.5:1, and WCAG 2.2 success criterion 1.4.11 asks for no 3:1 edge where a label identifies the button. A button that holds an icon alone takes `btn-body` under `contrast-field`, or `btn-outline-KEY` under `contrast-outline`. `bg-page` is the recessed canvas, and `--bs-tertiary-bg` keeps the dark polarity of Bootstrap. High contrast needs no entry of its own.
- **Kind.** design question (and partial defect in One Half dark interactive states).
- **Need.** In the One Half dark theme, primary, danger, and secondary controls (at rest, under hover, and pressed) and default borders clear 3:1 non-text contrast against both card (`--bs-body-bg`) and recessed (`--bs-tertiary-bg`) surfaces, while recessed wells sit darker than a card.
- **Wanted by.** `brokerage` (`app/vue/App.vue`, `app/vue/components/BarBrowse.vue`, `app/vue/components/BarField.vue`, `app/vue/components/TurnField.vue`, `app/vue/styles/frame.css`, `tests/app/vue/styles/index.test.ts`; `brokerage` record 64).
- **Nearest stock.** `src/onehalf/_tokens.scss:224-441` (`$dark`):
  - `--bs-body-bg: #282c34` (`src/onehalf/_tokens.scss:279`), `--bs-secondary-bg: #373c45` (`src/onehalf/_tokens.scss:285`), `--bs-tertiary-bg: #313640` (`src/onehalf/_tokens.scss:289`, lighter than `--bs-body-bg`), and `--vn-page-bg: #22252c` (`src/onehalf/_tokens.scss:427`, darker than `--bs-body-bg`, served by `.bg-page` in `src/styles/utilities/_colors.scss:5-7`).
  - `--bs-primary: #447aa7` (`src/onehalf/_tokens.scss:237`), `--vn-btn-primary-hover-bg: #3a688e` (`src/onehalf/_tokens.scss:307`), `--vn-btn-primary-hover-border: #366286` (`src/onehalf/_tokens.scss:308`), `--vn-btn-primary-active-bg: #366286` (`src/onehalf/_tokens.scss:309`), `--vn-btn-primary-active-border: #335c7d` (`src/onehalf/_tokens.scss:310`).
  - `--bs-secondary: #6d7480` (`src/onehalf/_tokens.scss:238`), `--vn-btn-secondary-hover-bg: #5d636d` (`src/onehalf/_tokens.scss:320`), `--vn-btn-secondary-active-bg: #575d66` (`src/onehalf/_tokens.scss:322`).
  - `--bs-danger: #b3565e` (`src/onehalf/_tokens.scss:242`), `--vn-btn-danger-hover-bg: #984950` (`src/onehalf/_tokens.scss:372`), `--vn-btn-danger-active-bg: #8f454b` (`src/onehalf/_tokens.scss:374`).
  - `--bs-border-color: #474e5d` (`src/onehalf/_tokens.scss:298`); `src/styles/modifiers/_contrast.scss:97-133` (`.contrast-field`) lifts field and `.btn-body` borders to `--bs-secondary-color` (`#a2aab7`, `src/onehalf/_tokens.scss:283`).
  - `tests/setupStyles.ts:1476-1593` (`buildPackBars`) holds only `--bs-primary` at rest to 3:1 on `--bs-body-bg` and `--vn-page-bg`, leaving hover, active, `--bs-danger`, `--bs-secondary`, and `--bs-tertiary-bg` unchecked; `tests/src/onehalf/index.test.ts:413-449` pins that dark `success`, `danger`, and `secondary` read under 3:1 as ink on `--bs-body-bg` (while holding labels on `.text-bg-*` fills and `.text-*-emphasis` at 4.5:1).
  - A mathematical ceiling governs white-label fills in dark mode: any fill holding `#ffffff` at 4.5:1 has relative luminance at most 0.1833, which reads at most 3.11:1 on `#282c34` (`L = 0.0250`) and at most 2.70:1 on `#313640` (`L = 0.0366`). Darkening hover by 15% and active by 20% (Bootstrap's light-mode direction) therefore forces every white-label dark fill under 3:1 on hover and press.
  - Note on surface polarity: `--vn-page-bg` (`bg-page`, `#22252c`) already supplies the darker page surface under cards; `--bs-tertiary-bg` (`#313640`) follows Bootstrap dark's surface order (`#2b3035` lighter than `#212529`, noted in `src/styles/_variants.scss:79-81`).
- **Evidence.**
  - Measured by the probe against One Half `0.0.2` (hover and active measured on real hovered and pressed buttons):

    | Subject | Mode / surface | Color | Contrast vs body (`#282c34`) | Contrast vs tertiary (`#313640`) | Note |
    | --- | --- | --- | --- | --- | --- |
    | `--bs-body-bg` | One Half dark | `#282c34` | — | — | `L = 0.0250` |
    | `--bs-tertiary-bg` | One Half dark | `#313640` | — | — | `L = 0.0366` (lighter than body) |
    | `--vn-page-bg` (`bg-page`) | One Half dark | `#22252c` | — | — | `L = 0.0185` (darker than body) |
    | `.btn-primary` rest | One Half dark | `#447aa7` | `3.06` | `2.65` | `#ffffff` label = `4.58` |
    | `.btn-primary` hover / active | One Half dark | `#3a688e` / `#366286` | `2.37` / `2.17` | `2.05` / `1.88` | under 3:1 |
    | `.btn-danger` rest / hover / active | One Half dark | `#b3565e` / `#984950` / `#8f454b` | `2.94` / `2.27` / `2.08` | `2.55` / `1.96` / `1.80` | under 3:1 |
    | `.btn-secondary` rest / hover / active | One Half dark | `#6d7480` / `#5d636d` / `#575d66` | `2.97` / `2.31` / `2.11` | `2.57` / `2.00` / `1.83` | under 3:1 |
    | `.form-control` border (rest / `contrast-field`) | One Half dark | `#474e5d` / `#a2aab7` | `1.68` / `5.98` | `1.45` / `5.18` | `contrast-field` clears 3:1 |
    | Control: One Half light surfaces | One Half light | `#fafafa` / `#f0f0f0` | `L = 0.9560` | `L = 0.8714` | tertiary darker than body |
    | Control: One Half light fills | One Half light | primary / danger / secondary | `4.78` (`6.16` hover) / `4.66` / `4.67` | — | all clear 3:1 |

  - Measured by `brokerage` on its own (`brokerage` record 64, `tests/app/vue/styles/index.test.ts` and `tests/app/vue/components/BarBrowse.test.ts`): dark `--bs-primary` (`#447aa7`) hover/active borders (`#366286` / `#335c7d`) read `2.37:1` and `2.17:1` on `#282c34`; dark `--bs-danger` (`#b3565e`) and hover/active (`#984950` / `#8f454b`) read `2.55:1`, `1.96:1`, and `1.80:1` on `#313640`; dark `--bs-secondary` (`#6d7480`) read `2.97:1` on `#282c34` and `2.57:1` on `#313640`; and dark `--bs-tertiary-bg` sat at `#313640` instead of `#21252b`.
- **Reproduce.** Load `@orkestrel/veneer/bootstrap`, `@orkestrel/veneer/styles`, and `@orkestrel/veneer/onehalf`. Hover and press each button on both surfaces:
  ```html
  <div id="g1" data-vn-theme="onehalf" data-bs-theme="dark">
    <div id="g1-body" class="bg-body p-2">
      <button id="g1-primary" class="btn btn-primary" type="button">Save</button>
      <button id="g1-danger" class="btn btn-danger" type="button">Delete</button>
      <button id="g1-secondary" class="btn btn-secondary" type="button">Cancel</button>
    </div>
    <div id="g1-tertiary" class="bg-body-tertiary p-2">
      <button id="g1-t-primary" class="btn btn-primary" type="button">Save</button>
      <button id="g1-t-danger" class="btn btn-danger" type="button">Delete</button>
      <button id="g1-t-secondary" class="btn btn-secondary" type="button">Cancel</button>
    </div>
  </div>
  ```
  - **Expected:** If 3:1 non-text contrast governs solid button boundaries in dark mode, rest, hover, and active fills clear 3:1 on card (`#282c34`) and tertiary (`#313640`) surfaces.
  - **Found:** Rest `danger` (`2.94`) and `secondary` (`2.97`) fall under 3:1 on `#282c34`; all three rest fills fall under 3:1 on `#313640` (`primary` `2.65`, `danger` `2.55`, `secondary` `2.57`); real hover fills fall to `2.37` (`primary`), `2.27` (`danger`), and `2.31` (`secondary`) on `#282c34` (`2.05`, `1.96`, `2.00` on `#313640`), and real active fills fall to `2.17`, `2.08`, and `2.11` on `#282c34` (`1.88`, `1.80`, `1.83` on `#313640`).
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/styles/frame.css:1-46`) overrides role, button-state, and dark surface tokens across `:where([data-brokerage])` and its dark selector: sets `--bs-primary: #1d7aba` and `--bs-danger: #c2493e` in both modes, sets dark `--bs-secondary: #74767c` and `--bs-tertiary-bg: #21252b`, holds `--vn-btn-*-hover-border` and `--vn-btn-*-active-border` at the rest color (`#1d7aba`, `#c2493e`, `#74767c`) while darkening the fills, and retunes outline and invalid tokens (relying on `.contrast-field` for resting field borders). Cost: 46 lines of token overrides that drift from One Half's palette and repeat what `bg-page` (`#22252c`) already provides for the dark page surface.
- **Rulings that touch it.**
  - **P3** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:94`): Default pack stays at Bootstrap's values; contrast repairs belong in One Half, `highcontrast`, or opt-in contrast classes.
  - **P9** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:115`) and **`pack`** (`ROADMAP.md` § Consistency rules, `ROADMAP.md:200`): One Half is an independent face with complete literal light and dark maps; every bar is checked in `tests/src/onehalf/index.test.ts`.
  - **Idea 468** (declined, `ROADMAP.md` § Ideas, `ROADMAP.md:1042`): The user ruled on 2026-11-25 that One Half keeps a mode-specific blue (`#0177a9` light, `#447aa7` dark) rather than one primary fill in both modes. `brokerage`'s `#1d7aba` workaround conflicts directly with idea 468.
  - **Idea 494** (declined, `ROADMAP.md` § Ideas, `ROADMAP.md:1074`): Retinting button hover and active states from one token is declined; packs state literal `--vn-btn-*-hover-*` and `--vn-btn-*-active-*` values.
  - **Conflict named openly**: Raising One Half dark's white-label fills over 3:1 on `#313640` (`--bs-tertiary-bg`) is mathematically impossible without darkening `--bs-tertiary-bg` (which departs from Bootstrap dark's surface polarity where tertiary sits lighter than body), switching button text from `#ffffff` to dark ink on brighter fills, or adding a high-contrast border/ring. Raising hover/active fills toward lighter tints while keeping `#ffffff` ink also lowers label contrast under 4.5:1 unless the ink switches or the fill starts darker than `#282c34` allows for 3:1.
- **Addition.** First, document and direct `bg-page` (`--vn-page-bg: #22252c`) for the page surface behind dark cards and `contrast-field` for 3:1 dark borders (no layer change; already shipped). Second, settle the dark-button design question: either (a) add resting `--vn-btn-*-border` paint tokens — noting `src/styles/components/_paint.scss:35-38` binds resting `--bs-btn-border-color` to `#{$fill}` with no resting `--vn-btn-*-border` token, so adding one under `token`, `paint`, and `pack` updates `src/core/constants.ts`, `src/styles/_mixins.scss`, `src/styles/_defaults.scss`, `src/styles/components/_paint.scss`, `src/styles/themes/_default.scss`, `src/onehalf/_tokens.scss`, `src/highcontrast/_tokens.scss`, and both pack fixtures — to hold 3:1 dark solid button borders across rest, hover, and active states (while the fill holds `#ffffff` at 4.5:1), or invert One Half dark's button hover/active direction in `src/onehalf/_tokens.scss` (`theme`) to lighten toward bright hues with dark ink (matching `info`/`warning`), or (b) record in `guides/veneer.md` § Theme packs that One Half dark holds `#ffffff` text at 4.5:1 on fills while WCAG 2.2 SC 1.4.11 exempts fill-vs-canvas when a label identifies the button and reserves 3:1 non-text boundaries for `contrast-field` / `highcontrast`. Flipping `--bs-tertiary-bg` darker than `--bs-body-bg` stands second because it reverses Bootstrap 5.3.8's dark surface ramp and disrupts callers that expect `bg-body-tertiary` to sit lighter than `bg-body`.
- **Owner.** `themes`, Veneer (waits for Decision 1).
- **Closed when.** A ruling on One Half dark button hover/active contrast and dark well polarity lands; if tokens change, `tests/src/onehalf/index.test.ts`, `tests/setupStyles.ts` `buildPackBars`, and `tests/fixtures/styles/onehalf.json` prove rest, hover, and active fills and labels across `bg-body`, `bg-body-tertiary`, and `bg-page` in One Half light and dark, plus forced colors and `tests/src/styles/themes/index.test.ts` key parity.
- **Then the application drops.** The dark One Half surface, secondary, danger, and button-state overrides in `brokerage` (`app/vue/styles/frame.css:1-46`, keeping only its brand primary if it retains a custom hue) and switches `<div class="bg-body-tertiary">` to `bg-page`.

### G2: `contrast-field` writes `--bs-link-color` on a focused border

- **Outcome of 2026-12-30.** Closed as gap 107. The token is `--vn-form-contrast-focus-border`. One Half sets its own focus blue, so a focused field keeps the blue of the pack.
- **Kind.** defect.
- **Need.** Inside `.contrast-field`, a focused `.form-control` or `.form-select` draws its border in the pack's own focus blue (`--vn-form-focus-border`) whenever that token already clears 3:1, instead of replacing it with `--bs-link-color`.
- **Wanted by.** `brokerage` (`app/vue/App.vue`, `app/vue/components/BarField.vue`, `app/vue/components/TurnField.vue`, `tests/app/vue/styles/index.test.ts`; `brokerage` record 65).
- **Nearest stock.** `src/styles/modifiers/_contrast.scss:105-113` (inside `@include lift(field)`, `@scope (.contrast-field:not(.contrast-none)) to (.contrast-none)`): `:is(.form-control, .form-select):focus-within:not(.form-control-flush, ...)` unconditionally sets `border-color: var(--bs-link-color)` at `src/styles/modifiers/_contrast.scss:112`.
  - `src/styles/components/_paint.scss:208-213` paints focused `.form-control` and `.form-select` with `border-color: var(--vn-form-focus-border)`.
  - In Default light (`src/styles/_defaults.scss`), `--vn-form-focus-border` is `#86b7fe` (`2.06:1` on `#ffffff`), so `contrast-field` substituted `--bs-link-color` (`#0d6efd`).
  - In One Half light (`src/onehalf/_tokens.scss:71,82,191`), `--vn-form-focus-border` and `--bs-focus-ring-color` are `#0177a9` (`4.78:1` on `#fafafa`), while `--bs-link-color` is `#016a96`.
  - In `highcontrast` light (`src/highcontrast/_tokens.scss:71,82,191`) and dark (`src/highcontrast/_tokens.scss:291,302,411`), `--vn-form-focus-border` is `#2266dd` / `#88aaff`, while `--bs-link-color` is `#1144aa` / `#aaccff`. Thus `contrast-field` splits the focused border from the focus ring in three of the six pack-mode combinations.
- **Evidence.**
  - Measured by the probe against `0.0.2`:

    | Pack and mode | Focused border in `.contrast-field` | Unscoped focus border (`--vn-form-focus-border`) | `--bs-link-color` | Border matches focus token? | Control (outside `.contrast-field` / inside `.contrast-none`) |
    | --- | --- | --- | --- | --- | --- |
    | One Half light | `#016a96` | `#0177a9` (`4.78:1` on `#fafafa`, ring `#0177a9`) | `#016a96` | no | `#0177a9` (matches) / `#0177a9` (matches) |
    | One Half dark | `#61afef` | `#61afef` (ring `#61afef`) | `#61afef` | yes | `#61afef` (matches) |
    | High contrast light | `#1144aa` | `#2266dd` (ring `#2266dd`) | `#1144aa` | no | `#2266dd` (matches) |
    | High contrast dark | `#aaccff` | `#88aaff` (ring `#88aaff`) | `#aaccff` | no | `#88aaff` (matches) |
    | Default light | `#0d6efd` | `#86b7fe` (`2.06:1` on `#ffffff`, ring `#0d6efd@0.25`) | `#0d6efd` | lifted (intended) | `#86b7fe` (matches) |

  - Measured by `brokerage` (`brokerage` record 65): focused `.form-control` inside `.contrast-field` on One Half light read `#016a96` (`5.66:1`) border against the `#0177a9` (`4.82:1`) ring.
- **Reproduce.** Load `@orkestrel/veneer/bootstrap`, `@orkestrel/veneer/styles`, and `@orkestrel/veneer/onehalf`:
  ```html
  <div data-vn-theme="onehalf" data-bs-theme="light" class="contrast-field bg-body p-2">
    <input id="g2-field" class="form-control" type="text" value="Sample" />
  </div>
  ```
  ```js
  const field = document.getElementById('g2-field')
  field.focus()
  for (const animation of field.getAnimations()) animation.finish()
  ```
  - **Expected:** By P5 and `guides/veneer.md` § Theme packs, border color equals focus ring color `#0177a9`.
  - **Found:** Border color is `#016a96` (`--bs-link-color`) inside a `#0177a9` focus ring, forming a dark inner seam.
- **Workaround on 2026-12-30.** `brokerage` (`tests/app/vue/styles/index.test.ts`) accepts the split in One Half light by pinning the focused border at `#016a96` (`--bs-link-color`, `5.66:1`) and dark at `#61afef` (`--bs-focus-ring-color`), while the ring stays `#0177a9` / `#61afef`. Cost: focused fields in One Half light show a darker inner border inside their focus ring, and the test suite pins a workaround against P5.
- **Rulings that touch it.**
  - **P5** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:99-105`) and **`focus`** (`ROADMAP.md` § Consistency rules, `ROADMAP.md:201`): One Half draws one `0.125rem` opaque ring in its own blue with the field's focus border in that same blue; `highcontrast` draws `#2266dd` / `#88aaff` with the field's focus border in that blue. `src/styles/modifiers/_contrast.scss:112` directly violates P5 under `.contrast-field`.
  - **P3** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:94`): Default pack root `--vn-form-focus-border` stays `#86b7fe`; lifting focused borders in Default light stays opt-in under `.contrast-field`.
  - **Gap 41b** (closed `contrast-field`) and **`token`** / **`paint`** / **`pack`**: Adding a dedicated paint token updates `src/styles/_defaults.scss`, `src/core/constants.ts`, `src/styles/themes/_default.scss`, `src/onehalf/_tokens.scss`, `src/highcontrast/_tokens.scss`, and the derived fixtures.
- **Addition.** Add a paint token (proposed name `--vn-form-focus-border-contrast`, `theme` layer) declared at `var(--bs-link-color)` (`#0d6efd` light / `#6ea8fe` dark) in `src/styles/_defaults.scss` and `src/styles/themes/_default.scss`, and at `var(--vn-form-focus-border)` in `src/onehalf/_tokens.scss` and `src/highcontrast/_tokens.scss`, then read `border-color: var(--vn-form-focus-border-contrast)` in `src/styles/modifiers/_contrast.scss:112` (`modifiers` layer). Alternative: drop the focused-border override from `contrast-field` or scope it to `:not([data-vn-theme='onehalf'])`; dropping it fails 3:1 in Default light (`2.06:1`), and naming packs inside `src/styles` violates P9 (packs stay isolated from `src/styles`).
- **Owner.** `form-controls`, Veneer.
- **Closed when.** `tests/src/styles/modifiers/contrast.test.ts` proves that a focused `.form-control` and `.form-select` inside `.contrast-field` (and inside `.contrast-none`, valid, invalid, and forced colors) read border equal to focus ring in One Half light/dark and `highcontrast` light/dark, and read >= 3:1 (`#0d6efd` / `#6ea8fe`) in Default light/dark, while `tests/src/styles/index.test.ts` and `tests/src/styles/themes/index.test.ts` pass `token`, `paint`, and `pack` parity.
- **Then the application drops.** Its pinned `#016a96` focused-border exception in `brokerage` (`tests/app/vue/styles/index.test.ts`), asserting that focused field borders equal the pack focus ring in both modes.

### G3: `--bs-code-color` under 4.5:1 on `bg-page`

- **Outcome of 2026-12-30.** Closed as gap 108. The class is `contrast-code`. Code in a `pre`, a link, or a `syntax` listing keeps its own ink, and code on a fill takes the ink of the text on that fill.
- **Kind.** defect (in default light on `bg-page` and undocumented gap in `guides/veneer.md`).
- **Need.** Inline `<code>` placed on `bg-page` (or on `--bs-tertiary-bg`) in Default light clears 4.5:1 text contrast without every application overriding `--bs-code-color`.
- **Wanted by.** `infer-pwa` (`app/browser/components/MarkdownText.ts`, `app/browser/styles/theme.css`; `infer-pwa` record V4).
- **Nearest stock.**
  - `src/bootstrap/_tokens.scss:113` declares `--bs-code-color: #d63384` in light (`src/bootstrap/_tokens.scss:184` declares `#e685b5` in dark), and `src/bootstrap/_reset.scss:199-203` paints `code { color: var(--bs-code-color); }`.
  - `src/styles/_variants.scss:108` defines `--vn-page-bg: var(--bs-tertiary-bg)` (`#f8f9fa`) in Default light and `src/styles/_variants.scss:127` defines `#1c1f23` in Default dark.
  - `guides/veneer.md` § Purple and the page color (`guides/veneer.md:11371-11374`) warns that `--bs-link-color` reads `4.27:1` on `bg-page` in Default light, and omits `--bs-code-color` (which also reads `4.27:1`).
  - `src/styles/components/_syntax.scss` `.syntax` paints `code.syntax` in `--bs-body-color` (for highlighted blocks, not plain inline `<code>`).
  - `src/styles/modifiers/_contrast.scss` has no class that lifts `--bs-code-color`.
- **Evidence.**
  - Measured by the probe against `0.0.2`:

    | Pack and mode | `<code>` color | Surface (`bg-page` / `bg-body`) | Ratio on `bg-page` | Ratio on `bg-body` |
    | --- | --- | --- | --- | --- |
    | Default light | `#d63384` | `#f8f9fa` / `#ffffff` | `4.27` (fails 4.5:1) | `4.50` (barely passes) |
    | Default dark | `#e685b5` | `#1c1f23` / `#212529` | `6.61` | — |
    | Control: Default light stock `.syntax-keyword` | `#6f42c1` | `#f8f9fa` | `6.18` | — |
    | Control: One Half light | `#952294` | `#f0f0f0` | `6.28` | — |
    | Control: One Half dark | `#e0b5ec` | `#22252c` | `8.76` | — |

  - Measured by `infer-pwa` (`infer-pwa` record V4): Bootstrap `#d63384` failed 4.5:1 on `infer-pwa`'s tinted light page surface (`#f1f4f5`, `app/browser/styles/tokens.css:33`, `app/browser/styles/theme.css:54`).
- **Reproduce.** Load `@orkestrel/veneer/bootstrap` and `@orkestrel/veneer/styles`:
  ```html
  <div id="g3-page" data-bs-theme="light" class="bg-page p-2">
    <code id="g3-code">sample</code>
  </div>
  ```
  - **Expected:** Readable inline code on Veneer's own page surface clears `4.5:1`.
  - **Found:** `#d63384` on `#f8f9fa` reads `4.27:1`.
- **Workaround on 2026-12-30.** `infer-pwa` (`app/browser/styles/theme.css:54,122`) sets `--bs-code-color: var(--vn-syntax-keyword);` in both light and dark scopes. Cost: each default-pack application placing prose or Markdown on `bg-page` must discover and patch `--bs-code-color` itself.
- **Rulings that touch it.**
  - **P1** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:92`) and **`fidelity`**: `src/bootstrap/_tokens.scss` cannot alter `#d63384`.
  - **P3** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:94`): Default pack root tokens stay at Bootstrap 5.3.8's values (`#d63384`), so a contrast repair in Default light must be opt-in (a contrast modifier class) or documented guidance rather than an unconditional Default token change.
  - **`class`**, **`addition`**, and **`prose`**: Adding an opt-in contrast rule requires registration in `CLASS_NAMES.veneer`, a reference specimen, and guide parity; noting `--bs-code-color` beside `--bs-link-color` in `guides/veneer.md` § Purple and the page color requires `prose` parity.
- **Addition.** Add an opt-in contrast rule (for example, extending a text contrast scope or adding a proposed `contrast-text` modifier in `src/styles/modifiers/_contrast.scss`, `modifiers` layer, that sets `--bs-code-color: var(--vn-syntax-keyword)` and lifts Default light links on `bg-page` / `bg-body-tertiary`, scoped with `@scope (...) to (.contrast-none)`), and add `--bs-code-color` (`4.27:1`) beside `--bs-link-color` in `guides/veneer.md` § Purple and the page color. Changing `--bs-code-color` unconditionally on `:root` stands second because it violates P3.
- **Owner.** `colors` (and `contrast`), Veneer.
- **Closed when.** A proof in `tests/src/styles/modifiers/contrast.test.ts` measures `<code>` on `bg-body`, `bg-page`, `bg-body-tertiary`, and `bg-body-secondary` in Default and One Half light and dark (plus forced colors and `.contrast-none`), proving Default without the opt-in keeps `#d63384` (`4.27:1` on `bg-page`) and with the opt-in clears 4.5:1.
- **Then the application drops.** `--bs-code-color: var(--vn-syntax-keyword)` in `infer-pwa` (`app/browser/styles/theme.css:54,122`) if it opts into the contrast scope.

### G4: `btn-danger` and `btn-body` on a current list row under 3:1, and the fill that `aria-current` gives a vertical `list-group-item`

- **Outcome of 2026-12-30.** Closed as gap 109. Settled by decision 2: the solid fill stays, the ring needs no class, and the resting edges stand under `contrast-field` alone. `contrast-none` on the row is not needed. No class softens the fill (P6).
- **Kind.** design question (and defect in nested control contrast on active/current list rows).
- **Need.** Secondary and destructive action buttons (`btn-body`, `btn-danger`, and links) placed inside a current vertical `list-group-item[aria-current="true"]` remain legible, bordered at >= 3:1, and ringed at >= 3:1 on focus against the row's background.
- **Wanted by.** `infer-pwa` (`app/browser/components/ChatList.ts`, `app/browser/styles/chats.css`; `infer-pwa` record V5) and `brokerage` (`app/vue/components/TurnSteps.vue`; `brokerage` record 71 notes the same solid vertical fill from `aria-current`, see `G7`).
- **Nearest stock.**
  - `src/styles/components/_current.scss:39-44`: `.list-group-item[aria-current]:not([aria-current='false'], [aria-current=''], .disabled, :disabled, .active)` paints `color: var(--bs-list-group-active-color); background-color: var(--bs-list-group-active-bg); border-color: var(--bs-list-group-active-border-color);` (solid `--bs-primary`, matching Bootstrap `.active`).
  - `src/styles/_reset.scss:87-96`: gives a `color-mix(in srgb, var(--bs-white) calc(var(--vn-btn-focus-opacity) * 100%), transparent)` outline (`50%` white in Default, `#fff` in One Half and `highcontrast`) to `.list-group-item[aria-current]:focus-visible` itself, not to child buttons or links inside the row.
  - `src/styles/components/_paint.scss:75-89` paints `.btn-body` with `--bs-body-bg` / `--bs-border-color` and a primary focus ring; `src/styles/modifiers/_contrast.scss:118-124` (`contrast-field`) lifts `.btn-body`'s border to `--bs-secondary-color`, which reads under 3:1 against the solid primary fill.
  - `src/styles/_lift.scss:14-43` (definitions at lines 14 to 29, applied at lines 39 to 43) excludes fixed `.bg-*` surfaces from `prefers-contrast: more` lifting, yet does not exclude `.list-group-item.active` or `[aria-current]`.
  - `.btn-danger` (armed by `VeneerConfirm` on a delete action) paints `--bs-danger` directly over `--bs-primary`, reading near `1.0:1`.
- **Evidence.**
  - Measured by the probe against `0.0.2` (vertical `list-group-item[aria-current="true"]` inside `.contrast-field`, with `.btn-body` focused and `.btn-danger` at rest; translucent `--bs-secondary-color` borders on `.btn-body` composite over `.btn-body`'s `border-box` background):

    | Pack and mode | Current row bg (`= .active`) | `.btn-danger` vs row | `.btn-body` (`contrast-field`) `border-box` border vs row | `.btn-body` (`contrast-none`) border vs row | `.btn-body` focus ring vs row |
    | --- | --- | --- | --- | --- | --- |
    | Default light | `#0d6efd` (true) | `1.01` (`#dc3545`) | `1.62` (`2.65` over row directly) | `3.46` | `1.12` |
    | Default dark | `#0d6efd` (true) | `1.01` | `2.25` (`2.55` over row directly) | — | `1.12` |
    | One Half light | `#0177a9` (true) | `1.02` | `1.24` | — | `1.00` |
    | One Half dark | `#447aa7` (true) | `1.04` | `1.96` | — | `1.94` |
    | Control: Default light on `.bg-body` | `#ffffff` | `4.53` | `6.78` | — | — |

  - Measured by `infer-pwa` (`infer-pwa` record V5): on its teal `--bs-primary` current row, `btn-danger` and `btn-body` boundaries read under 3:1 and `app/browser/components/ChatList.ts:312` had to toggle `contrast-none` on the active row's action group.
- **Reproduce.** Load `@orkestrel/veneer/bootstrap` and `@orkestrel/veneer/styles`:
  ```html
  <div data-bs-theme="light" class="bg-body contrast-field p-2">
    <ul class="list-group">
      <li id="g4-row" class="list-group-item d-flex gap-2" aria-current="true">
        <button id="g4-body" class="btn btn-body" type="button">Edit</button>
        <button id="g4-danger" class="btn btn-danger" type="button">Delete</button>
      </li>
    </ul>
  </div>
  ```
  ```js
  const edit = document.getElementById('g4-body')
  edit.focus({ focusVisible: true })
  for (const animation of edit.getAnimations()) animation.finish()
  ```
  - **Expected:** Button borders and focus ring read `>= 3:1` against the current row fill (`#0d6efd`).
  - **Found:** In Default light, `.btn-danger` reads `1.01:1`, `.btn-body`'s `border-box` border reads `1.62:1`, and `.btn-body`'s focus ring reads `1.12:1` against `#0d6efd` (across Default and One Half light and dark in the Evidence table: `1.01:1` to `1.04:1`, `1.24:1` to `2.25:1`, and `1.00:1` to `1.94:1`).
- **Workaround on 2026-12-30.** `infer-pwa` (`app/browser/components/ChatList.ts:312`) toggles `.contrast-none` on the active row's action wrapper; `infer-pwa` (`app/browser/styles/chats.css:2-21`) overrides `--bs-focus-ring-color`, `--vn-btn-primary-focus-rgb`, and `--vn-btn-danger-focus-rgb` to `var(--bs-white)` / `var(--bs-white-rgb)` on child links and buttons, sets `--bs-btn-border-color`, `--bs-btn-hover-border-color`, and `--bs-btn-active-border-color` to `var(--bs-white)` on `.btn-body` and `.btn-danger`, and sets `--bs-btn-hover-bg` / `--bs-btn-active-bg` to `var(--bs-tertiary-bg)` on `.btn-body` inside `.list-group-item[aria-current='true']`. Cost: 20 lines of app CSS plus a manual JS class toggle coupled to Veneer's `contrast-none` internals.
- **Rulings that touch it.**
  - **P3** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:94`) and **D-6 (`addition`, `ROADMAP.md` § Consistency rules, `ROADMAP.md:193`)**: Default pack resting button borders on `.list-group-item.active` or `.bg-primary` cannot change unconditionally in `src/styles/components/_paint.scss`; a resting border lift belongs in `src/styles/modifiers/_contrast.scss` (`modifiers` layer) or behind an opt-in class.
  - **P5** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:99-105`), **`focus`** (`ROADMAP.md` § Consistency rules, `ROADMAP.md:201`), and **Idea 476** (deferred, `ROADMAP.md` § Ideas, `ROADMAP.md:1048`): Restrict focus marks to `--bs-focus-ring-width`, `--bs-focus-ring-color`, `--bs-focus-ring-opacity`, or a paint token, and keep Default-pack focus halos on Bootstrap's values until the user rules otherwise.
  - **P6** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:106`) and **idea 110** (declined): Solid active treatment is the sole selection paint; a subtle tint with a start edge bar is explicitly refused.
  - **Idea 277** (declined, `ROADMAP.md` § Ideas, `ROADMAP.md:696`): Opt-in classes for ARIA state paint (`aria-current` without Bootstrap's `.active` fill); reopen condition is "a consumer needs `aria-current` or `aria-disabled` on Bootstrap markup without Bootstrap's state paint" — `brokerage` record 71 (`app/vue/components/TurnSteps.vue`) and `infer-pwa` record V5 (`app/browser/components/ChatList.ts`) both hit this exact pressure.
  - **Idea 475** (deferred, `ROADMAP.md` § Ideas, `ROADMAP.md:1047`): Focus ring on a surface or fill of the ring's own color (`Reopen when: The user looks at pictures of both`; `Owner: user`). `infer-pwa` (`app/browser/components/ChatList.ts`) supplies consumer evidence for the user's review.
  - **Idea 477** (follow-up, `ROADMAP.md` § Ideas, `ROADMAP.md:1049`): Read the Mail unread dot on a selected row in dark (`1.86:1` computed).
  - **Gap 8**, **gap 49**, **gap 69**, **gap 80**, **gap 89** (closed): Pin solid `.active` paint on `list-group-item[aria-current]`.
  - **Conflict named openly**: Keeping P6 (solid primary active row) requires an owner ruling on P5, `focus`, and ideas 475 and 476 to admit an active-surface ring token beside opt-in `.btn-danger` / `.btn-body` borders on active rows (under P3 and D-6); softening the row fill to a tint conflicts with P6 and idea 110 unless the owner reopens P6 or idea 277.
- **Addition.** Preserve P6's solid active fill and request a user ruling on P5, `focus`, and ideas 475 and 476 to admit an active-surface ring token and scoped active-row rules in `src/styles/components/_paint.scss` (`components` layer, `focus` admission alone) and `src/styles/modifiers/_contrast.scss` (`modifiers` layer): inside `.list-group-item:is(.active, [aria-current]:not([aria-current=''], [aria-current='false']))` (and solid `.text-bg-primary` / `.bg-primary` surfaces), (1) draw child `:focus-visible` rings from the admitted active-surface ring token (`focus` admission under `addition`), (2) stop `.contrast-field` from lifting `.btn-body` borders to `--bs-secondary-color` on active rows, and (3) scope resting `.btn-danger` / `.btn-body` contrasting `--bs-list-group-active-color` border edges inside `src/styles/modifiers/_contrast.scss` (or an opt-in class), keeping `src/styles/components/_paint.scss` compliant with P3 and D-6 (`addition`). Reopening idea 277 to suppress solid fill on vertical `aria-current` stands second because it contradicts P6 and gap 69.
- **Owner.** `list-group` (and `buttons`), Veneer (waits for Decision 2; coordinate with `G7`).
- **Closed when.** Proofs in `tests/src/styles/components/current.test.ts` and `tests/src/styles/modifiers/contrast.test.ts` measure `.btn-body`, `.btn-danger`, and `<a>` inside a vertical `list-group-item[aria-current="true"]` (and `.active`) at rest, hover, and keyboard focus across Default and One Half light and dark (with and without `.contrast-field` and under forced colors), all >= 3:1 against the row fill, with stock `.list-group-item.active` without child buttons unchanged.
- **Then the application drops.** `infer-pwa` (`app/browser/styles/chats.css:2-21`) and the `contrast-none` toggle in `infer-pwa` (`app/browser/components/ChatList.ts:312`).

### G5: A theme switch crossfades buttons and fields through colors that fail

- **Outcome of 2026-12-30.** Closed as gap 104. `VeneerMode` cancels each transition that its own write of `data-bs-theme` starts, and a style sheet that it adopts for the length of the write covers `::file-selector-button`, which `getAnimations()` does not list. The `data-vn-mode-switching` attribute and the style rule under Addition are not needed. A control inside a shadow tree still fades.
- **Kind.** defect.
- **Need.** Switching `data-bs-theme` between `light` and `dark` through `VeneerMode` (in `#change` and `#hold`) paints buttons, file-input buttons, and form controls in the destination mode immediately without crossfading through a low-contrast gray midpoint.
- **Wanted by.** `infer-pwa` (`app/browser/main.ts`, `app/browser/styles/components.css`, `app/browser/styles/extract.css`; `infer-pwa` record V7).
- **Nearest stock.**
  - `src/bootstrap/components/_buttons.scss:37-41`: `.btn` declares `transition: color 0.15s ease-in-out, background-color 0.15s ease-in-out, border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out`.
  - `src/bootstrap/components/_form-control.scss:19-21,70-79,94-98`: `.form-control` transitions `border-color` and `box-shadow` (`0.15s`), and `::-webkit-file-upload-button` / `::file-selector-button` transition `color`, `background-color`, `border-color`, and `box-shadow` (`0.15s`).
  - `src/browser/VeneerMode.ts:160-163,165-175` (`#hold`, line 162, and `#change`, line 169) write `this.#element.setAttribute('data-bs-theme', ...)` directly without suspending CSS transitions during the mode flip (see also `G13`, which touches the same engine).
  - Because page and card backgrounds (`bg-page`, `bg-body`) have no transition, they snap instantly while buttons and fields lag for 150 ms.
- **Evidence.**
  - Measured by the probe driving real `createVeneerMode(document.documentElement, { choice: 'light' })` against `0.0.2`, pausing active CSS transitions at midpoint (`75 ms` of `150 ms`), alongside a stock `prefers-reduced-motion: reduce` pass over the same controls:

    | Switch | Active animations | Snapped `bg-page` | `.btn-body` text vs fill (mid / settled) | `.form-control` (`contrast-field`) border vs `bg-page` (mid / settled) | Control (`prefers-reduced-motion: reduce`) animations / ratios |
    | --- | --- | --- | --- | --- | --- |
    | `light` -> `dark` | `11` | `#1c1f23` | `1.21` / `11.85` (fails 4.5:1) | `3.06` / `7.69` | `0` / `11.85` and `7.69` |
    | `dark` -> `light` | `11` | `#f8f9fa` | `1.21` / `15.43` (fails 4.5:1) | `2.46` / `6.59` (fails 3:1) | `0` / `15.43` and `6.59` |

  - Measured by `infer-pwa` (`infer-pwa` record V7): automated contrast checks after a theme toggle caught `.btn` and `.form-control` mid-fade at failing ratios until `transition: none` was added.
- **Reproduce.** Load `@orkestrel/veneer/bootstrap`, `@orkestrel/veneer/styles`, and `@orkestrel/veneer/browser`:
  ```html
  <div id="g5-wrap" class="bg-page contrast-field p-3">
    <button id="g5-btn" class="btn btn-body" type="button">Save</button>
    <button id="g5-out" class="btn btn-outline-secondary" type="button">Cancel</button>
    <input id="g5-inp" class="form-control" type="text" value="Note" />
  </div>
  ```
  ```js
  import { createVeneerMode } from '@orkestrel/veneer/browser'

  const mode = createVeneerMode(document.documentElement, { choice: 'light' })
  const controls = [
    document.getElementById('g5-btn'),
    document.getElementById('g5-out'),
    document.getElementById('g5-inp'),
  ]
  for (const control of controls) getComputedStyle(control).color
  mode.select('dark')
  for (const animation of controls.flatMap((control) => control.getAnimations())) {
    animation.pause()
    animation.currentTime = (Number(animation.effect.getComputedTiming().duration) || 150) * 0.5
  }
  ```
  - **Expected:** `0` CSS transitions run on a mode switch; text reads `>= 4.5:1` and borders read `>= 3:1` immediately after `mode.select('dark')`.
  - **Found:** `11` CSS transitions run for `150 ms`; at the `75 ms` midpoint, `.btn-body` text-on-fill collapses to `1.21:1` (switching `dark` -> `light` in the Evidence table also runs `11` transitions, collapsing `.btn-body` to `1.21:1` and `.form-control` border to `2.46:1`).
- **Workaround on 2026-12-30.** `infer-pwa` (`app/browser/styles/components.css:16-19` and `app/browser/styles/extract.css:4-6`) sets `transition: none` permanently on `.btn`, `.form-control::file-selector-button`, and `.form-control`. Cost: removes Bootstrap's hover and focus transitions permanently on every button and field, even outside a mode switch.
- **Rulings that touch it.**
  - **P1** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:92`) and **`fidelity`**: `src/bootstrap/components/_buttons.scss` and `_form-control.scss` cannot be edited.
  - **`addition`** (D-6, `ROADMAP.md` § Consistency rules, `ROADMAP.md:193`) and **D-4** (`ROADMAP.md` § Ideas, `Idea 281`, `ROADMAP.md:700`; enforced in `tests/src/styles/index.test.ts:895-947`): A rule in `src/styles` targeting `.btn` or `.form-control` alone needs an opt-in class, a `data-vn-*` attribute (`attribute` rule), or a `motion` admission; permanently stripping transitions from Bootstrap classes violates P1 and P3, and D-4 forbids `!important` outside `utilities` and on `transition` (layer order in `modifiers` or `composables` already outranks `bootstrap` without `!important`).
  - **E7**, **`attribute`**, and **`engine`**: An engine-driven transition freeze during `VeneerMode.#change` and `#hold` keeps Bootstrap's hover/focus transitions intact while eliminating crossfade frames during a mode flip.
- **Addition.** In `VeneerMode` (`src/browser/VeneerMode.ts`, browser face) paired with a narrow rule in `src/styles/modifiers/` or `src/styles/composables/` (`modifiers` or `composables` layer, registered in `ATTRIBUTE_NAMES` under `attribute`): in both `#change()` and `#hold()`, write a transient attribute (proposed `data-vn-mode-switching`) on `#element` before calling `setAttribute('data-bs-theme', ...)`, force one synchronous style flush (`void this.#element.offsetHeight` or `getComputedStyle`), and remove the attribute immediately, while `[data-vn-mode-switching] :is(.btn, .form-control, .form-select, .form-check-input, .form-control::file-selector-button) { transition: none; }` (no `!important`, which D-4 forbids outside `utilities` and on `transition`) suppresses transitions for that single frame alone. Alternative: an opt-in utility class such as `transition-none` stands second because it sacrifices hover/focus transitions permanently, and CSS alone cannot distinguish a `data-bs-theme` flip from a `:hover` or `:focus` transition.
- **Owner.** `color-modes`, Veneer (coordinate with `G13`).
- **Closed when.** `tests/src/browser/VeneerMode.test.ts` proves that `mode.select('dark')` and `mode.select('light')` leave `getAnimations()` empty (`0`) on `.btn-body`, `.btn-outline-secondary`, `.form-control`, and `::file-selector-button` across Default and One Half packs, keeping every text ratio >= 4.5:1 and border ratio >= 3:1 immediately after `select()`, while normal `:hover` and `:focus` transitions still run when not switching mode and under `prefers-reduced-motion: reduce` remain suppressed.
- **Then the application drops.** `infer-pwa` (`app/browser/styles/components.css:16-19` and `app/browser/styles/extract.css:4-6`).

### G6: No purple mark or purple text

- **Outcome of 2026-12-30.** Closed as gap 110. Purple draws a plain disc, because it states no role. `text-purple-emphasis` already served purple text.
- **Kind.** missing part (partial; purple emphasis text and unkeyed purple dots already ship).
- **Need.** A purple status mark (`status-dot-purple` and `data-vn-tone="purple"`) matching Bootstrap's eight role keys, and clear guidance or a class for purple text.
- **Wanted by.** `brokerage` (`app/vue/components/BarBrowse.vue`, `app/vue/components/TurnSteps.vue`; `brokerage` record 73).
- **Nearest stock.**
  - `src/styles/utilities/_colors.scss:1-20` ships `.bg-purple-subtle`, `.border-purple-subtle`, and `.text-purple-emphasis` (reading `--vn-purple-text-emphasis`). It ships no `.text-purple`, `.bg-purple`, or `.border-purple`.
  - `src/styles/components/_status.scss:12` sets `background-color: var(--vn-status-color, currentColor);` with default circle mask. Because it falls back to `currentColor`, `<span class="status-dot text-purple-emphasis">` already draws a masked purple dot in every pack and mode.
  - `src/styles/modifiers/_status.scss:54-113` (with `$glyphs` at `src/styles/modifiers/_status.scss:14-44`) loops over `map.keys(maps.$theme-colors)` (Bootstrap's 8 keys alone), so it emits no `.status-dot-purple` (no distinct purple glyph, no subtle-surface adjustment), emits no `[data-vn-tone='purple']`, and omits `[class~='bg-purple-subtle']` from `$tints` (`src/styles/modifiers/_status.scss:49-52`).
  - Raw `--bs-purple` (`#6f42c1`, `src/bootstrap/_tokens.scss:23`) reads `2.37:1` on Default dark `--bs-body-bg` (`#212529`), whereas `--vn-purple-text-emphasis` (`text-purple-emphasis`) clears 4.5:1 in every pack and mode.
- **Evidence.**
  - Measured by the probe against `0.0.2`:

    | Pack and mode | `.text-purple` exists? | `.status-dot-purple` exists? | `data-vn-tone="purple"` bg | `.status-dot.text-purple-emphasis` bg / mask | Raw `--bs-purple` on body | Shipped `.text-purple-emphasis` on body |
    | --- | --- | --- | --- | --- | --- | --- |
    | Default light | no (matches body) | no (matches body) | transparent | `#2c1a4d` / masked | `#6f42c1` (`6.51`) | `#2c1a4d` (`15.42`) |
    | Default dark | no | no | transparent | `#a98eda` / masked | `#6f42c1` (`2.37`, fails) | `#a98eda` (`5.56`) |
    | One Half light | no | no | transparent | `#9e249c` / masked | `#a626a4` (`5.86`) | `#9e249c` (`6.31`) |
    | One Half dark | no | no | transparent | `#d49ae6` / masked | `#c678dd` (`4.75`) | `#d49ae6` (`6.38`) |
    | Control: `.text-primary` / `.status-dot-primary` / `data-vn-tone="primary"` | exists | exists (`#0d6efd`, masked) | `#cfe2ff` | — | — | — |

  - Measured by `brokerage` (`brokerage` record 73): inspected the built styles sheet (`src/styles/modifiers/_status.scss:54-113` and `src/styles/utilities/_colors.scss:1-20`) and confirmed absence of `.status-dot-purple` and `.text-purple`.
- **Reproduce.** Load `@orkestrel/veneer/bootstrap`, `@orkestrel/veneer/styles`, and `@orkestrel/veneer/onehalf`:
  ```html
  <div id="g6-scope" data-vn-theme="onehalf" data-bs-theme="light" class="bg-body text-body p-2">
    <span id="g6-dot-purple" class="status-dot status-dot-purple"></span>
    <p id="g6-tone-purple" data-vn-tone="purple"><span class="status-dot"></span><span>Draft</span></p>
    <span id="g6-dot-emph" class="status-dot text-purple-emphasis"></span>
  </div>
  ```
  - **Expected:** Purple dot with keyed glyph and subtle-purple toned status line.
  - **Found:** `.status-dot-purple` falls back to body ink (`#383a42`) and `[data-vn-tone="purple"]` stays transparent (`#000000@0.00`); by contrast, `.status-dot.text-purple-emphasis` renders a masked purple circle (`#9e249c` in One Half light) without a distinct purple glyph or `data-vn-tone="purple"` support.
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/components/TurnSteps.vue`) composes `bg-purple-subtle text-purple-emphasis border-purple-subtle` on icon tiles and badges, and cannot use `status-dot-purple` or `data-vn-tone="purple"` for purple status rows; where it needs a bare dot it must combine `status-dot text-purple-emphasis` (or fall back to another role key). Cost: purple status lines and marks cannot use `writeStatus(..., 'purple')` or keyed status dots.
- **Rulings that touch it.**
  - **P3**, **`class`**, **`token`**, **`pack`**, and **idea 25**: Veneer already ships `--vn-purple-text-emphasis`, `--vn-purple-bg-subtle`, and `--vn-purple-border-subtle` across Default, One Half, and `highcontrast` packs (`guides/veneer.md` § Purple and the page color notes "No solid fill, button, badge, or link class ships in purple").
  - **E7** and `tests/fixtures/matrices/status.md`: Adding a purple tone extends `VeneerTone` (`src/browser/types.ts`) and the status matrix.
- **Addition.** Extend `src/styles/modifiers/_status.scss` (`modifiers` layer) to emit `.status-dot-purple` (reading `--vn-purple-text-emphasis` on both plain and subtle surfaces, matching `light`/`dark`'s single-part emphasis pattern so it clears 3:1 in Default dark where `--bs-purple` fails at `2.37:1`, with a distinct Bootstrap Icons glyph), emit `[data-vn-tone='purple']` (reading `--vn-purple-text-emphasis` and `--vn-purple-bg-subtle`), and add `[class~='bg-purple-subtle']` to `$tints`. Keep `.text-purple-emphasis` as the sole purple text class and refuse `.text-purple` (which stands second because raw `--bs-purple` reads `2.37:1` on Default dark body and would fail 4.5:1 text contrast).
- **Owner.** `status-dots` (and `colors`), Veneer.
- **Closed when.** `tests/src/styles/modifiers/status.test.ts` and `tests/fixtures/matrices/status.md` prove `.status-dot-purple`, `data-vn-tone="purple"`, and keyed dots inside `bg-purple-subtle` across Default, One Half, and `highcontrast` light and dark plus forced colors (>= 4.5:1 words, >= 3:1 dot), and `CLASS_NAMES.veneer` / `guides/veneer.md` § Status marks and keycaps match.
- **Then the application drops.** Its workaround of avoiding purple on status marks or substituting `status-dot text-purple-emphasis` without a keyed glyph or tone.

### G7: `steps` draws a horizontal list alone

- **Outcome of 2026-12-30.** Closed as gap 111. The equal widths alone stay with `list-group-horizontal`. It adds no class.
- **Kind.** missing part (with an explicit P6 design constraint on vertical current paint).
- **Need.** An always-vertical ordered step list (`ol.list-group.list-group-numbered.steps` with no `list-group-horizontal*` class) receives `.steps`'s completed check mark, muted upcoming steps, and invalid danger paint.
- **Wanted by.** `brokerage` (`app/vue/components/TurnSteps.vue`; `brokerage` record 71).
- **Nearest stock.**
  - `src/styles/components/_steps.scss:4-49` nests every `.steps` rule under `.list-group-numbered.steps:is(.list-group-horizontal, .list-group-horizontal-sm, .list-group-horizontal-md, .list-group-horizontal-lg, .list-group-horizontal-xl, .list-group-horizontal-xxl)`.
  - Without one of the six `list-group-horizontal*` classes, an `<ol class="list-group list-group-numbered steps">` matches none of `_steps.scss` (no completed `check2` mask on preceding `li`, no `--bs-secondary-color` on upcoming steps, no danger triad on `aria-invalid="true"`).
  - By contrast, `.list-group-item[aria-current="step"]` still receives solid `--bs-primary` fill from `src/styles/components/_current.scss:39-44`, even without `list-group-horizontal*`.
  - A responsive `.list-group-horizontal-md.steps` already stacks vertically under 768 px with all `.steps` styling intact, yet switches horizontal from 768 px up; no class keeps `.steps` vertical at desktop widths.
- **Evidence.**
  - Measured by the probe against `0.0.2` at 390 px in Default light:

    | Markup | `flex-direction` | Done step `::after` check | Current step bg | Upcoming step color | Invalid step bg |
    | --- | --- | --- | --- | --- | --- |
    | `list-group list-group-numbered steps` (vertical) | `column` | `false` | `#0d6efd` (from `_current.scss`) | `#212529` (not dimmed) | `#ffffff` (no danger) |
    | `list-group list-group-numbered list-group-horizontal-md steps` (at 390 px) | `column` | `true` | `#0d6efd` | `#212529@0.75` | `#f8d7da` |
    | Control: `list-group list-group-numbered list-group-horizontal steps` | `row` | `true` | `#0d6efd` | `#212529@0.75` | `#f8d7da` |

  - Measured by `brokerage` (`brokerage` record 71): inspected the built styles sheet (`src/styles/components/_steps.scss:4-49`) and confirmed the `:is(.list-group-horizontal, ...)` gate excludes vertical `steps`.
- **Reproduce.** Load `@orkestrel/veneer/bootstrap` and `@orkestrel/veneer/styles`:
  ```html
  <div data-bs-theme="light" class="bg-body p-2">
    <ol id="g7-steps" class="list-group list-group-numbered steps">
      <li id="g7-done" class="list-group-item">Done</li>
      <li id="g7-cur" class="list-group-item" aria-current="step">Current</li>
      <li id="g7-next" class="list-group-item">Next</li>
      <li id="g7-inv" class="list-group-item" aria-invalid="true">Fault</li>
    </ol>
  </div>
  ```
  - **Expected:** Done carries the `check2` mask on `::after`, Next dims to `--bs-secondary-color`, and Fault paints danger subtle/emphasis (`#f8d7da`).
  - **Found:** Only Current paints (`#0d6efd` from `_current.scss`); Done has no `::after` check mask (`false`), Next stays `#212529`, and Fault stays `#ffffff`.
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/components/TurnSteps.vue`) abandons `.list-group.steps` and builds an `<ol class="list-unstyled">` with disclosure buttons and status badges. Cost: duplicates completed/current/upcoming/error step presentation outside Veneer's `.steps` contract.
- **Rulings that touch it.**
  - **P6** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:106`), **gap 8**, **gap 69**, and **gap 80** (closed): Pin solid `.active` paint on `aria-current="step"` in `steps` (both vertical at 390 px and horizontal at 1280 px).
  - **Idea 23** (declined): Keeps plural `.steps` name.
  - **Idea 277** (declined, `ROADMAP.md` § Ideas, `ROADMAP.md:696`): Opt-in class for ARIA state paint without solid fill.
  - **Conflict named openly**: `brokerage` record 71 wanted both always-vertical `.steps` and a non-solid current row in its disclosure list; lifting the horizontal gate in `_steps.scss` serves always-vertical `.steps`, while keeping solid primary current paint as P6 and gap 69 require. A vertical collapsible trace list where the running step carries nested body content and controls does not fit solid primary active paint (see `G4`) unless it uses `timeline` or P6/idea 277 is reopened.
- **Addition.** In `src/styles/components/_steps.scss:4-49` (`components` layer), keep `> .list-group-item { flex: 1 1 0; }` (`src/styles/components/_steps.scss:12-14`) gated on `:is(.list-group-horizontal, ...)` so vertical items do not collapse their flex basis, and relax the outer selector on button baseline alignment, completed `::after` check marks, secondary upcoming color, and `aria-invalid` danger paint to `.list-group-numbered.steps` (horizontal sibling-seam rules live in `src/styles/components/_current.scss:51-76`). Adding a separate `steps-vertical` class stands second because `.list-group` is vertical by default in Bootstrap and `.steps` already renders vertically under `list-group-horizontal-md` under 768 px.
- **Owner.** `steps-timeline`, Veneer (waits for Decision 2; coordinate with `G4`).
- **Closed when.** `tests/src/styles/components/steps.test.ts` and `tests/src/styles/components/current.test.ts` prove `.list-group.list-group-numbered.steps` (with no `list-group-horizontal*`) at 390 px and 1280 px in Default and One Half light and dark plus forced colors: completed check mask (`>= 3:1`), current solid `.active` paint, upcoming secondary color (`>= 4.5:1`), invalid danger triad, and direct-child button baseline alignment, with horizontal `steps` unchanged.
- **Then the application drops.** Custom step-state styling in `brokerage` (`app/vue/components/TurnSteps.vue`) if it adopts vertical `.list-group.list-group-numbered.steps` (note: if `TurnSteps.vue` requires expandable rows without solid primary fill, it stays on `timeline` or disclosure markup under P6).

### G8: `max-lh-6` counts the padding of a field

- **Outcome of 2026-12-30.** Served, and nothing is built. The control under Evidence shows six whole lines at 390 px: a `form-control` frame holds the padding and the border, and the text area inside takes `p-0 border-0 max-lh-6 field-sizing-content`, as `guides/veneer.md` § Growing text area states. The focus outline marks the inner field, and idea 512 stays deferred.
- **Kind.** missing part / design question (stands in part: the outer-frame pattern serves unclipped six-line capping, while an unscripted `.form-control` wrapper draws no `:focus-within` ring on inner `<textarea>` focus — idea 512).
- **Need.** A growing `textarea` capped at six visible lines shows all six lines before scrolling, without clipping the sixth line by the field's own vertical padding and border.
- **Wanted by.** `brokerage` (`app/vue/components/TurnField.vue`; `brokerage` record 66).
- **Nearest stock.**
  - `src/styles/utilities/_text.scss:35-39`: `.max-lh-6 { max-height: 6lh; }`.
  - `src/bootstrap/_reset.scss:4-8` sets `box-sizing: border-box` on `*`, and `src/bootstrap/components/_form-control.scss:7` gives `.form-control` `0.375rem` top/bottom padding (`12 px`) and `1 px` top/bottom border (`2 px`).
  - Under `border-box`, `max-height: 6lh` (`144 px` at `16 px * 1.5`) caps the outer border box, leaving `130 px` (`5.42` lines) on a stock `.form-control` and `128 px` (`5.33` lines) on a borderless `py-2` textarea.
  - `guides/veneer.md` § Line cap (`guides/veneer.md:10442-10463`, padding rule at `guides/veneer.md:10455-10456`) and § Growing text area (`guides/veneer.md:10551-10577`) already document this exact constraint and ship the outer-frame pattern: place `form-control` (with its padding and border) on a wrapping `<div>`, and put `p-0 border-0 bg-transparent min-lh-2 max-lh-6 field-sizing-content resize-none` on the inner `<textarea>` (noting the focus ring hugs the inner field until idea 512 lands).
- **Evidence.**
  - Measured by the probe against `0.0.2` at 390 px with 6 lines of text (`line-height: 24 px`):

    | Markup | `box-sizing` | `padY` / `borderY` | `max-height` | `clientHeight` | `scrollHeight` | Clipped |
    | --- | --- | --- | --- | --- | --- | --- |
    | `<textarea class="form-control field-sizing-content max-lh-6">` | `border-box` | `12 px` / `2 px` | `144 px` | `142 px` | `156 px` | `14 px` |
    | `<textarea class="form-control border-0 field-sizing-content max-lh-6 py-2">` | `border-box` | `16 px` / `0 px` | `144 px` | `144 px` | `160 px` | `16 px` |
    | Control: `<div class="form-control"><textarea class="... p-0 border-0 max-lh-6 field-sizing-content">` | `border-box` | `0 px` / `0 px` | `144 px` | `144 px` | `144 px` | `0 px` |

  - Measured by `brokerage` (`brokerage` record 66): reported `max-lh-6` on a padded `border-box` textarea capped under six whole lines (and note `brokerage` `app/vue/components/TurnField.vue:48-59`, class at line 51, later adopted a framed `<form>` with `max-lh-6`, yet kept `py-2` on the `<textarea>`, leaving 16 px clipped under `md`).
- **Reproduce.** Load `@orkestrel/veneer/bootstrap` and `@orkestrel/veneer/styles` at `390 px` width:
  ```html
  <div data-bs-theme="light" class="bg-body p-2">
    <textarea id="g8-plain" class="form-control field-sizing-content resize-none max-lh-6"></textarea>
    <div class="form-control mt-2">
      <textarea id="g8-framed" class="d-block w-100 min-lh-1 max-lh-6 p-0 border-0 bg-transparent resize-none field-sizing-content"></textarea>
    </div>
  </div>
  ```
  ```js
  const sixLines = 'Line 1\nLine 2\nLine 3\nLine 4\nLine 5\nLine 6'
  document.getElementById('g8-plain').value = sixLines
  document.getElementById('g8-framed').value = sixLines
  ```
  - **Expected:** For six visible lines, `scrollHeight === clientHeight`.
  - **Found:** On the direct `.form-control`, `clientHeight = 142 px` and `scrollHeight = 156 px` (`14 px` clipped); inside the outer `<div class="form-control">` frame with `p-0 border-0`, `clientHeight = 144 px` and `scrollHeight = 144 px` (`0 px` clipped).
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/components/TurnField.vue:48-59`, line 51) already dropped its earlier JS line counter (`countFieldLines` / `TURN_FIELD_LINES` named in `brokerage` record 66) and uses `field-sizing-content resize-none min-lh-1 max-lh-6`, keeping `py-2 py-md-1` on the `<textarea>` itself (which still clips 16 px under `md` and 8 px from `md` up). Cost: sixth line scrolls slightly early until vertical padding moves from the `<textarea>` to its outer wrapper.
- **Rulings that touch it.**
  - **B1** (`ROADMAP.md` § Tenets → Bootstrap, `ROADMAP.md:76-81`) and **P1** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:92`): `box-sizing: border-box` is Bootstrap Reboot and cannot change globally.
  - **Idea 512** (deferred, `ROADMAP.md` § Ideas, `ROADMAP.md:1092`): Notes that Veneer's own Growing textarea specimen puts padding and border on an outer `form-control` wrapper specifically because `max-lh-N` counts padding and border, and defers a dedicated focus-within wrapper class until a consumer wants a framed field without `.tags`.
  - **`class`** and **P4**: `max-lh-N` is a single-property `max-height` utility in `utilities`.
- **Addition.** No change to `.max-lh-6` itself is needed when the documented outer-frame pattern (`guides/veneer.md` § Growing text area) holds the padding and border; if a single-element padded field must cap by content lines without a wrapper, the smallest addition is a `box-sizing` opt-in utility (proposed `box-content` setting `box-sizing: content-box`, `utilities` layer) or adding `max-lh-6` to a padding-free inner textarea paired with idea 512's focus-within wrapper (`components` layer). Changing `.max-lh-6` to force `box-sizing: content-box` stands second because it silently changes width sizing (`w-100` + horizontal padding would overflow its container).
- **Owner.** `form-controls` (and `text`), Veneer.
- **Closed when.** Either idea 512's framed-field `:focus-within` wrapper lands and proves six whole unclipped lines with outer focus ring at 390 px and 1280 px in Default and One Half light and dark plus forced colors, or the owner confirms that the documented outer-frame pattern (`guides/veneer.md` § Growing text area) with an inner focus outline settles `G8` and keeps idea 512 deferred.
- **Then the application drops.** Vertical padding (`py-2 py-md-1`) on the inner `<textarea>` in `brokerage` (`app/vue/components/TurnField.vue:51`), moving that padding onto its framing parent.

### G9: No max-height of the viewport less an offset

- **Outcome of 2026-12-30.** Closed as gap 112. The class reads `svh`, so gap 2 and its device reading do not hold it. Set `--vn-svh-offset` on the element that carries the class, because the class itself starts the token at `0px`. The class has no least size and no fixed cap beside the offset: write those in a rule of the page.
- **Kind.** missing part.
- **Need.** A scrollable panel, popup, or disclosure whose `max-height` fills the remaining dynamic viewport less a configurable offset (`calc(100dvh - OFFSET)` with an optional floor), without forcing `position: sticky`.
- **Wanted by.** Two applications: `brokerage` (`app/vue/components/BarBrowse.vue`, `app/vue/styles/frame.css`; `brokerage` record 63) and `infer-pwa` (`app/browser/pages/ChatPage.ts`, `app/browser/styles/chat.css:41,61`).
- **Nearest stock.**
  - `src/styles/utilities/_sizing.scss:6-11,23-51` ships only fixed fractions `svh-{25,50,75,100}` and `max-svh-{25,50,75,100}` (and responsive breakpoint variants). None uses `dvh` or subtracts an offset.
  - `src/styles/modifiers/_sticky.scss:51-69` ships `.sticky-below`, which sets `max-height: calc(100svh - var(--vn-sticky-size))`, yet binds it to `position: sticky`, `top: var(--vn-sticky-size)`, and `VeneerSticky`'s root `--vn-sticky-size` (unusable on an absolutely positioned dropdown or a disclosure inside a flex column).
  - `src/styles/components/_popover.scss` `.popover-scrollable` caps popovers through anchor positioning, not general scroll regions or disclosures.
- **Evidence.**
  - Measured by the probe against `0.0.2`:

    | Viewport and panel `top` | `.max-svh-50` height / overflow | `.max-svh-75` height / overflow | Control: stock `.sticky-below` + `VeneerSticky` |
    | --- | --- | --- | --- |
    | `1366 × 650` (`top = 260 px`) | `325 px` / `0 px` (`65 px` unused) | `488 px` / `98 px` overflow | `position: sticky`, `max-height: 390 px`, `390 px` / `0 px` overflow |
    | `844 × 390` (`top = 120 px`) | `195 px` / `0 px` (`75 px` unused) | `293 px` / `23 px` overflow | `position: sticky`, `max-height: 270 px`, `270 px` / `0 px` overflow |

  - Measured by `brokerage` (`brokerage` record 63): fixed `max-svh-*` either overflowed short desktop (`650 px`) and landscape phone (`390 px`) viewports or left panels too short on tall desktops; `brokerage` (`app/vue/styles/frame.css:48-54`) sets `.mh-rest` (`max(12rem, calc(100dvh - clamp(18.5rem, 14.75rem + 16vw, 24rem)))`) and `.mh-hand` (`max(12rem, calc(100dvh - 13rem))`).
  - Measured by `infer-pwa` (`app/browser/styles/chat.css:41,61`): sets `max-block-size: max(40dvh, 100dvh - 20rem)` (desktop) and `max(28dvh, 100dvh - 34rem)` (phone) on scrollable reasoning disclosures.
- **Reproduce.** Load `@orkestrel/veneer/bootstrap` and `@orkestrel/veneer/styles` at viewport `844 × 390`:
  ```html
  <div id="g9-panel" class="max-svh-75 overflow-auto border" style="position: fixed; top: 120px; left: 0; width: 300px;">
    <div style="height: 600px;"></div>
  </div>
  ```
  - **Expected:** Panel fits inside the `390 px` viewport without clipping off the bottom.
  - **Found:** Panel stands `293 px` tall (`bottom = 413 px`), overflowing the `390 px` viewport bottom by `23 px`.
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/styles/frame.css:48-54`) writes `.mh-rest` and `.mh-hand`; `infer-pwa` (`app/browser/styles/chat.css:41,61`) writes `max-block-size: max(40dvh, 100dvh - 20rem)` and `max(28dvh, 100dvh - 34rem)`. Cost: bespoke viewport-math classes repeated across applications.
- **Rulings that touch it.**
  - **Gap 2** (open, deferral Q10): `dvh-100` and `max-dvh-100` in `utilities`, deferred for a physical-device reading because desktop Chromium does not distinguish `dvh` from `vh`. Note: `calc(100svh - ...)` vs `calc(100dvh - ...)` shares Q10's device-verification question for the `dvh` unit.
  - **P7** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:107-113`): Scroll region sizing without invented visual chrome.
  - **P8** (`ROADMAP.md` § Tenets → Paint, `ROADMAP.md:114`) and **`token`** / **`class`**: Customization passes through a CSS custom property on the host or scope.
- **Addition.** Add one utility class in `src/styles/utilities/_sizing.scss` (`utilities` layer, proposed name `max-dvh-offset` or `max-svh-offset`) reading a registered host token (proposed `--vn-viewport-offset: 0px` and optional `--vn-viewport-min: 0px`) as `max-block-size: max(var(--vn-viewport-min, 0px), calc(100dvh - var(--vn-viewport-offset, 0px)))`, decoupled from `position: sticky`. Adding a fixed ladder of classes (`max-dvh-minus-8`, `-13`, `-20`, `-34`) stands second because each layout's chrome height is application-specific and P8 favors one custom property over a sparse utility ladder.
- **Owner.** `sizing`, Veneer (coordinate with gap 2 / deferral Q10 for `dvh`).
- **Closed when.** `tests/src/styles/utilities/sizing.test.ts` proves the class at `1366 × 650`, `844 × 390`, and `390 × 844` with default offset (`0px`), custom `--vn-viewport-offset`, and `--vn-viewport-min` floor, confirming `0 px` viewport overflow and no `position: sticky` side effect, plus device verification under gap 2 / Q10 if using `dvh`.
- **Then the application drops.** `.mh-rest` and `.mh-hand` in `brokerage` (`app/vue/styles/frame.css:48-54`) and the `max-block-size` viewport formulas in `infer-pwa` (`app/browser/styles/chat.css:41,61`), keeping only their `--vn-viewport-offset` / `--vn-viewport-min` token values.

### G10: No responsive font-size utilities, and no 44-pixel touch size in both directions

- **Outcome of 2026-12-30.** Closed as gap 113. Settled by decision 4: `hit-area` stays at 24px, and `touch-target` is a class of its own.
- **Kind.** missing part (two related utilities; `G17` covers the sibling `VeneerAttach` remove button from `infer-pwa` record V1).
- **Need.** (a) Responsive font-size utilities (`fs-{bp}-{1..6}`) so an input or heading can step its type size across breakpoints (for example, keeping `1rem` at 320 px so a search placeholder fits and stepping up to `fs-sm-5` at 576 px, or holding `fs-5` on phones and stepping down to `fs-sm-6` from `sm` up); and (b) a 44 px minimum touch-target utility in both inline and block directions for narrow icon buttons and mobile rows.
- **Wanted by.** `brokerage` (`app/vue/components/BarField.vue`, `app/vue/styles/frame.css`, `tests/app/vue/components/BarBrowse.test.ts`; `brokerage` record 70) and `infer-pwa` (`app/browser/styles/components.css:21-28,35-39`, `app/browser/styles/chats.css:24-27`; for `infer-pwa` record V1 on `VeneerAttach`, see `G17`).
- **Nearest stock.**
  - Responsive font size: `src/bootstrap/_utilities.scss:672-689` emits `.fs-1` through `.fs-6` with no `responsive: true` flag, and `src/styles/utilities/_text.scss` adds no `fs-{bp}-*`. `src/styles/components/_touch.scss` `.form-touch` lifts `-sm` fields to `1rem` under `(pointer: coarse)`, yet provides no responsive `fs-{bp}-{1..6}` scale across breakpoints.
  - 44 px touch size: `src/styles/utilities/_sizing.scss:14-20,69-73,94-106` ships `min-w-12` (`12rem`) up to `min-w-36` for table columns and `.hit-area` (`src/styles/utilities/_sizing.scss:94-106`), whose `::after` floors hit area at `24 × 24 px` (WCAG 2.2 AA minimum), not `44 × 44 px` (phone thumb target). H16's recipe `lh-lg py-2 py-md-1` reaches 48 px height on a button yet leaves a narrow icon button at `27 px` width.
  - Engine sibling (`G17`): `VeneerAttach.#build()` (`src/browser/VeneerAttach.ts:419-435`) creates `<button type="button" class="btn-close">` at `24 × 24 px` (`infer-pwa` record V1); see `G17` for the engine-owned surface treatment.
- **Evidence.**
  - Measured by the probe against `0.0.2`:

    | Subject | Width 390 px | Width 576 px (`sm`) | Control |
    | --- | --- | --- | --- |
    | `<input class="form-control fs-5 fs-sm-6">` `font-size` | `20 px` | `20 px` (`fs-sm-6` absent) | `.p-1.p-sm-3` `padding-top`: `4 px` -> `16 px` |
    | Borderless icon button `.btn.lh-lg.py-2.px-2.hit-area` box | `27 × 48 px` (`width < 44 px`) | — | Stock labeled `.btn.lh-lg.py-2.px-2`: `53 × 48 px` |
    | `.hit-area ::after` computed box on that icon button | `26.59 × 48 px` (floors at `24 px`, not `44 px`) | — | Stock `[data-vn-palette] .chip-remove::before`: `44 × 44 px` |
    | Sibling (`G17`): `VeneerAttach` `[data-vn-files] .btn-close` | `24 × 24 px` (`< 44 px` both ways) | — | — |

  - Measured by `brokerage` (`brokerage` record 70): borderless icon button at 390 px measured narrower than 44 px without `.min-w-touch`; `fs-5` at 320 px cut "Search or ask" and `fs-sm-5` did not exist.
  - Measured by `infer-pwa` (`app/browser/styles/components.css:21-28,35-39`, `app/browser/styles/chats.css:24-27`): `.btn` (`min-block-size: var(--app-target-size)`, stepped down on `.btn-sm` from `992px` at lines 35–39) and mobile list-row links required `2.75rem` overrides to hold 44 px targets (and see `G17` for `infer-pwa` record V1).
- **Reproduce.** Load `@orkestrel/veneer/bootstrap` and `@orkestrel/veneer/styles`, and measure at `390 px` and `576 px` viewport widths:
  ```html
  <div data-bs-theme="light" class="bg-body p-2">
    <input id="g10-fs" class="form-control fs-5 fs-sm-6" type="text" value="Search" />
    <button id="g10-btn" type="button" class="btn lh-lg py-2 px-2 border-0 hit-area">+</button>
  </div>
  ```
  - **Expected:** `fs-sm-6` steps the input from `20 px` at `390 px` to `16 px` at `576 px`, and the icon button reaches `44 px` width at `390 px`.
  - **Found:** `font-size` stays `20 px` at both `390 px` and `576 px`, and the icon button measures `27 × 48 px` (`width = 27 px`).
- **Workaround on 2026-12-30.**
  - `brokerage` (`app/vue/styles/frame.css:56-66`) defines `@media (min-width: 576px) { .fs-sm-5 { font-size: 1.25rem !important; } }` and `@media (max-width: 767.98px) { .min-w-touch { min-width: 2.75rem; } }`.
  - `infer-pwa` (`app/browser/styles/components.css:21-28,35-39`, `app/browser/styles/chats.css:24-27`) sets `min-block-size: var(--app-target-size)` (`2.75rem`) on `.btn` (stepped down on `.btn-sm` from `992px`) and mobile list-row links (for `[data-vn-files] .btn-close`, see `G17`). Cost: repeated responsive font-size and 44 px target rules across both applications.
- **Rulings that touch it.**
  - **H16** (`ROADMAP.md` § Tenets → Showcase, `ROADMAP.md:160`): Keeps Bootstrap's control sizes on example pages with `24 px` as the WCAG AA floor, holding 44 px only where a proof states it, and prescribes `lh-lg py-2 py-md-1` for thumb height (covering height alone, not width).
  - **Idea 130** (deferred, `ROADMAP.md` § Ideas, `ROADMAP.md:684`): Global density scale is deferred; the entry explicitly notes "a coarse-pointer target floor is the smaller first question".
  - **Gap 91** (closed `min-w-N` column floors) and **gap 94** (closed `hit-area` 24 px).
  - **P1**, **P4**, **P8**, **B8**, and **`class`**: Responsive `fs-{bp}-{1..6}` and a 44 px touch-target utility belong in `src/styles/utilities/`; Veneer ships no right-to-left sheet (B8) and writes logical properties (`min-inline-size`, `min-block-size`).
- **Addition.** Two small, separable utilities (coordinate touch-target sizing with `G17`):
  1. Emit responsive `fs-{bp}-{1..6}` in `src/styles/utilities/_text.scss` (`utilities` layer, reading Bootstrap's `$font-sizes` map from `src/bootstrap/_maps.scss` per `boundary`).
  2. Add a 44 px two-axis touch-target utility in `src/styles/utilities/_sizing.scss` (`utilities` layer, proposed `touch-target` or `hit-area-lg` — either `min-inline-size: 2.75rem; min-block-size: 2.75rem` for box-sizing buttons or `::after` `max(100%, 44px)` matching `hit-area`).
  Global density tokens (idea 130) stand second as larger than the need.
- **Owner.** `text` and `sizing`, Veneer (waits for Decision 4 on the 44 px utility; `fs-{bp}-{1..6}` waits for Checkpoint A; coordinate with `G17`).
- **Closed when.** `tests/src/styles/utilities/text.test.ts` proves `fs-{bp}-{1..6}` across every Bootstrap breakpoint, and `tests/src/styles/utilities/sizing.test.ts` proves the 44 px touch utility in both inline and block directions at 390 px and 1280 px in Default and One Half light and dark plus forced colors.
- **Then the application drops.** `.fs-sm-5` and `.min-w-touch` in `brokerage` (`app/vue/styles/frame.css:56-66`) and mobile 44 px target overrides in `infer-pwa` (`app/browser/styles/components.css:21-28,35-39` and `app/browser/styles/chats.css:24-27`).

### G11: No class for `white-space: pre-wrap`, and none that asks for a fine pointer

- **Outcome of 2026-12-30.** Closed as gap 114. Idea 532 is built.
- **Kind.** missing part (and reopens deferred **idea 532**).
- **Need.** (a) A text utility for `white-space: pre-wrap` so user-typed multi-line text preserves its line breaks while still wrapping long lines; and (b) a responsive/media display utility keyed on `@media (pointer: fine)` (or `(hover: hover) and (pointer: fine)`) so keyboard-shortcut hints such as Shift+Enter show only where a hardware pointer/keyboard is present rather than guessing by viewport width.
- **Wanted by.** `infer-pwa` (`app/browser/pages/ChatPage.ts:603-607`, `app/browser/styles/components.css:66-68`; `infer-pwa` record V6).
- **Nearest stock.**
  - `src/bootstrap/_utilities.scss:748-755` emits only `.text-wrap` (`white-space: normal`) and `.text-nowrap` (`white-space: nowrap`). `src/styles/utilities/_text.scss` adds no `pre-wrap` utility.
  - `src/styles/components/_touch.scss` uses `@media (pointer: coarse)` for small form font-size, and `src/styles/components/_flush.scss:14` uses `@media (hover: hover)` for flush-field hover boxes; no utility in `src/styles/utilities/` hides or shows an element by `(pointer: fine)`.
- **Evidence.**
  - Measured by the probe against `0.0.2`:

    | Subject | Computed `white-space` | Rendered height (`Alpha\nBeta`) | Media query count across loaded Veneer sheets |
    | --- | --- | --- | --- |
    | `.text-wrap` | `normal` | `24 px` (1 line) | — |
    | `.text-nowrap` | `nowrap` | `24 px` (1 line) | — |
    | `.text-prewrap` (unshipped) | `normal` | `24 px` (1 line) | — |
    | Control: stock `<pre>` | `pre` | `42 px` (2 lines) | — |
    | `@media (pointer: fine)` rules | — | — | `0` |
    | Control: `@media (pointer: coarse)` / `(hover: hover)` rules | — | — | `4` / `4` |

  - Measured by `infer-pwa` (`infer-pwa` record V6): `app/browser/pages/ChatPage.ts` needed `.text-prewrap` for user messages and fell back to `d-none d-md-block` for its keyboard hint (hiding the hint on narrow desktop panes and showing it on landscape tablets without a hardware keyboard).
- **Reproduce.** Load `@orkestrel/veneer/bootstrap` and `@orkestrel/veneer/styles`:
  ```html
  <div class="bg-body p-2">
    <p id="g11-wrap" class="text-wrap mb-0">Alpha&#10;Beta</p>
    <p id="g11-prewrap" class="text-prewrap mb-0">Alpha&#10;Beta</p>
  </div>
  ```
  - **Expected:** A `white-space: pre-wrap` utility preserves the line break (`48 px`, 2 lines), and loaded sheets ship a `(pointer: fine)` visibility utility.
  - **Found:** Both `.text-wrap` and unshipped `.text-prewrap` compute `white-space: normal` at `24 px` height (newline collapsed), and `0` `@media (pointer: fine)` rules match across the loaded stylesheets.
- **Workaround on 2026-12-30.** `infer-pwa` (`app/browser/styles/components.css:66-68`) defines `.text-prewrap { white-space: pre-wrap; }` (and `app/browser/styles/chat.css:19-21` resets `pre { white-space: pre; }` inside it), while `infer-pwa` (`app/browser/pages/ChatPage.ts:603-607`) uses `d-none d-md-block` as an imprecise proxy for fine pointer. Cost: app CSS for a single-property text utility plus wrong hint visibility on narrow desktop windows and wide tablets.
- **Rulings that touch it.**
  - **Idea 532** (deferred, `ROADMAP.md` § Ideas, `ROADMAP.md:1112`): "Add a class for `white-space: pre-wrap`. Reason: No specimen writes the declaration, and Bootstrap has no name for it. Reopen when: A page shows text whose line breaks a person typed." **Trigger met** by `infer-pwa` (`app/browser/pages/ChatPage.ts`).
  - **P4**, **`class`**, and **gap 58** (closed `stageMedia` `pointer` axis in `@orkestrel/test/browser`): Single-property utilities belong in `src/styles/utilities/`, and the test harness already emulates `pointer: fine` vs `pointer: coarse`.
- **Addition.** (1) Add a `white-space: pre-wrap` utility (proposed `text-pre-wrap` or `text-prewrap`, `utilities` layer) in `src/styles/utilities/_text.scss`, and consider its companion `text-pre` (`white-space: pre`, see Candidate `C5`). (2) Add pointer-media visibility utilities in `src/styles/utilities/_display.scss` (`utilities` layer, proposed `d-fine-block` / `d-fine-inline` or `pointer-fine-only` hiding under `@media not (pointer: fine)`), following Bootstrap's `d-print-*` precedent. Relying on `d-none d-md-block` stands second because viewport width does not identify input modality.
- **Owner.** `text` and `display`, Veneer.
- **Closed when.** `tests/src/styles/utilities/text.test.ts` proves `pre-wrap` preserves embedded `\n` (`2` lines) while wrapping long unbroken lines inside a 390 px container (beside `.text-wrap` control), and `tests/src/styles/utilities/display.test.ts` proves the fine-pointer utility shows under `stageMedia({ pointer: 'fine' })` and hides under `stageMedia({ pointer: 'coarse' })` at both 390 px and 1280 px, with forced colors and `[hidden]` interaction checked.
- **Then the application drops.** `.text-prewrap` in `infer-pwa` (`app/browser/styles/components.css:66-68`) and replaces `d-none d-md-block` on the keyboard hint in `infer-pwa` (`app/browser/pages/ChatPage.ts:603-607`).

### G12: Unconditional focus-ring shadow utility for composite inputs (`brokerage` record 62 — retired by compromise)

- **Outcome of 2026-12-30.** Nothing is built. `tags` rings its box, and a class that rings a frame for one inner field stays idea 512, deferred.
- **Status.** Retired by compromise in `brokerage` on 2026-12-30; single-control focus ring remains open (`brokerage` `.orkestrel/brokerage/gaps.md:515-521` reopens on "A field that must ring for one inner control alone").
- **What serves it in part.** `.tags` in `src/styles/components/_tags.scss:4-14` paints `border-color: var(--vn-form-focus-border)` and `@include ring` on `.tags:focus-within` without requiring `VeneerTagger` (`guides/veneer.md` § Search bar → Search and question bar, `guides/veneer.md:16647-16665`). `brokerage` (`app/vue/components/BarField.vue:412-419`, line 415) applies `tags` (without `form-control`) on `<form role="search">` and deleted `.shadow-ring` from `app/vue/styles/frame.css`, accepting that inner button focus also rings the bar.
- **Evidence.** The probe confirmed on `<form class="form-control tags">` in One Half light and dark: rest `box-shadow: none` (`border: #d4d4d4` light), `<input>` focus draws `#0177a9` ring and border (light) / `#61afef` ring and border (dark), and `<button>` focus inside the `<form>` also triggers the `:focus-within` ring (`#0177a9` light / `#61afef` dark). (Note: **idea 512**, `ROADMAP.md` § Ideas, `ROADMAP.md:1092`, remains deferred for a focus-within framed-field class without `.tags`'s flex/gap layout.)
- **Reproduce.** Load `@orkestrel/veneer/bootstrap`, `@orkestrel/veneer/styles`, and `@orkestrel/veneer/onehalf`:
  ```html
  <div data-vn-theme="onehalf" data-bs-theme="light" class="bg-body p-2">
    <form id="g12-bar" class="form-control tags">
      <input id="g12-field" class="tags-input" type="text" value="query" />
      <button id="g12-go" type="button" class="btn btn-primary">Go</button>
    </form>
  </div>
  ```
  ```js
  const bar = document.getElementById('g12-bar')
  document.getElementById('g12-go').focus()
  for (const animation of bar.getAnimations()) animation.finish()
  ```
  - **Expected (per `brokerage` record 62):** Outer bar rings on `<input>` focus alone, not when the sibling `<button>` holds focus.
  - **Found:** `.form-control.tags` keys on `:focus-within`, so focusing `#g12-go` paints the `#0177a9` ring on `#g12-bar` (`box-shadow` non-`none`).

## Engines

### G13: Late `--mode` button shows no active choice

- **Outcome of 2026-12-30.** Closed as gap 115. It observes nothing: the page calls `refresh()` after it renders a button.
- **Kind.** defect.
- **Need.** A `button[command="--mode"]` inserted after `VeneerMode` starts (a menu mounted after sign-in, or a settings screen built after the root paints its theme) reflects the engine's held `choice` through `aria-pressed="true"` and class `active` without forcing the application to toggle modes or delay theme paint.
- **Wanted by.** `brokerage` (`app/vue/components/PageRoot.vue`, `app/vue/components/PersonMenu.vue`; `brokerage` record 69) and `infer-pwa` (`app/browser/controllers/Workbench.ts`, `app/browser/pages/DevicePage.ts`; `infer-pwa` record V2).
- **Nearest stock.** `VeneerMode` in `src/browser/VeneerMode.ts` calls `#project()` one time in `constructor` (`src/browser/VeneerMode.ts:95`) and inside `#change()` (`src/browser/VeneerMode.ts:172, 175`; see also `G5`, which touches `#change()`). `VeneerMode.select(choice)` (`src/browser/VeneerMode.ts:128-132`) returns `false` without projecting when `choice === this.#choice`. `VeneerModeInterface` (`src/browser/types.ts:3082-3089`) exposes only `choice`, `mode`, and `select`, with no `refresh()` method. `skills/enterprise-veneer/references/engines-platform.md` § `VeneerMode` instructs the page to call `createVeneerMode(document.documentElement, { choice })` in a render-blocking `<head>` module script while also warning that a button arriving after start takes `aria-pressed` and `active` only at the next change — the two rules contradict each other for every `--mode` button in `<body>`.
- **Evidence.**
  - **Probe (One Half light):**

    | Case | `aria-pressed` | `.active` | Notes |
    | --- | --- | --- | --- |
    | Late `--mode` button appended after `createVeneerMode(documentElement, { choice: 'dark' })` | `false` | `false` | `typeof mode.refresh === 'undefined'` |
    | Same late button after `mode.select('dark')` | `false` | `false` | `select('dark')` returned `false` |
    | Control: early `--mode` button present before construction | `true` | `true` | Projected at construction |
    | Control: same late button after `mode.select('light')` then `mode.select('dark')` | `true` | `true` | Projected only on a choice transition |

  - **Application measurements:** `infer-pwa` record V2 recorded that constructing `VeneerMode` before appending the device screen left all three `--mode` buttons at `aria-pressed="false"` with no `.active` class; `infer-pwa` (`tests/app/browser/pages/DevicePage.test.ts`) proves the buttons show the active choice only because `app/browser/controllers/Workbench.ts` mounts screens first. `brokerage` record 69 reproduced the same defect on the built application: after a sign-in, all three buttons of `PersonMenu.vue` read `aria-pressed="false"` and read right only after a reload (`tests/app/vue/components/PersonMenu.test.ts` starts already signed in).
- **Reproduce.**
  ```html
  <html id="page" data-bs-theme="light">
    <body></body>
  </html>
  ```
  ```ts
  import { createVeneerMode } from '@orkestrel/veneer/browser'
  const mode = createVeneerMode(document.documentElement, { choice: 'dark' })
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('commandfor', 'page')
  button.setAttribute('command', '--mode')
  button.value = 'dark'
  button.setAttribute('aria-pressed', 'false')
  document.body.append(button)
  mode.select('dark') // returns false
  ```
  - **Expected:** `mode.refresh()` projects `button.getAttribute('aria-pressed') === 'true'` and `button.classList.contains('active') === true` onto the late button.
  - **Found:** `button.getAttribute('aria-pressed') === 'false'` and `button.classList.contains('active') === false`.
- **Workaround on 2026-12-30.**
  - `infer-pwa` (`app/browser/controllers/Workbench.ts:325-345`) reverses boot order: builds and appends every screen (including `DevicePage` with its `--mode` buttons) before calling `createVeneerMode(document.documentElement, { choice })`. Cost: the root paints its theme after building the whole UI instead of before first paint.
  - `brokerage` (`app/vue/components/PageRoot.vue:120-132`, `app/vue/components/PersonMenu.vue:16-17, 83-121`) creates `VeneerMode` at mount while `PersonMenu` is absent during sign-in; because on the built application all three buttons read `aria-pressed="false"` after a sign-in and showed the choice only after a reload, `PersonMenu.vue` reads the stored choice (`readModeChoice()`) on mount to set `aria-pressed` and `active` itself, and `VeneerMode` keeps them from there. No watch in `PageRoot.vue` stands. Cost: duplicates initial `aria-pressed` and `.active` projection in the menu component and couples it to storage reads.
- **Rulings that touch it.**
  - **E6 (§ Engines, `ROADMAP.md:130`).** Engines act truthfully on the DOM they own and leave storage to the application; a held mode with no way to re-project onto late `--mode` buttons leaves control state false.
  - **H13 (§ Showcase, `ROADMAP.md:157`).** Applications repeat no Veneer job (no boot-order reversal or duplicate mount-time projection).
  - **Gap 93 (§ Closed, `ROADMAP.md:443`) and `C14`.** `Veneer.start(element)` adopts late subtrees for plugin hosts, not late command buttons targeting an already-started `VeneerMode` host on `html`, and Veneer runs no always-on document-wide `MutationObserver`.
  - **`prose` and `recipes` rules (§ Consistency rules).** Resolving this gap removes the contradiction in `skills/enterprise-veneer/references/engines-platform.md` § `VeneerMode` and `guides/veneer.md` § Color mode.
- **Addition.** Add `refresh(): void` (proposed name) on `VeneerModeInterface` (`browser`) to re-project `aria-pressed` and `.active` onto every `--mode` button bound to the host through `commandfor`, with no document-wide `MutationObserver`.
  - **Alternatives standing second:**
    1. *Always-on `MutationObserver` on `document.documentElement`:* contradicts `C14` and gap 93's refusal of an always-on document-wide observer over every DOM mutation.
    2. *Re-projecting inside `select(choice)` when `choice === this.#choice`:* conflates a no-op choice selection (`select` returning `false`) with DOM projection.
    3. *Projecting inside `Veneer.start(element)`:* misses standalone `createVeneerMode(document.documentElement, { choice })` calls made in `<head>` before any scope exists, and couples scope boot to an unrelated `VeneerMode` host.
- **Owner.** `color-modes`, Veneer (coordinate with `G5`).
- **Closed when.**
  - Failing-first test in `tests/src/browser/VeneerMode.test.ts` proves `mode.refresh()` projects `aria-pressed="true"` and class `active` onto a late `--mode` button for the active choice and `aria-pressed="false"` without `active` for non-active choices, and restores its authored state on `destroy()`.
  - Boundary cases proved: late button with another `role` (such as `option` in `VeneerPalette`) receives neither `aria-pressed` nor `active`; late button with an invalid `value` is ignored; late button targeting another host id is untouched; repeated `refresh()` calls and removing/re-inserting a button do not leak holds or fire `change.vn.mode`; `refresh()` after `destroy()` is a no-op; works in Default and One Half packs, light and dark modes, and `forced-colors: active`.
  - Guide (`guides/veneer.md` § Color mode) and skill (`skills/enterprise-veneer/references/engines-platform.md` § `VeneerMode`) updated under the `prose`, `export`, and `recipes` rules.
- **Then the application drops.** `infer-pwa` moves `createVeneerMode` back ahead of screen construction (or into `<head>`) and calls `mode.refresh()` after appending screens; `brokerage` deletes the mount-time `readModeChoice()` read and `:class="{ active }"` / `:aria-pressed` bindings in `app/vue/components/PersonMenu.vue` and refreshes `VeneerMode` on menu mount.

### G14a: `VeneerCombobox` two-line rich option rows

- **Outcome of 2026-12-30.** Served, and corrected instead of built. A second line in `d-block small` with `data-vn-aside` and no text color class takes the ink of its row and reads 4.5:1 or more at rest and active in the default and One Half packs, light and dark. The failing ratio under Evidence comes from `text-body-secondary`, whose color is important. `<component is="option">` renders the same element with no warning from the Vue compiler. So neither the `render` option nor the aside rule under Addition is needed, and idea 259 stays deferred. `guides/veneer.md` § Bind a model to the control of an engine holds the recipe, and `tests/src/styles/composables/listbox.test.ts` holds the proof.
- **Kind.** missing part (stands in part: Chromium and Vue 3.5.48 keep rich `<option>` `<span>` children, while Vue's template compiler prints an HTML-spec warning for every `<span>` inside `<option>`, and `.text-body-secondary` fails to invert on `[role="option"][aria-selected="true"]`).
- **Need.** Display a two-line option row (primary title plus secondary detail such as an identifier) inside a `VeneerCombobox` popup while matching and committing the primary label alone, without triggering Vue template-compiler warnings or losing secondary-line contrast on the active row.
- **Wanted by.** `brokerage` (`app/vue/components/EntryLookup.vue`; `brokerage` record 67).
- **Nearest stock.** `VeneerCombobox.#build()` (`src/browser/VeneerCombobox.ts:478-505`) checks `const rich = source.childElementCount > 0` and clones `Array.from(source.childNodes, (node) => node.cloneNode(true))` directly into the rendered `div[role="option"]`. `VeneerCombobox.#name()` (`src/browser/VeneerCombobox.ts:509-516`) clones the option, strips every `[data-vn-aside]` descendant, and uses the remaining text (or `<option label="...">`) as `data-vn-label` and the committed input value. `VeneerComboboxInterface` TSDoc (`src/browser/types.ts:5190`) and `skills/enterprise-veneer/references/engines-lists.md` § `VeneerCombobox` document this directly. What stock lacks:
  1. A `render` option on `VeneerComboboxOptions` (`src/browser/types.ts:5307-5314`; passing `render` throws `COMBOBOX_OPTIONS`) for programmatic row rendering without placing `<span>` children inside `<option>`.
  2. A secondary-line rule for `[data-vn-aside]` on an active option: Bootstrap's `.text-body-secondary` sets `color: var(--bs-secondary-color) !important`, which does not invert on `[role="option"][aria-selected="true"]` (measuring `1.24:1` in One Half light).
- **Evidence.**
  - **Probe (One Half light):**

    | Case | Source children | Rendered children | Row height | `data-vn-label` | Filter matches on aside text | Committed input value | Active `[data-vn-aside]` contrast |
    | --- | --- | --- | --- | --- | --- | --- | --- |
    | HTML-parsed `<option><span class="d-block">Alpha</span><span class="d-block small text-body-secondary" data-vn-aside>Sub alpha</span></option>` | `2` | `2` | `53 px` | `Alpha` | `0` | — | — |
    | DOM-appended two-`<span>` `<option>` | `2` | `2` | `53 px` | `Beta` | `0` | `Beta` | `1.24:1` (`rgb(96, 97, 100)` on `rgb(1, 119, 169)`) |
    | Control: plain text `<option value="c">Gamma</option>` | `0` | `0` | `32 px` | `null` | — | — | — |
    | Passing `{ render }` to `createVeneerCombobox` | — | — | — | — | — | Throws `COMBOBOX_OPTIONS` | — |

  - **Vue SFC measurement (2026-12-30):** Vue 3.5.48 with `@vitejs/plugin-vue` in Chromium keeps two authored `<span>` children of an `<option>`, both on a static option and under `v-for`: each option reads `childElementCount` `2`. The compiler prints a warning for each `<span>`: `"<span> cannot be child of <option>, according to HTML specifications. This can cause hydration errors or potentially disrupt future functionality."` So the stripped-children question is settled, and the compiler warning plus active-row secondary-line contrast remain for a Vue application.
  - **Application measurements:** `brokerage` record 67 claimed `VeneerCombobox` renders only one line of plain text per row and did not test rich `<option>` children in Chromium. `brokerage` (`app/vue/components/BarLine.vue:19-68`) explicitly strips `text-body-secondary` when `active === true` so secondary lines stay legible on selected rows.
- **Reproduce.**
  ```html
  <div id="host" data-vn-combobox>
    <select id="account" autocomplete="off">
      <option value="">Choose an item</option>
      <option value="1000">
        <span class="d-block">Primary name</span>
        <span class="d-block small text-body-secondary" data-vn-aside>ID-1000</span>
      </option>
    </select>
    <input class="form-select" type="text" autocomplete="off" hidden />
    <div class="dropdown-menu" popover="manual">
      <div role="listbox" aria-label="Items"></div>
      <p class="dropdown-item-text mb-0" data-vn-empty>No matches</p>
    </div>
  </div>
  ```
  ```ts
  import { createVeneerCombobox } from '@orkestrel/veneer/browser'
  const host = document.getElementById('host')
  if (!(host instanceof HTMLElement)) throw new Error('missing host')
  const cb = createVeneerCombobox(host)
  cb.show()
  const option = cb.listbox.querySelector('[data-vn-value="1000"]')
  if (!(option instanceof HTMLElement)) throw new Error('missing option')
  console.log(`height:${Math.round(option.getBoundingClientRect().height)}`)
  console.log(`asideMatches:${cb.choices?.filter('ID-1000')}`)
  cb.choices?.filter('')
  cb.select(option)
  ```
  - **Expected (per `brokerage` record 67):** Two-line row with primary title and secondary detail; filtering excludes or handles the secondary detail; committing writes only the primary title; active-row secondary text remains legible; Vue SFCs build without compiler warnings.
  - **Found:** Stock `VeneerCombobox` in Chromium parses and clones both `<span>` elements into `[role="option"]` (height `53 px` against `32 px` plain control), excludes `[data-vn-aside]` from filtering (`0` matches on `'ID-1000'`), and commits only the primary title (`Primary name`) into the input. Passing `{ render }` throws `COMBOBOX_OPTIONS`, Vue 3.5.48 warns on every `<span>` inside `<option>`, and `.text-body-secondary` inside `[role="option"][aria-selected="true"]` stays `rgb(96, 97, 100)` on `rgb(1, 119, 169)` (`1.24:1` in One Half light).
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/components/EntryLookup.vue:1-252`) abandons `VeneerCombobox` altogether and writes a bespoke `role="combobox"` + `role="listbox"` component with manual keyboard traversal, dropdown visibility, and two-line `div.dropdown-item[role="option"]` rows (through `BarLine.vue`, which omits `text-body-secondary` when `active === true`). Cost: duplicates `VeneerListbox` matching, focus, ARIA state, and dismissal logic (driven also by `G14b` and `G14c`).
- **Rulings that touch it.**
  - **§ Responsibilities (§ Gaps, `ROADMAP.md:333-343`).** Combobox owns native single selection; Listbox owns matching, traversal, and visibility. Cloning `<option>` children or rendering each row from its `<option>` fits Combobox without duplicating Listbox.
  - **Idea 259 (§ From the 2026-10-14 synthesis, `ROADMAP.md:747`).** Deferred: "Add an optional secondary line on a Listbox option. Reason: No consumer defines the second line or its accessible name. Reopen when: A consumer defines both." `brokerage` defines a concrete consumer (title plus identifier, with `[data-vn-aside]` excluding the second line from the committed label or `data-vn-keywords` making the identifier searchable, and inheriting active ink on `[aria-selected="true"]`).
  - **B1 and R2 (§ Bootstrap and § Repository).** Keeps `<select>` and `<option>` as the native form control.
  - **E5 (§ Engines).** Any optional `render?: (option: HTMLOptionElement) => Node` callback follows `VeneerAttachOptions.render` (`src/browser/types.ts:3877`) and `VeneerTaggerOptions.render` (`src/browser/types.ts:5358`).
- **Addition.**
  1. Add an optional `render?: (option: HTMLOptionElement) => Node` callback (proposed name) to `VeneerComboboxOptions` (`browser`), so Vue SFCs can render rich two-line rows from plain `<option>` elements without triggering Vue template-compiler HTML-spec warnings.
  2. Reopen idea 259 to paint `[data-vn-aside]` inside `[role="option"]` with muted ink at rest (`var(--bs-secondary-color)`) and inherited active ink (`currentcolor`) when `[role="option"][aria-selected="true"]` (`composables`), eliminating the need for `.text-body-secondary` (`!important`) on secondary lines; document the two-line recipe in `guides/veneer.md` § Combobox (`docs`).
  - **Alternatives standing second:**
    1. *Dedicated `data-vn-description` attribute on `<option>`:* duplicates rich `<option>` children and creates a second text channel that fights `[data-vn-aside]` and `label`.
    2. *Author `<span>` inside `<option>` in Vue SFCs and ignore compiler warnings:* leaves recurring Vue build warnings on every two-line combobox and still leaves `.text-body-secondary` at `1.24:1` on active rows.
- **Owner.** `combobox`, Veneer.
- **Closed when.**
  - Failing-first tests in `tests/src/browser/VeneerCombobox.test.ts` prove `render?: (option: HTMLOptionElement) => Node` builds rich `[role="option"]` rows from plain `<option>` elements, excludes `[data-vn-aside]` from filtering and commit, and works under `VeneerCombobox` refresh and `destroy()`.
  - Failing-first style proof in `tests/src/styles/` verifies `[data-vn-aside]` inside `[role="option"]` paints muted at rest and clears `>= 4.5:1` on `[role="option"][aria-selected="true"]` across Default and One Half packs, light and dark modes, and `forced-colors: active`.
  - Guide (`guides/veneer.md` § Combobox) and skill (`skills/enterprise-veneer/references/engines-lists.md` § `VeneerCombobox`) updated under `export`, `prose`, and `recipes`.
- **Then the application drops.** After `G14b` and `G14c` also close, `brokerage` replaces `app/vue/components/EntryLookup.vue`'s custom combobox markup with `VeneerCombobox` using `render` and `[data-vn-aside]`.

### G14b: `VeneerCombobox` has no least-characters (`min`) option

- **Outcome of 2026-12-30.** Closed as gap 116. The count gates typed text alone, and the default of 0 changes nothing. A press, an arrow key, and `show()` open every option of the select, with the chosen one active, where `VeneerAutocomplete` shows its short row. A select that holds no option with a value, as a source field does before its first answer, shows the short row.
- **Kind.** missing part.
- **Need.** Hold back remote queries and match listing on a `VeneerCombobox` until the user types at least `N` non-space characters, displaying the `data-vn-short` row in the meantime — the exact capability `VeneerListbox`, `VeneerAutocomplete`, and `VeneerTagger` already expose.
- **Wanted by.** `brokerage` (`app/vue/components/EntryLookup.vue`; `brokerage` record 67).
- **Nearest stock.** `VeneerListbox` (`src/browser/VeneerListbox.ts:130, 733-735, 807-814, 1115-1118`) already implements `min` and toggles the frame's `[data-vn-short]` row. Both `VeneerAutocomplete` (`src/browser/VeneerAutocomplete.ts:79, 101`, reading `data-vn-min`) and `VeneerTagger` (`src/browser/VeneerTagger.ts:146` and `src/browser/types.ts:5356`, reading `data-vn-min` through `readTaggerMarkup`) forward `min` to `VeneerListbox`. `VeneerCombobox` (`src/browser/VeneerCombobox.ts:143-153, 207-218`) neither accepts `min` in `VeneerComboboxOptions` (`src/browser/types.ts:5307-5314`), nor reads `data-vn-min` in `createVeneerComboboxPlugin` (`src/browser/plugins.ts`), nor passes `min` into `new VeneerListbox(...)`, leaving `min` fixed at `0`.
- **Evidence.**
  - **Probe (One Half light):**

    | Engine | Markup / option | Queries after typing `"a"` (1 char) | `[data-vn-short].hidden` after `"a"` | Queries after `"ab"` (2 chars) | Passing `{ min: 2 }` |
    | --- | --- | --- | --- | --- | --- |
    | `VeneerCombobox` | `data-vn-filter="none" data-vn-min="2"` | `["a"]` (fired immediately) | `true` (not shown) | — | Throws `COMBOBOX_OPTIONS` |
    | Control: `VeneerAutocomplete` | `data-vn-filter="none" data-vn-min="2"` | `[]` (held back) | `false` (shown) | `["ab"]` | Accepted |

  - **Application measurements:** `brokerage` record 67 recorded that `app/vue/components/EntryLookup.vue` needs a minimum query length before querying a large lookup source, and `VeneerCombobox` sends queries from the first character.
- **Reproduce.**
  ```html
  <div id="lookup" data-vn-combobox data-vn-filter="none" data-vn-min="2">
    <select id="entry"><option value="">Choose</option></select>
    <input class="form-select" type="text" autocomplete="off" hidden />
    <div class="dropdown-menu" popover="manual">
      <div role="listbox" aria-label="Entries"></div>
      <p class="dropdown-item-text mb-0" data-vn-short>Type at least 2 characters</p>
      <p class="dropdown-item-text mb-0" data-vn-empty>No matches</p>
    </div>
  </div>
  ```
  ```ts
  import { createVeneerCombobox } from '@orkestrel/veneer/browser'
  const host = document.getElementById('lookup')
  if (!(host instanceof HTMLElement)) throw new Error('missing host')
  try {
    createVeneerCombobox(host, Object.assign({}, { min: 2 }))
  } catch (error) {
    console.log(error instanceof Error && 'code' in error ? String(error.code) : String(error))
  }
  const queries: string[] = []
  const cb = createVeneerCombobox(host, {
    on: { query: (e) => { queries.push(e.detail.query); host.setAttribute('aria-busy', 'false') } },
  })
  cb.input.focus()
  cb.input.value = 'a'
  cb.input.dispatchEvent(new Event('input', { bubbles: true }))
  await new Promise((resolve) => setTimeout(resolve, 30))
  ```
  - **Expected:** `queries` stays `[]`, `[data-vn-short]` is visible, and `{ min: 2 }` is accepted as an option.
  - **Found:** `queries` receives `['a']`, `[data-vn-short].hidden === true`, and `{ min: 2 }` throws `VeneerError` with code `COMBOBOX_OPTIONS`.
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/components/EntryLookup.vue`) builds a custom combobox that gates queries on trimmed length in application script. Cost: reimplements `VeneerListbox` debounce, abort, short-row visibility, and ARIA announcements.
- **Rulings that touch it.**
  - **§ Responsibilities (§ Gaps, `ROADMAP.md:333-343`).** Listbox already owns `min` matching/query gating; Combobox only forwards its option and host attribute to its composed `VeneerListbox`, preserving the split completely.
  - **E5 (§ Engines).** Option precedence must follow default (`0`), then `createVeneerComboboxPlugin({ min })`, then host `data-vn-min`, then `createVeneerCombobox(host, { min })`, validated as a nonnegative safe integer through the shared strict parser.
  - **E6 and `export` / `recipes` / `prose` rules.** Update `VeneerComboboxOptions`, `createVeneerComboboxPlugin`, `guides/veneer.md`, and `skills/enterprise-veneer/references/engines-lists.md`.
- **Addition.** Add `min?: number` (proposed name, matching `VeneerAutocompleteOptions.min` and `VeneerTaggerOptions.min`) and `data-vn-min` parsing to `VeneerCombobox` and `createVeneerComboboxPlugin`, forwarding `min` to the composed `VeneerListbox` (`browser`).
  - **Alternatives standing second:**
    1. *Let the `query` handler return early when `query.length < 2`:* still fires `query.vn.combobox`, leaves `aria-busy` management to the caller, never shows `[data-vn-short]`, and does not gate local filtering.
- **Owner.** `combobox`, Veneer.
- **Closed when.**
  - Failing-first tests in `tests/src/browser/VeneerCombobox.test.ts` prove `min` through option, plugin option, and `data-vn-min` under full E5 precedence; invalid `min` throws `COMBOBOX_OPTIONS`; both local and `data-vn-filter="none"` hosts withhold matches/queries under `min` and show `[data-vn-short]`; explicit `show()` and pinned options follow `VeneerListbox` rules; outer whitespace is trimmed before counting.
  - Verified in light and dark modes, Default and One Half packs, and `forced-colors: active` for the `[data-vn-short]` row; `guides/veneer.md` and `skills/enterprise-veneer/references/engines-lists.md` updated.
- **Then the application drops.** `brokerage` drops custom minimum-length query gating in `app/vue/components/EntryLookup.vue`.

### G14c: `VeneerCombobox` mirrors no `readonly` state and leaves `clear()` unguarded on a read-only input

- **Outcome of 2026-12-30.** Closed as gap 105. The engine writes `readonly` on the input and never `aria-readonly`, because the native attribute already exposes the state. The same guard repairs `VeneerAutocomplete.clear()`, which emptied a disabled or read-only field.
- **Kind.** missing part / defect.
- **Need.** Present a read-only combobox whose value remains readable, focusable, and submitted with its form (unlike `disabled`, which omits the control from `FormData` and dims it out of focus order), while preventing popup opening, commits, and programmatic/command clearing.
- **Wanted by.** `brokerage` (`app/vue/components/EntryLookup.vue`; `brokerage` record 67).
- **Nearest stock.** `VeneerCombobox.#mirror()` (`src/browser/VeneerCombobox.ts:518-529`) and `#observer` (`src/browser/VeneerCombobox.ts:249-269`) mirror only `aria-invalid`, `aria-describedby`, `required`, `disabled`, and `class` (`is-invalid`) from `<select>` to `<input>`. Neither `readonly` nor `aria-readonly` is mirrored. When an author places `readonly` directly on `<input>`, `VeneerListbox.#available()` (`src/browser/VeneerListbox.ts:502-511`, line 508) checks `!input.readOnly` and `VeneerCombobox.#commit()` (`src/browser/VeneerCombobox.ts:844-855`, line 853) checks `this.input.readOnly`, so `show()` and `select()` already refuse; however, `VeneerCombobox.#clear()` (`src/browser/VeneerCombobox.ts:819-842`) does **not** check `this.input.readOnly` (nor `control.matches(':disabled')`), so `clear()` (and any `--clear` button) mutates `control.value` on a read-only combobox. Note also an HTML specification fact: native `<select>` has no `readonly` attribute (`HTMLSelectElement` defines no `.readOnly` property), whereas `<input type="text">` has `readonly` and WAI-ARIA `combobox` supports `aria-readonly="true"`.
- **Evidence.**
  - **Probe (One Half light):**

    | Case | `input.readOnly` | `input[aria-readonly]` | `show()` | `select(opt)` | `value` after `clear()` (started `"a"`) |
    | --- | --- | --- | --- | --- | --- |
    | `<select readonly aria-readonly="true">` | `false` | `null` | `true` | `true` | — |
    | `<input readonly>` directly | `true` | `null` | `false` | `false` | `""` (cleared despite `readonly`) |
    | Control: `<select disabled>` | `input.disabled=true` | — | `false` | `false` | — |

  - **Application measurements:** `brokerage` record 67 recorded that `VeneerCombobox` mirrors `disabled` but not `readonly`, blocking read-only lookup fields in forms that still submit their values.
- **Reproduce.**
  ```html
  <div id="ro-select" data-vn-combobox>
    <select aria-readonly="true">
      <option value="a" selected>Alpha</option>
      <option value="b">Beta</option>
    </select>
    <input class="form-select" type="text" autocomplete="off" hidden />
    <div class="dropdown-menu" popover="manual">
      <div role="listbox" aria-label="Items"></div>
      <p class="dropdown-item-text mb-0" data-vn-empty>No matches</p>
    </div>
  </div>
  <div id="ro-input" data-vn-combobox>
    <select>
      <option value="a" selected>Alpha</option>
      <option value="b">Beta</option>
    </select>
    <input class="form-select" type="text" autocomplete="off" readonly hidden />
    <div class="dropdown-menu" popover="manual">
      <div role="listbox" aria-label="Items"></div>
      <p class="dropdown-item-text mb-0" data-vn-empty>No matches</p>
    </div>
  </div>
  ```
  ```ts
  import { createVeneerCombobox } from '@orkestrel/veneer/browser'
  const host1 = document.getElementById('ro-select')
  const host2 = document.getElementById('ro-input')
  if (!(host1 instanceof HTMLElement) || !(host2 instanceof HTMLElement)) throw new Error('missing host')
  const cb1 = createVeneerCombobox(host1)
  console.log(`roSelectShow:${cb1.show()}`)
  const optB = cb1.listbox.querySelector('[data-vn-value="b"]')
  if (!(optB instanceof HTMLElement)) throw new Error('missing option')
  console.log(`roSelectCommit:${cb1.select(optB)}`)
  const cb2 = createVeneerCombobox(host2)
  console.log(`roInputShow:${cb2.show()}`)
  cb2.clear()
  ```
  - **Expected:** Read-only state is projected onto `<input>` (`readOnly` / `aria-readonly="true"`), blocking `show()`, `select()`, `--clear`, and `clear()` while keeping `<select>` enabled for form submission.
  - **Found:** `aria-readonly="true"` (and `readonly`) on `<select>` is ignored (`show()` returns `true`, `select()` commits `'b'`); placing `readonly` directly on `<input>` blocks `show()` and `select()`, but `clear()` still empties `control.value` to `""`.
- **Workaround on 2026-12-30.** `brokerage` builds a custom combobox input in `app/vue/components/EntryLookup.vue` that binds `:readonly` directly and guards clicks, keys, and clear actions in component script. Cost: duplicates combobox behavior and state guards outside Veneer.
- **Rulings that touch it.**
  - **§ Responsibilities (§ Gaps, `ROADMAP.md:333-343`).** Combobox owns native single selection and mirroring between `<select>` and `<input>`.
  - **R2 / B1.** Native HTML `<select>` has no `readonly` IDL/content attribute; writing an invalid `readonly` attribute on `<select>` violates HTML conformance. Mirroring `aria-readonly="true"` from `<select>` (or supporting authored `readonly` on `<input>` directly) avoids invalid HTML on `<select>` — name this HTML constraint openly when choosing the API.
  - **E2 / E6.** Any attribute projected onto `<input>` must be tracked in `#projections` and restored on `destroy()`.
- **Addition.** Guard `VeneerCombobox.#clear()` (and `#settle()` / `#press()` / `#prepare()` Escape) when `this.input.readOnly`, `this.input.matches(':disabled')`, or `this.#control.matches(':disabled')`, and observe/mirror `aria-readonly` from `<select>` onto `<input>` (setting both `readonly` and `aria-readonly="true"` while `control.getAttribute('aria-readonly') === 'true'`), while also respecting authored `readonly` directly on `<input>` (`browser`).
  - **Alternatives standing second:**
    1. *Mirror a non-standard `readonly` attribute on `<select>`:* relies on an HTML attribute that `<select>` does not define, failing HTML validators.
    2. *Document `<input readonly>` alone without mirroring `aria-readonly` from `<select>`:* works for static markup, but breaks the single-source pattern where `VeneerCombobox` authors place control state on `<select>` (and still requires fixing `#clear()`).
- **Owner.** `combobox`, Veneer.
- **Closed when.**
  - Failing-first tests in `tests/src/browser/VeneerCombobox.test.ts` prove: `<select aria-readonly="true">` projects `readonly` and `aria-readonly="true"` onto `<input>` (and reacts to dynamic mutations, restoring authored attributes on `destroy()`); authored `<input readonly>` stays read-only; in both forms `show()`, `select()`, `clear()`, `--clear`, click, ArrowDown/Up, Enter, and Escape leave `control.value` unchanged while `<select>` remains enabled in `new FormData(form)`.
  - Verified across light/dark modes, Default/One Half packs, and `forced-colors: active` (confirming read-only input remains legible and focusable).
  - Guide (`guides/veneer.md` § Combobox) and skill (`skills/enterprise-veneer/references/engines-lists.md`) updated.
- **Then the application drops.** `brokerage` drops custom read-only combobox gating in `app/vue/components/EntryLookup.vue`.

### G14d: `VeneerCombobox` overrides `<input aria-label>` with `aria-labelledby`

- **Outcome of 2026-12-30.** Closed as gap 106. A `label` element of the input counts as its own name too.
- **Kind.** defect.
- **Need.** Name a `VeneerCombobox` input from an explicit `aria-label` or `aria-labelledby` (for example, to speak `"Time zone (required)"` instead of an uppercase visual `<label>` `"TIME ZONE"`) without `VeneerCombobox` clobbering the authored accessible name.
- **Wanted by.** `brokerage` (`app/vue/components/AccountForm.vue`; `brokerage` record 67).
- **Nearest stock.** `VeneerCombobox.#label()` (`src/browser/VeneerCombobox.ts:417-423`):
  ```ts
  #label(): void {
    const labels = Array.from(this.#control.labels)
    if (labels.length === 0) return
    for (const label of labels)
      if (!label.id) this.#set(label, 'id', generateId(label.ownerDocument, 'vn-combobox-label-'))
    this.#set(this.#anatomy.input, 'aria-labelledby', labels.map(({ id }) => id).join(' '))
  }
  ```
  When `<select>` has an associated `<label for>`, `#label()` unconditionally writes `aria-labelledby` onto `<input>`, even when `<input>` already carries an authored `aria-label` or `aria-labelledby`. Under AccName 1.2, `aria-labelledby` takes precedence over `aria-label`, silently hiding the `<input>`'s `aria-label`. Meanwhile, `skills/enterprise-veneer/references/engines-lists.md` § `VeneerCombobox` (`skills/enterprise-veneer/references/engines-lists.md:179`) explicitly forbids `aria-label` on `<select>` ("Name the select by a `label` element, never by `aria-label`").
- **Evidence.**
  - **Probe (Chromium CDP `Accessibility.getPartialAXTree`, One Half light):**

    | Case | `input[aria-labelledby]` | `input[aria-label]` | Computed Chromium accessible name |
    | --- | --- | --- | --- |
    | `<label for="tz">TIME ZONE</label>` + `<input aria-label="Time zone (required)">` | `vn-combobox-label-...` (written by engine) | `Time zone (required)` | `"TIME ZONE"` (input's `aria-label` shadowed) |
    | Workaround: `<label for="tz" aria-label="Time zone (required)">TIME ZONE</label>` | `vn-combobox-label-...` | `null` | `"Time zone (required)"` |
    | Control: no `<label for>` + `<input aria-label="Time zone (required)">` | `null` | `Time zone (required)` | `"Time zone (required)"` |

  - **Application measurements:** `brokerage` (`app/vue/components/AccountForm.vue:329-360` and `tests/app/vue/views/AgencyView.test.ts`) observed that placing `aria-label` on the combobox input failed to name the visible combobox as `"Time zone (required)"` because `#label()` attached `aria-labelledby` pointing at the `<label>`.
- **Reproduce.**
  ```html
  <label for="tz">TIME ZONE</label>
  <div id="tz-host" data-vn-combobox>
    <select id="tz"><option value="utc" selected>UTC</option></select>
    <input class="form-select" type="text" autocomplete="off" aria-label="Time zone (required)" hidden />
    <div class="dropdown-menu" popover="manual">
      <div role="listbox" aria-label="Time zones"></div>
      <p class="dropdown-item-text mb-0" data-vn-empty>No matches</p>
    </div>
  </div>
  ```
  ```ts
  import { createVeneerCombobox } from '@orkestrel/veneer/browser'
  const host = document.getElementById('tz-host')
  if (!(host instanceof HTMLElement)) throw new Error('missing host')
  createVeneerCombobox(host)
  ```
  - **Expected:** Computed accessible name of `<input>` preserves the author's explicit `aria-label` (`"Time zone (required)"`).
  - **Found:** `VeneerCombobox.#label()` writes `aria-labelledby` pointing to `<label>`, causing Chromium's accessible name computation to return `"TIME ZONE"`.
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/components/AccountForm.vue:333`) places `:aria-label="`${field.label} (required)`"` on the `<label>` element itself (special-casing comboboxes differently from plain inputs, which carry `aria-label` directly on `<input>`). Cost: non-standard `aria-label` on `<label>` and divergent markup between combobox fields and every other form field.
- **Rulings that touch it.**
  - **§ Responsibilities (§ Gaps, `ROADMAP.md:333-343`).** Combobox owns `<select>`-to-`<input>` presentation and accessibility mirroring.
  - **E6 / E7.** Accessible naming must stay faithful to authored ARIA without forcing non-standard `<label aria-label>` workarounds.
  - **`skills/enterprise-veneer/references/engines-lists.md:179` (`recipes` rule).** Preserving an authored `aria-label` or `aria-labelledby` on `<input>` in `#label()` keeps `<select>` named by `<label for>` as `engines-lists.md` § `VeneerCombobox` directs while letting `<input>` carry an explicit accessible name override.
- **Addition.** Update `VeneerCombobox.#label()` (`browser`) to return early when `this.#anatomy.input` already carries an authored `aria-label` or `aria-labelledby`.
  - **Alternatives standing second:**
    1. *Mirror `aria-label` or `aria-labelledby` from `<select>` onto `<input>`:* contradicts `skills/enterprise-veneer/references/engines-lists.md:179` ("Name the select by a `label` element, never by `aria-label`") and expands `#mirror()` and `#observer` beyond the smallest fix.
    2. *Read `aria-label` from the `data-vn-combobox` wrapper `<div>`:* a generic `<div>` with no ARIA role must not carry `aria-label` under ARIA in HTML; `<input>` is the named control.
    3. *Keep `<label aria-label>` as documented advice:* violates ARIA best practice (naming a `<label>` element rather than its control) and diverges from plain `<input>` fields.
- **Owner.** `combobox`, Veneer.
- **Closed when.**
  - Failing-first tests in `tests/src/browser/VeneerCombobox.test.ts` prove (reading real computed accessible name through `readAccessibilityNode`):
    - `<label for>` + `<input aria-label="...">` preserves `<input>`'s `aria-label` as the accessible name and writes no `aria-labelledby` onto `<input>`.
    - `<label for>` + `<input aria-labelledby="...">` preserves `<input>`'s authored `aria-labelledby`.
    - Default `<label for>` with no `aria-label` or `aria-labelledby` on `<input>` continues to wire `aria-labelledby` as before and restores on `destroy()`.
  - Guide (`guides/veneer.md` § Combobox) and skill (`skills/enterprise-veneer/references/engines-lists.md`) updated.
- **Then the application drops.** `brokerage` removes the special-case `aria-label` on `<label>` in `app/vue/components/AccountForm.vue` and names the combobox `<input>` the same way as plain inputs.

### G15: Chosen `[role="option"]` painted inside Veneer engines alone

- **Outcome of 2026-12-30.** Closed as gap 117. Settled by decision 5: the `state` admission covers both attributes. A list whose rows show a choice by a check and no fill writes `aria-checked`: an option that carries it takes no fill, beside `aria-selected` too.
- **Kind.** defect / design question (touches D-6 `state` admission boundary).
- **Need.** Paint `[role="option"][aria-selected="true"]` (and `[aria-disabled="true"]`) with Bootstrap's solid active selection treatment (and forced-colors `HighlightText` on `Highlight`) in any Bootstrap `.dropdown-menu` or `.list-group` listbox, without requiring one of Veneer's four engine host attributes (`data-vn-autocomplete`, `data-vn-combobox`, `data-vn-palette`, `data-vn-tagger`).
- **Wanted by.** `brokerage` (`app/vue/components/BarField.vue`, `app/vue/components/EntryLookup.vue`; `brokerage` record 68).
- **Nearest stock.** `src/styles/composables/_listbox.scss:9-15` scopes `[role='option'][aria-selected='true']` paint to `:is([data-vn-autocomplete], [data-vn-combobox], [data-vn-palette], [data-vn-tagger])`, and repeats the same four-host gate for `[role='option']:is([aria-disabled='true'], :disabled)` (`src/styles/composables/_listbox.scss:42-46`) and for `@media (forced-colors: active)` (`src/styles/composables/_listbox.scss:112-123`). In contrast, `src/styles/composables/_listbox.scss:65-95` (`[role='option'][aria-checked]`) and `src/styles/components/_current.scss:27-30` (`.dropdown-item[aria-current]`) style ARIA state on Bootstrap menu/list items with no `data-vn-*` ancestor.
- **Evidence.**
  - **Probe (`.dropdown-item[role="option"][aria-selected="true"]` in `.dropdown-menu.show`):**

    | Pack / mode | Standalone `[role=option][aria-selected=true]` | Same as unselected? | Control: inside `[data-vn-autocomplete]` | Control: `.dropdown-item.active` workaround |
    | --- | --- | --- | --- | --- |
    | Default / light | `rgb(33, 37, 41)` on `rgba(0, 0, 0, 0)` (ratio `15.43:1`) | `true` | `rgb(255, 255, 255)` on `rgb(13, 110, 253)` (ratio `4.50:1`) | `rgb(255, 255, 255)` on `rgb(13, 110, 253)` (ratio `4.50:1`) |
    | Default / dark | `rgb(222, 226, 230)` on `rgba(0, 0, 0, 0)` (ratio `11.85:1`) | `true` | `rgb(255, 255, 255)` on `rgb(13, 110, 253)` (ratio `4.50:1`) | `rgb(255, 255, 255)` on `rgb(13, 110, 253)` (ratio `4.50:1`) |
    | One Half / light | `rgb(56, 58, 66)` on `rgba(0, 0, 0, 0)` (ratio `10.86:1`) | `true` | `rgb(255, 255, 255)` on `rgb(1, 119, 169)` (ratio `4.98:1`) | `rgb(255, 255, 255)` on `rgb(1, 119, 169)` (ratio `4.98:1`) |
    | One Half / dark | `rgb(220, 223, 228)` on `rgba(0, 0, 0, 0)` (ratio `10.48:1`) | `true` | `rgb(255, 255, 255)` on `rgb(68, 122, 167)` (ratio `4.58:1`) | `rgb(255, 255, 255)` on `rgb(68, 122, 167)` (ratio `4.58:1`) |
    | One Half / `forced-colors: active` | `rgb(0, 0, 0)` on `rgba(255, 255, 255, 0)` (ratio `21:1`) | `true` | `rgb(255, 255, 255)` on `rgba(5, 0, 73, 0.8)` (`Highlight`, ratio `11.3:1`) | `rgb(0, 0, 0)` on `rgb(255, 255, 255)` (**lost highlight** in forced colors) |

  - **Application measurements:** `brokerage` record 68 recorded that standalone `role="listbox"` popups (`app/vue/components/BarField.vue`, `app/vue/components/EntryLookup.vue`) received no active paint on `.dropdown-item[role="option"][aria-selected="true"]`. The probe adds a second finding: Bootstrap's `.dropdown-item.active` workaround still loses its highlight under `forced-colors: active` because only `_listbox.scss`'s four-host rule sets `HighlightText` / `Highlight`.
- **Reproduce.**
  ```html
  <div class="dropdown-menu show position-static">
    <div role="listbox" aria-label="Choices">
      <div role="option" class="dropdown-item" aria-selected="true">Chosen</div>
      <div role="option" class="dropdown-item" aria-selected="false">Other</div>
    </div>
  </div>
  ```
  - **Expected:** `Chosen` paints in Bootstrap's solid active dropdown-item colors (`--bs-dropdown-link-active-color` on `--bs-dropdown-link-active-bg`), and `HighlightText` on `Highlight` in `forced-colors: active`.
  - **Found:** `Chosen` renders identically to `Other` in both packs, both modes, and `forced-colors: active`.
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/components/BarField.vue:515-525`, `app/vue/components/EntryLookup.vue:234-246`) binds Bootstrap's `.active` class in parallel with `aria-selected="true"` on every `.dropdown-item[role="option"]`. Cost: duplicates selection state in class and ARIA attribute (against the single-state principle behind idea 277) and still fails under `forced-colors: active`.
- **Rulings that touch it.**
  - **P6.** Bootstrap's solid active treatment is the one selection paint for `dropdown-item` and `list-group-item`.
  - **P3 and P5.** Default pack keeps Bootstrap values; forced-colors paint uses system colors (`HighlightText` / `Highlight`).
  - **Conflict — `addition` rule (§ Consistency rules, `ROADMAP.md:193`), D-6 `state` admission, and ideas 277 and 278 (§ Build-later, `ROADMAP.md:696-697`).** Removing the four `data-vn-*` host prefixes from `[role='option'][aria-selected='true']` creates a `./styles` rule keyed on an ARIA attribute outside the three states (`aria-current`, `aria-disabled`, `aria-busy`) named by D-6's `state` admission, which idea 278 flags as an unguarded shape in the D-6 reader. Conversely, idea 277 declined separate classes for ARIA states specifically because "a class beside the ARIA attribute is a second flag that can drift, and the look is Bootstrap's own" — and `src/styles/composables/_listbox.scss:65-95` already paints `[role='option'][aria-checked]` without any `data-vn-*` host. Closing `G15` therefore requires an explicit ruling expanding D-6's `state` admission (and updating idea 278's D-6 reader) to admit `[role='option'][aria-selected='true']` (and `[role='option'][aria-disabled='true']`) on Bootstrap option items.
- **Addition.** Remove the four-host `:is([data-vn-autocomplete], [data-vn-combobox], [data-vn-palette], [data-vn-tagger])` restriction from the `[role='option'][aria-selected='true']` and `[role='option']:is([aria-disabled='true'], :disabled)` rules (normal and `forced-colors: active`) in `src/styles/composables/_listbox.scss` (or move the Bootstrap-scoped `.dropdown-item` / `.list-group-item` rules to `src/styles/components/_current.scss` under an expanded D-6 `state` admission) (`styles`), and update guide § Additions and the D-6 reader in `tests/src/styles/index.test.ts`.
  - **Alternatives standing second:**
    1. *Require consumers to add `.active` beside `aria-selected="true"`:* duplicates selection state (idea 277's exact refusal reason) and still drops forced-colors highlight unless `.dropdown-item.active` also gets a `forced` rule.
    2. *Add an opt-in `.listbox` class:* adds a separate class that contradicts idea 277 and still diverges from `[role='option'][aria-checked]` which needs no class.
- **Owner.** `suggestion-lists` (and `dropdowns`), Veneer (waits for Decision 5).
- **Closed when.**
  - D-6 `state` admission ruling recorded in `guides/veneer.md` § Additions and `tests/src/styles/index.test.ts`.
  - Failing-first proofs in `tests/src/styles/` verify standalone `.dropdown-item[role="option"][aria-selected="true"]` and `.list-group-item[role="option"][aria-selected="true"]` (plus `[aria-disabled="true"]`) across Default and One Half packs, light and dark modes, and `forced-colors: active`, matching engine-hosted options byte-for-byte in computed colors and meeting P3 contrast (`>= 4.5:1`) without altering `.dropdown-item` or `.list-group-item` elements that lack `aria-selected="true"`.
  - `src/bootstrap` stays byte-equal to Bootstrap 5.3.8.
- **Then the application drops.** `brokerage` removes the redundant `.active` class binding beside `aria-selected="true"` in `app/vue/components/BarField.vue` and `app/vue/components/EntryLookup.vue`.

### G16: `VeneerOverflow` folds the current item and exports no `createVeneerOverflow` factory

- **Outcome of 2026-12-30.** Closed as gap 118. Settled by decision 3: `pinned` is off by default. A pinned item folds last, where the row has no room for it, and More takes the mark there.
- **Kind.** missing part / defect (two parts in one engine).
- **Need.**
  1. Keep the current item (carrying `.active` or `[aria-current]` other than `'false'`) visible in the row when `VeneerOverflow` folds siblings behind `More`, instead of hiding the current page/tab inside the `More` menu.
  2. Construct a `VeneerOverflow` instance imperatively with per-host options (`on: { change }`) through a `createVeneerOverflow(element, options)` factory, matching the other `Veneer*` engines.
- **Wanted by.** `brokerage` (`app/vue/components/RecordParts.vue`; `brokerage` record 72).
- **Nearest stock.**
  1. `VeneerOverflow.#narrow()` (`src/browser/VeneerOverflow.ts:288-294`) loops strictly over `this.#items().toReversed()` and folds from the end without checking whether an item is current. `#mark()` (`src/browser/VeneerOverflow.ts:399-412`) instead copies `.active` and `aria-current="true"` onto the `More` toggle whenever a folded item is current.
  2. `src/browser/plugins.ts:1622-1631` exports `createVeneerOverflowPlugin`, and `src/browser/index.ts` exports `VeneerOverflow`, but `src/browser/factories.ts` declares no `createVeneerOverflow` factory (alongside `VeneerMenu` and `VeneerRove`, which also have a plugin and no standalone factory).
- **Evidence.**
  - **Probe (One Half light, `320 px` container, 6 nav pills):**

    | Check | Result | Control |
    | --- | --- | --- |
    | `typeof createVeneerOverflow` | `undefined` (`createVeneerOverflowPlugin` is `function`) | `typeof createVeneerCombobox === 'function'` |
    | 6th pill carries `.active` + `aria-current="page"` at `320 px` | Folded into `More` menu (`folded=4`, `moreToggle[aria-current]="true"`, `moreToggle.active=true`) | 1st pill current at `320 px`: stays in row (`folded=4`, `moreToggle[aria-current]=null`) |

  - **Application measurements:** `brokerage` record 72 and `brokerage` (`tests/app/vue/views/RecordSheet.test.ts`) recorded that narrow viewports folded a late active part tab behind `More`, forcing `app/vue/components/RecordParts.vue` to promote the active item to index `0` and to instantiate `VeneerOverflow` through `new VeneerRegistry(document).settle(createVeneerOverflowPlugin(), ...)`.
- **Reproduce.**
  ```html
  <div style="width: 320px">
    <nav class="nav nav-pills flex-nowrap gap-1" aria-label="Parts" data-vn-overflow>
      <a class="nav-link" href="#p1">Overview</a>
      <a class="nav-link" href="#p2">Details</a>
      <a class="nav-link" href="#p3">Accounts</a>
      <a class="nav-link" href="#p4">Activity</a>
      <a class="nav-link" href="#p5">History</a>
      <a class="nav-link active" aria-current="page" href="#p6">Settings</a>
      <div class="dropdown" data-vn-overflow-more hidden>
        <button class="nav-link dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">More</button>
        <div class="dropdown-menu dropdown-menu-end"></div>
      </div>
    </nav>
  </div>
  ```
  ```ts
  import * as veneer from '@orkestrel/veneer/browser'
  const factoryType = 'createVeneerOverflow' in veneer ? typeof Reflect.get(veneer, 'createVeneerOverflow') : 'undefined'
  console.log(`createVeneerOverflow:${factoryType}`)
  veneer.createVeneer(document, {
    plugins: [...veneer.createBootstrapPlugins(), veneer.createVeneerOverflowPlugin()],
  })
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  ```
  - **Expected:** `createVeneerOverflow(nav, { on: { change } })` exists; optionally (or by policy), the current item stays visible in the row while non-current neighbors fold behind `More`.
  - **Found:** `createVeneerOverflow` is `undefined`; `Settings` folds into `.dropdown-menu` and `More` becomes `.active` / `aria-current="true"`.
- **Workaround on 2026-12-30.** `brokerage` (`app/vue/components/RecordParts.vue:43-94`) applies two workarounds:
  1. Instantiates `new VeneerRegistry(element.ownerDocument)` and calls `registry.settle(createVeneerOverflowPlugin(), element, ...)` by hand to attach an overflow controller with per-instance teardown.
  2. Listens to `change.vn.overflow`, checks whether `[data-vn-overflow-more] .dropdown-menu [aria-current]` exists, promotes that part to index `0` of its Vue array, increments a `:key="orderKey"` on `<nav>` so Vue destroys and remounts the whole navigation bar, and restores keyboard focus in a watcher. Cost: tears down and rebuilds the entire `<nav>` and its engine on narrow navigation, reorders the items visually relative to their canonical order, and couples the app to `VeneerRegistry`.
- **Rulings that touch it.**
  - **Gap 77 (§ Closed, `ROADMAP.md:428`), Ideas 197 (§ Engine alternatives, `ROADMAP.md:960`) and 380 (§ S12 ruling of 2026-11-16, `ROADMAP.md:907`), and Idea 188 (§ Scope phases, `ROADMAP.md:986`, `scoped-out`).** `VeneerOverflow` keeps a row on one line without modifying Bootstrap's Tab or Dropdown classes; Idea 188 scopes out priority-plus overflow beyond Tabs until a non-Tab consumer proves focus, order, and restoration, which `RecordParts.vue`'s `nav-pills` link bar triggers.
  - **Idea 185 (§ Engine alternatives, `ROADMAP.md:958`).** Declines thin factories that add no ownership or behavior; **does not block** `createVeneerOverflow`, because every `createVeneer*` factory in `src/browser/factories.ts` settles the component with `VeneerRegistry` and respects plugin precedence under E5 (unlike `VeneerHold` or `BootstrapLock`, which take no host registry settlement).
  - **E5 and `export` / `recipes` / `prose` rules.** Any option keeping the current item in the row must follow E5 precedence (default, plugin option, host attribute, factory option), and exporting `createVeneerOverflow` requires guide § Surface and skill card updates.
  - **Design tension to settle explicitly:** Skipping the current item in `#narrow()` keeps its DOM position among remaining visible items (for example, keeping `Overview` + `Settings` + `More` while folding `Details`..`History` into `More`, or folding non-current items from the end before touching the current item) — which preserves DOM order for screen readers while changing the visual adjacency of items in the menu (`Details`..`History` sit after `Settings` in the dropdown). Existing `VeneerOverflow` proofs explicitly assert that `#mark()` sets `.active` and `aria-current="true"` on `More` when a folded item is current (`src/browser/VeneerOverflow.ts:399-412`, `skills/enterprise-veneer/references/engines-components.md` § `VeneerOverflow`), so making current-item pinning opt-in (or updating the standing contract) must be decided before changing `#narrow()`.
- **Addition.**
  1. Export `createVeneerOverflow(element, options?)` in `src/browser/factories.ts` and `src/browser/index.ts`, settling with `VeneerRegistry` under E5 (`browser`).
  2. Add an opt-in option `pin?: 'current'` or boolean `keep?: boolean` with host presence attribute `data-vn-overflow-keep` (proposed names) to `VeneerOverflowOptions` so `#narrow()` skips the current item (`.active` or `[aria-current]:not([aria-current="false"])`) while folding non-current items from the end, falling back to folding the current item (and marking `More`) only when the current item alone plus `More` exceeds the row width (`browser`).
  - **Alternatives standing second:**
    1. *Pin the current item unconditionally without an option:* breaks existing `VeneerOverflow` contract and tests that expect `More` to take `aria-current="true"` when a late tab is active.
    2. *Reorder the current item to index `0` inside `VeneerOverflow`:* mutates author DOM order and breaks reading/focus order (contrary to idea 195's reading-order principle).
- **Owner.** `navs-tabs`, Veneer (waits for Decision 3 on pinning; exporting `createVeneerOverflow` waits for nothing).
- **Closed when.**
  - Failing-first tests in `tests/src/browser/VeneerOverflow.test.ts` prove `createVeneerOverflow(nav, options)` settles with `VeneerRegistry`, respects E5 precedence, returns an existing instance on a bare call, and rebuilds when options are passed.
  - Failing-first tests prove that with the keep option/attribute enabled: at `320 px` and `390 px`, a late active/current pill or tab stays in the visible row while non-current trailing items fold into `More`; changing the current item (click, keyboard, or DOM attribute mutation) recalculates cleanly without tearing down `<nav>` or losing focus; when the row is narrower than the current item plus `More`, the current item still folds and `More` carries `aria-current="true"`; widening unfolds every item back in its original DOM order; `destroy()` restores every item and class.
  - Tested in Default and One Half packs, light and dark modes, and `forced-colors: active`; `guides/veneer.md` and `skills/enterprise-veneer/references/engines-components.md` updated.
- **Then the application drops.** `brokerage` deletes the manual `VeneerRegistry` settlement, the `promoted` / `orderKey` remount loop, and the focus-restoration watcher in `app/vue/components/RecordParts.vue`, replacing them with `createVeneerOverflow(nav, { ... })`.

### G17: `VeneerAttach` remove button is `24 px` with no target-size option or coarse-pointer expansion

- **Outcome of 2026-12-30.** Closed as gap 119. Settled by decision 4. It adds no option and no class.
- **Kind.** missing part / design question (sibling to `G10`).
- **Need.** Give the remove button generated by `VeneerAttach` a `44 px` touch-safe target on phones and coarse pointers (or configure its size/padding), without requiring application CSS that reaches into `[data-vn-files] .btn-close`.
- **Wanted by.** `infer-pwa` (`app/browser/pages/ModelsPage.ts`, `app/browser/styles/models.css`; `infer-pwa` record V1).
- **Nearest stock.** `VeneerAttach.#build()` (`src/browser/VeneerAttach.ts:419-435`, line 432) creates `<button type="button" class="btn-close">` with no option on `VeneerAttachOptions` (`src/browser/types.ts:3873-3882`) to size or style the button. Bootstrap's `.btn-close` resolves to `1em` box plus `0.25em` padding = `24 × 24 px` at `16 px` root font size. By comparison, Veneer already expands touch targets in other engines:
  - `src/styles/surfaces/_listbox.scss:136-142` expands `[data-vn-palette] .chip-remove::before` to `2.75rem × 2.75rem` (`44 × 44 px`).
  - `src/styles/surfaces/_floater.scss:138-143` sets `min-inline-size: 44px; min-block-size: 44px` on `[data-vn-floater] [data-vn-grip]` under `@media (pointer: coarse)`.
  - `src/styles/composables/_interval.scss:93-98` sets `block-size: 2.75rem` (`44 px`) on `[data-vn-interval]` under `@media (pointer: coarse)`.
  - `src/styles/utilities/_sizing.scss:92-106` (`.hit-area`, gap 94) expands only to `24 px`, not `44 px` (see `G10` for the shared utility question).
- **Evidence.**
  - **Probe:**

    | Viewport / pack / pointer | Stock `[data-vn-files] .btn-close` box | Passing `{ size: 'lg' }` | Control: stock `[data-vn-floater] [data-vn-grip]` |
    | --- | --- | --- | --- |
    | `390 px`, Default light (`pointer: fine`) | `24 × 24 px` | Throws `ATTACH_OPTIONS` | `50 × 31 px` |
    | `1280 px`, Default light (`pointer: fine`) | `24 × 24 px` | Throws `ATTACH_OPTIONS` | `50 × 31 px` |
    | `390 px`, One Half light (`pointer: fine`) | `24 × 24 px` | Throws `ATTACH_OPTIONS` | `50 × 31 px` |
    | `390 px`, One Half light (`pointer: coarse`) | `24 × 24 px` | Throws `ATTACH_OPTIONS` | `50 × 44 px` (expands to `44 px` floor) |

  - **Application measurements:** `infer-pwa` record V1 recorded `24 × 24 px` on stock `VeneerAttach` remove buttons; `infer-pwa` (`tests/app/browser/pages/ModelsPage.test.ts:969-972`) asserts `width >= 44` and `height >= 44` at `390 px` viewport width after applying the workaround CSS.
- **Reproduce.**
  ```html
  <div id="attach-host" data-vn-attach data-vn-intake="files">
    <input id="files" type="file" multiple />
    <ul class="list-group" data-vn-files></ul>
  </div>
  ```
  ```ts
  import { createVeneerAttach } from '@orkestrel/veneer/browser'
  const host = document.getElementById('attach-host')
  const input = document.getElementById('files')
  if (!(host instanceof HTMLElement) || !(input instanceof HTMLInputElement)) throw new Error('missing parts')
  try {
    createVeneerAttach(host, Object.assign({}, { size: 'lg' }))
  } catch (error) {
    console.log(error instanceof Error && 'code' in error ? String(error.code) : String(error))
  }
  createVeneerAttach(host)
  const dt = new DataTransfer()
  dt.items.add(new File(['sample'], 'sample.bin'))
  input.files = dt.files
  input.dispatchEvent(new Event('change', { bubbles: true }))
  document.querySelector('[data-vn-files] .btn-close')?.getBoundingClientRect()
  ```
  - **Expected:** At coarse pointer / narrow touch viewports (or through an option), the remove button's hit target reaches `44 × 44 px`.
  - **Found:** `24 × 24 px` at both `390 px` and `1280 px`, in both Default and One Half packs, and `VeneerAttachOptions` rejects any size option with `ATTACH_OPTIONS`.
- **Workaround on 2026-12-30.** `infer-pwa` (`app/browser/styles/models.css:18-22`) adds an application stylesheet rule:
  ```css
  @media (max-width: 991.98px) {
    [data-vn-files] .btn-close {
      padding: calc((var(--app-target-size) - 1em) / 2);
    }
  }
  ```
  Cost: breaks Veneer's styling law (`skills/enterprise-veneer/SKILL.md` § Styling law) by targeting Veneer's `[data-vn-files]` attribute from an application CSS rule and computing `.btn-close` padding from an app token.
- **Rulings that touch it.**
  - **H16 (§ Showcase, `ROADMAP.md:160`).** Sets `24 px` as the floor on example pages and reserves `44 px` for thumb-worked controls — creating a clear boundary between desktop (`24 px` acceptable) and touch/coarse-pointer or narrow viewports (`44 px`).
  - **Idea 130 (§ Build-later, `ROADMAP.md:684`).** Notes "a coarse-pointer target floor is the smaller first question" before any global density scale.
  - **Gap 75 (§ Closed, `ROADMAP.md:425`) and Gap 94 (§ Closed, `ROADMAP.md:444`).** `VeneerAttach` owns the generated `li` and `.btn-close` button; `.hit-area` covers `24 px`, not `44 px`.
  - **P4 / P8 / `attribute` rule.** A surface rule on `[data-vn-attach] [data-vn-files] .btn-close` in `src/styles/surfaces/` follows `[data-vn-floater] [data-vn-grip]` and `[data-vn-interval]` with no added public JS option and zero change to stock Bootstrap `.btn-close` outside `VeneerAttach`.
  - **Note on desktop narrow viewports versus `pointer: coarse`:** `infer-pwa` tests `44 px` at `390 px` width in headless Chromium where `pointer` is `fine` unless touch emulation is active (`hasTouch: true` / `isMobile: true`). Notice `src/styles/surfaces/_listbox.scss:178-184` already uses `@media (pointer: coarse), (width < 768px)` for option row padding (`0.625rem`). Choosing `@media (pointer: coarse)` alone versus `@media (pointer: coarse), (width < 768px)` (or `(max-width: 991.98px)`) is a design call to settle explicitly (Decision 4, coordinated with `G10`).
- **Addition.** Add a surface rule in `src/styles/surfaces/` (for example `_attach.scss` or beside `_listbox.scss`) expanding `[data-vn-attach] [data-vn-files] .btn-close` to a `44 × 44 px` (`2.75rem`) hit target under `@media (pointer: coarse), (width < 768px)` (matching `src/styles/surfaces/_listbox.scss:178-184`), using padding or a centered `::before` pseudo-element so the visual `1em` cross stays balanced (`styles`).
  - **Alternatives standing second:**
    1. *Add a `size` or `removeClass` option to `VeneerAttachOptions` (`browser`):* pushes a responsive touch-target concern into JavaScript configuration on every consumer and still leaves default `VeneerAttach` under `44 px` on touch screens.
    2. *Use `padding` at every viewport including `1280 px` desktop:* inflates desktop row height beyond Bootstrap's `list-group-item` compact scale (against H16).
- **Owner.** `file-drop`, Veneer (waits for Decision 4; coordinate with `G10`).
- **Closed when.**
  - Failing-first proofs in `tests/src/styles/` and `tests/src/browser/VeneerAttach.test.ts` verify `[data-vn-attach] [data-vn-files] .btn-close` measures `>= 44 × 44 px` under `pointer: coarse` and at `390 px` width without overlapping adjacent remove buttons or clipping inside the row, while staying `24 × 24 px` on fine-pointer `1280 px` desktop (if responsive) and keeping focus rings intact in Default and One Half packs, light and dark modes, and `forced-colors: active`.
  - Stock `.btn-close` outside `VeneerAttach` stays unchanged (P1, P4).
  - Guide (`guides/veneer.md` § Retained file selection) and skill (`skills/enterprise-veneer/references/engines-forms.md` § `VeneerAttach`) updated under `partial` / `prose` / `recipes`.
- **Then the application drops.** `infer-pwa` deletes the `@media (max-width: 991.98px) { [data-vn-files] .btn-close { ... } }` rule in `app/browser/styles/models.css`.

### G18: `VeneerIntake` silently clears and drops `change` while its input is disabled

- **Outcome of 2026-12-30.** Closed as gap 120. A drop or a paste on a disabled input still reports nothing.
- **Kind.** defect.
- **Need.** When a native file chooser was opened before an asynchronous stage disabled the file `<input>` (directly or through an enclosing `<fieldset disabled>`) and the user finishes choosing a file, report a refusal instead of silently clearing `input.value` and emitting zero events.
- **Wanted by.** `infer-pwa` (`app/browser/pages/ModelsPage.ts`; `infer-pwa` record V3).
- **Nearest stock.** `VeneerIntake.#change()` (`src/browser/VeneerIntake.ts:219-226`) reads `snapshot = this.#constrain()` (where `readIntakeSnapshot` sets `snapshot.disabled = input.matches(':disabled')`), extracts `files`, **unconditionally clears `this.#input.value = ''` at line 224**, and calls `this.#admit(...)`. `VeneerIntake.#admit()` (`src/browser/VeneerIntake.ts:385-391`) immediately returns on `if (snapshot.disabled || !this.#available(batch.by !== 'picker')) return;` — emitting neither `intake.vn.intake`, nor `accept.vn.intake`, nor `refuse.vn.intake`. `VeneerIntakeIssue['reason']` (`src/browser/types.ts:3770`) is `'format' | 'size' | 'count' | 'unreadable'`, with no `'disabled'` reason.
- **Evidence.**
  - **Probe (Default light):**

    | Case | `intake` events | `accept` events | `refuse` events | `input.files.length` before `change` | `input.files.length` after `change` |
    | --- | --- | --- | --- | --- | --- |
    | Disabled `<input type="file">` receiving `change` | `0` | `0` | `0` | `1` | `0` (cleared silently) |
    | Enabled `<input type="file">` inside `<fieldset disabled>` receiving `change` | `0` | `0` | `0` | `1` | `0` (cleared silently) |
    | Control: enabled `<input type="file" accept=".pdf">` with `.pdf` | `1` | `1` | `0` | `1` | `0` |
    | Control: enabled `<input type="file" accept=".pdf">` with `.txt` | `0` | `0` | `1` (`["format"]`) | `1` | `0` |

  - **Application measurements:** `infer-pwa` record V3 and `infer-pwa` (`tests/app/browser/pages/ModelsPage.test.ts:274-292`) proved the exact race: opening the picker, disabling the fieldset while another operation starts, then firing `change` on the input produced zero `VeneerIntake` events while wiping `input.value`.
- **Reproduce.**
  ```html
  <div id="intake" data-vn-intake="upload">
    <input id="upload" type="file" />
  </div>
  ```
  ```ts
  import { createVeneerIntake } from '@orkestrel/veneer/browser'
  const host = document.getElementById('intake')
  const input = document.getElementById('upload')
  if (!(host instanceof HTMLElement) || !(input instanceof HTMLInputElement)) throw new Error('missing parts')
  const events: string[] = []
  createVeneerIntake(host, {
    on: {
      intake: () => events.push('intake'),
      accept: () => events.push('accept'),
      refuse: (e) => events.push(`refuse:${e.detail.issues.map((i) => i.reason).join(',')}`),
    },
  })
  input.disabled = true
  const dt = new DataTransfer()
  dt.items.add(new File(['sample'], 'model.bin', { type: 'application/octet-stream' }))
  input.files = dt.files
  input.dispatchEvent(new Event('change', { bubbles: true }))
  ```
  - **Expected:** `VeneerIntake` reports the dropped batch through `refuse.vn.intake` (with a refusal reason such as `'disabled'`), or leaves `input.value` untouched rather than destroying the selection silently.
  - **Found:** `events` is `[]` and `input.files.length` drops from `1` to `0`.
- **Workaround on 2026-12-30.** `infer-pwa` (`app/browser/pages/ModelsPage.ts:433-444`) registers a raw `change` listener directly on the file `<input>` **before** calling `createVeneerIntake(...)` (listener order is load-bearing because `VeneerIntake.#change` clears `input.value = ''`), checks `input.matches(':disabled') && (input.files?.length ?? 0) > 0`, clears `input.value`, and announces that the file was not added. Cost: fragile listener-order coupling with `VeneerIntake`'s private `#change` behavior and duplicated disabled-picker handling.
- **Rulings that touch it.**
  - **E6 (§ Engines, `ROADMAP.md:130`).** "Make every engine that starts work say that it started and how it ended." Clearing `input.value = ''` on a user's picker `change` and emitting zero events breaks E6 directly.
  - **E7 / `drag` / `export` / `recipes` / `prose` rules.** Adding a reason to `VeneerIntakeIssue['reason']` updates `src/browser/types.ts`, `VeneerIntake.ts`, `tests/src/browser/VeneerIntake.test.ts`, `guides/veneer.md` § File intake, and `skills/enterprise-veneer/references/engines-forms.md` § `VeneerIntake`.
  - **Interaction with `VeneerAttach`:** `VeneerAttach` listens to `change` on the input and settles `input.files` back to its retained list (`src/browser/VeneerAttach.ts:247-252`); emitting `refuse.vn.intake` with `{ reason: 'disabled' }` does not trigger `VeneerAttach.#accept`, so retained files stay intact while the page hears the refusal.
- **Addition.** Add `'disabled'` (proposed reason name) to `VeneerIntakeIssue['reason']` (`src/browser/types.ts:3770`) and, in `VeneerIntake.#admit()` (`src/browser/VeneerIntake.ts:385-391`), when `batch.by === 'picker'` and `snapshot.disabled` is `true` (and the host is not destroyed), emit `refuse.vn.intake` with `{ ...batch, issues: Object.freeze([Object.freeze({ reason: 'disabled' })]) }` after clearing `input.value` (`browser`). Keep drops and pastes on a disabled or `aria-disabled="true"` host ignored as documented (the browser handles them without opening a picker).
  - **Alternatives standing second:**
    1. *Skip `this.#input.value = ''` when disabled and still emit no event:* leaves stale files sitting in a disabled input that later re-enabling might submit unexpectedly, and still gives the user no feedback that their picker selection was ignored.
    2. *Emit `refuse.vn.intake` on drops and pastes while disabled too:* contradicts the documented contract (`skills/enterprise-veneer/references/engines-forms.md` § `VeneerIntake`: "Under `disabled` or `aria-disabled="true"`, expect none either: the engine leaves that paste to the browser") and could hijack text pastes inside a disabled form.
- **Owner.** `file-drop`, Veneer.
- **Closed when.**
  - Failing-first tests in `tests/src/browser/VeneerIntake.test.ts` prove both `<input disabled>` and `<fieldset disabled>` emit `refuse.vn.intake` with `{ files, by: 'picker', issues: [{ reason: 'disabled' }] }`, emit no `intake` or `accept`, and clear `input.value`, while enabled inputs continue to run `format`/`size`/`count` validation and drops/pastes while disabled stay silent.
  - `VeneerAttach` test proves a late picker `change` on a disabled attach host leaves retained files intact and surfaces `refuse.vn.intake`.
  - Type union, `guides/veneer.md` § File intake, and `skills/enterprise-veneer/references/engines-forms.md` updated under `drag`, `export`, `prose`, and `recipes`.
- **Then the application drops.** `infer-pwa` deletes the pre-registration `change` listener in `app/browser/pages/ModelsPage.ts:433-444` and handles `issue.reason === 'disabled'` inside its existing `refuse.vn.intake` handler.

## Candidates

### Paint and layout

Audit of every rule in `brokerage` (`app/vue/styles/frame.css`) and `infer-pwa` (`app/browser/styles/*.css`) not covered by `G1` to `G12`.

- **Identity and layout rules (not candidates):** 39 rules across the two applications (1 brand-primary token block in `brokerage` `app/vue/styles/frame.css`; 38 brand palette, typography, shell grid, nameplate, mobile-bar, button-weight, and host-token-write rules across `infer-pwa` `app/browser/styles/{tokens,theme,frame,components,chat,models}.css`).

- **C1: Checked check/radio border on `bg-primary-subtle` (`tile`) in dark mode** (`infer-pwa` `app/browser/styles/components.css:2-4`: `.form-check-input:checked { border-color: var(--bs-primary-text-emphasis); }`).
  - **Need.** A checked checkbox or radio sitting inside a `.tile` (`--bs-primary-bg-subtle` fill) needs a `>= 3:1` border in dark mode where `--bs-primary` against `--bs-primary-bg-subtle` can fall under 3:1 on custom or dark palettes.
  - **Nearest stock.** `src/styles/components/_paint.scss:240-244` paints `.form-check-input:checked` border in `--bs-primary`; `src/styles/components/_tile.scss:4-8` fills `.tile:has(input:checked)` with `--bs-primary-bg-subtle`.
  - **Veneer's to serve?** **Yes.** Verify under Default, One Half, and `highcontrast` dark modes inside `.tile` and `.contrast-check`; lift checked control border on subtle primary surfaces if under 3:1.

- **C2: `.form-switch` thumb contrast at rest and focus** (`infer-pwa` `app/browser/styles/tokens.css:59-62`, `app/browser/styles/components.css:7-13`: custom SVG `--bs-form-switch-bg` thumb data URLs for light, dark, and checked states).
  - **Need.** The unchecked thumb dot inside Bootstrap's `.form-switch .form-check-input` clears 3:1 against its track in light and dark modes.
  - **Nearest stock.** `src/bootstrap/components/_form-check.scss:86-132` bakes `#000` at 0.25 alpha (light) and `#fff` at 0.25 alpha (dark) into `--bs-form-switch-bg`; `src/styles/modifiers/_contrast.scss` `.contrast-check` lifts only `border-color`, leaving the switch thumb SVG untouched.
  - **Veneer's to serve?** **Yes.** `.contrast-check` (`modifiers` layer) is explicitly Veneer's opt-in contrast lift for checks and switches (P3, gap 41a), and leaving the switch thumb at 0.25 alpha defeats the lift on switches.

- **C3: Busy/disabled button cursor** (`infer-pwa` `app/browser/styles/components.css:42-44`: `.btn[aria-disabled='true'] { cursor: progress; }`).
  - **Need.** A busy button indicates work in progress through the pointer cursor.
  - **Nearest stock.** `src/styles/components/_paint.scss:15-21` paints `.btn[aria-disabled="true"]` and `.btn[aria-busy="true"]` with disabled colors and opacity, keeping pointer events and focus, and sets no `cursor`.
  - **Veneer's to serve?** **Partial.** `aria-disabled="true"` covers unavailable non-busy actions too, so `cursor: progress` fits `[aria-busy="true"]` at most (never all `[aria-disabled="true"]`), and Bootstrap leaves button cursors default.

- **C4: Global reduced-motion reset** (`infer-pwa` `app/browser/styles/components.css:70-77`: `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }`).
  - **Need.** Suppress all CSS animations and transitions page-wide under `prefers-reduced-motion: reduce`, including any application animation.
  - **Nearest stock.** `src/styles/_mixins.scss:345-357` (`reduced-motion` and `transition` mixins) and Bootstrap's per-component reduced-motion rules silence transitions per component; Veneer ships no universal `*` kill switch.
  - **Veneer's to serve?** **No.** A universal `*` `!important` override collides with intentional scroll-driven animations (`progress-scroll`, `guides/veneer.md` § Reading line, `guides/veneer.md:10967-10993`, and `src/styles/components/_progress.scss:55-91`) and disrupts Bootstrap/Veneer component animation-end contracts; per-component reduced motion is already Veneer's law (E7).

- **C5: `white-space: pre` utility inside a `pre-wrap` ancestor** (`infer-pwa` `app/browser/styles/chat.css:19-21`: `[data-markdown-code] pre { white-space: pre; }`).
  - **Need.** Restore unwrapped `white-space: pre` on code blocks rendered inside a container wearing `white-space: pre-wrap` (`G11`).
  - **Nearest stock.** `src/bootstrap/_utilities.scss:748-755` ships only `.text-wrap` and `.text-nowrap`; `src/styles/components/_prose.scss` does not reset `pre { white-space: pre; }`.
  - **Veneer's to serve?** **Yes.** Either pair `text-pre` beside `G11`'s `pre-wrap` utility (`utilities` layer) or declare `pre { white-space: pre; }` in `src/styles/components/_prose.scss` (`components` layer) so `.prose` code blocks resist an inherited `pre-wrap`.

- **C6: Scroll-margin clearing fixed top and bottom bars without `VeneerSticky`** (`infer-pwa` `app/browser/styles/frame.css:58-60,181-183,214-216`, `app/browser/styles/extract.css:9-12,80-90`, `app/browser/styles/models.css:4-6,25-27`: `scroll-margin-block-start` and `scroll-margin-block-end`; see also `C13`).
  - **Need.** Keep keyboard-focused controls and fragment targets clear of both a fixed top bar (when `VeneerSticky` is not mounted) and a fixed bottom navigation or sticky bottom composer bar.
  - **Nearest stock.** `src/styles/composables/_sticky.scss:6-9` sets `scroll-padding-top: var(--vn-sticky-size)` on `:root` and `src/styles/modifiers/_sticky.scss:79-81` `.sticky-target` adds `scroll-margin-top: map.get(maps.$spacers, 4)` (`1.5rem`) for top banners alone, with no bottom-bar equivalent.
  - **Veneer's to serve?** **Yes.** Touches declined **idea 493** (`ROADMAP.md` § Ideas → Declined reference parts of 2026-12-24, `ROADMAP.md:1073`, reopen when a second reference application needs a bottom edge); a bottom offset token or `sticky-target-bottom` counterpart extends `modifiers/_sticky.scss` cleanly.

- **C7: Progress bar width transition ignoring `--bs-progress-bar-transition` on `data-vn-share`** (`infer-pwa` `app/browser/styles/chat.css:11-16`: `--bs-progress-bar-transition: none;` and `app/browser/styles/models.css:13-15`: `[data-stage-progress] > .progress-bar { transition: none; }`).
  - **Need.** Live byte/token progress bars updated many times per second move immediately without a 0.6 s lag.
  - **Nearest stock.** `src/styles/components/_progress.scss:48-53` writes `@include transition(inline-size 0.6s ease)` as a hardcoded literal on `.progress-bar[data-vn-share]` (line 52), ignoring Bootstrap's `--bs-progress-bar-transition` custom property (which Bootstrap's `.progress-bar` reads for `width`).
  - **Veneer's to serve?** **Yes (defect in `src/styles/components/_progress.scss:52`).** Reading `var(--bs-progress-bar-transition)` or a `--vn-progress-share-transition` token (defaulting to `inline-size 0.6s ease`) lets an app silence the transition through a token instead of fighting the component rule.

- **C8: Pre-mode-paint system-color flash guard** (`infer-pwa` `app/browser/styles/theme.css:142-145`: `html:not([data-bs-theme]) { --vn-page-bg: var(--app-system-canvas); --bs-body-color: var(--app-system-ink); }`, paired with `color-scheme: light dark` and `Canvas` / `CanvasText` in `app/browser/styles/tokens.css:3,53-54`).
  - **Need.** Avoid a white flash in dark-mode OS sessions before `VeneerMode` writes `data-bs-theme` on `<html>` when the script is deferred rather than render-blocking in `<head>`.
  - **Nearest stock.** `guides/veneer.md` § Color mode and `src/browser/factories.ts` `createVeneerMode` direct calling `createVeneerMode` from a render-blocking script in `<head>` (gap 90).
  - **Veneer's to serve?** **No.** Render-blocking head boot (`blocking="render"`, gap 90) is already Veneer's supported path, and `Canvas` / `CanvasText` only avoids a dark-OS flash when the page also declares `color-scheme: light dark`.

- **C9: Two-column definition list / ruled key-value list** (`infer-pwa` `app/browser/styles/components.css:47-63` `.facts` and `app/browser/styles/extract.css:28-78` `.field-list` / `.field-items`).
  - **Need.** Render key-value pairs in a two-column aligned list with horizontal dividers between rows.
  - **Nearest stock.** Bootstrap's `dl.row` with `dt.col-sm-3` and `dd.col-sm-9` plus `border-bottom` / `py-*` utilities (or `list-group-flush` with `d-flex justify-content-between`).
  - **Veneer's to serve?** **No.** Bootstrap's grid and border utilities already compose aligned key-value lists without a custom component class (H3, P4).

- **C10: Short-viewport sticky opt-out** (`infer-pwa` `app/browser/styles/frame.css:186-190`, `app/browser/styles/chat.css:66-74`: `@media (max-height: 30rem)` / `(max-height: 40rem)` switching sticky headers and composers back to `position: static`).
  - **Need.** Unstick tall sticky bars or composers on short landscape phone viewports so the scrollable content keeps usable vertical room.
  - **Nearest stock.** Bootstrap's `.sticky-{bp}-top` / `.sticky-{bp}-bottom` key on viewport width alone, never viewport height.
  - **Veneer's to serve?** **Borderline / deferred.** Height thresholds (`30rem` vs `40rem`) depend on each bar's own height; until a second application establishes a shared height breakpoint or container-height rule, keep in application CSS.

- **C11: Scrollable disclosure with sticky summary and scroll shadow** (`infer-pwa` `app/browser/styles/chat.css:38-63`: `details[open] > summary { position: sticky; top: 0; }` plus bottom gradient scroll shadow).
  - **Need.** Keep an open `<details>` summary pinned while its body scrolls, with a bottom fade showing overflow.
  - **Nearest stock.** `sticky-top` already pins a `<summary>` inside an `overflow-auto` `<details>`; scroll shadows are explicitly refused by **P7** and **idea 111** (declined).
  - **Veneer's to serve?** **No.** `sticky-top` serves the pinned summary, and P7 / idea 111 explicitly refuse scroll shadows.

- **C12: Muting a stale result subtree** (`infer-pwa` `app/browser/styles/extract.css:15-25`: `[data-extract-stale]` lowering opacity and overriding `text-*-emphasis` descendants to `--bs-secondary-color`).
  - **Need.** Visually dim an entire previously rendered result card while a next run is pending.
  - **Nearest stock.** Bootstrap's `.opacity-75` / `.opacity-50` utilities and `.text-body-secondary`.
  - **Veneer's to serve?** **No.** Domain-specific stale-result dimming composes with Bootstrap opacity utilities and semantic status announcements (H9); overriding `text-*-emphasis` inside an arbitrary subtree would fight Bootstrap's `!important` color utilities.

### Engines and scopes

Engine workarounds discovered across `brokerage` and `infer-pwa` outside `G13` to `G18`:

- **C13: `VeneerSticky` omitted for breakpoint-scoped sticky bars and in-flow headers** (`infer-pwa` `app/browser/styles/models.css:3-6`, `app/browser/styles/extract.css:8-12`, `app/browser/styles/frame.css:57-60`; `brokerage` `app/vue/composables/useReveal.ts`, `app/vue/components/PageRoot.vue:133`; see also `C6`).
  - **Need.** Offset `scroll-margin-block-start` and focus reveal under headers that are `sticky-lg-top` (static under `lg`) or stacked over secondary sticky bars, without baking hardcoded `8rem`/`12rem` scroll margins or writing a `focusin` + `window.scrollBy` composable.
  - **Nearest stock.** `VeneerSticky` (`src/browser/VeneerSticky.ts:30-54, 85-115`) writes one `--vn-sticky-size` on `:root` and returns the element's full height at line `100` even when computed `position` is `static` (`if (style.position !== 'fixed' && style.position !== 'sticky') return height`).
  - **Veneer's to serve?** **Yes (for the static-position measurement defect and responsive sticky headers).** Treating a non-sticky (`position: static`) element at narrow breakpoints as contributing `0` (and reacting to breakpoint resize) is a small fix inside `VeneerSticky.#measure()`, whereas stacking multiple independent sticky regions remains a design question if more than one app needs it.

- **C14: Manual `MutationObserver` / Vue watcher calling `veneer.start(node)` and `veneer.stop(node)` on dynamic trees** (`infer-pwa` `app/browser/controllers/Workbench.ts:348-349, 614-625`; `brokerage` `app/vue/App.vue:68-81`).
  - **Need.** Boot and tear down plugin-owned engines automatically as screens or dialogs mount and unmount in a single-page application without a hand-written `MutationObserver` or manual epoch watcher.
  - **Nearest stock.** `Veneer` (`src/browser/Veneer.ts:91-98, 130-142`) boots plugins at `load` and exposes `start(element)` and `stop(element)` (gap 93) for caller-driven subtree lifecycle.
  - **Veneer's to serve?** **No (for `Veneer` core), borderline for `@orkestrel/veneer/vue`.** Gap 93 deliberately made subtree lifecycle explicit (`start`/`stop`) so Veneer does not run an always-on document-wide `MutationObserver` over every DOM mutation; applications that mount dynamic subtrees call `start`/`stop` at their own mount boundaries.

- **C15: Mid-transition `show()` / `hide()` intent queuing on `BootstrapModal`** (`infer-pwa` `app/browser/components/ChatList.ts:126-153`, `app/browser/components/ModelPicker.ts:101-126`; `brokerage` `app/vue/components/MemberInvite.vue:37, 94-102`, `app/vue/components/MemberPassword.vue:54-56`).
  - **Need.** Reconcile rapid open/close requests issued while a `.modal.fade` transition is in flight (`phase === 'showing'` or `'hiding'`), rather than tracking `#want: 'open' | 'closed'` and deferring calls to `shown.bs.modal` / `hidden.bs.modal`.
  - **Nearest stock.** `BootstrapModal.show()` and `hide()` (`src/browser/bootstrap/BootstrapModal.ts:224, 243`) return early when `this.#waits.size > 0`, matching Bootstrap 5.3.8's `_isTransitioning` guard.
  - **Veneer's to serve?** **No.** Tenet B1 and the gap 97 ruling of `2026-12-28` (§ Closed, `ROADMAP.md:447`) lock Bootstrap engines (`BootstrapCollapse`, `BootstrapModal`) to Bootstrap 5.3.8's refusal of calls during transitions; reactive intent queuing belongs in the application or framework binding.

- **C16: Deferred menu action on `hidden.bs.dropdown`** (`brokerage` `app/vue/components/PersonMenu.vue:26-39` and `app/vue/components/TurnMenu.vue:14-33` with `returnFocus: true`; `app/vue/components/RecordMenu.vue:16-40` without `returnFocus`).
  - **Need.** Run a dropdown item's navigation or dialog-open action without `BootstrapDropdown`'s `returnFocus: true` stealing focus back to the dropdown toggle after the menu closes.
  - **Nearest stock.** `BootstrapDropdown.#close()` (`src/browser/bootstrap/BootstrapDropdown.ts:512-516`) emits `hidden.bs.dropdown` **before** calling `returnFocus(menu, this.#element)`, so an action that moves focus inside `hidden.bs.dropdown` (or asynchronously after `click`) can race with `returnFocus` while `activeElement` is still inside `menu`. Compare `VeneerPalette`, which explicitly runs the chosen option's `click` **after** hiding and returning focus (`skills/enterprise-veneer/references/engines-lists.md` § `VeneerPalette`).
  - **Veneer's to serve?** **Yes (worth checking as a defect).** Calling `returnFocus` before emitting `hidden.bs.dropdown` (or skipping `returnFocus` when `hidden` listeners already moved focus out of `menu`) lets menu item actions move focus cleanly in `hidden.bs.dropdown` without queuing work on the next tick.

- **C17: Separate `refuse.vn.intake` listener beside `createVeneerAttach`** (`infer-pwa` `app/browser/pages/ModelsPage.ts:487-500`).
  - **Need.** Handle both intake refusals (`format`, `size`, `count`, `unreadable`) and attach refusals (`limit`, `multiple`, `write`) from one setup call when `VeneerAttach` owns its `VeneerIntake`.
  - **Nearest stock.** `VeneerAttach` (`src/browser/VeneerAttach.ts:114-132`, `src/browser/types.ts:3873-3882`) accepts only `VeneerAttachEventMap` (`change`, `refuse`) in `options.on` and creates an owned `VeneerIntake` with no options pass-through; callers must either call `createVeneerIntake(host, { on: { refuse } })` first or attach `host.addEventListener('refuse.vn.intake', ...)`.
  - **Veneer's to serve?** **No.** `VeneerAttach` composes `VeneerIntake` cleanly (`resolveCollaborator` adopts a pre-constructed `VeneerIntake` with its own `on` hooks, and `refuse.vn.intake` is a standard DOM event on the same host); duplicating `VeneerIntakeOptions` inside `VeneerAttachOptions` would blur ownership under E1 and E8.

- **C18: Manual `aria-disabled` / `aria-busy` click guards on Stop/action buttons** (`infer-pwa` `app/browser/pages/ModelsPage.ts:224-233`, `app/browser/pages/ChatPage.ts:545-551`, `app/browser/pages/ExtractPage.ts:233-241`).
  - **Need.** Prevent duplicate activation on a focusable button carrying `aria-disabled="true"` or `aria-busy="true"` without repeating an early-return check in every `click` handler.
  - **Nearest stock.** `src/styles/components/_paint.scss:15-21` paints `.btn[aria-disabled="true"]` and `.btn[aria-busy="true"]` visually disabled while leaving click refusal to the button's own listener (no scope-level click interceptor exists).
  - **Veneer's to serve?** **No.** Explicitly declined by idea 143 (§ Cut parts, `ROADMAP.md:706`, "Guard every scope click on the `aria-disabled` attribute — It swallows application handlers and obscures ownership") and idea 194 (§ Conventions, `ROADMAP.md:738`).

- **C19: Manual `combobox.refresh()` and `[data-vn-combobox] input` focus lookup in `brokerage`** (`brokerage` `app/vue/components/AccountForm.vue:135-151, 188, 191, 221, 249, 264, 276, 278`).
  - **Need.** Keep a `VeneerCombobox` input synchronized and focusable by field name when application code resets or focuses a form field outside `VeneerForm`'s submit/abort path.
  - **Nearest stock.** `VeneerForm` (`src/browser/VeneerForm.ts:327-380`, gap 37b and gap 88) already presents every live `VeneerCombobox.input` to `@orkestrel/form/browser` and refreshes it on binding writes and document `clear`.
  - **Veneer's to serve?** **No.** `VeneerForm` already owns combobox presentation and refresh on bound forms; `AccountForm.vue` reaches into `[data-vn-combobox] input` only for its own imperative initial-focus helper outside `VeneerForm`'s refusal flow.

- **C20: Guarding `data-vn-copier-copied`, `data-vn-copier-failed`, and `aria-busy` during streaming DOM patches** (`infer-pwa` `app/browser/components/MarkdownText.ts:401-417`).
  - **Need.** Avoid clobbering `VeneerCopier`'s live button state when an application's incremental DOM patcher rewrites a rendered code block during streaming output.
  - **Nearest stock.** `VeneerCopier` (`src/browser/VeneerCopier.ts:43-105`) tracks projected button state through `VeneerHold` and restores authored attributes when its timer expires or on `destroy()`.
  - **Veneer's to serve?** **No.** Preserving engine-owned attributes across a custom DOM-diffing pass belongs to the application's renderer (or to keying the button outside the patched node), not to `VeneerCopier`.

- **C21: Manual `@click` invoking `copier.copy(trigger)` beside `command="--copy"`** (`brokerage` `app/vue/components/MemberIssued.vue:51-54, 82`).
  - **Need.** Route a `command="--copy"` button press to `VeneerCopier.copy()` without repeating a `click` listener in the component.
  - **Nearest stock.** `createVeneerCopierPlugin()` (`src/browser/plugins.ts`) routes `command="--copy"` automatically inside a `Veneer` scope, whereas `brokerage` (`app/vue/App.vue:60-66`) creates its scope with `[...createBootstrapPlugins(), createVeneerModePlugin()]` alone and omits `createVeneerCopierPlugin()`.
  - **Veneer's to serve?** **No (already served).** Adding `createVeneerCopierPlugin()` to the page's `createVeneer` scope routes `--copy` without any manual `@click` handler.
