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
| arrives   | outcome   | marked where the words arrive with their marks and no style, blocks where each line takes a block of its own, or nothing                                                                                                                                                                                                                                                                                                  |
| return    | outcome   | exact where one undo returns the markup before the paste, or nothing after a paste that changed none                                                                                                                                                                                                                                                                                                                      |
| content   | condition | what a region holds: break for the block that a browser leaves in a cleared region, word, heading for an empty heading, item for an empty list item, quote or fence for an empty one, or several for two empty paragraphs                                                                                                                                                                                                 |
| hint      | outcome   | shown or gone                                                                                                                                                                                                                                                                                                                                                                                                             |
| address   | condition | web, mail, phone, place, or path for an address that a link takes, script for one that runs code, document for a `data:` address in capitals, split for a script with a tab inside its scheme, other for `blob:`, blank for an empty field, or absent for a command without a field                                                                                                                                       |
| mode      | condition | open, locked for a region that takes no edit, readonly or disabled for its control, fieldset for a disabled `fieldset` around it, composed while a keyboard composes a word, crossed for a selection with one end outside the region, or prevented by a listener                                                                                                                                                          |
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
| path      | condition | letter, paste, cut, undo, redo, command, or composing for the step that changed the region, reset for a reset of the form, bound for a reset handled by a form binding, prevented for a reset prevented by the page, or write for a value of the page before `refresh()`                                                                                                                                                  |
| control   | outcome   | region where the control holds the value of the region, or lawful where it holds the lawful form of the value that the page wrote                                                                                                                                                                                                                                                                                         |
| spans     | condition | inside where one quote holds each selected line, pair for lines in two quotes, or edge for a line in a quote and one beside it                                                                                                                                                                                                                                                                                            |
| line      | condition | what the selection holds beside a list that starts at 3: its first item, a later item, all of them, before for the paragraph in front of it, or behind for the one after it                                                                                                                                                                                                                                               |
| counts    | outcome   | kept where the list still starts at 3, or gone; one undo returns the markup before either                                                                                                                                                                                                                                                                                                                                 |
| start     | condition | the `start` of a list: three, zero, one, negative, fraction, word, long for ten digits, or unordered for 3 on a `ul`                                                                                                                                                                                                                                                                                                      |
| carrier   | condition | what wears the class: fence for the one `code` in a `pre`, tail for a `code` with text behind it in the `pre`, block for the `pre`, or phrase for `code` in a line                                                                                                                                                                                                                                                        |
| token     | condition | the class: language, several for a language between two other names, foreign for `language-` without a name, or absent                                                                                                                                                                                                                                                                                                    |
| meta      | condition | `data-meta`: word, blank, or absent                                                                                                                                                                                                                                                                                                                                                                                       |
| writes    | outcome   | both for the class and `data-meta`, language for the class alone, or nothing                                                                                                                                                                                                                                                                                                                                              |
| quoted    | outcome   | free where the button is on and the quote leaves its paragraphs in its place, which one undo takes back, or held where it rests and the markup stays                                                                                                                                                                                                                                                                      |
| numbers   | outcome   | yes where the number stays, or no                                                                                                                                                                                                                                                                                                                                                                                         |
| boxes     | condition | the boxes of the selected lines: absent, open, checked, both for an open and a checked one, part for a line with a box and one without, or closed for a quote or a fence                                                                                                                                                                                                                                                  |
| turn      | condition | same where a list command names the list that holds the item, or other for the other kind                                                                                                                                                                                                                                                                                                                                 |
| tasks     | outcome   | boxed where each line without a box takes an open one, free where every box leaves and each item stays, done where every selected box is checked, open where every one opens, paragraph where the item and its box leave the list, kept where the box stays, or rests; one undo returns the markup before                                                                                                                 |
| key       | condition | enter, or backspace                                                                                                                                                                                                                                                                                                                                                                                                       |
| caret     | condition | front for each place in front of the first word of a task, middle, end, or blank for a task without words                                                                                                                                                                                                                                                                                                                 |
| makes     | outcome   | pair where the item after takes an open box, lead where an empty open task stands in front and the check stays with the words, paragraph, plain where the box leaves and the item stays, or letter where one character leaves; one undo returns the markup before                                                                                                                                                         |
| joint     | condition | what a change of the browser leaves of a box: behind for a box behind the words of the item before, across for a deletion over two items, letter for a letter typed in front of the box, composed for the same letter of a composition, or stray for a box in a paragraph or a fence                                                                                                                                      |
| mends     | outcome   | front where one box stands in front of the words, or gone where none is left; one undo returns the markup before                                                                                                                                                                                                                                                                                                          |
| target    | condition | what a person presses: box, or words                                                                                                                                                                                                                                                                                                                                                                                      |
| presses   | outcome   | yes where the box changes and the caret stands behind the words of its item, or no                                                                                                                                                                                                                                                                                                                                        |
| source    | condition | where a page writes the box: item, paragraph or label for the one that opens an item, behind for a box behind words, twice for two boxes, spaced for a no-break space behind it, bare for an item without words, aside for a box outside a list, or radio                                                                                                                                                                 |
| box       | outcome   | front where the value holds one box in front of one space and the words, or gone                                                                                                                                                                                                                                                                                                                                          |
| page      | condition | phrase for a page of one line, or blocks for a page of more                                                                                                                                                                                                                                                                                                                                                               |
| spot      | condition | line for a caret in a paragraph or a heading and a selection of them, whole for a selection of every word, empty for a region without words, item, quote, mixed for a selection from a paragraph into a list, fence, or code                                                                                                                                                                                              |
| lands     | outcome   | words where the words and marks join the line, between where the line parts around the blocks, over where the blocks take the place of the document, or text where the plain text arrives; one undo returns the markup before                                                                                                                                                                                             |
| shape     | condition | what a page writes: weight or slant for a style on a `span`, task, checklist for an item with the `checkbox` role, language, start, wrapper for a `b` of normal weight around the page, thin for a `span` of weight 400, table, handler, address for a script address, script, picture, sheet for a `style` element, or blank for a line break between blocks and a paragraph without words                               |
| keeps     | outcome   | format where the value holds the element, words where it holds the words alone, or gone                                                                                                                                                                                                                                                                                                                                   |
| form      | condition | what the control says: required, free where the page takes that off, failed after a check of the form, marked by its own `aria-invalid` and class, repaired by a letter after a failed check, reset by its form after one, locked for a required control that takes no edit, or bare for a host without a control                                                                                                         |
| tells     | outcome   | what the region says: required, invalid where it is required and invalid and wears `is-invalid`, wrong where it is invalid alone, or nothing                                                                                                                                                                                                                                                                              |
| entry     | condition | what a person does with the address in a prompt: refused for one that no link takes, letter for the next letter after it, linked for a lawful one, closed for a prompt that opens again, or value for a refused address that a button carries                                                                                                                                                                             |
| field     | outcome   | marked with `aria-invalid` and `is-invalid`, or clean                                                                                                                                                                                                                                                                                                                                                                     |
| prompt    | condition | an open prompt over a selection, or at a caret in a link; or one that closed, or that a command, a link, or the end of the editor followed                                                                                                                                                                                                                                                                                |
| paints    | outcome   | words for the selection, whole for the link, or nothing                                                                                                                                                                                                                                                                                                                                                                   |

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
| editor-8  | heading \| fence          |           | loaded                                      |       | refuse | nothing | rests  | A quote holds paragraphs alone, so none of them turns into another block there.                  | holds |       |
| editor-90 | quote                     | not two   | loaded                                      |       | remove | exact   | on     | The whole quote leaves, and each of its paragraphs stands in its place.                          | holds |       |

