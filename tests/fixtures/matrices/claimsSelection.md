# Claims of selection.md

Which case proves each statement of `references/selection.md` in the `enterprise-veneer` skill?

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

## Selection

| id                  | statement     | lead                                          | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | --------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-1   | sef42c40e2fbe | "Find the task by its verb or its"            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-514 | s1ba9ba236301 | "Where several rows serve one task, take the" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-4   | sd11d8f55cae0 | "Before you write markup, open the file and"  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-515 | s50cdca59cd3e | "For a title with no .md file, open"          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-6   | sac611dc54ed2 | "Before the first engine card, read § Read"   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-516 | s010d316f1687 | "Before the first card of each file, read"    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-8   | saeec7ae04ec7 | "For an uppercase word in a name, write"      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-9   | s59f19b341070 | "classes.md § Read a family"                  | direction |      |       |      |          | Advice. | holds |       |

## Read a card

| id                  | statement     | lead                                                | role      | home           | proof                                                                                      | rows | evidence      | why                                                                                | state | today |
| ------------------- | ------------- | --------------------------------------------------- | --------- | -------------- | ------------------------------------------------------------------------------------------ | ---- | ------------- | ---------------------------------------------------------------------------------- | ----- | ----- |
| claimsSelection-10  | se05217c6ed4e | "Copy the fence whole, then replace its ids,"       | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-11  | sad1e49f3876a | "Draw each name of the Symbols row by"              | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-12  | sf9d320a8528e | "each is an id of symbols.md"                       | claim     | guides.test.ts | "holds the symbol of every icon that a card or a fence names, as Bootstrap Icons draws it" |      | p65947f3da344 | The file holds one symbol for each name that a card or a fence of the skill gives. | holds |       |
| claimsSelection-517 | s162499d221c4 | "Import each name of the Create row from"           | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-518 | s7668323eec3f | "Where the row names a factory and a"               | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-519 | s12a28e32b6ee | "Write each part whose Written by cell names"       | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-520 | s1ed1512c4750 | "Where the cell also names the engine, write"       | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-15  | s0462564882bb | "Refuse a write to a part whose cell"               | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-17  | s84f25f7da3d6 | "Set an option by its Attribute on the"             | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-539 | s623ec66fad09 | "Where that cell reads none or the attribute"       | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-540 | s6fb0b46c1366 | "scope.md § Resolve options"                        | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-502 | s5c9571c20ee6 | "Listen to each event that the task needs"          | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-503 | s096fd66cf738 | "scope.md § Listen to events"                       | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-21  | sac0e1e3b45fa | "Write a command row of the Member table"           | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-22  | s9c90feb747a2 | "For a thrown code, correct what its row"           | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-23  | sdb6095caa623 | "scope.md § Catch errors"                           | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-24  | sde626626f954 | "Read a table that a card leaves out"               | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-541 | s4c8705caf9aa | "On a Veneer controller, also read element and"     | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-542 | sc41644008256 | "on a Bootstrap one, read element and isDisposed()" | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-543 | s56acbdf665aa | "Only call destroy() on a Veneer controller that"   | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-544 | s4e0e61234601 | "scope.md § Tear down"                              | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |
| claimsSelection-521 | s426249c4bc51 | "Call no member of a VeneerHoldInterface"           | direction |                |                                                                                            |      |               | Advice.                                                                            | holds |       |

## Getting started

| id                 | statement     | lead                                                  | role      | home | proof | rows | evidence | why     | state | today |
| ------------------ | ------------- | ----------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-28 | s6b2bba84d350 | "Before a row that takes the reader to"               | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-29 | s64e1a02f1535 | "The sheets bootstrap and styles"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-31 | s8aedb756d008 | "offcanvas-lg, nav-body"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-33 | sdde4d5d5a3fc | "createVeneer, createBootstrapPlugins"                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-35 | s4faad904f7ef | "createVeneerName(host)"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-37 | s30a2e7f20701 | "destroy()"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-39 | sfc4464de8a81 | "The attribute of a card, the options of"             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-41 | sbab76b0922a7 | "An event, such as shown.bs.tab"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-43 | s0ec2c5ecee6f | "preventDefault() on an event, such as hide.bs.modal" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-45 | s39455fa4835b | "commandfor, command"                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-47 | s61ba32d7d999 | "active, disabled"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-49 | s785245923ee9 | "data-bs-return-focus"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-51 | s85c9aeb76393 | "reading-flow-visual"                                 | direction |      |       |      |          | Advice. | holds |       |

