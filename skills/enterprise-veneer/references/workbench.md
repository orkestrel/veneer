# The Veneer showcase as the worked example

Read the Veneer repository's browser showcase as this skill applied end to end: its source
under `app/browser/`, its contract in the Showcase section of `guides/veneer.md`, and its
proofs under `tests/app/browser/`. Take the composition and the proof shape from it. Take
every name your page uses from your own installed guides, and re-measure every reading on
your own surface; each figure in this file is a Chromium reading the showcase's proofs or
its preview probes took on 2026-10-13 or 2026-10-14 and bounds that page alone. The helpers
named from the showcase's `tests/setupBrowser.ts`, such as `placeShowcaseCapture`,
`readBarEdges`, and `recordBlockSizes`, live in its own setup module; no package exports
them, so build the ones your surface needs in your own.

## The vocabulary

```ts
import { buildContrast, readContrast } from '@orkestrel/test/browser'
import { inject } from 'vitest'
```

## Mount the shell

- Append the Bootstrap, styles, and themes sheets to the head in that order, as
  `style#veneer-bootstrap`, `style#veneer-styles`, and `style#veneer-themes`, and load no
  application sheet.
- Mark the root `[data-workbench]` and record the current area on its `data-workbench-area`
  attribute. Hook every other shell part to an attribute: the banner
  `[data-workbench-banner]`, the body container `[data-workbench-body]`, each destination
  `[data-workbench-screen]`, each example or page stage `[data-workbench-stage]`, and each
  page frame `[data-workbench-frame]`.
- Keep every destination mounted and withhold each inactive one with `hidden`, so session
  state survives navigation without recreating a model.
- Build the banner as `header.fixed-top.bg-body.border-bottom` around one `container-xxl`
  bar on `d-flex flex-wrap flex-md-nowrap align-items-center column-gap-3 row-gap-2 py-1 py-md-0`.
  Put the skip link first in that bar, so it shows when focused instead of hiding under the
  banner. Follow it with the brand link, the Bootstrap version pill from `lg`, the Primary
  `nav-underline` navigation from `md`, the Color mode and Theme groups, the Go to button from
  `md`, the Contents button under `lg`, and a visually hidden status.
- Show the brand's mark alone under `sm`: put its name in a `d-none d-sm-inline` span and keep
  it in the link's `aria-label`. Show the Contents button as the `list` glyph with its name in
  a `visually-hidden` span at every width it renders. The one-row banner then holds from the
  narrowest declared width.
- Mark the exact destination link `aria-current="location"` and the Primary link of the area
  holding it `aria-current="true"` with `active`. Show each area's switcher only inside its
  area.
- Wrap the body in `div.container-xxl.px-3.px-lg-4.py-4.mt-5` around a
  `row gx-4 gx-xl-5 gy-lg-5` row. Put the Contents in a `col-lg-3 mt-lg-0` column whose
  panel is `offcanvas-lg offcanvas-start sticky-lg-top vh-100 d-flex flex-column pt-lg-5`,
  with an `offcanvas-body d-block flex-grow-1 overflow-y-auto p-3 ps-lg-0` body as the
  scroller. Under `lg` that panel is a real Offcanvas drawer; from `lg` it is the rail on
  reference destinations, and its column carries `d-lg-none` everywhere else.
- Record each need the registry leaves unmet as a numbered library gap in the roadmap's
  Library gaps section, as the showcase records its gaps there.

## Clear the fixed banner

The proofs `keeps the compact sticky header within its bounds at narrow and wide viewports`
and `lands example, page, and reference carriers at their rest clearance after a viewport resize`
took the following readings:

- The banner reads 43 px from `md`: the `nav-underline` links at 2.5rem with their 2 px
  underline, plus the 1 px border, inside the rail's 3rem band. Under `md` the hidden
  navigation leaves a one-row 40 px brand row from 320 through 767 px.
- A second row is taller than the rest offset, so an arrival then subtracts the banner's
  height. At 320 px the bar's budget is 296 px against a 98.5 px brand with its name, a 207 px
  control group, and a 16 px gap, so a bar that shows the brand's name wraps to 78 px from 320
  through 389 px, and the word beside the Contents glyph wraps the `md` row to 101 px at 768 px
  beside the navigation and Go to. The mark-only brand and the glyph-only Contents button keep
  the one row.
- The body container's `mt-5` clears the banner and its `py-4` adds the content's own top
  padding, a rest offset of 72 px.
- From `lg` the row's `gy-lg-5` pulls the row up by 3rem while the main column keeps its
  gutter offset and the rail column drops it through `mt-lg-0`. The rail's `pt-lg-5` band
  then sits under the banner at rest, and the rail's first link aligns with the main
  content.
- Give a sticky column inside a page the same band. The Article aside is
  `aside.col-lg-4.mt-lg-0 > div.sticky-lg-top.pt-lg-5` in `div.row.g-4.gy-lg-5`.
- On a fresh load, scroll the destination into place with no focus and no `tabindex`, then
  run the arrival a second time two animation frames after the window's `load` event. The
  entry script runs before the document finishes loading, and the browser's own fragment
  scroll then runs over the first arrival and leaves the section flush under the banner. The
  shell proof lands a fresh `#board` and `#dispatch` behind an emulated fragment scroll and a
  dispatched `load` with the carrier at 72 px at 390 × 844, and a preview probe read scrollY 0
  for `#board`, `#dispatch`, and `#tables` at 1280, 390, 375, 360, and 320 px.
