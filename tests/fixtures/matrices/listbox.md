# Listbox

Which state `VeneerListbox` holds after each call, typed text, key, press, focus move, and author change, which keys it prevents and commits on, how it treats each row, and when it filters and reports.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                              |
| --------- | --------- | ----------------------------------------------------------------------------------------------------------------- |
| from      | condition | closed, armed, open, active, or destroyed, read from the input's ARIA                                             |
| event     | condition | a public call, typed text, a key, a press, a focus move, or an author change                                      |
| key       | condition | `KeyboardEvent.key`                                                                                               |
| held      | condition | nothing, a modifier key, composing, or prevented by another listener                                              |
| popup     | condition | `hasListboxPopover`                                                                                               |
| automatic | condition | the `automatic` option                                                                                            |
| to        | outcome   | closed, armed, open, active, or destroyed                                                                         |
| default   | outcome   | prevented or kept                                                                                                 |
| commit    | outcome   | keyboard or nothing                                                                                               |
| list      | outcome   | whether the list and its active option stand as they were: kept or changed                                        |
| row       | condition | plain, or pinned by `data-vn-pinned`                                                                              |
| text      | condition | where the row holds the typed text: match in its own text, aside in its `data-vn-aside` descendant alone, or miss |
| source    | condition | local, remote by `data-vn-filter="none"`, or busy by `aria-busy="true"`                                           |
| bar       | condition | nothing, disabled by `aria-disabled`, or withheld by the author's `hidden`                                        |
| matches   | condition | whether an enabled plain row matches: some or zero                                                                |
| value     | condition | whether a row that replaces the active one reads the same value: same or other                                    |
| wait      | condition | nothing, debounce, or request, read from the query for the text in the field                                      |
| phase     | condition | compose for a changed composing text, or commit for the end of the composition on the same text                   |
| query     | condition | whether the host sends queries for its text: sent or unsent                                                       |
| change    | condition | expansion, active, count, reverted, or destroyed: what one task changes                                           |
| display   | outcome   | shown or hidden                                                                                                   |
| paint     | outcome   | painted or plain                                                                                                  |
| tally     | outcome   | counted or omitted                                                                                                |
| candidate | outcome   | offered or refused                                                                                                |
| lead      | outcome   | the option automatic activation chooses: match, pinned, or nothing                                                |
| successor | outcome   | whether the active option moves to the replacement: follows or clears                                             |
| taken     | outcome   | the pinned active row's commit: keyboard or nothing                                                               |
| filter    | outcome   | ran or skipped                                                                                                    |
| report    | outcome   | one or nothing                                                                                                    |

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

## Row rules

| id         | row    | text          | source | bar      | display | paint   | tally   | candidate | why                                                                            | state | today |
| ---------- | ------ | ------------- | ------ | -------- | ------- | ------- | ------- | --------- | ------------------------------------------------------------------------------ | ----- | ----- |
| listbox-62 | pinned |               |        |          | shown   | plain   | omitted |           | A pinned row shows under every query and stays out of the paint and the count. | holds |       |
| listbox-63 | pinned |               |        | nothing  |         |         |         | offered   | An enabled pinned row takes movement and a commit whatever matches.            | holds |       |
| listbox-64 |        |               |        | disabled |         |         | omitted | refused   | A disabled row takes neither movement nor a commit.                            | holds |       |
| listbox-65 | plain  | match         | local  |          | shown   | painted |         |           | A matching row shows with its match painted.                                   | holds |       |
| listbox-66 | plain  | match         | local  | nothing  |         |         | counted | offered   | An enabled match counts and takes movement.                                    | holds |       |
| listbox-67 | plain  | miss \| aside | local  |          | hidden  | plain   | omitted | refused   | Text that only an aside holds matches nothing.                                 | holds |       |
| listbox-68 | plain  |               | remote |          | shown   | plain   |         |           | A remote host shows every row its application supplies.                        | holds |       |
| listbox-69 | plain  |               | remote | nothing  |         |         | counted | offered   | An enabled remote row counts and takes movement.                               | holds |       |
| listbox-70 | plain  |               | busy   |          | hidden  | plain   | omitted | refused   | A plain row waits for the answer.                                              | holds |       |

## Automatic lead

| id         | matches | bar      | source          | lead    | why                                                  | state | today |
| ---------- | ------- | -------- | --------------- | ------- | ---------------------------------------------------- | ----- | ----- |
| listbox-71 | some    |          | local \| remote | match   | The first match leads a pinned row that precedes it. | holds |       |
| listbox-72 | zero    | nothing  | local \| remote | pinned  | An enabled pinned row leads when nothing matches.    | holds |       |
| listbox-73 | zero    | disabled | local \| remote | nothing | A disabled pinned row never leads.                   | holds |       |
| listbox-74 |         |          | busy            | nothing | No row leads before the answer.                      | holds |       |

## Active replacement

| id         | value | bar                  | successor | why                                                              | state | today |
| ---------- | ----- | -------------------- | --------- | ---------------------------------------------------------------- | ----- | ----- |
| listbox-75 | same  | nothing              | follows   | The active option moves to the replacement that reads its value. | holds |       |
| listbox-76 | same  | disabled \| withheld | clears    | A replacement that is no candidate takes nothing over.           | holds |       |
| listbox-77 | other |                      | clears    | A replacement with another value takes nothing over.             | holds |       |

## Waiting keys

| id         | key   | wait                | popup | taken    | why                                                                  | state | today |
| ---------- | ----- | ------------------- | ----- | -------- | -------------------------------------------------------------------- | ----- | ----- |
| listbox-78 |       | debounce \| request |       | nothing  | A key commits nothing while the rows wait for the text in the field. | holds |       |
| listbox-79 | Enter | nothing             |       | keyboard | Enter commits an active pinned row after the answer.                 | holds |       |
| listbox-80 | Tab   | nothing             | true  | keyboard | Tab commits a popup's active pinned row after the answer.            | holds |       |
| listbox-81 | Tab   | nothing             | false | nothing  | Tab leaves an in-flow list without a commit.                         | holds |       |

## Composed text

| id         | phase   | query  | filter  | why                                                        | state | today |
| ---------- | ------- | ------ | ------- | ---------------------------------------------------------- | ----- | ----- |
| listbox-82 | compose | unsent | ran     | Composing text filters before the composition ends.        | holds |       |
| listbox-83 | commit  | unsent | skipped | The end of a composition filters no text a second time.    | holds |       |
| listbox-84 | compose | sent   | skipped | A host that sends queries asks for no text in composition. | holds |       |
| listbox-85 | commit  | sent   | ran     | A host that sends queries asks for the committed text.     | holds |       |

## State report

| id         | change                       | report  | why                                                     | state | today |
| ---------- | ---------------------------- | ------- | ------------------------------------------------------- | ----- | ----- |
| listbox-86 | expansion \| active \| count | one     | The changes of one task report together.                | holds |       |
| listbox-87 | reverted                     | nothing | A task that ends in the reported state reports nothing. | holds |       |
| listbox-88 | destroyed                    | nothing | A destroyed listbox drops the report that waits.        | holds |       |
