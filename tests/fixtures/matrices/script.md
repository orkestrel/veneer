# Script

What the script part of a playground example prints for each plugin, host, and hook that the markup holds.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                                                  |
| --------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| family    | condition | the plugin that starts a component on the example, the component of a `PLAYGROUND_FACTORIES` row, or hook for a match of `PLAYGROUND_HOOKS`                           |
| plugins   | condition | whether a plugin starts a component on the example                                                                                                                    |
| factories | condition | whether a host needs data or a call of its own                                                                                                                        |
| hooks     | condition | whether only a script of the page answers a part                                                                                                                      |
| home      | outcome   | bootstrap or veneer for a plugin the package exports, factory for a row with its own lines, or page for what the package does not hold                                |
| import    | outcome   | browser for `@orkestrel/veneer/browser` alone, model for that entry beside the module of the data, or absent                                                          |
| install   | outcome   | veneer for the package alone, form or table for the package that the data adds, or absent                                                                             |
| call      | outcome   | plugin for an entry of `createVeneer`, boot for that entry with `{ boot: true }`, lines for the lines of its row, or sentence for the comment that says what to write |
| listens   | outcome   | listed where the events comment names the events of the family, or silent                                                                                             |
| runner    | outcome   | scope where an edit starts the component, or page where it waits for Reset                                                                                            |
| head      | outcome   | printed for the packages, the stylesheets, and the imports, or absent                                                                                                 |
| part      | outcome   | shown or absent, the labels and the block of the script                                                                                                               |

## Families

| id       | family                                                                                                                                                                                                                                                      | home      | import  | install | call     | listens | runner | why                                                                        | state | today |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------- | ------- | -------- | ------- | ------ | -------------------------------------------------------------------------- | ----- | ----- |
| script-1 | alert \| button \| carousel \| collapse \| dropdown \| modal \| offcanvas \| scrollspy \| tab \| toast                                                                                                                                                      | bootstrap | browser | veneer  | plugin   | listed  | scope  | The markup alone hooks the component up.                                   | holds |       |
| script-2 | tooltip \| popover                                                                                                                                                                                                                                          | bootstrap | browser | veneer  | boot     | listed  | scope  | Neither starts from the markup unless the page asks.                       | holds |       |
| script-3 | attach \| autocomplete \| calendar \| combobox \| confirm \| copier \| drag \| follow \| fullscreen \| intake \| overflow \| palette \| password \| player \| popout \| resizer \| splitter \| tagger \| time \| timer \| toaster \| tree \| wake \| wizard | veneer    | browser | veneer  | plugin   | listed  | scope  | The markup alone hooks the component up.                                   | holds |       |
| script-4 | menu \| rove                                                                                                                                                                                                                                                | veneer    | browser | veneer  | plugin   | silent  | scope  | The component dispatches no event of its own.                              | holds |       |
| script-5 | form                                                                                                                                                                                                                                                        | factory   | model   | form    | lines    | listed  | page   | A form needs a schema, so the lines print a small complete one.            | holds |       |
| script-6 | table                                                                                                                                                                                                                                                       | factory   | model   | table   | lines    | listed  | page   | A table needs a grid, which the lines read from the markup.                | holds |       |
| script-7 | mode                                                                                                                                                                                                                                                        | factory   | browser | veneer  | lines    | listed  | page   | No attribute names the buttons that choose a mode, so the lines bind them. | holds |       |
| script-8 | hook                                                                                                                                                                                                                                                        | page      | absent  | absent  | sentence | silent  | page   | The package holds no code for it, so one sentence says what to write.      | holds |       |

## Part

| id        | plugins | factories | hooks | head    | part   | why                                                                              | state | today |
| --------- | ------- | --------- | ----- | ------- | ------ | -------------------------------------------------------------------------------- | ----- | ----- |
| script-9  | false   | false     | false | absent  | absent | The stylesheets alone run the example.                                           | holds |       |
| script-10 | true    |           |       | printed | shown  | A plugin needs the package and the entry.                                        | holds |       |
| script-11 | false   | true      |       | printed | shown  | The lines of a host need the package and the entry.                              | holds |       |
| script-12 | false   | false     | true  | absent  | shown  | Nothing in the package answers the part, so no import stands over the sentences. | holds |       |
