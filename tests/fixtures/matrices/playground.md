# Playground

Which phase the source of one example is in after each key, pause, Reset, and teardown, what its controls say, enable, show in color, run, and copy, and when its script stands beside it.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                                                                                        |
| ------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| from    | condition | authored, waiting, edited, faulty, or destroyed, read from the pause, the edit the example holds, and its last update                                                       |
| event   | condition | type for an `input` of the editor, settle for the end of `PLAYGROUND_PAUSE`, reset for a press of Reset, or destroy                                                         |
| text    | condition | the text of the editor: same as the authored source, clean for another complete one, or fault where `inspectSource` names a tag                                             |
| held    | condition | whether the example holds an edit, so the authored nodes stand aside                                                                                                        |
| finding | condition | the first that applies to an update: removed, tag, id, class, style, page for lines or hooks that only the page runs, or nothing; unread where the pause updates no example |
| view    | condition | unopened, open, or closed for the panel, or away for an open panel on a screen that is hidden                                                                               |
| script  | condition | whether the markup that the example shows needs a script                                                                                                                    |
| button  | condition | code for a copy of the markup, or script for a copy of the script                                                                                                           |
| to      | outcome   | authored, waiting, edited, faulty, or destroyed                                                                                                                             |
| words   | outcome   | invitation, standing for the words before the event, updated, off, refused, tag, id, class, style, fault, or back                                                           |
| reset   | outcome   | enabled or disabled, the Reset button                                                                                                                                       |
| runs    | outcome   | nodes for the authored nodes, or scope for the edit in a scope of its own                                                                                                   |
| copies  | outcome   | authored for the authored source, typed for the text of the editor, each with its long values, or running for the script of the markup that the example shows               |
| ink     | outcome   | empty for a layer with no text, or current for the tokens of the text of the editor                                                                                         |
| parts   | outcome   | empty for a panel that never opened, html for the editor alone with no label, or both for the two labels and the block of the script                                        |
| title   | outcome   | shown or hidden, the copy button of the title row                                                                                                                           |
| holder  | condition | the button or the block that holds the focus: title, html, or script                                                                                                        |
| change  | condition | open for a panel that opens on a script, come for an update that brings the script, or leave for one that takes it away                                                     |
| focus   | outcome   | html or title, the copy button that takes the focus                                                                                                                         |
| first   | condition | the finding that stands earlier in an update with two findings: removed, tag, id, class, style, or page                                                                     |
| second  | condition | the finding that stands later in an update with two findings: removed, tag, id, class, style, or page                                                                       |
| leads   | outcome   | first or second, whichever finding the state line names                                                                                                                     |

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
| playground-22 | settle  |          |       | removed | refused    | A dropped script or handler outranks every other finding.                | holds |       |
| playground-23 | settle  |          |       | id      | id         | The words name an id that repeats or an attribute that names no element. | holds |       |
| playground-43 | settle  |          |       | tag     | tag        | The words name an element that the browser moves or drops, and its line. | holds |       |
| playground-44 | settle  |          |       | class   | class      | The words name a class that no sheet of Bootstrap or Veneer has.         | holds |       |
| playground-45 | settle  |          |       | style   | style      | The words name a style declaration that the browser refuses.             | holds |       |
| playground-24 | reset   | same     | false |         | standing   | Reset is off while nothing differs.                                      | holds |       |
| playground-25 | reset   | same     | true  |         | back       | The words say that the authored nodes stand again.                       | holds |       |
| playground-26 | reset   | not same |       |         | back       | The words say that the authored nodes stand again.                       | holds |       |
| playground-27 | destroy |          |       |         | standing   | Teardown writes nothing to a page that goes away.                        | holds |       |

## Controls

