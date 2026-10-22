# Veneer campaign

This file holds the live plan for `@orkestrel/veneer`: the goal, the state, the open decisions, the deferred triggers, and the chunks S2 to S20. `.orkestrel/veneer/README.md` holds the folder map, the read order, and the id law.

## Goal

The user asked on 2026-10-12 for a showcase on Bootstrap and Veneer classes alone, built as working examples, the Harborline pages, and the complete Bootstrap reference. Every need that stock classes cannot meet lands as a proven, registered, documented Veneer addition.

The visual round closes when S16's whole-matrix capture and re-verdict finish and a `verifier` run of the tree-wide gates passes on the tree they judged. S20's publication closes the campaign.

## State

- The engine foundation round opens the sequence, by the user's instruction of 2026-10-22; S2 follows it. The folder's records carry S2's accepted ids, so S2 starts from the tree and not from the records.
- This session owns Veneer, test, guide, form, table, html, and workspace. Scaffold's `PARALLEL.md` is the authority on the session split.
- Versions live in `package.json`, gate results in the commit that ran them, and sibling states in their repositories.

## Open decisions

Act on none of these until the user rules. Keep each interim behavior until then.

The dart-sass report in `.orkestrel/veneer/ideas.md` § Engines and scope waits for the user's approval.

### Nested scroll

- Question: are deliberate desktop windows exempt from the rule that no scroll region sits inside another?
- Options: exempt, so a nested scroll region is a defect only where the viewport is narrower than `lg` and the desktop windows scroll their panes from `lg`; or not exempt, so a nested scroll region is a defect at every width.
- Interim: apply the narrower-than-`lg` rule.
- Scope: the reference Scrollspy regions and the Log tail, the examples, and the pages. The Log tail (`log-tail`, S11) keeps the interim rule and takes the ruling at the S12 `scrollspy` sitting; S15 applies the ruling to the examples, the pages, and the Log tail.
- Code state: the example and page windows scroll their panes from `lg`, and the Log tail scrolls at every width. `guides/veneer.md` § Working examples, § Harborline pages, and § Viewport heights hold the window classes.
- Decided at: the S12 `scrollspy` sitting.
- Provenance: the user's ruling of 2026-10-14 is "no scroll inside a scroll", which the interim reads as narrower than `lg`; no user ruling covers deliberate desktop windows.

### Selected Board card paint

- Question: does the selected Board card take the solid active paint that P6 requires?
- Options: Bootstrap's solid active fill; or `border-primary bg-primary-subtle` kept as an explicit Board exception to P6.
- Interim: keep `border-primary bg-primary-subtle`, as built in `app/browser/Board.ts`. The S16 re-verdict reports the rendered card and rules nothing.
- Decided at: S15.
- Provenance: the user's ruling of 2026-10-15 is "Solid by default and throughout" as the selection paint.

### Prices required marking

- Question: does a table header count as label text for the required-field convention?
- Options: `(required)` in each required header, as built; or one sentence that states the requirement one time beside the table.
- Interim: keep the header marks and the control names that read them.
- Decided at: S15.
- Provenance: the user's ruling of 2026-10-14 sets one required-field convention, `(required)` in the label text.

### Scrollspy repeated links

- Question: does one spied region mark every link whose hash names the section in view, so that a list group and nav pills share one region (gap 51)?
- Options: reaffirm the engine departure, where the Scrollspy engine marks every link in its target whose hash names the section and the `edges` option follows it, and record the departure in guide § Engine departures; build a separate opt-in projection with its own class, plugin, and proof; or keep one-link stock behavior.
- Interim: keep one-link stock behavior, with one region per navigation.
- Decided at: the S12 `scrollspy` sitting, before code.
- Provenance: no user ruling. `.orkestrel/veneer/designs/bootstrap.md` § Units states the definitions to settle before a multi-link build.

### Engine design points at S12

The engine design recommends each of these, and no user ruling is recorded for any of them (commit `0297636`; `.orkestrel/veneer/designs/bootstrap.md` § Units). The user confirms each at its sitting.

