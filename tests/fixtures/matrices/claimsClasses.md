# Claims of classes.md

Which case proves each statement of `references/classes.md` in the `enterprise-veneer` skill?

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

## Read a family

| id               | statement     | lead                                                              | role | home | proof | rows | evidence | why              | state      | today |
| ---------------- | ------------- | ----------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsClasses-1  | se7b6de5bcb4a | "Find a class by its Take when cell,"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-2  | s095c5db1a9f0 | "Replace an uppercase word in a name with"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-3  | s09a06a85702d | "KEY is primary, secondary, success, info, warning, danger,"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-4  | sef6304ace2e1 | "BREAKPOINT is sm, md, lg, xl, or xxl"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-5  | s53de0557438b | "SIDE is top, end, bottom, or start"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-6  | se76510ccdabd | "Replace FAMILY with comment, keyword, string, escape, constant," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-7  | s39faaa7785d8 | "Take the N of a Veneer class from"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-8  | s4faa98497545 | "To tune a look, set a token of"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-9  | s185d38624534 | "Where a fence follows a table, copy the"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-10 | s2160b3ddf55e | "Where a row names an engine card, take"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-11 | s4446592361f3 | "Say each state in words or in an"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-12 | s88506529b4e0 | "a class paints it and announces nothing"                         |      |      |       |      |          | Await the audit. | owed audit |       |

## Elements

| id               | statement     | lead                                           | role | home | proof | rows | evidence | why              | state      | today |
| ---------------- | ------------- | ---------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsClasses-13 | s66586e46ee67 | "fw-semibold on the summary, mt-2 on the text" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-14 | s3626ca401888 | "one name on a set that opens one"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-15 | s1e2af87a902a | "A marker or an arrow of your own"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-16 | sd5029d678932 | "role=tree"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-17 | s83b3b7a4cade | "take engines-components.md § VeneerTree"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-18 | s57a024ba4cfe | "min, max, low, high, optimum, value"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-19 | s42bfc778bd61 | "a label that says the value and its"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-20 | sf40a1694dacc | "progress for a capacity"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-21 | s2dc08639316e | "a color class"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-22 | scd105714cdc7 | "the bounds pick the color"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-23 | sde918a7f165c | "max, value, aria-label"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-24 | s3c252c0fa017 | "Bootstrap's progress markup around it"        |      |      |       |      |          | Await the audit. | owed audit |       |

## Components

