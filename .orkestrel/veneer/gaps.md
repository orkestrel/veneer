# Library gaps

A library gap is a need that stock Bootstrap and Veneer classes cannot express. Guides, skills, `src`, `app`, and `tests` cite a gap by number, so each number stays for life.

## Schema

- Keep a gap's number for life (D4). A gap you record takes the next unused number.
- Split a gap by keeping its number and adding a letter to each part: gap 37a and gap 37b. Each part closes under its own id.
- Cite a gap as "gap 12" and a part as "gap 37b". Apply the `gap` rule on every record, close, or renumber.
- Give every open entry a Need, a Wanted by, a Nearest stock, an Addition, and an Owner.
  - Need: the capability the consumer lacks.
  - Wanted by: the proof, test title, or consumer that wants it.
  - Nearest stock: what Bootstrap and Veneer offer and where it falls short.
  - Addition: the directive that closes the gap, with its layer in parentheses.
  - Owner: the section id from S2's accepted tree and the chunk that reviews it. The sequence in `.orkestrel/veneer/plan.md` owns sitting order.
- Give every closed entry its status, DONE or OBSOLETE, and where its contract lives or why it lapsed. Name the closing commit when a commit closed it.
- Read an Owner that contains "Deferred until" as a gap that stays open until its trigger fires. `.orkestrel/veneer/plan.md` § Deferred triggers keeps the trigger.
- Cite a gap carried by an adopted uiCookies candidate by the candidate and the heading of `.orkestrel/veneer/designs/engines.md` that opens with its id, as gap 36 cites candidate C3. The gap holds the need, the consumer, the owner, and the order; the design holds the contract. At each owning sitting, read the candidate, demonstrate its reference consumer, and confirm every external premise marked unverified before relying on it.

`.orkestrel/veneer/designs/engines.md` § Ruling maps each adopted candidate to the gap that carries it.

## Open

Entries run in ascending gap number. An Owner that depends on another gap names it with "after" or "coordinate".

- **Gap 2: Dynamic viewport height.** Need: a sticky rail or drawer exactly one visible viewport tall where a mobile toolbar changes the visible height. Wanted by: `fits the reference rail inside its padded viewport at $width × $height` and the 390 px drawer's last link on a device. Nearest stock: `vh-100`, the large viewport. Addition: Add the `dvh-100` and `max-dvh-100` classes (`utilities`); no desktop proof tells the dynamic unit from `vh`. Owner: `sizing` at S10; the gap closes only on a device reading attached to that sitting.
- **Gap 15: Display tracking.** Need: tighter tracking on display headings, for look alone. Wanted by: no proof; the Overview headline keeps Bootstrap's tracking. Nearest stock: none. Addition: Add the `ls-tight` class (`utilities`). Owner: `typography` at S11. Deferred until a consumer needs tighter display tracking.
- **Gap 38: Validation focus on a presented select.** Need: native constraint validation focuses the visible field and anchors its bubble there. Wanted by: the Combobox's refused native submit. Nearest stock: the Combobox moves focus from the hidden select to its input; where the platform bubble shows is unestablished. Addition: none chosen; record the bubble's anchor with a headed or device reading, then choose one. Owner: S17, with the `combobox` reading; the `combobox` sitting at S13 leaves this gap open until that reading.
- **Gap 48: A capture while an element is fullscreen.** Need: a frame of the page while the Fullscreen toggle's preview fills the screen. Wanted by: the held fullscreen capture state of the `fullscreen` section. Nearest stock: none; the fullscreen layout resizes the runner's tester pane to the window, and `stagePane` refuses a pane that does not render the frame's size. Addition: Add a fullscreen-aware frame to `@orkestrel/test/browser`, or a portfolio variant that accepts the runner's fullscreen layout (`@orkestrel/test`). Owner: `fullscreen` at S13; release in `@orkestrel/test`, re-pin, then adopt (W10, E2). Deferred until `@orkestrel/test` publishes the fullscreen-aware frame; the `fullscreen` sitting rules without it, by the `planner`'s ruling of 2026-11-22 in the user's stead.
- **Gap 83: Scoped journey result apart from the stamp.** Need: a pre-refresh scoped run that reports the cases' result apart from the registry refusal. Wanted by: the journey speed ruling of 2026-11-11 (`.orkestrel/veneer/plan.md` § State); gap 1's unit added a section, so `capture journey <owner>` exited red at the stamp although its cases passed. Nearest stock: `capture journey <owner>` refuses when the collected declarations differ from the registry's, and `npm run test:journey -- --tags-filter` needs no registry but sits outside capture's run record. Addition: Report the cases' result apart from the stamp's refusal, so a declaration-changing unit reads green or red on its cases before the refresh (capture). Owner: capture, with ideas 307 and 308.
- **Gap 90: Render-blocking entry script in the built showcase.** Need: the single-file showcase holds its first frame until the entry script has set the color mode, as the served page does. Wanted by: `showcase/browser.html`, whose build drops `blocking="render"` from the entry script of `app/browser/index.html`, so a person who chose dark can see one light frame. Nearest stock: none in Veneer; scaffold compiles `vite.config.ts` and its `appShowcase` build, and a vendored file takes no edit here. Addition: scaffold's showcase build keeps the `blocking` attribute on the inlined entry script (scaffold). Owner: the shell at S26. Deferred until a scaffold release keeps the attribute.

