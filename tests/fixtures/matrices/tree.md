# Tree

Where `VeneerTree` moves focus and the tab stop on each key, when each branch opens and closes, what a filter keeps, which branch moves it admits, and what each press writes on the checkboxes of its rows.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                   |
| -------- | --------- | ------------------------------------------------------------------------------------------------------ |
| from     | condition | closed, open, or destroyed, read from the branch's `aria-expanded` and `destroyed`                     |
| event    | condition | a public call, a key, a click, or a refresh                                                            |
| disabled | condition | whether the row is `aria-disabled`, or in the transitions which element is: nothing, row, or host      |
| row      | condition | leaf, closed, or open                                                                                  |
| place    | condition | first or last visible row                                                                              |
| key      | condition | the key pressed on the row; letter stands for one printable character                                  |
| dir      | condition | ltr or rtl, the host's text direction                                                                  |
| held     | condition | nothing, a modifier, a text composition, or a listener that prevented the key                          |
| typed    | condition | the letter before this one: nothing, same, or other                                                    |
| gap      | condition | within the prefix window, settled after it, or moved by a navigation key                               |
| match    | condition | whether a visible row starts with the letter                                                           |
| before   | condition | closed or open, the branch before the filter                                                           |
| during   | condition | what the reader does under the filter, or the move event a listener calls from                         |
| holds    | condition | whether the branch holds a match, or matches itself alone                                              |
| filtered | condition | where the filter leaves the tab stop's row: shown, covered under a shown ancestor, hidden, or empty    |
| origin   | condition | shown, folded, or removed, the row that held the tab stop when the filter clears                       |
| door     | condition | method, key, row command, or toolbar command                                                           |
| fault    | condition | nothing, or the one reason to refuse that the move meets                                               |
| call     | condition | what the listener calls                                                                                |
| press    | condition | Space on the row, or a press on its checkbox, the checkbox's label, or the name beside them            |
| bar      | condition | nothing, the row, box, or host that is disabled, or absent for a row with no checkbox                  |
| items    | condition | every, part, or empty, the checked share of the items under the parent that are not disabled           |
| locked   | condition | nothing, or the state of one more item, which is disabled: checked or unchecked                        |
| later    | condition | load, refresh, detach, reset, or destroy, what follows the first reading                               |
| above    | condition | whether the parent is checked before it                                                                |
| to       | outcome   | closed, open, or destroyed                                                                             |
| act      | outcome   | where focus goes, what the branch does, or nothing                                                     |
| focus    | outcome   | moves or kept                                                                                          |
| default  | outcome   | prevented or kept                                                                                      |
| lands    | outcome   | prefix for the row that starts with both letters, letter for the next row that starts with it, or kept |
| after    | outcome   | closed or open, the branch after the clear                                                             |
| stop     | outcome   | the tab stop under the filter: kept, ancestor, first, or nothing                                       |
| cleared  | outcome   | the tab stop after the clear: origin or ancestor                                                       |
| response | outcome   | acts or nothing                                                                                        |
| native   | outcome   | the key's own default under the guard: prevented or kept                                               |
| answer   | outcome   | moved or refused                                                                                       |
| claim    | outcome   | the default of the chord or the row command's click: prevented or kept                                 |
| outer    | outcome   | moved or refused, the answer of the move whose event the listener hears                                |
| sentence | outcome   | the live output's text after the outer move: outer, inner, or nothing                                  |
| effect   | outcome   | toggles the checkbox, expands the branch, or nothing                                                   |
| scroll   | outcome   | the default of Space, which scrolls the page: prevented or kept                                        |
| marks    | outcome   | the parent's `aria-checked` and native state: checked, unchecked, or mixed                             |
| sets     | outcome   | checked or unchecked, what a press on the parent writes on each item that is not disabled              |
| lock     | outcome   | kept, the disabled item after the press                                                                |
| child    | outcome   | the item's checkbox: checked, kept, or default                                                         |
| parent   | outcome   | follows or withdrawn, the parent's `aria-checked`                                                      |
| tells    | outcome   | nothing or change, the event the tree emits                                                            |

## Row keys