| id                | statement     | lead                                                                   | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | ---------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsClasses-25  | s6094cfe4b362 | "img with alt, or span with an initial,"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-26  | s58fa76755ec6 | "width and height for the size"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-27  | sc045668c4222 | "take fs-N"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-28  | s9f72e8ea5177 | "role=group, aria-label"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-29  | s7ccaae872486 | "an avatar avatar-ring for each person"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-30  | sfad407146be6 | "A negative margin on each picture"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-31  | s1c5352d96fd8 | "An avatar in a group"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-32  | s2807f7a04b41 | "bg-body rounded-circle around a dot"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-33  | s293ff6874162 | "on a surface of another color, --bs-body-bg set"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-34  | sf2e7c944f329 | "A ring that marks a story"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-35  | s541563015fed | "take border"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-36  | s6592988fb170 | "role=note"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-37  | s8ff3e63c4ac9 | "aria-labelledby that names its first line"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-38  | s7e78f49e2c11 | "text-KEY-emphasis on that line"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-39  | s8b870fbde21c | "A result or a fault"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-40  | safd035d85758 | "notices.md § Resolve each notice"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-41  | sc54868fc4b73 | "The element around them"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-42  | sa49e25c9a819 | "form-control where a person edits"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-43  | sdc90df234e25 | "an input that opens a task item"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-44  | s2a96f065deef | "A class on each element"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-45  | s5b33b229e86a | "aria-hidden=true beside a word, or role=img with aria-label"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-46  | sfbc78d38e839 | "A dot as the one sign of a"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-47  | sa6170fdc19e1 | "No markup of yours"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-48  | s05bc07f71d39 | "The engine writes the class on its output"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-49  | sc8519f927fe8 | "engines-components.md § VeneerDrag, § VeneerTree"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-50  | s3e72b8cee184 | "engines-lists.md § VeneerTagger"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-51  | s685e2ff15f0b | "A write of the class"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-52  | s4b3a8da93542 | "an ::after rule of your own on the"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-53  | s9200c5e74304 | "kbd that holds one kbd for each key,"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-54  | s12c459943c8e | "code for a key"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-55  | s146f094f46ad | "a glyph with no name"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-56  | sf5d68399c7b0 | "code in a pre"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-57  | s0cfeeb68166e | "syntax-FAMILY on one span for each token"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-58  | s58f38a881a7b | "A highlight theme of another package"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-59  | s2b6a081c7485 | "bg-body-secondary under a marked line"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-60  | s7203ca88e5d0 | "The markup of the fence"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-61  | s477ea37e3d3a | "a script that paints the code at each"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-62  | sf786849d5560 | "contenteditable"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-63  | sf63949130009 | "a textarea that wraps"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-64  | s28f24f90067e | "Its line feed inside each line"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-65  | s2e5a413a0318 | "syntax-numbered on the code"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-66  | s4744883ccb8f | "syntax-marked on a line"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-67  | s6edb7c18d9a4 | "A number or a line feed outside the"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-68  | s876a08d09b4a | "syntax-line px-3"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-69  | s48a734267686 | "the + or the - in the line"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-70  | sb363676b7609 | "pre with bg-body-tertiary rounded py-3"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-71  | s9f4f6bea23d7 | "A tint with no sign"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-72  | sdf4a30336edb | "syntax-match on a hit"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-73  | s120894d1e25f | "one of the three on a finding, and"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-74  | s476161bff431 | "An underline as the one sign of a"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-75  | sc2f776b6fbbc | "row with g-N and col children"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-76  | sbd066dd297c6 | "col-N or row-cols-N in the same row"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-77  | s2890b24f1b37 | "A parent of the row or the bento,"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-78  | sce7afe053b1e | "pane on the row, or on a d-inline-block"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-79  | s89893780b6a0 | "row row-cols-1 with g-N, in a pane"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-80  | s9a5dd24813f5 | "row-cols-lg-4 in a narrow part"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-81  | s959d6a10b437 | "card, the direct child of a col of"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-82  | sf31fe3eadd91 | "card-img-top or any fourth part"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-83  | sfc42755b409a | "h-100"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-84  | s95f7cb6bf85f | "list-group list-group-flush in a card-subgrid"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-85  | s0bfd49faee9c | "10 rows at most"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-86  | sab352c3b4f12 | "A row left out of one card"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-87  | s7844176993a2 | "write it, with words for what is missing"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-88  | sb3ce61a7cf01 | "A pane around it"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-89  | s50be0a0354ed | "gap-N"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-90  | sc4174801060c | "Tiles of one size"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-91  | sea16184b9ae8 | "take row-cols-fit"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-92  | sd346118b1978 | "A direct child of a bento"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-93  | s94d0fcaf1ee2 | "Sizes that leave a hole in 4 columns"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-94  | see8f6bdbbc2c | "d-grid or d-flex with gap-N"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-95  | s4adc972c39b1 | "a row in an overflow-hidden"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-96  | s4561d5eb38ce | "A border on each item"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-97  | sc42f4a5a97bc | "for two items, take vr"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-98  | sff2a8474993a | "ol with the classes of the fence"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-99  | s991b265b07db | "aria-current=step"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-100 | s1ba381a88711 | "aria-invalid=true on a fault"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-101 | se3deb7e82d0b | "A form in steps"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-102 | s1e0cc2b89973 | "engines-forms.md § VeneerWizard"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-103 | sfa9d0ff3a0f3 | "ol with list-group"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-104 | sb065c46fb9b8 | "aria-current=step on the present event"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-105 | s4199db685d88 | "A color class on the time of the"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-106 | s243d376fc4ca | "timeline"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-107 | sbf3c3f896935 | "A narrow column"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-108 | se7a8621c29f9 | "timeline list-group-horizontal, in a named overflow-auto region with" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-109 | s4a5547e636be | "Events with long text"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-110 | s5adb76520334 | "A nested ul, or the list-group host of"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-111 | s3e37b702881b | "A border on each level"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-112 | s619602d9d6eb | "tree-lines list-unstyled on a named ul"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-113 | scce06acdcf2c | "one element, the box, first in each li"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-114 | sf5520dddc44c | "A tree of files"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-115 | saad4a0bd1353 | "take tree-lines alone"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-116 | s4da3c2a4676e | "engines-components.md § VeneerCalendar"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-117 | s92911388f03b | "a still month is a table with a"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-118 | s03a916da90dd | "A grid of div elements"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-119 | s323d16c24921 | "The engine"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-120 | s3bf84a1de533 | "in a still month, the part in the"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-121 | s507105325af9 | "A write on a day that the engine"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-122 | s0507e56dd2cd | "calendar-day"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-123 | s055c690e1330 | "the engine writes both"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-124 | s90168126a543 | "in a still month, visually-hidden words"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-125 | s583b084e25a1 | "The mark as the one sign of an"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-126 | se1fdfa485f7a | "table table-sm table-bordered"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-127 | sd3de46f39c37 | "a th for each half hour"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-128 | sb37db837cdfc | "rowspan"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-129 | s6a7fa6a2b03f | "h-100 on the block"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-130 | s3bb104dc56cb | "Two bookings of one time in one column"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-131 | s40e1dc1b3bee | "svg with role=img"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-132 | s74f0650f6ad0 | "text-KEY on a g for each series"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-133 | s6c4424157ba4 | "the values in words"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-134 | s888e6d141ce6 | "A chart library for a few series"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-135 | s201b5083c45a | "two series that differ by color alone"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-136 | s0988cb5d2579 | "Empty span with data-vn-share, a percent"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-137 | sa1cdf9b7e88b | "text-KEY"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-138 | s87daa000a4e4 | "A task in progress"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-139 | seda1212a706c | "take progress"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-140 | s2d0fd62d4205 | "chart-bar beside it on the span"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-141 | s2bbf05528faf | "A bar beside its number"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-142 | s5a7f04e64134 | "take chart-bar alone"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-143 | s6b38a138bc7a | "div before the progress"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-144 | sc0bb508b12f6 | "aria-hidden=true"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-145 | s2b9d5e1387ce | "the data-vn-share of the progress-bar"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-146 | s976bcf7992e4 | "An inline width"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-147 | s034b2cc903bc | "col- on a bar whose value a script"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-148 | s3fd1d95c71ab | "svg in a role=progressbar"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-149 | s8a3f59b3a14b | "pathLength=100"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-150 | s65efd9b2a531 | "a script that writes stroke-dasharray"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-151 | s7a21acae3729 | "An unknown length"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-152 | s0aac44167863 | "notices.md § Resolve each notice"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-153 | s025d127aea5a | "First child div of the article with progress,"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-154 | sfae4350b251e | "no overflow-hidden ancestor"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-155 | s320d1d22d85c | "A scroll effect that states no quantity"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-156 | sa2320dbce8bb | "a task in progress"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-157 | s343df7d5c6fd | "take progress"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-158 | sea8f97fe1be1 | "The range"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-159 | sdb38429e30c2 | "data-vn-share on the pane, its width in percent"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-160 | s229bf7379f41 | "Parts side by side"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-161 | s29e5968d2910 | "engines-content.md § VeneerSplitter"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-162 | sa8c509127ea3 | "A script that, on input, writes the value"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-163 | s65ac12ce0709 | "A drag handler of your own"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-164 | s881cda20df3c | "A ratio"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-165 | s4685e995a402 | "p with data-vn-player-captions"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-166 | s545d480cf30e | "engines-content.md § VeneerPlayer"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-167 | sad3ac46cc31f | "Captions that a script of yours times"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-168 | sa800b51741df | "section with bg-body border shadow-sm p-3"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-169 | s7034cf04764e | "each state in words"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-170 | sc05bb6e26e5c | "A mark as the one sign of a"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-171 | s636a27104536 | "print drops its fill"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-172 | s8ce346d737cb | "paper"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-173 | s5f722860b0f2 | "a with an address that starts with http"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-174 | s69ffd63a4f6e | "Addresses typed after each link"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-175 | sd646b8ee3ef5 | "paper"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-176 | sdc75bb06a9d9 | "a script that adds it before window.print() and"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-177 | sa46d3fd406f1 | "The class in the markup"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-178 | sacea3198f840 | "a second page for print"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-179 | s9fd608991a12 | "The class on a badge text-bg-secondary in the"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-180 | s81acac21e2e7 | "The badge on one label alone"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-181 | s46d0623f7d9e | "form-control"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-182 | sf266246dc650 | "inputmode=numeric, autocomplete=one-time-code, pattern, maxlength"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-183 | seeff2ca9ba25 | "One input for each digit"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-184 | s2961c95f2b8d | "form-control and a label"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-185 | s4ef8d910b972 | "border-0 on the field"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-186 | s72f243353393 | "contenteditable on a cell"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-187 | sa2443bea7c05 | "5 radios of one name in a fieldset"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-188 | sdc736411ddad | "aria-label on each"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-189 | s602e3608de10 | "text-KEY"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-190 | sae86ec8908d9 | "fs-N for the size"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-191 | s5af008e30b52 | "Buttons with a script"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-192 | scc81f8afe41e | "meter with min, max, value, aria-valuetext, in a"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-193 | s482a1cc3db22 | "the digits beside it"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-194 | s601c28ab2926 | "fs-N for the size"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-195 | s36bca64060c0 | "low, high, or optimum"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-196 | s32c595665b29 | "a row of glyphs"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-197 | sb8a9e5077f86 | "engines-forms.md § VeneerPassword, which writes is-valid"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-198 | s2116aba5dd38 | "a word for the state"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-199 | s800767c9fd06 | "valid-feedback for each rule"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-200 | s6850062039fe | "A radio in a label that names the"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-201 | s5bcc8fd6a311 | "text-bg-KEY"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-202 | s0bffb5c4e799 | "A swatch with no name"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-203 | s2a95aecdebda | "any color"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-204 | s3c9677e20a17 | "type=color"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-205 | s29cb12db4012 | "The body"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-206 | sa4b6d422aa8a | "maximum-scale in the viewport meta"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-207 | s3386d62712b0 | "form-range on an input"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-208 | sc268f9eb3711 | "a native progress or meter"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-209 | sfbce623825bc | "h-100 in a frame"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-210 | sb69ff7632a40 | "Bootstrap's progress"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-211 | s756b4f48b408 | "a rotate of your own"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-212 | seb94c18dfc31 | "form-control on the box"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-213 | s551c72d64ca3 | "for a list of values, engines-lists.md § VeneerTagger"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-214 | s54bcc84b4cdc | "input-group for more than one chip"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-215 | sbc215719a781 | "span with a btn-close that carries an aria-label"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-216 | s5456560a73c6 | "the engine writes its own"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-217 | s7e3409f64c8e | "A value that stays"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-218 | s4547ef34f0bc | "take badge"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-219 | s409459fa4fdc | "The host of engines-forms.md § VeneerIntake or §"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-220 | s420ae244db37 | "rounded-3 p-3"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-221 | sa90cf1b93f6a | "A host as wide as the page"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-222 | sfef5bbe4a8fe | "Outside an engine, remove the chip in your"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-223 | sf72e4fdf9d4b | "btn"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-224 | s2b164cf07d82 | "on a choice, btn-check and a second sign"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-225 | sdc201dab869f | "btn-light for a neutral action"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-226 | seb52befbb6e5 | "it keeps one mode"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-227 | sc1a7e3a1354a | "btn"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-228 | s8bce23eef669 | "in a btn-group, the class on each button"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-229 | s22d7d20ba560 | "btn-xs for a finger"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-230 | s33323f8763ed | "take btn-sm"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-231 | s07162e95c02d | "btn"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-232 | s564c8b33a851 | "an svg with aria-hidden=true"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-233 | sb6d7bf166b97 | "the word in a span with no class"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-234 | s55746a0198b7 | "the row"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-235 | s7ff76dbe0f5f | "engines-components.md § VeneerOverflow"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-236 | s0fa207c2d7b6 | "aria-label beside the word"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-237 | sdcd04589fa36 | "a class on the span of the word"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-238 | s6d4d771c6d14 | "a removal of the class from a folded"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-239 | s8c14cbdab71c | "the engine does it"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-240 | s8d9cb929bf2f | "accordion"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-241 | sa2749f8a00ad | "A glyph of your own in the button"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-242 | s5289c068c888 | "ol with breadcrumb"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-243 | s5a34d881f390 | "A glyph typed between the crumbs"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-244 | s502900f665fb | "nav"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-245 | sed9ab721bf09 | "the class on each nested nav"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-246 | sc6fe5cfb4e85 | "the current link by § Composables"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-247 | s6873725ff07c | "link-body-emphasis on each link"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-248 | s376e044a4ee5 | "nav"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-249 | s3db3ec4f843a | "nav-link children"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-250 | s51dfab2c43ae | "aria-current on the current link, or the active"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-251 | s3febde8d4b3c | "nav-tabs, nav-pills, or nav-underline with it"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-252 | s6ff5b27ab6e3 | "ul with list-group"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-253 | s374fdf1bfd61 | "one list-group-item button in each li"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-254 | sd08d3c85a848 | "list-group-numbered, list-group-horizontal"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-255 | sf22b4611c901 | "a button in an a"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-256 | s7a8c066a4216 | "offcanvas-BREAKPOINT"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-257 | s0c602098facc | "layout.md § Open a drawer under a breakpoint"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-258 | sc036b0eee49d | "offcanvas, a drawer at each width"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-259 | s787ad4fd358a | "data-bs-custom-class on the trigger, or the root of"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-260 | sdefc16265b09 | "Color as the one sign of the role"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-261 | sbe0a4e9f258f | "As popover-KEY"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-262 | s1eb30c81ae13 | "A long form"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-263 | sacaa2cf78f8f | "take modal"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-264 | s10b2325f9a29 | "As popover-KEY"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-265 | sa2b69cb48edb | "A text of several screens"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-266 | s8979bfbc9c62 | "take offcanvas"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-267 | sed6f44d202cc | "sticky-top bg-body on the heading of each section,"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-268 | s7944efdc028b | "A scroll handler that adds a class"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-269 | s1b15430fa89e | "table in a named table-responsive position-relative with svh-N"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-270 | sb806e1ad8f94 | "sticky-top on the cells"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-271 | s685ffc37c071 | "a second table for the head"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-272 | s390d95d628a4 | "Write the class where the look differs from"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-273 | sd010fa8af943 | "Refuse a rank picked for its size"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-274 | s52e5c68b0eca | "screen.md § Write a button"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-275 | sa94f86aeafcb | "For one panel, take collapse"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-276 | s218f60aef0de | "Refuse a slash or a dash typed in"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-277 | s10350b288853 | "Write aria-hidden=true on an icon, and a visually-hidden"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-278 | s2b9246061b00 | "For a dark menu, write data-bs-theme=dark"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-279 | s8b6816abacbb | "Refuse dropdown-menu-dark"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-280 | s7989cb0e9304 | "On a split toggle, write a visually-hidden name"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-281 | sdfc43fc5e357 | "Around a toggle at the end edge, write"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-282 | s7e6c0d8f8571 | "Refuse a placeholder in the place of a"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-283 | safb2fa6fca91 | "Refuse a div with a click handler"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-284 | s69c54363b4cc | "Write aria-invalid with them, or leave all to"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-285 | s53fd7bfb3320 | "Refuse was-validated before the first submit"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-286 | s328b7949016b | "Pick the list by records.md § Resolve each"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-287 | sc8ee8eed1d16 | "Refuse list-group-flush with them"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-288 | s78701d1051bb | "Ask each question that blocks the page in"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-289 | se38cd525eef8 | "Refuse the native dialog that enterprise-bootstrap gives"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-290 | s13bf8e34f314 | "layout.md § Open a drawer under a breakpoint"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-291 | s1dd2867c03c9 | "Pick the way by ways.md § Resolve each"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-292 | sc41b0166157a | "Write one look on a nav"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-293 | s036c988d3dd3 | "For a dark bar, write data-bs-theme=dark"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-294 | s4281a4b2b80b | "Refuse navbar-dark"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-295 | s46af3f732423 | "layout.md § Hold panes at one height"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-296 | s5270b9020f55 | "Refuse tabs for views that the reader compares"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-297 | s0b96b861cb02 | "show those together"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-298 | s87182ba24b1c | "Refuse a link that leads nowhere"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-299 | s0a34370375cb | "notices.md § Resolve each notice"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-300 | se228d0ce402a | "notices.md § Resolve each notice"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-301 | s0ee686bfe375 | "notices.md § Resolve each notice"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-302 | sd819b9fab142 | "Write the role as a word in the"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-303 | s290ce67cbd3e | "Refuse table-dark for dark mode"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-304 | s347cb354d4ea | "Write them in a template of your own"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-305 | s2a1487e0360b | "notices.md § Resolve each notice"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-306 | s581f50855961 | "layout.md § Clear a fixed banner, § Place"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-307 | s4652f4f0d431 | "paint.md § Paint focus and selection"                                 |      |      |       |      |          | Await the audit. | owed audit |       |

