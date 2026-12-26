# Bootstrap scope design

This design binds every extension of a Bootstrap engine. It holds the boundaries an extension keeps, the Menu and Overflow designs, the gap 45 getter, the units that build them, and the risks their proofs detect. Build each extension design at its S12 sitting, with its consumer and its evidence.

## Status

Interface-typed Bootstrap plugins and contexts are built. The scope, the stock plugin bundle, the stock guards, the plugin names, and the support classes keep the contracts that `guides/veneer.md` § Compose browser plugins records.

| Commit | Result |
| --- | --- |
| `f4a2183` | Every Bootstrap plugin returns a `PluginInterface<BootstrapXInterface>` type and every host stores a `ComponentContext<BootstrapXInterface>` type, where `X` names the host family. The Palette, Table, and Toaster collaborator contexts use the same interface types. The stock plugins keep concrete class guards, and a separately supplied plugin owns its own guard. The `BootstrapTip` class narrows a resolved peer with the `isInstance` guard before it reads the peer's private trigger state. `guides/veneer.md` § Compose browser plugins records the contract, and `tests/src/browser/plugins.test.ts` holds its type proofs. |
| `87b5323`, `804ac7e` | Every custom engine carries the `Veneer` prefix and every Bootstrap engine the `Bootstrap` prefix. Custom engines compose through the Veneer scope with interface-typed plugins. |
| `337a352` | Every composed collaborator is exposed through a readonly interface-typed getter. `guides/veneer.md` § Collaborator properties lists them. |
| `f5a6e86`, `390cb14` | A packed install proves the exported surface (`tests/distribution.test.ts`). A case in `tests/src/browser/bootstrap/BootstrapTip.test.ts` pins Tip's real-peer rule. |
| `16735c8` | The nested-accordion fixture in `tests/setupBrowser.ts` gives Child 1 0.2 s and Child 2 0.1 s in place of one shared 0.35 s duration, so the Collapse oracle transcript has one order. The full file passed 5 of 5 runs. |

Gap 45, gap 76a, gap 76b, and gap 77 are open. Each builds at its S12 sitting, and gap 45 closes at S15 after Mail adopts its getter. Gap 51 closed OBSOLETE on 2026-11-10 (`.orkestrel/veneer/gaps.md` § Closed).

## Decision boundaries

- The scope supplies identity, routing, ownership, and teardown, and acquires no Bootstrap behavioral responsibility.
- An extension adds no unrecorded difference from stock behavior (B1; B7 for the responsive `offcanvas-lg` panel in place of an aside engine). Record each departure as a row of `guides/veneer.md` § Engine departures under the `departure` rule. B2 and R3 bind every extension.
- Stock behavior means the `.bs.` event names, event targets, cancellation gates, legacy event properties, `data-bs-*` parsing and precedence, default key handling, transitions, focus order, dismissal, and placement.
- Scope teardown destroys only the instances the scope created, including cross-kind construction through the originating registry. Lookup borrows identity and never transfers ownership. A factory-created instance stays caller-owned. Explicit options arriving first replace a markup-built incumbent whatever its creator, and the settling creator owns the replacement (`guides/veneer.md` § Browser entry).
- An extension borrows a Bootstrap instance, subscribes to its public events, and owns its extra resources. The Bootstrap class stays unaware of the extension (scaffold `.claude/rules/architecture.md` § Plugins). Fold no extension behavior into a stock engine by flag or subclass.
- Add a derived public getter only where a real consumer needs a fact the engine already defines, and add no parallel stored mode and no second lifecycle (scaffold `AGENTS.md` § Design laws: Derive state, Minimal public API).
- An extension never fabricates a completion event, writes a root's visibility state, patches private methods, replaces the Bootstrap class, or promotes a styling addition into an engine.
- The candidate C9 boundary: the Menu extension owns submenu navigation and level-by-level `Escape`, Dropdown owns root visibility and placement, and one input owner handles each key. A Dropdown route and a Menu route that both process one key cannot give level-by-level `Escape`, because the stock Dropdown route closes the root on `Escape`.
- Ruling of 2026-12-25, unit `menus`: the Dropdown engine owns submenu levels, their keys, their pointer intent (`BOOTSTRAP_DROPDOWN_HOVER_DELAY`), and their inline form on a narrow screen, because it already owns every key of the root and one owner handles each key. The Menu extension owns the contextual target, the pointer origin, and the originating focus alone. Read each line of this file that gives Menu a submenu duty as superseded by this ruling; `tests/fixtures/matrices/dropdown.md` and `menu.md` hold the contract.
- The Scrollspy engine keeps stock Bootstrap's one link per hash and one region per navigation (the ruling of 2026-11-10 in `.orkestrel/veneer/plan.md` § State; gap 51, closed). Marking every matching link is a fidelity departure and not scope integration; idea 274 holds the opt-in projection.

