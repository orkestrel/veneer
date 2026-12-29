# Form

When `VeneerForm` marks a control and shows its feedback, when it holds and reveals a summary, what a reserved line holds, which dirtiness it announces, when it holds a departure, how it resolves document ownership and markup refusals, where focus lands on an outside refusal, when `refuse.vn.form` emits, and which pairs the contract refuses.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                                                                                                                                   |
| -------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| last     | condition | nothing, type, blur, submit, or reset, the last thing the person did with the field                                                                                                                                                                                    |
| fault    | condition | nothing, rule from the schema, native from the control, or external from `document.invalidate`                                                                                                                                                                         |
| disabled | condition | whether the document disables the field                                                                                                                                                                                                                                |
| reserve  | condition | the `reserve` option                                                                                                                                                                                                                                                   |
| shown    | condition | whether the field's message shows                                                                                                                                                                                                                                      |
| from     | condition | clean, dirty, sent for a dirty form with a receipt in flight, destroyed, or dirty when its document ended through `destroy()` or settled through `submit()`                                                                                                            |
| event    | condition | a person's act, a document call, or teardown                                                                                                                                                                                                                           |
| guard    | condition | the `guard` option                                                                                                                                                                                                                                                     |
| act      | condition | the summary lifecycle step: blur, submit, server-refuse, server-accept, server-abort, edit-after-settle, duplicate, defer-blur, defer-submit, clear, reset, blur-after-clear, or destroy                                                                               |
| list     | condition | whether the summary list carries visible error links: empty or items                                                                                                                                                                                                   |
| authored | condition | how the summary element was authored: hidden, shown, or level (inside a `level` pane)                                                                                                                                                                                  |
| listener | condition | which render event the caller observes: binding (`binding.emitter`) or adapter (`render.vn.form`)                                                                                                                                                                      |
| source   | condition | what `options.document` supplies: absent, document, resolver-document, or resolver-absent                                                                                                                                                                              |
| markup   | condition | whether `readForm` admits the form's markup: valid or invalid                                                                                                                                                                                                          |
| options  | condition | whether `VeneerFormOptions` (such as `rules` or `binding` leaves) pass validation: valid or invalid                                                                                                                                                                    |
| path     | condition | how the adapter is constructed: factory (`createVeneerForm`) or plugin (`createVeneerFormPlugin`)                                                                                                                                                                      |
| host     | condition | whether the feedback host holds authored text: sentence or empty                                                                                                                                                                                                       |
| engine   | condition | lifecycle state of `VeneerForm`: absent, live, or ended                                                                                                                                                                                                                |
| document | condition | document source and schema sentence: absent, read, passed, or passed-message                                                                                                                                                                                           |
| field    | condition | field refusal state: idle (valid, or refused and untouched), rule, native, rule-and-native, custom-or-invalidate, rule-plus-custom, or custom-validity                                                                                                                 |
| control  | outcome   | whether the control carries `is-invalid`: marked or plain                                                                                                                                                                                                              |
| message  | outcome   | whether the feedback destination is drawn: shown or hidden                                                                                                                                                                                                             |
| alert    | outcome   | whether the summary reads as an alert, with its heading and links: shown or hidden                                                                                                                                                                                     |
| slot     | outcome   | whether the feedback destination takes space: held or free                                                                                                                                                                                                             |
| line     | outcome   | whether the destination has a minimum height of one line: one or unset                                                                                                                                                                                                 |
| to       | outcome   | clean, dirty, sent, or destroyed                                                                                                                                                                                                                                       |
| note     | outcome   | the notification that follows: dirty for `dirty.vn.form`, clean for `clean.vn.form`, or nothing                                                                                                                                                                        |
| mark     | outcome   | whether the changed control carries `data-vn-changed`: present or absent                                                                                                                                                                                               |
| leave    | outcome   | whether `beforeunload` is prevented: held or free                                                                                                                                                                                                                      |
| summary  | outcome   | the summary element's `hidden` state: hidden, shown, or authored                                                                                                                                                                                                       |
| reads    | outcome   | whether the listener sees `summary.hidden` before or after `VeneerForm` projects it: before or after                                                                                                                                                                   |
| owner    | outcome   | who owns and destroys the document: adapter, caller, or unbound                                                                                                                                                                                                        |
| outcome  | outcome   | construction result: bound, throw (`FORM_MARKUP` or `FORM_OPTIONS`), or report-once (one `FORM_MARKUP` or `FORM_OPTIONS` report per host)                                                                                                                              |
| ruling   | outcome   | refused for impossible or contract-violating pairs                                                                                                                                                                                                                     |
| holds    | outcome   | what the feedback host holds: authored, hidden-span, span, authored-untouched, or restored                                                                                                                                                                             |
| words    | outcome   | visible refusal words: hidden-by-class, hidden-or-reserved, sentence-one-time, own-words, sentence-then-own, custom-validity, throw-options, schema-sentence-one-time, or rule-or-default                                                                              |
| feedback | condition | feedback line kind: invalid (`.invalid-feedback`) or valid (`.valid-feedback`)                                                                                                                                                                                         |
| scope    | condition | contrast scope reaching the feedback line: field (`.contrast-field`), more (`prefers-contrast: more`), excluded (`.contrast-none`), or plain (no contrast scope)                                                                                                       |
| pack     | condition | theme pack in force: default, onehalf, or highcontrast                                                                                                                                                                                                                 |
| ink      | outcome   | token painting the feedback line: emphasis (`--bs-danger-text-emphasis` or `--bs-success-text-emphasis`) or bootstrap (`--bs-form-invalid-color` or `--bs-form-valid-color`)                                                                                           |
| bar      | outcome   | whether the feedback ink holds 4.5:1 on `bg-body`, `bg-body-tertiary`, and `bg-page` in both modes: held or stock                                                                                                                                                      |
| seat     | condition | where focus sits when an outside refusal aborts: submit, body, or field                                                                                                                                                                                                |
| trigger  | condition | act tested for `refuse.vn.form`: submit-schema, submit-native, submit-both, submit-summary, submit-repeat, submit-undeclared, outside-refuse, submit-valid, submit-pending, submit-canceled, outside-abort, outside-overtaken, blur, reset, accept, or invalidate-idle |
| focus    | outcome   | where focus lands on an outside refusal: first-refused or kept                                                                                                                                                                                                         |
| refusal  | outcome   | whether `refuse.vn.form` emits: emits or silent                                                                                                                                                                                                                        |
| names    | outcome   | what `detail.fields` carries: schema-order or nothing                                                                                                                                                                                                                  |
| timing   | outcome   | order relative to `render.vn.form` and focus movement: after-render-and-focus or nothing                                                                                                                                                                               |
| choice   | condition | the control that a person changes while a page listener of `input` writes a line: checkbox, radio, select, or range                                                                                                                                                    |
| answer   | outcome   | what the control and the document both hold after the change: chosen                                                                                                                                                                                                   |
| pick     | condition | what the intake of an attach host that holds a file does with a pick, while a page listener of `input` writes a line: accepts or refuses                                                                                                                               |
| keeps    | outcome   | what the input, the list, and the document hold after the pick: both for the held file and the picked one, or held                                                                                                                                                     |
| proof    | outcome   | the title of the test case that drives the row                                                                                                                                                                                                                         |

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

