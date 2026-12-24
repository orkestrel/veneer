# Listbox

Which state `VeneerListbox` holds after each call, typed text, key, press, focus move, and author change, and which keys it prevents and commits on.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                         |
| --------- | --------- | ---------------------------------------------------------------------------- |
| from      | condition | closed, armed, open, active, or destroyed, read from the input's ARIA        |
| event     | condition | a public call, typed text, a key, a press, a focus move, or an author change |
| key       | condition | `KeyboardEvent.key`                                                          |
| held      | condition | nothing, a modifier key, composing, or prevented by another listener         |
| popup     | condition | `hasListboxPopover`                                                          |
| automatic | condition | the `automatic` option                                                       |
| to        | outcome   | closed, armed, open, active, or destroyed                                    |
| default   | outcome   | prevented or kept                                                            |
| commit    | outcome   | keyboard or nothing                                                          |
| list      | outcome   | whether the list and its active option stand as they were: kept or changed   |

## Lifecycle transitions

| id         | from                     | event                                                                      | popup | automatic | to        | why                                                                                    | state | today |
| ---------- | ------------------------ | -------------------------------------------------------------------------- | ----- | --------- | --------- | -------------------------------------------------------------------------------------- | ----- | ----- |
| listbox-1  | closed                   | expand                                                                     |       | false     | open      | An expand request shows the matches with no option chosen without automatic.           | holds |       |
| listbox-2  | closed                   | expand                                                                     |       | true      | active    | An expand request under automatic chooses the first match.                             | holds |       |
| listbox-3  | armed \| active          | expand                                                                     |       |           | active    | An option that still matches stays active through an expand request.                   | holds |       |
| listbox-4  | open                     | expand                                                                     |       |           | open      | A shown list refuses a second expand request.                                          | holds |       |
| listbox-5  | not destroyed            | collapse                                                                   |       |           | closed    | Collapse clears the active option whether or not the list showed.                      | holds |       |
| listbox-6  | closed \| armed          | activate                                                                   |       |           | armed     | An activate call on a closed list chooses an option and opens nothing.                 | holds |       |
| listbox-7  | open \| active           | activate                                                                   |       |           | active    | An activate call on a shown list chooses the option.                                   | holds |       |
| listbox-8  | closed \| armed          | clear                                                                      |       |           | closed    | Clearing the active option leaves a closed list closed.                                | holds |       |
| listbox-9  | open \| active           | clear                                                                      |       |           | open      | Clearing the active option leaves a shown list shown.                                  | holds |       |
| listbox-10 | closed                   | next \| previous                                                           |       |           | closed    | Movement calls refuse a closed list.                                                   | holds |       |
| listbox-11 | armed                    | next \| previous                                                           |       |           | armed     | Movement calls refuse a closed list and keep its active option.                        | holds |       |
| listbox-12 | open \| active           | next \| previous                                                           |       |           | active    | Movement calls choose an option on a shown list.                                       | holds |       |
| listbox-13 | not destroyed            | match                                                                      |       | false     | open      | Typed text that matches shows the list and clears the active option without automatic. | holds |       |
| listbox-14 | not destroyed            | match                                                                      |       | true      | active    | Typed text that matches under automatic chooses the first match.                       | holds |       |
| listbox-15 | not destroyed            | miss                                                                       |       |           | closed    | Typed text that matches nothing closes a list with no empty row.                       | holds |       |
| listbox-16 | not destroyed            | down \| up                                                                 |       |           | active    | A plain arrow opens a closed list and moves a shown one.                               | holds |       |
| listbox-17 | closed \| armed          | lower                                                                      |       |           | open      | Alt and ArrowDown open a closed list with no active option.                            | holds |       |
| listbox-18 | open                     | lower                                                                      |       |           | open      | Alt and ArrowDown leave a shown list as it stands.                                     | holds |       |
| listbox-19 | active                   | lower                                                                      |       |           | active    | Alt and ArrowDown leave a shown list and its active option as they stand.              | holds |       |
| listbox-20 | closed                   | raise                                                                      |       |           | closed    | Alt and ArrowUp open nothing.                                                          | holds |       |
| listbox-21 | armed                    | raise                                                                      |       |           | armed     | Alt and ArrowUp pass a closed list by.                                                 | holds |       |
| listbox-22 | open \| active           | raise                                                                      |       |           | closed    | Alt and ArrowUp close a shown list.                                                    | holds |       |
| listbox-23 | closed \| armed          | home \| end                                                                |       |           | closed    | Home and End clear the active option of a closed list.                                 | holds |       |
| listbox-24 | open \| active           | home \| end                                                                |       |           | open      | Home and End clear the active option of a shown list.                                  | holds |       |
| listbox-25 | open                     | enter                                                                      | true  |           | closed    | Enter with no active option closes a popup.                                            | holds |       |
| listbox-26 | open                     | enter                                                                      | false |           | open      | Enter with no active option leaves an in-flow list shown.                              | holds |       |
| listbox-27 | active                   | enter \| tab                                                               |       |           | active    | The composing engine closes the list after it takes the commit.                        | holds |       |
| listbox-28 | open                     | tab                                                                        |       |           | open      | Tab closes a list through the focus move that follows the key.                         | holds |       |
| listbox-29 | open \| active           | escape \| leave                                                            | true  |           | closed    | Escape and a focus move off the host close a popup.                                    | holds |       |
| listbox-30 | open                     | escape \| leave                                                            | false |           | open      | Escape and a focus move off the host leave an in-flow list to its container.           | holds |       |
| listbox-31 | active                   | escape \| leave                                                            | false |           | active    | Escape and a focus move off the host leave an in-flow list to its container.           | holds |       |
| listbox-32 | armed                    | leave                                                                      | true  |           | closed    | A focus move off the host collapses a popup and so clears its active option.           | holds |       |
| listbox-33 | armed                    | leave                                                                      | false |           | armed     | A focus move off the host leaves an in-flow list to its container.                     | holds |       |
| listbox-34 | closed                   | enter \| tab \| escape \| leave \| press \| withhold \| disable \| replace |       |           | closed    | A closed list with no active option has nothing to dismiss or revalidate.              | holds |       |
| listbox-35 | armed                    | enter \| tab \| escape \| press                                            |       |           | armed     | A closed list passes its keys through and keeps its active option.                     | holds |       |
| listbox-36 | open                     | press \| withhold \| disable                                               |       |           | open      | A press hands its option to the composing engine, and other options still show.        | holds |       |
| listbox-37 | active                   | press                                                                      |       |           | active    | A press hands its option to the composing engine.                                      | holds |       |
| listbox-38 | armed                    | withhold \| disable                                                        |       |           | closed    | An option the author hides or disables stops being the active option.                  | holds |       |
| listbox-39 | active                   | withhold \| disable                                                        |       |           | open      | An option the author hides or disables stops being the active option.                  | holds |       |
| listbox-40 | none closed \| destroyed | replace                                                                    |       |           | closed    | A list the author empties shows nothing, so it closes.                                 | holds |       |
| listbox-41 | not destroyed            | destroy                                                                    |       |           | destroyed | Teardown ends every live state.                                                        | holds |       |
| listbox-42 | destroyed                |                                                                            |       |           | destroyed | A destroyed listbox answers nothing.                                                   | holds |       |

