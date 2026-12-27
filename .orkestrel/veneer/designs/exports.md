# Exports

These are the export rules for Veneer's TypeScript and Sass surface. The `exports` map of `package.json` holds each route's key and target. `guides/veneer.md` § Collaborator properties holds each getter's contract row. `guides/veneer.md` § Sass modules and `tests/fixtures/styles/modules.json` hold each route's members and CSS side effect.

## Rule

Export everything, and treat a private or module-local declaration as wrong by default. The user ruling of 2026-10-20 states these parts:

- Export every top-level TypeScript declaration from its kind file, reached through its environment barrel (tenet R3).
- Expose every composed collaborator through a readonly getter typed as its interface, with no setter (scaffold `.claude/rules/architecture.md` § Class order).
- Publish every reusable Sass module through an explicit package route.
- Keep ownership with the creator. Exported is not scope-registered: a getter, a route, or a barrel row registers nothing with the scope and changes no parent-owned cleanup. Register none of Backdrop, Lock, Placement, Trap, and Swipe with a scope (idea 184).

Apply these supporting rules with the ruling:

- Rename a star-export collision at its owner and update every consumer; never hide it with a selective barrel row (scaffold `.claude/rules/architecture.md` § Barrel exports).
- Publish no dependency symbol from Veneer. Consumers import a dependency interface from its owning package, and Veneer can use it in its own signatures (scaffold `.claude/rules/architecture.md` § Wrapper test).
- Check each added top-level export name against the `## Surface` sections of the fleet guides (scaffold `.claude/rules/names.md` § Fleet name ownership). A getter name is a member of its entity and needs no fleet check.
- Leave a declaration unexported only as a function-local binding or a `#` member; § Private state names what else stays unexposed.
- When you add an export, write its TSDoc and its guide § Surface row (the `export` rule).

The commits that implement the ruling:

| Commit    | Holds                                                                                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `337a352` | The collaborator getters.                                                                                                                                                   |
| `f98437f` | The Sass routes, and the meter members moved into `src/styles/_mixins.scss`.                                                                                                |
| `402d732` | The getter and Sass review repairs.                                                                                                                                         |
| `f5a6e86` | The packed-consumer proof of the exported surface.                                                                                                                          |
| `390cb14` | The `BootstrapTooltip` real-peer proof, the support-class ownership sentence in `guides/veneer.md`, and the shared packed-browser launch helper in `tests/distribution.test.ts`. |

## Getters

Apply these semantics to every collaborator getter:

- Return the actual collaborator through its interface. Register nothing with the scope, construct nothing, change no options, and transfer no ownership.
- Keep construction timing, field identity, replacement timing, and parent cleanup unchanged when you expose a collaborator.
- Type the `#` field by the collaborator's interface when only interface behavior is used, and keep the concrete class import for construction.
- Leave release with the parent. An independently constructed support object stays caller-owned, and a borrowed collaborator stays owned by its creator.
- Treat a returned collaborator as a live object: `readonly` prevents replacing the property, not calling the collaborator's methods.
- Return `undefined` from an optional collaborator's getter before the collaborator exists, and create nothing on read. The `hold` getter of `VeneerConfirm` neither arms nor allocates.
- Return a fresh `ReadonlyMap` snapshot from a collection getter. Build it from the internal collection with a `new Map` constructor call, and transform the entries with the `.map` method or the `.flatMap` method where the snapshot differs from the internal entries. Never return the internal map or an entry record, and add no second stored collection.

The following table lists every collaborator getter, its owner class, and its type in `src/browser/types.ts`. `tests/fixtures/browser/consumer.json` carries the same rows by interface name.