## Customize

| id                  | statement     | lead                                                                  | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | --------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-56  | sb7ba6363eb1f | "A --bs- or --vn- token"                                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-58  | sde0c7becff2f | "data-bs-theme"                                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-60  | s038799089634 | "createVeneerMode"                                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-62  | sd87c439a2581 | "data-vn-theme"                                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-64  | s5ea58405f8fb | "data-vn-theme"                                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-506 | s5f73832ca652 | "contrast-check, contrast-field, contrast-outline, contrast-disabled" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-548 | s5ae395f339ff | "contrast-code"                                                       | direction |      |       |      |          | Advice. | holds |       |

## Layout

| id                  | statement     | lead                                               | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | -------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-68  | s6ed80c49a5eb | "Before a row that stands a part over"             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-69  | s5aff56e201cd | "Before a row that shows a set, follow"            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-70  | s32df0aa94ee3 | "col-BREAKPOINT-N, d-BREAKPOINT-none"              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-525 | s71de5836ed39 | "container, container-BREAKPOINT, container-fluid" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-74  | s4a8cbaec10e2 | "pane, row-cols-pane-md-3, row-cols-fit"           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-76  | s2af4ad6fae74 | "row, col, col-auto, col-N, order-N, offset-N"     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-78  | sb0a172162c20 | "g-N, gx-N, gy-N"                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-80  | s26b4c27449f9 | "gap-rule"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-82  | s2518912e9b0e | "createVeneerSplitter"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-84  | s6a231a25542d | "createVeneerFloater"                              | direction |      |       |      |          | Advice. | holds |       |

## Content

| id                  | statement     | lead                                                    | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | ------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-86  | scde44fd7a685 | "Before a row that opens a part over"                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-87  | s8d7762aeb1a0 | "Before a row that shows a set, follow"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-88  | s68a885b7bd7a | "h2, p, ul, code, del, ins, address"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-90  | s74340441e5fb | "h1 to h6, display-N, lead"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-549 | sd03885909e8e | "fs-BREAKPOINT-N"                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-92  | s993e79fcf91b | "text-balance, text-pretty, hyphens-auto, font-tabular" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-550 | s097f88fa306c | "text-pre-wrap"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-94  | sa67cc0ad3473 | "columns-N, columns-BREAKPOINT-N, break-inside-avoid"   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-96  | s3542f948dd9c | "list-multilevel, list-check"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-98  | s69579b151c44 | "prose"                                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-100 | s52b390e1c387 | "keycap"                                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-551 | se62d05510ae7 | "d-touch-none"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-102 | s76fb19d62c61 | "syntax, syntax-FAMILY, syntax-line, syntax-inserted"   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-104 | sa329938ca881 | "syntax-field"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-106 | sf34255e14f01 | "img-fluid, img-thumbnail"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-108 | s3db69c70a16a | "modal, carousel"                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-110 | s141af6e49d1e | "image-compare"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-112 | s495b14bd2bf3 | "ul, ol, list-unstyled, list-inline"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-114 | s4bd301eafd26 | "svg, a button for each point, list-group"              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-116 | s829b466c6ff8 | "dl, dt, dd"                                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-118 | sd8421a6cdb75 | "table, table-sm, table-hover, table-responsive"        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-120 | s0183429b4d12 | "table-sticky, table-sticky-start"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-122 | s53a471f345bb | "sticky-raised"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-124 | s2ecc52ad94d2 | "createVeneerTable"                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-126 | sbc263f2fec0c | "createVeneerResizer"                                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-128 | s037099019ac9 | "chart, chart-bar"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-130 | s6d00d82d1158 | "createVeneerFollow"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-132 | sf757271ce73d | "time with datetime"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-134 | s449ffaa89ff7 | "createVeneerTime"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-136 | s6ad27ffd4cfa | "createVeneerClock"                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-138 | s933e0ef29f20 | "createVeneerTimer"                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-140 | s9eb91a0807a9 | "audio or video with controls"                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-142 | se17d369167a3 | "createVeneerPlayer"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-144 | sc2d98def3d45 | "createVeneerPopout"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-146 | sbab4bbd4b0e7 | "figure, figure-img, figure-caption"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-148 | s06df12cad348 | "lang, writing-mode-vertical-rl, text-upright"          | direction |      |       |      |          | Advice. | holds |       |