## Quotes

| id        | command   | spans        | quoted | why                                                                                      | state | today |
| --------- | --------- | ------------ | ------ | ---------------------------------------------------------------------------------------- | ----- | ----- |
| editor-91 | quote     | inside       | free   | Each paragraph of the quote stands in the region, whichever lines the selection touches. | holds |       |
| editor-92 | quote     | pair \| edge | held   | No one quote holds the lines, so the press has no one meaning.                           | holds |       |
| editor-93 | not quote | inside       | held   | A quote holds paragraphs alone.                                                          | holds |       |

## Numbers

| id        | command | line            | counts | why                                                                             | state | today |
| --------- | ------- | --------------- | ------ | ------------------------------------------------------------------------------- | ----- | ----- |
| editor-94 |         | first \| all    | gone   | The item that carries the number leaves its list, and the rest counts from one. | holds |       |
| editor-95 |         | later \| behind | kept   | The list still opens with the same item.                                        | holds |       |
| editor-96 | list    | before          | kept   | The paragraph takes a list of its own in front of the numbered one.             | holds |       |
| editor-97 | ordered | before          | gone   | The paragraph opens the list, so the list counts from one.                      | holds |       |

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

| id        | clipboard | arrives | return  | why                                                                             | state | today |
| --------- | --------- | ------- | ------- | ------------------------------------------------------------------------------- | ----- | ----- |
| editor-12 | markup    | marked  | exact   | The words and their marks are the document, and the styles of the page are not. | holds |       |
| editor-13 | lines     | blocks  | exact   | Each line stands as it does when a person types it.                             | holds |       |
| editor-14 | bare      | nothing | nothing | A picture alone brings no text, and the selection stays.                        | holds |       |

