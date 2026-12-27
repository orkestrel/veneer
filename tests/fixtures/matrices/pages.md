# Pages

What each page of the showcase shows on a phone, a tablet, and a desktop. Each part of a page is one element at every width, so no row names a second one.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                              |
| -------- | --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| page     | condition | the id of a page, read from `PAGE_SECTIONS`                                                                                       |
| width    | condition | the width of the window in px, read from `PAGE_WIDTHS`                                                                            |
| repeated | outcome   | nothing, or each role with an accessible name that two shown elements of the page share; a table cell holds a value, so it is out |
| sideways | outcome   | fits when the page has no sideways scroll, or scrolls                                                                             |
| spill    | outcome   | nothing, or each control, card, and badge that passes the edge of the page outside a region that scrolls                          |
| region   | outcome   | scrolls when the table region holds more than its width, fits when it holds no more, or nothing when no table shows               |

## One list

| id      | page                                  | width                       | repeated | sideways | spill   | region  | why                                                                        | state | today |
| ------- | ------------------------------------- | --------------------------- | -------- | -------- | ------- | ------- | -------------------------------------------------------------------------- | ----- | ----- |
| pages-1 |                                       | 320 px \| 768 px \| 1280 px | nothing  | fits     | nothing |         | One element serves every width, and the page alone never scrolls sideways. | holds |       |
| pages-2 | accounts                              | 320 px \| 768 px            |          |          |         | scrolls | The one table keeps every column, and its region scrolls alone.            | holds |       |
| pages-3 | accounts                              | 1280 px                     |          |          |         | fits    | Every column stands in the page.                                           | holds |       |
| pages-4 | article                               | 320 px                      |          |          |         | scrolls | The table of the article keeps every column, and its region scrolls alone. | holds |       |
| pages-5 | article                               | 768 px \| 1280 px           |          |          |         | fits    | Every column stands in the text.                                           | holds |       |
| pages-6 | dispatch \| mail \| launch \| sign-in |                             |          |          |         | nothing | The page opens on no table region.                                         | holds |       |
