# Listbox

Which state `VeneerListbox` holds after each call, typed text, key, press, focus move, and author change, which keys it prevents and commits on, how it treats each row, and when it filters and reports.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                                        |
| --------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| from      | condition | closed, armed, open, active, or destroyed, read from the input's ARIA                                                                                       |
| event     | condition | a public call, typed text, a key, a press, a focus move, a field that vanishes from view, or an author change                                               |
| key       | condition | `KeyboardEvent.key`                                                                                                                                         |
| held      | condition | nothing, a modifier key, composing by `isComposing`, coded by `keyCode` 229, repeat, or prevented by another listener                                       |
| popup     | condition | the frame's `popover`                                                                                                                                       |
| automatic | condition | the `automatic` option                                                                                                                                      |
| to        | outcome   | closed, armed, open, active, or destroyed                                                                                                                   |
| default   | outcome   | prevented or kept                                                                                                                                           |
| commit    | outcome   | keyboard or nothing                                                                                                                                         |
| list      | outcome   | whether the list and its active option stand as they were: kept or changed                                                                                  |
| row       | condition | plain, or pinned by `data-vn-pinned`                                                                                                                        |
| text      | condition | where the row holds the typed text: match in its own text, keywords in its `data-vn-keywords` alone, aside in its `data-vn-aside` descendant alone, or miss |
| source    | condition | local, remote by `data-vn-filter="none"`, busy by `aria-busy="true"` before a list shows, or kept by it after one shows                                     |
| bar       | condition | nothing, disabled by `aria-disabled`, or withheld by the author's `hidden`                                                                                  |
| disabled  | condition | whether a disabled plain row matches: some or zero                                                                                                          |
| earlier   | condition | how the query names the earlier of two rows: whole label, label start, word start, part of the text, or keywords                                            |
| later     | condition | how the query names the later of the two rows, by the values of `earlier`                                                                                   |
| place     | condition | whether the option that becomes active is the first shown one of its group or a later one                                                                   |
| answer    | condition | running, answered, or failed for the query of the text in the field, or short for a text under `min`                                                        |
| listed    | condition | whether rows stood in the shown list before that text                                                                                                       |
| matches   | condition | whether an enabled plain row matches: some or zero                                                                                                          |
| value     | condition | whether a row that replaces the active one reads the same value: same or other                                                                              |
| wait      | condition | nothing, debounce, or request, read from the query for the text in the field                                                                                |
| phase     | condition | compose for a changed composing text, or commit for the end of the composition on the same text                                                             |
| query     | condition | whether the host sends queries for its text: sent or unsent                                                                                                 |
| change    | condition | expansion, active, count, reverted, or destroyed: what one task changes                                                                                     |
| field     | condition | whether the closed field is blank or holds typed text                                                                                                       |
| past      | condition | what the last query asked: nothing, the same text, or other text, or dismissed where the field's own query waited and never left                            |
| display   | outcome   | shown or hidden                                                                                                                                             |
| paint     | outcome   | painted or plain                                                                                                                                            |
| tally     | outcome   | counted or omitted                                                                                                                                          |
| candidate | outcome   | offered or refused                                                                                                                                          |
| lead      | outcome   | the option automatic activation chooses: match, pinned, or nothing                                                                                          |
| successor | outcome   | whether the active option moves to the replacement: follows or clears                                                                                       |
| taken     | outcome   | the pinned active row's commit: keyboard or nothing                                                                                                         |
| filter    | outcome   | ran or skipped                                                                                                                                              |
| report    | outcome   | one or nothing                                                                                                                                              |
| best      | outcome   | the row automatic activation chooses: earlier or later                                                                                                      |
| title     | outcome   | whether the group's label scrolls into view: scrolled or left                                                                                               |
| rows      | outcome   | the plain rows: shown or hidden                                                                                                                             |
| notice    | outcome   | the state row that shows: loading, failed, short, or nothing                                                                                                |
| status    | outcome   | the kind of sentence the engine announces: count, failure, least, or nothing                                                                                |
| sentence  | outcome   | the counting sentence: count, unavailable, or empty                                                                                                         |
| pressed   | outcome   | what a press on a plain row commits: pointer or nothing                                                                                                     |
| asked     | outcome   | what a press or another opening of the closed field of a remote host asks its source for: the field's text or nothing                                       |
| expansion | outcome   | whether the list opens past the gate: shown or refused                                                                                                      |
| gate      | condition | what stands before an opening: free, disabled, fieldset for a disabled `fieldset` around the field, readonly, or prevented for a prevented `beforetoggle`   |
| opens     | outcome   | what that opening shows at once: the plain rows, or the loading row alone                                                                                   |
| role      | condition | ARIA role of the item: menuitemcheckbox, menuitemradio, option, or menuitem                                                                                 |
| checked   | condition | `aria-checked` state on the item: on (`"true"`), off (`"false"`), or absent                                                                                 |
| svg       | condition | whether the item contains an application `svg` element                                                                                                      |
| glyph     | outcome   | whether `::before` draws the check glyph: visible, hidden, or absent                                                                                        |
| gutter    | outcome   | whether start padding reserves room for the mark: reserved or bootstrap                                                                                     |

