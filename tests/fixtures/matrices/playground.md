# Playground

Which phase the source of one example is in after each key, pause, Reset, and teardown, and what its controls say, enable, show in color, run, and copy.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                                                         |
| ------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| from    | condition | authored, waiting, edited, faulty, or destroyed, read from the pause, the edit the example holds, and its last update                        |
| event   | condition | type for an `input` of the editor, settle for the end of `PLAYGROUND_PAUSE`, reset for a press of Reset, or destroy                          |
| text    | condition | the text of the editor: same as the authored source, clean for another complete one, or fault where `inspectSource` names a tag              |
| held    | condition | whether the example holds an edit, so the authored nodes stand aside                                                                         |
| finding | condition | the first that applies to an update: removed, stray for an id, page for a page script, or nothing; unread where the pause updates no example |
| view    | condition | unopened, open, or closed for the panel, or away for a screen that is hidden                                                                 |
| to      | outcome   | authored, waiting, edited, faulty, or destroyed                                                                                              |
| words   | outcome   | invitation, standing for the words before the event, updated, off, refused, stray, fault, or back                                            |
| reset   | outcome   | enabled or disabled, the Reset button                                                                                                        |
| runs    | outcome   | nodes for the authored nodes, or scope for the edit in a scope of its own                                                                    |
| copies  | outcome   | authored for the authored source, or typed for the text of the editor, each with its long values                                             |
| ink     | outcome   | empty for a layer with no text, or current for the tokens of the text of the editor                                                          |

## Lifecycle transitions

| id            | from          | event   | text     | held  | to        | why                                                                                       | state | today |
| ------------- | ------------- | ------- | -------- | ----- | --------- | ----------------------------------------------------------------------------------------- | ----- | ----- |
| playground-1  | not destroyed | type    |          |       | waiting   | Each key starts the pause again, so the example follows the last one.                     | holds |       |
| playground-2  | waiting       | settle  | same     | false | authored  | A change that a person takes back is no edit, so the authored nodes keep their listeners. | holds |       |
| playground-3  | waiting       | settle  | same     | true  | edited    | The authored text in a held example runs as an edit until Reset.                          | holds |       |
| playground-4  | waiting       | settle  | clean    |       | edited    | A complete text replaces what the example shows.                                          | holds |       |
| playground-5  | waiting       | settle  | fault    |       | faulty    | A half-typed tag leaves the last result in place.                                         | holds |       |
| playground-6  | authored      | settle  |          |       | authored  | No pause runs in a settled phase.                                                         | holds |       |
| playground-7  | edited        | settle  |          |       | edited    | No pause runs in a settled phase.                                                         | holds |       |
| playground-8  | faulty        | settle  |          |       | faulty    | No pause runs in a settled phase.                                                         | holds |       |
| playground-9  | waiting       | reset   | same     | false | waiting   | Reset is off while nothing differs, so the pause ends by itself.                          | holds |       |
| playground-10 | waiting       | reset   | not same |       | authored  | Reset ends the pause and returns the authored nodes.                                      | holds |       |
| playground-11 | waiting       | reset   | same     | true  | authored  | Reset ends the pause and returns the authored nodes.                                      | holds |       |
| playground-12 | authored      | reset   |          |       | authored  | Reset is off while nothing differs.                                                       | holds |       |
| playground-13 | edited        | reset   |          |       | authored  | Reset ends the scope of the edit and returns the authored nodes.                          | holds |       |
| playground-14 | faulty        | reset   |          |       | authored  | Reset drops the half-typed text, and a held edit with it.                                 | holds |       |
| playground-15 | not destroyed | destroy |          |       | destroyed | Teardown ends the pause and the scope of every edit.                                      | holds |       |
| playground-16 | destroyed     |         |          |       | destroyed | A destroyed playground answers nothing.                                                   | holds |       |

## State line

| id            | event   | text     | held  | finding | words      | why                                                                      | state | today |
| ------------- | ------- | -------- | ----- | ------- | ---------- | ------------------------------------------------------------------------ | ----- | ----- |
| playground-17 | type    |          |       |         | standing   | The words change at an update and not at a key, so they do not flash.    | holds |       |
| playground-18 | settle  | same     | false | unread  | invitation | A text that a person takes back reads as before the first key.           | holds |       |
| playground-19 | settle  | fault    |       | unread  | fault      | The words name the tag, its line, and the result that stays.             | holds |       |
| playground-20 | settle  |          |       | nothing | updated    | The example took the edit whole.                                         | holds |       |
| playground-21 | settle  |          |       | page    | off        | A page script holds the authored nodes, so it does not reach the edit.   | holds |       |
| playground-22 | settle  |          |       | removed | refused    | A dropped script or handler outranks an absent id and a page script.     | holds |       |
| playground-23 | settle  |          |       | stray   | stray      | The words name an id that repeats or an attribute that names no element. | holds |       |
| playground-24 | reset   | same     | false |         | standing   | Reset is off while nothing differs.                                      | holds |       |
| playground-25 | reset   | same     | true  |         | back       | The words say that the authored nodes stand again.                       | holds |       |
| playground-26 | reset   | not same |       |         | back       | The words say that the authored nodes stand again.                       | holds |       |
| playground-27 | destroy |          |       |         | standing   | Teardown writes nothing to a page that goes away.                        | holds |       |

## Controls

| id            | text     | held  | reset    | runs  | copies   | why                                                                               | state | today |
| ------------- | -------- | ----- | -------- | ----- | -------- | --------------------------------------------------------------------------------- | ----- | ----- |
| playground-28 | same     | false | disabled | nodes | authored | Nothing differs, so Reset has nothing to return.                                  | holds |       |
| playground-29 | same     | true  | enabled  | scope | authored | A held edit needs a way back, whatever the editor says.                           | holds |       |
| playground-30 | not same | false | enabled  | nodes | typed    | A text that waits or has a fault leaves the authored nodes and still needs Reset. | holds |       |
| playground-31 | not same | true  | enabled  | scope | typed    | The copy follows each key, ahead of the update.                                   | holds |       |

## Color

| id            | view         | ink     | why                                                                                   | state | today |
| ------------- | ------------ | ------- | ------------------------------------------------------------------------------------- | ----- | ----- |
| playground-32 | unopened     | empty   | The editor joins the page on the first opening, so a closed example lays out nothing. | holds |       |
| playground-33 | not unopened | current | The text of the editor is transparent, so the color follows each key and Reset.       | holds |       |