## Paste places

| id        | place                                      | pastes | why                                                                      | state | today |
| --------- | ------------------------------------------ | ------ | ------------------------------------------------------------------------ | ----- | ----- |
| editor-72 | open \| fence                              | yes    | The region takes the text of the clipboard, and a fence stays one fence. | holds |       |
| editor-73 | locked \| readonly \| disabled \| fieldset | no     | The region takes no edit.                                                | holds |       |
| editor-74 | composed                                   | no     | A write ends the word that the keyboard composes.                        | holds |       |
| editor-75 | crossed                                    | no     | One end of the selection stands outside the region.                      | holds |       |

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

| id        | address                               | links | why                                                                                                               | state | today |
| --------- | ------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-34 | web \| mail \| phone \| place \| path | yes   | The scheme is `http:`, `https:`, `mailto:`, or `tel:`, or the address has none.                                   | holds |       |
| editor-35 | script \| blank \| absent             | no    | A script runs on a press, and a link without an address goes nowhere.                                             | holds |       |
| editor-80 | document \| split \| other            | no    | Every other scheme can open a page or a program that no reader expects, in any letter case and with a tab inside. | holds |       |

## Modes

| id        | mode                                       | runs | shows | why                                                                                                               | state | today |
| --------- | ------------------------------------------ | ---- | ----- | ----------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-36 | open                                       | yes  | ready | The person can write there.                                                                                       | holds |       |
| editor-37 | locked \| readonly \| disabled \| fieldset | no   | rests | The region or its control takes no edit.                                                                          | holds |       |
| editor-38 | composed                                   | no   | ready | A write ends the word that the keyboard composes.                                                                 | holds |       |
| editor-39 | prevented                                  | no   | ready | A listener of the page prevented the command.                                                                     | holds |       |
| editor-81 | crossed                                    | no   | rests | One end of the selection stands outside the region, so no text of the region is the one that the person selected. | holds |       |

## Locks

| id        | lock                 | types | tab | says     | why                                                 | state | today |
| --------- | -------------------- | ----- | --- | -------- | --------------------------------------------------- | ----- | ----- |
| editor-82 | open                 | yes   | yes | nothing  | The person writes there.                            | holds |       |
| editor-83 | readonly             | no    | yes | readonly | The text stays in reach for a selection and a copy. | holds |       |
| editor-84 | disabled \| fieldset | no    | no  | disabled | The form leaves the value out.                      | holds |       |

## Control