## Feedback host sentence

| id      | host     | engine | document       | field                                                                                            | holds              | words                    | why                                                                                                                             | state | today |
| ------- | -------- | ------ | -------------- | ------------------------------------------------------------------------------------------------ | ------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| form-46 | sentence | absent | absent         |                                                                                                  | authored           | hidden-by-class          | Before the engine starts, the host holds its authored nodes, hidden by `invalid-feedback` or visible without that class.        | holds |       |
| form-47 | sentence | live   | read           | idle                                                                                             | hidden-span        | hidden-or-reserved       | While valid or untouched, the host holds only the hidden binding span, or one empty line (`d-block min-lh-1`) under `reserved`. | holds |       |
| form-48 | sentence | live   | read           | rule                                                                                             | span               | sentence-one-time        | One or several failed named rules on a touched field show the authored sentence one time in the span with `d-block`.            | holds |       |
| form-49 | sentence | live   | read           | native                                                                                           | span               | sentence-one-time        | A native refusal (`type`, `pattern`, bounds, or bad input) shows the authored sentence one time in the span.                    | holds |       |
| form-50 | sentence | live   | read           | rule-and-native                                                                                  | span               | sentence-one-time        | A rule refusal combined with a native refusal shows the authored sentence one time in the span.                                 | holds |       |
| form-51 | sentence | live   | read           | custom-or-invalidate                                                                             | span               | own-words                | A `custom` validator or `document.invalidate()` refusal alone keeps its own words in the span.                                  | holds |       |
| form-52 | sentence | live   | read           | rule-plus-custom                                                                                 | span               | sentence-then-own        | A named rule refusal beside `custom` or `document.invalidate()` shows the authored sentence followed by their own words.        | holds |       |
| form-53 | sentence | live   | read           | custom-validity                                                                                  | span               | custom-validity          | Authored `setCustomValidity` keeps its own text in the span.                                                                    | holds |       |
| form-54 | sentence |        | passed         |                                                                                                  | authored-untouched | throw-options            | A feedback host that holds text beside a borrowed document throws `FORM_OPTIONS` and leaves its authored nodes untouched.       | holds |       |
| form-55 | empty    | live   | passed-message | rule \| native \| rule-and-native                                                                | span               | schema-sentence-one-time | An empty host beside a borrowed document carrying schema `message` shows the schema sentence one time on rule or native faults. | holds |       |
| form-56 | empty    | live   | read \| passed | rule \| native \| rule-and-native \| custom-or-invalidate \| rule-plus-custom \| custom-validity | span               | rule-or-default          | Without a host sentence or schema `message`, a refusal shows `messages[RULE]`, default copy, or browser words.                  | holds |       |
| form-57 | sentence | ended  | read           |                                                                                                  | restored           | hidden-by-class          | Teardown returns the same authored nodes and authored classes to the host after the binding ends.                               | holds |       |

