# Time

What `VeneerTime` writes to its host for each clock, zone, and `datetime` value, and which event it reports.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                    |
| -------- | --------- | --------------------------------------------------------------------------------------- |
| clock    | condition | the `data-vn-time-clock` value: absent, minute, second, or hour, which no clock runs to |
| zone     | condition | the `data-vn-time-zone` value: absent, known, or unknown to the browser                 |
| datetime | condition | the authored `datetime` value: absent, valid, or invalid                                |
| writes   | outcome   | the text: relative, time, or nothing                                                    |
| stamp    | outcome   | whether the engine writes the `datetime` attribute: written or kept                     |
| reports  | outcome   | the event: change, tick, or error, or a refusal, which the constructor throws           |

## Text

| id     | clock            | zone        | datetime  | writes   | stamp   | reports | why                                                                          | state | today |
| ------ | ---------------- | ----------- | --------- | -------- | ------- | ------- | ---------------------------------------------------------------------------- | ----- | ----- |
| time-1 | absent           | not unknown | valid     | relative | kept    | change  | Without a clock, the text is the time since the instant or until it.         | holds |       |
| time-2 | absent           | not unknown | not valid | nothing  | kept    | error   | Without a clock, the host needs an instant to measure from.                  | holds |       |
| time-3 | minute \| second | not unknown |           | time     | written | tick    | A clock writes the time of day over any instant, in words and for a machine. | holds |       |
| time-4 | hour             |             |           | nothing  | kept    | refusal | A clock runs to the minute or to the second alone.                           | holds |       |
| time-5 | not hour         | unknown     |           | nothing  | kept    | refusal | A zone the browser does not know has no time to write.                       | holds |       |