| id      | key        | dir | row            | disabled | act       | default   | why                                                         | state | today |
| ------- | ---------- | --- | -------------- | -------- | --------- | --------- | ----------------------------------------------------------- | ----- | ----- |
| tree-1  | ArrowDown  |     |                |          | next      | prevented | Down moves to the next visible row.                         | holds |       |
| tree-2  | ArrowUp    |     |                |          | previous  | prevented | Up moves to the previous visible row.                       | holds |       |
| tree-3  | Home       |     |                |          | first     | prevented | Home moves to the first visible row.                        | holds |       |
| tree-4  | End        |     |                |          | last      | prevented | End moves to the last visible row.                          | holds |       |
| tree-5  | ArrowRight | ltr | closed         | false    | expands   | prevented | Right opens a closed branch.                                | holds |       |
| tree-6  | ArrowRight | ltr | closed         | true     | nothing   | prevented | A disabled row opens nothing.                               | holds |       |
| tree-7  | ArrowRight | ltr | open           |          | next      | prevented | Right enters an open branch at its first child.             | holds |       |
| tree-8  | ArrowRight | ltr | leaf           |          | nothing   | prevented | Right on a leaf has nothing to open.                        | holds |       |
| tree-9  | ArrowLeft  | ltr | open           |          | collapses | prevented | Left closes an open branch, whoever is disabled.            | holds |       |
| tree-10 | ArrowLeft  | ltr | closed \| leaf |          | parent    | prevented | Left climbs from a closed branch or a leaf.                 | holds |       |
| tree-92 | ArrowLeft  | rtl | closed         | false    | expands   | prevented | A right-to-left host opens a closed branch with Left.       | holds |       |
| tree-93 | ArrowLeft  | rtl | closed         | true     | nothing   | prevented | A disabled row opens nothing.                               | holds |       |
| tree-94 | ArrowLeft  | rtl | open           |          | next      | prevented | A right-to-left host enters an open branch with Left.       | holds |       |
| tree-95 | ArrowLeft  | rtl | leaf           |          | nothing   | prevented | A right-to-left leaf has nothing to open with Left.         | holds |       |
| tree-96 | ArrowRight | rtl | open           |          | collapses | prevented | A right-to-left host closes an open branch with Right.      | holds |       |
| tree-97 | ArrowRight | rtl | closed \| leaf |          | parent    | prevented | A right-to-left host climbs with Right.                     | holds |       |
| tree-11 | *          |     | leaf           |          | expands   | prevented | Star opens every closed branch beside the leaf.             | holds |       |
| tree-12 | *          |     | closed         | false    | expands   | prevented | Star opens the closed branch with its siblings.             | holds |       |
| tree-13 | *          |     | closed         | true     | nothing   | prevented | A disabled row opens nothing.                               | holds |       |
| tree-14 | *          |     | open           |          | nothing   | prevented | Star closes no open branch.                                 | holds |       |
| tree-15 | Enter      |     | closed         | false    | expands   | prevented | Enter clicks the row, which opens a closed branch.          | holds |       |
| tree-16 | Enter      |     | open           | false    | collapses | prevented | Enter clicks the row, which closes an open branch.          | holds |       |
| tree-17 | Enter      |     | leaf           | false    | clicks    | prevented | Enter clicks a leaf, so a link row follows its destination. | holds |       |
| tree-18 | Enter      |     |                | true     | nothing   | prevented | A disabled row activates nothing.                           | holds |       |

## Row ends

| id      | place | key                          | focus | why                                            | state | today |
| ------- | ----- | ---------------------------- | ----- | ---------------------------------------------- | ----- | ----- |
| tree-19 | first | ArrowUp \| Home \| ArrowLeft | kept  | The first row wraps nowhere and has no parent. | holds |       |
| tree-20 | first | ArrowDown \| End             | moves | The first row moves down.                      | holds |       |
| tree-21 | last  | ArrowDown \| End             | kept  | The last row wraps nowhere.                    | holds |       |
| tree-22 | last  | ArrowUp \| Home              | moves | The last row moves up.                         | holds |       |

## Key guards

| id      | held                                | key                 | response | native    | why                                                     | state | today |
| ------- | ----------------------------------- | ------------------- | -------- | --------- | ------------------------------------------------------- | ----- | ----- |
| tree-23 | nothing                             |                     | acts     | prevented | An unmodified key the tree owns acts and never scrolls. | holds |       |
| tree-24 | shift                               | *                   | acts     | prevented | Shift belongs to the star on most keyboards.            | holds |       |
| tree-25 | shift                               | ArrowDown \| letter | nothing  | kept      | A shifted navigation key passes through.                | holds |       |
| tree-26 | control \| alt \| meta \| composing |                     | nothing  | kept      | A modifier key and composition pass every key through.  | holds |       |
| tree-27 | prevented                           |                     | nothing  | prevented | A key another listener prevented moves nothing.         | holds |       |

## Disclosure transitions

