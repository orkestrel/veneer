# Calendar

What `VeneerCalendar` holds as chosen after each press and call, which events it reports, which month it shows, which days it refuses, and what it draws after the page removes the list of its marks.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                                                          |
| ------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| takes   | condition | day, or range where the host holds `data-vn-calendar-ranged`                                                                                  |
| from    | condition | empty without a choice, open after the first day of a range, chosen after a day or both days of a range, or destroyed                         |
| event   | condition | a press on the same day as the choice, an earlier or a later one, one across a refused day, or the refused day; or a call of clear or destroy |
| to      | outcome   | empty, open, chosen, or destroyed, where open is a choice whose next press closes the range                                                   |
| value   | outcome   | nothing, the day pressed, the former day of a choice of one day, or the range from the earlier to the later of the two                        |
| partial | outcome   | yes while a ranged calendar holds its first day and waits for its last, else no                                                               |
| emits   | outcome   | the events the calendar reports, in order, or nothing                                                                                         |
| source  | condition | what attempts a choice: press, key, call, bad text, or prevented select                                                                       |
| refuse  | outcome   | refuse with the refused choice and its first refused day in chronological order, or nothing                                                   |
| handler | condition | what a `select` handler does: prevents, clears, or destroys                                                                                   |
| keeps   | outcome   | the choice after the handler: the former day, or nothing                                                                                      |
| reports | outcome   | the events the calendar reports around the handler, in order                                                                                  |
| moves   | condition | what moves the view: a command of a page's button, a key on a day, a press on a day, or a call of `select`                                    |
| month   | condition | whether the target day stands in the same month as the view, or in another one                                                                |
| view    | outcome   | view where the calendar reports the month it shows, or nothing                                                                                |
| focus   | outcome   | the element that holds the focus after the move: the day it reached, or the button outside the grid that held it before                       |
| day     | condition | the day before the earliest one, the earliest, the latest, the day after the latest, a listed day, or a free day between the limits           |
| answer  | outcome   | takes, or refuses where the day holds `aria-disabled="true"` and a choice of it returns false                                                 |
| list    | condition | where the element that `data-vn-calendar-marks` names is at the draw: kept on the page, or removed from it                                    |
| redraw  | condition | what draws the month again: a choice in the next month, or a call of `refresh`                                                                |
| marks   | outcome   | counted from the list, or nothing                                                                                                             |
| shows   | outcome   | target where the caption and the days are those of the month the redraw asks for, else former                                                 |
| stands  | condition | where a drawn day stands to the choice: chosen as its one day or an end of its range, between the two ends, or unchosen                       |
| says    | outcome   | what the cell of the day says through `aria-selected`: selected, or free; the button inside says nothing of the choice                        |

## Choices

| id          | takes | from            | event                              | to        | value          | why                                                           | state | today |
| ----------- | ----- | --------------- | ---------------------------------- | --------- | -------------- | ------------------------------------------------------------- | ----- | ----- |
| calendar-1  | day   | not destroyed   | same \| earlier \| later \| across | chosen    | the day        | One press chooses one day.                                    | holds |       |
| calendar-2  | range | empty \| chosen | same \| earlier \| later \| across | open      | the day        | The first press starts a range, and the third starts another. | holds |       |
| calendar-3  | range | open            | same                               | chosen    | the day        | A second press on the same day closes a range of one day.     | holds |       |
| calendar-4  | range | open            | earlier \| later                   | chosen    | the range      | The second press closes the range in either order.            | holds |       |
| calendar-5  | range | open            | across                             | open      | the former day | No range runs across a refused day, and the range stays open. | holds |       |
| calendar-6  |       | empty           | refused                            | empty     | nothing        | A refused day starts no choice.                               | holds |       |
| calendar-7  |       | open            | refused                            | open      | the former day | A refused day closes no range.                                | holds |       |
| calendar-8  |       | chosen          | refused                            | chosen    | the former day | A refused day replaces no choice.                             | holds |       |
| calendar-9  |       | not destroyed   | clear                              | empty     | nothing        | A clear drops an open range and a closed one.                 | holds |       |
| calendar-10 |       | empty           | destroy                            | destroyed | nothing        | Teardown makes no choice.                                     | holds |       |
| calendar-11 |       | open \| chosen  | destroy                            | destroyed | the former day | Teardown leaves the last choice to read.                      | holds |       |
| calendar-12 |       | destroyed       |                                    | destroyed | nothing        | A calendar destroyed without a choice takes none.             | holds |       |

## Events

