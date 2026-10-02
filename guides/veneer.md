# Veneer

> Bootstrap 5.3.8 contracts on Veneer's own CSS and JavaScript

## Install

Install the package with npm:

```sh
npm install @orkestrel/veneer
```

The package publishes the token and class name registries, the stylesheet cascade contract, the
Bootstrap sheet, and the Tailwind compatibility sheet. The Veneer styles, browser engine, and Vue
composables follow the sequence the roadmap sets; see the [Roadmap](../ROADMAP.md). Each published surface has its own
section in this guide, and the Composition section states how the sheets combine.

## Surface

### Core

Import the registries and their types from `@orkestrel/veneer`:

| Name           | Kind  | Summary                                                                                                               |
| -------------- | ----- | --------------------------------------------------------------------------------------------------------------------- |
| `TOKEN_NAMES`  | const | Names custom properties by joining each key path with hyphens after its group prefix, omitting a terminal `base` key. |
| `TokenMap`     | type  | Describes the grouped tree of custom-property names the registry pins.                                                |
| `TokenName`    | type  | Names one custom property the registry pins.                                                                          |
| `RegistryLeaf` | type  | Reduces a registry group to the union of names at its leaves.                                                         |
| `CLASS_NAMES`  | const | Names classes by face, category, and hyphen segments, omitting a terminal `base` key.                                 |
| `ClassMap`     | type  | Describes the frozen tree of class names keyed by face, category, and hyphen segments.                                |
| `ClassName`    | type  | Names one class declared in a style-rule selector, including compound-only names.                                     |

Both registries hold names, not CSS values: a `TOKEN_NAMES` member states that Bootstrap 5.3.8's
bundled CSS declares the custom property, and a `CLASS_NAMES` member states that a style-rule
selector in that CSS reacts to the class name. The browser and Vue entry points export no symbols.

## Methods

The core entry exposes the token and class registries without public methods, as the
`exports only the Bootstrap registries with names keyed by their segments` case pins; see the
[core proofs](../tests/src/core/index.test.ts).

## Examples

Read Bootstrap token names from their key paths:

```ts
import { TOKEN_NAMES } from '@orkestrel/veneer'

TOKEN_NAMES.bootstrap.primary.base // '--bs-primary'
TOKEN_NAMES.bootstrap.primary.bg.subtle // '--bs-primary-bg-subtle'
TOKEN_NAMES.bootstrap.btn.padding.x // '--bs-btn-padding-x'
```

Read Bootstrap class names from their face, category, and key path:

```ts
import { CLASS_NAMES } from '@orkestrel/veneer'

CLASS_NAMES.bootstrap.components.btn.base // 'btn'
CLASS_NAMES.bootstrap.components.btn.primary // 'btn-primary'
CLASS_NAMES.bootstrap.utilities.d.md.none // 'd-md-none'
CLASS_NAMES.bootstrap.modifiers.bg.opacity['50'] // 'bg-opacity-50'
CLASS_NAMES.bootstrap.composables.show // 'show'
CLASS_NAMES.bootstrap.utilities.lh.base.base // 'lh-base'
```

## Core entry

The `.` entry, imported as `@orkestrel/veneer`, ships the `TOKEN_NAMES` and `CLASS_NAMES` registries with their
`TokenMap`, `TokenName`, `ClassMap`, `ClassName`, and `RegistryLeaf` types, as the preceding Surface table
shows. The `bootstrap` group of `TOKEN_NAMES` holds every distinct `--bs-*` name Bootstrap 5.3.8's
bundled CSS declares in root, theme, and component rules, excluding names read only through a
`var()` fallback. Both registries hold names, not CSS values, so the entry ships no sheet, writes no
cascade layer, and has no override path. The `exports only the Bootstrap registries with names keyed by their segments`
case pins the entry; see the [core proofs](../tests/src/core/index.test.ts). The
`pins every Bootstrap registry leaf to the inventory both ways` and
`pins every Bootstrap registry leaf to the built sheet both ways` cases pin every registry leaf
to the committed inventory and the built sheet, and `pins the root subset separately` checks
root membership independently; see the
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The `bootstrap` face of `CLASS_NAMES` holds every class name a style-rule selector of Bootstrap
5.3.8's bundled CSS reacts to, compound-only names included, such as `collapsed` and
`accordion-flush`: 2025 names, as the `reads the committed class census under the category law`
case pins; see the [setup proofs](../tests/setup.test.ts). A keyframe frame is not a selector, and
a name the engine writes that no rule declares, such as `modal-open` or the toast `hide`, is not a
member. Keys run face, then category, then the hyphen segments of the name. A numeric or digit-led segment is a quoted key. A name that another name in its category subtree extends by a hyphen segment sits under a terminal `base` key, which adds nothing, so `components.btn.base` is `btn`; a name whose own last segment is `base` writes it twice, so `utilities.lh.base.base` is `lh-base`. The category law files a name by its specificity: a modifier specific to a component is a variant and stays with the component, while a general one does not, so `btn-primary` is a component beneath `btn` and `bg-primary`, general to any background, is a utility; an engine state specific to a component, especially in its name, stays with that component, so `bs-tooltip-auto` is a component beneath `bs.tooltip`, while a general engine-set name such as `show`, `active`, `fade`, or `collapsing` is a composable. The first matching rule decides the category. A root is a name declared outside the utilities API that another declared name extends by a hyphen segment, such as `btn` or `accordion`; a root is a component even when the engine writes it, as `collapse` is, and a name that a root prefixes, or that the engine writes and that carries a root as a hyphen segment, such as `btn-primary`, `modal-static`, or `bs-popover-auto`, is a component beneath it; a utility that carries a root's name in a later segment, such as `d-table`, stays a utility. A name whose every rule declares custom properties only, such as `bg-opacity-50`, is a modifier. A name the engine adds, removes, toggles, or assigns, such as `show` or `collapsing`, is a composable. A name whose every site is in the utilities API, such as `d-md-none`, is a utility. Every other name, such as `h1`, is a component. A name with sites inside and outside the utilities API is refused, and Bootstrap 5.3.8 has none. The
`freezes every group and matches the declared inventory population` case pins every group of both
registries frozen and each registry's leaf count to the inventory; see the
[core proofs](../tests/src/core/index.test.ts). The
`pins every Bootstrap class leaf to the inventory both ways` and
`derives every Bootstrap class category and key path from the inventory` cases pin each leaf, its
category, and its key path to the committed inventory, and the
`pins every Bootstrap class leaf to the built sheet and the bundled sheet both ways` and
`reads every inventory class name from the built and the bundled sheets` cases pin the registry and
the inventory to the selectors of both sheets; see the
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts). The
`cites a class write at every engine fixture site and finds no written literal the fixture lacks`
case pins every committed engine write to the line of Bootstrap's JavaScript source that writes the name, one cited write per name, and finds no written `CLASS_NAME_*` literal, `className` default, or `bs-NAME-auto` template name the record lacks; see the
[conformance proofs](../tests/conformance.test.ts). A bundler that reads the ES entry drops the registry a consumer does not import, as the `drops the registry a packed consumer does not import` case pins; see the [distribution proofs](../tests/distribution.test.ts). A CommonJS consumer loads both registries.

## Browser entry

