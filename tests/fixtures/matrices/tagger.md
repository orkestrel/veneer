# Tagger

Which rule a `VeneerTagger` token meets first, what each key in the field or on a chip button does, which calls the engine answers inside its own commit, when its removal buttons answer a press, and how a remote source asks, answers, fails, and aborts.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                             |
| --------- | --------- | ---------------------------------------------------------------------------------------------------------------- |
| available | condition | whether the input accepts changes                                                                                |
| token     | condition | blank, free, value, label, withheld, or disabled, against the listbox's options                                  |
| held      | condition | whether the field holds the value the token resolves to                                                          |
| strict    | condition | the `strict` option                                                                                              |
| full      | condition | whether the field holds `limit` values                                                                           |
| key       | condition | `KeyboardEvent.key`                                                                                              |
| guard     | condition | nothing, a modifier key, composition, coded for key code 229 alone, or a listener that prevented the key first   |
| draft     | condition | whether the input holds text                                                                                     |
| active    | condition | whether a suggestion is active                                                                                   |
| tokens    | condition | whether the field holds a token                                                                                  |
| during    | condition | idle, or the event a listener calls from: input, change, or settled                                              |
| call      | condition | `add`, `remove`, `refresh`, `show`, or `hide`                                                                    |
| batch     | condition | a paste of tokens that earn distinct sentences, repeated ones side by side, or repeated ones parted by another   |
| block     | condition | what stops the field: its select, a fieldset around the host, a read-only input, or a composition                |
| moment    | condition | adopted for a block in place at construction, or later                                                           |
| phase     | condition | blocked, or released after the block ends                                                                        |
| button    | condition | remove for the engine's removal button, or page for a button rendered by the page                                |
| input     | condition | press, Enter, Space, Backspace, Delete, ArrowLeft, ArrowRight, or Escape on a chip button                        |
| neighbor  | condition | whether an adjacent chip stands in the direction of an arrow key or after a removed chip                         |
| control   | outcome   | enabled, disabled, or kept, as a chip's button matches `:disabled` or keeps its own state                        |
| chip      | outcome   | kept or removed                                                                                                  |
| focus     | outcome   | kept, neighbor for an adjacent chip's removal button, or input                                                   |
| event     | outcome   | prevented or kept, as the engine prevents the chip button event's default or leaves it                           |
| said      | outcome   | once where the output holds each sentence of the batch one time, else repeated                                   |
| place     | outcome   | last where the output ends in the last sentence of the batch, and no copy stands before it, else earlier         |
| outcome   | outcome   | added, duplicate, unlisted, limit, or ignored                                                                    |
| popup     | outcome   | open or closed                                                                                                   |
| text      | outcome   | cleared or kept                                                                                                  |
| act       | outcome   | adds, picks, removes, enters, or nothing                                                                         |
| default   | outcome   | prevented or kept                                                                                                |
| answer    | outcome   | accepted or refused                                                                                              |
| filter    | condition | remote for a host carrying `data-vn-filter="none"`, or local for a host without it                               |
| step      | condition | type, retype, press, answer, empty, commit, enter-busy, enter-settled, reject, retry, reset, disable, or destroy |
| request   | outcome   | nothing, sent, replaced, ended, aborted, or kept                                                                 |
| rows      | outcome   | local, kept, concealed, failed, or closed                                                                        |
| selected  | outcome   | kept, added, or refused                                                                                          |
| status    | outcome   | local, silent, count, failure, refusal, or change                                                                |

## Admission

| id       | available | token                        | held  | strict | full  | outcome   | popup  | text    | why                                                                              | state | today |
| -------- | --------- | ---------------------------- | ----- | ------ | ----- | --------- | ------ | ------- | -------------------------------------------------------------------------------- | ----- | ----- |
| tagger-1 | false     |                              |       |        |       | ignored   | open   | kept    | An unavailable field ignores every token.                                        | holds |       |
| tagger-2 | true      | blank                        |       |        |       | ignored   | open   | kept    | A blank token is nothing to refuse.                                              | holds |       |
| tagger-3 | true      | not blank                    | true  |        |       | duplicate | closed | kept    | A held value is tested before the listed rule and the full field.                | holds |       |
| tagger-4 | true      | free \| withheld \| disabled | false | true   |       | unlisted  | closed | kept    | Under strict, a value no listed option carries is refused before the full field. | holds |       |
| tagger-5 | true      | free \| withheld \| disabled | false | false  | true  | limit     | closed | kept    | A full field refuses a value strict would have refused first.                    | holds |       |
| tagger-6 | true      | value \| label               | false |        | true  | limit     | closed | kept    | A full field refuses a listed value.                                             | holds |       |
| tagger-7 | true      | value \| label               | false |        | false | added     | open   | cleared | A listed value commits, and the suggestions stay while one remains.              | holds |       |
| tagger-8 | true      | free \| withheld \| disabled | false | false  | false | added     | open   | cleared | Without strict, unlisted text commits as typed.                                  | holds |       |