- On every later arrival, give the destination heading `tabindex="-1"`, focus it with
  `preventScroll`, then scroll the window to the carrier's document position less the
  larger of the banner's rendered height and the rest offset, read from the
  `[data-workbench-body]` container's computed top margin plus top padding.
- Choose the carrier by area: the Overview opening for Overview, the Examples switcher for
  an example, the Pages switcher for a page, and the destination's screen for a reference
  section. Each example, page, and reference carrier's top reads 72 px at 1280 and 390 px
  after every arrival, the reading at rest, and the compact-header and arrival cases also
  read 320, 360, and 375 px.
- Keyboard focus scrolling and a native fragment scroll take no clearance from any stock
  class. The showcase records that limit as library gap 1 and proves its scripted arrivals.

## Compose the examples

Read each example as one composition answer on stock classes:

- Board: while a column holds no card, its controller toggles `py-5` on the column's
  `drag-primary` list, so the empty target keeps a drop height. Each glyph-only `btn-link`
  button carries `text-decoration-none`.
- Settings: one `card shadow-sm` holds the fields, and its `card-footer` holds Save, Discard,
  Reload, Cancel, and the status after them. `reserve: true` holds each field's feedback line and
  the summary waits for a refused Save, so a blur never moves Save. Over the first field, one
  `tab-content level` slot holds the form summary, each failure alert with its recovering
  action, and the editing hint as in-place alternatives that no tabs switch: the controller
  toggles `active` on one pane, the tallest pane and an `invisible` copy of the longest
  summary hold the slot's height from `lg`, and below `lg` the inactive panes take `d-none`.
  Each field group is a `py-4 border-bottom` section, so its divider stops at the content
  edges.
- Records: a `position-relative` row holds the longest sentence the controller writes in a
  `span.d-block.invisible[aria-hidden=true]` sizer, with the live
  `output.position-absolute.top-0.start-0.w-100` over it, so a status of any length leaves
  the table in place. Its bulk strip is `border rounded-3 bg-body`, as is Dispatch's,
  because a checked box's primary fill reads 3.43:1 on the dark body and 2.96:1 on
  `bg-body-tertiary` in the dark mode under Bootstrap's look, and the paint partial keeps
  Bootstrap's value.
- Prices: one `card shadow-sm` holds a `card-body` with the search and Reset, then one `form` that
  wraps the table region, the pager, and a `card-footer`. Keep the search outside the form, so Enter
  in it saves nothing. In the footer, put Save, then Discard, then the status in the markup, in
  `d-flex flex-column flex-sm-row-reverse`, so a longer status moves neither button under `sm`, and
  give the status `min-lh-1`. The region is
  `table-responsive position-relative border-top border-bottom svh-lg-50` around
  `table align-middle mb-0 caption-top`, with Records' top-edge rules. Each
  cell is a `form-control-flush` control, so the underline is the only cue that a cell is
  editable. Give each editable header `px-3`, so its label starts on the control's text edge,
  and name each control by its header and its SKU through `aria-labelledby`. Leave the sign of an
  edited cell to the `data-vn-changed` mark, say in the help what the dashed underline means, and
  count the changes in the status. Show a refusal with
  Bootstrap's `is-invalid` paint and a message under the control, which grows the row and never
  the footer. A select whose width is a percentage gives its column no minimum, so give the
  Category select `min-w-max`. Show the sideways hint
  exactly while the region overflows, measured, and not at a breakpoint class: a breakpoint
  hides it at a width where the region still scrolls. Prove the labels' offsets against the
  controls' text edges, every value whole in its control, one scroller at 390 px, and the hint
  at widths on both sides of the overflow.
- Files: one `card shadow-sm` window is the Intake host, states its limits in
  `data-vn-size` and `data-vn-count`, and carries no `bg-*`
  utility, whose important declaration would suppress the drag tint. Put `drop-zone` on the block
  that holds the help and the input, never on the window. Its band is the card's
  `card-header`, whose 3% body-color paint lets the tint show through, where a
  `bg-body-tertiary` band kept its own tone beside the tint. The band's status sits in one strip
  that takes the subtle tint and the glyph of its tone, and carries `min-lh-2`, so a
  sentence of up to two lines leaves the pane bar in place. The
  first action that admits no file returns the status to a count. The window holds
  `svh-lg-75`: from `lg` the splitter frame scrolls its panes inside it, and below `lg`
  the panes take their natural height and the page scrolls. Under `md` the engine's vertical
  option stacks the panes, and an axis change recreates only the splitter. The separator keeps a transparent fill, so
  the tinted window's surface shows on both sides of its divider, a `::before` line in
  `--bs-border-color` that runs the separator's full length with the grip on it. The grip
  is a short pill centered on that line, and the one focus ring draws around it, so no
  outline runs the separator's length and doubles the card's edges. The splitter style
  proofs read the divider's color and length, beside the grip's size, centering, and
  contrast, over a tinted host in each color mode, pack, and axis. Prove the first row's Remove by a document
  `scrollIntoView` that leaves the list's `scrollTop` at 0 and an `elementFromPoint` at the
  button's center that resolves to it, and assert no first-viewport fit, because where the
  window starts at 320 px depends on the banner, the wrapped switcher, the intro, the help
  text, and the file name.