## Lifecycle transitions

| id          | from                     | event                                                                      | popup | automatic | to        | why                                                                                    | state | today |
| ----------- | ------------------------ | -------------------------------------------------------------------------- | ----- | --------- | --------- | -------------------------------------------------------------------------------------- | ----- | ----- |
| listbox-1   | closed                   | expand                                                                     |       | false     | open      | An expand request shows the matches with no option chosen without automatic.           | holds |       |
| listbox-2   | closed                   | expand                                                                     |       | true      | active    | An expand request under automatic chooses the best match.                              | holds |       |
| listbox-3   | armed \| active          | expand                                                                     |       |           | active    | An option that still matches stays active through an expand request.                   | holds |       |
| listbox-4   | open                     | expand                                                                     |       |           | open      | A shown list refuses a second expand request.                                          | holds |       |
| listbox-5   | not destroyed            | collapse                                                                   |       |           | closed    | Collapse clears the active option whether or not the list showed.                      | holds |       |
| listbox-6   | closed \| armed          | activate                                                                   |       |           | armed     | An activate call on a closed list chooses an option and opens nothing.                 | holds |       |
| listbox-7   | open \| active           | activate                                                                   |       |           | active    | An activate call on a shown list chooses the option.                                   | holds |       |
| listbox-8   | closed \| armed          | clear                                                                      |       |           | closed    | Clearing the active option leaves a closed list closed.                                | holds |       |
| listbox-9   | open \| active           | clear                                                                      |       |           | open      | Clearing the active option leaves a shown list shown.                                  | holds |       |
| listbox-10  | closed                   | next \| previous                                                           |       |           | closed    | Movement calls refuse a closed list.                                                   | holds |       |
| listbox-11  | armed                    | next \| previous                                                           |       |           | armed     | Movement calls refuse a closed list and keep its active option.                        | holds |       |
| listbox-12  | open \| active           | next \| previous                                                           |       |           | active    | Movement calls choose an option on a shown list.                                       | holds |       |
| listbox-13  | not destroyed            | match                                                                      |       | false     | open      | Typed text that matches shows the list and clears the active option without automatic. | holds |       |
| listbox-14  | not destroyed            | match                                                                      |       | true      | active    | Typed text that matches under automatic chooses the best match.                        | holds |       |
| listbox-15  | not destroyed            | miss                                                                       |       |           | closed    | Typed text that matches nothing closes a list with no empty row.                       | holds |       |
| listbox-16  | not destroyed            | down \| up                                                                 |       |           | active    | A plain arrow opens a closed list and moves a shown one.                               | holds |       |
| listbox-17  | closed \| armed          | lower                                                                      |       |           | open      | Alt and ArrowDown open a closed list with no active option.                            | holds |       |
| listbox-18  | open                     | lower                                                                      |       |           | open      | Alt and ArrowDown leave a shown list as it stands.                                     | holds |       |
| listbox-19  | active                   | lower                                                                      |       |           | active    | Alt and ArrowDown leave a shown list and its active option as they stand.              | holds |       |
| listbox-20  | closed                   | raise                                                                      |       |           | closed    | Alt and ArrowUp open nothing.                                                          | holds |       |
| listbox-21  | armed                    | raise                                                                      |       |           | armed     | Alt and ArrowUp pass a closed list by.                                                 | holds |       |
| listbox-22  | open \| active           | raise                                                                      |       |           | closed    | Alt and ArrowUp close a shown list.                                                    | holds |       |
| listbox-23  | closed \| armed          | home \| end                                                                |       | false     | closed    | Home and End clear the active option of a closed list without automatic.               | holds |       |
| listbox-24  | open \| active           | home \| end                                                                |       | false     | open      | Home and End clear the active option of a shown list without automatic.                | holds |       |
| listbox-89  | closed                   | home \| end                                                                |       | true      | closed    | Home and End move the caret alone under automatic.                                     | holds |       |
| listbox-90  | armed                    | home \| end                                                                |       | true      | armed     | Home and End keep the active option of a closed list under automatic.                  | holds |       |
| listbox-91  | open                     | home \| end                                                                |       | true      | open      | Home and End move the caret alone under automatic.                                     | holds |       |
| listbox-92  | active                   | home \| end                                                                |       | true      | active    | Home and End keep the active option of a shown list under automatic.                   | holds |       |
| listbox-93  | closed                   | pagedown \| pageup                                                         |       |           | closed    | Page Down and Page Up pass a closed list by.                                           | holds |       |
| listbox-94  | armed                    | pagedown \| pageup                                                         |       |           | armed     | Page Down and Page Up pass a closed list by and keep its active option.                | holds |       |
| listbox-95  | open \| active           | pagedown \| pageup                                                         |       |           | active    | Page Down and Page Up move through a shown list by its whole rows in view.             | holds |       |
| listbox-96  | open \| active           | vanish                                                                     | true  |           | closed    | A shown popup closes after its whole field scrolls out of view.                        | holds |       |
| listbox-97  | closed                   | vanish                                                                     |       |           | closed    | A closed list has nothing to close with its field.                                     | holds |       |
| listbox-98  | armed                    | vanish                                                                     |       |           | armed     | A closed list keeps its active option while its field is out of view.                  | holds |       |
| listbox-99  | open                     | vanish                                                                     | false |           | open      | An in-flow list scrolls with its container.                                            | holds |       |
| listbox-100 | active                   | vanish                                                                     | false |           | active    | An in-flow list scrolls with its container and keeps its active option.                | holds |       |
| listbox-25  | open                     | enter                                                                      | true  |           | closed    | Enter with no active option closes a popup.                                            | holds |       |
| listbox-26  | open                     | enter                                                                      | false |           | open      | Enter with no active option leaves an in-flow list shown.                              | holds |       |
| listbox-27  | active                   | enter \| tab                                                               |       |           | active    | The composing engine closes the list after it takes the commit.                        | holds |       |
| listbox-28  | open                     | tab                                                                        |       |           | open      | Tab closes a list through the focus move that follows the key.                         | holds |       |
| listbox-29  | open \| active           | escape \| leave                                                            | true  |           | closed    | Escape and a focus move off the host close a popup.                                    | holds |       |
| listbox-30  | open                     | escape \| leave                                                            | false |           | open      | Escape and a focus move off the host leave an in-flow list to its container.           | holds |       |
| listbox-31  | active                   | escape \| leave                                                            | false |           | active    | Escape and a focus move off the host leave an in-flow list to its container.           | holds |       |
| listbox-32  | armed                    | leave                                                                      | true  |           | closed    | A focus move off the host collapses a popup and so clears its active option.           | holds |       |
| listbox-33  | armed                    | leave                                                                      | false |           | armed     | A focus move off the host leaves an in-flow list to its container.                     | holds |       |
| listbox-34  | closed                   | enter \| tab \| escape \| leave \| press \| withhold \| disable \| replace |       |           | closed    | A closed list with no active option has nothing to dismiss or revalidate.              | holds |       |
| listbox-35  | armed                    | enter \| tab \| escape \| press                                            |       |           | armed     | A closed list passes its keys through and keeps its active option.                     | holds |       |
| listbox-36  | open                     | press \| withhold \| disable                                               |       |           | open      | A press hands its option to the composing engine, and other options still show.        | holds |       |
| listbox-37  | active                   | press                                                                      |       |           | active    | A press hands its option to the composing engine.                                      | holds |       |
| listbox-38  | armed                    | withhold \| disable                                                        |       |           | closed    | An option the author hides or disables stops being the active option.                  | holds |       |
| listbox-39  | active                   | withhold \| disable                                                        |       |           | open      | An option the author hides or disables stops being the active option.                  | holds |       |
| listbox-40  | none closed \| destroyed | replace                                                                    |       |           | closed    | A list the author empties shows nothing, so it closes.                                 | holds |       |
| listbox-41  | not destroyed            | destroy                                                                    |       |           | destroyed | Teardown ends every live state.                                                        | holds |       |
| listbox-42  | destroyed                |                                                                            |       |           | destroyed | A destroyed listbox answers nothing.                                                   | holds |       |

