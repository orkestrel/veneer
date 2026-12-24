# Form

When `VeneerForm` marks a control and shows its feedback, what a reserved line holds, which dirtiness it announces, and when it holds a departure.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                        |
| -------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| last     | condition | nothing, type, blur, submit, or reset, the last thing the person did with the field                                                                         |
| fault    | condition | nothing, rule from the schema, native from the control, or external from `document.invalidate`                                                              |
| disabled | condition | whether the document disables the field                                                                                                                     |
| reserve  | condition | the `reserve` option                                                                                                                                        |
| shown    | condition | whether the field's message shows                                                                                                                           |
| from     | condition | clean, dirty, sent for a dirty form with a receipt in flight, destroyed, or dirty when its document ended through `destroy()` or settled through `submit()` |
| event    | condition | a person's act, a document call, or teardown                                                                                                                |
| guard    | condition | the `guard` option                                                                                                                                          |
| control  | outcome   | whether the control carries `is-invalid`: marked or plain                                                                                                   |
| message  | outcome   | whether the feedback destination is drawn: shown or hidden                                                                                                  |
| alert    | outcome   | whether the summary reads as an alert, with its heading and links: shown or hidden                                                                          |
| slot     | outcome   | whether the feedback destination takes space: held or free                                                                                                  |
| line     | outcome   | whether the destination has a minimum height of one line: one or unset                                                                                      |
| to       | outcome   | clean, dirty, sent, or destroyed                                                                                                                            |
| note     | outcome   | the notification that follows: dirty for `dirty.vn.form`, clean for `clean.vn.form`, or nothing                                                             |
| mark     | outcome   | whether the changed control carries `data-vn-changed`: present or absent                                                                                    |
| leave    | outcome   | whether `beforeunload` is prevented: held or free                                                                                                           |

## Feedback

| id     | last                     | fault       | disabled | control | message | alert  | why                                                                   | state | today |
| ------ | ------------------------ | ----------- | -------- | ------- | ------- | ------ | --------------------------------------------------------------------- | ----- | ----- |
| form-1 | blur \| submit           | not nothing | false    | marked  | shown   | shown  | A fault shows everywhere at once after a blur or a submit.            | holds |       |
| form-2 | nothing \| type \| reset |             |          | plain   | hidden  | hidden | A field nobody left yet, or one a reset returned, shows no fault.     | holds |       |
| form-3 |                          | nothing     |          | plain   | hidden  | hidden | A field without a fault shows nothing.                                | holds |       |
| form-4 |                          |             | true     | plain   | hidden  | hidden | A disabled field shows no fault, because the form asks nothing of it. | holds |       |

## Reserved line

| id     | reserve | shown | slot | line  | why                                                                     | state | today |
| ------ | ------- | ----- | ---- | ----- | ----------------------------------------------------------------------- | ----- | ----- |
| form-5 | true    |       | held | one   | A reserved destination holds one line whether or not its message shows. | holds |       |
| form-6 | false   | true  | held | unset | An unreserved destination takes space with its message.                 | holds |       |
| form-7 | false   | false | free | unset | An unreserved destination takes no space at rest.                       | holds |       |

## Dirtiness transitions

| id      | from          | event                                                                      | to        | note    | mark    | why                                                                        | state | today |
| ------- | ------------- | -------------------------------------------------------------------------- | --------- | ------- | ------- | -------------------------------------------------------------------------- | ----- | ----- |
| form-8  | clean         | edit                                                                       | dirty     | dirty   | present | The first edit announces the difference from the saved answers.            | holds |       |
| form-9  | clean         | revert \| submit \| accept \| abort \| clear \| reset \| disable \| enable | clean     | nothing | absent  | Nothing differs from the saved answers, so nothing is announced.           | holds |       |
| form-10 | dirty         | edit \| accept \| abort \| disable \| enable                               | dirty     | nothing | present | A form that stays dirty announces nothing again.                           | holds |       |
| form-11 | dirty         | submit                                                                     | sent      | nothing | present | A submit saves nothing by itself, so the change stays marked.              | holds |       |
| form-12 | sent          | edit \| submit \| disable \| enable                                        | sent      | nothing | present | A receipt in flight stays in flight, and the form refuses a second submit. | holds |       |
| form-13 | sent          | abort                                                                      | dirty     | nothing | present | A receipt that ends without acceptance leaves the change unsaved.          | holds |       |
| form-14 | sent          | accept                                                                     | clean     | clean   | absent  | An accepted receipt saves the answers it captured.                         | holds |       |
| form-15 | dirty \| sent | revert \| clear \| reset                                                   | clean     | clean   | absent  | An answer that equals the saved one again is no longer a change.           | holds |       |
| form-16 | not destroyed | destroy                                                                    | destroyed | nothing | absent  | Teardown restores the authored control and announces nothing.              | holds |       |
| form-17 | destroyed     |                                                                            | destroyed | nothing | absent  | A destroyed adapter presents nothing.                                      | holds |       |

## Departure

| id      | guard | from               | leave | why                                                                                     | state | today |
| ------- | ----- | ------------------ | ----- | --------------------------------------------------------------------------------------- | ----- | ----- |
| form-18 | true  | dirty \| sent      | held  | A guarded departure from unsaved answers waits for the person.                          | holds |       |
| form-19 | true  | clean \| destroyed | free  | With nothing unsaved, or after teardown, the page leaves.                               | holds |       |
| form-20 | false |                    | free  | Without the guard option, no departure waits.                                           | holds |       |
| form-21 | true  | ended \| settled   | free  | A document that ended or settled takes no more answers, so a held departure saves none. | holds |       |