## Composables

| id                | statement     | lead                                              | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | ------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsClasses-308 | s6ab567e8fae4 | "aria-pressed on a toggle"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-309 | s8f0c2a4482f6 | "aria-current on a current part"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-310 | sbbc4a14ad9f5 | "A write of it on a part that"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-311 | sc5ac6b7e939b | "aria-disabled=true, tabindex=-1 on a link"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-312 | s6ed20591fa63 | "on a button, the disabled attribute"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-313 | sfb0d52472a21 | "A control that never applies"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-314 | sc69a3ced6cfd | "leave it out"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-315 | s4b945c98bfa0 | "Current rule"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-316 | s92343b864457 | "on the current row, link, or page number,"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-317 | s368015a6dc1a | "The sheet paints it as active on a"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-318 | s1aefa235e796 | "Leave active and aria-selected on a tab, a"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-319 | s6eb33d526ea3 | "scope.md § Bootstrap families"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-320 | s125ca7f63a6a | "On a menu item that the reader ticks,"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-321 | s09c18c532817 | "on an option that the reader ticks, role=option" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-322 | sc15ce9128276 | "The sheet keeps the room of a check"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-323 | s22a176c31a0c | "Refuse active, a glyph of your own, and"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-324 | s4469325d0d39 | "the sheet draws no mark beside an svg"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-325 | s9a501065efbb | "Where a btn must keep the focus while"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-326 | s2e388a59d337 | "the class paints it as disabled, and the"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-327 | s6087d8accc00 | "Read the state of an engine from its"            |      |      |       |      |          | Await the audit. | owed audit |       |

