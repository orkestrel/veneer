# Time

What `VeneerTime` writes to its host for each `datetime` value, and which event it reports.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                     |
| -------- | --------- | -------------------------------------------------------- |
| datetime | condition | the authored `datetime` value: absent, valid, or invalid |
| writes   | outcome   | the text: relative, or nothing                           |
| reports  | outcome   | the event: change or error                               |

## Text

| id     | datetime  | writes   | reports | why                                                 | state | today |
| ------ | --------- | -------- | ------- | --------------------------------------------------- | ----- | ----- |
| time-1 | valid     | relative | change  | The text is the time since the instant or until it. | holds |       |
| time-2 | not valid | nothing  | error   | The host needs an instant to measure from.          | holds |       |
