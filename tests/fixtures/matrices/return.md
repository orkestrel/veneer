# Return

Where focus lands when `returnFocus` resolves `target` ahead of the opener and `fallback`, and whether an error reaches the window report.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column | part      | from                                                                                |
| ------ | --------- | ----------------------------------------------------------------------------------- |
| seat   | condition | where focus stands: `inside` the surface or `elsewhere` on another control          |
| target | condition | `target` option: `found`, `empty`, `refused` (disabled), `throws`, or `absent`      |
| opener | condition | opener control: `stands` in the document or `gone` after removal                    |
| lands  | outcome   | where focus settles: `target`, `opener`, `fallback`, or `kept, target uncalled`     |
| error  | outcome   | `reported` when a throwing `target` passes its error to `reportError`, or `nothing` |

## Order

| id       | seat      | target           | opener | lands                 | error    | why                                                                            | state | today |
| -------- | --------- | ---------------- | ------ | --------------------- | -------- | ------------------------------------------------------------------------------ | ----- | ----- |
| return-1 | inside    | found            | stands | target                | nothing  | A `target` that finds a control receives focus ahead of a live opener.         | holds |       |
| return-2 | inside    | empty \| refused | stands | opener                | nothing  | A `target` that returns nothing or a refused element falls back to the opener. | holds |       |
| return-3 | inside    | throws           | stands | opener                | reported | A `target` that throws reports its error and tries the opener.                 | holds |       |
| return-4 | inside    | empty            | gone   | fallback              | nothing  | An empty `target` and a gone opener fall back to `fallback`.                   | holds |       |
| return-5 | inside    | absent           | stands | opener                | nothing  | An absent `target` returns focus to the live opener.                           | holds |       |
| return-6 | elsewhere | found            |        | kept, target uncalled | nothing  | Focus standing outside the surface stays put without calling `target`.         | holds |       |
