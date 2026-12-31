# Overflow

How many items of a row `VeneerOverflow` folds behind its More button at each width, when it moves them, and where the focus and the mark of the current item go.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column | part      | from                                                                                                                                                                          |
| ------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| width  | condition | the width of the row in pixels, where each of four items is 80 px wide and More is 70 px wide                                                                                 |
| folded | outcome   | the count of items in the menu                                                                                                                                                |
| more   | outcome   | gone, or plain for a button that shows while no item is current                                                                                                               |
| change | condition | narrower, wider, added for an item the page puts first in the row, or removed for the first item, which the page takes out                                                    |
| during | condition | rest, press for a pointer that is down in the row, or menu for the open menu of More                                                                                          |
| moves  | outcome   | when the items move: at once, by the second frame, or after the press or the menu ends                                                                                        |
| folds  | condition | the items a narrower row folds: the same ones, or further for one more                                                                                                        |
| moved  | outcome   | the count of items that leave their place for that width                                                                                                                      |
| seat   | condition | the element that holds the focus: stays for an item that no width folds, folds for the one a narrower row folds, or more                                                      |
| focus  | outcome   | kept, more for the button, or last for the last item of the row                                                                                                               |
| item   | condition | row or folded, where the item of the page that is current stands, or the tab that is asked for                                                                                |
| says   | condition | how the page marks the item: active for the class, page for `aria-current="page"`, or denied for `aria-current="false"`                                                       |
| wears  | condition | the display class of the item in the row: bare for none, `d-inline`, `d-inline-block`, or `d-inline-flex`                                                                     |
| line   | outcome   | full where a folded item takes a line of the menu alone, or shared                                                                                                            |
| back   | outcome   | authored where the item carries its own classes again in the row, or changed                                                                                                  |
| mark   | outcome   | the mark of the button: plain, or current where it carries `active` and `aria-current`                                                                                        |
| by     | condition | key for an arrow key of the Tab plugin, or press                                                                                                                              |
| lands  | outcome   | where the focus is after the tab is selected: tab for the tab that was asked for, or more for the button                                                                      |
| menu   | outcome   | open or closed, the menu of More after the tab is selected                                                                                                                    |
| place  | condition | row or folded, where a `btn-icon` button stands                                                                                                                               |
| word   | outcome   | hidden for the icon alone, or shown beside the icon                                                                                                                           |
| name   | outcome   | word where the accessible name of the button is its word, or other                                                                                                            |
| reveal | condition | how the page shows a hidden item in a full row that cannot wrap: attribute for removing `hidden`                                                                              |
| refit  | outcome   | whether the row folds excess items into More: folds or stale                                                                                                                  |
| events | outcome   | the count of `change.vn.overflow` events the refit dispatches: one                                                                                                            |
| update | condition | how the page mutates or reads a row with folded items: `insert`, `reorder`, `restyle`, `empty`, `walk`, or `destroy`                                                          |
| drawer | condition | whether the More menu is `closed` or `open`                                                                                                                                   |
| result | outcome   | `order` for seat document order, `look` for menu and restored classes, `closed` for closed menu and focus, `hidden` for hidden More, `ends` for a bounded walk, or `restored` |

## Fit

| id         | width    | folded | more  | why                                                                | state | today |
| ---------- | -------- | ------ | ----- | ------------------------------------------------------------------ | ----- | ----- |
| overflow-1 | >= 320   | 0      | gone  | A row with room for each item shows no button.                     | holds |       |
| overflow-2 | 310..319 | 1      | plain | One pixel less folds the last item, and More takes its room.       | holds |       |
| overflow-3 | 230..309 | 2      | plain | The items that fold are the ones that More leaves no room for.     | holds |       |
| overflow-4 | 150..229 | 3      | plain | The items that fold are the ones that More leaves no room for.     | holds |       |
| overflow-5 | < 150    | 4      | plain | A row without room for one item and More keeps every item in More. | holds |       |

## Moment

| id         | change | during        | moves   | why                                                            | state | today |
| ---------- | ------ | ------------- | ------- | -------------------------------------------------------------- | ----- | ----- |
| overflow-6 |        | rest          | at once | The row follows its width and its items.                       | holds |       |
| overflow-7 |        | press \| menu | after   | Nothing moves under a pointer that is down or in an open menu. | holds |       |

## Moves

| id          | folds   | moved | why                                                            | state | today |
| ----------- | ------- | ----- | -------------------------------------------------------------- | ----- | ----- |
| overflow-24 | same    | 0     | A width that folds the same items leaves each one where it is. | holds |       |
| overflow-25 | further | 1     | A width that folds one more item moves that item alone.        | holds |       |