- Workspace: one `border rounded-3 shadow-sm` editor window holds a
  `row g-0 flex-lg-nowrap svh-lg-75 min-h-0` row. Its rail and its editor are
  `overflow-y-auto` columns separated by `hr.d-lg-none` and `vr.d-none.d-lg-block`, and an
  `invisible` Clear keeps the results row's height while the query is empty. The results row
  is `align-items-baseline`, so Clear stays on the first line of a sentence that wraps. A list
  glyph carries `flex-shrink-0`, so it keeps its size beside a wrapped name. From `lg` the rail
  and the editor each scroll inside the window; below `lg` the rail stacks before the editor at
  its natural height and the page scrolls, with no pane scrolling inside another. Save and
  Discard are disabled while they have nothing to do, with focus moved to the text first, and
  a failed save is the status as `alert alert-danger` with its glyph.
- Every example's header row carries the eyebrow, the task heading, the lead, a scope pill
  naming where its state lives, and a closed disclosure naming each export the example
  runs.
- Give a reference specimen's command one word, such as Save, Reset, Copy, and Book, as the
  application's own controls take one. Name the object in the figure's caption, its heading, or
  the field beside the control. Where one destination shows a word twice, scope the proof to the
  figure by its id, and add no `aria-label` to tell the two apart.

## Hold a window at one height

Give each region whose content varies a responsive height from the guide's Viewport heights
section, such as `svh-lg-75` or `svh-md-50`, and scroll inside it from that breakpoint; below
it the region takes its natural height and the page scrolls, so no scroll region sits inside
another. The showcase's uses:

- Mail: one `row g-0 flex-lg-nowrap svh-lg-75` window holds the folders, the list, and the
  reader from `lg`; below `lg` the list takes its natural height, and the folders and the
  reader are drawers. The folders column is `col-lg-3 col-xl-2 border-end d-flex flex-column min-h-0`
  around an `offcanvas-lg offcanvas-start flex-grow-1 overflow-y-auto` panel, and the reader
  column is `col-lg-5 col-xl-6 border-start d-flex flex-column min-h-0` around an
  `offcanvas-lg offcanvas-end d-flex flex-column flex-grow-1 overflow-y-auto` panel. The list
  is `section.col-lg-4.d-flex.flex-column.min-h-0`: the folder name and the results line share
  one block, `px-3 pt-3 pb-2 border-bottom`, over a `flex-grow-1 overflow-y-auto` scroller.
- Dispatch: the same `svh-lg-75` row holds the sidebar column around an `offcanvas-lg` panel
  and a `col-lg-9 col-xl-10 min-w-0 min-h-0 d-flex flex-column` main column. The pinned status
  line sits over a `tab-content flex-grow-1 overflow-y-auto` pane scroller, so each pane keeps
  its own height.
  The status line is `small text-body-secondary` in a `position-relative` row whose
  `invisible` sizer holds the longest sentence, with the sentence on the row's `bottom-0`
  edge, so a sentence that wraps at 390 px moves nothing under it. Dispatch carries no `level`: the window bounds its panes, so a short pane leaves no blank
  space at 390 px. The Sign in tabs and the Accounts detail drawer's tabs, which
  no fixed window bounds, keep `level`. The panes are the window's one vertical scroller. The
  Shipments table's `table-responsive` region computes `overflow-y` as `auto`, so it scrolls
  vertically on any overflow of its own, and the table's visually hidden caption, a 1 px box at
  the bottom edge by Bootstrap's `caption-side`, is one: put `caption-top` on the table. Its
  `thead` is `text-nowrap`, and its Parcels cells and header take `pe-4`. The columns then need
  more than the pane holds at any width, so the hint has no `d-xl-none`. The proof reads
  `collectScrollRegions` over the window for the panes alone, with a region given a height as
  its control, and reads the region's overflow at zero across pages, a saved view, and an empty
  search.
- Accounts: the table region is `table-responsive border rounded-3 bg-body-tertiary svh-md-50`.
  From `md` it holds the no-match sentence and scrolls on both axes, so no stage, filter, sort,
  or page moves the pager, and it is the Accounts window's one vertical scroller; below `md`
  list-group cards take their natural height. Its tertiary surface shows as
  the band under a page shorter than the region, so the band reads as space and not as a
  missing row. Each row draws its rule on its top edge, with `border-top border-bottom-0` on
  the cells the row paints, so the region's border is the only bottom edge where the rows fill
  it. The proof reads a rule under every row but the last at 1280 × 800 and 390 × 844, beside a
  last row that keeps Bootstrap's bottom rule as its control. The `thead` and the Account,
  Region, and Owner cells are `text-nowrap`, the Account header is `w-100`, and the Annual
  value header and cells take `pe-4`: the Account column takes the slack, so a rename moves no
  column where the table fits, and the other columns take their content. Save focuses the saved
  row's selection box, because focusing Open scrolls a table that scrolls sideways away from
  the saved name.