| Class                | Getter      | Type                                                   |
| -------------------- | ----------- | ------------------------------------------------------ |
| `BootstrapModal`     | `backdrop`  | `BootstrapBackdropInterface`                           |
| `BootstrapModal`     | `trap`      | `BootstrapTrapInterface`                               |
| `BootstrapModal`     | `lock`      | `BootstrapLockInterface`                               |
| `BootstrapModal` | `closer` | `BootstrapCloserInterface` |
| `BootstrapOffcanvas` | `backdrop`  | `BootstrapBackdropInterface`                           |
| `BootstrapOffcanvas` | `trap`      | `BootstrapTrapInterface`                               |
| `BootstrapOffcanvas` | `lock`      | `BootstrapLockInterface`                               |
| `BootstrapOffcanvas` | `closer` | `BootstrapCloserInterface` |
| `BootstrapDropdown` | `closer` | `BootstrapCloserInterface` |
| `BootstrapDropdown`  | `position`  | `BootstrapPlacementInterface \| undefined`             |
| `BootstrapTooltip`       | `position`  | `BootstrapPlacementInterface \| undefined`             |
| `BootstrapCarousel`  | `swipe`     | `BootstrapSwipeInterface \| undefined`                 |
| `BootstrapCarousel`  | `hold`      | `VeneerHoldInterface`                                  |
| `BootstrapCollapse`  | `hold`      | `VeneerHoldInterface`                                  |
| `BootstrapTab`       | `hold`      | `VeneerHoldInterface`                                  |
| `BootstrapSwipe`     | `hold`      | `VeneerHoldInterface`                                  |
| `BootstrapLock`      | `hold`      | `VeneerHoldInterface`                                  |
| `VeneerAutocomplete` | `choices`   | `VeneerListboxInterface \| undefined`                  |
| `VeneerCombobox`     | `choices`   | `VeneerListboxInterface \| undefined`                  |
| `VeneerPalette`      | `choices`   | `VeneerListboxInterface \| undefined`                  |
| `VeneerPalette`      | `modal`     | `BootstrapModalInterface`                              |
| `VeneerTagger`       | `choices`   | `VeneerListboxInterface \| undefined`                  |
| `VeneerFollow`       | `hold`      | `VeneerHoldInterface`                                  |
| `VeneerFullscreen` | `hold` | `VeneerHoldInterface` |
| `VeneerOverflow` | `hold` | `VeneerHoldInterface` |
| `VeneerPassword` | `hold` | `VeneerHoldInterface` |
| `VeneerPlayer` | `hold` | `VeneerHoldInterface` |
| `VeneerSticky` | `hold` | `VeneerHoldInterface` |
| `VeneerTimer` | `hold` | `VeneerHoldInterface` |
| `VeneerWake` | `hold` | `VeneerHoldInterface` |
| `VeneerWizard` | `hold` | `VeneerHoldInterface` |
| `VeneerRove` | `holds` | `ReadonlyMap<HTMLElement, VeneerHoldInterface>` |
| `VeneerAttach` | `intake` | `VeneerIntakeInterface` |
| `VeneerMenu` | `dropdown` | `BootstrapDropdownInterface` |
| `VeneerConfirm`      | `hold`      | `VeneerHoldInterface \| undefined`                     |
| `VeneerToaster`      | `hold`      | `VeneerHoldInterface`                                  |
| `VeneerToaster`      | `toasts`    | `ReadonlyMap<HTMLElement, BootstrapToastInterface>`    |
| `VeneerToaster`      | `holds`     | `ReadonlyMap<HTMLElement, VeneerHoldInterface>`        |
| `VeneerCopier`       | `alerts`    | `ReadonlyMap<HTMLOutputElement, VeneerHoldInterface>`  |
| `VeneerCopier`       | `buttons`   | `ReadonlyMap<HTMLButtonElement, VeneerHoldInterface>`  |
| `VeneerTable`        | `collapses` | `ReadonlyMap<HTMLElement, BootstrapCollapseInterface>` |

These lifetime facts hold for the getters:

- The `BootstrapModal` and `BootstrapOffcanvas` classes construct their backdrop in the constructor. The `backdrop` getter returns it from construction, even when disabled; the backdrop's `element` property is `undefined` until the first show creates the node.
- The `backdrop`, `trap`, and `lock` getters of `BootstrapModal` and `BootstrapOffcanvas`, and the `swipe` getter of `BootstrapCarousel`, keep the destroyed controller after teardown. The `swipe` getter reads `undefined` when touch is disabled or the host lacks touch support.
- The `position` getter of `BootstrapDropdown` reads `undefined` before dynamic placement is constructed and when placement is skipped. The `position` getters of `BootstrapDropdown` and `BootstrapTooltip`, the `hold` getter of `VeneerConfirm`, and the `choices` getters of `VeneerAutocomplete`, `VeneerCombobox`, `VeneerPalette`, and `VeneerTagger` read `undefined` after cleanup. The tip profile interfaces inherit the `position` getter from `BootstrapTipInterface`.
- Each `hold` getter other than the one on `VeneerConfirm` returns the Hold that its parent constructs eagerly and keeps through release and destruction. The `hold` getter of `BootstrapSwipe` returns it even when touch binding is unsupported.
- The `hold` getter of `VeneerToaster` returns the stack-level Hold, separate from each entry's Hold. The `toasts` and `holds` getters cover queued and admitted entries and exclude unrelated registry incumbents. They return no `VeneerToasterEntry` record and no timing or admission state.
- The `collapses` getter of `VeneerTable` returns the live controller retained for each panel's tracking lifetime, borrowed and created alike. It excludes destroyed controllers and never follows an owner's replacement during that lifetime. It never constructs while reading, and teardown destroys only the controllers the table created.
- The `alerts` and `buttons` getters of `VeneerCopier` keep output and button keys with their Hold values, and the timer map stays private.
- The `toasts`, `holds`, `collapses`, `alerts`, and `buttons` getters read an empty map when nothing is managed and after teardown.

