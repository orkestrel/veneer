# What brokerage, terrain, and lloyds are built from

The user's direction of 2026-11-25: "I really want veneer to be built to serve brokerage, as well as applications like lloyds and terrain, I think there is a lot veneer can learn and use from them especially terrain". This file records what the three applications hold today, what Veneer has for each part, and the gap. `.orkestrel/veneer/designs/completion.md` holds the plan that follows from it.

Read on 2026-11-25 at terrain `44dc238`, lloyds `ed7240f`, and brokerage `cb78438` with the uncommitted bar its builders were landing that day. A citation names the repository, then a path inside it; `terrain:` and `lloyds:` paths sit under `app/browser/`, and `brokerage:` paths under `app/vue/` unless they open with `.orkestrel`. Nothing was run, and no rendered page was measured for this file; a contrast figure is a reading its own repository recorded.

## The three applications

- All three are Vue applications on Bootstrap's classes and Bootstrap Icons, and none depends on Veneer.
- terrain and lloyds load Halfmoon 2.0.2, a Bootstrap skin that replaces Bootstrap's sheet and keeps its class names, with the `modern` core. Halfmoon sets a 0.875rem base size and its own color tokens (terrain:styles/index.scss:4-5). Terrain adds two token blocks and one focus rule; lloyds adds three rules (lloyds:styles/main.scss).
- brokerage compiles stock Bootstrap's Sass with One Half's values and writes no rule of its own in the new shell (brokerage:styles/palette.scss).
- lloyds and terrain descend from one codebase. Terrain is ahead on the look, the dialogs, save feedback, the results comparison, and the phone. lloyds is ahead on the delete confirmation and on how a boot or storage failure speaks.

## Parts the three share

| Part | brokerage | terrain | lloyds | Veneer today | Gap |
| --- | --- | --- | --- | --- | --- |
| Eyebrow over a heading, a field, a column, a figure | `.orkestrel/brokerage/designs/line.md` § The look | App.vue:97, 33 uses of one string | partial, without the monospace | utilities | A recipe. `text-uppercase` changes the name Chrome computes, so a field or a column header under an eyebrow carries an `aria-label` |
| Monospace figures | `line.md` § The look | `font-monospace` on every figure | partial | `--bs-font-monospace` | none |
| Pill: an icon and words on a subtle fill | `line.md` § The look | 13 uses, BuildingTable.vue:404 | `text-bg-*` badges in place of it | utilities | A recipe |
| Figure: an eyebrow over a monospace value in a tertiary box | `line.md` § The look | CarrierResults.vue:627-688 | the same tiles | utilities | A recipe |
| Icon tile for a brand or a record | `line.md` § The look | Toolbar.vue:127-142 | the same mark | `avatar` covers people alone | A recipe |
| Card header: eyebrow and heading left, state and count right | views/ProfileView.vue | BuildingTable.vue:356-409 | BuildingTable.vue:318-354 | guide § Page header and empty states | A recipe |
| One row: icon, title, second line, one datum | components/BarLine.vue, used in five places | `d-flex gap-2 align-items-start` 21 times | the same | `list-group-rows`, Listbox options | A recipe for the inside; the host keeps its own role |
| Loading, empty, and failed page | views, components/PageRoot.vue | App.vue:124-160 | App.vue:163-202 | guide § Page header and empty states | A loading and a failed recipe with Retry |
| Save state in words and an icon | the receipt of `line.md` § The feedback contract | BuildingTable.vue:367-402 | none | `aria-busy` paint, gap 6's line classes | A recipe; the state is the application's, and `@orkestrel/form` gives autosave to its host |
| Overlays under Vue | composables/useHost.ts, useModal.ts, useDropdown.ts, useOffcanvas.ts, useHold.ts | four dialogs never disposed; a `transitionend` is faked to finish a pending one (helpers.ts:941) | a native `dialog` (components/DeleteDialog.vue) | `BootstrapModal`, `BootstrapOffcanvas`, `BootstrapDropdown`, `BootstrapCollapse`, each with `destroy()`, authored `alertdialog`, and focus return | How a Vue component constructs, reads, and destroys one |
| Toasts | Bootstrap Toast, one live region | stores/ToastStore.ts, components/ToastHost.vue | the same files | `VeneerToaster` | A proof that Toaster adopts toasts Vue renders |
| Confirm | an inline Cancel and Confirm pair; components/ConfirmCard.vue | none: Delete acts at once | an alert dialog, safe answer first | `VeneerConfirm`, two presses; `BootstrapModal` | none |
| Color mode | composables/useMode.ts, follows the system and a stored choice | composables/useTheme.ts, a stored choice alone | the same | the showcase's own code (guide § Color mode and theme) | One small engine: it resolves the system's mode and a choice the application passes, paints the root, and reports a change; the application keeps the choice |
| Focus after a removal or a close | PageRoot.vue | Toolbar.vue:74-81, TipsTricksModal.vue:14-57 | Toolbar.vue:103-109 | `returnFocus` on overlays | A recipe: await the removal, then focus a named survivor |
| A control that is off and says why | a locked row with its reason | Toolbar.vue:201-213, one sentence for the tooltip and `aria-describedby` | the same, with a generated id | guide § Pending paint | A recipe |
| Focus ring | palette.scss: 2 pixels in the link's blue, 4.09 or more | styles/index.scss:14-24: cyan, 3 pixels, after a reading under 3:1 | styles/main.scss:81-88: `--bs-emphasis-color`, near black in light, after readings from 1.307 to 2.751 | Bootstrap's halo in every pack (P5) | The user's ruling; § Findings |
| Phone: a table's extra columns | cards and `col-12` rows | columns hide by breakpoint and the field moves into the detail row | the same idea, less complete | Bootstrap display utilities | A recipe |

