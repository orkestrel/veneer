# Script

What the script part of a playground example prints for each plugin, class, and statement that the markup needs.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                                       |
| ------- | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| family  | condition | the plugin that starts a component on the example                                                                          |
| plugins | condition | whether a plugin starts a component on the example                                                                         |
| class   | condition | whether a class of `SPECIMEN_HOSTS` runs a part of the example                                                             |
| gate    | condition | open for a statement that looks for no element, held where the markup holds an element it looks for, or absent             |
| hook    | condition | open for a statement whose code reads no `data-` hook of the page, held where the markup holds one, or absent              |
| fills   | condition | whether the statement fills a field that the printed code reads                                                            |
| binds   | condition | runs for a statement that runs code of the class, read for one that only fills a name the printed code reads, or unread    |
| reader  | condition | code for a member that the printed code reads, engine for the host of a class that hands itself to the registry, or absent |
| home    | outcome   | bootstrap or veneer for a plugin the package exports, or page for one that stands in the script                            |
| call    | outcome   | plugin for an entry of `createVeneer`, or boot for that entry with `{ boot: true }`                                        |
| head    | outcome   | printed for the line of the packages and the lines of the stylesheets, or absent                                           |
| scope   | outcome   | printed for the `createVeneer` call, or absent                                                                             |
| code    | outcome   | printed for the class and the line that starts it, or absent                                                               |
| events  | outcome   | listed for the comment that names the events of the plugins, or absent                                                     |
| part    | outcome   | shown or absent, the labels and the block of the script                                                                    |
| stands  | outcome   | kept or gone, whether the constructor of the printed class holds the statement                                             |
| lasts   | outcome   | whole or cut, whether the printed class holds the member                                                                   |

## Families

| id       | family                                                                                                                                                                                                                                                                                                                | home      | call   | why                                                                               | state | today |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | --------------------------------------------------------------------------------- | ----- | ----- |
| script-1 | alert \| button \| carousel \| collapse \| dropdown \| modal \| offcanvas \| scrollspy \| tab \| toast                                                                                                                                                                                                                | bootstrap | plugin | The markup alone hooks the component up.                                          | holds |       |
| script-2 | tooltip \| popover                                                                                                                                                                                                                                                                                                    | bootstrap | boot   | Neither starts from the markup unless the page asks.                              | holds |       |
| script-3 | attach \| autocomplete \| calendar \| clock \| combobox \| confirm \| copier \| drag \| editor \| floater \| follow \| fullscreen \| intake \| interval \| menu \| overflow \| palette \| password \| player \| popout \| resizer \| rove \| splitter \| tagger \| time \| timer \| toaster \| tree \| wake \| wizard | veneer    | plugin | The markup alone hooks the component up.                                          | holds |       |
| script-4 | remote                                                                                                                                                                                                                                                                                                                | page      | plugin | The package does not hold it, so its code stands before the scope that starts it. | holds |       |

## Part

| id       | plugins | class | head    | scope   | code    | events | part   | why                                                               | state | today |
| -------- | ------- | ----- | ------- | ------- | ------- | ------ | ------ | ----------------------------------------------------------------- | ----- | ----- |
| script-5 | false   | false | absent  | absent  | absent  | absent | absent | The stylesheets alone run the example.                            | holds |       |
| script-6 | true    | false | printed | printed | absent  | listed | shown  | The plugins run it, and their events are what a reader builds on. | holds |       |
| script-7 | true    | true  | printed | printed | printed | absent | shown  | The class shows the events in use.                                | holds |       |
| script-8 | false   | true  | printed | absent  | printed | absent | shown  | The class creates every component it needs.                       | holds |       |

## Statement

| id        | gate   | hook         | fills | binds  | stands | why                                                                    | state | today |
| --------- | ------ | ------------ | ----- | ------ | ------ | ---------------------------------------------------------------------- | ----- | ----- |
| script-9  | open   |              |       | runs   | kept   | It serves every example of the class.                                  | holds |       |
| script-10 | absent |              |       | runs   | gone   | The markup holds nothing for it.                                       | holds |       |
| script-11 | held   | open \| held |       | runs   | kept   | The markup holds what it looks for.                                    | holds |       |
| script-12 | held   | absent       | true  | runs   | kept   | A kept part reads what it fills.                                       | holds |       |
| script-13 | held   | absent       | false | runs   | gone   | Its element is there and its hook is not, so a press would do nothing. | holds |       |
| script-14 |        |              |       | read   | kept   | The code after it reads the name.                                      | holds |       |
| script-15 |        |              |       | unread | gone   | No code reads the name.                                                | holds |       |

## Member

| id        | reader | lasts | why                                                          | state | today |
| --------- | ------ | ----- | ------------------------------------------------------------ | ----- | ----- |
| script-16 | code   | whole | The printed code calls it.                                   | holds |       |
| script-17 | engine | whole | The registry reads the host of each component that it holds. | holds |       |
| script-18 | absent | cut   | Nothing reads it.                                            | holds |       |
