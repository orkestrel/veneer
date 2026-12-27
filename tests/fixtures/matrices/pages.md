# Pages

What each page of the showcase shows on a phone, a tablet, and a desktop, and what a figure with its trend says. Each part of a page is one element at every width, so no row names a second one.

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
| change   | condition | which way a figure moved and how a reader judges it, read from `FIGURE_SAMPLES`                                                   |
| mode     | condition | light or dark, the color mode                                                                                                     |
| count    | condition | 2, 3, or 4, the number of figures in the set                                                                                      |
| screen   | condition | the width of the window in px, read from `FIGURE_WIDTHS`                                                                          |
| repeated | outcome   | nothing, or each role with an accessible name that two shown elements of the page share; a table cell holds a value, so it is out |
| sideways | outcome   | fits when the page has no sideways scroll, or scrolls                                                                             |
| spill    | outcome   | nothing, or each control, card, and badge that passes the edge of the page outside a region that scrolls                          |
| region   | outcome   | scrolls when the table region holds more than its width, fits when it holds no more, or nothing when no table shows               |
| word     | outcome   | the first word of the badge, or No change                                                                                         |
| icon     | outcome   | the name of the icon in the badge, which a screen reader skips                                                                    |
| role     | outcome   | success, danger, or secondary, the color of the badge                                                                             |
| readable | outcome   | yes when the words of the badge reach 4.5:1 on its color                                                                          |
| columns  | outcome   | two or four, the number of figures that a full row of the set holds                                                               |
| whole    | outcome   | yes when each name, number, and badge stands in one line inside its card, with `Down 12 pts` in the badge                         |
| path     | condition | the Sign in action or route: `reveal`, `blur`, `submit`, `locked`, `expired`, `sign-out`, `link`, `back`, `change`, or `tab`      |
| text     | outcome   | `shown` or `hidden`, the password input type after the path completes                                                             |
| caret    | outcome   | `kept` when `selectionStart`, `selectionEnd`, and `selectionDirection` survive, or blank when unchanged                           |

## One list

| id      | page                                  | width                       | repeated | sideways | spill   | region  | why                                                                        | state | today |
| ------- | ------------------------------------- | --------------------------- | -------- | -------- | ------- | ------- | -------------------------------------------------------------------------- | ----- | ----- |
| pages-1 |                                       | 320 px \| 768 px \| 1280 px | nothing  | fits     | nothing |         | One element serves every width, and the page alone never scrolls sideways. | holds |       |
| pages-2 | accounts                              | 320 px \| 768 px            |          |          |         | scrolls | The one table keeps every column, and its region scrolls alone.            | holds |       |
| pages-3 | accounts                              | 1280 px                     |          |          |         | fits    | Every column stands in the page.                                           | holds |       |
| pages-4 | article                               | 320 px                      |          |          |         | scrolls | The table of the article keeps every column, and its region scrolls alone. | holds |       |
| pages-5 | article                               | 768 px \| 1280 px           |          |          |         | fits    | Every column stands in the text.                                           | holds |       |
| pages-6 | dispatch \| mail \| launch \| sign-in |                             |          |          |         | nothing | The page opens on no table region.                                         | holds |       |

## Figure

A blank `mode` is the claim: the badge says the same in both modes.

| id       | change      | mode | word      | icon             | role      | readable | why                                                                 | state | today |
| -------- | ----------- | ---- | --------- | ---------------- | --------- | -------- | ------------------------------------------------------------------- | ----- | ----- |
| pages-7  | up better   |      | Up        | arrow-up-right   | success   | yes      | The word and the icon carry the direction, and the color judges it. | holds |       |
| pages-8  | up worse    |      | Up        | arrow-up-right   | danger    | yes      | More exceptions is worse, so the same arrow takes the other color.  | holds |       |
| pages-9  | down better |      | Down      | arrow-down-right | success   | yes      | Fewer exceptions is better, so a fall takes the color of a gain.    | holds |       |
| pages-10 | down worse  |      | Down      | arrow-down-right | danger    | yes      | A lower share of deliveries on time is worse.                       | holds |       |
| pages-11 | zero        |      | No change | dash             | secondary | yes      | A figure that held says so, and the badge is never empty.           | holds |       |

## Set

| id       | count | screen                     | columns | whole | why                                                                                          | state | today |
| -------- | ----- | -------------------------- | ------- | ----- | -------------------------------------------------------------------------------------------- | ----- | ----- |
| pages-12 |       | 320 px \| 390 px \| 768 px | two     | yes   | Two figures share a row under `xl`, and an odd last figure keeps the width of its neighbors. | holds |       |
| pages-13 |       | 1280 px                    | four    | yes   | Four figures share a row from `xl`, and a shorter set keeps the same width for each.         | holds |       |

## Sign in

| id       | page    | path                                                           | text   | caret | why                                                                                                            | state | today |
| -------- | ------- | -------------------------------------------------------------- | ------ | ----- | -------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| pages-14 | sign-in | reveal                                                         | shown  | kept  | Pressing the reveal button shows the password text and keeps the caret and selection range in place.           | holds |       |
| pages-15 | sign-in | blur                                                           | hidden |       | Leaving a revealed password field hides the text after the engine duration expires.                            | holds |       |
| pages-16 | sign-in | submit                                                         | hidden |       | Submitting any Sign in or Register form hides revealed password text before form listeners read the values.    | holds |       |
| pages-17 | sign-in | locked \| expired \| sign-out \| link \| back \| change \| tab | hidden |       | Locking, expiring, signing out, navigating away, stepping back, or switching tabs returns passwords to hidden. | holds |       |
