# Claims of layout.md

Which case proves each statement of `references/layout.md` in the `enterprise-veneer` skill?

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

## Hold a window at one height

| id              | statement     | lead                                            | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ----------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-1  | s53ff085dd415 | "Put the window in the main of the"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-2  | sde148c21fdd8 | "screen.md § Build the frame"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-3  | s6871c31cf1e6 | "On the row that holds the panes, write"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-4  | sf03be431b7c9 | "On each column, write d-flex flex-column"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-5  | se237e78d59b0 | "Refuse vh-N, and h-N beside svh-lg-N"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-6  | s49fafc4774a9 | "Under lg, keep the list in the page"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-7  | sf870a0e0a7f3 | "§ Open a drawer under a breakpoint"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-8  | sc28f62d72e66 | "Where the reader compares the two, stack them" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-9  | s845e74deedc2 | "Move aria-current=true to the row of the open" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-10 | sb725a0d39244 | "classes.md § Composables"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-11 | s0239ed4749cd | "Put the words for an empty list inside"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-12 | s0d8f0937ead5 | "When a region takes other content (a folder,"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-13 | s5cfe254be7e8 | "When the same record changes, leave it"        |      |      |       |      |          | Await the audit. | owed audit |       |

## Own one scroll region

| id              | statement     | lead                                                      | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | --------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-14 | s57a4f1174554 | "overflow-y-lg-auto on the part of the pane that"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-15 | sef0e48f2e1d7 | "svh-lg-50 overflow-y-lg-auto"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-16 | s9ff4ab70a8fe | "max-svh-lg-50 overflow-y-lg-auto"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-17 | s6e3cf388b439 | "table-responsive position-relative svh-lg-50"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-18 | sf650b3f049fe | "table-responsive position-relative, with no height"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-19 | s1fb5ee0d47cc | "caption-top on a table whose caption is visually-hidden" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-20 | se47da3426906 | "max-svh-50 overflow-y-auto"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-21 | s705949f8fc93 | "overflow-auto svh-N, at every width"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-22 | s067ed75776d7 | "Under lg, let the page alone scroll up"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-23 | s504db4863d60 | "Refuse svh-N and overflow-y-auto with no breakpoint on"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-24 | s0d67202419b3 | "Give each pane one region that scrolls up"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-25 | s5a695f3ae0cf | "Refuse a second one inside it"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-26 | s7a8eda00584b | "On a region that holds no control, write"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-27 | s0554bc15be53 | "On a region that holds visually-hidden words, write"     |      |      |       |      |          | Await the audit. | owed audit |       |

## Clear a fixed banner

| id              | statement     | lead                                                         | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-28 | s94c5e5ee54e8 | "Construct the engine by engines-platform.md § VeneerSticky" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-29 | s1e5c5bc5a893 | "On the first part after the banner, write"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-30 | s154bf07df06c | "Refuse m-N, mt-N, and my-N beside it"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-31 | see0187268771 | "On a part that sticks as the page"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-32 | sae92143aa28c | "Put the space over its words in its"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-33 | s33f4c6e605b9 | "On each part that a # link or"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-34 | sf05ef5f6058d | "Call scrollIntoView() with no offset of your own"           |      |      |       |      |          | Await the audit. | owed audit |       |

## Place a bar at an edge

| id              | statement     | lead                                                          | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-35 | s0a08472ef3fb | "fixed-top bg-body border-bottom"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-36 | sa679556c8a78 | "§ Clear a fixed banner"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-37 | sb53ab46f88c4 | "fixed-bottom bg-body border-top"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-38 | s60f42ede56bd | "sticky-lg-top bg-body border-bottom, the first child of the" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-39 | sd13ade602e6b | "sticky-lg-bottom bg-body border-top, the last child of the"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-40 | s287d4c2dde6d | "No class"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-41 | sb70238277390 | "a child of the flex-column, beside the region"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-42 | s94ebb4c2a8a6 | "Before a fixed-bottom bar, write pb-5 mb-5 on"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-43 | sa4a4cbeeabd7 | "In the content of the viewport meta, write"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-44 | sf963fb8448e9 | "Refuse sticky-bottom for a bar of the screen,"               |      |      |       |      |          | Await the audit. | owed audit |       |

## Align a bar to the grid

| id              | statement     | lead                            | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-45 | s2fea94ee83cf | "Lay out a bar over panes as a" |      |      |       |      |          | Await the audit. | owed audit |       |

## Hold panes at one height

| id              | statement     | lead                                                 | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ---------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-46 | sda7b33752a51 | "Where a switch between views that differ in"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-47 | s29cfb0347330 | "In a window, and where no part in"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-48 | s990bfa908b48 | "it holds the height of the tallest view"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-49 | s35bc63f5cf75 | "For messages that replace one another in one"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-50 | s9a364a39c03c | "For the steps of a wizard, write level"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-51 | s176e8ceb4525 | "engines-forms.md § VeneerWizard"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-52 | s906fa99a79f8 | "Refuse d-none, hidden, inert, and aria-hidden on a" |      |      |       |      |          | Await the audit. | owed audit |       |

## Open a drawer under a breakpoint

| id              | statement     | lead                                                       | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ---------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-53 | sb079ef2176a0 | "#menu and its opener"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-54 | s4835cd3d4e99 | "screen.md § Build the frame"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-55 | s8c7932a5255d | "The same two parts under an id of"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-56 | s9310ae61a252 | "#lane of § Hold a window at one"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-57 | s708b33e11be6 | "Write one breakpoint on the panel, on the"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-58 | sf9ede0f0b736 | "Refuse offcanvas beside offcanvas-lg"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-59 | s05f5c23d7ad2 | "On a nested nav too, write nav-body"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-60 | s623ec569c078 | "On a tab or a button in the"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-61 | sbdda19ce8492 | "the press closes the panel, though data-bs-target names"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-62 | s8cb7eb1d0a07 | "On a menu inside the panel, write data-bs-display=static" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-63 | s1295cef8a0a2 | "Write no script that closes it"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-64 | s53efdb87e4aa | "the menu closes with the panel"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-65 | sfaebbd52e109 | "To show a panel from a press in"                          |      |      |       |      |          | Await the audit. | owed audit |       |

## Turn a column of links into a row

| id              | statement     | lead                                             | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-66 | s24fca49a98c1 | "Take this section or the drawer by ways.md"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-67 | sf59d7fa495f8 | "After a press on a link, call scrollIntoView({" |      |      |       |      |          | Await the audit. | owed audit |       |

## Fold a sidebar to its icons

| id              | statement     | lead                                                                  | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | --------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsLayout-68 | s0ea828d6735d | "Draw the symbols layout-sidebar and box-seam by screen.md"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-69 | sf684b808ab33 | "On a press, fold"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-70 | s74ad4132f8c4 | "put visually-hidden on each word, write aria-expanded=false, change" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-71 | s55d1c1d853c8 | "On the next press, unfold"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-72 | s64497e8f50b2 | "undo each step, and call dispose() on each"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsLayout-73 | sb8faecbacd9e | "Refuse a rail that hides a link, and"                                |      |      |       |      |          | Await the audit. | owed audit |       |