| id         | path                                                           | control | why                                                                                                                 | state | today |
| ---------- | -------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-85  | letter \| paste \| cut \| undo \| redo \| command \| composing | region  | A check of the form and a reader of the control find the words that stand in the region.                            | holds |       |
| editor-86  | reset \| write                                                 | lawful  | The control takes the markup law that the region shows.                                                             | holds |       |
| editor-142 | bound                                                          | lawful  | A form binding prevents the reset and writes the saved value into the control, so the region takes its lawful form. | holds |       |
| editor-143 | prevented                                                      | region  | A reset that the page prevents with no binding keeps the words of the region and its control.                       | holds |       |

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

## List starts

| id         | start                                             | numbers | why                                                    | state | today |
| ---------- | ------------------------------------------------- | ------- | ------------------------------------------------------ | ----- | ----- |
| editor-98  | three \| zero                                     | yes     | Markdown writes the number in front of the first item. | holds |       |
| editor-99  | one                                               | no      | A list counts from one without it.                     | holds |       |
| editor-100 | negative \| fraction \| word \| long \| unordered | no      | Markdown writes no such number, and a bullet has none. | holds |       |

## Languages

| id         | carrier         | token               | meta            | writes   | why                                                                                | state | today |
| ---------- | --------------- | ------------------- | --------------- | -------- | ---------------------------------------------------------------------------------- | ----- | ----- |
| editor-101 | fence \| tail   | language \| several | word            | both     | Markdown writes the language and the words behind it in the first line of a fence. | holds |       |
| editor-102 | fence \| tail   | language \| several | absent \| blank | language | One language names the text of the fence.                                          | holds |       |
| editor-103 | fence \| tail   | foreign \| absent   |                 | nothing  | Words without a language have no place in the first line.                          | holds |       |
| editor-104 | block \| phrase |                     |                 | nothing  | A language stands on the code of a fence alone.                                    | holds |       |

## Tasks

| id         | command         | boxes                   | turn  | tasks     | why                                                                                  | state | today |
| ---------- | --------------- | ----------------------- | ----- | --------- | ------------------------------------------------------------------------------------ | ----- | ----- |
| editor-105 | task            | absent \| part          |       | boxed     | Each selected line is a task after the press, and a box that stands keeps its check. | holds |       |
| editor-106 | task            | open \| checked \| both |       | free      | A second press takes the format off.                                                 | holds |       |
| editor-107 | check           | open \| both \| part    |       | done      | One open box is reason enough to check them all.                                     | holds |       |
| editor-108 | check           | checked                 |       | open      | A second press opens them again.                                                     | holds |       |
| editor-109 | check           | absent \| closed        |       | rests     | No selected line holds a box.                                                        | holds |       |
| editor-110 | task            | closed                  |       | rests     | A quote and a fence hold no list under the markup law.                               | holds |       |
| editor-111 | list \| ordered | open \| checked         | same  | paragraph | A paragraph holds no box.                                                            | holds |       |
| editor-112 | list \| ordered | open \| checked         | other | kept      | A numbered item can be a task too.                                                   | holds |       |

## Task keys

| id         | key       | caret          | makes     | why                                                                 | state | today |
| ---------- | --------- | -------------- | --------- | ------------------------------------------------------------------- | ----- | ----- |
| editor-113 | enter     | middle \| end  | pair      | The next task is open, whether the one before it is checked or not. | holds |       |
| editor-114 | enter     | front          | lead      | The words that a person checked keep their check.                   | holds |       |
| editor-115 | enter     | blank          | paragraph | Enter in an empty item ends its list.                               | holds |       |
| editor-116 | backspace | front \| blank | plain     | The box stands where the character before the caret stands.         | holds |       |
| editor-117 | backspace | middle \| end  | letter    | The browser deletes the character before the caret.                 | holds |       |

## Repairs

| id         | joint                                  | mends | why                                                        | state | today |
| ---------- | -------------------------------------- | ----- | ---------------------------------------------------------- | ----- | ----- |
| editor-118 | behind \| across \| letter \| composed | front | A task holds one box, and it stands in front of the words. | holds |       |
| editor-119 | stray                                  | gone  | A box outside a list is no task, and the value drops it.   | holds |       |

