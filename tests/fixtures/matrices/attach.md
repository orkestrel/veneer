# Attach

Which files `VeneerAttach` retains after each batch, removal, and form reset, what it reports, when its removal controls answer, where focus goes after a removal, and how it stays in step with a bound form.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                                                                                                                                                                                                                                   |
| --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| verdict   | condition | accepted, refused, or vetoed by the intake, or empty for a dismissed chooser                                                                                                                                                                                                                                                                           |
| door      | condition | picker or drop for a batch; remove, clear, press on the removal button, or page for a press on a button rendered by the page                                                                                                                                                                                                                           |
| button    | condition | remove for the engine's removal button, or page for a button rendered by the page                                                                                                                                                                                                                                                                      |
| multiple  | condition | kept, absent, folder for a `webkitdirectory` input without it, or lost during the intake                                                                                                                                                                                                                                                               |
| room      | condition | free or passed, the retained total against the `limit` option                                                                                                                                                                                                                                                                                          |
| fault     | condition | nothing, input or fieldset for what disables the input, foreign for a File never retained                                                                                                                                                                                                                                                              |
| block     | condition | what disables the input: its attribute, a fieldset around the host, or one around the input                                                                                                                                                                                                                                                            |
| moment    | condition | adopted for a block in place at construction, or later                                                                                                                                                                                                                                                                                                 |
| phase     | condition | blocked, or released after the block ends                                                                                                                                                                                                                                                                                                              |
| reset     | condition | allowed; prevented by a listener; or bound, prevented by a listener that empties the input in the event                                                                                                                                                                                                                                                |
| step      | condition | what follows the reset in the same task, with again for a second reset, or picked for a pick before it                                                                                                                                                                                                                                                 |
| enabled   | condition | whether the input is enabled at the reset                                                                                                                                                                                                                                                                                                              |
| seat      | condition | where focus is before the removal: removed row, other row, or page                                                                                                                                                                                                                                                                                     |
| next      | condition | whether a row follows the removed one                                                                                                                                                                                                                                                                                                                  |
| twin      | condition | whether that row holds the same File reference                                                                                                                                                                                                                                                                                                         |
| input     | condition | whether the native input can take focus: focusable or hidden                                                                                                                                                                                                                                                                                           |
| browse    | condition | the page's `--browse` button for the host: enabled, disabled, or absent                                                                                                                                                                                                                                                                                |
| act       | condition | drop, paste, pick for a second pick, remove, press on the removal button, clear, empty for a clear of an empty list, nested for a clear whose `input` listener clears again, folder for a pick of several files on a `webkitdirectory` input without `multiple`, refused for a drop the engine refuses, or repick for a second pick the engine refuses |
| form      | condition | plain, or bound for a form that `VeneerForm` binds                                                                                                                                                                                                                                                                                                     |
| retained  | outcome   | appended, replaced, or kept                                                                                                                                                                                                                                                                                                                            |
| error     | outcome   | the reason of `refuse.vn.attach`, or nothing without the event                                                                                                                                                                                                                                                                                         |
| answer    | outcome   | accepted or refused                                                                                                                                                                                                                                                                                                                                    |
| control   | outcome   | enabled, disabled, or kept                                                                                                                                                                                                                                                                                                                             |
| files     | outcome   | empty, kept, reduced by the removed file, appended to, or picked for the pick alone                                                                                                                                                                                                                                                                    |
| lands     | outcome   | next, heir (the input where it can take focus, else the first enabled `--browse` button), or kept                                                                                                                                                                                                                                                      |
| heir      | outcome   | input, browse, or page                                                                                                                                                                                                                                                                                                                                 |
| submitted | outcome   | matched where the native input and, where bound, the form document hold the retained files one task later, or parted                                                                                                                                                                                                                                   |
| signals   | outcome   | one where a listener of `input` on the native field hears one event of the engine, or nothing                                                                                                                                                                                                                                                          |
| reports   | outcome   | one where a listener of `change.vn.attach` hears one event, or nothing                                                                                                                                                                                                                                                                                 |
| proof     | outcome   | the title of the test case that drives the row                                                                                                                                                                                                                                                                                                         |

## Batches

| id        | verdict      | door | multiple | room   | retained | error    | why                                                                     | state | today |
| --------- | ------------ | ---- | -------- | ------ | -------- | -------- | ----------------------------------------------------------------------- | ----- | ----- |
| attach-1  | accepted     |      | kept     | free   | appended | nothing  | An accepted batch joins the retained files.                             | holds |       |
| attach-2  | accepted     |      | kept     | passed | kept     | limit    | A batch that passes the retained limit is refused whole.                | holds |       |
| attach-3  | accepted     |      | absent   |        | replaced | nothing  | An input without multiple holds the newest file.                        | holds |       |
| attach-4  | accepted     |      | lost     |        | kept     | multiple | Two files for an input that lost multiple are refused before the limit. | holds |       |
| attach-21 | accepted     |      | folder   | free   | replaced | nothing  | A folder field without multiple holds every file of the newest folder.  | holds |       |
| attach-22 | accepted     |      | folder   | passed | kept     | limit    | A folder that passes the retained limit is refused whole.               | holds |       |
| attach-5  | not accepted |      |          |        | kept     | nothing  | A batch the intake never delivers leaves the submitted files alone.     | holds |       |

## Requests

