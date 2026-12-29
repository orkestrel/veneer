# Resizer

Which layout `VeneerResizer` holds after each call, key, press, and gesture ending, how far each step moves a column edge, and which requests it refuses.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                           |
| --------- | --------- | ---------------------------------------------------------------------------------------------- |
| from      | condition | authored, held, grabbed, or destroyed, read from `sizes`, `resizing`, and `destroyed`          |
| event     | condition | a public call, a key, a double click, a pointer step, or a change outside the engine           |
| origin    | condition | authored or held, the layout the gesture started from                                          |
| moved     | condition | whether the gesture changed the widths before it ended                                         |
| ending    | condition | the event that ends the gesture; disabled is a release after the separator turned disabled     |
| travel    | condition | the pointer's path: forward, backward, or across the column axis                               |
| direction | condition | ltr or rtl                                                                                     |
| key       | condition | ArrowLeft, ArrowRight, Home, or End                                                            |
| room      | condition | free, spent for a next column at its minimum, or least for a column at its own                 |
| door      | condition | resize, clear, arrow, home, enter, double, press, or escape during a gesture                   |
| fault     | condition | nothing, or the one reason to refuse that the request meets                                    |
| guard     | condition | nothing, composing, or prevented, read from the Escape event                                   |
| to        | outcome   | authored, held, grabbed, or destroyed                                                          |
| sizes     | outcome   | kept as the gesture left them, or back at the origin                                           |
| restore   | outcome   | whether a change event with `by: 'restore'` is sent: sent or nothing                           |
| end       | outcome   | committed or aborted, read from the end event's `aborted` detail, or nothing without the event |
| column    | outcome   | grows, shrinks, or kept, with a change event for each move and none without one                |
| answer    | outcome   | accepted or refused                                                                            |
| edge      | outcome   | forward, backward, or kept, with no change event for an edge that stays                        |
| default   | outcome   | prevented or kept                                                                              |
| gesture   | outcome   | whether Escape ends the gesture: ends or continues                                             |
| header    | condition | last-, all-, or middle-hidden, no-partner, min-width, rowspan, or a state of the resized row   |
| measure   | outcome   | ltr-sign, zero-width, skips-hidden, unchanged, unfloored, refused, or announced                |

## Lifecycle transitions

| id         | from             | event                                                                      | origin   | to        | why                                                                     | state | today |
| ---------- | ---------------- | -------------------------------------------------------------------------- | -------- | --------- | ----------------------------------------------------------------------- | ----- | ----- |
| resizer-1  | authored \| held | resize \| arrow \| home                                                    |          | held      | A request that moves the edge writes every column's width.              | holds |       |
| resizer-2  | authored \| held | clear \| enter \| double                                                   |          | authored  | A clear returns the authored layout.                                    | holds |       |
| resizer-3  | authored \| held | press                                                                      |          | grabbed   | A primary press on a separator starts a captured gesture.               | holds |       |
| resizer-4  | authored         | drag \| release \| escape \| cancel \| lost \| blur \| viewport \| disable |          | authored  | An ending event with no gesture in progress changes nothing.            | holds |       |
| resizer-5  | held             | drag \| release \| escape \| cancel \| lost \| blur \| viewport \| disable |          | held      | An ending event with no gesture in progress changes nothing.            | holds |       |
| resizer-6  | grabbed          | resize \| clear \| arrow \| home \| enter \| double                        |          | grabbed   | A gesture in progress refuses every other request.                      | holds |       |
| resizer-7  | grabbed          | press \| drag \| disable                                                   |          | grabbed   | A gesture in progress outlives a disabled separator and another press.  | holds |       |
| resizer-8  | grabbed          | release \| escape \| cancel \| lost \| blur \| viewport                    | authored | authored  | An unmoved gesture that started on the authored layout leaves it there. | holds |       |
| resizer-9  | grabbed          | release \| escape \| cancel \| lost \| blur \| viewport                    | held     | held      | An unmoved gesture that started on held widths leaves them held.        | holds |       |
| resizer-10 | not destroyed    | destroy                                                                    |          | destroyed | Teardown ends every live state.                                         | holds |       |
| resizer-11 | destroyed        |                                                                            |          | destroyed | A destroyed resizer answers nothing.                                    | holds |       |

