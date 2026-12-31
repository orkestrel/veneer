# Combobox

What a `VeneerCombobox` settles typed text into, what each door lists, makes active, and marks, how a press, Escape, and a written select answer, which calls the engine answers inside its own commit, and how the select's required state projects onto the input and binds with a form.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                              |
| --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| text      | condition | kept, blank after the person empties a label, typed, label, ambiguous, disabled, or unmatched                                                     |
| empty     | condition | whether the select's empty-value option is offered, disabled, or absent                                                                           |
| prior     | condition | whether an earlier settlement refused text                                                                                                        |
| vetoed    | condition | whether a listener prevents `select.vn.combobox`                                                                                                  |
| by        | condition | leave or enter                                                                                                                                    |
| door      | condition | a press, `show`, ArrowDown, ArrowUp, Alt and ArrowDown, or typing                                                                                 |
| cause     | condition | a `refresh` call, a form reset, the select's `change` event, or the window's `pageshow` event                                                     |
| chosen    | condition | whether the select holds a chosen option                                                                                                          |
| popup     | condition | open or closed, before the press or the key                                                                                                       |
| source    | condition | local, or remote under `data-vn-filter="none"`                                                                                                    |
| written   | condition | whether the select's value differs from the one the field last reflected                                                                          |
| during    | condition | idle, or the event a listener calls from: select, input, change, or settled                                                                       |
| call      | condition | `select`, `clear`, `refresh`, `show`, or `hide`                                                                                                   |
| past      | condition | what the last query of a remote host asked: nothing, the same text, or other text, or dismissed where the field's own query waited and never left |
| moved     | condition | whether the person moved to a pinned row while the query for the field ran                                                                        |
| offered   | condition | whether the answer holds the chosen option                                                                                                        |
| gate      | condition | what holds the field of an open list: free, disabled, fieldset for a disabled `fieldset` around it, or readonly                                   |
| commits   | outcome   | what a press on a row does to the field: written or nothing                                                                                       |
| asked     | outcome   | what the opening of a closed field asks a remote source for: the field's text or nothing                                                          |
| opens     | outcome   | what that opening shows at once: the plain rows, or the loading row alone                                                                         |
| promise   | condition | what the `on.query` hook returned: nothing, or a promise that resolved, rejected, or rejected after the next query left                           |
| failure   | outcome   | whether the failed row shows or hides                                                                                                             |
| busy      | outcome   | whether the host's `aria-busy="true"` holds or ends                                                                                               |
| lead      | outcome   | the active option after the answer to a blank field or a chosen label: pinned, chosen, or nothing                                                 |
| value     | outcome   | the select's value: kept, matched, or emptied                                                                                                     |
| field     | outcome   | the input's text: label, blank, or typed                                                                                                          |
| validity  | outcome   | valid, or refused: custom validity on the input and the select, and `aria-invalid="true"` and `is-invalid` on the input                           |
| event     | outcome   | whether the settlement dispatches `refuse.vn.combobox`: refuse or nothing                                                                         |
| listed    | outcome   | every or matches                                                                                                                                  |
| active    | outcome   | chosen, first, last, or nothing                                                                                                                   |
| mark      | outcome   | the option that carries `data-vn-chosen`: chosen or nothing                                                                                       |
| result    | outcome   | the popup after the press: open or closed                                                                                                         |
| selection | outcome   | the input's selected text: all or nothing                                                                                                         |
| aside     | outcome   | the rendered empty-value option: listed or hidden                                                                                                 |
| reply     | outcome   | what Escape does: closes the popup, undoes the text, or passes to its next listener                                                               |
| after     | outcome   | the input's text after Escape: label or typed                                                                                                     |
| refusal   | outcome   | the custom validity after Escape: valid or refused                                                                                                |
| reflected | outcome   | the input's text after the cause: label or typed                                                                                                  |
| standing  | outcome   | the custom validity after the cause: valid or refused                                                                                             |
| announced | outcome   | whether the cause dispatches `change.vn.combobox`: change or nothing                                                                              |
| answer    | outcome   | accepted or refused                                                                                                                               |
| key       | condition | Enter, Escape, ArrowDown, or ArrowUp, pressed over typed text in a closed field                                                                   |
| guard     | condition | nothing, prevented, composing, or held, read from the event                                                                                       |
| response  | outcome   | whether the key settles or undoes the text or opens the popup: acts or nothing                                                                    |
| element   | condition | what the engine renders: label of an `optgroup`, member of one, or single outside any                                                             |
| form      | outcome   | the classes it adds: capitals for the label form of every list, indent for `ps-4`, or nothing                                                     |
| mutation  | condition | what a mutation on the select's options changes: unchanged, or a changed value, label, text, disabled, hidden, or order                           |
| open      | outcome   | an open local list after the mutation: kept with its active row and typed text, or closed and rendered again                                      |
| select    | condition | the select's constraint state: required-empty, required-chosen, optional, or disabled                                                             |
| refused   | condition | whether the combobox holds a refusal of typed text                                                                                                |
| order     | condition | which engine starts first on the form: combobox-first or form-first                                                                               |
| attribute | outcome   | whether the input carries `required`: absent                                                                                                      |
| custom    | outcome   | the input's custom validity: refusal for the combobox refusal message, select for the select's `validationMessage`, or empty                      |
| binds     | outcome   | whether `createVeneerForm` binds the form: yes                                                                                                    |
| exit      | condition | what held focus inside the host as focus left it: control for another control inside the host, such as Retry                                      |
| settles   | outcome   | whether leaving the host settles the typed text once: once                                                                                        |

