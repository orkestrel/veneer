# Caret

Which space stands between a text and the caret beside it, for each control that draws one, and where the ink of a turning chevron stands in its box.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                                    |
| ------- | --------- | ----------------------------------------------------------------------------------------------------------------------- |
| control | condition | the control that draws the caret                                                                                        |
| dir     | condition | the document's direction, ltr or rtl                                                                                    |
| size    | condition | the font size of the control in pixels                                                                                  |
| gap     | condition | default without `--vn-caret-gap`, or wide with a value on the control's host                                            |
| turn    | condition | closed or open, the state a chevron points to                                                                           |
| space   | outcome   | the space between the text and the caret's box: even at 0.75rem, given at the value of the host, or zero without a text |
| ink     | outcome   | centered or aside, where the chevron's ink stands in its box                                                            |

## Space

| id      | control                                                                                                                | dir | size | gap     | space | why                                                                            | state | today |
| ------- | ---------------------------------------------------------------------------------------------------------------------- | --- | ---- | ------- | ----- | ------------------------------------------------------------------------------ | ----- | ----- |
| caret-1 | summary \| tree \| expand \| sort \| accordion \| plus \| dropdown \| dropup \| dropend \| dropstart \| nav \| submenu |     |      | default | even  | Every caret keeps one space from its text, at each size and in each direction. | holds |       |
| caret-2 | summary \| tree \| expand \| sort \| accordion \| plus \| dropdown \| dropup \| dropend \| dropstart \| nav \| submenu |     |      | wide    | given | One token moves every caret under its host.                                    | holds |       |
| caret-3 | split \| empty                                                                                                         |     |      |         | zero  | A toggle without a text centers its caret.                                     | holds |       |

## Turn

| id      | control                   | dir | turn | ink      | why                                                 | state | today |
| ------- | ------------------------- | --- | ---- | -------- | --------------------------------------------------- | ----- | ----- |
| caret-4 | summary \| tree \| expand |     |      | centered | A chevron turns in place, so its text never shifts. | holds |       |
