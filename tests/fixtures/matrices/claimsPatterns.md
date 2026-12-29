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
| kind      | outcome   | `claim` where the statement says what Veneer, Bootstrap, or the browser does; `direction` where it only tells the reader what to do or refuse |
| home      | outcome   | the test file under `tests/` that holds the proof of a claim                                                                                  |
| proof     | outcome   | the title of one case of that file                                                                                                            |
| rows      | outcome   | the ids of the rows of an engine matrix that state the claim, with a space between them                                                       |
| evidence  | outcome   | the digest of the body of the case and of each cited row, from `computeEvidenceDigest`                                                        |

## Write copy

| id                | statement     | lead                                         | kind | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | -------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-1  | s58fa4f19a4f4 | "Word a button as a verb, Save, or"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-2  | scf3a25c9b240 | "screen.md § Write a button"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-3  | s6643ac1a5f6b | "Write a caption, a lead, or a help"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-4  | s10a27bf36658 | "Leave it out where the part names itself"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-5  | s8fa353de8e15 | "Refuse the name of an engine, a class,"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-6  | s4c90fd62ad2c | "Write the noun beside each count, and the"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-7  | s0cb6fdebbf6e | "1 shipment, 3 shipments"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-8  | s8d2d47dc5112 | "End the label of a required field with"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-9  | s88f1575979c3 | "On a page that failed, write what happened" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-10 | s95fdd43ac80a | "Put the error code last, with the copy"     |      |      |       |      |          | Await the audit. | owed audit |       |

## Report a result

| id                | statement     | lead                                                     | kind | home | proof | rows | evidence | why              | state      | today |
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

| id                | statement     | lead                                                               | kind | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | ------------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-28 | s64218c6429e3 | "Take the part from surfaces.md § Resolve each"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-29 | s83a77149ffae | "one press and a toast with Undo, two"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-30 | s83e9a518cfa8 | "Refuse a part that it did not return"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-31 | s724ea6e1cba9 | "On a modal that asks, write role=alertdialog and"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-32 | s97edce7e0e52 | "Where a button stands beside the gated one,"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-33 | s552017be98b5 | "the armed word then moves no neighbor"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-34 | s6d397552ffd4 | "Under data-vn-confirm-kept, write an id on the button,"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-35 | s5f242869d9da | "describe: () = 'Press Discard again to drop"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-36 | s418d75828584 | "Write the result of the action in the"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-37 | sc2d77e307cbb | "Where the action can have nothing to lose,"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-38 | se9090d335e56 | "when: () = model.dirty"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-39 | s8df5853ec2a6 | "For a question, put the button and the"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-40 | s9731506f3841 | "Write role=alertdialog and aria-labelledby on the question, with" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-41 | s74e3e6c97e6c | "Move active to it, focus Cancel, take Escape"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-42 | s9760e5d4f771 | "Where the task asks that no slip runs"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-43 | sc7839bc90d49 | "two presses on the button by engines-components.md §"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-44 | s574d84aaf580 | "Run the action at the press, or hold"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-45 | s6a19f1a303d4 | "Before a removal, read the index of the"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-46 | s18485fc59fc9 | "On Undo, put the record back at that"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-47 | sbb6458ecb2e6 | "After a removal, focus the next row, then"                        |      |      |       |      |          | Await the audit. | owed audit |       |

## Save a form

| id                | statement     | lead                                                         | kind | home | proof | rows | evidence | why              | state      | today |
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

| id                 | statement     | lead                                                                               | kind | home | proof | rows | evidence | why              | state      | today |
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

| id                 | statement     | lead                                                                     | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | ------------------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-103 | sdde8430beae2 | "Updated time datetime=2027-01-11T10:00:00Z data-vn-time2027-01-11/time" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-104 | sa8e2bc9d202e | "time datetime=2027-01-11Jan 11, 2027/time"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-105 | s2d306d7876ca | "time datetime=2027-01-11T10:00:00ZJan 11, 2027, 10:00 UTC/time"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-106 | s4bc284de548f | "time datetime=PT2H30M2 h 30 min/time"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-107 | s28140db60a3c | "time data-vn-clock data-vn-clock-zone=Europe/Amsterdam--:--/time"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-108 | sa0727f0f4304 | "Take the age for events of the last"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-109 | sb480d7a62252 | "Leave the words of an age as the"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-110 | s902397f8f4b5 | "Write no datetime in a data-vn-clock host, and"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-111 | s282453a897a0 | "the engine replaces it"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-112 | s3812c1076a18 | "Leave data-vn-clock-zone out for the reader's own zone"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-113 | s0f5b42c00df1 | "Write every day of the product in one"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-114 | s2d6add7f13b5 | "Refuse 04/05/2027"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-115 | s556408afeec4 | "Name the zone beside a moment"                                          |      |      |       |      |          | Await the audit. | owed audit |       |

## Show a figure with its trend

| id                 | statement     | lead                                             | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | ------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-116 | s69cdf60d4466 | "arrow-up-right"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-117 | s87c21a3f5e98 | "Up 4%"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-118 | s20090d93b918 | "success better, danger worse"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-119 | sdb4a2823d774 | "arrow-down-right"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-120 | sdc76a9789678 | "Down 12 pts"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-121 | sdb74826ec4ce | "success better, danger worse"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-122 | s71ac0f49d9b6 | "dash"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-123 | s15751e267cb5 | "No change"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-124 | s296684a12680 | "secondary"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-125 | s297775d98800 | "Write one col for each figure"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-126 | sb3c4ce8b48e0 | "Leave an odd last one at half the"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-127 | s6771e9c4aae9 | "Carry the direction by the word and the"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-128 | se82ea8d0f97f | "Write success on a fall that is better"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-129 | s10a6136bb7ba | "Down 2 on exceptions"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-130 | s07284bf58d66 | "Refuse an empty badge"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-131 | sa40e4bbaf95b | "write No change"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-132 | s5222d75f610d | "Keep the words of the badge in one"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-133 | sb6482ca26db0 | "pts for points"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-134 | s0f9b34fdf1e5 | "Where the figure has no earlier value, leave"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-135 | s8f364e8aaad5 | "Write the compared period one time, beside the" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-136 | s1767e9191156 | "vs. yesterday"                                  |      |      |       |      |          | Await the audit. | owed audit |       |