| id            | text     | held  | reset    | runs  | why                                                                               | state | today |
| ------------- | -------- | ----- | -------- | ----- | --------------------------------------------------------------------------------- | ----- | ----- |
| playground-28 | same     | false | disabled | nodes | Nothing differs, so Reset has nothing to return.                                  | holds |       |
| playground-29 | same     | true  | enabled  | scope | A held edit needs a way back, whatever the editor says.                           | holds |       |
| playground-30 | not same | false | enabled  | nodes | A text that waits or has a fault leaves the authored nodes and still needs Reset. | holds |       |
| playground-31 | not same | true  | enabled  | scope | A held edit runs until the next update or Reset.                                  | holds |       |

## Color

| id            | view         | ink     | why                                                                                   | state | today |
| ------------- | ------------ | ------- | ------------------------------------------------------------------------------------- | ----- | ----- |
| playground-32 | unopened     | empty   | The editor joins the page on the first opening, so a closed example lays out nothing. | holds |       |
| playground-33 | not unopened | current | The text of the editor is transparent, so the color follows each key and Reset.       | holds |       |

## Script part

| id            | script | view         | parts | title  | why                                                                                       | state | today |
| ------------- | ------ | ------------ | ----- | ------ | ----------------------------------------------------------------------------------------- | ----- | ----- |
| playground-34 | false  | not unopened | html  | shown  | An example that the stylesheets alone run shows no label and no empty block.              | holds |       |
| playground-35 | true   | open \| away | both  | hidden | The button of the HTML label copies the same text one row lower, so the title keeps none. | holds |       |
| playground-39 | true   | closed       | both  | shown  | The labels fold away with the panel, so the title copies the code again.                  | holds |       |
| playground-40 |        | unopened     | empty | shown  | The parts join the page on the first opening, so the title alone copies the code.         | holds |       |

## Copy

| id            | text     | button | copies   | why                                                          | state | today |
| ------------- | -------- | ------ | -------- | ------------------------------------------------------------ | ----- | ----- |
| playground-36 | same     | code   | authored | The copy holds each long value that the editor folds.        | holds |       |
| playground-37 | not same | code   | typed    | The copy follows each key, ahead of the update.              | holds |       |
| playground-38 |          | script | running  | The script follows the result that stands, and not each key. | holds |       |

## Focus

| id            | holder         | change       | focus | why                                                                             | state | today |
| ------------- | -------------- | ------------ | ----- | ------------------------------------------------------------------------------- | ----- | ----- |
| playground-41 | title          | open \| come | html  | The title button leaves, and the HTML label holds the button for the same text. | holds |       |
| playground-42 | html \| script | leave        | title | The labels leave, and the title button is the one copy that stays.              | holds |       |

## Finding order

| id            | first   | second                                 | leads  | why                                                                                      | state | today |
| ------------- | ------- | -------------------------------------- | ------ | ---------------------------------------------------------------------------------------- | ----- | ----- |
| playground-46 | removed | tag \| id \| class \| style \| page    | first  | A dropped script or handler outranks every other finding.                                | holds |       |
| playground-47 | tag     | removed                                | second | A dropped script or handler outranks a moved or dropped element.                         | holds |       |
| playground-48 | tag     | id \| class \| style \| page           | first  | A moved or dropped element outranks an id, a class, a style, and the off-page note.      | holds |       |
| playground-49 | id      | removed \| tag                         | second | A dropped script or handler and a moved or dropped element each outrank a stray id.      | holds |       |
| playground-50 | id      | class \| style \| page                 | first  | A stray id outranks an unknown class, a refused style, and the off-page note.            | holds |       |
| playground-51 | class   | removed \| tag \| id                   | second | A dropped script or handler, a moved or dropped element, and a stray id outrank a class. | holds |       |
| playground-52 | class   | style \| page                          | first  | An unknown class outranks a refused style and the off-page note.                         | holds |       |
| playground-53 | style   | removed \| tag \| id \| class          | second | A dropped script or handler, a stray tag, a stray id, and a stray class outrank a style. | holds |       |
| playground-54 | style   | page                                   | first  | A refused style outranks the off-page note.                                              | holds |       |
| playground-55 | page    | removed \| tag \| id \| class \| style | second | Every finding of the markup outranks the off-page note.                                  | holds |       |