## Forms

| id                  | statement     | lead                                                           | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | -------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-505 | s95dd306f026f | "Before a row that takes a value from"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-151 | s97fda3ca5b8f | "Before a row that takes the reader to"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-152 | saa82e30a4f79 | "form-control"                                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-154 | s97531b90935f | "appearance-textfield"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-156 | sfa57d764fb0d | "field-sizing-content, resize-none"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-158 | sa0d8cdd35f4d | "form-control-flush"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-160 | s04cf5b7c2607 | "form-control with type=file"                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-162 | s6dfbd6483386 | "createVeneerAttach"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-164 | seb96417b3e5a | "createVeneerIntake"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-166 | s0d0c6aeafe23 | "form-check, btn-check"                                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-168 | s82dd22128c04 | "form-check, btn-check, with type=checkbox"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-170 | s932a8ad366a5 | "form-check, form-switch"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-172 | s14e513b3f366 | "form-control-color"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-174 | se7f557a41083 | "form-range with an output"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-176 | s4dec60b8b2fc | "createVeneerInterval on two form-range"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-178 | s07597e88d407 | "range-vertical"                                               | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-180 | s0522b6e08083 | "input-group, input-group-text"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-545 | sc46b852589c1 | "form-floating, control before label, placeholder on input or" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-522 | s5b428248ff42 | "form-label, form-text"                                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-186 | s82e1ffe4a898 | "data-vn-form, required, minlength, pattern, type"             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-188 | sb13c59630dd4 | "required, pattern, was-validated, invalid-feedback"           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-190 | s047c81f78605 | "createVeneerForm"                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-192 | s4453aa7b4b75 | "autocomplete=current-password"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-194 | s1d86c41abd79 | "createVeneerPassword"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-196 | s3a37b8fc0e0f | "createVeneerForm"                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-198 | s92225a2e5bde | "details, btn-check with btn-body"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-200 | s39604860d499 | "form-control-code"                                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-202 | s7fa16cf367cc | "form-rating, rating"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-204 | s3bd9900547ad | "form-swatch"                                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-206 | s16c16f6e0698 | "createVeneerEditor"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-208 | sc2c463514ac9 | "createVeneerWizard"                                           | direction |      |       |      |          | Advice. | holds |       |

## Search and selection

| id                  | statement     | lead                                                           | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | -------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-210 | s8293743750b3 | "Before a row that takes the reader to"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-211 | s0a770251a3a2 | "Before a row that takes a value from"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-212 | sc5335d0d0b50 | "createVeneerAutocomplete"                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-214 | s01fcde0de31a | "data-vn-filter, data-vn-keywords, data-vn-empty"              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-216 | sb7bf41846f78 | "form-select"                                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-218 | s0fbcbdcb7eea | "createVeneerCombobox"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-220 | s075d9026f2c9 | "createVeneerTagger"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-534 | s07f341a6f335 | "command=--clear on a text, search, autocomplete, or combobox" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-224 | se37a6d6abc71 | "createVeneerPalette"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-226 | s519c977c7f21 | "createVeneerPalette"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-535 | s59eb206466e3 | "form with role=search, input-group"                           | direction |      |       |      |          | Advice. | holds |       |

## Components

