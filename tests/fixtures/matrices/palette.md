# Palette

When the `VeneerPalette` shortcut acts, when an option the person or a script chooses runs, which step back a key takes, and what the list, its pages, and its source show.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                                                           |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| held    | condition | control, meta, nothing, alt, or shift; alt and shift join control                                                                              |
| key     | condition | the claimed key by its text, by its physical code under a key outside ASCII, another key, or place for another ASCII key at that physical code |
| fault   | condition | nothing, repeat, composing, or prevented, read from the event                                                                                  |
| other   | condition | whether another dialog or drawer is open                                                                                                       |
| phase   | condition | the modal's `VisibilityPhase` when the shortcut or choice arrives                                                                              |
| target  | condition | source, copy, stale, disabled, or foreign, against the listbox and the Recent group                                                            |
| verdict | condition | allowed, vetoed through `select.vn.palette`, or blocked through `hide.bs.modal`                                                                |
| by      | condition | `select`, a press, or a script's own `click()`                                                                                                 |
| source  | condition | what the author did to a chosen option: kept, hidden, disabled, renamed, or checked                                                            |
| moment  | condition | whether the author writes while the modal is closed or shown                                                                                   |
| show    | condition | prevented, when another listener prevents `show.bs.modal`                                                                                      |
| screen  | condition | the full-screen element: absent, host for one that holds it, or foreign                                                                        |
| step    | condition | what asks to go back: escape, backspace, or the button beside the page's label                                                                 |
| armed   | condition | whether the option has taken the first of its two presses                                                                                      |
| text    | condition | whether the field is blank or holds typed text                                                                                                 |
| page    | condition | whether the first page or an opened one shows                                                                                                  |
| event   | condition | what happens to an armed option: move, type, time, turn, close, filter, or run for a later click of one multi-click run                        |
| kind    | condition | the option: plain, a link, confirm, stay, or one that opens a page                                                                             |
| join    | condition | the modifier a press holds: nothing, control, meta, or shift                                                                                   |
| words   | condition | whether the option holds a `data-vn-query` element                                                                                             |
| matches | condition | whether the matches stand within the limit or beyond it                                                                                        |
| work    | condition | the source: resting, early, late, or failed by `fail` or a rejected `on.query`                                                                 |
| change  | condition | what overtakes a running query: type, turn, close, or return to a page                                                                         |
| writer  | condition | what writes the text: show, shortcut, open, comeback to the first page, or person                                                              |
| before  | condition | loading, failed before typed text, retry, or choice: a pinned row moved to meanwhile                                                           |
| found   | condition | whether the answer holds a match: some or zero                                                                                                 |
| origin  | condition | whether an option carries the starting value: known, or unknown                                                                                |
| pointer | condition | mouse, touch, or pen                                                                                                                           |
| moved   | condition | whether the pointer itself moved, or rests while the rows scroll                                                                               |
| door    | condition | whether a plugin boots the host or the factory constructs it                                                                                   |
| claim   | condition | whether another live palette of the document holds the key: free or taken                                                                      |
| view    | condition | whether the view is shorter than 36rem: short or tall                                                                                          |
| stop    | condition | the element the Tab key could reach: option, field, or close                                                                                   |
| stand   | condition | where the open menu stands: beside its toggle, or wrapped in an element of its own                                                             |
| place   | condition | where the palette stands: first page, opened page, closed after one, or destroyed                                                              |
| given   | condition | whether the target of `open` names a placeholder                                                                                               |
| marked  | condition | whether the page's container carries `data-vn-placeholder`                                                                                     |
| act     | outcome   | what the shortcut does: opens, closes, or nothing                                                                                              |
| goes    | outcome   | the one step a key or the button takes: disarms, clears, back, closes, or nothing                                                              |
| default | outcome   | prevented or kept                                                                                                                              |
| runs    | outcome   | how often the option's own click runs: once or never                                                                                           |
| shown   | outcome   | whether the modal ends shown or hidden                                                                                                         |
| fires   | outcome   | how often the click of an option of that kind runs: once or never                                                                              |
| ends    | outcome   | whether the modal ends shown or hidden after that press                                                                                        |
| starts  | outcome   | whether the first opening lists the option in Recent: yes or no                                                                                |
| copy    | outcome   | how the Recent group draws the option: enabled, disabled, renewed, or absent                                                                   |
| active  | outcome   | the active option: first, another, or nothing                                                                                                  |
| marks   | outcome   | whether the option under the pointer becomes active: yes or no                                                                                 |
| reports | outcome   | whether the show reports a state through `state.vn.palette`: yes or no                                                                         |
| gate    | outcome   | whether the option stays armed: kept or dropped                                                                                                |
| second  | outcome   | the `secondary` key of the `select` detail: yes or no                                                                                          |
| carries | outcome   | whether the `select` detail carries the typed text: yes or no                                                                                  |
| more    | outcome   | whether the `data-vn-more` option shows or hides                                                                                               |
| status  | outcome   | whether the sentence is whole or adds "and more"                                                                                               |
| loading | outcome   | whether the loading row and the host's `data-vn-slow` show or hide                                                                             |
| failure | outcome   | whether the failed row shows or hides                                                                                                          |
| request | outcome   | whether the query ends aborted, or a new one is asked                                                                                          |
| sent    | outcome   | whether the query for the text is instant or delayed by `data-vn-debounce`                                                                     |
| leads   | outcome   | the row the answer makes active: match or pinned                                                                                               |
| boots   | outcome   | whether the palette comes to life: yes or no                                                                                                   |
| chord   | outcome   | whether that palette answers the key: yes or no                                                                                                |
| margin  | outcome   | whether the dialog keeps its margin or has a zero one                                                                                          |
| footer  | outcome   | whether the footer shows or hides                                                                                                              |
| height  | outcome   | whether the host carries `--vn-palette-height`: written or absent                                                                              |
| menu    | outcome   | whether an open Dropdown menu closes or stays                                                                                                  |
| tab     | outcome   | whether the Tab key stops at the element: yes or no                                                                                            |
| prompt  | outcome   | whose placeholder the field shows: target, container, or its own                                                                               |

