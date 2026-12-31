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
| role      | outcome   | `claim` where the statement says what Veneer, Bootstrap, or the browser does; `direction` where it only tells the reader what to do or refuse |
| home      | outcome   | the test file under `tests/` that holds the proof of a claim                                                                                  |
| proof     | outcome   | the title of one case of that file                                                                                                            |
| rows      | outcome   | the ids of the rows of an engine matrix that state the claim, with a space between them                                                       |
| evidence  | outcome   | the digest of the body of the case and of each cited row, from `computeEvidenceDigest`                                                        |

## Load and boot

| id              | statement     | lead                                                                                       | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | ------------------------------------------------------------------------------------------ | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-1  | sf9ad3120b075 | "With a bundler, write the sheets in a"                                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-83 | s01ea243bdb13 | "With no bundler, link dist/src/bootstrap/index.css, then dist/src/styles/index.css, both" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-3  | s60eb4b3a123e | "In the entry module, boot one scope"                                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-4  | sd23ac2bfd87b | "Add the plugin of each engine of the"                                                     | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-5  | s0aa0d17f72c9 | "scope.md § Boot a scope"                                                                  | direction |      |       |      |          | Advice. | holds |       |

## Build the frame

| id               | statement     | lead                                              | role      | home | proof | rows | evidence | why     | state | today |
| ---------------- | ------------- | ------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-6   | s4a1d613d0b1b | "On every screen of an application, write this"   | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-7   | sce284761038e | "Change only the h1, the content of main,"        | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-8   | s255a358770a1 | "For each group of links, write one nav"          | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-9   | sc31439a1592f | "Put a count in a link with ms-auto"              | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-10  | se8a122545e55 | "Refuse a second sidebar or a second list"        | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-84  | s83307b543eec | "Start each id of a group title with"             | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-12  | s1808ee627331 | "For a banner over every screen, put it"          | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-13  | s956dcc018dab | "Keep svh-lg-100"                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-14  | sc07c3a385dab | "Take the banner from layout.md § Clear a"        | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-15  | s179fcb4b758f | "Where the reader chooses the color mode, put"    | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-17  | s2aea0732d10e | "Where the task names no signed-in person, leave" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-18  | sd092f3650fc4 | "Where the task names a signed-in person and"     | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-85  | scd2a135bf38b | "Put in it an avatar with aria-hidden=true, then" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-111 | sa526329a8330 | "Where the task names actions of that person,"    | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-87  | sb5afad131d32 | "Put the avatar and the name in its"              | direction |      |       |      |          | Advice. | holds |       |

## Write a button

| id              | statement     | lead                                              | role      | home | proof | rows | evidence | why     | state | today |
| --------------- | ------------- | ------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-88 | s0ceda9a2ca75 | "Show an icon, an icon and one word,"             | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-89 | sa30b4f4739df | "Refuse a word that the heading, the title,"      | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-25 | s64ed6e0814ae | "On an icon alone, write aria-label and the"      | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-26 | s581411ef1f25 | "On an icon with a word, write d-inline-flex"     | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-27 | sab4a22ba149e | "Give each page, each open dialog, and each"      | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-90 | saded36abb73a | "Where buttons of a region look alike, name"      | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-91 | s7791cfadf533 | "For a copy, show the icon alone, by"             | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-92 | s99002566d206 | "For a password, show an eye icon alone,"         | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-34 | s7f1730905b16 | "On a button that carries aria-pressed, keep one" | direction |      |       |      |          | Advice. | holds |       |

## Draw an icon

| id               | statement     | lead                                           | role      | home | proof | rows | evidence | why     | state | today |
| ---------------- | ------------- | ---------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-36  | sa29b48244586 | "Take the project's icon set"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-37  | sfffb5f642877 | "Where the project has none, take the symbol"  | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-121 | s934b30d34978 | "For a name that symbols.md does not hold,"    | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-39  | s9332d626e271 | "Where neither holds the name, write the word" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-40  | se5d0185702c3 | "Refuse a path of your own, and an"            | direction |      |       |      |          | Advice. | holds |       |

## Set the space

