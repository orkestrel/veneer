# Recommendation: what to build next

This file ranks the engines, styles, and improvements that the 2026-10-14 research recommended for Veneer, and keeps the evidence behind each rank. It reconciles the candidate list in `tmp/research/candidates.md` with the verdicts of fidelity (Bootstrap fidelity and the native platform), value (consumer value), and accessibility (accessibility and engineering feasibility). The ranking advises; `.orkestrel/veneer/plan.md` and the user's rulings decide what is built.

Method:

- A candidate enters Build next when no verdict cuts it and a majority of the verdicts rates it build-next.
- Any other disagreement goes to the stronger evidence, then to the majority. § Disagreements records each ruling.
- A verdict's shape fix is adopted when its evidence holds. A verdict's missing candidate is added when the evidence supports it, and an added candidate carries the N series.

The user's 2026-10-15 ruling carried the ranked set with its engine work and relaxed the showcase-use rule for research E4 and research E5 (with research S11). The same ruling held research I1, research I8, and research I16 upstream in `@orkestrel/table` and `@orkestrel/form`. Tenets E4 and H4 in `.orkestrel/veneer/tenets.md` hold the standing rule.

Each ranked table runs in rank order, highest first. The Status column states what the tree holds: `built: FILE` names the file, `closed: gap n` names the gap in `.orkestrel/veneer/gaps.md`, `deferred`, `declined`, `scoped-out`, and `parked` name a row held with its reopen trigger in `.orkestrel/veneer/ideas.md`, and `open` names a decision that waits for a user ruling. The detail sections keep each design sketch of 2026-10-14; the guide section named in a Status owns the built behavior.

## Keys

- A bare path (`src/...`, `app/...`, `guides/...`) is relative to the Veneer repository root.
- `gap N` is the entry numbered N in `.orkestrel/veneer/gaps.md`, open or closed.
- `BS:` is `node_modules/bootstrap/`, pinned at 5.3.8. A `BS:` citation names the file and the symbol or selector that locates the place.
- `PV:<slug>` is `https://primevue.dev/<slug>`, kept at `tmp/primevue/html/<slug>.html`.
- `V3:<slug>` is `https://vuetifyjs.com/en/components/<slug>/`, read on 2026-10-14, not kept.
- `V0:<path>` is `https://0.vuetifyjs.com/<path>`, read on 2026-10-14, not kept.
- `lloyds:`, `terrain:`, `taverna:`, and `supervisor:` are Bootstrap 5 and Vue apps that skin Bootstrap with Halfmoon. `elements:`, `mailbox:`, and `scsr:` are non-Bootstrap frameworks. Each key names a sibling checkout `../<name>/` read on 2026-10-14. No such checkout is on this host, so a citation under these keys names the file and the behavior and carries no line number.
- Fidelity, value, and accessibility name the verdicts.
- A research code is written with its qualifier, for example research E3. E codes are engine candidates, I codes are improvements to existing modules, S codes are style additions, N codes are candidates that a verdict added, and C codes are library-wide conventions plus the theme pack factors item. Effort is S, M, L, or a range such as S-M.
- A measurement names its browser: Chromium 153.0.8010.12 through Playwright, 2026-10-14.
- Unverified marks a fact that is neither measured nor fetched. The links under platform and standards in § Sources are unfetched.

## Facts checked

| Fact | Where read |
| --- | --- |
| Native `focusgroup` at the floor: in a `<div role=toolbar aria-label=T focusgroup=toolbar>` that holds a plain button, a button with `disabled`, a button with `aria-disabled=true`, and a plain button, `ArrowRight` skips the `disabled` button, stops on the `aria-disabled` button, and does not wrap. `Tab` leaves the group for the next control. `Shift+Tab` returns to the last focused item, so the group remembers its stop. `Home` and `End` reach the ends. A `role=toolbar` without the attribute does not move on `ArrowRight`. `'focusgroup' in div` is `false`, so detect support by behavior. | Measured on Chromium 153.0.8010.12 through `playwright-core` with default switches and a `page.setContent` fixture, 2026-10-14. Re-measure on the Chromium that the tests install before research N2 builds on it. |
| The browser entry requires Chromium 153 or later and carries no fallback for the features it requires. | `guides/veneer.md` § Browser entry |
| CSS scroll anchoring follows a log. In a 200 px scroller whose items carry `overflow-anchor: none` and whose 1 px end sentinel carries `overflow-anchor: auto; scroll-initial-target: nearest`, the log opens at its end (41 of 41), follows text streaming into the last entry (101 of 101), follows an appended entry (121 of 121), and leaves a reader who scrolled up in place (40 of 141). `onscrollend`, `CSS.supports('container-type: scroll-state')`, and `content-visibility: auto` are supported. | Same measurement run. The recipe ships in `src/styles/surfaces/_follow.scss`; `guides/veneer.md` § Follow log documents it. |
| `taverna:app/` contains no "toast" in any case (0 matches), so the candidate list's taverna toast consumer does not exist. | taverna, case-insensitive search, 2026-10-14; not kept |
| No neighbor app depends on Veneer. lloyds, terrain, taverna, and supervisor each list `bootstrap ^5.3.8` and `halfmoon ^2.0.2`. | `package.json` of each app, 2026-10-14; not kept |
| `role="toolbar"` appears in `lloyds:app/browser/components/Toolbar.vue`, in `taverna:app/vue/components/content/EntityContent.vue`, and in the showcase's `Editor toolbar` `.btn-toolbar` in `app/browser/sections/button-group.html`. It does not appear in terrain or supervisor. | The named files; the showcase file is in the tree |
| supervisor's toasts never expire, and it keeps the quiet ones silent on purpose, which is application policy. | `supervisor:app/browser/ApplicationView.vue`, the branch that keeps quiet toasts silent |
| Bootstrap hides a toast until it carries `.show`: `.toast:not(.show)` is `display: none`. | `.toast:not(.show)` in `BS:scss/_toasts.scss` |
| The `BootstrapToast` class holds one toast at a time on hover and focus, schedules its hide only when `dismiss.automatic` allows, and takes `dismiss.overlay`. The `BootstrapToastInterface` type exposes `visible`, `phase`, `show`, and `hide`. | `src/browser/bootstrap/BootstrapToast.ts`; `BootstrapToastInterface` in `src/browser/types.ts` |
| Accounts, Mail, and Dispatch each host a `[data-vn-toaster]` with a `template[data-vn-toast]` and `data-vn-overlay`, and call `createVeneerToaster`. | `app/browser/pages/accounts.html`, `mail.html`, and `dispatch.html`; `app/browser/Accounts.ts`, `Mail.ts`, and `Dispatch.ts` |
| Bootstrap's `tooltip.js` has no keydown handler and hides on the trigger's `mouseleave`. The `BootstrapTip` class binds a capture `keydown` that hides a visible persistent tip on `Escape`. | `EVENT_MOUSELEAVE` in `BS:js/src/tooltip.js`; `src/browser/bootstrap/BootstrapTip.ts` |
| The `VeneerListbox` class clears its output, then fills it after a settle timer. The `VeneerDrag` class clears its output the same way and takes a `describe` option. | `#announce` and `#silence` in `src/browser/VeneerListbox.ts`; `src/browser/VeneerDrag.ts` |
| `.page-link` takes active and disabled paint only through `.active` or `.disabled` on the link or its parent. | `.page-link.active` and `.page-link.disabled` in `BS:scss/_pagination.scss` |
| Element focus is drawn by Bootstrap's formula: `src/styles/elements/_controls.scss` includes the `ring` mixin, which draws `--bs-focus-ring-width` and `--bs-focus-ring-color` with a forced-colors outline. | `src/styles/elements/_controls.scss`; `src/styles/_mixins.scss`; tenet P5 |
| The Contents search is `type="search"` and builds a visible Clear button, shown only for a non-blank query. The button routes through the `--clear` command. | `app/browser/factories.ts`; `app/browser/Showcase.ts` |
| `Records.ts` and `Prices.ts` read the `[data-table-move]` buttons that `@orkestrel/table` 0.0.12 binds. The binding disables the button that reaches a bound and hands focus to its sibling. | `app/browser/Records.ts`; `app/browser/Prices.ts`; `node_modules/@orkestrel/table/dist/src/browser/index.js` |
| The `VeneerPalette` class records the opener at open and refocuses it at close only when focus fell to `body` or stayed inside the closed surface. The rule lives in the `findOpener` and `returnFocus` helpers. | `src/browser/helpers.ts`; `src/browser/VeneerPalette.ts` |
| `@orkestrel/table` 0.0.12 binds `data-table-key`, `-column`, `-cell`, `-choices`, `-select`, `-expand`, `-sort`, and `-page`, and also `data-table-move`, `-limit`, `-range`, and `data-table-expand="page"`. | `node_modules/@orkestrel/table/dist/src/browser/index.js`; `guides/table.md` § Native binding |

## Build next

A candidate passes when no verdict cuts it and a majority rates it build-next. research E1 and research E2 pass. research E3 fails: the fidelity verdict cut it with the `focusgroup` measurement, and its toolbar need moves to research N2, which uses native `focusgroup` and needs no engine.

| Code | Title | Effort | Gap | Status | One line |
| --- | --- | --- | --- | --- | --- |
| research E1 | Toaster: a toast stack that adopts the toasts a page renders | M | gap 24; gap 35 | built: `src/browser/VeneerToaster.ts` (21640fa); closed: gap 24 | Native-track engine that composes Bootstrap's `Toast`. Fidelity and accessibility rate it build-next and value rates it build-later; no verdict cuts it. On 2026-10-14 Accounts, Mail, and Dispatch ran a toast by hand, Mail and Accounts hid it before overlays (gap 24), and Accounts and Mail announced from a region that is `display: none` until shown. lloyds, terrain, and supervisor render toast stacks with no `Toast` instance. Bootstrap has no queue (`Default` and `_maybeScheduleHide` in `BS:js/src/toast.js`). |
| research E2 | Follow log: a scroller that stays on the most recent entry | S | — | built: `src/browser/VeneerFollow.ts`, `src/styles/surfaces/_follow.scss` (6953db7) | CSS-first surface plus one command route. Fidelity and value rate it build-next and accessibility rates it build-later; no verdict cuts it. `supervisor:app/browser/components/FeedList.vue` and `taverna:app/vue/components/content/ChatContent.vue` hand-roll it, and the taverna file does not follow streaming text. Native scroll anchoring does the following at the floor (§ Facts checked). |

Builds on:

- research E1 builds on `BootstrapToast`, `VeneerHold`, the per-document `VeneerRegistry` as the `VeneerPalette` class uses it, and research N1 (the gap 24 option) first.
- research E2 builds on Invoker Commands routing as the `VeneerCopier` class uses it (`createVeneerCopierPlugin` in `src/browser/plugins.ts`), `VeneerHold`, `overflow-anchor`, `scroll-initial-target`, and `scrollend`.

## Build later

Each row is held with its reopen trigger in `.orkestrel/veneer/ideas.md` § Research items set aside, except the rows that name a built file or a gap. research N5 needs a user ruling before any work.

| Code | Title | Effort | Gap | Status | One line |
| --- | --- | --- | --- | --- | --- |
| research E3 | Roving focus engine | — | — | deferred; no `Roving` class and no `focusgroup` use exists in `src/` | Native `focusgroup` covers toolbars at the floor (measured). Keep a kernel only as a fallback, or for research E4 and research E5, and name its options after the tokens of `focusgroup`. |
| research E4 | Tree | L | gap 71; gap 73; gap 74 | built: `src/browser/VeneerTree.ts` (94ea317) | No Bootstrap app wanted one: supervisor chose flat indented rows. The keyboard weight is close to the deferred data-grid keyboard. Gaps 71, 73, and 74 carry the extensions. |
| research E5 | Input tags | — | gap 38 | built: `src/browser/VeneerTagger.ts` (53857f9) | No consumer on 2026-10-14. It is the next Autocomplete-family member by shape, not by demand. |
| research E6 | Number stepper | — | — | deferred | No consumer: lloyds and terrain carry native number fields with no steppers. |
| research E7 | Busy timing (grace and minimum hold) | — | — | deferred; the busy-button paint half shipped under research I9 | One consumer, a Vue composable (`supervisor:app/browser/composables/usePlaceholder.ts`). The busy-button paint half moves to research I9. |
| research E8 | Shortcut registry | — | — | deferred; the `event.code` fallback shipped under research N7 | One Bootstrap-app consumer (taverna). The `VeneerPalette` class already owns a shortcut, so generalize that one instead. |
| research E10 | Two-thumb range | — | — | declined as a baseline engine | No consumer, and `.form-range` defeats the native ticks. |
| research E11 | Rating | — | — | scoped-out | Reserved by `.orkestrel/veneer/plan.md` § Deferred triggers, with no consumer. A style-only shape over `.btn-check` radios is ready if one appears. |
| research I4 | Multiple selection in the Listbox family | — | gap 72 | superseded: gap 72 (open) owns closed-vocabulary multiple selection with a different contract | Gap 72 carries the contract. The iOS VoiceOver and `appearance: base-select` risks stay (§ Build-later detail). |
| research I7 | Intake page-wide drop | — | gap 26 | deferred; neither `data-vn-intake-scope` nor `data-vn-intake-overlay` exists in `src/` | One lineage (lloyds and terrain). The page-wide guard was left out by design. |
| research I10 | Palette ranking and drill-in | — | — | deferred | The consumers are inline searches that research I2 serves. Folding keywords into matching can ride with research I2. |
| research I12 | Carousel pause and announcement | — | — | deferred | No carousel autoplays anywhere, and each change is an oracle departure. |
| research I13 | Tab manual activation | — | — | deferred | A departure from Bootstrap with no consumer. |
| research S3 | Avatar group | — | gap 70 | gap 70 (open) adopts a plain `avatar` class; the group shape is deferred | Stock compositions pad differently, so gap 70 ships a plain avatar with styles and registered names only. research S3 keeps the group shape for when a consumer appears. |
| research S9 | Density scale | — | — | deferred | Compiled control and table padding would have to be restated. Start with a coarse-pointer target floor. |
| research S10 | Subtle button `btn-subtle-KEY` | — | — | deferred | No app asks for a subtle button. The stock utility triad already serves the subtle surfaces. |
| research S11 | Chip | — | — | built: `src/styles/components/_chip.scss` (53857f9) | Stock `.badge` and `.btn-check` served chips on 2026-10-14. A chip is needed only with research E5, and it was built with it. |
| research S13 | Sticky table header | — | gap 1; gap 3 | deferred; gap 1 open, gap 3 closed | No table consumer. Inside `.table-responsive` the header would not stick to the page (measured). |
| research S14 | Stacked table | — | — | deferred | Both consumers rearrange content, which a generic stack cannot reproduce. |
| research S16 | `content-visibility` lists | — | — | deferred | Measured hazard: it makes each item a containing block for the fixed panels that the `BootstrapPlacement` class positions. |
| research C9 | Theme pack factors | — | — | deferred; waits on research S9 | Registered radius and density factors, modeled on `mailbox:src/styles/_tokens.scss`. |
| research N5 | Find-in-page for Collapse (`hidden=until-found`) | — | — | open: needs a user ruling | It conflicts with `.collapse:not(.show)` and the intrinsic-collapse exclusion in tenet B1, so it needs a ruling first. |
| research N6 | Halfmoon-replacement pack | — | — | open: project decision | lloyds, terrain, taverna, and supervisor skin Bootstrap with Halfmoon. Adoption is a project decision. |