## Modifiers

| id                | statement     | lead                                                                       | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | -------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsClasses-328 | sef998df3f29f | "status-dot, with its word"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-329 | sc7a4d141fd65 | "paint.md § Ink a mark"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-330 | s10a58a9bb6e7 | "text-bg-KEY of the same key"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-331 | sf33f0f3ee380 | "take status-dot"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-332 | sbb4439e2a28f | "carousel"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-333 | s9b836fa50587 | "Slides of photos"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-334 | sac0bd4d6f6b8 | "The root or a container"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-335 | se3b45305a4e1 | "paint.md § Hold the contrast bars"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-336 | s3e3779acb1e0 | "A border color for each button"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-337 | sdec04a6df30e | "As contrast-outline"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-338 | s2dbbe9577513 | "border-dark on each box"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-339 | s6618f6657bac | "As contrast-outline"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-340 | s4c6659a39f73 | "border-dark on each field"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-341 | s929fe352a5f8 | "As contrast-outline"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-342 | s75ca91ab3aef | "A disabled part with no reason beside it"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-343 | sd586856c88e5 | "As contrast-outline"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-344 | sd929031bc077 | "a progress-bar with no bg-KEY, or a native"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-345 | s1436f0734186 | "A color for each bar"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-346 | s4fd062093803 | "The part, or the root"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-347 | s8af336de8d71 | "A part whose edges fall under the bar"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-348 | s64a90a209a7a | "The host of engines-components.md § VeneerDrag"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-349 | s4af846d08544 | "bg-KEY-subtle written during a drag"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-350 | s5bbf7f995e2e | "tab-content with tab-pane, or the div around the"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-351 | sf2c58125fe4d | "layout.md § Hold panes at one height"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-352 | sba97dc5a89db | "A height in a script"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-353 | s2746ee15d5dd | "d-none on a view"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-354 | sa3094aef3f68 | "The host of a list engine"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-355 | sbe13640ab41e | "engines-lists.md § VeneerCombobox"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-356 | s023485f834ed | "A height on the list"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-357 | s8c62e289712a | "On the banner, engines-platform.md § VeneerSticky"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-358 | sf012bb058e13 | "sticky-top beside it"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-359 | s88fd022ce9d0 | "an offset of your own"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-360 | se41b7a1de26c | "As sticky-below"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-361 | sc57fe96e7a80 | "layout.md § Clear a fixed banner"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-362 | s7fbea995203c | "pt-N picked by eye"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-363 | s2149b1218032 | "As sticky-below"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-364 | sc28a0795c0ae | "an element with an id"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-365 | s7118cf8fcfa7 | "An empty anchor before the heading"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-366 | sd920c93a96d6 | "Where a sticky-below part can outgrow the window,"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-367 | sb8ba30d5eb94 | "Where a status line must wear the emphasis"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-368 | s9e8bfb7c0bf6 | "At rest write secondary, which paints no fill"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-369 | s9c46619efaa7 | "patterns.md § Report a result"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-370 | s4c6f7a87b14f | "Refuse bg-KEY-subtle, text-KEY-emphasis, or status-dot-KEY on that line," |      |      |       |      |          | Await the audit. | owed audit |       |

