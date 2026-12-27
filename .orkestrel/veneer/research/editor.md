# Editing commands of the browser

What the editing commands of Chromium 161.0.8219.4 do to an editable region, read on 2026-12-27 for `VeneerEditor`. Each reading set the region through `innerHTML`, with `styleWithCSS` off and `p` as the paragraph separator, and compared `innerHTML` before a step, after it, after one `undo`, and after one `redo`. The probe scripts are deleted, as scaffold `.claude/rules/verification.md` § Probes directs; `tests/fixtures/matrices/editor.md` holds the rules that follow from them.

## Whole blocks through `insertHTML`

The range runs from the start of the first block to the end of the last one, and the markup takes its place.

| First block of the range          | Reading                                                                                       |
| --------------------------------- | --------------------------------------------------------------------------------------------- |
| `p`                               | Exact for each target, wherever the range ends, with the one exception that follows the table |
| `ul` or `ol`                      | The markup lands inside the first `li`                                                        |
| `h1` to `h6`, `blockquote`, `pre` | The markup lands inside that block                                                            |

- A range that ends in an `li` without text keeps that `li`, and the markup lands inside it.
- A range set by child offsets of the region (`setStartBefore`, `setEndAfter`) joins the block after it into the markup. Set both ends inside the blocks.
- The whole region as the range changes nothing: a region that starts with a list, a heading, or a quote fails the same way. This reading corrects `insertHTML` over the whole region as a rule for a region that starts with a list.
- An interchange `br` at the end of the block before frees a list or a heading in one step, but writes an empty `p` where the range ends the region, and joins a list after the range. The engine does not use it.
- `outdent` at the first item, then `formatBlock` `p` over the bare text that it leaves, gives a `p` at the front, and the write after it is exact. `formatBlock` `p` alone does the same for a heading. One letter in the last empty `li` frees the end.
- Over 1,392 random documents, ranges, and targets of `p`, headings, and nested lists, with a quote or a fence outside the range, the write with these steps was exact for 1,392. Undo and redo returned the exact markup of each step in all of them.
- With a quote or a fence in the range or in the target, 1,371 of 1,380 were exact. No list command writes those.

## Several steps as one

- A nested `execCommand('undo')` from the `input` event of a key works. From the `input` event of a scripted `execCommand('undo')`, the browser refuses it and writes a warning to the console. A microtask runs after both, so it takes the second step in each case.
- `beforeinput` fires for a key and never for a script, and a listener can prevent it: `formatUnderline`, `formatBold`, `historyUndo`, and `historyRedo` are all cancelable. The `input` event of `insertHTML` and of `formatBlock` carries an empty `inputType`.
- `Control+Shift+8`, `Control+k`, and `Control+e` fire neither event.

## Code

- `insertHTML` of the whole inline content of a block, over the contents of that block, sets and removes a `code` exactly in a `p`, a heading, an `li`, and a quote. The exception is a block that holds one `code` and nothing else, where the `code` stays; `removeFormat` over its contents removes it.
- `insertHTML` of a `code` over a part of a text turns the spaces beside it into `&nbsp;`. Write the whole block.
- `insertHTML` of a `code` over text of two blocks drops the `code` and joins the blocks.
- `removeFormat` removes each mark over the range, so a `code` inside a `b` splits the `b`.

- An `li` that holds a list takes a `br` in front of that list from a write over its own words. Write the whole list.

## A form control beside the region

A person typed ` more words` after `One`, a listener wrote the value at each `input`, and one Undo followed.

| Write at each `input`                                                      | After one Undo |
| -------------------------------------------------------------------------- | -------------- |
| None, an attribute, or a dispatched `input` event alone                    | `One`          |
| The `value` of an `input type="hidden"`                                    | `One`          |
| The `value` of a `textarea` or a text `input` in the page, hidden or shown | `One more word` |
| `setRangeText`, or the text node of the default value of the `textarea`    | `One more word` |

