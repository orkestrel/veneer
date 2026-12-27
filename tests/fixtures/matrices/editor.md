# Editor

What each command of the rich text toolbar does to the text for each selection and each block, what one undo returns, and when a region shows its hint.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| command   | condition | bold, italic, code, link, unlink, heading, quote, fence, list, or ordered, the name behind the `--` of the pressed button                                                                                                                                                                                                                                                                                                 |
| selection | condition | caret in a word, word, block for the whole text of one, triple for a selection that ends at the start of the next block, two for text of two blocks, or empty for a cleared region                                                                                                                                                                                                                                        |
| context   | condition | plain, same where the text holds the format of the command, heading, quote, fence, loaded for a quote that holds a paragraph, list, other for the other kind of list, part for an item before a paragraph, mixed for an item of the other kind before a paragraph, blocked for a paragraph before a fence, coded for text in `code`, split for a word before `code`, or loud for a heading whose own weight reads as bold |
| lines     | condition | one, or several where a line break stands in the block                                                                                                                                                                                                                                                                                                                                                                    |
| does      | outcome   | apply, remove, replace where another format of its kind leaves, or refuse where the markup stays, with every other character and block as it was                                                                                                                                                                                                                                                                          |
| undo      | outcome   | exact where one undo returns the markup before the step, or nothing after a step that changed none                                                                                                                                                                                                                                                                                                                        |
| button    | outcome   | off, on where it shows the format as held, or rests, before the press                                                                                                                                                                                                                                                                                                                                                     |
| history   | condition | fresh before the first change, changed after one, undone after that change left, or other after a change in another field of the page                                                                                                                                                                                                                                                                                     |
| back      | outcome   | the Undo button: ready or rests                                                                                                                                                                                                                                                                                                                                                                                           |
| forth     | outcome   | the Redo button: ready or rests                                                                                                                                                                                                                                                                                                                                                                                           |
| clipboard | condition | markup beside its text, lines of text, or bare for a clipboard without text                                                                                                                                                                                                                                                                                                                                               |
| arrives   | outcome   | text where the characters arrive with no element of the markup, blocks where each line takes a block of its own, or nothing                                                                                                                                                                                                                                                                                               |
| return    | outcome   | exact where one undo returns the markup before the paste, or nothing after a paste that changed none                                                                                                                                                                                                                                                                                                                      |
| content   | condition | what a region holds: break for the block that a browser leaves in a cleared region, word, heading for an empty heading, item for an empty list item, quote or fence for an empty one, or several for two empty paragraphs                                                                                                                                                                                                 |
| hint      | outcome   | shown or gone                                                                                                                                                                                                                                                                                                                                                                                                             |
| address   | condition | web, mail, phone, or place for an address that a link takes, script for one that runs code, document for a `data:` address in capitals, split for a script with a tab inside its scheme, other for `blob:`, blank for an empty field, or absent for a command without a field                                                                                                                                             |
| mode      | condition | open, locked for a region that takes no edit, readonly or disabled for its control, fieldset for a disabled `fieldset` around it, composing while a keyboard composes a word, crossing for a selection with one end outside the region, or prevented by a listener                                                                                                                                                        |
| node      | condition | the element that a page brings: a block, a mark for `em`, code, link, synonym for `i`, unlisted for a `span`, unsafe for a link that runs code, wrapper for a `div`, a table, a refused `style`, a picture, bare text, or same for a mark in its own kind                                                                                                                                                                 |
| runs      | outcome   | yes, or no where the markup stays                                                                                                                                                                                                                                                                                                                                                                                         |
| shows     | outcome   | the button of the command: ready or rests                                                                                                                                                                                                                                                                                                                                                                                 |
| links     | outcome   | yes, or no where the markup stays                                                                                                                                                                                                                                                                                                                                                                                         |
| parent    | condition | where the element stands: region, paragraph, item, quote for one that holds a paragraph, fence for one that holds other text too, bare for one that holds nothing else, mark for `strong`, code, or link                                                                                                                                                                                                                  |
| becomes   | outcome   | keep, rename for another element in its place, unwrap where its text stays in the line of the parent, wrap for a paragraph of its own, lift for its own element beside the parent, or drop with its text                                                                                                                                                                                                                  |
| attribute | condition | address for the `href` of a link, script, document, or split for one that the `address` column names, locked for `contenteditable="false"`, or another attribute of the element                                                                                                                                                                                                                                           |
| stays     | outcome   | yes or no                                                                                                                                                                                                                                                                                                                                                                                                                 |
| step      | condition | what a person types: words, lines with Enter between them, moved for words before and after a moved caret, or corrected for words, a deletion, and words                                                                                                                                                                                                                                                                  |
| takes     | outcome   | whole where one Undo of the keyboard returns the markup before the first letter, or last where it returns the one before the last part                                                                                                                                                                                                                                                                                    |
| place     | condition | open or fence for the block that holds the caret, or a value of the `mode` column                                                                                                                                                                                                                                                                                                                                         |
| pastes    | outcome   | yes, or no where the markup stays                                                                                                                                                                                                                                                                                                                                                                                         |
| lock      | condition | open, readonly or disabled for the control, or fieldset for a disabled `fieldset` around it                                                                                                                                                                                                                                                                                                                               |
| types     | outcome   | yes where a letter of the keyboard arrives, or no                                                                                                                                                                                                                                                                                                                                                                         |
| tab       | outcome   | yes where the region is a stop of the Tab key, or no                                                                                                                                                                                                                                                                                                                                                                      |
| says      | outcome   | nothing, readonly for `aria-readonly`, or disabled for `aria-disabled`                                                                                                                                                                                                                                                                                                                                                    |
| path      | condition | letter, paste, cut, undo, redo, command, or composing for the step that changed the region, reset for a reset of the form, or write for a value of the page before `refresh()`                                                                                                                                                                                                                                            |
| control   | outcome   | region where the control holds the value of the region, or lawful where it holds the lawful form of the value that the page wrote                                                                                                                                                                                                                                                                                         |