- Records: the table region is `table-responsive position-relative border rounded-3 svh-lg-50`
  and carries the same top-edge rules. It folds the header and the rows into one `tfoot` row for
  a filter that matches nothing, so the region keeps its height there too. Add `position-relative`
  to a scrolling table region whose last header cell holds a `visually-hidden` label, because
  the absolutely positioned label otherwise widens the document. A detail row splits its
  spanning cell so the note starts under the titles, and the note's box takes
  `position-sticky start-0` with a column class for its width, so the note stays in view where the
  region scrolls sideways. The proof reads the note inside the region at the end of the scroll,
  beside a note that does not stick.
- Workspace and Files hold `svh-lg-75`, as the preceding section states.
- Keep `vh-100` on the Contents rail's panel, which must be one visible viewport tall while
  sticky; library gap 2 records the dynamic viewport need that no desktop proof separates
  from `vh`.

Scroll the part that varies to its top on each change that opens different content:

- Mail: a folder or a query sets the list scroller's `scrollTop` to 0, and a different
  message sets the reader and its body to 0. Flag and Mark unread reread the same message
  and keep the reader's offset beside the More control.
- Dispatch: set the panes' `scrollTop` to 0 on the Tab engine's `show` event from a
  `[data-dispatch-tab]` trigger, which runs before the panes swap, and again after a saved
  view, which can keep Shipments active and fire no tab event.
- Accounts: set the region's `scrollTop` to 0 on a filter, a page change, and a sort, and
  keep its sideways offset. Press a header sort button in the document in the proof, because
  a pointer click would scroll the region back to the header it must reveal.

Read these in the proofs:

- Record every border-box block size of the window and its panes with a `ResizeObserver`
  (`recordBlockSizes`) across empty, one, and many items and every folder, tab, view, filter,
  sort, and page, and require the sizes to equal the arrival sizes. Mail, Dispatch, and
  Accounts read at 1280 × 800, where the content fits, at 1280 × 600, where it overflows, and
  at 390 × 844, with Mail also at 992 × 700; Accounts' one-line rows fit at 390 × 844 and
  320 × 844 and overflow at 390 × 600 and 320 × 600; Workspace reads at 1280, 390, and 320 px.
- Plant the control by removing `svh-lg-75`, `svh-lg-50`, or `svh-md-50` and read the frame
  follow its content:
  Sent reads shorter than Inbox, and the Accounts frame reads shorter for Proposal than for
  All.
- Read each scroller scrolled away from its top before the change and at 0 after it, and
  read a dropdown or tooltip open in a scrolled pane whole and under the pointer at
  1280 × 600.
- The proofs run in desktop Chromium, where `svh` equals `vh`. No device reading of a
  toolbar change exists, and the guide records the limit.

## Compose the pages

- Frame each page as `div[data-workbench-frame].border.rounded-3.shadow-sm.bg-body` with no
  `overflow-hidden`, so its overlays escape the frame.
- Open each page fragment with an app bar on `bg-body-tertiary border-bottom rounded-top-3`
  laid out on the body's own `row g-0` column classes. Start its section headings at `h2`
  under the stage's `h1`, except a page header that follows the guide's Page header recipe
  with its `h1.h3`, as Dispatch and Accounts carry. Prefix every id with the page id, keep
  static copy in the fragment, and keep the data a controller mutates or derives from in the
  constants module.
- Construct each page controller before the shared Veneer scope boots, call its `reveal`
  on arrival and its `destroy` on teardown, and dismiss a departing page's live dropdown,
  modal, offcanvas, toast, tooltip, and popover through their controllers before hiding
  the page.
- Destroy a departing page's modal through its controller and write no `modal-open`
  handling: Veneer's Modal keeps `modal-open` on the body only while another engine-owned
  modal is shown, so a frozen `.modal.show` specimen drawn in flow never holds it
  (`tests/src/browser/bootstrap/BootstrapModal.test.ts`).
- Put a page's receipts in a Toaster with its `overlay` hold, because Bootstrap stacks the
  toast container at 1090, over the modal at 1055 and the offcanvas at 1045: an open drawer
  or dialog then pauses admission and timers while visible receipts stay, and no page hides a
  receipt before it opens an overlay (library gap 24, closed). Set the container below the
  overlay controls, `z-1` on Mail and `z-3` on Dispatch and Accounts, so a held receipt
  covers no drawer action.
- Give each page toast `bg-body`, because Bootstrap's toast surface resolves to an alpha of
  0.85 and lets the content under a toast show through its text. The Dispatch, Mail, and
  Accounts proofs read the resolved background alpha at 1 with the class and under 1 without
  it. The reference toast specimens keep Bootstrap's surface.
- Set `binding: { defer: true }` on each Veneer form whose feedback can move an action during
  a pointer press. Associate footer buttons with the form, using `form` for an external
  footer. Keep native button focus and immediate keyboard blur feedback; remove `mousedown`
  guards. Launch, Sign in, Register, Accounts, Settings, and Mail Compose use the
  binding's deferral (library gap 40 is closed).