## Key guards

| id          | from            | key                  | held                                  | popup | default   | commit   | why                                                                     | state | today |
| ----------- | --------------- | -------------------- | ------------------------------------- | ----- | --------- | -------- | ----------------------------------------------------------------------- | ----- | ----- |
| listbox-43  |                 |                      | control \| meta \| composing \| coded |       | kept      | nothing  | Control, Meta, and composition pass every key through.                  | holds |       |
| listbox-44  |                 | ArrowDown \| ArrowUp | nothing \| repeat                     |       | prevented | nothing  | A plain arrow belongs to the list.                                      | holds |       |
| listbox-45  |                 | ArrowDown \| ArrowUp | shift                                 |       | kept      | nothing  | Shift and an arrow select text in the field.                            | holds |       |
| listbox-46  |                 | ArrowDown            | alt                                   |       | prevented | nothing  | Alt and ArrowDown open the list.                                        | holds |       |
| listbox-47  | closed \| armed | ArrowUp              | alt                                   |       | kept      | nothing  | Alt and ArrowUp pass a closed list by.                                  | holds |       |
| listbox-48  | open \| active  | ArrowUp              | alt                                   |       | prevented | nothing  | Alt and ArrowUp close a shown list.                                     | holds |       |
| listbox-49  |                 | Home \| End          | nothing \| shift \| alt \| repeat     |       | kept      | nothing  | Home and End move the caret.                                            | holds |       |
| listbox-50  | active          | Enter                | nothing \| shift                      |       | prevented | keyboard | Enter commits the active option and submits no form.                    | holds |       |
| listbox-51  | not active      | Enter                | nothing \| shift                      |       | kept      | nothing  | Enter without an active option on a shown list passes through.          | holds |       |
| listbox-52  |                 | Enter                | alt                                   |       | kept      | nothing  | Alt and Enter pass through.                                             | holds |       |
| listbox-101 |                 | Enter                | repeat                                |       | prevented | nothing  | A held Enter commits nothing after its first key and submits no form.   | holds |       |
| listbox-102 | open \| active  | PageDown \| PageUp   | nothing \| repeat                     |       | prevented | nothing  | A plain page key belongs to a shown list and scrolls no page.           | holds |       |
| listbox-103 | closed \| armed | PageDown \| PageUp   | nothing \| repeat                     |       | kept      | nothing  | A plain page key passes a closed list by.                               | holds |       |
| listbox-104 |                 | PageDown \| PageUp   | shift \| alt                          |       | kept      | nothing  | Shift or Alt and a page key pass through.                               | holds |       |
| listbox-53  | active          | Tab                  | nothing \| shift \| repeat            | true  | kept      | keyboard | Tab commits a popup's active option and moves focus on.                 | holds |       |
| listbox-54  | active          | Tab                  | nothing \| shift \| repeat            | false | kept      | nothing  | Tab leaves an in-flow list without a commit.                            | holds |       |
| listbox-55  | not active      | Tab                  | nothing \| shift \| repeat            |       | kept      | nothing  | Tab without an active option on a shown list moves focus alone.         | holds |       |
| listbox-56  |                 | Tab                  | alt                                   |       | kept      | nothing  | Alt and Tab pass through.                                               | holds |       |
| listbox-57  | open \| active  | Escape               | nothing \| shift \| alt \| repeat     | true  | prevented | nothing  | Escape on a shown popup stops there, so an enclosing dialog stays open. | holds |       |
| listbox-58  | closed \| armed | Escape               | nothing \| shift \| alt \| repeat     |       | kept      | nothing  | Escape on a closed list reaches the enclosing dialog.                   | holds |       |
| listbox-59  | open \| active  | Escape               | nothing \| shift \| alt \| repeat     | false | kept      | nothing  | Escape on an in-flow list reaches the enclosing dialog.                 | holds |       |
| listbox-60  |                 |                      | prevented                             |       | prevented | nothing  | A key another listener prevented commits nothing.                       | holds |       |