## Shortcut

| id         | held                    | key            | fault               | other | screen         | phase  | act     | default   | why                                                                          | state | today |
| ---------- | ----------------------- | -------------- | ------------------- | ----- | -------------- | ------ | ------- | --------- | ---------------------------------------------------------------------------- | ----- | ----- |
| palette-1  | control \| meta         | text \| code   | nothing             | false | absent \| host | hidden | opens   | prevented | Control or Meta with the claimed key opens a hidden palette.                 | holds |       |
| palette-2  | control \| meta         | text \| code   | nothing             | false | absent \| host | shown  | closes  | prevented | Control or Meta with the claimed key closes a shown palette.                 | holds |       |
| palette-3  |                         |                | not prevented       | true  |                |        | nothing | kept      | Another dialog or drawer on the page holds the shortcut off.                 | holds |       |
| palette-4  |                         | other \| place | nothing             |       |                |        | nothing | kept      | Another key passes through, at the place of the claimed one too.             | holds |       |
| palette-5  | nothing \| alt \| shift |                | nothing             |       |                |        | nothing | kept      | A bare key, Alt, and Shift pass the shortcut by.                             | holds |       |
| palette-6  |                         |                | repeat \| composing |       |                |        | nothing | kept      | A repeated key and composition pass the shortcut by.                         | holds |       |
| palette-7  |                         |                | prevented           |       |                |        | nothing | prevented | A key another listener prevented passes the shortcut by.                     | holds |       |
| palette-20 |                         |                | not prevented       |       | foreign        |        | nothing | kept      | A full-screen element without the host would leave the opening out of sight. | holds |       |

## Activation

