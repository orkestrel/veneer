# Wizard

Which step `VeneerWizard` shows after each press and call, which events it reports, what a refused move marks, and what each marker holds.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                                                                                       |
| -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| from     | condition | first, middle, or last of three steps, or destroyed                                                                                                                                                                        |
| event    | condition | a press on Next, on Back, on the marker of the first step, or on the submit button, as Enter in a field presses it, a call of destroy, or a jump, which calls `show` with the last step                                    |
| fields   | condition | valid, or refused where the step that shows holds a refused field                                                                                                                                                          |
| to       | outcome   | the step that shows: first, middle, last, or destroyed                                                                                                                                                                     |
| emits    | outcome   | the events in order: show and change of the wizard, and the native submit of the form, or nothing                                                                                                                          |
| way      | condition | clear, or open where the middle step holds a refused field that a jump from the first step to the last one passes                                                                                                          |
| handler  | condition | what a `show` handler does: prevents, shows the last step, or destroys                                                                                                                                                     |
| shows    | outcome   | the step that shows after the handler of a call that asks for the middle step: first, last, or destroyed                                                                                                                   |
| reports  | outcome   | the events in order: show, one for each proposal, and change                                                                                                                                                               |
| field    | condition | bound where a live `VeneerForm` holds a document that declares the refused field, or native                                                                                                                                |
| marks    | outcome   | the field where it carries `is-invalid`, or the step where it carries `was-validated`                                                                                                                                      |
| kind     | condition | what the refused step holds: a text field, a set of radios, or a combobox, whose text field and select the check both refuse                                                                                               |
| count    | outcome   | the number of refused fields the status line says                                                                                                                                                                          |
| place    | condition | whether a marker stands before the current step, at it, or after it                                                                                                                                                        |
| button   | outcome   | open, or held where the button of the marker is disabled                                                                                                                                                                   |
| press    | condition | from the middle step, whose field holds, a submit button in the form as inner, one outside it that names it as outer, or the button of the first marker, without a `type`                                                  |
| verdict  | condition | allowed, or prevented by a `show` handler                                                                                                                                                                                  |
| answers  | outcome   | the events in order after a press from the middle step: show and change of the wizard, and the native submit                                                                                                               |
| holds    | outcome   | the word Completed in the button, `aria-current="step"` on the marker as current, or nothing                                                                                                                               |
| caller   | condition | which check asks `refuse`: next for a move forward, jump for a call of `show` to the last step, or submit for the sweep before the last submit                                                                             |
| page     | condition | what `refuse` returns for the checked step: clear, foreign for an element outside the step, part for an element inside the step, or throws                                                                                 |
| lands    | outcome   | the step that shows after the caller asks `refuse`: first, middle, or last                                                                                                                                                 |
| submits  | outcome   | whether the native `submit` event fires: yes or no                                                                                                                                                                         |
| throws   | outcome   | whether the error reaches the caller: yes or no                                                                                                                                                                            |
| returned | condition | what `refuse` returns on a move forward: control for a valid form control, calendar for a calendar host, both for a native invalid control returned by `refuse`, or earlier for a calendar before a native invalid control |
| tally    | outcome   | the number of refused elements the status line says: one or two                                                                                                                                                            |
| paints   | outcome   | the refusal classes written: the field for `is-invalid`, the step for `was-validated`, both, or nothing                                                                                                                    |
| focus    | outcome   | where the focus lands after the refusal: the element itself, or its day for the first Tab stop inside a calendar host                                                                                                      |

## Moves

| id        | from           | event          | fields  | to        | emits       | why                                                            | state | today |
| --------- | -------------- | -------------- | ------- | --------- | ----------- | -------------------------------------------------------------- | ----- | ----- |
| wizard-1  | first          | next \| submit | valid   | middle    | show change | A step whose fields hold gives way to the next one.            | holds |       |
| wizard-2  | middle         | next \| submit | valid   | last      | show change | A submit before the last step moves forward and sends nothing. | holds |       |
| wizard-3  | last           | submit         | valid   | last      | submit      | The last step submits the whole form.                          | holds |       |
| wizard-4  | first          | next \| submit | refused | first     | nothing     | A refused field holds its step, and no move is proposed.       | holds |       |
| wizard-5  | middle         | next \| submit | refused | middle    | nothing     | A refused field holds its step, and no move is proposed.       | holds |       |
| wizard-6  | last           | submit         | refused | last      | nothing     | A refused field holds the submit.                              | holds |       |
| wizard-7  | last           | next           |         | last      | nothing     | No step follows the last one.                                  | holds |       |
| wizard-8  | first          | back \| marker |         | first     | nothing     | No step stands before the first one, and its marker is held.   | holds |       |
| wizard-9  | middle         | back           |         | first     | show change | A move back checks nothing.                                    | holds |       |
| wizard-10 | last           | back           |         | middle    | show change | A move back checks nothing.                                    | holds |       |
| wizard-11 | middle \| last | marker         |         | first     | show change | A finished marker moves back to its step and checks nothing.   | holds |       |
| wizard-12 |                | destroy        |         | destroyed | nothing     | Teardown shows every step and reports nothing.                 | holds |       |
| wizard-13 | destroyed      | not submit     |         | destroyed | nothing     | A destroyed wizard moves nowhere.                              | holds |       |
| wizard-14 | destroyed      | submit         | valid   | destroyed | submit      | Without the wizard the browser submits the form as one page.   | holds |       |
| wizard-15 | destroyed      | submit         | refused | destroyed | nothing     | Without the wizard the browser's own check holds the submit.   | holds |       |

