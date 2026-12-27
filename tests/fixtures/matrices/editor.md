# Editor

What each command of the rich text toolbar does to the text for each selection and each block, what one undo returns, and when a region shows its hint.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                                                               |
| --------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| command   | condition | bold, italic, heading, quote, or fence, the name behind the `--` of the pressed button                                                                                             |
| selection | condition | caret in a word, word, block for the whole text of one, triple for a selection that ends at the start of the next block, two for text of two blocks, or empty for a cleared region |
| context   | condition | plain, same where the text holds the format of the command, heading, quote, fence, loaded for a quote that holds a paragraph, or list                                              |
| lines     | condition | one, or several where a line break stands in the block                                                                                                                             |
| does      | outcome   | apply, remove, or refuse where the markup stays, with every other character and block as it was                                                                                    |
| undo      | outcome   | exact where one undo returns the markup before the step, or nothing after a step that changed none                                                                                 |
| button    | outcome   | off, on where it shows the format as held, or rests, before the press                                                                                                              |
| history   | condition | fresh before the first change, changed after one, or undone after that change left                                                                                                 |
| back      | outcome   | the Undo button: ready or rests                                                                                                                                                    |
| forth     | outcome   | the Redo button: ready or rests                                                                                                                                                    |
| clipboard | condition | markup beside its text, lines of text, or bare for a clipboard without text                                                                                                        |
| arrives   | outcome   | text where the characters arrive with no element of the markup, blocks where each line takes a block of its own, or nothing                                                        |
| return    | outcome   | exact where one undo returns the markup before the paste, or nothing after a paste that changed none                                                                               |
| content   | condition | what a region holds: break for the block that a browser leaves in a cleared region, word, heading for an empty heading, item for an empty list item, or quote for an empty quote   |
| hint      | outcome   | shown or gone                                                                                                                                                                      |

## Formats

| id       | command                   | selection | context                            | lines | does   | undo    | button | why                                                                                             | state | today |
| -------- | ------------------------- | --------- | ---------------------------------- | ----- | ------ | ------- | ------ | ----------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-1 | bold \| italic            |           | none same \| fence                 |       | apply  | exact   | off    | The mark takes the selected text, and at a caret the next character.                            | holds |       |
| editor-2 | bold \| italic            |           | same                               |       | remove | exact   | on     | A second press takes the mark off the selected text alone.                                      | holds |       |
| editor-3 | bold \| italic            |           | fence                              |       | refuse | nothing | rests  | Markdown holds no mark inside a fence, so a save would drop it.                                 | holds |       |
| editor-4 | heading \| quote \| fence | not two   | plain \| heading \| quote \| fence |       | apply  | exact   | off    | The whole block takes the format, whichever line holds the caret, and holds no block inside it. | holds |       |
| editor-5 | heading \| quote \| fence | not two   | same                               |       | remove | exact   | on     | A second press returns the paragraph.                                                           | holds |       |
| editor-6 | heading \| quote \| fence | two       |                                    |       | refuse | nothing | rests  | The browser joins two blocks into one.                                                          | holds |       |
| editor-7 | heading \| quote \| fence |           | list                               |       | refuse | nothing | rests  | The browser wraps the whole list in the block.                                                  | holds |       |
| editor-8 | heading \| quote \| fence |           | loaded                             |       | refuse | nothing | rests  | No command returns a block from inside a quote, so none changes one there.                      | holds |       |

## History

| id        | history | back  | forth | why                                                     | state | today |
| --------- | ------- | ----- | ----- | ------------------------------------------------------- | ----- | ----- |
| editor-9  | fresh   | rests | rests | The browser holds no step.                              | holds |       |
| editor-10 | changed | ready | rests | The last change can leave, and nothing waits to return. | holds |       |
| editor-11 | undone  | rests | ready | The change that left can return.                        | holds |       |

## Paste

| id        | clipboard | arrives | return  | why                                                         | state | today |
| --------- | --------- | ------- | ------- | ----------------------------------------------------------- | ----- | ----- |
| editor-12 | markup    | text    | exact   | A page's markup would bring its styles and its elements in. | holds |       |
| editor-13 | lines     | blocks  | exact   | Each line stands as it does when a person types it.         | holds |       |
| editor-14 | bare      | nothing | nothing | A picture alone brings no text, and the selection stays.    | holds |       |

## Hint

| id        | content          | hint  | why                                                                   | state | today |
| --------- | ---------------- | ----- | --------------------------------------------------------------------- | ----- | ----- |
| editor-15 | break \| heading | shown | No text stands there, and the block only holds the line of the caret. | holds |       |
| editor-16 | word             | gone  | The text takes the place of the hint.                                 | holds |       |
| editor-17 | item \| quote    | gone  | The bullet or the edge shows the block that the person chose.         | holds |       |
