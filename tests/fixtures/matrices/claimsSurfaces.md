# Claims of surfaces.md

Which case proves each statement of `references/surfaces.md` in the `enterprise-veneer` skill?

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

## Surfaces

| id               | statement     | lead                                                  | role | home | proof | rows | evidence | why              | state      | today |
| ---------------- | ------------- | ----------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSurfaces-1 | s50c090ae0b58 | "Which Task row of selection.md delivers, in Veneer," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-2 | s18a13f3ffa7e | "A content is one name, text, set of"                 |      |      |       |      |          | Await the audit. | owed audit |       |

## Resolve each surface

| id                | statement     | lead                                                                                                   | role      | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | ------------------------------------------------------------------------------------------------------ | --------- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSurfaces-3  | s60d155dd7309 | "Resolve every content before its markup"                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-4  | s4247e89620f5 | "Never take a row of selection.md for a"                                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-5  | sc119b47188e1 | "Find enterprise-bootstrap by SKILL.md § Load, and take"                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-6  | s135335c35d91 | "SURFACES is the path of this file"                                                                    |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-7  | sa90f176c6fa3 | "node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/references/overlays.md" |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-8  | sdc01508adc12 | "node_modules/@orkestrel/scaffold/dist/agents/skills/enterprise-bootstrap/scripts/resolve.js"          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-9  | s41cd2fce3603 | ".agents/skills/enterprise-bootstrap/references/overlays.md"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-10 | sf2a411a038c5 | ".agents/skills/enterprise-bootstrap/scripts/resolve.ts"                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-11 | se111c4aea302 | "Split the content and read its facts as"                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-12 | s26744d623ad4 | "Read each fact of this file by the"                                                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-13 | s84e83233f0f2 | "Leave out a fact that the task does"                                                                  |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-14 | s614663e93bb1 | "Run SCRIPT with BASE, then SURFACES, then one"                                                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-15 | sb31e1f767710 | "Take its flags and its exit codes from"                                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-16 | s05ff63cd122e | "When the script names an absent fact, a"                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-17 | sb7dd2f08478f | "ask where a person can answer, and otherwise"                                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-18 | s2b75eb149e94 | "Run the script again"                                                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-19 | s2d88cc95cc2a | "When the script prints refused as the surface,"                                                       |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-20 | s26e243cdeedf | "A refused surface ends the chain, and no"                                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-21 | s7ca13a9eeec3 | "When the script prints task, read what it"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-22 | s802446abec8a | "take: holds the Take cell, each recipe: line"                                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-23 | s968c6c1bf4a1 | "Open each section that an open: line names,"                                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-24 | s86b9cdf96d45 | "Where no script ran, take that row by"                                                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-25 | s02c8521a8da6 | "Where that section is a heading of Overlays,"                                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-26 | s503134f3db20 | "Where it is a section of this skill,"                                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-27 | sd22e4be4312c | "When the printed why names a gap, write"                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-28 | s9ef3db4b21e1 | "Copy each assumed: line into the report"                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-38 | se92b6fbeabd4 | "Take Open a menu from a menu and"                                                                     | direction |      |       |      |          | Advice.          | holds      |       |
| claimsSurfaces-29 | s1f88eda20fa7 | "The following command resolves the delete of one"                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-30 | sc67605783a53 | "Where no node runs, read the tables by"                                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-31 | sa92ccc0d903d | "In BASE, take the facts and its Defaults,"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-32 | s504e879e5cff | "Then, with the surface of that row and"                                                               |           |      |       |      |          | Await the audit. | owed audit |       |

## Defaults

| id                | statement     | lead    | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | ------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSurfaces-33 | s4de41fcfb870 | "false" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-34 | scf5deebd9bf3 | "false" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSurfaces-35 | s5bc652aa819b | "flow"  |      |      |       |      |          | Await the audit. | owed audit |       |
