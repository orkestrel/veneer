# Design: the inputs matrix

Decisions requested: the 12 tensions at the end, of which T1 (a rule exception for the home) and T3 (boundaries computed, not measured) gate the build. Lane: `planner`, deep design, subjective, Claude Fable 5.2, read-only. Nothing was edited or run; every number is read from a file or computed from one, and is marked where no browser measured it.

The lead's reading holds: both files choose a control for a question. One line of contradiction with the brief's list: `VeneerClock` shows the time and takes none (`/home/user/veneer/skills/enterprise-veneer/references/engines-content.md:815`), `VeneerWizard` holds questions and is no control (`engines-forms.md:620`), and rating, swatch, and code field are classes over native inputs, not engines (`classes.md:227-232`). The matrix leaves clock and wizard out.

Coordinator's ruling of 2026-12-28 is applied in decision 5: one shared base merged from both texts, no Veneer name in it, Veneer builds on it by rows of its own.

## 1. The question

**Question.** Which control does a question need, and what must its markup carry, given the facts of its answer?

**Subject.** One question: one value, or one set of values, that a person gives and the page submits or applies. A command, a navigation, a display, and a container of questions are not subjects.

Eleven facts separate the controls. The following table gives each fact, its closed values, and how an agent reads it.

| Fact | Values | Read from the task |
| --- | --- | --- |
| `answer` | `text`, `email`, `phone`, `url`, `search`, `digits`, `code`, `prose`, `formatted`, `secret`, `number`, `date`, `time`, `datetime`, `color`, `files`, `flag`, `choice` | The noun the question asks for. `digits` is a string of digits that is no quantity (an account number). `code` is a one-time code. `choice` is any answer picked from listed options, whatever the options name. |
| `count` | whole number from 0 | The options listed in the task, the members of a schema enum, or the largest size the task states. Never from the label. |
| `multiple` | boolean | The person can give more than one option: an array in the schema, "any", "all that apply". |
| `open` | boolean | The task says a value that the options lack is a valid answer. |
| `fetched` | boolean | The task names a source that answers a query as the person types. `count` is not read. |
| `place` | `form`, `bar`, `cell` | Where the control stands: a field of a form, a toolbar or a filter bar, a table cell. |
| `instant` | boolean | The change applies at the press, with no submit. |
| `rough` | boolean | The answer is a place on a scale with a fixed minimum, maximum, and step, and no exact figure matters. |
| `paired` | boolean | The answer is a lowest and a highest value. |
| `own` | boolean | The answer is a datum of the person who answers, which a browser stores: name, email, phone, address, birthday, organization, card, password. |
| `fresh` | boolean | The person sets or changes the secret. |

**Boundaries.** One measure fixes two of the three: a view of 256 CSS px, which is the height of the WCAG 1.4.10 reflow viewport and the default of Veneer's list frame (`/home/user/veneer/src/styles/surfaces/_listbox.scss:6`, `$height: 16rem`). All three are computed from `/home/user/veneer/node_modules/bootstrap/dist/css/bootstrap.css` (5.3.8) on 2026-12-28, with no browser run; unit U0 measures them.

- **7, a group shown whole.** At a width of 320 px a `legend` (40 px, lines 515-522), 7 `form-check` rows (26 px each, lines 2371-2376), and one `invalid-feedback` line (25 px, lines 2863-2868) stand 247 px. Eight rows stand 273 px. So `2..7` takes a group, and `>= 8` takes a closed control.
- **14, one page past the open list.** A 256 px frame less its 18 px of padding and border shows 7 whole `dropdown-item` rows of 32 px (lines 3409, 3428). One page more reaches 14. This is the number behind "outgrows one scroll of the menu" (`inputs.md:299`). So `8..14` takes a `select`, and `>= 15` takes a searched list.
- **4, a row of buttons.** A `container` at 320 px leaves 296 px. Four `btn` leave 48 px of label each; five leave 33 px. This is the weakest boundary: see T3.
- **2, a choice.** Fewer than 2 listed options is no choice.

## 2. The outcome

Each base row returns the control and what the markup carries in any layer:

- `control`: one of `text`, `textarea`, `editor`, `password`, `code`, `number`, `range`, `interval`, `date`, `time`, `datetime`, `period`, `color`, `file`, `checkbox`, `switch`, `radios`, `segmented`, `select`, `datalist`, `autocomplete`, `combobox`, `checks`, `multiselect`, `tags`, or `refused`.
- `build`: `shipped` (a Bootstrap component), `composed` (shipped classes put together), or `handrolled` (Bootstrap ships none; work the build-or-buy ladder first). This tells a consumer without Veneer the cost, and names no Veneer class.
- `group`: `label` (one `label` bound by `for`), `legend` (a `fieldset` with a `legend`), or `named` (a `role` group with one accessible name).
- `type`, `inputmode`, `autocomplete`: the HTML attributes of those names.

**One row serves both skills, and Veneer overrides nothing.** Veneer's matrix is chained: its subject is the base's facts and outcome plus Veneer's own facts, its condition columns include `control`, and its one outcome is `task`, the exact `Task` cell of a row of `selection.md`. Two files with different outcome keys cannot conflict under `scanMatrixConflicts` (`/home/user/test/src/core/matrices/helpers.ts:368-399`), so no override semantics is needed. Override by id loses to this because the grammar has no row-reference column (`helpers.ts:113-117` refuses an undeclared one) and because the base would change each time Veneer superseded a row.

## 3. The rows

### Base: the head of `inputs.md`, scope `inputs`

```markdown
# Inputs

Which control a question needs, and what its markup must carry, from the facts of its answer.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.
- A `refused` row states no control: the facts describe no choice.
```

## Axes