## Settlement

| id         | text                               | empty              | vetoed | value   | field | validity | event   | why                                                                    | state | today |
| ---------- | ---------------------------------- | ------------------ | ------ | ------- | ----- | -------- | ------- | ---------------------------------------------------------------------- | ----- | ----- |
| combobox-1 | kept                               |                    |        | kept    | label | valid    | nothing | Kept text names the chosen option, so an earlier refusal ends.         | holds |       |
| combobox-2 | blank                              | offered            | false  | emptied | blank | valid    | nothing | Blank text commits the offered empty option.                           | holds |       |
| combobox-3 | blank                              | offered            | true   | kept    | blank | refused  | refuse  | A vetoed commit of the offered empty option leaves blank text refused. | holds |       |
| combobox-4 | blank                              | disabled \| absent |        | emptied | blank | valid    | nothing | Blank text with no empty option to commit clears the select directly.  | holds |       |
| combobox-5 | label                              |                    | false  | matched | label | valid    | nothing | Text that names one enabled option commits it.                         | holds |       |
| combobox-6 | label                              |                    | true   | kept    | typed | refused  | refuse  | A vetoed commit keeps the typed text and refuses it.                   | holds |       |
| combobox-7 | ambiguous \| disabled \| unmatched |                    |        | kept    | typed | refused  | refuse  | Text that names no single enabled option stays as typed.               | holds |       |

## Opening