## Formats

| id        | command                   | selection | context                                     | lines | does   | undo    | button | why                                                                                              | state | today |
| --------- | ------------------------- | --------- | ------------------------------------------- | ----- | ------ | ------- | ------ | ------------------------------------------------------------------------------------------------ | ----- | ----- |
| editor-1  | bold \| italic            |           | none same \| fence \| coded \| loud         |       | apply  | exact   | off    | The mark takes the selected text, and at a caret the next character.                             | holds |       |
| editor-66 | bold \| italic            |           | coded                                       |       | refuse | nothing | rests  | Code takes a mark around it alone, and the selected text cannot say where that mark ends.        | holds |       |
| editor-67 | bold                      |           | loud                                        |       | refuse | nothing | rests  | The browser reads the heading as bold and writes the opposite style, which the markup law drops. | holds |       |
| editor-68 | italic                    |           | loud                                        |       | apply  | exact   | off    | The weight of a heading says nothing of its slant.                                               | holds |       |
| editor-2  | bold \| italic            |           | same                                        |       | remove | exact   | on     | A second press takes the mark off the selected text alone.                                       | holds |       |
| editor-3  | bold \| italic            |           | fence                                       |       | refuse | nothing | rests  | Markdown holds no mark inside a fence, so a save would drop it.                                  | holds |       |
| editor-4  | heading \| quote \| fence | not two   | plain \| heading \| quote \| fence \| coded |       | apply  | exact   | off    | The whole block takes the format, whichever line holds the caret, and holds no block inside it.  | holds |       |
| editor-5  | heading \| quote \| fence | not two   | same                                        |       | remove | exact   | on     | A second press returns the paragraph.                                                            | holds |       |
| editor-6  | heading \| quote \| fence | two       |                                             |       | refuse | nothing | rests  | The browser joins two blocks into one.                                                           | holds |       |
| editor-7  | heading \| quote \| fence |           | list                                        |       | refuse | nothing | rests  | The browser wraps the whole list in the block.                                                   | holds |       |
| editor-8  | heading \| quote \| fence |           | loaded                                      |       | refuse | nothing | rests  | No command returns a block from inside a quote, so none changes one there.                       | holds |       |

## History