## Seams

Every host context is a `ComponentContext<BootstrapXInterface>` type, where `X` names the host family. Only the `VeneerPalette`, `VeneerTable`, and `VeneerToaster` engines hold a Bootstrap engine; the Bootstrap presentation of the `VeneerForm` engine is not an engine dependency.

Cross-kind seams, where an engine composes a Bootstrap engine of another kind:

- The `VeneerPalette` engine borrows or creates a `BootstrapModal` instance and destroys only the one it created.
- The `VeneerTable` engine borrows or creates a `BootstrapCollapse` instance with `toggle: false`, owns only its creations, and destroys them when their panels leave.
- The `VeneerToaster` engine creates each `BootstrapToast` instance with automatic dismissal off and owns the queue timing. It skips an incumbent Toast and never borrows and reconfigures it.
- The application consumers Reference, Showcase, Launch, and Mail call the public factories and keep caller ownership of what they create.

Same-kind seams, where a Bootstrap engine composes a peer or a support object:

- The `BootstrapCollapse` class resolves accordion siblings, the `BootstrapTab` class resolves key peers, and the `BootstrapTip` class resolves delegated peers. Each borrows an existing peer from its own context or constructs a missing peer with that same context, skips plugin settlement and the `admits` check, and keeps creator ownership.
- The `BootstrapDropdown` class creates its `BootstrapPlacement` controller after the `shown` event. Preserve that order and presume no earlier placement.

## What the scope supplies

- Every Bootstrap host registers itself through the `own` method of its context for its own host's lifetime. The alternate paths stay: factory settlement through the `settle` method of the `VeneerRegistry` class, same-kind peer construction, support-class composition, local listeners, and resource-specific shared stores. Do not convert them to plugin boot or routes; the conversion changes construction, keyboard ordering, or resource timing.
- Admission is not ownership containment. The `admits` method of a scope context checks the nearest scope, `own` delegates the document and guard checks and records the component, and ordinary lookup is document-wide, with only clearing filtered by scope. Add no `admits` check to peer construction as a type cleanup: a subtree trigger can own a body-level modal, and a changed peer behavior needs its own fidelity decision.
- The scope releases its owned components in insertion order, skips destroyed ones, catches destroy errors, and reports them together. Scope teardown follows no dependency order, so a composite keeps early child cleanup and tolerates either parent and child order.
- A borrowed instance can be destroyed or replaced by its owner with no `.bs.` event. An extension checks `destroyed` on its dependency before each use, and a consumer detaches the extension before destroying or reconfiguring the base. Imply no automatic rebinding and no destruction notification, because no interface supplies either.
- Do not register `BootstrapBackdrop`, `BootstrapLock`, `BootstrapPlacement`, `BootstrapTrap`, or `BootstrapSwipe` with the scope. The parent constructs and destroys each and exposes it through a readonly getter (`.orkestrel/veneer/tenets.md` § Naming; `.orkestrel/veneer/designs/exports.md` holds the getter semantics). Backdrop has no host before it shows, Lock has no host, and Placement lacks the component host surface and a `destroyed` getter. Trap and Swipe have host shape but no cross-kind consumer that needs discovery. Registration adds a second lifetime owner for resources the parent already releases. The shared lock footprint, the active trap, and the anchor tokens coordinate document-wide across standalone instances and several scopes.

## Construction, borrowing, and hooks