Lay each app bar's columns on the body's column classes, so the brand's leading edge meets
the first column's content and the right-most control's trailing edge meets the last
column's content. `readBarEdges(bar, lead, trail)` returns the brand's left edge less
`lead` and the right-most rendered control's right edge less `trail`, then the same reading
with every bar column padded by `ps-5`, `ps-lg-5`, `pe-5`, and `pe-lg-5`, the control that
moves both edges inside the window. Each aligned reading holds within 1 px at 1280 and 390 px
and each control reading falls outside it. The edges the proofs read:

- Mail: the lead is the first folder pill's left edge from `lg` and the list heading's under
  `lg`, and the search field's left edge meets the list heading's. The trail is the reader
  body's right edge less its padding from `lg` and the results line's right edge under it.
- Dispatch: the lead is the first sidebar tab's text from `lg` and the active pane's left
  edge under it. The trail is the pane scroller's border-box right edge less its padding at
  every width, because a classic scrollbar narrows a scrolling pane's content.
- Accounts: the lead and the trail are the table region's bordered left and right edges.
- Article: the lead is the article body's content edge at every width. The trail is the
  aside's content edge from `lg` and the article's under `lg`.

Take these answers from the Harborline pages:

- Dispatch: route performance reads each on-time percentage as text with a worded subtle
  badge in a `table table-sm`, because the stock progress bar misses the non-text bar on
  the dark track (library gap 11). The sidebar's tabs switch the panes of a scrolling
  `tab-content` inside the page's window, as the preceding section states. The brand keeps
  one line with `text-nowrap`. Saved views sits in `px-2 pt-3` over a `list-group-flush`, so
  its text aligns with the tab text and the active view's fill reaches the edges. Each
  sortable heading is the link button in the plain heading's weight and size, with
  `text-nowrap`. The Switch menu
  carries a name apart from the shell's Go to, because both render from `md`.
- Mail: the folders and the reader are `offcanvas-lg` panels. Decide whether the reader is
  a drawer from the panel's computed `position` being `fixed`, the test the Offcanvas
  engine's own resize listener uses, and call `show()` only then (library gap 45).
  `.offcanvas-lg` hides its `offcanvas-header` from `lg`, so the reader writes a second
  heading with `d-none d-lg-block` where the title must show inline (library gap 46). A
  search that leaves out the chosen message empties the reader, and Archive marks the
  neighbour it selects read only where the reader is not a drawer. The
  compose dialog's To field is a Tags input field over a required native multiple select,
  bound as the Form's open list, so each address is a chip and each invalid address takes its
  own named message; Sent shows every recipient. Its first Escape closes the suggestions.
  After suggestions close, Escape closes a clean Compose; with a changed draft, it arms Cancel
  and retains the dialog. For popup positioning, follow guide § Listbox. The
  proof opens the list after a refused Send at 1280 × 800, 1280 × 720, and 390 × 844 and reads
  the popup's top against the field, the label, and the summary.
- Accounts: the status row uses the Records sizer with the sentence on its bottom edge
  (`bottom-0`), so a short sentence leaves the reserved line above it and no gap before the
  sideways hint. The detail drawer's tabs share a
  `tab-content level` height. The editor form carries no `h-100`, its summary sits ahead of
  its fields as Mail's does, and each field's feedback follows its control and precedes its
  help text. The Account and Contacted sort buttons carry `text-start` and the Value
  button `text-end`. The proof reads each header's line against its cells' edge at
  1280 × 800 and 390 × 844, where every header holds one line, beside a Contacted button
  pushed off the edge with `ms-4` as its control.
- Launch: the quotes carousel never cycles on its own and inherits the page's color mode.
  Each quote sits on a `card bg-body-tertiary rounded-4` surface, and the controls follow the
  card in flow: `position-static` indicators painted `bg-secondary`, then Previous and
  Next as `btn-outline-secondary` buttons, so every control reads on the body in both
  color modes without an overlay (library gap 17). The Team plan's Most chosen badge sits in
  the card's heading row, inside the card.
- Sign in: Fill writes the credentials through the Form document, and no password
  enters a URL, storage, a log, or a capture. The sample alert sits inside the entry form, so
  it hides with the entry after sign-in and Fill never shows where it does nothing. The
  `tab-content level` grid holds a third pane, a copy of the fullest Sign in state that the
  level cascade keeps at `visibility: hidden` with no `inert` or `aria-hidden`, so the frame
  keeps one height through every outcome and the copy takes no focus. The status always holds a
  sentence, on a line `min-lh-1` reserves. The proof reads the frame after the screen, invalid,
  refused, accepted, signed-out, and created states at 992 and 1280 px.
- Article: the table of contents is a Scrollspy `list-group` in the sticky aside, created
  with the `edges` option so it marks Intake at rest and Lessons at the page end, with no
  spacer after the last section, and each Copy reports on its own button while its visually
  hidden output carries the announcement. The share link truncates to one line with `text-truncate`,
  and the brand and the carrier table keep one line with `text-nowrap`, so the table
  scrolls sideways as its hint says.

## Offer the theme choice

- Put Light, Dark, and System in a `btn-group btn-group-sm` group labelled Color mode and the One
  Half toggle in its own group labelled Theme. Make each a `btn btn-sm` with
  `btn-outline-dark` in light mode and `btn-outline-light` in dark mode, pressed through
  `aria-pressed` and `active`. Under `sm`, show each Color mode button as its glyph and keep its
  name in `aria-label`.
