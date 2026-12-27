# Rove

Which item of a group `VeneerRove` gives the focus after each key, which elements it takes as items, and which menu of a bar it opens and closes.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column | part      | from                                                                                                                                                                                     |
| ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| way    | condition | row, mirrored for a row whose direction runs from right to left, or column for `aria-orientation="vertical"`                                                                             |
| key    | condition | right, left, down, or up for an arrow key, home, end, or modified for an arrow key of the group with Control                                                                             |
| asks   | outcome   | the item that takes the focus from the third of five: forward, back, first, last, or nothing                                                                                             |
| at     | condition | the first or the last item                                                                                                                                                               |
| wraps  | condition | the `wrap` option                                                                                                                                                                        |
| turn   | condition | forward or back                                                                                                                                                                          |
| to     | outcome   | the item that holds the focus after the key: first or last                                                                                                                               |
| kind   | condition | what stands after the first item: button, link, checkbox, held for a button with `aria-disabled`, field for a text input or a select, disabled, hidden, or inside for a button in a menu |
| order  | outcome   | joins where an arrow key from the first item reaches it, or passed                                                                                                                       |
| stop   | outcome   | shared where the group sets its `tabindex`, or own where the page's stands                                                                                                               |
| role   | condition | menubar or toolbar, the `role` of the group                                                                                                                                              |
| menu   | condition | closed or open, the menu of the item the action starts from                                                                                                                              |
| by     | condition | key for the arrow key toward the next item, mouse for a pointer that moves onto it, or under for an item that comes under a pointer at rest                                              |
| seat   | condition | where the focus is before the action: on the item, or inside its menu                                                                                                                    |
| next   | condition | menu for a next item that opens one, or plain                                                                                                                                            |
| opens  | outcome   | the menu that is open after the action: next, kept for the one that was open, or nothing                                                                                                 |
| focus  | outcome   | next for the next item, or kept                                                                                                                                                          |

## Keys

| id      | way             | key           | asks    | why                                                           | state | today |
| ------- | --------------- | ------------- | ------- | ------------------------------------------------------------- | ----- | ----- |
| rove-1  | row             | right         | forward | A row runs from left to right.                                | holds |       |
| rove-2  | row             | left          | back    | A row runs from left to right.                                | holds |       |
| rove-3  | mirrored        | left          | forward | The arrow keys follow the eye in a right-to-left page.        | holds |       |
| rove-4  | mirrored        | right         | back    | The arrow keys follow the eye in a right-to-left page.        | holds |       |
| rove-5  | column          | down          | forward | A column runs from top to bottom.                             | holds |       |
| rove-6  | column          | up            | back    | A column runs from top to bottom.                             | holds |       |
| rove-7  | row \| mirrored | up \| down    | nothing | The keys across a row belong to the page and to a menu.       | holds |       |
| rove-8  | column          | left \| right | nothing | The keys across a column belong to the page and to a menu.    | holds |       |
| rove-9  |                 | home          | first   | Home reaches the first item in one press.                     | holds |       |
| rove-10 |                 | end           | last    | End reaches the last item in one press.                       | holds |       |
| rove-11 |                 | modified      | nothing | A key with a modifier belongs to the browser and to the page. | holds |       |

## Ends

| id      | at    | turn    | wraps | to    | why                                            | state | today |
| ------- | ----- | ------- | ----- | ----- | ---------------------------------------------- | ----- | ----- |
| rove-12 | last  | forward | false | last  | A group that does not wrap stops at its end.   | holds |       |
| rove-13 | last  | forward | true  | first | A group that wraps goes on at its other end.   | holds |       |
| rove-14 | first | back    | false | first | A group that does not wrap stops at its start. | holds |       |
| rove-15 | first | back    | true  | last  | A group that wraps goes on at its other end.   | holds |       |

## Items

| id      | kind                       | order  | stop   | why                                                                 | state | today |
| ------- | -------------------------- | ------ | ------ | ------------------------------------------------------------------- | ----- | ----- |
| rove-16 | button \| link \| checkbox | joins  | shared | A control that uses no arrow key takes part in the group.           | holds |       |
| rove-17 | held                       | joins  | shared | An item that says it is held stays findable by the keys.            | holds |       |
| rove-18 | field                      | joins  | own    | A field keeps its arrow keys, so Tab is the way out of it and back. | holds |       |
| rove-19 | disabled                   | passed | own    | A disabled control takes no focus.                                  | holds |       |
| rove-20 | hidden                     | passed | shared | A hidden item waits with the group for the time it shows.           | holds |       |
| rove-21 | inside                     | passed | own    | The content of a menu belongs to the Dropdown.                      | holds |       |

## Menus of a bar

| id      | role    | menu   | by             | seat   | next  | opens   | focus | why                                                              | state | today |
| ------- | ------- | ------ | -------------- | ------ | ----- | ------- | ----- | ---------------------------------------------------------------- | ----- | ----- |
| rove-22 |         | closed | key            |        |       | nothing | next  | An arrow key moves along a bar with no open menu and opens none. | holds |       |
| rove-23 |         | closed | mouse \| under |        |       | nothing | kept  | A pointer opens a bar with a press alone.                        | holds |       |
| rove-24 | menubar | open   | key \| mouse   |        | menu  | next    | next  | An open bar goes from one menu to the next one.                  | holds |       |
| rove-25 | menubar | open   | key            |        | plain | nothing | next  | The keys reach an item that opens nothing, and the menu closes.  | holds |       |
| rove-26 | menubar | open   | mouse \| under |        | plain | kept    | kept  | A pointer that crosses an item without a menu closes nothing.    | holds |       |
| rove-27 | toolbar | open   | key            | item   |       | kept    | next  | Another role than a menu bar leaves its menus to the Dropdown.   | holds |       |
| rove-28 | toolbar | open   | key            | inside |       | kept    | kept  | A key inside a menu belongs to the Dropdown.                     | holds |       |
| rove-29 | toolbar | open   | mouse \| under |        |       | kept    | kept  | Another role than a menu bar leaves its menus to the Dropdown.   | holds |       |
| rove-30 | menubar | open   | under          |        | menu  | kept    | kept  | A pointer at rest takes no menu from the keys.                   | holds |       |