## Utilities

| id                | statement     | lead                                                                | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | ------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsClasses-371 | sc2afe0dfda2a | "The body or a frame of cards"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-372 | s14117460aa2a | "text-KEY-emphasis on it"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-373 | s4a0bee06f779 | "text-KEY on it"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-374 | se259e91ee963 | "All three on one element, with border"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-375 | sc431ff87bdd3 | "A state"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-376 | sb0e40d089a85 | "take a KEY"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-377 | s8694782c3cae | "border"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-378 | sd03023bd53d3 | "A place for files"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-379 | s621ab32d51ae | "take drop-zone"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-380 | sa6dff1e6d6a6 | "border-0, with border-SIDE for the narrow screen"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-381 | s47c39c066025 | "border-KEY or border-N, which it ignores"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-382 | s448e6f7022a5 | "overflow-auto"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-383 | s0204b427b1fa | "layout.md § Hold a window at one height"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-384 | s9e07d7b1e19f | "N"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-385 | s580de31e92af | "25, 50, 75, 100"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-386 | saf709b5f6bc0 | "vh-100 on a phone"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-387 | s39ed9ce5230b | "h-N on the same element"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-388 | sf464873630b7 | "overflow-auto"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-389 | s0ece20aa1c0b | "N"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-390 | s09be64a22626 | "25, 50, 75, 100"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-391 | s16cec2f47033 | "A region that must hold its height"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-392 | s9a0adfec8847 | "take svh-N"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-393 | sa8802e653053 | "A child of d-flex"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-394 | s01704f519ffa | "text-truncate or overflow-auto in it"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-395 | s56e8111fe914 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-396 | sa4e602a11c20 | "A fixed width"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-397 | s8b4f568c93dd | "form-select in a cell of a table-responsive"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-398 | s21b4094f53e0 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-399 | s04b71ac361bc | "A paragraph"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-400 | s057cc10a9c3b | "A th in a table-responsive"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-401 | s43984a7f135c | "min-w-xl-0 to lift it"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-402 | sde135a9fd235 | "N"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-403 | s7cb22c4d77ec | "12, 18, 24, 30, 36"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-404 | s71d57e3eace7 | "A flex child"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-405 | s4d5a4f4308fe | "a table that fits its screen"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-406 | s0ffe0d85ab0a | "The status or feedback line"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-407 | s4695fd242021 | "N"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-408 | sd0e293f6d32c | "1, 2, 3"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-409 | sfea080a839f6 | "Filler text under invisible"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-410 | s62649bb836dd | "overflow-hidden with a button that shows the rest"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-411 | s298bcd90ab5b | "no padding on it"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-412 | sdda8c3141b56 | "N"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-413 | s5af0ced54da9 | "2, 3, 6"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-414 | sc408b83cf3f2 | "A cut in a script"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-415 | s011fc0c84f91 | "p, or the element around the text"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-416 | s92db144088a4 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-417 | s12438de6b30a | "mw-100 beside it"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-418 | sb32ef7fdb5f7 | "a table or a grid"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-419 | s177445dc33e5 | "btn btn-xs btn-link in a sup"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-420 | sde5d1111985e | "a button of one small glyph"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-421 | sed5fa0769b8e | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-422 | s7dfc2a8a352f | "dropdown-toggle"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-423 | s7d39351413ae | "a neighbor within 24 pixels"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-424 | sf1bef05b681e | "min-lh-N for the empty field, max-lh-N for the"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-425 | s5d10e735d7d6 | "rows sets no height beside it"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-426 | s1786fa20a728 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-427 | s326453d564d0 | "A select"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-428 | s243855ee3f89 | "a field in a table cell"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-429 | s578341160c95 | "textarea, or an element with overflow-auto"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-430 | s534d0c4bdb30 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-431 | s09d96eaaea18 | "Panes"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-432 | sfb8599d81638 | "engines-content.md § VeneerSplitter"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-433 | sf3f904edf4d7 | "type=number"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-434 | s2eb57b82b91f | "a minus and a plus button"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-435 | s7f448e211dd3 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-436 | s9cefe8a12e81 | "A number field with no buttons"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-437 | sdedba7a86c75 | "Each row of the list"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-438 | s9b0462bc3ccd | "--vn-content-visibility-size"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-439 | sec36d9f923c0 | "Rows with a menu"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-440 | s4182032b0c5c | "list-group-numbered"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-441 | s2a83686bd779 | "A region with overflow-auto"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-442 | sba35c246d444 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-443 | sbe6639c9817a | "The root of the page"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-444 | s5612ba36220b | "scroll-snap-type-x on a named d-flex gap-N overflow-x-auto region" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-445 | sc217f9ebcd8c | "scroll-snap-align-start flex-shrink-0 col-10 on each child"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-446 | sf5d628fbc8e2 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-447 | s1a373cd70a99 | "One slide at a time"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-448 | s513d11a907ea | "take carousel"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-449 | se4dd15c2253c | "svh-BREAKPOINT-N"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-450 | s136b89a16cb8 | "a named region with tabindex=0"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-451 | s8b7472b7bf52 | "A region in a region"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-452 | s8cff7d9b9968 | "A named region with tabindex=0"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-453 | sbce9a9fd4984 | "A page that scrolls sideways"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-454 | sa75ccfa4f41d | "layout.md § Own one scroll region"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-455 | s74ddaf0ec15b | "A region in a region"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-456 | s09b32ac601f4 | "A heading or a caption"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-457 | sf587c230b01b | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-458 | sf1739d9c1466 | "br for looks"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-459 | s567b2bb62bf4 | "a long paragraph"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-460 | s544d4857652e | "p"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-461 | s06b414b4e983 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-462 | s187bcd95e3e7 | "A field that the reader types in"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-463 | s64e29392d77f | "The label, in equal padding"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-464 | s7e657fd8a7b2 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-465 | s314c6dba699c | "A negative margin"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-466 | s178150722c50 | "A headline of several words"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-467 | s19d3f40ba29d | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-468 | se7e6113ecb1e | "One short word"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-469 | s696de9f5cdf8 | "running text"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-470 | s5626166d41f5 | "Each entry of a list of sources"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-471 | s9d0587388faf | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-472 | s981f4537791d | "Spaces or a tab"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-473 | s37748b53a6d0 | "text-end in a column of amounts"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-474 | s61b8591f6605 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-475 | safabc17b2b99 | "font-monospace for an amount"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-476 | s95af4c76d6d5 | "The code"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-477 | sa0a63a82be6b | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-478 | sf87bde773045 | "An amount"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-479 | sef501421711c | "A span"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-480 | s14e3dd2aa2c1 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-481 | s6e818ed43e3a | "A sentence"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-482 | s644b736337d1 | "code or a serial number"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-483 | sd61f87ecaece | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-484 | seae893da5afc | "Running text"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-485 | s86b53a03da1e | "lang on the element or the page"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-486 | s0f33f54ddfc8 | "hyphens-none inside the other"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-487 | s02da358d2416 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-488 | s0d7929da0ed7 | "A hyphen typed in a word"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-489 | s83dd822e14af | "d-inline-block w-100 or break-inside-avoid on each item"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-490 | s3739ebf4b62e | "N"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-491 | sc297436263c8 | "2, 3"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-492 | safcc9cf6fe49 | "Controls in tab order"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-493 | sdd00bb73490b | "take row"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-494 | s867f0e71d8a2 | "A child of columns-N"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-495 | s8542346541f9 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-496 | s2e4830ff5802 | "A second block for each heading"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-497 | s3093748eaaf3 | "mark with padding or rounded"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-498 | s27c36b71a1ae | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-499 | s36c83d01b459 | "A br in the mark"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-500 | s7860d376c263 | "The label"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-501 | s43d03b482ca6 | "lang for its language"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-502 | s843ddc118ea9 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-503 | scb379611a7eb | "A rotate of your own"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-504 | sc1c03063d1f3 | "writing-mode-vertical-rl"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-505 | s8a0d008e3201 | "a short code"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-506 | sa16d828774a4 | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-507 | s0a8369238dec | "A word of more than a few letters"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-508 | s42cefc1c78a8 | "em with fst-normal, in an element with lang"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-509 | s43890f09664f | "none"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-510 | s5b09b4f22b96 | "Latin text"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-511 | s73bbfbfd8271 | "take em"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-512 | s74c0866c28ef | "ul"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-513 | s8a79ee3e1b73 | "A glyph typed in each li"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-514 | sc29f6cd56e4a | "a task that can be open"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-515 | sa7c05e5807d4 | "ol, with ol in its li"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-516 | sdc1a7fe0d87b | "start and value for another number"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-517 | s636372f4175c | "Numbers typed in the text"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-518 | s84ea1159080d | "a with target=_blank, or the text around several"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-519 | scd0c943f17ec | "An arrow glyph beside it"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-520 | scfc8b6e977b1 | "The list around the links"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-521 | sbf3ba55a5bac | "link-KEY on the links"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-522 | sc1150276078a | "navigation"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-523 | s6bcea015baa0 | "a"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-524 | sca455c5b0b27 | "text-decoration-none in running text"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-525 | s5505af93c45a | "object-fit-cover on an img in a ratio"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-526 | s60b044eb0f98 | "A second crop of the file"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-527 | s64a22299e7b2 | "width and height at a whole multiple of"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-528 | sfe967606659b | "A photo"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-529 | s9c21caed0dc6 | "A card, a figure, or an item of"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-530 | s353589b942ce | "A block longer than a sheet"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-531 | s583760d522ba | "A section of a paper"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-532 | saf64ec0b3972 | "Empty lines"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-533 | sba06d3bc0f1e | "d-flex flex-wrap with gap-N"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-534 | s4dc7de82ad9f | "A width on each item"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-535 | s5f4009f02137 | "d-flex or d-grid on the parent of the"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-536 | s4f96ed16aa48 | "A positive tabindex"                                               |      |      |       |      |          | Await the audit. | owed audit |       |

