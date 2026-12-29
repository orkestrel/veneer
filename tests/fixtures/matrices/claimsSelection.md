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

| id                | statement     | lead                                          | role | home | proof | rows | evidence | why              | state      | today |
| ----------------- | ------------- | --------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-1 | sef42c40e2fbe | "Find the task by its verb or its"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-2 | s62c2d88a6aa8 | "Where several rows serve one task, take the" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-3 | s541d017327f7 | "the rows stand cheapest layer first"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-4 | sd11d8f55cae0 | "Before you write markup, open the file and"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-5 | sd99d57c043da | "Where the cell names no .md file, open"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-6 | sac611dc54ed2 | "Before the first engine card, read § Read"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-7 | s61ddc3316da6 | "Then read the Before a card section of"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-8 | saeec7ae04ec7 | "For an uppercase word in a name, write"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-9 | s59f19b341070 | "classes.md § Read a family"                  |      |      |       |      |          | Await the audit. | owed audit |       |

## Read a card

| id                 | statement     | lead                                                           | role | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | -------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-10 | se05217c6ed4e | "Copy the fence whole, then replace its ids,"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-11 | sad1e49f3876a | "Draw each name of the Symbols row by"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-12 | sf9d320a8528e | "each is an id of symbols.md"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-13 | sb3a6561aa68c | "Import each name of the Create row from"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-14 | sbc45bd236708 | "Write each part whose Written by cell reads"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-15 | s0462564882bb | "Refuse a write to a part whose cell"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-16 | s4800d4f4b470 | "the engine writes it and takes it back"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-17 | s84f25f7da3d6 | "Set an option by its Attribute on the"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-18 | s106fad352eb6 | "Where that cell reads none, pass the option"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-19 | sd179d9408950 | "scope.md § Resolve options"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-20 | sa38fa9f8aa14 | "Listen to a row of the Event table"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-21 | sac0e1e3b45fa | "Write a command row of the Member table"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-22 | s9c90feb747a2 | "For a thrown code, correct what its row"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-23 | sdb6095caa623 | "scope.md § Catch errors"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-24 | sde626626f954 | "Read a table that a card leaves out"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-25 | s0b7acb07a3c4 | "Expect element, destroyed, and destroy() on every controller" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-26 | scb87554e5c80 | "no card lists them"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-27 | s9a1b159d988d | "Leave each hold to the engine, and end"                       |      |      |       |      |          | Await the audit. | owed audit |       |

## Getting started

| id                 | statement     | lead                                                  | role | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | ----------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-28 | s6b2bba84d350 | "Before a row that takes the reader to"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-29 | s64e1a02f1535 | "The sheets bootstrap and styles"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-31 | s8aedb756d008 | "offcanvas-lg, nav-body"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-33 | sdde4d5d5a3fc | "createVeneer, createBootstrapPlugins"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-35 | s4faad904f7ef | "createVeneerName(host)"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-37 | s30a2e7f20701 | "destroy()"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-39 | sfc4464de8a81 | "The attribute of a card, the options of"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-41 | sbab76b0922a7 | "An event, such as shown.bs.tab"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-43 | s0ec2c5ecee6f | "preventDefault() on an event, such as hide.bs.modal" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-45 | s39455fa4835b | "commandfor, command"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-47 | s61ba32d7d999 | "active, disabled"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-49 | s785245923ee9 | "data-bs-return-focus"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-51 | s85c9aeb76393 | "reading-flow-visual"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-53 | sd196a26d48e1 | "dir=rtl"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-54 | s90f0185d5a88 | "ms-N, me-N, text-start, text-end"                    |      |      |       |      |          | Await the audit. | owed audit |       |

## Customize

| id                 | statement     | lead                          | role | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | ----------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-56 | sb7ba6363eb1f | "A --bs- or --vn- token"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-58 | sde0c7becff2f | "data-bs-theme"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-60 | s038799089634 | "createVeneerMode"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-62 | sd87c439a2581 | "data-vn-theme"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-64 | s5ea58405f8fb | "data-vn-theme"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-66 | s037e560a1cec | "contrast-KEY, contrast-none" |      |      |       |      |          | Await the audit. | owed audit |       |

## Layout