| id         | phase   | target                       | verdict           | by              | runs  | shown  | why                                                                                  | state | today |
| ---------- | ------- | ---------------------------- | ----------------- | --------------- | ----- | ------ | ------------------------------------------------------------------------------------ | ----- | ----- |
| palette-8  | shown   | source \| copy               | allowed           |                 | once  | hidden | A chosen option or its recent copy runs once, after the modal hides.                 | holds |       |
| palette-9  | shown   | source \| copy               | vetoed \| blocked |                 | never | shown  | A vetoed choice and a blocked hide keep the palette open and run nothing.            | holds |       |
| palette-10 | shown   | stale \| disabled \| foreign |                   | select          | never | shown  | A stale copy of a disabled source, a disabled option, and a foreign one are refused. | holds |       |
| palette-11 | shown   | stale \| disabled            |                   | press \| script | never | shown  | A press on a stale copy or a disabled option stops at the palette.                   | holds |       |
| palette-12 | hiding  |                              |                   |                 | never | hidden | A choice that arrives while the modal hides runs nothing.                            | holds |       |
| palette-13 | showing |                              |                   |                 | never | shown  | A choice that arrives while the modal opens runs nothing.                            | holds |       |
| palette-14 | hidden  |                              |                   | select          | never | hidden | A hidden palette refuses a choice.                                                   | holds |       |

## Recent copies

| id         | source             | moment | copy     | why                                                             | state | today |
| ---------- | ------------------ | ------ | -------- | --------------------------------------------------------------- | ----- | ----- |
| palette-15 | kept               |        | enabled  | A chosen option keeps an enabled recent copy.                   | holds |       |
| palette-16 | hidden             |        | absent   | An option the author hides takes its recent copy with it.       | holds |       |
| palette-17 | disabled           | closed | disabled | The next opening draws the copy of a disabled option disabled.  | holds |       |
| palette-18 | disabled           | shown  | disabled | A copy that refuses a press must not be drawn as one that runs. | holds |       |
| palette-21 | renamed \| checked |        | renewed  | A copy follows the words and the checked state of its option.   | holds |       |

## Recent start

| id         | origin  | starts | why                                                           | state | today |
| ---------- | ------- | ------ | ------------------------------------------------------------- | ----- | ----- |
| palette-22 | known   | yes    | A value the application kept lists its option from the start. | holds |       |
| palette-23 | unknown | no     | A value no option carries draws nothing.                      | holds |       |

## Steps back

| id         | step      | fault               | armed | text  | page   | goes    | why                                                                      | state | today |
| ---------- | --------- | ------------------- | ----- | ----- | ------ | ------- | ------------------------------------------------------------------------ | ----- | ----- |
| palette-24 | escape    | nothing             | true  |       |        | disarms | Escape on an armed option disarms it and goes no further.                | holds |       |
| palette-25 | escape    | nothing             | false | typed |        | clears  | Escape clears typed text before it leaves anything.                      | holds |       |
| palette-26 | escape    | nothing             | false | blank | opened | back    | Escape in an empty field leaves the page.                                | holds |       |
| palette-27 | escape    | nothing             | false | blank | first  | closes  | Escape in the empty field of the first page closes the palette.          | holds |       |
| palette-28 | backspace | nothing             |       | blank | opened | back    | Backspace in an empty field leaves the page.                             | holds |       |
| palette-29 | backspace | nothing             |       | blank | first  | nothing | The first page has no page before it.                                    | holds |       |
| palette-30 | backspace | nothing             |       | typed |        | nothing | Backspace in a field with text is the field's own edit.                  | holds |       |
| palette-31 | button    | nothing             |       |       | opened | back    | The button beside the page's label goes back whatever the field holds.   | holds |       |
| palette-32 |           | repeat \| composing |       |       |        | nothing | One press takes one step, so a held key and a composition key take none. | holds |       |

## Gate

| id         | event                                 | gate    | why                                                                                                    | state | today |
| ---------- | ------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ | ----- | ----- |
| palette-33 | move \| type \| time \| turn \| close | dropped | Another active option, a typed key, the Confirm duration, another page, and a close each end the wait. | holds |       |
| palette-34 | filter                                | kept    | A filter no typed key asked for keeps the armed option in the list.                                    | holds |       |
| palette-78 | run                                   | kept    | The rest of the multi-click run that armed the option confirms nothing.                                | holds |       |

## Option kinds