## Tokens a class reads

| id                | statement     | lead                                                                                           | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | ---------------------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsClasses-537 | se06cfbaac65f | "The root or a theme scope"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-538 | sf9e1d736180d | "The color of bg-page"                                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-539 | sf5c15a6bd422 | "The root or a theme scope"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-540 | sedcfe9424878 | "The ink of one family of code"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-541 | s76339aa236f3 | "The syntax-numbered element"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-542 | sba22b22b0cb7 | "The width of the numbers"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-543 | s49f163d2d49f | "2ch without it"                                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-544 | s4d080988dac3 | "The root or a theme scope"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-545 | sfd054d7300d4 | "The three colors of the purple mark"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-546 | sd07eaedd1847 | "The avatar"                                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-547 | s3da544b0fb53 | "Its side"                                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-548 | s7417657c17c6 | "2.5em without it"                                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-549 | sfc3b134181f7 | "The root or a container"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-550 | s5dd2a9417138 | "The size of the heading"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-551 | sd49c33f77610 | "write clamp() for a size that follows the"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-552 | se09b9c4b5eee | "The row-cols-fit row"                                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-553 | s612005ae3ed5 | "The least width of a column"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-554 | sd84e4d4df5ce | "16rem without it"                                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-555 | s73b1cafec658 | "The content-visibility-auto row"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-556 | sd439649b78c7 | "The height that a row holds before it"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-557 | sa950038a982f | "1.5rem without it"                                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-558 | sbcba11485a15 | "The host of a list engine"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-559 | s3b93c6a16c53 | "The most height of the open list"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-560 | s5829f1d2cd0e | "16rem without it"                                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-561 | sbd1015c54da7 | "The data-vn-tree host or a nested list"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-562 | s933989103503 | "The step of each level"                                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-563 | sca7c28dfcd8d | "1.25rem without it"                                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-564 | s1243471afcda | "The root or a container"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-565 | s4c226ede819f | "The space between a text and its caret"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-566 | sa866d49b8ec1 | "0.75rem without it"                                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-567 | s2e893506b52f | "The data-vn-splitter host"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-568 | sfbf47205099e | "The width of the separator"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-569 | s76abe2392fd7 | "1.5rem without it"                                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-570 | sb1c63ff3f523 | "The data-vn-drag host"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-571 | s7f35dc29588b | "The drop line"                                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-572 | s1a8d6fb1a821 | "the surface of the list under a drag"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-573 | sbfb39f4f0ddf | "The data-vn-drag host"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-574 | s4045f3ba5607 | "The width of the line"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-575 | s962a2d8cffad | "the opacity of a dragged item"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-576 | sf0b5f5d6466f | "the height with no item"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-577 | s7c18da4198a5 | "The status-tooltip output, or a rule for the"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-578 | s24d223450f00 | "The surface and the words of a refusal"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-579 | s07f69d19445e | "--bs-danger-bg-subtle and --bs-danger-text-emphasis without them"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-580 | se03a40d44139 | "The root or a theme scope"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-581 | sa410037c4a88 | "The surface of a toast"                                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-582 | s231c142aac82 | "The data-vn-toaster host"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-583 | sb8d26984a5b1 | "The lines that a toast shows"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-584 | s0e30cc79f43c | "5 without it"                                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-585 | sd1d3b6f928b1 | "A carousel-body-emphasis"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-586 | s906228b27335 | "The opacity of an arrow or a point"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-587 | sdfe8b05d8bd5 | "The root or a theme scope"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-588 | s33c4c8656b3c | "The ink of the links at rest"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-589 | scf92ce26d581 | "the ring of the toggler"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-590 | s0a24379a6656 | "The root or the blockquote"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-591 | sb28d8a808845 | "The mark before the source"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-592 | s762fba6308a0 | "'' draws none"                                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-593 | sc3a78f5e3bfc | "The breadcrumb"                                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-594 | s9b0e9b21dc08 | "The mark between two crumbs"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-595 | s95fb7efa002c | "it wins over breadcrumb-chevron"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-596 | sb72a49e08a47 | "The link-external element"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-597 | s8fdae49bb8e2 | "The words that a screen reader adds"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-598 | s732f29e65d12 | "keep the space before them"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-599 | s8c3c448988df | "The root, for a test alone"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-600 | s538ba4c41a9e | "The room that the device takes"                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-601 | s6f2c67ea2aa2 | "layout.md § Place a bar at an edge"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-602 | s9faf013061bc | "The element with the gap-rule"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-603 | s37ffba572a79 | "The line"                                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-604 | s0cf21b3e5d62 | "The scope that sets the color of the"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-605 | s1aaf55cf29a4 | "The fill and the edge under the pointer,"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-606 | sb8321dd457d2 | "The same"                                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-607 | sa7d76618f06f | "The word and the edge of a btn-outline-KEY"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-608 | s89b031bc1907 | "The same"                                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-609 | sc9ff613df7df | "The ring of a focused button, as three"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-610 | scceb59e048b3 | "its opacity"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-611 | s855149035096 | "The same"                                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-612 | sbd2cfd83742a | "The surface, the text, and the lines of"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-613 | sef9cfda2dd2c | "The same"                                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-614 | se23daac694ed | "The surface of a striped, a hovered, and"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-615 | s1b43aa367b53 | "The root or a theme scope"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-616 | seba41f3f0339 | "The edge of a focused field"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-617 | s6ab787a91360 | "the thumb under a press"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-618 | s258c35f58505 | "a floated label"                                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-619 | s4c5c2170b510 | "The root or a theme scope"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-620 | sa2cbcbb47ad1 | "The glyph and the ring of a checked"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-621 | see89971d8a45 | "Write each color for the light and the"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-622 | s5243ca8d096c | "paint.md § Hold the contrast bars"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-623 | s10f46e62067b | "Refuse a write of --vn-sticky-size, --vn-splitter-size, --vn-toaster-size, --vn-toast-delay," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-624 | sb5f6394a525f | "their engines write them"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-625 | s5678d9cc4303 | "Refuse a write of --vn-status-color, --vn-status-icon, --vn-status-ink, and"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-626 | sc5016f65f3ee | "take a status-dot-KEY"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsClasses-627 | s1375771fb077 | "Before you read --vn-inset-keyboard, set navigator.virtualKeyboard.overlaysContent to true"   |      |      |       |      |          | Await the audit. | owed audit |       |