## Gesture endings

| id         | origin | moved | ending                                                                  | sizes  | restore | end       | why                                                                                    | state | today |
| ---------- | ------ | ----- | ----------------------------------------------------------------------- | ------ | ------- | --------- | -------------------------------------------------------------------------------------- | ----- | ----- |
| resizer-12 |        |       | release \| disabled                                                     | kept   | nothing | committed | A release keeps the widths under the pointer, also on a disabled separator.            | holds |       |
| resizer-13 |        | true  | escape \| cancel \| lost \| blur \| viewport \| disconnect \| separator | origin | sent    | aborted   | An interruption after a move returns the widths and reports the change before the end. | holds |       |
| resizer-14 |        | false | escape \| cancel \| lost \| blur \| viewport \| disconnect \| separator | kept   | nothing | aborted   | An interruption before any move has no width to return.                                | holds |       |
| resizer-15 |        |       | destroy                                                                 | kept   | nothing | nothing   | Teardown sends no completion.                                                          | holds |       |

## Gesture travel

| id         | origin | travel   | edge     | why                                             | state | today |
| ---------- | ------ | -------- | -------- | ----------------------------------------------- | ----- | ----- |
| resizer-16 |        | forward  | forward  | The column edge follows its pointer.            | holds |       |
| resizer-17 |        | backward | backward | The column edge follows its pointer.            | holds |       |
| resizer-18 |        | across   | kept     | Travel across the column axis changes no width. | holds |       |

## Steps

| id         | direction | key        | room          | column  | why                                                                  | state | today |
| ---------- | --------- | ---------- | ------------- | ------- | -------------------------------------------------------------------- | ----- | ----- |
| resizer-19 | ltr       | ArrowRight | free \| least | grows   | The arrow steps the edge on the physical axis.                       | holds |       |
| resizer-20 | rtl       | ArrowLeft  | free \| least | grows   | The arrow steps the edge on the physical axis.                       | holds |       |
| resizer-21 | ltr       | ArrowLeft  | free \| spent | shrinks | The arrow steps the edge on the physical axis.                       | holds |       |
| resizer-22 | rtl       | ArrowRight | free \| spent | shrinks | The arrow steps the edge on the physical axis.                       | holds |       |
| resizer-23 |           | End        | free \| least | grows   | End takes all the width the next column can give.                    | holds |       |
| resizer-24 |           | Home       | free \| spent | shrinks | Home gives the next column all the width above the column's minimum. | holds |       |
| resizer-25 | ltr       | ArrowRight | spent         | kept    | A next column at its minimum has no width to give.                   | holds |       |
| resizer-26 | rtl       | ArrowLeft  | spent         | kept    | A next column at its minimum has no width to give.                   | holds |       |
| resizer-27 | ltr       | ArrowLeft  | least         | kept    | A column at its own minimum gives no width.                          | holds |       |
| resizer-28 | rtl       | ArrowRight | least         | kept    | A column at its own minimum gives no width.                          | holds |       |
| resizer-29 |           | End        | spent         | kept    | A next column at its minimum has no width to give.                   | holds |       |
| resizer-30 |           | Home       | least         | kept    | A column at its own minimum gives no width.                          | holds |       |

## Requests

