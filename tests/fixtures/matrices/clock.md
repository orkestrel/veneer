# Clock

What `VeneerClock` writes to its host for each unit, zone, and `datetime` value, and which event it reports.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                    |
| -------- | --------- | --------------------------------------------------------------------------------------- |
| unit     | condition | the `data-vn-clock-unit` value: absent, minute, second, or hour, which no clock runs to |
| zone     | condition | the `data-vn-clock-zone` value: absent, known, or unknown to the browser                |
| datetime | condition | the authored `datetime` value: absent, valid, or invalid                                |
| writes   | outcome   | the last unit of the text: minute, second, or nothing                                   |
| stamp    | outcome   | whether the engine writes the `datetime` attribute: written or kept                     |
| reports  | outcome   | the event: tick, or a refusal, which the constructor throws                             |

## Text

| id      | unit             | zone        | datetime | writes  | stamp   | reports | why                                                                          | state | today |
| ------- | ---------------- | ----------- | -------- | ------- | ------- | ------- | ---------------------------------------------------------------------------- | ----- | ----- |
| clock-1 | absent \| minute | not unknown |          | minute  | written | tick    | A clock without a unit runs to the minute.                                   | holds |       |
| clock-2 | second           | not unknown |          | second  | written | tick    | A clock writes the time of day over any instant, in words and for a machine. | holds |       |
| clock-3 | hour             |             |          | nothing | kept    | refusal | A clock runs to the minute or to the second alone.                           | holds |       |
| clock-4 | not hour         | unknown     |          | nothing | kept    | refusal | A zone the browser does not know has no time to write.                       | holds |       |
