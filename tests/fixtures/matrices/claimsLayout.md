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

| id              | statement     | lead                                            | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | ----------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsLayout-1  | s53ff085dd415 | "Put the window in the main of the"             | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-2  | sde148c21fdd8 | "screen.md § Build the frame"                   | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-3  | s6871c31cf1e6 | "On the row that holds the panes, write"        | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-4  | sf03be431b7c9 | "On each column, write d-flex flex-column"      | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-5  | se237e78d59b0 | "Refuse vh-N, and h-N beside svh-lg-N"          | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-6  | s49fafc4774a9 | "Under lg, keep the list in the page"           | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-7  | sf870a0e0a7f3 | "§ Open a drawer under a breakpoint"            | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-8  | sc28f62d72e66 | "Where the reader compares the two, stack them" | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-9  | s845e74deedc2 | "Move aria-current=true to the row of the open" | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-10 | sb725a0d39244 | "classes.md § Composables"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-11 | s0239ed4749cd | "Put the words for an empty list inside"        | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-12 | s0d8f0937ead5 | "When a region takes other content (a folder,"  | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-13 | s5cfe254be7e8 | "When the same record changes, leave it"        | direction |      |       |      |          | Advice. | holds |       |

## Own one scroll region

| id              | statement     | lead                                                      | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | --------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsLayout-14 | s57a4f1174554 | "overflow-y-lg-auto on the part of the pane that"         | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-15 | sef0e48f2e1d7 | "svh-lg-50 overflow-y-lg-auto"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-16 | s9ff4ab70a8fe | "max-svh-lg-50 overflow-y-lg-auto"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-17 | s6e3cf388b439 | "table-responsive position-relative svh-lg-50"            | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-18 | sf650b3f049fe | "table-responsive position-relative, with no height"      | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-19 | s1fb5ee0d47cc | "caption-top on a table whose caption is visually-hidden" | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-20 | se47da3426906 | "max-svh-50 overflow-y-auto"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-21 | s705949f8fc93 | "overflow-auto svh-N, at every width"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-22 | s067ed75776d7 | "Under lg, let the page alone scroll up"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-23 | s504db4863d60 | "Refuse svh-N and overflow-y-auto with no breakpoint on"  | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-24 | s0d67202419b3 | "Give each pane one region that scrolls up"               | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-25 | s5a695f3ae0cf | "Refuse a second one inside it"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-26 | s7a8eda00584b | "On a region that holds no control, write"                | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-27 | s0554bc15be53 | "On a region that holds visually-hidden words, write"     | direction |      |       |      |          | Advice. | holds |       |

## Clear a fixed banner

| id              | statement     | lead                                                         | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | ------------------------------------------------------------ | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsLayout-28 | s94c5e5ee54e8 | "Construct the engine by engines-platform.md § VeneerSticky" | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-29 | s1e5c5bc5a893 | "On the first part after the banner, write"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-88 | s9089caafb9c9 | "Refuse m-, mt-, and my- beside it"                          | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-31 | see0187268771 | "On a part that sticks as the page"                          | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-32 | sae92143aa28c | "Put the space over its words in its"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-33 | s33f4c6e605b9 | "On each part that a # link or"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-34 | sf05ef5f6058d | "Call scrollIntoView() with no offset of your own"           | direction |      |       |      |          | Advice. | holds |       |

## Place a bar at an edge

| id              | statement     | lead                                                          | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | ------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsLayout-35 | s0a08472ef3fb | "fixed-top bg-body border-bottom"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-36 | sa679556c8a78 | "§ Clear a fixed banner"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-37 | sb53ab46f88c4 | "fixed-bottom bg-body border-top"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-38 | s60f42ede56bd | "sticky-lg-top bg-body border-bottom, the first child of the" | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-39 | sd13ade602e6b | "sticky-lg-bottom bg-body border-top, the last child of the"  | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-40 | s287d4c2dde6d | "No class"                                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-74 | se8051c9ef361 | "write the bar as a child of the"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-87 | sc25761b1cf18 | "Before a fixed-bottom bar of one row, write"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-43 | sa4a4cbeeabd7 | "In the content of the viewport meta, write"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-44 | sf963fb8448e9 | "Refuse sticky-bottom for a bar of the screen,"               | direction |      |       |      |          | Advice. | holds |       |