Apply these naming rules:

- Keep `placement` (the resolved value) beside `position` (the controller) on `BootstrapDropdown` and `BootstrapTooltip`.
- Keep `listbox` (the DOM node) beside `choices` (the controller) on `VeneerAutocomplete`, `VeneerCombobox`, and `VeneerPalette`, and keep `control` on `VeneerCombobox`. `VeneerTagger` reaches its DOM listbox through the `listbox` property of its `choices` controller.
- Rename none of these getters and add no alias.
- Add no duplicate getter where one exists: the `modal` getter of `VeneerPalette` (borrowed or created; the palette destroys only a modal it created), the `attributes`, `classes`, and `styles` properties of `VeneerHold`, and the `document` and `binding` properties of `VeneerForm` and `VeneerTable`.
- Import the interfaces that the `document` and `binding` properties of `VeneerForm` and `VeneerTable` return from their owning packages, and add no Veneer re-export.

## Support classes

Construct the `BootstrapBackdrop`, `BootstrapTrap`, `BootstrapLock`, `BootstrapPlacement`, `BootstrapSwipe`, `VeneerHold`, and `VeneerListbox` classes through their public constructors. `guides/veneer.md` § Construct support classes holds each constructor's input. Each class reaches `src/browser/index.ts` from its own file, and each interface and options type lives in `src/browser/types.ts`. Each constructor takes values a consumer holds, so no class falls under the owner-only exception in scaffold `.claude/rules/architecture.md` § Barrel exports.

- Add no `createBootstrapBackdrop`, `createBootstrapTrap`, `createBootstrapLock`, `createBootstrapPlacement`, `createBootstrapSwipe`, `createVeneerHold`, or `createVeneerListbox` factory. Each would only forward to its constructor (scaffold `.claude/rules/architecture.md` § Wrapper test).
- Add no `BootstrapLockOptions` or `VeneerHoldOptions` type. `BootstrapLock` takes a document, and `VeneerHold` takes no arguments.
- Add no scope registration, options bag, or validation to give a factory a purpose.
- Reopen a factory only when a later brief explicitly overrides the scaffold wrapper rule or a construction contract adds behavior, ownership, or a narrower type. Then place the factory in `src/browser/factories.ts` and its types in `src/browser/types.ts` (idea 185).
- Keep the fence in `guides/veneer.md` § Construct support classes compilable: `tests/distribution.test.ts` builds it from the packed browser entry.
- Add no skipped or placeholder proof for an absent factory or options type; the guide section states the absence.

## Sass routes

