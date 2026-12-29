# Claims of proof.md

Which case proves each statement of `references/proof.md` in the `enterprise-veneer` skill?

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

## Prove the task

| id             | statement     | lead                                                       | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ---------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsProof-1  | s061d2e54037d | "Open the built page, with every sheet on"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-2  | sd2c20ff24062 | "In each state that a rule of this"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-3  | sbe4937be8096 | "Before you trust a list, plant its fault"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-4  | sb8b38cdb9dc4 | "a class that no sheet holds, an input"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-5  | s1b529a41a58e | "Open the page in a tab of its"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-6  | se214e9c8889f | "Refuse a preview frame whose sandbox lacks allow-forms"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-7  | sd053fe7fafd9 | "the browser drops each submission in it, and"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-8  | s0e3746d38064 | "Act by real presses, taps, and keys"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-9  | s0004a9637e1c | "Refuse click(), dispatchEvent(), and a method of the"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-10 | s2dad86ea755c | "Listen for error and unhandledrejection on window, ahead" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-11 | sf5ee42d4a113 | "Neither fires, from the load to the last"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-12 | s6f97e1e0b575 | "Read classes and fields"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-13 | s6f9fbc77f48b | "classes holds hide, slide, modal-open, and icon names"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-14 | sa991287497f6 | "fields is empty"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-15 | sc595a223c79b | "Read the accessibility tree of the browser"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-16 | scfb5b4d1d31b | "Each control has a role and a name,"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-17 | s525b82b94049 | "Do the task, then load the page again"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-18 | s9f1d1ec440e1 | "The stored value is the one you entered,"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-19 | se698dd441ef6 | "patterns.md § Report a result"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-20 | s531a8b9fa71d | "Send the form with a required field empty,"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-21 | s96eb3c99bfe7 | "Nothing is sent, the refused field takes the"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-22 | sbdd251d67143 | "then one press acts"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-23 | s6f5ba60b1f2f | "Save, edit while the save runs, then make"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-24 | s07407ec40f36 | "Each state shows its row of patterns.md §"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-25 | sfb51f24c5de9 | "Press a data-vn-confirm button one time, then Escape"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-26 | s7634bda9d75b | "data-vn-armed comes and goes, and nothing is lost"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-27 | s29a0fe5474ce | "Pick an option by one press, and by"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-28 | sa3e2aea5c56c | "The FormData of the form holds the value,"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-29 | see82ecf6b09b | "Select rows, then sort, filter, and change the"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-30 | sa0f3b8b7137c | "The same records stay selected"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-31 | s6b37af1daa1d | "Move an item, then one with aria-disabled=true, then"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-32 | sfdbbaf9f2248 | "The first keeps its place, and the second"                |      |      |       |      |          | Await the audit. | owed audit |       |

## Read the widths

| id             | statement     | lead                                                            | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | --------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsProof-33 | scdf9d80cd9ab | "Read the page at 320, 390, and 1280"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-34 | sb643f8069da6 | "Look at a screenshot of each state at"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-35 | s4db6c860ff78 | "each rule of screen.md holds, no word is"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-36 | s299f5c433131 | "Read overflow, nested, and scrollers"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-37 | sb806447f9225 | "overflow is 0, nested is empty, and each"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-38 | s07aaaf3a627b | "Scroll a region of an svh-lg-N part down,"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-39 | s52ed7dbfb9e9 | "The height of the part stays from lg,"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-40 | sda6b575cfce8 | "Open an offcanvas-lg panel at 991, then widen"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-41 | sc2571a36fbef | "The panel stands in the page, and no"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-42 | s4975f07f61c5 | "Open each menu, list, and tip at the"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-43 | seb30b7df93bd | "Its box is inside the window, and document.elementFromPoint()" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-44 | s3e59048261c9 | "Follow each # link"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-45 | s76726c74542d | "The top of the target is at or"                                |      |      |       |      |          | Await the audit. | owed audit |       |

## Read both modes and each pack