## Presses

| id         | target | mode                           | presses | why                                                      | state | today |
| ---------- | ------ | ------------------------------ | ------- | -------------------------------------------------------- | ----- | ----- |
| editor-120 | box    | open                           | yes     | The press runs the check command on the item of the box. | holds |       |
| editor-121 | box    | locked \| readonly \| disabled | no      | The region takes no edit.                                | holds |       |
| editor-122 | words  |                                | no      | A press on the words sets the caret there.               | holds |       |

## Boxes

| id         | source                                                  | box   | why                                                            | state | today |
| ---------- | ------------------------------------------------------- | ----- | -------------------------------------------------------------- | ----- | ----- |
| editor-123 | item \| paragraph \| label \| behind \| twice \| spaced | front | Markdown writes one mark in front of the words of a task.      | holds |       |
| editor-124 | bare \| aside \| radio                                  | gone  | Markdown holds no task without words, and none outside a list. | holds |       |

## Pages

| id         | page   | spot                                             | lands   | why                                                              | state | today |
| ---------- | ------ | ------------------------------------------------ | ------- | ---------------------------------------------------------------- | ----- | ----- |
| editor-125 | phrase | line \| whole \| empty \| item \| quote \| mixed | words   | A person puts a phrase into the line that stands there.          | holds |       |
| editor-126 | blocks | line                                             | between | No block stands inside a paragraph under the markup law.         | holds |       |
| editor-127 | blocks | whole \| empty                                   | over    | No word of the document stands before the blocks or behind them. | holds |       |
| editor-128 | blocks | item \| quote \| mixed                           | text    | A block that lands there would part the list or the quote.       | holds |       |
| editor-129 |        | fence \| code                                    | text    | Code holds text alone.                                           | holds |       |

## Shapes

| id         | shape                                                     | keeps  | why                                                                    | state | today |
| ---------- | --------------------------------------------------------- | ------ | ---------------------------------------------------------------------- | ----- | ----- |
| editor-130 | weight \| slant \| task \| checklist \| language \| start | format | Markdown writes each of them.                                          | holds |       |
| editor-131 | wrapper \| thin \| table \| handler \| address            | words  | The element is no format, is unsafe, or stands outside the markup law. | holds |       |
| editor-132 | script \| picture \| sheet \| blank                       | gone   | It holds no words of the document.                                     | holds |       |

## States

| id         | form                                    | tells    | why                                                                                                   | state | today |
| ---------- | --------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------- | ----- | ----- |
| editor-133 | required \| repaired \| reset \| locked | required | A person learns what the form asks before it refuses.                                                 | holds |       |
| editor-134 | failed                                  | invalid  | The region stands for a control that nobody sees, and takes the focus where that control fails first. | holds |       |
| editor-135 | marked                                  | wrong    | The page checked the control by itself.                                                               | holds |       |
| editor-136 | free \| bare                            | nothing  | No control asks for a word.                                                                           | holds |       |

## Fields

| id         | entry                               | field  | why                                                                    | state | today |
| ---------- | ----------------------------------- | ------ | ---------------------------------------------------------------------- | ----- | ----- |
| editor-137 | refused                             | marked | A press that changes nothing needs a reason in sight.                  | holds |       |
| editor-138 | letter \| linked \| closed \| value | clean  | The refused address stands there no more, or never stood in the field. | holds |       |

## Paints

| id         | prompt                                 | paints  | why                                                                         | state | today |
| ---------- | -------------------------------------- | ------- | --------------------------------------------------------------------------- | ----- | ----- |
| editor-139 | selection                              | words   | The browser paints no selection of a region that lost the focus to a field. | holds |       |
| editor-140 | caret                                  | whole   | The address takes the place of the one that the whole link carries.         | holds |       |
| editor-141 | closed \| command \| link \| destroyed | nothing | No address waits for the text.                                              | holds |       |
