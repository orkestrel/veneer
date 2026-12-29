# Claims of patterns.md

Which case proves each statement of `references/patterns.md` in the `enterprise-veneer` skill?

## Reading

- Each row rules one statement, as `readSkillStatements` reads it. A changed statement leaves its row idle and needs a row of its own.
- A `claim` cites the case that proves it. A `direction` cites none, and its `why` reads `Advice.`
- The `evidence` changes with the case and with each cited row. Read the statement against them, then write the digest that the check prints.
- `holds` rows are ruled. `owed audit` rows await their ruling. No row is `out`: a statement that no test can observe leaves the skill.

## Axes

| column    | part      | from                                                                                                                                          |
| --------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| statement | condition | the digest of the file, the heading, the subject, and the words of one statement, from `computeClaimDigest`                                   |
| lead      | outcome   | the first words of the statement, without marks                                                                                               |
| role      | outcome   | `claim` where the statement says what Veneer, Bootstrap, or the browser does; `direction` where it only tells the reader what to do or refuse |
| home      | outcome   | the test file under `tests/` that holds the proof of a claim                                                                                  |
| proof     | outcome   | the title of one case of that file                                                                                                            |
| rows      | outcome   | the ids of the rows of an engine matrix that state the claim, with a space between them                                                       |
| evidence  | outcome   | the digest of the body of the case and of each cited row, from `computeEvidenceDigest`                                                        |

## Write copy

| id                 | statement     | lead                                         | role      | home | proof | rows | evidence | why     | state | today |
| ------------------ | ------------- | -------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsPatterns-1   | s58fa4f19a4f4 | "Word a button as a verb, Save, or"          | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-2   | scf3a25c9b240 | "screen.md § Write a button"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-3   | s6643ac1a5f6b | "Write a caption, a lead, or a help"         | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-4   | s10a27bf36658 | "Leave it out where the part names itself"   | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-5   | s8fa353de8e15 | "Refuse the name of an engine, a class,"     | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-296 | s5bc99a1091bb | "Write the noun beside each count, and the"  | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-8   | s8d2d47dc5112 | "End the label of a required field with"     | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-9   | s88f1575979c3 | "On a page that failed, write what happened" | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-10  | s95fdd43ac80a | "Put the error code last, with the copy"     | direction |      |       |      |          | Advice. | holds |       |

## Report a result

| id                | statement     | lead                                                     | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | -------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-11 | s8c062df5c648 | "Take the task of each message from notices.md"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-12 | s79c9d24bacfc | "Refuse a part for a result, a state,"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-13 | sf3225a969e06 | "For Report a result beside its control after"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-14 | s6b10d6b8e9ee | "screen.md § Report without a jump"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-15 | sa07a1e6dd937 | "After a filter, a sort, or a bulk"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-16 | s64e52bb2a42c | "Where that line must stand out, write rounded-2"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-17 | se4ddcfeb1659 | "Write that line by writeStatus(line, text, tone, busy)" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-18 | s5e93350d0d3b | "the call writes the words, data-vn-tone, and a"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-19 | sb3b126d597c2 | "Pass success, info, warning, or danger in tone"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-20 | s57cecd90626b | "For Show a button at work or unavailable,"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-21 | s141095bf8ddc | "For Say that a place holds no record,"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-22 | s14ff02c3489c | "Clear where no row matches"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-23 | s7d4a6996dbc3 | "In a table of VeneerTable, write the part"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-24 | s516c1655586f | "For a button that copies a value, write"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-25 | s801d8a31ea37 | "the button says the result, by engines-platform.md §"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-26 | s00e20582cd61 | "For a change that the reader can take"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-27 | s415de86f5a87 | "For a refused field, take § Save a"                     |      |      |       |      |          | Await the audit. | owed audit |       |

## Confirm a destructive action