- Run `createVeneerMode` on the root with the stored choice, or `system` with none, and hand each
  press to `choose`. Store the choice from the root's own `change` event. Set
  `data-vn-theme="one-half"` for the pack on the root.
  Remember them under the `veneer.workbench.theme` and `veneer.workbench.pack` keys, and
  remove the pack key when Bootstrap's look applies.
- Read and write each key in its own `try`, and append
  `This browser could not remember the choice.` to the status when storage refuses.
- Word the status `Light color mode` under Bootstrap's look and
  `Light color mode with the One Half theme` under the pack. Restore the root's
  `data-bs-theme`, `data-vn-theme`, and `style` on teardown.

## Offer Go to

- Build the palette from the same group and destination lists the Contents takes, as
  `div#go-to.modal[data-vn-palette]` without `fade`, with a `modal-dialog-scrollable`
  dialog, a visually hidden title, and the search field beside the close button.
- Draw the list as a `dropdown-menu position-static d-block w-100 border-0 rounded-0` frame:
  the `[data-vn-recent]` Recent group first, then one group per Contents group, then the
  empty row.
- Write every group label, Recent included, as
  `small fw-semibold text-uppercase text-body-secondary px-3 pt-2 pb-1` with
  `role="presentation"` and no glyph, then the title. Write each option as
  `a.dropdown-item.text-wrap.ps-4[role=option]` with no glyph, so its text starts 0.5rem in
  from its label's text, as the grouped combobox sets its options. Write the Veneer mark as
  `badge text-bg-secondary ms-2`. Take `text-body-secondary` in place of `dropdown-header`,
  whose menu ink reads 3.29:1 on a menu in the dark color mode.
- Show the `↑ ↓ to move` and `Enter to go` hints at every width and `Esc to close` from
  `sm`, beside the header's close button, so the footer keeps one row from 320 px.
- Read the alignment through ranges at 1280 and 390 px, on the first open and after a Recent
  pick: each option's text starts 0.5rem in from its label's text, within half a pixel, and no
  label or option holds a glyph. Plant a text-only `dropdown-item` as the control, which
  starts at the label's text. A grouped listbox the engine renders, as the Combobox does from
  an `optgroup`, takes its label and inset from the engine, which writes `ps-4` on each
  grouped option, and takes none from authored markup.
- Show the header button from `md`, and bind Control+K and Meta+K at every width. Refuse
  the shortcut while an `aria-modal="true"` dialog or drawer is open, and dismiss the
  palette on a departure it did not start before the arriving heading takes focus.
- Keep the Contents search a filter of the visible navigation through the same matcher as
  Go to, and let Enter move focus to the first visible link. Declare `autocomplete="off"`,
  `autocapitalize="none"`, and `spellcheck="false"` on both fields, with `enterkeyhint="next"`
  on the Contents search and `enterkeyhint="go"` on Go to.
- Word the Contents count and the Go to status `1 matching section` for one and
  `N matching sections` otherwise, and `No matching sections` for none.
- Write a free-text autocomplete specimen's options with no `data-vn-value`, so a pick writes
  the visible name, accents kept, and the status reads the same name. Author `data-vn-value`
  only on an address field such as Mail's To; the Combobox engine writes it on each option
  from its select's `option` value.

## Run the variants and the portfolio

- Select behavior through `journey <selector>` with capture off, including refusal, statechart,
  keyboard, and cleanup cases. Select the same owners' cases that declare captures through
  `capture <selector>` with capture on. Name `reference`, `reference:<group>`,
  `reference:<group>:<section>`, `examples`, `examples:<id>`, `pages`, `pages:<id>`, `shell`,
  or `shell:<part>` explicitly. Use `all` only for a chunk or gate that requires every scope.
  Refuse unknown or obsolete owner paths, unknown variants, and empty selected workloads.
- Require owner-bearing registrations to reject every foreign state. Keep the defensive parking
  check for malformed collected declarations, with its named case, owner, and foreign states.
  Select `reference:forms:select`, `reference:forms`, `pages:mail`, and `shell:contents`
  independently. Keep J3 section states with their section owners and page arrivals with their
  destination owners; add no dependency owner to a case. Run capture-free actions through
  `journey` and intersect owner selection with declared states for `capture`.
  Leave capture-manifest and state-resolution acceptance to S5 and runner promotion to S7.
- Keep `J1 Overview reads its arrival and construction facts`, `J1 Header reads its choices and narrow geometry`,
  `J1 Footer names the Bootstrap version`, and `J1 Contents opens its collapsed group index`
  under their shell owners. Use `Contents filters Form controls and focuses its first result`
  for Contents frames and `Files discovers and operates its adjustable panes through Contents`
  for the Files workflow. Repeat its actual Form controls query for each hint; claim no synonym matching.
- Keep `One Half $id keeps its destination and contrast` destination-owned, and retain the complete
  `One Half 'dispatch' keeps its destination and contrast` workflow with its sole packed frame.
  Compare declared PACKED registrations and passed contributors independently; label partial coverage.
