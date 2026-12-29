# Claims of fields.md

Which case proves each statement of `references/fields.md` in the `enterprise-veneer` skill?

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

## Fields

| id             | statement     | lead                                                  | role | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ----------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsFields-1 | sc1f9434c1b04 | "Which Task row of selection.md delivers, in Veneer," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-2 | s5ffc4050c4da | "A question is one value, or one set"                 |      |      |       |      |          | Await the audit. | owed audit |       |

## Resolve each field

| id              | statement     | lead                                                                                                 | role      | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ---------------------------------------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsFields-3  | s851a777560ff | "Resolve every question before its markup"                                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-4  | s25d034dc7b38 | "Never take a row of selection.md for a"                                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-5  | s89b3ae92f6ea | "Find enterprise-bootstrap by SKILL.md § Load, and take"                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-6  | s1235e3706552 | "FIELDS is the path of this file"                                                                    |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-7  | s45b05228d819 | "node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/references/inputs.md" |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-8  | s0621681bbd1f | "node_modules/@orkestrel/scaffold/dist/agents/skills/enterprise-bootstrap/scripts/resolve.js"        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-9  | s8b1490b23376 | ".agents/skills/enterprise-bootstrap/references/inputs.md"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-10 | s8cda42d987db | ".agents/skills/enterprise-bootstrap/scripts/resolve.ts"                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-11 | sba1ec686f510 | "Split the answer and read its facts as"                                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-12 | sad3fba7c7381 | "Read each fact of this file by the"                                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-13 | s6a4fb0786679 | "Leave out a fact that the task does"                                                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-14 | s6535e435131b | "Run SCRIPT with BASE, then FIELDS, then one"                                                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-15 | s5ba567b6c363 | "Take its flags and its exit codes from"                                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-16 | s854fb95075de | "When the script names an absent fact, a"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-17 | s8fdf46febc18 | "ask where a person can answer, and otherwise"                                                       |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-18 | sf216a4eac366 | "Run the script again"                                                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-19 | scf00a62c860f | "When the script prints refused as the control,"                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-20 | s9bf6a122b601 | "A refused control ends the chain, and no"                                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-21 | s1ce7122debea | "When the script prints task, read what it"                                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-22 | s6f90c611cf55 | "take: holds the Take cell, each recipe: line"                                                       |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-23 | sb6717be63d89 | "Open each section that an open: line names,"                                                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-24 | sd93a36ef9ff8 | "Where no script ran, take that row by"                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-25 | s6cc76fb2d896 | "Where that section is a heading of Inputs,"                                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-26 | s33987c0a656c | "Where it is a section of this skill,"                                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-27 | sb05a678907bb | "When the script prints opens, resolve the text"                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-28 | s5687c7a6ef25 | "When the printed why names a gap, write"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-29 | s645eab558071 | "Copy each assumed: line into the report"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-42 | sab354fce2c42 | "Take Step a number by two buttons, Stand"                                                           | direction |      |       |      |          | Advice.          | holds      |       |
| claimsFields-41 | s45c814dca457 | "Take Let the reader edit code in color"                                                             | direction |      |       |      |          | Advice.          | holds      |       |
| claimsFields-30 | s3186d38cee3a | "The following command resolves a password that the"                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-31 | se0cfc45bbb9b | "Where no node runs, read the tables by"                                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-32 | s00cf689ecfd9 | "In BASE, take the facts and its Defaults,"                                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-33 | s1b1afe9d9420 | "Then, with the control of that row and"                                                             |           |      |       |      |          | Await the audit. | owed audit |       |

## Defaults

| id              | statement     | lead    | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsFields-34 | sffa97dd8e442 | "false" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-35 | saafe8515aea3 | "false" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-36 | s16138be25ee9 | "false" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-37 | saeec0a1b1a7c | "true"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsFields-38 | s26a4f26658e6 | "word"  |      |      |       |      |          | Await the audit. | owed audit |       |