| id        | door                     | fault                          | answer   | why                                                               | state | today |
| --------- | ------------------------ | ------------------------------ | -------- | ----------------------------------------------------------------- | ----- | ----- |
| attach-6  | remove \| clear \| press | nothing                        | accepted | An enabled input takes every removal request.                     | holds |       |
| attach-7  | remove \| clear \| press | input \| fieldset \| destroyed | refused  | A disabled input and a destroyed selection refuse each removal.   | holds |       |
| attach-8  | remove                   | foreign                        | refused  | A File that was never retained names no entry, whatever its name. | holds |       |
| attach-25 | page                     |                                | refused  | A press on a button rendered by the page removes nothing.         | holds |       |

## Removal controls

| id        | button | block | moment | phase    | control  | why                                                                            | state | today |
| --------- | ------ | ----- | ------ | -------- | -------- | ------------------------------------------------------------------------------ | ----- | ----- |
| attach-9  | remove |       |        | blocked  | disabled | A blocked input refuses the removal, so its removal button reads disabled.     | holds |       |
| attach-10 | remove |       |        | released | enabled  | A released input takes the removal again, so its removal button reads enabled. | holds |       |
| attach-26 | page   |       |        |          | kept     | A button rendered by the page keeps its own disabled state.                    | holds |       |

## Form resets

| id        | reset     | step                                                                                 | enabled | files    | why                                                                     | state | today |
| --------- | --------- | ------------------------------------------------------------------------------------ | ------- | -------- | ----------------------------------------------------------------------- | ----- | ----- |
| attach-11 | allowed   | nothing \| read \| remove \| clear \| press \| picked \| again \| destroy            |         | empty    | An allowed reset empties the list and the input together.               | holds |       |
| attach-12 | allowed   | refused                                                                              |         | empty    | A refused pick after an allowed reset brings no file back.              | holds |       |
| attach-13 | allowed   | pick \| drop                                                                         |         | picked   | A batch after an allowed reset stays, without the files the reset took. | holds |       |
| attach-14 | prevented | nothing \| read \| refused \| again \| destroy                                       |         | kept     | A prevented reset takes no file.                                        | holds |       |
| attach-15 | prevented | pick \| drop \| picked                                                               |         | appended | A batch beside a prevented reset joins the files.                       | holds |       |
| attach-16 | prevented | remove \| press                                                                      |         | reduced  | A removal after a prevented reset takes its own file.                   | holds |       |
| attach-17 | prevented | clear                                                                                |         | empty    | A clear after a prevented reset empties the list itself.                | holds |       |
| attach-23 | bound     | nothing \| read \| remove \| clear \| press \| refused \| picked \| again \| destroy |         | empty    | A binding that empties the input in the reset empties the list.         | holds |       |
| attach-24 | bound     | pick \| drop                                                                         |         | picked   | A batch after a bound reset stays, without the files the reset took.    | holds |       |

## Focus after a removal

| id        | seat          | next  | twin | lands | why                                                                                                               | state | today |
| --------- | ------------- | ----- | ---- | ----- | ----------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| attach-18 | other \| page |       |      | kept  | A removal moves no focus that sits outside the removed row.                                                       | holds |       |
| attach-19 | removed       | true  |      | next  | The next row's removal button takes the focus, for a repeated File reference as for any.                          | holds |       |
| attach-20 | removed       | false |      | heir  | After the last row, the focus returns to the input where it can take focus, else the first enabled browse button. | holds |       |

## Focus heirs

| id        | input     | browse             | heir   | proof                                                                                                             | why                                                                                             | state | today |
| --------- | --------- | ------------------ | ------ | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----- | ----- |
| attach-27 | focusable |                    | input  | returns focus after the last row to a focusable input first, else to the first enabled browse button for the host | A focusable native input takes the focus first.                                                 | holds |       |
| attach-28 | hidden    | enabled            | browse | returns focus after the last row to a focusable input first, else to the first enabled browse button for the host | A hidden input yields to the first enabled `--browse` button whose `commandfor` names the host. | holds |       |
| attach-29 | hidden    | disabled \| absent | page   | returns focus after the last row to a focusable input first, else to the first enabled browse button for the host | Without a focusable input or an enabled `--browse` button, focus falls to the page.             | holds |       |

## Form binding

| id        | act                                               | form           | submitted | signals | reports | why                                                                                                                                      | state | today |
| --------- | ------------------------------------------------- | -------------- | --------- | ------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| attach-30 | drop \| paste \| pick \| remove \| press \| clear | plain \| bound | matched   | one     | one     | Every change of the retained files reports one `input` event on the native field, so a form binding keeps them.                          | holds |       |
| attach-31 | empty \| refused                                  | plain \| bound | matched   | nothing | nothing | A clear of an empty list and a refused drop change no file of the input and dispatch no `input` event.                                   | holds |       |
| attach-32 | repick                                            | plain \| bound | matched   | one     | nothing | A refused pick empties the input, so the engine writes the held files back and dispatches one `input` event, which a form binding reads. | holds |       |
| attach-33 | folder                                            | plain \| bound | matched   | one     | one     | A form document holds every file of a folder of up to 1024 files, its list limit.                                                        | holds |       |
| attach-34 | nested                                            | plain \| bound | matched   | one     | one     | A call that changes nothing in an `input` listener leaves the report of the outer change.                                                | holds |       |
