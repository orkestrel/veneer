# Form

When `VeneerForm` marks a control and shows its feedback, when it holds and reveals a summary, what a reserved line holds, which dirtiness it announces, when it holds a departure, how it resolves document ownership and markup refusals, and which pairs the contract refuses.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                                                     |
| -------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| last     | condition | nothing, type, blur, submit, or reset, the last thing the person did with the field                                                                                                      |
| fault    | condition | nothing, rule from the schema, native from the control, or external from `document.invalidate`                                                                                           |
| disabled | condition | whether the document disables the field                                                                                                                                                  |
| reserve  | condition | the `reserve` option                                                                                                                                                                     |
| shown    | condition | whether the field's message shows                                                                                                                                                        |
| from     | condition | clean, dirty, sent for a dirty form with a receipt in flight, destroyed, or dirty when its document ended through `destroy()` or settled through `submit()`                              |
| event    | condition | a person's act, a document call, or teardown                                                                                                                                             |
| guard    | condition | the `guard` option                                                                                                                                                                       |
| act      | condition | the summary lifecycle step: blur, submit, server-refuse, server-accept, server-abort, edit-after-settle, duplicate, defer-blur, defer-submit, clear, reset, blur-after-clear, or destroy |
| list     | condition | whether the summary list carries visible error links: empty or items                                                                                                                     |
| authored | condition | how the summary element was authored: hidden, shown, or level (inside a `level` pane)                                                                                                    |
| listener | condition | which render event the caller observes: binding (`binding.emitter`) or adapter (`render.vn.form`)                                                                                        |
| source   | condition | what `options.document` supplies: absent, document, resolver-document, or resolver-absent                                                                                                |
| markup   | condition | whether `readForm` admits the form's markup: valid or invalid                                                                                                                            |
| options  | condition | whether `VeneerFormOptions` (such as `rules` or `binding` leaves) pass validation: valid or invalid                                                                                      |
| path     | condition | how the adapter is constructed: factory (`createVeneerForm`) or plugin (`createVeneerFormPlugin`)                                                                                        |
| control  | outcome   | whether the control carries `is-invalid`: marked or plain                                                                                                                                |
| message  | outcome   | whether the feedback destination is drawn: shown or hidden                                                                                                                               |
| alert    | outcome   | whether the summary reads as an alert, with its heading and links: shown or hidden                                                                                                       |
| slot     | outcome   | whether the feedback destination takes space: held or free                                                                                                                               |
| line     | outcome   | whether the destination has a minimum height of one line: one or unset                                                                                                                   |
| to       | outcome   | clean, dirty, sent, or destroyed                                                                                                                                                         |
| note     | outcome   | the notification that follows: dirty for `dirty.vn.form`, clean for `clean.vn.form`, or nothing                                                                                          |
| mark     | outcome   | whether the changed control carries `data-vn-changed`: present or absent                                                                                                                 |
| leave    | outcome   | whether `beforeunload` is prevented: held or free                                                                                                                                        |
| summary  | outcome   | the summary element's `hidden` state: hidden, shown, or authored                                                                                                                         |
| reads    | outcome   | whether the listener sees `summary.hidden` before or after `VeneerForm` projects it: before or after                                                                                     |
| owner    | outcome   | who owns and destroys the document: adapter, caller, or unbound                                                                                                                          |
| outcome  | outcome   | construction result: bound, throw (`FORM_MARKUP` or `FORM_OPTIONS`), or report-once (one `FORM_MARKUP` or `FORM_OPTIONS` report per host)                                                |
| ruling   | outcome   | refused for impossible or contract-violating pairs                                                                                                                                       |

## Feedback

| id      | last                     | fault       | disabled | control | message | alert  | why                                                                                    | state | today |
| ------- | ------------------------ | ----------- | -------- | ------- | ------- | ------ | -------------------------------------------------------------------------------------- | ----- | ----- |
| form-1  | submit                   | not nothing | false    | marked  | shown   | shown  | A fault shows on the field and in the summary after a refused submit.                  | holds |       |
| form-2  | nothing \| type \| reset |             |          | plain   | hidden  | hidden | A field nobody left yet, or one a reset returned, shows no fault.                      | holds |       |
| form-3  |                          | nothing     |          | plain   | hidden  | hidden | A field without a fault shows nothing.                                                 | holds |       |
| form-4  |                          |             | true     | plain   | hidden  | hidden | A disabled field shows no fault, because the form asks nothing of it.                  | holds |       |
| form-22 | blur                     | not nothing | false    | marked  | shown   | hidden | A fault shows on the field after a blur, while the summary waits for a refused submit. | holds |       |

## Summary

