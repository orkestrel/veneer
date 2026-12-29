# Claims of symbols.md

Which case proves each statement of `references/symbols.md` in the `enterprise-veneer` skill?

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

## Symbols

| id              | statement     | lead                                        | role      | home           | proof                                                                                      | rows | evidence      | why                                                                                                       | state | today |
| --------------- | ------------- | ------------------------------------------- | --------- | -------------- | ------------------------------------------------------------------------------------------ | ---- | ------------- | --------------------------------------------------------------------------------------------------------- | ----- | ----- |
| claimsSymbols-1 | s5cf4274f31a6 | "Find an icon by a search for id=NAME"      | direction |                |                                                                                            |      |               | Advice.                                                                                                   | holds |       |
| claimsSymbols-2 | sa939d018b756 | "the line that holds it is the whole"       | claim     | guides.test.ts | "holds the symbol of every icon that a card or a fence names, as Bootstrap Icons draws it" |      | p65947f3da344 | Each line that opens a symbol equals the whole symbol that the icon file draws, from its id to its close. | holds |       |
| claimsSymbols-3 | s799a51c2b311 | "Copy that symbol into the hidden svg of"   | direction |                |                                                                                            |      |               | Advice.                                                                                                   | holds |       |
| claimsSymbols-4 | sec3627bc1668 | "screen.md § Build the frame"               | direction |                |                                                                                            |      |               | Advice.                                                                                                   | holds |       |
| claimsSymbols-5 | s5562f3d7bfa6 | "Copy only each symbol that the page draws" | direction |                |                                                                                            |      |               | Advice.                                                                                                   | holds |       |