| id                  | statement     | lead                                                    | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | ------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-507 | sd9f9f88586f2 | "Before a row that opens a part over"                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-508 | s36a0957f2141 | "Before a row that tells a result, a"                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-509 | s36c8f3637a53 | "Before a row that shows a set of"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-510 | s05c886540ce1 | "Before a row that takes the reader to"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-234 | sa2016a1e8bf5 | "section, card, form-text"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-236 | s7a30448a241e | "details, summary"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-238 | s239a7897441f | "accordion"                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-240 | s378e5f86e093 | "collapse"                                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-242 | seed3558ae904 | "alert alert-KEY"                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-244 | sc5163c3bacc4 | "callout callout-KEY"                                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-246 | s127a913f1767 | "avatar, avatar-group, avatar-ring"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-248 | sa91db161e52f | "badge"                                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-250 | s92b029df9e82 | "card, font-tabular, badge bg-KEY-subtle"               | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-252 | s0c98c5e1a701 | "status-dot status-dot-KEY"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-552 | sc1150b752478 | "status-dot-purple, bg-purple-subtle"                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-256 | s866a6f1617dd | "breadcrumb, breadcrumb-chevron"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-258 | s82618e49e246 | "a with href, icon-link"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-260 | s670ed06278fc | "btn btn-primary, btn btn-body"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-262 | s6cd6845d1a96 | "btn-xs, btn-xl"                                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-523 | s0b261ed8e48b | "hit-area"                                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-553 | s3f4eb6b0180b | "touch-target"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-266 | sc57b0193b818 | "aria-busy, aria-disabled"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-524 | s279f181ec5a7 | "toast, createVeneerConfirm, tab-content level, modal"  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-270 | s5abd832495de | "createVeneerConfirm"                                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-272 | s6be562e293a4 | "btn-group, btn-toolbar"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-274 | sc3a4a2ab58be | "createVeneerRovePlugin"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-276 | s2eb6925412d7 | "form-control with type=date"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-278 | s707370811980 | "createVeneerCalendar"                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-280 | s3fe16a8d8485 | "card, card-body, card-title"                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-282 | sfbf24c7da01d | "carousel"                                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-284 | s1e2e4d993c29 | "scroll-snap-type-x"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-286 | s07acf45f95d6 | "btn-close, data-bs-dismiss"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-288 | sabbcfd419159 | "dropdown, dropdown-menu, dropdown-item"                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-290 | s895c5c2c698a | "createVeneerMenuPlugin"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-292 | s430792c13f61 | "dropend"                                               | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-294 | scae167fa2e0e | "list-group, list-group-item-action"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-296 | s6863088e33bc | "list-group-rows"                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-298 | s26c3a6e4505c | "content-visibility-auto"                               | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-536 | s403cadbc22b9 | "aria-current, table-active, tile"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-302 | s66c192a707bc | "steps"                                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-304 | s8b031d62771c | "timeline, timeline-alternate, timeline-horizontal"     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-306 | s99ba17ef6fdd | "list-group, svh-lg-50"                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-308 | s54013150d32c | "table with chart-bar, table-sticky-start"              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-310 | sf60e499f4ea0 | "table-schedule"                                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-312 | s0001b56ba0b5 | "createVeneerDrag"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-314 | s42513c632b02 | "details in a ul"                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-316 | s727db1d6c60b | "createVeneerTreePlugin"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-318 | s8ecefb2f5eba | "org-chart"                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-320 | sc040bbd6f3fa | "modal with modal-header, modal-footer"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-322 | s2adc2b725520 | "navbar, navbar-expand-BREAKPOINT, sticky-top"          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-324 | sdd007124e3c6 | "nav-tabs, nav-pills, tab-content"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-326 | s65721dd4a97f | "tab-content level"                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-328 | sc9066097df1e | "createVeneerOverflowPlugin"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-330 | s05a41558c1cd | "offcanvas offcanvas-SIDE"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-332 | s0de177086dbd | "offcanvas-BREAKPOINT, offcanvas-titled"                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-334 | s77850853246d | "nav nav-pills nav-body flex-lg-column"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-336 | s7077ea4cf3e9 | "visually-hidden, createBootstrapTooltip"               | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-338 | s634d0a302a14 | "pagination, page-item, page-link"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-340 | saf8e2e21bf69 | "placeholder, placeholder-glow"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-546 | s38e5afa3111f | "h2 class=h6"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-547 | sdc51242f9165 | "data-vn-empty with hidden in VeneerTable or a listbox" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-344 | s20cf9f24dbdd | "createBootstrapPopover"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-346 | s6cf6de23df13 | "aria-label, title"                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-348 | s56a10276484d | "createBootstrapTooltip"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-350 | s9c9c2b9dc857 | "progress, progress-bar"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-352 | s93b2762d5dc6 | "progress-ring, progress-ring-bar"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-354 | s0f2db97bae75 | "meter"                                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-356 | s4e254ed33fd3 | "data-bs-spy=scroll"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-358 | scab995e90bcf | "spinner-border, spinner-grow"                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-360 | s5bea48246884 | "role=status"                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-362 | sbf54656522ec | "toast, toast-container"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-364 | se62aefbac59f | "createVeneerToaster"                                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-366 | sd37977eba872 | "createVeneerFollow"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-537 | s4efc2ceca459 | "dropdown, offcanvas offcanvas-bottom, badge"           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-511 | s24fa9aea8e50 | "form-check-input in a list-group"                      | direction |      |       |      |          | Advice. | holds |       |

