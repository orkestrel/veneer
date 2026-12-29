# Wizard

Which step `VeneerWizard` shows after each press and call, which events it reports, what a refused move marks, what tone its status line holds on refusal and across shared holds, and what each marker holds.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.
- `tone-proof`, `shared-proof`, and `height-proof` hold the title of the test case that drives each row.

## Axes

| column       | part      | from                                                                                                                                                                                                                       |
| ------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| from         | condition | first, middle, or last of three steps, or destroyed                                                                                                                                                                        |
| event        | condition | a press on Next, on Back, on the marker of the first step, or on the submit button, as Enter in a field presses it, a reset of the form, a call of destroy, or a jump, which calls `show` with the last step               |
| fields       | condition | valid, or refused where the step that shows holds a refused field                                                                                                                                                          |
| to           | outcome   | the step that shows: first, middle, last, or destroyed                                                                                                                                                                     |
| emits        | outcome   | the events in order: show and change of the wizard, and the native submit of the form, or nothing                                                                                                                          |
| way          | condition | clear, or open where the middle step holds a refused field that a jump from the first step to the last one passes                                                                                                          |
| handler      | condition | what a `show` handler does: prevents, shows the last step, or destroys                                                                                                                                                     |
| shows        | outcome   | the step that shows after the handler of a call that asks for the middle step: first, last, or destroyed                                                                                                                   |
| reports      | outcome   | the events in order: show, one for each proposal, and change                                                                                                                                                               |
| field        | condition | bound where a live `VeneerForm` holds a document that declares the refused field, or native                                                                                                                                |
| marks        | outcome   | the field where it carries `is-invalid`, or the step where it carries `was-validated`                                                                                                                                      |
| kind         | condition | what the refused step holds: a text field, barred for a text field beside a required one with `disabled`, a set of radios, or a combobox, whose text field and select the check both refuse                                |
| count        | outcome   | the number of refused fields the status line says                                                                                                                                                                          |
| place        | condition | whether a marker stands before the current step, at it, or after it                                                                                                                                                        |
| button       | outcome   | open, or held where the button of the marker is disabled                                                                                                                                                                   |
| press        | condition | from the middle step, whose field holds, a submit button in the form as inner, one outside it that names it as outer, or the button of the first marker, without a `type`                                                  |
| verdict      | condition | allowed, or prevented by a `show` handler                                                                                                                                                                                  |
| answers      | outcome   | the events in order after a press from the middle step: show and change of the wizard, and the native submit                                                                                                               |
| holds        | outcome   | the word Completed in the button, `aria-current="step"` on the marker as current, or nothing                                                                                                                               |
| caller       | condition | which check asks `refuse`: next for a move forward, jump for a call of `show` to the last step, or submit for the sweep before the last submit                                                                             |
| page         | condition | what `refuse` returns for the checked step: clear, foreign for an element outside the step, part for an element inside the step, or throws                                                                                 |
| lands        | outcome   | the step that shows after the caller asks `refuse`: first, middle, or last                                                                                                                                                 |
| submits      | outcome   | whether the native `submit` event fires: yes or no                                                                                                                                                                         |
| throws       | outcome   | whether the error reaches the caller: yes or no                                                                                                                                                                            |
| returned     | condition | what `refuse` returns on a move forward: control for a valid form control, calendar for a calendar host, both for a native invalid control returned by `refuse`, or earlier for a calendar before a native invalid control |
| tally        | outcome   | the number of refused elements the status line says: one or two                                                                                                                                                            |
| paints       | outcome   | the refusal classes written: the field for `is-invalid`, the step for `was-validated`, both, or nothing                                                                                                                    |
| focus        | outcome   | where the focus lands after the refusal: the element itself, or its day for the first Tab stop inside a calendar host                                                                                                      |
| toned        | condition | whether `data-vn-wizard-status` has a toned `ancestor`, is toned on `self`, or is `absent` of any `data-vn-tone` ancestor-or-self                                                                                          |
| exit         | condition | what ends a refusal hold: `move`, `reset`, or `destroy`                                                                                                                                                                    |
| edited       | condition | whether the page overwrote `data-vn-tone` while the hold stood (`true` or `false`)                                                                                                                                         |
| refused-tone | outcome   | `data-vn-tone` after refusal: `danger` or `untouched`                                                                                                                                                                      |
| after-tone   | outcome   | `data-vn-tone` after move, reset, or destroy: `authored`, `page`, or `untouched`                                                                                                                                           |
| first-hold   | condition | which engine holds the shared toned line first: `wizard` or `confirm`                                                                                                                                                      |
| first-end    | condition | which engine releases the shared toned line first: `wizard` or `confirm`                                                                                                                                                   |
| mid-tone     | outcome   | `data-vn-tone` standing after the first engine ends: `danger`, `warning`, or `page`                                                                                                                                        |
| final-tone   | outcome   | `data-vn-tone` standing after both engines end: `authored` or `page`                                                                                                                                                       |
| tone-proof   | outcome   | the title of the test case proving the `Refusal tone` row                                                                                                                                                                  |
| shared-proof | outcome   | the title of the test case proving the `Shared tone` row                                                                                                                                                                   |
| wrapper      | condition | whether the wizard steps sit directly inside a `level` wrapper (`level`) or a plain wrapper (`plain`)                                                                                                                      |
| shown        | condition | which of three steps of different heights shows: `first`, `middle`, or `last`                                                                                                                                              |
| height       | outcome   | whether the wrapper keeps the tallest step height (`tallest`) or takes the shown step's own height (`own`)                                                                                                                 |
| hidden-step  | outcome   | whether every hidden step stays out of the tab order and the accessibility tree: `yes`                                                                                                                                     |
| height-proof | outcome   | the title of the test case proving the `Height` row                                                                                                                                                                        |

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
| wizard-60 | first          | reset          |         | first     | nothing     | A reset on the first step moves nowhere.                       | holds |       |
| wizard-61 | middle \| last | reset          |         | first     | show change | A reset moves back to the first step and checks nothing.       | holds |       |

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
| wizard-62 | barred   | one   | The browser validates no field with `disabled`.                | holds |       |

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