| id      | from          | event                                     | disabled       | to        | why                                                       | state | today |
| ------- | ------------- | ----------------------------------------- | -------------- | --------- | --------------------------------------------------------- | ----- | ----- |
| tree-28 | closed        | expand \| right \| enter \| click \| star | nothing        | open      | A request to open a branch opens it.                      | holds |       |
| tree-29 | closed        | expand \| right \| enter \| click \| star | row \| host    | closed    | A disabled row and a disabled host open nothing.          | holds |       |
| tree-30 | closed        | collapse \| left \| refresh               |                | closed    | A closed branch has nothing to close.                     | holds |       |
| tree-31 | not destroyed | reveal                                    |                | open      | A reveal opens every ancestor, whoever is disabled.       | holds |       |
| tree-32 | open          | collapse                                  |                | closed    | A collapse call closes the branch, whoever is disabled.   | holds |       |
| tree-33 | open          | left                                      | nothing \| row | closed    | Left closes an open branch.                               | holds |       |
| tree-34 | open          | left                                      | host           | open      | A disabled host answers no key.                           | holds |       |
| tree-35 | open          | enter \| click                            | nothing        | closed    | A click closes an open branch.                            | holds |       |
| tree-36 | open          | enter \| click                            | row \| host    | open      | A disabled row and a disabled host answer no activation.  | holds |       |
| tree-37 | open          | expand \| right \| star \| refresh        |                | open      | An open branch stays open under every request to open it. | holds |       |
| tree-38 | not destroyed | destroy                                   |                | destroyed | Teardown ends every live state.                           | holds |       |
| tree-39 | destroyed     |                                           |                | destroyed | A destroyed tree answers nothing.                         | holds |       |

## Typeahead

| id      | typed           | gap              | match | lands  | why                                                                     | state | today |
| ------- | --------------- | ---------------- | ----- | ------ | ----------------------------------------------------------------------- | ----- | ----- |
| tree-40 | nothing \| same |                  | true  | letter | One letter, repeated or not, moves to the next row that starts with it. | holds |       |
| tree-41 | other           | within           | true  | prefix | A second letter in the window narrows the search to both.               | holds |       |
| tree-42 | other           | settled \| moved | true  | letter | The end of the window and a navigation key start the prefix again.      | holds |       |
| tree-43 |                 |                  | false | kept   | A letter with no match moves nothing.                                   | holds |       |

## Filter restore

| id      | before | during   | holds | after  | why                                                     | state | today |
| ------- | ------ | -------- | ----- | ------ | ------------------------------------------------------- | ----- | ----- |
| tree-44 | closed | nothing  |       | closed | The clear restores the reader's expansion.              | holds |       |
| tree-45 | open   | nothing  |       | open   | The clear restores the reader's expansion.              | holds |       |
| tree-46 |        | collapse |       | closed | A collapse the reader makes under the filter lasts.     | holds |       |
| tree-47 | open   | expand   |       | open   | An open branch has nothing to open.                     | holds |       |
| tree-48 | closed | expand   | true  | closed | A branch the filter already opened refuses the request. | holds |       |
| tree-49 | closed | expand   | false | open   | An expansion the reader makes under the filter lasts.   | holds |       |
| tree-50 |        | reveal   |       | open   | A reveal writes the captured expansion too.             | holds |       |

## Tab stop under a filter

| id      | filtered | origin            | stop     | cleared  | why                                                              | state | today |
| ------- | -------- | ----------------- | -------- | -------- | ---------------------------------------------------------------- | ----- | ----- |
| tree-51 | shown    |                   | kept     |          | A row the filter shows keeps the tab stop.                       | holds |       |
| tree-52 | covered  |                   | ancestor |          | A hidden row hands the tab stop to its nearest shown ancestor.   | holds |       |
| tree-53 | hidden   |                   | first    |          | With no shown ancestor, the first shown row takes the tab stop.  | holds |       |
| tree-54 | empty    |                   | nothing  |          | A filter that shows no row leaves no tab stop.                   | holds |       |
| tree-55 |          | shown             |          | origin   | The clear returns the tab stop to the row that held it.          | holds |       |
| tree-56 | covered  | folded \| removed |          | ancestor | A row that is folded or gone leaves the tab stop where it stood. | holds |       |

## Moves

| id      | door       | fault                                                                             | answer  | claim     | why                                                                      | state | today |
| ------- | ---------- | --------------------------------------------------------------------------------- | ------- | --------- | ------------------------------------------------------------------------ | ----- | ----- |
| tree-57 |            | nothing                                                                           | moved   |           | A placement the resolver admits moves the branch.                        | holds |       |
| tree-58 |            | boundary \| capped \| disabled \| host \| filtered \| declined \| vetoed \| stale | refused |           | A refusal from the resolver, the options, or a listener moves nothing.   | holds |       |
| tree-59 |            | composing \| shift \| control \| meta \| prevented                                | refused |           | A guarded chord moves nothing.                                           | holds |       |
| tree-60 | key \| row | none composing \| shift \| control \| meta                                        |         | prevented | A chord and a row command stay claimed on a refusal, away from the page. | holds |       |
| tree-61 | key        | composing \| shift \| control \| meta                                             |         | kept      | Another modifier key and composition pass the chord through.             | holds |       |