## Page blocks

| id                  | statement     | lead                                      | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | ----------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-372 | s04a7cc880248 | "Before a row that shows a set, follow"   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-526 | sda1b8fe60c6d | "Before a row that takes a value from"    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-373 | s8123f97b6be9 | "display-5, lead, btn btn-primary btn-lg" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-375 | sd7e02ce10a6d | "container, py-5, row row-cols-md-3 g-4"  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-377 | s3443fa89d9dd | "bento, bento-tall, bento-wide"           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-379 | sdccc60ad1b56 | "figure, blockquote, blockquote-footer"   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-381 | sf46ed2f87fb3 | "card-subgrid, list-group-subgrid"        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-383 | s04a15ba28857 | "list-group beside a card, sticky-lg-top" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-527 | s92ce7efcb64c | "form-control with type=email"            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-387 | s16d036823bec | "createVeneerTime"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-389 | sa28c61ed32cf | "h1, btn btn-primary, command=--copy"     | direction |      |       |      |          | Advice. | holds |       |

## Helpers

| id                  | statement     | lead                                                                       | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | -------------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-391 | s36848f1d2d5e | "text-bg-KEY"                                                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-393 | s0be5cc9b7e86 | "link-KEY, link-body-emphasis"                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-395 | sf36595656c49 | "link-external, link-visited"                                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-528 | s06a6bbbbc746 | "--bs-focus-ring-width"                                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-399 | sec2ebc345f5c | "icon-link, icon-link-hover"                                               | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-529 | sa0033b6894f9 | "fixed-top, fixed-bottom, sticky-BREAKPOINT-top, sticky-BREAKPOINT-bottom" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-403 | s3e7b2a590c68 | "createVeneerSticky, sticky-offset, sticky-target"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-405 | s30e563ebdf24 | "ratio ratio-16x9"                                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-407 | s87fc39399478 | "vstack, hstack, gap-N"                                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-409 | s701ea6ac1576 | "stretched-link"                                                           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-411 | se99a214013f0 | "text-truncate"                                                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-413 | s305a2634900c | "min-w-0, max-lh-N"                                                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-415 | s4ad6f955a438 | "vr"                                                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-417 | s3b63f98ec4b3 | "visually-hidden, visually-hidden-focusable"                               | direction |      |       |      |          | Advice. | holds |       |

## Utilities

