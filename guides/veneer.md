# Veneer

> Bootstrap 5.3.8 contracts on Veneer's own CSS and JavaScript

## Install

Install the package with npm:

```sh
npm install @orkestrel/veneer
```

The foundation publishes token names and the stylesheet cascade contract. The Bootstrap cascade,
Tailwind compatibility rules, Veneer styles, browser engine, and Vue composables follow the
sequence the roadmap sets; see the [Roadmap](../ROADMAP.md). Each published surface has its own
section in this guide, and the Composition section states how the sheets combine.

## Surface

### Core

Import the registry and its types from `@orkestrel/veneer`:

| Name          | Kind  | Summary                                                                                                     |
| ------------- | ----- | ----------------------------------------------------------------------------------------------------------- |
| `TOKEN_NAMES` | const | Names custom properties by joining each key path with hyphens after its group prefix, omitting `base` keys. |
| `TokenMap`    | type  | Describes the grouped tree of custom-property names the registry pins.                                      |
| `TokenName`   | type  | Names one custom property the registry pins.                                                                |
| `TokenLeaf`   | type  | Reduces a registry group to the union of custom-property names at its leaves.                               |

The registry holds names, not CSS values. The browser and Vue entry points export no symbols.

## Methods

The foundation exposes no behavioural interface or public methods.

## Examples

Read Bootstrap token names from their key paths:

```ts
import { TOKEN_NAMES } from '@orkestrel/veneer'

TOKEN_NAMES.bootstrap.primary.base // '--bs-primary'
TOKEN_NAMES.bootstrap.primary.bg.subtle // '--bs-primary-bg-subtle'
TOKEN_NAMES.bootstrap.btn.padding.x // '--bs-btn-padding-x'
```

## Core entry

The `.` entry, imported as `@orkestrel/veneer`, ships the `TOKEN_NAMES` registry with its
`TokenMap`, `TokenName`, and `TokenLeaf` types, as the preceding Surface table and Examples fence
show. The `bootstrap` group holds every distinct `--bs-*` name Bootstrap 5.3.8's bundled CSS
declares in root, theme, and component rules, excluding names read only through a `var()` fallback.
It holds names, not CSS values, so it ships no sheet, writes no cascade layer, and has no
override path. The `exports only the Bootstrap token registry with names keyed by their segments`
case pins the entry; see the [core proofs](../tests/src/core/index.test.ts). The
`pins every Bootstrap registry leaf to the inventory both ways` and
`pins every Bootstrap registry leaf to the built sheet both ways` cases pin every registry leaf
to the committed inventory and the built sheet, and `pins the root subset separately` checks
root membership independently; see the
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

## Browser entry

The `./browser` entry, imported as `@orkestrel/veneer/browser`, owns the interaction engine and
exports no symbol on the foundation. The browser engine chunk of the roadmap fills it without
Bootstrap JavaScript. It ships no sheet, writes no cascade layer, and has no override path. The
`has no starter exports` case pins the empty entry; see the
[browser proofs](../tests/src/browser/index.test.ts).

## Vue entry

The `./vue` entry, imported as `@orkestrel/veneer/vue`, ships the composables that wrap the
browser engine, and its composables barrel is empty on the foundation. You supply Vue: the Vue
chunk of the roadmap declares the `vue` package an optional peer dependency that only this entry reads, and
proves the `.` and `./browser` entries without Vue. It ships no sheet, writes no cascade layer, and
has no override path. The `does not re-export the browser entry public surface` and
`ships no vue package import` cases pin the entry; see the
[Vue proofs](../tests/src/vue/index.test.ts).

## Bootstrap sheet

The `./bootstrap` sheet is Veneer's recreation of Bootstrap 5.3.8 in Bootstrap's own source order,
compiled from one authored Sass source in two forms. The built sheet is the lifted form: every
normal declaration sits in the `bootstrap` layer, and every `!important` declaration sits outside
every layer at its source position. The drop-in form compiles the same partials with no order
statement and no layer and keeps every `!important` declaration in place. On the foundation the
partials hold no rule, so the built sheet carries the order statement and empty layer blocks; the
Bootstrap cascade chunk of the roadmap fills the partials and proves both forms against Bootstrap's
exported CSS.

