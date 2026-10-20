# Export inventory

Expose the existing collaborators through interface-typed readonly getters, and publish named Sass module entry points. No top-level TypeScript declaration needs extraction or an added `export`. Keep parent-owned cleanup and the accepted Bootstrap interface migration intact. The reading is a static inventory of the working tree on 2026-10-20; it is not a test, build, browser, or package-install result.

The bounded census found the following populations:

| Category | Reading |
| --- | --- |
| TypeScript source files | 57: core 4, browser 46 including Bootstrap classes, Vue 2, styles 3, Bootstrap sheet 2 |
| Top-level TypeScript declaration statements | 505: variables 83, functions 156 including overload signatures, interfaces 201, type aliases 26, classes 39; enums and namespaces 0 |
| Non-exported top-level TypeScript declarations | 0 in every declaration category |
| Distinct TypeScript exported names | 502: core 18, browser 484; Vue and sheet entries declare none |
| Browser barrel collisions | 0 between different owning source files |
| Veneer Sass module members | 63 across the 52 `src/styles/**/*.scss` files: functions 19, mixins 8, variables 36 |
| Recreation Sass module members | 24 across the 57 `src/bootstrap/**/*.scss` files: functions 0, mixins 4, variables 20 |
| Sass members with private prefixes in either source face | 0; private upstream members are distinguished separately |
| Proposed capability getters | 26 on 18 owning engines: 21 singular capabilities and 5 collection projections |
| Support classes inspected | 7; all 7 classes and interfaces are barrelled; 5 options types exist, 2 do not; all 7 named convenience factories are absent |
| Proposed Sass package entries | 14, after moving the meter members to the mixins module |

The TypeScript census used the installed TypeScript compiler's `createSourceFile` API, inspecting direct source-file statements and their export modifiers. It also followed the existing relative star-export graph, counting overload names once. It neither executed source nor ran compiler diagnostics or emit. The Sass census is an anchored text inventory, followed by source reading: it counts top-level members once and excludes parameters, block-local calculations, and loop bindings. It does not claim a Sass compilation result. Source entry anchors are `src/core/index.ts:1`, `src/browser/index.ts:1`, `src/vue/index.ts:1`, `src/styles/index.ts:1`, `src/styles/themes/sheet.ts:1`, and `src/bootstrap/index.ts:1`.

## Apply the governing boundaries

The loaded law comprises `AGENTS.md:1`, `../scaffold/AGENTS.md:1`, `../scaffold/.agents/orchestration.md:1`, `tmp/units/law-common.md:1`, `ROADMAP.md:38`, `ROADMAP.md:165`, the component sequence at `ROADMAP.md:567`, the installed analyst charter at `node_modules/@orkestrel/scaffold/dist/host/claude/agents/analyst.md:1`, and `../scaffold/.agents/transports/codex.md:1`. The analyst charter describes a Claude driver; this dispatch explicitly selects native Codex Astra analysis, so no bench or child agent was launched.

The applicable rule files read from the sibling scaffold checkout are `../scaffold/.claude/rules/architecture.md:1`, `../scaffold/.claude/rules/workspace.md:1`, `../scaffold/.claude/rules/names.md:1`, `../scaffold/.claude/rules/typescript.md:1`, `../scaffold/.claude/rules/patterns.md:1`, `../scaffold/.claude/rules/tests.md:1`, `../scaffold/.claude/rules/browser.md:1`, `../scaffold/.claude/rules/application.md:1`, `../scaffold/.claude/rules/styles.md:1`, `../scaffold/.claude/rules/documentation.md:1`, `../scaffold/.claude/rules/writing.md:1`, `../scaffold/.claude/rules/quality.md:1`, and `../scaffold/.claude/rules/portability.md:1`. This brief names no implementation skill. The product references are `guides/veneer.md:1095`, `guides/veneer.md:3553`, `guides/veneer.md:3783`, `guides/veneer.md:4494`, and the changed design at `tmp/units/engine-bootstrap-design.md:96`.

The implementation follows these decisions:

- Centralize every browser declaration at the browser root, including Bootstrap declarations. Keep `src/browser/index.ts` the sole browser barrel; add no Bootstrap barrel or kind files under its class folder (`ROADMAP.md:67`, `src/browser/index.ts:1`).
- Preserve the accepted Option B migration before changing getter contracts. Its ownership of `types.ts`, `plugins.ts`, the Bootstrap host classes, and their composite consumers precedes this work (`tmp/units/engine-bootstrap-design.md:1`, `tmp/units/export-inventory-brief.md:54`).
- Expose actual collaborators, with no setter, through their existing interfaces. The rule is explicit: “Store child managers in `#` fields and expose readonly getters typed as their interfaces.” (`../scaffold/.claude/rules/architecture.md:200`).
- Preserve construction timing, field identity, replacement timing, and parent cleanup. In particular, Modal and Offcanvas already construct their Backdrop objects in their constructors; the absent value before first show is the backdrop's DOM `element`, not the Backdrop collaborator (`src/browser/bootstrap/BootstrapModal.ts:66`, `src/browser/bootstrap/BootstrapOffcanvas.ts:59`, `src/browser/types.ts:2317`).
- Publish no dependency symbol from Veneer. Consumers import dependency interfaces from their owning package; Veneer may use those interfaces in its own signatures (`../scaffold/.claude/rules/architecture.md:167`).

## TypeScript declarations and name ownership

The requested non-exported-declaration work list is empty. There is no local function, constant, `let`, `var`, class, interface, alias, enum, or namespace to assign a target kind file, rename, fleet-check, or enumerate call sites for. Function-local bindings and `#` members are outside that top-level population. Their existence is not evidence of a missing module export.