- **Gap 97: Reversal of a moving collapse.** Need: a press during the motion of a `.collapse` turns it around from the height it holds. Wanted by: `app/browser/sections/Conversation.ts`, which disposes the engine and builds another one to turn it around. Nearest stock: `BootstrapCollapse`, which follows Bootstrap and ignores a call while it moves. Addition: none chosen; model the turn in `tests/fixtures/tla/collapse.tla.ts` first, then choose between an option of `BootstrapCollapse` and a drop of the need. Owner: `collapse` at S13.
- **Gap 98: Focus after an outside refusal of a form.** Need: a refusal that arrives after the submission moves the focus to the first refused field. Wanted by: `app/browser/Accounts.ts` and `app/browser/Documents.ts`, which move it by hand after `invalidate`. Nearest stock: `VeneerForm`, which moves the focus for a refusal of its own submission alone. Addition: Move the focus from `VeneerForm` when an accepted receipt takes issues while its submit control or a field holds the focus (`engine`). Owner: `form-state` at S13, after the unit that reads a form from its markup.
- **Gap 99: Return of focus to an opener that a render replaces.** Need: an overlay returns the focus to the control that stands for its opener, although a render replaced that control. Wanted by: `app/browser/Mail.ts`, whose compose window opens from a row that the list draws again. Nearest stock: the `returnFocus` option of `BootstrapModal` and `BootstrapOffcanvas`, whose `fallback` takes elements and selectors fixed at the construction, while the message that opened the window changes with each opening. Addition: Admit a function in `fallback` that is called at the return (`engine`). Owner: `modals` at S13.
- **Gap 100: Return of focus from a closed alert.** Need: closing an alert that holds the focus moves it to a named control without a scroll. Wanted by: `app/browser/sections/Alerts.ts`. Nearest stock: `returnFocus` of the browser entry, which a page calls by hand. Addition: Give `BootstrapAlert` the `returnFocus` option of `BootstrapModal`, and carry `preventScroll` to it (`engine`). Owner: `alerts` at S13.
- **Gap 101: Direct state of a toggle button.** Need: code sets the pressed state of a toggle to one value. Wanted by: `app/browser/Mail.ts`, whose flag follows a command of the menu. Nearest stock: `BootstrapButton.toggle`, which turns the state whatever it is. Addition: none chosen; Bootstrap declares `toggle` alone, so choose a name in a naming round. Owner: `buttons` at S13.

## Responsibilities

Gaps 36, 44, 52, and 72 touch the Autocomplete family at S13 and cite this split.

