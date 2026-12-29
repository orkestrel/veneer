# Interval

Which value each input of `VeneerInterval` holds after each event, which events pass, and which input a press reaches.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                      |
| -------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| thumb    | condition | low or high, the input that received the native event                                                                                                     |
| asked    | condition | inside (low at most high less gap, or high at least low plus gap) or past (beyond that limit)                                                             |
| moved    | condition | true where the held value differs from the value before the event, or false where it equals it                                                            |
| source   | condition | input, change, reset, restore, boot, refresh, or destroyed                                                                                                |
| fault    | condition | nothing, anatomy (not two range inputs, vertical class, unequal min, max, or step, or no min and an off-step value), or options (negative, over, or step) |
| place    | condition | track (away from overlapping thumbs) or overlap (two thumbs at one value)                                                                                 |
| side     | condition | start or end of the midpoint in the host's inline direction                                                                                               |
| disabled | condition | true where the input on that side is disabled, or false where it is enabled                                                                               |
| held     | outcome   | asked, limit, kept, restored, high-holds, or thrown                                                                                                       |
| event    | outcome   | passes, stopped, or nothing                                                                                                                               |
| reaches  | outcome   | low, high, side, or nothing                                                                                                                               |
| gesture  | condition | what happens before the closing change, such as input-refresh, unclosed, reset, held-key, second-press, both-open, held-load, early-press, or early-value |
| scale    | condition | large, cross-zero, large-decimal, sub-unit (step below 1e-15), over-hundred (more than 100 decimals), off-grid, zero, or no-min                           |
| snapped  | outcome   | exact (on the step grid), plain (the sum as the engine adds it), last (the last grid point), or plus (0, not negative zero)                               |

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
| interval-21 | change | returned      | true  | passes  | A gesture back at its first value that a refresh then moves still reports its closing change.               | holds |       |
| interval-22 | change | later-task    | true  | passes  | A refresh in a later task, with the pointer still down, stands inside the gesture.                          | holds |       |
| interval-23 | change | unclosed      | true  | passes  | The next press or first key takes the present values where an earlier gesture never closed.                 | holds |       |
| interval-24 | change | repeat        | true  | passes  | A repeated key continues its gesture, so the closing change measures from the first value.                  | holds |       |
| interval-25 | change | reset         | true  | passes  | A form reset ends an open gesture, so the next refresh commits the values it settles.                       | holds |       |
| interval-26 | change | held-key      | true  | passes  | A key pressed while a pointer is down on an input starts no other gesture.                                  | holds |       |
| interval-27 | change | second-press  | true  | passes  | A second pointer that lands while the first is down starts no other gesture.                                | holds |       |
| interval-28 | change | lost-release  | true  | passes  | A pointer pressed again after its release was lost starts another gesture.                                  | holds |       |
| interval-31 | change | both-open     | true  | passes  | The change that closes the gesture of one thumb leaves the gesture of the other thumb open.                 | holds |       |
| interval-32 | change | peer-refresh  | true  | passes  | A refresh commits the value of a thumb at rest while the gesture of the other thumb is open.                | holds |       |
| interval-34 | change | held-load     | true  | passes  | A page that finishes its load while a pointer is down commits the thumb at rest and ends no gesture.        | holds |       |
| interval-35 | change | idle-load     | true  | passes  | A page that finishes its load with no pointer down ends an open gesture.                                    | holds |       |
| interval-36 | change | comeback      | true  | passes  | A page back from the back-forward cache holds no pointer, so an open gesture ends.                          | holds |       |
| interval-37 | change | early-press   | true  | passes  | A drag that starts before construction holds its pointer, so the load of the page ends no gesture.          | holds |       |
| interval-38 | change | early-value   | true  | passes  | A press that moved the value before construction reports its change, whose first value is unknown.          | holds |       |

## Scale rounding

| id          | scale         | snapped | why                                                                                              | state | today |
| ----------- | ------------- | ------- | ------------------------------------------------------------------------------------------------ | ----- | ----- |
| interval-16 | large         | exact   | Rounding by operand decimals preserves thirteen-digit integer values on the step grid.           | holds |       |
| interval-17 | cross-zero    | exact   | Rounding by operand decimals avoids decimal drift near zero across zero.                         | holds |       |
| interval-18 | large-decimal | exact   | Rounding by operand decimals keeps fractional steps on the grid on thirteen-digit scales.        | holds |       |
| interval-19 | sub-unit      | exact   | Rounding by operand decimals keeps steps finer than fifteen decimal places on the step grid.     | holds |       |
| interval-20 | over-hundred  | plain   | An operand past a hundred decimal places keeps the plain sum, which no fixed notation can round. | holds |       |
| interval-29 | off-grid      | last    | A maximum off the step grid gives way to the last grid point, so the pair keeps its gap.         | holds |       |
| interval-30 | zero          | plus    | A value that rounds to zero from under it is 0, never negative zero.                             | holds |       |
| interval-33 | no-min        | exact   | Without a min attribute, the engine and its native inputs hold the same multiples of the step.   | holds |       |

## Proving tests

| row         | test                                                                                                                             |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| interval-10 | reaches low when pressing the start side of the track by $device in $dir                                                         |
| interval-11 | reaches high when pressing the end side of the track by $device in $dir                                                          |
| interval-12 | reaches low on the start half and high on the end half of two thumbs at one value by $device in $dir                             |
| interval-13 | reaches nothing when pressing a disabled input side by $device in $dir                                                           |
| interval-14 | preserves the prior committed value across refresh inside an input listener so change passes only when the snapped value differs |
| interval-15 | preserves the prior committed value across refresh inside an input listener so change passes only when the snapped value differs |
| interval-21 | passes the closing change of a gesture that returned to its first value before a refresh inside the input listener moved it      |
| interval-22 | keeps the first value of an open gesture across a refresh in a later task                                                        |
| interval-23 | measures the next change from the values that stand at $name after a gesture that never closed                                   |
| interval-24 | passes the closing change of a gesture whose key repeats after the value moved                                                   |
| interval-25 | ends an open gesture at a form reset so a later refresh commits the values it settles                                            |
| interval-26 | passes the closing change of a drag that $name interrupts after the value moved                                                  |
| interval-27 | passes the closing change of a drag that $name interrupts after the value moved                                                  |
| interval-28 | measures the next change from the values that stand at $name where the drag never closed                                         |
| interval-31 | passes the closing change of each thumb where two pointers hold both and $name closes first                                      |
| interval-32 | commits a value that a refresh settles on one thumb while the gesture of the other is open                                       |
| interval-34 | passes the closing change of a drag during which the page finishes its load, and commits the restored value of the thumb at rest |
| interval-35 | measures the next change from the values that stand where the page $name after a gesture that never closed                       |
| interval-36 | measures the next change from the values that stand where the page $name after a gesture that never closed                       |
| interval-37 | passes the closing change of a real mouse drag that starts before construction and during which the page finishes its load       |
| interval-38 | passes the change of a real press that moved the value before construction, with $name before the release                        |