## Style only

Each following row is built at 6c5fde8.

| Code | Title | Effort | Gap | Status | One line |
| --- | --- | --- | --- | --- | --- |
| research S15 | Flush control | S | gap 41a; gap 41b | built: `src/styles/components/_flush.scss`; closed: gap 41a; gap 41b open | lloyds, terrain, and taverna hand-roll it. It needs a 3:1 rest boundary (gap 41a). |
| research S6 | Native `details` and `summary` defaults | S | — | built: `src/styles/elements/_details.scss` | supervisor and taverna's chat use `details`. `::details-content` and `interpolate-size` work at the floor (measured). |
| research S7 | Native `progress` and `meter` defaults | S | gap 11 | built: `src/styles/elements/_progress.scss`, `src/styles/elements/_meter.scss`; gap 11 open | supervisor uses a native `progress`. Bootstrap's `.progress` has no indeterminate state. |
| research S5 | Steps | S | gap 69 | built: `src/styles/components/_steps.scss`; gap 69 open | A list-group modifier keyed on `aria-current="step"`, landing after research N4. `taverna:app/vue/components/LifecycleStrip.vue` is the consumer. |
| research S2 | Status mark | S | — | built: `src/styles/components/_status.scss`, `src/styles/modifiers/_status.scss` | supervisor and taverna are the consumers. Meaning must not rest on color alone. |
| research S4 | Timeline | S | — | built: `src/styles/components/_timeline.scss` | A list-group variant, not a block of its own. Stock nearly serves taverna. |
| research S12 | Keycap modifier | S | — | built: `src/styles/components/_keycap.scss` | An opt-in modifier on `kbd`, using nested `kbd` for combinations. The showcase's Board help is the consumer. |

## Improve existing

| Code | Title | Effort | Gap | Status | One line |
| --- | --- | --- | --- | --- | --- |
| research S1 | Focus ring | S | gap 16 | closed: gap 16 (obsolete, withdrawn by tenet P5) | Every verdict agreed. lloyds, terrain, and supervisor hand-roll an outline, and the proposal unified the element and component focus colors. |
| research I1 | Table pager | M | — | closed upstream: `@orkestrel/table` 0.0.12 binds `data-table-move`, `-limit`, and `-range`; Records, Accounts, and Dispatch page natively (103e49c, d75cf12) | On 2026-10-14 Records, Accounts, and Dispatch hand-rolled it, and Records and Dispatch dropped focus to `body` at the last page. |
| research N1 | Toast option to hide on an overlay's show | S | gap 24 | closed: gap 24 (21640fa) | Mail and Accounts hid the toast by hand. It is research E1's prerequisite. |
| research I5 | Overlay focus return | S-M | gap 21 | closed: gap 21 (0aba624) | Every verdict agreed. Palette's rule exists to lift, and every neighbor app hand-rolls focus return. |
| research C5/C1 | Announcer defects | S | — | built: `describe` and clear-before-fill in `src/browser/VeneerDrag.ts`; `src/browser/VeneerToaster.ts` owns the announcer outputs (21640fa) | Drag repeated a sentence silently and hard-coded English, and the showcase toasts announced from a `display: none` region. |
| research I15 | Copier result | S | — | built: `src/browser/VeneerCopier.ts` writes `output[for]` (6953db7) | The showcase hand-rolled copy feedback for its Copy buttons. |
| research I6 | Modal keeps an authored `alertdialog` and honors `autofocus` | S | — | built: `src/browser/bootstrap/BootstrapModal.ts`, `src/browser/bootstrap/BootstrapTrap.ts` (0aba624) | taverna re-applies `alertdialog` after shown, and lloyds left the Modal family for native dialog autofocus. |
| research I9 | Disabled with a reason, plus the busy button (research N9) | S | gap 18 | built: `src/styles/components/_paint.scss` (6c5fde8) | Bootstrap's `pointer-events: none` hides the reasons on a disabled control. |
| research N2 | Toolbar arrow keys through native `focusgroup` | S | — | unbuilt; open: needs a user ruling; no `focusgroup` use exists in `src/`, `app/`, `guides/`, `skills/`, or `tests/` | A guide example, a showcase adoption, and a journey proof. No engine. |
| research S8 | Placeholder reduced motion | S | — | built: `src/styles/components/_placeholder.scss` (6c5fde8) | A guard Bootstrap lacks. taverna uses `placeholder-glow`. |
| research I2 | Remote suggestions for Autocomplete and Combobox | M | — | built: `query.vn.autocomplete` in `src/browser/constants.ts`, `data-vn-filter` and `data-vn-debounce` in `src/core/constants.ts` (83c2140) | taverna rebuilds the whole APG combobox only to load options on demand. |
| research I3 | Clear command | S | — | built: the `--clear` route in `src/browser/plugins.ts`, `src/styles/composables/_clear.scss` (6953db7) | The `VeneerCombobox` class already had `clear()`, and the showcase and taverna hand-rolled visible clears. |
| research N4 | Current state from `aria-current`, extended | S | gap 8 | closed: gap 8 (`src/styles/components/_current.scss`) | It feeds research I1 and research S5. |
| research I11 | Grouped dropdown sections | S | — | built: guide § Grouped dropdown sections (0aba624) | A proof and a guide example only. Placement's positioning was already proven. |
| research C6 | `Escape` in nested overlays | S | — | built: `matches nested Escape inside a %s` (modal and offcanvas) in `tests/src/browser/bootstrap/BootstrapDropdown.test.ts` (0aba624) | An oracle-parity proof only. |
| research S17 | Contrast gaps | S-M | gap 7; gap 11; gap 13; gap 28; gap 31; gap 41a; gap 41b | closed: gap 7, gap 41a; open: gap 11, gap 13, gap 28, gap 31, gap 41b | Recorded internal gaps that neighbor apps also work around. |
| research N3 | Tooltip and Popover `Escape` dismissal and hoverable panels | S-M | — | built: `src/browser/bootstrap/BootstrapTip.ts` (0aba624) | Neither Bootstrap nor Veneer met WCAG 1.4.13 on 2026-10-14. An opt-in departure. |
| research I8 | Expand-all over table rows | S-M | — | closed upstream: `@orkestrel/table` 0.0.12 binds `data-table-expand="page"` | One lineage, and the work sits upstream in `@orkestrel/table/browser`. |
| research I16 | Focused-input write guard | — | gap 33 | closed: gap 33 | Upstream in `@orkestrel/form/browser`. |
| research C3 | Dead-write audit | S | — | closed: `data-vn-expanded` is a documented author hook (guide § Listbox) | The `VeneerListbox` class wrote `data-vn-expanded`, and no rule in the styles read it. |
| research N7 | Keyboard-layout-independent Palette shortcut | S | — | built: `src/browser/VeneerPalette.ts` (83c2140) | The `VeneerPalette` class matched `event.key`; the non-Latin layout risk is unverified. |

## Cut

Each cut row names its home: a row with its reopen trigger in `.orkestrel/veneer/ideas.md`, a gap, or the Decline table in § Conventions.

| Code | Title | Effort | Gap | Status | One line |
| --- | --- | --- | --- | --- | --- |
| research E9 | Check-all group | — | — | declined | `data-table-page` already drives a native mixed checkbox in bound tables, and every consumer is a table. |
| research E12 | Date and time picker grid | — | — | scoped-out | Native inputs and `showPicker()` serve at the floor (measured). The date and time grids that `.orkestrel/veneer/plan.md` § Deferred triggers reserves cover it. |
| research E13 | Context menu | — | gap 76 | declined; gap 76 (open) adopts secondary-click contextual invocation | No consumer on 2026-10-14. Bootstrap ignores the secondary button, and Placement needs an element anchor. |
| research E14 | TreeSelect and CascadeSelect | — | — | declined | No consumer. It depends on research E4 and falls under the alternate-select exclusion in tenet B1. |
| research I14 | Time absolute title | — | — | declined | The guide gives absolute formatting to the page on purpose (guide § Relative time), and `title` is a weak channel. |
| part of research S10 | `text-bg-subtle-KEY` helper | — | — | declined | The stock utility triad already composes it. |
| research N10 | `appearance: base-select` and `interestfor` | — | — | declined | Both are present at the floor but would replace covered families (tenet B1). |
| part of research I9 | Scope-wide click guard for `aria-disabled` | — | — | declined | It would swallow application handlers. |
| part of research E1 | Toast swipe dismiss | — | — | declined | Bootstrap has no counterpart. |

No verdict contests these cuts: Menubar, MegaMenu, flyouts, SpeedDial, FAB, Dock, galleries, ScrollTop, infinite scroll, a JavaScript virtual scroller, masks, OTP, PickList, OrderList, Kanban as a module, TreeTable and grid editing, MeterGroup, custom scrollbars, overflow priority+, an empty-state class, application policies, providers, native dialog and top-layer menus, layout primitives, calendars and charts, image states, color pickers, a dropzone component, and pass-through modes.

## Build-next detail

### research E1: Toaster

Status: built at 21640fa as `src/browser/VeneerToaster.ts`; guide § Toast stack owns the behavior, and `VeneerToasterInput` and `VeneerToasterOptions` in `src/browser/types.ts` own the contract. The `toast-queue` reference section demonstrates it. Effort M.

**Verdicts.** Fidelity build-next, accessibility build-next, value build-later. No verdict cuts it, so it qualifies. § Disagreements explains the ranking.

**Consumers.**

- Showcase: on 2026-10-14 Accounts, Mail, and Dispatch each constructed one reused toast. Mail and Dispatch carried an Undo control with automatic hiding off. Mail and Accounts hid the toast by hand before an overlay opened (gap 24). Accounts and Mail announced from a toast that stays `display: none` until shown, and Dispatch's toast had no live role. The showcase needed reliable announcement and overlay behavior more than a queue. Accounts, Mail, and Dispatch host a `[data-vn-toaster]` and call `createVeneerToaster`.
- lloyds and terrain count as one design lineage of forked twins. `lloyds:app/browser/components/ToastHost.vue` and its terrain twin render `.toast.show` from a store with no `Toast` instance. Successes hide themselves and failures persist (`lloyds:app/browser/stores/ToastStore.ts`).
- supervisor: `supervisor:app/browser/ApplicationView.vue` derives fact-bound toasts that never expire. It keeps some silent on purpose, which is application policy.
- taverna: none.
- Caveat: every neighbor consumer is prospective, because no neighbor app depends on Veneer. Each of them renders its toasts with Vue, so a `push()` that only clones a template would not serve them. Neighbor adoption needs the Vue face at chunk S18, and `src/vue/composables/index.ts` is empty.

**Bootstrap-faithful shape.**

```html
<div class="toast-container position-fixed bottom-0 end-0 p-3" data-vn-toaster data-vn-limit="3">
	<!-- Toasts the page renders (v-for, server markup) or that push() clones: Bootstrap's own
	     toast anatomy, carrying no live role because the engine owns the announcement. -->
	<div class="toast" aria-atomic="true">
		<div class="d-flex">
			<div class="toast-body">Saved Pine Street.</div>
			<button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
		</div>
	</div>
	<template data-vn-toast>
		<div class="toast" aria-atomic="true">
			<div class="d-flex">
				<div class="toast-body" data-vn-toast-text></div>
				<button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
			</div>
		</div>
	</template>
	<p class="visually-hidden" data-vn-toaster-more></p>
</div>
```

**What the engine does.**

- Adopting toasts: the engine adopts the toasts a page inserts. A `MutationObserver` on the host's children follows the precedent of `VeneerCombobox`, which rereads its select. The engine constructs a `BootstrapToast` for each `.toast` with `dismiss.automatic: false`.
- Timers: the engine runs the timers itself, so hovering or focusing anywhere in the stack holds every timer. The `BootstrapToast` class has no pause API, and Bootstrap's hold covers one toast only.
- Visible limit:
  - It shows at most `data-vn-limit` toasts. The rest wait unshown, and Bootstrap's `.toast:not(.show)` already removes them from layout, the Tab order, and the accessibility tree (`.toast:not(.show)` in `BS:scss/_toasts.scss`).
  - It writes the waiting count as text ("2 more") into `[data-vn-toaster-more]` and as `data-vn-hidden-count` for CSS.
  - Making any visible card past the limit `inert` matters only if a later "deck" display shows overflow cards.