## Parts terrain and lloyds share

| Part | terrain | lloyds | Veneer today | Gap |
| --- | --- | --- | --- | --- |
| A schedule edited in its cells | BuildingTable.vue:547-606, borderless inputs | BuildingTable.vue:412-549 | `form-control-flush`, `data-vn-changed`, `VeneerTable`, the Prices page | none in the parts; a whole ledger is unproved |
| Typed text kept while the record refreshes | `v-value`, BuildingTable.vue:177-185 | the same | `@orkestrel/form` keeps a focused control's text | none |
| Autosave: a delay, then a flush when the page hides | BuildingTable.vue:187-257 | none | `@orkestrel/form` leaves it to its host | none; a recipe, if a second application wants it |
| Detail rows, expand all, select all with a mixed box | BuildingTable.vue:429-957 | BuildingTable.vue:329-745 | `VeneerTable` (`data-table-expand`, `data-table-page`) | Vue renders the rows, so the table binding reads rows Vue owns: unproved |
| A file dropped anywhere on the page | composables/useDragDrop.ts, DragOverlay.vue | the same | `VeneerIntake` on a host | A recipe; the two files are one design in two forks, and idea 123's trigger asks for more |
| A wide table a keyboard can scroll | CarrierResults.vue:158-215: a focus stop only while it overflows | none, so two carriers are out of reach | `table-responsive` with an authored `tabindex` | A recipe with a named focus stop |
| Verdict card: a tinted header, icon, name, badge, two figures, a short list | CarrierResults.vue:583-709 | CarrierResults.vue:492-522 | `card`, utilities | A recipe |
| A list cut to three with Show all | CarrierResults.vue:711-1064, with Collapse disposed on each update | a click toggle that can drift | `BootstrapCollapse` | The Vue construction above |
| Dialog chrome | one recipe, six dialogs, three title sizes | h5 and h6 titles | `BootstrapModal` | A recipe with one title size |
| Tabs | one nav of pills, no tab role | tab roles with no arrow keys, so a keyboard can't reach Results (lloyds:App.vue:116-151) | `BootstrapTab` | none |
| Danger check for rows marked for deletion | none | `form-check-input-danger` | `is-invalid` means something else | none planned; one consumer |
| A field as wide as its digits | a readout under `sm` | two `inline-size` rules | `w-auto` with the `size` attribute on a text field | A recipe |
| Printing | 26 `d-print-*` uses and one print table | `d-print-none` | Bootstrap's print utilities | A reading of both packs in print |