The `./browser` entry, imported as `@orkestrel/veneer/browser`, exports no symbol, as the
`has no starter exports` case pins; see the [browser proofs](../tests/src/browser/index.test.ts).
The browser engine chunk of the roadmap fills it without Bootstrap JavaScript. It ships no sheet,
writes no cascade layer, and has no override path.

## Vue entry

The `./vue` entry, imported as `@orkestrel/veneer/vue`, exports no symbol, as the
`has no starter exports` case pins; see the [Vue proofs](../tests/src/vue/index.test.ts).
You supply Vue: the Vue
chunk of the roadmap declares the `vue` package an optional peer dependency that only this entry reads, and
proves the `.` and `./browser` entries without Vue. It ships no sheet, writes no cascade layer, and
has no override path. The `does not re-export the browser entry public surface` and
`ships no vue package import` cases pin the entry; see the
[Vue proofs](../tests/src/vue/index.test.ts).

## Bootstrap sheet

The `./bootstrap` sheet is Veneer's recreation of Bootstrap 5.3.8 from one authored Sass source,
in a drop-in form and a built, lifted form. The
`configures the drop-in through the published barrel and defaults to the shared order` case pins
these forms; see the [conformance proofs](../tests/conformance.test.ts).

The drop-in form keeps every `!important` declaration in place, writes no layer, and compiles
byte-equal to `bootstrap.css` after one Sass round trip on each side. The
`proves link 1: the pure published drop-in matches bootstrap.css with value, importance, order, and media controls`
case pins this form.