| id         | door                   | fault                                         | answer   | default   | why                                                                             | state | today |
| ---------- | ---------------------- | --------------------------------------------- | -------- | --------- | ------------------------------------------------------------------------------- | ----- | ----- |
| resizer-31 |                        | nothing                                       | accepted |           | A request with no fault changes the layout or starts a gesture.                 | holds |       |
| resizer-32 | clear                  | separator                                     | accepted |           | A clear call belongs to the table, so a disabled separator does not refuse it.  | holds |       |
| resizer-33 | not clear              | separator                                     | refused  |           | A disabled separator refuses its own requests.                                  | holds |       |
| resizer-34 |                        | host \| hidden \| vetoed \| reentrant \| same | refused  |           | A disabled or hidden table, a veto, a reentrant request, and no change refuse.  | holds |       |
| resizer-35 |                        | shift \| control \| meta \| alt \| composing  | refused  |           | A modifier key and composition pass every key through.                          | holds |       |
| resizer-36 |                        | prevented \| secondary                        | refused  |           | A key another listener prevented and a secondary press resize nothing.          | holds |       |
| resizer-37 | arrow \| home \| enter | nothing \| same \| vetoed \| prevented        |          | prevented | A key the separator owns never scrolls the page, whether or not the edge moves. | holds |       |
| resizer-38 | arrow \| home \| enter | none nothing \| same \| vetoed \| prevented   |          | kept      | A key the separator does not take keeps its default.                            | holds |       |
| resizer-39 | press                  | nothing                                       |          | prevented | A captured press selects no text.                                               | holds |       |
| resizer-40 | press                  | not nothing                                   |          | kept      | A press that starts no gesture keeps its default.                               | holds |       |

## Escape

| id         | door   | guard     | gesture   | default   | why                                               | state | today |
| ---------- | ------ | --------- | --------- | --------- | ------------------------------------------------- | ----- | ----- |
| resizer-41 | escape | nothing   | ends      | prevented | Escape ends the gesture and claims the key.       | holds |       |
| resizer-42 | escape | composing | continues | kept      | Escape belongs to the composition.                | holds |       |
| resizer-43 | escape | prevented | continues | prevented | A key another listener prevented ends no gesture. | holds |       |

## Hidden and constrained columns

| id         | header        | measure      | why                                                                                   | state | today |
| ---------- | ------------- | ------------ | ------------------------------------------------------------------------------------- | ----- | ----- |
| resizer-44 | last-hidden   | ltr-sign     | A hidden last header cell leaves an LTR table with positive sign.                     | holds |       |
| resizer-45 | all-hidden    | zero-width   | A header with every cell hidden measures zero width and changes nothing.              | holds |       |
| resizer-46 | middle-hidden | skips-hidden | A separator beside a hidden cell trades width with the next rendered column.          | holds |       |
| resizer-47 | no-partner    | unchanged    | A column with no rendered cell after it keeps its width.                              | holds |       |
| resizer-48 | min-width     | unfloored    | Measuring content minimums clears an authored table min-width and restores it after.  | holds |       |
| resizer-49 | rowspan       | refused      | An earlier header cell that spans into the last row fails anatomy.                    | holds |       |
| resizer-50 | held-alone    | unchanged    | Widths held from before every later column was hidden give the last column no change. | holds |       |
| resizer-51 | no-column     | unchanged    | A column index outside the row and a size that is not a number move no width.         | holds |       |
| resizer-52 | at-bound      | unchanged    | A column already at its bound changes nothing, whatever its shares round to.          | holds |       |
| resizer-53 | refused       | announced    | A refused resize leaves each separator with the values of the present measure.        | holds |       |

## Proving tests

| row        | test                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------ |
| resizer-44 | grows forward with a hidden last header cell and changes nothing without throwing when every header cell is hidden |
| resizer-45 | grows forward with a hidden last header cell and changes nothing without throwing when every header cell is hidden |
| resizer-46 | trades width across a hidden middle header cell and keeps a column with no rendered partner unchanged              |
| resizer-47 | trades width across a hidden middle header cell and keeps a column with no rendered partner unchanged              |
| resizer-48 | resizes columns of a table whose inline min-width exceeds its container and restores that min-width                |
| resizer-49 | refuses a header whose earlier row spans into the last row with RESIZER_ANATOMY                                    |
| resizer-50 | refuses every request on held widths after each later column is hidden and leaves the hidden cells their widths    |
| resizer-51 | names no partner and moves no width for the column index %s                                                        |
| resizer-52 | changes nothing for a column already at $name whose shares round apart                                             |
| resizer-53 | announces the present measure on each separator after a resize that changes nothing or that a listener refuses     |