| id                 | statement     | lead                                                               | role      | home | proof | rows | evidence | why     | state | today |
| ------------------ | ------------- | ------------------------------------------------------------------ | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsPatterns-28  | s64218c6429e3 | "Take the part from surfaces.md § Resolve each"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-30  | s83e9a518cfa8 | "Refuse a part that it did not return"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-324 | s5278f150e35b | "On a modal that asks, write role=alertdialog and"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-32  | s97edce7e0e52 | "Where a button stands beside the gated one,"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-297 | s49d9c0d9b9b5 | "Under data-vn-confirm-kept, write an id on the button,"           | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-298 | s57851041a5e5 | "Leave the armed look and its return to"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-299 | s65953a383574 | "Write the result of the action in the"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-300 | s63b200243a4b | "Where a press can lose nothing, pass when,"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-39  | s8df5853ec2a6 | "For a question, put the button and the"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-40  | s9731506f3841 | "Write role=alertdialog and aria-labelledby on the question, with" | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-41  | s74e3e6c97e6c | "Move active to it, focus Cancel, take Escape"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-321 | s7d22aaf1b8d7 | "Where the task asks that no slip runs"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-322 | s28efbd29665e | "In its click, show the Undo toast of"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-302 | s1eefcaf2888c | "Run the action at the press or after"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-45  | s6a19f1a303d4 | "Before a removal, read the index of the"                          | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-333 | sefabb0fb93d6 | "Add the click listener of Undo with {"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-326 | s246ad9ac9eea | "In it, put the record back at that"                               | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-47  | sbb6458ecb2e6 | "After a removal, focus the next row, then"                        | direction |      |       |      |          | Advice. | holds |       |

## Save a form

| id                | statement     | lead                                                         | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | ------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-48 | sa5ce35726bad | "Save and Discard with disabled"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-49 | sc152fe8e0834 | "No unsaved changes."                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-50 | s7eded5f8ee04 | "Both on"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-51 | s02ce7d398f39 | "3 unsaved changes."                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-52 | s4a3aae950fca | "Both on"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-53 | s6db7437e8d39 | "the focus in the first refused field"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-54 | s22594cdb1dce | "A line under each refused field, and the"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-55 | s3aae7823f84a | "Save with aria-busy=true and a spinner"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-56 | s55dfae00fe01 | "Saving."                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-57 | sc59aa807b3b9 | "As Clean, or as Changed after an edit"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-58 | s2e0f9fb2f752 | "Saved 3 changes."                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-59 | sa04dd6f4a832 | "Both on"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-60 | s8344c23805ec | "An alert alert-danger over the first field, with"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-61 | s5a0e2442bf9a | "Both on"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-62 | s9a1d3e339e32 | "An alert alert-warning over the first field, with"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-63 | sf621e2902f64 | "Bind the form, save it, and end each"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-64 | s400445f48976 | "Where the engine read the markup, take model"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-65 | se5256dee4658 | "In on: { render: () = {} },"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-66 | s6bf3a08ea921 | "While a save runs, leave the fields open"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-67 | s60637faa525a | "Say Saved only after model.accept(receipt) returned true"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-68 | se2df41bf5eeb | "Put Save, then Discard, then the status line"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-69 | s02e236947b81 | "On a button outside the form, write form=FORM_ID"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-70 | s8d7b0fdcef57 | "Write type=reset on Discard, and gate it by"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-71 | s9bcc33bcaad6 | "Before you write disabled on a button that"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-72 | s2c3dffcba6b0 | "Put the message of a field after its"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-73 | s30b99fd99bdd | "Write autocomplete on each input, select, and textarea"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-74 | s18c3be16a72e | "the token of the reader's own data, such"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-75 | sb8c21a81f79b | "In a modal or an offcanvas, guard the"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-76 | sc7c937baab30 | "Call model.clear() in the click of Cancel"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-77 | s8cc6de3ed222 | "the second press closes the dialog itself"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-78 | s1511d7e4af0a | "After a save, call hide() only after model.accept(receipt)" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-79 | s3065144fac7c | "Before your own router leaves a form whose"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-80 | sc75130ddab09 | "the engine guards the unload of the page"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-81 | s864fac977697 | "To keep a draft over a reload, write"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-82 | sc746a13b10a1 | "After the bind, call model.fill(values) with the stored"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-83 | s822c2d188253 | "model.dirty then reads true"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-84 | s71cd7f9501ef | "Remove the draft after a save and on"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-85 | s761de6ce494d | "In a form without VeneerForm, write the stored"             |      |      |       |      |          | Await the audit. | owed audit |       |

