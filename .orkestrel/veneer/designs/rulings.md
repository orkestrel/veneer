# Six rulings of 2026-12-26

The report of `design-4`, part B. Points 11, 12, 13, and 15 are ratified. The main ruling of point 10 stands in the tree already, and its debounce sub-ruling is refused, because no finding asks for it. Point 14 is refused: the emphasis inks are the dark paint the user refused for a status mark, so a spinner and a ring keep the role color, and the word or the figure beside them carries the state.

## Part B: open rulings

### 10. Listbox rows of a dismissed query

**Ruling.** Rows that answer another text never show. Every opening of a popup list on a host with `data-vn-filter="none"` (a press, `expand()`, `show()`, ArrowDown, ArrowUp, Alt+ArrowDown) asks the source for the field's text when the rows answer another text, a dismissed query included. The reader sees the `data-vn-loading` row alone, after `late` milliseconds where `late` is set; a host with no loading row stays closed until the answer. An in-flow list keeps its rows.

**Sub-ruling.** An opening sends its query with no debounce, as `retry()` and the Palette's opening do (guide lines 5834-5838): the debounce gathers keystrokes, and an opening is one event.

**State of the tree.** The matrix and the guide already hold the main ruling: rows `listbox-128` to `listbox-137`, `combobox-52`, and `autocomplete-29` read `holds`, and guide § Remote queries states it at lines 5548-5557. The finding at `/home/user/veneer/tmp/units/consistency/nits.md:44` predates those rows. `nits-6` runs the named cases first and repairs only what fails.

Files and cases a build lane changes:

- `/home/user/veneer/src/browser/VeneerListbox.ts:1066-1070`: `#ask` sends through `#begin` and `#send` in place of `#schedule`.
- `/home/user/veneer/tests/src/browser/VeneerListbox.test.ts` (cases near lines 2000 and 2116), `VeneerAutocomplete.test.ts:940`, `VeneerCombobox.test.ts:1840, 1895`: each opening case reads the query in the task of the opening on a host with `data-vn-debounce`, beside a typed query that waits.
- `/home/user/veneer/tests/fixtures/matrices/listbox.md` § Remote openings: one row for an opening over a debounced host.
- `/home/user/veneer/guides/veneer.md` § Remote queries: one sentence after line 5550.
- `/home/user/veneer/src/browser/types.ts`: one TSDoc sentence on `VeneerListboxInterface.expand` and on `VeneerComboboxInterface.show` (nits line 46).
- `/home/user/veneer/tests/fixtures/tla/suggestions.tla.ts`: one action for an opening that asks again, and the `states` figure that `/home/user/veneer/tests/setupServer.ts` pins (nits line 47).

### 11. Palette page placeholder

**Ruling.** Yes: a page names its own placeholder, and the tree already builds it. The container of the page carries `data-vn-placeholder` (`ATTRIBUTE_NAMES.veneer.palette.placeholder`), and a target carries `placeholder` in `VeneerPaletteTarget` (`/home/user/veneer/src/browser/types.ts:5004-5011`). The order is the target, then the container, then the field's own placeholder.

Files and cases: none to build. Evidence: matrix rows `palette-74` to `palette-77` read `holds` in `/home/user/veneer/tests/fixtures/matrices/palette.md` § Page placeholder; the specimen at `/home/user/veneer/app/browser/sections/command-palette.html:1371-1372, 1447-1448`; guide line 5799; the case near `/home/user/veneer/tests/src/browser/VeneerPalette.test.ts:1644`. `nits-6` closes the item at `nits.md:21` as built. The `VeneerPalette` card of point 9 carries the attribute and the order.

### 12. `sticky-bottom` and `--vn-inset-bottom` in a nested scroll region

**Ruling.** `sticky-bottom` takes no inset anywhere. Delete the Veneer rule; the class keeps Bootstrap's `bottom: 0`. A bar that belongs to the screen takes `fixed-bottom`, which keeps the taller of the home bar and the keyboard, as guide § Tabs at the foot states.

Evidence: `/home/user/veneer/src/styles/components/_insets.scss:30-32` sets `.sticky-bottom { bottom: var(--vn-inset-bottom); }` for every scroll container, and no selector tells the page's scroller from a nested one. Both specimens are nested (`/home/user/veneer/app/browser/sections/position-helpers.html:60`, `/home/user/veneer/app/browser/sections/navbar.html:532`), and the proof at `/home/user/veneer/tests/src/styles/components/insets.test.ts:112-153` holds nested fixtures alone. No specimen needs the inset, so by the user's rule of less is more the addition leaves.

Files and cases a build lane changes:

- `/home/user/veneer/src/styles/components/_insets.scss`: remove the `.sticky-bottom` rule.
- `/home/user/veneer/src/core/constants.ts`: remove the `bottom` leaf of `CLASS_NAMES.veneer.components.sticky`; `raised` stays. Remove its route in `OWNERSHIP` of `/home/user/veneer/app/browser/constants.ts` where one stands.
- `/home/user/veneer/guides/veneer.md`: the `.sticky-bottom` row of § Additions (near line 6848), its row and sentence in § Phone insets (near lines 9752 and 9765), and the two long lines near 47 and 51 that name it.
- `/home/user/veneer/app/browser/sections/position-helpers.html:264-265, 282-286`: the legend "Sticks over the home bar." reads as Bootstrap's class does.
- `/home/user/veneer/tests/src/styles/components/insets.test.ts:112-153`: the case reads `0` for a `sticky-bottom` bar in a region and in the page under a set inset, with a `fixed-bottom` bar that reads the inset as its control; rename the case to match.
- `/home/user/veneer/tests/src/styles/index.test.ts`: the parity case follows the guide row.

