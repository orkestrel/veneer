# Guides

The indexes connect the package contract to its source, proofs, and application showcases.

The [browser workbench](veneer.md#showcase) combines a session Board, device-local Settings,
session Records, page-session Workspace, local Files, and the complete Bootstrap reference. Its [design context](../DESIGN.md) and
[behavior contract](../UX-CONTRACT.md) describe the shared composition.

## By concept

The Veneer guide documents the union of the published TypeScript faces:

| Concept | Spec                | Source                                                                        | Tests                                                                                                             | Showcase                                                         |
| ------- | ------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Veneer  | [Veneer](veneer.md) | [src/core](../src/core), [src/browser](../src/browser), [src/vue](../src/vue) | [tests/src/core](../tests/src/core), [tests/src/browser](../tests/src/browser), [tests/src/vue](../tests/src/vue) | [Browser](../showcase/browser.html), [Vue](../showcase/vue.html) |

The same guide gives each published surface its own section. The following list runs spec, source,
tests, and showcase for each surface:

- The `.` entry: [Core entry](veneer.md#core-entry), [src/core](../src/core),
  [tests/src/core](../tests/src/core), no showcase.
- The `./browser` entry: [Browser entry](veneer.md#browser-entry), [src/browser](../src/browser),
  [tests/src/browser](../tests/src/browser), [Browser](../showcase/browser.html).
- Form presentation: [Form presentation](veneer.md#form-presentation), [VeneerForm](../src/browser/VeneerForm.ts), [proofs](../tests/src/browser/VeneerForm.test.ts).
- Table presentation: [Table presentation](veneer.md#table-presentation), [VeneerTable](../src/browser/VeneerTable.ts), [proofs](../tests/src/browser/VeneerTable.test.ts).
- Grouped movement: [Sortable list](veneer.md#sortable-list), [Drag](../src/browser/Drag.ts) and [Board](../app/browser/Board.ts), [Drag proofs](../tests/src/browser/Drag.test.ts) and [Board proofs](../tests/app/browser/Board.test.ts), [Browser](../showcase/browser.html).
- Workspace composition: [Showcase](veneer.md#showcase), [Documents](../app/browser/Documents.ts), [Documents proofs](../tests/app/browser/Documents.test.ts), [Browser](../showcase/browser.html).
- File intake: [File intake](veneer.md#file-intake), [Intake](../src/browser/Intake.ts), [proofs](../tests/src/browser/Intake.test.ts), [Browser](../showcase/browser.html).
- Pane interaction: [Pane interaction](veneer.md#pane-interaction), [Splitter](../src/browser/Splitter.ts), [proofs](../tests/src/browser/Splitter.test.ts), [Browser](../showcase/browser.html).
- Files composition: [Showcase](veneer.md#showcase), [Files](../app/browser/Files.ts), [Files proofs](../tests/app/browser/Files.test.ts) with [native chooser journeys](../tests/app/browser/integration.test.ts), [Browser](../showcase/browser.html).
- The `./vue` entry: [Vue entry](veneer.md#vue-entry), [src/vue](../src/vue),
  [tests/src/vue](../tests/src/vue), [Vue](../showcase/vue.html).
- The `./bootstrap` sheet: [Bootstrap sheet](veneer.md#bootstrap-sheet),
  [src/bootstrap](../src/bootstrap), [tests/src/bootstrap](../tests/src/bootstrap) with
  [tests/conformance.test.ts](../tests/conformance.test.ts) and
  [tests/integration.test.ts](../tests/integration.test.ts), [Browser](../showcase/browser.html).
- The `./styles` sheet: [Styles sheet](veneer.md#styles-sheet), [src/styles](../src/styles),
  [tests/src/styles](../tests/src/styles) with
  [tests/integration.test.ts](../tests/integration.test.ts), [Browser](../showcase/browser.html).
- The `./styles/themes` sheet: [Theme packs](veneer.md#theme-packs),
  [src/styles/themes](../src/styles/themes), [tests/src/styles/themes](../tests/src/styles/themes)
  with [tests/integration.test.ts](../tests/integration.test.ts), no showcase.
- The showcase: [Showcase](veneer.md#showcase), [app/browser](../app/browser),
  [tests/app/browser](../tests/app/browser) with
  [tests/conformance.test.ts](../tests/conformance.test.ts), [Browser](../showcase/browser.html).

The table keeps the one row the guide parity proof reads, because the `@orkestrel/guide` package
at version 0.0.21 inspects every table row under this heading as a guide row. Application entries live in
`app/browser` and `app/vue`, with `app/core` reserved for shared application logic. Their proofs
are indexed by directory.

## By directory

Each directory maps to its guide and tests:

| Directory                         | Guide               | Tests                                         | Showcase                            |
| --------------------------------- | ------------------- | --------------------------------------------- | ----------------------------------- |
| [src/core](../src/core)           | [Veneer](veneer.md) | [tests/src/core](../tests/src/core)           | none                                |
| [src/browser](../src/browser)     | [Veneer](veneer.md) | [tests/src/browser](../tests/src/browser)     | [Browser](../showcase/browser.html) |
| [src/vue](../src/vue)             | [Veneer](veneer.md) | [tests/src/vue](../tests/src/vue)             | [Vue](../showcase/vue.html)         |
| [src/bootstrap](../src/bootstrap) | [Veneer](veneer.md) | [tests/src/bootstrap](../tests/src/bootstrap) | [Browser](../showcase/browser.html) |
| [src/styles](../src/styles)       | [Veneer](veneer.md) | [tests/src/styles](../tests/src/styles)       | [Browser](../showcase/browser.html) |
| [app/core](../app/core)           | [Veneer](veneer.md) | [tests/app/core](../tests/app/core)           | none                                |
| [app/browser](../app/browser)     | [Veneer](veneer.md) | [tests/app/browser](../tests/app/browser)     | [Browser](../showcase/browser.html) |
| [app/vue](../app/vue)             | [Veneer](veneer.md) | [tests/app/vue](../tests/app/vue)             | [Vue](../showcase/vue.html)         |