## Focus

| id          | seat  | change   | focus | why                                                    | state | today |
| ----------- | ----- | -------- | ----- | ------------------------------------------------------ | ----- | ----- |
| overflow-8  | stays |          | kept  | An item that stays in the row keeps the focus.         | holds |       |
| overflow-9  | folds | narrower | more  | An item that folds hands the focus to the button.      | holds |       |
| overflow-10 | folds | wider    | kept  | An item that stays in the row keeps the focus.         | holds |       |
| overflow-11 | more  | narrower | kept  | The button keeps the focus while it stands in the row. | holds |       |
| overflow-12 | more  | wider    | last  | A button that leaves hands the focus to the last item. | holds |       |

## Current item

| id          | item   | says           | mark    | why                                                          | state | today |
| ----------- | ------ | -------------- | ------- | ------------------------------------------------------------ | ----- | ----- |
| overflow-13 | row    |                | plain   | A current item in the row carries its own mark.              | holds |       |
| overflow-14 | folded | active \| page | current | More stands for the current item while the menu hides it.    | holds |       |
| overflow-15 | folded | denied         | plain   | An item that says it is not the current one carries no mark. | holds |       |

## Tabs

| id          | by    | item   | lands | menu   | why                                                              | state | today |
| ----------- | ----- | ------ | ----- | ------ | ---------------------------------------------------------------- | ----- | ----- |
| overflow-16 | key   | row    | tab   | closed | The keys of the Tab plugin move along the row.                   | holds |       |
| overflow-17 | key   | folded | tab   | open   | The menu opens around a folded tab, so the focus stays visible.  | holds |       |
| overflow-18 | press | row    | tab   | closed | A press selects a tab where it stands.                           | holds |       |
| overflow-19 | press | folded | more  | closed | The menu closes after the press, and the button takes the focus. | holds |       |

## Line

| id          | wears          | line | back     | why                                                                             | state | today |
| ----------- | -------------- | ---- | -------- | ------------------------------------------------------------------------------- | ----- | ----- |
| overflow-20 | bare           | full | authored | An item takes a line of the menu as a `dropdown-item`.                          | holds |       |
| overflow-21 | d-inline       | full | authored | The menu takes the class off, because it would put two items on one line.       | holds |       |
| overflow-22 | d-inline-block | full | authored | The menu takes the class off, because it would put two items on one line.       | holds |       |
| overflow-23 | d-inline-flex  | full | authored | The menu writes `d-flex` in its place, so the icon and the word keep their gap. | holds |       |

## Word

| id          | place  | word   | name | why                                                                                   | state | today |
| ----------- | ------ | ------ | ---- | ------------------------------------------------------------------------------------- | ----- | ----- |
| overflow-26 | row    | hidden | word | A `btn-icon` button in the row shows its icon alone, and its word adds no width.      | holds |       |
| overflow-27 | folded | shown  | word | The menu takes `btn-icon` off with each `btn-` class, so the item shows its own word. | holds |       |

## Revealed item

| id          | reveal    | refit | events | why                                                                                                            | state | today |
| ----------- | --------- | ----- | ------ | -------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| overflow-28 | attribute | folds | one    | Removing `hidden` from an item in a full row refits the row once and discards the engine's own writes to More. | holds |       |

## Seats and updates

| id          | update  | drawer         | result   | why                                                                                                                                          | state | today |
| ----------- | ------- | -------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| overflow-29 | insert  | closed \| open | order    | Row `insertBefore` maps a folded anchor to its comment seat, translates a tail to the node after that seat, and joins an open menu in order. | holds |       |
| overflow-30 | reorder | closed \| open | order    | Row `insertBefore` moves a folded item's seat and keeps the menu in seat order.                                                              | holds |       |
| overflow-31 | restyle | closed \| open | look     | Overwriting `class` on a folded item keeps `dropdown-item` and saves the patched classes.                                                    | holds |       |
| overflow-32 | empty   | open           | closed   | Removing the last folded item closes the open menu and moves focus to the last row item.                                                     | holds |       |
| overflow-34 | empty   | closed         | hidden   | Removing the last folded item while closed hides More and clears its seats.                                                                  | holds |       |
| overflow-35 | walk    | closed \| open | ends     | A walk by `firstChild` and `nextSibling`, or climbing `parentNode`, reads each node of the host once and ends.                               | holds |       |
| overflow-33 | destroy | closed \| open | restored | Teardown restores platform `insertBefore` and `removeChild`, removes every comment seat and tail, and restores class.                        | holds |       |