The existing kind files and class exports already reach their face barrels. Browser constants and types are forwarded at `src/browser/index.ts:1`; validators, parsers, helpers, and factories at `src/browser/index.ts:4`; plugins at `src/browser/index.ts:27`. The support-class rows are Backdrop at `src/browser/index.ts:9`, Trap at `src/browser/index.ts:10`, Lock at `src/browser/index.ts:11`, Placement at `src/browser/index.ts:21`, Swipe at `src/browser/index.ts:24`, Hold at `src/browser/index.ts:28`, and Listbox at `src/browser/index.ts:40`. Core forwards constants, types, and errors from `src/core/index.ts:1`. The Vue composables barrel is empty and introduces no hidden capability (`src/vue/index.ts:1`, `src/vue/composables/index.ts`). Sheet entrypoints import Sass and declare no bindings (`src/styles/sheet.ts:1`, `src/styles/themes/sheet.ts:1`, `src/bootstrap/sheet.ts:1`).

The fleet-name reading inspected the `## Surface` section of every Markdown guide in `node_modules/@orkestrel/scaffold/dist/host/guides/` (51 guide files present). It found no claim for the seven support-interface names or the nine absent factory/options names listed in the support table. Representative section anchors are `node_modules/@orkestrel/scaffold/dist/host/guides/contract.md:10`, `node_modules/@orkestrel/scaffold/dist/host/guides/form.md:20`, and `node_modules/@orkestrel/scaffold/dist/host/guides/table.md:22`. This is a guide-catalog reading, not a run of the surface policy gate.

No implementation unit in this report adds a bare TypeScript export name. Getter member names are entity-scoped, not bare fleet exports. The getter types already belong to Veneer. The proposed getters introduce no existing-member collision: use `position` alongside the existing `placement` value, and use `choices` alongside an existing DOM `listbox` getter (`src/browser/bootstrap/BootstrapDropdown.ts:84`, `src/browser/bootstrap/BootstrapTip.ts:163`, `src/browser/VeneerAutocomplete.ts:82`, `src/browser/VeneerCombobox.ts:231`, `src/browser/VeneerPalette.ts:188`). Do not rename those existing getters or create aliases.

## Expose hidden collaborators

Every row specifies a readonly property in the named interface in `src/browser/types.ts`, implemented as a getter on the named class. Singular getters return the actual field. Collection getters return fresh maps typed `ReadonlyMap`, never the internal mutable map or entry records. The returned collaborators remain live objects; readonly prevents replacing a property, not invoking its methods. Document that the parent still owns release/destruction, while an independently constructed support object remains caller-owned.

The Bootstrap contracts need these getters:

| Owner and interface anchor | Getter contract | Source and lifetime |
| --- | --- | --- |
| Modal; `BootstrapModalInterface`, `src/browser/types.ts:676` | `readonly backdrop: BootstrapBackdropInterface` | Return `#backdrop`, declared at `src/browser/bootstrap/BootstrapModal.ts:39`, constructed at `:66`. Present when construction returns, including before show and when disabled; its own `element` can be undefined. Retain the destroyed collaborator after parent teardown at `:199`. |
| Modal; `src/browser/types.ts:676` | `readonly trap: BootstrapTrapInterface` | Return `#trap` at `src/browser/bootstrap/BootstrapModal.ts:40`, created at `:71`; always present after construction, retained after destruction at `:198`. |
| Modal; `src/browser/types.ts:676` | `readonly lock: BootstrapLockInterface` | Return `#lock` at `src/browser/bootstrap/BootstrapModal.ts:41`, created at `:72`; always present after construction, retained after destruction at `:200`. |
| Offcanvas; `BootstrapOffcanvasInterface`, `src/browser/types.ts:711` | `readonly backdrop: BootstrapBackdropInterface` | Return `#backdrop` at `src/browser/bootstrap/BootstrapOffcanvas.ts:36`, created at `:59`; always present after construction, even with backdrop disabled. Retained after teardown at `:176`. |
| Offcanvas; `src/browser/types.ts:711` | `readonly trap: BootstrapTrapInterface` | Return `#trap` at `src/browser/bootstrap/BootstrapOffcanvas.ts:37`, created at `:70`; always present after construction, retained after teardown at `:175`. |
| Offcanvas; `src/browser/types.ts:711` | `readonly lock: BootstrapLockInterface` | Return `#lock` at `src/browser/bootstrap/BootstrapOffcanvas.ts:38`, created at `:71`; always present after construction, retained after teardown at `:177`. |
| Dropdown; `BootstrapDropdownInterface`, `src/browser/types.ts:644` | `readonly position: BootstrapPlacementInterface \| undefined` | Return `#position` at `src/browser/bootstrap/BootstrapDropdown.ts:32`. Absent before dynamic placement construction at `:147`, when placement is bypassed, and after clearing at `:195` or `:226`. Keep `placement` as the resolved value. |
| Tip, both profiles; `BootstrapTipInterface<P>`, `src/browser/types.ts:747` | `readonly position: BootstrapPlacementInterface \| undefined` | Return `#position` at `src/browser/bootstrap/BootstrapTip.ts:52`; absent before creation at `:249` and after clearing at `:335`. Profile interfaces inherit the getter. Keep `placement` as the resolved value. |
| Carousel; `BootstrapCarouselInterface`, `src/browser/types.ts:586` | `readonly swipe: BootstrapSwipeInterface \| undefined` | Return `#swipe` at `src/browser/bootstrap/BootstrapCarousel.ts:38`. Absent when touch is disabled or the host lacks touch support; created at `:103`. Destruction at `:208` does not clear the field, so retain that destroyed instance. |
| Carousel; `src/browser/types.ts:586` | `readonly hold: VeneerHoldInterface` | Return `#hold` at `src/browser/bootstrap/BootstrapCarousel.ts:39`; eager, always present, released at `:209` without replacing the instance. |
| Collapse; `BootstrapCollapseInterface`, `src/browser/types.ts:621` | `readonly hold: VeneerHoldInterface` | Return eager `#hold` at `src/browser/bootstrap/BootstrapCollapse.ts:29`; preserve the same object through restore and destruction. |
| Tab; `BootstrapTabInterface`, `src/browser/types.ts:888` | `readonly hold: VeneerHoldInterface` | Return eager `#hold` at `src/browser/bootstrap/BootstrapTab.ts:25`; preserve identity through release. |
| Swipe; `BootstrapSwipeInterface`, `src/browser/types.ts:2605` | `readonly hold: VeneerHoldInterface` | Return eager `#hold` at `src/browser/bootstrap/BootstrapSwipe.ts:11`; present even when touch binding is unsupported. |
| Lock; `BootstrapLockInterface`, `src/browser/types.ts:2346` | `readonly hold: VeneerHoldInterface` | Return eager `#hold` at `src/browser/bootstrap/BootstrapLock.ts:16`; present before acquisition and after release/destruction. Do not expose the document-wide owner store. |

