# Autocomplete

Which door opens a `VeneerAutocomplete` popup over which text, what a remote response does after each dismissal, and which calls the engine answers inside its own commit.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                        |
| ------- | --------- | --------------------------------------------------------------------------- |
| door    | condition | typing, `show`, ArrowDown, ArrowUp, or Alt and ArrowDown                    |
| text    | condition | blank, match, or miss, against the listed options                           |
| interim | condition | what happens between the query and its response                             |
| loading | condition | whether the frame holds a `data-vn-loading` row                             |
| results | condition | whether the response lists an option                                        |
| during  | condition | idle, or the event a listener calls from: select, input, change, or settled |
| call    | condition | `select`, `show`, or `hide`                                                 |
| popup   | outcome   | open or closed                                                              |
| active  | outcome   | first, last, or nothing                                                     |
| late    | outcome   | the popup after the response: open or closed                                |
| request | outcome   | live or aborted                                                             |
| answer  | outcome   | accepted or refused                                                         |

## Opening

| id             | door          | text           | popup  | active  | why                                                            | state | today |
| -------------- | ------------- | -------------- | ------ | ------- | -------------------------------------------------------------- | ----- | ----- |
| autocomplete-1 |               | miss           | closed | nothing | Text that matches nothing shows no popup without an empty row. | holds |       |
| autocomplete-2 | type          | blank          | closed | nothing | Typing blank text opens nothing.                               | holds |       |
| autocomplete-3 | type          | match          | open   | nothing | Typing opens the matches and chooses none for free text.       | holds |       |
| autocomplete-4 | show \| lower | blank \| match | open   | nothing | A request opens over blank text too, and chooses none.         | holds |       |
| autocomplete-5 | down          | blank \| match | open   | first   | ArrowDown opens the matches on the first option.               | holds |       |
| autocomplete-6 | up            | blank \| match | open   | last    | ArrowUp opens the matches on the last option.                  | holds |       |

## Remote responses

| id              | interim       | loading | results | late   | request | why                                                                       | state | today |
| --------------- | ------------- | ------- | ------- | ------ | ------- | ------------------------------------------------------------------------- | ----- | ----- |
| autocomplete-7  | nothing       |         | true    | open   | live    | An undisturbed response opens the popup over its results.                 | holds |       |
| autocomplete-8  | nothing       |         | false   | closed | live    | An undisturbed response with no results closes a popup with no empty row. | holds |       |
| autocomplete-9  | hide \| leave |         |         | closed | aborted | A dismissal aborts the request and keeps its late response closed.        | holds |       |
| autocomplete-10 | escape        | true    |         | closed | aborted | Escape on the shown loading row dismisses the request.                    | holds |       |
| autocomplete-11 | escape        | false   | true    | open   | live    | Without a loading row the popup is closed, so Escape passes it by.        | holds |       |
| autocomplete-12 | escape        | false   | false   | closed | live    | Without a loading row the popup is closed, and no results open nothing.   | holds |       |

## Reentrant calls

| id              | during                    | call           | answer   | why                                                       | state | today |
| --------------- | ------------------------- | -------------- | -------- | --------------------------------------------------------- | ----- | ----- |
| autocomplete-13 | idle                      |                | accepted | An idle field answers every call.                         | holds |       |
| autocomplete-14 | select \| input \| change |                | refused  | A commit in progress refuses every call.                  | holds |       |
| autocomplete-15 | settled                   | select \| show | accepted | The settled commit's own event reports a finished commit. | holds |       |
| autocomplete-16 | settled                   | hide           | refused  | The settled commit closed the popup before its event.     | holds |       |