## Prevented keys

| id         | held      | list | why                                                                        | state | today |
| ---------- | --------- | ---- | -------------------------------------------------------------------------- | ----- | ----- |
| listbox-61 | prevented | kept | A key another listener prevented opens, moves, clears, and closes nothing. | holds |       |

## Row rules

| id          | row    | text                      | source         | bar      | display | paint   | tally   | candidate | why                                                                            | state | today |
| ----------- | ------ | ------------------------- | -------------- | -------- | ------- | ------- | ------- | --------- | ------------------------------------------------------------------------------ | ----- | ----- |
| listbox-62  | pinned |                           |                |          | shown   | plain   | omitted |           | A pinned row shows under every query and stays out of the paint and the count. | holds |       |
| listbox-63  | pinned |                           |                | nothing  |         |         |         | offered   | An enabled pinned row takes movement and a commit whatever matches.            | holds |       |
| listbox-64  |        |                           |                | disabled |         |         | omitted | refused   | A disabled row takes neither movement nor a commit.                            | holds |       |
| listbox-65  | plain  | match                     | local          |          | shown   | painted |         |           | A matching row shows with its match painted.                                   | holds |       |
| listbox-105 | plain  | keywords                  | local          |          | shown   | plain   |         |           | Keywords match and take no paint.                                              | holds |       |
| listbox-66  | plain  | match \| keywords         | local          | nothing  |         |         | counted | offered   | An enabled match counts and takes movement.                                    | holds |       |
| listbox-67  | plain  | miss \| aside             | local          |          | hidden  | plain   | omitted | refused   | Text that only an aside holds matches nothing.                                 | holds |       |
| listbox-68  | plain  |                           | remote         |          | shown   |         |         |           | A remote host shows every row its application supplies.                        | holds |       |
| listbox-106 | plain  | match                     | remote \| kept |          |         | painted |         |           | A row takes the paint of the text it holds, whoever matched it.                | holds |       |
| listbox-107 | plain  | miss \| aside \| keywords | remote \| kept |          |         | plain   |         |           | A row that shows without the typed text in its own takes no paint.             | holds |       |
| listbox-69  | plain  |                           | remote         | nothing  |         |         | counted | offered   | An enabled remote row counts and takes movement.                               | holds |       |
| listbox-70  | plain  |                           | busy           |          | hidden  | plain   | omitted | refused   | A plain row waits for the answer where no list showed.                         | holds |       |
| listbox-108 | plain  |                           | kept           |          | shown   |         | omitted | refused   | A row on show stays while a later query runs, and takes no key.                | holds |       |