The browser replaces the text node of the inner editor of such a control, and that node leaves the page. So a `textarea` cannot take the value at each letter without losing the typing step. The engine writes it as the region loses the focus, after a command, and before a submit or a `FormData` reads the form.

## Links

- `createLink` over a text, over a mark, and over text of two blocks is exact, and gives each block its own `a`.
- `createLink` at a caret writes the address as the text of the link. At a caret inside a link it writes an `a` inside an `a`, and `unlink` there does nothing. Select the whole link first.
- `createLink` over a part of a link splits it.
- `createLink` inside `code` and `pre` writes an `a` there, which Markdown cannot hold.

## Focus and history of a field

- The focus on a toolbar button keeps the selection of the region, and a command returns the focus to the region.
- The focus on an `input` takes the selection out of the region. Hold the range, and set it again before the command.
- The words that a person types in an `input` stand in the history of the page while the `input` stands in the page: the second Undo after `createLink` then clears the field. After the `input` leaves the page, the second Undo returns the step of the region before it.

## Time

A document of 16,083 characters in 838 elements, 21 runs each, on a shared machine with 4 cores:

| Work                                                  | Median   | Worst    |
| ----------------------------------------------------- | -------- | -------- |
| Clone into an inert document and serialize            | 0.30 ms  | 0.50 ms  |
| `innerHTML` of the region                             | 0.10 ms  | 0.20 ms  |
| `insertHTML` over one block, with its undo            | 0.60 ms  | 0.90 ms  |
| `insertHTML` over the whole region                    | 23.20 ms | 35.10 ms |

So a command writes the blocks that it changes and no more.

The first row read a stand-in for the markup law. `renderEditorMarkup` itself, 15 runs each, over a denser document of 16,200 characters in 1,500 elements with nested lists:

| Work                                                        | Median before | Median after |
| ----------------------------------------------------------- | ------------- | ------------ |
| `renderEditorMarkup` over the region                        | 71.6 ms       | 5.9 ms       |
| One letter through `insertText`, with the engine's reading  | 49.8 ms       | 8.5 ms       |
| One `selectionchange`, with the state of the buttons        | 2.0 ms        | 2.0 ms       |

The difference is one habit: `isRealmElement` and `isBrowserForm` answer false through a caught `TypeError`, and the walk asked them of every text and every element. The walk reads `nodeType` and the native `matches` first. So `value` follows each `input` in the same task.

## The control and the typing step

Read in Chromium with a region, a `textarea`, and the keys `One`, ` more words`, `Control+z`:

- A write of `textarea.value` at each `input`, at the next frame, or after a timeout ends the typing step of the browser each time: one Undo gives `One more word`. A hidden, a disabled, a read-only, an empty, and a `display: none` control read the same. So does a node that leaves the page anywhere.
- A write into an `input type="hidden"`, an attribute, a `select`, or a text node ends no step, and none of them takes `required` with a message of its own.
- With a write at each `input`, each letter is one step of the browser. A composition stays one step through writes during it, as the protocol of the browser drives one; no real input method ran.
- Without a write, letters and Enter merge, a deletion after a letter starts a step, a letter after a deletion joins it, and a moved caret, a cut, and a paste each start a step.

So the engine writes the control at each `input`, counts the browser's steps of one go, and takes them together. A walk of 90 seeds with 14 keys each, over letters, deletions, Enter, arrows, a cut, four commands, Undo, and Redo, returned the first markup at the last Undo and the last markup at the last Redo in every one. One Undo over 400 typed letters took 34 ms. One letter with the write took 2.9 ms at 4,104 characters and 8.1 ms at 16,200.

The history belongs to the page: an Undo in one editor takes back the letters of another field where they came last. A nested `execCommand` runs nothing, so a script that calls `document.execCommand('undo')` takes back one letter alone.

## Not read

- A composition on Android with `insertHTML` and a press in the toolbar.
- The clipboard markup of a word processor.
- A task item in a list that a command changes.
