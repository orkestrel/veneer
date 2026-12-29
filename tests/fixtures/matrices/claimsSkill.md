# Claims of SKILL.md

Which case proves each statement of `SKILL.md` in the `enterprise-veneer` skill?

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

## Load

| id            | statement     | lead                                                                                                                                                                      | kind | home | proof | rows | evidence | why              | state      | today |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSkill-1 | s8e9f6aff5814 | "Resolve each path against the directory of this"                                                                                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-2 | s65b9ff39d6ef | "In every file but screen.md, vue.md, fields.md, surfaces.md,"                                                                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-3 | sdb0ecc3db559 | "the heading that the route or the Open"                                                                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-4 | sf8a4fbfaf6cd | "Read enterprise-bootstrap at node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/SKILL.md, or at .agents/skills/enterprise-bootstrap/SKILL.md" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-5 | sc58025525bad | "If neither file exists, skip BASE/SCRIPT steps in"                                                                                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-6 | s59225da6ce78 | "search selection.md by Task"                                                                                                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-7 | s1b7bdee38848 | "Nothing else lifts their Never take a row"                                                                                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-8 | s0c97188408c7 | "In that fallback, write Bootstrap's own markup for"                                                                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |

## Install

| id             | statement     | lead                                                                                   | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | -------------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSkill-9  | s4d792e520d4b | "Install @orkestrel/veneer, with @orkestrel/form for VeneerForm, @orkestrel/table for" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-10 | s9ff4b8ce726f | "Install @orkestrel/scaffold as a development dependency"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-11 | s263e01bf6ed1 | "it holds enterprise-bootstrap, and the form and table"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-12 | se0876c8ccfb9 | "Where the application must run in a browser"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-13 | s07fceaac4e8e | "the browser entry requires that floor"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-14 | s9533c403cc6b | "For a field, a rule, or a column"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-15 | s212d2ffa1b0b | "For code law, follow the workspace's AGENTS.md and"                                   |      |      |       |      |          | Await the audit. | owed audit |       |

## Selection ladder

| id             | statement     | lead                                                  | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ----------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSkill-16 | sb5d0a37eb5b6 | "Element"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-17 | sc38b2d7d5522 | "a native element or attribute"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-18 | s5b88ff1affd9 | "Bootstrap"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-19 | s4b30e49a145a | "a component or a utility"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-20 | seb0f8e6e976d | "Class"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-21 | sd6256c9e87af | "a look or a layout that Bootstrap's sheet"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-22 | s24fc031a8b25 | "Engine"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-23 | s4ea6dae5d938 | "state, keys, focus, or announcement that no element" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-24 | s32da2cec333a | "Gap"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-25 | se0bbf737258c | "§ Report a gap"                                      |      |      |       |      |          | Await the audit. | owed audit |       |

## Ownership

| id             | statement     | lead                                             | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSkill-26 | s0f4739edc3d5 | "Element"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-27 | se859f46cfde1 | "the value, the validation, and the submission"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-28 | sf14de4a24bd1 | "Engine"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-29 | sa984dfbe7b77 | "the state, the keys, the focus, and the"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-30 | s30f0a115f6c6 | "Document of @orkestrel/form"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-31 | s77c233f09414 | "the values, the checks, and the saved baseline" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-32 | s07066c98ed54 | "Grid of @orkestrel/table"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-33 | sef76a7fa266d | "the rows, the sort, the filter, the selection," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-34 | sd674a2a0efdb | "Application"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-35 | sa820d57a56be | "data, routes, storage, and words"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-36 | sf57227a96fde | "Refuse a copy of a state in your"               |      |      |       |      |          | Await the audit. | owed audit |       |

## Styling law

| id             | statement     | lead                                              | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSkill-37 | s91c184008ae3 | "Paint with the classes of Bootstrap, of Veneer," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-38 | s88059a4f49d1 | "Set a --bs- or --vn- token on a"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-39 | s407d0d568fae | "Refuse a color literal where a token serves"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-40 | sa62a9996faf3 | "Refuse a style attribute, and the authored rung" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-41 | sf1f42cb05892 | "report a gap in its place"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-42 | s26342eda5df1 | "Refuse a class, a token, or an attribute"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-43 | s715d34575e67 | "Hook script and tests to data- attributes of"    |      |      |       |      |          | Await the audit. | owed audit |       |

## Process

| id             | statement     | lead                                                          | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSkill-44 | s4211e0f17c6a | "List the tasks of the screen as verbs"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-45 | sefe93f19e95f | "Copy the frame of references/screen.md, and give every"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-46 | s9e5fa16ecbfe | "For each question that a person answers in"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-47 | s5f40fcb8e363 | "For each content that opens over the page,"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-48 | sfe30dfff6a42 | "For each message that tells a result, a"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-49 | sd6ec628171f9 | "For each set of records, of points, or"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-50 | s6df2a484676a | "For each set of places that the reader"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-51 | scb8932b223ef | "For each task that no script resolved, find"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-52 | sb310edd77edf | "Copy the markup of the section, set only"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-53 | s93328a572214 | "Add the plugin of each engine to the"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-54 | s1ddbd5ca67ec | "Before the report, read references/proof.md where a browser" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-55 | sdff140ca8afc | "Where none runs, name the checks that you"                   |      |      |       |      |          | Await the audit. | owed audit |       |

## Report a gap

| id             | statement     | lead                                                    | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSkill-56 | s8b662ee4bf67 | "Name the task, the row that failed, and"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSkill-57 | sbf1b9126f1bd | "Compose the nearest registry classes in the meantime," |      |      |       |      |          | Await the audit. | owed audit |       |
