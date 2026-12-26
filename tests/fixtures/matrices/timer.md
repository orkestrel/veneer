# Timer

Which phase `VeneerTimer` takes after each call and at zero, which event it reports, and what a mark and a hidden page change.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                |
| ------- | --------- | --------------------------------------------------------------------------------------------------- |
| from    | condition | resting, running, paused, ended, or destroyed, read from `phase` and `destroyed`                    |
| event   | condition | a call of start, pause, resume, lap, clear, or destroy, or an elapse, which outlasts a short length |
| counts  | condition | up without a length, down from a `duration`, or until a `deadline`                                  |
| to      | outcome   | resting, running, paused, ended, or destroyed                                                       |
| emits   | outcome   | the one event the timer reports, or nothing                                                         |
| crossed | condition | the count of marks between the time left at the tick before and at this tick                        |
| left    | condition | whether time is left at this tick                                                                   |
| says    | outcome   | nothing, the mark, the last mark, or the end                                                        |
| page    | condition | visible or hidden, read from the `visibilityState` of the host's document                           |
| runs    | condition | up or down, the direction of a running timer                                                        |
| text    | outcome   | whether the running text changes each second: moves or stands                                       |
| zero    | outcome   | whether the timer reaches its end while the page stays as it is: ends or never                      |

## Lifecycle transitions

| id       | from          | event                                     | counts    | to        | why                                                            | state | today |
| -------- | ------------- | ----------------------------------------- | --------- | --------- | -------------------------------------------------------------- | ----- | ----- |
| timer-1  | resting       | start                                     |           | running   | A start runs a resting timer from the top.                     | holds |       |
| timer-2  | resting       | pause \| resume \| lap \| clear \| elapse |           | resting   | A resting timer has nothing to hold, run on, record, or clear. | holds |       |
| timer-3  | running       | pause                                     | not until | paused    | A pause holds the reading.                                     | holds |       |
| timer-4  | running       | clear                                     | not until | resting   | A clear returns a running timer to the top.                    | holds |       |
| timer-5  | running       | pause \| clear                            | until     | running   | No call holds or clears a deadline.                            | holds |       |
| timer-6  | running       | start \| resume \| lap                    |           | running   | A running timer keeps its time.                                | holds |       |
| timer-7  | running       | elapse                                    | up        | running   | A stopwatch has no end.                                        | holds |       |
| timer-8  | running       | elapse                                    | not up    | ended     | A length or a deadline ends at zero.                           | holds |       |
| timer-9  | paused        | start \| resume                           |           | running   | A start runs from the top, and a resume runs on.               | holds |       |
| timer-10 | paused        | clear                                     |           | resting   | A clear returns a paused timer to the top.                     | holds |       |
| timer-11 | paused        | pause \| lap \| elapse                    |           | paused    | A paused timer holds its reading.                              | holds |       |
| timer-12 | ended         | start                                     | not until | running   | A start runs an ended timer again.                             | holds |       |
| timer-13 | ended         | clear                                     | not until | resting   | A clear returns an ended timer to the top.                     | holds |       |
| timer-14 | ended         | start \| clear                            | until     | ended     | A deadline that has passed stays passed.                       | holds |       |
| timer-15 | ended         | pause \| resume \| lap \| elapse          |           | ended     | An ended timer has nothing to hold, run on, or record.         | holds |       |
| timer-16 | not destroyed | destroy                                   |           | destroyed | Teardown ends every live phase.                                | holds |       |
| timer-17 | destroyed     |                                           |           | destroyed | A destroyed timer answers nothing.                             | holds |       |

## Events

| id       | from                       | event          | counts    | emits   | why                                                    | state | today |
| -------- | -------------------------- | -------------- | --------- | ------- | ------------------------------------------------------ | ----- | ----- |
| timer-18 | resting \| paused \| ended | start          | not until | start   | Each start from the top reports itself.                | holds |       |
| timer-19 | running                    | start          |           | nothing | A running timer changes nothing at a start.            | holds |       |
| timer-20 | ended                      | start \| clear | until     | nothing | A deadline that has passed answers no call.            | holds |       |
| timer-21 | running                    | pause          | not until | pause   | A pause reports itself.                                | holds |       |
| timer-22 | running                    | pause \| clear | until     | nothing | A running deadline answers no call.                    | holds |       |
| timer-23 | not running                | pause          |           | nothing | A timer that does not run has nothing to hold.         | holds |       |
| timer-24 | paused                     | resume         |           | resume  | A resume reports itself.                               | holds |       |
| timer-25 | not paused                 | resume         |           | nothing | A timer that is not paused has nothing to run on from. | holds |       |
| timer-26 | running                    | lap            | up        | lap     | A running stopwatch records a lap.                     | holds |       |
| timer-27 | running                    | lap            | not up    | nothing | A timer that counts down records no lap.               | holds |       |
| timer-28 | not running                | lap            |           | nothing | A timer that does not run records no lap.              | holds |       |
| timer-29 | running \| paused \| ended | clear          | not until | clear   | A clear reports itself.                                | holds |       |
| timer-30 | resting \| destroyed       | clear          |           | nothing | A resting timer is clear.                              | holds |       |
| timer-31 | running                    | elapse         | not up    | end     | Zero reports the end one time.                         | holds |       |
| timer-32 | running                    | elapse         | up        | nothing | A stopwatch has no end to report.                      | holds |       |
| timer-33 | not running                | elapse         |           | nothing | A timer that does not run reaches no zero.             | holds |       |
| timer-34 |                            | destroy        |           | nothing | Teardown reports nothing.                              | holds |       |
| timer-35 | destroyed                  | start          |           | nothing | A destroyed timer reports nothing.                     | holds |       |

## Marks

| id       | crossed | left  | says          | why                                                                         | state | today |
| -------- | ------- | ----- | ------------- | --------------------------------------------------------------------------- | ----- | ----- |
| timer-36 | 0       | true  | nothing       | A tick that crosses no mark reports none.                                   | holds |       |
| timer-37 | 1       | true  | the mark      | A tick that crosses one mark reports it.                                    | holds |       |
| timer-38 | > 1     | true  | the last mark | A tick that crosses several marks reports the one with the least time left. | holds |       |
| timer-39 |         | false | the end       | Zero reports the end alone, whatever marks the timer slept past.            | holds |       |

## Hidden page

| id       | page    | runs | text   | zero  | why                                                           | state | today |
| -------- | ------- | ---- | ------ | ----- | ------------------------------------------------------------- | ----- | ----- |
| timer-40 | visible | up   | moves  | never | A visible stopwatch writes each second.                       | holds |       |
| timer-41 | visible | down | moves  | ends  | A visible timer writes each second and ends at zero.          | holds |       |
| timer-42 | hidden  | up   | stands | never | A hidden stopwatch writes nothing until the page returns.     | holds |       |
| timer-43 | hidden  | down | stands | ends  | A hidden timer writes no running text and still ends at zero. | holds |       |
