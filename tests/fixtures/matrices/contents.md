# Contents

What the Contents panel of the showcase shows, and where focus stands, after each event, and how its rows look on a phone and on a desktop.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                                                                           |
| -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| width    | condition | phone, 412 px wide, or rail, 1280 px wide                                                                                                                                                                      |
| panel    | condition | closed or open, the drawer before the event, or standing, the sidebar from `xl`                                                                                                                                |
| event    | condition | what a person does: a control of the panel, a key, an address that arrives, a change of width, or an act on the search field                                                                                   |
| query    | condition | empty, matched, or matchless, the text in the search field before the event                                                                                                                                    |
| mode     | condition | light or dark, the color mode                                                                                                                                                                                  |
| pack     | condition | default or onehalf, the theme                                                                                                                                                                                  |
| row      | condition | group, a closed group, opened, the group of the current row, destination, or current, a row in the list, or count, the words of the count under a query                                                        |
| pointer  | condition | rest, hover, or focus, which the keyboard gives                                                                                                                                                                |
| offered  | outcome   | whether the panel gives a person that event there: yes or no                                                                                                                                                   |
| to       | outcome   | closed, open, or standing, the panel after the event                                                                                                                                                           |
| focus    | outcome   | panel, trigger, field, destination, or heading, what holds focus after the event                                                                                                                               |
| current  | outcome   | inside when the current group is open and the current row stands inside the scroller of the list, outside otherwise                                                                                            |
| backdrop | outcome   | shown or hidden                                                                                                                                                                                                |
| rows     | outcome   | restored when the rows are the rows before the query, matches when each destination matches it, or nothing                                                                                                     |
| count    | outcome   | the words beside the title, where N is the number of destinations in the list                                                                                                                                  |
| clear    | outcome   | shown or hidden, the Clear button in the field                                                                                                                                                                 |
| result   | outcome   | shown or hidden, the block with the way back that stands in the place of the rows                                                                                                                              |
| view     | outcome   | first when the first match stands inside the scroller, current when the current row does, cut when that row stands outside it, or nothing                                                                      |
| lands    | outcome   | field, destination, or heading, what holds focus after an act on the search field                                                                                                                              |
| after    | outcome   | kept or empty, the text in the field                                                                                                                                                                           |
| surface  | outcome   | page, secondary, or primary, the color painted under the words of the row                                                                                                                                      |
| ink      | outcome   | body, emphasis, pill, or quiet, the color of the words; One Half paints body and emphasis one color                                                                                                            |
| ring     | outcome   | shown when the focus ring stands clear of the fill of the row, covered when the fill hides it, or nothing                                                                                                      |
| place    | outcome   | centered when the chevron stands on the middle of its row and clear of the words, indented when the words start one tree step past the words of a group, head when the count ends the row of the title, or off |
| input    | condition | enter, click, middle, or arrow, the key or pointer press on a link row                                                                                                                                         |
| modifier | condition | nothing, control, meta, shift, or alt, the modifier key held during the key or press                                                                                                                           |
| default  | outcome   | kept when neither the Tree nor the showcase prevents the event, or prevented                                                                                                                                   |
| follows  | outcome   | page when the link arrives in this page, browser when the browser keeps the link action, or nothing                                                                                                            |
| active   | outcome   | link when the link row holds roving focus, or moved when roving focus moves to a neighbor                                                                                                                      |

## Panel

