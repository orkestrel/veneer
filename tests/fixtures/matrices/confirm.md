# Confirm

Which label `VeneerConfirm` shows after each press, key, and interruption, and which presses it lets the page act on.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                |
| -------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| from     | condition | resting, armed, or destroyed, read from `armed` and `destroyed`                                                                     |
| event    | condition | a press, a run press with a click detail above 1, a repeat, which is an auto-repeated `keydown` of Enter, a key, or an interruption |
| disabled | condition | whether the button is `aria-disabled`                                                                                               |
| verdict  | condition | what the `when` option answers: accepts, declines, or throws                                                                        |
| guard    | condition | nothing, composing, or prevented, read from the Escape event                                                                        |
| duration | condition | positive, zero, infinite, or huge, which exceeds the platform's longest timer                                                       |
| during   | condition | the option or the event whose handler destroys the gate                                                                             |
| to       | outcome   | resting, armed, or destroyed                                                                                                        |
| page     | outcome   | whether the press reaches the page: acts or held                                                                                    |
| native   | outcome   | whether the browser's default for the press's first event is prevented or kept                                                      |
| label    | outcome   | resting or armed, read from the button                                                                                              |
| default  | outcome   | prevented or kept                                                                                                                   |
| reaches  | outcome   | whether the key reaches the listeners after the gate: yes or no                                                                     |
| window   | outcome   | whether a timer disarms the button: elapses or stays                                                                                |
| leaves   | outcome   | the label after the teardown: resting or armed                                                                                      |
| press    | outcome   | whether the press that ran the handler reaches the page: acts or held                                                               |

## Lifecycle transitions

| id         | from          | event                     | disabled | verdict            | to        | why                                                                       | state | today |
| ---------- | ------------- | ------------------------- | -------- | ------------------ | --------- | ------------------------------------------------------------------------- | ----- | ----- |
| confirm-1  | resting       | press \| run              | false    | accepts            | armed     | A press arms a resting button, whatever its place in a click run.         | holds |       |
| confirm-2  | resting       | press \| run              |          | declines \| throws | resting   | A press the when option does not accept arms nothing.                     | holds |       |
| confirm-3  | resting       | press \| run \| repeat    | true     |                    | resting   | A disabled button passes every press untouched.                           | holds |       |
| confirm-4  | resting       | escape \| leave \| elapse |          |                    | resting   | A resting button has nothing to disarm.                                   | holds |       |
| confirm-5  | armed         | press                     | false    |                    | resting   | The second press disarms the button, whatever the when option answers.    | holds |       |
| confirm-6  | armed         | run                       |          |                    | armed     | A press inside a click run confirms nothing.                              | holds |       |
| confirm-7  | armed         | press \| escape \| repeat | true     |                    | armed     | A disabled button passes every event untouched and keeps its armed label. | holds |       |
| confirm-8  | armed         | escape                    | false    |                    | resting   | Escape disarms the button.                                                | holds |       |
| confirm-9  | armed         | leave \| elapse           |          |                    | resting   | Focus leaving and the end of the window disarm the button.                | holds |       |
| confirm-10 | not destroyed | destroy                   |          |                    | destroyed | Teardown ends every live state.                                           | holds |       |
| confirm-11 | destroyed     |                           |          |                    | destroyed | A destroyed gate answers nothing.                                         | holds |       |
| confirm-27 | resting       | repeat                    | false    |                    | resting   | A repeat of a held Enter arms nothing.                                    | holds |       |
| confirm-28 | armed         | repeat                    | false    |                    | armed     | A repeat confirms nothing, so a held Enter never confirms its own arming. | holds |       |

## Presses

| id         | from    | event        | disabled | verdict           | page | native    | why                                                                 | state | today |
| ---------- | ------- | ------------ | -------- | ----------------- | ---- | --------- | ------------------------------------------------------------------- | ----- | ----- |
| confirm-12 |         |              | true     |                   | acts | kept      | A disabled button passes every press untouched.                     | holds |       |
| confirm-13 | resting | press \| run | false    | accepts \| throws | held | prevented | The arming press and a press whose when option throws are held.     | holds |       |
| confirm-14 | resting | press \| run | false    | declines          | acts | kept      | A press the when option declines acts at once.                      | holds |       |
| confirm-15 | armed   | press        | false    |                   | acts | kept      | The second press reaches the page after the resting label returns.  | holds |       |
| confirm-16 | armed   | run          | false    |                   | held | prevented | A press inside a click run stays held, so a double click acts once. | holds |       |
| confirm-29 |         | repeat       | false    |                   | held | prevented | A repeat of a held Enter is held, whatever the when option answers. | holds |       |

## Escape

| id         | from    | disabled | guard                | label   | default   | reaches | why                                                    | state | today |
| ---------- | ------- | -------- | -------------------- | ------- | --------- | ------- | ------------------------------------------------------ | ----- | ----- |
| confirm-17 | armed   | false    | nothing              | resting | prevented | no      | Escape disarms the button and stops there.             | holds |       |
| confirm-18 | armed   | false    | composing            | armed   | kept      | yes     | Escape belongs to the composition.                     | holds |       |
| confirm-19 | armed   | true     | nothing \| composing | armed   | kept      | yes     | A disabled button passes the key untouched.            | holds |       |
| confirm-20 | armed   |          | prevented            | armed   | prevented | yes     | A key another listener prevented disarms nothing.      | holds |       |
| confirm-21 | resting |          | nothing \| composing | resting | kept      | yes     | A resting button leaves Escape to the page.            | holds |       |
| confirm-22 | resting |          | prevented            | resting | prevented | yes     | A key another listener prevented passes as it arrived. | holds |       |

## Window

| id         | duration                 | window  | why                                                                    | state | today |
| ---------- | ------------------------ | ------- | ---------------------------------------------------------------------- | ----- | ----- |
| confirm-23 | positive                 | elapses | The button disarms when its duration ends.                             | holds |       |
| confirm-24 | zero \| infinite \| huge | stays   | A duration with no end in reach keeps the button armed for its person. | holds |       |

## Destroy inside a handler

| id         | during                  | leaves  | press | why                                                                             | state | today |
| ---------- | ----------------------- | ------- | ----- | ------------------------------------------------------------------------------- | ----- | ----- |
| confirm-25 | when \| describe \| arm | resting | held  | A gate destroyed while it arms leaves the resting label and holds the press.    | holds |       |
| confirm-26 | disarm                  | resting | acts  | A gate destroyed by the confirming press has already passed that press through. | holds |       |
