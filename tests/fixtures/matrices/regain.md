# Regain

Where focus lands after an alert closes with `returnFocus` across every pair of focus place and fallback target, and whether an error reaches the window report.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column | part      | from                                                                                                                        |
| ------ | --------- | --------------------------------------------------------------------------------------------------------------------------- |
| seat   | condition | where focus stands: `inside` the alert, `elsewhere` on another control, on `body`, or `moved` out during the fade           |
| target | condition | fallback target: `found`, `empty`, or `throws` (before a later control) for a function, `selector`, `element`, or `nothing` |
| lands  | outcome   | where focus settles: `target`, `next` (after a throwing function), `body`, or `kept`                                        |
| error  | outcome   | `reported` when a throwing function passes its error to `reportError`, or `nothing`                                         |

## Focus return

| id        | seat      | target   | lands  | error    | why                                                                             | state | today |
| --------- | --------- | -------- | ------ | -------- | ------------------------------------------------------------------------------- | ----- | ----- |
| regain-1  | inside    | found    | target | nothing  | A fallback function that finds a control receives focus when the alert held it. | holds |       |
| regain-2  | inside    | empty    | body   | nothing  | A fallback function that finds nothing leaves focus on body after removal.      | holds |       |
| regain-3  | inside    | throws   | next   | reported | A fallback function that throws reports its error and tries the next target.    | holds |       |
| regain-4  | inside    | selector | target | nothing  | A fallback selector receives focus when the alert held it.                      | holds |       |
| regain-5  | inside    | element  | target | nothing  | A fallback element receives focus when the alert held it.                       | holds |       |
| regain-6  | inside    | nothing  | body   | nothing  | An alert with no fallback target leaves focus on body after removal.            | holds |       |
| regain-7  | elsewhere | found    | kept   | nothing  | Focus standing outside the alert stays put without calling a fallback function. | holds |       |
| regain-8  | elsewhere | empty    | kept   | nothing  | Focus standing outside the alert stays put without calling an empty function.   | holds |       |
| regain-9  | elsewhere | throws   | kept   | nothing  | Focus standing outside the alert stays put and skips a throwing function.       | holds |       |
| regain-10 | elsewhere | selector | kept   | nothing  | Focus standing outside the alert stays put despite a fallback selector.         | holds |       |
| regain-11 | elsewhere | element  | kept   | nothing  | Focus standing outside the alert stays put despite a fallback element.          | holds |       |
| regain-12 | elsewhere | nothing  | kept   | nothing  | Focus standing outside the alert stays put with no fallback target.             | holds |       |
| regain-13 | body      | found    | kept   | nothing  | Focus standing on body stays on body without calling a fallback function.       | holds |       |
| regain-14 | body      | empty    | kept   | nothing  | Focus standing on body stays on body without calling an empty function.         | holds |       |
| regain-15 | body      | throws   | kept   | nothing  | Focus standing on body stays on body and skips a throwing function.             | holds |       |
| regain-16 | body      | selector | kept   | nothing  | Focus standing on body stays on body despite a fallback selector.               | holds |       |
| regain-17 | body      | element  | kept   | nothing  | Focus standing on body stays on body despite a fallback element.                | holds |       |
| regain-18 | body      | nothing  | kept   | nothing  | Focus standing on body stays on body with no fallback target.                   | holds |       |
| regain-19 | moved     | found    | kept   | nothing  | Focus moved out during the fade stays put without calling a fallback function.  | holds |       |
| regain-20 | moved     | empty    | kept   | nothing  | Focus moved out during the fade stays put without calling an empty function.    | holds |       |
| regain-21 | moved     | throws   | kept   | nothing  | Focus moved out during the fade stays put and skips a throwing function.        | holds |       |
| regain-22 | moved     | selector | kept   | nothing  | Focus moved out during the fade stays put despite a fallback selector.          | holds |       |
| regain-23 | moved     | element  | kept   | nothing  | Focus moved out during the fade stays put despite a fallback element.           | holds |       |
| regain-24 | moved     | nothing  | kept   | nothing  | Focus moved out during the fade stays put with no fallback target.              | holds |       |