The Veneer contracts need these singular getters:

| Owner and interface anchor | Getter contract | Source and lifetime |
| --- | --- | --- |
| Autocomplete; `VeneerAutocompleteInterface`, `src/browser/types.ts:3564` | `readonly choices: VeneerListboxInterface \| undefined` | Return `#listbox` at `src/browser/VeneerAutocomplete.ts:20`; created at `:52`. Absence is permitted during initialization/cleanup; destroy clears it at `:126`. Preserve the existing DOM `listbox` getter. |
| Combobox; `VeneerComboboxInterface`, `src/browser/types.ts:3697` | `readonly choices: VeneerListboxInterface \| undefined` | Return `#listbox` at `src/browser/VeneerCombobox.ts:49`; created at `:152`, cleared at `:303`. Preserve the native `control` and DOM `listbox` getters. |
| Palette; `VeneerPaletteInterface`, `src/browser/types.ts:3636` | `readonly choices: VeneerListboxInterface \| undefined` | Return `#listbox` at `src/browser/VeneerPalette.ts:50`; created at `:148`, cleared at `:214`. Palette's Modal is already public and needs no added getter. |
| Tagger; `VeneerTaggerInterface`, `src/browser/types.ts:3816` | `readonly choices: VeneerListboxInterface \| undefined` | Return `#listbox` at `src/browser/VeneerTagger.ts:37`; created at `:183`, cleared at `:389`. Use the same collaborator noun as the other listbox composites. |
| Follow; `VeneerFollowInterface`, `src/browser/types.ts:2699` | `readonly hold: VeneerHoldInterface` | Return eager `#hold` at `src/browser/VeneerFollow.ts:14`; preserve identity after release. |
| Confirm; `VeneerConfirmInterface`, `src/browser/types.ts:2669` | `readonly hold: VeneerHoldInterface \| undefined` | Return `#hold` at `src/browser/VeneerConfirm.ts:26`; absent while unarmed, assigned at `:140`, cleared at `:160`. Read the field without arming or allocating. |
| Toaster; `VeneerToasterInterface`, `src/browser/types.ts:2910` | `readonly hold: VeneerHoldInterface` | Return eager stack-level `#hold` at `src/browser/VeneerToaster.ts:25`; this is separate from each entry's Hold. Preserve its identity after release at `:182`. |

The collection-held capabilities also need access. Count these separately from singular fields:

| Owner and interface anchor | Getter contract | Exact projection and empty behavior |
| --- | --- | --- |
| Copier; `VeneerCopierInterface`, `src/browser/types.ts:2611` | `readonly alerts: ReadonlyMap<HTMLOutputElement, VeneerHoldInterface>` | Copy `#alerts` at `src/browser/VeneerCopier.ts:31`, retaining output keys and Hold values. The map is empty before error feedback acquires holds and after cleanup. Acquisition is at `src/browser/VeneerCopier.ts:143`. |
| Copier; `src/browser/types.ts:2611` | `readonly buttons: ReadonlyMap<HTMLButtonElement, VeneerHoldInterface>` | Copy `#hooks` at `src/browser/VeneerCopier.ts:32`, retaining button keys and Hold values. Empty before successful button feedback and after restoration. Do not expose the timer map beside it. |
| Toaster; `src/browser/types.ts:2910` | `readonly toasts: ReadonlyMap<HTMLElement, BootstrapToastInterface>` | Derive `[node, entry.toast]` from `#entries` at `src/browser/VeneerToaster.ts:22`. Include retained queued and admitted entries, not unrelated registry incumbents. Entries are created in `#reconcile` at `src/browser/VeneerToaster.ts:186`; empty when none are managed and after destroy clears them at `:179`. |
| Toaster; `src/browser/types.ts:2910` | `readonly holds: ReadonlyMap<HTMLElement, VeneerHoldInterface>` | Derive `[node, entry.hold]` from the same entries. The same key population and empty behavior apply. Return neither `VeneerToasterEntry` records nor their timing/admission state (`src/browser/types.ts:2919`). |
| Table; `VeneerTableInterface`, `src/browser/types.ts:2988` | `readonly collapses: ReadonlyMap<HTMLElement, BootstrapCollapseInterface>` | For each tracked `#panels` key at `src/browser/VeneerTable.ts:30`, resolve `#collapses.component(panel)` and include only present instances. Include borrowed and created panel controllers, rather than only `#owned`; never construct while reading. Empty before tracking any detail panels and after teardown. Existing borrowing/creation occurs at `src/browser/VeneerTable.ts:183`; release at `:190` destroys only owned instances. |