Import the built sheet, the lifted form, from CSS:

```css
@import '@orkestrel/veneer/bootstrap';
```

Compile the drop-in form from Sass with the `$layered` switch off:

```scss
@use '@orkestrel/veneer/bootstrap/scss' with (
	$layered: false
);
```

Omit the `with` clause to compile the lifted form the built sheet ships. The `./bootstrap/scss`
barrel forwards the `$layered` switch from its tokens partial, so one `with` clause configures the
whole face.

The lifted form opens with the shared order statement:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The sheet writes the `bootstrap` layer and places every `!important` declaration outside every
layer. It writes no other layer, and it never writes the `base` layer. The
`opens with the shared order and confines layer blocks to Bootstrap` and
`enforces placement on the built sheet and real mixins and refuses layered importance` cases pin
the order and the placement; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).
The `compiles the drop-in fixture without layers and keeps importance in place` and
`compiles the layered fixture with the shared order first and importance lifted in place` cases
pin both forms; see the [conformance proofs](../tests/conformance.test.ts).

Your overrides over the lifted sheet resolve as the following table states, and each row names the
case that pins it:

| Override                                                              | Result                                  | Proof                                                                                                                                |
| --------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| An unlayered `!important` loaded later at equal or higher specificity | Wins, as in Bootstrap                   | `resolves consumer overrides (consumer first: %s)` and `lets unlayered importance win at higher specificity (consumer first: %s)`    |
| A layered `!important` at any specificity                             | Wins in either load order               | `lets layered importance win at lower specificity (consumer first: %s)`                                                              |
| A `--bs-*` token set unlayered or in `theme`                          | Wins over Bootstrap's declaration of it | `lets an unlayered root token beat Bootstrap (consumer first: %s)` and `lets a theme root token beat Bootstrap (consumer first: %s)` |
| A later rule inside `bootstrap` at equal importance and specificity   | Wins by source order, as in Bootstrap   | `resolves source order inside bootstrap (consumer first: %s)` and `rejects a later bootstrap rule at lower specificity`              |
| An unlayered normal rule at any specificity                           | Wins; the one departure from a drop-in  | `resolves consumer overrides (consumer first: %s)`                                                                                   |

The `resolves consumer overrides (consumer first: %s)` case loads a consumer sheet before and after
the lifted fixture. A later unlayered `!important` rule on the `.d-flex` class takes its
`display` value, a layered `!important` rule on the `.grid` class wins in both orders, and an
unlayered `button` rule's `border-radius` value beats the `.btn` class rule in both orders; see
the [composition proofs](../tests/integration.test.ts). Under Bootstrap's own unlayered sheet,
specificity and source order decide that last row. The
`lets an unlayered root token beat Bootstrap (consumer first: %s)` and
`lets a theme root token beat Bootstrap (consumer first: %s)` cases pin both halves of the token
row; see the [composition proofs](../tests/integration.test.ts).

## Departures

The built sheet departs from Bootstrap only in layer placement, which the override table states; no `!important` declaration stays inside the `bootstrap` layer.

The following table records declaration departures from the pinned Bootstrap sheet.

| Selector | Property | Condition | Bootstrap 5.3.8 | Veneer | Reason |
| -------- | -------- | --------- | --------------- | ------ | ------ |

## Tailwind compatibility sheet

The `./tailwindcss` sheet is the compatibility layer the Tailwind map feeds; it maps Tailwind
rather than recreating it. It declares no class name that Bootstrap declares, so Bootstrap wins on a
shared class against it. On the foundation the sheet carries the order statement and empty layer blocks; the
Tailwind chunk of the roadmap fills it, derives the shared class names against real Tailwind, and
proves their exclusion.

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
carries no theme pack; import the `./styles/themes` sheet for packs. On the foundation the sheet
carries the order statement and empty layer blocks; the Veneer styles chunk of the roadmap fills it.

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
default pack answers the `data-vn-theme="default"` attribute; on the foundation its light and dark
maps are empty, and the Veneer styles chunk of the roadmap fills them. Every pack is opt-in: set the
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
