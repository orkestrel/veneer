# Table

How `VeneerTable` opens and closes a detail row through Collapse, what a page press and several panels do to that row, which sort requests it lets through, which rows it marks as selected, and when it shows or hides empty parts.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                              |
| -------- | --------- | ----------------------------------------------------------------------------------------------------------------- |
| from     | condition | closed, opening, open, closing, or destroyed, read from the key and the panel's phase                             |
| event    | condition | a press on the row control, a document call, a view change, or time                                               |
| row      | condition | closed, opening, open, or closing at the page press                                                               |
| others   | condition | closed or open, the state of the other row on the page                                                            |
| first    | condition | what the first panel of the row does with the close: hides, vetoes, leaving, opening, or hidden                   |
| second   | condition | the same for the second panel; leaving is a hide the page asked for that is still in transition                   |
| verdict  | condition | allowed, native for a prevention in the binding's own hook, vetoed, or destroyed in the sort event                |
| selected | condition | whether the document selects the row                                                                              |
| view     | condition | what happened to the row last: shown, sorted, returned after a filter, or destroyed                               |
| to       | outcome   | closed, opening, open, closing, or destroyed                                                                      |
| panel    | outcome   | the row's state right after the page press                                                                        |
| key      | outcome   | whether the document still expands the row after every transition ends: held or cleared                           |
| asked    | outcome   | whether `sort.vn.table` is sent: yes or no                                                                        |
| order    | outcome   | changed or kept                                                                                                   |
| mark     | outcome   | whether the row carries `table-active`: marked or plain                                                           |
| place    | condition | where `data-vn-empty` sits: table, scope, apart from the scope, nested table, or foreign listbox sibling or child |
| count    | condition | zero, rows, past a view's last page, or destroyed                                                                 |
| authored | condition | whether `data-vn-empty` opened hidden or shown                                                                    |
| empty    | outcome   | whether `data-vn-empty` is shown or hidden                                                                        |

## Detail transitions

| id       | from                       | event                      | to        | why                                                                        | state | today |
| -------- | -------------------------- | -------------------------- | --------- | -------------------------------------------------------------------------- | ----- | ----- |
| table-1  | closed                     | press \| vetoed            | opening   | A press opens a closed row through its transition.                         | holds |       |
| table-2  | closed                     | clear \| settle \| filter  | closed    | A closed row stays closed.                                                 | holds |       |
| table-3  | opening                    | press \| vetoed            | opening   | A press on a row in transition is refused.                                 | holds |       |
| table-4  | opening                    | settle \| filter           | open      | An opening ends open, in view or behind a filter.                          | holds |       |
| table-5  | open                       | press                      | closing   | A press on an open row hides its panel first.                              | holds |       |
| table-6  | open                       | vetoed \| settle \| filter | open      | A vetoed hide keeps the row, and a filter returns it without a transition. | holds |       |
| table-7  | closing                    | press \| vetoed            | closing   | A press on a row in transition is refused.                                 | holds |       |
| table-8  | closing                    | settle \| filter           | closed    | A close clears the row after its panel hides, in view or behind a filter.  | holds |       |
| table-9  | not destroyed              | destroy                    | destroyed | Teardown ends every live state.                                            | holds |       |
| table-10 | destroyed                  |                            | destroyed | A destroyed table answers no press.                                        | holds |       |
| table-11 | opening \| open \| closing | clear                      | closed    | A document call that clears the key removes the row at once.               | holds |       |

## Page presses

| id       | row     | others | panel   | why                                                              | state | today |
| -------- | ------- | ------ | ------- | ---------------------------------------------------------------- | ----- | ----- |
| table-12 | closed  |        | opening | A page press with a closed row on the page opens it.             | holds |       |
| table-13 | open    | open   | closing | A page press with every row open closes them.                    | holds |       |
| table-14 | open    | closed | open    | A page press with a closed row on the page leaves the open ones. | holds |       |
| table-15 | opening |        | opening | A page press leaves a panel in transition to finish.             | holds |       |
| table-16 | closing |        | closing | A page press leaves a panel in transition to finish.             | holds |       |

## Several panels

| id       | first             | second                     | key     | why                                                             | state | today |
| -------- | ----------------- | -------------------------- | ------- | --------------------------------------------------------------- | ----- | ----- |
| table-17 | vetoes \| opening |                            | held    | A row closes only when its last panel reports hidden.           | holds |       |
| table-18 |                   | vetoes \| opening          | held    | A row closes only when its last panel reports hidden.           | holds |       |
| table-19 | hides             | hides \| leaving \| hidden | cleared | The last panel to hide clears the row, whoever hid the other.   | holds |       |
| table-20 | leaving \| hidden | hides                      | cleared | The last panel to hide clears the row, whoever hid the other.   | holds |       |
| table-21 | leaving           | leaving \| hidden          | held    | A press that meets a leaving panel and no shown one is refused. | holds |       |
| table-22 | hidden            | leaving                    | held    | A press that meets a leaving panel and no shown one is refused. | holds |       |
| table-29 | hidden            | hidden                     | cleared | A row whose panels are all hidden clears at once.               | holds |       |

## Sort requests

| id       | verdict             | asked | order   | why                                                               | state | today |
| -------- | ------------------- | ----- | ------- | ----------------------------------------------------------------- | ----- | ----- |
| table-23 | allowed             | yes   | changed | An allowed request sorts the document.                            | holds |       |
| table-24 | native              | no    | kept    | A request the binding's own hook prevented asks no listener.      | holds |       |
| table-25 | vetoed \| destroyed | yes   | kept    | A vetoed request, and one whose event ends the table, keep order. | holds |       |

## Selection marks

| id       | selected | view          | mark   | why                                                   | state | today |
| -------- | -------- | ------------- | ------ | ----------------------------------------------------- | ----- | ----- |
| table-26 | true     | not destroyed | marked | A selected row stays marked through each view change. | holds |       |
| table-27 | false    |               | plain  | An unselected row carries no mark.                    | holds |       |
| table-28 |          | destroyed     | plain  | Teardown restores the authored row.                   | holds |       |

## Empty parts

| id       | place                      | count        | authored | empty  | why                                                                           | state | today |
| -------- | -------------------------- | ------------ | -------- | ------ | ----------------------------------------------------------------------------- | ----- | ----- |
| table-30 | table \| scope             | zero         |          | shown  | An empty view removes hidden from every owned empty part.                     | holds |       |
| table-31 | table \| scope             | rows \| past |          | hidden | A view that holds rows hides every owned empty part, a page past the end too. | holds |       |
| table-32 | table \| scope             | destroyed    | hidden   | hidden | Teardown returns an owned empty part that opened hidden to hidden.            | holds |       |
| table-33 | table \| scope             | destroyed    | shown    | shown  | Teardown returns an owned empty part that opened without hidden to shown.     | holds |       |
| table-34 | apart \| nested \| foreign |              | hidden   | hidden | Unowned parts that opened hidden stay hidden.                                 | holds |       |
| table-35 | apart \| nested \| foreign |              | shown    | shown  | Unowned parts that opened without hidden stay shown.                          | holds |       |