| id         | kind                   | armed | join                     | verdict | fires | ends   | why                                                         | state | today |
| ---------- | ---------------------- | ----- | ------------------------ | ------- | ----- | ------ | ----------------------------------------------------------- | ----- | ----- |
| palette-35 | plain                  |       |                          | allowed | once  | hidden | A plain option runs after the modal hides.                  | holds |       |
| palette-36 | confirm                | true  |                          | allowed | once  | hidden | The second press of a gated option runs it.                 | holds |       |
| palette-37 | confirm                | false |                          |         | never | shown  | The first press of a gated option arms it and runs nothing. | holds |       |
| palette-38 | stay                   |       |                          | allowed | once  | shown  | An option that stays runs in place.                         | holds |       |
| palette-39 | opens                  |       |                          | allowed | never | shown  | An option that opens a page turns to it and runs nothing.   | holds |       |
| palette-40 | link                   |       | nothing                  | allowed | once  | hidden | A press alone on a link follows it after the modal hides.   | holds |       |
| palette-41 | link                   |       | control \| meta \| shift |         | once  | shown  | A press with a modifier on a link is the browser's own.     | holds |       |
| palette-42 | link                   |       | nothing                  | vetoed  | never | shown  | A vetoed link follows nothing.                              | holds |       |
| palette-43 | plain \| stay \| opens |       |                          | vetoed  | never | shown  | A vetoed choice leaves the palette as it stands.            | holds |       |
| palette-44 | confirm                | true  |                          | vetoed  | never | shown  | A vetoed second press runs nothing.                         | holds |       |

## Selection detail

| id         | join             | second | why                                                        | state | today |
| ---------- | ---------------- | ------ | ---------------------------------------------------------- | ----- | ----- |
| palette-45 | control \| meta  | yes    | Control or Meta held for a choice asks for its second act. | holds |       |
| palette-46 | nothing \| shift | no     | A choice alone, or with Shift, asks for the first act.     | holds |       |

## Typed text

| id         | words | carries | why                                                         | state | today |
| ---------- | ----- | ------- | ----------------------------------------------------------- | ----- | ----- |
| palette-47 | true  | yes     | An option that shows the typed text hands it on.            | holds |       |
| palette-48 | false | no      | An option without that element was chosen by its own words. | holds |       |

## Limit

| id         | matches | more  | status | why                                                                     | state | today |
| ---------- | ------- | ----- | ------ | ----------------------------------------------------------------------- | ----- | ----- |
| palette-49 | within  | hides | whole  | Every match shows, so nothing says that more stand behind them.         | holds |       |
| palette-50 | beyond  | shows | more   | The matches past the limit are out of the list, and the status says so. | holds |       |

## Source

| id         | work             | loading | failure | why                                                         | state | today |
| ---------- | ---------------- | ------- | ------- | ----------------------------------------------------------- | ----- | ----- |
| palette-51 | resting \| early | hides   | hides   | A source that answers in time draws no wait.                | holds |       |
| palette-52 | late             | shows   | hides   | A source that is late says that it works.                   | holds |       |
| palette-53 | failed           | hides   | shows   | A failure stands in its own row, which offers to try again. | holds |       |

## Overtaken query

| id         | change                | request | why                                                                               | state | today |
| ---------- | --------------------- | ------- | --------------------------------------------------------------------------------- | ----- | ----- |
| palette-54 | type \| turn \| close | aborted | An answer to the text or the page before would be a false answer to this one.     | holds |       |
| palette-55 | return                | asked   | The text that comes back with its page asks again, because its answer never came. | holds |       |

## Asked text

| id         | writer                               | sent    | why                                                                                   | state | today |
| ---------- | ------------------------------------ | ------- | ------------------------------------------------------------------------------------- | ----- | ----- |
| palette-69 | show \| shortcut \| open \| comeback | instant | Nobody types the text a page starts on, so its rows can stand in the first frame.     | holds |       |
| palette-70 | person                               | delayed | The next key can still change typed text, so its query waits for the host's debounce. | holds |       |

## Answer lead