- Give each extension its own `ComponentInterface`, options, event map, class, and plugin identity in the existing browser kind files.
- The proposed names are `VeneerMenu` with plugin name `menu` and `VeneerOverflow` with plugin name `overflow`. Check each against the fleet before adding it (scaffold `.claude/rules/names.md` § Fleet name ownership).
- Give the extension class narrow Bootstrap dependencies, and resolve them in the plugin `create` callback through its `registry` argument.
- Resolve a base with `registry.component(basePlugin, host)`. When it returns `undefined`, construct the base through `registry.context(basePlugin)` or the base plugin's `create(host, registry)`. Never construct a fresh document registry inside scope construction.
- A found base stays borrowed, even when the scope owns it.
- Do not call `settle` with nonempty options only to attach hooks, because it can destroy a markup-built incumbent. Subscribe to public DOM events with the extension's own `AbortController`. The `on` option configures the extension's own typed events at creation.
- A listener on a Bootstrap `show` or `hide` event vetoes only where this design specifies a veto. Reconcile on the accepted `shown` or `hidden` event, filtered to the actual host so a bubbling child event does not read as root completion.
- Emit no replacement `.bs.` event, and never treat a returned `show()` call as success.
- The extension owns its listeners, observers, pending work, extra nodes, and reversible projections.
- Destroy a Bootstrap dependency only when the extension created that exact instance. Check `destroyed` before acting on a retained dependency, and never replace a destroyed borrowed instance.
- A consumer destroys the extension first and the borrowed base second. Scope teardown stays harmless in either insertion order.
- A constructor failure rolls back only the resources that construction acquired.

## Menu: distinct input ownership over a borrowed root

- The root Dropdown solely owns its show and hide classes, its root placement, and its `.bs.dropdown` events. Menu owns submenu levels, enabled-item traversal, typeahead, checked and radio projection, the contextual target, and the originating focus.
- Menu's public contract follows candidate C9: the `open(item)` method, the `close()` method, a `describe` option, an optional `context` option, a cancelable `select` event, then an accepted `change` event. Domain actions stay consumer callbacks.
- Compose the input boundary with a bounded extension plugin collection. A proposed `createVeneerMenuPlugins` function returns the Menu plugin and a Dropdown descriptor that keeps the stock name, guard, creation, and clearing and wraps its bound input routes with an extension-ownership check.
- For an ordinary dropdown, the wrapper delegates the original route unchanged. For an initialized, explicitly marked menu and an interaction Menu owns, the wrapper skips the root input route, and the extension's own listener or route handles the interaction.
- Resolve the extension through the interaction's originating registry, and match the owned root and submenu, never every `.dropdown-menu` element.
- Compose the collection after `createBootstrapPlugins()` so the same-name replacement rule keeps the original Dropdown position. Build no generic middleware framework and no Bootstrap class fork.
- The wrapper preserves the signal, host resolution, nearest-scope ownership, failure isolation, the ordinary toggle click, and the root outside-dismiss path. It ignores a marked host that has no live extension, and a destroyed extension leaves its host on the stock path.
- `preventDefault()` or `stopPropagation()` alone never claims an input: the scope iterates routes without treating either as a claim, and the stock Dropdown capture handler runs before a local bubbling listener.
- Put a reusable ownership classifier in `src/browser/helpers.ts`, registry and class construction in `src/browser/plugins.ts`, and state in the extension class (scaffold `.claude/rules/architecture.md` § Centralized-file pattern).
- Keep ordinary Dropdown bubble clearing. For a click while a submenu is open, or on an explicitly retained checked or radio item, Menu cancels the root's `hide.bs.dropdown` event by reading its `clickEvent` property, and leaves the borrowed Dropdown's dismiss options unchanged.
- An outside click and a terminal root `Escape` stay root closes. A vetoed root hide keeps the submenu state. Reconcile submenu teardown on the accepted root `hidden` event, not at the start of hide.
- Do not stop every click from reaching application listeners.
- Keep context invocation explicit on named targets, and return focus to the invocation target. Give the Menu key, the `Shift+F10` chord, secondary click, and tap or click one proof each.
- Gap 76a probes the invocation before it builds: one `contextmenu` listener on a named target calls the borrowed Dropdown's `show()` method on an authored anchor, and the probe reads whether the Menu key and `Shift+F10` arrive as that event. The listener over a flat root needs no input-route wrapper, which only the submenus of gap 76b need, so the design prefers a flat menu until a consumer shows the need.
- Dropdown's existing contract anchors root placement. The `reference` option of `BootstrapDropdownPositionOptions` in `src/browser/types.ts` refuses virtual objects, so this design promises no pointer-coordinate placement. Prefer an authored element anchor, and return a separate placement-contract decision at candidate C9 when a consumer needs pointer coordinates. Long press stays deferred.
- Own submenu placement directly through the `BootstrapPlacement` class when a consumer requires it. Keep root placement in Dropdown.