| id          | takes | from           | event            | emits         | why                                                                   | state | today |
| ----------- | ----- | -------------- | ---------------- | ------------- | --------------------------------------------------------------------- | ----- | ----- |
| calendar-13 |       | not destroyed  | earlier \| later | select change | A free day is proposed and then reported.                             | holds |       |
| calendar-14 |       | empty          | same \| across   | select change | The first press has no choice to repeat or to span.                   | holds |       |
| calendar-15 | day   | chosen         | same             | select        | The same day again changes neither the choice nor partial.            | holds |       |
| calendar-39 | range | open \| chosen | same             | select change | Pressing the same day of a range flips partial between open and shut. | holds |       |
| calendar-16 |       | chosen         | across           | select change | A press that starts a choice spans nothing.                           | holds |       |
| calendar-17 |       | open           | across           | refuse        | A range across a refused day is refused and not proposed.             | holds |       |
| calendar-18 |       | not destroyed  | refused          | refuse        | A refused day is refused and not proposed.                            | holds |       |
| calendar-19 |       | open \| chosen | clear            | change        | A clear reports the empty choice.                                     | holds |       |
| calendar-20 |       | empty          | clear            | nothing       | An empty choice is clear.                                             | holds |       |
| calendar-21 |       | not destroyed  | destroy          | nothing       | Teardown reports nothing.                                             | holds |       |
| calendar-22 |       | destroyed      |                  | nothing       | A destroyed calendar reports nothing.                                 | holds |       |

## Handlers of select

| id          | handler  | keeps          | reports       | why                                                       | state | today |
| ----------- | -------- | -------------- | ------------- | --------------------------------------------------------- | ----- | ----- |
| calendar-23 | prevents | the former day | select        | A prevented choice leaves the former one.                 | holds |       |
| calendar-24 | clears   | nothing        | select change | The handler's own clear stands, and reports itself alone. | holds |       |
| calendar-25 | destroys | the former day | select        | A calendar destroyed by a handler takes no choice.        | holds |       |

## Views

| id          | moves           | month   | view    | focus      | why                                                 | state | today |
| ----------- | --------------- | ------- | ------- | ---------- | --------------------------------------------------- | ----- | ----- |
| calendar-26 |                 | same    | nothing |            | A move inside the month changes no view.            | holds |       |
| calendar-27 |                 | another | view    |            | A move to another month reports the month it shows. | holds |       |
| calendar-28 | command \| call |         |         | the button | A command and a call leave the focus on the button. | holds |       |
| calendar-29 | key \| press    |         |         | the day    | The focus follows a key and a press to the day.     | holds |       |

## Refusals

| id          | day                | answer  | why                                       | state | today |
| ----------- | ------------------ | ------- | ----------------------------------------- | ----- | ----- |
| calendar-30 | before \| after    | refuses | A day outside the limits is refused.      | holds |       |
| calendar-31 | earliest \| latest | takes   | Each limit is a day the calendar takes.   | holds |       |
| calendar-32 | listed             | refuses | A day the page names is refused.          | holds |       |
| calendar-33 | free               | takes   | Any other day between the limits is free. | holds |       |

## States

| id          | stands            | says     | why                                                                 | state | today |
| ----------- | ----------------- | -------- | ------------------------------------------------------------------- | ----- | ----- |
| calendar-34 | chosen \| between | selected | The cell of a chosen day and of each day of a range says the state. | holds |       |
| calendar-35 | unchosen          | free     | The cell of every other day says so.                                | holds |       |

## Marks

| id          | list    | redraw          | marks   | shows  | why                                                                  | state | today |
| ----------- | ------- | --------------- | ------- | ------ | -------------------------------------------------------------------- | ----- | ----- |
| calendar-36 | kept    |                 | counted |        | A list on the page marks its days at each redraw.                    | holds |       |
| calendar-37 | removed |                 | nothing |        | A list that left the page marks no day.                              | holds |       |
| calendar-38 |         | next \| refresh |         | target | A redraw ends on the month it asks for, with the list or without it. | holds |       |

## Partial

| id          | takes | from            | partial | why                                                        | state | today |
| ----------- | ----- | --------------- | ------- | ---------------------------------------------------------- | ----- | ----- |
| calendar-40 | day   | not destroyed   | no      | A calendar of one day never holds an open range.           | holds |       |
| calendar-41 | range | empty \| chosen | no      | No choice and a closed range are not partial.              | holds |       |
| calendar-42 | range | open            | yes     | A range holding its first day and awaiting its last is so. | holds |       |

## Refusal event

| id          | source               | event   | refuse  | why                                                                                 | state | today |
| ----------- | -------------------- | ------- | ------- | ----------------------------------------------------------------------------------- | ----- | ----- |
| calendar-43 | press \| key \| call | refused | refuse  | A press, a key, and a call on a refused day each report refuse once with that day.  | holds |       |
| calendar-44 | press \| key \| call | across  | refuse  | A range across refused days reports refuse once with the first refused day in time. | holds |       |
| calendar-45 | bad text             | refused | nothing | Text that is no calendar day returns false and reports nothing.                     | holds |       |
| calendar-46 | prevented select     | earlier | nothing | A prevented select event is no refusal and reports nothing more.                    | holds |       |
