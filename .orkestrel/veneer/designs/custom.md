# Custom code of the pages

Rulings on 28 kinds of code that several pages wrote by hand, from an audit of 44 page scripts on 2026-12-28. The lead accepts every row, the five calls of § Tensions included. No run backs a row until its unit lands.

Verdicts: `add` is a named part; `extend` is behavior or an event on an existing part; `rule` is a CSS rule, or a standing rule that an existing part already holds the job; `page` stays with the page.

## Verdicts

| # | Verdict | Part | Pages that lose code |
| --- | --- | --- | --- |
| 1 | add | Helper `writeStatus` and one rule that hides the dot of an empty line | 51 files that call `writeState` (158 calls), Access `#announce`, Files `#announce`, `app/browser/helpers.ts` |
| 2 | rule | Existing `returnFocus(element, undefined, { fallback })`; idea 373 stands | `holdButton` and its callers, Prices, Records, Settings, Apps, Cart, Conversation, FileDrop, ListGroup, LogTail, Placeholders, Tables, Toasts |
| 3 | page | The page writes `aria-busy` and refuses the press; existing paint rules take the look | Access `#busy` (class and spinner writes), Files 381 |
| 4 | rule | `_current.scss` paints `[aria-current]`; add `.dropdown-item`; `nav-body` takes the idle ink | Showcase 648-661, Navbar 91/146, ListGroup 44, Rove 58, Navs 272 |
| 5 | extend | Search input attribute in `@orkestrel/table/browser` (package unit) | Prices, Records, Tables, Dispatch (text part) |
| 6 | rule | Exists: `.page-link:disabled` paint | Dispatch, Prices, Records `#pager` |
| 7 | page | Four sites, four consequences | none |
| 8 | extend | `VeneerTable` rewinds its block scroller on a changed page, filter, or order | Dispatch, Prices, Records `#rewind` |
| 9 | page | One platform call on the page's own region | none (rect arithmetic can shrink) |
| 10 | rule | Existing `data-bs-dismiss="offcanvas"` route | Dispatch `#collapse`, Navbar 103-104 |
| 11 | rule | `data-vn-share` on `.progress-bar` | Alerts, FileDrop, Progress `#fill` |
| 12 | extend | Gap 102 as written: field `message` (package), text of `data-vn-feedback` (engine) | Cart 141-159, Passwords 64-81, Tables 236-246 and 351-357 |
| 13 | extend | Served by 26 and 27; Prices' live count stays a read of `document.errors` | Cart, Wizard |
| 14 | page | Specimen artifact | none |
| 15 | rule | Existing `data-vn-empty` projection plus one fold rule | Prices 496-507, Records 232-243, Dispatch empty toggle |
| 16 | rule | Exists in the pinned form binding; gap 98 closes on proof | Access 688 and 735, Prices 278-283 |
| 17 | page | Bootstrap marks indicators inside the carousel alone | none |
| 18 | rule | Check mark drawn from `aria-checked` | Menus 50, CommandPalette 158 |
| 19 | page | Idea 191 and the table guide assign export to the host | none |
| 20 | extend | `VeneerSplitter` stands dormant while its separator has no box | Files 120-145, 162-186 |
| 21 | page | Idea 141 stands | none |
| 22 | page | Bootstrap has no data route that shows a toast | none |
| 23 | page | One site, no refusal to place | none |
| 24 | page | Product policy of one composer | none |
| 25 | rule | Fixed floater top inset adds `--vn-sticky-size` | Floater 59-63, 85-86 |
| 26 | extend | `refuse.vn.form` with the refused field names | Cart 266-286 |
| 27 | extend | `VeneerWizard` holds `data-vn-tone="danger"` on a refusal | Wizard 64-83 |
| 28 | rule | `contrast-field` lifts feedback ink; One Half pack value | newsletter.html 380 |

## Specifications

**1. `writeStatus`** — `src/browser/helpers.ts`, beside `writeText` (3718) and `showPane` (5731); type in `src/browser/types.ts`; rule in `src/styles/modifiers/_status.scss`.