Use `.map`, `.flatMap`, and `new Map` to derive collection snapshots. Do not add a second stored collection. No getter registers a collaborator with the scope, constructs one, changes its options, or transfers ownership. The migration must finish changing concrete `ComponentContext<BootstrapToast>` and `ComponentContext<BootstrapCollapse>` before these projections land (`src/browser/VeneerToaster.ts:19`, `src/browser/VeneerTable.ts:26`).

These collaborators already have access and require no duplicate getter:

- Palette's `modal: BootstrapModalInterface` exists in both contract and implementation (`src/browser/types.ts:3638`, `src/browser/VeneerPalette.ts:180`). Preserve its borrowed/created ownership distinction at `src/browser/VeneerPalette.ts:97` and `:219`.
- Hold's `attributes`, `classes`, and `styles` already return `VeneerHoldSlotInterface` (`src/browser/types.ts:2377`, `src/browser/VeneerHold.ts:75`, `src/browser/VeneerHold.ts:79`, `src/browser/VeneerHold.ts:83`).
- Form and Table already expose their document and binding interfaces (`src/browser/VeneerForm.ts:78`, `src/browser/VeneerForm.ts:81`, `src/browser/VeneerTable.ts:82`, `src/browser/VeneerTable.ts:85`). Import those contracts from their originating packages; add no Veneer re-export.

## Check support-class construction

All seven classes are constructible from values a consumer can hold. None falls under the scaffold exception for an owner-only constructor. Every interface is already exported from `src/browser/types.ts` and the browser barrel. The table lists absent names without treating absence as permission to create a wrapper.

| Support class | Interface and options | Construction and missing factory |
| --- | --- | --- |
| Backdrop | `BootstrapBackdropInterface`, `src/browser/types.ts:2316`; `BootstrapBackdropOptions`, `:2302` | Public constructor `(options = {})`, `src/browser/bootstrap/BootstrapBackdrop.ts:23`. `createBootstrapBackdrop` is absent. |
| Trap | `BootstrapTrapInterface`, `src/browser/types.ts:2336`; `BootstrapTrapOptions`, `:2330` | Public constructor `(element, options = {})`, `src/browser/bootstrap/BootstrapTrap.ts:24`. `createBootstrapTrap` is absent. |
| Lock | `BootstrapLockInterface`, `src/browser/types.ts:2346`; no `BootstrapLockOptions` | Public constructor `(root: Document = document)`, `src/browser/bootstrap/BootstrapLock.ts:22`. `createBootstrapLock` is absent. The existing configuration is a document argument, not a hidden options object. |
| Placement | `BootstrapPlacementInterface`, `src/browser/types.ts:2467`; `BootstrapPlacementOptions`, `:2485` | Public constructor `(options)`, `src/browser/bootstrap/BootstrapPlacement.ts:50`. `createBootstrapPlacement` is absent. Document its connected/same-document input requirement from `src/browser/types.ts:2479`. |
| Swipe | `BootstrapSwipeInterface`, `src/browser/types.ts:2605`; `BootstrapSwipeOptions`, `:2587` | Public constructor `(element, options = {})`, `src/browser/bootstrap/BootstrapSwipe.ts:18`. `createBootstrapSwipe` is absent. |
| Hold | `VeneerHoldInterface`, `src/browser/types.ts:2377`; no `VeneerHoldOptions` | Public no-argument constructor, `src/browser/VeneerHold.ts:25`. `createVeneerHold` is absent. There is no configurable behavior needing an empty options interface. |
| Listbox | `VeneerListboxInterface`, `src/browser/types.ts:3499`; `VeneerListboxOptions`, `:3460`; `VeneerListboxAnatomy`, `:3334` | Public constructor `(anatomy, options)`, `src/browser/VeneerListbox.ts:50`. `createVeneerListbox` is absent. Its anatomy and callbacks are already consumer-visible. |

Stop the factory-addition subcategory at the wrapper rule: “Delete one-line delegates, pass-through factories, rename-only helpers/getters, compatibility aliases, and wrappers around semantically identical platform or declared-dependency primitives.” (`../scaffold/.claude/rules/architecture.md:165`). A factory that only returns one of these constructors would add no behavior, ownership, or materially narrower contract. Keep direct construction as the implemented public path; do not manufacture scope registration, an options bag, or validation merely to justify a factory. This blocks seven convenience-wrapper additions, not exposure of the seven existing classes. The rest of the inventory proceeds.

Keep the two absent options names absent: Lock already accepts its document, and Hold has no options. Their absence hides no declaration. Both missing options names and all seven absent factory names were included in the fleet-name scan and had no guide claim or browser-barrel collision. If a later brief explicitly overrides the wrapper rule or assigns a substantive construction contract, its factories belong in `src/browser/factories.ts` and its types in `src/browser/types.ts`; that is not a dependency of this export work.

## Publish reusable Sass modules

No member in either source face has a leading `-` or `_` privacy prefix. A leading underscore on a partial filename is not a private Sass member. Most members are already public to a direct `@use` of their module; `@use` in an index does not forward those members to users of that index. The manifest publishes the compilation entries, not named helper/data entries (`package.json:53`, `package.json:55`, `package.json:57`; `src/styles/index.scss:1`, `src/bootstrap/index.scss:1`).

The files are already packaged by `package.json:18` and `:19`. Do not claim every deep load fails: the installed Sass `NodePackageImporter` documents fallback to a package-relative file when no exports entry matches (`node_modules/sass/types/importer.d.ts:417`). Publish explicit paths so consumers do not depend on that fallback or on a resolver-specific deep import. Use `@use "pkg:@orkestrel/veneer/styles/scss/mixins" as veneer` with `NodePackageImporter`, and document bundler bare-specifier use separately. The installed primary declaration documents `sass` export conditions and full target filenames (`node_modules/sass/types/importer.d.ts:333`, `:383`).

