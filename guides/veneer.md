# Veneer

> Bootstrap 5.3.8 contracts on Veneer's own CSS and JavaScript

## Install

Install the package with npm:

```sh
npm install @orkestrel/veneer
```

The package publishes the token name registry, the stylesheet cascade contract, and the Bootstrap
sheet. The Tailwind compatibility rules, Veneer styles, browser engine, and Vue composables follow
the sequence the roadmap sets; see the [Roadmap](../ROADMAP.md). Each published surface has its own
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

The preflight mirror omits only the declarations named in this exemption table, whose rows identify the condition and proof for each retained departure.

| Selector | Property | Condition | Reason |
| -------- | -------- | --------- | ------ |

The `./tailwindcss` sheet is the compatibility layer the Tailwind map feeds; it maps Tailwind
rather than recreating it. It declares no class name that Bootstrap declares, so Bootstrap wins on a
shared class against it. The sheet carries the order statement, as the
`ships its declared order and writes no foreign layer or Bootstrap declarations` case pins; see the
[Tailwind compatibility proofs](../tests/src/tailwindcss/index.test.ts).

Import the built sheet from CSS:

```css
@import '@orkestrel/veneer/tailwindcss';
```

Compile it from Sass:

```scss
@use '@orkestrel/veneer/tailwindcss/scss';
```

The sheet opens with the shared order statement:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The sheet writes the `theme`, `reset`, `elements`, `components`, and `utilities` layers, and it
never writes the `base` or `bootstrap` layer. The
`ships its declared order and writes no foreign layer or Bootstrap declarations` case pins the order
and the owned layers and refuses a `.btn` rule and a `--bs-*` declaration; see the
[Tailwind compatibility proofs](../tests/src/tailwindcss/index.test.ts).

Your overrides over the sheet resolve as the following table states:

| Override                                    | Result                                        | Proof                                                            |
| ------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| An unlayered normal rule at any specificity | Wins over every rule the sheet writes         | `lets an unlayered rule beat both faces (consumer position: %s)` |
| A rule in a layer later in the order        | Wins over an earlier layer at any specificity | `resolves the same cascade in all 24 sheet permutations`         |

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

When you load real Tailwind, write the full order statement inside your Tailwind entry before
`@import 'tailwindcss'`, and exclude the shared class names:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
@import 'tailwindcss';
@source not inline('SHARED_NAMES');
```

The `SHARED_NAMES` placeholder stands for the space-separated class names that Bootstrap and Tailwind both declare.
The exclusion line withholds each shared name from Tailwind's generated utilities, and the
compatibility sheet declares none of them, so Bootstrap wins on a shared class. Link the Veneer
sheets after the compiled Tailwind sheet; their order statements then name existing layers and add
nothing, as the `resolves the same cascade in all 24 sheet permutations` case pins.

Never link a separate Veneer sheet ahead of a separately compiled Tailwind sheet. Tailwind prepends
its own `@layer properties;` statement to its compiled output, and the `properties` layer, which
carries the `@property` fallback for engines without `@property` support, must stay first. The
statement inside your entry follows `properties` in the compiled output, and a Veneer sheet linked
ahead of that output places `properties` last. The Tailwind chunk of the roadmap derives the shared
class names and proves this recipe and the `properties` placement against real Tailwind.

### Tailwind-first limit

When Tailwind's own order statement loads before any Veneer statement, Tailwind's `theme`, `base`,
`components`, and `utilities` layers come first. The layers Tailwind does not name, `reset`,
`bootstrap`, `elements`, `surfaces`, `composables`, and `modifiers`, then land after the
`utilities` layer, so a Bootstrap or Veneer normal declaration beats a Tailwind utility. The
`reads 3px when a Tailwind order statement precedes every Veneer sheet` case pins the limit: a
`surfaces` rule's `3px` margin beats the `4px` margin of the `utilities` rule that the full order
resolves; see the [composition proofs](../tests/integration.test.ts).

## Tests

See the [core proofs](../tests/src/core), [browser proofs](../tests/src/browser),
[Vue proofs](../tests/src/vue), [Bootstrap proofs](../tests/src/bootstrap),
[Tailwind proofs](../tests/src/tailwindcss), [styles proofs](../tests/src/styles),
[composition proofs](../tests/integration.test.ts),
[conformance proofs](../tests/conformance.test.ts),
[browser journeys](../tests/app/browser/integration.test.ts), and
[Vue journeys](../tests/app/vue/integration.test.ts).