## Edit rows in place

| id                 | statement     | lead                                                                               | role | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | ---------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-86  | sebed680cf383 | "Build grid from the saved rows, and model"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-87  | se9f357b80e72 | "Name the field by the key of the"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-88  | s3c0592eef705 | "R-12.rate"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-89  | s7a4c8996b8e5 | "Hold the pending cells in model and the"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-90  | s5036f7ad1284 | "an edit then outlasts a sort, a search,"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-91  | s697235d4205d | "In submit, store the rows of the fields"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-92  | sf39e432c8d71 | "Then call grid.rows.update(rows), which takes one row or"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-93  | s709186b1fcc4 | "Where grid.rows.update(rows) returns false or throws, call model.abort(receipt)," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-94  | s46726906f140 | "Draw the controls of a row in the"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-95  | sf61ec85d3437 | "the engine writes their values"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-96  | sd91f2c5ef2c0 | "Write form-control-flush beside form-control or form-select, and min-w-max"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-97  | sb655f6e1a50e | "Leave data-vn-changed to the engine, and count the"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-98  | sd1677661b702 | "Put the search outside the form, and the"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-99  | s280597a0b5ca | "To bring a refused cell back into view,"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-100 | sdc9c5501cb50 | "empty the search, then call grid.pagination.move(page) with the"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-101 | s54af578407d9 | "Where the list holds more than 512 such"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-102 | s41dbe6dc6ff1 | "one model refuses more fields"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |

## Write a time

| id                 | statement     | lead                                                                                    | role      | home | proof | rows | evidence | why     | state | today |
| ------------------ | ------------- | --------------------------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsPatterns-103 | sdde8430beae2 | "Updated time datetime=2027-01-11T10:00:00Z data-vn-time2027-01-11/time"                | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-104 | sa8e2bc9d202e | "time datetime=2027-01-11Jan 11, 2027/time"                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-105 | s2d306d7876ca | "time datetime=2027-01-11T10:00:00ZJan 11, 2027, 10:00 UTC/time"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-106 | s4bc284de548f | "time datetime=PT2H30M2 h 30 min/time"                                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-303 | s7d4e81a85bf8 | "time class=font-monospace data-vn-clock data-vn-clock-zone=Europe/Amsterdam--:--/time" | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-108 | sa0727f0f4304 | "Take the age for events of the last"                                                   | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-304 | sf09c46f793e2 | "Leave the words of an age to the"                                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-110 | s902397f8f4b5 | "Write no datetime in a data-vn-clock host, and"                                        | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-112 | s3812c1076a18 | "Leave data-vn-clock-zone out for the reader's own zone"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-113 | s0f5b42c00df1 | "Write every day of the product in one"                                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-114 | s2d6add7f13b5 | "Refuse 04/05/2027"                                                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-115 | s556408afeec4 | "Name the zone beside a moment"                                                         | direction |      |       |      |          | Advice. | holds |       |

## Show a figure with its trend

| id                 | statement     | lead                                                            | role      | home | proof | rows | evidence | why     | state | today |
| ------------------ | ------------- | --------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsPatterns-305 | s170aa672c84d | "use href=#arrow-up-right /, then Up 4%"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-306 | s457da0a3cc16 | "use href=#arrow-down-right /, then Down 12 pts"                | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-307 | sdcbe04f60928 | "use href=#dash /, then No change"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-125 | s297775d98800 | "Write one col for each figure"                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-308 | s9ef2b4881722 | "Under xl, leave an odd last one at"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-127 | s6771e9c4aae9 | "Carry the direction by the word and the"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-309 | s14f0a7cce946 | "In bg-KEY-subtle text-KEY-emphasis, write success on a change" | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-310 | s3f4cb0bef8c6 | "Keep the words of the badge in one"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-134 | s0f9b34fdf1e5 | "Where the figure has no earlier value, leave"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-311 | s3defcca6b79b | "Write the compared period one time, beside the"                | direction |      |       |      |          | Advice. | holds |       |