| id          | door                | text           | chosen | listed  | active  | mark    | why                                                                         | state | today |
| ----------- | ------------------- | -------------- | ------ | ------- | ------- | ------- | --------------------------------------------------------------------------- | ----- | ----- |
| combobox-8  | press               | kept           | true   | every   | chosen  |         | A press over kept text lists every option on the chosen one.                | holds |       |
| combobox-9  | press               | kept           | false  | every   | nothing |         | A press over kept text makes none active where none is chosen.              | holds |       |
| combobox-10 | down \| up \| lower | kept           | true   | every   | chosen  |         | An arrow over kept text opens the list a press opens.                       | holds |       |
| combobox-11 | down \| up \| lower | kept           | false  | every   | nothing |         | An arrow over kept text opens the list a press opens.                       | holds |       |
| combobox-12 | not show            | typed          |        | matches |         |         | Every door but `show` opens typed text's matches.                           | holds |       |
| combobox-13 | down                | typed \| blank |        |         | first   |         | ArrowDown over text the engine did not write opens on the best match.       | holds |       |
| combobox-14 | up                  | typed \| blank |        |         | last    |         | ArrowUp over text the engine did not write opens on the last match.         | holds |       |
| combobox-15 | lower               | typed \| blank |        |         | nothing |         | Alt and ArrowDown over text the engine did not write open with none active. | holds |       |
| combobox-16 | type \| press       | typed          |        |         | first   |         | Typing, and a press over typed text, make the best match active.            | holds |       |
| combobox-17 | type \| press       | blank          |        |         | nothing |         | Blank text matches every option, so none is a choice.                       | holds |       |
| combobox-23 | not show            | blank          |        | every   |         |         | Blank text matches every option.                                            | holds |       |
| combobox-26 | show                |                | true   | every   | chosen  |         | `show` lists every option on the chosen one, whatever the text.             | holds |       |
| combobox-27 | show                |                | false  | every   | nothing |         | `show` lists every option and makes none active where none is chosen.       | holds |       |
| combobox-43 |                     |                | true   |         |         | chosen  | The mark follows the select's value, whatever the text or the active one.   | holds |       |
| combobox-44 |                     |                | false  |         |         | nothing | A select with no chosen option marks none.                                  | holds |       |

## Remote openings

| id          | door                                 | text          | chosen        | past               | asked   | opens   | why                                                                                        | state | today |
| ----------- | ------------------------------------ | ------------- | ------------- | ------------------ | ------- | ------- | ------------------------------------------------------------------------------------------ | ----- | ----- |
| combobox-51 |                                      | kept \| blank |               | nothing            | nothing | rows    | Rows the select wrote before the first query answer a blank field and the chosen label.    | holds |       |
| combobox-52 | press \| show \| down \| up \| lower |               | true \| false | other \| dismissed | text    | loading | Rows that answer another text never show, over the chosen label too, and the opening asks. | holds |       |
| combobox-55 |                                      |               |               | same               | nothing | rows    | Rows that answer the text in the field show at once.                                       | holds |       |
| combobox-56 |                                      | typed         |               | nothing            | text    | loading | Rows the select wrote answer no typed text, so the opening asks.                           | holds |       |

## Remote answers

| id          | text  | moved | offered | lead    | why                                                                              | state | today |
| ----------- | ----- | ----- | ------- | ------- | -------------------------------------------------------------------------------- | ----- | ----- |
| combobox-53 | blank | false |         | nothing | Every option matches a blank field, so its answer makes none a choice.           | holds |       |
| combobox-54 |       | true  |         | pinned  | A pinned row the person moved to before the answer stays the choice.             | holds |       |
| combobox-57 | kept  | false | true    | chosen  | An answer for the chosen label opens on the chosen option, as a local list does. | holds |       |
| combobox-58 | kept  | false | false   | nothing | No other row of an answer for the chosen label is a choice the person made.      | holds |       |

## Returned promises

| id          | promise   | failure | busy  | why                                                                                        | state | today |
| ----------- | --------- | ------- | ----- | ------------------------------------------------------------------------------------------ | ----- | ----- |
| combobox-59 | absent    | hides   | holds | A hook that returns nothing leaves `aria-busy` to the page.                                | holds |       |
| combobox-73 | resolved  | hides   | ends  | A returned promise that resolves clears `aria-busy` after pending option mutations settle. | holds |       |
| combobox-60 | rejected  | shows   | ends  | A source that failed answers with the failed row, as `fail` does.                          | holds |       |
| combobox-61 | overtaken | hides   | holds | The rejection of an aborted query says nothing of the query that replaced it.              | holds |       |

## Press