## Field keys

| id        | key       | guard                                        | draft | active | tokens | act     | default   | why                                                             | state | today |
| --------- | --------- | -------------------------------------------- | ----- | ------ | ------ | ------- | --------- | --------------------------------------------------------------- | ----- | ----- |
| tagger-9  |           | control \| meta \| alt \| composing \| coded |       |        |        | nothing | kept      | Composition and a modifier key pass every key through.          | holds |       |
| tagger-22 |           | prevented                                    |       |        |        |         | prevented | A key another listener prevented stays prevented.               | holds |       |
| tagger-23 | not Enter | prevented                                    |       |        |        | nothing |           | A key another listener prevented changes no token.              | holds |       |
| tagger-24 | Enter     | prevented                                    |       | false  |        | nothing |           | A key another listener prevented commits no typed text.         | holds |       |
| tagger-25 | Enter     | prevented                                    |       | true   |        | nothing |           | A key another listener prevented commits no suggestion.         | holds |       |
| tagger-10 | Enter     | nothing \| shift                             |       | true   |        | picks   | prevented | Enter commits the active suggestion before the typed text.      | holds |       |
| tagger-11 | Enter     | nothing \| shift                             | true  | false  |        | adds    | prevented | Enter with no active suggestion commits the typed text.         | holds |       |
| tagger-12 | Enter     | nothing \| shift                             | false | false  |        | nothing | prevented | Enter with no text and no active suggestion submits no form.    | holds |       |
| tagger-13 | Backspace | nothing \| shift                             | true  |        |        | nothing | kept      | Backspace over text edits the text.                             | holds |       |
| tagger-14 | Backspace | nothing \| shift                             | false |        | true   | removes | kept      | Backspace with no text removes the last token.                  | holds |       |
| tagger-15 | Backspace | nothing \| shift                             | false |        | false  | nothing | kept      | Backspace with no text and no token has nothing to remove.      | holds |       |
| tagger-16 | ArrowLeft | nothing \| shift                             |       |        | true   | enters  | prevented | ArrowLeft at the start of the text moves focus into the tokens. | holds |       |
| tagger-17 | ArrowLeft | nothing \| shift                             |       |        | false  | nothing | kept      | ArrowLeft with no token stays in the text.                      | holds |       |

## Reentrant calls

| id        | during          | call                          | answer   | why                                                                      | state | today |
| --------- | --------------- | ----------------------------- | -------- | ------------------------------------------------------------------------ | ----- | ----- |
| tagger-18 | idle            |                               | accepted | An idle field answers every call.                                        | holds |       |
| tagger-19 | input \| change | add \| remove \| show \| hide | refused  | A commit in progress refuses every call that opens, closes, or commits.  | holds |       |
| tagger-20 | input \| change | refresh                       | accepted | A refresh reads the select again after each selection a listener writes. | holds |       |
| tagger-21 | settled         |                               | accepted | The settled commit's own event reports a finished commit.                | holds |       |

## Batches

| id        | batch                          | said | place | why                                                   | state | today |
| --------- | ------------------------------ | ---- | ----- | ----------------------------------------------------- | ----- | ----- |
| tagger-26 | distinct \| repeated \| parted | once |       | A batch says each of its sentences one time.          | holds |       |
| tagger-27 | distinct \| repeated \| parted |      | last  | A repeated sentence keeps the place of its last copy. | holds |       |

## Removal controls

| id        | button | block                          | moment | phase    | control  | why                                                                      | state | today |
| --------- | ------ | ------------------------------ | ------ | -------- | -------- | ------------------------------------------------------------------------ | ----- | ----- |
| tagger-28 | remove | select \| fieldset \| readonly |        | blocked  | disabled | A field that takes no change shows its removal buttons disabled.         | holds |       |
| tagger-29 | remove | composing                      |        | blocked  | enabled  | A press on a removal button ends the text in progress before it answers. | holds |       |
| tagger-30 | remove |                                |        | released | enabled  | A field that takes changes again answers each removal button.            | holds |       |
| tagger-31 | page   |                                |        |          | kept     | A button rendered by the page keeps its own disabled state.              | holds |       |

## Chip controls