## Parts only brokerage holds

| Part | Where | Veneer today | Gap |
| --- | --- | --- | --- |
| The bar: search and ask in one field | components/BarField.vue, bars/ | `VeneerListbox`, `VeneerAutocomplete` | Ideas 461 and 462, 469 to 471 |
| A working line with a phase, a clock, Stop, and steps | `line.md` § The feedback contract; not landed | `aria-busy` paint, gap 6 | Idea 463 |
| Thinking that opens, closes, and is remembered | the same | `BootstrapCollapse` | Idea 464 |
| The receipt with Undo; a batch counted row by row | the same | Toaster's kept receipt | Idea 466 |
| The bell and its list | the same | Toaster's arrival | Idea 467 |
| The trail of lines; the record in hand | the same | none | none: the application's |
| The purple role, a dark page under lighter cards | styles/palette.scss | One Half | Idea 468 |

## Findings

- **Little code goes away.** Adoption deletes about 200 lines of overlay and mode composables and a 178-line palette in brokerage, and about 400 to 600 lines in terrain and in lloyds. The gain is one look, one set of proofs, and the defects the copies carry: dialogs never disposed (terrain), tabs a keyboard can't reach (lloyds), a ring under 3:1 in every copy of the skin.
- **The look is recipes.** Every class in terrain's 22 components is stock Bootstrap. What reads as terrain is a handful of strings used everywhere, and Halfmoon's smaller base size and cool ink.
- **Three applications built three focus rings,** each after measuring Bootstrap's or the skin's ring under 3:1, and P5 forbids all three.
- **One Half's values aren't brokerage's in three places** (idea 468): the primary fill, a purple role, and the dark page.
- **Vue renders; an engine writes.** Bootstrap's classes (`show`, `collapsing`) and Veneer's attributes live on elements Vue patches. Terrain remounts by key, disposes before each update, and fakes a transition's end to stay safe. No Veneer proof renders under Vue.

## What terrain and lloyds teach the look

Adopt, as recipes:

- **One string for every structural label.** Terrain's page eyebrow wore the primary color until it read as a link; one quiet recipe replaced both (terrain:App.vue:92-99).
- **Figures, codes, and references in monospace, right-aligned in a table;** a code compared across columns reads louder than its row label.
- **Meaning three ways:** a tint, an icon, and the word (terrain:CarrierResults.vue:31-32). The card keeps its own neutral border; a fourth colored edge was tried and dropped.
- **One primary in a bar.** Terrain's bar held two equal primaries until nine flat buttons became five controls, with the rest in two named menus.
- **A destructive control is neutral until it can act,** then solid; its reason is one sentence a pointer and a screen reader both get (terrain:Toolbar.vue:195-213).
- **The header shrinks when there is work on the page:** the lead and the docket belong to the empty page (terrain:App.vue:50-59).
- **A bar that flows with the page** where the content needs the room; the sticky one covered the focused row.
- **Level by measuring.** Two headings sat 2.3 pixels apart because their rows had different heights; the repair was one height, not a nudge (terrain `bed79ef`).
- **Phone targets of 40 pixels from padding,** with a glyph at `fs-5`, because larger steps shrink on a phone.
- **A save state that names what happened,** because a live region is heard alone.
- **A failure that says what failed:** lloyds splits a file that didn't parse from a store that refused the write (lloyds `e508e8c`).
- **The safe answer first** in a dialog that can't be undone, and focus sent to a surviving control after it (lloyds `5a4f6eb`).

Refuse:

- **A near-black ring** (lloyds), by the user's ruling.
- **A colored start edge on a tint** (terrain:BuildingTable.vue:700), the pattern the user refuses for a selection.
- **Icon-only commands that scroll sideways on a phone** (lloyds:Toolbar.vue:136-153), two of them with one glyph.
- **Halfmoon itself,** its size and its tokens; the user ruled it out for brokerage on 2026-11-22 (brokerage:.orkestrel/brokerage/research/style.md).