## Overflow: preserve Tab selection and keyboard candidates

- Borrow authored Tab instances and a Bootstrap Dropdown for the More menu.
- A proxy is a native button keyed to an authored tab, not an extra Tab instance. A proxy calls the retained Tab's `show()` method.
- Keep IDs and panel associations. Reconcile selection-dependent layout only after the original tab's accepted `shown.bs.tab` event.
- A veto produces no proxy selection announcement and no layout commit.
- Keep selected and focused tabs visible. Emit only the extension's `change` event, with the folded IDs.
- Hiding trailing tab buttons in place is insufficient: the key handler in `src/browser/bootstrap/BootstrapTab.ts` filters its candidates by disabled state, not visibility, so a `hidden` or `d-none` class leaves a folded tab in the `Arrow`, `Home`, and `End` key traversal. Do not patch that key handler in an extension, and do not mark every folded tab disabled, because folded tabs stay selectable through their proxies.
- Park folded tabs: move only inactive, unfocused original tab nodes into an extension-owned hidden parking container outside the active tablist and inside the same scope, keeping their identity and panel attributes.
- Construct or borrow every Tab while it sits in its authored tablist, because the class retains that parent.
- Keep position records, and restore the nodes on extension teardown. Never clone or replace an original, and never nest it inside the More Dropdown, where Tab's dropdown-class behavior would participate.
- After an accepted proxy activation, restore the selected original and refit. Transfer focus only for a deliberate proxy selection.
- Parking is a feasibility design, not a measured result. Before accepting it, prove retained-parent selection, outgoing deactivation, stock visible-key traversal, dynamic additions and removals, and pending transitions.
- Measurement belongs to Overflow: a `ResizeObserver` instance and bounded event-triggered correction, never polling (scaffold `AGENTS.md` § Design laws: No polling architecture).
- Defer zero-width and hidden-parent fitting. Keep focused and selected nodes even when the minimum-visible preference cannot fit, and claim no hard minimum that overrides focus retention.
- At the `navs-tabs` sitting, prove that the consumer needs overflow beyond ordinary wrapping or scrolling before the parking proof runs and before building the mechanism. The need probe renders the real tab rows at 320 and 390 with wrapping, then with a scrolling row. The page tablists in `app/browser/pages/accounts.html` and `app/browser/pages/sign-in.html` are small, so the probe may close gap 77.

## Gap 45 getter

- Put a `readonly modal: boolean` getter on `BootstrapOffcanvasInterface`. `BootstrapOffcanvas` derives it on each read from the owning window's computed `position === 'fixed'`.
- The getter means drawer presentation. It does not mean visibility, `aria-modal`, backdrop enabled, or focus trapped.
- Add no viewport listener, cached flag, scope getter, or wrapper class.
- Use the same predicate in the resize listener of `BootstrapOffcanvas`, and keep that listener's other gates.
- The `BootstrapOffcanvasInterface` interface has no `modal` member. In `src/browser`, the fixed-position test sits only in the resize listener of `BootstrapOffcanvas`; the `#drawn` method of Mail repeats it.
- The consumer is the `#drawn` method of Mail (`app/browser/Mail.ts`). At S15, change Mail to read `#drawer.modal` and delete the `#drawn` method.
- Proof plan: the getter narrower than, at, and wider than the responsive breakpoint; while hidden and shown; with scroll and backdrop combinations; after an authored CSS change; and after destroy. Prove that reading it emits no event and writes no DOM. Run the full Offcanvas fidelity file, `tests/src/browser/bootstrap/BootstrapOffcanvas.test.ts`, and require it to pass.
- Close gap 45 only after Mail adopts the getter; the ruling of 2026-11-10 keeps the S12 and S15 sittings and moves neither earlier.