| id        | history | back  | forth | why                                                                    | state | today |
| --------- | ------- | ----- | ----- | ---------------------------------------------------------------------- | ----- | ----- |
| editor-9  | fresh   | rests | rests | The browser holds no step.                                             | holds |       |
| editor-10 | changed | ready | rests | The last change can leave, and nothing waits to return.                | holds |       |
| editor-11 | undone  | rests | ready | The change that left can return.                                       | holds |       |
| editor-69 | other   | rests | rests | The page has one history, and its last step stands outside the region. | holds |       |

## Runs

| id        | step               | takes | why                                                                                | state | today |
| --------- | ------------------ | ----- | ---------------------------------------------------------------------------------- | ----- | ----- |
| editor-70 | words \| lines     | whole | One Undo takes the words that a person types in one go, as the browser does alone. | holds |       |
| editor-71 | moved \| corrected | last  | A moved caret and a turn from typing to deleting each start a step.                | holds |       |

## Paste

| id        | clipboard | arrives | return  | why                                                         | state | today |
| --------- | --------- | ------- | ------- | ----------------------------------------------------------- | ----- | ----- |
| editor-12 | markup    | text    | exact   | A page's markup would bring its styles and its elements in. | holds |       |
| editor-13 | lines     | blocks  | exact   | Each line stands as it does when a person types it.         | holds |       |
| editor-14 | bare      | nothing | nothing | A picture alone brings no text, and the selection stays.    | holds |       |

## Paste places

| id        | place                                      | pastes | why                                                                      | state | today |
| --------- | ------------------------------------------ | ------ | ------------------------------------------------------------------------ | ----- | ----- |
| editor-72 | open \| fence                              | yes    | The region takes the text of the clipboard, and a fence stays one fence. | holds |       |
| editor-73 | locked \| readonly \| disabled \| fieldset | no     | The region takes no edit.                                                | holds |       |
| editor-74 | composing                                  | no     | A write ends the word that the keyboard composes.                        | holds |       |
| editor-75 | crossing                                   | no     | One end of the selection stands outside the region.                      | holds |       |

## Hint

| id        | content                | hint  | why                                                                    | state | today |
| --------- | ---------------------- | ----- | ---------------------------------------------------------------------- | ----- | ----- |
| editor-15 | break \| heading       | shown | No text stands there, and the block only holds the line of the caret.  | holds |       |
| editor-16 | word                   | gone  | The text takes the place of the hint.                                  | holds |       |
| editor-17 | item \| quote \| fence | gone  | The bullet or the edge shows the block that the person chose.          | holds |       |
| editor-76 | several                | gone  | The hint stands on the first line, and the caret can stand on another. | holds |       |

## Lists

| id        | command         | selection | context                   | does    | undo    | button | why                                                                                 | state | today |
| --------- | --------------- | --------- | ------------------------- | ------- | ------- | ------ | ----------------------------------------------------------------------------------- | ----- | ----- |
| editor-18 | list \| ordered |           | plain \| heading \| coded | apply   | exact   | off    | Each paragraph or heading that the selection touches takes an item.                 | holds |       |
| editor-19 | list \| ordered |           | same                      | remove  | exact   | on     | Each item returns to a paragraph of the region, and the rest of its list stands on. | holds |       |
| editor-20 | list \| ordered |           | other                     | replace | exact   | off    | The item keeps its depth and changes its list.                                      | holds |       |
| editor-21 | list \| ordered |           | quote \| loaded \| fence  | refuse  | nothing | rests  | A quote and a fence hold no list under the markup law.                              | holds |       |
| editor-22 | list \| ordered | two       | part                      | apply   | exact   | off    | A selection that stands in the list in part goes into it whole.                     | holds |       |
| editor-77 | list \| ordered | two       | mixed                     | apply   | exact   | off    | The item changes its list, and the paragraph after it goes in.                      | holds |       |
| editor-78 | list \| ordered | two       | blocked                   | refuse  | nothing | rests  | One of the two blocks is a fence, and it holds no list.                             | holds |       |

## Code and links