## Automatic lead

| id         | matches | bar      | source          | lead    | why                                                 | state | today |
| ---------- | ------- | -------- | --------------- | ------- | --------------------------------------------------- | ----- | ----- |
| listbox-71 | some    |          | local \| remote | match   | The best match leads a pinned row that precedes it. | holds |       |
| listbox-72 | zero    | nothing  | local \| remote | pinned  | An enabled pinned row leads when nothing matches.   | holds |       |
| listbox-73 | zero    | disabled | local \| remote | nothing | A disabled pinned row never leads.                  | holds |       |
| listbox-74 |         |          | busy            | nothing | No row leads before the answer.                     | holds |       |

## Best match

| id          | earlier  | later                  | best    | why                                                                            | state | today |
| ----------- | -------- | ---------------------- | ------- | ------------------------------------------------------------------------------ | ----- | ----- |
| listbox-114 | whole    |                        | earlier | A whole label is the best match.                                               | holds |       |
| listbox-115 | label    | whole                  | later   | A whole label passes a label start.                                            | holds |       |
| listbox-116 | label    | not whole              | earlier | The first of two label starts leads.                                           | holds |       |
| listbox-117 | word     | whole \| label         | later   | A label start passes a word start.                                             | holds |       |
| listbox-118 | word     | none whole \| label    | earlier | The first of two word starts leads.                                            | holds |       |
| listbox-119 | part     | whole \| label \| word | later   | A word start passes any other part of the text.                                | holds |       |
| listbox-120 | part     | part \| keywords       | earlier | The first of two parts leads, and a part leads a row its keywords alone match. | holds |       |
| listbox-121 | keywords | not keywords           | later   | Text the row shows passes keywords it does not show.                           | holds |       |
| listbox-122 | keywords | keywords               | earlier | The first of two rows that keywords match leads.                               | holds |       |

