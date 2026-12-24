# Combobox

What a `VeneerCombobox` settles typed text into, what each door lists and makes active, and which calls the engine answers inside its own commit.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                          |
| -------- | --------- | --------------------------------------------------------------------------------------------- |
| text     | condition | kept, blank after the person empties a label, typed, label, ambiguous, disabled, or unmatched |
| empty    | condition | whether the select's empty-value option is offered, disabled, or absent                       |
| prior    | condition | whether an earlier settlement refused text                                                    |
| vetoed   | condition | whether a listener prevents `select.vn.combobox`                                              |
| by       | condition | leave or enter                                                                                |
| door     | condition | a press, `show`, ArrowDown, ArrowUp, Alt and ArrowDown, or typing                             |
| chosen   | condition | whether the select holds a chosen option                                                      |
| during   | condition | idle, or the event a listener calls from: select, input, change, or settled                   |
| call     | condition | `select`, `clear`, `refresh`, `show`, or `hide`                                               |
| value    | outcome   | the select's value: kept, matched, or emptied                                                 |
| field    | outcome   | the input's text: label, blank, or typed                                                      |
| validity | outcome   | valid or refused                                                                              |
| listed   | outcome   | every or matches                                                                              |
| active   | outcome   | chosen, first, last, or nothing                                                               |
| answer   | outcome   | accepted or refused                                                                           |
| key      | condition | Enter, ArrowDown, or ArrowUp, pressed over typed text in a closed field                       |
| guard    | condition | nothing or prevented, read from the event                                                     |
| response | outcome   | whether the key settles the text or opens the popup: acts or nothing                          |

## Settlement

| id         | text                               | empty              | vetoed | value   | field | validity | why                                                                    | state | today |
| ---------- | ---------------------------------- | ------------------ | ------ | ------- | ----- | -------- | ---------------------------------------------------------------------- | ----- | ----- |
| combobox-1 | kept                               |                    |        | kept    | label | valid    | Kept text names the chosen option, so an earlier refusal ends.         | holds |       |
| combobox-2 | blank                              | offered            | false  | emptied | blank | valid    | Blank text commits the offered empty option.                           | holds |       |
| combobox-3 | blank                              | offered            | true   | kept    | blank | refused  | A vetoed commit of the offered empty option leaves blank text refused. | holds |       |
| combobox-4 | blank                              | disabled \| absent |        | emptied | blank | valid    | Blank text with no empty option to commit clears the select directly.  | holds |       |
| combobox-5 | label                              |                    | false  | matched | label | valid    | Text that names one enabled option commits it.                         | holds |       |
| combobox-6 | label                              |                    | true   | kept    | typed | refused  | A vetoed commit keeps the typed text and refuses it.                   | holds |       |
| combobox-7 | ambiguous \| disabled \| unmatched |                    |        | kept    | typed | refused  | Text that names no single enabled option stays as typed.               | holds |       |

## Opening

| id          | door                        | text           | chosen | listed  | active  | why                                                                         | state | today |
| ----------- | --------------------------- | -------------- | ------ | ------- | ------- | --------------------------------------------------------------------------- | ----- | ----- |
| combobox-8  | press \| show               |                | true   | every   | chosen  | A press lists every option on the chosen one, whatever the text.            | holds |       |
| combobox-9  | press \| show               |                | false  | every   | nothing | A press lists every option and makes none active where none is chosen.      | holds |       |
| combobox-10 | down \| up \| lower         | kept           | true   | every   | chosen  | An arrow over kept text opens the list a press opens.                       | holds |       |
| combobox-11 | down \| up \| lower         | kept           | false  | every   | nothing | An arrow over kept text opens the list a press opens.                       | holds |       |
| combobox-12 | none press \| show          | typed          |        | matches |         | Every door but a request for the whole list opens typed text's matches.     | holds |       |
| combobox-13 | down                        | typed \| blank |        |         | first   | ArrowDown over text the engine did not write opens on the first match.      | holds |       |
| combobox-14 | up                          | typed \| blank |        |         | last    | ArrowUp over text the engine did not write opens on the last match.         | holds |       |
| combobox-15 | lower                       | typed \| blank |        |         | nothing | Alt and ArrowDown over text the engine did not write open with none active. | holds |       |
| combobox-16 | type                        | typed          |        |         | first   | Typing makes the first match active.                                        | holds |       |
| combobox-17 | type                        | blank          |        |         | nothing | Blank text matches every option, so none is a choice.                       | holds |       |
| combobox-23 | down \| up \| lower \| type | blank          |        | every   |         | Blank text matches every option.                                            | holds |       |

## Reentrant calls

| id          | during                    | call                               | answer   | why                                                                     | state | today |
| ----------- | ------------------------- | ---------------------------------- | -------- | ----------------------------------------------------------------------- | ----- | ----- |
| combobox-18 | idle                      |                                    | accepted | An idle field answers every call.                                       | holds |       |
| combobox-19 | select \| input \| change | select \| clear \| show \| hide    | refused  | A commit in progress refuses every call that opens, closes, or commits. | holds |       |
| combobox-20 | select \| input \| change | refresh                            | accepted | A commit in progress reads the select again before it writes the field. | holds |       |
| combobox-21 | settled                   | select \| clear \| refresh \| show | accepted | The settled commit's own event reports a finished commit.               | holds |       |
| combobox-22 | settled                   | hide                               | refused  | The settled commit closed the popup before its event.                   | holds |       |

## Key guards

| id          | key                           | guard     | response | why                                                         | state | today |
| ----------- | ----------------------------- | --------- | -------- | ----------------------------------------------------------- | ----- | ----- |
| combobox-24 | Enter \| ArrowDown \| ArrowUp | nothing   | acts     | Enter settles typed text, and an arrow opens its matches.   | holds |       |
| combobox-25 | Enter \| ArrowDown \| ArrowUp | prevented | nothing  | A key another listener prevented settles and opens nothing. | holds |       |