| id      | act                    | list           | authored                 | summary  | why                                                                                      | state | today |
| ------- | ---------------------- | -------------- | ------------------------ | -------- | ---------------------------------------------------------------------------------------- | ----- | ----- |
| form-23 | blur \| defer-blur     | empty \| items | hidden \| shown \| level | hidden   | Blur faults mark their fields while the summary stays hidden until a submit is refused.  | holds |       |
| form-24 | submit \| defer-submit | items          | hidden \| shown \| level | shown    | A refused submit reveals the summary and applies its alert styling.                      | holds |       |
| form-25 | submit \| defer-submit | empty          | hidden \| shown \| level | hidden   | A submit with no listed errors leaves the summary hidden.                                | holds |       |
| form-26 | server-refuse          | items          | hidden \| shown \| level | shown    | A server refusal that settles after the submit task reveals the summary.                 | holds |       |
| form-27 | server-accept          | empty          | hidden \| shown \| level | hidden   | An accepted submission clears refusal state and keeps the summary hidden.                | holds |       |
| form-28 | server-abort           | empty \| items | hidden \| shown \| level | hidden   | An aborted submission without server errors keeps the summary hidden.                    | holds |       |
| form-45 | edit-after-settle      | empty \| items | hidden \| shown \| level | hidden   | An edit after a submission settled inside its hook does not reopen the summary.          | holds |       |
| form-29 | duplicate              | empty \| items | hidden \| shown \| level | hidden   | A second submit meeting an in-flight submission does not open the summary.               | holds |       |
| form-30 | clear \| reset         | empty          | hidden \| shown \| level | hidden   | Clearing or resetting empties the list, hides the summary, and clears refusal state.     | holds |       |
| form-31 | blur-after-clear       | empty \| items | hidden \| shown \| level | hidden   | A blur fault after the summary emptied does not reopen it before another refused submit. | holds |       |
| form-32 | destroy                | empty \| items | hidden \| shown \| level | authored | Teardown restores the summary element to the hidden state it was authored with.          | holds |       |

## Render order

| id      | listener | act                             | reads  | why                                                                                                      | state | today |
| ------- | -------- | ------------------------------- | ------ | -------------------------------------------------------------------------------------------------------- | ----- | ----- |
| form-33 | binding  | blur \| submit \| server-refuse | before | The binding's own render event fires before `VeneerForm` projects `summary.hidden`.                      | holds |       |
| form-34 | adapter  | blur \| submit \| server-refuse | after  | `VeneerForm` emits `render.vn.form` after updating `summary.hidden`, including after a post-blur submit. | holds |       |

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

## Impossible pairs

| id      | act            | list  | listener | ruling  | why                                                                                           | state | today |
| ------- | -------------- | ----- | -------- | ------- | --------------------------------------------------------------------------------------------- | ----- | ----- |
| form-35 | server-refuse  | empty |          | refused | A server refusal with no listed errors cannot open an empty summary.                          | holds |       |
| form-36 | server-accept  | items |          | refused | An accepted submission leaves no listed summary errors behind.                                | holds |       |
| form-37 | clear \| reset | items |          | refused | Clearing or resetting the form leaves no listed summary errors behind.                        | holds |       |
| form-38 | submit         | items | binding  | refused | Reading `summary.hidden` on the binding's render event sees the state before projection runs. | holds |       |

## Document source

| id      | source                        | markup  | options | path    | owner   | outcome     | why                                                                                                                            | state | today |
| ------- | ----------------------------- | ------- | ------- | ------- | ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ | ----- | ----- |
| form-39 | document \| resolver-document |         | valid   |         | caller  | bound       | A supplied document is borrowed whether or not the markup can be read, and teardown retains it.                                | holds |       |
| form-40 | absent \| resolver-absent     | valid   | valid   |         | adapter | bound       | Without a supplied document, valid markup is read into an adapter-owned document that teardown destroys after the binding.     | holds |       |
| form-41 | absent \| resolver-absent     | invalid | valid   | factory | unbound | throw       | A factory call refuses unreadable markup with `FORM_MARKUP` and leaves the form unbound.                                       | holds |       |
| form-42 | absent \| resolver-absent     | invalid | valid   | plugin  | unbound | report-once | A plugin reports unreadable markup once per host with `FORM_MARKUP` and leaves the form unbound with its native checks intact. | holds |       |
| form-43 |                               |         | invalid | factory | unbound | throw       | A factory call refuses invalid options with `FORM_OPTIONS` and leaves the form unbound.                                        | holds |       |
| form-44 |                               |         | invalid | plugin  | unbound | report-once | A plugin reports invalid options once per host with `FORM_OPTIONS` and leaves the form unbound with its native checks intact.  | holds |       |