```ts
export type VeneerTone = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark'
export function writeStatus(line: HTMLElement, text: string, tone: VeneerTone = 'secondary', busy = false): void
```
```scss
[data-vn-tone] > .status-dot:has(+ :empty) { visibility: hidden; }
```
- Parts: the words are `line` where it matches `[role="status"], output`, else its first such descendant; the mark is the direct child that carries `status-dot` or `spinner-border`.
- Change: writes `data-vn-tone`, the mark classes (`status-dot` or `spinner-border spinner-border-sm`, Bootstrap's own spinner), and the words through `writeText`, each only where it differs. A repeated sentence is not spoken twice; a tone change under the same words is written.
- First render: authored markup stands; the helper never runs on load. Focus: never moved. Destroy: the helper holds no state.
- Refuses: a line with no words part (writes nothing). No `aria-busy` on the line, because a busy live region defers its announcement.
- Pages: every `writeState(` becomes `writeStatus(`; `writeState(x, '')` keeps `secondary` and the rule hides the dot; Menus 44 drops its mark and takes `secondary`; Access replaces its `data-sign-in-tone` strip with one toned line; `writeState` leaves `app/browser/helpers.ts:1235-1250`.
- Cases: tone × busy × text (same, changed, empty) × mark (present, absent) × words (self, descendant); one case that the same text with another tone repaints.

**27. Wizard tone** — `src/browser/VeneerWizard.ts`, no name added. At the refusal write (311-312) the engine holds `data-vn-tone="danger"` on the nearest toned ancestor-or-self of the status part, as `VeneerConfirm.ts:184` does; the next `step` write (347, 453, 461) and a form `reset` return the authored tone; `destroy` releases the hold beside line 202. No toned element: nothing is written. Cases: refusal, move after refusal, reset, destroy while refused, status without a toned ancestor.

**26 and 13. `refuse.vn.form`** — `VENEER_FORM_EVENTS.refuse`, `src/browser/VeneerForm.ts`.
```ts
interface VeneerFormRefuseDetail { readonly fields: readonly string[] }
```
- Emitted one time for each refused submit, after the binding has moved focus and the render is projected (`#settle`, 412-426), and one time when an accepted receipt is aborted with errors that carry no rule (`#onValidate`, 377-385). `fields` holds each refused name one time, in schema order. Not cancelable.
- Refuses: blur validation, reset, accept, and a destroyed adapter emit nothing.
- Cart writes `on: { refuse: ({ detail }) => … detail.fields.length … }`.
- Cases: native refusal, outside refusal, refusal while a summary is listed, two submits in a row, destroy inside the handler.

**12. Gap 102** — as `.orkestrel/veneer/gaps.md:32` words it. Package: `readonly message?: string` on a field, the one sentence for every failed rule of that field. Engine: `VeneerForm` reads the authored text of `[data-vn-feedback="NAME"]` as that message where the schema names none (schema wins, tenet E5). Cart, Passwords, and Tables bind `VeneerForm` and delete their `is-invalid`, `border-danger`, `aria-invalid`, and focus lines. Cases: message from schema, from markup, both, neither; destroy returns the authored text.

**16. Refused field after a receipt** — no part. `guides/form.md:1743-1748` states that `invalidate` and `abort` in one task make the binding focus the first refused field through the `reveal` hook; `package.json:203` pins form `0.0.33`. Prices passes `binding.reveal` and deletes 278-283; Access deletes the `focus()` of 688 and 735 and keeps `select()`. Case to prove before the deletion: outside refusal with focus on the submit control, on `body`, and on another field (stays).

**5. Search input** — package unit in `@orkestrel/table/browser` (tenets E1, E2, W10); proposed attribute `data-table-filter="COLUMN"` on a text `input` in scope, sibling of `data-table-limit`. On `input` outside a composition and on `compositionend`, the binding sets a `contains` filter on that column, drops it on empty text, and moves to page 1; a document change writes the input back. The table lane settles the name. `matchesText` stays (§ Standing exceptions).

**8. Rewind** — `src/browser/VeneerTable.ts`, no name added. At a `render` whose page, filter, or order differs from the last one, the engine sets `scrollTop = 0` on the nearest ancestor of the table that scrolls on the block axis, never the document scroller; the inline offset stays. First render, a row edit, and a selection rewind nothing. Focus is not moved. Cases: each of the three changes × (scroller, no scroller), row edit, destroy.

**20. Dormant splitter** — `src/browser/VeneerSplitter.ts`, no name added. While the separator has no box (for example `d-none d-lg-block`), the engine releases what it wrote on host and panes, refuses pointer, key, and member changes without an event, and keeps `size` and `collapsed`; when the separator takes a box it writes the kept state back and emits nothing. A gesture in flight ends through `#checkGeometry` (396-404). Constructed dormant: writes nothing. Files keeps one `createVeneerSplitter` call and deletes `#media`, `#release`, the split of `#compose`, and the attribute removal of 167.

**CSS rules** (each names a Veneer attribute or class, or falls under an admission of D-6, `guides/veneer.md:8729-8763`):
- **4.** `src/styles/components/_current.scss`: `.dropdown-item#{$current} { color: var(--bs-dropdown-link-active-color); background-color: var(--bs-dropdown-link-active-bg); }` (admission `state`). Pages write `aria-current` alone; Showcase writes `nav-body` on the pill navs in place of the `link-body-emphasis` toggle.
- **11.** `src/styles/components/_progress.scss`: `.progress-bar[data-vn-share], .progress-stacked > .progress[data-vn-share] { inline-size: calc(attr(data-vn-share type(<number>), 0) * 1%); }`, the rule of `_chart.scss:41`. Pages write `bar.dataset.vnShare` beside `aria-valuenow`. A value that is no number draws 0.
- **15.** `table:has(> :is(tbody, tfoot)[data-vn-empty]:not([hidden]))` takes `block-size: 100%` and hides its `thead` and its other `tbody`. Pages rename their own empty attribute to `data-vn-empty` (`engines-content.md:758` already refuses a script that shows it).
- **18.** In the menu partial beside `src/styles/composables/_listbox.scss:44-62`: `[role='menuitemcheckbox']`, `[role='menuitemradio']`, and `[role='option'][aria-checked]` draw a `check2` mask in `::before`, hidden unless `aria-checked='true'`. Pages delete their `svg` marks and `invisible` toggles.
- **25.** `src/styles/surfaces/_floater.scss:48`: `$fixed-top` adds `var(--vn-sticky-size, 0px)`.
- **28.** `src/styles/modifiers/_contrast.scss`, inside `lift(field)`: `.invalid-feedback { color: var(--bs-danger-text-emphasis); }` and `.valid-feedback` with the success ink; One Half takes a pack value for `--bs-form-invalid-color` that holds 4.5:1 on `--bs-tertiary-bg` (tenet P3). newsletter.html writes `contrast-field` on the form and drops `text-danger-emphasis`.
- **6, 10, 2.** No rule added. Pages delete the `.page-item` mirror; write `data-bs-dismiss="offcanvas" data-bs-target="#ID"` on each button in a responsive drawer (`src/browser/plugins.ts:522-528`); call `returnFocus(part, undefined, { fallback: [heir] })` where a part leaves, and write `aria-disabled="true"` where a button stays (`classes.md:333`).

## Standing exceptions

- 3: A page starts and ends its own work, so it writes `aria-busy` on its button and refuses the repeat press in its listener; ideas 143 and 194 stand.
- 5 (`matchesText`): Case folding is a locale choice, so the page supplies the `CellMatcher` (`guides/table.md:502-505`).
- 7: A page that measures its own region to decide its own hint, disclosure, or tooltip owns the observer; idea 288 stands.
- 9: A page scrolls its own region to its own part with one platform call.
- 10 (links): A link that the page's router follows closes its drawer from the router.
- 14: A specimen page that mounts several stacks to one corner clears the others on `admit`; an application mounts one stack to a corner.
- 17: A picker outside `carousel-indicators` is the page's control, marked from `slide.bs.carousel`.
- 19: Export format, encoding, and download belong to the host; idea 191 stands.
- 21: A column switch over a form list field is form policy; idea 141 stands.
- 22: Bootstrap has no data route that shows a toast, so the page calls `show()`.
- 23: A page reads the native `defaultValue` of the textarea that `VeneerEditor` writes.
- 24: Send on Enter is the policy of one composer.

## Build units

Types land first; then three engine units at one time; page units last, split by file so none overlaps.

| Order | Unit | Owned files | Skill |
| --- | --- | --- | --- |
| 0 | Types: `VeneerTone`, `VeneerFormRefuseDetail`, `VENEER_FORM_EVENTS.refuse` | `src/browser/types.ts`, constants | `orkestrel-matrix` |
| 1a | Status (1, 27) | `src/browser/helpers.ts`, `_status.scss`, `VeneerWizard.ts` | `orkestrel-matrix` |
| 1b | Styles (4, 6, 11, 15, 18, 25, 28) | the partials named in § Specifications, One Half pack, § Additions record | `orkestrel-matrix` |
| 1c | Form (26, 16 proof) | `VeneerForm.ts` | `orkestrel-tla` |
| 2a | Table rewind (8) | `VeneerTable.ts` | `orkestrel-matrix` |
| 2b | Splitter (20) | `VeneerSplitter.ts` | `orkestrel-tla` |
| 2c | Package units: table search input (5), form `message` (12) | the two packages, then re-pin | `orkestrel-tla` (5), `orkestrel-matrix` (12) |
| 3 | Gap 102 engine half (12), after 2c | `VeneerForm.ts` | `orkestrel-matrix` |
| 4a-c | Pages: `app/browser/*.ts` and `pages/`; sections A-M; sections N-Z | disjoint by file | `orkestrel-matrix` |
| 5 | Delete `writeState`, `holdButton`; update the skill references | `app/browser/helpers.ts`, `skills/enterprise-veneer/references/` | none |

## Audit readings that the code contradicts

- 6: `src/styles/components/_paint.scss:23-28` already paints `.page-link:disabled`.
- 16: `guides/form.md:1743-1748` gives the binding this focus; the comment at `app/browser/Prices.ts:278-279` contradicts it.
- 15 and 10: both parts exist (`engines-content.md:715-719`, `plugins.ts:522-528`); the pages use their own attribute (`pages/dispatch.html:495`) and their own `hide()`.
- 5: A fold option on `VeneerTable` misplaces the owner (`guides/table.md:502-505`).
- 7: `sections/Media.ts:224-230` measures scroll bounds for step buttons, not truncation; `sections/tooltips.html:339-344` teaches the page observer as the consumption.
- 1: `app/browser/helpers.ts:1237` returns before the tone is written, so "skip unchanged text" also drops a tone change.
- 9: `Showcase.ts:547-555` opens `#navigate`; the scroll code is `#center` at 486-493.
- 3: Access `#busy` runs while a receipt is unsettled, where the audit's own held row says the binding projects `aria-busy`.

## Tensions

- 8 changes a default (rewind with no option); tenet E1 can also place it in the table binding.
- 17 is the closest call: `extend` on `BootstrapCarousel` is the alternative, at the cost of a default change on Bootstrap markup.
- 18 and 15 key rules on roles and on a row-group empty part without an opt-in class; veneer is at `0.0.1`.
- 26: `refuse` also names a predicate option of Calendar and Drag.
- 23: reopen when a form refuses an editor field.

## Risks and measurements

- No run backs any ruling. Absent: the contrast figures of 28 (my arithmetic gives about 4.29:1 for the default light pair), the focus behavior of 16, a dismiss and a tab toggle on one button (10), `transition` on `inline-size` (11), and the dormant design against the whole of `VeneerSplitter.ts` (I read 355-404 only).
- Menus 44 changes ink from body to secondary under 1.
