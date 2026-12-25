# Palette

When the `VeneerPalette` shortcut acts, and when an option the person or a script chooses runs.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                |
| ------- | --------- | ----------------------------------------------------------------------------------- |
| held    | condition | control, meta, nothing, alt, or shift; alt and shift join control                   |
| key     | condition | the claimed key by its text, by its physical code alone, or another key             |
| fault   | condition | nothing, repeat, composing, or prevented, read from the event                       |
| other   | condition | whether another dialog or drawer is open                                            |
| phase   | condition | the modal's `VisibilityPhase` when the shortcut or choice arrives                   |
| target  | condition | source, copy, stale, disabled, or foreign, against the listbox and the Recent group |
| verdict | condition | allowed, vetoed through `select.vn.palette`, or blocked through `hide.bs.modal`     |
| by      | condition | `select`, a press, or a script's own `click()`                                      |
| source  | condition | what the author did to a chosen option: kept, hidden, or disabled                   |
| moment  | condition | whether the author writes while the modal is closed or shown                        |
| show    | condition | prevented, when another listener prevents `show.bs.modal`                           |
| act     | outcome   | opens, closes, or nothing                                                           |
| default | outcome   | prevented or kept                                                                   |
| runs    | outcome   | how often the option's own click runs: once or never                                |
| shown   | outcome   | whether the modal ends shown or hidden                                              |
| copy    | outcome   | how the Recent group draws the option: enabled, disabled, or absent                 |
| active  | outcome   | the active option after the show: first, another, or nothing                        |
| reports | outcome   | whether the show reports a state through `state.vn.palette`: yes or no              |

## Shortcut

| id        | held                    | key          | fault               | other | phase  | act     | default   | why                                                          | state | today |
| --------- | ----------------------- | ------------ | ------------------- | ----- | ------ | ------- | --------- | ------------------------------------------------------------ | ----- | ----- |
| palette-1 | control \| meta         | text \| code | nothing             | false | hidden | opens   | prevented | Control or Meta with the claimed key opens a hidden palette. | holds |       |
| palette-2 | control \| meta         | text \| code | nothing             | false | shown  | closes  | prevented | Control or Meta with the claimed key closes a shown palette. | holds |       |
| palette-3 |                         |              | not prevented       | true  |        | nothing | kept      | Another dialog or drawer on the page holds the shortcut off. | holds |       |
| palette-4 |                         | other        | nothing             |       |        | nothing | kept      | Another key passes through.                                  | holds |       |
| palette-5 | nothing \| alt \| shift |              | nothing             |       |        | nothing | kept      | A bare key, Alt, and Shift pass the shortcut by.             | holds |       |
| palette-6 |                         |              | repeat \| composing |       |        | nothing | kept      | A repeated key and composition pass the shortcut by.         | holds |       |
| palette-7 |                         |              | prevented           |       |        | nothing | prevented | A key another listener prevented passes the shortcut by.     | holds |       |

## Activation

| id         | phase   | target                       | verdict           | by              | runs  | shown  | why                                                                                  | state | today |
| ---------- | ------- | ---------------------------- | ----------------- | --------------- | ----- | ------ | ------------------------------------------------------------------------------------ | ----- | ----- |
| palette-8  | shown   | source \| copy               | allowed           |                 | once  | hidden | A chosen option or its recent copy runs once, after the modal hides.                 | holds |       |
| palette-9  | shown   | source \| copy               | vetoed \| blocked |                 | never | shown  | A vetoed choice and a blocked hide keep the palette open and run nothing.            | holds |       |
| palette-10 | shown   | stale \| disabled \| foreign |                   | select          | never | shown  | A stale copy of a disabled source, a disabled option, and a foreign one are refused. | holds |       |
| palette-11 | shown   | stale \| disabled            |                   | press \| script | never | shown  | A press on a stale copy or a disabled option stops at the palette.                   | holds |       |
| palette-12 | hiding  |                              |                   |                 | never | hidden | A choice that arrives while the modal hides runs nothing.                            | holds |       |
| palette-13 | showing |                              |                   |                 | never | shown  | A choice that arrives while the modal opens runs nothing.                            | holds |       |
| palette-14 | hidden  |                              |                   | select          | never | hidden | A hidden palette refuses a choice.                                                   | holds |       |

## Recent copies

| id         | source   | moment | copy     | why                                                             | state | today |
| ---------- | -------- | ------ | -------- | --------------------------------------------------------------- | ----- | ----- |
| palette-15 | kept     |        | enabled  | A chosen option keeps an enabled recent copy.                   | holds |       |
| palette-16 | hidden   |        | absent   | An option the author hides takes its recent copy with it.       | holds |       |
| palette-17 | disabled | closed | disabled | The next opening draws the copy of a disabled option disabled.  | holds |       |
| palette-18 | disabled | shown  | disabled | A copy that refuses a press must not be drawn as one that runs. | holds |       |

## Prevented show

| id         | show      | active  | reports | why                                                                                           | state | today |
| ---------- | --------- | ------- | ------- | --------------------------------------------------------------------------------------------- | ----- | ----- |
| palette-19 | prevented | nothing | no      | A show another listener prevents fills no list, so nothing is active and nothing is reported. | holds |       |