## Refusal tone

| id        | toned            | exit                     | edited | refused-tone | after-tone | tone-proof                                                                                              | why                                                                                                  | state | today |
| --------- | ---------------- | ------------------------ | ------ | ------------ | ---------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----- | ----- |
| wizard-46 | absent           |                          |        | untouched    | untouched  | holds danger on a refused wizard status tone and restores the authored tone on move, reset, and destroy | Without a toned ancestor or status element, refusal and recovery write no `data-vn-tone`.            | holds |       |
| wizard-47 | ancestor \| self | move \| reset \| destroy | false  | danger       | authored   | holds danger on a refused wizard status tone and restores the authored tone on move, reset, and destroy | Refusal holds `danger` on the nearest toned ancestor-or-self and returns the authored tone on exit.  | holds |       |
| wizard-48 | ancestor \| self | move \| reset \| destroy | true   | danger       | page       | holds danger on a refused wizard status tone and restores the authored tone on move, reset, and destroy | A page write to `data-vn-tone` while refused stays untouched when the wizard moves, resets, or ends. | holds |       |

## Shared tone

| id        | first-hold | first-end | edited | mid-tone | final-tone | shared-proof                                                                                    | why                                                                                                              | state | today |
| --------- | ---------- | --------- | ------ | -------- | ---------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| wizard-49 | wizard     | confirm   | false  | danger   | authored   | shares one toned status line between VeneerWizard and VeneerConfirm in every hold and end order | Confirm ending first returns the tone to the refused wizard's danger, and the wizard restores the authored tone. | holds |       |
| wizard-50 | wizard     | wizard    | false  | warning  | authored   | shares one toned status line between VeneerWizard and VeneerConfirm in every hold and end order | The wizard ending first leaves the armed confirm's warning standing, and confirm restores the authored tone.     | holds |       |
| wizard-51 | confirm    | wizard    | false  | warning  | authored   | shares one toned status line between VeneerWizard and VeneerConfirm in every hold and end order | The wizard ending first returns the tone to the armed confirm's warning, and confirm restores the authored tone. | holds |       |
| wizard-52 | confirm    | confirm   | false  | danger   | authored   | shares one toned status line between VeneerWizard and VeneerConfirm in every hold and end order | Confirm ending first leaves the refused wizard's danger standing, and the wizard restores the authored tone.     | holds |       |
| wizard-53 |            |           | true   | page     | page       | shares one toned status line between VeneerWizard and VeneerConfirm in every hold and end order | A page write while both engines hold supersedes both holds, so neither end overwrites it.                        | holds |       |

## Height

| id        | wrapper | shown  | height  | hidden-step | height-proof                                                                                                          | why                                                                                                                          | state | today |
| --------- | ------- | ------ | ------- | ----------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| wizard-54 | level   | first  | tallest | yes         | holds a level wizard at its tallest step and keeps hidden steps out of the tab order and the tree, as wizard.md rules | A level wrapper keeps the tallest step height while the first step shows, and keeps hidden steps out of tab order and tree.  | holds |       |
| wizard-55 | level   | middle | tallest | yes         | holds a level wizard at its tallest step and keeps hidden steps out of the tab order and the tree, as wizard.md rules | A level wrapper keeps the tallest step height while the middle step shows, and keeps hidden steps out of tab order and tree. | holds |       |
| wizard-56 | level   | last   | tallest | yes         | holds a level wizard at its tallest step and keeps hidden steps out of the tab order and the tree, as wizard.md rules | A level wrapper keeps the tallest step height while the last step shows, and keeps hidden steps out of tab order and tree.   | holds |       |
| wizard-57 | plain   | first  | own     | yes         | holds a level wizard at its tallest step and keeps hidden steps out of the tab order and the tree, as wizard.md rules | A plain wrapper takes the first step's own height while hidden steps stay out of tab order and tree.                         | holds |       |
| wizard-58 | plain   | middle | own     | yes         | holds a level wizard at its tallest step and keeps hidden steps out of the tab order and the tree, as wizard.md rules | A plain wrapper takes the middle step's own height while hidden steps stay out of tab order and tree.                        | holds |       |
| wizard-59 | plain   | last   | own     | yes         | holds a level wizard at its tallest step and keeps hidden steps out of the tab order and the tree, as wizard.md rules | A plain wrapper takes the last step's own height while hidden steps stay out of tab order and tree.                          | holds |       |