### 13. Calendar `aria-pressed` and `aria-selected`

**Ruling.** One form, the grid's: `aria-selected` on the cell (`td`) of each chosen day and of each day of a chosen range. Remove `aria-pressed` from the day button. `aria-current="date"` and `aria-disabled="true"` stay on the button, where `/home/user/veneer/src/styles/components/_calendar.scss:52-101` reads them. Refused: `role="gridcell"` on the button over a presentational `td`, which is a larger rework on an unchecked claim.

Evidence: the table carries `role="grid"` and, under a range, `aria-multiselectable="true"` (`/home/user/veneer/src/browser/VeneerCalendar.ts:87-89`); a grid's selection state is `aria-selected` on its cells, and a pressed state on the button inside names the same fact a second time.

Files and cases a build lane changes:

- `/home/user/veneer/src/browser/VeneerCalendar.ts:323`: delete the `aria-pressed` write.
- `/home/user/veneer/tests/src/browser/VeneerCalendar.test.ts:228-230, 288`: read `[aria-selected="true"]` on each chosen day's parent, `[aria-selected="false"]` on the other 41, and no `aria-pressed` anywhere in the host.
- `/home/user/veneer/tests/fixtures/matrices/calendar.md`: one row for the state attribute of a chosen day and of a range.
- `/home/user/veneer/guides/veneer.md` § Calendar: one sentence on the state; § Month grid needs no change.
- `/home/user/veneer/app/browser/sections/agenda.html` and `schedule.html`: read their three matches for `aria-pressed` and repair any day that carries it. `calendar.html:717-723` and `/home/user/veneer/tests/app/browser/sections/Calendar.test.ts` carry none and need no change.

### 14. Spinner and progress ring ink in One Half dark

**Ruling.** A spinner or a progress ring is a one-part mark and takes `text-primary` for the primary role and `text-KEY-emphasis` for every other role key. No pack value, class, or token changes.

Evidence: `/home/user/veneer/.orkestrel/veneer/designs/marks.md` reads the role color against the body in four cells (Default light, Default dark, One Half light, One Half dark). `primary` reads 4.50, 3.43, 4.78, 3.06 and holds 3:1 in each. `secondary`, `success`, and `danger` read 2.97, 2.72, and 2.94 in One Half dark; `info` and `warning` read 1.96 and 1.63 in Default light. The emphasis ink reads 6.33, 6.94, and 5.96 for `secondary`, `success`, and `danger` in One Half dark. A fixed list by key lets an author follow the rule with no measurement.

Files and cases a build lane changes:

- `/home/user/veneer/app/browser/sections/progress.html:658, 684, 710, 736, 762, 789, 816`: `text-secondary`, `text-success`, `text-info`, `text-warning`, `text-danger`, `text-light`, `text-dark` each gain `-emphasis`.
- `/home/user/veneer/app/browser/sections/spinners.html:10, 13, 16, 19, 22` and `46, 49, 52, 55, 58`: the same for `secondary`, `success`, `danger`, `warning`, `info`. Lines 7, 43, 290 (`text-primary`) and 25, 61 (`text-body-secondary`) stay.
- `/home/user/veneer/tests/app/browser/sections/Spinners.test.ts` and `Progress.test.ts`: one case each that reads every role spinner and ring at 3:1 or over against its surface in the four cells, beside a planted `text-success` mark that falls under 3:1 in One Half dark. The case at `Progress.test.ts:219` keeps its title and follows the classes.
- `/home/user/veneer/guides/veneer.md` § Component paint: extend the author rule for text to graphics; § Progress rings: the fence takes the ruled class.
- `/home/user/veneer/.orkestrel/veneer/designs/marks.md`: close its tension 6 with this ruling.

### 15. Relative time that opens a line

**Ruling.** One form: the formatter's own words, unchanged and in lower case, wherever the time stands ("yesterday", "4 minutes ago", "last month"). A relative time is metadata and never a sentence; where a sentence needs it, write the sentence around the `time` element ("Updated yesterday"). No engine change, class, or option. Refused: `numeric: 'always'`, which writes "1 day ago" and loses "now" and "yesterday"; and a capital first letter, which needs a class or an option that no specimen needs and reads wrong in mid-sentence.

Evidence: `/home/user/veneer/src/browser/VeneerTime.ts:116-119` formats with `Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'long' })` and writes the text unchanged. `/home/user/veneer/app/browser/sections/relative-time.html` writes "Updated" before the element, and `/home/user/veneer/app/browser/sections/notification-center.html:118-124` sets the time at a row end in `small text-body-secondary`, where lower-case metadata reads as intended.

Files and cases a build lane changes:

- `/home/user/veneer/guides/veneer.md` § Relative time: one sentence with the rule.
- No source, specimen, or test change. The `VeneerTime` card and `patterns.md` § Write a time carry the rule in the skill.