Keep all member names in their owning module namespaces. Add no flattened `@forward ... as *` aggregator, and do not load or forward mixins from either compilation index: scaffold says “Never load `mixins` from `index.scss`.” (`../scaffold/.claude/rules/styles.md:33`). Direct public `@use` entries satisfy visibility without changing the sheet schedule.

### Veneer-authored functions and mixins

Every row preserves the member name. The public destination is `@orkestrel/veneer/styles/scss/mixins`. Existing consumers continue using the same declarations rather than copied implementations.

| Member | Kind and purpose | Source |
| --- | --- | --- |
| `channels` | Function; emits RGB companion channels. | `src/styles/_mixins.scss:8` |
| `linear-channel` | Function; converts an sRGB channel to linear light. | `src/styles/_mixins.scss:13` |
| `relative-luminance` | Function; computes opaque color luminance. | `src/styles/_mixins.scss:22` |
| `contrast-ratio` | Function; compares foreground and background luminance. | `src/styles/_mixins.scss:28` |
| `blend` | Function; blends colors with rounded emitted channels. | `src/styles/_mixins.scss:36` |
| `require-key` | Function; reads a required map key or raises a named Sass error. | `src/styles/_mixins.scss:46` |
| `format-ratio` | Function; truncates a ratio for diagnostics. | `src/styles/_mixins.scss:53` |
| `require-contrast` | Function; returns an ink only when its contrast clears the bar. | `src/styles/_mixins.scss:58` |
| `pick-ink` | Function; chooses the first sufficient or best available ink. | `src/styles/_mixins.scss:68` |
| `composite-ratio` | Function; measures a potentially translucent ink on a surface. | `src/styles/_mixins.scss:84` |
| `step` | Function; finds the first blend step meeting all supplied bars. | `src/styles/_mixins.scss:94` |
| `button-states` | Function; derives button hover, active, and focus values. | `src/styles/_mixins.scss:126` |
| `table-states` | Function; derives table ink and surface variants. | `src/styles/_mixins.scss:149` |
| `hex` | Function; returns six lowercase color digits for data URIs. | `src/styles/_mixins.scss:166` |
| `valid-icon` | Function; emits a colored validation check URI. | `src/styles/_mixins.scss:181` |
| `invalid-icon` | Function; emits a colored validation failure URI. | `src/styles/_mixins.scss:186` |
| `icon` | Function; emits a named glyph URI from the icon map. | `src/styles/_mixins.scss:212` |
| `paint-tokens` | Function; derives the Veneer paint-token map. | `src/styles/_mixins.scss:220` |
| `defaults` | Mixin; emits zero-specificity root defaults in the theme layer. | `src/styles/_mixins.scss:260` |
| `retune` | Mixin; emits scoped light/dark theme token maps. | `src/styles/_mixins.scss:270` |
| `reduced-motion` | Mixin; wraps reduced-motion declarations. | `src/styles/_mixins.scss:291` |
| `transition` | Mixin; emits a transition and its reduced-motion cancellation. | `src/styles/_mixins.scss:297` |
| `mark` | Mixin; emits the inline disclosure-mark box. | `src/styles/_mixins.scss:309` |
| `chevron` | Mixin; emits the common border chevron. | `src/styles/_mixins.scss:331` |
| `ring` | Mixin; emits the focus ring and forced-colors fallback. | `src/styles/_mixins.scss:342` |
| `meter-fill` | Function; selects a meter's solid or emphasis color. Move to `_mixins.scss`. | `src/styles/elements/_meter.scss:7` |
| `meter-fills` | Mixin; emits meter state selectors for a scope and mode. Move to `_mixins.scss`. | `src/styles/elements/_meter.scss:36` |

Move the existing meter function, mixin, and their `$meter-states` map together into `_mixins.scss`. Change `_meter.scss` to use those declarations and keep its output calls in place. This centralizes existing callable behavior; it does not create a one-caller abstraction. `_mixins.scss` already loads `sass:map`, so the moved implementation adds no dependency cycle. Keep it free of top-level CSS (`src/styles/_mixins.scss:3`, `src/styles/elements/_meter.scss:58`, `../scaffold/.claude/rules/styles.md:15`).

### Veneer-authored module variables

These are the complete top-level variable members. A row groups one module's names but cites each declaration. Preserve their names and values. Public read access does not require changing them to `!default`; changing configurability is a separate behavior change. Computed variables remain computed, rather than becoming alternate configuration inputs.

