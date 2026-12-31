# Autocomplete

Which door opens a `VeneerAutocomplete` popup over which text, what a remote response does after each dismissal, and which calls the engine answers inside its own commit.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                              |
| -------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| door     | condition | typing, `show`, ArrowDown, ArrowUp, Alt and ArrowDown, a press under `data-vn-pressable`, or a plain press without it                             |
| text     | condition | blank, match, or miss, against the listed options, or short for a text under `data-vn-min`                                                        |
| interim  | condition | what happens between the query and its response: nothing, `hide`, a focus move, Escape, `fail`, or `retry`                                        |
| source   | condition | whether the input names a `datalist`                                                                                                              |
| authored | condition | whether the listbox holds authored options                                                                                                        |
| after    | condition | what follows the completed word of a text area: space, newline, or end                                                                            |
| gate     | condition | what holds the field of an open list: free, disabled, fieldset for a disabled `fieldset` around it, or readonly                                   |
| commits  | outcome   | what a press on a row does to the field: written or nothing                                                                                       |
| options  | outcome   | the options the listbox offers: rendered, authored, or refused                                                                                    |
| list     | outcome   | the input's `list` attribute while the engine lives: taken or kept                                                                                |
| gap      | outcome   | whether the commit writes a space after the word: written or kept                                                                                 |
| loading  | condition | whether the frame holds a `data-vn-slow` row                                                                                                      |
| results  | condition | whether the response lists an option                                                                                                              |
| during   | condition | idle, or the event a listener calls from: select, input, change, or settled                                                                       |
| call     | condition | `select`, `show`, or `hide`                                                                                                                       |
| past     | condition | what the last query of a remote host asked: nothing, the same text, or other text, or dismissed where the field's own query waited and never left |
| promise  | condition | what the `on.query` hook returned: nothing, or a promise that resolved, rejected, or rejected after the next query left                           |
| failure  | outcome   | whether the failed row shows or hides                                                                                                             |
| busy     | outcome   | whether the host's `aria-busy="true"` holds or ends                                                                                               |
| popup    | outcome   | open or closed                                                                                                                                    |
| active   | outcome   | first, last, or nothing                                                                                                                           |
| late     | outcome   | the popup after the response: open or closed                                                                                                      |
| request  | outcome   | live or aborted                                                                                                                                   |
| answer   | outcome   | accepted or refused                                                                                                                               |
| asked    | outcome   | what the opening of a closed field asks a remote source for: the field's text or nothing                                                          |
| opens    | outcome   | what that opening shows at once: the options, or the loading row alone                                                                            |

## Opening

| id              | door                | text                    | popup  | active  | why                                                                                    | state | today |
| --------------- | ------------------- | ----------------------- | ------ | ------- | -------------------------------------------------------------------------------------- | ----- | ----- |
| autocomplete-1  |                     | miss                    | closed | nothing | Text that matches nothing shows no popup without an empty row.                         | holds |       |
| autocomplete-2  | type                | blank                   | closed | nothing | Typing blank text opens nothing.                                                       | holds |       |
| autocomplete-3  | type                | match                   | open   | nothing | Typing opens the matches and chooses none for free text.                               | holds |       |
| autocomplete-4  | show \| lower       | blank \| match          | open   | nothing | A request opens over blank text too, and chooses none.                                 | holds |       |
| autocomplete-5  | down                | blank \| match          | open   | first   | ArrowDown opens the matches on the first option.                                       | holds |       |
| autocomplete-6  | up                  | blank \| match          | open   | last    | ArrowUp opens the matches on the last option.                                          | holds |       |
| autocomplete-17 | plain               |                         | closed | nothing | A press moves the caret alone without `data-vn-pressable`.                             | holds |       |
| autocomplete-18 | press               | blank \| match \| short | open   | nothing | A press opens the matches, or every option over blank text, under `data-vn-pressable`. | holds |       |
| autocomplete-19 | none plain \| press | short                   | open   | nothing | A text under the least shows the short row alone.                                      | holds |       |

## Remote openings

| id              | door                                 | text  | past               | asked   | opens   | why                                                                        | state | today |
| --------------- | ------------------------------------ | ----- | ------------------ | ------- | ------- | -------------------------------------------------------------------------- | ----- | ----- |
| autocomplete-28 |                                      | blank | nothing            | nothing | options | Options that no source wrote answer a blank field.                         | holds |       |
| autocomplete-29 | show \| down \| up \| lower \| press |       | other \| dismissed | text    | loading | Options that answer another text never show, and the opening asks instead. | holds |       |
| autocomplete-30 |                                      |       | same               | nothing | options | Options that answer the text in the field show at once.                    | holds |       |
| autocomplete-31 |                                      | match | nothing            | text    | loading | Options that no source wrote answer no typed text, so the opening asks.    | holds |       |