## Show formatted text

| id                 | statement     | lead                                                                               | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | ---------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-137 | s51cb9fb8f3eb | "Store formatted words as Markdown, and write host.innerHTML"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-138 | sabd2f78639f5 | "the call writes markup of the source as"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-139 | saff89b541034 | "Where the column is wide, put mw-measure beside"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-140 | s45f545a7e19b | "Where an address can be long, put text-break"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-141 | sac9be1854636 | "Where the reader edits those words, load renderMarkdownHTML(parseMarkdown(text))" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-142 | sdc982731deaf | "a task, the start of a list, and"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |

## Compose a screen

| id                 | statement     | lead                                                                        | kind | home | proof | rows | evidence | why              | state      | today |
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

| id                 | statement     | lead                                                            | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | --------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-221 | sc7bf1aeafdfd | "Take the time of the place from engines-content.md"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-222 | se7ebfbd5080d | "Lay the slots in col-12 col-lg-7 and the"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-223 | s17fcd19a0430 | "Clone one li of a template for each"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-224 | sb6de4a7c0fbf | "Write the subject of each button in its"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-225 | s0e3ee52f3be0 | "Depart KLM-418"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-226 | s872fea8ba256 | "For each taken slot, call createVeneerTimer(host, { deadline," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-227 | s0db03da4fb4c | "Call destroy() on that timer before its row"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-228 | s78535c77a7bc | "In end, take hidden off the badge, write"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-229 | sd02107b3210b | "Write every sentence of the board in the"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-230 | sb40274ffa48c | "the count that waits and the free slot"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-231 | s03e3a5f45a9e | "Name every late slot in one sentence"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-232 | sbb775a41ecc9 | "Docks 1 and 2 are late."                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-233 | s9409c117dd6c | "Where no slot is free, write the refusal"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-234 | sebde0c36698c | "Refuse disabled on that button"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-235 | s36437af99ade | "Before a row with the focus leaves, call"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-236 | s950d33965b28 | "After a departure, call push({ text }) on"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-237 | s41411759f570 | "In Undo, put the item back in its"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-238 | sb5c0fb92bd70 | "Where another item took the slot, put the"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-239 | se22c6912e5e8 | "In tick of the clock, write offset in"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-240 | s0d7188bf729f | "1 hour ahead of you"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-241 | sd1ec4ab0321e | "Write the wake button and its status line"                     |      |      |       |      |          | Await the audit. | owed audit |       |

## Create a record in steps

| id                 | statement     | lead                                                                 | kind | home | proof | rows | evidence | why              | state      | today |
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

| id                 | statement     | lead                                                          | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | ------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-268 | s255fe8ee6d57 | "Offer the pack in a btn-group of its"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-269 | s0a7261475d0a | "paint.md § Pick a pack and a mode"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-270 | scf92ac8a8cd8 | "Offer the mode by engines-platform.md § VeneerMode"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-271 | sbbb04c4814d8 | "Write one button for each pack that the"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-272 | s19b2527e1efd | "Refuse data-bs-toggle=button on it"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-273 | sd8414f9a6652 | "In the click of a button, call choosePack(buttons,"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-274 | saff8931da804 | "Where data-vn-theme of html equals that value, call"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-275 | se4fc6b2d9351 | "Refuse a write of active or aria-pressed of"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-276 | s64344dc43462 | "toggle(on) writes both"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-277 | s43ea6fba6d23 | "Store the pack and the mode under two"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-278 | sfea9630905f9 | "Read each key in its own try, and"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-279 | se81f8ea2ed0b | "Take a stored value only where it equals"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-280 | s4f49ab5d4cf8 | "After the buttons stand, call choosePack(buttons, pack) one" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-281 | sa45621009205 | "Where the browser refuses to store the choice,"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-282 | s9f856abacfbf | "Under sm, show each mode as an icon"                         |      |      |       |      |          | Await the audit. | owed audit |       |

## Offer Go to

| id                 | statement     | lead                                                             | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | ---------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPatterns-283 | sab5689977968 | "Take engines-lists.md § VeneerPalette, with data-vn-shortcut=k" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-284 | s405a760e555b | "Build its options from the list that draws"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-285 | s473b4139ec04 | "Refuse a place that Go to alone reaches"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-286 | sb85797f1dd87 | "Open it from a search icon alone in"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-287 | s0bbc4fdb587b | "Write the data-vn-recent group first, labeled Recent, and"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-288 | sa9da0858467e | "Then write one group for each group of"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-289 | s3c3f6036846a | "Label a group by engines-lists.md § VeneerListbox"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-290 | s4f141134cb60 | "Write each place as a class=dropdown-item text-wrap ps-4"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-291 | s526e19f2e4f6 | "Word the count by describe"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-292 | se8134b7ddce2 | "1 matching page, 4 matching pages, No matching"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-293 | s972a1e058c1a | "After a choice, focus the heading of the"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-294 | sbd91ba555c68 | "On a fresh load, move no focus"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPatterns-295 | s8b5061b02ae9 | "Where the page goes elsewhere while the palette"                |      |      |       |      |          | Await the audit. | owed audit |       |