## Calls inside move events

| id      | during | call              | outer   | sentence | why                                                                          | state | today |
| ------- | ------ | ----------------- | ------- | -------- | ---------------------------------------------------------------------------- | ----- | ----- |
| tree-62 | move   | move              | refused | inner    | A move nested in the move event leaves the outer proposal stale.             | holds |       |
| tree-63 | move   | filter \| disable | refused | nothing  | A filter or a disabled host refuses the proposal that is still in the event. | holds |       |
| tree-64 | move   | destroy           | refused | nothing  | A destroyed tree moves nothing in the move event.                            | holds |       |
| tree-65 | change | move              | moved   |          | A move is complete before a listener of the change event nests another.      | holds |       |
| tree-66 | change | filter \| disable | moved   | outer    | A move is complete in the change event.                                      | holds |       |
| tree-67 | change | destroy           | moved   | nothing  | A tree destroyed in the change event has no output left.                     | holds |       |
| tree-68 | change | move              |         | inner    | The output names the last move, whose sentence is true of the rows.          | holds |       |

## Checkbox presses

| id      | press                 | bar                      | row    | effect  | scroll    | why                                                               | state | today |
| ------- | --------------------- | ------------------------ | ------ | ------- | --------- | ----------------------------------------------------------------- | ----- | ----- |
| tree-69 | space \| box \| label | nothing                  |        | toggles |           | Space, the checkbox, and its label toggle the row alike.          | holds |       |
| tree-70 | space \| box \| label | row \| box \| host       |        | nothing |           | Nothing toggles what the row, the checkbox, or the host disables. | holds |       |
| tree-71 | space                 | absent                   |        | nothing |           | A row with no checkbox has nothing to toggle.                     | holds |       |
| tree-72 | name                  | nothing \| box \| absent | closed | expands |           | A press beside the checkbox opens the branch and checks nothing.  | holds |       |
| tree-73 | name                  | row \| host              | closed | nothing |           | A disabled name opens nothing.                                    | holds |       |
| tree-74 | name                  |                          | leaf   | nothing |           | A press beside a leaf's checkbox moves the focus alone.           | holds |       |
| tree-75 | space                 | nothing \| row \| box    |        |         | prevented | Space on a row with a checkbox never scrolls the page.            | holds |       |
| tree-76 | space                 | host \| absent           |        |         | kept      | A disabled host and a row with no checkbox claim no Space.        | holds |       |

## Parent checkboxes

| id      | items         | locked               | marks     | sets      | lock | why                                                      | state | today |
| ------- | ------------- | -------------------- | --------- | --------- | ---- | -------------------------------------------------------- | ----- | ----- |
| tree-77 | every         | nothing \| checked   | checked   |           |      | A parent is checked when every item under it is.         | holds |       |
| tree-78 | empty         | nothing \| unchecked | unchecked |           |      | A parent is unchecked when no item under it is checked.  | holds |       |
| tree-79 | part          |                      | mixed     |           |      | A parent is mixed while its items differ.                | holds |       |
| tree-80 | every         | unchecked            | mixed     |           |      | An item left unchecked keeps its parent mixed.           | holds |       |
| tree-81 | empty         | checked              | mixed     |           |      | An item left checked keeps its parent mixed.             | holds |       |
| tree-82 | empty \| part |                      |           | checked   |      | A press checks every item, folded or filtered out too.   | holds |       |
| tree-83 | every         |                      |           | unchecked |      | A press after every item is checked unchecks every item. | holds |       |
| tree-84 |               | not nothing          |           |           | kept | A press leaves an item that is disabled as it was.       | holds |       |

## Checkbox upkeep

| id      | later                                         | above | child   | parent    | tells   | why                                                                         | state | today |
| ------- | --------------------------------------------- | ----- | ------- | --------- | ------- | --------------------------------------------------------------------------- | ----- | ----- |
| tree-85 | load                                          | true  | checked |           |         | Items that load under a checked parent and are not disabled take its check. | holds |       |
| tree-86 | load                                          | false | kept    |           |         | Items that load under an unchecked parent keep their own state.             | holds |       |
| tree-87 | refresh \| detach \| destroy                  |       | kept    |           |         | Only a person or a form writes an item's checkbox.                          | holds |       |
| tree-88 | reset                                         |       | default |           |         | A form reset returns each item to the state its markup gives it.            | holds |       |
| tree-89 | not destroy                                   |       |         | follows   |         | A parent reads its items again after each change to them.                   | holds |       |
| tree-90 | destroy                                       |       |         | withdrawn |         | Teardown takes back the marks and leaves the checkboxes.                    | holds |       |
| tree-91 | load \| refresh \| detach \| reset \| destroy |       |         |           | nothing | The check event reports a person's toggle alone.                            | holds |       |