## Show formatted text

| id                 | statement     | lead                                                                               | role      | home                             | proof                                                                                                                                                                                                | rows | evidence      | why                                                                                             | state | today |
| ------------------ | ------------- | ---------------------------------------------------------------------------------- | --------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------- | ----------------------------------------------------------------------------------------------- | ----- | ----- |
| claimsPatterns-137 | s51cb9fb8f3eb | "Store formatted words as Markdown, and write host.innerHTML"                      | direction |                                  |                                                                                                                                                                                                      |      |               | Advice.                                                                                         | holds |       |
| claimsPatterns-323 | s1ad6a137a36a | "the call writes a script of the source"                                           | claim     | src/browser/VeneerEditor.test.ts | "returns the tasks, the start of a list, and the language of a fence to the Markdown that filled its control, beside a Markdown whose script, event attributes, and script address reach no element" |      | pef0489d937c4 | The markup of the host holds the script as text, and the b and both links without an attribute. | holds |       |
| claimsPatterns-327 | sd51c1e5af84a | "For words of another person, take markup from"                                    | direction |                                  |                                                                                                                                                                                                      |      |               | Advice.                                                                                         | holds |       |
| claimsPatterns-328 | sefa58154f51c | "List in elements and attributes the names that"                                   | direction |                                  |                                                                                                                                                                                                      |      |               | Advice.                                                                                         | holds |       |
| claimsPatterns-139 | saff89b541034 | "Where the column is wide, put mw-measure beside"                                  | direction |                                  |                                                                                                                                                                                                      |      |               | Advice.                                                                                         | holds |       |
| claimsPatterns-140 | s45f545a7e19b | "Where an address can be long, put text-break"                                     | direction |                                  |                                                                                                                                                                                                      |      |               | Advice.                                                                                         | holds |       |
| claimsPatterns-141 | sac9be1854636 | "Where the reader edits those words, load renderMarkdownHTML(parseMarkdown(text))" | direction |                                  |                                                                                                                                                                                                      |      |               | Advice.                                                                                         | holds |       |
| claimsPatterns-142 | sdc982731deaf | "a task, the start of a list, and"                                                 | claim     | src/browser/VeneerEditor.test.ts | "returns the tasks, the start of a list, and the language of a fence to the Markdown that filled its control, beside a Markdown whose script, event attributes, and script address reach no element" |      | pef0489d937c4 | The Markdown from the value of the editor equals the Markdown that filled its control.          | holds |       |

## Compose a screen

