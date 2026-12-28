# Guides

The indexes connect the package contract to its source, proofs, and application showcases.

The [browser workbench](veneer.md#showcase) combines six examples (a session Board,
device-local Settings, session Records, session Prices, local Files, and page-session Workspace), six
[pages](veneer.md#harborline-pages) for a sample freight company, the [Go to](veneer.md#go-to) palette, the
[color mode and theme](veneer.md#color-mode-and-theme) choices, and the complete Bootstrap
reference, all on stock Bootstrap and Veneer classes. The campaign folder's
[library gaps](../.orkestrel/veneer/gaps.md) list what the stock classes couldn't express.

The [Vue application](veneer.md#member-desk) is a member desk of three screens (Members, Compose,
and Board) on the `./vue` entry, with its own [showcase](../showcase/vue.html).

## By concept

The Veneer guide documents the union of the published TypeScript faces:

| Concept | Spec                | Source                                                                        | Tests                                                                                                             |
| ------- | ------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Veneer  | [Veneer](veneer.md) | [src/core](../src/core), [src/browser](../src/browser), [src/vue](../src/vue) | [tests/src/core](../tests/src/core), [tests/src/browser](../tests/src/browser), [tests/src/vue](../tests/src/vue) |

The same guide gives each published surface its own section. The following list runs spec, source,
tests, and showcase for each surface:

- The `.` entry: [Core entry](veneer.md#core-entry), [src/core](../src/core),
  [tests/src/core](../tests/src/core), no showcase.
- The `./browser` entry: [Browser entry](veneer.md#browser-entry), [src/browser](../src/browser),
  [tests/src/browser](../tests/src/browser), [Browser](../showcase/browser.html).
- The `./vue` entry: [Vue entry](veneer.md#vue-entry), [src/vue](../src/vue),
  [tests/src/vue](../tests/src/vue), [Vue](../showcase/vue.html).
- The Vue application: [Member desk](veneer.md#member-desk), [app/vue](../app/vue),
  [tests/app/vue](../tests/app/vue) with the [Vue journeys](../tests/app/vue/integration.test.ts),
  [Vue](../showcase/vue.html).
- Form presentation: [Form presentation](veneer.md#form-presentation), [VeneerForm](../src/browser/VeneerForm.ts), [proofs](../tests/src/browser/VeneerForm.test.ts).
- Table presentation: [Table presentation](veneer.md#table-presentation), [VeneerTable](../src/browser/VeneerTable.ts), [proofs](../tests/src/browser/VeneerTable.test.ts).
- Grouped movement: [Sortable list](veneer.md#sortable-list), [Drag](../src/browser/VeneerDrag.ts) and [Board](../app/browser/Board.ts), [Drag proofs](../tests/src/browser/VeneerDrag.test.ts) and [Board proofs](../tests/app/browser/Board.test.ts), [Browser](../showcase/browser.html).
- Workspace composition: [Working examples](veneer.md#working-examples), [Documents](../app/browser/Documents.ts), [Documents proofs](../tests/app/browser/Documents.test.ts), [Browser](../showcase/browser.html).
- File intake: [File intake](veneer.md#file-intake), [Intake](../src/browser/VeneerIntake.ts), [proofs](../tests/src/browser/VeneerIntake.test.ts), [Browser](../showcase/browser.html).
- Retained file selection: [Retained file selection](veneer.md#retained-file-selection), [Attach](../src/browser/VeneerAttach.ts), [proofs](../tests/src/browser/VeneerAttach.test.ts), [Browser](../showcase/browser.html).
- Pane interaction: [Pane interaction](veneer.md#pane-interaction), [Splitter](../src/browser/VeneerSplitter.ts), [proofs](../tests/src/browser/VeneerSplitter.test.ts), [Browser](../showcase/browser.html).
- Floater: [Floater](veneer.md#floater), [Floater](../src/browser/VeneerFloater.ts), [proofs](../tests/src/browser/VeneerFloater.test.ts), [Browser](../showcase/browser.html).
- Files composition: [Working examples](veneer.md#working-examples), [Files](../app/browser/Files.ts), [Files proofs](../tests/app/browser/Files.test.ts) with [native chooser journeys](../tests/app/browser/integration.test.ts), [Browser](../showcase/browser.html).
- Listbox: [Listbox](veneer.md#listbox), [Listbox](../src/browser/VeneerListbox.ts), [proofs](../tests/src/browser/VeneerListbox.test.ts), [Browser](../showcase/browser.html).
- Autocomplete field: [Autocomplete field](veneer.md#autocomplete-field), [Autocomplete](../src/browser/VeneerAutocomplete.ts), [proofs](../tests/src/browser/VeneerAutocomplete.test.ts), [Browser](../showcase/browser.html).
- Command palette: [Command palette](veneer.md#command-palette), [Palette](../src/browser/VeneerPalette.ts), [proofs](../tests/src/browser/VeneerPalette.test.ts), [Browser](../showcase/browser.html).
- Combobox field: [Combobox field](veneer.md#combobox-field), [Combobox](../src/browser/VeneerCombobox.ts), [proofs](../tests/src/browser/VeneerCombobox.test.ts), [Browser](../showcase/browser.html).
- Tags input and chips: [Tags input](veneer.md#tags-input), [Tags](../src/browser/VeneerTagger.ts), [proofs](../tests/src/browser/VeneerTagger.test.ts), [Browser](../showcase/browser.html).
- Showcase pages: [Harborline pages](veneer.md#harborline-pages), [Dispatch](../app/browser/Dispatch.ts), [Yard](../app/browser/Yard.ts), [Shipment](../app/browser/Shipment.ts), [Mail](../app/browser/Mail.ts), [Accounts](../app/browser/Accounts.ts), [Launch](../app/browser/Launch.ts), [Access](../app/browser/Access.ts), and [Article](../app/browser/Article.ts), their [proofs](../tests/app/browser) with the [browser journeys](../tests/app/browser/integration.test.ts), [Browser](../showcase/browser.html).
- Go to: [Go to](veneer.md#go-to), [createGoTo](../app/browser/factories.ts) composed by [Showcase](../app/browser/Showcase.ts), [Showcase proofs](../tests/app/browser/Showcase.test.ts), [Browser](../showcase/browser.html).
- The `./bootstrap` sheet: [Bootstrap sheet](veneer.md#bootstrap-sheet),
  [src/bootstrap](../src/bootstrap), [tests/src/bootstrap](../tests/src/bootstrap) with
  [tests/conformance.test.ts](../tests/conformance.test.ts) and
  [tests/integration.test.ts](../tests/integration.test.ts), [Browser](../showcase/browser.html).
- The `./styles` sheet: [Styles sheet](veneer.md#styles-sheet), [src/styles](../src/styles),
  [tests/src/styles](../tests/src/styles) with
  [tests/integration.test.ts](../tests/integration.test.ts), [Browser](../showcase/browser.html).
- The `./styles/themes` sheet: [Theme packs](veneer.md#theme-packs),
  [src/styles/themes](../src/styles/themes), [tests/src/styles/themes](../tests/src/styles/themes)
  with [tests/integration.test.ts](../tests/integration.test.ts), and the showcase's One Half
  choice in [Color mode and theme](veneer.md#color-mode-and-theme), [Browser](../showcase/browser.html).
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
| [app/vue](../app/vue)             | [Veneer](veneer.md) | [tests/app/vue](../tests/app/vue)             | [Vue](../showcase/vue.html)         |
| [src/bootstrap](../src/bootstrap) | [Veneer](veneer.md) | [tests/src/bootstrap](../tests/src/bootstrap) | [Browser](../showcase/browser.html) |
| [src/styles](../src/styles)       | [Veneer](veneer.md) | [tests/src/styles](../tests/src/styles)       | [Browser](../showcase/browser.html) |
| [app/core](../app/core)           | [Veneer](veneer.md) | [tests/app/core](../tests/app/core)           | none                                |
| [app/browser](../app/browser)     | [Veneer](veneer.md) | [tests/app/browser](../tests/app/browser)     | [Browser](../showcase/browser.html) |