| Decision | Options | Interim (the engine design's recommendation) | Decided at |
| --- | --- | --- | --- |
| Keyboard boundary of the action menu (candidate C9, gap 76) | Route opted-in action-menu input to the Menu extension and keep the stock root mechanics; or require stock Dropdown to process every such key, which cannot give level-by-level `Escape` | Propose the explicit boundary; build no speculative generic router API in the foundation | `dropdowns` |
| Context-menu positioning (candidate C9, gap 76) | An authored element anchor under the existing Dropdown contract; or pointer-coordinate placement through a separately proven extension | Propose the element anchor first; long press stays deferred and no virtual-reference support is promised | `dropdowns` |
| Folded-node handling for tab overflow (candidate C10, gap 77) | Park inactive, unfocused originals outside the tablist after a reversible-parking proof; hide originals in place; or change Tab's candidate and key behavior | Prove reversible parking before accepting it; keep wrapping or scrolling if that proof fails | `navs-tabs` |
| Gap 45 timing | Keep the getter at the `offcanvas` sitting and Mail's adoption at S15; or move both earlier by an explicit scheduling decision | Keep the recorded sittings; move both only through an explicit scheduling decision | `offcanvas` |

### Record writers

- Question: does the `pin` rule's requirement to repair the record writers become scheduled work, or does the item close?
- Options: close the item, with the `pin` rule changed to match the ruling; or name the work, as follows. Before the next Bootstrap pin change, add and prove a writer for each of `tests/fixtures/bootstrap/oracle.json`, `engine.json`, `pass.json`, `samples.json`, and `maps.json`. None exists; commit `19fdc5b` names the last writer set.
- Interim: treat the missing writers as blocking the next Bootstrap pin change. The `pin` rule keeps the regeneration list.
- Decided at: the user rules before the next Bootstrap pin change.
- Provenance: no user ruling. The `pin` rule and the Bootstrap pin trigger name the writers and define none.

## Deferred triggers

- When the Bootstrap pin is about to change, settle the Record writers decision (§ Open decisions) first; the `pin` rule keeps the regeneration list.
- When a sheet first needs nested selector resolution, add and prove it in that change; `scanSheetRules` in `tests/setupStyles.ts` omits nested rules.
- When you upgrade `vite-plugin-singlefile`, revalidate its `micromatch` override; the root `README.md` holds the fact.
- When scaffold's showcase policy ships a replacement for the `micromatch` override and Veneer adopts it, remove the override.
- When scaffold releases, re-pin, run `scaffold repair`, and adopt.
- When an `@orkestrel` release supplies the mechanism a gap names, re-pin, adopt it, and close the gap (the `upstream` rule).
- When a Sass release serializes `[aria-current='']` and keeps quoted attribute values, lift the `sass` hold at `~1.105.2` after the recreation's bytes and the conformance fixtures prove unchanged under that release. Read `npm view sass version` at each visit; `src/styles/components/_current.scss` and `src/styles/components/_timeline.scss` select the empty value (commit `ba4aeb5`).
- When a consumer needs tighter display-heading tracking, settle gap 15's API on rendered evidence.
- When the user authorizes a scope expansion, define the consumer and the acceptance contract before you build any item of the scope reservation:
  - dual range: a complete interval accessibility and validation contract;
  - date and time picker grids: locale and time-zone, validation, reset, and complete navigation contracts, with native inputs and `showPicker()` as the baseline;
  - ratings: named native values and keyboard semantics;
  - CSV export, the data-grid keyboard model, view transitions, and computed outputs: the consumer and the acceptance contract;
  - virtualization, including JavaScript virtual scrolling: prove rendered membership, set-size announcements, Table binding, Listbox, Drag, and find-in-page first.
- When a task proposes candidate C13, candidate C14, candidate C15, candidate C16, candidate C17, or candidate C18 as a baseline engine, keep it declined unless the reopen trigger in `.orkestrel/veneer/ideas.md` § uiCookies candidate parts holds.
- When `pins.ts` (scaffold `.agents/skills/orkestrel-publish/scripts/pins.ts`) reports the synthetic `0.0.1` at the vendored `tests/setupPolicy.ts` row, leave it; the row is not a self-pin.

## Sequence

Each chunk names its exit and its evidence. Reach green on a chunk before the next opens. When a chunk closes, remove it from this section, because its evidence lives in the closing commit.

### Engine foundation

The user asked on 2026-10-22 to reassess the engine, the plugin and extension system, and the Bootstrap seam before S2, with Claude models only in that session. The absorb maps, the two blind design lanes, and the reconciliation live in the opening commit's `tmp/units/engine-reassess/` record; this chunk carries the rulings and the units.

**Exit.** Every contract sentence that follows is carried by the file it names, the code conforms, each unit's proofs are green, the `orkestrel-falsify` round over the integrated result passes, and `verifier` runs the tree-wide gates once.

**Host, scope, registry.**

- A route admits by trigger ownership: the scope that owns the trigger creates each missing host the route resolves, wherever the host sits, and borrows an existing one; boot admits each host by its nearest live scope. Carrier: the `hosts` TSDoc in `src/browser/types.ts` and guide § Browser entry.
- Explicit options arriving first replace a markup-built incumbent whatever its creator; the settling creator owns the replacement, and the incumbent leaves its creator through its own release. Carrier: the `settle` TSDoc and guide § Browser entry.
- An element's nearest live scope is the first live scope root on its light-DOM ancestor chain, read from the composed path at dispatch for a route; a scope root inside a shadow tree serves nothing. Carrier: the `VeneerInterface` TSDoc. U1 probes the shadow case before the edit.
- A plugin name is the document-wide family key; `VeneerOptions.plugins` lists the plugins the scope routes, boots, and clears. Carrier: their TSDoc.
- Boot adopts the hosts present at boot; a route adopts any host it resolves; a later host stays inert until a route resolves it or a factory constructs it. Carrier: guide § Browser entry.
- `restricted: true` mirrors Bootstrap's disabled-trigger gate on a Bootstrap route and marks every Veneer command-button route; the Modal and Offcanvas toggle self-exclusion stay as Bootstrap has them. Carrier: the `restricted` TSDoc.
- A registry code names a registry fault; a family fault carries `<FAMILY>_<FAULT>` (`FORM_ANATOMY`, `FORM_BINDING`, `FORM_DOCUMENT`, `TABLE_ANATOMY`, `TABLE_BINDING`, `TABLE_DOCUMENT`); an engine with no construction refusal reports through its `error` event. `VENEER_ERROR_CODES` in `src/core/constants.ts` declares the codes and `VeneerErrorCode` derives from it; `VeneerError` carries the brand and `isVeneerError` answers as scaffold `.claude/rules/typescript.md` § Errors and outcomes requires, proven against two packed copies. Carrier: `src/core/types.ts` and guide § Browser entry.
- One `ATTRIBUTE_NAMES` tree, keyed by family, names every `data-vn-*` and Veneer-read `data-bs-*` attribute, with one literal style and derived `AttributeMap` and `AttributeName` types; every engine and plugin reads a marker through it. S2 renames the `tags` leaves to `tagger`; S6 keeps the parity proof over the tree. Carrier: `src/core/constants.ts` and the `attribute` rule.
- The scaffold bindings rule binds every `let` in `src/browser`; the units remove each one from the files they own, and U13 sweeps the rest.

**Plugin factories.**

- A plugin factory takes `options: VeneerXOptions = {}` and forwards it unchanged; the constructor resolves `{ ...VENEER_X_DEFAULTS, ...options }` once, frozen; a defaults constant exists exactly when a leaf other than `on` has a default. Form and Table keep a positional resolver before options, because a binding resolver is a required collaborator, not an option. Carrier: guide § Compose browser plugins.
- A plugin name is the engine noun; a boot or route selector reads its marker through the tree. Carrier: guide § Compose browser plugins.
- `clear` serves document-wide dismissal and gesture end; a component projects its own state onto bound controls and restores them on destroy. Fullscreen and Wake project `aria-pressed` through a `VeneerHold` with one role guard, and lose their `clear` blocks. Carrier: the `PluginClearInput` TSDoc.
- Every DOM type test in `src/browser` reads the value's own realm through `src/browser/validators.ts`, and `emitEvent` builds its event in the element's realm. Carrier: guide § Browser entry.
- `defer?: (error: unknown) => boolean` on `PluginInput` accepts a construction failure that means the host is not ready: `buildPlugin` leaves the host unadopted and unreported until its next routed interaction; Form and Table become plain `buildPlugin` values whose `defer` accepts their package's errors only. Carrier: the `PluginInput` TSDoc and guide § Compose browser plugins.
- Every plugin factory doc opens "Creates the NOUN plugin without registering components or listeners."

**Engine lifecycle.**

- Construct: validate the anatomy the contract names and throw the family code before any write; resolve options once; call `context.own(this)` before the first listener and the first write; bind `options.on` through `bindEventMap`; on a later failure, destroy and rethrow; dispatch nothing, except an adapter re-emitting a composed binding's first render. Read: derive from the DOM; collaborator getters return interface-typed fields. Destroy: return when destroyed, abort pending work, remove what it owns, restore its writes, release the registry entry last, dispatch nothing. Carrier: the `ComponentInterface` TSDoc and guide § Browser entry.
- A shared slot restores through `VeneerHold`; a slot one engine projects restores through `EngineProjection`, which gains a `class` category and replaces `VeneerClassState`; a Bootstrap family restores what Bootstrap's `dispose` restores plus the writes Veneer adds; reached state stays. Carrier: the `ComponentInterface` TSDoc and guide § Hold.
- A Bootstrap family emits through `emitEvent`; a Veneer engine emits through `emitEngineEvent` with the cancelability its event map declares. Carrier: guide § Browser entry and each event map's TSDoc.
- Drag claims the key whenever a session resolves, at the group edge included; each keyboard or command step is one gesture (`start`, `move`, `end`); the constructing Drag destroys the peers it constructed. Carrier: the Drag TSDoc and guide § Sortable list.
- `readListboxAnatomy` is the one listbox anatomy contract; an engine adds only its presentation requirement; `expand` and `show()` open on request; `automatic` applies after a typed filter and a refresh keeps the active option; Combobox refuses on Enter and on blur. Carrier: the listbox TSDoc and guide § Listbox.
- Table declares `sort` cancelable and emits one `render` after its construction projection, as Form does.
- A stored `#pressed` or `#observed` field records a fact no DOM or platform state holds; its comment says so.

**The Bootstrap seam.**

- Both families follow the engine shape; a Bootstrap family keeps Bootstrap's markup, events, and dispose, and a Veneer family keeps Veneer's anatomy, events, and restoration. Carrier: guide § Browser entry.
- A composite resolves a Bootstrap collaborator through `registry.component(basePlugin, host)`, constructs a missing one through `registry.context(basePlugin)`, records whether it created it, checks `destroyed` before each use, and destroys only what it created; `resolveCollaborator` in `src/browser/helpers.ts` carries the resolution and returns a `VeneerCollaborator<T>`. Palette and Table adopt it; gaps 76 and 77 build on it. Carrier: guide § Compose browser plugins, which defines "borrow" once.
- A Veneer-native engine has no departure; its contract is its guide § Native surfaces subsection under the `prose` rule. A Veneer extension that changes stock behavior on Bootstrap markup records a departure row.
- Every fidelity item the absorb maps raised equals Bootstrap 5.3.8's source: the Collapse `toggle` coercion, the Carousel `interval: false` cycle, the Offcanvas show completion after an early hide, the Swipe `pointerup` finish, the Tip `disable` gate on `show` and `toggle` only, the Tip title restoration, the Scrollspy `event.target` read, and the Dropdown, Toast, and Tab dispose residue. U12 repairs the TSDoc that overstates them; S8 receives their oracle rows.

**Guide parity.** `guides/veneer.md` names the Showcase-owned scope on the page element, states that § Native surfaces records the native engines, defines "borrow" once, and carries the `admits` summary for both context kinds; the § Methods tables stay, because `own` and `release` are function properties.

**Units.** Serial on `main`, each from the previous accepted commit (W6). `opus` on Opus 5.5 holds a shape-bearing unit, `builder` on Sonnet 5.5 a closed shape. Each unit runs only its touched tests (W12) and stops at its project; the Orchestrator accepts on the diff and the scoped evidence; one `orkestrel-falsify` round runs over the integrated result; `verifier` runs the tree-wide gates once.

| Unit | Role | Scope | Key proof |
| --- | --- | --- | --- |
| U1 host-contract | `opus` | `Veneer.ts`, the host and plugin TSDoc, guide § Browser entry, `Veneer.test.ts` | The outer-trigger inner-host, scope-over-scope settle, shadow-root, and same-name cases; no `let` |
| U2 error-model | `opus` | `src/core` codes, brand, and guard; the form and table throws; `distribution.test.ts` | The two-copy guard proof; `REGISTRY_*` thrown only by the registry and the scope |
| U3 attribute-tree | `builder` | the attribute records and their consumers | No folded name and no registered marker literal remains |
| U4 plugin-builder | `opus` | `PluginInput.defer`, `buildPlugin`, the form and table factories | A deferred failure stays silent and a later route adopts; an undeferred failure is reported |
| U5 plugin-conventions | `builder` | the remaining factories, the validators, `emitEvent` | Options on Fullscreen, Time, and Wake; no global constructor test; child-frame routing |
| U6 small-engines | `builder` | Copier, Time, Wake, Fullscreen | Release last; `aria-pressed` restored; declared cancelability |
| U7 form-table | `builder` | Form, Table, the class projection fold | `own` before hooks; cancelable `sort`; one construction `render`; no `VeneerClassState` |
| U8 drag | `opus` | `VeneerDrag.ts`, its docs, `Board.test.ts` | The key claim at the edge; constructed peers destroyed; no `let` |
| U9 listbox-family | `builder` | the five listbox engines and one popover predicate | `popover="MANUAL"` accepted; refresh keeps the active option |
| U10 gesture-engines | `builder` | Splitter, Resizer, Intake, Tree, Toaster, Confirm, Follow | `#options` typed without `Omit`; no `let` |
| U11 composition | `opus` | `resolveCollaborator`, Palette, Table, the guide, the fixture | Survival of a destroyed borrowed base; the Palette `modal` row |
| U12 bootstrap-docs | `builder` | the Bootstrap TSDoc of the fidelity items | Doc-only diff citing the Bootstrap line |
| U13 bootstrap-bindings | `builder` | `helpers.ts` and the Bootstrap classes that hold `let` | Oracle files unchanged |
| U14 guide-parity | `builder` | the guide sentences named under Guide parity | `test:guides` |

**Plan items.** Gap 36 follows U9, gap 50 and gap 9 follow U8 and U3, gaps 76 and 77 follow U11, each at its recorded sitting; gap 45, gap 51, gap 37b, and gap 48 keep their sittings, and the `upstream` rule lets the user move gap 37b earlier. S8 receives the oracle rows named under The Bootstrap seam, with Time's text on destroy and the Splitter versus Resizer geometry contract. `.orkestrel/veneer/ideas.md` § Engine alternatives records ideas 202 to 208 from this round.

**Evidence.** Each unit's scoped proofs and the probe readings in its closing commit, the falsify verdict, and the `verifier` gate output.

### S2: Apply the accepted reference organization and names

**Exit.**

- Apply the accepted Bootstrap-sidebar tree to `GROUPS` in `app/browser/constants.ts`, with each addition beside its subject and Search and selection as its own group.
- Apply the section renames, the Tagger runtime names, and the capture-state prefixes that follow, in the migration order that follows.
- Split `colors` from `text`.
- Move `log-tail` and `relative-time` from `platform` to `content`, between `data-tables` and `figures`, and order `customize` as `tokens`, `color-modes`, `themes`, `contrast`.
- Preserve One Half's `PACKED` population and every non-reference `PACK_SCREENS` entry, and compare the successor population with the baseline instead of choosing the first addition of a group.
- Prove that each retained destination appears in exactly one place, under its accepted owner and in navigation order.
- Rewrite the assertions that name a renamed id or title: the section assertions of `tests/app/browser/constants.test.ts` (the rail case, the platform case, and the Tagger link case), the literal navigation-order hrefs of the Contents case in `tests/app/browser/factories.test.ts`, and the reference index cards. J1's Contents group string and the group ids of the rail case read the accepted tree and need no edit.
- Write H11's placement, tie-break, and ordering rules in guide § Reference destinations, and update the section index, the anchors, and § Capture portfolio together.
- Update the `enterprise-veneer` recipes that name a changed id or title in the same change (the `recipes` rule).
- Run the named shell exception whenever a destination is added or moved: the `shell:contents`, `shell:go-to`, and `shell:reference` cases, J1's Contents assertion, and the unit proofs of `constants.test.ts` and `factories.test.ts`. Park every other example, page, and shell case by selection, with no `.skip`, no deletion, and no removal from `STATES`.

**Target tree.** The registry owns this table after S2 closes.

| Group | Title | Sections in navigation order |
| --- | --- | --- |
| `getting-started` | Getting started | `stylesheets`, `environments`, `javascript`, `options`, `events`, `commands`, `state-classes`, `focus-management` |
| `customize` | Customize | `tokens`, `color-modes`, `themes`, `contrast` |
| `layout` | Layout | `breakpoints`, `containers`, `grid`, `columns`, `gutters`, `splitter` |
| `content` | Content | `reboot`, `typography`, `keycaps`, `images`, `tables`, `data-tables`, `log-tail`, `relative-time`, `figures` |
| `forms` | Forms | `form-controls`, `flush-controls`, `file-drop`, `select`, `checks-radios`, `range`, `input-group`, `floating-labels`, `form-layout`, `validation`, `form-state` |
| `search-selection` | Search and selection | `suggestion-lists`, `autocomplete`, `remote-suggestions`, `combobox`, `tags-input`, `clear-button`, `command-palette` |
| `components` | Components | `accordion`, `details`, `alerts`, `avatars` (built at S12, gap 70), `badge`, `status-dots`, `breadcrumb`, `buttons`, `button-states`, `button-group`, `card`, `carousel`, `close-button`, `collapse`, `dropdowns`, `list-group`, `steps-timeline`, `sortable-list`, `tree`, `modal`, `navbar`, `navs-tabs`, `offcanvas`, `pagination`, `placeholders`, `popovers`, `progress`, `meters`, `scrollspy`, `spinners`, `toasts`, `toast-queue`, `tooltips` |
| `helpers` | Helpers | `clearfix`, `color-background`, `colored-links`, `focus-ring`, `icon-link`, `position-helpers`, `sticky-offset` (built at S10, gap 1), `ratio`, `stacks`, `stretched-link`, `text-truncation`, `vertical-rule`, `visually-hidden` |
| `utilities` | Utilities | `background`, `borders`, `colors` (split from `text` in S2), `display`, `flex`, `float`, `interactions`, `link-utilities`, `object-fit`, `opacity`, `overflow`, `position-utilities`, `resize` (built at S10, gap 10), `shadows`, `sizing`, `spacing`, `text`, `vertical-align`, `visibility`, `z-index` |
| `platform` | Platform | `clipboard-copy`, `fullscreen`, `wake-lock` |

**Build rules.**

- Build `avatars`, `sticky-offset`, and `resize` at their sittings, never as empty destinations in S2, and create no separate additions group.
- Keep Steps and timeline together in `steps-timeline`, with no `timeline` section.
- Build `avatars` as styles and registered names only, with no engine (gap 70).

**Colors section.** `colors` is an added section and no rename.

- Add it to the `utilities` group between `borders` and `display`: id `colors`, title Colors, kind `bootstrap-class`, no HTML fragment.
- Move the `OWNERSHIP` entries titled Fixed text colors and Adaptive text colors to `colors`, ahead of the `text` catch-all in `app/browser/constants.ts`, because `OWNERSHIP` matches first. Decide whether the entry titled Text opacity moves too.
- Keep alignment, transform, decoration, wrapping, font style, line height, size, weight, and family in `text`, and keep gap 6 with `text`.
- Update the Text lead and add a Colors lead. In `tests/app/browser/constants.test.ts`, update `titles('text')` and `named('text', ...)`, and add `titles('colors')`. In `tests/app/browser/factories.test.ts`, move the contrast proof `#text-fixed-text-colors` to `#colors-fixed-text-colors`.
- The `colors` capture state arrives through `SECTIONS`.

**Section renames.** Rename each section's fragment file under `app/browser/sections/` with its id. Each title in the table is the accepted title.

| Old id | Accepted id | Title | Change |
| --- | --- | --- | --- |
| `live-components` | `javascript` | JavaScript | Id renamed |
| `engine-states` | `state-classes` | State classes | Id renamed |
| `overlay-focus` | `focus-management` | Focus management | Id renamed |
| `keyboard-hints` | `keycaps` | Keycaps | Id and title renamed; old title Keyboard hints |
| `column-sort` | `data-tables` | Data tables | Id renamed |
| `follow-log` | `log-tail` | Log tail | Id renamed; moves to `content` |
| `unsaved-changes` | `form-state` | Form state | Id renamed |
| `input-tags` | `tags-input` | Tags input | Id and title renamed; old title Input tags; old guide anchor `veneer.md#input-tags` |
| `clear-command` | `clear-button` | Clear button | Id renamed |
| `native-disclosures` | `details` | Details | Id renamed |
| `pending-paint` | `button-states` | Button states | Id renamed |
| `sequence-marks` | `steps-timeline` | Steps and timeline | Id and title renamed; old title Sequences |
| `native-meters` | `meters` | Meters | Id renamed |
| `toaster` | `toast-queue` | Toast queue | Id renamed |
| `fullscreen-toggle` | `fullscreen` | Fullscreen | Id renamed |
| `keep-screen-on` | `wake-lock` | Wake lock | Id renamed |

**Runtime names.**

| Old name | Accepted name | Timing | Change |
| --- | --- | --- | --- |
| `data-vn-tags` | `data-vn-tagger` | S2 | Attribute renamed |
| `change.vn.tags` | `change.vn.tagger` | S2 | Event renamed |
| `data-vn-splitter-vertical` | `data-vn-vertical` | S10, with gap 53 | Attribute renamed |

- Keep `VeneerTagger`, `createVeneerTagger`, and `createVeneerTaggerPlugin`.
- Settle in the S2 brief whether the plugin name `'tags'` in `src/browser/plugins.ts` and the id prefix `vn-tags-label` in `VeneerTagger` follow the engine noun, as the sibling plugins for the Toaster, Copier, and Wake engines do. Settle the same question for `describeTagsNotice` in `src/browser/helpers.ts` and the `Tags require` messages of `VeneerTagger`. The S2 brief states all four answers, and the closing commit records them.

**Keep list.** These names are not section ids; keep each.

- The `data-vn-toaster` attributes and `*.vn.toaster` events, `VeneerToaster`, and `src/styles/composables/_toaster.scss`.
- The plugin option `name: 'toaster'` in `src/browser/plugins.ts` and the `@use 'toaster'` line in `src/styles/composables/_index.scss`.
- The lane name `toaster-paint` in `.orkestrel/veneer/ledger.md`.
- The unsaved-changes adjective in `src/browser/constants.ts` and `guides/veneer.md`.
- The keep-screen-on toggle wording in `guides/veneer.md`.
- The `?keep-screen-on` import label in `tests/app/browser/integration.test.ts`.
- The fullscreen-toggle log label in `tests/src/browser/plugins.test.ts`.
- The `id="follow-log"` engine fixture in `tests/src/browser/VeneerFollow.test.ts`.

**Capture states.**

- Every reference capture state is the section id, or the id followed by a hyphen and a state name, except the exceptions that `.orkestrel/veneer/designs/captures.md` § Taxonomy lists.
- Rename each changed section's capture prefix, and apply the prefix renames in the following table.
- `modal-entry-closed`, `overlay-screen`, and `reference-anchor` match no section id. Settle in the S2 brief whether they stay declared exceptions, as § Taxonomy lists them, or take prefixed names, and record the choice in the closing commit and in § Taxonomy.

| Old state | Accepted state | Change |
| --- | --- | --- |
| `remote-loading` | `remote-suggestions-loading` | Prefix renamed |
| `remote-aborted` | `remote-suggestions-aborted` | Prefix renamed |
| `remote-results` | `remote-suggestions-results` | Prefix renamed |
| `remote-empty` | `remote-suggestions-empty` | Prefix renamed |

**Migration order.**

- Change `GROUPS`, the fragment files under `app/browser/sections/`, the fragment hooks, `links`, `OWNERSHIP`, the capture states, Contents, Go to, Previous and Next, provenance, the guide anchors, and the tests atomically, with the Tagger family and every consumer. Keep no compatibility alias.
- Ownership tags arrive with S3.
- The splitter attribute waits for its S10 sitting: change its option and its written-state attribute together to `data-vn-vertical` with gap 53, across the engine, sheet, registry, specimens, guide, and proofs.

**Process.**

- S2 is large under scaffold `AGENTS.md` § Work loop and runs by `.agents/orchestration.md` § Campaign and § Size gate. The reorganization round (commit `16973f4`) is S2's design round, and it fixes the merged Bootstrap sidebar. Run no second design round.
- Implement as one atomic unit on Astra (`astra`). Settle the shapes the ruling leaves open in the implementation brief or with one `analyst` question: the `colors` split, the Tagger plugin name, id prefix, notice helper, and messages, and the capture-state exceptions.
- Audit with one `orkestrel-falsify` round on the integrated result, with a Claude Opus `reviewer`, an engine that did not write the work (W4).
- Run the tree-wide gates one time through `verifier` on Luna, after the audit.
- The user reviews S2 uncommitted (W6). On acceptance, commit, push, remove S2 from this section, and open S3.
- Before S3, park by selection: run only the named S2 proofs, touch no other example, page, or shell case, and add no `.skip`. The `shell:*` selectors arrive with S3, so run the cases that place those states through their Vitest projects, one process at a time, with `CAPTURE` unset.

**Baselines.** Record these before the first edit.

- One Half's `PACKED` population as the tree derives it: `themes`, then the first `veneer-class` or `native` section of each group that holds a `bootstrap-class` section, each with its `-one-half` state. The successor population must read `themes`, `splitter`, `keycaps`, `flush-controls`, and `details`; the section renames table maps the content and components entries of the baseline to `keycaps` and `details`.
- Every non-reference `PACK_SCREENS` entry: `overview`, `board`, `dispatch`, and `settings`.
- The old-id search hits over the ids of the section renames table and the old states of the capture states table.
- The `git grep -F` hits for the first column of the S2 rows of the runtime names table; after S2 they remain only in that table.

**Where the structures live.**

- `GROUPS`, `SECTIONS`, and `OWNERSHIP` in `app/browser/constants.ts`.
- `PACKED` and `STATES` in `tests/app/browser/integration.test.ts`.
- `PACK_SCREENS` in `tests/setupBrowser.ts`.
- The group list assertion in the case `orders the reference rail by the approved information architecture` of `tests/app/browser/constants.test.ts`. Its section assertions change; its group list does not.

**Proofs.** Run one Vitest process at a time and build `showcase/browser.html` first with `npm run build:showcase`, because it carries the old ids until rebuilt.

- Unit proofs: `tests/app/browser/constants.test.ts` and `tests/app/browser/factories.test.ts` under `app:browser`, narrowing the factories file with `-t "createContents|createGoTo|createShell"` while you iterate. `tests/app/browser/factories.test.ts` proves Contents, Go to, the shell, and the reference index against `GROUPS` and `SECTIONS`; `tests/src/browser/factories.test.ts` proves the engine boot factories and is not this proof.
- Touched files, narrowed to the cases the edits touch: `tests/app/browser/Reference.test.ts`, `tests/app/browser/main.test.ts`, `tests/app/browser/sections/integration.test.ts`, and `tests/app/browser/Showcase.test.ts` under `app:browser`, and `tests/setupBrowser.test.ts` under `setup:browser`.
- Tagger tests: `tests/src/browser/VeneerTagger.test.ts`, `tests/src/core/index.test.ts`, and `tests/src/styles/index.test.ts`. The app imports the `dist/src` sheets, and the Tagger rename touches `src/styles/surfaces/_listbox.scss` and `src/styles/composables/_listbox.scss`, so run `npm run build:src:bootstrap` and `npm run build:src:styles` before a journey run after an edit of `src/styles` or `src/bootstrap`.
- Journeys at `light-390` alone first, with `--bail=1` and the named cases. The cases `J1 arrives on the showcase`, `marks the current reference section in Contents`, `keeps navigation search reversible`, and `discovers Files adjustable panes through the visible Contents hint` are the `shell:contents` cases. `chooses Sortable list through Go to by keyboard` is the `shell:go-to` case. `J3 browses every section through the contents` is the `shell:reference` case, the only case that places `reference-composition`; its cap is 240 s.
- Then `dark-390`, `light-1280`, and `dark-1280` in one process. Add `J2 reaches the skip link` to the pattern when S2 changes the Reference header link or the Contents tree, because J2 walks both at 1280.
- `npm run test:guides`, then the old-id search.
- Never select `places every registered state and writes the variant artifact`; it fails on any partial run.

The commands, with the journey pattern unchanged between the `light-390` run and the run of the other variants:

```text
npx vitest run --config vite.config.ts --no-cache --reporter=dot --project app:browser tests/app/browser/constants.test.ts tests/app/browser/factories.test.ts
npx vitest run --config configs/app/vite.journey.config.ts --no-cache --reporter=verbose --bail=1 --project journey:light-390 -t "J1 arrives on the showcase|marks the current reference section in Contents|keeps navigation search reversible|discovers Files adjustable panes through the visible Contents hint|chooses Sortable list through Go to by keyboard|J3 browses every section through the contents"
npx vitest run --config configs/app/vite.journey.config.ts --no-cache --reporter=verbose --bail=1 --project journey:dark-390 --project journey:light-1280 --project journey:dark-1280 -t "J1 arrives on the showcase|marks the current reference section in Contents|keeps navigation search reversible|discovers Files adjustable panes through the visible Contents hint|chooses Sortable list through Go to by keyboard|J3 browses every section through the contents"
```

**Old-id search.** The folder's own files carry the accepted ids, so the search covers the tree outside the section renames table and the keep list. Join the first column of the section renames table with `|` as `<old ids>`, and search with this command:

```text
git grep -n -P "(?<![\w.-])(<old ids>)(?!\w)"
```

- A hit is a section-id use when the old id stands as a whole kebab token in an id position: a quoted id, `#id`, `href="#id"`, `sections/<id>.html`, or the head of a capture state or of a fragment DOM id. Inspect, then keep, the hits in the keep list and the fixture markup that never named the section.
- Also search the old titles and the old guide anchor that the Change column of the section renames table records, which the id search cannot see; `guides/README.md` cites that anchor.
- After the edit, repeat the `git grep -F` search for the first column of the S2 rows of the runtime names table; that table is the only expected hit.

**Evidence.** The old-id search, the Tagger runtime-name search, the registry and navigation proofs, the explicit `PACKED` population comparison, the capture registration and placement proofs, the named shell exception, and `npm run test:guides`.

### S3: Scoped captures, journey and capture commands

`.orkestrel/veneer/designs/captures.md` § Selection holds the selector grammar, the tags, and the refusals, and § Integrity holds the manifest; this chunk restates none. Re-read the design against the tree and amend it where the commands, owner tags, narrow-first order, stop at the first non-zero exit, or the `placement` refusal differ from this exit. V8 governs over any timing threshold the design names.

**Exit.**

- `node tmp/units/journey.ts <selector>` runs behavior with capture off. `node tmp/units/capture.ts <selector>` runs the same population filtered to cases with `meta.states` and places frames with `CAPTURE=1`. Both commands read the grammar, the owner tags, the `--variant` flag, and the refusals of § Selection, and accept `all` only where a chunk names it: S14, S16, and the gates (V1).
- Selectors resolve from S2's accepted registry, for example `reference:content:data-tables`, `reference:search-selection:remote-suggestions`, `reference:components:steps-timeline`, `reference:helpers:stacks`, and `reference:utilities:colors`. A selector for `avatars`, `sticky-offset`, or `resize` resolves when its section lands, and an obsolete owner path refuses.
- Every refusal of § Selection fails with a failing control, red, then green. `capture --state <name>` refuses with its missing capability named until S5 supplies state resolution, and staleness reporting arrives with S5.
- Every case in every scope carries its registry-derived owner tags, and each case and state has one canonical owner. Keep the shell Go to palette separate from `reference:search-selection:command-palette`. `journey` filters on the ownership tags, and an always-on derivation proof catches drift.
- One Vitest process runs at a time (W5): `light-390` alone with `--bail=1` first, then `dark-390`, `light-1280`, and `dark-1280` in one process after green (V1, V2).
- `pages:mail` is the parking control. While a case that also places another page's state remains, `pages:mail` refuses and names the cases that place another page's state; a Mail-only case selected by its exact title runs alone. S4 owns the exact population.
- Measure one full variant's per-case boot cost, and bring it to the user before any split by group (V8).
- The `journey` and `capture` commands arrive here as `node tmp/units/journey.ts` and `node tmp/units/capture.ts`, and the `journey` and `capture` package scripts arrive with S7. Until this chunk lands, run one journey case through its Vitest project with `-t` (V1).
- Close the UNENFORCED `meta.states` declaration of the `state` rule and the UNENFORCED `placement` rule.

**Evidence.** The acceptance steps of `.orkestrel/veneer/designs/captures.md` § S3: journey and capture commands; each refusal control red, then green; the `pages:mail` selection; tag derivation; the selection and order proofs; and the measurements in the closing commit.

### S4: Scoped captures, split cases

**Exit.**

- J3 runs one case per canonical section, and the One Half sweep splits without weakening the full census or the family proof.
- Preserve S2's explicit `PACKED` population.
- Split the cases that `.orkestrel/veneer/designs/captures.md` § Suite structure lists, which are the descendant arrival, RF1, mobile actions, shell geometry, `styles2`, and clear-button and log-tail cases, with a named successor for every original assertion.
- Keep the Files example's `files-*` states separate from the File drop reference's `file-drop-*` states.
- A single section and a single page run alone, so `pages:mail` runs exactly its population with the other scopes untouched.
- A full run proves the original population, and each case's state declarations agree with its placements.
- Verify this chunk against S3's amended design.

**Evidence.** The unit's acceptance list in the design, the original-to-successor claim map, and the amended design.

### S5: Scoped captures, integrity

**Exit.**

- Scope directories, per-variant records, the post-run manifest with canonical owner, state, and variant tuples, accepted registry inputs, source digests, and the stale classification land.
- A partial run validates exactly its selected union and claims no full acceptance. The missing, duplicate, orphaned, unstamped, own-source-stale, and shared-source-stale controls fail.
- Classify an obsolete owner path as stale or orphaned, never as equivalent evidence. A renamed file is not a fresh capture, and a shared product change stales every frame (V3).
- `capture --state <name>` resolves through the manifest, and the staleness report covers the selection.
- `tmp/units/preflight.ts` and `tmp/units/contact-sheets.ts` read the scope directories, and the preflight derives its declared-state and family lists from the registry with a scope selector, so a reference-only run can pass.
- The manifest-size reading after one full capture moves to S16; S5 runs no all-scope capture.
- Close the UNENFORCED parts of these rules: the capture-row proof of the `state` rule, with its guide row in § Capture portfolio; the scope and capture identity of the `destinations` rule; and the `integrity` rule.
- Verify this chunk against S3's amended design.

**Evidence.** The unit's acceptance list with each control red, the manifest, the preflight and contact-sheet proofs over the scope directories, and the amended design.

### S6: Enforcement and guide drift

**Exit.**

- Add the responsive `svh-BREAKPOINT-KEY` table and the `overflow-BREAKPOINT-VALUE` table to the guide under the `prose` rule, because the guide states both in prose. Then `tests/guides.test.ts` proves both tables (the `class` rule) and the guide § Styles sheet partial inventory both ways (the `partial` rule), each red under a planted omission.
- Add the parity proof of the `attribute` rule. Its scope is every `data-vn-*` name that an engine writes and a sheet selects: `data-vn-resizing` (written by `VeneerResizer` and `VeneerSplitter`, selected in `src/styles/surfaces/_resizer.scss`), and the Drag names `data-vn-dragging`, `data-vn-over`, and `data-vn-insert`. Register each in `ATTRIBUTE_NAMES` in `src/core/constants.ts`, and read it through the constant in the engine. Hold the splitter orientation attribute on a named allowlist until S10 changes it to `data-vn-vertical` (gap 53). Author markers that engines only read are outside the proof.
- A heading-boundary proof reads the rendered `h1` population of every destination, with the outer task heading, the Dispatch and Accounts page headers, and the Typography display-heading figure as named exceptions, beside a planted extra `h1`.
- The registry provenance proof of the `provenance` rule runs against a clean registry install.
- Each of these sites carries its guide sentence and an executed assertion together (the `prose` rule): pending-button paint and its spinner width growth; Listbox anatomy on every presenting kind, with the short-viewport exception; Mail recipients and receipts; the shell header's one row at the declared narrow widths; and displayed dates beside the native date field.
- Renamed headings, routes, and guide anchors agree with S2. The `focus-management` reference's removal-confirmation preview meets H10: its dialog takes a subject that destroys nothing, and it keeps its `returnFocus` fallback and `autofocus` demonstration.
- Edit the `check:app:browser` script in `package.json` to run `tsc --noEmit -p configs/app/tsconfig.browser.json`, because its scope holds TypeScript only and scaffold emits `tsc` for this script (the `typecheck` rule). Open no scaffold unit.
- The workbench recipes for Settings' alert slot and Launch's quotes carousel in `skills/enterprise-veneer/references/workbench.md` match their guide contracts (the `recipes` rule).
- The TSDoc on the layer-ownership reader in `tests/setup.ts` points at guide § Styles sheet and § Composition in place of the roadmap.
- Each shipped behavior that holds no proof case is proven, then stated in the guide: the Tree reference list takes its card's width and stays in document flow with no nested scroller; the interface uses English and native select popups keep the operating system's presentation; no page calls the browser's `alert`, `confirm`, or `prompt`.
- Close the UNENFORCED parts of these rules: the responsive tables of the `class` rule, the inventory row of the `partial` rule, attribute registration and constant use of the `attribute` rule, the `typecheck` rule, and the `provenance` rule.

**Evidence.** Each proof's red count under its planted omission, then green; `npm run test:guides`; and the touched projects.

### S7: Scoped captures in scaffold

The owned files are in `.orkestrel/veneer/designs/captures.md` § S7: scaffold, and the text amendments are in its § Scaffold changes.

**Exit.**

- Through scaffold's `PARALLEL.md` (W8), land the `journey` and `capture` runners and the `stale` script in the `orkestrel-journey` skill with their proofs. Keep the mechanics generic and consume Veneer's registry without hard-coded Veneer groups.
- The dedicated capture command runs the same journeys with `CAPTURE` unchanged at `'1'`.
- The `captures.md` amendment admits an assembled portfolio only when every judged frame is current (V4). Until it lands, judge one whole-matrix run, and use scoped frames for iteration and preflight only.
- The root `appJourney` takes an `override`, and the journey wrapper adopts it (gap 39c).
- Scaffold releases and Veneer re-pins (W10). Veneer's `journey` and `capture` package scripts run the installed built twins, and the local runners retire.
- Keep no open-decision gate on this chunk.

**Evidence.** The scaffold release, the adopted pin, and Veneer's journey and capture runs on the twins.

### S8: Reconcile the stage-B decisions and identity ids

**Exit.**

- Reconcile each row of the following table against the tree, and record its owner as an S2 id, its status, and its proof requirement.
- Assign each Bootstrap engine family's audit, against Bootstrap 5.3.8's specification and guide § Engine departures, to the family's sitting row in S9 to S13. S8 audits engine families only; a CSS-only section has no family audit.
- Reconstruct no decision from its id.

The rows copy the stage B verdict in scaffold history: the decision and identity tables under the verdict heading "Open decisions for chunk 3", in the verdict section titled "W4: the Veneer styles inventory" (a scaffold heading, not a tenet). Scaffold carries the verdict in history only; read it with this command:

```text
git -C ../scaffold show d534b8544^:.orkestrel/veneer/browser-stage-b-verdict.md
```

The Claim cells copy the verdict's recommended option. The Owner and Proof requirement cells propose; S8 confirms or reassigns each. Status reads recommended until S8 records a ruling in the tree or from the user. Guide § Browser entry rules stage B decision D-10, and the verdict has no row for stage B decision D-8, so neither is in the table.

| Id | Claim | Owner (S2 id) | Status | Proof requirement |
| --- | --- | --- | --- | --- |
| stage B decision D-1 | Place tag defaults in the `reset` layer in place of `elements/`, with an explicit override of scaffold `.claude/rules/styles.md` § Folders, which places a rule that styles one element in `elements/`. | `reboot` | recommended | A tag default yields to Bootstrap's classes from the chosen layer. |
| stage B decision D-2 | Route no root `--bs-*` radius or shadow name through the factors in `./styles`. | `tokens` | recommended | Bootstrap paint stays byte-equal on a page that loads `./styles`. |
| stage B decision D-3 | The default pack equals the `:root` defaults. | `themes` | recommended | The default pack's maps equal the `:root` defaults in both modes (gap 56). |
| stage B decision D-4 | `./styles` declares no `!important`. | `stylesheets` | recommended | A scan of the published sheet finds no `!important` declaration. |
| stage B decision D-5 | `./styles` declares no root `scrollbar-gutter`. | `stylesheets` | recommended | A scan of the published sheet finds no root `scrollbar-gutter`. |
| stage B decision D-6 | `./styles` takes over no Bootstrap class. | `stylesheets` | recommended | Each Bootstrap class keeps its recreated declarations with `./styles` loaded. |
| stage B decision D-7 | Record additions in one guide table read in both directions, as the departure table is. | `stylesheets` | recommended | A planted omission reddens the table in both directions. |
| stage B decision D-9 | Defer CSS-only native components (scroll-marker carousel, target-group navigation, details) past the first styles landing, because no engine contract carries them. | none | recommended | Record the deferral in `.orkestrel/veneer/ideas.md` if it stands. |
| stage B decision D-11 | Ship the dialog reset in `reset` by default, after a reading of a Bootstrap-path `dialog.modal` with and without it. | `modal` | recommended | The reading with and without the reset. |
| stage B identity I-1 | Bare-dialog motion is Bootstrap's opacity fade only. | `modal` | recommended | The dialog's motion matches Bootstrap's fade. |
| stage B identity I-2 | Only Veneer-owned surfaces read the Veneer eases. | `tokens` | recommended | `.fade` keeps Bootstrap's `linear` easing. |
| stage B identity I-3 | State hover and active amounts derive from Bootstrap. | `tokens` | recommended | Hover and active amounts equal Bootstrap's. |
| stage B identity I-4 | Native surfaces take Bootstrap's focus ring values, `0.25rem` at `0.25`, in place of `0.1875rem` at `0.45`. | `focus-ring` | recommended | A native surface's focus ring matches `.btn:focus-visible`. |

**Evidence.** The completed table and the family audit assignments in the closing commit; retain a failing-first proof for each departure at its owning sitting.

### Review cadence for S9 to S13

**Weights.**

- Give every section its own review: a sitting for a section with Veneer work, and a checkpoint for a stock-only section. Veneer work is an owned gap, a refinement, an addition, a defect, Veneer paint, or a Veneer engine.
- A section owns a gap when the gap's Owner line in `.orkestrel/veneer/gaps.md` names it, alone or as shared. A section that a gap's Wanted by line names only as a consumer owns nothing.
- Use the row order of each table. The user can reorder the sittings.
- Review each section with the user, one at a time. Keep the live review state in this file, on the rows of the open chunk.

**Sitting.** Review these parts with the user, in order:

1. Bootstrap fidelity of the stock specimens, including the family's S8 audit.
2. Veneer's styles.
3. Engine changes, or "no engine change".
4. The reference demonstration and the guide.
5. The proofs, up the ladder.

At each owning sitting of an adopted candidate, read the candidate in `.orkestrel/veneer/designs/engines.md`, demonstrate its reference consumer, and confirm its unverified external premises, taking patterns and logic from uiCookies and never code (B1, B4).

**Checkpoint.** Show the stock specimens at `light-390`, `dark-390`, `light-1280`, and `dark-1280`, with the result of the fidelity proof: `npm run test:conformance` (the byte links of the `fidelity` rule) plus the comparison of the section's stock specimens with Bootstrap's own specimens for the family. S8 audits engine families only, so a CSS-only section's family audit is this proof. Obtain the user's thumbs up before moving on. When the user flags a refinement, turn the checkpoint into a sitting.

**Ladder.** Write types and core names before the styles or engine that use them. Run these rungs, narrowest first:

1. Instrument and file: run the changed engine's or partial's mirrored test file and the narrow typecheck, with a failing control for each repaired claim. Build the sheet with `npm run build:src:styles` before any browser style proof. Add a 320 or 390 proof wherever the section claims narrow behavior. For a checkpoint, this rung runs the fidelity proof that the Checkpoint paragraph names.
2. Touched project: run `npm run test:<project>` and its `check:` script for each touched project, such as `test:src:styles`, `test:src:browser`, or `test:app:browser`. For a medium change, follow scaffold `.agents/orchestration.md` § Size gate.
3. Section behavior: run the section journey command of the following block, with capture off.
4. Section captures, narrow: run the narrow section capture command over the declared states. The runner adds `--bail=1`; stop on the first red, and inspect the narrow output before desktop.
5. Section captures, the rest: run the remaining-variants section capture command, which runs the variants together in one process. Keep Bootstrap and One Half as treatments inside the variants. Add forced colors, reduced motion, short viewport, or breakpoint crossings only where the section claims them.
6. Group: after the group's last section closes, run the group journey and group capture commands a single time. The group's cases place exactly the union of their declared states and prove the cross-section interactions. Run S2's named shell exception whenever a destination is added or moved, and keep the registry census at S14.

The ladder's commands, with `<group>` and `<section>` taken from the registry:

```text
# section behavior
journey reference:<group>:<section> --variant light-390
# section captures, narrow
capture reference:<group>:<section> --variant light-390
# section captures, the rest
capture reference:<group>:<section> --variant dark-390 --variant light-1280 --variant dark-1280
# group
journey reference:<group>
capture reference:<group>
```

A checkpoint runs the instrument-and-file, section-behavior, narrow-captures, and remaining-captures rungs. It runs the touched-project rung only after it becomes a sitting. Close each group's rung after its last section's review.

**Gate before showing a section.** Reach green on its required rungs through the remaining-captures rung, read its resolved styles, prove registry and guide parity, pass capture preflight, and require every shown frame to be current in the manifest. Show the stock specimen beside the Veneer treatment, the reached states, and the adverse state.

**Reference proofs.** Keep the reference proofs current after each review (the `prose`, `destinations`, and `state` rules).

**Closing a gap.** `.orkestrel/veneer/gaps.md` § Closing a gap holds the closing rules; this chunk restates none.

### S9: Customize and Getting started

**Exit.** Complete each section's review in the order of the following table, by the review cadence.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `tokens` | Sitting | Token contracts |
| `color-modes` | Sitting | Mode and pack independence |
| `themes` | Sitting | Gap 56: declare complete Default maps in both modes, with omitted-value controls; the default-map parts of the `paint` and `pack` rules become enforced |
| `contrast` | Sitting | Gap 55: opt-out class, isolation proof, guide, and specimen; shared opt-in contracts for gap 18 and gap 41b |
| `stylesheets` | Sitting | Sheet contracts |
| `javascript` | Sitting | Review the scope-borrowing contract and this section's demonstration of it (gap 35, closed; guide § Compose browser plugins) |
| `options` | Sitting | Markup precedence |
| `events` | Sitting | Event contracts |
| `state-classes` | Sitting | Reached and refused states |
| `commands` | Sitting | Command contracts |
| `focus-management` | Sitting | The removal-confirmation preview that S6 repairs |
| `environments` | Sitting | Gap 57 and gap 60; gap 58 is closed and adopted |

**Evidence.** The user's review of each section, section proofs and current frames, the Default omitted-value controls, contrast isolation, forced-color and pointer readings, and group proofs.

### S10: Utilities, Helpers, and Layout

**Exit.** Complete each section's review in the order of the following table, by the review cadence. Keep narrow layouts in natural flow. After `sticky-offset` and `resize` register, compare the `PACKED` population with the S2 baseline.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `display` | Sitting | Gap 30, shared with `reboot` |
| `sizing` | Sitting | Gap 12; gap 2 closes only on a device reading attached to this sitting, and S17 takes the dynamic-viewport reading |
| `text` | Sitting | Gap 6; alignment, transform, decoration, wrapping, font style, line height, size, weight, and family stay here |
| `resize` | Sitting | Gap 10; built at this sitting |
| `borders` | Sitting | Gap 27 |
| `overflow` | Sitting | Responsive Veneer utilities, with the guide table that S6 adds |
| `background`, `colors`, `flex`, `float`, `interactions`, `link-utilities`, `object-fit`, `opacity`, `position-utilities`, `shadows`, `spacing`, `vertical-align`, `visibility`, `z-index` | Checkpoint | Color coverage in `colors`, split from `text` |
| `focus-ring` | Sitting | Gap 60, shared with `environments`; P5 |
| `clearfix`, `color-background`, `colored-links`, `icon-link`, `position-helpers` | Checkpoint | Stock specimens |
| `sticky-offset` | Sitting | Gap 1; built at this sitting, after `position-helpers`. Settle whether J3 asserts the upper third or the upper quarter for a clicked heading: the J3 assertion and gap 1 read the third, and guide § Variant placement says quarter. Align the guide or the assertion before the arrival proof |
| `ratio`, `stacks`, `stretched-link`, `text-truncation`, `vertical-rule`, `visually-hidden` | Checkpoint | Stock specimens |
| `breakpoints`, `containers`, `grid`, `columns`, `gutters` | Checkpoint | Stock specimens |
| `splitter` | Sitting | Gap 53; rename the option and the written-state attribute to `data-vn-vertical` together across the engine, sheet, registry, specimens, guide, and proofs |

**Evidence.** The user's review of each section, section proofs and current frames, the device reading for gap 2 when available, and group proofs. Leave gap 2 open without that reading.

### S11: Content and Forms

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The ranked comparison orders the candidates of this chunk as candidate C4, candidate C8, then candidate C11. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `reboot` | Sitting | Gap 30, shared with `display`; element defaults and the display collision |
| `typography` | Sitting | Gap 31; keep gap 15 deferred |
| `keycaps` | Sitting | Element treatment |
| `images`, `tables` | Checkpoint | Stock specimens |
| `data-tables` | Sitting | Gap 67 in `@orkestrel/table` first, released and re-pinned; then gap 64 in Veneer `components`; then gap 78 (candidate C11). Gap 63 stays with `flush-controls` |
| `log-tail` | Sitting | The Log tail keeps the interim rule of § Open decisions, Nested scroll, until the S12 `scrollspy` ruling, and takes that ruling at that sitting |
| `relative-time` | Sitting | Time and cleanup states |
| `figures` | Checkpoint | Stock specimens |
| `form-controls` | Sitting | Gap 18 and gap 41b |
| `validation` | Sitting | Gap 5 |
| `select`, `checks-radios` | Checkpoint | Gap 18 and gap 41b govern their shared opt-in control paint |
| `range`, `input-group`, `floating-labels`, `form-layout` | Checkpoint | Stock specimens |
| `form-state` | Sitting | Gaps 61, 62, 65, and 66 in `@orkestrel/form` first; release and re-pin before adoption |
| `flush-controls` | Sitting | Gap 63 in `VeneerForm` and its flush paint, after those form releases |
| `file-drop` | Sitting | Gap 25; gap 54 (candidate C4), then gap 75 (candidate C8); gap 47 is closed and adopted |

**Evidence.** The user's review of each section, section proofs and current frames, the form and table releases and their installed-adoption proofs, and the complete Content and Forms group proofs. Keep the Prices, Mail, and Settings workarounds and every other parked-consumer workaround until S15.

### S12: Components

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The ranked comparison orders the candidates of this chunk as candidate C2, candidate C1, candidate C6, candidate C12, candidate C10, candidate C7, then candidate C9. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings. The engine design points are decided at `dropdowns`, `navs-tabs`, and `offcanvas` (§ Open decisions, Engine design points at S12).

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `buttons` | Sitting | Gap 18 and gap 28; keep the documented pending-button width growth |
| `collapse` | Sitting | Engine fidelity |
| `dropdowns` | Sitting | Gap 76 (candidate C9), after scope borrowing (gap 35, closed) and the action-menu accessibility evidence; opt-in extension beside stock engine fidelity. The user confirms the keyboard boundary and the context-menu positioning here |
| `accordion` | Sitting | Exclusive and nested disclosure specimens |
| `alerts` | Sitting | Linked summaries |
| `list-group` | Sitting | Gap 49 |
| `navs-tabs` | Sitting | Gap 77 (candidate C10), after scope borrowing; unequal, disabled, and hidden-parent panes. The user confirms the folded-node handling here |
| `navbar` | Sitting | Gap 32 |
| `modal` | Sitting | Gap 13, opt-in, beside the stock treatment |
| `offcanvas` | Sitting | Gap 13, opt-in; gap 45 and its timing, which the user confirms here; gap 46, opt-in; beside the stock treatment |
| `carousel` | Sitting | Gap 17 |
| `pagination` | Sitting | Veneer's current-page paint |
| `placeholders` | Sitting | Gap 57, shared with `environments` |
| `spinners` | Sitting | Gap 57, shared with `environments` |
| `progress` | Sitting | Gap 11 |
| `scrollspy` | Sitting | Gap 51, ruled here (§ Open decisions, Scrollspy repeated links). The Nested scroll ruling applies to the Scrollspy regions and to the Log tail (`log-tail`, S11); keep the interim rule until the user rules at this sitting |
| `tooltips` | Sitting | Help text and disabled-trigger explanation |
| `popovers` | Sitting | Help text and disabled-trigger explanation |
| `toasts` | Sitting | Engine fidelity |
| `badge`, `breadcrumb`, `button-group`, `card`, `close-button` | Checkpoint | Stock specimens |
| `details` | Sitting | Exclusive and nested specimens |
| `status-dots` | Sitting | Identity and status specimens |
| `avatars` | Sitting | Gap 70; built at this sitting as styles and registered names only, with no engine |
| `button-states` | Sitting | Pending paint and documented width growth |
| `steps-timeline` | Sitting | Gap 69; solid current-step paint and grouped-history Timeline specimens |
| `sortable-list` | Sitting | Gap 9, settling whether the Drag hint takes its own attribute or `data-vn-empty` carries both meanings on purpose; gap 50 (candidate C2); then gap 79 (candidate C12). Supply the command resolver for Tree's structural composition |
| `tree` | Sitting | Gap 71 (candidate C1), gap 73 (candidate C6), and gap 74 (candidate C7), after their dependencies; long labels and lazy success and failure; platform evidence at S17 |
| `meters` | Sitting | Gap 11, shared with `progress` |
| `toast-queue` | Sitting | Queue and refusal states |

**Evidence.** The user's review of each section, section proofs and current frames, opt-in and stock comparisons, the gap 69 solid-paint control, the Nested scroll and Scrollspy repeated links rulings, and group proofs.

### S13: Search and selection, and Platform

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The ranked comparison orders the candidates of this chunk as candidate C3, then candidate C5. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `suggestion-lists` | Sitting | Gap 36 (candidate C3) and gap 52 |
| `autocomplete` | Sitting | Field and refusal states |
| `remote-suggestions` | Sitting | Remote and refusal states |
| `combobox` | Sitting | Gap 37b, gap 44, and gap 72 (candidate C5); gap 38 waits for the headed reading at S17 |
| `tags-input` | Sitting | Token-entry states under the Tagger names applied in S2 |
| `clear-button` | Sitting | Clear and refusal states |
| `command-palette` | Sitting | Gap 36, shared with `suggestion-lists` |
| `clipboard-copy` | Sitting | Result and refusal states |
| `fullscreen` | Sitting | Gap 48: release the helper in `@orkestrel/test`, re-pin, then adopt (W10, E2) |
| `wake-lock` | Sitting | Wake-lock and refusal states |

**Evidence.** The user's review of each section, section proofs and current frames, the test-package releases and their installed-adoption proofs, and the Search and selection and Platform group proofs.

### S14: The reference milestone

**Exit.**

- Capture `reference` across every declared variant from the final S13 tree: `light-390` first, inspected, then `dark-390`, `light-1280`, and `dark-1280` in one process (V2).
- Reference-wide integrity validates the full declared union against S2's accepted tree, with `sticky-offset`, `resize`, and `avatars` implemented at their sittings.
- The registry census and the accessibility proofs pass, and the reference portfolio passes preflight.
- `verifier` runs the tree-wide gates one time, including `test:journey` or a selector of `all` where the gate requires it.
- Claim reference completion only. Keep the shell frames stale until S16, unless their named exception has recaptured them.

**Evidence.** The reference manifest, the census and accessibility results, the current reference portfolio, and the `verifier` gate output.

### S15: Resume examples, pages, and shell

**Exit.**

- Resume the parked scopes through their narrow selectors, and verify their reference links against S2's accepted ids.
- Adopt the proven library mechanisms in their original consumers, prove the consumer behaviors, retire the workarounds, and close the deferred gaps under D4 and the `gap` rule; `.orkestrel/veneer/gaps.md` § Closing a gap holds the closing rule.
- Obtain the user's rulings on Selected Board card paint and Prices required marking. Apply the Nested scroll ruling to the examples, the pages, and the Log tail.
- Keep each local Prices, Mail, and Settings workaround until its installed adoption preserves the behavior. A mechanical route correction in S2 closes no consumer-adoption gap.

**Evidence.** Each consumer's journey and proof, the workaround removals, the closed table in `.orkestrel/veneer/gaps.md` § Closed, and the user's rulings.

### S16: The whole-matrix capture and the re-verdict

**Exit.**

- One whole-matrix capture of every scope from the S5 manifest, after S15, in the runner's narrow-first stages in one runner invocation (V2), preflighted, with contact sheets. Take the manifest-size reading after this capture.
- One re-verdict over `.orkestrel/veneer/designs/reverdict.md`, with S2's accepted ids: the Design lane on a `reviewer` (Claude Opus 5.5), the State truth lane on an `analyst` (GPT-6 Astra), and the Inventory lane on a separate `analyst` session after the State truth lane. Run each lane on an engine that did not write the unit under review, and route Prices' design verdict the same way. Prices' states take their own design verdict, line density included.
- Reconcile the verdicts, carry each rejection as follow-up work, and run no fix round inside the re-verdict. Take a rejection that conflicts with a prior ruling to the user before any follow-up fix reverses that ruling.
- One `verifier` run of the tree-wide gates after S15's edits.
- This closes the visual round.

**Evidence.** The stamped manifest, the preflight output, the contact sheets, the `verifier` gate output, and the reconciliation entry in the closing commit. Read only the current manifest after migration and consumer adoption.

### S17: Platform evidence

**Exit.**

- Take headed or device readings at their owning sittings where possible, and consolidate them here: gap 38's native validation-bubble anchor, the Tree's platform position and set-size announcements, operating-system drag, native chooser navigation and Cancel, real-device touch, a physical virtual keyboard, and gap 2's dynamic-viewport device reading.
- Each interaction not performed stays unverified in its guide home (V7):

| Reading | Guide home |
| --- | --- |
| Operating-system drag, native chooser navigation and Cancel, real-device touch | § Journey families |
| The virtual keyboard, and the validation-bubble anchor of gap 38 | § Native departures |
| The Tree's set-size and position announcements | § Navigation tree |

**Evidence.** The dated readings in the closing commit.

### S18: The Vue face

**Exit.**

- Define the composables that the creator and scope ownership contract calls for. The contract is in guide § Compose browser plugins and § Collaborator properties; guide § Vue entry states the entry.
- Declare Vue an optional peer that only `./vue` reads, admit `vue` and its subpaths, and refuse `@vue/*`.
- A packed consumer under npm, pnpm strict, and Yarn Plug'n'Play proves mounting, updates, ownership, and teardown. The `.` and `./browser` entries are proven without Vue.
- Add no composable without a consumer.

**Evidence.** The distribution and Vue proofs.

### S19: The skill trials

**Exit.**

- The skill under trial is `skills/enterprise-veneer/`.
- Pass criterion: a tier passes with zero failed calls and no out-of-band reading, by scaffold `.agents/skills/orkestrel-debrief/references/field-testing.md` § The scoreboard; commit `8310720` records the tier trials that fail it.
- A substantiated teaching change precedes the trial.
- Run one unaided trial with next-use accounting, by scaffold `.agents/skills/orkestrel-debrief/references/field-testing.md` § The pass discipline and § The scoreboard.
- No tier has a retrospective pass.

**Evidence.** The trial transcript and its accounting.

### S20: Veneer publication

**Exit.**

- Registry-served dependencies only.
- The release gates pass, with distribution in `--mode release` included.
- Re-read `npm audit` and update the audit paragraph of the root `README.md`.
- Rebuild both showcase pages from the accepted inputs, with verified stamps (the `pages` rule).
- Prepare and verify the release before the user's one-time code is requested, through scaffold's release procedure.
- Verify the served package and a clean consumer.
- After the first publish, carry the first-publish catalog obligation as a scaffold unit (W8, W10): add Veneer to scaffold's catalog with `scaffold catalog --all` in the scaffold checkout, and release scaffold, as scaffold `.agents/skills/orkestrel-publish/references/release.md` states.

**Evidence.** The release commit and the served-package reading.

## Before the acceptance commit

- Scaffold's `.agents/orchestration.md` § .orkestrel layout deletes this folder in the acceptance commit.
- Before that commit, move `tenets.md`, `ideas.md`, `gaps.md`, and § Deferred triggers of this file to a root plan of record, because they outlive the campaign.
- Retarget the guide and skill citations of those files in the same change, including the `guides/veneer.md` citation of the Nested scroll ruling.
- Delete this folder.