- Announcing:
  - The engine owns visually hidden regions, mounted at boot: a polite `<output>`, whose implicit role is `status` (measured), and an assertive region.
  - For each message it clears the region and then fills it (research C5).
  - The message's severity picks the region.
  - A present-only `data-vn-silent` keeps a toast quiet, for supervisor's silent toasts.
  - The anatomy check refuses an adopted toast that carries `role="status|alert"` or `aria-live`, as `LISTBOX_ANATOMY` refuses bad markup. One live channel, not two.
- Persistence: an alert-severity toast, or one that holds an interactive control such as Undo, never hides by itself unless the author asks.
- Focus: it never moves focus (`V0:components/semantic/snackbar`).
- Removal: it removes on `hidden.bs.toast` only the nodes it cloned from the template.
- Overlays:
  - With an opt-in, it holds the queue while an engine-held `aria-modal` surface is open: nothing shows and timers pause. `VeneerPalette`'s shortcut reads that same state (guide § Command palette).
  - The opt-in matters because supervisor keeps its toasts stacked over its drawer on purpose (`supervisor:app/browser/ApplicationView.vue`).
  - There is no z-index token. Bootstrap's order already puts `$zindex-toast` at 1090, over the modal at 1055 (`$zindex-toast` and `$zindex-modal` in `BS:scss/_variables.scss`), and the sheet owns overlay stacking with no engine overlay stack (guide § Browser entry).

**Sass and custom properties.** `src/styles/composables/_toaster.scss` paints an alert toast through Bootstrap's own `--bs-toast-*` variables and leaves a status toast on Bootstrap's values (guide § Toast stack). The knobs stay Bootstrap's own `--bs-toast-spacing`, `--bs-toast-zindex`, and `--bs-toast-max-width` (`.toast` custom properties in `BS:scss/_toasts.scss`). Any enter or exit motion goes through the `transition` and `reduced-motion` mixins.

**Native base.** `<template>`, `<output>`, and `MutationObserver`.

**Composition.**

- It composes `BootstrapToast`, `VeneerHold`, and the per-document `VeneerRegistry` the way `createVeneerPalettePlugin` in `src/browser/plugins.ts` reaches its Modal. That is gap 35's nearest stock, so gap 35 does not block it. Gap 35 is closed.
- Events: `admit.vn.toaster` (cancelable, before a toast shows) and `release.vn.toaster` (after its `hidden`), both in `src/browser/constants.ts`.
- `push` takes `VeneerToasterInput` (`text`, `delay`, `severity`, `silent`) and clones the template for pages without a framework.

**Behaviors to bring, by source.**

| Behavior | Source |
| --- | --- |
| Visible limit with a hold strategy | `V3:snackbar-queue` (`total-visible`, `display-strategy`) |
| A hold across the whole stack that resumes only after both hover and focus leave | `V0:components/semantic/snackbar` |
| An announcer mounted before the first toast and cleared before each refill | `V0:components/semantic/snackbar` |
| Severity mapped to the announcing region | `V0` `useNotifications` |
| Failures that persist | `lloyds:app/browser/stores/ToastStore.ts` |
| A "+N" count | `elements:src/browser/factories/createToast.ts` |

Declined: swipe dismiss, which has no Bootstrap counterpart.