| id                 | statement     | lead                                               | role | home | proof | rows | evidence | why              | state      | today |
| ------------------ | ------------- | -------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-68 | s6ed80c49a5eb | "Before a row that stands a part over"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-69 | s5aff56e201cd | "Before a row that shows a set, follow"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-70 | s32df0aa94ee3 | "col-BREAKPOINT-N, d-BREAKPOINT-none"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-72 | s8adda59d367b | "container, container-BREAKPOINT, container-fluid" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-74 | s4a8cbaec10e2 | "pane, row-cols-pane-md-3, row-cols-fit"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-76 | s2af4ad6fae74 | "row, col, col-auto, col-N, order-N, offset-N"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-78 | sb0a172162c20 | "g-N, gx-N, gy-N"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-80 | s26b4c27449f9 | "gap-rule"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-82 | s2518912e9b0e | "createVeneerSplitter"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-84 | s6a231a25542d | "createVeneerFloater"                              |      |      |       |      |          | Await the audit. | owed audit |       |

## Content

| id                  | statement     | lead                                                    | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | ------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-86  | scde44fd7a685 | "Before a row that opens a part over"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-87  | s8d7762aeb1a0 | "Before a row that shows a set, follow"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-88  | s68a885b7bd7a | "h2, p, ul, code, del, ins, address"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-90  | s74340441e5fb | "h1 to h6, display-N, lead"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-92  | s993e79fcf91b | "text-balance, text-pretty, hyphens-auto, font-tabular" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-94  | sa67cc0ad3473 | "columns-N, columns-BREAKPOINT-N, break-inside-avoid"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-96  | s3542f948dd9c | "list-multilevel, list-check"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-98  | s69579b151c44 | "prose"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-100 | s52b390e1c387 | "keycap"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-102 | s76fb19d62c61 | "syntax, syntax-FAMILY, syntax-line, syntax-inserted"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-104 | sa329938ca881 | "syntax-field"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-106 | sf34255e14f01 | "img-fluid, img-thumbnail"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-108 | s3db69c70a16a | "modal, carousel"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-110 | s141af6e49d1e | "image-compare"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-112 | s495b14bd2bf3 | "ul, ol, list-unstyled, list-inline"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-114 | s4bd301eafd26 | "svg, a button for each point, list-group"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-116 | s829b466c6ff8 | "dl, dt, dd"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-118 | sd8421a6cdb75 | "table, table-sm, table-hover, table-responsive"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-120 | s0183429b4d12 | "table-sticky, table-sticky-start"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-122 | s53a471f345bb | "sticky-raised"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-124 | s2ecc52ad94d2 | "createVeneerTable"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-126 | sbc263f2fec0c | "createVeneerResizer"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-128 | s037099019ac9 | "chart, chart-bar"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-130 | s6d00d82d1158 | "createVeneerFollow"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-132 | sf757271ce73d | "time with datetime"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-134 | s449ffaa89ff7 | "createVeneerTime"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-136 | s6ad27ffd4cfa | "createVeneerClock"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-138 | s933e0ef29f20 | "createVeneerTimer"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-140 | s9eb91a0807a9 | "audio or video with controls"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-142 | se17d369167a3 | "createVeneerPlayer"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-144 | sc2d98def3d45 | "createVeneerPopout"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-146 | sbab4bbd4b0e7 | "figure, figure-img, figure-caption"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-148 | s06df12cad348 | "lang, writing-mode-vertical-rl, text-upright"          |      |      |       |      |          | Await the audit. | owed audit |       |

## Forms

| id                  | statement     | lead                                                 | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | ---------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-150 | s7c913a9d0809 | "Before a row that takes a value from"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-151 | s97fda3ca5b8f | "Before a row that takes the reader to"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-152 | saa82e30a4f79 | "form-control"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-154 | s97531b90935f | "appearance-textfield"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-156 | sfa57d764fb0d | "field-sizing-content, resize-none"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-158 | sa0d8cdd35f4d | "form-control-flush"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-160 | s04cf5b7c2607 | "form-control with type=file"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-162 | s6dfbd6483386 | "createVeneerAttach"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-164 | seb96417b3e5a | "createVeneerIntake"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-166 | s0d0c6aeafe23 | "form-check, btn-check"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-168 | s82dd22128c04 | "form-check, btn-check, with type=checkbox"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-170 | s932a8ad366a5 | "form-check, form-switch"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-172 | s14e513b3f366 | "form-control-color"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-174 | se7f557a41083 | "form-range with an output"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-176 | s4dec60b8b2fc | "createVeneerInterval on two form-range"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-178 | s07597e88d407 | "range-vertical"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-180 | s0522b6e08083 | "input-group, input-group-text"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-182 | s9a07a6dbd975 | "form-floating"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-184 | sfeb36f9a9b1b | "col-form-label, form-label, form-text"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-186 | s82e1ffe4a898 | "data-vn-form, required, minlength, pattern, type"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-188 | sb13c59630dd4 | "required, pattern, was-validated, invalid-feedback" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-190 | s047c81f78605 | "createVeneerForm"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-192 | s4453aa7b4b75 | "autocomplete=current-password"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-194 | s1d86c41abd79 | "createVeneerPassword"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-196 | s3a37b8fc0e0f | "createVeneerForm"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-198 | s92225a2e5bde | "details, btn-check with btn-body"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-200 | s39604860d499 | "form-control-code"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-202 | s7fa16cf367cc | "form-rating, rating"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-204 | s3bd9900547ad | "form-swatch"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-206 | s16c16f6e0698 | "createVeneerEditor"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-208 | sc2c463514ac9 | "createVeneerWizard"                                 |      |      |       |      |          | Await the audit. | owed audit |       |