## Feedback ink

| id      | feedback         | scope             | pack                    | ink       | bar   | why                                                                                                                               | state | today |
| ------- | ---------------- | ----------------- | ----------------------- | --------- | ----- | --------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| form-58 | invalid \| valid | field \| more     |                         | emphasis  | held  | Under `contrast-field` or `prefers-contrast: more`, invalid and valid feedback take emphasis ink and hold 4.5:1 on all surfaces.  | holds |       |
| form-59 | invalid          | excluded \| plain | onehalf \| highcontrast | bootstrap | held  | Outside a contrast scope or under `contrast-none`, One Half and High contrast hold 4.5:1 for invalid feedback through their pack. | holds |       |
| form-60 | invalid          | excluded \| plain | default                 | bootstrap | stock | Outside a contrast scope or under `contrast-none`, the default pack keeps Bootstrap's invalid feedback token.                     | holds |       |
| form-61 | valid            | excluded \| plain | highcontrast            | bootstrap | held  | Outside a contrast scope or under `contrast-none`, High contrast holds 4.5:1 for valid feedback through its pack.                 | holds |       |
| form-62 | valid            | excluded \| plain | default \| onehalf      | bootstrap | stock | Outside a contrast scope or under `contrast-none`, the default pack and One Half keep their stock valid feedback token.           | holds |       |

## Outside refusal focus

