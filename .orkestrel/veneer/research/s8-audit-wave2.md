# S8 audits of S12's Wave 2 engine families

Written 2026-11-17 by the `wave2-audit` research unit, read-only, from the checkout at `6297078` (main, clean). It follows `.orkestrel/veneer/designs/s12.md` § Sitting order, "The S8 audit form", and the shape and conventions of `.orkestrel/veneer/research/s8-audit-wave1.md`. Filed by the Orchestrator on 2026-11-17 (ledger, the Wave 2 audit row).

## How to read this report

- **Sources read.**
  - Bootstrap 5.3.8, the version `package.json` pins, at tag `v5.3.8` (https://github.com/twbs/bootstrap/tree/v5.3.8): `js/src/button.js`, `dropdown.js`, `tab.js`, `modal.js`, `offcanvas.js`, `carousel.js`, and `js/src/util/backdrop.js`, `scrollbar.js`, `focustrap.js`, `swipe.js` (plus `util/component-functions.js` as Wave 1 read it, for `enableDismissTrigger`).
  - The docs statements come from the 5.3.8 sources of the docs pages (`site/src/content/docs/components/{buttons,dropdowns,navs-tabs,modal,offcanvas,carousel}.mdx` at tag `v5.3.8`, fetched from raw.githubusercontent.com), published at https://getbootstrap.com/docs/5.3/components/buttons/, `/dropdowns/`, `/navs-tabs/`, `/modal/`, `/offcanvas/`, and `/carousel/`. The Backdrop, Lock, Trap, and Swipe modules are internal utilities with no docs page; their rows come from the source alone.
  - Veneer: `src/browser/bootstrap/{BootstrapButton,BootstrapDropdown,BootstrapPlacement,BootstrapTab,BootstrapModal,BootstrapOffcanvas,BootstrapCarousel,BootstrapSwipe,BootstrapBackdrop,BootstrapLock,BootstrapTrap}.ts`, the routes in `src/browser/plugins.ts`, `resolve*Options` in `src/browser/helpers.ts`, `guides/veneer.md` § Browser entry and § Engine departures, the eleven same-named test files in `tests/src/browser/bootstrap/`, and the cross-family cases in `tests/src/browser/helpers.test.ts`, `plugins.test.ts`, and `integration.test.ts`.
- **Guide line numbers.** The brief cites `guides/veneer.md:1250` and `:1664`. At `6297078` the browser-entry sentence that omits the class statics, `toggleEnabled`, and `isShown` stands at `:1265`, and the Engine departures scope sentence ("factory contracts, teardown method refusals, and `VeneerError` messages remain in the browser entry prose") at `:1680`. This report cites the present lines. Other prose cited: the method vocabulary at `:1311`, the function-input rule at `:1315`, the shared-mechanics paragraph at `:1317`, the swipe and floor sentence at `:1319`, the Placement paragraph at `:1323`, and the departures preamble at `:1675-1678`.
- **Mapping tokens.** Each row carries exactly one: `proved`, `departure`, `unproved-keep`, `unproved-marginal`, `recorded by prose`, `unrecorded`, `unsettled`.
- **Test paths.** Family files sit in `tests/src/browser/bootstrap/`; cross-family cases sit in `tests/src/browser/helpers.test.ts` (`helpers`), `plugins.test.ts` (`plugins`), and `integration.test.ts` (`integration`). A title in backticks and single quotes is verbatim from the source; a `%s`, `$name`, `$method`, or `$plugin-$motion` title is the literal `it.each` source text, and a scenario name after it is one of its parameters. A checkpoint is named in `[brackets]`. A `$name` scenario of `BootstrapPlacement.test.ts` is named by its `name` field. The title `'matches Bootstrap for %s'` exists in `BootstrapModal.test.ts`, `BootstrapOffcanvas.test.ts`, and `BootstrapTip.test.ts`; each family table cites its own file's case, and MD30 names the Tip file.
- **What "compares" means here.** A case compares a row when it reads Bootstrap's own engine (`createOracle`, `createHelperOracle`, `recordTranscript`, `compareCarousel`, `ledger.compare`, `oracle.call`, `oracle.helper`, `oracle.utility`) on the same markup and the row's reading is in the comparison. A hand-written expectation with no Bootstrap reading is a pin. A pin of behavior maps to `unproved`, with the pin named. A pin of a static table against a cited Bootstrap constant (the routes and boots in `'matches every route and boot to the cited Bootstrap creation sites'`) maps `proved` and says `source pin`. Rows that rest on a mechanism another family's oracle proves (`data-bs-config` merge; the shared dismiss route) say `shared mechanism`.
- **Statics and jQuery rows.** `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY`, `Default`, `DefaultType`, `getInstance`, `getOrCreateInstance`, and `jQueryInterface` map `unproved-marginal` under the form's marginal rule; the omission is stated in prose at `guides/veneer.md:1265`.
- **Omitted instance methods.** An omitted instance method is a factory contract (scope sentence `:1680`). A row maps `recorded by prose` where the browser entry prose (`:1265`, `:1311`) names the method or its replacement, and `unrecorded` where it does not.
- **Behavior that differs and that only prose states.** Prose is not a departures row, and the scope sentence does not exclude behavior. Such a row maps `unrecorded`, with the prose and any measuring case named, so the sitting rules between a guide row and a defect.
- **Typed event detail.** A Veneer event carries a typed `detail` beside Bootstrap's legacy own properties for every family; the shared row `event-detail` records it (`'hydrates legacy properties, bubbles, and carries cancellation'` in `helpers.test.ts`). Only Tab (TB03), Dropdown (`dropdown:detail`), and Carousel (`carousel-pause`) take a row for it here; the other families' event rows read the legacy payload and do not repeat the typed side.
- **`dispose` and `destroy`.** Every family renames Bootstrap's `dispose` to `destroy` (guide `:1304`). Method renames of the vocabulary at `:1311` (`prev` to `previous`, `to` to `select`, `cycle` to `start`, `handleUpdate` to `update`, `getWidth` to `width`, `hide` or `reset` of the scrollbar helper to `acquire` or `release`) map by behavior, and the rename is named in the row.
- **Shared dismiss route.** The `[data-bs-dismiss]` data API is one Bootstrap mechanism (`enableDismissTrigger`) and one Veneer route shape (`resolveDismiss` with `restricted`). The `aria-disabled="true"` refusal maps `departure` through `helpers:aria-disabled`, by the Wave 1 ruling on O14 and the preamble at `:1675`. Where no case compares an `A` or `AREA` dismiss trigger or a disabled dismiss trigger on the family, the row maps `unproved-keep`, as O12 and O13 did for the Toast.
- **Veneer additions** (hooks `on`, `visible`, `phase`, `destroyed`, `hold`, `active`, `index`, `cycling`, `sliding`, `swipe`, `trap`, `lock`, `backdrop`, `position`, `panel`, `placement`, `menu`, `dismiss`, `returnFocus`, `resume`, `returning`) are not Bootstrap surface and take no row. Their own cases are named in the notes under each table.

## Totals

| Table | Rows | proved | departure | unproved-keep | unproved-marginal | recorded by prose | unrecorded | unsettled |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Button | 13 | 6 | 2 | 1 | 4 | 0 | 0 | 0 |
| 2 Dropdown, with Placement | 49 | 27 | 13 | 3 | 5 | 0 | 1 | 0 |
| 3 Tab | 22 | 12 | 5 | 1 | 4 | 0 | 0 | 0 |
| 4 Modal | 42 | 25 | 6 | 4 | 5 | 0 | 0 | 2 |
| 5 Offcanvas | 33 | 17 | 6 | 5 | 5 | 0 | 0 | 0 |
| 6 Carousel, with Swipe | 38 | 23 | 3 | 3 | 7 | 0 | 2 | 0 |
| 7 Backdrop | 12 | 7 | 1 | 0 | 3 | 0 | 1 | 0 |
| 8 Lock | 13 | 7 | 3 | 1 | 1 | 0 | 1 | 0 |
| 9 Trap | 13 | 5 | 2 | 4 | 2 | 0 | 0 | 0 |
| All nine | 235 | 129 | 41 | 22 | 36 | 0 | 5 | 2 |

(Counted by script from the mapping column of each table. Every title in single quotes and backticks, 156 in all, was checked by script to exist verbatim in `tests/`; ten short backticked words (`'static'`, `'inside'`, and the like) are option values and scenario names, not titles, and were read by hand. The mapping tokens are valid and each row id is unique in its table.)

No row maps `recorded by prose`: the two omitted instance methods the audit found, `nextWhenVisible` (CR12) and `isOverflowing` (LK11), are named by no prose, so both map `unrecorded`; the renamed methods (`prev`, `to`, `cycle`, `handleUpdate`) map by behavior and cite the vocabulary at `guides/veneer.md:1311`.

**Stop condition (`keep` rows past 8).** No table passes 8. The most is Offcanvas with 5 (OC08a, OC17, OC18, OC20, OC21), then Trap with 4, Modal with 4, Dropdown with 3, Carousel with Swipe with 3, Button 1, Tab 1, Lock 1, Backdrop 0. No stop. The brief's table 6 is one table, "Carousel, with Swipe"; split, Carousel would carry CR02 alone and Swipe SW05 and SW06.

## Table 1: Button

Rows from `button.js` (`NAME`, `toggle`, `jQueryInterface`, the click data API) and the Buttons docs ("Button plugin": Toggle states, Methods; "Disabled state").

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| BT01 | `toggle()`: toggles `.active`, writes `aria-pressed` to the class toggle's result | proved | `'matches button, nested child, anchor, repeat, and method toggles: %s'` scenarios `method`, `repeat` (the `method` scenario calls `toggle` on both engines; the `repeat` scenario returns from `active` and `aria-pressed="true"` to the first state) |
| BT02 | Click route `[data-bs-toggle="button"]` on a button, a child of the toggle, and an anchor | proved | the same case, scenarios `button`, `span`, `a`; selector site: `'matches every route and boot to the cited Bootstrap creation sites'` in `plugins.test.ts` (source pin) |
| BT03 | The route prevents the default action for every host tag (`event.preventDefault()` is unconditional) | proved | `'pins a CSS-disabled %s toggle against Bootstrap'` reads `event.defaultPrevented` on both engines for `a` and `button`; the `a` scenario above reads the same |
| BT04 | `event.target.closest(SELECTOR)`: only the innermost of nested toggles toggles | proved | `'toggles only the innermost of nested toggles like Bootstrap'` |
| BT05 | Docs "Toggle states": a pre-toggled button carries `.active` and `aria-pressed="true"` in markup; the engine adds no write at construction | proved | `'matches button, nested child, anchor, repeat, and method toggles: %s'` scenario `repeat` (the second toggle starts from the written state); the transcripts record every class and attribute write, so a construction write would redden them |
| BT06 | Docs: a `.disabled` toggle (button or anchor) still toggles; the CSS gives no refusal | proved | `'toggles a CSS-disabled %s through the data API'` and `'pins a CSS-disabled %s toggle against Bootstrap'` (`a`, `button`; both engines read `active` and `aria-pressed` equal) |
| BT07 | Docs: the native `disabled` button and the `aria-disabled="true"` link shown under "Toggle states" and "Disabled state" | unproved-keep | No case drives a button with the `disabled` attribute or a link that carries `aria-disabled="true"`. The route is unrestricted, so the `aria-disabled` reading adds nothing in either engine: the structure is pinned by `'pins unrestricted disabled triggers, restricted=%s'` in `helpers.test.ts` (no Bootstrap reading). Ordinary markup shown in the docs. |
| BT08 | Button emits no event | departure | `button-toggle` (16 rows: the `toggle.vn.button` event with `cancelable`, `clickEvent`, `defaultPrevented`, `direction`, and the rest); consumed by `'matches button, nested child, anchor, repeat, and method toggles: %s'`; the prose is `guides/veneer.md:1313` |
| BT09 | `dispose()`: later `toggle()` | departure | `button-destroyed`; `'compares a toggle after teardown against Bootstrap disposal'` (Bootstrap's `toggle` throws on the nulled element; the engine returns) |
| BT10 | Selector-string constructor, `getInstance`, `getOrCreateInstance` | unproved-marginal | Static surface; the factory analog returns the live component: `'binds typed hooks after writes and tears them down'` (pins `createBootstrapButton(host)` identity, no Bootstrap reading) |
| BT11 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omitted by prose (`guides/veneer.md:1265`) |
| BT12 | `Default`, `DefaultType` (Button has none; both are empty) | unproved-marginal | Static surface |
| BT13 | `jQueryInterface('toggle')` | unproved-marginal | jQuery surface |

Notes. Veneer-only Button cases: `'binds typed hooks after writes and tears them down'`, `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'reddens a planted class write'` (harness check), `'consumes every selected departure'`. `active` is a Veneer addition.

---

## Table 2: Dropdown, with Placement where Dropdown uses it

Rows from `dropdown.js` (`Default`, `DefaultType`, events, methods, `clearMenus`, `dataApiKeydownHandler`, `_getPlacement`, `_getPopperConfig`, the data API), the Dropdowns docs (Accessibility, Dropdown options, Auto close behavior, Usage: Options, Methods, Events), and the Placement uses of the dropdown menu (Popper modifiers `preventOverflow`, `offset`, `flip`, `applyStyles`, `hide`).

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| DD01 | Option `autoClose` `true`, `'inside'`, `'outside'`, `false` (`data-bs-auto-close`) | proved | `'matches static interactions: %s'` scenarios `true`, `false`, `inside`, `outside` |
| DD02 | Docs `autoClose` note: the dropdown can always be closed with Esc, `false` included | unproved-keep | No case presses Escape with `data-bs-auto-close="false"`: the `false` scenario of `'matches static interactions: %s'` clicks only. The route code never reads `dismiss` for Escape, so the equality is by construction, not read. Documented behavior. |
| DD03 | Option `boundary` (`clippingParents`, a selector, an element) | proved | `'$name'` in `BootstrapPlacement.test.ts` scenarios `dropdown-boundary`, `config-overflow-boundary`; `'matches factory placement geometry for %s'` scenarios `viewport`, `#placement-boundary`; `'matches placement inputs through the data API: %s'` scenario `boundary` |
| DD04 | Option `display` `'dynamic'` and `'static'` (`data-bs-display`) | proved | static: `'matches static interactions: %s'` (every scenario sets `data-bs-display="static"` except `navbar`); dynamic: `'matches dynamic writes for $parent/$alignment at $width'` |
| DD05 | Option `offset` as an array or comma string (default `[0, 2]`) | proved | `'$name'` scenarios `dropdown-offset-10-20`, `offset-nan`, and the default through every `dropdown-*` scenario; `'matches placement inputs through the data API: %s'` scenario `offset` |
| DD06 | Option `offset` and `popperConfig` as functions | departure | `input-functions` (the row's Reason names `offset` and `popperConfig`; its path names the tip; consumed by `'refuses input functions while preserving typed functions and grouped leaves'`, which reads a tip). Dropdown's own function offset is pinned by hand in `'projects defaults and explicit leaves independently'` (`resolveOffset(() => [1, 9], 2)` yields the default). Prose: `guides/veneer.md:1315`. The sitting may widen the row's Path or Reason to name the dropdown, as it did for `helpers:aria-disabled`. |
| DD07 | Option `popperConfig` as a serializable object (`data-bs-popper-config`: `placement`, modifier `flip`, `offset`, `preventOverflow`) | proved | `'$name'` scenarios `config-placement`, `config-disabled-flip`, `config-offset`, `config-overflow-boundary`; `'matches placement inputs through the data API: %s'` scenario `boundary` |
| DD08 | `popperConfig` callbacks (`onFirstUpdate`, modifier `fn`, `effect`) | departure | `popper-callbacks`; `'copies serializable Popper leaves and refuses callbacks, cycles, and accessors'` |
| DD09 | A `popperConfig` modifier list under `display: static` | departure | `dropdown:static-config`; `'records the dropdown refusal %s in both directions'` scenario `static-config` |
| DD10 | Option `reference` `'toggle'`, `'parent'`, an element | proved | `'$name'` scenarios `dropdown-reference-parent`, `dropdown-reference-element`; `'matches placement inputs through the data API: %s'` scenario `parent`; `'matches factory placement geometry for %s'` scenario `element` |
| DD11 | Option `reference` as an object with `getBoundingClientRect` (virtual element) | departure | `dropdown:virtual-reference`; same refusal case, scenario `virtual-reference` |
| DD12 | `show()`: disabled guard, show veto, focus the toggle, `aria-expanded`, `show` classes, `shown` | proved | `'matches direct guards for $method with $disabled disability'` (`attribute`, `class`); `'matches static interactions: %s'` scenarios `show veto`, `true`; `'matches static data API show and hide and rejects a planted attribute'` |
| DD13 | `hide()`, `toggle()` guards | proved | `'matches direct guards for $method with $disabled disability'` methods `hide`, `toggle`, `closed` |
| DD14 | `update()`: re-detects the navbar, recomputes placement | proved | `'matches factory placement geometry for %s'` scenario `update`; `'refreshes construction-time navbar detection only on update'` |
| DD15 | `dispose()` on a settled dropdown | proved | `'matches static interactions: %s'` scenario `destroy` (the `dispose` call on both engines) |
| DD16 | `dispose()` from the toggle's own `focus` listener during `show()`: the residue (the plan's oracle row) | departure | `dropdown:focus-destroy`; read by `'measures destruction from focus against the Bootstrap oracle'` (Bootstrap throws a `TypeError` from the nulled element, no event, no write; the engine returns, no event, no write) |
| DD17 | Events `show.bs.dropdown`, `shown`, `hide`, `hidden`; `show` and `hide` cancelable; `relatedTarget`; `clickEvent` on `hide` and `hidden` for a click | proved | `'matches static interactions: %s'` scenarios `show veto`, `hide veto`, `true`, `outside` (the transcripts record each event with `cancelable`, `defaultPrevented`, and the legacy payload); `'matches Bootstrap outside clearing for a factory-owned dropdown'`; the hand pin `'dismisses an outside click and carries its clickEvent'` adds the typed side |
| DD18 | Typed `detail.related` beside `relatedTarget` | departure | `dropdown:detail`; `'proves placement and typed detail departures in both directions'` |
| DD19 | Click route `[data-bs-toggle="dropdown"]:not(.disabled):not(:disabled)`; the route always prevents the default action | proved | `'matches static interactions: %s'` scenarios `disabled`, `true`; `'matches direct guards for $method with $disabled disability'`; selector site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| DD20 | `clearMenus` on a document click: outside, inside, form controls (`input`, `select`, `option`, `textarea`, `form`) stay open | proved | `'matches static interactions: %s'` scenarios `outside`, `inside`, `form`, `select`, `option`, `textarea`; `'matches Bootstrap outside clearing for a factory-owned dropdown'`; `'matches outside clearing of an open disabled %s'` (`anchor`, `fieldset`) |
| DD21 | `clearMenus` on a `Tab` key release outside, and Tab inside the menu stays open | proved | `'matches static interactions: %s'` scenario `Tab` |
| DD22 | `clearMenus` ignores a secondary-button click and any key release other than Tab | unproved-keep | Pinned, not compared: `'closes on an outside Tab keyup but ignores a secondary click and closed state'` calls `dismiss` with `button: 2` and an `Enter` release by hand. No Bootstrap reading. Reachable by ordinary input (a right click). |
| DD23 | Keyboard: `ArrowUp` and `ArrowDown` open and move focus, `Escape` closes and refocuses the toggle, inputs keep their arrows, propagation stops | proved | `'matches static interactions: %s'` scenarios `keys`, `hidden keys` (the case also records `keydown` propagation on `parent` and `outer` in both realms); `'resolves the enabled menu toggle for Escape with a preceding disabled toggle: %s'`; `'matches nested Escape inside a %s'` (`modal`, `offcanvas`) |
| DD24 | Arrow keys skip hidden and invisible items | proved | `'matches static interactions: %s'` scenario `hidden keys` (`d-none`, `display: none`, `visibility: hidden`) |
| DD25 | Arrow keys skip `.disabled` and `:disabled` items (`SELECTOR_VISIBLE_ITEMS`) | unproved-keep | No case puts a disabled item in a keyed menu. The docs example "Disabled" shows `.dropdown-item.disabled`. The engine reads the same selector (`focusDropdownItem`), by construction. |
| DD26 | Menu resolution: next sibling, previous sibling, then the parent's first menu; a menu that is its own host | proved | `'resolves and opens the proper menu with %s markup'` (`shared`, `previous`); `'opens a menu used as its own host'` |
| DD27 | A toggle with no menu | departure | `dropdown:no-menu` (Bootstrap `TypeError`, engine `DROPDOWN_MENU`); `'records the dropdown refusal %s in both directions'` scenario `no-menu` |
| DD28 | Navbar detection: `data-bs-popper="static"`, static positioning | proved | `'matches static interactions: %s'` scenario `navbar`; `'refreshes construction-time navbar detection only on update'` |
| DD29 | Touch: empty `mouseover` listeners on the body's children, skipped in `.navbar-nav` | proved | `'opens under touch emulation in a fresh frame, as Bootstrap does'`; `'skips touch workaround listeners inside navbar-nav'` |
| DD30 | Touch listeners per lifetime (overlap retains both) | departure | `touch-ownership` (2 rows); `'retains each touch workaround owner through overlap and first release'` in `integration.test.ts` |
| DD31 | Placement from the parent class (`dropup`, `dropend`, `dropstart`, `dropup-center`, `dropdown-center`) and `--bs-position: end`, at both breakpoints | proved | `'matches dynamic writes for $parent/$alignment at $width'` (six parents, three alignments, widths 800 and 1100); `'$name'` scenarios `dropdown-*-<width>-ltr` and `-rtl` |
| DD32 | RTL: Bootstrap fixes the horizontal sides at module evaluation | departure | `floating-direction:dropdown`; `'records direction changes after module evaluation for dropdown placement'` |
| DD33 | `data-popper-placement` written after `shown`, resolved side read back | proved | `'defers the placement attribute until after shown'`; `'matches dynamic writes for $parent/$alignment at $width'` (the `data-popper-placement` writes in both realms) |
| DD34 | Placement: `flip` near the viewport edge | proved | `'matches placement inputs through the data API: %s'` scenario `flip`; `'$name'` scenarios `dropdown-edge-top`, `-bottom`, `-right`, `-left`, `config-disabled-flip` |
| DD35 | Placement: ancestor `transform: scale` | proved | `'$name'` scenario `scaled` |
| DD36 | Placement follows scroll, resize, and transform motion | proved | `'$plugin-$motion'` scenarios `Dropdown-scroll`, `Dropdown-resize`, `Dropdown-transform` |
| DD37 | Placement: the position strategy and style writes (Popper `position`, `transform`, `inset` against the anchor pair and `position-area`) | departure | `dropdown:placement` (4 rows), inheriting `anchor-placement`; `'proves placement and typed detail departures in both directions'` |
| DD38 | Placement: teardown restores the menu's declarations | departure | `dropdown:restore` (3 rows), inheriting `placement-restore` |
| DD39 | Placement: Popper's `hide` modifier attributes (`data-popper-reference-hidden`, `data-popper-escaped`) | departure | `popper-visibility-attributes`; `'proves Popper visibility metadata is absent from the Bootstrap sheet and engine'` (its fixture is a Dropdown) |
| DD40 | Placement: the menu escapes a plain scroller's clip because it is `position: fixed`, where Bootstrap's menu is clipped; both clip under a transformed ancestor | unrecorded | Measured, not recorded: `'measures the fixed dropdown menu escaping a plain scroller clip that clips the Bootstrap menu, with both clipped under a transformed ancestor'` reads both engines and differs by design. The difference is stated in prose only (`guides/veneer.md:1323`); no departures row names it. To the sitting: a guide row. |
| DD41 | Placement: an author element anchored to the stylesheet's anchor name | departure | `anchor-stylesheet` (2 rows); `'measures stylesheet anchor masking through placement release: %s'` |
| DD42 | Docs Usage: the plugin toggles `.show` on the parent `.dropdown-menu` and the toggle, and `data-bs-toggle="dropdown"` is what closing relies on | proved | The transcripts of `'matches static interactions: %s'` record the `show` class writes on the menu and the toggle; `clearMenus` selects open toggles by that attribute (scenarios `outside`, `true`) |
| DD43 | Docs Accessibility: no `role="menu"`; `aria-expanded` kept in step; keyboard support only as above | proved | The transcripts of DD12 to DD23 record every attribute write and the settled focus; an added role would redden them |
| DD44 | Option input: `data-bs-config` JSON then `data-bs-*`; typed options over markup | proved | Shared mechanism, Modal oracle: `'matches the Bootstrap modal merge over identical markup'` in `helpers.test.ts`. The Dropdown attributes are read by DD01, DD04, DD05, DD10; the typed precedence is pinned by hand in `'projects typed options over markup after data API creation and keeps the configured lifetime'`. |
| DD45 | `getInstance`, `getOrCreateInstance`, selector-string constructor | unproved-marginal | Static surface; the factory analog is pinned by `'binds typed hooks, releases the registry, and refuses work after destruction'` (no Bootstrap reading) |
| DD46 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY`, `clearMenus`, `dataApiKeydownHandler` as statics | unproved-marginal | Static surface; omitted by prose (`guides/veneer.md:1265`); the behavior is read by DD19 to DD23 |
| DD47 | `Default` (`autoClose: true`, `boundary: 'clippingParents'`, `display: 'dynamic'`, `offset: [0, 2]`, `popperConfig: null`, `reference: 'toggle'`) | unproved-marginal | Static surface; each default is read through its option row |
| DD48 | `DefaultType`: a mistyped leaf, or a `reference` object with no `getBoundingClientRect`, throws in Bootstrap | unproved-marginal | Malformed input; resolves to the default (prose `:1315`) |
| DD49 | `jQueryInterface` | unproved-marginal | jQuery surface |

Notes. Veneer-only Dropdown cases: `'exposes the dropdown placement across replacement and cleanup'`, `'retains the tooltip anchor when a shared dropdown toggle closes'`, `'returns item-click focus only when opted in'` and `'records opted-in item-click focus departure'` (`dropdown:return-focus`), `'clears a retained menu and routes the collapse click; removed: %s'`, `'clears a scope rooted at the toggle on an outside click'`, `'clears a factory-owned dropdown once with document and subtree scopes'`, `'clears a scoped dropdown on a document click outside its boot root'`, `'reports DROPDOWN_MENU through the browser error contract'`, `'projects typed options over markup after data API creation and keeps the configured lifetime'`, `'keeps inside clicks when inside dismissal is disabled'`, `'binds typed hooks, releases the registry, and refuses work after destruction'`, `'matches grouped collapse navigation and growth inside a scrollable modal body'` (cross-family, reads Bootstrap), `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`. `dismiss`, `menu`, `visible`, `placement`, and `returnFocus` are Veneer additions.

---

## Table 3: Tab

Rows from `tab.js` (`NAME`, events, `show`, the keyboard handler, the initial attribute pass, the dropdown coupling, the click and load data API) and the Navs and tabs docs ("JavaScript behavior": Accessibility, Using data attributes, Via JavaScript, Fade effect, Methods, Events).

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| TB01 | `show()`: activates the toggle and its pane, deactivates the active sibling, ignores an active toggle | proved | `'matches click construction with absent roles and no active sibling'`; `'matches the %s veto on its dispatch host'`; `'matches fade panes independently of synchronous trigger events'`; `'keeps unrelated tab selection in %s'` (`two navs`, `nested`) |
| TB02 | Events `hide.bs.tab` (on the active tab), `show.bs.tab`, `hidden.bs.tab`, `shown.bs.tab`; `show` and `hide` cancelable; `relatedTarget` | proved | `'matches the %s veto on its dispatch host'` (`show`, `hide`); `'matches active-toggle boot initialization without selection events'`; `'matches fade panes independently of synchronous trigger events'` |
| TB03 | Typed `detail.related` beside `relatedTarget` | departure | The shared row `event-detail` ("One CustomEvent carries typed detail beside Bootstrap's legacy own properties"; consumed by `'hydrates legacy properties, bubbles, and carries cancellation'` in `helpers.test.ts`). No `tab:detail` family row exists, as `dropdown:detail` does for Dropdown; the Tab pin is `'binds typed hooks, retains nullable legacy payloads, and releases a destroyed lifetime'` (no Bootstrap reading). |
| TB04 | Initial attribute pass: `role="tablist"` on the parent, `role="presentation"` on the outer item, `role="tab"`, `aria-selected`, `tabindex="-1"` on inactive tabs, `role="tabpanel"` and `aria-labelledby` on the pane | proved | `'matches click construction with absent roles and no active sibling'`; `'leaves the pane unlabelled when the booted toggle has no ID'` |
| TB05 | Click route `[data-bs-toggle="tab"]`, `"pill"`, `"list"`; `A` and `AREA` take `preventDefault`; a disabled trigger is refused after it | proved | `'matches disabled anchors and AREA default prevention for %s'` (`tab`, `pill`, `list`); selector site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| TB06 | An `aria-disabled="true"` trigger | departure | The Engine departures preamble (`guides/veneer.md:1675`) states the rule for every restricted route, and the route is restricted (`plugins.ts`, the tab route; pinned by `'pins the restricted route list and prevents disabled dismisses before refusing them'`). The row `helpers:aria-disabled` is keyed to the dismiss routes and names the alert and the toast; no Tab case consumes it. To the sitting: widen that row's Scenario text to name the tab route, as `toasts` did for the toast. |
| TB07 | Keyboard: `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown` wrap, `Home` and `End` jump, disabled tabs skipped; focus moves with `preventScroll`; roving `tabindex` | proved | `'matches disabled neighbours and wrapped arrow Home and End keys'`; `'skips the disabled boundary toggle for %s'` (`Home`, `End`) |
| TB08 | Handled keys call `stopPropagation` and `preventDefault`; unrelated keys are left alone | unproved-keep | Pinned, not compared: `'prevents handled keys, stops their propagation, and leaves unrelated keys alone'` asserts by hand. No Bootstrap reading of the propagation (the Dropdown `keys` scenario records it; the Tab cases do not). |
| TB09 | Deactivation blurs the outgoing toggle and focuses no replacement | proved | `'blurs the outgoing toggle without focusing its replacement'` |
| TB10 | Fade: a `.fade` pane adds `show` after its transition; a non-`tab` element completes `show` classes | proved | `'matches fade panes independently of synchronous trigger events'` |
| TB11 | Dropdown coupling: `active` on the dropdown toggle, `show` on its menu, `aria-expanded` on the outer item | proved | `'matches dropdown tab coupling in both directions'` |
| TB12 | Load data API: active toggles get instances at window load, no selection events | proved | `'matches active-toggle boot initialization without selection events'`; boot site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| TB13 | A toggle with no tablist parent | departure | `tab:orphan` (`$::errors` 1 against 0); `'refuses activation for the %s toggle'` scenario `orphan` |
| TB14 | A toggle whose pane selector is invalid | departure | `tab:selector`; the same case, scenario `selector` |
| TB15 | `dispose()` before a fading pane completes; the toggle's restored state | departure | `tab-destroy` (20 rows) and `tab-destroyed` (6 rows); `'compares destruction before a fading pane completes with a bounded no-write window'` |
| TB16 | `dispose()` residue (the plan's oracle row): the dropdown coupling a destroyed tab leaves, `className` and `aria-expanded` of `.dropdown`, `.dropdown-toggle`, `.dropdown-menu` | proved | `'leaves counted tab dropdown coupling equal to Bootstrap after destroy'`: direct equality against the Bootstrap oracle after `show` then `dispose`. It is not a transcript checkpoint; the plan row said to compare as one. |
| TB17 | Docs Methods: `show()` through `getInstance(el).show()` after construction | proved | `'blurs the outgoing toggle without focusing its replacement'` and `'matches the %s veto on its dispatch host'` call `show` on both engines |
| TB18 | Docs Accessibility: panels carry `tabindex="0"` by authorship; the engine adds none; the Callout on dropdown tabs | proved | The transcripts of TB01 to TB12 record attribute writes and would redden on one |
| TB19 | Option input and constructor: no options; selector-string constructor; `getInstance`, `getOrCreateInstance` | unproved-marginal | Static surface; the factory analog is `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'` (no Bootstrap reading) |
| TB20 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omitted by prose |
| TB21 | `Default`, `DefaultType` (Tab has none) | unproved-marginal | Static surface |
| TB22 | `jQueryInterface` | unproved-marginal | jQuery surface |

Notes. Veneer-only Tab cases: `'exposes the tab hold used by parent cleanup'`, `'keeps counted sibling roles and selection until the last destroy, reverse %s'`, `'shares a counted panel show token with collapse, collapse first %s'`, `'shows a surviving tab after a close button removes its item and pane'` (reads Bootstrap for the shown tab), `'binds typed hooks, retains nullable legacy payloads, and releases a destroyed lifetime'`, `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`. `active`, `panel`, `hold` are Veneer additions.

---

## Table 4: Modal

Rows from `modal.js` (`Default`, `DefaultType`, events, `toggle`, `show`, `hide`, `handleUpdate`, `dispose`, `_triggerBackdropTransition`, `_adjustDialog`, the toggle data API, `enableDismissTrigger`) and the Modal docs (How it works, Static backdrop, Tooltips and popovers, Dynamic heights, Accessibility, Usage: Options, Methods, Events).

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| MD01 | Option `backdrop` `true`, `false`, `'static'` | proved | `'matches Bootstrap for %s'` scenario `static backdrop`; `'matches Bootstrap audit: %s'` scenarios `no backdrop click`, `static Escape`, `repeated static dismissal` |
| MD02 | Option `focus` (`false` skips the trap's activation) | proved | `'matches Bootstrap for %s'` scenario `focus disabled` |
| MD03 | Option `keyboard` (`false` refuses Escape and fires `hidePrevented`) | proved | `'matches Bootstrap for %s'` scenario `Escape refused`; `'matches Bootstrap audit: %s'` scenario `static Escape` |
| MD04 | `show(relatedTarget)`: the show veto, the guard while shown or transitioning, `relatedTarget` | proved | `'matches Bootstrap for %s'` scenarios `methods`, `show veto`; `'matches same-task show/hide and toggle/toggle; fade: %s'`; `'matches Bootstrap show and hide writes, events, and focus'` |
| MD05 | `hide()`: the hide veto, the guard while hidden or transitioning | proved | `'matches Bootstrap for %s'` scenario `hide veto`; `'matches Bootstrap audit: %s'` scenarios `hidden hide`, `veto then show` |
| MD06 | `toggle(relatedTarget)` | proved | `'matches same-task show/hide and toggle/toggle; fade: %s'` (the toggle/toggle half); the click route reaches it through `'matches Bootstrap audit: %s'` scenarios `open toggle fade`, `open toggle plain` |
| MD07 | `handleUpdate()` (Veneer: `update()`, renamed in the vocabulary of `guides/veneer.md:1311`): overflow compensation of the dialog | proved | `'matches Bootstrap for %s'` scenario `overflow`; `'matches Bootstrap audit: %s'` scenarios `RTL overflow`, `resize adjustment`, `compensation short`, `compensation tall` |
| MD08 | `dispose()` during an opening modal | departure | `modal:destroy opening:2:call` (15 rows); `'matches Bootstrap for %s'` scenario `destroy opening` |
| MD09 | `dispose()` of a settled modal, hidden or shown (Bootstrap removes its listeners, backdrop, and trap and leaves the host as it is; the engine also sets `display: none`, `aria-hidden`, and removes `show`, `role`, and the compensation) | unproved-keep | Only the opening phase is compared (MD08). The `dispose` step appears in the `destroy opening` scenario alone; the `dispose` branch of the harness's `call` in `'matches Bootstrap show and hide writes, events, and focus'` is never stepped. The row `modal:destroy opening:2:call` reads "Teardown aborts completion and releases owned state" for that scenario only. Public method; the sitting may also rule the settled difference `unrecorded`. |
| MD10 | Events `show.bs.modal`, `shown`, `hide`, `hidden`, `hidePrevented`; `show` and `hide` cancelable; `relatedTarget` | proved | `'matches Bootstrap for %s'` scenarios `show veto`, `hide veto`, `static backdrop`, `Escape refused`; `'matches Bootstrap audit: %s'` scenario `prevented bounce` |
| MD11 | Static-backdrop bounce: `modal-static`, `overflow-y: hidden` when the modal fits, focus the host, repeated requests ignored | proved | `'matches Bootstrap audit: %s'` scenarios `static Escape`, `repeated static dismissal`, `prevented bounce` |
| MD12 | Backdrop dismissal: `mousedown` and `click` both on the modal host; a drag from the dialog out dismisses nothing | proved | `'matches Bootstrap for %s'` scenario `drag out`; `'matches Bootstrap audit: %s'` scenario `no backdrop click` |
| MD13 | Escape key on the host | proved | `'matches Bootstrap for %s'` scenario `Escape refused`; `'matches Bootstrap audit: %s'` scenario `static Escape` |
| MD14 | Show writes: `display: block`, `aria-modal`, `role="dialog"`, `scrollTop` resets of host and body, a reflow, then `show` | proved | `'matches Bootstrap show and hide writes, events, and focus'`; `'matches Bootstrap audit: %s'` scenarios `host scroll reset`, `body scroll reset` |
| MD15 | A never-connected host is appended to the body before `shown` | proved | `'appends a never-connected host before shown in both realms'` |
| MD16 | Hide writes: `aria-hidden`, `aria-modal` and `role` removed, `modal-open` removed after the backdrop, adjustments reset | proved | `'matches Bootstrap show and hide writes, events, and focus'`; `'matches Bootstrap for %s'` scenarios `methods`, `transition none` |
| MD17 | An authored `role` survives opening and closing; an eligible `autofocus` descendant takes the initial focus (docs: "`autofocus` has no effect in Bootstrap modals") | departure | `modal:authored-focus` (3 rows: `$::roles`, `$::focus`, `$::returned`); `'records opted-in focus and authored dialog departures'`; `'preserves an authored alertdialog and selects eligible autofocus'` is the Veneer-side case |
| MD18 | Returning focus to the opener only when opted in | departure | `modal:authored-focus` row `$::returned`; the same case; `'returns focus conditionally with ordered fallbacks'` (Veneer-only) |
| MD19 | Overlapping modals: opening a second modal hides the open one first; one shared scrollbar lock | departure | `modal:overlap:2:click` (64 rows: the shared lock skips repeated overflow and padding saves, shifting write indices); `'matches Bootstrap for %s'` scenario `overlap` |
| MD20 | A show requested during the backdrop's fade-out | departure | `modal:backdrop-reentry`; `'records refusal to show during backdrop fade-out'` |
| MD21 | Saved body `overflow`, fixed and sticky content | proved | `'matches Bootstrap for %s'` scenarios `saved overflow`, `fixed and sticky`, `transition none` |
| MD22 | Focus trap: `shown` activates it, `hide` releases it; Tab wrapping | proved | `'matches Bootstrap for %s'` scenario `trap`; `'matches Bootstrap audit: %s'` scenario `trap release` (the Trap table carries the mechanism) |
| MD23 | Toggle data API: `data-bs-target` or `href`; an `A` toggle takes `preventDefault`; the route has no disabled guard | proved | `'serves a disabled modal toggle as Bootstrap does'` (a `.disabled` anchor still opens, and the click is prevented, in both); `'matches Bootstrap direct SVG %s opener events'` (`modal`, `offcanvas`) in `plugins.test.ts`; `'matches Bootstrap modal selector failure before click prevention'` in `plugins.test.ts`; selector site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| MD23a | Toggle data API: an `AREA` toggle takes `preventDefault` | unproved-keep | No Modal case clicks an `area` opener; the anchor half is read in MD23. Public data-API branch (`['A', 'AREA'].includes(this.tagName)`). |
| MD24 | Toggle data API: the opener regains focus after `hidden` when visible; a vetoed show registers no restorer | proved | `'matches Bootstrap show and hide writes, events, and focus'` (settled focus); `'matches Bootstrap audit: %s'` scenario `veto disarms restoration` |
| MD25 | Docs Toggle between modals (the first modal hides when a toggle in it targets another) | proved | `'matches Bootstrap audit: %s'` scenarios `open toggle fade`, `open toggle plain`; `'matches Bootstrap for %s'` scenario `overlap` |
| MD26 | Dismiss route `[data-bs-dismiss="modal"]`: the nearest `.modal` or the `data-bs-target` host; a `.btn-close` click closes it | proved | `'matches Bootstrap show and hide writes, events, and focus'` (clicks `.btn-close` on both engines); selector site as in MD23 |
| MD27 | Dismiss route: `A` and `AREA` triggers take `preventDefault` | unproved-keep | No Modal case clicks an `a` or `area` dismiss trigger. Shared mechanism with the Alert, whose cases `'matches the click prevention of a %s dismiss trigger'` read Bootstrap's alert only, as for the Toast's O12. |
| MD28 | Dismiss route: a disabled trigger (`.disabled`, `disabled`) is refused after `preventDefault` | unproved-keep | Pinned, not compared: `'pins the restricted route list and prevents disabled dismisses before refusing them'` in `plugins.test.ts` covers the modal route by hand. The Alert's `'matches the refusal of %s as a dismiss trigger'` reads the alert only (as O13). |
| MD29 | Dismiss route: an `aria-disabled="true"` trigger | departure | `helpers:aria-disabled` through the shared `resolveDismiss`, as Wave 1 ruled for the Toast (O14); the route is `restricted` |
| MD30 | Docs "Tooltips and popovers": tips inside a closing modal are dismissed | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenario `modal` in `BootstrapTip.test.ts` (Wave 1 row T43) |
| MD31 | Docs reduced-motion callout: `transition: none` | proved | `'matches Bootstrap for %s'` scenario `transition none`; the overlay transcript cases use a `transition: none` rule on both realms (`guides/veneer.md:1331`) |
| MD32 | Docs Accessibility: `role="dialog"` is written by the engine, `aria-labelledby` is authored | proved | `'matches Bootstrap show and hide writes, events, and focus'` (the `role` and `aria-modal` writes); an engine-written `aria-labelledby` would redden the transcripts |
| MD33 | Docs Dynamic heights: call `handleUpdate` when the height changes | proved | MD07 |
| MD34 | Option input: `data-bs-config`, `data-bs-*`, typed options over markup | proved | Shared mechanism, and the family's own reading: `'matches the Bootstrap modal merge over identical markup'` in `helpers.test.ts` (Bootstrap's `_getConfig` against `resolveModalOptions`) |
| MD35 | Stage B decision D-11: ship the dialog reset in `reset` after reading a Bootstrap-path `dialog.modal` with and without it | unsettled | The row is a CSS decision, not plugin or docs surface. Its source is the stage B verdict (scaffold history, `d534b8544^:.orkestrel/veneer/browser-stage-b-verdict.md`, lines 928, 972, 1059): "Ship the dialog reset in `reset` after B3 reads a Bootstrap-path `dialog.modal` with and without the fence". The Veneer tree ships no `dialog.modal` reset (`src/styles` holds no `dialog` rule) and no case reads the path (`tests/src` has no `dialog.modal` markup; `tenets.md` forbids a native `dialog`). Nothing exists to map; the sitting writes the reading. |
| MD36 | Stage B identity I-1: bare-dialog motion is Bootstrap's opacity fade only (verdict line 1065) | unsettled | "Held by the tree" cannot be read as a case: `src/styles` holds no modal motion rule (a `modal` search of `*.scss` finds none), and no test reads a `dialog` host's motion. The motion is Bootstrap's own sheet by absence. Whether absence counts as held is the sitting's ruling. |
| MD37 | `getInstance`, `getOrCreateInstance`, selector-string constructor | unproved-marginal | Static surface; factory analog `'exposes parent-owned modal collaborators with backdrop=%s'` (Veneer-only) |
| MD38 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omitted by prose |
| MD39 | `Default` (`backdrop: true`, `focus: true`, `keyboard: true`) | unproved-marginal | Static surface; each default is read through its option row |
| MD40 | `DefaultType` (a mistyped leaf throws) | unproved-marginal | Malformed input; resolves to the default (prose `:1315`) |
| MD41 | `jQueryInterface(config, relatedTarget)` | unproved-marginal | jQuery surface |

Notes. Veneer-only Modal cases: `'exposes parent-owned modal collaborators with backdrop=%s'`, `'O2 writes nothing after destruction from hidePrevented'`, `'releases focus wrapping when autofocus destroys the modal: %s'`, `'consumes stale focus restoration without focusing the destroyed opener'`, `'aborts an opening modal and releases its lock and registry within a bounded no-shown-event window'`, `'releases the body lock when a hiding modal is destroyed beside a frozen specimen, and keeps it for another shown modal'`, `'routes a class-selector target to only the first host'`, `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`. `backdrop`, `trap`, `lock`, `visible`, `phase`, `returning`, and `returnFocus` are Veneer additions.

---

## Table 5: Offcanvas

Rows from `offcanvas.js` (`Default`, `DefaultType`, events, `toggle`, `show`, `hide`, `dispose`, the toggle and load and resize data API, `enableDismissTrigger`) and the Offcanvas docs (How it works, Body scrolling, Static backdrop, Responsive, Accessibility, Usage: Options, Methods, Events).

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| OC01 | Option `backdrop` `true`, `false`, `'static'` | proved | `'matches Bootstrap for %s'` scenarios `scroll with backdrop`, `scroll without backdrop`, `lock without backdrop`, `static backdrop`, `backdrop` |
| OC02 | Option `keyboard` (`false` refuses Escape and fires `hidePrevented`) | proved | `'matches Bootstrap for %s'` scenarios `Escape refused`, `Escape`, `static Escape` |
| OC03 | Option `scroll` (no lock when `true`; the trap runs unless `scroll` is set with no backdrop) | proved | `'matches Bootstrap for %s'` scenarios `scroll with backdrop`, `scroll without backdrop`, `lock without backdrop` |
| OC04 | `show(relatedTarget)`: the show veto, the guard while shown, the `showing` then `show` classes | proved | `'matches Bootstrap for %s'` scenarios `methods`, `show veto`, `data API`; `'matches Bootstrap when %s reopens before hidden'` (`data API`, `show`) |
| OC05 | `show()` completion after an early `hide()` (the plan's oracle row): the queued completion still adds `show`, removes `showing`, and fires `shown` | proved | `'matches Bootstrap for %s'` scenario `overlap`: the step method `overlap` calls `show` then `hide` in one task on both engines and waits for `hidden.bs.offcanvas`, so the event order and the class writes are compared. The plan row said "to add"; the scenario is present in the case's list. Confirm it is the intended reading. |
| OC06 | `hide()`: the hide veto; a never-shown panel does nothing; blur | proved | `'matches Bootstrap for %s'` scenarios `hide veto`, `never shown`, `methods` |
| OC07 | `toggle(relatedTarget)` | proved | Reached through the click route (`plugins.ts` offcanvas route): `'matches Bootstrap for %s'` scenarios `data API`, `checkbox trigger`; `'matches Bootstrap when %s reopens before hidden'` scenario `data API`. No case calls the `toggle` method on a live instance against Bootstrap's. |
| OC08 | `dispose()` during a closing panel | departure | `offcanvas:destroy closing:3:call` (14 rows); `'matches Bootstrap for %s'` scenario `destroy closing` |
| OC08a | `dispose()` of a settled panel, hidden or shown (Bootstrap disposes the backdrop and the trap and leaves the host's classes; the engine removes `show`, `showing`, `hiding`, `aria-modal`, and restores the role) | unproved-keep | Only `destroy closing` is compared (OC08). No other scenario steps `dispose`. Public method; the sitting may also rule the settled difference `unrecorded`, as for MD09. |
| OC09 | Events `show.bs.offcanvas`, `shown`, `hide`, `hidden`, `hidePrevented`; `show` and `hide` cancelable | proved | `'matches Bootstrap for %s'` scenarios `show veto`, `hide veto`, `static backdrop`, `Escape refused`, `Escape`, `backdrop` |
| OC10 | `showing` and `hiding` classes, `aria-modal`, `role="dialog"` writes | proved | `'matches Bootstrap for %s'` scenarios `methods`, `data API` (the transcripts record every class and attribute write) |
| OC11 | An authored `role` survives opening and closing; an eligible `autofocus` descendant takes the initial focus; focus returns only when opted in | departure | `offcanvas:authored-focus` (3 rows); `'records opted-in focus and authored dialog departures'` |
| OC12 | A panel open at load (`.offcanvas.show` shown at window `load`), and the role authored before boot | proved | `'matches Bootstrap for %s'` scenario `load open`; boot site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| OC13 | The role authored before boot is restored on hide | departure | `offcanvas:load dialog:2:call` (2 rows); `'matches Bootstrap for %s'` scenario `load dialog` |
| OC14 | Resize: a shown responsive panel that stops being `fixed` hides | proved | `'matches Bootstrap for %s'` scenario `responsive` |
| OC15 | Toggle data API: the target by `data-bs-target` or `href`; another open panel hides first, never the panel itself; the opener regains focus on `hidden` | proved | `'matches Bootstrap for %s'` scenarios `data API`, `overlap`, `reopen focus`, `checkbox trigger`; `'matches Bootstrap direct SVG %s opener events'` (`modal`, `offcanvas`) in `plugins.test.ts`; selector site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| OC16 | A shown panel with no instance does not block the target toggle | departure | `offcanvas:instance-less` (2 rows); `'records a toggle beside an instance-less shown panel'` |
| OC17 | Toggle data API: `A` and `AREA` triggers take `preventDefault` | unproved-keep | No Offcanvas case clicks an `a` or `area` opener: the openers are a `button` and a checkbox `input` (`checkbox trigger`). Public data-API branch of the restricted route. |
| OC18 | Toggle data API: a disabled trigger (`.disabled`, `disabled`) is refused | unproved-keep | Pinned, not compared: `'pins the restricted route list and prevents disabled dismisses before refusing them'` in `plugins.test.ts` covers the offcanvas toggle by hand. Bootstrap's `isDisabled(this)` guard has no oracle reading. |
| OC19 | Dismiss route `[data-bs-dismiss="offcanvas"]`: a `.btn-close` click closes the nearest panel | proved | `'matches Bootstrap for %s'` scenario `data API` (clicks `.btn-close` on both engines) |
| OC20 | Dismiss route: `A` and `AREA` triggers take `preventDefault` | unproved-keep | No Offcanvas case clicks an `a` or `area` dismiss trigger; shared mechanism with the Alert, read there for `a` and `area` only |
| OC21 | Dismiss route: a disabled trigger is refused | unproved-keep | Pinned, not compared: the same `'pins the restricted route list and prevents disabled dismisses before refusing them'` |
| OC22 | An `aria-disabled="true"` toggle or dismiss trigger | departure | `helpers:aria-disabled`; the toggle route and the dismiss route are both `restricted`; the dismiss half rides the shared `resolveDismiss` as for O14; the toggle half rests on the preamble (`guides/veneer.md:1675`) and the same row-widening as TB06 |
| OC23 | Docs reduced-motion callout; the backdrop press under reduced motion | proved | `'matches Bootstrap for %s'` scenario `transition none`; `'keeps opener focus after a real reduced-motion backdrop press in both realms'` |
| OC24 | Overlapping panels and modals: the newer trap survives the older release; shared scroll lock | departure | `trap-owner:offcanvas-first:*` and `trap-owner:modal-first:*` (8 rows: `body::saved`, `body::writes`, `$::trap`, `$::focus`); `'keeps the newer modal trap when the older offcanvas releases, modal first %s'` |
| OC25 | Hide the previous panel through the data API and hold compensation until the final close | proved | `'matches Bootstrap for %s'` scenario `overlap`; `'hides the previous panel through the data API and holds compensation until the final close'` (the Veneer-side case) |
| OC26 | Docs Accessibility: `aria-labelledby` is authored; `role="dialog"` is written by the engine | proved | The transcripts of OC04 to OC10 record the `role` and `aria-modal` writes and would redden on an extra attribute |
| OC27 | Option input: `data-bs-config`, `data-bs-*`, typed options over markup | proved | Shared mechanism, Modal oracle: `'matches the Bootstrap modal merge over identical markup'` in `helpers.test.ts`. The Offcanvas attributes are read by OC01 to OC03; the typed precedence is pinned by hand in `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`. |
| OC28 | `getInstance`, `getOrCreateInstance`, selector-string constructor | unproved-marginal | Static surface; factory analog `'exposes parent-owned offcanvas collaborators with backdrop=%s'` (Veneer-only) |
| OC29 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omitted by prose |
| OC30 | `Default` (`backdrop: true`, `keyboard: true`, `scroll: false`) | unproved-marginal | Static surface; each default is read through its option row |
| OC31 | `DefaultType` (a mistyped leaf throws) | unproved-marginal | Malformed input; resolves to the default (prose `:1315`) |
| OC32 | `jQueryInterface` (it calls the method with the host as `relatedTarget`) | unproved-marginal | jQuery surface |

Notes. Veneer-only Offcanvas cases: `'exposes parent-owned offcanvas collaborators with backdrop=%s'`, `'returns focus conditionally with ordered fallbacks'`, `'preserves an authored alertdialog and selects eligible autofocus'`, `'consumes stale focus restoration without focusing the destroyed opener'`, `'aborts closing work and releases hooks, registry, backdrop, and the lock within a bounded no-hidden-event window, reduced motion: %s'`, `'routes a class-selector target to only the first host'`, `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`.

---

## Table 6: Carousel, with Swipe

Rows from `carousel.js` (`Default`, `DefaultType`, events, `next`, `nextWhenVisible`, `prev`, `pause`, `cycle`, `to`, `dispose`, the click and load data API) and `util/swipe.js` (`Default`, `DefaultType`, `isSupported`, `dispose`, the pointer and touch branches), with the Carousel docs (How it works, Autoplaying carousels, Individual `.carousel-item` interval, Disable touch swiping, Usage: Options, Methods, Events). Swipe rows carry the prefix `SW`.

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| CR01 | Option `interval` as a number (default `5000`) and the per-item `data-bs-interval` | proved | `'matches controlled motion and bounded absence windows for %s'` scenarios `interval`, `incoming interval`, `keep cycling`; `'matches load-time ride initialization through createVeneer'` |
| CR02 | Option `interval` as `false` (`DefaultType` admits a boolean; `setInterval(fn, false)` ticks at 0 ms) | unproved-keep | The plan's oracle row, "to add". Pinned, not compared: `'projects defaults and explicit leaves independently'` asserts `interval: false` projects to `autoplay.interval` `0`, and `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'` builds a `data-bs-interval="false"` host with no Bootstrap reading. No scenario of `'matches controlled motion and bounded absence windows for %s'` sets it. |
| CR03 | Option `keyboard`: `ArrowLeft` and `ArrowRight`, direction under `dir="rtl"`, editable targets exempt | proved | `'matches physical keyboard arrows and editable exemptions: %s'` (`ltr`, `rtl`); `'ignores arrows with keyboard off'` (reads Bootstrap through `compareCarousel`) |
| CR04 | Option `pause` `'hover'` and `false`; `touchend` pauses for two intervals | proved | `'matches controlled motion and bounded absence windows for %s'` scenarios `hover`, `hover disabled`, `touch hold` |
| CR05 | Option `ride` `'carousel'` (autoplay at load) and `true` (autoplay after the first interaction) | proved | `'matches load-time ride initialization through createVeneer'`; `'matches controlled motion and bounded absence windows for %s'` scenario `interaction`; boot site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| CR06 | Option `touch` (`false` adds no swipe listener) | proved | `'matches controlled motion and bounded absence windows for %s'` scenarios `touch off`, `touch hold` |
| CR07 | Option `wrap` (`false` stops at both ends) | proved | `'matches wrap refusal at both ends'` |
| CR08 | `next()` and `prev()` (Veneer: `previous()`, renamed in `guides/veneer.md:1311`); a pending slide refuses both | proved | `'matches method movement, selection, bounds, and same-index refusal'`; `'refuses %s during a pending slide'` (`next`, `prev`); `'refuses an arrow during a pending slide'` |
| CR09 | `to(index)` (Veneer: `select(index)`): bounds, the same-index refusal, a request queued behind a pending slide | proved | `'matches method movement, selection, bounds, and same-index refusal'`; `'matches controlled motion and bounded absence windows for %s'` scenario `queue`; `'matches next, previous, and indicators through controls: %s'` (the `data-bs-slide-to` indicator) |
| CR10 | `cycle()` (Veneer: `start()`): restarts the interval, reads the active item's interval | proved | `'matches controlled motion and bounded absence windows for %s'` scenarios `double start`, `keep cycling`, `interval` |
| CR11 | `pause()`: clears the interval; mid-slide it dispatches a synthetic `transitionend` on the host | proved | `'keeps a slide in flight through the swipe and hover pauses, as Bootstrap does'`; the synthetic event and the typed detail are `carousel-pause` (CR14) |
| CR12 | `nextWhenVisible()` | unrecorded | An omitted public instance method. The visibility gate it implements is proved through the interval: `'matches controlled motion and bounded absence windows for %s'` scenarios `hidden` (a hidden document), `hidden ancestor` (an invisible parent). But `guides/veneer.md:1265` and `:1311` name no replacement, and no departures row names the method. To the sitting: a guide row, as T32 and O06 became. |
| CR13 | Events `slide.bs.carousel` (cancelable) and `slid.bs.carousel` with `direction`, `relatedTarget`, `from`, `to`; an empty or gated carousel | proved | `'matches next, previous, and indicators through controls: %s'` (`events[0].direction`, `relatedTarget`, `from`, `to`); `'matches an unchanged carousel for %s'` (`gate`, `veto`, `empty`) |
| CR14 | Typed detail beside the legacy payload; `pause` mid-slide emits no synthetic event to an item listener | departure | `carousel-pause` (2 rows: `$::synthetic-transitionend`, `$::typed-detail`); `'records pause, typed detail, and destruction departures with a bounded no-event window'` |
| CR15 | Click route `[data-bs-slide]`, `[data-bs-slide-to]`: needs a `.carousel` target, prevents the default action, resumes cycling | proved | `'matches next, previous, and indicators through controls: %s'` (`animated`, `synchronous`, `reduced`, `disabled`, `encoded`); `'matches an unchanged carousel for %s'` scenario `gate`; selector site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| CR16 | Indicators: the active indicator's class and `aria-current` | proved | `'matches next, previous, and indicators through controls: %s'` (the `aria-current` and class writes) |
| CR17 | Slide classes and transition: `carousel-item-next`, `-prev`, `-start`, `-end`; a carousel without `.slide` completes synchronously | proved | `'matches next, previous, and indicators through controls: %s'` scenarios `animated`, `synchronous`, `reduced` |
| CR18 | Document and ancestor visibility gate on the interval | proved | `'matches controlled motion and bounded absence windows for %s'` scenarios `hidden`, `hidden ancestor` |
| CR19 | Images in items: `dragstart` is prevented when touch is enabled | proved | `'matches controlled motion and bounded absence windows for %s'` (the `dragstart-prevented` reading in the touch scenarios) |
| CR20 | `dispose()`: pending completion, timers, classes | departure | `carousel-destroy` (25 rows), `carousel-destroyed` (13 rows), `carousel-destroy-touch` (4 rows: the gesture class and the touch timeout); `'records pause, typed detail, and destruction departures with a bounded no-event window'`; `'records touch disposal classes and timeout errors'` |
| CR21 | Docs reduced-motion callout | proved | `'matches next, previous, and indicators through controls: %s'` scenario `reduced` (CDP emulates `prefers-reduced-motion: reduce`) |
| CR22 | Docs "How it works": a carousel with no `data-bs-ride="carousel"` is initialized by the constructor only; a data-API click creates the instance | proved | `'matches next, previous, and indicators through controls: %s'` (the click creates the instance on both engines); `'matches load-time ride initialization through createVeneer'` |
| CR23 | Option input: `data-bs-config`, `data-bs-*`, typed options over markup | proved | Shared mechanism, Modal oracle: `'matches the Bootstrap modal merge over identical markup'` in `helpers.test.ts`. The Carousel attributes are read by CR01 to CR07. |
| CR24 | `getInstance`, `getOrCreateInstance`, selector-string constructor | unproved-marginal | Static surface; factory analog `'derives state, binds typed detail, lets a paused slide finish, and observes bounded no-event windows'` (no Bootstrap reading) |
| CR25 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omitted by prose |
| CR26 | `Default` (`interval: 5000`, `keyboard`, `pause: 'hover'`, `ride: false`, `touch`, `wrap`) | unproved-marginal | Static surface; each default but `ride` is read through its option row |
| CR27 | `DefaultType` (a mistyped leaf throws) | unproved-marginal | Malformed input; resolves to the default (prose `:1315`) |
| CR28 | `jQueryInterface` (a number calls `to`) | unproved-marginal | jQuery surface |
| SW01 | Support gate: `'ontouchstart' in documentElement` or `maxTouchPoints > 0`; the engine adds no listener otherwise | proved | `'matches Bootstrap pointer support with ontouchstart alone: present=%s'` (`present=false`, `present=true`); `maxTouchPoints` through the CDP touch scenarios of `'matches controlled motion and bounded absence windows for %s'` |
| SW02 | `pointer-event` class added when supported | proved | the same case (`element.classList.contains('pointer-event')` is read on both engines) |
| SW03 | `pointerup` finish: the end callback runs after every release, with or without a swipe (the plan's oracle row) | proved | `'matches Bootstrap pointer support with ontouchstart alone: present=%s'` checkpoint [`swipe-release`] (`calls`, `prevented`), compared by `compareTranscripts` against the Bootstrap `Swipe` built through `oracle.helper('swipe', ...)` |
| SW04 | Swipe recognition: a `touch` pointer's horizontal displacement over 40 px calls the left or right callback, then the end callback | proved | `'matches controlled motion and bounded absence windows for %s'` scenarios `swipe short`, `swipe left`, `swipe right`, `swipe pending`, `swipe cycling` (real touch gestures on both realms); the 40 px boundary is a pin: `'recognizes %s displacement %s with a strict threshold'` |
| SW05 | Swipe direction under `dir="rtl"` (`_directionToOrder`) | unproved-keep | No swipe scenario runs under `rtl`; the keyboard row CR03 does. The engine maps `left` to `dir !== 'rtl'` by hand. Ordinary use in a right-to-left page. |
| SW06 | `pen` pointers count; `mouse` pointers do not move the delta | unproved-keep | Pinned, not compared: `'recognizes %s displacement %s with a strict threshold'` rows `pen` and `mouse` assert by hand. No Bootstrap reading. |
| SW07 | The `touchstart`, `touchmove`, `touchend` branch when `PointerEvent` is absent | unrecorded | Omitted. The prose at `guides/veneer.md:1319` states the omission ("the engine omits the touch-event swipe branch"); no departures row names it. It is reachable only below the Chromium 153 floor. To the sitting: a guide row, or a ruling that the floor settles it. |
| SW08 | `dispose()`: Bootstrap removes the listeners and leaves the `pointer-event` class; the engine releases the class it added | departure | `carousel-destroy-touch` (`$/div[1]::class`, `writes[0].class`); `'records touch disposal classes and timeout errors'`; the shared-class retention is Veneer's own: `'retains a shared pointer class until the last owner: author=%s'` |
| SW09 | Config callbacks `endCallback`, `leftCallback`, `rightCallback` (Veneer: `end`, `left`, `right`) | unproved-marginal | `Default` and `DefaultType` surface of the helper: the key renames are the typed `BootstrapSwipeOptions`, and a mistyped callback throws in Bootstrap. No case reads Bootstrap's key names. |
| SW10 | `isSupported()`, `NAME`, `Default`, `DefaultType` | unproved-marginal | Static surface; the behavior is read through SW01 |

Notes. Veneer-only Carousel cases: `'exposes carousel holds and optional gestures with touch=%s'`, `'exposes a carousel hold without allocating unsupported gestures'`, `'restores counted carousel tokens while preserving author changes'`, `'derives state, binds typed detail, lets a paused slide finish, and observes bounded no-event windows'`, `'aborts pending selection, ride callbacks, intervals, touch timeout, drag handlers, and hooks within a bounded no-event window after destroy'`, `'routes a class-selector target to only the first host'`, `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`; Veneer-only Swipe cases: `'exposes the swipe hold with supported input=%s'`, `'keeps an existing pointer class and refuses unsupported input'`. `index`, `cycling`, `sliding`, `swipe`, `hold`, `resume` are Veneer additions.

---

## Table 7: Backdrop (shared by Modal and Offcanvas)

Rows from `util/backdrop.js` (`Default`, `DefaultType`, `show`, `hide`, `dispose`, `_getElement`, `_append`, `_emulateAnimation`). The module has no docs page. Modal builds it from `{ isVisible, isAnimated }` and Offcanvas from `{ className: 'offcanvas-backdrop', isVisible, isAnimated: true, rootElement: parentNode, clickCallback }`.

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| BK01 | Option `className` (default `modal-backdrop`; Offcanvas passes `offcanvas-backdrop`) | proved | `'matches the Bootstrap modal backdrop classes and handles only mousedown while appended'` (the class names read against Bootstrap's modal backdrop); `'matches Bootstrap for %s'` in `BootstrapOffcanvas.test.ts` scenario `backdrop` |
| BK02 | Option `isAnimated`: `fade` class, a reflow, `show`, a transition wait | proved | `'matches Bootstrap animated hide after the backdrop root is detached'`; `'matches Bootstrap audit: %s'` in `BootstrapModal.test.ts` (fading modals) |
| BK03 | Option `isVisible: false`: no element is added | proved | `'matches Bootstrap audit: %s'` in `BootstrapModal.test.ts` scenario `no backdrop click`; `'matches Bootstrap for %s'` in `BootstrapOffcanvas.test.ts` scenarios `scroll without backdrop`, `lock without backdrop` (the transcripts record added nodes) |
| BK04 | Option `rootElement` as an element (default `body`; Offcanvas: the panel's parent) | proved | `'matches Bootstrap animated hide after the backdrop root is detached'` (a custom root); the Offcanvas transcripts record the parent of the added backdrop |
| BK05 | Option `rootElement` as a selector string | unproved-marginal | JS-only selector form of a collaborator's config, of a kind with the selector-string constructors prose omits (`guides/veneer.md:1265`); the typed `root` takes an element only. No case. |
| BK06 | Option `clickCallback`: runs on `mousedown` only, while the backdrop is appended; re-appended backdrops listen again | proved | Offcanvas `backdrop`, `static backdrop` scenarios of `'matches Bootstrap for %s'` (a pressed backdrop hides or fires `hidePrevented` on both engines); `'keeps opener focus after a real reduced-motion backdrop press in both realms'`; the `click`-is-ignored half is a pin in `'matches the Bootstrap modal backdrop classes and handles only mousedown while appended'` |
| BK07 | `show(callback)` and `hide(callback)`: the callback runs after the transition (Veneer: both return a promise and take no callback) | proved | `'matches Bootstrap animated hide after the backdrop root is detached'` (`show` then `hide` resolve against Bootstrap's callbacks, including a detached root). The signature difference is stated in the typed interface and in prose only (`guides/veneer.md:1317`), as `setContent` was in Wave 1. |
| BK08 | `hide()` removes the element and its listener after the transition | proved | `'matches Bootstrap animated hide after the backdrop root is detached'` (`.modal-backdrop` absent in both) |
| BK09 | `dispose()` (Veneer: `destroy()`), and a teardown while a transition is pending | departure | `transition-abort` (Bootstrap's private callback stays live; the engine aborts); `modal:destroy opening:2:call`; `'aborts stale hides and removes pending animated work on destroy'` is the Veneer-side pin |
| BK10 | A superseding `show` or `hide` aborts the earlier pending transition | unrecorded | In Bootstrap each `_emulateAnimation` callback still runs, so a stale `hide` disposes a backdrop that a later `show` re-added; the engine aborts the stale hide (`'aborts stale hides and removes pending animated work on destroy'`, a pin). The Offcanvas keeps Bootstrap's behavior by hand (`BootstrapOffcanvas.ts`, the comment "Bootstrap's pending backdrop removal survives a superseding show", read by `'matches Bootstrap when %s reopens before hidden'`), and the Modal refuses the show (`modal:backdrop-reentry`). No row records the collaborator-level difference. |
| BK11 | `NAME`, `Default` (`className`, `clickCallback`, `isAnimated`, `isVisible`, `rootElement`) | unproved-marginal | Static surface; the option defaults are read through BK01 to BK06 |
| BK12 | `DefaultType` (a mistyped option throws) | unproved-marginal | Malformed input |

Notes. Veneer-only Backdrop cases: `'aborts stale hides and removes pending animated work on destroy'` (also pins `enabled: false`). `element`, `destroyed`, and `enabled` are Veneer additions.

---

## Table 8: Lock (the scrollbar handling shared by Modal and Offcanvas)

Rows from `util/scrollbar.js` (`ScrollBarHelper`: `getWidth`, `hide`, `reset`, `isOverflowing`, `_setElementAttributes`, `_saveInitialAttribute`, `_resetElementAttributes`). The module has no docs page. Veneer's `BootstrapLock` is `acquire`, `release`, `width`, `active`, `hold`.

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| LK01 | `getWidth()` (Veneer: `width`): `abs(innerWidth - clientWidth)` | proved | `'matches the Bootstrap modal body compensation and saved inline values'`; the `scrollbar-compensation` measurement of `'shares measurement across owners and restores only on final release'` |
| LK02 | `hide()` (Veneer: `acquire()`): `overflow: hidden` on the body, `padding-right` on the body and the fixed content, `margin-right` on the sticky content | proved | `'matches Bootstrap stylesheet body padding and clears inline compensation on release'`; `'matches the Bootstrap modal body compensation and saved inline values'`; `'matches Bootstrap unchanged body padding with fractional root padding'` |
| LK03 | A full-width fixed or sticky element is skipped (`innerWidth > clientWidth + scrollbar`) | proved | `'matches Bootstrap full-width checks after hiding overflow'` |
| LK04 | The fixed-content selector `.fixed-top, .fixed-bottom, .is-fixed, .sticky-top` and the sticky selector `.sticky-top` | proved | `.fixed-top` and `.sticky-top`: `'matches Bootstrap full-width checks after hiding overflow'`; `'matches Bootstrap for %s'` in `BootstrapModal.test.ts` scenario `fixed and sticky`. The selector constant is a source read, not a pin: `BOOTSTRAP_LOCK_SELECTORS` spells the four Bootstrap names. |
| LK05 | Compensation of a `.fixed-bottom` or `.is-fixed` element | unproved-keep | No Lock, Modal, or Offcanvas case builds either class (a search of `tests/` for `fixed-bottom` and `is-fixed` finds none). Both reach the same code path by the selector constant. Authored markup the Bootstrap docs name for modals. |
| LK06 | `reset()` (Veneer: `release()`): inline values restored, an absent value removed, the saved `data-bs-*` removed | proved | `'matches Bootstrap stylesheet body padding and clears inline compensation on release'`; `'restores a saved inline overflow in the order Bootstrap writes it'`; `'matches the Bootstrap modal body compensation and saved inline values'` |
| LK07 | The saved-value attribute of an element that already carries one | departure | `saved-attributes` (`body::data-bs-overflow`); `'keeps an unrelated document unlocked and preserves existing save attributes'` |
| LK08 | The inline priority of a value restored on release | departure | `lock-priority` (`body::padding-right.priority`); `'preserves inline priority that Bootstrap drops on release'` |
| LK09 | Overlapping locks: the first owner measures, the last release restores | departure | `overlapping-locks`; `'shares measurement across owners and restores only on final release'`; and the ordered transcript rows `modal:overlap:2:click`, `trap-owner:modal-first:modal:show`, `trap-owner:modal-first:modal:hide`, `trap-owner:offcanvas-first:modal:show` |
| LK10 | Offcanvas with `scroll: true` takes no lock | proved | `'matches Bootstrap for %s'` in `BootstrapOffcanvas.test.ts` scenarios `scroll with backdrop`, `scroll without backdrop` |
| LK11 | `isOverflowing()` (`getWidth() > 0`) | unrecorded | An omitted instance method of the helper (no 5.3.8 modal or offcanvas path calls it). `guides/veneer.md:1265` and `:1311` name no replacement; no departures row names it. To the sitting: a guide row, or a ruling that an unused helper method is no surface. |
| LK12 | Write order of `hide()`: `overflow`, then the body's `padding-right`, then the fixed content's, then the sticky content's `margin-right` | proved | `'restores a saved inline overflow in the order Bootstrap writes it'`; the transcript order of `'matches Bootstrap for %s'` in `BootstrapModal.test.ts` scenario `fixed and sticky` |
| LK13 | `NAME`-like statics, and a constructor with no options | unproved-marginal | Static surface (the helper has none; the engine's `BootstrapLock` takes a `Document`) |

Notes. Veneer-only Lock cases: `'exposes the lock hold before acquisition and after release and destruction'`, `'shares restoration with a generic style hold'`, `'consumes every selected departure'`. `hold`, `active`, `destroyed`, and `destroy` are Veneer additions.

---

## Table 9: Trap (the focus trap shared by Modal and Offcanvas)

Rows from `util/focustrap.js` (`Default`, `DefaultType`, `activate`, `deactivate`, `_handleFocusin`, `_handleKeydown`). The module has no docs page.

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| TP01 | Option `autofocus: true`: `activate()` focuses the trap element | proved | `'matches Bootstrap for %s'` in `BootstrapModal.test.ts` scenarios `methods`, `trap` and in `BootstrapOffcanvas.test.ts` (the settled focus is read on both engines) |
| TP02 | Option `autofocus: false`: focus stays where it was | proved | `'matches Bootstrap preserved focus when autofocus is false'` |
| TP03 | An eligible `[autofocus]` descendant takes the initial focus | departure | `modal:authored-focus` row `$::focus` and `offcanvas:authored-focus` row `$::focus`; `'records opted-in focus and authored dialog departures'` (Modal and Offcanvas) |
| TP04 | `activate()`: one trap per document; a new trap replaces the previous one; release affects only its owner | departure | `trap-owner:offcanvas-first:offcanvas:hide` (`$::trap`, `body::writes`) and `trap-owner:offcanvas-first:modal:hide` (`$::focus`), citing `util/focustrap.js:84` where Bootstrap removes the newer trap; `'keeps the newer modal trap when the older offcanvas releases, modal first %s'`; Veneer-side pin `'owns one trap per document and focuses an empty container'` |
| TP05 | `deactivate()`: the document listeners are removed; the control is free again | proved | `'matches Bootstrap audit: %s'` in `BootstrapModal.test.ts` scenario `trap release` |
| TP06 | Focus entering from outside the trap goes to the first focusable child | proved | `'matches Bootstrap focus wrapping through the shared step runner'` (a focus step to an outside button; the settled focus is read on both engines) |
| TP07 | After a `Shift+Tab`, focus entering from outside goes to the last focusable child | unproved-keep | Pinned, not compared: `'wraps forward and backward focus and leaves the deactivated control free'` asserts by hand. The compared case drives forward focus only. Keyboard behavior of every modal and panel. |
| TP08 | A trap with no focusable child focuses the trap element | unproved-keep | Pinned, not compared: `'owns one trap per document and focuses an empty container'` asserts by hand. No Bootstrap reading. |
| TP09 | The focusable set: `a`, `button`, `input`, `textarea`, `select`, `details`, `[tabindex]`, `[contenteditable="true"]`, minus `tabindex="-1"`, minus disabled and hidden | unproved-keep | The compared case builds `button` children only. `findFocusable` spells the same list (a source read of `focusableChildren`), but no case reads the other tags, the `tabindex` exclusion, or the visibility filter against Bootstrap. |
| TP10 | Focus on the document, the trap, or a descendant is left alone | proved | `'matches Bootstrap focus wrapping through the shared step runner'` (no reaction to focus inside); `'matches Bootstrap for %s'` in `BootstrapModal.test.ts` scenario `methods` (focus on the modal host and its content) |
| TP11 | A second `activate()` on an active trap is ignored | unproved-keep | No case calls `activate` twice on one trap: `'owns one trap per document and focuses an empty container'` activates two different traps. Public method of the collaborator (`modal.trap`, `panel.trap`); Modal and Offcanvas guard `show` before they reach it. |
| TP12 | `NAME`, `DATA_KEY`, `EVENT_KEY`, `Default` (`autofocus: true`, `trapElement: null`) | unproved-marginal | Static surface; the `autofocus` default is read through TP01 |
| TP13 | `DefaultType` (`trapElement` must be an element; a mistyped `autofocus` throws) | unproved-marginal | Malformed input |

Notes. Veneer-only Trap cases: `'keeps autofocus destruction inactive: %s'`, `'owns one trap per document and focuses an empty container'`. `active`, `destroyed`, and `destroy` are Veneer additions.

---

## The plan's named oracle rows

The Orchestrator's brief names five. Each maps as follows.

| Plan row | Table row | Mapping | Case and reading |
| --- | --- | --- | --- |
| Dropdown's dispose residue | DD16 | departure | `dropdown:focus-destroy`; read by `'measures destruction from focus against the Bootstrap oracle'`, which compares the error count, the `shown` count, `aria-expanded`, and the `show` class of both realms |
| Tab's dispose residue | TB16 | proved | `'leaves counted tab dropdown coupling equal to Bootstrap after destroy'`, by direct equality of `className` and `aria-expanded` (not a transcript checkpoint) |
| Offcanvas's show completion after an early hide | OC05 | proved | `'matches Bootstrap for %s'` scenario `overlap`; found present, where the plan says "to add" |
| Carousel's `interval: false` cycle | CR02 | unproved-keep | Pinned only (`'projects defaults and explicit leaves independently'`); the plan row is still to add |
| The Swipe `pointerup` finish | SW03 | proved | `'matches Bootstrap pointer support with ontouchstart alone: present=%s'` checkpoint [`swipe-release`] |
| Modal's stage B decision D-11 (the dialog reset) | MD35 | unsettled | See the row: no case, no styles rule, the source is scaffold history |
| Modal's stage B identity I-1 (bare-dialog motion) | MD36 | unsettled | See the row: held only by the absence of a rule |

---

## Summary for the sitting

- **`unrecorded` rows (5).** Each differs from Bootstrap or omits a surface, and no departures row names it.
  - DD40: the fixed dropdown menu escapes a plain scroller's clip. A case measures it in both engines; the prose at `guides/veneer.md:1323` states it. To the sitting: a guide row.
  - CR12: the omitted `nextWhenVisible()` method; the prose names no replacement. To the sitting: a guide row, as T32 and O06 became.
  - SW07: the omitted touch-event swipe branch; the prose at `:1319` states it. To the sitting: a guide row, or a ruling that the Chromium 153 floor settles it.
  - BK10: the Backdrop aborts a superseded transition where Bootstrap's earlier callback still runs; the Offcanvas and Modal compensate by hand and by `modal:backdrop-reentry`, and no row records the collaborator itself.
  - LK11: the omitted `isOverflowing()` helper method; no 5.3.8 modal or offcanvas path calls it.
- **`unsettled` rows (2).** MD35 (stage B decision D-11) and MD36 (stage B identity I-1). They are CSS decisions of the stage B verdict (scaffold history), not plugin or docs rows. The tree ships no `dialog.modal` reset and no case reads a `dialog` host, so there is nothing to map. The sitting writes the reading or rules the rows out of this audit.
- **`unproved-keep` rows (22).**
  - 1 Button: BT07
  - 2 Dropdown, with Placement: DD02, DD22, DD25
  - 3 Tab: TB08
  - 4 Modal: MD09, MD23a, MD27, MD28
  - 5 Offcanvas: OC08a, OC17, OC18, OC20, OC21
  - 6 Carousel, with Swipe: CR02, SW05, SW06
  - 8 Lock: LK05
  - 9 Trap: TP07, TP08, TP09, TP11
- **Rows the sitting should check first.**
  - **TB06 and OC22 (the `aria-disabled` refusal).** Both map `departure` by the preamble at `:1675` and the Wave 1 ruling on O14. `helpers:aria-disabled` is keyed to the dismiss routes and names the alert and the toast; the Tab route and the Offcanvas toggle route are `restricted` but are not dismiss routes. The row's Scenario text wants widening to name them, or the rows are `unrecorded`.
  - **DD06 (function-valued `offset` and `popperConfig`).** The `input-functions` row names the tip in its path; the Dropdown's function offset is hand-pinned. The same widening question.
  - **OC05 (the plan's "show completion after an early hide").** The plan says "to add"; scenario `overlap` of `'matches Bootstrap for %s'` already compares `show` then `hide` in one task. Confirm it is the intended reading before the sitting adds another case.
  - **TB16 (Tab's dispose residue).** Held by direct equality, not by a transcript checkpoint as the plan row asks.
  - **MD09 and OC08a.** Only the opening and closing phases of `dispose` are compared. The settled `dispose` of a shown modal or panel differs from Bootstrap and is read by no case; the sitting may rule it `unrecorded` rather than `keep`.
  - **CR02 (`interval: false`).** The plan's oracle row, still to add: the engine projects it to `0`, Bootstrap's `setInterval(fn, false)` ticks at 0 ms, and only a pin states it.
- **The marginal rule.** All static and jQuery rows are `unproved-marginal`, and one guide sentence (`guides/veneer.md:1265`) already states their omission. The Swipe and Backdrop `Default` keys (`endCallback` against `end`, `rootElement` as a selector) take the same mapping.
- **Guide lines.** The brief's `:1250` and `:1664` stand at `:1265` and `:1680` at `6297078`; the next report that cites them by number should use the present lines.
- **Estimate and stop.** Set during the run, after the first sources were read: estimate 100 tool calls, stop 140. Actual: about 130, counting the docs fetch, the title extraction, and the verification scripts. Over the estimate and under the stop; the breadth (ten Bootstrap sources, six docs pages, eleven family test files, the departures table of 321 rows, and the scaffold history for D-11 and I-1) drove the count, and no loop or retry did. The tables were written once and then corrected in a verification pass: two rows rewritten (an invented Placement row and an invented Lock row), one mis-mapped `dispose` (MD09), one mis-mapped `activate` (TP11), one `AREA` split (MD23a), and the typed-detail row (TB03).

---

## Re-mappings of 2026-11-17

The tables above stand as audited. These rows have since changed mapping, as the `planner`'s Wave 2 oracle ruling and the oracle units record (ledger, 2026-11-17).

- **To `proved`, by `wave2-o1` (`5a1f1cf`):**
  - BT07: `'matches the click on %s through the button route in the docs markup'`.
  - DD02: an Escape step in `'matches static interactions: %s'` (`false`).
  - DD22: `'matches the ignored secondary-button click and Enter release, then the outside Tab release'`.
  - DD25: the `disabled keys` scenario of `'matches static interactions: %s'`.
  - TB08: the propagation and prevention record in the Tab keys case. The hand pin is retired.
  - MD23a and OC17: `'matches Bootstrap %s opener click prevention for %s trigger'`.
  - MD27, MD28, OC20, and OC21: `'matches the click prevention and refusal of %s %s as a dismiss trigger'`.
  - OC18: `'matches the refusal of %s as an offcanvas toggle'`.
- **To `departure`:** DD40, as `dropdown:fixed-clip`, consumed by the existing scroller-clip case in `BootstrapPlacement.test.ts`.
- **Kept `departure`, with widened consumption:** TB06 and OC22. The `helpers:aria-disabled` Reason now names the alert, toast, modal, and offcanvas dismissals and the tab and offcanvas toggles. Its case reads six routes.
- **Recorded by prose:** SW07, by the existing touch-branch sentence in `guides/veneer.md`.
- **Retired:** MD35 (D-11), because no native `dialog` ships.
- **Moved to the `modal` sitting:** MD36 (I-1), as a resolved-style reading.
- **Held:** the plan's Offcanvas early-hide row, by OC05.
- **To `proved`, by `wave2-o2` (`d61dcb2`):**
  - LK05: `.fixed-bottom` and `.is-fixed` in `'matches Bootstrap full-width checks after hiding overflow'`.
  - TP07: the `shift-tab` steps in `'matches Bootstrap focus wrapping through the shared step runner'`.
  - TP08, TP09, and TP11: the `empty trap`, `focusable set`, and `second activation` scenarios.
- **To `departure`, by `wave2-o2`:** MD09, as 30 `modal:destroy hidden` and `modal:destroy shown` rows, consumed by the new scenarios. Three of its differences go beyond the audit's write list, and the `modal` sitting rules them (idea 423):
  - the `modal-open` body class removal;
  - focus moving to the root;
  - the extra `class` and `aria-hidden` rewrites on an already hidden host.
- **To `proved`, by `wave2-o3` (`0f9a01e`):**
  - CR02: the `interval false` scenario.
  - SW05: the `swipe rtl` scenario, placed in the Carousel matrix, where the direction mapping lives.
  - SW06: `'matches Bootstrap pointer recognition for %s displacement %s'`.
- **Recorded by prose, by `wave2-o3`:** CR12 and LK11, in the browser entry paragraph.
- **To `departure`, by `wave2-o4` (`367e82e`):**
  - OC08a, as 16 `offcanvas:destroy hidden` and `offcanvas:destroy shown` rows, every difference a release of owned state;
  - BK10, as a `transition-abort` row consumed by `'matches Bootstrap when a show supersedes a pending hide'`, with a Backdrop family added to `createDepartureFamilies`.
- **Every Wave 2 row has now landed.**

## Re-mappings of 2026-11-22

The `modal` and `offcanvas` sittings of 2026-11-22, ruled by the `planner` (`.orkestrel/veneer/plan.md` § S12), changed or confirmed these rows.

- **To `proved`, by `i1-proof` (`df832bf`, merged in `c90721ef`):** MD36 (stage B identity I-1), by `tests/src/styles/index.test.ts` :: `leaves a bare dialog Bootstrap's opacity fade only, before and after .show and under reduced motion, beside a planted scale and blur (I-1)`.
- **Confirmed `proved`:** OC05, the plan's Offcanvas early-hide row. The `overlap` scenario of `'matches Bootstrap for %s'` compares Veneer's transcript with Bootstrap's oracle checkpoint by checkpoint through `hidden.bs.offcanvas`, which Bootstrap emits after the show's completion, so the comparison covers the queued completion.