- Assert the local journals in `Board moves its session card through both stages`,
  `Settings rejects invalid preferences and restores its saved device values` under showcase transport,
  and `Records preserves selection, reviews, undoes, and clears an empty filter`. Assemble passed
  subsequences in canonical Board, Settings, Records order; keep partial output partial.
- To run a case alone, pass `--case <full name>` with its collected, space-separated name,
  describe titles included. Keep the quotes Vitest adds to `$title` string rows, as in
  `showcase transport retains 'Mail' through navigation and resets its session while remembering both theme choices`.
  Use
  `journey pages:mail --case "showcase journeys reads, archives, undoes, filters, and composes Mail through its visible controls"`
  or the matching `capture pages:mail --case <full name>` form. Keep the closing proof selected
  and the owner and capture filters applied; treat the result as `case-scoped`.
- Restrict variants with repeated `--variant <name>` flags. Run one Vitest process at a time.
  Run selected `light-390` alone with `--bail=1`, then the remaining selected variants together
  after a passed or inapplicable narrow stage. Stop on a failed stage without widening the
  selector. For captures, request `light-390` first and inspect it before requesting
  `dark-390`, `light-1280`, and `dark-1280` together. Until S7, use scoped frames for iteration
  and preflight only; judge a verdict on one whole-matrix run (V4).
- Require complete coverage only when every eligible owner-bearing case collected in the
  project has passed; exempt the harness cases. Require full placement and family equality
  for that run. For a scoped run, check the declared-state union of the cases that ran and
  require the proven families to be a subset of the declared families. Read
  `tmp/journey/<variant>.txt` for complete coverage and
  `tmp/journey/<variant>-scoped.txt` for scoped coverage, with its selection, cases, owners,
  parts, and sections. Read only the page trees and resolved values produced by the cases
  that ran; keep the complete artifact unchanged after a scoped run. Judge a stamped frame by
  the per-invocation artifact its run record names, under `tmp/journey/runs/`, never by the
  per-variant copy a later run replaces.
- Check the Files `files-reading` state in its auxiliary `files-focused` portfolio under
  `tmp/captures/files-focused`, apart from the primary registry and the File drop reference's
  `file-drop-*` states. Read its output variant as `<theme>-320`: `light-390` writes
  `light-320`, and `dark-1280` writes `dark-320`; collect no Files 320 case in the other projects.
- The showcase declares `light-1280` and `dark-1280` at 1280 × 800 px and `light-390` and
  `dark-390` at 390 × 844 px, and declares no pack as a variant. Declare your own variants
  from the widths and modes your surface supports.
- In each pack case, read Bootstrap's look first, press One Half, read the pack under the
  variant's color mode, and remove the pack key after the case.
- Place each capture as the `orkestrel-journey` capture reference fixes. The showcase
  writes `STATE--VARIANT.png` files under `tmp/captures/states`, places the area states
  `one-half-arrival`, `one-half-board`, `one-half-dispatch`, and `one-half-settings` and the reference
  states `themes-one-half`, `splitter-one-half`, `keycaps-one-half`, `flush-controls-one-half`, and
  `details-one-half` on their One Half matrix destinations, and never captures a revealed password.
- From 992 px, take a reference-area capture as a section capture, because the
  viewport-high rail lets no whole-page frame settle there. Take every state whose page holds
  a viewport-height frame and whose whole-page frame never settles as a section capture of
  its screen.
- Take every capture from an acceptance journey, at each variant that declares the state. Where a state follows
  a drag from outside the page, carry the files in through the browser protocol's external drag,
  as `sendFileDrag` from `@orkestrel/test/browser` does for the Files drop tint. Where a state follows a store failure, build the
  store in the transport family and hand it to the application through its store option, as the
  Workspace save failure does through `ShowcaseOptions.documents`. Write no capture from a
  component case.
- Frame every state of a page family the same way at each width: the whole page for a page
  family, the viewport for the Article, and the element for a reference section or a shell panel.
  Place each capture through `placeShowcaseCapture` or `placeViewportCapture`, which park the
  pointer, wait out transitions, hold endless animations at their first frame, and log the scroll
  regions of the frame before the shot.

Place every section and whole-page capture through one helper, as `placeShowcaseCapture`
does. It borrows styles for the shot and restores each original `style` attribute, including
when the placement rejects:

- Hold every rendered `VIEWPORT_FRAMES` element, `.vh-100` and each `.svh-KEY`, at its
  measured height with an important `height`, because the capture restages the tester to the
  framed height and a viewport-relative height follows it and never settles.
- For a whole page, lay a transparent `div#capture-page` over the document, `aria-hidden`,
  `position: absolute`, `opacity: 0`, and `pointer-events: none`, from the top at the
  document's scroll height, and frame it. The capture re-aligns an element frame
  immediately before the shot, so the page top lands under the frame whatever scroll the
  staging left, and the box's fixed height settles where the root element's box grows with
  every staged pane.
- For an element inside a clipping scroller, set `overflow: visible` on each such ancestor
  for the shot, paint the element with the opaque surface it sits on, read before the
  staging, and give a static element `position: relative` and `z-index: 1`, so no later
  content shows through the frame.
- Reserve the banner's rendered height as the element's `scroll-margin-top`, so a section's
  heading clears the fixed banner.