| id          | popup  | text           | result | selection | why                                                                         | state | today |
| ----------- | ------ | -------------- | ------ | --------- | --------------------------------------------------------------------------- | ----- | ----- |
| combobox-28 | closed | kept           | open   | all       | The press selects the chosen label it opens over, so typing replaces it.    | holds |       |
| combobox-29 | closed | typed \| blank | open   | nothing   | The person's own text keeps its caret, so typing goes on from it.           | holds |       |
| combobox-30 | open   | kept           | closed | nothing   | A press over kept text closes the whole list, as it does a native select's. | holds |       |
| combobox-31 | open   | typed \| blank | open   | nothing   | A press that places the caret in typed text keeps its matches.              | holds |       |

## Escape

| id          | popup  | text  | prior | reply  | after | refusal | why                                                                          | state | today |
| ----------- | ------ | ----- | ----- | ------ | ----- | ------- | ---------------------------------------------------------------------------- | ----- | ----- |
| combobox-32 | open   | kept  |       | closes | label | valid   | Escape closes an open list and stops there.                                  | holds |       |
| combobox-33 | open   | typed | false | closes | typed | valid   | Escape on an open list keeps typed text.                                     | holds |       |
| combobox-34 | open   | typed | true  | closes | typed | refused | Closing the list settles nothing, so an earlier refusal stands.              | holds |       |
| combobox-35 | closed | typed |       | undoes | label | valid   | Escape on a closed list writes the chosen label back and ends the refusal.   | holds |       |
| combobox-36 | closed | kept  |       | passes | label | valid   | Escape with nothing to close or undo reaches the dialog that holds the host. | holds |       |

## Empty-value option

| id          | text          | source | aside  | why                                                                     | state | today |
| ----------- | ------------- | ------ | ------ | ----------------------------------------------------------------------- | ----- | ----- |
| combobox-37 | kept \| blank |        | listed | The whole list shows the option that chooses nothing.                   | holds |       |
| combobox-38 | typed         | local  | hidden | An option that chooses nothing is no search result.                     | holds |       |
| combobox-39 | typed         | remote | listed | The source of a remote list decides its rows, so the filter hides none. | holds |       |

## Rendered elements

| id          | element | form     | why                                                                        | state | today |
| ----------- | ------- | -------- | -------------------------------------------------------------------------- | ----- | ----- |
| combobox-48 | label   | capitals | A group label takes the one form every list of the showcase uses.          | holds |       |
| combobox-49 | member  | indent   | An option inside a group starts further in than its group label.           | holds |       |
| combobox-50 | single  | nothing  | An option outside a group stays the `dropdown-item` that Bootstrap writes. | holds |       |

## Reflection

| id          | cause              | written | reflected | standing | announced | why                                                                 | state | today |
| ----------- | ------------------ | ------- | --------- | -------- | --------- | ------------------------------------------------------------------- | ----- | ----- |
| combobox-40 | refresh \| reset   |         | label     | valid    | nothing   | A requested reread writes the chosen label over typed text.         | holds |       |
| combobox-41 | change \| pageshow | true    | label     | valid    | nothing   | A value the page or the browser wrote replaces typed text.          | holds |       |
| combobox-42 | change \| pageshow | false   | typed     | refused  | nothing   | An unchanged value leaves typed text and its refusal as they stand. | holds |       |

## Unavailable field

| id          | gate                             | commits | why                                                           | state | today |
| ----------- | -------------------------------- | ------- | ------------------------------------------------------------- | ----- | ----- |
| combobox-62 | free                             | written | A press on a row commits it into a field that takes a choice. | holds |       |
| combobox-63 | disabled \| fieldset \| readonly | nothing | A press on a row of an open list writes no unavailable field. | holds |       |

## Reentrant calls

