# Claims of screen.md

Which case proves each statement of `references/screen.md` in the `enterprise-veneer` skill?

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

## Load and boot

| id             | statement     | lead                                                                                       | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-1 | sf9ad3120b075 | "With a bundler, write the sheets in a"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-2 | sb10a80b2a238 | "With no bundler, link dist/src/bootstrap/index.css, then dist/src/styles/index.css, both" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-3 | s60eb4b3a123e | "In the entry module, boot one scope"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-4 | sd23ac2bfd87b | "Add the plugin of each engine of the"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-5 | s0aa0d17f72c9 | "scope.md § Boot a scope"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |

## Build the frame

| id              | statement     | lead                                                | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | --------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-6  | s4a1d613d0b1b | "On every screen of an application, write this"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-7  | sce284761038e | "Change only the h1, the content of main,"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-8  | s255a358770a1 | "For each group of links, write one nav"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-9  | sc31439a1592f | "Put a count in a link with ms-auto"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-10 | se8a122545e55 | "Refuse a second sidebar or a second list"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-11 | sda3b4354e4e6 | "Start each id of a group title with"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-12 | s1808ee627331 | "For a banner over every screen, put it"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-13 | s956dcc018dab | "Keep svh-lg-100"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-14 | sc07c3a385dab | "Take the banner from layout.md § Clear a"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-15 | s179fcb4b758f | "Where the reader chooses the color mode, put"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-16 | s2f785e974d8f | "it shows at every width, with the sidebar"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-17 | s2aea0732d10e | "Where the task names no signed-in person, leave"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-18 | sd092f3650fc4 | "Where the task names a signed-in person and"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-19 | s9914ec0463a2 | "an avatar with aria-hidden=true, then the name of" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-20 | s5c49e99334b6 | "Where the task names actions of that person,"      |      |      |       |      |          | Await the audit. | owed audit |       |

## Write a button

| id              | statement     | lead                                                           | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | -------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-21 | s137eee02e705 | "Show an icon, an icon and one word,"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-22 | s9c7f748bc33b | "New, Save, Delete, Edit"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-23 | s3f48f08877f3 | "Refuse a word that the heading, the title,"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-24 | s212ed5cd1c0c | "New shipment, Change password, Delete account"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-25 | s64ed6e0814ae | "On an icon alone, write aria-label and the"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-26 | s581411ef1f25 | "On an icon with a word, write d-inline-flex"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-27 | sab4a22ba149e | "Give each page, each open dialog, and each"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-28 | se1bffd4e4117 | "Where buttons of a region look alike, name"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-29 | s0b05f2492f97 | "aria-label=Remove manifest.pdf"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-30 | s20902ba4fef9 | "For a copy, show the icon alone"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-31 | s387c436989c0 | "engines-platform.md § VeneerCopier draws the green check and" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-32 | sfb18ade254f1 | "For a password, show an eye icon alone,"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-33 | s8d1ee1459aa3 | "engines-forms.md § VeneerPassword"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-34 | s7f1730905b16 | "On a button that carries aria-pressed, keep one"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-35 | s7a585cc03ce6 | "the attribute tells the state"                                |      |      |       |      |          | Await the audit. | owed audit |       |

## Draw an icon

| id              | statement     | lead                                           | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ---------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-36 | sa29b48244586 | "Take the project's icon set"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-37 | sfffb5f642877 | "Where the project has none, take the symbol"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-38 | sc1744159c284 | "For a name that symbols.md does not hold,"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-39 | s9332d626e271 | "Where neither holds the name, write the word" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-40 | se5d0185702c3 | "Refuse a path of your own, and an"            |      |      |       |      |          | Await the audit. | owed audit |       |

## Set the space

| id              | statement     | lead                                                      | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | --------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-41 | scb6933925c05 | "Heading over a card"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-42 | s8d7fd03e0b52 | "mb-3"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-43 | s2a460bd81fa4 | "Heading over a caption"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-44 | s001ac09c70b6 | "mb-1, and small text-body-secondary mb-3 on the caption" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-45 | s5059b18d84b9 | "Card over a heading"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-46 | s47808fb042e2 | "mb-4"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-47 | s644da16f4ba7 | "Cards of one group"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-48 | s2c3be09e2dd8 | "row g-3"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-49 | s3e990a58f03b | "Fields"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-50 | s6c1047adc1eb | "row g-3, or vstack gap-3 in one column"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-51 | s47fcebb652d0 | "Instruction that a phone cannot follow"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-52 | s00af7fdb3b47 | "d-none d-lg-block"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-53 | scfa33a172add | "Instruction for a phone alone"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-54 | s7f1b1c0e6b2b | "d-lg-none"                                               |      |      |       |      |          | Await the audit. | owed audit |       |

## Report without a jump

| id              | statement     | lead                                                      | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | --------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-55 | se722de9314eb | "In a card with a button, put the"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-56 | sd7bd3c92670d | "Hold its words to two lines at 390"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-57 | s6655f9838eed | "In a card with no button, put it"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-58 | s404ec2b74267 | "flex-grow-1 text-end small min-lh-1"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-59 | s632e0a714b2c | "Where the change itself shows, write visually-hidden on" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-60 | s5d781eb859c5 | "Refuse an empty line on a row of"                        |      |      |       |      |          | Await the audit. | owed audit |       |

## Hint at the form of a value

| id              | statement     | lead                                                    | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-61 | s52f1c829c1c8 | "Write a hint only where the label leaves"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-62 | s95327eb5b4a6 | "a form-text named by aria-describedby that states the" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-63 | s43d36fe7d025 | "Write no placeholder on a name, a figure,"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-64 | s07bfad0ebc08 | "On a field that opens a list, a"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-65 | s24408a71d24e | "Refuse the name of an option or of"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-66 | sb4d9660402a4 | "it reads as a chosen value"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-67 | sd7506b48770a | "On a chip field, name the key that"                    |      |      |       |      |          | Await the audit. | owed audit |       |

## Say what a field refuses

| id              | statement     | lead                                                             | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ---------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-68 | s1ab3d833fbd8 | "After a refused submit, show the words of"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-69 | s1db8321f45e4 | "Take engines-forms.md § VeneerForm, which does both"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-70 | sf2c0ee3f84f8 | "Without it, write a div class=invalid-feedback under each"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-71 | sd924c2610a67 | "and with no data-vn-password-required, write novalidate on the" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-72 | seb437532bc94 | "Refuse one sentence beside the button in the"                   |      |      |       |      |          | Await the audit. | owed audit |       |

## Stack on a phone

| id              | statement     | lead                                                         | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-73 | s052508f5ae4d | "Under lg, stack a list over its details"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-74 | s3c5da46b11a3 | "row g-3 with col-lg-4 and col-lg-8"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-75 | s3845133a0c6d | "On a split view, write d-flex flex-column flex-lg-row"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-76 | sce2abb3dea10 | "Write data-vn-splitter and construct the engine only while" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-77 | s54ce5e407df7 | "When it stops, call destroy() and remove the"               |      |      |       |      |          | Await the audit. | owed audit |       |

## Mark the current step

| id              | statement     | lead                                                                  | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | --------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScreen-78 | sec6c014f5874 | "On the step in progress of a steps"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-79 | s429861d7b110 | "classes.md § Components"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-80 | s2b13778703f6 | "Put the data-vn-wizard-markers list inside the data-vn-wizard form," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-81 | s612cf4cfa51d | "Show the data-vn-wizard-status line at every width, and"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScreen-82 | s7c034f3333c5 | "the line names the step"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