## Units

Gap 76a and gap 77 each add a Veneer engine, and gap 76b extends the Menu engine that gap 76a adds. Each of the three owns the files the `engine` rule names for its part, plus the sections its row names, and the `guides/veneer.md` § Engine departures rows for each stock behavior the extension changes. Gap 45 changes an existing Bootstrap engine, so it owns the sections its row names, and the `export`, `prose`, and `departure` rules name its type and guide records. W11 puts the foundation first: gaps 76a, 76b, and 77 build on the engine foundation composition contract in commit `4ce8c38`.

| Unit | Sitting | Owned sections |
| --- | --- | --- |
| Gap 45 getter | `offcanvas` at S12; Mail adoption at S15 | `BootstrapOffcanvasInterface` and `BootstrapOffcanvas`; `tests/src/browser/bootstrap/BootstrapOffcanvas.test.ts`; the `offcanvas` reference section and `tests/app/browser/Reference.test.ts`; the `guides/veneer.md` record of the getter; at S15, `app/browser/Mail.ts` and `tests/app/browser/Mail.test.ts` |
| Gap 76a | `dropdowns` at S12, after the foundation and the action-menu accessibility evidence | The `VeneerMenu` class with its `context` option and its mirrored test (proposed, not built); the extension sections of the browser kind files; a standalone factory in `src/browser/factories.ts` only when a concrete standalone consumer needs registry settlement; the `dropdowns` reference section's named-target context specimen and its registry sections |
| Gap 76b | `dropdowns` at S12, after gap 76a, the one-input-owner probe, and a nested-action consumer | The submenu levels of the `VeneerMenu` class and the `open(item)` and `close()` methods; `createVeneerMenuPlugins`; the `dropdowns` reference section's action-menu specimen and its registry sections |
| Gap 77 | `navs-tabs` at S12, after the foundation | The `VeneerOverflow` class and its mirrored test (proposed, not built); the extension sections of the browser kind files; a standalone factory in `src/browser/factories.ts` only when a concrete standalone consumer needs registry settlement; the `navs-tabs` reference section and its registry sections |

Proof for each unit:

- Gap 45 getter: § Gap 45 getter. At S15, Mail reads `#drawer.modal` and its `#drawn` method is deleted.
- Gap 76a: the Menu key, `Shift+F10`, secondary click, and tap or click each open the borrowed root on the authored anchor, with one proof each; focus returns to the invocation target; secondary click is never intercepted globally; nested scopes; borrowed-base destruction; teardown order.
- Gap 76b: one input owner; `Escape` in a child level without a root close; root `Escape`; every hide and select veto; retained checkbox and radio clicks; outside clearing; nested scopes; borrowed-base destruction; teardown order; clipping; narrow-screen reachability. The probe builds the wrapper, one submenu level, and trusted `Escape`, with the stock Dropdown fidelity file green.
- Put stock controls in the same proof for both parts. Run the mirrored Menu test, `tests/src/browser/plugins.test.ts`, `tests/src/browser/Veneer.test.ts`, `tests/src/browser/bootstrap/BootstrapDropdown.test.ts`, `tests/src/browser/bootstrap/BootstrapPlacement.test.ts`, `tests/src/browser/integration.test.ts`, the scoped journeys in `tests/app/browser/integration.test.ts`, and `tests/app/browser/Reference.test.ts`; add `tests/src/browser/helpers.test.ts` when the classifier is extracted. Load the `orkestrel-journey` skill at the implementation dispatch. The reads of 2026-11-10 confirm the submenu and context premises on the plain-CSS script (`.orkestrel/veneer/research/uicookies-premises.md` § Candidate C9), and the Bootstrap 5 script stays unread, so read it at the sitting before relying on it. Source reading is no accessibility acceptance.
- Gap 77: the need probe first (§ Overflow); then parking and restore without identity changes; no hidden keyboard candidate; veto with no reconcile; selected and focused pinning; dynamic additions and removals; zero-width deferral; observer-loop refusal; retained panel IDs and ARIA; proxy focus; scope teardown; a narrow consumer that needs overflow beyond wrapping or scrolling. Run the mirrored Overflow test, `tests/src/browser/bootstrap/BootstrapTab.test.ts`, `tests/src/browser/bootstrap/BootstrapDropdown.test.ts`, `tests/src/browser/plugins.test.ts`, `tests/src/browser/integration.test.ts`, the scoped journeys in `tests/app/browser/integration.test.ts`, and `tests/app/browser/Reference.test.ts`; add `tests/src/browser/bootstrap/BootstrapPlacement.test.ts` when the More-menu geometry is on the changed path.