| id      | seat   | focus         | proof                                                                             | why                                                                                                                  | state | today |
| ------- | ------ | ------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| form-63 | submit | first-refused | moves focus from the submit control to the first field refused outside the schema | When focus sits on the submit control, the binding moves focus to the first refused field, through reveal if hidden. | holds |       |
| form-64 | body   | first-refused | moves focus from the document body to the first field refused outside the schema  | When focus sits on the document body, the binding moves focus to the first refused field.                            | holds |       |
| form-65 | field  | kept          | leaves focus on another field during an outside refusal                           | When focus moved to another field, the binding leaves focus there.                                                   | holds |       |

## Early choice

| id      | choice                               | answer | proof                                                                                                | why                                                                                              | state | today |
| ------- | ------------------------------------ | ------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----- | ----- |
| form-77 | checkbox \| radio \| select \| range | chosen | keeps the choice that a person makes in $name where a page listener of the input event writes a line | A choice stands and reaches the document although the page changes before the document reads it. | holds |       |

## Picked file

| id      | pick    | keeps | proof                                                                                                                          | why                                                                                      | state | today |
| ------- | ------- | ----- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ----- | ----- |
| form-78 | accepts | both  | keeps a bound form equal to the list after a pick that the intake $name where a page listener of the input event writes a line | A picked file joins the held one although the page changes before the document reads it. | holds |       |
| form-79 | refuses | held  | keeps a bound form equal to the list after a pick that the intake $name where a page listener of the input event writes a line | A pick that the intake refuses leaves the held file alone.                               | holds |       |

## Refusal event

| id      | trigger                                               | engine | refusal | names        | timing                 | why                                                                                                                                                        | state | today |
| ------- | ----------------------------------------------------- | ------ | ------- | ------------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| form-66 | submit-schema                                         | live   | emits   | schema-order | after-render-and-focus | A schema-refused submit emits `refuse.vn.form` one time after focus moves and `render.vn.form` runs, naming refused fields in schema order.                | holds |       |
| form-67 | submit-native                                         | live   | emits   | schema-order | after-render-and-focus | A native-check refusal emits `refuse.vn.form` one time after focus moves and `render.vn.form` runs, naming refused fields in schema order.                 | holds |       |
| form-68 | submit-both                                           | live   | emits   | schema-order | after-render-and-focus | A submit where a native check and the schema refuse one field emits `refuse.vn.form` one time and lists that field one time.                               | holds |       |
| form-69 | submit-summary                                        | live   | emits   | schema-order | after-render-and-focus | A refused submit while a summary list is already populated reveals the summary, emits `render.vn.form`, then emits `refuse.vn.form` one time.              | holds |       |
| form-70 | submit-repeat                                         | live   | emits   | schema-order | after-render-and-focus | A second refused submit in a row emits `refuse.vn.form` one time again with each refused field in schema order.                                            | holds |       |
| form-71 | submit-undeclared                                     | live   | emits   | schema-order | after-render-and-focus | An invalid control whose name no schema declares never enters `detail.fields`; only refused schema fields are listed.                                      | holds |       |
| form-72 | outside-refuse                                        | live   | emits   | schema-order | after-render-and-focus | An aborted submission carrying rule-less errors emits `refuse.vn.form` one time in a microtask after the binding moves focus and renders, in schema order. | holds |       |
| form-73 | submit-valid \| submit-pending \| submit-canceled     | live   | silent  | nothing      | nothing                | A passing, duplicate pending, or canceled submit emits no `refuse.vn.form`.                                                                                | holds |       |
| form-74 | outside-abort \| outside-overtaken \| invalidate-idle | live   | silent  | nothing      | nothing                | A plain abort without rule-less errors, an overtaken abort, or an invalidation without an aborted submission emits no `refuse.vn.form`.                    | holds |       |
| form-75 | blur \| reset \| accept                               | live   | silent  | nothing      | nothing                | Blur validation, reset or clear, and acceptance emit no `refuse.vn.form`.                                                                                  | holds |       |
| form-76 |                                                       | ended  | silent  | nothing      | nothing                | A destroyed adapter, including one destroyed inside a prior handler, emits no `refuse.vn.form`.                                                            | holds |       |