| Module and public subpath suffix | Variables and purposes | Action |
| --- | --- | --- |
| `_mixins.scss`; `styles/scss/mixins` | `$icons`, glyph map (`src/styles/_mixins.scss:192`). | Expose with the callables; preserve the glyph license notice. |
| `_variants.scss`; `styles/scss/variants` | `$black` (`src/styles/_variants.scss:8`) and `$white` (`:9`), contrast inks; `$shade` (`:10`) and `$tint` (`:17`), button shifts; `$variants` (`:24`), per-color source values; `$table-inks` (`:74`), candidate inks; `$roles` (`:77`), derived paint roles. | Publish the CSS-free module. Preserve derived-role validation and existing literal values. |
| `themes/_one-half.scss`; `styles/themes/scss/one-half` | `$light` (`src/styles/themes/_one-half.scss:9`) and `$dark` (`:26`), palettes; `$modes` (`:47`), per-mode decisions; `$hues` (`:76`), role-to-hue mapping; `$neutral` (`:85`), neutral keys; `$navbar-alpha` (`:88`), link opacity; `$focus-ring-opacity` (`:93`) and `$focus-border-tint` (`:94`), focus formulas; `$maps` (`:96`), derived complete theme maps. | Publish direct access. Loading this module also emits its theme CSS; do not describe it as CSS-free. |
| `elements/_controls.scss`; `styles/scss/elements/controls` | `$components` (`src/styles/elements/_controls.scss:8`), excluded component classes; `$exclusions` (`:38`), derived selector list; `$button` (`:51`), button selector; `$fields` (`:52`), field selector members; `$field` (`:58`), derived combined field selector; `$padding` (`:59`), common padding base. | Publish direct access with the module's element CSS side effect. |
| `elements/_meter.scss`; destination `styles/scss/mixins` | `$meter-states`, state/color/mode table (`src/styles/elements/_meter.scss:14`). | Move with the meter callables into `_mixins.scss`; no separate meter-member entry is needed. |
| `composables/_drag.scss`; `styles/scss/composables/drag` | `$color`, insertion line fallback (`src/styles/composables/_drag.scss:4`); `$edges`, physical-edge mapping (`:7`). | Publish direct access; loading emits drag CSS. |
| `composables/_expand.scss`; `styles/scss/composables/expand` | `$toggle`, row expansion control selector (`src/styles/composables/_expand.scss:3`); `$detail`, detail-cell selector (`:5`). | Publish direct access; loading emits expansion CSS. |
| `composables/_resizer.scss`; `styles/scss/composables/resizer` | `$separator`, handle selector (`src/styles/composables/_resizer.scss:3`); `$disabled`, disabled handle selector (`:4`). | Publish direct access; loading emits resizer CSS. |
| `composables/_sort.scss`; `styles/scss/composables/sort` | `$stroke`, sort-mark stroke calculation (`src/styles/composables/_sort.scss:3`). | Publish direct access; loading emits sort CSS. |
| `surfaces/_listbox.scss`; `styles/scss/surfaces/listbox` | `$height`, popup default height (`src/styles/surfaces/_listbox.scss:6`); `$short`, short-viewport breakpoint (`:10`). | Publish direct access; loading emits listbox geometry. |
| `utilities/_overflow.scss`; `styles/scss/utilities/overflow` | `$overflow-values`, supported values (`src/styles/utilities/_overflow.scss:6`); `$overflow-properties`, property/class mapping (`:7`). | Publish direct access; loading emits responsive overflow utilities. |
| `utilities/_sizing.scss`; `styles/scss/utilities/sizing` | `$viewport-heights`, small-viewport height scale (`src/styles/utilities/_sizing.scss:6`). | Publish direct access; loading emits sizing utilities. |

### Recreation members and upstream privacy

The recreation is an authored Sass implementation whose compiled output has a Bootstrap fidelity contract; its source is not a byte-copy of Bootstrap's Sass. The guide expressly defines the drop-in comparison after a Sass round trip (`guides/veneer.md:3555`). Do not misclassify Veneer's recreation helpers as upstream private Sass. The recreation's member inventory is:

| Module | Members and purpose | Public surface and fidelity decision |
| --- | --- | --- |
| `_mixins.scss` | `$layered`, output switch (`src/bootstrap/_mixins.scss:6`); `reboot`, reset wrapper (`:8`); `layer`, framework-layer emitter (`:14`); `utility`, map-driven utility emitter (`:24`); `unlayer`, ordered important-declaration emitter (`:79`). | Add `bootstrap/scss/mixins`; public direct `@use`, no source change. Configure `$layered` before any module loads mixins. |
| `_tokens.scss` | `$layered`, compilation switch (`src/bootstrap/_tokens.scss:2`). | Already public through `@forward 'tokens' show $layered` at `src/bootstrap/index.scss:1`. Keep that route and configuration order. This and the mixins switch are separate declarations coordinated by `src/bootstrap/_tokens.scss:3`. |
| `_maps.scss` | `$grays` (`src/bootstrap/_maps.scss:2`), `$colors` (`:14`), `$theme-colors` (`:31`), `$theme-colors-text` (`:42`), `$theme-colors-bg-subtle` (`:53`), `$theme-colors-border-subtle` (`:64`), `$grid-breakpoints` (`:75`), `$breakpoint-tokens` (`:84`), `$container-max-widths` (`:93`), `$spacers` (`:101`), `$border-widths` (`:110`), `$font-sizes` (`:118`), `$display-font-sizes` (`:127`), `$position-values` (`:136`), `$aspect-ratios` (`:142`), `$zindex-levels` (`:149`). | Add `bootstrap/scss/maps`; CSS-free map access, retaining upstream names and `!default`. This remains the sole recreation module that Veneer's styles may load (`guides/veneer.md:3799`). |
| `_utilities.scss` | `$utilities`, utility definitions (`src/bootstrap/_utilities.scss:6`); `$breakpoints`, emission passes (`:1035`). | Add `bootstrap/scss/utilities`; loading emits the utility sheet. Preserve values, iteration order, fallbacks, and layered/unlayered emission. |

No recreation-private member requires a visibility rename. Keep these upstream-private members untouched in the installed dependency, outside the source census: `_assert-ascending` (`node_modules/bootstrap/scss/_functions.scss:7`), `_assert-starts-at-zero` (`:25`), `$_luminance-list` (`:151`), `_rfs-media-query` (`node_modules/bootstrap/scss/vendor/_rfs.scss:122`), `_rfs-rule` (`:143`), and `_rfs-media-query-rule` (`:163`). Do not copy or rename them into Veneer to manufacture an export. The source contract preserves Bootstrap values, selector contexts, and declaration order (`ROADMAP.md:93`, `ROADMAP.md:221`, `../scaffold/.claude/rules/styles.md:50`).

### Add exact package routes

Add the following keys under `package.json`'s `exports` beside its existing Sass entries at `package.json:53`. For each key use `{ "sass": "TARGET", "default": "TARGET" }`, in that order, so Sass has its explicit condition and bundler consumers retain a matching fallback. Keep all existing compilation entries unchanged. Every target is already included by the existing SCSS file globs; no build output or runtime dependency is needed.