The built sheet ships the lifted form: every normal declaration sits in the `bootstrap` layer, and
every `!important` declaration sits outside every layer. The
`enforces placement on the built sheet and real mixins and refuses layered importance` and
`matches important layer exceptions to the departure record in both directions` cases pin this
placement; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The lifted form keeps Bootstrap's order among the `!important` declarations, including rules that
Sass moves from an enclosing media block into separate media blocks after it. The
`recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
case pins this order.

A Sass round trip compiles CSS in Sass's compressed style, which drops ordinary comments and
whitespace and keeps the `/*!` license comment, every declaration, and every repeated declaration.
The `certifies the Sass round trip on comments, an empty property, and duplicate declarations` case
pins this round trip; see the [server setup proofs](../tests/setupServer.test.ts).

The drop-in comparison uses a changed value, a removed importance, a swapped rule pair, and a
changed media parameter as controls, in the
`proves link 1: the pure published drop-in matches bootstrap.css with value, importance, order, and media controls`
case.

Each partial and each utilities pass compares with the matching part of `bootstrap.css`. Each
partial compiles alone, and one compile of the utilities module is sliced at its media headers.
The `recreates the literal regions of %s` and `recreates the utilities pass %s` cases run these
comparisons; see the [conformance proofs](../tests/conformance.test.ts).

The compared side is one Sass compile of `bootstrap.css`, as the
`pins the bundled fixture to one Sass pass and detects a changed bundled value` case pins; see the
[conformance proofs](../tests/conformance.test.ts).

One Sass pass rewrites 16 of the 8214 statements in `bootstrap.css`: it unwraps 12 nested `calc()`
wrappers and drops 4 trailing spaces, as measured on 2026-10-01. The
`measures the one Sass pass over bootstrap.css as 16 of 8214 statements and detects a seventeenth`
case pins this measurement; see the [conformance proofs](../tests/conformance.test.ts).

In Chromium, the built sheet carries the same normal declarations in the same order, and the same
`!important` declarations in the same order, as `bootstrap.css` after one Sass pass, each with its
selector, property, value, and grouping context. Both sides read
`calc(1.5em + 0.5rem + var(--bs-border-width) * 2)` for the `min-height` property of the
`.form-control-sm` selector. The
`recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
case pins both sequences and the SHA-256 of the browser import to the same one-pass record, with a
changed value, a removed importance, a moved rule, a changed media boundary, and a
media-to-container change as controls; see the
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The built sheet keeps the bundled `@keyframes` rules, as the
`preserves bundled keyframe names, contexts, and frames and detects a deleted step` case pins; see
the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

Import the built sheet, the lifted form, from CSS:

```css
@import '@orkestrel/veneer/bootstrap';
```

Compile the drop-in form with the Sass compiler's `NodePackageImporter` in its `importers`
option, using the `pkg:` URL that the following packed package case proves:

```scss
@use 'pkg:@orkestrel/veneer/bootstrap/scss' with (
	$layered: false
);
```

The `pkg:` URL compiles from a packed install to a result that holds no `@layer` rule and equals
`bootstrap.css` after one round trip on each side. With only a `node_modules` load path and the
bare specifier, Sass reports `Can't find stylesheet`. The
`compiles the drop-in export through a package importer [requires the registry]` case pins both
readings; see the [distribution proofs](../tests/distribution.test.ts).

A bundler's Sass importer resolves the bare `@use '@orkestrel/veneer/bootstrap/scss'` form with
`$layered: false` from the packed install, and the result equals `bootstrap.css` after one round
trip on each side. The
`builds the bare drop-in export through Vite from a packed consumer [requires the registry]` case
pins this resolution; see the [distribution proofs](../tests/distribution.test.ts).

Omit the `with` clause to compile the lifted form that the built sheet ships. The
`./bootstrap/scss` barrel forwards the `$layered` variable from its tokens partial, so one `with`
clause configures the whole face. The
`configures the drop-in through the published barrel and defaults to the shared order` case pins
both facts.

The built sheet equals the default compile after one round trip on each side. The
`proves link 2 between the authored Sass compile and the built sheet with an appended-rule control`
case pins this equality; see the [conformance proofs](../tests/conformance.test.ts).

The lifted form opens with the following order statement, as the
`opens with the shared order and confines layer blocks to Bootstrap` case pins:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

In Chromium, that statement is the built sheet's first rule and its only layer statement, and no
layer block sits outside `bootstrap`, including no `base` block. The
`opens with the shared order and confines layer blocks to Bootstrap` case reads these facts.

Every `@keyframes` rule sits inside the `bootstrap` layer, and every `!important` declaration sits
outside every layer. The
`enforces placement on the built sheet and real mixins and refuses layered importance` case pins
the keyframes placement, and the
`matches important layer exceptions to the departure record in both directions` case pins the
importance placement; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

In the built file's text, only the `@charset "UTF-8";` line that Sass writes for non-ASCII text can
precede the order statement, as the
`proves link 2 between the authored Sass compile and the built sheet with an appended-rule control`
case pins.

The tokens partial carries the switch for both forms, as the
`compiles the drop-in fixture through the tokens switch without layers and keeps importance in place`
and
`compiles the layered fixture through the tokens switch with the shared order first and importance lifted in place`
cases pin on a sample partial; see the
[conformance proofs](../tests/conformance.test.ts).

Your overrides over the lifted sheet resolve as the following table states, and each row names the
case that pins it:

| Override                                                              | Result                                                 | Proof                                                                                                                                |
| --------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| An unlayered `!important` loaded later at equal or higher specificity | Wins, as in Bootstrap                                  | `resolves consumer overrides (consumer first: %s)` and `lets unlayered importance win at higher specificity (consumer first: %s)`    |
| A layered `!important` at any specificity                             | Wins in either load order                              | `lets layered importance win at lower specificity (consumer first: %s)`                                                              |
| A `--bs-*` token set unlayered or in `theme`                          | Wins; the `theme` declaration departs from the drop-in | `lets an unlayered root token beat Bootstrap (consumer first: %s)` and `lets a theme root token beat Bootstrap (consumer first: %s)` |
| A later rule inside `bootstrap` at equal importance and specificity   | Wins by source order, as in Bootstrap                  | `resolves source order inside bootstrap (consumer first: %s)` and `rejects a later bootstrap rule at lower specificity`              |
| An unlayered normal rule at any specificity                           | Wins; departs from the drop-in                         | `resolves consumer overrides (consumer first: %s)`                                                                                   |
| An unlayered `@keyframes spinner-border` loaded before the sheet      | Consumer frames win; departs from the drop-in          | `resolves an earlier unlayered spinner animation over the lifted sheet but not the drop-in`                                          |

The unlayered normal rule, the `theme` layer token, and the earlier unlayered keyframes rows
depart from the drop-in form, as their named cases pin. Under the built sheet, `getAnimations()`
and `effect.getKeyframes()` read `rotate(-360deg)` from the consumer frames; under the bundled
sheet, they read `rotate(360deg)` from Bootstrap. The
`resolves an earlier unlayered spinner animation over the lifted sheet but not the drop-in` case
pins both readings; see the [composition proofs](../tests/integration.test.ts).

Against the lifted fixture, a later unlayered `!important` rule on the `.d-flex` class takes its
`display` value. A layered `!important` rule on the `.grid` class wins in both orders, and an
unlayered `button` rule's `border-radius` value beats the `.btn` class rule in both orders. The
`resolves consumer overrides (consumer first: %s)` case loads a consumer sheet before and after
the lifted fixture to pin these readings; see the
[composition proofs](../tests/integration.test.ts).

Under Bootstrap's own unlayered sheet, specificity and source order decide the unlayered
normal-rule collision, as the same case pins.

The token row holds for both halves, unlayered and in the `theme` layer, as the
`lets an unlayered root token beat Bootstrap (consumer first: %s)` and
`lets a theme root token beat Bootstrap (consumer first: %s)` cases pin; see the
[composition proofs](../tests/integration.test.ts).

With no consumer rule loaded, the built sheet resolves Bootstrap's own collisions as
`bootstrap.css` after one Sass pass does. The navbar offcanvas resets, navbar collapse, responsive
offcanvas background, hidden helper with display utility, and text background helper with color
utility witnesses read the same computed values under both sheets, as the
`preserves Bootstrap resolution for $name` case pins. The general claim is a declaration-order
claim, which the
`recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
case pins; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The witnesses cover the `.navbar-expand-lg .offcanvas` and `.navbar-expand-lg .navbar-collapse`
elements at 991 px and 992 px viewport widths, the `.offcanvas-sm` background at 575 px and
576 px, the `.visually-hidden` helper with the `.d-block` utility, and the `.text-bg-primary`
helper with the `.text-white` utility. The `preserves Bootstrap resolution for $name` case also
asserts the viewport boundary with `matchMedia`, reads different bundled values across each
two-width witness, and detects an appended `!important` override of a read property; see the
[composition proofs](../tests/integration.test.ts).

## Departures

A departure is an `!important` declaration kept inside the `bootstrap` layer, named with its proof
in the Reason cell. This contract holds against the built sheet, and a recorded scratch exception
passes it, as the
`matches important layer exceptions to the departure record in both directions` case pins.

The Condition cell names the grouping context, such as `@media print`, or `all` outside grouping
rules, as the
`reads populated and empty departure tables and refuses missing or incomplete records` case pins;
see the [setup proofs](../tests/setup.test.ts).

A value, selector, or context departure is inadmissible in the Bootstrap sheet. The
`proves link 1: the pure published drop-in matches bootstrap.css with value, importance, order, and media controls`
and `recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
cases refuse it; see the [conformance proofs](../tests/conformance.test.ts) and
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The CSSOM precondition of link 3 holds, as the
`proves the link 3 precondition from the inventory: no rule declares one property at both priorities, so CSSOM's duplicate collapse cannot differ between the forms, and the 17 fallback groups sit within one priority`
case pins; see the [conformance proofs](../tests/conformance.test.ts).

Importance precedes layer order in the cascade. Bootstrap's order holds within each priority, as
the link 3 case pins, and the collision witnesses hold, as the
`preserves Bootstrap resolution for $name` case pins; see the
[composition proofs](../tests/integration.test.ts).

The record is empty for Bootstrap 5.3.8, as the
`matches important layer exceptions to the departure record in both directions` case pins:

| Selector | Property | Condition | Reason |
| -------- | -------- | --------- | ------ |

Every layered important declaration must have a row, and every row must name an important
declaration inside the `bootstrap` layer, as that case requires. A planted row and an unrecorded
declaration moved inside the layer fail their respective directions, and the recorded scratch
exception passes; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The `readDepartures` function reads backticked cells and closing pipes and refuses a second table,
as the `reads populated and empty departure tables and refuses missing or incomplete records` case
pins; see the [setup proofs](../tests/setup.test.ts).

## Additions

The Bootstrap sheet records no addition, because it holds no declaration that `bootstrap.css`
after one Sass pass lacks, and additions belong to the styles face that the Styles sheet section
describes. The
`recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
case reads no such declaration.

## Tailwind compatibility sheet

The `./tailwindcss` sheet ships only the compatibility changes that keep real Tailwind's styles
aligned with Bootstrap instead of fighting it. It recreates no Tailwind rule and re-exports no
Tailwind: you supply Tailwind, and the later Load real Tailwind section gives the recipe. The sheet
carries the order statement, one exclusion statement, and the preflight mirror in the `base` layer,
and no other rule. The
`ships its declared order and writes no foreign layer or Bootstrap declarations` case pins the
order statement as the first rule, the `base` layer as the only layer block and the home of every
declaration, and no `--bs-*` declaration; see the
[Tailwind compatibility proofs](../tests/src/tailwindcss/index.test.ts).

Import the built sheet from CSS:

```css
@import '@orkestrel/veneer/tailwindcss';
```

The exclusion takes effect only when Tailwind compiles the Veneer sheet inside your Tailwind
entry. A built sheet you link beside a separately compiled Tailwind sheet, or compile through
Sass, carries an `@source` statement the browser drops, so Tailwind's `collapse` rule hides
`.collapse.show` there.

Compile it from Sass:

```scss
@use '@orkestrel/veneer/tailwindcss/scss';
```

The sheet opens with the shared order statement:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

Directly after the order statement, one `@source not inline(...)` statement names every Bootstrap
class name, the 2025 members of the `CLASS_NAMES.bootstrap` group sorted by code unit. Real
Tailwind reads the statement and generates none of those names, so a Bootstrap class keeps
Bootstrap's rule. The
`excludes every Bootstrap name in one directive and exposes no source rule in CSSOM` case reads the
statement's names equal to the registry, with a dropped and an appended name as controls, and finds
no `@source` rule in the adopted sheet; see the
[Tailwind compatibility proofs](../tests/src/tailwindcss/index.test.ts). The
`pins the exclusion statement byte for byte directly after the order statement` case pins the same
25082-byte statement in the `_tokens.scss` partial and in the built sheet; see the
[conformance proofs](../tests/conformance.test.ts).

The statement names every Bootstrap class name, not only the names Tailwind generates by default,
because your `@theme` block or `@utility` rule can make Tailwind generate another Bootstrap name.
With a `--color-primary` token in an `@theme` block and an `@utility btn` rule, the recipe still
emits neither the `bg-primary` class nor the `btn` class and keeps the `px-8` class, as the
`excludes theme-generated and user-defined Bootstrap names` case pins; see the
[conformance proofs](../tests/conformance.test.ts).

The sheet declares no class name in a style-rule selector; the exclusion statement names classes
and is not a style rule. The `declares no class name` case reads an empty CSSOM class census, with a
planted `.btn` rule and a planted `.collapse` rule as controls; see the
[Tailwind compatibility proofs](../tests/src/tailwindcss/index.test.ts).

The preflight mirror in the `_reset.scss` partial repeats every normal declaration of Tailwind's
compiled preflight inside the `base` layer, in preflight's order, with every value replaced by
`revert`. An important declaration is never mirrored because a layered important declaration
outranks every unlayered one. The exemption table names preflight's `[hidden]` rule and its
departure: a `.d-*` utility on a hidden element shows nothing under the recipe. Under the recipe
the mirror follows preflight in the same layer and wins by source order. Its normal declarations
lose to every `bootstrap` layer rule and to every unlayered rule of yours. The
`pins the complete mirror after one Sass round trip with exemptions read both ways` case pins the
mirror to the record's preflight, with a dropped rule, a changed value, and an unnamed omission as
controls; see the [conformance proofs](../tests/conformance.test.ts). The
`keeps the thumbnail max-width beside a counter and lets an unlayered consumer win` case reads an
`.img-thumbnail` image keeping `max-width: 100%` beside a `revert` declaration in the `base` layer,
and an unlayered `img` rule winning with `50%`; see the
[composition proofs](../tests/integration.test.ts).

A `revert` value rolls back to the user origin, so a user style sheet, where the browser applies
one, supplies the value instead of the user-agent sheet. Every proof in this section runs without a
user style sheet.

The mirror omits only a declaration that the following exemption table names, and each row keeps
that preflight declaration in force. The table records the departure for Tailwind 4.3.3:

| Selector                                     | Property  | Condition | Reason                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------- | --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[hidden]:where(:not([hidden=until-found]))` | `display` |           | preflight's important declaration outranks Bootstrap's unlayered `[hidden]` and `.d-*` important rules whatever a mirrored value says, and a mirrored `revert` unhides every hidden element (Chromium reads `block`); kept, so a hidden element stays hidden under the recipe and a `.d-*` utility on a hidden element shows nothing where Bootstrap alone shows it |

The `pins the complete mirror after one Sass round trip with exemptions read both ways` case reads
the table in both directions: a planted `small` `font-size` row changes the expected mirror, and a
built mirror missing a declaration that no row names fails. Removing the `[hidden]` exemption
row makes the mirror collector refuse the important declaration. The
`keeps hidden elements hidden and records the display utility departure` case reads `none` on a
hidden element under the recipe and Bootstrap alone, `none` under the recipe against `flex` alone
on a hidden `.d-flex` element, and `block` with the important mirror restored; see the
[composition proofs](../tests/integration.test.ts). The
`reads only the unique preflight table and refuses malformed rows` case reads the cells as the
Departures table reads them and refuses a second table in this section; see the
[setup proofs](../tests/setup.test.ts).

A Tailwind utility or markup that relies on a preflight declaration does not receive it under the
recipe, because the mirror reverts that declaration. A bare `img` element computes
`display: inline` rather than preflight's `block`, and a bare `ul` element computes
`list-style-type: disc` rather than `none`, as lifted Bootstrap alone computes them. The
`restores bare images and lists to lifted Bootstrap and rejects a removed mirror` case pins both
readings, with the mirror removed as the control; see the
[composition proofs](../tests/integration.test.ts). Restore a declaration you rely on with your own
unlayered rule, which wins over the mirror. Veneer keeps a preflight declaration only through a row
in the exemption table, never by omitting preflight.

Your overrides over the sheet resolve as the following table states:

| Override                                    | Result                                        | Proof                                                                                                                                                    |
| ------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An unlayered normal rule at any specificity | Wins over every rule the sheet writes         | `lets an unlayered rule beat both faces (consumer position: %s)` and `keeps the thumbnail max-width beside a counter and lets an unlayered consumer win` |
| A rule in a layer later in the order        | Wins over an earlier layer at any specificity | `resolves the same cascade in all 24 sheet permutations`                                                                                                 |

## Styles sheet

The `./styles` sheet is Veneer's own layer: it records additions against the Bootstrap pin and
copies neither the Bootstrap cascade nor the Tailwind map. It can declare a Bootstrap class name to
record an addition, and that rule wins over Bootstrap's rule by layer order. The built sheet
carries no theme pack; import the `./styles/themes` sheet for packs. The sheet carries the order
statement, as the `ships its declared order and writes no foreign layer or Bootstrap declarations`
case pins; see the [styles proofs](../tests/src/styles/index.test.ts).

Import the built sheet from CSS:

```css
@import '@orkestrel/veneer/styles';
```

Compile it from Sass:

```scss
@use '@orkestrel/veneer/styles/scss';
```

The sheet opens with the shared order statement:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The sheet writes the `theme`, `reset`, `elements`, `components`, `surfaces`, `composables`,
`modifiers`, and `utilities` layers, and it never writes the `base` or `bootstrap` layer. The
`ships its declared order and writes no foreign layer or Bootstrap declarations` case pins the order
and the owned layers; see the [styles proofs](../tests/src/styles/index.test.ts). The
`ships the shared order with only theme blocks and no fabricated defaults` case pins that the built
`./styles` sheet carries no `data-vn-theme` selector; see the
[theme pack proofs](../tests/src/styles/themes/index.test.ts). The
`resolves the same cascade in all 24 sheet permutations` case pins that a `surfaces` rule wins over
a `bootstrap` rule on the same class in every load order.

Your overrides over the sheet resolve as the following table states:

| Override                                    | Result                                        | Proof                                                            |
| ------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| An unlayered normal rule at any specificity | Wins over every rule the sheet writes         | `lets an unlayered rule beat both faces (consumer position: %s)` |
| A rule in a layer later in the order        | Wins over an earlier layer at any specificity | `resolves the same cascade in all 24 sheet permutations`         |

## Theme packs

The `./styles/themes` sheet ships the theme packs, compiled apart from the `./styles` sheet. The
default pack answers the `data-vn-theme="default"` attribute and emits no declaration from its empty
light and dark maps, as the `ships the shared order with only theme blocks and no fabricated defaults`
case pins; see the [theme pack proofs](../tests/src/styles/themes/index.test.ts). Every pack is opt-in: set the
`data-vn-theme` attribute to a pack's name on an element to apply that pack to the element and its
subtree.

Import the built sheet from CSS:

```css
@import '@orkestrel/veneer/styles/themes';
```

Compile it from Sass:

```scss
@use '@orkestrel/veneer/styles/themes/scss';
```

The sheet opens with the shared order statement:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The sheet writes the `theme` layer alone. The `theme` layer follows the `bootstrap` layer, so a
pack's `--bs-*` value wins over Bootstrap's declaration on the same element by layer alone. The
`ships the shared order with only theme blocks and no fabricated defaults` case pins the order, the
single layer, and the empty default pack. The
`beats Bootstrap on a dark pack root by layer (pack first: %s)` case pins the layer win, and the
`loses to Bootstrap when the pack uses reset (pack first: %s)` case is its control; see the
[theme pack proofs](../tests/src/styles/themes/index.test.ts).

Inside a pack root, the pack follows the nearest `data-bs-theme` attribute, as the following list
states:

- A pack root takes the pack's light values, and a pack root that carries `data-bs-theme="dark"`
  takes its dark values. The `beats Bootstrap on a dark pack root by layer (pack first: %s)` case
  pins the dark root.
- A descendant with `data-bs-theme="dark"` takes the dark values, and a `data-bs-theme="light"`
  descendant inside it returns to the light values. The
  `resolves light, dark, and nested light islands (pack first: %s)` case pins both islands.
- A nested `data-vn-theme` element stops the outer pack's selectors. The boundary stops selectors,
  not inheritance: a token the inner pack omits inherits the outer pack's value, so every pack
  declares its complete defaults. The
  `stops selectors at a nested pack but keeps inheritance (pack first: %s)` case pins the limit.
- A pack root inside a dark ancestor carries its own `data-bs-theme="dark"` attribute, or it
  renders light, because the pack's light values sit on the pack root itself. The
  `requires dark on the pack root inside a dark ancestor (pack first: %s)` case pins the rule.
- An element that carries `data-bs-theme` outside every pack root receives Bootstrap's modes and no
  pack value. The `requires a pack opt-in (pack first: %s)` case pins the opt-in.

Your overrides over a pack resolve as the following table states:

| Override                                         | Result                                                   | Proof                                                                     |
| ------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| An unlayered token declaration                   | Wins over the pack value at any specificity              | `resolves consumer overrides (consumer first: %s)`                        |
| A nested `data-vn-theme` root                    | Stops the outer pack's selectors; omitted tokens inherit | `stops selectors at a nested pack but keeps inheritance (pack first: %s)` |
| A `data-bs-theme` attribute inside the pack root | Switches between the pack's light and dark values        | `resolves light, dark, and nested light islands (pack first: %s)`         |

A custom property is a normal declaration, so the unlayered row follows the unlayered normal row
the consumer case pins against the `bootstrap` layer; see the
[composition proofs](../tests/integration.test.ts).

## Composition

Every Veneer sheet opens with the same order statement. The first statement a page reads fixes the
order, and a later statement cannot move an existing layer, so whichever Veneer sheet loads first
fixes the order and the others add nothing. The
`resolves the same cascade in all 24 sheet permutations` case loads the Bootstrap, Tailwind
compatibility, styles, and theme pack sheets in every order and reads one layer order and one
resolved style; see the [composition proofs](../tests/integration.test.ts).

The order places each layer for a reason, as the following list states:

- The `theme` layer follows the `bootstrap` layer, so a theme pack retunes a `--bs-*` token on the
  element where Bootstrap declares it by layer alone.
- The `bootstrap` layer follows the `base` layer, so Bootstrap's reboot beats Tailwind's preflight.
- The `surfaces`, `composables`, and `modifiers` layers precede the `utilities` layer, so a
  single-property class still wins over state chrome.

A `@layer` statement can precede `@import` rules, so your entry sheet can open with the full order
statement before it imports anything; see
[CSS Cascading and Inheritance Level 5](https://www.w3.org/TR/css-cascade-5/#at-import).

### Load real Tailwind

When you load real Tailwind, write these three lines in your Tailwind entry, in this order:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
@import 'tailwindcss';
@import '@orkestrel/veneer/tailwindcss';
```

Each line keeps its place for the following reasons:

1. The literal order statement comes first, so Veneer's order fixes every layer before Tailwind's
   own `@layer theme, base, components, utilities;` statement, which then names existing layers
   and adds nothing.
2. The Tailwind import comes second, so preflight lands in the `base` layer ahead of the mirror.
3. The Veneer import comes last. Tailwind inlines it, applies its exclusion statement, and places
   its mirror after preflight inside the `base` layer, so the mirror wins by source order.

The compiled recipe places your order statement after Tailwind's `@layer properties;` prelude and
before Tailwind's statement, and its preflight precedes the mirror, as the
`places properties before the literal order and Tailwind order and preflight before the mirror`
case pins; see the [conformance proofs](../tests/conformance.test.ts).

Under the recipe Tailwind generates no Bootstrap class name as an exact candidate: a variant form
such as `md:mt-3` and an arbitrary form such as `mt-[1rem]` are other names and compile, and a
selector you author inside an `@utility` rule is kept as you wrote it, as the
`excludes exact candidates while preserving authored selectors and variant and arbitrary names`
case pins; see the [conformance proofs](../tests/conformance.test.ts). Tailwind still generates its
other utilities: the `px-8` class is emitted and the `mt-3` class is not, and stripping the exclusion
statement brings the `mt-3` class back, as the
`excludes Bootstrap candidates while retaining px-8 and rejects a stripped exclusion` case pins;
see the [conformance proofs](../tests/conformance.test.ts). In
Chromium, every shared name computes under lifted Bootstrap and the compiled recipe what lifted
Bootstrap alone computes, at every measured width, so the `mt-3` class keeps Bootstrap's 16 px top
margin instead of Tailwind's 12 px. The
`partitions every shared name, pins incompatible rows both ways, and restores every carrier under the recipe`
case pins these readings; see the [composition proofs](../tests/integration.test.ts).

An `@apply` rule of the exact excluded name (`@apply md:mt-3` compiles), such as `@apply mt-3`,
fails the compile with
Tailwind's error that the utility class has been explicitly disabled, and the same input compiles
without the Veneer import, as the `refuses apply of an explicitly excluded Bootstrap utility` case
pins; see the [conformance proofs](../tests/conformance.test.ts).

Tailwind prepends its `@layer properties;` prelude when a generated utility registers a custom
property: the recipe's compile opens with the prelude, and the same compile without the `ring` and
`translate-x-1` candidates opens without it, as the
`places properties before the literal order and Tailwind order and preflight before the mirror`
case pins. The `properties` layer, which carries the `@property` fallback for engines without
`@property` support, must stay first. Your literal statement follows the prelude, so the
`properties` layer stays first: in Chromium a `reset` rule's `2px` text indent beats a `properties`
rule's `1px` under the compiled recipe. Never link a separate Veneer sheet ahead of the compiled
Tailwind sheet: its order statement then precedes the prelude, the `properties` layer lands last,
and the same page reads `1px`, as the
`places properties below reset and rejects a separate Veneer sheet loaded first` case pins; see the
[composition proofs](../tests/integration.test.ts). Link the Bootstrap and styles sheets after the
compiled Tailwind sheet; their order statements then name existing layers and add nothing, as the
`resolves the same cascade in all 24 sheet permutations` case pins.

When you omit the literal order statement, Tailwind's statement follows the prelude instead, and
every Veneer layer Tailwind does not name, the `bootstrap` layer among them, lands after the
`utilities` layer. The omitted-line control of the
`places properties before the literal order and Tailwind order and preflight before the mirror`
case reads Tailwind's statement in that position, and the following Tailwind-first limit section
states the cascade that results.

### Tailwind-first limit

When Tailwind's own order statement loads before any Veneer statement, Tailwind's `theme`, `base`,
`components`, and `utilities` layers come first. The layers Tailwind does not name, `reset`,
`bootstrap`, `elements`, `surfaces`, `composables`, and `modifiers`, then land after the
`utilities` layer, so a Bootstrap or Veneer normal declaration beats a Tailwind utility. The
`reads 3px when a Tailwind order statement precedes every Veneer sheet` case pins the limit: a
`surfaces` rule's `3px` margin beats the `4px` margin of the `utilities` rule that the full order
resolves; see the [composition proofs](../tests/integration.test.ts).

## Compare Bootstrap and Tailwind

Veneer maps Tailwind 4.3.3 beside Bootstrap 5.3.8 so the two maps compare deterministically, and
nothing of the map or the comparison is exported. Both live in the `tests/fixtures/tailwindcss/`
folder, internal to the Tailwind surface and outside every package export, and the `src/core`
folder holds no Tailwind group: the `.` entry exports only the Bootstrap registries, as the
`exports only the Bootstrap registries with names keyed by their segments` case pins; see the
[core proofs](../tests/src/core/index.test.ts). Read the comparison in this section and in those
fixtures.

The map is the committed `oracle.min.json` record of what the installed `tailwindcss` package
generates: every listed class name with its generated CSS, the theme, the variants, Tailwind's
compiled preflight, and the compile result of every Bootstrap class name. Every read recomputes a
digest over the installed package tree and refuses a changed digest, version, or lockfile
integrity, as the `refuses a changed digest`, `refuses a changed version`, and
`refuses a changed integrity` cases pin; see the [server setup proofs](../tests/setupServer.test.ts).
The record equals a live projection of the installed package, and a fresh whole build matches its
stored digest, as the
`pins the complete record and rejects renamed, appended, and changed-css classes` and
`pins a fresh whole build and rejects a dropped name` cases pin. It lists 23286 class names, 88
variants, and 419 theme entries, measured 2026-10-01, as the
`includes the listed population and beyond-list Bootstrap acceptances and rejects dropped collapse`
case pins; see the [conformance proofs](../tests/conformance.test.ts).

A shared name is a class name both maps declare: Bootstrap declares it, and Tailwind generates CSS
for it whose selector declares that name. The `comparison.json` fixture stores the shared set, 209
names measured 2026-10-01, among them the `mt-3`, `border`, `collapse`, and `text-center` classes.
The
`agrees on the shared set through record acceptance, projection intersection, and fresh build selectors`
case derives the set three ways and finds them equal, and the
`detects a planted record acceptance` case is its control; see the
[conformance proofs](../tests/conformance.test.ts). A Bootstrap name outside the shared set can
still be generated through your `@theme` block or `@utility` rule, which is why the compatibility
sheet excludes every Bootstrap class name.

A correspondence is a Tailwind name that Tailwind's own canonicalizer produces from a Bootstrap
rule whose selector is exactly `.NAME`: one class, no pseudo-class, combinator, or selector list.
Each such Bootstrap rule outside any context, or inside one `min-width` media query, becomes
arbitrary-property candidates with importance dropped; a rule that declares a custom property
yields none, and a value that reads one is dropped. A canonical result without brackets is a
correspondence: the `d-flex` class corresponds to `flex`, and the `mt-3` class, a `1rem` top
margin, corresponds to `mt-4`. The `comparison.json` fixture stores correspondences for 295
Bootstrap names, measured 2026-10-01. The `pins the correspondence rows to the live canonicalizer`
case derives them from the installed package, and the
`joins ten correspondence witnesses by their independently declared longhand names` case checks ten
of them by their declared properties; see the [conformance proofs](../tests/conformance.test.ts).

A similar pair is a Bootstrap name and a Tailwind name alike in purpose that the canonicalizer does
not produce, distilled by reading both sides, such as the `visually-hidden` and `sr-only` classes,
the `rounded-pill` and `rounded-full` classes, and the `--bs-blue` and `--color-blue-500` tokens.
The `similar.json` fixture stores 139 pairs, 84 class pairs and 55 token pairs, measured 2026-10-01,
each with its reason and a digest over the ordered declaring rules for classes or the token's own
declaration. A token's Tailwind side is the theme entry. The digest appends each side's directly
referenced custom property values from Bootstrap's root declarations and Tailwind's theme entries,
one level deep. The
`pins the committed similar table and accepts a current nonmechanical class pair` case pins those
counts and checks every digest, and the `refuses $label in isolation` case refuses a
stale digest, a mechanical pair, a shared name paired with itself, an unknown name, and an unsorted
or duplicate row; see the [conformance proofs](../tests/conformance.test.ts).

Repeated, drift, and overlap are derived in Chromium from computed longhands and never stored. The
delta of a class is the set of computed longhands, with their values, where a bare element carrying
the class differs from one without it, read at 19 widths: 0 and each breakpoint of both packages
with the pixel before it. A shared name is repeated when its delta under lifted Bootstrap alone
equals its delta under Tailwind alone, compiled without the Veneer import, at every width, and it
drifts otherwise; its overlap is the longhands both deltas touch. Measured 2026-10-01, 113 shared
names are repeated, 96 drift, and 145 have a nonempty overlap. The `text-center` class is repeated
with the `text-align` longhand in its overlap; the `mt-3` class drifts with the `margin-top`
longhand in its overlap, 16 px under Bootstrap and 12 px under Tailwind at 640 px; and the
`collapse` class drifts with an empty overlap. The
`partitions every shared name, pins incompatible rows both ways, and restores every carrier under the recipe`
case derives the partition and pins these readings; see the
[composition proofs](../tests/integration.test.ts). The
`isolates class deltas from sheet-wide changes and neighboring floats` and
`reads adopted sheets at exact widths and derives repeated, drift, and overlap` cases prove the
instruments; see the [browser setup proofs](../tests/setupStyles.test.ts).

An incompatible row names a shared name, a longhand, and a width where Tailwind's rule, compiled
without the exclusion and loaded beside lifted Bootstrap and the compatibility sheet, moves the
computed value away from what lifted Bootstrap alone computes. Rows are read on a bare `div` and
include derived longhands; a composed use can differ (`border border-2` reads `solid` on both
sides). The `incompatible.json` fixture stores 2326 rows over 20 names, measured
2026-10-01, among them the `border-1`, `container`, `table`, and `collapse` classes; Tailwind's
`collapse` rule sets `visibility: collapse`. Every incompatible name drifts. The partition case
that the preceding paragraph names pins the stored rows to the live reading in both directions,
with a planted row, a removed row, and an extra rule as controls, and reads no moved longhand under
the recipe. The
`keeps collapse show visible under the recipe and reads collapse visibility with the rule exposed`
case reads a `.collapse.show` element visible under the recipe and `visibility: collapse` with
Tailwind's rule exposed; see the [composition proofs](../tests/integration.test.ts).

The reset drift is every computed longhand that Tailwind's preflight, placed in the `base` layer,
moves away from what lifted Bootstrap alone computes on a bare element. The readings cover each
element a preflight or reboot selector names, the `div` and `span` elements for the universal
selector, and the `::before`, `::after`, and `::backdrop` pseudo-elements, which Chromium exposes
independently. The `preflight.json` fixture stores 2598 rows, 674 on bare elements and 1924 on
those pseudo-elements, measured in Chromium 153 on 2026-10-01; a bare `button` element, for
example, loses its `2px` bottom border width to preflight's `0px`. The
`pins the live moved rows in both directions with planted and removed controls` case pins the rows,
and under the compiled recipe every row reads the value lifted Bootstrap alone computes, as the
`restores every preflight row under the compiled recipe and exposes the row when its mirror is stripped`
case pins; see the [composition proofs](../tests/integration.test.ts). The other pseudo-elements
that preflight names, such as `::placeholder` and `::file-selector-button`, have no independent
reading in Chromium, so their drift is not measured. The attribute-only `[hidden]` rule, the
Firefox-only pseudo-classes, `::marker`, `li`, and `dialog` are outside these measured rows; the
`requires an independent pseudo reading and restores the probe state` case refuses the
`::placeholder` pseudo-element on a bare element; see the
[browser setup proofs](../tests/setupStyles.test.ts).

## Showcase

The `showcase/browser.html` page shows every Bootstrap class name on Bootstrap's own markup under
two stylesheet sets, the faces. The `app/browser` application builds it, and the
[browser journeys](../tests/app/browser/integration.test.ts) prove it. The page uses Bootstrap's
classes alone: it carries no stylesheet of its own and no `style` attribute, as the
`%s shows every class it owns and only admitted classes` case pins for each section; see the
[section proofs](../tests/app/browser/sections/integration.test.ts). The Contents index reaches
every section through a native hash link, as the `J3 browses every section through the contents`
case pins.

Build the package before the page, because the page reads the built Bootstrap sheet:

```sh
npm run build
npm run build:showcase
```

The `build:showcase` script writes one self-contained file. Its `build-id` stamp is the SHA-256 of
the page with the stamp line omitted, so you can recompute it from the page alone.

### Faces

The Stylesheets buttons in the page header select the face. Both faces render the same markup and
differ only in the `style` elements the document holds, as the following table states:

| Face                    | Sheets in the document                                                                                                        | What the face proves                                                                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Bootstrap only          | `style#veneer-bootstrap`, the built `./bootstrap` sheet                                                                       | Every Bootstrap class renders under the lifted sheet alone, in both color modes                                                             |
| Bootstrap with Tailwind | `style#veneer-tailwindcss`, the committed compile of the three-line recipe, directly before the same `style#veneer-bootstrap` | Bootstrap markup renders as it does under Bootstrap alone, apart from the image departure, and only the Tailwind group's classes gain rules |

The compiled Tailwind sheet loads first, as the Load real Tailwind section requires, so its
`properties` layer stays first and the Bootstrap sheet's order statement adds nothing. The
`inserts the Tailwind compile directly before the Bootstrap sheet under the Tailwind face` case pins
that order; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts). The Color mode
buttons set the `data-bs-theme` attribute of the root element to `light` or `dark`, as the
`writes the selected color mode to data-bs-theme on the root element` case pins. The
`drives the stylesheet-set and color-mode tables through the header buttons` case drives both
switches as statecharts through the header buttons; see the
[browser journeys](../tests/app/browser/integration.test.ts).

The `reads the resolved values under every declared variant and both stylesheet sets` case proves
that the faces agree on Bootstrap markup. In the `light-1280`, `dark-1280`, `light-390`, and
`dark-390` variants, it reads under each face the computed longhands of every element that precedes
the Bootstrap with Tailwind group, those of its `::before`, `::after`, `::marker`, `::placeholder`,
and `::file-selector-button` pseudo-elements, and each box's size and position inside its section.
Both faces must read the same, except for the image departure that the following paragraph names.
Adding the compile without the Veneer import is the control: it reports `visibility: collapse` on
the `collapse show` specimen.

Under the recipe, an `img` element that carries a `height` attribute beside a width rule renders at
its intrinsic aspect ratio. The mirror's `height: revert` declaration rolls the cascade back to the
user origin, past the attribute's presentational hint, so the Object fit and Stretched link sections
depart in the size and position of their image boxes alone. The `IMAGE_DEPARTURES` set in
`tests/setupBrowser.ts` names those sections, and the same case refuses a departure anywhere else.

The Bootstrap with Tailwind group places Tailwind utilities beside Bootstrap classes. Each specimen
caption states its readings, and the `J4 compares the two stylesheet sets through the Stylesheets buttons`
case reads them through the buttons in every variant, as the following table states:

| Specimen                                | Reading                                                 | Bootstrap only     | Bootstrap with Tailwind |
| --------------------------------------- | ------------------------------------------------------- | ------------------ | ----------------------- |
| Tailwind padding on a Bootstrap button  | `padding-left` of `btn btn-primary px-8`                | `12px`             | `32px`                  |
| Bootstrap spacing keeps its scale       | `margin-top` of `mt-3`, `column-gap` of `gap-4`         | `16px`, `24px`     | `16px`, `24px`          |
| Collapse stays visible                  | `display` and `visibility` of `collapse show`           | `block`, `visible` | `block`, `visible`      |
| Container keeps Bootstrap's widths      | `max-width` of `container` at 1280 px and 390 px        | `1140px`, `none`   | `1140px`, `none`        |
| Pill radius beside rounded-full         | `border-top-left-radius` of `rounded-pill rounded-full` | `800px`            | `800px`                 |
| Tailwind grid in a card body            | `display` of `card-body grid grid-cols-3`               | `block`            | `grid`                  |
| Tailwind variant at the md breakpoint   | `display` of `md:flex` at 1280 px and 390 px            | `block`, `block`   | `flex`, `block`         |
| Arbitrary margin value                  | `margin-top` of `mt-[1rem]`                             | `0px`              | `16px`                  |
| Bare image and list                     | `display` of `img`, `list-style-type` of `ul`           | `inline`, `disc`   | `inline`, `disc`        |
| Hidden attribute with a display utility | `display` of `<div hidden class="d-flex">`              | `flex`             | `none`                  |

The last row is the `[hidden]` departure that the Tailwind compatibility sheet section names, and
its specimen sets the `hidden` attribute.

### Class coverage

The `OWNERSHIP` table in `app/browser/constants.ts` routes each `CLASS_NAMES.bootstrap` name to
one section. A row matches a name equal to its prefix or followed by a hyphen, and the first
matching row owns the name, so a narrower prefix such as `btn-check` precedes `btn`. A row with a
template generates its family as a matrix: one figure holding a table whose columns are the base
column and each infix the family ships among `sm`, `md`, `lg`, `xl`, `xxl`, and `print`, with one
specimen per cell. A row without a template leaves its names to the section's hand-written fragment,
`app/browser/sections/ID.html`. Every general engine-set name, such as `show` or `fade`, belongs to
the Engine-set states section.

The following cases pin the coverage at three levels:

- The `routes every registry leaf to a first-matching row` case reads 2025 registry names, each
  with an owner, and a planted unknown name without one. The
  `gives every row at least one leaf it wins` case refuses a dead prefix and a row that a broader
  row shadows; see the [constant proofs](../tests/app/browser/constants.test.ts).
- The `%s shows every class it owns and only admitted classes` case renders each section and finds
  every name it owns, no class outside the registry, the icon tokens, and the Tailwind group's
  classes, no `style` attribute, and a `hidden` attribute only on the departure specimen. The
  `reports a removed owned class, a planted class, a style attribute, and a hidden element` case is
  its control; see the [section proofs](../tests/app/browser/sections/integration.test.ts).
- The `reads the resolved values under every declared variant and both stylesheet sets` case reads
  the class tokens of the whole rendered page equal to the registry, the `TAILWIND_CLASSES`
  constant, and the icon tokens, with a planted census fixture as the control; see the
  [browser journeys](../tests/app/browser/integration.test.ts).

The page places Bootstrap Icons where Bootstrap's documentation shows them in components: icon
links, alerts, buttons, nav and list group items, input group text, toasts, breadcrumbs, and cards.
The `bootstrap-icons` package is pinned at exactly `1.13.1` as a development dependency, like
`bootstrap` and `tailwindcss`. The `ICONS` constant in `app/browser/templates.ts` inlines each
`icons/NAME.svg` file the page uses as an `svg.bi` element sized `1em` and hidden from the
accessibility tree, so Bootstrap's `.bi` selectors, such as `.icon-link > .bi`, match without the
icon font's stylesheet. No loaded sheet declares a `bi-NAME` class, so the page census lists every
`bi-NAME` token as undeclared under both faces.

### Tailwind record

The Bootstrap with Tailwind face loads a committed compile, never the `tailwindcss` package: app
code imports neither `tailwindcss` nor `bootstrap`. The `app/browser/recipe.json` record holds the
following fields:

- `tailwindcss`: the installed package's version, lockfile integrity, and tree digest.
- `sheet`: the SHA-256 of the built `./tailwindcss` sheet.
- `candidates`: the sorted union of the `CLASS_NAMES.bootstrap` names and the `TAILWIND_CLASSES`
  constant.
- `recipe`: the three-line recipe compiled over those candidates.
- `unexcluded`: the same compile without the Veneer import, which the face-invariance control
  reads.

The page imports the `recipe` field alone. The
`pins the showcase recipe record to live compiles over the registry and the Tailwind specimens`
case reads the record equal to the installed package, the built sheet, the computed candidates,
and two live compiles. It reads the `recipe` field's classes equal to the `TAILWIND_CLASSES`
constant and none of the registry, and the `unexcluded` field's classes including `collapse`,
`container`, and `mt-3`; a planted rule appended to either compile is its control; see the
[conformance proofs](../tests/conformance.test.ts). When the `TAILWIND_CLASSES` constant, the
`tailwindcss` version, or the built `./tailwindcss` sheet changes, that case fails; regenerate
the record from the same two compiles and rebuild the page.

### Census limit

Under Bootstrap with Tailwind, the page census reads the `md:flex` and `mt-[1rem]` classes as
undeclared, although the compile declares both and the face readings show both rules applying. The
`readCascade` function of `@orkestrel/test` 0.0.24 collects a class from a selector with the
pattern `\.([a-zA-Z][\w-]*)`, which stops at an escaped character, so the `.md\:flex` selector
yields `md` and the `.mt-\[1rem\]` selector yields `mt-`. The
`reads the resolved values under every declared variant and both stylesheet sets` case asserts that
exact list: under Bootstrap only, the undeclared tokens are the `TAILWIND_CLASSES` constant and the
icon tokens; under Bootstrap with Tailwind, they are `md:flex`, `mt-[1rem]`, and the icon tokens.
A `readCascade` function that parses escaped selectors fails that case, and the expected list then
drops both names.

### Color mode limit

Under the exact three-line recipe, Tailwind 4.3.3 compiles a `dark:` utility inside
`@media (prefers-color-scheme: dark)`, so the utility follows the operating system's color scheme,
not the `data-bs-theme` attribute that the Color mode buttons set. The recipe stays exact, so the
page uses no `dark:` utility: the `TAILWIND_CLASSES` constant holds none, and the page census pins
the page's class tokens to that constant. The Color mode buttons switch Bootstrap's color modes
alone. See [dark mode](https://tailwindcss.com/docs/dark-mode) in Tailwind's documentation for the
variant.

### Engine states

Every interactive component is a static skin. The class that Bootstrap's JavaScript would write,
such as `show` on an open dropdown menu or `active` on a selected tab, is written into the markup,
and every specimen preview carries the `inert` attribute, so tab order and the role engine reach
only the page's own controls. The `withholds every specimen control inside an inert preview` case
reads each listed specimen control as `Interactive target "NAME" is not visible and focus-reachable`
and the Bootstrap with Tailwind button as reachable; see the
[browser journeys](../tests/app/browser/integration.test.ts). A hover or focus state, such as the
focus ring or the `icon-link-hover` arrow, cannot show inside an inert preview, and its caption
says so.

The Engine-set states section opens with a table whose columns are Module, What it toggles, Shown
in, and What the engine adds. Its rows cover the Alert, Button, Carousel, Collapse, Dropdown, Modal,
Offcanvas, Popover, Scrollspy, Tab, Toast, and Tooltip modules and the backdrop and swipe utilities.
The section's lead names `modal-open` and `hide`, which the engine writes and no Bootstrap rule
styles. The `writes exactly the registry classes the engine fixture records, in both directions`
case pins the union of the table's class cells to the registry names that
`tests/fixtures/bootstrap/engine.json` records as written, with an appended and a dropped name as
controls, and the `names written classes no registry rule reacts to only in the engine lead` case
pins the lead.
The fixture cites one witness site per name, so the case pins the union and never a module's own
row; see the [constant proofs](../tests/app/browser/constants.test.ts).

The What the engine adds column states each module's behavior for the browser engine chunk of the
roadmap. When that chunk lands a module, the frames of its family drop the `inert` attribute, and
its row becomes a component statechart in the journeys.

### Serve the page for browse

When you inspect the rendered page with the `browse` MCP server, serve the built page over HTTP;
`browse` refuses a `file:` URL. Build the page as the earlier fence shows, then serve the
`showcase/` directory:

```sh
npx vite preview --config configs/app/vite.showcase.config.ts
```

Open `/browser.html` at the local URL that the command prints. A `browse` session is exploratory:
the journeys accept the page, and the repository commits no browse recording.

## Tests

See the [core proofs](../tests/src/core), [browser proofs](../tests/src/browser),
[Vue proofs](../tests/src/vue), [Bootstrap proofs](../tests/src/bootstrap),
[Tailwind proofs](../tests/src/tailwindcss), [styles proofs](../tests/src/styles),
[composition proofs](../tests/integration.test.ts),
[conformance proofs](../tests/conformance.test.ts),
[browser journeys](../tests/app/browser/integration.test.ts),
[showcase proofs](../tests/app/browser), and
[Vue journeys](../tests/app/vue/integration.test.ts).