| id                  | statement     | lead                                                          | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | ------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-419 | sb08e7851e5f5 | "bg-body, bg-body-tertiary, bg-KEY-subtle"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-421 | s35e14c186f78 | "border, border-SIDE, rounded-N"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-423 | s274d460e5a39 | "text-body-secondary, text-KEY-emphasis"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-425 | sd6749c6ce109 | "d-none, d-BREAKPOINT-block, d-print-none"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-427 | s3de08c1190bc | "d-flex align-items-center gap-N, ms-auto"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-429 | se0884966387f | "float-start, float-end, clearfix"                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-431 | s0fcd244c4b58 | "user-select-all"                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-433 | sf66375a31d24 | "link-underline-opacity-N, link-offset-N"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-435 | sfdcb3a716bd3 | "object-fit-cover, object-fit-contain"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-437 | scff02ee8f72e | "opacity-N"                                                   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-439 | s15ecbf57f63a | "overflow-auto with tabindex=0"                               | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-441 | s4faf438c5b75 | "position-absolute top-0 start-100 translate-middle"          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-443 | sed79b619f08b | "bg-body, shadow-lg"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-445 | s241b9e7b56d1 | "w-N, h-N, mw-100"                                            | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-447 | sb11320de5e0f | "svh-lg-75, max-svh-lg-50"                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-554 | s1ad686906f2b | "max-svh-offset"                                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-449 | s9813a8290aa8 | "mw-measure"                                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-451 | sf3f7a51ddece | "mb-3, mb-4, row g-3"                                         | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-453 | s0f3833589b5f | "p-N, m-N, mb-N"                                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-530 | s954417c4b75d | "text-end, text-center, fw-semibold, text-nowrap, text-break" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-457 | s6ce8f72c825c | "align-middle, align-top, align-baseline"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-459 | sd53424c328ee | "invisible, visible"                                          | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-461 | s14329a01ec81 | "z-N, z-n1"                                                   | direction |      |       |      |          | Advice. | holds |       |

## Platform

| id                  | statement     | lead                                                 | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | ---------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-463 | s745b3a88fa35 | "createVeneerCopierPlugin, command=--copy"           | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-531 | s5a1e9745362b | "createVeneerFullscreenPlugin, command=--fullscreen" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-467 | seefeacce37cf | "d-print-none, d-print-block"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-469 | sae93357428a9 | "paper, paper-links, break-before-page"              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-532 | s543d12f1d383 | "createVeneerWakePlugin, command=--wake"             | direction |      |       |      |          | Advice. | holds |       |

## Screens

| id                  | statement     | lead                                                           | role      | home | proof | rows | evidence | why     | state | today |
| ------------------- | ------------- | -------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsSelection-473 | s966ab5426cb6 | "Before a row that shows a set, follow"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-474 | sc472cb9363ff | "createVeneerDrag, modal"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-504 | s240770f8d948 | "createVeneerForm, card-footer"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-478 | s179c0130853b | "createVeneerTable, createVeneerResizer"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-480 | s9601041f43b2 | "createVeneerTable, form-control-flush"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-482 | sfe2756fdfd0e | "createVeneerSplitter, createVeneerAttach"                     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-484 | s3f5bcc5b2d71 | "createVeneerForm, modal"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-486 | s866cce566435 | "offcanvas-lg, createVeneerTable, timeline"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-488 | sfeecc29cac0d | "createVeneerTimer, createVeneerWake, createVeneerToaster"     | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-490 | s5e381dfef54f | "createVeneerWizard, createVeneerForm, createVeneerCalendar"   | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-492 | sa7e1ddd50cbb | "flex-lg-nowrap svh-lg-75, offcanvas-lg"                       | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-538 | sf873d485d17b | "createVeneerTable, offcanvas offcanvas-end, createVeneerForm" | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-496 | s25cf10a5040b | "navbar, card-subgrid, accordion"                              | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-498 | s98070874707e | "nav-tabs, tab-content level, createVeneerForm"                | direction |      |       |      |          | Advice. | holds |       |
| claimsSelection-533 | s0035abb7d911 | "mw-measure, createBootstrapScrollspy, command=--copy"         | direction |      |       |      |          | Advice. | holds |       |