| Export key | Target |
| --- | --- |
| `./styles/scss/mixins` | `./src/styles/_mixins.scss` |
| `./styles/scss/variants` | `./src/styles/_variants.scss` |
| `./styles/themes/scss/one-half` | `./src/styles/themes/_one-half.scss` |
| `./styles/scss/elements/controls` | `./src/styles/elements/_controls.scss` |
| `./styles/scss/composables/drag` | `./src/styles/composables/_drag.scss` |
| `./styles/scss/composables/expand` | `./src/styles/composables/_expand.scss` |
| `./styles/scss/composables/resizer` | `./src/styles/composables/_resizer.scss` |
| `./styles/scss/composables/sort` | `./src/styles/composables/_sort.scss` |
| `./styles/scss/surfaces/listbox` | `./src/styles/surfaces/_listbox.scss` |
| `./styles/scss/utilities/overflow` | `./src/styles/utilities/_overflow.scss` |
| `./styles/scss/utilities/sizing` | `./src/styles/utilities/_sizing.scss` |
| `./bootstrap/scss/mixins` | `./src/bootstrap/_mixins.scss` |
| `./bootstrap/scss/maps` | `./src/bootstrap/_maps.scss` |
| `./bootstrap/scss/utilities` | `./src/bootstrap/_utilities.scss` |

These are module routes, not extra CSS compilation barrels. The source locations and member ownership for every route are in the preceding inventory. The names remain namespaced, so `$light`, `$dark`, `$color`, `$height`, and `$layered` do not collide. Do not merge the two faces' mixins. Do not add a source import of Bootstrap's npm package; only consumers and tests exercise package-specifier imports (`guides/veneer.md:3799`).

## Retain encapsulated state

No existing top-level TypeScript declaration in this source population must be unexported. Scaffold's owner-only-class exception has no matching support class here; each constructor accepts public values, and every support interface already appears in the public surface (`../scaffold/.claude/rules/architecture.md:284`). The exceptions that matter are dependency re-exports, pass-through factory additions, and fidelity-changing Sass edits, as ruled earlier.

Keep the following state private. Exposing an exported type describing a record does not require handing consumers the mutable live record:

| State retained behind `#` | Reason and source |
| --- | --- |
| Shared owner/identity stores | Holds, locks, traps, tip hosts, and scope identity coordinate unrelated instances. Public mutation would bypass release and identity invariants: `src/browser/VeneerHold.ts:18`, `src/browser/bootstrap/BootstrapLock.ts:13`, `src/browser/bootstrap/BootstrapTrap.ts:12`, `src/browser/bootstrap/BootstrapTip.ts:40`, `src/browser/Veneer.ts:21`. |
| Ownership contexts and registry facades | `#context`, `#scoped`, and cross-kind contexts are routing/ownership plumbing, not hidden child engines. Plugins already receive the registry contract; do not expose another registration path or change scope semantics in this unit: `src/browser/Veneer.ts:27`, `:44`, `:55`, `src/browser/VeneerTable.ts:26`, `src/browser/VeneerToaster.ts:19`. Expose the composed instances through the listed getters instead. |
| Abort controllers, pending operations, timers, observers, and animation-frame handles | These implement cancellation and cleanup; exposing them would let a caller abort part of an engine outside its lifecycle. Representative owners: `src/browser/bootstrap/BootstrapTip.ts:46`, `:58`, `src/browser/bootstrap/BootstrapToast.ts:28`, `src/browser/VeneerCopier.ts:33`, `src/browser/VeneerToaster.ts:27`, `src/browser/VeneerTree.ts:32`. |
| Restoration snapshots, node labels, classes, and applied values | These are rollback state, not reusable capabilities: `src/browser/bootstrap/BootstrapPlacement.ts:42`, `src/browser/VeneerHold.ts:19`, `src/browser/VeneerCopier.ts:23`, `src/browser/VeneerCombobox.ts:52`, `src/browser/VeneerForm.ts:27`, `src/browser/VeneerTable.ts:29`. |
| Toast admission, budget, announcement, and seen/clone bookkeeping | The getter projections expose `toast` and `hold`, not the timing/admission entry: `src/browser/types.ts:2919`, `src/browser/VeneerToaster.ts:22`, `:23`, `:24`, `:31`. |
| Drag peers and gesture/session records | `#hover` and `#visitor` select transient peers in an interaction; they are not owned child capabilities. Preserve the drag API and session invariants: `src/browser/VeneerDrag.ts:25`, `:49`, `:50`. The same state distinction covers resizer/splitter gestures (`src/browser/VeneerResizer.ts:37`, `src/browser/VeneerSplitter.ts:34`). |
| Caller-local Sass scratch values | Function parameters, temporary ratios, loop keys, accumulators, and selector-local variables do not exist as reusable module members. Keep calculations inside their functions/mixins/blocks (`src/styles/_mixins.scss:14`, `:95`, `:221`, `src/styles/themes/_one-half.scss:98`, `src/bootstrap/_mixins.scss:25`). |

Do not expose DOM nodes a second time merely because the node is in a private field. Existing anatomy getters already carry the public DOM contract. Do not extract stateful private methods into free helpers to satisfy an export count; the law keeps instance-bound orchestration and an engine's defining algorithm on the class (`../scaffold/.claude/rules/architecture.md:180`).

## Execute after the Bootstrap interface migration

The following ordered units are the implementation work list. Every unit starts after the accepted migration and its foundation proofs. The source line references in this report identify the pre-migration reading; use the named symbols when the migration moves a line. No unit edits scaffold-owned files. Shared `types.ts`, guide, and package/test-infrastructure edits are serial ownership, never concurrent writes.