| id        | command | selection                      | context                                     | does    | undo    | button | why                                                                                            | state | today |
| --------- | ------- | ------------------------------ | ------------------------------------------- | ------- | ------- | ------ | ---------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-23 | code    | caret \| empty                 | plain \| heading \| quote \| loaded \| list | refuse  | nothing | rests  | A caret holds no text that code can take, and the browser drops an empty `code`.               | holds |       |
| editor-24 | code    | word \| block \| triple        | plain \| heading \| quote \| loaded \| list | apply   | exact   | off    | The selected text alone takes the mark.                                                        | holds |       |
| editor-25 | code    | not two                        | same                                        | remove  | exact   | on     | The whole `code` around the selection leaves, and its text stays.                              | holds |       |
| editor-26 | code    | two                            |                                             | refuse  | nothing | rests  | Code marks words of one line, and a fence holds more.                                          | holds |       |
| editor-27 | code    | not two                        | fence                                       | refuse  | nothing | rests  | The whole fence is code.                                                                       | holds |       |
| editor-28 | link    | caret \| empty                 | plain \| heading \| quote \| loaded \| list | refuse  | nothing | rests  | The browser writes the address as the text of the link at a caret.                             | holds |       |
| editor-29 | link    | word \| block \| triple \| two | plain \| heading \| quote \| loaded \| list | apply   | exact   | off    | The selected text of each block takes the link.                                                | holds |       |
| editor-62 | link    | two                            | same                                        | replace | exact   | off    | Two links hold the text, so no one address shows, and each whole link takes the other one.     | holds |       |
| editor-30 | link    | not two                        | same                                        | replace | exact   | on     | The whole link takes the other address, wherever the selection stands in it.                   | holds |       |
| editor-31 | link    |                                | fence                                       | refuse  | nothing | rests  | A fence holds text alone.                                                                      | holds |       |
| editor-64 | link    | caret                          | coded                                       | refuse  | nothing | rests  | A caret holds no text that a link can take.                                                    | holds |       |
| editor-65 | link    | word \| block \| triple \| two | coded                                       | apply   | exact   | off    | Code holds no link, so the link takes the whole `code` around the text.                        | holds |       |
| editor-79 | link    | word \| two                    | split                                       | apply   | exact   | off    | The selection starts before the `code` and ends inside it, and the link takes the whole of it. | holds |       |
| editor-32 | unlink  |                                | not same                                    | refuse  | nothing | rests  | No link holds the selection.                                                                   | holds |       |
| editor-33 | unlink  | not two                        | same                                        | remove  | exact   | off    | The whole link leaves, and its text stays.                                                     | holds |       |
| editor-63 | unlink  | two                            | same                                        | refuse  | nothing | rests  | No one link holds the selection.                                                               | holds |       |

## Address

| id        | address                       | links | why                                                                                                               | state | today |
| --------- | ----------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-34 | web \| mail \| phone \| place | yes   | The scheme is `http:`, `https:`, `mailto:`, or `tel:`, or the address has none.                                   | holds |       |
| editor-35 | script \| blank \| absent     | no    | A script runs on a press, and a link without an address goes nowhere.                                             | holds |       |
| editor-80 | document \| split \| other    | no    | Every other scheme can open a page or a program that no reader expects, in any letter case and with a tab inside. | holds |       |

## Modes

| id        | mode                                       | runs | shows | why                                                                                                               | state | today |
| --------- | ------------------------------------------ | ---- | ----- | ----------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-36 | open                                       | yes  | ready | The person can write there.                                                                                       | holds |       |
| editor-37 | locked \| readonly \| disabled \| fieldset | no   | rests | The region or its control takes no edit.                                                                          | holds |       |
| editor-38 | composing                                  | no   | ready | A write ends the word that the keyboard composes.                                                                 | holds |       |
| editor-39 | prevented                                  | no   | ready | A listener of the page prevented the command.                                                                     | holds |       |
| editor-81 | crossing                                   | no   | rests | One end of the selection stands outside the region, so no text of the region is the one that the person selected. | holds |       |

## Locks

| id        | lock                 | types | tab | says     | why                                                 | state | today |
| --------- | -------------------- | ----- | --- | -------- | --------------------------------------------------- | ----- | ----- |
| editor-82 | open                 | yes   | yes | nothing  | The person writes there.                            | holds |       |
| editor-83 | readonly             | no    | yes | readonly | The text stays in reach for a selection and a copy. | holds |       |
| editor-84 | disabled \| fieldset | no    | no  | disabled | The form leaves the value out.                      | holds |       |

## Control