| id                 | statement     | lead                                                                        | role | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | --------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-143 | s4c5371ec8d04 | "A card for each stage"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-144 | s79741f589c71 | "createVeneerDrag on its list, with drag-primary"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-145 | s7233157273ef | "a Move dropdown on each item, with the"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-146 | s4b32800c6e05 | "modal for the fields"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-147 | s52b3aa24543a | "Stack the stages, col-12 col-lg-4, and give each"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-148 | s053c8fbe5c2d | "One card"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-149 | s668c0ab9a7b2 | "a section with a border-bottom for each group"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-150 | se6732be7f044 | "its name in col-lg-4, its fields in col-lg-8"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-151 | s710aba299121 | "createVeneerForm"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-152 | s0bc11765bc78 | "card-footer"                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-153 | s646a3997034c | "Save all the groups by one card-footer"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-154 | se1221961c098 | "A search and a filter with Clear"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-155 | s23fa7ff33388 | "a strip in border rounded-3 bg-body with data-table-page,"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-156 | s5101da023353 | "createVeneerTable"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-157 | sec1699b63010 | "createVeneerResizer"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-158 | sc6ffb0d5fce6 | "pagination"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-159 | s4d78e8e243cb | "Scroll the table alone sideways"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-160 | s99414c474a8d | "text-nowrap on its cells, and show a line"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-161 | se9d768753866 | "A card as the host of createVeneerAttach"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-162 | s3a2d2952189e | "drop-zone around the input"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-163 | sd07d71003939 | "a button that opens the file, from render,"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-164 | sa94ee737cf86 | "createVeneerSplitter over the list and the details"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-165 | s5ae2e7a93a58 | "aria-current=true on the row of the open file"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-166 | s6337de7a1b27 | "Stack the list over the details by screen.md"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-167 | s02b8ba429298 | "A list with a search"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-168 | se430388a2a71 | "one draft under createVeneerForm"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-169 | s6cf58ec21f15 | "a modal for a name"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-170 | s8d730d75f5bb | "createVeneerConfirm on Remove"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-171 | s29a930638980 | "Put the list before the draft, each at"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-172 | sd86b7bcac4a2 | "offcanvas-lg offcanvas-start with the views as nav-pills"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-173 | s45a3cf053c6d | "the figures by § Show a figure with"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-174 | s669e9ba016e6 | "createVeneerTable"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-175 | se9185f80c4ed | "a timeline of events"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-176 | s13046bfb7184 | "createVeneerConfirm on Resolve"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-177 | s50dcd1633b04 | "createVeneerToaster with Undo"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-178 | sba187830a399 | "Write the compared period one time, beside the"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-179 | s243ae8c81d9b | "Folders in offcanvas-lg offcanvas-start"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-180 | s5b3c3a6a5296 | "the list"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-181 | s253f7d876759 | "the reader in offcanvas-lg offcanvas-end"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-182 | s241d5bfcd443 | "a modal with createVeneerTagger for a message"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-183 | s36d86d44b42d | "createVeneerToaster with Undo"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-184 | se49f72bd9cfc | "Keep the list in the page, open the"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-185 | s9ff5ce0428e8 | "Stages as nav-pills"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-186 | s6b57c5c23cf5 | "createVeneerTable"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-187 | s0c8015fa17fc | "the record in offcanvas offcanvas-end with nav-tabs"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-188 | s313dc27e962d | "a modal with createVeneerForm to edit"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-189 | s964887744cab | "Show the one table at every width by"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-190 | sa40d02313ce1 | "navbar navbar-expand-lg"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-191 | s0a112b9d0fee | "a claim beside a picture"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-192 | s1b8fc9335ee5 | "row-cols-fit with card-subgrid for the plans"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-193 | s35ededbbe0cc | "carousel with no data-bs-ride"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-194 | s649b3ace3412 | "accordion"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-195 | s2134df0f3836 | "Put the claim and one btn btn-primary before"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-196 | saa422ba4ad4b | "One card with nav-tabs and tab-content level"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-197 | sc92119e257f6 | "createVeneerForm on each form"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-198 | s8afa10b9636a | "createVeneerPassword"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-199 | sb1a3926ea7ab | "a modal over the page when a session"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-200 | s2d124d269a3b | "Hide the text of the panel beside the"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-201 | sce68068ebd15 | "mw-measure on the text"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-202 | s4706209eb8ba | "one list-group of its parts in offcanvas-lg offcanvas-end"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-203 | s0daa2e2c8de0 | "a d-lg-none button that opens it, a list"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-204 | sb14190cad923 | "a Popover for a note"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-205 | s15a013f378f1 | "command=--copy"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-206 | s7563538ee847 | "command=--fullscreen on a figure"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-207 | sc9aba70a59bb | "Create the drawer with returnFocus: true"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-208 | s676637916ab4 | "on a press of a link in it,"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-209 | s0301d8f40ab7 | "refuse data-bs-dismiss on a link, and a second"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-210 | s04118a0c3c3a | "scroll code and tables in their own region"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-211 | s256834a6042b | "Draw one element for a phone and a"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-212 | s6cf65be3660a | "Refuse a second copy under d-lg-none or d-md-none"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-213 | se18b2df0ff1a | "Write btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none on" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-214 | sb89a1766a675 | "Put a check box on bg-body, and refuse"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-215 | s3da8ea77c4bc | "Over a table, put the search and one"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-216 | s6c701f1f19dc | "For two controls or more, write d-flex flex-wrap"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-217 | s415f4ff18d00 | "the controls wrap under it until md"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-218 | s88503b5ae956 | "Say in words what a filter did to"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-219 | sdb940fbc44a4 | "3 selected, 1 hidden by the filter"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-220 | s6a954d78a300 | "Answer a refused sign-in with one sentence for"                            |      |      |       |      |          | Await the audit. | owed audit |       |