| id          | width | panel          | event                                                  | offered | to       | focus   | current | backdrop | why                                                                                          | state | today |
| ----------- | ----- | -------------- | ------------------------------------------------------ | ------- | -------- | ------- | ------- | -------- | -------------------------------------------------------------------------------------------- | ----- | ----- |
| contents-1  | phone | closed         | open                                                   | yes     | open     | panel   | inside  | shown    | The Contents button opens the drawer at the current row.                                     | holds |       |
| contents-2  | phone | closed         | close-button \| escape \| backdrop \| choose \| narrow | no      | closed   | heading | inside  | hidden   | A closed drawer has nothing to close or to choose, and the page is narrow.                   | holds |       |
| contents-3  | phone | closed         | arrive                                                 | yes     | closed   | heading | inside  | hidden   | The Back button and a link in the page change the current row behind a closed drawer.        | holds |       |
| contents-4  | phone | closed         | widen                                                  | yes     | standing | heading | inside  | hidden   | The same panel stands beside the page, and focus stays where it was.                         | holds |       |
| contents-5  | phone | open           | close-button \| escape \| backdrop                     | yes     | closed   | trigger | inside  | hidden   | Each way to close the drawer gives focus back to the button that opened it.                  | holds |       |
| contents-6  | phone | open           | choose \| arrive                                       | yes     | closed   | heading | inside  | hidden   | A destination closes the drawer, and its heading takes focus.                                | holds |       |
| contents-7  | phone | open           | widen                                                  | yes     | standing | panel   | inside  | hidden   | The drawer becomes the sidebar and keeps focus, because the button that opened it is hidden. | holds |       |
| contents-8  | phone | open           | open \| narrow                                         | no      | open     | panel   | inside  | shown    | The open drawer covers the button, and the page is narrow.                                   | holds |       |
| contents-9  | rail  | standing       | choose \| arrive                                       | yes     | standing | heading | inside  | hidden   | The sidebar stays, and the heading of the destination takes focus.                           | holds |       |
| contents-10 | rail  | standing       | narrow                                                 | yes     | closed   | heading | inside  | hidden   | The same panel becomes a closed drawer, and focus stays where it was.                        | holds |       |
| contents-11 | rail  | standing       | open \| close-button \| escape \| backdrop \| widen    | no      | standing | heading | inside  | hidden   | A sidebar never opens or closes, so it shows no button for it and answers no Escape.         | holds |       |
| contents-12 | phone | standing       |                                                        | no      |          |         |         |          | Below `xl` the panel is a drawer, so no phone holds a standing panel.                        | out   |       |
| contents-13 | rail  | closed \| open |                                                        | no      |          |         |         |          | From `xl` the panel always stands, so it is never closed or open.                            | out   |       |

## Search

| id          | query     | event                                 | rows     | count                | clear  | result | view    | lands       | after | why                                                                                     | state | today |
| ----------- | --------- | ------------------------------------- | -------- | -------------------- | ------ | ------ | ------- | ----------- | ----- | --------------------------------------------------------------------------------------- | ----- | ----- |
| contents-14 | empty     | type \| clear \| clear-result \| down | restored | nothing              | hidden | hidden | current | field       | empty | An empty field shows every group as it stood, and no button to clear it.                | holds |       |
| contents-15 | empty     | choose                                | restored | nothing              | hidden | hidden | current | heading     | empty | A destination in an open group needs no query.                                          | holds |       |
| contents-16 | empty     | enter                                 | restored | nothing              | hidden | hidden | current | destination | empty | Enter goes to the first destination that shows.                                         | holds |       |
| contents-17 | matched   | type \| clear-result \| down          | matches  | N matching sections  | shown  | hidden | first   | field       | kept  | A query starts the list at its first match, wherever the reader left the list.          | holds |       |
| contents-18 | matched   | clear                                 | restored | nothing              | hidden | hidden | current | field       | empty | Clear gives the groups back as they stood, at the current row.                          | holds |       |
| contents-19 | matched   | choose                                | matches  | N matching sections  | shown  | hidden | first   | heading     | kept  | A destination keeps the query, so the reader returns to the same matches.               | holds |       |
| contents-20 | matched   | enter                                 | matches  | N matching sections  | shown  | hidden | first   | destination | kept  | Enter goes to the first match, so the keyboard of a phone folds away from the matches.  | holds |       |
| contents-21 | matchless | type \| choose \| enter \| down       | nothing  | No matching sections | shown  | shown  | nothing | field       | kept  | The block takes the place of the rows, and no destination is there to choose.           | holds |       |
| contents-22 | matchless | clear \| clear-result                 | restored | nothing              | hidden | hidden | current | field       | empty | Both buttons that clear a query give the groups back as they stood, at the current row. | holds |       |