## Align a bar to the grid

| id              | statement     | lead                            | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | ------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsLayout-45 | s2fea94ee83cf | "Lay out a bar over panes as a" | direction |      |       |      |          | Advice. | holds |       |

## Hold panes at one height

| id              | statement     | lead                                                 | role      | home                               | proof                                                                                                              | rows | evidence      | why                                                               | state | today |
| --------------- | ------------- | ---------------------------------------------------- | --------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---- | ------------- | ----------------------------------------------------------------- | ----- | ----- |
| claimsLayout-86 | s9bd89d6b942d | "Where a switch between views would move a"          | direction |                                    |                                                                                                                    |      |               | Advice.                                                           | holds |       |
| claimsLayout-77 | s2bb9c8988e8b | "Write each view as a tab-pane child, and"           | direction |                                    |                                                                                                                    |      |               | Advice.                                                           | holds |       |
| claimsLayout-47 | s29cfb0347330 | "In a window, and where no part in"                  | direction |                                    |                                                                                                                    |      |               | Advice.                                                           | holds |       |
| claimsLayout-78 | sa8fe830d7363 | "it holds the height of the tallest view,"           | claim     | src/styles/components/tabs.test.ts | "holds a level content at its tallest pane at every tab and moves no pane, beside an unlevelled Bootstrap control" |      | pb888fbdf1ca7 | The content holds 300 px at each tab, under a view of 100 px too. | holds |       |
| claimsLayout-49 | s35bc63f5cf75 | "For messages that replace one another in one"       | direction |                                    |                                                                                                                    |      |               | Advice.                                                           | holds |       |
| claimsLayout-50 | s9a364a39c03c | "For the steps of a wizard, write level"             | direction |                                    |                                                                                                                    |      |               | Advice.                                                           | holds |       |
| claimsLayout-51 | s176e8ceb4525 | "engines-forms.md § VeneerWizard"                    | direction |                                    |                                                                                                                    |      |               | Advice.                                                           | holds |       |
| claimsLayout-52 | s906fa99a79f8 | "Refuse d-none, hidden, inert, and aria-hidden on a" | direction |                                    |                                                                                                                    |      |               | Advice.                                                           | holds |       |

## Open a drawer under a breakpoint

| id              | statement     | lead                                                           | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | -------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsLayout-79 | s51405cd2d833 | "#menu and its opener"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-80 | s987d2c44637e | "screen.md § Build the frame"                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-81 | seaa0b0bde463 | "The same two parts under an id of"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-82 | s5e114da9b183 | "#lane of § Hold a window at one"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-57 | s708b33e11be6 | "Write one breakpoint on the panel, on the"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-58 | sf9ede0f0b736 | "Refuse offcanvas beside offcanvas-lg"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-83 | saebbb8fd4b15 | "On each nav in the panel, a nested"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-84 | s8933b69da364 | "On a tab or a button in the"                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-89 | s219ec0cbeb0f | "On a dropdown inside the panel, write data-bs-display=static" | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-63 | s1295cef8a0a2 | "Write no script that closes it"                               | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-85 | sb20f36653dd4 | "Where a press in a list opens the"                            | direction |      |       |      |          | Advice. | holds |       |

## Turn a column of links into a row

| id              | statement     | lead                                             | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | ------------------------------------------------ | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsLayout-66 | s24fca49a98c1 | "Take this section or the drawer by ways.md"     | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-67 | sf59d7fa495f8 | "After a press on a link, call scrollIntoView({" | direction |      |       |      |          | Advice. | holds |       |

## Fold a sidebar to its icons

| id              | statement     | lead                                                                  | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | --------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsLayout-68 | s0ea828d6735d | "Draw the symbols layout-sidebar and box-seam by screen.md"           | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-69 | sf684b808ab33 | "On a press, fold"                                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-70 | s74ad4132f8c4 | "put visually-hidden on each word, write aria-expanded=false, change" | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-71 | s55d1c1d853c8 | "On the next press, unfold"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-72 | s64497e8f50b2 | "undo each step, and call dispose() on each"                          | direction |      |       |      |          | Advice. | holds |       |
| claimsLayout-73 | sb8faecbacd9e | "Refuse a rail that hides a link, and"                                | direction |      |       |      |          | Advice. | holds |       |