| id        | path                                                           | control | why                                                                                      | state | today |
| --------- | -------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------- | ----- | ----- |
| editor-85 | letter \| paste \| cut \| undo \| redo \| command \| composing | region  | A check of the form and a reader of the control find the words that stand in the region. | holds |       |
| editor-86 | reset \| write                                                 | lawful  | The control takes the markup law that the region shows.                                  | holds |       |

## Law

| id        | node                                                                 | parent                                       | becomes | why                                                                                    | state | today |
| --------- | -------------------------------------------------------------------- | -------------------------------------------- | ------- | -------------------------------------------------------------------------------------- | ----- | ----- |
| editor-40 | refused \| picture                                                   |                                              | drop    | Its content is no text of the document.                                                | holds |       |
| editor-41 | paragraph \| heading \| list \| quote \| fence                       | region                                       | keep    | Each is a block of the law.                                                            | holds |       |
| editor-42 | paragraph \| heading \| list \| quote \| fence                       | paragraph \| mark \| code \| link            | lift    | A paragraph and a mark hold no block, so the block stands beside what is left of them. | holds |       |
| editor-43 | mark \| code \| link                                                 | region                                       | keep    | The mark stays on its text, which takes a paragraph.                                   | holds |       |
| editor-44 | synonym                                                              | none fence \| code                           | rename  | One name stands for one mark.                                                          | holds |       |
| editor-45 | text \| unlisted \| unsafe                                           | region \| quote                              | wrap    | Text stands in a paragraph, and the element around it leaves.                          | holds |       |
| editor-46 | wrapper \| table                                                     | none item \| fence                           | wrap    | Each block of a page and each cell takes a paragraph.                                  | holds |       |
| editor-47 | text \| unlisted \| unsafe                                           | none region \| quote                         | unwrap  | The element leaves, and its text stays in the line.                                    | holds |       |
| editor-87 | code                                                                 | bare                                         | keep    | A page writes a fence as one `code` in a `pre`.                                        | holds |       |
| editor-88 | mark \| link                                                         | bare                                         | unwrap  | A fence holds text alone.                                                              | holds |       |
| editor-48 | mark \| code \| link                                                 | none region \| fence \| code \| same \| bare | keep    | A line holds each mark.                                                                | holds |       |
| editor-49 | mark \| code \| link                                                 | fence \| code                                | unwrap  | Code holds text and no mark.                                                           | holds |       |
| editor-50 | same                                                                 | mark \| code \| link                         | unwrap  | A mark inside its own kind says nothing more.                                          | holds |       |
| editor-51 | list                                                                 | item                                         | keep    | An item holds the lists under it.                                                      | holds |       |
| editor-52 | paragraph \| heading \| quote \| wrapper \| table                    | item                                         | unwrap  | An item holds one line and its lists, so the text takes a line break.                  | holds |       |
| editor-53 | fence                                                                | item                                         | rename  | The text of the fence takes `code`, which a line holds.                                | holds |       |
| editor-54 | paragraph                                                            | quote                                        | keep    | A quote holds paragraphs.                                                              | holds |       |
| editor-55 | heading \| list \| fence                                             | quote                                        | lift    | A quote holds paragraphs alone, so the block stands beside it.                         | holds |       |
| editor-56 | quote                                                                | quote                                        | unwrap  | A quote holds no quote, and the paragraph inside stays.                                | holds |       |
| editor-57 | paragraph \| heading \| list \| quote \| wrapper \| table \| synonym | fence                                        | unwrap  | A fence holds text alone.                                                              | holds |       |
| editor-58 | fence                                                                | fence                                        | unwrap  | A fence holds text alone.                                                              | holds |       |
| editor-59 | synonym                                                              | code                                         | unwrap  | Code holds text and no mark.                                                           | holds |       |

## Attributes

| id        | attribute                                                                         | stays | why                                                                                                       | state | today |
| --------- | --------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-60 | address                                                                           | yes   | A link carries its address.                                                                               | holds |       |
| editor-61 | script \| document \| split \| style \| class \| id \| handler \| target \| title | no    | Each says how a page looks or runs, and the document holds text.                                          | holds |       |
| editor-89 | locked                                                                            | no    | The document holds no part that a person cannot edit, so the text of the part stands on without its lock. | holds |       |
