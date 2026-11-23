# S8 audits of S12's Wave 1 engine families

Written 2026-11-17 by the `wave1-audit` research unit, read-only, from the checkout at `fe3be49` (main, clean). It follows `.orkestrel/veneer/designs/s12.md` § Sitting order, "The S8 audit form". Filed by the Orchestrator on 2026-11-17 (ledger, the Wave 1 audit row).

## How to read this report

- **Sources read.** Bootstrap 5.3.8, the version `package.json` pins, at tag `v5.3.8` (https://github.com/twbs/bootstrap/tree/v5.3.8): `js/src/collapse.js`, `alert.js`, `scrollspy.js`, `tooltip.js`, `popover.js`, `toast.js`, `util/component-functions.js`. The docs statements come from the 5.3.8 sources of the docs pages (`site/src/content/docs/components/{collapse,alerts,scrollspy,tooltips,popovers,toasts}.mdx` at tag `v5.3.8`, fetched from raw.githubusercontent.com), published at https://getbootstrap.com/docs/5.3/components/collapse/, `/alerts/`, `/scrollspy/`, `/tooltips/`, `/popovers/`, and `/toasts/`. Veneer: `src/browser/bootstrap/{BootstrapCollapse,BootstrapAlert,BootstrapScrollspy,BootstrapTip,BootstrapPlacement,BootstrapToast}.ts`, `src/browser/plugins.ts`, `src/browser/helpers.ts`, `guides/veneer.md` § Browser entry and § Engine departures, the six family test files, and `tests/setupBrowser.ts` for the scenario lists.
- **HEAD note.** The Orchestrator's evidence digest was written at `ad60d86`. Commit `b85e0bb` added three cases since: the Collapse toggle-coercion transcript, the Tip `disable gate` scenario, and the details layer case. This report uses the present line numbers and names.
- **Mapping tokens.** Each row carries exactly one: `proved`, `departure`, `unproved-keep`, `unproved-marginal`, `unrecorded`. No row is `unsettled`.
- **Test paths.** Family files sit in `tests/src/browser/bootstrap/`: `BootstrapCollapse.test.ts`, `BootstrapAlert.test.ts`, `BootstrapScrollspy.test.ts`, `BootstrapTip.test.ts`, `BootstrapPlacement.test.ts`, `BootstrapToast.test.ts`. Cross-family cases sit in `tests/src/browser/helpers.test.ts` and `tests/src/browser/plugins.test.ts`, named in full where cited. A title in backticks and single quotes is verbatim from the source; a `%s`, `$name`, or `$plugin-$motion` title is the literal `it.each` source text, and a scenario name after it is one of its parameters. A checkpoint is named in `[brackets]`.
- **What "compares" means here.** A case compares a row when it reads Bootstrap's own engine (`createOracle`, `recordTranscript`, `ledger.compare`, `oracle.call`, `oracle.helper`) on the same markup and the row's reading is in the comparison. A hand-written expectation with no Bootstrap reading is a pin. A pin of a static table against a cited Bootstrap constant (the data-API selectors and boot sites in `matches every route and boot to the cited Bootstrap creation sites`) is marked `proved` and says `source pin`. A pin of behavior or of an option projection maps to `unproved`, with the pin named, so the sitting sees which cases to turn into comparisons. Three rows rest on a shared mechanism another family's oracle proves (`data-bs-config` merge); each says `shared mechanism`.
- **Statics and jQuery rows.** The guide states the omission in prose: § Browser entry, ¶ at `guides/veneer.md:1250` ("doesn't provide Bootstrap's class statics (`VERSION`, `NAME`, `DATA_KEY`, `EVENT_KEY`, `Default`, and `DefaultType`), mutable global defaults ..., selector-string constructors, `toggleEnabled` and `isShown` methods, or jQuery interface"). No § Engine departures row records them. The form's marginal rule covers the static and jQuery surfaces by name, so those rows are `unproved-marginal`. `toggleEnabled` and `isShown` are instance methods, so the marginal rule does not reach them; they are `unrecorded`: prose states the omission and no departure row does.
- **`dispose` and `destroy`.** Every family renames Bootstrap's `dispose` to `destroy` (guide ¶ at `:1296`). The rows map the behavior, not the name.
- **Defaults.** The `Default` row of each table is marginal. Where a default value is read against Bootstrap anyway, the row for that option says so.
- **Veneer additions** (hooks `on`, `visible`, `phase`, `destroyed`, `hold`, `current`, `edges`, `persistent`, `dismiss.overlay`, `position`, `panel`, `placement`) are not Bootstrap surface and take no row. Their own cases are named in the notes under each table.

## Totals

| Table | Rows | proved | departure | unproved-keep | unproved-marginal | unrecorded | unsettled |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Collapse | 24 | 15 | 3 | 1 | 5 | 0 | 0 |
| 2 Alert | 23 | 9 | 8 | 2 | 4 | 0 | 0 |
| 3 Scrollspy | 27 | 17 | 4 | 1 | 5 | 0 | 0 |
| 4 Tip, Tooltip profile, Placement | 66 | 37 | 15 | 8 | 5 | 1 | 0 |
| 4a Popover delta | 15 | 8 | 5 | 2 | 0 | 0 | 0 |
| 5 Toast | 26 | 14 | 4 | 3 | 4 | 1 | 0 |

(Counted by script from the mapping column of each table; every title in single quotes and backticks was checked by script to exist verbatim in `tests/`.)

**Stop condition (`keep` rows past 8).** Collapse 1, Alert 2, Scrollspy 1, Toast 3, and the Tip table 8: at the limit, not past it. The Popover delta carries 2 `keep` rows of its own. Popover inherits the Tip base, so its family total is the Tip table's 8 plus those 2, which is 10 and passes 8. Under the form's reading (Popover is a delta table) no table passes 8. Under the family reading the Popover family does. The tables are complete because the evidence was already read; no further oracle row was drafted. The Orchestrator rules which reading holds.

---

## Table 1: Collapse (serves `accordion`)

Rows from `collapse.js` (`Default`, `DefaultType`, events, methods, data API) and the Collapse docs (Usage, Options, Methods, Events, Accessibility, "How it works").

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| C01 | Option `toggle` (boolean, default `true`; the data API constructs with `{ toggle: false }`) | proved | `'matches creation with toggle false before any method changes the panel'` [`collapse-create`]; `'matches a prevented show through the data API with default toggle %s'` |
| C02 | Markup `data-bs-toggle` on the panel coerced by `Boolean(config.toggle)` (`'0'`, `''`, `'null'`, `'false'`, `'true'`) | proved | `'matches the markup toggle %s as a creation transcript, opening only for true'` [`collapse-toggle:<value>:created`, `collapse-toggle:<value>:settled`] (added by `b85e0bb`); the non-transcript twin is `'coerces collapse markup toggle %s'` in `helpers.test.ts` |
| C03 | Option `parent` (selector through `data-bs-parent`, or element) | proved | `'matches typed parent selection without sibling parent attributes'` (element); `'matches nested accordion selection with sibling hide veto %s'` (selector) |
| C04 | `show()` | proved | `'matches settled show and hide guards without events or writes'` (steps call `show` on settled panels); `'matches %s including measured inline writes'` scenario `vertical methods` |
| C05 | `hide()` | proved | `'matches settled show and hide guards without events or writes'`; `'matches %s including measured inline writes'` scenario `vertical methods` |
| C06 | `toggle()` | proved | Reached through the click route (`plugins.ts` collapse route `execute: component.toggle()`): `'matches %s including measured inline writes'` scenario `vertical data API`; `'matches two clicks before transition completion'` [`pending`, `settled`]. No case calls the `toggle` method on a live instance against Bootstrap's. |
| C07 | `dispose()` (destroyed during a pending expansion, horizontal width, shared triggers) | departure | `collapse-destroy` (11 rows), `collapse-destroyed` (3), `horizontal-collapse-destroy` (1). Consumed by `'compares destruction during a pending expansion with a bounded no-write window'` [`collapse-pending`, `collapse-destroy`, `collapse-destroyed`] and `'restores horizontal width when destroyed during expansion'`; `'keeps counted accordion sibling triggers equal to Bootstrap when the middle owner is destroyed'` reads the shared-trigger state against Bootstrap |
| C08 | Events `show.bs.collapse`, `shown.bs.collapse`, `hide.bs.collapse`, `hidden.bs.collapse`; `show` and `hide` cancelable | proved | `'matches a prevented show through the data API with default toggle %s'`; `'matches nested accordion selection with sibling hide veto %s'`; `'matches settled show and hide guards without events or writes'` |
| C09 | Click route `[data-bs-toggle="collapse"]`: `A` and descendant-of-`A` click prevention, `AREA`, SVG and span triggers, a disabled-looking trigger | proved | `'matches $name through the collapse data API'` scenarios `SVG trigger show and hide`, `SVG accordion trigger state`; `'pins collapse prevention for %s'` (`anchor-child`, `area`, `span-child`, `empty-anchor`, `anchor-span`, each read against Bootstrap); `'serves a disabled collapse toggle as Bootstrap does'`; selector site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| C10 | Target resolution: `data-bs-target`, `href`, a class selector naming several panels | proved | `'matches $name through the collapse data API'` scenarios `multi-target show`, `multi-target hide`, `multi-target trigger in an accordion`, `first-target trigger state` |
| C11 | Invalid selector in the trigger's target or `href` | departure | `helpers:collapse-trigger` (3 rows); consumed by `'records invalid collapse selector %s'` in `helpers.test.ts` |
| C12 | Invalid selector in `data-bs-parent` | departure | `helpers:collapse-parent` (3 rows); same case |
| C13 | Accordion exclusivity: sibling hide, a sibling veto, nested groups, a transitioning sibling blocks the show | proved | `'matches nested accordion selection with sibling hide veto %s'`; `'matches $name through the collapse data API'` scenarios `nested accordion scope`, `rapid sibling activation`, `SVG accordion trigger state` |
| C14 | Trigger state: `collapsed` class and `aria-expanded` on every trigger of a panel; accordion children initialized | proved | `'matches $name through the collapse data API'` scenarios `two triggers for one panel shown`, `two triggers for one panel hidden`, `first-target trigger state`, `SVG accordion trigger state` (the transcript records every class and attribute write) |
| C15 | Transition guard (`_isTransitioning`): a second request before completion | proved | `'matches two clicks before transition completion'` [`pending`, `settled`] |
| C16 | Dimension: `.collapse-horizontal` width, height, inline writes (`0`, scroll size, `''`) | proved | `'matches %s including measured inline writes'` scenarios `horizontal`, `padded parent`, `flex parent`; the harness check `'rejects a transient dimension mutation even when the final state agrees'` |
| C17 | Docs "How it works" reduced-motion callout: transitions drop under `prefers-reduced-motion` | unproved-keep | No Collapse case runs under `transition: none` or reduced motion. The shared wait is proved in `helpers.test.ts` (departure `transition-wait`, `transition-abort`) and the app table case `drives the '$family' table through its controls with motion=$motion` (S6) drives it without a Bootstrap reading. Documented behavior the guide claims; no Collapse comparison. |
| C18 | Docs Accessibility: `aria-expanded` kept in step; the engine adds no `aria-controls` and no accordion keys | proved | Same transcripts as C14: attribute writes and settled focus are recorded, so an extra attribute or key handler would redden them |
| C19 | Option input: `data-bs-config` JSON then `data-bs-*` attributes, typed options over markup | proved | Shared mechanism, Modal oracle: `'matches the Bootstrap modal merge over identical markup'` in `helpers.test.ts`. The Collapse attribute path is read by C02 and C03. No Collapse case sets `data-bs-config`. |
| C20 | `getInstance`, `getOrCreateInstance` | unproved-marginal | Static surface. The factory analog returns the live component: `'keeps toggle false, projects options, binds hooks, and releases a destroyed lifetime'` (pins `createBootstrapCollapse(host)` returning the same instance; no Bootstrap reading) |
| C21 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omission stated in prose (`guides/veneer.md:1250`) |
| C22 | `Default` (`parent: null`, `toggle: true`) | unproved-marginal | Static surface; `toggle` default is read through C01 |
| C23 | `DefaultType` (`parent`, `toggle`) | unproved-marginal | A mistyped markup leaf resolves to its default (prose, `:1300`); no Collapse case |
| C24 | `jQueryInterface` | unproved-marginal | jQuery surface; omitted by prose |

Notes. Veneer-only Collapse cases (no Bootstrap row): `'exposes the collapse hold used by parent cleanup'`, `'keeps a counted shared trigger until the last destroy, reverse %s'`, `'stops writes after a sibling callback destroys the opener, sibling only %s'`, `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`. Idea 137 (`hidden=until-found`) is deferred and not a row.

---

## Table 2: Alert

Rows from `alert.js` (`NAME`, events `close.bs.alert` and `closed.bs.alert`, `close`, `jQueryInterface`), `util/component-functions.js` (`enableDismissTrigger`), and the Alert docs (Dismissing, JavaScript behavior: Initialize, Triggers, Methods, Events).

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| A01 | `close()` | proved | `'matches programmatic close'` |
| A02 | `close.bs.alert` cancelable; a prevented close leaves the alert | proved | `'matches a prevented close'` |
| A03 | `closed.bs.alert` after removal, dispatched on the detached host | proved | `'matches data API dismissal with fade=%s and records detached completion'` |
| A04 | `.fade` with `.show` animates the removal; without `.fade` the removal is synchronous | proved | `'matches data API dismissal with fade=%s and records detached completion'` (`fade=false`, `fade=true`) |
| A05 | Click route `[data-bs-dismiss="alert"]`; the host is `closest('.alert')`; no manual initialization needed (docs) | proved | `'matches data API dismissal with fade=%s and records detached completion'`; route site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| A06 | Dismiss trigger on an anchor whose `href` selects the host | proved | `'matches a delegated anchor dismissing its href target'` |
| A07 | `A` dismiss trigger takes `preventDefault` | proved | `'keeps the alert for an invalid dismiss %s'` in `helpers.test.ts` reads `actualClick.defaultPrevented` against Bootstrap's click for an `a` trigger |
| A08 | `AREA` dismiss trigger takes `preventDefault` (`['A', 'AREA'].includes(this.tagName)`) | unproved-keep | No Alert or Toast case dispatches a click on an `area` dismiss trigger. Public data-API branch. |
| A09 | Disabled dismiss trigger (`.disabled`, `disabled`) is refused after `preventDefault` | unproved-keep | Pinned, not compared: `'pins the restricted route list and prevents disabled dismisses before refusing them'` in `plugins.test.ts` asserts the refusal by hand. No Bootstrap reading. The Alerts section shows a disabled dismissal. |
| A10 | An `aria-disabled="true"` trigger | departure | `helpers:aria-disabled`; consumed by `'records the aria-disabled restricted-route departure from Bootstrap'` in `helpers.test.ts`; also `'refuses aria-disabled engine routes while delivering application clicks'` in `plugins.test.ts` |
| A11 | Invalid `href` or `data-bs-target` selector on the trigger | departure | `helpers:dismiss-href`, `helpers:dismiss-target`; consumed by `'keeps the alert for an invalid dismiss %s'` |
| A12 | Dismiss trigger with no alert host | departure | `alert-orphan`; `'records orphan dismiss errors against Bootstrap'` |
| A13 | `close()` after completion | departure | `alert-closed`; `'records close after completion errors against Bootstrap'` |
| A14 | A repeated close during the fade | departure | `alert-reclose`; `'records repeated fade close errors against Bootstrap'` |
| A15 | Destroying the alert inside its close listener | departure | `alert-hook-destroy`; `'records destruction inside the close listener errors against Bootstrap'` |
| A16 | `dispose()` during a close | departure | `alert-destroy`; `'compares destruction during close against Bootstrap disposal with a bounded no-error window'` [`alert-destroy`] |
| A17 | Reduced motion (`transition: none`) | proved | `'matches reduced motion emulated by transition none'` |
| A18 | Reduced-motion synthetic `transitionend` fallback | departure | `alert-reduced`; `'measures the reduced-motion synthetic transition departure in both directions'` |
| A19 | Docs warning: focus is lost on removal; the author listens to `closed.bs.alert` and moves it | proved | The engine moves no focus in Bootstrap or Veneer; the transcripts record the settled focus: `'matches data API dismissal with fade=%s and records detached completion'` |
| A20 | `getInstance`, `getOrCreateInstance` | unproved-marginal | Static surface; factory analog pinned in `'binds hooks, derives state, removes synchronously without fade, and releases its registry'` (no Bootstrap reading) |
| A21 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omitted by prose |
| A22 | `Default`, `DefaultType` (Alert has none; both are empty) | unproved-marginal | Static surface |
| A23 | `jQueryInterface` | unproved-marginal | jQuery surface |

Notes. Veneer-only Alert cases: `'binds hooks, derives state, removes synchronously without fade, and releases its registry'`, `'aborts close without restoring the removed show class and observes a bounded no-event window'`, `'reddens an extra engine class write'` (harness check), `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`. The linked-summary specimen (the section row) is a Form-engine concern and takes no Alert row.

---

## Table 3: Scrollspy

Rows from `scrollspy.js` (`Default`, `DefaultType`, `activate.bs.scrollspy`, `refresh`, `dispose`, the load data API, `_configAfterMerge`) and the Scrollspy docs (How it works, Non-visible elements, Usage, Options, Methods, Events).

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| S01 | Option `rootMargin` (`data-bs-root-margin`; default `0px 0px -25%`) | proved | `'matches real scrolling down and up for %s'` scenarios `element` (default), `margin` |
| S02 | Deprecated `offset` (`data-bs-offset`): a truthy value becomes `{offset}px 0px -30%`, zero does not | proved | `'matches real scrolling down and up for %s'` scenarios `offset truthy`, `offset zero` |
| S03 | Option `threshold` (array, comma string; default `[0.1, 0.5, 1]`) | proved | `'matches real scrolling down and up for %s'` scenarios `threshold array`, `threshold string` |
| S04 | Option `smoothScroll` (`data-bs-smooth-scroll`): the click scrolls the root smoothly | proved | `'matches smooth click interception and settled position for %s'` (`plain`, `encoded`, `viewport`, `area`) [`scrollspy:smooth`: `prevented`, `scroll`] |
| S05 | Smooth click reads `event.target.hash`; a click on a child of the link is not intercepted | unproved-keep | `[scrollspy:smooth]` dispatches the click on the link itself, so the target is the anchor or area. The nested-target branch is a hand pin: `'removes smooth listeners on destroy and keeps nested click targets unintercepted'` (no Bootstrap reading). `plan.md` § S12 reads the `event.target` oracle row as held in `scrollspy:smooth`; the checkpoint holds only the direct-target read. Ordinary user input (an icon inside a link). |
| S06 | Option `target` (`data-bs-target`: id or selector; falls back to `document.body`) | proved | `'matches real scrolling down and up for %s'` scenarios `element` (selector) and `body fallback`; the element form is JS-only and pinned in `'applies explicit options over attributes and config without mutating them'` |
| S07 | `refresh()` | proved | `'matches refresh after appending a section and disconnects removed sections'`; `'skips the %s section until refresh admits it'` |
| S08 | `dispose()` | departure | `scrollspy:destroyed`; `'records smooth disposal errors without a late activation'` |
| S09 | Event `activate.bs.scrollspy` on the spied element, with `relatedTarget`; cancelable | proved | `'matches real scrolling down and up for %s'` scenarios `element`, `activate veto` (the case corrupts every `.relatedTarget` reading and requires the comparison to fail) |
| S10 | Typed `detail.related` beside `relatedTarget` | departure | `scrollspy:detail`; `'proves typed detail departures in both directions'` |
| S11 | Link and section eligibility: `[href]`, a hash, not disabled, a section that exists and is visible (docs: non-visible elements ignored until `refresh`) | proved | `'skips the %s section until refresh admits it'` (`hidden`, `disabled`); `'matches an unobserved smooth link click for %s'` (`disabled`, `hashless`) |
| S12 | Encoded hashes (`decodeURI(anchor.hash)`) | proved | `'matches smooth click interception and settled position for %s'` scenario `encoded` |
| S13 | Active marks: the link, then `.nav` and `.list-group` ancestors' preceding links | proved | `'matches real scrolling down and up for %s'` scenarios `nested nav`, `list group` |
| S14 | A `.dropdown-item` link marks its `.dropdown-toggle` | proved | `'matches real scrolling down and up for %s'` scenario `dropdown` |
| S15 | A dropdown-item link with no `.dropdown` ancestor | departure | `scrollspy:dropup` (9 rows); `'records the %s departure in both directions'` |
| S16 | Scroll-direction rule and first-visible latch (`parentScrollTop`, `visibleEntryTop`) | proved | `'matches real scrolling down and up for %s'` scenario `element` (twelve scroll positions, up and down) |
| S17 | Root: the element when its `overflow-y` is not `visible`, the viewport otherwise | proved | `'matches real scrolling down and up for %s'` scenarios `element`, `viewport` |
| S18 | `<area>` links | proved | `'matches real scrolling down and up for %s'` scenario `area`; `'matches smooth click interception and settled position for %s'` scenario `area` |
| S19 | Two spies over one navigation: each owns its smooth listener | departure | `scrollspy:shared-target`; `'records the %s departure in both directions'` |
| S20 | Load data API: `[data-bs-spy="scroll"]` constructed at window `load` | proved | `'matches load initialization through the engine scope'`; boot site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| S21 | Docs authoring statements (`tabindex="0"` on a scroller with no focusable child; links need resolvable ids): the engine writes no attribute for them | proved | The transcripts of S01 to S04 record attribute writes and would redden on one |
| S22 | Option input: `data-bs-config` JSON, `data-bs-*`, typed options over markup | proved | Shared mechanism, Modal oracle: `'matches the Bootstrap modal merge over identical markup'`. Scrollspy attributes are read by S01 to S04 and S06; the typed precedence is pinned by hand in `'applies explicit options over attributes and config without mutating them'`. |
| S23 | `getInstance`, `getOrCreateInstance` | unproved-marginal | Static surface; factory analog: `'matches load initialization through the engine scope'` asserts the registry component `toBe` the factory's return (no Bootstrap reading) |
| S24 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omitted by prose |
| S25 | `Default` | unproved-marginal | Static surface; `rootMargin` and `threshold` defaults are read through S01 and S03 |
| S26 | `DefaultType` (a non-numeric `data-bs-threshold` entry) | unproved-marginal | Malformed input: Veneer falls back to the default where Bootstrap's type check throws; no case (prose, `:1300`) |
| S27 | `jQueryInterface` | unproved-marginal | jQuery surface |

Notes. Veneer-only Scrollspy cases: `'activates links through a 20000-deep native navigation chain'`, `'ignores an own parentElement override during ancestor activation'`, `'leaves an empty target unselected and stops before the first observer callback'`, the two `Scrollspy edges` cases (`'marks the first link at the start and the last link at the end where the band holds neither, and hands back to the band between them, beside a spy without edges'`, `'marks an edge link only while its section is in view, and stops reading edges after destroy'`), `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`. `edges` is a Veneer addition; gap 51 is closed OBSOLETE and idea 274 holds the opt-in projection.

---

## Table 4: Tip, with the Tooltip profile and Placement

Rows from `tooltip.js` (`Default`, `DefaultType`, `DISALLOWED_ATTRIBUTES`, events, methods, `_setListeners`, `_getConfig`, `_getDelegateConfig`, `_getPopperConfig`, `AttachmentMap`), the Tooltip docs (Overview, Usage, Markup, Disabled elements, Options, Methods, Events), and Veneer's Placement in place of Popper. Case titles for the shared `BootstrapTip` engine run both profiles; this table cites the Tooltip cases.

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| T01 | Option `animation` (`data-bs-animation`) | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenario `reduced motion` (explicit `true`) and the rest (fixture `false`); `'matches Bootstrap for %s'` |
| T02 | Option `boundary` (`data-bs-boundary`) | proved | `'$name'` in `BootstrapPlacement.test.ts` scenarios `tooltip-boundary`, `popover-boundary`, `config-overflow-boundary` |
| T03 | Option `container` (selector, element; default `body`) | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `container`, `modal`; the fixture sets `data-bs-container` for every scenario |
| T04 | Option `customClass` (string) | proved | `'matches lifecycle and content with bounded absence windows: %s'` (every scenario sets `data-bs-custom-class="message"`) |
| T05 | Function-valued `placement`, `offset`, `title`, `content`, `customClass`, `popperConfig` | departure | `input-functions`; `'refuses input functions while preserving typed functions and grouped leaves'` |
| T06 | Option `delay` as an object (`{"show","hide"}`) | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `cancelled delay`, `reentry` |
| T07 | Option `delay` as a number (`data-bs-delay="30"` applies to show and hide) | unproved-keep | Pinned, not compared: `resolveTipOptions({ delay: 30 })` yields `{ show: 30, hide: 30 }` inside `'refuses input functions while preserving typed functions and grouped leaves'`. The object form is compared (T06). |
| T08 | Option `fallbackPlacements` (`data-bs-fallback-placements`) | proved | `'$name'` in `BootstrapPlacement.test.ts` scenarios `tooltip-custom-fallback`, `popover-custom-fallback` |
| T09 | Option `html` (`true` renders tags; `false` inserts text) | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `HTML`, `transform`; the `false` mode: `'matches slots, triggers, placement, and disposal with bounded absence windows: %s'` scenario `text` (shared renderer) |
| T10 | Option `offset` (array or comma string; default `[0, 6]`) | proved | `'$name'` scenarios `tooltip-custom-offset`, `popover-custom-offset`; the default through the `Tooltip-<placement>-<edge>-<direction>` scenarios; `'forwards the supplied offset: %s'` (`array`, `string`, `options`, `absent`, `nondefault`) |
| T11 | Option `placement` as a string (`top`, `right`, `bottom`, `left`, `auto`) | proved | `'$name'` scenarios `Tooltip-<placement>-<edge>-ltr` for the five placements and five edges |
| T12 | `AttachmentMap` fixes horizontal sides at module evaluation; the engine reads the document direction at show | departure | `floating-direction:tooltip`; `'records direction changes after module evaluation for tooltip placement'`. The `rtl` population scenarios compare the settled sides. |
| T13 | Option `popperConfig` (`data-bs-popper-config`): a serializable modifier list | proved | `'$name'` scenarios `config-placement`, `config-disabled-flip`, `config-offset`, `config-overflow-boundary`, `config-tip-placement`, `config-tip-offset` |
| T14 | `popperConfig` callbacks (`onFirstUpdate`, modifier `fn`, `effect`) | departure | `popper-callbacks`; `'copies serializable Popper leaves and refuses callbacks, cycles, and accessors'` |
| T15 | A `popperConfig` modifier list replaces Bootstrap's own flip, early-placement, and arrow modifiers | departure | `config-popover-flip`; `'records the config-popover-flip transient departure and compares the settled box'` |
| T16 | Option `sanitize` `true` (default): template, content, and title sanitized | proved | `'matches Bootstrap sanitized popover content and removes forbidden tags and URI attributes'`; `'compares allowed URLs, encoded script URLs, and multiple allowlist regexes'`; scenario `HTML` of `'matches lifecycle and content with bounded absence windows: %s'` |
| T17 | Option `sanitize` `false` leaves markup untouched | unproved-keep | Pinned, not compared: `'honors an explicit replacement sanitizer and never runs it when disabled'` asserts `enabled: false` by hand. |
| T18 | Option `sanitizeFn` (Veneer: `sanitize.transform`) | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenario `transform` (Bootstrap `sanitizeFn`, engine `transform`, same output) |
| T19 | Option `allowList` (tags, attribute lists, regexes) | proved | `'compares allowed URLs, encoded script URLs, and multiple allowlist regexes'` |
| T20 | `sanitize`, `allowList`, `sanitizeFn` cannot be set by data attributes; a tip reads no `data-bs-config` | unproved-keep | Pinned, not compared: `'projects markup leaves and refuses the tooltip config and sanitizer attributes'` and `'merges config before attributes and strips protected tip data'` assert `DISALLOWED_ATTRIBUTES` by hand. Documented option callout. |
| T21 | Option `selector` (delegation; `_getDelegateConfig` passes non-default leaves to the child) | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenario `delegated`; `'matches Bootstrap for %s'` scenario `delegated SVG child hover` |
| T22 | Option `template` (custom markup; omitted slots keep template content on first render) | proved | `'keeps omitted first-render content from the template: custom=%s'` (reads the Bootstrap panel text) |
| T23 | Option `title` as a string: `data-bs-title`, the native `title` moved to `data-bs-original-title`, `aria-label` added when the trigger has no text | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `title restoration`, `empty trigger`; `'matches Bootstrap for %s'` scenarios `author aria-label`, `whitespace trigger text` |
| T24 | Option `title` as an element or a number (`data-bs-title="7"` normalizes to a number and is coerced to a string) | unproved-keep | Pinned, not compared: `'moves element content only in HTML mode and removes empty slots'` (element) and the numeric projection inside `'refuses input functions while preserving typed functions and grouped leaves'` assert by hand. The string form is compared (T23). |
| T25 | Option `trigger` (`click`, `hover`, `focus`, `manual`, combinations; tooltip default `hover focus`) | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `hover`, `focus`, `simultaneous`, `click`, `manual`; `'matches Bootstrap for %s'` scenario `hover click popover` |
| T26 | `show()`: needs content, enabled, connected host; a `display: none` host throws; a detached trigger is refused | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `show veto`, `detached`, `no title`, `display none` (the case reads the refusal in both realms); `'reports TIP_HIDDEN through the browser error contract'` |
| T27 | `show()` write order: placement resolves before `show`; Popper places after | departure | `tooltip:show` (10 rows); consumed by `'matches manual insertion, generated relationships, and removal'` |
| T28 | `hide()` | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `hide veto`, `hover`, `click` [`closed`] |
| T29 | `toggle()`, and its `_isEnabled` gate | proved | scenarios `click` and `disable gate` of `'matches lifecycle and content with bounded absence windows: %s'` [`toggle ignored`] |
| T30 | `enable()` | proved | scenario `disable gate` (the tip opens after `enable`) [`gated`, then `opened`] |
| T31 | `disable()`: stops `show` and `toggle` only; `hide` stays active | proved | scenario `disable gate` [`gated`, `toggle ignored`] (added by `b85e0bb`) |
| T32 | `toggleEnabled()` | unrecorded | Omitted; the guide states it in prose at `guides/veneer.md:1250`. No § Engine departures row. To the sitting: a guide row. |
| T33 | `update()` | proved | `'matches Bootstrap for %s'` scenarios `update shown placement`, `update never shown` |
| T34 | `setContent(content)` (Veneer: `write({ title, body })`, a different signature) | proved | `'matches Bootstrap for %s'` scenarios `write hidden`, `write disabled`, `write vetoed` read Bootstrap's `setContent({ '.tooltip-inner': ... })` beside `write({ title })`. The signature difference is stated in prose only (`guides/veneer.md:1264`). |
| T35 | `dispose()`: title restored, listeners and panel released | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `title restoration`, `empty trigger` [`tip-disposal:tooltip:title restoration`, `tip-disposal:tooltip:empty trigger`] |
| T36 | `dispose()` after a vetoed hide: Bootstrap leaves the removed panel referenced by `aria-describedby` | departure | `tip-disposal:tooltip:hide veto` (3 rows); the same case, scenario `hide veto` |
| T37 | `getInstance`, `getOrCreateInstance` | unproved-marginal | Static surface; the factory and registry settle the live component (guide `:1256`), and no case reads Bootstrap's `getOrCreateInstance` |
| T38 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY`, `eventName` | unproved-marginal | Static surface; omitted by prose |
| T39 | `Default` (`animation`, `boundary`, `delay: 0`, `offset: [0, 6]`, `placement: 'top'`, `trigger: 'hover focus'`, and the rest) | unproved-marginal | Static surface; each default is read through its option row |
| T40 | `DefaultType` (a mistyped leaf throws in Bootstrap) | unproved-marginal | Malformed input; resolves to the default in Veneer (prose, `:1300`) |
| T41 | `jQueryInterface` | unproved-marginal | jQuery surface |
| T42 | Events `show`, `inserted`, `shown`, `hide`, `hidden` `.bs.tooltip`; `show` and `hide` cancelable | proved | `'matches lifecycle and content with bounded absence windows: %s'` scenarios `show veto`, `hide veto`, `insert veto` |
| T43 | A tip hides with its closest modal's `hide.bs.modal` | proved | scenario `modal` of the same case; `'hides with its closest modal only'` (Veneer-only) |
| T44 | `aria-describedby` set to the panel id on show, removed on hide | proved | The transcripts of T28 and T35 record the attribute writes; `'matches manual insertion, generated relationships, and removal'` |
| T45 | An author's own `aria-describedby` tokens are kept; live page edits survive hide and destroy | departure | `tip-description`, `tip-description:live:hide`, `tip-description:live:destroy`; `'records author description preservation against Bootstrap overwrite'`, `'preserves live page description edits through hide and destroy: %s'` |
| T46 | A hide completing while the pointer re-enters: Bootstrap keeps the hidden panel's token | departure | `tip-hover-description:tooltip`; `'removes a hidden description when hovered re-show is refused: %s'` |
| T47 | Panel markup: `bs-tooltip-auto`, `role="tooltip"`, `.tooltip-arrow`, `.tooltip-inner`, the generated `tooltip<N>` id | proved | `'matches Bootstrap for %s'` scenario `tooltip panel ID prefix`; the transcripts compare each id by the relationship that references it |
| T48 | Bootstrap refuses a second profile on one host (`Bootstrap doesn't allow more than one instance per element`) | departure | `registry-plugins:tips` (2 rows); `'records the refused profile and the unreachable accumulating panels'` |
| T49 | The `ontouchstart` empty `mouseover` listeners on the body's children | departure | `touch-ownership` (2 rows); `'retains each touch workaround owner through overlap and first release'` in `integration.test.ts` |
| T50 | Tooltips are opt-in: no data-API creation, no boot unless asked | proved | Source pin: `'matches every route and boot to the cited Bootstrap creation sites'`; `'declares tip boot only with an explicit true option'` |
| T51 | Docs: zero-length titles are never displayed | proved | scenario `no title` of `'matches lifecycle and content with bounded absence windows: %s'` |
| T52 | Docs: reduced-motion callout | proved | scenario `reduced motion` of the same case |
| T53 | Docs "Disabled elements": a disabled control cannot trigger a tip; a focusable wrapper element carries the trigger | unproved-keep | No case drives a tip from a wrapper over a disabled control, or reads a disabled trigger. `wave1-specimens` adds the figures; this row is the first case that should compare. |
| T54 | Docs: a tip can be triggered from an element inside a shadow DOM (`findShadowRoot` in `show`) | unproved-keep | No Tip case uses a shadow root (`attachShadow` appears only in `validators.test.ts` and `Veneer.test.ts`). The engine tests `isConnected`. |
| T55 | Docs: a parent with `overflow: auto` or `scroll` flips the tip but keeps the original placement | unproved-keep | No case places a tip under a scrolling ancestor against Bootstrap. The Placement clipping case measures a dropdown menu only (`'measures the fixed dropdown menu escaping a plain scroller clip that clips the Bootstrap menu, with both clipped under a transformed ancestor'`). Placement uses `position: fixed` (prose, `:1308`). |
| T56 | Docs: a link spanning several lines centers its tip over the union box | unproved-keep | No case reads a multi-line inline trigger. Whether the anchor box equals Popper's reference rect for an inline box was not read. |
| T57 | Docs: a tip is hidden before its trigger leaves the DOM; showing a detached trigger does nothing | proved | scenario `detached` of `'matches lifecycle and content with bounded absence windows: %s'` |
| T58 | Placement: the arrow modifier (arrow position, edge clamp) | proved | `'$name'` (arrow boxes within 1 px of Popper's, `Tooltip-<placement>-<edge>-<direction>`) |
| T59 | Placement: arrow style writes (transform against physical left or top) | departure | `inline-arrow`; `'proves the anchor-placement and inline-arrow style departures in both implementations'` |
| T60 | Placement: the position strategy and style writes (Popper `position`, `inset`, `transform` against the anchor pair, `position-area`, margin) | departure | `anchor-placement`; the same case |
| T61 | Placement follows scroll, resize, and transform motion | proved | `'$plugin-$motion'` scenarios `Tooltip-scroll`, `Tooltip-resize`, `Tooltip-transform` |
| T62 | Placement: the resolved side read back to `data-popper-placement` | proved | `'$name'` compares `placement` for each scenario (`expect(actual.placement).toBe(expected.placement)`); the write order is T27 |
| T63 | Placement: Popper's `hide` modifier attributes (`data-popper-reference-hidden`, `data-popper-escaped`) | departure | `popper-visibility-attributes`; `'proves Popper visibility metadata is absent from the Bootstrap sheet and engine'` |
| T64 | Placement: teardown (Popper clears its owned properties; the engine restores the originals) | departure | `placement-restore`; `'proves placement-restore preserves declarations that Popper clears'` |
| T65 | Placement: an author element anchored to a stylesheet anchor name while the panel shows | departure | `anchor-stylesheet` (2 rows); `'measures stylesheet anchor masking through placement release: %s'` |
| T66 | Placement: `Popper.update()` after a layout change | proved | `'matches Bootstrap for %s'` scenario `update shown placement`; `'records every request of a scroll burst, rewrites no unchanged placement, and stays idle after destroy'` (Veneer-only) is the engine's own count |

Notes. Veneer-only Tip cases (no Bootstrap row): `'allocates a tooltip id past 20000 consecutive flat collisions'`, `'ignores delegated triggers on foreign tooltip peers while opening real Tip peers'`, `'inherits persistent dismissal in delegated tips and respects a hide veto'`, `'records persistent tip departures for %s'` (the `persistent` addition: `tip-persistent:tooltip`), `'holds an opted-in %s under its panel and dismisses it on Escape'`, `'keeps shared host tokens and title in %s creation order'`, and the profile-contract and delegation cases.

---

## Table 4a: Popover delta over Tip

A delta over Table 4: Popover inherits every Tip row with profile `popover` (its `Default` spreads `Tooltip.Default`), and a Tip row holds for Popover where its evidence names a case that runs both profiles or where a delta row says so. Rows from `popover.js` (`Default`, `DefaultType`, `_isWithContent`, `_getContentForTemplate`, `_getContent`) and the Popover docs (Overview, Options, Methods, Events, Disabled elements, Dismiss on next click).

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| D01 | Option `content` as a string: `data-bs-content` fills `.popover-body`; `title` fills `.popover-header`; an empty slot is removed | proved | `'matches slots, triggers, placement, and disposal with bounded absence windows: %s'` scenarios `absent header`, `absent body`, `both`, `empty`, `text`, `HTML` [`opened`, `closed`, `tip-disposal:popover:<scenario>`] |
| D02 | `content` as a function | departure | `input-functions`; `'refuses input functions while preserving typed functions and grouped leaves'` |
| D03 | `content` as an element or a number (`data-bs-content="9"` is coerced to a string) | unproved-keep | Pinned, not compared: `'moves element content only in HTML mode and removes empty slots'` and the numeric projection (`content: 9` yields body `'9'`) inside `'refuses input functions while preserving typed functions and grouped leaves'`. Shares the pins of T24. |
| D04 | `_isWithContent`: the popover shows when the title or the content is nonempty | proved | `'matches slots, triggers, placement, and disposal with bounded absence windows: %s'` scenarios `absent header`, `absent body`, `empty` |
| D05 | Profile defaults: `trigger: 'click'`, `placement: 'right'`, `offset: [0, 8]`, the `popover` template | proved | scenario `default click` of the same case; `'$name'` scenarios `Popover-<placement>-<edge>-<direction>` and `popover-custom-offset` read the settled boxes |
| D06 | Events `show`, `inserted`, `shown`, `hide`, `hidden` under the `.bs.popover` namespace; `show` and `hide` cancelable | proved | scenarios `show veto`, `hide veto` of the same case (the transcript events are `show.bs.popover` and the rest, in `ORACLE_EVENTS`) |
| D07 | `setContent({ '.popover-header', '.popover-body' })` (Veneer: `write({ title, body })`) | proved | scenario `write` of the same case [`written`] |
| D08 | Custom triggers on a popover (`hover focus`) | proved | scenario `custom triggers` |
| D09 | Flip near the viewport edge | proved | scenario `flip`; `'$name'` scenario `popover-custom-fallback` |
| D10 | Panel markup: `bs-popover-auto`, `role="tooltip"`, `.popover-arrow`, `.popover-header`, `.popover-body`, id `popover<N>` | proved | `'matches Bootstrap for %s'` scenario `popover panel ID prefix` |
| D11 | `show()` write order | departure | `popover:show` (10 rows); `'matches manual insertion, generated relationships, and removal'` (the popover case at `BootstrapTip.test.ts` after `:3378`) |
| D12 | A popperConfig that replaces flip on a popover | departure | `config-popover-flip` (see T15) |
| D13 | `dispose()` after a vetoed hide, and `destroy` | departure | `tip-disposal:popover:hide veto` (3 rows), `tip-disposal:popover:destroy` (3 rows); the `destroy` and `hide veto` scenarios of `'matches slots, triggers, placement, and disposal with bounded absence windows: %s'` |
| D14 | A hover re-entry during hide: the hidden panel's token | departure | `tip-hover-description:popover`; `'removes a hidden description when hovered re-show is refused: %s'` |
| D15 | Docs "Dismiss on next click": the `focus` trigger on a focusable `<a tabindex="0">` dismisses on the next click | unproved-keep | No case drives a popover by `focus` alone from a pointer click and then clicks elsewhere. The `custom triggers` scenario compares `hover focus` on a button. |

Inherited, unchanged, and not repeated: T01 to T04, T06 to T11, T13 to T25, T28 to T31, T33, T42 to T47, T48, T50 to T66. `Default`, `DefaultType`, `NAME`, `getInstance`, `getOrCreateInstance`, and `jQueryInterface` of Popover are the marginal rows T37 to T41. `toggleEnabled` is T32 (`unrecorded`). The disabled-element, shadow DOM, and overflow rows (T53 to T56) apply to Popover by its Overview ("Popovers for `.disabled` or `disabled` elements must be triggered on a wrapper element", "Popovers can be triggered thanks to an element inside a shadow DOM"). Veneer-only Popover cases: `'interleaves both profiles in %s'`, `'preserves the anchor default action when opening a popover'`, `'leaves a popover trigger inside a generated panel inert'`, `'measures a click-created consumer popover on its first click'`, `'boots the click profile, replaces markup configuration, and releases hooks and registry'`.

---

## Table 5: Toast

Rows from `toast.js` (`Default`, `DefaultType`, events, `show`, `hide`, `dispose`, `isShown`, the interaction pauses, the dismiss data API) and the Toast docs (Overview, Accessibility, Usage, Options, Methods, Events).

| # | Row | Mapping | Evidence or reason |
| --- | --- | --- | --- |
| O01 | Option `animation` (`data-bs-animation`; default `true`) | proved | `'matches show and hide with animation=%s'`; the default: `'matches default animation fade and showing writes'` |
| O02 | Option `autohide` (`data-bs-autohide`) | proved | `'matches automatic dismissal after the 30 ms delay with animation=%s'` (`true`); the fixtures of `'matches show and hide with animation=%s'` set `false` |
| O03 | Option `delay` (`data-bs-delay`) | proved | `'matches automatic dismissal after the 30 ms delay with animation=%s'` |
| O04 | `show()`: a vetoed show, a repeated show, a re-show cancels the pending hide | proved | `'matches a vetoed show without shown events or class writes'`; `'matches repeated show'`; `'matches re-show cancellation of the pending automatic dismissal'` |
| O05 | `hide()`: a vetoed hide, a never-shown toast does nothing | proved | `'matches prevented hide'`; `'matches hide on a never-shown toast without events or writes'` |
| O06 | `isShown()` | unrecorded | Omitted; the guide states it in prose at `guides/veneer.md:1250` (Veneer's `visible` and `phase` are additions). No § Engine departures row. To the sitting: a guide row. |
| O07 | `dispose()` (the residue left by a disposal during a scheduled hide) | proved | `'matches disposal during scheduled hide through a bounded no-event window'` (the oracle row `dispose residue`) |
| O08 | Events `show`, `shown`, `hide`, `hidden` `.bs.toast`; `show` and `hide` cancelable | proved | `'matches show and hide with animation=%s'`; `'matches prevented hide'`; `'matches a vetoed show without shown events or class writes'` |
| O09 | Pause on hover: `mouseover` holds, `mouseout` outside the toast releases | proved | `'matches mouseover cancellation of the pending automatic dismissal'`; `'matches a hover hold through bounded no-hide windows and release outside the toast'` |
| O10 | Pause on focus: `focusin` holds, `focusout` to an element inside the toast keeps the hold | proved | `'matches focus hold through bounded no-hide windows with internal move=%s'`; `'matches combined interactions when %s'` |
| O11 | Click route `[data-bs-dismiss="toast"]`; host is the nearest `.toast` | proved | `'matches data API dismiss'`; route site: `'matches every route and boot to the cited Bootstrap creation sites'` (source pin) |
| O12 | `A` and `AREA` dismiss triggers take `preventDefault` | unproved-keep | The mechanism is shared with Alert and compared there for `a` only (A07); no Toast case dispatches a click on an `a` or `area` trigger. |
| O13 | A disabled dismiss trigger (`.disabled`, `disabled`) is refused | unproved-keep | Pinned, not compared: `'pins the restricted route list and prevents disabled dismisses before refusing them'` covers the toast route by hand. The Toasts section shows a disabled dismissal. |
| O14 | An `aria-disabled="true"` trigger | departure | `helpers:aria-disabled`. The row's Scenario text and its consuming case name the alert; the guide preamble (`:1659`) states the rule for every restricted route, and the route list pin includes toast. No Toast case consumes the row. |
| O15 | Invalid dismiss selector on the trigger | departure | `helpers:dismiss-href`, `helpers:dismiss-target`; the consuming case `'keeps the alert for an invalid dismiss %s'` runs on an alert, not a toast (same `resolveDismiss`) |
| O16 | Dismiss trigger with no toast host | departure | `toast:orphan-dismiss`; `'records orphan dismiss errors against Bootstrap'` |
| O17 | Docs reduced-motion callout | unproved-keep | No Toast case runs under `transition: none` or reduced motion. The S6 table case `drives the '$family' table through its controls with motion=$motion` drives it with no Bootstrap reading. |
| O18 | The deprecated `hide` class and the `showing` class writes | proved | `'matches default animation fade and showing writes'` (reads `["fade","show","toast"]` and the `showing` write); the transcripts record every class write |
| O19 | Toasts are opt-in: no data-API creation; only the dismiss route exists | proved | Source pin: `'matches every route and boot to the cited Bootstrap creation sites'` |
| O20 | Docs Accessibility: live-region wrapper, `role`, `aria-live`, a close button when `autohide` is `false`: author markup, no engine write | proved | The transcripts of O01 to O10 record attribute writes and would redden on one |
| O21 | Option input: `data-bs-config` JSON, `data-bs-*`, typed options over markup | proved | Shared mechanism, Modal oracle: `'matches the Bootstrap modal merge over identical markup'`. The Toast attributes are read by O01 to O03; the typed precedence is pinned by hand in `'projects markup and explicit leaves and binds and tears down every hook'`. |
| O22 | `DefaultType`: a mistyped `delay` throws a `TypeError` in Bootstrap, resolves to `5000` in Veneer | departure | `mistyped-input` (scenario toast, path `dismiss.delay`); `'projects defaults and explicit leaves independently'` |
| O23 | `Default` (`animation: true`, `autohide: true`, `delay: 5000`) | unproved-marginal | Static surface. The `animation` default is read through O01. The `autohide` and `delay` defaults are pinned by hand in `'projects defaults and explicit leaves independently'` (`delay: 5000`, `automatic: true`); the oracle fixtures always set both. |
| O24 | `getInstance`, `getOrCreateInstance` | unproved-marginal | Static surface; factory analog pinned in `'projects markup and explicit leaves and binds and tears down every hook'` (no Bootstrap reading) |
| O25 | `NAME`, `VERSION`, `DATA_KEY`, `EVENT_KEY` | unproved-marginal | Static surface; omitted by prose, including the mutable `BootstrapToast.Default` |
| O26 | `jQueryInterface` | unproved-marginal | jQuery surface |

Notes. Veneer additions with their own cases, not rows: `dismiss.overlay` (departure `toast:overlay-dismiss`; `'hides on document overlay show only when opted in and releases the listener'`), `'keeps explicit automatic false over markup true and observes bounded no-hide and no-write windows'`, `'derives pending phases and observes a bounded no-completion-event window after destroy'`, `'replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime'`, `'consumes every selected departure'`, and the harness check `'reddens an extra engine class write'`. The Toaster (`VeneerToaster.test.ts`) is the `toast-queue` sitting's, not this audit's.

---

## Summary for the sitting

- **`unrecorded` rows (2):** T32 `toggleEnabled()` and O06 `isShown()`. Each is omitted from Veneer and stated only in guide prose (`guides/veneer.md:1250`); each goes to its sitting as a guide row (an Engine departures row or a Methods note), never as an oracle row.
- **`unproved-keep` rows (17):** C17; A08, A09; S05; T07, T17, T20, T24, T53, T54, T55, T56; D03, D15; O12, O13, O17. Eight of them rest on a hand-written pin where a Bootstrap reading should stand (A09, S05, T07, T17, T20, T24, D03, O13); the others have no case at all.
- **Rows the sitting should check first.** O14 and O15 map to `departure` by the guide preamble and the row ids, but their Proof cells name an alert case; no Toast case consumes them. Collapse's C06 `toggle()` is proved through the click route only.
- **The marginal rule.** All static and jQuery rows are `unproved-marginal`, and one guide sentence (`:1250`) already states their omission; the form leaves a guide row for them to the sitting.
- **Estimate and stop.** Set at the start: estimate 60 tool calls, stop 100. Actual: about 80. Over the estimate and under the stop; the breadth (six Bootstrap sources, six docs pages, six family test files, the scenario lists in `tests/setupBrowser.ts`) drove the count, and no loop or retry did.

---

## Re-mappings of 2026-11-17

The tables above stand as audited. These rows have since changed mapping, as the oracle units and the `planner`'s sitting rulings record (ledger, 2026-11-17).

- **To `proved`, by `wave1-oracle` (`d691990`):** ruled at the `collapse`, `alerts`, `scrollspy`, and `toasts` sittings.
  - C17: `'matches show and hide inside a bounded window under emulated reduced motion'` in `BootstrapCollapse.test.ts`.
  - A08: `'matches the click prevention of a %s dismiss trigger'` in `BootstrapAlert.test.ts`.
  - A09: `'matches the refusal of %s as a dismiss trigger'` in `BootstrapAlert.test.ts`.
  - S05: the `nested` scenario of `'matches smooth click interception and settled position for %s'` [scrollspy:smooth] in `BootstrapScrollspy.test.ts`.
  - O12, O13, and O17: the toast dismiss table and the reduced-motion window in `BootstrapToast.test.ts`.
- **To `proved`, by `wave1-oracle-tip` (`74e0107`):** T07, T17, T20, T24, T53, T54, T55, T56, D03, and D15, in `BootstrapTip.test.ts` and `BootstrapPlacement.test.ts`, ruled at the `tooltips` and `popovers` sittings. Three carry limits:
  - **T54:** the recorder reads no shadow tree. The case compares the panel, the events, and the trigger's `aria-describedby` and `title` through added readings, not the shadowed trigger's own writes.
  - **T55:** the case proves equality with a scroll ancestor present, not that the scroller causes the flip. In the offset row, Bootstrap's flip comes from the viewport, because the tip is appended to the body.
  - **T56:** the `$name` table's `PlacementScenario` cannot express an inline trigger, so the case is a dedicated `it.each` beside the table, on `createOracle` and `BootstrapPlacement`.
- **From `unrecorded` to recorded by prose:** T32 (`toggleEnabled`) and O06 (`isShown`).
  - The § Engine departures scope sentence (`guides/veneer.md:1664`) excludes factory contracts, and an omitted instance method is one.
  - The browser entry prose at `guides/veneer.md:1250` records both, and now names `visible` or `phase`, and `enable` or `disable`, as the replacements.
- **O14 and O15** stay `departure`. The rows are keyed to the shared `resolveDismiss`. The `helpers:aria-disabled` Reason now names the toast.