Ruled on 2026-11-10 (`.orkestrel/veneer/plan.md` § State, Engine design points at S12); build each at its sitting:

- The candidate C9 keyboard boundary at `dropdowns`: route opted-in action-menu input to the Menu extension and keep the stock root mechanics; requiring stock Dropdown to process every such key cannot give level-by-level `Escape` and leaves that part stopped.
- Context-menu positioning at `dropdowns`: an authored element anchor under the existing Dropdown contract; pointer-coordinate placement needs a separately proven extension (idea 199), long press stays deferred (idea 56), and no virtual-reference support is promised.
- The candidate C10 folded-node handling at `navs-tabs`: park inactive, unfocused originals outside the tablist only after the reversible-parking proof passes and the consumer shows a need that wrapping and scrolling do not meet; otherwise keep wrapping or scrolling, build no Overflow engine, and record candidate C10 in `.orkestrel/veneer/ideas.md` with the failed proof. Hiding originals in place leaves hidden keyboard candidates, and changing Tab's candidate and key behavior changes stock mechanics (idea 200).
- Gap 45 timing: the getter lands at the `offcanvas` sitting at S12, and Mail adopts it at S15.

## Fidelity proofs and risks

The stock baseline of each Bootstrap family holds data-API transcripts, event order, targets, and cancellation, observable mutation order, default option precedence, focus, and pending-destruction refusal. The family ledger rejects an undeclared difference and an unused departure (the `departure` rule). Keep negative controls that remove or alter a departure or add a transient write, because final DOM equality alone is insufficient.

| Risk | Detector | Owner |
| --- | --- | --- |
| Borrowing becomes ownership, or explicit attachment options replace the base. | Precreate a real base, attach the extension or composite, compare identity, destroy the extension, and exercise the same base. Separately exercise a scope-created base and a configured replacement. | Gap 76a; gap 76b; gap 77 |
| Scope teardown is assumed to be a dependency graph. | Cover both creation orders, early parent destroy, early child destroy, scope destroy, and a failing construction. Assert no late event or write, no leaked observer, and no borrowed destruction. | Gap 76a; gap 76b; gap 77 |
| Menu receives a key after Dropdown already consumed it. | Use trusted `Arrow` and `Escape` keys with a native event recorder. Assert one accepted action and the correct focused element for stock and opted-in hosts, including plugin order and nested scopes. | Gap 76b |
| Parent auto-close defeats submenu selection, or a veto leaves projections inconsistent. | Click a submenu item, a checked item, and outside. Veto select and root hide separately. Assert the root stays authoritative and no accepted `change` event is fabricated. | Gap 76b |
| Folded originals stay keyboard targets, or moving them changes the retained-parent contract. | Cover `Arrow`, `Home`, and `End` key traversal with folded nodes, proxy activation of a parked tab, dynamic insertion, restoration after destroy, and hide and show vetoes. | Gap 77 |
| Overflow loses focus or enters resize feedback. | Resize while a tab or proxy has focus, hide and show the parent, change label widths, and remove a selected candidate. Bound observer work by actual size changes, and add no idle loop. | Gap 77 |
| The getter reports open state instead of responsive presentation. | Compare fixed and static computed `position` independently of `visible` and `aria-modal`, including breakpoint changes while hidden. | Gap 45 |