- Add each route under `exports` in `package.json`, beside the compilation entries `./bootstrap/scss`, `./styles/scss`, and `./styles/themes/scss`. Leave those entries unchanged.
- Write each route as `{ "sass": TARGET, "default": TARGET }` in that order, with both conditions naming the same partial. Every target sits inside the `files` globs `src/bootstrap/**/*.scss` and `src/styles/**/*.scss`, so a route needs no build output and no runtime dependency.
- Treat a route as a module route, not a compilation barrel. The compilation entries compile sheets; a route exposes one module.
- Publish an explicit route so a consumer depends neither on the `NodePackageImporter` package-relative fallback nor on a resolver-specific deep import. Document `@use 'pkg:@orkestrel/veneer/styles/scss/mixins' as veneer` with `NodePackageImporter`, and document the bundler bare specifier separately (`guides/veneer.md` § Sass modules). Do not document a deep load as always failing: the `NodePackageImporter` importer falls back to a package-relative file when no `exports` entry matches.
- Keep every member in its owning module namespace. Namespaces keep a repeated name such as `$layered` from colliding across modules.
- Add no `@forward … as *` aggregator. Load a public module with a direct `@use`; a `@use` in an index forwards nothing to the index's users.
- Never load or forward `mixins` from either compilation index, and keep `_mixins.scss` free of top-level CSS (scaffold `.claude/rules/styles.md` § Centralized files).
- Never merge `src/styles/_mixins.scss` and `src/bootstrap/_mixins.scss`.
- Keep `meter-fill`, `meter-fills`, and `$meter-states` in `src/styles/_mixins.scss`. `src/styles/elements/_meter.scss` calls them and keeps its output calls.
- Give no Sass member a leading `-` or `_`. A leading underscore on a partial filename is not privacy.
- Keep each variable's name and value when you publish its module, and keep the glyph license note beside `$icons` in `src/styles/_mixins.scss`. Computed variables stay computed.
- Keep the `require-key` validation that derives `$roles` from `$variants` in `src/styles/_variants.scss`.
- Make no variable `!default` because a consumer reads it. Changing a variable's configurability is a separate behavior change (idea 186). The recreation maps keep their upstream names and `!default` flags.
- Never describe a module that emits CSS on load as CSS-free; the One Half theme module `src/styles/themes/_one-half.scss` is one. `guides/veneer.md` § Sass modules records each module's CSS side effect.
- When a module declares members, add its route in `package.json`, its entry in `tests/fixtures/styles/modules.json`, and its row in `guides/veneer.md` § Sass modules in the same change. No test gates route completeness (idea 42).
- Prove a route in `tests/conformance.test.ts` (the cases `publishes the exact members and target of $route`, `emits no CSS from $route`, and `retains the CSS emitted by $route`) and in `tests/distribution.test.ts` (a packed compile of each route).

The recreation in `src/bootstrap` follows these rules:

- Treat the recreation as authored Sass. Its compiled output carries the Bootstrap fidelity contract of tenet P1 (`guides/veneer.md` § Bootstrap sheet: one authored Sass source). No recreation member is private, and none is renamed to manufacture an export.
- Publish `src/bootstrap/_mixins.scss`, `src/bootstrap/_maps.scss`, and `src/bootstrap/_utilities.scss` through `./bootstrap/scss/mixins`, `./bootstrap/scss/maps`, and `./bootstrap/scss/utilities` with no source change.
- Keep `src/bootstrap/_maps.scss` CSS-free, and keep it the only recreation module Veneer styles load (tenet P2).
- Preserve the values, iteration order, fallbacks, and layered and unlayered emission of `src/bootstrap/_utilities.scss`; loading it emits the utility sheet.
- Keep `$layered` declared in both `src/bootstrap/_mixins.scss` and `src/bootstrap/_tokens.scss`. `_tokens.scss` configures the mixins switch through `@use 'mixins' with ($layered: $layered)`, and `src/bootstrap/index.scss` forwards the tokens switch with `@forward 'tokens' show $layered`. Keep that route and its configuration order, and configure `$layered` before any module loads the mixins.
- Add no source import of Bootstrap's npm package; `guides/veneer.md` § Styles sheet refuses upstream Bootstrap Sass and package-specifier loads in the styles face (tenets B2 and P2). Only consumers and tests exercise package-specifier imports.
- Leave these upstream privates untouched in the installed `bootstrap` package's `scss` sources and never copy or rename them into Veneer: the mixins `_assert-ascending` and `_assert-starts-at-zero` and the variable `$_luminance-list` in `_functions.scss`, and the mixins `_rfs-media-query`, `_rfs-rule`, and `_rfs-media-query-rule` in `vendor/_rfs.scss`.

## Private state

Keep the following unexposed. Exporting a type that describes a record does not hand consumers the live record.