## Search and selection

| id                  | statement     | lead                                              | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | ------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-210 | s8293743750b3 | "Before a row that takes the reader to"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-211 | s0a770251a3a2 | "Before a row that takes a value from"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-212 | sc5335d0d0b50 | "createVeneerAutocomplete"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-214 | s01fcde0de31a | "data-vn-filter, data-vn-keywords, data-vn-empty" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-216 | sb7bf41846f78 | "form-select"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-218 | s0fbcbdcb7eea | "createVeneerCombobox"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-220 | s075d9026f2c9 | "createVeneerTagger"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-222 | se88bfc822cd2 | "command=--clear"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-224 | se37a6d6abc71 | "createVeneerPalette"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-226 | s519c977c7f21 | "createVeneerPalette"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-228 | s94ffe2d2933d | "search, input-group"                             |      |      |       |      |          | Await the audit. | owed audit |       |

## Components

| id                  | statement     | lead                                                | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | --------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-230 | s4e25d0c4ff1d | "Before a row that opens a part over"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-231 | s3fd14993c9c0 | "Before a row that tells a result, a"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-232 | s317288093dca | "Before a row that shows a set of"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-233 | s522375d63f82 | "Before a row that takes the reader to"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-234 | sa2016a1e8bf5 | "section, card, form-text"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-236 | s7a30448a241e | "details, summary"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-238 | s239a7897441f | "accordion"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-240 | s378e5f86e093 | "collapse"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-242 | seed3558ae904 | "alert alert-KEY"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-244 | sc5163c3bacc4 | "callout callout-KEY"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-246 | s127a913f1767 | "avatar, avatar-group, avatar-ring"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-248 | sa91db161e52f | "badge"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-250 | s92b029df9e82 | "card, font-tabular, badge bg-KEY-subtle"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-252 | s0c98c5e1a701 | "status-dot status-dot-KEY"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-254 | s7b876f8b1fdd | "bg-purple-subtle"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-256 | s866a6f1617dd | "breadcrumb, breadcrumb-chevron"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-258 | s82618e49e246 | "a with href, icon-link"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-260 | s670ed06278fc | "btn btn-primary, btn btn-body"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-262 | s6cd6845d1a96 | "btn-xs, btn-xl"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-264 | s3f56c85b2c4d | "hit-area"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-266 | sc57b0193b818 | "aria-busy, aria-disabled"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-268 | sbd8dc46194cd | "toast, createVeneerConfirm, modal"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-270 | s5abd832495de | "createVeneerConfirm"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-272 | s6be562e293a4 | "btn-group, btn-toolbar"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-274 | sc3a4a2ab58be | "createVeneerRovePlugin"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-276 | s2eb6925412d7 | "form-control with type=date"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-278 | s707370811980 | "createVeneerCalendar"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-280 | s3fe16a8d8485 | "card, card-body, card-title"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-282 | sfbf24c7da01d | "carousel"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-284 | s1e2e4d993c29 | "scroll-snap-type-x"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-286 | s07acf45f95d6 | "btn-close, data-bs-dismiss"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-288 | sabbcfd419159 | "dropdown, dropdown-menu, dropdown-item"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-290 | s895c5c2c698a | "createVeneerMenuPlugin"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-292 | s430792c13f61 | "dropend"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-294 | scae167fa2e0e | "list-group, list-group-item-action"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-296 | s6863088e33bc | "list-group-rows"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-298 | s26c3a6e4505c | "content-visibility-auto"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-300 | s2427be45827f | "aria-current, table-active, border-primary"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-302 | s66c192a707bc | "steps"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-304 | s8b031d62771c | "timeline, timeline-alternate, timeline-horizontal" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-306 | s99ba17ef6fdd | "list-group, svh-lg-50"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-308 | s54013150d32c | "table with chart-bar, table-sticky-start"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-310 | sf60e499f4ea0 | "table-schedule"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-312 | s0001b56ba0b5 | "createVeneerDrag"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-314 | s42513c632b02 | "details in a ul"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-316 | s727db1d6c60b | "createVeneerTreePlugin"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-318 | s8ecefb2f5eba | "org-chart"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-320 | sc040bbd6f3fa | "modal with modal-header, modal-footer"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-322 | s2adc2b725520 | "navbar, navbar-expand-BREAKPOINT, sticky-top"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-324 | sdd007124e3c6 | "nav-tabs, nav-pills, tab-content"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-326 | s65721dd4a97f | "tab-content level"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-328 | sc9066097df1e | "createVeneerOverflowPlugin"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-330 | s05a41558c1cd | "offcanvas offcanvas-SIDE"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-332 | s0de177086dbd | "offcanvas-BREAKPOINT, offcanvas-titled"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-334 | s77850853246d | "nav nav-pills nav-body flex-lg-column"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-336 | s7077ea4cf3e9 | "visually-hidden, createBootstrapTooltip"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-338 | s634d0a302a14 | "pagination, page-item, page-link"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-340 | saf8e2e21bf69 | "placeholder, placeholder-glow"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-342 | s6b69f1e45201 | "h2 class=h6, data-vn-empty"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-344 | s20cf9f24dbdd | "createBootstrapPopover"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-346 | s6cf6de23df13 | "aria-label, title"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-348 | s56a10276484d | "createBootstrapTooltip"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-350 | s9c9c2b9dc857 | "progress, progress-bar"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-352 | s93b2762d5dc6 | "progress-ring, progress-ring-bar"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-354 | s0f2db97bae75 | "meter"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-356 | s4e254ed33fd3 | "data-bs-spy=scroll"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-358 | scab995e90bcf | "spinner-border, spinner-grow"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-360 | s5bea48246884 | "role=status"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-362 | sbf54656522ec | "toast, toast-container"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-364 | se62aefbac59f | "createVeneerToaster"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-366 | sd37977eba872 | "createVeneerFollow"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-368 | s878eacdf6ba6 | "dropdown, offcanvas-bottom, badge"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-370 | sf544f0e046d3 | "form-check in a list-group"                        |      |      |       |      |          | Await the audit. | owed audit |       |