## Remote responses

| id              | interim       | loading | results | late   | request | why                                                                                     | state | today |
| --------------- | ------------- | ------- | ------- | ------ | ------- | --------------------------------------------------------------------------------------- | ----- | ----- |
| autocomplete-7  | nothing       |         | true    | open   | live    | An undisturbed response opens the popup over its results.                               | holds |       |
| autocomplete-8  | nothing       |         | false   | closed | live    | An undisturbed response with no results closes a popup with no empty row.               | holds |       |
| autocomplete-9  | hide \| leave |         |         | closed | aborted | A dismissal aborts the request and keeps its late response closed.                      | holds |       |
| autocomplete-10 | escape        | true    |         | closed | aborted | Escape on the shown loading row dismisses the request.                                  | holds |       |
| autocomplete-11 | escape        | false   | true    | open   | live    | Without a loading row the popup is closed, so Escape passes it by.                      | holds |       |
| autocomplete-12 | escape        | false   | false   | closed | live    | Without a loading row the popup is closed, and no results open nothing.                 | holds |       |
| autocomplete-20 | fail          |         |         | closed | live    | A failed query lists no late response, and shows no popup without a failed row.         | holds |       |
| autocomplete-21 | retry         |         | true    | open   | aborted | A second request replaces the first, and its response opens the popup over its results. | holds |       |
| autocomplete-22 | retry         |         | false   | closed | aborted | A second request replaces the first, and no results open nothing.                       | holds |       |

## Returned promises

| id              | promise   | failure | busy  | why                                                                                        | state | today |
| --------------- | --------- | ------- | ----- | ------------------------------------------------------------------------------------------ | ----- | ----- |
| autocomplete-32 | absent    | hides   | holds | A hook that returns nothing leaves `aria-busy` to the page.                                | holds |       |
| autocomplete-37 | resolved  | hides   | ends  | A returned promise that resolves clears `aria-busy` after pending option mutations settle. | holds |       |
| autocomplete-33 | rejected  | shows   | ends  | A source that failed answers with the failed row, as `fail` does.                          | holds |       |
| autocomplete-34 | overtaken | hides   | holds | The rejection of an aborted query says nothing of the query that replaced it.              | holds |       |

## Borrowed list

| id              | source | authored | options  | list  | why                                                                                    | state | today |
| --------------- | ------ | -------- | -------- | ----- | -------------------------------------------------------------------------------------- | ----- | ----- |
| autocomplete-23 | true   | false    | rendered | taken | The engine renders a borrowed datalist and takes the browser's own list off the input. | holds |       |
| autocomplete-24 | true   | true     | refused  | kept  | Authored options beside a borrowed datalist leave two sources for one list.            | holds |       |
| autocomplete-25 | false  |          | authored | kept  | An input with no datalist lists the authored options.                                  | holds |       |

## Completed words

| id              | after          | gap     | why                                                                | state | today |
| --------------- | -------------- | ------- | ------------------------------------------------------------------ | ----- | ----- |
| autocomplete-26 | newline \| end | written | One space after a completed word keeps it apart from the next one. | holds |       |
| autocomplete-27 | space          | kept    | A space that follows the word stands.                              | holds |       |

## Unavailable field

| id              | gate                             | commits | why                                                           | state | today |
| --------------- | -------------------------------- | ------- | ------------------------------------------------------------- | ----- | ----- |
| autocomplete-35 | free                             | written | A press on a row writes a field that takes text.              | holds |       |
| autocomplete-36 | disabled \| fieldset \| readonly | nothing | A press on a row of an open list writes no unavailable field. | holds |       |

## Reentrant calls

| id              | during                    | call           | answer   | why                                                       | state | today |
| --------------- | ------------------------- | -------------- | -------- | --------------------------------------------------------- | ----- | ----- |
| autocomplete-13 | idle                      |                | accepted | An idle field answers every call.                         | holds |       |
| autocomplete-14 | select \| input \| change |                | refused  | A commit in progress refuses every call.                  | holds |       |
| autocomplete-15 | settled                   | select \| show | accepted | The settled commit's own event reports a finished commit. | holds |       |
| autocomplete-16 | settled                   | hide           | refused  | The settled commit closed the popup before its event.     | holds |       |