## Run a live board

| id                 | statement     | lead                                                            | role      | home | proof | rows | evidence | why     | state | today |
| ------------------ | ------------- | --------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsPatterns-221 | sc7bf1aeafdfd | "Take the time of the place from engines-content.md"            | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-222 | se7ebfbd5080d | "Lay the slots in col-12 col-lg-7 and the"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-223 | s17fcd19a0430 | "Clone one li of a template for each"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-312 | s994c0bec7d83 | "Write the subject of each button in its"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-226 | s872fea8ba256 | "For each taken slot, call createVeneerTimer(host, { deadline," | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-227 | s0db03da4fb4c | "Call destroy() on that timer before its row"                   | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-228 | s78535c77a7bc | "In end, take hidden off the badge, write"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-329 | s04db59909001 | "Write every sentence on the slots and the"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-313 | s1bb52622e346 | "Write the count that waits and the free"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-314 | s9e82dd87f4ed | "Name every late slot in one sentence, as"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-233 | s9409c117dd6c | "Where no slot is free, write the refusal"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-234 | sebde0c36698c | "Refuse disabled on that button"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-235 | s36437af99ade | "Before a row with the focus leaves, call"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-315 | s9318db750730 | "After a departure, call push({ text, template, delay"          | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-316 | sbd9fcd20187a | "Remove them at release.vn.toaster of that toast"               | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-330 | s266acd5bbe22 | "In the click of Undo, take the stored"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-331 | s15e1946295a2 | "Put the item back in its slot"                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-238 | sb5c0fb92bd70 | "Where another item took the slot, put the"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-332 | s61c387621af9 | "Focus the button of the item, then call"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-241 | sd1ec4ab0321e | "Write the wake button and its status line"                     | direction |      |       |      |          | Advice. | holds |       |

## Create a record in steps

| id                 | statement     | lead                                                                 | role | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | -------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-242 | s7585ae6812b8 | "Take the steps from engines-forms.md § VeneerWizard, with"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-243 | s3fd5867f1d85 | "Take a long list from engines-lists.md § VeneerCombobox,"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-244 | sa2465e315033 | "Construct the engines of the fields first, then"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-245 | s28ee24884abe | "End each step with one d-grid d-md-flex justify-content-md-end"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-246 | sc9a2db046e5e | "Back as btn btn-body, then Next or the"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-247 | saeaec3ad1b16 | "On change.vn.attach, write hidden on the empty line"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-248 | sfc36ae6fd080 | "In refuse of the wizard, return the host"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-249 | sf93bff4bdf27 | "Write the sentence in the output of that"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-250 | s583164508864 | "In change of the calendar, write the range"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-251 | s85975ef93409 | "While model.status reads editing, write the same value"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-252 | s1e8ebced64fb | "On change.vn.wizard, call hide() on each VeneerCombobox and"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-253 | saacc365bda71 | "Write the review as one dl class=row gy-3"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-254 | s73047f1b2b4e | "a dt class=col-12 col-md-4 for each step, and"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-255 | se27c90a86360 | "In submit, return where a send runs or"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-256 | scdaa8e66363a | "Write disabled on the submit button and on"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-257 | s41f83417de1d | "Where the send fails, call model.abort(submission), show an"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-258 | s9068de514075 | "In its click, hide the alert and call"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-259 | se8f3d55a795e | "Where the server refuses a field of an"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-260 | se033b7fe7391 | "in a calendar, its day with tabindex=0"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-261 | s257c7b07f3d3 | "Show the receipt only after model.accept(submission) returned true" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-262 | sd9e359fe4ef7 | "Take hidden off its section, call returnFocus(form, undefined,"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-263 | s5702225b8f46 | "In the receipt, write the number in a"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-264 | s7394b7bd4e24 | "In the click of Another, call destroy() on"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-265 | s07fb69f0cacd | "In a reset listener of the form, empty"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-266 | s517592c17140 | "Call no clear() and no show() there"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-267 | sccfe788bd878 | "each engine answers the reset"                                      |      |      |       |      |          | Await the audit. | owed audit |       |