## Key guards

| id         | from            | key                  | held                         | popup | default   | commit   | why                                                                     | state | today |
| ---------- | --------------- | -------------------- | ---------------------------- | ----- | --------- | -------- | ----------------------------------------------------------------------- | ----- | ----- |
| listbox-43 |                 |                      | control \| meta \| composing |       | kept      | nothing  | Control, Meta, and composition pass every key through.                  | holds |       |
| listbox-44 |                 | ArrowDown \| ArrowUp | nothing                      |       | prevented | nothing  | A plain arrow belongs to the list.                                      | holds |       |
| listbox-45 |                 | ArrowDown \| ArrowUp | shift                        |       | kept      | nothing  | Shift and an arrow select text in the field.                            | holds |       |
| listbox-46 |                 | ArrowDown            | alt                          |       | prevented | nothing  | Alt and ArrowDown open the list.                                        | holds |       |
| listbox-47 | closed \| armed | ArrowUp              | alt                          |       | kept      | nothing  | Alt and ArrowUp pass a closed list by.                                  | holds |       |
| listbox-48 | open \| active  | ArrowUp              | alt                          |       | prevented | nothing  | Alt and ArrowUp close a shown list.                                     | holds |       |
| listbox-49 |                 | Home \| End          | nothing \| shift \| alt      |       | kept      | nothing  | Home and End move the caret.                                            | holds |       |
| listbox-50 | active          | Enter                | nothing \| shift             |       | prevented | keyboard | Enter commits the active option and submits no form.                    | holds |       |
| listbox-51 | not active      | Enter                | nothing \| shift             |       | kept      | nothing  | Enter without an active option on a shown list passes through.          | holds |       |
| listbox-52 |                 | Enter                | alt                          |       | kept      | nothing  | Alt and Enter pass through.                                             | holds |       |
| listbox-53 | active          | Tab                  | nothing \| shift             | true  | kept      | keyboard | Tab commits a popup's active option and moves focus on.                 | holds |       |
| listbox-54 | active          | Tab                  | nothing \| shift             | false | kept      | nothing  | Tab leaves an in-flow list without a commit.                            | holds |       |
| listbox-55 | not active      | Tab                  | nothing \| shift             |       | kept      | nothing  | Tab without an active option on a shown list moves focus alone.         | holds |       |
| listbox-56 |                 | Tab                  | alt                          |       | kept      | nothing  | Alt and Tab pass through.                                               | holds |       |
| listbox-57 | open \| active  | Escape               | nothing \| shift \| alt      | true  | prevented | nothing  | Escape on a shown popup stops there, so an enclosing dialog stays open. | holds |       |
| listbox-58 | closed \| armed | Escape               | nothing \| shift \| alt      |       | kept      | nothing  | Escape on a closed list reaches the enclosing dialog.                   | holds |       |
| listbox-59 | open \| active  | Escape               | nothing \| shift \| alt      | false | kept      | nothing  | Escape on an in-flow list reaches the enclosing dialog.                 | holds |       |
| listbox-60 |                 |                      | prevented                    |       | prevented | nothing  | A key another listener prevented commits nothing.                       | holds |       |

## Prevented keys

| id         | held      | list | why                                                                        | state | today |
| ---------- | --------- | ---- | -------------------------------------------------------------------------- | ----- | ----- |
| listbox-61 | prevented | kept | A key another listener prevented opens, moves, clears, and closes nothing. | holds |       |