| id               | statement     | lead                                                      | role      | home | proof | rows | evidence | why     | state | today |
| ---------------- | ------------- | --------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-93  | s851c97eb1610 | "mb-3"                                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-94  | s7d7cf4369db8 | "mb-1, and small text-body-secondary mb-3 on the caption" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-95  | s138b70ac59ea | "mb-4"                                                    | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-96  | s9c6bfe559a7f | "row g-3"                                                 | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-97  | s27bfaa6fa226 | "row g-3, or vstack gap-3 in one column"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-98  | safb733eb36c6 | "d-none d-lg-block"                                       | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-99  | sceb828145e50 | "d-lg-none"                                               | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-126 | sbff0aff45cdc | "d-touch-none"                                            | direction |      |       |      |          | Advice. | holds |       |

## Report without a jump

| id               | statement     | lead                                                      | role      | home | proof | rows | evidence | why     | state | today |
| ---------------- | ------------- | --------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-55  | se722de9314eb | "In a card with a button, put the"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-56  | sd7bd3c92670d | "Hold its words to two lines at 390"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-100 | s130243651825 | "In a card with no button, put it"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-59  | s632e0a714b2c | "Where the change itself shows, write visually-hidden on" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-60  | s5d781eb859c5 | "Refuse an empty line on a row of"                        | direction |      |       |      |          | Advice. | holds |       |

## Hint at the form of a value

| id               | statement     | lead                                          | role      | home | proof | rows | evidence | why     | state | today |
| ---------------- | ------------- | --------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-61  | s52f1c829c1c8 | "Write a hint only where the label leaves"    | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-101 | sfa0682786e7a | "Write a form-text that states the form, and" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-63  | s43d36fe7d025 | "Write no placeholder on a name, a figure,"   | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-64  | s07bfad0ebc08 | "On a field that opens a list, a"             | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-65  | s24408a71d24e | "Refuse the name of an option or of"          | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-67  | sd7506b48770a | "On a chip field, name the key that"          | direction |      |       |      |          | Advice. | holds |       |

## Say what a field refuses

| id               | statement     | lead                                                             | role      | home | proof | rows | evidence | why     | state | today |
| ---------------- | ------------- | ---------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-68  | s1ab3d833fbd8 | "After a refused submit, show the words of"                      | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-102 | s3da57ae97d91 | "Take engines-forms.md § VeneerForm"                             | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-112 | sf8b19e9feef1 | "With no VeneerForm, write a div class=invalid-feedback after"   | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-113 | s80069b7b180b | "In an input-group, write it last in the"                        | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-118 | s3a653ebd642b | "Under neither VeneerForm nor VeneerWizard, write novalidate on" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-122 | s97e1e8b72deb | "In its submit, where form.checkValidity() is false, call"       | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-119 | s70cb2cb0f9ba | "Under neither of the two, leave novalidate off"                 | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-120 | s541611700109 | "Add was-validated to that form in a capture"                    | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-72  | seb437532bc94 | "Refuse one sentence beside the button in the"                   | direction |      |       |      |          | Advice. | holds |       |

## Stack on a phone

| id               | statement     | lead                                                                            | role      | home | proof | rows | evidence | why     | state | today |
| ---------------- | ------------- | ------------------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-105 | s28c9f2551a45 | "Under lg, stack a list over its details,"                                      | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-75  | s3845133a0c6d | "On a split view, write d-flex flex-column flex-lg-row"                         | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-106 | s539c7ad30e31 | "Where matchMedia('(min-width: 992px)') matches, write data-vn-splitter on the" | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-107 | sdafdac9529fe | "Where it matches no more, call destroy(), then"                                | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-108 | s5fe1546dc543 | "Do so at the load and at each"                                                 | direction |      |       |      |          | Advice. | holds |       |

## Mark the current step

| id               | statement     | lead                                                                  | role      | home | proof | rows | evidence | why     | state | today |
| ---------------- | ------------- | --------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ------- | ----- | ----- |
| claimsScreen-123 | s19d42b661039 | "On the step in progress of a steps"                                  | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-124 | s2b6f8e5edb6b | "classes.md § Components"                                             | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-80  | s2b13778703f6 | "Put the data-vn-wizard-markers list inside the data-vn-wizard form," | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-125 | s1fef1fe59bd4 | "Leave aria-current=step, disabled, and the completed word on"        | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-109 | s4dba542aa9cf | "Show the data-vn-wizard-status line at every width"                  | direction |      |       |      |          | Advice. | holds |       |
| claimsScreen-110 | s64606a48b8e9 | "Outside a dialog, write visually-hidden on the legend"               | direction |      |       |      |          | Advice. | holds |       |