## Offer a theme choice

| id                 | statement     | lead                                                          | role      | home                                          | proof                                                                      | rows | evidence      | why                                                             | state | today |
| ------------------ | ------------- | ------------------------------------------------------------- | --------- | --------------------------------------------- | -------------------------------------------------------------------------- | ---- | ------------- | --------------------------------------------------------------- | ----- | ----- |
| claimsPatterns-268 | s255fe8ee6d57 | "Offer the pack in a btn-group of its"                        | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-269 | s0a7261475d0a | "paint.md § Pick a pack and a mode"                           | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-270 | scf92ac8a8cd8 | "Offer the mode by engines-platform.md § VeneerMode"          | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-271 | sbbb04c4814d8 | "Write one button for each pack that the"                     | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-272 | s19b2527e1efd | "Refuse data-bs-toggle=button on it"                          | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-273 | sd8414f9a6652 | "In the click of a button, call choosePack(buttons,"          | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-274 | saff8931da804 | "Where data-vn-theme of html equals that value, call"         | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-275 | se4fc6b2d9351 | "Refuse a write of active or aria-pressed of"                 | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-276 | s64344dc43462 | "toggle(on) writes both"                                      | claim     | src/browser/bootstrap/BootstrapButton.test.ts | "sets the pressed state with force and skips the event when state matches" |      | p7ebc7d581152 | A forced toggle writes the class and the attribute, on and off. | holds |       |
| claimsPatterns-277 | s43ea6fba6d23 | "Store the pack and the mode under two"                       | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-278 | sfea9630905f9 | "Read each key in its own try, and"                           | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-279 | se81f8ea2ed0b | "Take a stored value only where it equals"                    | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-280 | s4f49ab5d4cf8 | "After the buttons stand, call choosePack(buttons, pack) one" | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |
| claimsPatterns-317 | se38da0b6fd6a | "On a false from choosePack, keep the pack"                   | direction |                                               |                                                                            |      |               | Advice.                                                         | holds |       |

## Offer Go to

| id                 | statement     | lead                                                             | role      | home | proof | rows | evidence | why     | state | today |
| ------------------ | ------------- | ---------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsPatterns-283 | sab5689977968 | "Take engines-lists.md § VeneerPalette, with data-vn-shortcut=k" | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-284 | s405a760e555b | "Build its options from the list that draws"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-285 | s473b4139ec04 | "Refuse a place that Go to alone reaches"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-286 | sb85797f1dd87 | "Open it from a search icon alone in"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-287 | s0bbc4fdb587b | "Write the data-vn-recent group first, labeled Recent, and"      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-288 | sa9da0858467e | "Then write one group for each group of"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-289 | s3c3f6036846a | "Label a group by engines-lists.md § VeneerListbox"              | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-290 | s4f141134cb60 | "Write each place as a class=dropdown-item text-wrap ps-4"       | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-318 | sa74c6f7983e2 | "Word the count by describe, as 1 matching"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-319 | s4800f3f90177 | "Where your script draws the place, focus its"                   | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-294 | sbd91ba555c68 | "On a fresh load, move no focus"                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsPatterns-320 | sddcbdf01187d | "At a move to another place under an"                            | direction |      |       |      |          | Advice. | holds |       |