| column       | part      | from                                                                                                                                                            |
| ------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| answer       | condition | what the person gives, read from the noun of the question, one of `INPUT_ANSWERS`                                                                               |
| count        | condition | whole number of listed options, read from the options, an enum, or the largest size the task states                                                              |
| multiple     | condition | boolean: the person can give more than one option                                                                                                               |
| open         | condition | boolean: a value that the options lack is a valid answer                                                                                                        |
| fetched      | condition | boolean: the options arrive from a source as the person types                                                                                                   |
| place        | condition | form, bar, or cell, where the control stands, one of `INPUT_PLACES`                                                                                             |
| instant      | condition | boolean: the change applies at the press, with no submit                                                                                                        |
| rough        | condition | boolean: a place on a scale with a fixed minimum, maximum, and step, where no exact figure matters                                                              |
| paired       | condition | boolean: the answer is a lowest and a highest value                                                                                                             |
| own          | condition | boolean: a datum of the person who answers, which a browser stores                                                                                              |
| fresh        | condition | boolean: the person sets or changes the secret                                                                                                                  |
| control      | outcome   | the heading of the catalog to open, one of `INPUT_CONTROLS`, or refused                                                                                         |
| build        | outcome   | shipped, composed, or handrolled                                                                                                                                |
| group        | outcome   | label, legend, or named                                                                                                                                         |
| type         | outcome   | the `type` attribute of HTML                                                                                                                                    |
| inputmode    | outcome   | the `inputmode` attribute of HTML                                                                                                                               |
| autocomplete | outcome   | the `autocomplete` attribute of HTML; token stands for the autofill field name of the datum, and off where the list names none                                   |

## Defaults

| column  | default |
| ------- | ------- |
| open    | false   |
| fetched | false   |
| place   | form    |
| instant | false   |
| rough   | false   |
| paired  | false   |

## Controls

| id        | answer    | count | multiple | open  | fetched | place | instant | rough | paired | control      | build      | group  | type           | inputmode | why                                                                                                                           | state | today |
| --------- | --------- | ----- | -------- | ----- | ------- | ----- | ------- | ----- | ------ | ------------ | ---------- | ------ | -------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| inputs-1  | text      |       |          |       |         |       |         |       |        | text         | shipped    | label  | text           |           | One line of words takes one field.                                                                                            | holds |       |
| inputs-2  | email     |       |          |       |         |       |         |       |        | text         | shipped    | label  | email          |           | The type gives the keyboard and the check of an address.                                                                      | holds |       |
| inputs-3  | phone     |       |          |       |         |       |         |       |        | text         | shipped    | label  | tel            |           | The type gives the keyboard of a phone.                                                                                       | holds |       |
| inputs-4  | url       |       |          |       |         |       |         |       |        | text         | shipped    | label  | url            |           | The type gives the keyboard and the check of an address of a page.                                                            | holds |       |
| inputs-5  | search    |       |          |       |         |       |         |       |        | text         | shipped    | label  | search         |           | The type gives the clear control and the search key.                                                                          | holds |       |
| inputs-6  | digits    |       |          |       |         |       |         |       |        | text         | shipped    | label  | text           | numeric   | A number field drops a first zero and steps the value; digits that are no quantity keep both.                                 | holds |       |
| inputs-7  | code      |       |          |       |         |       |         |       |        | code         | shipped    | label  | text           | numeric   | One field takes the whole code, so a paste and the offer of the keyboard fill it.                                             | holds |       |
| inputs-8  | prose     |       |          |       |         |       |         |       |        | textarea     | shipped    | label  |                |           | Text over many lines takes a `textarea`.                                                                                      | holds |       |
| inputs-9  | formatted |       |          |       |         |       |         |       |        | editor       | handrolled | named  |                |           | Bootstrap ships no editor of formatted text.                                                                                  | holds |       |
| inputs-10 | secret    |       |          |       |         |       |         |       |        | password     | shipped    | label  | password       |           | The type hides the value and tells a password manager.                                                                        | holds |       |
| inputs-11 | number    |       |          |       |         |       |         | false | false  | number       | shipped    | label  | number         |           | An exact figure takes a number field.                                                                                         | holds |       |
| inputs-12 | number    |       |          |       |         |       |         | true  | false  | range        | shipped    | label  | range          |           | A range shows no figure, so it serves a place on a scale alone, with an `output` beside it.                                   | holds |       |
| inputs-13 | number    |       |          |       |         |       |         | false | true   | interval     | composed   | legend | number         |           | Two number fields under one legend take an exact lowest and highest.                                                          | holds |       |
| inputs-14 | number    |       |          |       |         |       |         | true  | true   | interval     | handrolled | legend | range          |           | Bootstrap ships one thumb for each range.                                                                                     | holds |       |
| inputs-15 | date      |       |          |       |         |       |         |       | false  | date         | shipped    | label  | date           |           | The platform gives the calendar, the keys, and the format.                                                                    | holds |       |
| inputs-16 | time      |       |          |       |         |       |         |       | false  | time         | shipped    | label  | time           |           | The platform gives the keys and the format.                                                                                   | holds |       |
| inputs-17 | datetime  |       |          |       |         |       |         |       | false  | datetime     | shipped    | label  | datetime-local |           | One field takes a day and a time that validate together.                                                                      | holds |       |
| inputs-18 | date      |       |          |       |         |       |         |       | true   | period       | composed   | legend | date           |           | A start field and an end field under one legend take a period.                                                                | holds |       |
| inputs-19 | time      |       |          |       |         |       |         |       | true   | period       | composed   | legend | time           |           | A start field and an end field under one legend take a period.                                                                | holds |       |
| inputs-20 | datetime  |       |          |       |         |       |         |       | true   | period       | composed   | legend | datetime-local |           | A start field and an end field under one legend take a period.                                                                | holds |       |
| inputs-21 | color     |       |          |       |         |       |         |       |        | color        | shipped    | label  | color          |           | Any color takes the picker of the platform; a color of a listed set is a choice.                                              | holds |       |
| inputs-22 | files     |       |          |       |         |       |         |       |        | file         | shipped    | label  | file           |           | The file field is the path that needs no drag.                                                                                | holds |       |
| inputs-23 | flag      |       |          |       |         |       | false   |       |        | checkbox     | shipped    | label  | checkbox       |           | A value that waits for the submit takes a checkbox.                                                                           | holds |       |
| inputs-24 | flag      |       |          |       |         |       | true    |       |        | switch       | shipped    | label  | checkbox       |           | A change that applies at the press takes `role="switch"`.                                                                     | holds |       |
| inputs-25 | choice    | 2..7  | false    | false | false   | form  |         |       |        | radios       | shipped    | legend | radio          |           | A legend, 7 rows, and one error line stand 247 px at a width of 320 px, inside a view of 256 px; 8 rows stand 273 px.         | holds |       |
| inputs-26 | choice    | 2..4  | false    | false | false   | bar   |         |       |        | segmented    | composed   | named  | radio          |           | At a width of 320 px, 4 buttons leave 48 px for each label, and 5 leave 33 px.                                                | holds |       |
| inputs-27 | choice    | 5..7  | false    | false | false   | bar   |         |       |        | select       | shipped    | label  |                |           | A bar has one row, and 5 buttons do not fit it at a width of 320 px.                                                          | holds |       |
| inputs-28 | choice    | 2..7  | false    | false | false   | cell  |         |       |        | select       | shipped    | label  |                |           | A cell has one row.                                                                                                           | holds |       |
| inputs-29 | choice    | 8..14 | false    | false | false   |       |         |       |        | select       | shipped    | label  |                |           | A group of 8 rows passes one view; an open list of 256 px shows 7 rows, and one page more reaches 14.                         | holds |       |
| inputs-30 | choice    | >= 15 | false    | false | false   |       |         |       |        | combobox     | handrolled | label  | text           |           | A list of 15 options passes one page of the open list, so the person searches it.                                             | holds |       |
| inputs-31 | choice    |       | false    | false | true    |       |         |       |        | combobox     | handrolled | label  | text           |           | A fetched list has no count, and the value must be listed.                                                                    | holds |       |
| inputs-32 | choice    |       | false    | true  | false   |       |         |       |        | datalist     | shipped    | label  | text           |           | The list suggests, and the field takes any text.                                                                              | holds |       |
| inputs-33 | choice    |       | false    | true  | true    |       |         |       |        | autocomplete | handrolled | label  | text           |           | A `datalist` asks no source.                                                                                                  | holds |       |
| inputs-34 | choice    | 2..7  | true     | false | false   |       |         |       |        | checks       | shipped    | legend | checkbox       |           | A legend, 7 rows, and one error line stand 247 px at a width of 320 px, inside a view of 256 px.                              | holds |       |
| inputs-35 | choice    | >= 8  | true     | false | false   |       |         |       |        | multiselect  | composed   | named  | checkbox       |           | A group of 8 rows passes one view, so a filter field stands before a list that scrolls.                                       | holds |       |
| inputs-36 | choice    |       | true     | false | true    |       |         |       |        | multiselect  | handrolled | named  | text           |           | A fetched list has no count, and each value must be listed.                                                                   | holds |       |
| inputs-37 | choice    |       | true     | true  |         |       |         |       |        | tags         | composed   | label  | text           |           | A text field that commits on Enter takes values that no list holds.                                                           | holds |       |
| inputs-38 | choice    | < 2   |          | false | false   |       |         |       |        | refused      |            |        |                |           | Fewer than 2 listed options is no choice: ask a flag, show the value as text, or state that the list is fetched.              | holds |       |