| id             | statement     | lead                                             | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsProof-46 | sb38b142310a8 | "Put the page in light and in dark,"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-47 | s2786aa6e0965 | "Reach the states that the page has"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-48 | s85ef521342c6 | "a typed value, a placeholder, a refused field," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-49 | s6a6ee8c33107 | "Pass where faint is empty"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-50 | s58eeb8e7406f | "Correct what it lists by paint.md § Hold"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-51 | s821205542204 | "faint reads fills alone"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-52 | s5327a3e4d9cf | "Pass a mark of state where a word"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-53 | s83c7e61d3c72 | "paint.md § Ink a mark"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-54 | s26e38ac9371e | "Change the pack, then the mode"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-55 | s5859805615f1 | "each leaves the other as it was, and"           |      |      |       |      |          | Await the audit. | owed audit |       |

## Drive by keyboard

| id             | statement     | lead                                             | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsProof-56 | s96a935b1fd7d | "Leave the pointer alone, and do the whole"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-57 | sacc283d078b2 | "Tab, then Shift+Tab"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-58 | s7caae3985250 | "The focus meets each control in reading order," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-59 | s0789dccefb9f | "Tab, in each pack"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-60 | se3c20791acd3 | "It, its frame, or its label has an"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-61 | scdf3faab6f1b | "auto fails"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-62 | sc86873a81a5a | "Enter on the opener, Escape"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-63 | s899e2585be15 | "The focus moves in, then returns to the"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-64 | sc6fcce76a6e7 | "ArrowDown on the toggle, Escape"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-65 | sa5dded3490e9 | "The focus moves to the first item, then"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-66 | s19cb0b4a215a | "Letters, ArrowDown, Enter"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-67 | sda80035e92b7 | "letters, Escape"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-68 | s1540df8c47a8 | "Enter writes the value, Escape closes the list" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-69 | sec997a9a5228 | "Tab, then an arrow key"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-70 | sde1178a6c479 | "The row, the tree, or the grid of"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-71 | sdeeb43c166db | "An arrow key on the separator"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-72 | s28caf4c4eac4 | "aria-valuenow changes"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-73 | sd505a9a684b4 | "Alt with an arrow key on the grip"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-74 | s9f5ac102a8a4 | "The item moves, the grip keeps the focus,"      |      |      |       |      |          | Await the audit. | owed audit |       |

## Read the teardown

| id             | statement     | lead                                                   | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsProof-75 | se3750dcb8545 | "Ahead of the factory call, take const before"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-76 | s917b115fce62 | "End the engine by scope.md § Tear down,"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-77 | s0b82784be1be | "Read destroyed of a Veneer engine, or isDisposed()"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-78 | s708f8008f56e | "Where no plugin of the scope serves the"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-79 | saefdf5a9d00d | "nothing happens, and no error fires"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-80 | sc617c538c296 | "Construct again on the same host, or leave"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-81 | sad151a4abe8d | "no REGISTRY_CONFLICT, one event for each press, and"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-82 | s9a7a74d88394 | "Destroy the scope with a modal open"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-83 | s84cdb366428e | "no modal-backdrop, no modal-open, and no overflow in" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-84 | s7339687ad66e | "Destroy a list engine while a query runs"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-85 | s1a3f3d5e2c05 | "its signal.aborted reads true, and the late answer"   |      |      |       |      |          | Await the audit. | owed audit |       |

## Report

| id             | statement     | lead                                            | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ----------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsProof-86 | scc9c3562b6fb | "Correct each check that fails, then run it"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-87 | s499f46de9de3 | "List each check with what you read, and"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-88 | s223d2a1488db | "List each check that you left out, with"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-89 | s32cdbfde61c7 | "Never report either as passed"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-90 | se3f8335a3140 | "Where a desktop browser stood in for a"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsProof-91 | s802a241b14e9 | "its toolbar changes the height of an svh-lg-N" |      |      |       |      |          | Await the audit. | owed audit |       |
