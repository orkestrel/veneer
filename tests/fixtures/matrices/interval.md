# Interval

Which value each input of `VeneerInterval` holds after each event, which events pass, and which input a press reaches.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                        |
| -------- | --------- | --------------------------------------------------------------------------------------------------------------------------- |
| thumb    | condition | low or high, the input that received the native event                                                                       |
| asked    | condition | inside (low at most high less gap, or high at least low plus gap) or past (beyond that limit)                               |
| moved    | condition | true where the held value differs from the value before the event, or false where it equals it                              |
| source   | condition | input, change, reset, restore, boot, refresh, or destroyed                                                                  |
| fault    | condition | nothing, anatomy (not two range inputs, vertical class, or unequal min, max, or step), or options (negative, over, or step) |
| place    | condition | track (away from overlapping thumbs) or overlap (two thumbs at one value)                                                   |
| side     | condition | start or end of the midpoint in the host's inline direction                                                                 |
| disabled | condition | true where the input on that side is disabled, or false where it is enabled                                                 |
| held     | outcome   | asked, limit, kept, restored, high-holds, or thrown                                                                         |
| event    | outcome   | passes, stopped, or nothing                                                                                                 |
| reaches  | outcome   | low, high, side, or nothing                                                                                                 |
| gesture  | condition | input-refresh, a refresh call inside an input listener before the closing change                                            |
| scale    | condition | large for 13-digit bounds or cross-zero for a decimal scale that crosses zero                                               |
| snapped  | outcome   | exact, matching the step grid without precision loss                                                                        |

## Limits

| id         | thumb | asked  | moved | source          | held  | event   | why                                                 | state | today |
| ---------- | ----- | ------ | ----- | --------------- | ----- | ------- | --------------------------------------------------- | ----- | ----- |
| interval-1 | low   | inside | true  | input \| change | asked | passes  | A low value inside the limit stands.                | holds |       |
| interval-2 | low   | past   | true  | input \| change | limit | passes  | The low value stops at the high value less the gap. | holds |       |
| interval-3 | high  | inside | true  | input \| change | asked | passes  | A high value inside the limit stands.               | holds |       |
| interval-4 | high  | past   | true  | input \| change | limit | passes  | The high value stops at the low value plus the gap. | holds |       |
| interval-5 |       |        | false | input \| change | kept  | stopped | A thumb held at its limit reports nothing.          | holds |       |

## Settlement

| id         | source                     | fault   | held       | event   | why                                                                                   | state | today |
| ---------- | -------------------------- | ------- | ---------- | ------- | ------------------------------------------------------------------------------------- | ----- | ----- |
| interval-6 | reset                      | nothing | restored   | nothing | The fill follows the restored values after a form reset.                              | holds |       |
| interval-7 | boot \| refresh \| restore | nothing | high-holds | nothing | One order settles two values written together: high holds, and at min low takes min.  | holds |       |
| interval-8 | destroyed                  | nothing | kept       | passes  | A destroyed interval holds nothing and restores the attributes that the author wrote. | holds |       |

## Construction

| id         | source | fault              | held   | event   | why                                                                                     | state | today |
| ---------- | ------ | ------------------ | ------ | ------- | --------------------------------------------------------------------------------------- | ----- | ----- |
| interval-9 | boot   | anatomy \| options | thrown | nothing | Faults of the page are checked one time, throwing INTERVAL_ANATOMY or INTERVAL_OPTIONS. | holds |       |

## Pointer reach

| id          | place   | side         | disabled | reaches | why                                               | state | today |
| ----------- | ------- | ------------ | -------- | ------- | ------------------------------------------------- | ----- | ----- |
| interval-10 | track   | start        | false    | low     | A press on the start side moves the nearer thumb. | holds |       |
| interval-11 | track   | end          | false    | high    | A press on the end side moves the nearer thumb.   | holds |       |
| interval-12 | overlap | start \| end | false    | side    | Neither overlapping thumb covers the other.       | holds |       |
| interval-13 |         |              | true     | nothing | A disabled range input takes no pointer.          | holds |       |

## Refresh during input

| id          | source | gesture       | moved | event   | why                                                                                                         | state | today |
| ----------- | ------ | ------------- | ----- | ------- | ----------------------------------------------------------------------------------------------------------- | ----- | ----- |
| interval-14 | change | input-refresh | true  | passes  | A refresh inside an input listener preserves the earlier committed value so a changed closing event passes. | holds |       |
| interval-15 | change | input-refresh | false | stopped | A refresh inside an input listener keeps a closing event stopped when the snapped value matches the prior.  | holds |       |

## Scale rounding

| id          | scale      | snapped | why                                                                                    | state | today |
| ----------- | ---------- | ------- | -------------------------------------------------------------------------------------- | ----- | ----- |
| interval-16 | large      | exact   | Rounding tied to the scale magnitude preserves thirteen-digit values on the step grid. | holds |       |
| interval-17 | cross-zero | exact   | Rounding tied to the scale magnitude avoids decimal drift near zero across zero.       | holds |       |