## Autofill

| id        | answer                                                                 | own   | fresh | autocomplete       | why                                                                                        | state | today |
| --------- | ---------------------------------------------------------------------- | ----- | ----- | ------------------ | ------------------------------------------------------------------------------------------ | ----- | ----- |
| inputs-39 | code                                                                   |       |       | `one-time-code`    | The platform offers the code that a message brought.                                       | holds |       |
| inputs-40 | secret                                                                 | true  | false | `current-password` | A password manager fills the secret that it holds.                                         | holds |       |
| inputs-41 | secret                                                                 | true  | true  | `new-password`     | A password manager offers a secret and stores it.                                          | holds |       |
| inputs-42 | email                                                                  | true  |       | email              | WCAG 1.3.5 asks for the purpose of a field that takes the person's own datum.              | holds |       |
| inputs-43 | phone                                                                  | true  |       | tel                | WCAG 1.3.5 asks for the purpose of a field that takes the person's own datum.              | holds |       |
| inputs-44 | url                                                                    | true  |       | url                | WCAG 1.3.5 asks for the purpose of a field that takes the person's own datum.              | holds |       |
| inputs-45 | text \| digits \| date \| choice                                       | true  |       | token              | The autofill list of HTML names the datum; a group of radios or checkboxes takes no token. | holds |       |
| inputs-46 | text \| email \| phone \| url \| digits \| secret \| date \| choice    | false |       | off                | A browser must not offer the person's own datum for a datum of a record.                   | holds |       |
| inputs-47 | search \| prose \| number \| time \| datetime \| color                 |       |       | off                | The autofill list names no such datum.                                                     | holds |       |

**Every combination resolves.** Over the product of the facts, each subject meets one `control` row. `autocomplete` is silent for `formatted`, `files`, and `flag` alone, because the attribute does not apply to an editor, a file field, or a checkbox.

**Combinations that cannot occur, and why no row names them.**