| id         | before                     | found | leads  | why                                                                  | state | today |
| ---------- | -------------------------- | ----- | ------ | -------------------------------------------------------------------- | ----- | ----- |
| palette-71 | loading \| failed \| retry | some  | match  | The best match leads an answer, whatever stood before it.            | holds |       |
| palette-72 | loading \| failed \| retry | zero  | pinned | A pinned row leads an answer that holds no match.                    | holds |       |
| palette-73 | choice                     |       | pinned | The row the person moved to while the query ran stays active for it. | holds |       |

## Pointer

| id         | pointer      | moved | marks | why                                                        | state | today |
| ---------- | ------------ | ----- | ----- | ---------------------------------------------------------- | ----- | ----- |
| palette-56 | mouse        | true  | yes   | A mouse that moves over an option makes it the active one. | holds |       |
| palette-57 | mouse        | false | no    | Rows that scroll under a resting mouse change nothing.     | holds |       |
| palette-58 | touch \| pen |       | no    | A finger or a pen on its way over the rows points at none. | holds |       |

## Claims

| id         | door    | claim | boots | chord | why                                                                       | state | today |
| ---------- | ------- | ----- | ----- | ----- | ------------------------------------------------------------------------- | ----- | ----- |
| palette-59 |         | free  | yes   | yes   | The first palette to ask for a key answers it.                            | holds |       |
| palette-60 | plugin  | taken | yes   | no    | A page's second palette opens by its button, and the error names the key. | holds |       |
| palette-61 | factory | taken | no    | no    | A factory call that asks for a key it cannot have throws.                 | holds |       |

## Room

| id         | view  | margin | footer | why                                                  | state | today |
| ---------- | ----- | ------ | ------ | ---------------------------------------------------- | ----- | ----- |
| palette-62 | short | zero   | hides  | A short view gives its height to the rows.           | holds |       |
| palette-63 | tall  | kept   | shows  | A tall view keeps the dialog as the author wrote it. | holds |       |

## Height

| id         | phase  | height  | why                                                                | state | today |
| ---------- | ------ | ------- | ------------------------------------------------------------------ | ----- | ----- |
| palette-64 | shown  | written | The dialog of a shown palette ends where the visual viewport ends. | holds |       |
| palette-65 | hidden | absent  | A hidden palette leaves the host as its author wrote it.           | holds |       |

## Open menu

| id         | phase  | stand   | menu   | why                                                                         | state | today |
| ---------- | ------ | ------- | ------ | --------------------------------------------------------------------------- | ----- | ----- |
| palette-66 | hidden | beside  | closes | A menu left open behind a palette would wait there with its focus.          | holds |       |
| palette-79 | hidden | wrapped | closes | The open toggle names its menu, so one that stands in a wrapper closes too. | holds |       |

## Tab stops

| id         | stop           | tab | why                                                       | state | today |
| ---------- | -------------- | --- | --------------------------------------------------------- | ----- | ----- |
| palette-67 | option         | no  | The arrows reach the options, so the Tab key passes them. | holds |       |
| palette-68 | field \| close | yes | The Tab key moves between the field and Close.            | holds |       |

## Page placeholder

| id         | place                        | given | marked | prompt    | why                                                           | state | today |
| ---------- | ---------------------------- | ----- | ------ | --------- | ------------------------------------------------------------- | ----- | ----- |
| palette-74 | opened                       | true  |        | target    | The words a script gives win over the container's.            | holds |       |
| palette-75 | opened                       | false | true   | container | A page shows the words its container carries.                 | holds |       |
| palette-76 | opened                       | false | false  | own       | A page with no words of its own leaves the field's own.       | holds |       |
| palette-77 | first \| closed \| destroyed |       |        | own       | Only an opened page writes the field, which then returns its. | holds |       |

## Prevented show

| id         | show      | active  | reports | why                                                                                           | state | today |
| ---------- | --------- | ------- | ------- | --------------------------------------------------------------------------------------------- | ----- | ----- |
| palette-19 | prevented | nothing | no      | A show another listener prevents fills no list, so nothing is active and nothing is reported. | holds |       |
