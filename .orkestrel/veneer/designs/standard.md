# The section standard of S32

The Orchestrator wrote this standard on 2026-12-25 from a scan of the 105 section files under `app/browser/sections/` (511 figures). The user asked for it: "there is also a lack of consistency whether in the examples or the page structure itself, I would want consistency across everything." Each rule names the form that most sections already hold. A census case proves every rule over every section; a rule a section cannot hold is reported to the Orchestrator and never waived in the case.

## Scope

- A **reference section** is a file under `app/browser/sections/` whose id has a row in `GROUPS` of `app/browser/constants.ts`. Every rule governs every reference section.
- A **page example** (`settings`, `workspace`, and each section of the group `examples`) is a whole page, and the rules of § Page and § Figure do not govern it. The rules of § Words govern it.
- A figure inside a specimen (the `figure` and `figcaption` elements that the Figures section and the quotes of Typography teach) is specimen content. The rules read the figures that are children of a column of the root row alone.

## Page

1. A section file holds, in order: an optional sprite (`svg.d-none`), one root row, and one Related line. It holds no other top-level element.
2. The root row is `div.row.row-cols-1.row-cols-lg-2.g-4`. It carries no other class; a script hook (`data-NAME`) can stand on it.
3. Each child of the root row is one column that holds one figure. A column is `div.col.d-flex`. A specimen that needs the whole width from `lg` takes `div.col-lg-12.d-flex`. No other column form stands.
4. The Related line is `p.small.text-body-secondary.mt-4.mb-0`. It reads `Related: A, B, and C.`, with one to five links, each to the hash of a section or a page that the registry holds, in the order a reader would go to them, with serial commas and a closing period. Every reference section has one.
5. Specimens stand in this order: the forms Bootstrap documents, then the forms Veneer adds, then the reference tables (attributes, options, events, and state).
6. The registry row of a section holds a title in sentence case and a lead of one sentence that says what the page shows. A lead counts nothing.

## Figure

7. A figure takes one of two forms, and the specimen decides which.
   - **Card form.** `figure.card.flex-fill.mb-0` holds the specimen in `div.card-body` (other classes can follow `card-body`) and closes with `figcaption.card-footer.bg-transparent.small`. This form holds every specimen that is not itself a card, a bar, or a page frame.
   - **Bare form.** `figure.flex-fill.mb-0` holds a specimen whose outermost element is itself a `card`, a `navbar`, a page frame, or a bar that runs edge to edge, and closes with `figcaption.small.mt-3.px-1`. A bare figure never stands for a specimen that the card form can hold.
   - **Wide content.** A figure of either form whose specimen scrolls sideways inside it, or truncates one line (`text-truncate`), adds `min-w-0`, so that the figure keeps the width of its column (ruled on 2026-12-25 for the Wide table of `tables` and for the Repeating group of `questionnaire`). No other class joins a figure.
8. Every figure carries `aria-labelledby` with the id of its caption's title.
9. A caption holds these children, in this order, and no other:
   1. The title, `span.d-block.fw-semibold` with an id that ends in `-title`, in sentence case, one to six words, naming what the specimen is and never what a reader does.
   2. An optional badge, `span.badge.text-bg-secondary` reading `Veneer`, on a specimen that uses a Veneer class or engine in a section whose kind is a Bootstrap kind. A section whose kind is a Veneer kind carries no badge on any specimen.
   3. An optional class list, one `code.text-body-secondary` that holds the classes or attributes the specimen teaches, separated by spaces, each of them present in the specimen's own markup at rest. A class an engine writes, an option, a factory, and an event stand in the description, or in a reference table, and never in the class list.
   4. The description, one `span.d-block.text-body-secondary` of one to three sentences. Every caption has one. It says what the specimen shows, and each claim in it can be checked against the specimen. Each `code` element in it carries `text-body-secondary`.
10. A reference table is a card-form figure whose body is `dl.row.small.mb-0`, with each name in `dt.col-12.col-md-4.font-monospace.text-break` and each meaning in `dd.col-12.col-md-8.text-body-secondary`. A name stands as text in its `dt`, with no `code` element. A name that Veneer adds to a Bootstrap engine takes the badge of rule 9.2 after it. A reference that compares three or more columns is a comparison table instead: the body holds an optional hint `p.d-flex.d-xl-none.align-items-center.gap-2.small.text-body-secondary.mb-2` (the form the index of `options` holds) and then one `div.table-responsive` with `table.table.table-sm.align-middle.mb-0`, and the figure takes `min-w-0`. A reference of a name and a meaning is never a table.

## Specimen