- `count`, `multiple`, `open`, `fetched`, and `place` beside an `answer` other than `choice`: the row leaves them blank, so they are not read.
- `count` beside `fetched` true: a fetched list has no count; rows 31, 33, and 36 leave it blank.
- `count` beside `open` true: a list that suggests has no lower bound; rows 32, 33, and 37 leave it blank.
- `rough` beside an `answer` other than `number`, `paired` beside `text` or `choice`, `instant` beside any `answer` but `flag`, `fresh` beside any `answer` but `secret`: no control turns on them, so they are blank.
- A fractional or negative `count`: the script refuses the value with exit `64` before the matrix reads it.

### Veneer: `fields.md`, scope `fields`

Question: which task of `selection.md` delivers a control of the Inputs matrix in Veneer.

## Axes

| column   | part      | from                                                                                              |
| -------- | --------- | ------------------------------------------------------------------------------------------------- |
| control  | condition | the `control` that the Inputs matrix of `enterprise-bootstrap` returned                           |
| answer   | condition | the `answer` given to the Inputs matrix                                                           |
| rough    | condition | the `rough` given to the Inputs matrix                                                            |
| place    | condition | the `place` given to the Inputs matrix                                                            |
| fresh    | condition | the `fresh` given to the Inputs matrix                                                            |
| reveal   | condition | boolean: the person can show the secret                                                           |
| marked   | condition | boolean: days carry marks, some days are closed, or the month must stay in view                   |
| screened | condition | boolean: the task names a drop target, or a rule on the type, the size, or the count of the files |
| repeated | condition | boolean: one form posts the files of more than one pick                                           |
| mark     | condition | word, color, or star, what stands for each option                                                 |
| task     | outcome   | the `Task` cell of one row of `selection.md`                                                      |

## Defaults

| column   | default |
| -------- | ------- |
| reveal   | false   |
| marked   | false   |
| screened | false   |
| repeated | false   |
| mark     | word    |

## Fields

| id        | control                   | answer           | rough | place    | fresh | reveal | marked | screened | repeated | mark  | task                                                      | why                                                                                   | state | today |
| --------- | ------------------------- | ---------------- | ----- | -------- | ----- | ------ | ------ | -------- | -------- | ----- | --------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----- | ----- |
| fields-1  | text \| number            |                  |       | not cell |       |        |        |          |          |       | "Take a line, a number, or a date"                        | Bootstrap's field does the task.                                                      | holds |       |
| fields-2  | text \| number            |                  |       | cell     |       |        |        |          |          |       | "Take a value in a table cell"                            | A cell shows an edge under its text alone.                                            | holds |       |
| fields-3  | textarea                  |                  |       |          |       |        |        |          |          |       | "Take text over many lines"                               | The field grows with its text.                                                        | holds |       |
| fields-4  | editor                    |                  |       |          |       |        |        |          |          |       | "Write a note with lists, links, and bold words"          | `VeneerEditor` owns the keys and the formats.                                         | holds |       |
| fields-5  | password                  |                  |       |          | false | false  |        |          |          |       | "Take a password at a sign-in"                            | The element does the task.                                                            | holds |       |
| fields-6  | password                  |                  |       |          | true  |        |        |          |          |       | "Set a password, or show it"                              | `VeneerPassword` shows each rule that the secret meets.                               | holds |       |
| fields-7  | password                  |                  |       |          |       | true   |        |          |          |       | "Set a password, or show it"                              | `VeneerPassword` switches the type and says the state.                                | holds |       |
| fields-8  | code                      |                  |       |          |       |        |        |          |          |       | "Take a one-time code"                                    | One field draws a place for each character.                                           | holds |       |
| fields-9  | range                     |                  |       |          |       |        |        |          |          |       | "Pick a number in a span"                                 | Bootstrap's range does the task.                                                      | holds |       |
| fields-10 | interval                  |                  | true  |          |       |        |        |          |          |       | "Pick a lowest and a highest number in a span"            | `VeneerInterval` keeps one thumb from passing the other.                              | holds |       |
| fields-11 | interval                  |                  | false |          |       |        |        |          |          |       | "Take a line, a number, or a date"                        | Two number fields take exact figures.                                                 | holds |       |
| fields-12 | date                      |                  |       |          |       |        | false  |          |          |       | "Pick one day"                                            | The element does the task.                                                            | holds |       |
| fields-13 | date                      |                  |       |          |       |        | true   |          |          |       | "Pick a range of days, or show a month"                   | A native picker takes no mark and closes no single day.                               | holds |       |
| fields-14 | period                    | date             |       |          |       |        |        |          |          |       | "Pick a range of days, or show a month"                   | `VeneerCalendar` shows both ends in one month.                                        | holds |       |
| fields-15 | period                    | time \| datetime |       |          |       |        |        |          |          |       | "Take a line, a number, or a date"                        | Two fields take both ends.                                                            | holds |       |
| fields-16 | time \| datetime          |                  |       |          |       |        |        |          |          |       | "Take a line, a number, or a date"                        | The element does the task.                                                            | holds |       |
| fields-17 | color                     |                  |       |          |       |        |        |          |          |       | "Pick any color"                                          | The element does the task.                                                            | holds |       |
| fields-18 | file                      |                  |       |          |       |        |        | false    | false    |       | "Take files in one pick"                                  | The element does the task.                                                            | holds |       |
| fields-19 | file                      |                  |       |          |       |        |        |          | true     |       | "Keep and list the files of a form until it is saved"                         | A file field keeps the last pick alone.                                               | holds |       |
| fields-20 | file                      |                  |       |          |       |        |        | true     | false    |       | "Take files at once by a drop, or by a type, size, or count rule" | `VeneerIntake` refuses a file before the form takes it.                               | holds |       |
| fields-21 | checkbox \| switch        |                  |       |          |       |        |        |          |          |       | "Answer yes or no"                                        | Bootstrap's check does the task.                                                      | holds |       |
| fields-22 | radios                    |                  |       |          |       |        |        |          |          | word  | "Pick one of a few"                                       | Bootstrap's check does the task.                                                      | holds |       |
| fields-23 | radios                    |                  |       |          |       |        |        |          |          | star  | "Take or show a star rating"                              | `form-rating` draws stars over the radios.                                            | holds |       |
| fields-24 | radios                    |                  |       |          |       |        |        |          |          | color | "Pick a color from a set"                                 | `form-swatch` draws each color over its radio.                                        | holds |       |
| fields-25 | segmented                 |                  |       |          |       |        |        |          |          |       | "Pick one of a few"                                       | `btn-check` does the task.                                                            | holds |       |
| fields-26 | select                    |                  |       |          |       |        |        |          |          |       | "Choose one of a short list"                              | Bootstrap's select does the task.                                                     | holds |       |
| fields-27 | datalist \| autocomplete  |                  |       |          |       |        |        |          |          |       | "Suggest values as the reader types"                      | `VeneerAutocomplete` reads a `datalist` or asks a source.                             | holds |       |
| fields-28 | combobox                  |                  |       |          |       |        |        |          |          |       | "Choose one of a long list"                               | `VeneerCombobox` refuses a text that names no option.                                 | holds |       |
| fields-29 | checks                    |                  |       |          |       |        |        |          |          |       | "Pick any of a few"                                       | Bootstrap's check does the task.                                                      | holds |       |
| fields-30 | multiselect               |                  |       |          |       |        |        |          |          |       | "Pick many values in one field"                           | With `data-vn-strict`, `VeneerTagger` refuses a value that no option carries.         | holds |       |
| fields-31 | tags                      |                  |       |          |       |        |        |          |          |       | "Pick many values in one field"                           | `VeneerTagger` takes free text as a value.                                            | holds |       |