1. **Add singular collaborator contracts and implementations.** Own `src/browser/types.ts`; `src/browser/bootstrap/BootstrapModal.ts`, `BootstrapOffcanvas.ts`, `BootstrapDropdown.ts`, `BootstrapTip.ts`, `BootstrapCarousel.ts`, `BootstrapCollapse.ts`, `BootstrapTab.ts`, `BootstrapSwipe.ts`, and `BootstrapLock.ts`; `src/browser/VeneerAutocomplete.ts`, `VeneerCombobox.ts`, `VeneerPalette.ts`, `VeneerTagger.ts`, `VeneerFollow.ts`, `VeneerConfirm.ts`, and `VeneerToaster.ts`; their corresponding existing files under `tests/src/browser/`; and the corresponding interface/property prose in `guides/veneer.md`. Add exactly the 21 singular getters listed earlier. Type fields as their interfaces when only interface behavior is used; retain concrete construction imports. Add complete property TSDoc and document identity, absence, and borrowed lifetime. Keep `plugins.ts` and scope registration unchanged. The narrow proofs belong in each existing owner test, for example `tests/src/browser/bootstrap/BootstrapModal.test.ts:1`, `tests/src/browser/bootstrap/BootstrapDropdown.test.ts:1`, and `tests/src/browser/VeneerConfirm.test.ts:1`. Exercise eager identity before show, optional absence, dynamic replacement, cleared versus retained post-destroy fields, and unchanged parent cleanup. Use real collaborator behavior and DOM effects to prove access reaches the parent's object, rather than only asserting a getter exists. Retain the full Collapse file's existing transcript assertions; its known full-file baseline issue must be reported separately, not weakened.
2. **Expose collection-held collaborators.** After unit 1, own `src/browser/types.ts`, `src/browser/VeneerCopier.ts`, `src/browser/VeneerToaster.ts`, `src/browser/VeneerTable.ts`, their three mirrored tests, and their guide contract rows. Add exactly the 5 map getters. Prove empty populations, real retained instance identity, queued Toaster entries, Copier hold acquisition/restoration, and both borrowed and owned Table collapses. Prove snapshots are detached: narrow a returned snapshot with `instanceof Map`, clear that snapshot, and confirm a fresh getter result still contains the managed collaborators and parent cleanup still reaches them. Also retain a snapshot while the engine changes membership and confirm the snapshot stays stable. Prove parent destruction still distinguishes borrowed and owned controllers. Narrow files are `tests/src/browser/VeneerCopier.test.ts:1`, `tests/src/browser/VeneerToaster.test.ts:1`, and `tests/src/browser/VeneerTable.test.ts:1`; compose the getters with their engines in `tests/src/browser/integration.test.ts:1` only where a cross-owner assertion needs it.
3. **Centralize and publish the Sass members.** Own `src/styles/_mixins.scss`, `src/styles/elements/_meter.scss`, `package.json`, `tests/conformance.test.ts`, `tests/setupServer.ts` and its mirrored proof if a shared compilation helper is needed, `tests/fixtures/styles/` fixtures added for the public Sass imports, and `guides/veneer.md`. Move only the three existing meter members; update `_meter.scss` to use them. Add the 14 explicit package entries. Preserve every other source member name, value, CSS side effect, and recreation file. In the existing conformance suite, add public-entry inventory cases using Sass `meta.module-functions`, `meta.module-mixins`, and `meta.module-variables`, with expected named membership from this inventory; execute representative callables, including missing-key/error cases, rather than testing discovery alone. Check that public mixins/maps/variants imports emit no CSS, that direct emission-module imports retain their expected CSS, and that the full meter sheet is unchanged. Preserve the existing Bootstrap switch and module-cycle cases (`tests/conformance.test.ts:451`, `:479`, `:525`), map population case (`:706`), and paint arithmetic/error cases (`:878`). Verify both plain and layered recreation equality through the existing conformance cases at `tests/conformance.test.ts:437` and `:649`, and the priority-sequence proof at `tests/src/bootstrap/index.test.ts:542`, at the scheduled verifier boundary.
4. **Prove the supported consumer surface and finish parity.** Own `tests/distribution.test.ts`, `tests/guides.test.ts`, relevant shared setup/fixtures, and final `guides/veneer.md` edits. Add a packed-consumer Sass case using the installed package, `NodePackageImporter`, and every explicit route, plus a Vite bare-specifier sample for the documented bundler path. The existing distribution proof already imports both Sass and Vite (`tests/distribution.test.ts:28`). Prove typed consumers reach all getter contracts from `@orkestrel/veneer/browser` without concrete-class assertions, and can construct the seven support classes from their public constructor inputs. Keep the absence of redundant factories/options explicit in the guide; do not create a skipped proof for them. Finish the existing direct/barrel/documented parity and interface contract proofs (`tests/guides.test.ts:73`, `:81`, `:105`). Preserve Bootstrap's published compilation proof and the package graph boundary rather than replacing either with a source-only import.

For a touched browser file, the narrow command is `npx vitest run --config vite.config.ts --project src:browser tests/src/browser/<file>.test.ts`; Bootstrap files use the `bootstrap/` child path. Run the applicable scoped type check first, then touched files and the touched project/check boundary required by scaffold. For conformance, use `npx vitest run --config vite.config.ts --project conformance tests/conformance.test.ts` with a named-case filter during implementation; use `npm run test:guides` for parity. The distribution proof runs only in its scheduled isolated phase, not alongside writing or browser lanes (`package.json:82`, `package.json:99`, `package.json:101`, `package.json:120`). A verifier owns project and later integrated gates, with only one Vitest process on this host (`ROADMAP.md:144`).

The independent review attacks getter identity/absence, collection encapsulation, unchanged ownership, every Sass route, and unchanged Bootstrap output. It does not reopen accepted Bootstrap mechanics or add scope discovery for support objects. This research lane ran none of the proposed verification commands and wrote only this report.