## Group labels

| id          | place | title    | why                                                                   | state | today |
| ----------- | ----- | -------- | --------------------------------------------------------------------- | ----- | ----- |
| listbox-126 | first | scrolled | The first shown option of a group brings the group's label into view. | holds |       |
| listbox-127 | later | left     | A later option of a group moves no label.                             | holds |       |

## Query answers

| id          | answer   | listed | rows   | notice  | status  | pressed | why                                                                                | state | today |
| ----------- | -------- | ------ | ------ | ------- | ------- | ------- | ---------------------------------------------------------------------------------- | ----- | ----- |
| listbox-109 | answered |        | shown  | nothing | count   | pointer | An answer shows and counts its rows.                                               | holds |       |
| listbox-110 | running  | true   | shown  | loading | nothing | pointer | Rows on show stay beside the loading row, and a press takes the words it falls on. | holds |       |
| listbox-111 | running  | false  | hidden | loading | nothing | nothing | The loading row stands alone where no row was listed.                              | holds |       |
| listbox-112 | failed   |        | hidden | failed  | failure | nothing | A failed query lists no row and says that it failed.                               | holds |       |
| listbox-113 | short    |        | hidden | short   | least   | nothing | A text under the least sends no query and lists no row.                            | holds |       |

## Field presses

| id          | event | field | past               | asked   | opens   | why                                                                                           | state | today |
| ----------- | ----- | ----- | ------------------ | ------- | ------- | --------------------------------------------------------------------------------------------- | ----- | ----- |
| listbox-128 | press | blank | nothing            | nothing | rows    | Rows that no source wrote answer a blank field.                                               | holds |       |
| listbox-129 | press | typed | nothing            | text    | loading | Rows that no source wrote answer no typed text, so the press asks for it.                     | holds |       |
| listbox-130 | press |       | same               | nothing | rows    | Rows that answer the text in the field show at once.                                          | holds |       |
| listbox-131 | press |       | other \| dismissed | text    | loading | Rows that answer another text never show, over a blank field too, and the press asks instead. | holds |       |

## Remote openings