- Owner and identity stores that coordinate unrelated instances across documents and scopes: `#elements` in `src/browser/VeneerHold.ts`, `#documents` in `src/browser/bootstrap/BootstrapLock.ts`, `#owners` in `src/browser/bootstrap/BootstrapTrap.ts`, `#hosts` in `src/browser/bootstrap/BootstrapTooltip.ts`, and `#scopes` in `src/browser/Veneer.ts`. Public mutation would reach release and identity state without passing their checks.
- `ComponentContext` and registry facades: `#context` and `#scoped` in `src/browser/Veneer.ts`, and the cross-kind contexts `#collapses` in `src/browser/VeneerTable.ts` and `#toasts` in `src/browser/VeneerToaster.ts`. They are routing and ownership plumbing, not child engines. Add no registration path and change no scope semantics; expose the composed instances through the getters in § Getters.
- Abort controllers, pending operations, timers, observers, and frame handles, such as `#controller` and `#pending` in `src/browser/bootstrap/BootstrapTooltip.ts`, `#pending` and `#timer` in `src/browser/bootstrap/BootstrapToast.ts`, `#frame` in `src/browser/bootstrap/BootstrapPlacement.ts`, `#timers` in `src/browser/VeneerCopier.ts`, `#observer` in `src/browser/VeneerToaster.ts`, and `#requests` in `src/browser/VeneerTree.ts`. A caller that held one could cancel part of an engine outside its lifecycle.
- Restoration snapshots, node labels, classes, and applied values, such as `#snapshots` in `src/browser/bootstrap/BootstrapPlacement.ts`, `#records` in `src/browser/VeneerHold.ts`, `#labels` in `src/browser/VeneerCopier.ts`, and `#classes` in `src/browser/VeneerCombobox.ts`, `src/browser/VeneerForm.ts`, and `src/browser/VeneerTable.ts`. They are rollback state, not reusable capabilities.
- Toaster bookkeeping in `src/browser/VeneerToaster.ts`: `#entries`, `#limit`, `#seen`, `#clones`, `#announcements`, and `#speaking`, and the `VeneerToasterEntry` record in `src/browser/types.ts`. The getters expose each entry's `toast` and `hold` properties, never admission, budget, announcement, or timing state.
- Drag and resizer gesture records: `#session`, `#hover`, and `#visitor` in `src/browser/VeneerDrag.ts`, and `#gesture` in `src/browser/VeneerResizer.ts` and `src/browser/VeneerSplitter.ts`. They select transient peers within one interaction and are not owned child capabilities. Keep the drag API and its session invariants unchanged.
- Sass parameters and scratch values: function parameters, temporary ratios, loop keys, accumulators, and selector-local variables. Keep each calculation inside its function, mixin, or block.

Apply these rules to private state:

- Expose no DOM node a second time because the node sits in a private field. The anatomy getters carry the public DOM contract.
- Extract no stateful private method into a free helper to raise an export count. Instance-bound orchestration and an engine's defining algorithm stay on the class (scaffold `.claude/rules/architecture.md` § Functions and orchestration).

## Proof obligations

When you add a collaborator getter, deliver all of the following:

- Add the readonly property to the owning interface in `src/browser/types.ts` and the getter to the class. Write the property TSDoc to state identity, absence, and borrowed lifetime.
- Add the row to `guides/veneer.md` § Collaborator properties and to the `getters` list in `tests/fixtures/browser/consumer.json`. The case `documents every collaborator getter with its readonly interface contract` in `tests/guides.test.ts` compares the two.
- Prove eager identity: the getter returns the object the parent acts on from construction, before `show` or any first use.
- Prove optional absence: an optional collaborator reads `undefined` before creation and after clearing, and reading creates nothing.
- Prove replacement: when the parent replaces or recreates the collaborator, the getter returns the current one and never the stale one.
- Prove empty populations for a map getter: it reads an empty map before any entry exists and after teardown.
- Prove snapshot detachment and stability for a map getter. Narrow the returned snapshot with an `instanceof Map` check and clear it, then confirm a fresh read still holds the managed collaborators and parent cleanup still reaches them. Retain a snapshot while the engine changes membership, and confirm the snapshot keeps its earlier membership.
- Prove unchanged parent cleanup: destruction still releases what the parent created, leaves borrowed collaborators with their owner, and leaves each getter in its documented retained or cleared state.
- Prove a real collaborator effect rather than a presence check: act through the returned collaborator and observe the effect on the parent's DOM or state.
- Put the narrow proofs in the owner's mirrored test under `tests/src/browser/` (tenet R3), such as `tests/src/browser/bootstrap/BootstrapModal.test.ts` and `tests/src/browser/VeneerToaster.test.ts`, and run them by the ladder of tenet V1.
- Rely on `tests/distribution.test.ts` for the packed proof. The case `reads every collaborator getter through the packed interfaces` type-checks each `getters` row from `@orkestrel/veneer/browser` and refuses assignment to a readonly property, and the case `constructs the documented support classes from the packed browser entry [requires a browser]` constructs each support class from its public constructor inputs.