## Page blocks

| id                  | statement     | lead                                      | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | ----------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-372 | s04a7cc880248 | "Before a row that shows a set, follow"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-373 | s8123f97b6be9 | "display-5, lead, btn btn-primary btn-lg" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-375 | sd7e02ce10a6d | "container, py-5, row row-cols-md-3 g-4"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-377 | s3443fa89d9dd | "bento, bento-tall, bento-wide"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-379 | sdccc60ad1b56 | "figure, blockquote, blockquote-footer"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-381 | sf46ed2f87fb3 | "card-subgrid, list-group-subgrid"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-383 | s04a15ba28857 | "list-group beside a card, sticky-lg-top" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-385 | s55b6d945f6e2 | "input-group with type=email"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-387 | s16d036823bec | "createVeneerTime"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-389 | sa28c61ed32cf | "h1, btn btn-primary, command=--copy"     |      |      |       |      |          | Await the audit. | owed audit |       |

## Helpers

| id                  | statement     | lead                                                 | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | ---------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-391 | s36848f1d2d5e | "text-bg-KEY"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-393 | s0be5cc9b7e86 | "link-KEY, link-body-emphasis"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-395 | sf36595656c49 | "link-external, link-visited"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-397 | s688cdbb5f3c3 | "focus-ring focus-ring-KEY"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-399 | sec2ebc345f5c | "icon-link, icon-link-hover"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-401 | s1afe8257f559 | "sticky-top, sticky-bottom, fixed-top, fixed-bottom" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-403 | s3e7b2a590c68 | "createVeneerSticky, sticky-offset, sticky-target"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-405 | s30e563ebdf24 | "ratio ratio-16x9"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-407 | s87fc39399478 | "vstack, hstack, gap-N"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-409 | s701ea6ac1576 | "stretched-link"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-411 | se99a214013f0 | "text-truncate"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-413 | s305a2634900c | "min-w-0, max-lh-N"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-415 | s4ad6f955a438 | "vr"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-417 | s3b63f98ec4b3 | "visually-hidden, visually-hidden-focusable"         |      |      |       |      |          | Await the audit. | owed audit |       |