| id          | during                    | call                               | answer   | why                                                                     | state | today |
| ----------- | ------------------------- | ---------------------------------- | -------- | ----------------------------------------------------------------------- | ----- | ----- |
| combobox-18 | idle                      |                                    | accepted | An idle field answers every call.                                       | holds |       |
| combobox-19 | select \| input \| change | select \| clear \| show \| hide    | refused  | A commit in progress refuses every call that opens, closes, or commits. | holds |       |
| combobox-20 | select \| input \| change | refresh                            | accepted | A commit in progress reads the select again before it writes the field. | holds |       |
| combobox-21 | settled                   | select \| clear \| refresh \| show | accepted | The settled commit's own event reports a finished commit.               | holds |       |
| combobox-22 | settled                   | hide                               | refused  | The settled commit closed the popup before its event.                   | holds |       |

## Key guards

| id          | key                                     | guard     | response | why                                                                                       | state | today |
| ----------- | --------------------------------------- | --------- | -------- | ----------------------------------------------------------------------------------------- | ----- | ----- |
| combobox-24 | Enter \| Escape \| ArrowDown \| ArrowUp | nothing   | acts     | Enter settles typed text, Escape undoes it, and an arrow opens its matches.               | holds |       |
| combobox-25 | Enter \| Escape \| ArrowDown \| ArrowUp | prevented | nothing  | A key another listener prevented settles, undoes, and opens nothing.                      | holds |       |
| combobox-45 | Enter \| Escape \| ArrowDown \| ArrowUp | composing | nothing  | Key code 229 belongs to a composition, even where the event reports none.                 | holds |       |
| combobox-46 | Enter \| Escape                         | held      | nothing  | A repeat of the key that settled text or closed the list neither settles nor undoes text. | holds |       |
| combobox-47 | ArrowDown \| ArrowUp                    | held      | acts     | A held arrow opens the matches and moves through them.                                    | holds |       |

## Option mutations

| id          | mutation  | open   | why                                                                                                            | state | today |
| ----------- | --------- | ------ | -------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| combobox-64 | unchanged | kept   | A write that changes no rendered option leaves an open list, its active row, and the typed text as they stand. | holds |       |
| combobox-65 | changed   | closed | A changed value, label, text, `disabled`, `hidden`, or order renders the rows again.                           | holds |       |

## Constraint validity

| id          | select                                  | refused | order                        | attribute | custom  | binds | why                                                                                                        | state | today |
| ----------- | --------------------------------------- | ------- | ---------------------------- | --------- | ------- | ----- | ---------------------------------------------------------------------------------------------------------- | ----- | ----- |
| combobox-66 | required-empty                          | false   | combobox-first \| form-first | absent    | select  | yes   | An empty required select keeps `required` off the input, copies its message as custom validity, and binds. | holds |       |
| combobox-67 | required-chosen                         | false   | combobox-first \| form-first | absent    | empty   | yes   | A chosen required select reports no shortfall, so the input holds empty custom validity and binds.         | holds |       |
| combobox-68 | optional                                | false   | combobox-first \| form-first | absent    | empty   | yes   | A select without `required` imposes no shortfall on the input and binds in either engine order.            | holds |       |
| combobox-69 | disabled                                | false   | combobox-first \| form-first | absent    | empty   | yes   | A disabled select reports no shortfall, so the input holds empty custom validity and binds.                | holds |       |
| combobox-70 | required-empty                          | true    | combobox-first \| form-first | absent    | refusal | yes   | A refusal of typed text keeps its own message over a required select shortfall in either order.            | holds |       |
| combobox-71 | required-chosen \| optional \| disabled | true    | combobox-first \| form-first | absent    | refusal | yes   | A refusal of typed text keeps its own message on the input regardless of the select state or order.        | holds |       |

## Host departure

| id          | exit    | text               | settles | why                                                                                                           | state | today |
| ----------- | ------- | ------------------ | ------- | ------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| combobox-72 | control | label \| unmatched | once    | Leaving the host from another control inside it settles typed text once, committing a label or refusing text. | holds |       |