Veneer adds 2 rows to `selection.md` § Forms for tasks that no row holds: "Pick any of a few" (`form-check`, bootstrap) and "Pick any color" (`form-control-color`, bootstrap). `refused` has no row: the chain stops at a base refusal.

## 4. The missing fact

1. Read each fact from the task by the rule of its row in decision 1.
2. Six facts take a stated default from the `Defaults` table: `open`, `fetched`, `place`, `instant`, `rough`, `paired` (and Veneer's `reveal`, `marked`, `screened`, `repeated`, `mark`). The report names each default taken, so a default is a stated choice and never a silent one.
3. Five facts have no default: `answer`, `count`, `multiple`, `own`, `fresh`. A wrong value changes the data model (`multiple`), the control (`count`), or what a browser offers and stores (`own`, `fresh`).
4. For `own`, the reading rule decides most cases without a person: false where the label names a thing or another person. Ask only where the label names one of the listed data and the task does not say whose.
5. For a list whose size varies at run time, take the largest size the task states. Where the task states none, `count` is absent.
6. Where a fact with no default is absent, ask the person one question that names every absent fact, its values, and the controls that turn on it. Where no person answers, write no control for that question and report it with its absent facts.

The script enforces steps 2, 3, and 6: it applies and prints defaults, and exits `3` naming each absent fact.

## 5. The home

**Base: the head of `/home/user/scaffold/.agents/skills/enterprise-bootstrap/references/inputs.md`.** The file opens with the matrix (question, `Reading`, `Axes`, `Defaults`, `Controls`, `Autofill`) and continues with the catalog. `parseMatrix` takes the first paragraph as the question and reads only tables whose header is the axes header or starts with `id` (`/home/user/test/src/core/matrices/parsers.ts:180,199,203`), so the catalog's fences and its hand-roll table pass unread. `readMatrix(directory, 'inputs')` reads it in place (`/home/user/test/src/server/matrices/helpers.ts:32`). Both skills read this one file; Veneer reads it at `node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/references/inputs.md`, where its guide test already resolves the companion skill (`/home/user/veneer/tests/guides.test.ts:732-743`).

**The prose of `inputs.md` is shortened, and the catalog is keyed by control.**

- Cut every sentence that picks between controls: the two opening lines, and the "Alternates" that route (`inputs.md:151-152`, `185-186`, `202-203`, `250-253`, `276-280`, `297-299`, `318-319`, `362-364`, `395-397`, `446-447`).
- Rename each `###` heading of the catalog to its control word, add the controls that had no section (`Segmented`, `Switch`, `Interval`, `Period`, `Code`, `Editor`, `Autocomplete`, `Checks`), and fold "A rating" into `Radios` as a look. "A step in a sequence" leaves the catalog: it holds no value.
- Keep the markup, the states, the looks inside one control (`form-floating`, `input-group`, `form-check-inline`), the fixed state set, and the hand-roll table.
- Merge from Veneer what the Bootstrap text lacks: the typed attributes of a searched field (`autocomplete="off"`, `autocapitalize`, `spellcheck`, `enterkeyhint`), one field for a code and never one for each digit, and the refusals of a comma list and of `select[multiple]` alone (`engines-lists.md:474`, `classes.md:227`).

**Veneer: one added file, `skills/enterprise-veneer/references/fields.md`.** `selection.md` keeps its tables, because the guide test binds each engine and each showcase section to a `Task` row (`guides.test.ts:893-907`). `fields.md` points at those rows by their `Task` text, so `Take`, `Layer`, and `Open` keep one home. § Forms and § Search and selection each gain one opening line: resolve the control by `fields.md` before taking a row that takes a value.

**Cost in shipped files.**

- `@orkestrel/scaffold`: 0 added references, 1 added script (`scripts/resolve.ts`, with its built twin), `inputs.md` and `SKILL.md` changed.
- `@orkestrel/veneer`: 1 added reference (`fields.md`), `SKILL.md` and `selection.md` changed. No script and no build step: Veneer passes its file to scaffold's script.

A generated copy loses: it puts the rule in two homes. A fixture under `tests/fixtures/matrices/` loses as the canonical home: `tests/` does not ship, and an agent in a consumer must read the table.

## 6. The check

| Stage | Ruling | Reason |
| --- | --- | --- |
| a. Proof that the matrix is complete and has no conflict | Build first, with the matrix | `@orkestrel/test` gives all of it: `readMatrix`, `scanMatrix` (structure and conflicts), `buildMatrixSubjects` (the product, about 124,000 subjects over `count` samples 0, 1, 2, 4, 5, 7, 8, 14, 15), `scanMatrixSilent` (a subject with no `control`), `scanMatrixUnlisted` (catalogs), `scanMatrixIdle`, and `dropMatrixRow` and `appendMatrixConflict` for planted controls. No added code in the test package. |
| b. Script that takes facts and prints the control | Build, beside the matrix | It is the deterministic door for an agent. It is generic: `resolve.ts MATRIX [MATRIX...] --fact NAME=VALUE ... [--json]`. It reads the files in order, joins each file's outcome into the subject of the following file, applies `Defaults`, and uses the three-valued reading of `readMatrixRow`: a row with no failed check and an unread fact names an absent fact. Exit `0` with each outcome and its row id (a `refused` control prints its `why`); `3` with each absent fact, its values, and its reading rule; `1` where no row matches or two rows disagree; `64` on an unknown fact, a malformed value, or a cell operator outside the supported set. |
| c. Reader that compares a page's control with the matrix | Build later, in Veneer, after U3 | It needs no added library code: parse the markup with `@orkestrel/html`, read `control`, `count`, `multiple`, `rough`, `place`, and `type`, and pass where some row that concludes the observed control is not `unmet` by the observed facts. In a browser, `readRole`, `readName`, `readStates`, and `readCensus` of `@orkestrel/test/browser` give the same facts. Run it on the example pages first. The reference figures show a component on sample data: `select.html:14-18` and `122-127` hold a `select` of 3 and 4 options in a form, which the matrix reads as `radios`. On figures, check the attribute rows alone (`group`, `type`, `autocomplete`). |
| d. Author-stated facts | Table, later, with stage c. Attribute: leave | A reader copies a figure from the playground, so an attribute of the test would ship in copied markup. A table in `tests/setupServer.ts`, keyed by the id of the control, states `own`, `fresh`, `instant`, `fetched`, and `place` where markup cannot show them. |
| e. Inspector | Leave | Stages a and b run in Node. Stage c reads static markup or runs in the existing `app:browser` project. Nothing here needs the 4,000 lines refused on 2026-12-27. `inspectSource` checks tag closure alone and gives none of these facts (`/home/user/veneer/app/browser/helpers.ts:1591`). |

## 7. The rest of enterprise-veneer

A choice suits a matrix where two or more parts answer one task and closed facts, readable before markup, separate them. A one-to-one lookup from task to part stays a row of `selection.md`.

Same shape each time: a base matrix at the head of the owning `enterprise-bootstrap` reference, a chained Veneer file that returns a `Task`, the one `resolve.ts`, and the same proofs. Order:

1. **Overlay**: `modal`, `offcanvas`, `popover`, tooltip, `dropdown`, `VeneerConfirm`, `VeneerFloater`. Facts: the page waits for an answer, what the surface holds (actions, a form, words), it stands at a control, a loss follows. First, because both skills hold the choice and the wrong pick costs focus and keyboard reach.
2. **Status**: `alert`, `callout`, `toast`, `VeneerToaster`, `role="status"`, `badge`, `status-dot`, spinner, `progress`, `placeholder`, `meter`. Facts: result or state or progress, a place beside its control, an action owed, a known total.
3. **List and table**: `list-group`, `table`, `VeneerTable`, `VeneerTree`, `details`, `timeline`. Facts: levels, columns, the reader sorts or selects, the reader reorders. The table choice is two of these facts, so it folds in here and gets no matrix of its own.
4. **Navigation**: tabs, pills, a column of links, breadcrumb, pagination, `VeneerPalette`, `VeneerOverflow`. Last, because `screen.md` fixes one frame for every screen and leaves few choices.

Not suited: layout (widths and breakpoints are continuous), paint, tokens and themes (values, not a closed choice), copy, page blocks and whole screens (open composition), the utilities index and the platform engines (one task, one part).

## 8. Units

| Unit | Package | Role | Owned files | Depends | Acceptance |
| --- | --- | --- | --- | --- | --- |
| U0 measure | veneer | `verifier` | A probe under `tmp/probes/` alone | none | In Chromium at 320 by 256: the height of a group of 5 to 9 rows with legend and error; whole rows in a 16rem list frame; wrap of 3 to 6 `btn` in a `container`. One negative control for each reading. Output: the three boundaries, or their corrected values. |
| U1 script | scaffold | `builder` | `.agents/skills/enterprise-bootstrap/scripts/resolve.ts`; `tests/agents/skills/enterprise-bootstrap/scripts/resolve.test.ts`; `.agents/skills/enterprise-bootstrap/SKILL.md` (script, flags, exit codes) | none | Checkpoint A: the usage line, the exit codes, and the exported names. Over scratch matrices that use every supported operator, the script agrees with `resolveMatrix` on each subject of the product; exits `3`, `1`, and `64` each have a case; CLI child execution proved. `T1`, then `verifier` at `T2` with `build` for the twin and `host.json`. |
| U2 matrix | scaffold | `opus` | `references/inputs.md`; `.agents/skills/orkestrel-matrix/SKILL.md` and `.claude/rules/tests.md` (one exception line each); `tests/setupServer.ts`, `tests/setupServer.test.ts`, `tests/tree.test.ts` | U0 | Checkpoint A: `Axes`, `Defaults`, `INPUT_ANSWERS`, `INPUT_PLACES`, `INPUT_CONTROLS`, ratified before a row lands. Then: `scanMatrix` empty; each subject of the product concludes one `control`; `autocomplete` silent for the three named answers alone; each control has one catalog heading and each heading one control; each default names a declared condition and a catalog value; a dropped row and a planted conflict are each found. |
| U3 chain | veneer | `opus` | `skills/enterprise-veneer/references/fields.md`; `skills/enterprise-veneer/SKILL.md`; `references/selection.md`; `package.json` (scaffold range); `tests/setupServer.ts`, `tests/tree.test.ts` | U1 and U2 published | `scanMatrix` empty; `scanMatrixUnlisted` over `control` with every base control but `refused`; each chained subject concludes one `task`; each `task` equals one `Task` of `selection.md`; `npm run test:guides` passes with the renamed headings in the `Open` cells. |
| U4 reader | veneer | `opus` | `tests/setupServer.ts` (facts table), `tests/tree.test.ts` | U3, and a ruling on T10 | The reader passes on the example pages or lists each control with the row it fails; a planted `select` of 3 options in a form is found. |
| U5 onward | both | per unit | One matrix of decision 7 each | U3 | The acceptance of U2 and U3, on that scope. |

U1 and U2 share no file and can run side by side. U3 and U4 share two test files and run in sequence.

## Tensions

1. **Home outside `tests/fixtures/matrices/`.** `orkestrel-matrix/SKILL.md:48` places every matrix under `tests/`. Choice: the skill reference is the home, with one exception line for a matrix that an agent executes. Changes it: a refusal of the exception; then the fixture is canonical and a tree test compares the head of `inputs.md` with it, at the cost of a second home.
2. **Chain or override.** Choice: chain on `control`. Changes it: a case where Veneer must return another base control for the same facts and no Veneer fact separates it. None exists in the overlap.
3. **Boundaries 7, 14, and 4.** They are computed, and 4 rests on a label width that no rule fixes. Choice: keep them, measure in U0, and let the measured values replace them. Changes it: a ruling for the common convention of 5 for a group, which no file here supports.
4. **`own` and a run with no person.** Choice: no default, and no control written where a fact with no default is absent. Changes it: a ruling that an unattended run takes `own` false and reports it.
5. **A parser in the script.** "Self-contained (`node:` imports only" forces a second reader of the grammar beside `parseMatrix`. Choice: a reader of the used operators alone, held to `resolveMatrix` by test. Changes it: a rule that admits `@orkestrel/test` in a skill script, or a `scaffold` CLI verb, which adds public surface.
6. **`resolve.ts` in `enterprise-bootstrap`.** It is generic and could live in `orkestrel-matrix`. Choice: the portable skill, because its consumer has no other. Changes it: a second skill that needs it.
7. **`select[multiple]`.** Bootstrap's text admits it for an internal audience (`inputs.md:362-364`); Veneer refuses it alone. Choice: refuse it in the base, because an `audience` fact would serve this one row. Changes it: an owner's wish to keep it.
8. **`autocomplete="off"` where `own` is false.** This is Veneer's habit applied to a consumer of Bootstrap alone. Choice: `off`. Changes it: a wish to write no attribute there.
9. **`combobox` at 15 for Bootstrap alone.** The base returns `combobox`, `handrolled`, as `inputs.md:297-299` does. The other answer is `select` in the base, with Veneer's chain reading `count` to return its combobox. Choice: the first, which keeps the existing rule. Changes it: a ruling that the base never returns `handrolled` where a shipped control does the task.
10. **Figures against the matrix.** Sample data makes many figures read as the wrong control. Choice: pages first, attribute rows on figures. Changes it: a wish to correct the figures, which makes the showcase the proof and costs many edits.
11. **Renamed catalog headings.** They make `control` the heading and change about 12 `Open` cells in Veneer in step with a scaffold release. Changes it: an `open` outcome column in the base that names the old headings.
12. **Rating and swatch as looks of `radios`.** The base has no `rating` control; Veneer's `mark` fact picks the class. Changes it: a rating that is not a radio group.

## Constraints, refusals, measurements, risks

- **Constraints.** Outcome cells hold one scalar and never `false` (`/home/user/test/src/core/matrices/helpers.ts:90-93,120`). Ids are `<scope>-<n>` (`parsers.ts:246`). Unquoted cells refuse `|`, `..`, `<`, `>`, `=`, `"` (`constants.ts:34-37`); hyphens and commas pass. Veneer ships its skill folder raw and builds no script (`/home/user/veneer/package.json:24`).
- **Refusals.** "NEVER add npm packages unless explicitly requested": no dependency. "Limit each skill directory to `SKILL.md`, `agents/openai.yaml`, named `references/*.md`, and named `scripts/*.ts`": no JSON table. "Minimal public API. Add/expand with first consumer": no member of `src`. "Give each rule one home and point at it elsewhere; never restate it": no generated copy. "Refuse a class, a token, or an attribute of your own under a `vn` name": no fact attribute in figures.
- **Measurements.** Present: the sheet values and `$height` cited in decision 1; 784 control matches across 74 authored files and 222 `option` elements across 26 (pattern counts over `app/browser/**/*.html`, 2026-12-28). Absent: every rendered height, the wrap of a button row, the count of controls by kind on the pages, and whether `parseMatrix` returns no finding on the rewritten `inputs.md`.
- **Risks.** U2 must probe `parseMatrix` on the whole file before it writes rows. Adding the first script to this skill changes `build:skills` output and `host.json`; the include pattern was not read. U3 waits on a scaffold release. The brief counts 16 example pages; 6 stand as `.html` under `app/browser/pages/`, so U4 must list its population by name.

## Rulings on the inputs matrix, 2026-12-28

The lead accepts `design.md` in this directory with the following answers.

### Measured in Chromium at 320 by 256 CSS pixels, 2026-12-28

- A legend, the radios, and one error line stand 193, 219, 245, 271, and 297 px tall for 5, 6, 7, 8, and 9 options. So 7 fits in 256 px and 8 does not.
- An open list of 256 px shows 7 whole rows of 32 px. One page more ends at 14.
- A row of 4 buttons fits in 296 px with labels of 5 letters. A row of 5 does not fit with labels of 4 letters.
- The figures are equal with Bootstrap alone and with Veneer loaded. The three boundaries stand: 7, 14, and 4.

### Tensions

1. **Home.** The head of `inputs.md`, with one exception line in the matrix law for a matrix that an agent executes from a skill.
2. **Chain.** Veneer chains on `control` and overrides nothing.
3. **Boundaries.** As measured.
4. **A run with no person.** The script refuses while a fact with no default is absent. Where a person can answer, ask. Where nobody can, pass the value that the task supports best, and list that fact in the report as assumed. Never leave the field out, and never pass a value without listing it.
5. **Parser.** A reader of the used cells alone, held to `resolveMatrix` by a test.
6. **Script home.** `enterprise-bootstrap`.
7. **`select[multiple]`.** Refused in the base.
8. **`autocomplete="off"`** where `own` is false. Accepted.
9. **`combobox` from 15 options** in the base, `handrolled`. Accepted.
10. **The check of markup.** Pages first, attribute rows on figures.
11. **Headings.** The catalog is keyed by the control words.
12. **Rating and swatch** are looks of `radios`.

### Changes to the rows

- `inputs-34` takes `place` = `form`.
- Add: `choice`, `2..4`, `multiple` true, `open` false, `fetched` false, `place` bar: `segmented`, `composed`, `named`, type `checkbox`. Bootstrap's `btn-check` takes a checkbox as well as a radio.
- Add: `choice`, `5..7`, `multiple` true, `open` false, `fetched` false, `place` bar: `multiselect`, `composed`, `named`, type `checkbox`.
- Add: `choice`, `2..7`, `multiple` true, `open` false, `fetched` false, `place` cell: `multiselect`, `composed`, `named`, type `checkbox`.
- Number the rows again in the order of the tables, because no row has been published.

### Second round, 2026-12-28: evidence of `garage`

`/home/user/garage/tests/fixtures/matrices/controls.md` § The control of a question and § The control of a cell, and fact 15 of its `r1223-dz7-rulings.md`, hold what the owner's team learned on a real application of some hundred questions. The following rulings win over the design and over the first round.

- **Yes or no.** `flag` is a statement that is true or false and starts false. A question that a person must answer, where a blank differs from no, is a `choice` of 2 options. The `from` cell of `answer` says both.
- **Split.** An answer of several parts, such as a mailing address, is one question for each part. The reading steps say so before the facts.
- **Digits.** The `from` cell of `answer` names a ZIP code, a year, and an account number under `digits`.
- **`longest`, one more fact with no default.** The count of characters in the longest option label, with the sentence that an option carries counted as part of its label. It is read beside `count`, for a `choice` that is not fetched.
- **`unlisted` replaces `open`.** Its values are `refused` (the default: only a listed option is an answer), `stated` (the options hold one such as Other or Another amount, and the person then states the value), and `free` (any text is an answer, and the list saves typing). `count` counts the option Other.
- **`opens`, one more outcome.** A `choice` whose `unlisted` is `stated` keeps the control of its other facts, and gets `opens` = `text`: a labeled text field that shows, and is required, only while that option is chosen.
- **Segments in a form.** `choice`, one answer, 2 or 3 options, `longest` at most 18, `place` form: `segmented`. It wraps with `d-flex flex-wrap gap-2`, and it is no `btn-group`. With `longest` over 18, and for 4 to 7 options, a form takes `radios`.
- **Segments in a bar.** A bar has one row, so the fit decides. At 320 px a `btn-group` holds 2, 3, or 4 options with the longest label that `labels.mjs` measured; the lead's message gives the figures. A longer label takes a `select` for one answer, and a `multiselect` for several.
- **Taken.** An option that another record holds, where one record alone can hold it, is `disabled` and stays in the list. State it as a rule of the states of each list control.
- **Bounds.** The `number` section carries: a count has `min="0"` and `step="1"`, a percent has `min="0"` and `max="100"`, and a unit stands beside the field in an `input-group-text` that describes the field. A `date` that follows another date takes that date as its `min` or `max`.

### Third round, 2026-12-28: the text is accepted

- Every departure and every added rule that the author of `inputs.md` listed is accepted: the grouped `Multiselect` in a `dropdown-menu`, the fetched `Multiselect` as a listbox with chips, the `Editor` sketch, the sentence of an option under its label, no `datalist` for an empty list, and no `autocomplete` on a radio, a checkbox, or a file input.
- `SKILL.md` § References describes the file as the matrix that picks a control, the markup of each control, and its states.

### Fourth round, 2026-12-28: the Veneer file

- `mark` reads `radios` and `segmented` with one answer, and `color` reads `select` as well, because a list of names shows no color.
- `nav-body` takes `aria-current` alone: the fill under the pointer spares it.
- A token field that asks a source is the unit `tagger-query`. `fields-33` and `fields-35` name it until it lands.