11. A specimen that shows an application surface opens with a structural label: `small text-uppercase fw-semibold font-monospace text-body-secondary` in that order, on a `p`, or on a `legend` or a heading where the markup calls for one, followed by one bottom margin class (`mb-2` before a block, `mb-0` inside a row that sets its own gap). No other margin class stands on a label. A `th` or a `dt` that names a cell or a term can carry the same run with no margin class. Text inside a `time` element is no label. A label inside a `data-vn-over` host takes `text-body` in the place of `text-body-secondary`, because the ground of a drop lowers the contrast.
12. A button shows one word, or two when one word cannot name the action, with a glyph where a person knows the glyph. A card holds at most one `btn-primary`; every other action is `btn btn-body`. On a phone, a button keeps the height of its Bootstrap size class (`btn`, `btn-sm`, or `btn-lg`), over the 24 px floor of WCAG 2.5.8; `lh-lg py-2 py-md-1` gives 50 px, and it stands on every button of a specimen that a person works by thumb, or on none of them.
13. A state reads three ways: a subtle tint, a glyph, and the word. A status line (`role="status"`) is `rounded-2 px-2 py-1` with `text-secondary-emphasis` and no fill at rest, and takes the subtle fill of its role for success, warning, and danger. No specimen shows an empty band at rest.
14. No element carries a `style` attribute, and every class is in `CLASS_NAMES` or is a glyph class the section already holds.
15. Nothing runs on load; a specimen's own controls drive every state.
16. No control keeps the browser's own paint beside a themed one.

## Words

17. A date is written `YYYY-MM-DD`, a month `YYYY-MM`, and a time `HH:MM`. A `time` element whose `datetime` attribute holds the date in that form can show the tile of a calendar, a month name over a day.
18. Sample companies and people are fictional and resemble no real brand. One concept takes one term across a section.
19. Every word a section shows follows `../scaffold/.claude/rules/writing.md`: sentence case, no banned term of § Substitutions in its banned sense, no count of an open set, and no claim a reader cannot check.
20. A hint of a list or of a search names the act, and no hint opens with `For example` or with the text of a choice in its figure.
21. A visible `legend` keeps its float, because without it the title stands on the border of its `fieldset`. Over a `row` with a vertical gutter of `2` or more it carries `mb-0`.

## What the scan of 2026-12-25 found

- **Root.** 59 sections hold rule 2. 16 hold `row row-cols-1 g-3`, 10 hold `vstack gap-4`, 5 hold `row row-cols-1 g-4`, 4 open with a bare `figure`, 6 hold `gx-4 gy-5`, and 3 hold another form.
- **Column.** 81 sections use `col d-flex`, 19 use `col-lg-12 d-flex`, and 18 use one of five other forms.
- **Caption shape.** Of 511 captions, 156 hold title, class list, and description; 147 hold title and description; 111 hold title and class list with no description; 61 hold a badge; 20 hold two descriptions; and 16 hold another shape.
- **Caption class.** 452 hold the card form, 52 the bare form, and 7 another.
- **Related line.** 23 of 105 sections have one, in two forms.
- **Code in a caption.** Most sections hold `code` elements with no class inside a description.

## Rulings on the census of 2026-12-25

The census (`tmp/units/consistency/census.md`) reads rules 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 14, and 17. The Orchestrator ruled on what it found:

- **Rule 9.1.** A title of one word holds: 60 of the 72 titles outside the earlier bound were one word that names its specimen. A title of seven or eight words is shortened.
- **Rule 9.3.** The five sections whose list names what no markup carries (tooltips, popovers, focus-management, color-modes, and sticky-offset) move those names into the description.
- **Rule 10.** The index of `options` and the names of `events` are comparison tables. The event and state tables of `splitter`, the event table of `file-drop`, and the tables of `suggestion-lists` and `scrollspy` take the `dl` form, and the cases that read those tables follow.
- **Rule 11.** The `th` elements of the Wide table and the `dt` elements of `card` and `conversation` hold as they stand. The month of the calendar tile of `card` drops the label run.
- **Rule 17.** "January 2027" reads `2027-01`. The calendar tile of `card` holds through its `datetime` attribute. Every other month-name date takes the numeral form.
- **Rules 1 and 4.** Every reference section takes a Related line. The line names the sections a reader of that page goes to next: its own engine or sheet, the forms beside it in its group, and the page example that uses it, at most five.
- **Order of the repair.** The forms a script can write without judgment go first (rules 2, 3, 7, the `code` class, the title id, and the title class), then the Related lines, then the descriptions and titles, then the tables, labels, and dates.