## Utilities

| id                  | statement     | lead                                                 | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | ---------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-419 | sb08e7851e5f5 | "bg-body, bg-body-tertiary, bg-KEY-subtle"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-421 | s35e14c186f78 | "border, border-SIDE, rounded-N"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-423 | s274d460e5a39 | "text-body-secondary, text-KEY-emphasis"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-425 | sd6749c6ce109 | "d-none, d-BREAKPOINT-block, d-print-none"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-427 | s3de08c1190bc | "d-flex align-items-center gap-N, ms-auto"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-429 | se0884966387f | "float-start, float-end, clearfix"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-431 | s0fcd244c4b58 | "user-select-all"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-433 | sf66375a31d24 | "link-underline-opacity-N, link-offset-N"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-435 | sfdcb3a716bd3 | "object-fit-cover, object-fit-contain"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-437 | scff02ee8f72e | "opacity-N"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-439 | s15ecbf57f63a | "overflow-auto with tabindex=0"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-441 | s4faf438c5b75 | "position-absolute top-0 start-100 translate-middle" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-443 | sed79b619f08b | "bg-body, shadow-lg"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-445 | s241b9e7b56d1 | "w-N, h-N, mw-100"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-447 | sb11320de5e0f | "svh-lg-75, max-svh-lg-50"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-449 | s9813a8290aa8 | "mw-measure"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-451 | sf3f7a51ddece | "mb-3, mb-4, row g-3"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-453 | s0f3833589b5f | "p-N, m-N, mb-N"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-455 | sdddbe1973b4c | "text-SIDE, fw-semibold, text-nowrap, text-break"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-457 | s6ce8f72c825c | "align-middle, align-top, align-baseline"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-459 | sd53424c328ee | "invisible, visible"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-461 | s14329a01ec81 | "z-N, z-n1"                                          |      |      |       |      |          | Await the audit. | owed audit |       |

## Platform

| id                  | statement     | lead                                           | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | ---------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-463 | s745b3a88fa35 | "createVeneerCopierPlugin, command=--copy"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-465 | s4988e911f012 | "createVeneerFullscreen, command=--fullscreen" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-467 | seefeacce37cf | "d-print-none, d-print-block"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-469 | sae93357428a9 | "paper, paper-links, break-before-page"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-471 | s29a45c17305e | "createVeneerWake, command=--wake"             |      |      |       |      |          | Await the audit. | owed audit |       |

## Screens

| id                  | statement     | lead                                                         | role | home | proof | rows | evidence | why              | state      | today |
| ------------------- | ------------- | ------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsSelection-473 | s966ab5426cb6 | "Before a row that shows a set, follow"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-474 | sc472cb9363ff | "createVeneerDrag, modal"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-476 | s0f8e79eb4a5d | "createVeneerForm, tab-content level"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-478 | s179c0130853b | "createVeneerTable, createVeneerResizer"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-480 | s9601041f43b2 | "createVeneerTable, form-control-flush"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-482 | sfe2756fdfd0e | "createVeneerSplitter, createVeneerAttach"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-484 | s3f5bcc5b2d71 | "createVeneerForm, modal"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-486 | s866cce566435 | "offcanvas-lg, createVeneerTable, timeline"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-488 | sfeecc29cac0d | "createVeneerTimer, createVeneerWake, createVeneerToaster"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-490 | s5e381dfef54f | "createVeneerWizard, createVeneerForm, createVeneerCalendar" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-492 | sa7e1ddd50cbb | "flex-lg-nowrap svh-lg-75, offcanvas-lg"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-494 | s546c4223862f | "createVeneerTable, offcanvas-end, createVeneerForm"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-496 | s25cf10a5040b | "navbar, card-subgrid, accordion"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-498 | s98070874707e | "nav-tabs, tab-content level, createVeneerForm"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsSelection-500 | sef2fe920169f | "mw-measure, data-bs-spy=scroll, command=--copy"             |      |      |       |      |          | Await the audit. | owed audit |       |
