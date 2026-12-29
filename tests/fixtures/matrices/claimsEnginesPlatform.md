# Claims of engines-platform.md

Which case proves each statement of `references/engines-platform.md` in the `enterprise-veneer` skill?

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

## Before a card

| id                      | statement     | lead                                                 | kind | home | proof | rows | evidence | why              | state      | today |
| ----------------------- | ------------- | ---------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesPlatform-1 | s94a1d5a5c682 | "Call copy(), enter(), and acquire() in the handler" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-2 | s691bf8f91fac | "the browser refuses them anywhere else"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-3 | s4f74745c979b | "Write no catch for a member that returns"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-4 | s032cd9dd7bd0 | "a refusal arrives in the error or the"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-5 | sdbd1e2ea5d5e | "Write the refusal of an error event in"             |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerCopier

| id                       | statement     | lead                                                                | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesPlatform-6  | sace497d968e6 | "Clipboard calls of your own"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-7  | s57517c849566 | "a tooltip as the only receipt"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-8  | sba6abb22ea63 | "The element whose id a --copy button names"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-9  | s4b18a31c438c | "an input or a textarea gives its value,"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-10 | s6d84b2a7dd3b | "An empty output you add"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-11 | scb2639572456 | "You"                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-12 | s4541206a17cd | "The id of the button"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-13 | s6ddb24e46012 | "receives the words of the result"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-14 | sce940dc99f3b | "The button"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-15 | sef15f25c606f | "Engine"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-16 | s0b53a08fb358 | "The result that the button shows"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-17 | s9dda3961cdd6 | "The button"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-18 | sfb095ea981f6 | "Engine"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-19 | s5dfde855ca92 | "A write runs longer than 200 ms"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-20 | sae154699680d | "The button"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-21 | sd8a3515155fb | "Engine"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-22 | s08c1a0e18647 | "The result, for duration"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-23 | sf9321f2780f7 | "The output"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-24 | s1e633281925d | "Engine"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-25 | sab1aba094c1c | "Speaks a failure"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-26 | s62d8900b741b | "One more type beside the plain text"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-27 | s05dca8fda2c7 | "text/html, image/png, or image/svg+xml"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-28 | s7a6385db0c30 | "Words from (error)"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-29 | s6b7bfd2d30f0 | "for the output, and with undefined for the"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-30 | s30e0b75e8319 | "Label of the button after a failure"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-31 | s977096d561a2 | "Milliseconds that the button shows the result"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-32 | s3fb9ce536bbb | "0 keeps its label"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-33 | s92df229919c9 | "Listeners copy, result"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-34 | s3135a9686fbd | "Copies, and shows the result on the trigger"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-35 | sd938a0a704ff | "on every --copy button of the host without"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-36 | s7fba1050b6a2 | "The type that the last copy wrote beside"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-37 | s5c08dab97f5b | "The buttons that show a result"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-38 | s80d1366d14e6 | "the outputs that tell a failure"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-39 | sf4eefa5010aa | "each with the owner of what the engine"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-40 | sba3c3f9dcb97 | "Runs copy() for the pressed button"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-41 | s9ac0478ae408 | "Before the write"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-42 | s872c8e396348 | "prevented, the clipboard stays"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-43 | s03e6a991362c | "After the write"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-44 | s4d0c6afa11e6 | "error stands after a failure alone, format where"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-45 | s069840135876 | "An option stands in no Option row, or"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-46 | scf86b17196cc | "destroy()"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-47 | s8be69dd9326e | "the buttons and the role of each output"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-48 | s9fad59e05589 | "Refuse a script that trades the icon or"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-49 | s87bac2d5661f | "Give the button btn-body or a btn-KEY or"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-50 | s63fa050064b3 | "Refuse btn-link"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-51 | sb3b79c991b9b | "it takes no result color"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-52 | s032739318299 | "Give a button of another role, such as"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-53 | sc9a4257051da | "its label and its paint tell no result"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-54 | s84d0a8fa6ee7 | "Keep the button and the output out of"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-55 | scdc29a1f4199 | "Put the output after an input-group, not in"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-56 | s8350ba89f968 | "Write data-vn-copier-format=text/html on a table, image/png on an" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-57 | sa6ade2eef6c6 | "the alt or the aria-label is the plain"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-58 | s8be569220e6b | "Give an img of another origin crossorigin=anonymous"               |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerFullscreen

| id                       | statement     | lead                                                                               | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ---------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesPlatform-59 | s4b565866d05f | "requestFullscreen() in your script"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-60 | s7068a7d42bad | "a script that writes active on the button"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-61 | s234ce132549d | "The element whose id a --fullscreen button names"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-62 | s62879f0574cc | "no attribute of its own"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-63 | s058b97f8bdf4 | "The button"                                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-64 | s51ef6c283f31 | "You, as false"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-65 | s267379eafe2f | "then the engine"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-66 | sc712446fedf1 | "true while the host fills the screen"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-67 | s8cca7164c2b6 | "The button"                                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-68 | sd0eca419fee9 | "Engine"                                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-69 | s1b77bd46cfb4 | "The host fills the screen"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-70 | sba6235136732 | "Listeners enter, exit, change, error"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-71 | s9797a2d76278 | "The host fills the screen"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-72 | sb23f841803d6 | "Asks for the screen"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-73 | sb318d0670140 | "leaves it"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-74 | se4af3b346861 | "does either by active"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-75 | sac42a47cf146 | "Owns what the engine wrote"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-76 | s8d1437409ba0 | "Runs toggle()"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-77 | sb2ee43c387d9 | "Before enter() asks"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-78 | s58c0acb236c3 | "before exit() leaves"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-79 | s3d116f82d34b | "prevented, the host stays"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-80 | s2c30dd9f6c7e | "After the host entered or left, by the"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-81 | sd5f254a8c08b | "After the browser refused"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-82 | sdb014c82e085 | "An option stands in no Option row, or"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-83 | s9f8d200ac431 | "destroy()"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-84 | sc243e20753a0 | "aria-pressed and active are the page's own, and"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-85 | s6440fb9396f2 | "call exit() before it"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-86 | sb3b5ff0f818f | "Put the button in the host, and give"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-87 | s1069fb9a94a9 | "Keep the space around its content in the"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-88 | sb51e011c3c6e | "the sheet has no rule for a part"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-89 | s56956229eaae | "Put in the host each part that must"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-90 | sefc11d2c55b9 | "Pass container: host to createBootstrapTooltip() or createBootstrapPopover() for" |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerMode

| id                        | statement     | lead                                                                        | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------------- | ------------- | --------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesPlatform-91  | s21ba89374f4e | "A media query of your own"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-92  | se33d6bebb5ce | "a write of data-bs-theme on the host"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-93  | s4266d389c70e | "a part that stays in one mode"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-94  | s6a7593b2c78c | "write data-bs-theme on it, with no engine"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-95  | sfd0cbe2b469e | "data-vn-mode on html for the page, or on"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-96  | seb7386f44fef | "The host"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-97  | s2fc82ee310f5 | "Engine"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-98  | se7b65b2140b6 | "The mode that shows"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-99  | s526773f6521d | "the engine writes nothing else on the host"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-100 | s585b33eca0a9 | "The host"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-101 | sbbf228f9e4b1 | "You"                                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-102 | sae3c75cd846d | "The name that commandfor of each button lists"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-103 | s299e3cfd96be | "Each --mode button"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-104 | s2ea5a1139f5c | "You"                                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-105 | s11df7b87eda2 | "light, dark, or system"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-106 | sf08ecd188f57 | "the choice that a press takes"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-107 | sb753d3bb137d | "Each --mode button"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-108 | sd965e30251e9 | "Engine"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-109 | sde74d78f0d9c | "The value of the button is the choice"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-110 | s7be97cf02f6a | "First choice"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-111 | scdf7ffd406d5 | "light, dark, or system, which follows the device"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-112 | s3db02bf3da0e | "an attribute of another value counts as absent"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-113 | s641c5816a9fb | "Mode on paper"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-114 | sdbb621effc8e | "light or dark"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-115 | s8400270e178b | "Listener change"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-116 | s6cfdd03f5359 | "Takes a choice"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-117 | s28c36b390725 | "false where it stands already"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-118 | saac44143f267 | "The choice"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-119 | s0151316b5298 | "data-vn-mode keeps the first one"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-120 | s442517661f4e | "The mode of the choice"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-121 | s65adc1d75793 | "Runs select() with the value of the button"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-122 | s7abb949be952 | "After the choice changed, or the device's mode"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-123 | s5286cade5b5d | "never as the engine starts"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-124 | sb954359c4eb8 | "The choice option is none of light, dark,"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-125 | s4ce9c9f56f39 | "destroy()"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-126 | sd891a06735e8 | "data-bs-theme, and aria-pressed and active of each --mode"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-127 | sf86d7cc270f9 | "For the page, call createVeneerMode(document.documentElement, { choice })" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-128 | sa663a90bd37b | "the first frame shows the mode"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-129 | s73096804d19d | "Leave a part to the plugin, which starts"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-130 | seae21466ce96 | "Store event.detail.choice on change.vn.mode, and pass it as"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-131 | sd285c87186d2 | "the engine stores nothing"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-132 | s2ba7dd5576e7 | "Read a stored value by VENEER_MODE_CHOICES.find((choice) = choice"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-133 | sb31157623314 | "Write each button with command=--mode, the id of"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-134 | s1d1bd2cf7517 | "the plugin takes the press, and the engine"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-135 | sa38149e1afa8 | "Refuse a click listener, a select() call, and"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-136 | sd42f95809343 | "For the page, write an id on html,"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-137 | s3bedcbbfc9b9 | "Write the buttons in the markup before the"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-138 | s521c8c6203fc | "the engine writes a button that arrives later"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-139 | s4e9c95ff176f | "Expect no aria-pressed and no active on a"                                 |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerSticky

| id                        | statement     | lead                                                  | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------------- | ------------- | ----------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesPlatform-140 | s1248745a7107 | "A banner height written in CSS"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-141 | s4cb3900da4ae | "a write of --vn-sticky-size"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-142 | s9ce812f501d6 | "data-vn-sticky on the fixed-top part, one for a"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-143 | sf6c13a19dafb | "The content after the host"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-144 | s0bf533a64771 | "You"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-145 | s514be380a6f2 | "Starts at the foot of the host"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-146 | s29471b61475f | "A part that a # link names"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-147 | s73f6f1b3c733 | "You"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-148 | sf5cf990458b9 | "Lands clear of the host"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-149 | s29833521d292 | "A part that sticks"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-150 | s0a0230a40d25 | "You"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-151 | sacc8f29f8241 | "Sticks under the host, in the place of"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-152 | s81cc5ddbe588 | "from lg up"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-153 | sa7ae006181ab | "The root"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-154 | sbf6f92003233 | "Engine"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-155 | s055cf1ee27dd | "The height of the host"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-156 | s0a4970ac3cc7 | "The height of the host in pixels"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-157 | sf5fce9d75792 | "Owns --vn-sticky-size of the root"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-158 | s34efe327791d | "destroy()"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-159 | s3e2c89b0c626 | "--vn-sticky-size of the root is the page's own"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-160 | se989906cc1ba | "Call the factory in the entry module"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-161 | s5faa61484a67 | "Take the plugin, which waits for load, only"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-162 | sbef04f0545bf | "Add overflow-y-auto to a sticky-below part that can" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-163 | s40fa39105bfb | "Phone"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-164 | sa7318e6442c0 | "write sticky-lg-below on a part that is a"           |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerWake

| id                        | statement     | lead                                              | kind | home | proof | rows | evidence | why              | state      | today |
| ------------------------- | ------------- | ------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesPlatform-165 | sff488634ed8e | "A lock with no switch"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-166 | s334f48d5ce6c | "a visibilitychange handler that asks again"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-167 | s8b8ce0c21e68 | "a script that writes active on the button"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-168 | s454fcaed1647 | "The element whose id a --wake button names"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-169 | s801bae58dafd | "no attribute of its own"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-170 | se148edf2119b | "The button"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-171 | s8ba2dc7144ee | "You, as false"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-172 | sbe07d8fd75d5 | "then the engine"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-173 | s426e0cb0bc3b | "The value of requested"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-174 | sef330195dc80 | "The button"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-175 | s46257c94f2ed | "Engine"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-176 | sb94a70630da2 | "requested reads true"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-177 | s3ec28220010f | "Listeners acquire, release, change, error"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-178 | s140afd593caa | "The reader asked for the lock"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-179 | scf94d53607e7 | "The lock holds"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-180 | sd39aece6eb79 | "the browser can end it while requested stays"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-181 | s9287675e846b | "Asks for the lock"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-182 | s82a251455aba | "drops it"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-183 | s542276495318 | "does either by requested"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-184 | s08845e9a5e35 | "Owns what the engine wrote"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-185 | sd365803b166f | "Runs toggle()"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-186 | s43a31023d265 | "Before a request"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-187 | sa4f60f424172 | "before release() drops a held lock"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-188 | s6e3dcc66eba7 | "prevented, nothing changes"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-189 | s77c7af9f598a | "After the lock began or ended, by the"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-190 | sc61c5710581c | "After the browser refused"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-191 | s9a8090c6bfae | "requested reads false"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-192 | sdd1b5d50eb00 | "An option stands in no Option row, or"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-193 | s484a5990beae | "destroy()"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-194 | scec5ab138c5f | "the lock has ended, and aria-pressed and active" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-195 | sed772dc8830c | "Serve the page over HTTPS"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-196 | sb14bbf699ff4 | "Write in the output whether the screen stays"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesPlatform-197 | sfa7c96b4466c | "For a form-switch, await toggle() in its change" |      |      |       |      |          | Await the audit. | owed audit |       |