| id        | button | input                                                                               | neighbor | chip    | focus    | event     | why                                                                                                                                                     | state | today |
| --------- | ------ | ----------------------------------------------------------------------------------- | -------- | ------- | -------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| tagger-32 | remove | press \| Enter \| Space                                                             | true     | removed | neighbor | kept      | A press, Enter, or Space on a removal button removes the token and moves focus to the next removal button.                                              | holds |       |
| tagger-33 | remove | press \| Enter \| Space                                                             | false    | removed | input    | kept      | A press, Enter, or Space on the last removal button removes the token and returns focus to the input.                                                   | holds |       |
| tagger-34 | remove | Backspace \| Delete                                                                 | true     | removed | neighbor | prevented | Backspace or Delete on a removal button removes the token and moves focus to the next removal button.                                                   | holds |       |
| tagger-35 | remove | Backspace \| Delete                                                                 | false    | removed | input    | prevented | Backspace or Delete on the last removal button removes the token and returns focus to the input.                                                        | holds |       |
| tagger-36 | remove | ArrowLeft \| ArrowRight                                                             | true     | kept    | neighbor | prevented | ArrowLeft or ArrowRight on a removal button moves focus to the adjacent removal button.                                                                 | holds |       |
| tagger-37 | remove | ArrowLeft \| ArrowRight                                                             | false    | kept    | input    | prevented | ArrowLeft or ArrowRight past the edge of the removal buttons returns focus to the input.                                                                | holds |       |
| tagger-38 | remove | Escape                                                                              |          | kept    | input    | prevented | Escape on a removal button returns focus to the input.                                                                                                  | holds |       |
| tagger-39 | page   | press \| Enter \| Space \| Backspace \| Delete \| ArrowLeft \| ArrowRight \| Escape |          | kept    | kept     | kept      | A press, Enter, Space, Backspace, Delete, ArrowLeft, ArrowRight, or Escape on a button rendered by the page leaves the token, focus, and default alone. | holds |       |

## Sources

| id        | filter | step                        | strict | request  | rows      | selected | status  | why                                                                                                                 | state | today |
| --------- | ------ | --------------------------- | ------ | -------- | --------- | -------- | ------- | ------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| tagger-40 | local  | type \| retype              |        | nothing  | local     | kept     | local   | A host without `data-vn-filter="none"` sends no query and speaks its local count.                                   | holds |       |
| tagger-41 | remote | type                        |        | sent     | kept      | kept     | silent  | Typed text sends `query` after the debounce and speaks no count before the answer.                                  | holds |       |
| tagger-42 | remote | retype                      |        | replaced | kept      | kept     | silent  | Next text aborts the prior query before the next query leaves and speaks no count.                                  | holds |       |
| tagger-43 | remote | answer                      |        | ended    | concealed | kept     | count   | An answer clears `aria-busy`, conceals held rows until removal, keeps tokens, and speaks the count one time.        | holds |       |
| tagger-44 | remote | empty                       |        | ended    | concealed | kept     | count   | An empty answer clears `aria-busy`, keeps every token and its label, and speaks the count one time.                 | holds |       |
| tagger-45 | remote | commit                      |        | aborted  | closed    | added    | change  | A commit aborts an active query, clears text, closes suggestions, keeps focus, and lets the next open ask again.    | holds |       |
| tagger-46 | remote | enter-busy                  | true   | kept     | kept      | kept     | silent  | Under `strict`, Enter while busy leaves text and suggestions alone and speaks no unlisted refusal.                  | holds |       |
| tagger-47 | remote | enter-busy                  | false  | aborted  | closed    | added    | change  | Without `strict`, Enter while busy commits the typed text, aborts the query, and closes suggestions.                | holds |       |
| tagger-48 | remote | enter-settled               | true   | nothing  | closed    | refused  | refusal | Under `strict`, Enter on unlisted text after the answer applies `tagger-4`.                                         | holds |       |
| tagger-49 | remote | enter-settled               | false  | nothing  | closed    | added    | change  | Without `strict`, Enter on unlisted text after the answer commits it as typed.                                      | holds |       |
| tagger-50 | remote | reject                      |        | ended    | failed    | kept     | failure | A rejected promise shows `data-vn-failed`, ends `aria-busy`, keeps tokens, and speaks the failure one time.         | holds |       |
| tagger-51 | remote | retry                       |        | sent     | kept      | kept     | silent  | `retry` on the listbox asks for the failed text again without debounce.                                             | holds |       |
| tagger-52 | remote | reset \| disable \| destroy |        | aborted  | closed    | kept     | silent  | A form reset, a disabled select, or `destroy()` aborts an active query, and a late answer opens and writes nothing. | holds |       |
| tagger-53 | local  | press                       |        | nothing  | local     | kept     | local   | A press on the field opens the suggestions, because a phone has no arrow key.                                       | holds |       |
| tagger-54 | remote | press                       |        | sent     | kept      | kept     | silent  | A press asks for the text of the field again after a commit closed the suggestions.                                 | holds |       |