## Look

A blank `width`, `mode`, or `pack` is the claim: the row looks the same at both widths, in both modes, and in both themes.

| id          | width | mode | pack | row             | pointer       | surface   | ink      | ring    | place    | why                                                                                   | state | today |
| ----------- | ----- | ---- | ---- | --------------- | ------------- | --------- | -------- | ------- | -------- | ------------------------------------------------------------------------------------- | ----- | ----- |
| contents-23 |       |      |      | group           | rest          | page      | emphasis | nothing |          | A group wears no fill, so the panel shows one surface.                                | holds |       |
| contents-24 |       |      |      | group           | hover         | secondary | emphasis | nothing |          | A group answers the pointer, because a press opens it.                                | holds |       |
| contents-25 |       |      |      | group           | focus         | page      | emphasis | shown   |          | The Tree draws the ring inside the row.                                               | holds |       |
| contents-26 |       |      |      | destination     | rest          | page      | body     | nothing | indented | A destination wears the ink of the page, not the color of a link.                     | holds |       |
| contents-27 |       |      |      | destination     | hover         | secondary | emphasis | nothing | indented | A destination under the pointer takes the surface of a neutral button.                | holds |       |
| contents-28 |       |      |      | destination     | focus         | page      | emphasis | shown   | indented | The Tree draws the ring inside the row, and Bootstrap focus paints emphasis ink.      | holds |       |
| contents-29 |       |      |      | current         | rest \| hover | primary   | pill     | nothing | indented | The current destination is the one solid pill, and the pointer changes nothing on it. | holds |       |
| contents-30 |       |      |      | current         | focus         | primary   | pill     | shown   | indented | The inset ring takes the row's ink, so it shows on the primary fill.                  | holds |       |
| contents-31 |       |      |      | count           | rest          | page      | quiet    | nothing | head     | The count takes no height of its own, so a query moves no row.                        | holds |       |
| contents-32 |       |      |      | opened          | rest          | page      | emphasis | nothing |          | An open group wears no second mark.                                                   | holds |       |
| contents-33 |       |      |      | group \| opened |               |           |          |         | centered | One caret, in one place, reads beside its words in both states.                       | holds |       |

## Link rows

| id          | input  | modifier                        | default   | follows | active | why                                                                                                       | state | today |
| ----------- | ------ | ------------------------------- | --------- | ------- | ------ | --------------------------------------------------------------------------------------------------------- | ----- | ----- |
| contents-34 | enter  | nothing                         | prevented | page    | link   | Plain Enter clicks the link row through the Tree and follows it in this page without a second activation. | holds |       |
| contents-35 | enter  | control \| meta \| shift \| alt | kept      | browser | link   | A modified Enter leaves the Tree untouched, so the browser handles the link on its own.                   | holds |       |
| contents-36 | click  | nothing                         | kept      | page    | link   | A plain click activates the link row and follows its address in this page.                                | holds |       |
| contents-37 | click  | control \| meta \| shift \| alt | kept      | browser | link   | A modified click activates the row and leaves the event to the browser.                                   | holds |       |
| contents-38 | middle |                                 | kept      | browser | link   | A middle click focuses the row and raises auxclick, which neither the Tree nor the showcase intercepts.   | holds |       |
| contents-39 | arrow  | nothing                         | prevented | nothing | moved  | A plain arrow moves roving focus to the neighboring row without scrolling or following the link.          | holds |       |
| contents-40 | arrow  | control \| meta \| shift \| alt | kept      | nothing | link   | A modified arrow leaves the Tree untouched and keeps focus on the link row.                               | holds |       |