- Listbox owns matching, traversal, and visibility.
- Autocomplete owns editable suggestion selection.
- Remote mode owns cancellable querying.
- Combobox owns native single selection.
- Tagger owns tokens.
- Palette owns command execution.
- The shared mechanism changes under candidate C3 (gap 36), and candidate C5 (gap 72) adds explicit multi-value selection only if it earns its place beside Tagger.

## Closed

Each § citation in the table that follows names a heading of `guides/veneer.md` unless its row names another file. A row that names a commit gives the commit that closed the gap.

| Gap | Status   | Contract or reason |
| --- | -------- | ------------------ |
| 1   | DONE     | § Sticky offset: `VeneerSticky`, `--vn-sticky-size`, the root `scroll-padding-top`, and the `sticky-below`, `sticky-BREAKPOINT-below`, `sticky-offset`, and `sticky-target` classes; accepted at the `sticky-offset` sitting of 2026-11-11; be178dc |
| 3   | DONE     | § Viewport heights: the `svh-KEY` heights |
| 4   | OBSOLETE | Superseded by the Files window's `svh-lg-75` and natural narrow flow; § Working examples |
| 5   | DONE     | § Form presentation: Sign in and Settings pass `reserve: true`, each summary sits before the first field and waits for a refused submission, and the actions follow the last field; the cases `keeps Save stationary through invalid email blur at %s` in `tests/app/browser/Settings.test.ts` and `keeps Sign in and Create stationary through an invalid email blur at %s` in `tests/app/browser/Access.test.ts`, at 1280, 390, and 320 px; the Accounts editor and the Launch contact dialog are on stopped pages and reserve nothing (ideas 484 and 485); closed on 2026-12-24 |
| 6   | DONE     | § Line reservation: `min-lh-2` on the Files status, whose `invisible` sizer and the `tab-content level` cell that held it are gone; the case `keeps the content after the Files status in place through every sentence it reads, with no sizer, at %i px` in `tests/app/browser/Files.test.ts`, at 390 and 1280 px; Records is a stopped page and keeps its sizer (idea 482); closed on 2026-12-24 |
| 7   | DONE     | § Contrast classes: `contrast-outline` |
| 8   | DONE     | § Current state and sequences; `components/_current.scss` |
| 9 | DONE | § Sortable list: `data-vn-hint` and `--vn-drag-empty`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 10 | DONE | § Resize: `resize-none` and `resize-y`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 11 | DONE | § Contrast classes: `contrast-progress`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 12  | DONE     | § Reading measure: the `mw-measure` class at 66ch on each lead and scope note of the shell and of the example and page heads; the `col-lg-8` columns that bounded them are gone; the case `bounds every shell lead and help paragraph by the reading measure and by no column` in `tests/app/browser/Showcase.test.ts` |
| 13  | DONE     | § Component paint: the Addition is the recorded rule, author `shadow-lg` on a `modal-content` or a fixed `offcanvas` panel and never on a responsive `offcanvas-BREAKPOINT` panel, in place of an opt-in Veneer class (idea 384); the case `authors shadow-lg on no responsive offcanvas panel in the app, where a dialog and a fixed panel carry it, beside a planted responsive panel`; landed in e627feb; accepted at the `modal` and `offcanvas` sittings of 2026-11-22 |
| 14  | DONE     | § Viewport heights: `min-w-0` and `min-h-0` |
| 16  | OBSOLETE | Withdrawn by P5, which forbids a solid, dark, or contrast-stepped ring; § Theme packs and § Contrast classes |
| 17 | DONE | § Carousel emphasis: `carousel-body-emphasis`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 18  | DONE     | § Contrast classes: `contrast-disabled`, which the shell opts into; reviewed at the `form-controls` sitting of 2026-11-16 |
| 19  | DONE     | `@orkestrel/form` named rule messages; § Harborline pages |
| 20  | DONE     | The Form binding's password field; § Harborline pages (Sign in) |
| 21  | DONE     | Opt-in `returnFocus`; § Overlay focus and readable hints |
| 22  | DONE     | The `edges` option of `createBootstrapScrollspy`; § Harborline pages (Article); f8a77dd |
| 23  | OBSOLETE | Its consumer retired; Copy shows its result on its button alone (H9) |
| 24  | DONE     | Toaster's `overlay` hold and `BootstrapToastOptions.dismiss.overlay`; § Toast stack and § Engine departures |
| 25  | DONE     | § Dashed borders: `drop-zone` on the Files window's Add files block, which holds the help and the input and is the one dashed region at rest, while the whole window stays the Intake host and takes the drag-over paint; the case `draws one dashed drop boundary at rest, around the Add files help and input, and marks the whole window until a drag leaves` in `tests/app/browser/Files.test.ts`; closed on 2026-12-24 |
| 26  | DONE     | The Files window's `card-header` band; § Working examples; efed52a |
| 27 | DONE | § Responsive border sides: `border-BREAKPOINT-SIDE`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 28  | DONE     | § Component paint: the recorded rule, keep a `btn-link` on a body-colored surface and author `link-body-emphasis` on it on a tinted bar, with no adaptive link tier (idea 385); the case `reads a btn-link with link-body-emphasis at 4.5:1 at rest and under the pointer on tertiary and secondary surfaces, and a bare btn-link on tertiary under it in Bootstrap light alone, in $name`; landed in e627feb; accepted at the `buttons` sitting of 2026-11-22 |
| 29  | OBSOLETE | Superseded by the Files window's `svh-lg-75` |
| 30 | DONE | § Hidden under a display utility: the `[hidden]` rule of `utilities/_display.scss`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 31  | DONE     | The recorded rule: author `text-body-secondary` on `blockquote-footer`; § Component paint and the paint case `reads a text-body-secondary blockquote footer at 4.5:1 in every look and a bare one under it only in Bootstrap dark` |
| 32 | DONE | § Component paint: `--vn-navbar-opacity`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 33  | DONE     | `@orkestrel/form/browser` keeps unconsumed typed text through its drain |
| 34a | DONE     | `readAccessibilityNode` in `@orkestrel/test/browser`, adopted; the touch tap is gap 34b |
| 34b | DONE     | `tapTouch` in `@orkestrel/test/browser` 0.0.28, adopted at 09f93ab; Veneer's `releaseTouchDrag` adds the native-drag release |
| 35  | DONE     | `PluginInput.create(element, context, registry)` receives the originating registry; Palette, Table, and Toaster compose Modal, Collapse, and Toast through the scope, which owns and tears down what it creates; § Compose browser plugins |
| 36  | DONE     | § Listbox: the hidden-state rule, under which an option or group whose `hidden` the engine did not write stays out of the candidates under every query, with Palette hiding its Recent group in place (§ Command palette); accepted at the `suggestion-lists` and `command-palette` sittings of 2026-11-23; 91cb988f |
| 37a | DONE     | `@orkestrel/form/browser` control-write signal and presenting target; adoption is gap 37b |
| 37b | DONE     | § Form presentation and § Combobox: `VeneerForm` presents each live Combobox's input to the binding through `presentations`, and refreshes it on the binding's `write` and on the document's `clear`, in either construction order; the Combobox's bridge (the `render.vn.form` reread and the dispatched `focusout`) is deleted; shape ruled by the `planner` and reviewed ACCEPT; 66409adf |
| 39a | DONE     | Captures from acceptance journeys; § Capture portfolio |
| 39b | OBSOLETE | The installed root `appJourney` took no override; gap 39c, now closed, carried the need |
| 39c | DONE     | Scaffold's root `appJourney` takes an `override` merged through `mergeOverride` (scaffold 0.0.109); the journey wrapper adopted it; 8d3ce12 |
| 40  | DONE     | The Form binding's `defer`; § Working examples (Settings) and § Harborline pages |
| 41a | DONE     | `contrast-check` and `form-control-flush`; § Contrast classes and § Flush controls |
| 41b | DONE     | § Contrast classes: `contrast-field`, which the shell opts into; reviewed at the `form-controls` sitting of 2026-11-16 |
| 42  | DONE     | The natural-side popup in `surfaces/_listbox.scss`; § Listbox; f8a77dd |
| 43  | OBSOLETE | Superseded by Dispatch's scrolling tab content in its `svh-lg-75` window |
| 44  | DONE     | § Combobox: the engine writes Bootstrap's `ps-4` on each option inside an `optgroup`, under its `small fw-semibold text-uppercase text-body-secondary px-3 pt-2 pb-1` label; the "Grouped options" figure; the `combobox-grouped` frames met their criterion at both widths on 2026-11-23 (`refresh-3`); 40d49523 |
| 45 | DONE | `BootstrapOffcanvasInterface.modal`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 46 | DONE | § Titled offcanvas: `offcanvas-titled`; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 47  | DONE     | `sendFileDrag` in `@orkestrel/test/browser` 0.0.28, adopted at 09f93ab by the Files and File drop journeys |
| 49  | DONE     | § List group rows: the opt-in `list-group-rows` class; horizontal and numbered groups are not covered (idea 391); the case `moves the active class and aria-current to the pressed row and holds every row in place` in `tests/app/browser/sections/ListGroup.test.ts`, at 390 px in the default pack and One Half, light and dark; closed on 2026-12-24 on its reference specimen, because the Documents page is stopped |
| 50 | DONE | § Sortable list: the opt-in `availability` option; closed on 2026-12-26 on its reference specimen, because the page that was to adopt it is stopped |
| 51  | OBSOLETE | The ruling of 2026-11-10 keeps one link per hash and one region per navigation (`.orkestrel/veneer/plan.md` § State, Scrollspy repeated links); the opt-in projection is idea 274 |
| 52  | DONE     | § Listbox: `--vn-listbox-height`, 16rem by default, with the `listbox-sm` (10rem) and `listbox-lg` (24rem) classes on a suggestion host (91cb988f); accepted at the `suggestion-lists` sitting of 2026-11-23, with the live `listbox-lg` host `s13-reference` added; 40d49523 |
| 53  | DONE     | § Pane interaction: the Splitter plugin reads `data-vn-size`, `data-vn-min`, `data-vn-max`, `data-vn-step`, `data-vn-vertical`, and `data-vn-collapsible` on its host under E5, and the option and its written-state attribute are `data-vn-vertical`; accepted at the `splitter` sitting of 2026-11-11; be178dc |
| 54  | DONE     | § File intake: the Files window and both File drop hosts state `data-vn-size` and `data-vn-count`, the Files factory call and the Reference scope's Intake plugin pass no `limit`; the cases `states its size and count limits in the markup of the window, which alone refuse a sixth file and a byte over 5 MiB` in `tests/app/browser/Files.test.ts` and `refuses a File drop file over the size its own host states, and holds a host that states none to no limit` in `tests/app/browser/Reference.test.ts`; closed on 2026-12-24 |
| 55  | DONE     | `contrast-none` and the `@scope (.contrast-KEY) to (.contrast-none)` limit in `modifiers/_contrast.scss`; § Contrast classes |
| 56  | DONE     | The default pack's complete light and dark maps in `themes/_default.scss`, at Bootstrap 5.3.8's compiled values and the paint tokens' root defaults; § Theme packs |
| 57  | DONE     | The `forced-fill` rule on `.placeholder` and `.spinner-grow` in `components/_forced.scss`, under D-6's `forced` admission; § Pending paint and motion preference |
| 58  | DONE     | The `pointer` axis of `stageMedia` in `@orkestrel/test/browser` 0.0.28, adopted at 09f93ab by the Environments journey |
| 59  | DONE     | `utilities/_overflow.scss`; § Viewport heights; 5527947 |
| 60  | DONE     | The `forced-ring` outline on 12 Bootstrap focus selectors in `components/_forced.scss`, under D-6's `forced` admission; § Pending paint and motion preference |
| 61 | DONE | `@orkestrel/form` 0.0.19: `extractChanges` holds an empty list and an absent baseline equal; closed on 2026-12-26 on the release, because the page that was to adopt it is stopped |
| 62  | DONE     | `guides/form.md`: the binding's `defer` option holds the touch of a press whose click a gate prevented, from `@orkestrel/form` 0.0.19; Settings passes it for the gated Discard; the case `holds the deferred blur while the gated Discard press arms, discards it on the confirming reset, and keeps keyboard blur immediate` in `tests/app/browser/Settings.test.ts`; closed on 2026-12-24 |
| 63  | DONE     | § Flush controls: the `data-vn-changed` mark `VeneerForm` projects (`412e83b`) is the one sign that a Prices cell differs; the row's Unsaved badge and the width it held are gone, and the footer's status counts the changes under `min-lh-1`; the case `marks each edited cell and nothing else in its row, counts unsaved changes across pages, and clears both on Save` in `tests/app/browser/Prices.test.ts`; closed on 2026-12-24 |
| 64  | DONE     | § Viewport heights: the `min-w-max` class on Prices' Category select; the `invisible` sizer under the Category label is gone; the case `shows every sample value whole in its control at %i px, each category by its own select width` in `tests/app/browser/Prices.test.ts`, at 1280, 390, and 320 px; closed on 2026-12-24 |
| 65  | DONE     | § Working examples: Prices' Price cell is a number field, and the form keeps the decimal a person types; the text field's two-decimal pattern is gone, the binding's `write` hook shows two decimals for each price the form writes, and a `custom` rule refuses a fraction of a cent; the case `keeps the decimal a person typed in a number field, shows the cents of each price the form writes, and refuses a fraction of a cent` in `tests/app/browser/Prices.test.ts`; closed on 2026-12-24 |
| 66  | DONE     | `guides/form.md` § Reveal a refused field: Prices passes the binding's `reveal(name)`, so the binding focuses a refused cell from another page or a search with its refusal already named, and Prices keeps a focus step only for a duplicate name, which it refuses after the binding hands it the receipt; the cases `refuses Save with an invalid cell on another page, shows that page, and focuses the cell with its refusal already named` and `clears a search that hides the refused cell and says so` in `tests/app/browser/Prices.test.ts`; closed on 2026-12-24 |
| 67  | DONE     | `guides/table.md` § Pagination: Prices' `#reveal` method reads `pagination.locate(key)` and filters and sorts no rows itself; the case `shows the page the table locates for a refused cell under a sort, and holds no copy of the filter and sort rules` in `tests/app/browser/Prices.test.ts`; closed on 2026-12-24 |
| 68a | DONE     | `createPortfolio` disabled-run checks in `@orkestrel/test`; adoption is gap 68b |
| 68b | DONE     | The journey's disabled-output proof runs its own disabled `createPortfolio`, and no local guard remains; 7cc6255 |
| 69  | DONE     | § Current state and sequences: `aria-current="step"` takes the solid current paint, with the cases `paints the current step equal to an .active control in color, fill, border, margin, weight, and row size, vertical at 390 and horizontal at 1280, in $name` and `paints the Timeline's current row equal to an .active control, marker included, in $name`; landed in d94eef2; accepted at the `steps-timeline` sitting of 2026-11-22 |
| 70  | DONE     | § Avatars: the `avatar` class (`components`); Sign in's testimonial initials wear it in place of `rounded-circle` and `p-3`; the case `draws the testimonial initials in an avatar whose font-size class makes a 50 px circle at %i px` in `tests/app/browser/Access.test.ts`; Mail and Launch are stopped pages and Article has no unit, so each keeps its padded spans (ideas 486, 488, and 487); closed on 2026-12-24 |
| 71  | DONE     | § Navigation tree: Tree reorder through Drag's private seam, with `can`, `move`, keys, commands, and the pointer path, and the grid refusal (U6 581e80e0, U7 49016f95); the Reorder journey and the `tree-reordered` frames met their criterion on 2026-11-23 (`refresh-3`), with one Move status sentence under the outline; 066a1e90 |
| 72  | D4       | Closed at the `combobox` sitting of 2026-11-23: the Tags input under `strict` (gap 86) serves the finite-choice filter at 390 and by keyboard, so no `multiple` Combobox and no active and chosen split is built (`.orkestrel/veneer/plan.md` § Stops; idea 441 declined); ac7eda1c |
| 73  | DONE     | § Navigation tree: Tree `filter(query)` with its `match` and `describe` hooks and the `filter.vn.tree` notification, which the shell's Contents search calls (`app/browser/Showcase.ts`); closed at the `tree` sitting of 2026-11-23, because the consumer already adopted it, its proofs pass, and its workaround is retired; 581e80e0 |
| 74  | D4       | Closed by the S12 probe of 2026-11-16: plain nested native checkboxes serve the policy and no consumer selects from a hierarchy (idea 141; `.orkestrel/veneer/designs/s12.md`) |
| 75  | DONE     | `VeneerAttach` keeps the displayed list equal to the native input's files across picker visits; § Retained file selection; the File drop Attachments form; 8c21fb8 |
| 76a | DONE     | § Context menu: `VeneerMenu`'s `context` option opens the borrowed root Dropdown on an authored anchor from secondary click, the Menu key, and Shift+F10, with focus returning to the target; accepted at the `dropdowns` sitting of 2026-11-22; the journey case `RF1 dropdowns opens its context menu on the manifest card` and the `dropdowns-context` state merged in 230e954d |
| 76b | D4       | Closed by the S12 probe of 2026-11-16: the one-owner wrapper passed, but no menu in the app nests actions (idea 381; `.orkestrel/veneer/designs/s12.md`) |
| 77  | DONE     | § Rows that fold behind More: `VeneerOverflow` keeps a row of tabs, pills, or links on one line and moves what does not fit into a menu; the probe of 2026-11-16 found no consumer, and the parts reconciliation of 2026-12-25 owed the part; `designs/bootstrap.md` § Overflow; closed on 2026-12-26 |
| 78  | D4       | Closed by its probe of 2026-11-11: no consumer passes Resizer options or caps a resizable column, and the longest full traverse at the default step is 24 presses with End reaching the range top in one; candidate C11 is idea 297 |
| 79  | DONE     | § Sortable list: Drag's grid layout, whose wrapped-grid geometry lands every drop where linear mode landed two of ten (U4, 1285fbcf); accepted at the `sortable-list` sitting of 2026-11-23, with the Tile grid journey `batch-c-fixes` added; 066a1e90 |
| 80  | DONE     | § Current state and sequences: the `.list-group-item + .list-group-item` current-item rules in `components/_current.scss` (d94eef2); disabling them turned all 8 `tests/src/styles/components/current.test.ts` cases red (the steps case read `margin-top` and `border-top-width` `0px` against `-1px`) and restoring them turned all 8 green, in `wave2-fixes` (merged 230e954d); accepted at the `list-group` sitting of 2026-11-22 |
| 81  | DONE     | § Pending paint and motion preference: `.vr` in the `forced-fill` rule of `components/_forced.scss`, with `opacity: 1` beside its fill, under D-6's `forced` admission; accepted at the `vertical-rule` sitting of 2026-11-11; be178dc |
| 82  | DONE     | § Component paint: `--vn-form-floating-label-opacity`, Bootstrap's 0.65 by default and 0.75 in One Half light under the alpha-aware `require-contrast` guard; reviewed at the `floating-labels` sitting of 2026-11-16 |
| 84  | D4       | Closed at Sign in's adoption of 2026-12-24: its avatar measures 50 px under `fs-5`, so no size modifier class is built and `--vn-avatar-size` stays the package hook; reopen when an adopting application measures an avatar size that no font-size class gives |
| 85  | OBSOLETE | The size classes were never built. Board, the page that was to adopt them, is stopped (`.orkestrel/veneer/designs/completion.md` § The open gaps), and no reference specimen or kept page needs an empty drop area at another height; an application sets the `--vn-drag-empty` hook itself (§ Sortable list). The need reopens under this number when a kept consumer names a height; closed at stage 0 on 2026-12-24 |
| 86  | DONE     | § Tags input: the opt-in `strict` option and `data-vn-strict`, which refuse unlisted text, and the label-to-value commit in every mode; the "Listed values only" specimen; accepted at the `combobox` sitting of 2026-11-23; ac7eda1c |
| 87  | DONE     | § Tags input: Tagger hides each held option from its candidates through the hidden-state rule (gap 36) and returns it on removal and on `destroy`; accepted at the `combobox` sitting of 2026-11-23; ac7eda1c |
| 88 | DONE | § Combobox: `@orkestrel/form` 0.0.31 reads `presentations` at each use and restores an element whose pair ends, so a combobox destroyed before its form leaves no mark on its input; the case `leaves a bound field to its select and restores the input when the combobox is destroyed before the adapter` |
| 89  | DONE     | § Neutral button: the `btn-body` class (`components`), whose edge is a form control's and lifts to 3:1 under `contrast-field`; proven in the default pack and One Half, light and dark, on 2026-12-24 |
| 91  | DONE     | § Column floors: the `min-w-N` classes and the `min-w-BREAKPOINT-0` classes (`utilities`), which floor a table column and lift the floor from a breakpoint; worn by the header cells of the Commands, Events, Options, State classes, and Stylesheets tables; proven in `tests/src/styles/utilities/sizing.test.ts`, 2026-12-27 |
| 92  | DONE     | § Browser entry: every markup write of `src/browser/helpers.ts` passes through one named policy (`TRUSTED_MARKUP_POLICY`), a page that refuses the policy gets a coded error that names it, and a window without `trustedTypes` gets the string; proven in `tests/src/browser/bootstrap/BootstrapPolicy.test.ts` on a direct write and on a tooltip that opens; unit `layers`, 2026-12-26 |
| 93  | DONE     | § Browser entry: `VeneerInterface.start(element)` boots the plugins of a live scope on the hosts that a page adds after the scope booted, and `VeneerInterface.stop(element)` destroys the components that the scope owns on an element and inside it; proven in `tests/src/browser/Veneer.test.ts`, 2026-12-27 |
| 94  | DONE     | § Hit area: the `hit-area` class (`utilities`), a centered `::after` that takes a press on at least 24 px each way and moves nothing; worn by the Article footnotes and the 22 px buttons of Dispatch; proven in `tests/src/styles/utilities/sizing.test.ts`, 2026-12-26 |
| 95  | DONE     | § Prose: `@orkestrel/markdown` 0.0.44 writes a task item, a struck text, and a bare address as elements, and `components/_prose.scss` draws the box of a task item in the place of its marker; the task list of the Rendered document figure |
| 96 | DONE | § Rich text: `@orkestrel/html` 0.0.32 writes one newline for each `br` of a `pre`, and `@orkestrel/markdown` 0.0.45 carries it. The case `keeps the empty line that a person types inside a code block` holds it. |

## Closing a gap

- Prove the closure failing first, and prove every consistency rule the gap's layers touch.
- Prove paint across both packs, both modes, the reached states, and the relevant media.
- Keep contrast repairs opt-in (P3), and draw forced-color focus in system colors (P5).
- Prove a surface treatment on real consumers, with positive and boundary cases and the Bootstrap recreation byte-equal.
- On an engine change, update the public maps, types, plugin precedence, references, journeys, and the departure rows (the `departure` rule).
- When the consumer is the reference or test infrastructure, close the gap at its owning sitting or chunk and move it to the closed table under its number (D4).
- When the consumer is a parked example or page, record "mechanism proven" at the sitting. Close the gap at S15 after the consumer adopts the mechanism, its proof passes, and its workaround retires. When the user stops the consumer, close the gap on its reference specimen.
- Close gap 2 only on a device reading.
- Keep gap 15 deferred until its trigger fires.
- Release package work in its owning repository and re-pin before adopting it (W10, E2).