- Read the helper in its own proofs: the held heights through a viewport change with each
  `style` attribute restored beside an unheld inline control, the opened scroller's pixels
  beside an unclipped control, and the whole-page frame from the top beside an uncaptured
  control.

Use `placeShowcaseCapture`'s default pointer settling before the shot. Pass `false` as the
`pointer` argument only for a state whose drag holds the pointer in flight.

Frame each state as a person sees it:

- A Contents state frames the rail's scroller from `lg` and the drawer panel under it, so no
  banner slice enters a rail capture.
- An open drawer frames the drawer, and a Go to state, the Contact sales thanks, the
  Accounts editor, and the Workspace rename dialog frame their dialogs.
- The reference anchor capture follows the Outline variants link by its name, asserts the
  figure lands at the 72 px rest clearance, parks the pointer, and frames the landed
  figure.
- A state that a scroll position drives frames the viewport a person has, through
  `placeViewportCapture`, which calls the portfolio's `view`: it shoots the declared viewport at
  the scroll the journey reached, so the capture stages no taller pane and the page keeps its
  scroll. The Article states use it. A whole-page frame restages a viewport as tall as the page
  at the page top, where the Scrollspy band rereads and the contents mark only the first section.
  The viewport frame keeps the contents mark, and the `article-end` state frames the article end,
  where the spy's `edges` option marks the last section and no spacer follows it (library gap 22,
  closed). The proofs read the view at the viewport's size with the scroll unchanged and no page
  frame staged, beside a whole-page frame that lies at the document top and restages a viewport
  as tall as the page.
- A section capture is the element's box, so its width differs from the variant's: the
  reference sections read 912 px at 1280 and 358 px at 390 inside their columns, the
  examples' screens 1232 px at 1280, the Contents rail 272 px, and the Overview stack
  486 px. Judge each image's framing and read the variant's width from whole-page and
  viewport captures alone.

## Sweep the contrast population

Build the population collectors in the workspace's own browser setup module, as the
showcase's `tests/setupBrowser.ts` does; no package exports them.

- Take the population as every text and state mark the application authors: the shell
  chrome, the examples, the pages, figure chrome, the index, headings, leads, tables, and
  overlays.
- Collect text as every rendered element under a root that holds a direct non-blank text
  node outside the exclusions, and read each with `readContrast`. Include a text control with
  a typed value, a textarea with text, and a select with a chosen label, whose own `color`
  paints that text.
- Collect a shown placeholder as an `input` or `textarea` with a non-blank placeholder and an
  empty value, and read the color of its `::placeholder` pseudo-element composited over the
  field's backdrop.
- Collect state marks as the checked and indeterminate check inputs, the active pills, the
  active page links, the active list items, the selected listbox options, the pressed or
  `active` buttons, the validated fields, and the unchecked check boxes, radios, and switches.
- Read a state mark by compositing its fill, or a validated field's top border, over its
  parent's backdrop and measuring it against that backdrop. Read an unchecked box by its top
  border composited over the box's own fill, and a pressed selector inside an active list row by
  that row's fill.
- Read a focus ring after a key press, so each control that script focuses matches
  `:focus-visible`: its outline style and width, its box shadow, and the contrast of its
  color against the surface behind it. Where the shell leaves focus to the pack, collect
  every reading that shows no outline and no shadow, every reading that draws the browser's
  own outline, and every reading that draws the heavy solid emphasis ring, and plant a
  control under a planted outline and under a planted heavy ring as the one reading of each.
  Read the targets that script focuses the same way. Read a control that
  overlays a surface only a sibling paints against that surface.
- Census each `input`, `textarea`, and `select` with its token and whether the HTML
  standard applies the `autocomplete` attribute to it.
- Compare a mounted reference specimen with its counterpart under the published sheets
  alone, in an isolated frame, to prove the specimen interiors untouched.
- Exclude by name, and name each exclusion in the guide with its library gap where one
  applies: hidden and presentational subtrees, visually hidden text and the unfocused skip
  link, disabled, `aria-disabled`, and `.disabled` controls, loading placeholders, a select's
  `option` elements, and reference specimen interiors. Read the disabled subjects separately:
  a page that adds the `contrast-disabled` class reads each disabled button, check label,
  floating label, and menu item at 4.5:1, so assert that no ancestor dims the subject, because a
  group opacity changes no computed color. Bootstrap's `--bs-border-color` draws the rest
  boundary of a form control at 1.30:1 on the light body and 1.89:1 on the dark one, and the One
  Half pack's derived border at 1.42:1 and 1.68:1; a page that adds the `contrast-check` class
  reads the boundary of an unchecked check box, radio, and switch at 3:1, and one that adds the
  `contrast-field` class reads the boundary of a text control, select, and input group addon at 3:1.
- Prove each collector with planted subjects: a filled field, an empty field with a readable
  placeholder, one with a faint placeholder, one with a blank placeholder, a textarea, a
  select, a box, a hidden input, and a pressed, a faint active, and a released button, read
  against the bar both ways.
- Run every sweep in every reached state, in both color modes, under Bootstrap's look and
  under each pack. Plant `buildContrast(bar)` beside each run as its control, a bare field
  beside the autocomplete census, and an undeclared class beside the class census.