**WAI-ARIA.** There is no APG toast pattern. The relevant pieces are the WAI-ARIA `status` and `alert` live regions (see [APG Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)), WCAG 4.1.3 Status Messages and 2.2.1 Timing Adjustable (see [WCAG 2.2](https://www.w3.org/TR/WCAG22/)), and Bootstrap's own docs, which ask that the live region exist before the toast is generated (see [Bootstrap toasts accessibility](https://getbootstrap.com/docs/5.3/components/toasts/#accessibility)).

**Proof.** There is no oracle, so module cases cover it:

- The announcer's text sequence, including an identical repeat.
- Live-region readings through `readAccessibilityNode` from `@orkestrel/test/browser`.
- `userEvent` hover and Tab holds across the stack.
- The limit and the count text.
- Silent toasts, and alert persistence.
- Refusal of an authored live role.
- The hold under an open Modal.
- Reduced motion.
- Teardown that leaves authored nodes in place.

The showcase's Mail, Accounts, and Dispatch pages adopt the Toaster, and their journeys read the announcement.

**Risks.**

- Some screen readers might ignore a live region outside an open `aria-modal` dialog (unverified).
- A framework re-render can remove a node that the engine holds a `Toast` for. The engine must destroy that `Toast` when its node is removed.
- Effort is M.

**Sequence.** research N1 (the gap 24 option) and the showcase's persistent announcer (research C5/C1) landed in 21640fa before research E1. Both stand alone and serve the showcase.

### research E2: Follow log

Status: built at 6953db7 as `src/browser/VeneerFollow.ts` with `src/styles/surfaces/_follow.scss`; guide § Follow log owns the behavior. The `log-tail` reference section demonstrates it, and the events `follow.vn.follow` and `leave.vn.follow` are in `src/browser/constants.ts`. The optional no-script Jump control inside the scroller was not built; the shipped Jump is the `button[command="--follow"]` outside the log. Effort S.

**Verdicts.** Fidelity build-next, value build-next, accessibility build-later. No verdict cuts it, so it qualifies.

**Consumers.**

- `supervisor:app/browser/components/FeedList.vue` keeps:
  - a stuck flag with a 1 px tolerance;
  - following keyed on an admission ordinal, because the entry count stops changing at the 500-entry cap;
  - a Jump button wired by `aria-controls`;
  - `role="log"` on the list.
- `taverna:app/vue/components/content/ChatContent.vue` scrolls only when the message count or the streaming flag changes. Tokens growing inside the streaming message are not followed, and a reader who scrolled up is pulled back down by every message.
- The `log-tail` reference section is the showcase specimen that tenet H4 requires.

**Bootstrap-faithful shape.** CSS comes first, following the measured design.

```html
<div id="feed" class="overflow-auto" role="log" aria-label="Activity" tabindex="0" data-vn-follow>
	<article class="border-bottom py-2">…</article>
	<article class="border-bottom py-2">…</article>
	<div data-vn-follow-end></div>
</div>
<button type="button" class="btn btn-sm btn-secondary" command="--follow" commandfor="feed" hidden>
	Jump to newest
</button>
```

**The CSS partial, `surfaces/_follow.scss`.** The `surfaces` layer holds attribute APIs (guide § Styles sheet).

- `[data-vn-follow] > :not([data-vn-follow-end]) { overflow-anchor: none }`.
- `[data-vn-follow-end] { overflow-anchor: auto; block-size: 1px; scroll-initial-target: nearest }`.
- With these rules the browser itself:
  - opens the log at its end;
  - follows appended entries and text streaming into the last entry;
  - leaves a reader who scrolled up alone.
- An optional no-script Jump control can sit inside the scroller. The scroller gets `container-type: scroll-state`, and the control is shown under `@container scroll-state(scrollable: bottom)` (measured). The cost: a button inside `role="log"` becomes log content. supervisor keeps its Jump outside the log.

**The engine.**

- It routes `button[command="--follow"][commandfor]` the way the `VeneerCopier` class routes `--copy` (`createVeneerCopierPlugin` in `src/browser/plugins.ts`).
- On Jump, it scrolls the sentinel into view (instantly under reduced motion), then moves focus to the log host before the button hides. supervisor removes its button with `v-if` on press and drops focus (`supervisor:app/browser/components/FeedList.vue`).
- It writes a present-only `data-vn-following` on the host and toggles the outside Jump's `hidden` through `VeneerHold`.
- It reads the following state at `scrollend`, so its own scroll never reads as the reader leaving.
- It never writes `role`, `aria-live`, or `aria-busy`. taverna puts `aria-live` on an inner wrapper (`taverna:app/vue/components/content/ChatContent.vue`), so those choices stay the page's.
- Events: `follow.vn.follow` and `leave.vn.follow`.

**Sass and custom properties.** None is required. Any smooth scroll goes through the `reduced-motion` mixin.

**Native base.**

- `overflow-anchor` (see [MDN overflow-anchor](https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-anchor)).
- `scroll-initial-target`, scroll-state container queries, and `scrollend`, all present at the floor (measured).
- Invoker Commands, which the floor already requires (guide § Browser entry).

**Behaviors to bring.**

| Behavior | Source |
| --- | --- |
| Follow only while stuck | `supervisor:app/browser/components/FeedList.vue` |
| Follow growth, not counts | supervisor's ordinal, and the streaming finding in taverna |
| A Jump control that re-sticks | `supervisor:app/browser/components/FeedList.vue` |
| `aria-busy` while streaming, set by the page | `taverna:app/vue/components/content/ChatContent.vue` |
| Start at the bottom | `V3:infinite-scroller` side `start` |

Never use `flex-direction: column-reverse`, which reverses the reading order (`tmp/research/candidates.md`, entry research E2). The guide states chronological DOM order.

**WAI-ARIA.** The `log` role (see [WAI-ARIA 1.2 log](https://www.w3.org/TR/wai-aria-1.2/#log)). There is no APG pattern, and the keyboard surface is the focusable scroller plus the Jump button.

**Proof.**

- CDP wheel and `PageUp` to leave the bottom.
- Appended entries, text growth inside the last entry, and late-loading images.
- A Jump press, with focus asserted on the host.
- Reduced-motion emulation.
- `role=log` read through `readAccessibilityNode`.
- A showcase specimen.
- A guide note on the re-announcement a filter re-render causes (`supervisor:app/browser/components/FeedList.vue`).

**Risks.**

- A change to the anchor node itself suppresses anchoring.
- research S16's `content-visibility` must stay off these items.

**Effort.** S.

## Build-later detail

Each entry records the shape sketched on 2026-10-14. Entries are sketches; the reopen trigger and status of each live in `.orkestrel/veneer/ideas.md`, except for the entries that name a built file, a gap, or a user ruling.

### research E3: Roving focus engine

- **Status.** Deferred. No `Roving` class and no `focusgroup` use exists in `src/`. research E4 and research E5 shipped without a shared kernel, so the trigger has not fired.
- **Verdicts.** Fidelity cut it; value and accessibility rated it build-next. § Disagreements rules that the need moves to research N2.
- **Shape, if it is ever built.**
  - A `Roving` class with no plugin, listening on its host and never through a document capture route, so the Dropdown and Listbox handlers keep priority.
  - It reads `aria-orientation` at keydown time, because lloyds switches its toolbar between row and column by media query (`lloyds:app/browser/components/Toolbar.vue`).
  - It keeps `aria-disabled` items focusable.
  - It refuses radio groups, text inputs, and selects inside the host.
  - It names its options after the tokens of `focusgroup` (inline or block, wrap, memory) so it can retire.
- **When to build it.** Only if a floor change loses `focusgroup`, or if research E4 or research E5 needs an internal kernel.
- **WAI-ARIA.** See [APG Toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/).
- **Risk.** It duplicates a platform feature.

### research E4: Tree

- **Status.** Built at 94ea317 as `src/browser/VeneerTree.ts`, the flat list-group with a typed `attr(aria-level)` indent; guide § Navigation tree owns the behavior, and the `tree` reference section demonstrates it. Gap 71 (reorder), gap 73 (filter), and gap 74 (checkbox policy) carry the extensions, and `.orkestrel/veneer/ideas.md` holds the selection modes. Effort L.
- **Shape.** Prefer the flat form.

  ```html
  <div class="list-group" role="tree" aria-label="Runs" data-vn-tree>
  	<div class="list-group-item" role="treeitem" aria-level="1" aria-setsize="3" aria-posinset="1" aria-expanded="true">…</div>
  	<div class="list-group-item" role="treeitem" aria-level="2" aria-setsize="2" aria-posinset="1">…</div>
  </div>
  ```

  - Indent with `padding-inline-start: calc(var(--bs-list-group-item-padding-x) + (attr(aria-level type(<integer>), 1) - 1) * var(--vn-tree-indent, 1.25rem))`. Typed `attr()` is supported at the floor (measured).
  - Draw the chevron with the `chevron` mixin in `src/styles/_mixins.scss`, as `src/styles/composables/_tree.scss` does.
  - Avoid nested list-groups.
  - Start with navigation only, with no selection modes and no drag.
- **Behaviors.**
  - The APG keys: `Up` and `Down`; `Right` to expand or enter; `Left` to collapse or climb; `Home` and `End`; `*`; typeahead (`V0:components/disclosure/treeview`).
  - Lazy children through a cancelable request (`V3:treeview` `load-children`).
  - Active kept separate from selected (`V0`).
  - Selection named leaf, independent, or classic when it comes later (`V3`).
- **WAI-ARIA.** See [APG Tree View](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).
- **Consumers.** `supervisor:app/browser/components/StackItem.vue` chose flat rows, and scsr is not a Bootstrap app. The showcase's `tree` section is the built consumer.
- **Proof.** Every APG key, plus level, setsize, and posinset read through `readAccessibilityNode`.
- **Risks.**
  - Effort is L.
  - The `VeneerDrag` class binds direct children and crosses groups in host order, which does not map to indent (`createVeneerDragPlugin` in `src/browser/plugins.ts`). Gap 71 keeps this hazard.
  - The keyboard weight approaches the deferred grid keyboard (`.orkestrel/veneer/plan.md` § Deferred triggers).

### research E5: Input tags

- **Status.** Built at 53857f9 as `src/browser/VeneerTagger.ts`; guide § Input tags owns the behavior, and the `tags-input` reference section demonstrates recipients. The remove target is 24 px, a token commits with `new Option(label, value, true, true)`, and the borrowed select never takes `hidden` (gap 38, open).
- **Shape.** The candidate's shape (`tmp/research/candidates.md`, entry research E5), with these fixes. The candidate's base is a `.form-control` wrapper that holds removable `.badge` chips, each with a `.btn-close`, a text input, and a borrowed `select multiple` whose selected options are the committed tokens.
  - Paint the `.form-control` wrapper on `:focus-within` from `--vn-form-focus-border`, which the `.form-control:focus` rule in `src/styles/components/_paint.scss` sets.
  - Size remove buttons to 24 px. A `.btn-close` inside a `.badge` is about 18 px (`$badge-font-size` and the `$btn-close-*` variables in `BS:scss/_variables.scss`).
  - Borrow the `select multiple` the way the `VeneerCombobox` class borrows its select: visually hidden, `tabindex="-1"`, `aria-hidden`, with focus redirected (guide § Combobox field). Never use `hidden`, because of gap 38.
  - Keep the Listbox popup frame outside any `.input-group` (guide § Listbox).
  - Commit a token with `new Option(text, value, true, true)`.
- **Behaviors.**
  - The PrimeVue keymap (`PV:inputtags`): `Enter` adds, `Backspace` on empty removes, `Left` enters the chips.
  - Paste splitting.
  - Announced duplicate and maximum refusals.
  - Remove buttons named "Remove <label>".
  - A popup that stays open after a pick (`V0:components/forms/combobox`).
- **WAI-ARIA.** See [APG Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), plus a list of buttons.
- **Consumers.** None on 2026-10-14.
- **Proof.** The keymap, `FormData`, reset, `required`, and the announcement sequence.
- **Risks.**
  - Whether `beforeinput` reports `deleteContentBackward` on an empty input was unverified; the Chromium test observes it (guide § Input tags).
  - Mobile IMEs cannot be proven in the desktop suite (guide § Input tags); chunk S17 holds the device proof boundary.

### research E6: Number stepper

- **Status.** Deferred.
- **Shape.**

  ```html
  <div class="input-group" data-vn-number>
  	<button type="button" class="btn btn-secondary" tabindex="-1" command="--step-down" commandfor="qty" aria-label="Decrease quantity">−</button>
  	<input id="qty" type="number" class="form-control" min="0" max="99" step="1">
  	<button type="button" class="btn btn-secondary" tabindex="-1" command="--step-up" commandfor="qty" aria-label="Increase quantity">+</button>
  </div>
  ```

  - The engine calls `stepUp()` or `stepDown()`, which dispatch nothing, then dispatches `input` and `change`.
  - A button at its bound gets native `disabled`.
  - Hide the UA spin buttons only inside `[data-vn-number]`.
  - Drop `Shift` x10 and `PageUp` and `PageDown`.
- **WAI-ARIA.** See [APG Spinbutton](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/). The native input already exposes the role.
- **Consumers.** None. lloyds and terrain carry native number fields without steppers, for example `lloyds:app/browser/components/BuildingTable.vue`.

### research E7: Busy timing

- **Status.** Deferred; the busy-button paint half shipped under research I9.
- **Shape.** `begin()` and `end()` methods. The engine writes `aria-busy` and never reads it as input. The grace period lives in CSS where possible.
- **Alternative.** A Vue composable. supervisor's version is a 75-line composable (`supervisor:app/browser/composables/usePlaceholder.ts`).
- **Proof.** Fake timers across grace, minimum, and resume.
- **Risk.** `aria-busy` is read unevenly (unverified; see [WAI-ARIA 1.2 aria-busy](https://www.w3.org/TR/wai-aria-1.2/#aria-busy)).

### research E8: Shortcut registry

- **Status.** Deferred; the `VeneerPalette` class already falls back to `event.code` for letter keys (research N7) and projects `aria-keyshortcuts` (guide § Command palette).
- **Shape.**
  - Generalize `VeneerPalette`'s per-document claim map (`static #claims` in `src/browser/VeneerPalette.ts`) into one registry that `VeneerPalette` joins.
  - The first consumer is an Autocomplete that focuses its input on a shortcut, as `taverna:app/vue/components/CommandBar.vue` does.
  - Key display fills `<kbd data-vn-keys="Mod+K">` with nested `<kbd><kbd>Ctrl</kbd>+<kbd>K</kbd></kbd>`, which Bootstrap already styles (the `kbd` rule in `BS:scss/_reboot.scss`).
  - Fall back to `event.code` for letter keys (research N7).
- **WAI-ARIA.** `aria-keyshortcuts` (see [WAI-ARIA 1.2 aria-keyshortcuts](https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts)) and WCAG 2.1.4.
- **Risks.** Keys the browser reserves (guide § Native departures lists `Control+K`), and double binding.

### research E10: Two-thumb range

- **Status.** Declined as a baseline engine. A reopen needs the authorization that `.orkestrel/veneer/plan.md` § Deferred triggers requires.
- **Shape.**
  - `<div class="vn-range" data-vn-range>` holding two `input.form-range` and a shared track painted from `--vn-range-start` and `--vn-range-end`.
  - Both inputs' tracks are transparent. The inputs take `pointer-events: none`, restored on the thumbs only.
  - Ticks are drawn in CSS from the `datalist` values, because `.form-range` sets `appearance: none` (`BS:scss/forms/_form-range.scss`).
  - Clamp in script without rewriting `min` or `max`. When the values coincide, raise the thumb that can move toward the pointer.
- **WAI-ARIA.** See [APG Multi-Thumb Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/). Each thumb needs its own label and `aria-valuetext`.
- **Consumers.** None.
- **Proof.** CDP touch on coincident thumbs.
- **Risk.** Chromium exposes no computed style for range thumbs (guide § Component paint).

### research E11: Rating

- **Status.** Scoped-out. The authorization that `.orkestrel/veneer/plan.md` § Deferred triggers requires gates it.
- **Shape.**
  - `<fieldset class="rating"><legend>…</legend>` with radios that reuse `.btn-check`'s visually hidden anatomy (the `.btn-check` rule in `BS:scss/forms/_form-check.scss`).
  - Focus is drawn through `:focus-visible + label`.
  - Fill in DOM order with `label:has(~ :checked)`, never `row-reverse`, which violates WCAG 1.3.2 and 2.4.3.
  - The glyph comes from a Veneer token, because the styles face must not call `escape-svg` (the `boundary` rule).
  - A visible "No rating" radio clears the rating.
- **WAI-ARIA.** See [APG Radio Group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/).
- **Consumers.** None.

### research I4: Multiple selection in the Listbox family

- **Status.** Superseded: gap 72 (open) owns closed-vocabulary multiple selection with `values`, `toggle(value)`, Select all, and a cancelable `select`. The risks that follow stay.
- **Risks.**
  - iOS VoiceOver ignores `aria-activedescendant` changes (guide § Native departures).
  - `appearance: base-select` computes for `select multiple` at the floor (measured), but it falls under the alternate-select exclusion in tenet B1.

### research I7: Intake page-wide drop

- **Status.** Deferred; neither `data-vn-intake-scope` nor `data-vn-intake-overlay` exists in `src/`.
- **Shape.** An opt-in `data-vn-intake-scope="document"` and an authored `[data-vn-intake-overlay]`. The over tint is the Files window's `card-header` band, because gap 26 closed that way; the sheet supplies a subtle-primary background and a dashed outline (guide § File intake).
- **Consumers.** One lineage: `lloyds:app/browser/composables/useDragDrop.ts` and its terrain twin.
- **Risks.**
  - An early refusal is unreliable for extension-based accept lists (see the accept-matching paragraph in guide § File intake).
  - Operating-system drags remain manual proof boundaries (guide § File intake; chunk S17).

### research I10: Palette ranking and drill-in

- **Status.** Deferred.
- **Shape.**
  - `data-vn-keywords` folded into matching. It can ride with research I2.
  - Ranking happens inside groups and only for a non-blank query.
  - Drill-in uses a prevented `select.vn.palette` that swaps in a group with a Back option, and the group's name is announced.
  - Footer hints use nested `kbd`.
- **Consumers.** taverna and scsr. scsr is not a Bootstrap app.

### research I12: Carousel pause and announcement

- **Status.** Deferred.
- **Shape.** Opt-in options, all off by default so oracle parity holds.
- **Required piece.** A documented rotation-control recipe, because APG and WCAG 2.2.2 require one (see [APG Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)).
- **Consumers.** None; nothing under `app/browser` uses `data-bs-ride`.

### research I13: Tab manual activation

- **Status.** Deferred.
- **Shape.** An opt-in departure from Bootstrap's automatic activation (`_keydown` in `BS:js/src/tab.js`).
- **Consumers.** None.

### research S3: Avatar group

- **Status.** Gap 70 (open) adopts a plain `avatar` class with equal geometry for image, initials, and icon, because stock compositions pad differently; the group shape that follows stays deferred.
- **Shape.** When a consumer appears, ship only `.avatar-group` overlap (`--vn-avatar-overlap`, ringed in `var(--bs-body-bg)`) and an initials fallback. Write "+N" as text.
- **Why so little.** Stock compositions use `.rounded-circle` plus the object-fit utilities (`object-fit` in `BS:scss/_utilities.scss`), and gap 70 carries the single-avatar class.

### research S9: Density

- **Status.** Deferred.
- **First step.** A coarse-pointer target floor that extends the Listbox's (the coarse-pointer rule in `src/styles/surfaces/_listbox.scss`) to the controls the engine owns. WCAG 2.5.8 sets 24 px.
- **Later.** Retune only the custom properties Bootstrap exposes: `--bs-btn-padding-*`, `--bs-list-group-item-padding-*`, `--bs-nav-link-padding-*`, `--bs-dropdown-item-padding-*`, and `--bs-pagination-padding-*`. Leave controls and tables to `-sm` and `.table-sm`. Form-control and table-cell padding are compiled (`.form-control` in `BS:scss/forms/_form-control.scss`; `$table-cell-padding-y` and `$table-cell-padding-y-sm` in `BS:scss/_tables.scss`), and restating them violates tenet P2.

### research S10: Subtle button

- **Status.** Deferred.
- **Shape.** `btn-subtle-KEY` generated with `@each` over `$theme-colors` (the modifier pattern in `src/styles/modifiers/_drag.scss`).
  - It sets `--bs-btn-color`, `--bs-btn-bg`, and `--bs-btn-border-color` from `--bs-KEY-text-emphasis`, `--bs-KEY-bg-subtle`, and `--bs-KEY-border-subtle`.
  - Hover and active states use a `color-mix` state layer.
  - Each pair needs a pack contrast assertion.
- **Consumers.** None ask for a subtle button.

### research S11: Chip

- **Status.** Built at 53857f9 as `src/styles/components/_chip.scss`, with research E5.
- **Gate.** It waited for research E5.
- **Shape.** A 24 px remove target.

### research S13: Sticky table header

- **Status.** Deferred; gap 1 (sticky offset) is open and gap 3 (svh heights) is closed.
- **Shape.** `table-sticky` makes `thead th` stick at `var(--vn-sticky-size, 0)` (gap 1), with a z-index lower than `$zindex-dropdown`.
  - `.sticky-top` sits at 1020, over dropdowns at 1000 (`$zindex-sticky` and `$zindex-dropdown` in `BS:scss/_variables.scss`), which is why taverna gave it up (`taverna:app/vue/components/ContentHeader.vue`).
  - Inside `.table-responsive` a sticky header binds to that scroller instead of the page (measured; `.table-responsive` in `BS:scss/_tables.scss`), so document a block-bounded scroller (gap 3, closed: the `svh-KEY` heights in guide § Viewport heights).
  - Cells are already opaque (the cell `background-color` in `BS:scss/_tables.scss`).
- **Proof.** WCAG 2.4.11, with `scroll-padding-top` on the scroller.

### research S14: Stacked table

- **Status.** Deferred.
- **Shape.** `table-stack-md` and its siblings, with `td::before { content: attr(data-label) / "" }` so the label stays out of each cell's accessible name (the alt-text syntax is unverified).
  - Under `display: block` and `display: grid`, Playwright's accessibility snapshot still showed table roles at the floor (measured). Other engines are unverified.
- **Consumers.** Both rearrange content: `lloyds:app/browser/components/CarrierResults.vue` and `taverna:app/vue/components/content/entity/JunctionTable.vue`.

### research S16: content-visibility lists

- **Status.** Deferred.
- **Hazard.** `content-visibility: auto` made an item the containing block for a `position: fixed` child (measured). The `BootstrapPlacement` class positions every panel fixed (guide § Browser entry), so a dropdown inside such an item would anchor to the item.
- **Shape.** Opt-in, on items that hold no overlay, and kept off Drag hosts and research E2 logs.

### research C9: Theme pack factors

- **Status.** Deferred; waits on research S9.
- **Shape.** Registered radius and density factors (`mailbox:src/styles/_tokens.scss`).

### research N5: Find-in-page for Collapse

- **Status.** Open: needs a user ruling before any work.
- **The idea.** `hidden="until-found"` plus a `beforematch` listener that calls `show()`. `onbeforematch` is present at the floor (measured).
- **The conflict.** Bootstrap's `.collapse:not(.show) { display: none }` rule in `BS:scss/_transitions.scss` defeats it, and the intrinsic-collapse exclusion in tenet B1 covers the change.

### research N6: Halfmoon-replacement pack

- **Status.** Open: project decision.
- **Evidence.**
  - lloyds, terrain, taverna, and supervisor skin Bootstrap with Halfmoon 2.0.2 (their `package.json` files).
  - Some of their hand-rolled CSS only undoes Halfmoon: lloyds restores the outlines Halfmoon strips (`lloyds:app/browser/styles/main.scss`), and taverna notes Halfmoon has no transparent border (`taverna:app/vue/components/EntityField.vue`).
- **The question.** Whether those apps become consumers depends on a pack replacing that skin. That is a project decision.
- **Related sequencing.** The Vue face at chunk S18 (`src/vue/composables/index.ts`, empty) is the path by which the neighbor Vue apps would adopt research E1, research I5, and research I6.

## Improvements detail

### research S1: Focus ring

- **Status.** Closed: gap 16 (obsolete, withdrawn by tenet P5). Effort S.
- **Evidence.**
  - Gap 16 reads Bootstrap's half-opacity ring at about 1.7 to 1.9:1.
  - Bootstrap's scss has no `forced-colors` rule.
  - lloyds, terrain, and supervisor hand-roll an outline: `lloyds:app/browser/styles/main.scss`, `terrain:app/browser/styles/index.scss`, and `supervisor:app/browser/styles/focus.css`. taverna's sheet only imports Halfmoon.
- **Withdrawn proposal.**
  - The proposal drew one `:focus-visible` outline for both the element defaults (`src/styles/elements/_controls.scss`) and Bootstrap's interactive component classes, in one color: gap 16's `--bs-primary-text-emphasis`.
  - It reused `--bs-focus-ring-width` and added only `--vn-focus-color` and `--vn-focus-offset`.
  - It neutralized the focus box-shadows wherever the outline was drawn, including those `src/styles/components/_paint.scss` sets, so two rings never stacked.
  - It covered the `.btn-check:focus-visible + .btn` rule of `BS:scss/_buttons.scss`.
  - It mapped the outline to `Highlight` under `forced-colors`.
  - Bootstrap already raises a focused grouped button (the `.btn-group > .btn:focus` rule in `BS:scss/_button-group.scss`), so the ring was not clipped.
- **Withdrawn proof.** `readOutlineColors` in `tests/setupBrowser.ts` read the outline at 3:1 in both modes and in every pack.
- **What holds.** Tenet P5 draws focus by Bootstrap's translucent ring over the pack's primary and a field's focus border, and ships no solid, dark, or contrast-stepped ring. `src/styles/elements/_controls.scss` includes the `ring` mixin. No `--vn-focus-color` or `--vn-focus-offset` exists in `src/`. Forced-colors focus on components is gap 60 (open). The `focus` rule governs a focus-paint change. Commits 8d01f7f, 2ccd3ad, and 8487696 drew and kept the one ring.

### research I1: Table pager

- **Status.** Closed upstream: `@orkestrel/table` 0.0.12 binds `data-table-limit`, `data-table-move`, `data-table-range`, and `data-table-expand="page"` (guides/table.md § Native binding), and Records, Accounts, and Dispatch page natively (103e49c, d75cf12). Effort M.
- **Evidence on 2026-10-14.**
  - Records, Accounts, and Dispatch hand-rolled previous and next, the bounds, and the range sentence on `.btn` pairs, not on `.pagination`.
  - Only Accounts moved focus off a pager button that disables while focused. Records and Dispatch dropped focus to `body` at the last page.
  - None announced a page change.
- **Ownership.** Native pager controls are DOM binding, so they belong in `@orkestrel/table/browser` beside `data-table-sort` and `data-table-page` (tenet E1 and the `ownership` rule). Veneer presents them. § Disagreements rules on this.
- **Shape.** The table package chose the attribute names; the sketch named the range output `data-vn-page-range`.

  ```html
  <nav class="d-flex flex-wrap align-items-center gap-2" aria-label="Record pages">
  	<output for="records" class="small me-auto" data-table-range></output>
  	<select class="form-select form-select-sm w-auto" aria-label="Rows per page" data-table-limit>…</select>
  	<button type="button" class="btn btn-secondary" data-table-move="previous">Previous</button>
  	<button type="button" class="btn btn-secondary" data-table-move="next">Next</button>
  </nav>
  ```

  - The table binding reads these controls from its control scope. It sets native `disabled` at the bounds and hands focus to the sibling as Accounts did. The browser face owns focus (tenet E1).
  - The range sentence is written into the authored `<output>`. The output's implicit role is `status` (measured), so it needs no `aria-live`. The sentence is cleared before each fill, written only on page changes, and worded through a `describe` option with an English default (research C1). The default template is PrimeVue's "{first} to {last} of {totalRecords}" (`PV:paginator`).
  - An optional numbered window clones `li.page-item > button.page-link` from an authored `<template>`. It writes `.active` on the item and `aria-current="page"` on the button, or research N4 lets `aria-current` paint it, because `.page-link` paints only through classes (`.page-link.active` and `.page-link.disabled` in `BS:scss/_pagination.scss`). Keep authored `href="?page=N"` links as an option for server-rendered pages. This window stays deferred in `.orkestrel/veneer/ideas.md` § Research items set aside.
  - The alternative routing is Invoker Commands (`--previous-page` and its siblings with `commandfor=TABLE_ID`) through Veneer's table plugin. The table host makes this possible, but it puts native binding in Veneer. This alternative stays parked in `.orkestrel/veneer/ideas.md` § Research items set aside.
- **Proof.**
  - Module cases in the `tests/src/browser/VeneerTable.test.ts` style.
  - The showcase journeys reaching the last page by keyboard, with focus asserted.
  - The output read through `readAccessibilityNode`.

### research N1: Toast option to hide on an overlay's show

- **Status.** Closed: gap 24 (21640fa); Toaster's `overlay` hold and `BootstrapToastOptions.dismiss.overlay`, guide § Toast stack and § Engine departures. Effort S.
- **Evidence.** Mail and Accounts hid their toast by hand. Gap 24 named this exact addition.
- **Shape.** Opt-in, because supervisor keeps its toasts stacked over its drawer on purpose. The sketch is `dismiss: { overlay: true }` on `BootstrapToast`. It listens at the document for the bubbling `show.bs.modal` and `show.bs.offcanvas` and records a departure row (guide § Engine departures).
- **Prerequisite for.** research E1.

### research I5: Overlay focus return

- **Status.** Closed: gap 21 (0aba624); `returnFocus` in `BootstrapModal`, `BootstrapOffcanvas`, and `BootstrapDropdown`, and the `findOpener` and `returnFocus` helpers in `src/browser/helpers.ts`; guide § Overlay focus and readable hints. The `focus-management` reference section demonstrates it. Effort S-M.
- **Evidence.**
  - Gap 21.
  - `BootstrapModal.show` had no return path.
  - The `BootstrapDropdown` class refocused its toggle only on `Escape`.
  - Every neighbor app hand-rolls focus return: `taverna:app/vue/components/ConfirmDialog.vue`, `terrain:app/browser/components/TipsTricksModal.vue`, `lloyds:app/browser/components/Toolbar.vue`, and `supervisor:app/browser/ApplicationView.vue`. Some need a fallback target.
- **Shape.**
  - Lift `VeneerPalette`'s rule into a helper. It refocuses the opener only if focus fell to `body` or stayed in the closed surface.
  - Offer it as one opt-in `returnFocus` option across Modal, Offcanvas, and Dropdown, applied on Dropdown to the hides that an item click causes.
  - Make the fallback first-class as an ordered list of targets or a resolver.
- **Proof.** Departure rows the oracle proofs read, recorded only for opted-in fixtures.

### research C5/C1: Announcer defects

- **Status.** Built: `src/browser/VeneerDrag.ts` clears its output before it writes the sentence on a timer and takes `describe` (`describeDragMove` in `src/browser/helpers.ts`); `src/browser/VeneerToaster.ts` owns the announcer outputs (21640fa); `@orkestrel/table` 0.0.12 takes `describe.sort`. Effort S.
- **Drag.**
  - It wrote `output.value` without clearing, so a repeated identical outcome went unannounced.
  - It hard-coded "Sort status" and the "Moved to … position N of M" sentences.
  - Fix: clear before fill, as the `VeneerListbox` class does, and add a `describe` option.
- **Showcase toasts.** Move their announcements to a persistent `<output class="visually-hidden">` outside the toast. This works before research E1 lands.
- **Upstream.** The table binding's "Sort priority" sentence was hard-coded.

### research I15: Copier result

- **Status.** Built: `src/browser/VeneerCopier.ts` writes `output[for]` and uses `describeCopyResult` from `src/browser/helpers.ts` (6953db7); tenet H9 binds the result to its button. Effort S.
- **Evidence.**
  - The showcase found the output after each `--copy` button and wrote "Copied" or a described failure.
  - It wrote the same sentence again without clearing.
  - supervisor states the copy result in place (`supervisor:app/browser/components/UserPanel.vue`).
- **Shape.**
  - The `VeneerCopier` class writes into an authored `<output for="BUTTON_ID">`, clearing before each fill.
  - The wording comes from a `describe` option with English defaults (research C1). The failure sentence derives from the `DOMException` name.
  - On failure the output switches to `role="alert"`.
  - `data-vn-copied` stays optional as a timed CSS hook.

### research I6: Modal keeps an authored `alertdialog` and honors `autofocus`

- **Status.** Built: the `BootstrapModal` class holds an authored role, and the `BootstrapTrap` class focuses `[autofocus]` before the host (0aba624); guide § Overlay focus and readable hints. Effort S.
- **Evidence.**
  - The `BootstrapModal` and `BootstrapOffcanvas` classes stamp `role="dialog"` and then remove the role, as Bootstrap does (`_showElement` and `_hideModal` in `BS:js/src/modal.js`).
  - The `BootstrapTrap` class focuses the host (`activate` in `BS:js/src/util/focustrap.js`).
  - taverna re-applies `alertdialog` after shown (`taverna:app/vue/components/ConfirmDialog.vue`).
  - lloyds left the Modal family for native dialog autofocus (`lloyds:app/browser/components/DeleteDialog.vue`).
- **Shape.** Hold the authored role and restore it, writing `dialog` only when none is authored. On shown, focus the first visible, enabled `[autofocus]` descendant.
- **Proof.** Markup without either keeps the default transcripts, so oracle parity holds. Record a departure row for the authored role and one for `autofocus`.

### research I9: Disabled with a reason, plus the busy button (research N9)

- **Status.** Built: `.btn[aria-disabled='true']` and `.btn[aria-busy='true']` paint in `src/styles/components/_paint.scss` (6c5fde8); guide § Pending paint and motion preference; the `button-states` reference section demonstrates it. Effort S. The scope-wide `aria-disabled` click guard stays declined.
- **Evidence.**
  - `.btn:disabled` and `.btn.disabled` set `pointer-events: none` (the `.btn:disabled` rule in `BS:scss/_buttons.scss`), so title and tooltip reasons never show.
  - Bootstrap's `isDisabled` ignores `aria-disabled` (`isDisabled` in `BS:js/src/util/index.js`), and so does Veneer's `isDisabled` in `src/browser/helpers.ts` unless its `aria` argument is true.
  - Consumers: `supervisor:app/browser/components/CommandBar.vue` and `lloyds:app/browser/components/Toolbar.vue`.
- **Shape.**
  - Paint `.btn[aria-disabled="true"]` from Bootstrap's own `--bs-btn-disabled-color`, `-bg`, `-border-color`, and `-opacity`, without `pointer-events: none`. `src/styles/components/_paint.scss` already routes those to tokens, and gap 18 retunes them.
  - Only the engine's own restricted and command routes treat `aria-disabled="true"` as disabled. There is no scope-wide click guard.
  - The busy button is the style half of research E7. `.btn[aria-busy="true"]` keeps its width and focus and pairs with `aria-disabled="true"`, so it reuses this paint rather than adding a third state. Its consumer is taverna, where disabling Save and Delete during a request drops focus (`taverna:app/vue/components/content/EntityContent.vue`).
- **Proof.** Record a departure for the route change.

### research N2: Toolbar arrow keys through native `focusgroup`

- **Status.** Unbuilt; open: needs a user ruling. No `focusgroup` use exists in `src/`, `app/`, `guides/`, `skills/`, or `tests/`, and `button-group` still declares `role="toolbar"` with no arrow keys. Re-measure `focusgroup` on the Chromium that the tests install before any work (§ Facts checked). Effort S.
- **Evidence.**
  - `role="toolbar"` is declared without arrow keys in the showcase's `app/browser/sections/button-group.html`, in `lloyds:app/browser/components/Toolbar.vue`, and in `taverna:app/vue/components/content/EntityContent.vue`.
  - Bootstrap ships `.btn-toolbar` as CSS only (the `.btn-toolbar` rule in `BS:scss/_button-group.scss`).
  - The attribute alone gives one Tab stop, arrow movement, `Home` and `End`, disabled skipping, a reachable `aria-disabled` item, and memory at the floor (§ Facts checked; the explainer is the [Open UI focusgroup explainer](https://open-ui.org/components/focusgroup.explainer/)).
- **Shape.** `<div class="btn-toolbar" role="toolbar" aria-label="…" focusgroup="toolbar">` with `.btn-group[role=group]` children.
- **Proof.** A guide example, plus a journey proof that pins how the toolbar behaves with:
  - `.btn-check` radio groups (native radios move and check with arrows);
  - dropdown toggles, whose capture route handles only `ArrowUp`, `ArrowDown`, and `Escape` (`createBootstrapDropdownPlugin` in `src/browser/plugins.ts`);
  - text inputs inside the toolbar (`Tab` from an inner field went to the next item, measured).
- **Fallback.** Plain Tab order elsewhere, which remains operable.

### research S8: Placeholder reduced motion

- **Status.** Built: `src/styles/components/_placeholder.scss` (6c5fde8). Effort S.
- **Evidence.** Bootstrap's placeholder animations carry no guard (`.placeholder-glow` and `.placeholder-wave` in `BS:scss/_placeholders.scss`), while progress stripes do (the `$enable-reduced-motion` branch in `BS:scss/_progress.scss`). taverna uses `placeholder-glow` (`taverna:app/vue/components/ContentStatus.vue`).
- **Shape.** In `./styles`, through the `reduced-motion` mixin (`src/styles/_mixins.scss`): `animation: none` on `.placeholder-glow .placeholder` and `.placeholder-wave`, and the wave's mask dropped.
- **Constraint.** The guard is unconditional, because the styles face cannot read `$enable-reduced-motion` (the `boundary` rule).

### research I2: Remote suggestions for Autocomplete and Combobox

- **Status.** Built at 83c2140: `query.vn.autocomplete` in `src/browser/constants.ts`, `data-vn-filter` and `data-vn-debounce` in `src/core/constants.ts`, the `remote-suggestions` reference section, and guide § Autocomplete field (Remote suggestions). The capture states are `remote-suggestions-loading`, `remote-suggestions-aborted`, `remote-suggestions-results`, and `remote-suggestions-empty`. Effort M.
- **Evidence.**
  - `taverna:app/vue/components/EntityPicker.vue` re-implements the APG combobox that Autocomplete already ships, only to load options on demand with a debounce and a sequence guard.
  - `taverna:app/vue/components/CommandBar.vue` repeats the pattern.
- **Shape.**
  - A `query.vn.autocomplete` event carrying `{ query, signal }` after `data-vn-debounce` ms.
  - `data-vn-filter="none"` ships with the event.
  - For Combobox, the page writes results into the borrowed select through `new Option`, so posting and validity stay native.
- **Shared-engine fixes.**
  - Suspend the count sentence while a query is pending.
  - Clear the active option when options are replaced. The `VeneerListbox` class holds it as an element and observes only resize.
  - Let a loading row count as showable.
- **Proof.** A fake source with controlled latency and abort, plus `readAccessibilityNode` after replacement.

### research I3: Clear command

- **Status.** Built at 6953db7: the `--clear` route in `src/browser/plugins.ts`, `src/styles/composables/_clear.scss`, the `clear-button` reference section, and guide § Clear command. The `type="search"`-only alternative stays parked in `.orkestrel/veneer/ideas.md` § Engine alternatives. Effort S.
- **Shape.**
  - `button[command="--clear"][commandfor=INPUT_ID]` routed like Copier.
  - For Combobox it calls the existing `clear()`. For Autocomplete it empties the input and runs the existing settle path.
  - Focus returns to the input. Readonly and disabled inputs ignore it. The button is named for its field.
  - The button can share an `.input-group` with the input, but the popup frame stays outside it (`LISTBOX_ANATOMY` in `src/browser/helpers.ts` refuses it).
- **Guide.** Lead with `type="search"` for Autocomplete. Bootstrap's reboot styles the native cancel button (the `[type="search"]` rule in `BS:scss/_reboot.scss`), and `Escape` clears the field after the popup is closed (measured).

### research N4: Current state from `aria-current`, extended

- **Status.** Closed: gap 8 (`src/styles/components/_current.scss`, 6c5fde8); guide § Current state and sequences. Effort S.
- **Shape.**
  - Gap 8's rule maps `.nav-link[aria-current]:not([aria-current=false])` and the list-group counterpart to the active variables.
  - Extend it to `.page-link[aria-current]` for research I1 and to list-group items with `aria-current="step"` for research S5.
- **Why.** The visual and announced states can no longer drift apart.

### research I11: Grouped dropdown sections

- **Status.** Built: guide § Grouped dropdown sections and the `dropdowns` reference section (0aba624). Effort S.
- **Evidence.**
  - The `BootstrapPlacement` class positions a panel fixed, which already lifts it out of a plain `overflow: auto` rail; this is proven except under a transformed ancestor (guide § Browser entry). That answers the open question.
  - Dropdown's keys skip hidden items (`SELECTOR_VISIBLE_ITEMS` and `_selectMenuItem` in `BS:js/src/dropdown.js`; `focusDropdownItem` in `src/browser/helpers.ts`).
  - Consumers: `taverna:app/vue/components/NavMenu.vue` and `taverna:app/vue/components/CreateMenu.vue`.
- **Shape.** Add no option. Prove a Collapse toggle inside a menu with `data-bs-auto-close="outside"`, arrow keys during a collapsing transition, Placement re-measuring as the menu grows (the `BootstrapPlacement` class observes resize), and a menu inside a scrollable modal body. Add a guide example.

### research C6: `Escape` in nested overlays

- **Status.** Built: `matches nested Escape inside a %s` for modal and offcanvas in `tests/src/browser/bootstrap/BootstrapDropdown.test.ts` (0aba624) pins the Dropdown against the oracle in both families. `pins Escape from a %s dropdown inside a modal` in `tests/src/browser/Veneer.test.ts` and `stays above an open modal and offcanvas panel and stops Escape at its open popup` in `tests/src/browser/VeneerAutocomplete.test.ts` pin the same stop. Effort S.
- **Evidence.** Routes run in the capture phase at the document (`Veneer` in `src/browser/Veneer.ts`), and Dropdown stops `Escape` there (`createBootstrapDropdownPlugin`), as Bootstrap does (`dataApiKeydownHandler` in `BS:js/src/dropdown.js`).
- **Shape.** An oracle-parity proof for a Dropdown inside a Modal and inside an Offcanvas.

### research S17: Contrast gaps

- **Status.** Closed: gap 7 (`contrast-outline`) and gap 41a (`contrast-check`, `form-control-flush`). Open: gap 11 (progress contrast in dark mode), gap 13 (overlay elevation, which is not a contrast gap), gap 28 (link buttons on tinted bars), gap 31 (blockquote footer in dark mode), and gap 41b (text control and select rest boundary). Effort S-M.
- **Evidence.** These are recorded internal gaps with measured readings. Neighbor apps work around the same problems:
  - `lloyds:app/browser/components/Toolbar.vue` keeps solid fills.
  - `supervisor:app/browser/components/FeedList.vue` picks `outline-primary`.
- **Shape.** As each gap states.

### research N3: Tooltip and Popover `Escape` dismissal and hoverable panels

- **Status.** Built: `src/browser/bootstrap/BootstrapTip.ts` binds a capture `keydown` that hides a visible persistent tip on `Escape` (0aba624); guide § Overlay focus and readable hints covers the hoverable hint. Effort S-M.
- **Evidence.** Bootstrap's `tooltip.js` has no keydown handler and hides on the trigger's `mouseleave` (`EVENT_MOUSELEAVE` in `BS:js/src/tooltip.js`).
- **Shape.** An opt-in departure: `Escape` hides an open tip without moving focus, and the panel stays open while the pointer is over it. Record departure rows.
- **Source.** WCAG 1.4.13 (see [WCAG content on hover or focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus)). The other tooltip ideas (`V0:components/disclosure/tooltip`) stay out: each is a departure with no consumer.

### research I8: Expand-all over table rows

- **Status.** Closed upstream: `@orkestrel/table` 0.0.12 binds `data-table-expand="page"`; guides/table.md § Native binding documents it. Effort S-M.
- **Evidence.** The binding writes `aria-expanded` and `aria-controls`, and the core expansion manager can open every row (`node_modules/@orkestrel/table/dist/src/core/index.d.ts`).
- **Shape.**
  - Scope expand-all to the visible view's keys.
  - Keep a fixed label and let `aria-expanded` carry the state.
  - A stable detail row is an upstream change.
- **Consumers.** One lineage (`lloyds:app/browser/components/BuildingTable.vue`). Ownership sits in `@orkestrel/table/browser` (tenet E1).

### research I16: Focused-input write guard

- **Status.** Closed: gap 33; `@orkestrel/form/browser` keeps unconsumed typed text through its drain.
- **Shape.** Narrow it to skipping writes to the focused input (`lloyds:app/browser/components/BuildingTable.vue`), in `@orkestrel/form/browser`.
- **Out of scope.** The 400 ms commit debounce and the `pagehide` flush are application persistence (tenet E1).

### research C3: Dead-write audit

- **Status.** Closed: `data-vn-expanded` is a documented author hook (guide § Listbox), and the active-option paint reads `[role='option'][aria-selected='true']` in `src/styles/composables/_listbox.scss` (83c2140). Effort S.
- **Evidence.** The `VeneerListbox` class writes `data-vn-expanded`. No rule under `src/styles` reads it, although the guide documents it as a hook. The active-option paint read `data-vn-active` while `aria-selected` carried the same state.
- **Shape.** Prefer ARIA-state selectors. Exempt documented author hooks from the "read by CSS" check.

### research N7: Keyboard-layout-independent Palette shortcut

- **Status.** Built: `src/browser/VeneerPalette.ts` falls back to `event.code` (83c2140); guide § Command palette. Effort S.
- **Evidence.** The `VeneerPalette` class matched `event.key`, which might not be a Latin letter under a non-Latin layout (unverified).
- **Shape.** Fall back to `event.code` for letter keys.

## Style-only detail

### research S15: Flush control

- **Status.** Built: `src/styles/components/_flush.scss` and the `flush-controls` reference section (6c5fde8, quieted in 324036c); gap 41a closed (guide § Contrast classes and § Flush controls), gap 41b open. Effort S.
- **Evidence.**
  - lloyds and terrain compose `border-0 rounded-0 shadow-none bg-transparent`, where `shadow-none` also removes the focus paint (`lloyds:app/browser/components/BuildingTable.vue`).
  - taverna keeps the control with transparent chrome because `.form-control-plaintext` reflows (`taverna:app/vue/components/EntityField.vue`).
- **Shape.**
  - `form-control-flush` keeps the padding.
  - At rest it shows a boundary or underline at 3:1 (gap 41a; WCAG 1.4.11), not a transparent edge.
  - Focus restores the standard paint from `--vn-form-focus-border`.
  - Readonly and disabled states read as text without reflow.

### research S6: Native `details` and `summary` defaults

- **Status.** Built: `src/styles/elements/_details.scss` and the `details` reference section (6c5fde8); guide § Native disclosures and meters. Effort S.
- **Evidence.** supervisor uses `details` across its components, and `taverna:app/vue/components/content/ChatContent.vue` uses it too. Bootstrap's reboot gives `summary` only `display` and `cursor` (the `summary` rule in `BS:scss/_reboot.scss`).
- **Shape.**
  - `:where(details)` and `:where(summary)` live in the elements layer.
  - The marker comes from a Veneer token, because the styles face must not call `escape-svg` (the `boundary` rule).
  - The marker rotates through the `transition` mixin.
  - Height motion goes through `::details-content` and `interpolate-size`, both measured at the floor.
  - `details[name]` gives exclusive groups.
  - Never offer it as a Collapse replacement (tenet B1).
- **Specimen.** The `details` reference section.

### research S7: Native `progress` and `meter` defaults

- **Status.** Built: `src/styles/elements/_progress.scss`, `src/styles/elements/_meter.scss`, and the `meters` reference section (6c5fde8); guide § Native progress; dark-mode bar contrast stays open as gap 11. Effort S.
- **Evidence.** `supervisor:app/browser/components/ActivityDetail.vue` uses a native `progress`. `--bs-progress-*` is declared only on `.progress` and `.progress-stacked` (`BS:scss/_progress.scss`).
- **Shape.**
  - Declare the same `--bs-progress-*` names on `:where(progress, meter)` from the root tokens. `$progress-bg` is `var(--bs-secondary-bg)` (`BS:scss/_variables.scss`).
  - Follow gap 11 for the bar's ink.
  - Run indeterminate motion through the `reduced-motion` mixin.
  - Paint meter states from `--bs-KEY-text-emphasis` at 3:1.

### research S5: Steps

- **Status.** Built: `src/styles/components/_steps.scss` as `.list-group-numbered.steps`, and the `steps-timeline` reference section (6c5fde8). The current-step tinted fill violates tenet P6; gap 69 (open) carries the repair. Effort S, after research N4.
- **Evidence.** `taverna:app/vue/components/LifecycleStrip.vue` draws its steps with stock `list-group-horizontal` and writes `aria-current="step"`.
- **Shape.**
  - A modifier on `.list-group-numbered.list-group-horizontal{-bp}`. Bootstrap already numbers with a counter (`.list-group-numbered` and `.list-group-horizontal{-bp}` in `BS:scss/_list-group.scss`).
  - Completed steps derive from `li:has(~ [aria-current="step"])`.
  - Completed and error states still need visually hidden text such as "Completed", because a `:has()` fill is not announced.

### research S2: Status mark

- **Status.** Built: `src/styles/components/_status.scss`, `src/styles/modifiers/_status.scss`, and the `status-dots` reference section (6c5fde8); glyphs are Bootstrap Icons (c4b16ec). Effort S.
- **Evidence.** `supervisor:app/browser/styles/status.css` and `taverna:app/vue/components/content/CollectionContent.vue` are the consumers.
- **Shape.**
  - `status-dot-KEY` generated with `@each` over `$theme-colors`, each class setting a token rather than a color (the modifier pattern in guide § Styles sheet).
  - The meaning travels in `.visually-hidden` text or `role="img"` with `aria-label`.
  - Each status gets a distinct shape or glyph beside its hue, for WCAG 1.4.1.
  - Any pulse goes through the `reduced-motion` mixin.

### research S4: Timeline

- **Status.** Built: `src/styles/components/_timeline.scss`, in the `steps-timeline` reference section (6c5fde8). Effort S.
- **Evidence.** taverna builds its timeline from stock list-group rows and an icon (`taverna:app/vue/components/content/CollectionContent.vue`).
- **Shape.** A list-group variant, like `.list-group-numbered` (`BS:scss/_list-group.scss`), that reads the `--bs-list-group-*` tokens so flush, active, and disabled compose. The marker `::before` is drawn in `currentColor`.

### research S12: Keycap modifier

- **Status.** Built: `src/styles/components/_keycap.scss` and the `keycaps` reference section; the Board help in `app/browser/templates.ts` renders `<kbd class="keycap">` (6c5fde8). Effort S.
- **Evidence.** The showcase's Board help sets `<kbd>Alt</kbd>` inside muted copy. Bootstrap's reboot styles `kbd` and nested `kbd kbd` (the `kbd` rule in `BS:scss/_reboot.scss`).
- **Shape.**
  - An opt-in modifier on `kbd`, not an element rule, because reboot's look is Bootstrap's.
  - Combinations use nested `kbd`, with no `.kbd-group` class.
  - Modifier names are written as words, or the ⌘ glyph gets a label.

## Conventions

### Adopt

The Adopt rows are acceptance criteria for engines, not work items, unless a row says otherwise.

| Convention | From | Reason |
| --- | --- | --- |
| research C1: every sentence or name an engine writes has an option hook with an English default, and proofs assert structure rather than English. | `V0:composables/plugins/use-locale` (`ti(key) ?? default`); `V0:guide/tooling/testing`; PrimeVue locale aria keys (`PV:paginator`, `PV:datepicker`) | The `describe` option of the `VeneerListbox` class is the precedent (`describeListboxCount` in `src/browser/helpers.ts`). The `VeneerDrag` class takes `describe` (`describeDragMove`), and `@orkestrel/table` 0.0.12 takes `describe.sort`. |
| research C3: state attributes are present only when true, and each is read by CSS. Prefer an ARIA state where one exists. | `V0:guide/fundamentals/styling`; `elements:guides/composables.md` | Already Veneer's practice. A proof finds dead writes. `data-vn-expanded` is the closed example (research C3 under § Improvements detail). |
| research C4: one table states, for every control, how `disabled`, `aria-disabled`, `readonly`, and busy affect focus, activation, submission, and paint. | `V0:components/actions/button`; `V0:systems/emerald/text-field`; `V3:forms` | The neighbor apps disagree on disabled handling. Bootstrap's semantics are `isDisabled` plus `pointer-events: none` (`isDisabled` in `BS:js/src/util/index.js`; the `.btn:disabled` rule in `BS:scss/_buttons.scss`). The table produces research I9. The unified table is unbuilt: guide § Pending paint and motion preference covers the `.btn` busy and disabled paint only. |
| research C5: one owned announcer per instance: an `<output>`, mounted before its first message, cleared before a repeat, and summarizing rather than speaking per item. | `V0` snackbar announcer; `PV:inputtags` count region; `V0:systems/emerald/text-field` | `<output>` has the implicit role `status` at the floor (measured). The `VeneerListbox` and `VeneerDrag` classes clear before a repeat. |
| research C6: `Escape` closes only the innermost overlay. | `V0:systems/bulma/dropdown` | Bootstrap's mechanism already does this (`dataApiKeydownHandler` in `BS:js/src/dropdown.js`), so this needs a parity proof, not a mechanism. |
| research C7: each native module added after the convention's adoption documents its parts and the attributes the engine can add, and proofs assert that nothing else is added. | `V0:systems/bulma/index`; `V3` anatomy tables; `data-pc-section` in PrimeVue's rendered markup (`tmp/primevue/html/`) | `LISTBOX_ANATOMY` is the precedent. The scope adds no retroactive documentation overhead, and the retroactive audit is declined. |
| research C2: every picker posts through a real native control. | `PV:rating` radios; `V0` hidden native mirrors | The `VeneerCombobox` class already does (guide § Combobox field). Make it an acceptance criterion rather than a work item, and hide the borrowed control as the `VeneerCombobox` class does, never with `hidden`. |
| research C8: reduced motion and forced colors on every addition. | Absent from PrimeVue CSS, the `V0` Emerald spinner, and the `V3` docs | Veneer's mixins and forced-colors branches already do this (`src/styles/composables/_drag.scss`, `_listbox.scss`, `_intake.scss`, and `_splitter.scss`). Make it an acceptance criterion. |
| Queue vocabulary: a visible limit and a hold strategy. | `V3:snackbar-queue` | The shape research E1 needs. Built in `src/browser/VeneerToaster.ts`. |
| Tree vocabulary: active kept separate from selected; selection named leaf, independent, or classic. | `V0:components/disclosure/treeview`; `V3:treeview` | For research E4 when it comes. `src/browser/VeneerTree.ts` keeps focus apart from selection. |
| A range-report template behind a `describe` option. | `PV:paginator` | For research I1. Built upstream as `data-table-range`. |

### Decline

`.orkestrel/veneer/ideas.md` § Conventions carries each row of the following table as a numbered idea with its reopen trigger; this table holds the research reason.

| Convention | From | Reason |
| --- | --- | --- |
| Pass-through props and unstyled mode | `PV:passthrough`, `PV:theming/unstyled` | Veneer is markup-first on Bootstrap classes. research C7 is the analogue. |
| A parallel design-token preset system | PrimeVue presets; `V3` theme objects | Veneer retunes `--bs-*` through `--vn-*` paint tokens and `data-vn-theme` packs (tenets P3 and P8, and the `paint` and `pack` rules). |
| A density prop on every component | `V3:alerts`, `V3:lists`, `V3:grids` | Bootstrap's density is `-sm`, `-lg`, and `.table-sm`. Control and cell padding are compiled, and restating them copies the cascade (tenet P2). |
| Defaults, locale, theme, and other providers | `V3:defaults-providers` and its siblings | Vue idioms. `data-bs-theme` covers a scoped theme. |
| Elevation as a component prop | `V3:sheets`, `V3:cards` | Bootstrap's shadow utilities, plus gap 13 for overlays. |
| Top-layer popover or native dialog for toasts, menus, or tips; `interestfor`; `appearance: base-select` | Neighbor floaters; platform features present at the floor (measured) | They replace covered families (tenet B1). research N10 holds `interestfor` and `appearance: base-select`. |
| JavaScript virtual scrolling | `PV:virtualscroller`, `V3:virtual-scroller`, `V0` `createVirtual` | It defeats Listbox, the Table binding, Drag, and find-in-page. Rows that are not rendered drop out of set size. |
| Menu roles on Bootstrap dropdowns | `PV:menubar`, `PV:tieredmenu` | Bootstrap dropdowns are not APG menus. Menu roles fork link navigation. |
| A loading button that stays activatable | `V0:components/actions/button` | Bootstrap's loading button is a disabled button holding a spinner (see [Bootstrap spinners in buttons](https://getbootstrap.com/docs/5.3/components/spinners/#buttons)). Veneer pairs `aria-busy` with `aria-disabled` (research I9). |
| Up decrements a slider | `PV:slider` | It contradicts `PV:knob`, the APG slider, and `V0`. |
| An `aria-modal` popup while focus stays in a combobox input | `PV:datepicker` | An unusual mix that PrimeVue itself shows (`tmp/research/candidates.md`, entry research E12). |
| `role="tab"` outside a tablist | `V0:systems/emerald/step` | Invalid ARIA, which the `V0` page itself flags. |
| Zero treated as indeterminate progress | `V0:components/semantic/progress` | A quirk. |
| A clear control that remains on readonly fields | `V3:text-fields` | Veneer's clear ignores readonly and disabled (research I3). |
| Formatted number display and input masks | `PV:inputnumber`, `PV:mask`, `V3:mask-inputs` | They split the shown value from the submitted value and defeat native validation and posting. |
| Swipe-to-dismiss toasts | `elements:src/styles/composables/_toast.scss` | No Bootstrap counterpart. |
| `column-reverse` chat and `row-reverse` rating tricks | Common practice; `tmp/research/candidates.md`, entry research E2 for `column-reverse`; the shape of research E11 for `row-reverse` | They put visual order against reading and focus order (WCAG 1.3.2, 2.4.3). |

## Disagreements

Each row records the verdicts and the ruling. Fidelity, value, and accessibility are the verdicts named in § Keys.

| Item | Fidelity | Value | Accessibility | Ruling |
| --- | --- | --- | --- | --- |
| research E1 Toaster | build-next | build-later | build-next | Build-next: no verdict cut it, and fidelity and accessibility support it. Value's consumer correction is accepted: taverna has no toast, lloyds and terrain are one lineage, and supervisor's silence is policy. Its shape adopts the page's toasts and renders none of its own, and that shape is adopted. The announcer stays on by default with a per-toast `data-vn-silent`, because Bootstrap's own guidance and every showcase toast intend to announce, while value's opt-in rests on supervisor's policy alone. |
| research E1 announcer channel | one channel: owned output or container region | opt-in announcer | owned polite and assertive outputs; the toast has no role | Owned outputs, with the toast carrying no live role. A region inserted with its text might not announce (`V0` snackbar), and clearing before a fill makes repeats audible (research C5). The anatomy check refuses an authored live role. |
| research E1 and gap 35 | sequence after gap 35 | n/a | gap 35 does not block | Not blocked: the `VeneerPalette` class already composes Modal through the per-document registry (`createVeneerPalettePlugin` in `src/browser/plugins.ts`). Gap 35 is closed. |
| research E1 and gap 24 | hold the queue while an `aria-modal` overlay is open; no z-index token | a separate opt-in Toast option | hold the queue | Both, opt-in: research N1 for single toasts and a queue hold in research E1. No stacking token, because the sheet owns stacking (guide § Browser entry). |
| research E1 against research E2 | both build-next | research E2 first | research E1 first | research E1 first: tenet H4 chooses additions through showcase uses, and only research E1 had them (Accounts, Mail, and Dispatch). research E2 is smaller but needed a specimen first. |
| research E2 Follow log | build-next, CSS first | build-next | build-later (no showcase use) | Build-next: no verdict cut it, and fidelity and value support it. Accessibility's showcase concern became a required specimen. CSS-first is adopted because the measurement holds, and it also follows streaming text, which value's `ResizeObserver` plan was designed to catch. |
| research E2 and `aria-busy` | the page's | the engine never writes it | the engine sets it during bulk replacement | The page's: fidelity and value agree, and taverna and supervisor place their live attributes differently. |
| research E3 Roving engine | cut (native `focusgroup` measured) | build-next | build-next | Not build-next, because a verdict cut it. The measurement holds on the floor binary (§ Facts checked), and the entry requires Chromium 153 or later with no fallback for those features (guide § Browser entry). The toolbar need that every verdict accepts moves to research N2 (improve-existing). The engine moves to build-later as a fallback. |
| research E6 Number stepper | build-later | cut | build-later | Build-later, lowest. Fidelity and accessibility hold it a sound native fit. Value's evidence (lloyds and terrain carry native number fields with no steppers) sets its rank. |
| research E9 Check-all | build-later | cut | cut | Cut: value and accessibility cut it, and `data-table-page` covers bound tables. |
| research E11 Rating | build-later | cut | build-later | Build-later (scoped-out): fidelity and accessibility agree, and `.orkestrel/veneer/plan.md` § Deferred triggers reserves it and does not exclude it. |
| research E12 Date grid | cut | cut | build-later | Cut: fidelity and value cut it, and `showPicker()` is present at the floor (measured). |
| research I1 ownership | commands-first | upstream table package | Veneer's table plugin | Upstream native controls with Veneer presentation: tenet E1 and the `ownership` rule assign native table mechanics to `@orkestrel/table/browser`. The command form is kept as the stated alternative. |
| research I1 numbered window | optional, from a `<template>` | later | later | Optional and later: no pager in any consumer uses numbered pages. |
| research I3 for Autocomplete | `type="search"` only | command | command | Command for both, with the guide leading with `type="search"`: the Contents search builds a visible Clear that routes through `--clear` (`app/browser/factories.ts`), and `taverna:app/vue/components/EntityPicker.vue` builds its own. |
| research I7 Intake | improve-existing | build-later | build-later | Build-later: value and accessibility agree, it has one lineage, and the guide leaves out the page-wide guard on purpose (guide § File intake). |
| research I8 Expand-all | improve-existing | build-later | improve-existing | Improve-existing, upstream: fidelity and accessibility agree, and the core manager makes it a thin command. |
| research I9 guard | cancel in the scope router or capture root | engine routes only | engine routes only | Engine routes only: value and accessibility agree, and a scope-wide guard would swallow application handlers. |
| research I9 paint | `--bs-btn-disabled-*` | gap 18 tokens | gap 18 tokens | Compatible: paint from `--bs-btn-disabled-*`, which `src/styles/components/_paint.scss` routes to the tokens gap 18 retunes. |
| research I12 Carousel | improve-existing | build-later | build-later | Build-later: value and accessibility agree, and nothing autoplays. |
| research I13 Tab manual | build-later | cut | build-later | Build-later, lowest. |
| research I14 Time title | improve-existing | build-later | cut | Cut: the guide's deliberate ruling (guide § Relative time) and the weakness of `title` (WCAG technique H33, unverified; see [WCAG technique H33](https://www.w3.org/WAI/WCAG22/Techniques/html/H33)) outweigh a low-value opt-in. |
| research S1 color | unify the colors | n/a | n/a | One rule, in gap 16's `--bs-primary-text-emphasis`, for elements and components. Gap 16 closed as obsolete: tenet P5 draws focus by Bootstrap's formula. |
| research S2 Status mark | style-only | build-later (application policy) | style-only | Style-only: fidelity and accessibility agree. The color policy stays the application's, because the classes only set tokens. |
| research S3 Avatar | build-later | build-later | style-only | Build-later: fidelity and value agree, and no consumer asked. Gap 70 (open) adopts a plain avatar class. |
| research S4 Timeline | style-only (a list-group variant) | build-later (stock serves) | style-only | Style-only, as a list-group variant, ranked low. |
| research S5 Steps | style-only | improve-existing through gap 8 | style-only | research N4 first, then a style-only modifier. The shapes compose. |
| research S6 `::details-content` | measured at the floor | n/a | unverified | Supported: a measurement outranks an unverified flag. |
| research S10 Subtle variants | style-only (`btn-subtle-KEY` only) | cut | style-only | Build-later for `btn-subtle-KEY`; cut `text-bg-subtle-KEY`. Fidelity and accessibility accept the fit, but no verdict cites a consumer, and tenet H4 selects by use. |
| research S11 Chip | build-later | cut | build-later | Build-later, gated on research E5. Built with it. |
| research S12 Keycap | style-only | build-later | style-only | Style-only: fidelity and accessibility agree, and the showcase has an internal consumer (the `<kbd class="keycap">` Board help in `app/browser/templates.ts`). |
| research S13 Sticky header | style-only | build-later | style-only | Build-later: no verdict cites a table consumer, and tenet H4 selects by use. |
| research S14 Stacked table | style-only | build-later | build-later | Build-later: value and accessibility agree, and both consumers rearrange content. |
| research S15 Flush rest boundary | n/a | n/a | 3:1 rest boundary | Accessibility's boundary, over mailbox's transparent-at-rest. WCAG 1.4.11 and gap 41a back it. |
| research S16 content-visibility | build-later (measured hazard) | build-later | style-only | Build-later: fidelity and value agree, and the containing-block hazard is measured. |
| research C2 and research C8 | adopt | cut (already practice) | adopt | Adopt as acceptance criteria, not work items. |
| research C7 | adopt | build-later | adopt | Adopt, scoped to modules added after the convention's adoption. This answers value's overhead concern. |

These items hold the findings that the verdicts added:

- research N2 holds native `focusgroup` toolbars.
- research N5 holds find-in-page for Collapse (build-later).
- research S1 holds the single focus color.
- research N4 holds `aria-current` paint for `.page-link` (gap 8).
- research N10 holds `appearance: base-select` and `interestfor` as declined.
- research I11 holds the answer that `BootstrapPlacement`'s fixed positioning gives to its open question.
- research N6 holds the Vue face as a sequencing note.
- research N1 holds the gap 24 option.
- research I9 holds the busy button.
- research I1 holds the pager focus handoff and the pager focus loss.
- research N6 holds the Halfmoon pack.
- research N3 holds `Escape` on a tip.
- research C5/C1 holds the Drag strings and the showcase's `display: none` live region.
- research E1 holds the stack hold.
- research N7 holds the Palette layout issue.

## Sources

Bootstrap files are pinned at 5.3.8. A path under a neighbor app or framework was read on 2026-10-14 and is not kept. `tmp/research/` and `tmp/primevue/html/` are kept. Each Vuetify page was read on 2026-10-14 and is not kept.

**Veneer repository files**

- `tmp/research/candidates.md`
- `guides/veneer.md` § Browser entry, § Engine departures, § File intake, § Relative time, § Table presentation, § Form presentation, § Follow log, § Clear command, § Toast stack, § Listbox, § Autocomplete field, § Command palette, § Combobox field, § Native departures, § Input tags, § Navigation tree, § Styles sheet, § Viewport heights, § Contrast classes, § Component paint, § Pending paint and motion preference, § Overlay focus and readable hints, § Grouped dropdown sections, § Native disclosures and meters, § Native progress, § Flush controls, § Current state and sequences
- `guides/table.md` § Native binding
- `src/browser/bootstrap/BootstrapToast.ts`
- `src/browser/bootstrap/BootstrapModal.ts`
- `src/browser/bootstrap/BootstrapOffcanvas.ts`
- `src/browser/bootstrap/BootstrapTrap.ts`
- `src/browser/bootstrap/BootstrapTip.ts`
- `src/browser/bootstrap/BootstrapPlacement.ts`
- `src/browser/bootstrap/BootstrapTab.ts`
- `src/browser/bootstrap/BootstrapCarousel.ts`
- `src/browser/types.ts`
- `src/browser/plugins.ts`
- `src/browser/VeneerRegistry.ts`
- `src/browser/VeneerPalette.ts`
- `src/browser/VeneerListbox.ts`
- `src/browser/VeneerCombobox.ts`
- `src/browser/VeneerDrag.ts`
- `src/browser/helpers.ts`
- `src/browser/Veneer.ts`
- `src/browser/VeneerTable.ts`
- `src/browser/VeneerTime.ts`
- `src/styles/elements/_controls.scss`
- `src/styles/components/_paint.scss`
- `src/styles/surfaces/_listbox.scss`
- `src/styles/composables/_listbox.scss`
- `src/styles/composables/_sort.scss`
- `src/styles/composables/_toaster.scss`
- `src/styles/composables/_tree.scss`
- `src/styles/composables/_drag.scss`
- `src/styles/composables/_intake.scss`
- `src/styles/composables/_splitter.scss`
- `src/styles/_mixins.scss`
- `src/vue/composables/index.ts`
- `app/browser/Accounts.ts`
- `app/browser/Mail.ts`
- `app/browser/Dispatch.ts`
- `app/browser/Records.ts`
- `app/browser/Prices.ts`
- `app/browser/Showcase.ts`
- `app/browser/factories.ts`
- `app/browser/templates.ts`
- `app/browser/pages/accounts.html`
- `app/browser/pages/mail.html`
- `app/browser/pages/dispatch.html`
- `app/browser/sections/button-group.html`
- `tests/setupBrowser.ts`
- `tests/src/browser/Veneer.test.ts`
- `tests/src/browser/bootstrap/BootstrapDropdown.test.ts`
- `tests/src/browser/VeneerAutocomplete.test.ts`
- `tests/src/browser/VeneerListbox.test.ts`
- `tests/src/browser/VeneerTable.test.ts`
- `node_modules/@orkestrel/table/dist/src/browser/index.js`
- `node_modules/@orkestrel/table/dist/src/core/index.d.ts`
- Playwright Chromium 153.0.8010.12, the probe browser (2026-10-14; not kept)

**Bootstrap 5.3.8** (`node_modules/bootstrap/`)

- `scss/_toasts.scss`
- `scss/_pagination.scss`
- `scss/_buttons.scss`
- `scss/_button-group.scss`
- `scss/_placeholders.scss`
- `scss/_progress.scss`
- `scss/_spinners.scss`
- `scss/_reboot.scss`
- `scss/_tables.scss`
- `scss/_list-group.scss`
- `scss/_transitions.scss`
- `scss/_utilities.scss`
- `scss/_variables.scss`
- `scss/helpers/_focus-ring.scss`
- `scss/forms/_form-check.scss`
- `scss/forms/_form-control.scss`
- `scss/forms/_form-range.scss`
- `js/src/toast.js`
- `js/src/modal.js`
- `js/src/offcanvas.js`
- `js/src/dropdown.js`
- `js/src/tooltip.js`
- `js/src/tab.js`
- `js/src/collapse.js`
- `js/src/util/index.js`
- `js/src/util/focustrap.js`
- `js/src/dom/event-handler.js`

**Neighbor apps** (read on 2026-10-14; no checkout on this host)

- lloyds: `package.json`; `app/browser/components/ToastHost.vue`; `app/browser/stores/ToastStore.ts`; `app/browser/components/Toolbar.vue`; `app/browser/components/DeleteDialog.vue`; `app/browser/components/CarrierGuidesModal.vue`; `app/browser/components/BuildingTable.vue`; `app/browser/components/CarrierResults.vue`; `app/browser/composables/useDragDrop.ts`; `app/browser/composables/useExpandable.ts`; `app/browser/styles/main.scss`; `app/browser/helpers.ts`
- terrain: `package.json`; `app/browser/components/ToastHost.vue`; `app/browser/components/Toolbar.vue`; `app/browser/components/TipsTricksModal.vue`; `app/browser/components/BuildingTable.vue`; `app/browser/styles/index.scss`
- taverna: `package.json`; `app/vue/components/content/ChatContent.vue`; `app/vue/components/content/EntityContent.vue`; `app/vue/components/content/CollectionContent.vue`; `app/vue/components/content/entity/JunctionTable.vue`; `app/vue/components/EntityPicker.vue`; `app/vue/components/CommandBar.vue`; `app/vue/components/ConfirmDialog.vue`; `app/vue/components/ContentStatus.vue`; `app/vue/components/LifecycleStrip.vue`; `app/vue/components/EntityField.vue`; `app/vue/components/ContentHeader.vue`; `app/vue/components/NavMenu.vue`; `app/vue/components/CreateMenu.vue`; `app/vue/composables/DropdownBinding.ts`
- supervisor: `package.json`; `app/browser/ApplicationView.vue`; `app/browser/components/FeedList.vue`; `app/browser/components/CommandBar.vue`; `app/browser/components/StackItem.vue`; `app/browser/components/UserPanel.vue`; `app/browser/components/ActivityDetail.vue`; `app/browser/composables/usePlaceholder.ts`; `app/browser/styles/focus.css`; `app/browser/styles/status.css`

**Neighbor frameworks** (read on 2026-10-14; no checkout on this host)

- `elements:src/browser/factories/createToast.ts`
- `elements:src/styles/composables/_toast.scss`
- `elements:src/browser/factories/createMenu.ts`
- `elements:guides/composables.md`
- `mailbox:src/styles/_tokens.scss`
- `mailbox:src/styles/_disclosure.scss`
- `scsr:app/browser/styles/components.css`

**PrimeVue** (kept at `tmp/primevue/html/<slug>.html`)

- [Paginator](https://primevue.dev/paginator) (`tmp/primevue/html/paginator.html`)
- [InputTags](https://primevue.dev/inputtags) (`tmp/primevue/html/inputtags.html`)
- [AutoComplete](https://primevue.dev/autocomplete) (`tmp/primevue/html/autocomplete.html`)
- [Rating](https://primevue.dev/rating) (`tmp/primevue/html/rating.html`)
- [Slider](https://primevue.dev/slider) (`tmp/primevue/html/slider.html`)
- [Knob](https://primevue.dev/knob) (`tmp/primevue/html/knob.html`)
- [DatePicker](https://primevue.dev/datepicker) (`tmp/primevue/html/datepicker.html`)
- [InputNumber](https://primevue.dev/inputnumber) (`tmp/primevue/html/inputnumber.html`)
- [Mask](https://primevue.dev/mask) (`tmp/primevue/html/mask.html`)
- [Menubar](https://primevue.dev/menubar) (`tmp/primevue/html/menubar.html`)
- [TieredMenu](https://primevue.dev/tieredmenu) (`tmp/primevue/html/tieredmenu.html`)
- [VirtualScroller](https://primevue.dev/virtualscroller) (`tmp/primevue/html/virtualscroller.html`)
- [Pass Through](https://primevue.dev/passthrough) (`tmp/primevue/html/passthrough.html`)
- [Unstyled mode](https://primevue.dev/theming/unstyled) (`tmp/primevue/html/theming-unstyled.html`)
- [Command menu](https://primevue.dev/commandmenu) (`tmp/primevue/html/commandmenu.html`)

**Vuetify 3** (read on 2026-10-14, not kept)

- [snackbar-queue](https://vuetifyjs.com/en/components/snackbar-queue/)
- [infinite-scroller](https://vuetifyjs.com/en/components/infinite-scroller/)
- [treeview](https://vuetifyjs.com/en/components/treeview/)
- [text-fields](https://vuetifyjs.com/en/components/text-fields/)
- [forms](https://vuetifyjs.com/en/components/forms/)
- [alerts](https://vuetifyjs.com/en/components/alerts/)
- [lists](https://vuetifyjs.com/en/components/lists/)
- [grids](https://vuetifyjs.com/en/components/grids/)
- [sheets](https://vuetifyjs.com/en/components/sheets/)
- [cards](https://vuetifyjs.com/en/components/cards/)
- [defaults-providers](https://vuetifyjs.com/en/components/defaults-providers/)
- [virtual-scroller](https://vuetifyjs.com/en/components/virtual-scroller/)
- [mask-inputs](https://vuetifyjs.com/en/components/mask-inputs/)

**Vuetify 0** (read on 2026-10-14, not kept)

- [semantic/snackbar](https://0.vuetifyjs.com/components/semantic/snackbar)
- [disclosure/treeview](https://0.vuetifyjs.com/components/disclosure/treeview)
- [disclosure/tooltip](https://0.vuetifyjs.com/components/disclosure/tooltip)
- [forms/combobox](https://0.vuetifyjs.com/components/forms/combobox)
- [actions/button](https://0.vuetifyjs.com/components/actions/button)
- [semantic/progress](https://0.vuetifyjs.com/components/semantic/progress)
- [use-locale](https://0.vuetifyjs.com/composables/plugins/use-locale)
- [fundamentals/styling](https://0.vuetifyjs.com/guide/fundamentals/styling)
- [tooling/testing](https://0.vuetifyjs.com/guide/tooling/testing)
- [systems/bulma/index](https://0.vuetifyjs.com/systems/bulma/index)
- [systems/bulma/dropdown](https://0.vuetifyjs.com/systems/bulma/dropdown)
- [systems/emerald/text-field](https://0.vuetifyjs.com/systems/emerald/text-field)
- [systems/emerald/step](https://0.vuetifyjs.com/systems/emerald/step)

**Platform and standards** (cited, not fetched)

- [APG Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)
- [APG Toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)
- [APG Tree View](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/)
- [APG Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
- [APG Spinbutton](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/)
- [APG Multi-Thumb Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/)
- [APG Radio Group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)
- [APG Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)
- [WAI-ARIA 1.2 log](https://www.w3.org/TR/wai-aria-1.2/#log)
- [WAI-ARIA 1.2 aria-busy](https://www.w3.org/TR/wai-aria-1.2/#aria-busy)
- [WAI-ARIA 1.2 aria-keyshortcuts](https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [WCAG content on hover or focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus)
- [WCAG technique H33](https://www.w3.org/WAI/WCAG22/Techniques/html/H33)
- [Bootstrap toasts accessibility](https://getbootstrap.com/docs/5.3/components/toasts/#accessibility)
- [Bootstrap spinners in buttons](https://getbootstrap.com/docs/5.3/components/spinners/#buttons)
- [MDN overflow-anchor](https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-anchor)
- [Open UI focusgroup explainer](https://open-ui.org/components/focusgroup.explainer/)