| id          | event                         | field | popup | past               | asked   | opens   | why                                                                        | state | today |
| ----------- | ----------------------------- | ----- | ----- | ------------------ | ------- | ------- | -------------------------------------------------------------------------- | ----- | ----- |
| listbox-132 | expand \| down \| up \| lower | blank |       | nothing            | nothing | rows    | Rows that no source wrote answer a blank field.                            | holds |       |
| listbox-133 | expand \| down \| up \| lower |       |       | same               | nothing | rows    | Rows that answer the text in the field show at once.                       | holds |       |
| listbox-134 | expand \| down \| up \| lower |       | true  | other \| dismissed | text    | loading | An opening asks as a press does, and never shows the rows of another text. | holds |       |
| listbox-135 | expand \| down \| up \| lower |       | false | other \| dismissed | nothing | rows    | The container of an in-flow list decides what its source is asked.         | holds |       |
| listbox-136 | expand \| down \| up \| lower | typed | true  | nothing            | text    | loading | Rows that no source wrote answer no typed text, so the opening asks.       | holds |       |
| listbox-137 | expand \| down \| up \| lower | typed | false | nothing            | nothing | rows    | The container of an in-flow list asks for typed text too.                  | holds |       |

## Status

| id          | matches | disabled | sentence    | why                                                                            | state | today |
| ----------- | ------- | -------- | ----------- | ------------------------------------------------------------------------------ | ----- | ----- |
| listbox-123 | some    |          | count       | The status counts the enabled matches.                                         | holds |       |
| listbox-124 | zero    | some     | unavailable | The status says that a match is not available where disabled rows alone match. | holds |       |
| listbox-125 | zero    | zero     | empty       | The status says that nothing matches.                                          | holds |       |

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

## Opening gate

| id          | gate                             | expansion | why                                                         | state | today |
| ----------- | -------------------------------- | --------- | ----------------------------------------------------------- | ----- | ----- |
| listbox-138 | free                             | shown     | A field that takes text opens its list.                     | holds |       |
| listbox-139 | disabled \| fieldset \| readonly | refused   | A field that takes no text opens no list.                   | holds |       |
| listbox-140 | prevented                        | refused   | A list whose opening a page prevents reports itself closed. | holds |       |

## State report

| id         | change                       | report  | why                                                     | state | today |
| ---------- | ---------------------------- | ------- | ------------------------------------------------------- | ----- | ----- |
| listbox-86 | expansion \| active \| count | one     | The changes of one task report together.                | holds |       |
| listbox-87 | reverted                     | nothing | A task that ends in the reported state reports nothing. | holds |       |
| listbox-88 | destroyed                    | nothing | A destroyed listbox drops the report that waits.        | holds |       |

## Check mark

| id          | role                              | checked       | svg   | glyph   | gutter    | why                                                                                                  | state | today |
| ----------- | --------------------------------- | ------------- | ----- | ------- | --------- | ---------------------------------------------------------------------------------------------------- | ----- | ----- |
| listbox-141 | menuitemcheckbox \| menuitemradio | on            | false | visible | reserved  | A checked menu checkbox or radio without an svg reveals the check mark in its reserved start space.  | holds |       |
| listbox-142 | menuitemcheckbox \| menuitemradio | off \| absent | false | hidden  | reserved  | An unchecked menu checkbox or radio without an svg keeps its start space aligned while hiding it.    | holds |       |
| listbox-143 | option                            | on            | false | visible | reserved  | A checked option without an svg reveals the check mark in its reserved start space.                  | holds |       |
| listbox-144 | option                            | off           | false | hidden  | reserved  | An unchecked option carrying aria-checked without an svg reserves start space while hiding the mark. | holds |       |
| listbox-145 | option                            | absent        |       | absent  | bootstrap | A plain option without aria-checked draws no check mark and keeps Bootstrap's start padding.         | holds |       |
| listbox-146 | menuitem                          |               |       | absent  | bootstrap | A plain menuitem draws no check mark and keeps Bootstrap's start padding.                            | holds |       |
| listbox-147 | menuitemcheckbox \| menuitemradio |               | true  | absent  | bootstrap | A menu checkbox or radio that carries an application svg is left untouched.                          | holds |       |
| listbox-148 | option                            | on \| off     | true  | absent  | bootstrap | A checkable option that carries an application svg is left untouched.                                | holds |       |
