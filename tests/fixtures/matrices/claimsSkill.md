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
| role      | outcome   | `claim` where the statement says what Veneer, Bootstrap, or the browser does; `direction` where it only tells the reader what to do or refuse |
| home      | outcome   | the test file under `tests/` that holds the proof of a claim                                                                                  |
| proof     | outcome   | the title of one case of that file                                                                                                            |
| rows      | outcome   | the ids of the rows of an engine matrix that state the claim, with a space between them                                                       |
| evidence  | outcome   | the digest of the body of the case and of each cited row, from `computeEvidenceDigest`                                                        |

## Load

| id             | statement     | lead                                                                                                                                                                      | role      | home | proof | rows | evidence | why     | state | today |
| -------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSkill-1  | s8e9f6aff5814 | "Resolve each path against the directory of this"                                                                                                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-77 | s2a3d8207fd43 | "Read each file marked whole in full, and"                                                                                                                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-78 | s7e713991bd61 | "In every other reference file, open one section"                                                                                                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-4  | sf8a4fbfaf6cd | "Read enterprise-bootstrap at node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/SKILL.md, or at .agents/skills/enterprise-bootstrap/SKILL.md" | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-5  | sc58025525bad | "If neither file exists, skip BASE/SCRIPT steps in"                                                                                                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-6  | s59225da6ce78 | "search selection.md by Task"                                                                                                                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-74 | sa7d29995b70c | "In every other case, follow their Never take"                                                                                                                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-8  | s0c97188408c7 | "In that fallback, write Bootstrap's own markup for"                                                                                                                      | direction |      |       |      |          | Advice. | holds |       |

## Install

| id             | statement     | lead                                                                                   | role      | home | proof | rows | evidence | why     | state | today |
| -------------- | ------------- | -------------------------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSkill-9  | s4d792e520d4b | "Install @orkestrel/veneer, with @orkestrel/form for VeneerForm, @orkestrel/table for" | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-75 | s5c64477e0d55 | "Install @orkestrel/scaffold as a development dependency, for enterprise-bootstrap"    | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-12 | se0876c8ccfb9 | "Where the application must run in a browser"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-76 | s04ea488d4f9c | "Where the application must serve a right-to-left language,"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-14 | s9533c403cc6b | "For a field, a rule, or a column"                                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-15 | s212d2ffa1b0b | "For code law, follow the workspace's AGENTS.md and"                                   | direction |      |       |      |          | Advice. | holds |       |

## Selection ladder

| id             | statement     | lead                                        | role      | home | proof | rows | evidence | why     | state | today |
| -------------- | ------------- | ------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSkill-68 | s7a1e825d412c | "Take a native element or attribute"        | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-69 | s36d4dd693073 | "Take a Bootstrap component or utility"     | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-70 | s1aa74832d33c | "Take a class for looks or layouts that"    | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-71 | s6bd5e50cd96d | "Take an engine for state, keys, focus, or" | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-72 | s06b6d22858a1 | "Follow § Report a gap"                     | direction |      |       |      |          | Advice. | holds |       |

## Ownership

| id             | statement     | lead                                                     | role      | home | proof | rows | evidence | why     | state | today |
| -------------- | ------------- | -------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSkill-63 | sfb665b18e490 | "Leave value, validation, and submission to the element" | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-64 | s25ff08de51be | "Leave a host's state, keys, focus, and announcement"    | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-65 | s9a3eccaf6653 | "Leave the values, checks, and saved baseline of"        | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-66 | sb9490ce03dfc | "Leave the rows, sort, filter, selection, and pages"     | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-67 | s1d96ec556949 | "Hold data, routes, storage, and words in the"           | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-36 | sf57227a96fde | "Refuse a copy of a state in your"                       | direction |      |       |      |          | Advice. | holds |       |

## Styling law

| id             | statement     | lead                                              | role      | home | proof | rows | evidence | why     | state | today |
| -------------- | ------------- | ------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSkill-37 | s91c184008ae3 | "Paint with the classes of Bootstrap, of Veneer," | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-38 | s88059a4f49d1 | "Set a --bs- or --vn- token on a"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-39 | s407d0d568fae | "Refuse a color literal where a token serves"     | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-40 | sa62a9996faf3 | "Refuse a style attribute, and the authored rung" | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-41 | sf1f42cb05892 | "report a gap in its place"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-42 | s26342eda5df1 | "Refuse a class, a token, or an attribute"        | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-43 | s715d34575e67 | "Hook script and tests to data- attributes of"    | direction |      |       |      |          | Advice. | holds |       |

## Process

| id             | statement     | lead                                                          | role      | home | proof | rows | evidence | why     | state | today |
| -------------- | ------------- | ------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSkill-44 | s4211e0f17c6a | "List the tasks of the screen as verbs"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-45 | sefe93f19e95f | "Copy the frame of references/screen.md, and give every"      | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-46 | s9e5fa16ecbfe | "For each question that a person answers in"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-47 | s5f40fcb8e363 | "For each content that opens over the page,"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-48 | sfe30dfff6a42 | "For each message that tells a result, a"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-49 | sd6ec628171f9 | "For each set of records, of points, or"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-50 | s6df2a484676a | "For each set of places that the reader"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-51 | scb8932b223ef | "For each task that no script resolved, find"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-52 | sb310edd77edf | "Copy the markup of the section, set only"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-53 | s93328a572214 | "Add the plugin of each engine to the"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-54 | s1ddbd5ca67ec | "Before the report, read references/proof.md where a browser" | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-55 | sdff140ca8afc | "Where none runs, name the checks that you"                   | direction |      |       |      |          | Advice. | holds |       |

## Report a gap

| id             | statement     | lead                                                    | role      | home | proof | rows | evidence | why     | state | today |
| -------------- | ------------- | ------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSkill-56 | s8b662ee4bf67 | "Name the task, the row that failed, and"               | direction |      |       |      |          | Advice. | holds |       |
| claimsSkill-57 | sbf1b9126f1bd | "Compose the nearest registry classes in the meantime," | direction |      |       |      |          | Advice. | holds |       |