## Jumps

| id        | from  | event | fields  | way   | to     | emits       | why                                                             | state | today |
| --------- | ----- | ----- | ------- | ----- | ------ | ----------- | --------------------------------------------------------------- | ----- | ----- |
| wizard-16 | first | jump  | valid   | clear | last   | show change | A call of `show` passes the steps whose fields hold.            | holds |       |
| wizard-17 | first | jump  | valid   | open  | middle | show change | A jump stops at the first step on its way that holds a refusal. | holds |       |
| wizard-18 | first | jump  | refused |       | first  | nothing     | A jump forward checks the step it leaves first.                 | holds |       |

## Handlers of show

| id        | handler  | shows     | reports          | why                                                      | state | today |
| --------- | -------- | --------- | ---------------- | -------------------------------------------------------- | ----- | ----- |
| wizard-19 | prevents | first     | show             | A prevented move keeps the step.                         | holds |       |
| wizard-20 | shows    | last      | show show change | The handler's own move stands, and reports itself alone. | holds |       |
| wizard-21 | destroys | destroyed | show             | A wizard destroyed by a handler moves nowhere.           | holds |       |

## Refusals

| id        | field  | marks     | why                                                                    | state | today |
| --------- | ------ | --------- | ---------------------------------------------------------------------- | ----- | ----- |
| wizard-22 | bound  | the field | The form document marks its own field and shows its own feedback.      | holds |       |
| wizard-23 | native | the step  | Bootstrap marks each field of a step that carries its validated class. | holds |       |

## Counts

| id        | kind     | count | why                                                            | state | today |
| --------- | -------- | ----- | -------------------------------------------------------------- | ----- | ----- |
| wizard-27 | text     | one   | One control is one field.                                      | holds |       |
| wizard-28 | radios   | one   | A set of radios is one choice.                                 | holds |       |
| wizard-29 | combobox | one   | The reader sees one field, though the form holds two controls. | holds |       |

## Markers

| id        | place  | button | holds     | why                                                           | state | today |
| --------- | ------ | ------ | --------- | ------------------------------------------------------------- | ----- | ----- |
| wizard-24 | before | open   | Completed | A finished marker says so and moves back to its step.         | holds |       |
| wizard-25 | at     | held   | current   | The marker of the current step moves nowhere.                 | holds |       |
| wizard-26 | after  | held   | nothing   | No marker moves forward past a step that no check has passed. | holds |       |

## Presses

| id        | press          | verdict   | answers     | why                                                                   | state | today |
| --------- | -------------- | --------- | ----------- | --------------------------------------------------------------------- | ----- | ----- |
| wizard-30 | inner \| outer | allowed   | show change | A submit button moves from inside the form and from outside it.       | holds |       |
| wizard-31 | marker         | allowed   | show change | A marker moves alone, and a marker without a type submits nothing.    | holds |       |
| wizard-32 |                | prevented | show        | A press whose move a handler prevents keeps the step and stops there. | holds |       |

## Page refusals

| id        | caller | page             | lands  | submits | throws | why                                                                            | state | today |
| --------- | ------ | ---------------- | ------ | ------- | ------ | ------------------------------------------------------------------------------ | ----- | ----- |
| wizard-33 | next   | clear \| foreign | middle | no      | no     | An empty refusal or an element outside the step lets a move forward pass.      | holds |       |
| wizard-34 | next   | part             | first  | no      | no     | A returned element inside the step holds a move forward on that step.          | holds |       |
| wizard-35 | next   | throws           | first  | no      | yes    | A handler that throws on a move forward reaches the caller and keeps the step. | holds |       |
| wizard-36 | jump   | clear \| foreign | last   | no      | no     | An empty refusal or an element outside a step lets a jump pass it.             | holds |       |
| wizard-37 | jump   | part             | middle | no      | no     | A jump stops at the first step on its way that `refuse` holds back.            | holds |       |
| wizard-38 | jump   | throws           | first  | no      | yes    | A handler that throws during a jump reaches the caller and keeps the step.     | holds |       |
| wizard-39 | submit | clear \| foreign | last   | yes     | no     | An empty refusal or an element outside a step lets the last step submit.       | holds |       |
| wizard-40 | submit | part             | first  | no      | no     | The sweep before submit moves to the first step that `refuse` holds back.      | holds |       |
| wizard-41 | submit | throws           | last   | no      | yes    | A handler that throws during the sweep reaches the caller and keeps the step.  | holds |       |

## Returned elements

| id        | returned | tally | paints    | focus       | why                                                                                | state | today |
| --------- | -------- | ----- | --------- | ----------- | ---------------------------------------------------------------------------------- | ----- | ----- |
| wizard-42 | control  | one   | the field | the element | A form control that `refuse` returns takes `is-invalid` and the focus.             | holds |       |
| wizard-43 | calendar | one   | nothing   | its day     | A non-control takes no class, and the focus lands on its first Tab stop.           | holds |       |
| wizard-44 | both     | one   | both      | the element | An element that both refuse counts one time.                                       | holds |       |
| wizard-45 | earlier  | two   | the step  | its day     | The combined refusals keep document order, so the earlier element takes the focus. | holds |       |
