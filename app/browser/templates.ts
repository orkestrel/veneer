import archive from 'bootstrap-icons/icons/archive.svg?raw'
import arrowDown from 'bootstrap-icons/icons/arrow-down.svg?raw'
import arrowLeft from 'bootstrap-icons/icons/arrow-left.svg?raw'
import arrowLeftRight from 'bootstrap-icons/icons/arrow-left-right.svg?raw'
import arrowRight from 'bootstrap-icons/icons/arrow-right.svg?raw'
import arrowUp from 'bootstrap-icons/icons/arrow-up.svg?raw'
import arrowsFullscreen from 'bootstrap-icons/icons/arrows-fullscreen.svg?raw'
import bell from 'bootstrap-icons/icons/bell.svg?raw'
import boxArrowInRight from 'bootstrap-icons/icons/box-arrow-in-right.svg?raw'
import boxSeam from 'bootstrap-icons/icons/box-seam.svg?raw'
import boxes from 'bootstrap-icons/icons/boxes.svg?raw'
import braces from 'bootstrap-icons/icons/braces.svg?raw'
import calendarEvent from 'bootstrap-icons/icons/calendar-event.svg?raw'
import checkCircleFill from 'bootstrap-icons/icons/check-circle-fill.svg?raw'
import checkLg from 'bootstrap-icons/icons/check-lg.svg?raw'
import chevronDown from 'bootstrap-icons/icons/chevron-down.svg?raw'
import chevronRight from 'bootstrap-icons/icons/chevron-right.svg?raw'
import clockHistory from 'bootstrap-icons/icons/clock-history.svg?raw'
import clipboard from 'bootstrap-icons/icons/clipboard.svg?raw'
import cpu from 'bootstrap-icons/icons/cpu.svg?raw'
import deviceSsd from 'bootstrap-icons/icons/device-ssd.svg?raw'
import diagram3 from 'bootstrap-icons/icons/diagram-3.svg?raw'
import download from 'bootstrap-icons/icons/download.svg?raw'
import envelope from 'bootstrap-icons/icons/envelope.svg?raw'
import envelopeOpen from 'bootstrap-icons/icons/envelope-open.svg?raw'
import exclamationOctagon from 'bootstrap-icons/icons/exclamation-octagon.svg?raw'
import exclamationOctagonFill from 'bootstrap-icons/icons/exclamation-octagon-fill.svg?raw'
import exclamationTriangleFill from 'bootstrap-icons/icons/exclamation-triangle-fill.svg?raw'
import fileEarmark from 'bootstrap-icons/icons/file-earmark.svg?raw'
import fileEarmarkImage from 'bootstrap-icons/icons/file-earmark-image.svg?raw'
import fileEarmarkPdf from 'bootstrap-icons/icons/file-earmark-pdf.svg?raw'
import fileEarmarkPlus from 'bootstrap-icons/icons/file-earmark-plus.svg?raw'
import fileEarmarkText from 'bootstrap-icons/icons/file-earmark-text.svg?raw'
import flag from 'bootstrap-icons/icons/flag.svg?raw'
import folder2Open from 'bootstrap-icons/icons/folder2-open.svg?raw'
import funnel from 'bootstrap-icons/icons/funnel.svg?raw'
import gear from 'bootstrap-icons/icons/gear.svg?raw'
import grid1x2 from 'bootstrap-icons/icons/grid-1x2.svg?raw'
import gripVertical from 'bootstrap-icons/icons/grip-vertical.svg?raw'
import house from 'bootstrap-icons/icons/house.svg?raw'
import inbox from 'bootstrap-icons/icons/inbox.svg?raw'
import infoCircle from 'bootstrap-icons/icons/info-circle.svg?raw'
import infoCircleFill from 'bootstrap-icons/icons/info-circle-fill.svg?raw'
import journalText from 'bootstrap-icons/icons/journal-text.svg?raw'
import kanban from 'bootstrap-icons/icons/kanban.svg?raw'
import layersHalf from 'bootstrap-icons/icons/layers-half.svg?raw'
import layoutSplit from 'bootstrap-icons/icons/layout-split.svg?raw'
import lightningCharge from 'bootstrap-icons/icons/lightning-charge.svg?raw'
import list from 'bootstrap-icons/icons/list.svg?raw'
import listUl from 'bootstrap-icons/icons/list-ul.svg?raw'
import moonStars from 'bootstrap-icons/icons/moon-stars.svg?raw'
import newspaper from 'bootstrap-icons/icons/newspaper.svg?raw'
import palette from 'bootstrap-icons/icons/palette.svg?raw'
import people from 'bootstrap-icons/icons/people.svg?raw'
import personCircle from 'bootstrap-icons/icons/person-circle.svg?raw'
import plusLg from 'bootstrap-icons/icons/plus-lg.svg?raw'
import puzzle from 'bootstrap-icons/icons/puzzle.svg?raw'
import reply from 'bootstrap-icons/icons/reply.svg?raw'
import rocketTakeoff from 'bootstrap-icons/icons/rocket-takeoff.svg?raw'
import search from 'bootstrap-icons/icons/search.svg?raw'
import send from 'bootstrap-icons/icons/send.svg?raw'
import sliders from 'bootstrap-icons/icons/sliders.svg?raw'
import starFill from 'bootstrap-icons/icons/star-fill.svg?raw'
import sun from 'bootstrap-icons/icons/sun.svg?raw'
import table from 'bootstrap-icons/icons/table.svg?raw'
import tags from 'bootstrap-icons/icons/tags.svg?raw'
import truck from 'bootstrap-icons/icons/truck.svg?raw'
import uiChecks from 'bootstrap-icons/icons/ui-checks.svg?raw'
import windowStack from 'bootstrap-icons/icons/window-stack.svg?raw'
import xLg from 'bootstrap-icons/icons/x-lg.svg?raw'

/**
 * Maps each Bootstrap Icons name the showcase places to its inline `svg.bi` markup.
 *
 * @remarks
 * Each value is the installed `bootstrap-icons/icons/NAME.svg` file with its `bi bi-NAME` class
 * kept, its 16 pixel size replaced by `1em`, and `aria-hidden="true"` and `focusable="false"`
 * added, so the glyph follows the text size and stays out of the accessibility tree. Inline SVG
 * matches Bootstrap's own `.bi` selectors, such as `.icon-link > .bi`, without the icon font's
 * stylesheet. `box-seam` stays because the Icon link fragment carries `bi-box-seam` inline.
 *
 * @example
 * ```ts
 * const slot = document.createElement('span')
 * slot.innerHTML = ICONS['info-circle-fill'] ?? ''
 * ```
 */
export const ICONS: Readonly<Record<string, string>> = Object.freeze(
	Object.fromEntries(
		Object.entries({
			archive,
			'arrow-down': arrowDown,
			'arrow-left': arrowLeft,
			'arrow-left-right': arrowLeftRight,
			'arrow-right': arrowRight,
			'arrow-up': arrowUp,
			'arrows-fullscreen': arrowsFullscreen,
			bell,
			'box-arrow-in-right': boxArrowInRight,
			'box-seam': boxSeam,
			boxes,
			braces,
			'calendar-event': calendarEvent,
			'check-circle-fill': checkCircleFill,
			'check-lg': checkLg,
			'chevron-down': chevronDown,
			'chevron-right': chevronRight,
			'clock-history': clockHistory,
			clipboard,
			cpu,
			'device-ssd': deviceSsd,
			'diagram-3': diagram3,
			download,
			envelope,
			'envelope-open': envelopeOpen,
			'exclamation-octagon': exclamationOctagon,
			'exclamation-octagon-fill': exclamationOctagonFill,
			'exclamation-triangle-fill': exclamationTriangleFill,
			'file-earmark': fileEarmark,
			'file-earmark-image': fileEarmarkImage,
			'file-earmark-pdf': fileEarmarkPdf,
			'file-earmark-plus': fileEarmarkPlus,
			'file-earmark-text': fileEarmarkText,
			flag,
			'folder2-open': folder2Open,
			funnel,
			gear,
			'grid-1x2': grid1x2,
			'grip-vertical': gripVertical,
			house,
			inbox,
			'info-circle': infoCircle,
			'info-circle-fill': infoCircleFill,
			'journal-text': journalText,
			kanban,
			'layers-half': layersHalf,
			'layout-split': layoutSplit,
			'lightning-charge': lightningCharge,
			list,
			'list-ul': listUl,
			'moon-stars': moonStars,
			newspaper,
			palette,
			people,
			'person-circle': personCircle,
			'plus-lg': plusLg,
			puzzle,
			reply,
			'rocket-takeoff': rocketTakeoff,
			search,
			send,
			sliders,
			'star-fill': starFill,
			sun,
			table,
			tags,
			truck,
			'ui-checks': uiChecks,
			'window-stack': windowStack,
			'x-lg': xLg,
		}).map(([name, source]): readonly [string, string] => [
			name,
			source.replace(
				' width="16" height="16" ',
				' width="1em" height="1em" aria-hidden="true" focusable="false" ',
			),
		]),
	),
)
/**
 * Holds the session board's toolbar, help, status, column row, and Bootstrap edit dialog.
 *
 * @remarks
 * The selection summary, Clear, and Add card share the toolbar; the help paragraph that every
 * column and checkbox names in `aria-describedby` and the polite Board status follow it, before
 * the columns `Board` renders into `[data-board-columns]`. The dialog's footer note shares one cell
 * with the polite discard warning that replaces it while Cancel is armed.
 */
export const BOARD_TEMPLATE = `
<div class="d-flex flex-wrap align-items-center gap-2 mb-2">
 <span class="small text-body-secondary" data-board-selection aria-live="polite">No cards selected.</span>
 <div class="d-flex align-items-center gap-2 ms-auto">
 <button type="button" class="btn btn-outline-secondary" data-board-clear disabled>Clear</button>
 <button type="button" class="btn btn-primary d-inline-flex align-items-center gap-2" data-board-add>${ICONS['plus-lg'] ?? ''}Add card</button>
 </div>
</div>
<div class="row"><div class="col-lg-8"><p id="board-help" class="small text-body-secondary mb-2">Select cards in one stage to move them together. Use a card's Move menu, drag its grip, or press <kbd class="keycap"><kbd class="keycap">Alt</kbd> + <kbd class="keycap">an arrow key</kbd></kbd> on the grip. An unselected card moves alone.</p></div></div>
<output aria-label="Board status" class="d-block small text-body-secondary mb-3" aria-live="polite">Board ready.</output>
<div class="row g-3" data-board-columns></div>
<div class="modal fade" id="board-editor" tabindex="-1" aria-labelledby="board-editor-title">
 <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
  <div class="modal-header"><h4 class="modal-title fs-5" id="board-editor-title">Add card</h4><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close card editor"></button></div>
  <form aria-label="Card editor" novalidate>
   <div class="modal-body">
    <div class="mb-3"><label class="form-label" for="board-card-title">Card title (required)</label><input class="form-control" id="board-card-title" name="title" autocomplete="off" maxlength="120" required aria-describedby="board-error"><div id="board-error" class="invalid-feedback">Enter a card title.</div></div>
    <div><label class="form-label" for="board-notes">Notes</label><textarea class="form-control" id="board-notes" name="notes" autocomplete="off" rows="4" maxlength="800"></textarea></div>
   </div>
   <div class="modal-footer"><div class="tab-content level small text-body-secondary w-100"><p class="tab-pane active mb-0" data-board-note>Saving changes this sample board for this page session only.</p><output class="tab-pane active" aria-live="polite" aria-label="Card editor status" data-board-warning></output></div><button type="button" class="btn btn-outline-secondary" data-vn-confirm data-board-cancel>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
  </form>
 </div></div>
</div>`
/**
 * Holds the records example's toolbar, bulk strip, native table, and pager.
 *
 * @remarks
 * Search, the status filter, Clear, and Reset share the toolbar, with Clear beside Reset at the
 * trailing edge. The polite Records status ends the bulk strip beside the actions it reports, in
 * the secondary color, and stays the template's one `output`. The table region holds `svh-lg-50`, so a
 * page of any row count leaves the pager where it was from lg and follows its rows below lg. The Title column takes `w-100` and the rest take their content,
 * so a page of different titles moves no column once the table fits. The Title, Owner, Status, and
 * Updated headers each end in a named separator that resizes the column against the next one. The filtered-empty state is
 * the `tfoot` row `[data-record-empty]`, one spanning cell inside the frame that stands in for the
 * folded header and rows. The pager is one row of the page size, the range, and a small pagination.
 */
export const RECORDS_TEMPLATE = `
<div class="row g-2 align-items-end mb-3">
 <div class="col-12 col-md"><label for="records-search" class="form-label">Find by title</label><div class="input-group"><span class="input-group-text">${ICONS.search ?? ''}</span><input id="records-search" type="search" class="form-control" autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other"></div></div>
 <div class="col-6 col-sm col-md-auto"><label for="records-status" class="form-label">Status</label><select id="records-status" class="form-select" autocomplete="off"><option value="">All statuses</option><option>Open</option><option>In progress</option><option>Reviewed</option></select></div>
 <div class="col-auto ms-auto"><button type="button" class="btn btn-outline-secondary" data-record-clear>Clear</button></div>
 <div class="col-auto"><button type="button" class="btn btn-outline-secondary" data-vn-confirm data-record-reset>Reset</button></div>
</div>
<div class="border rounded-3 bg-body p-2 p-md-3 mb-3">
 <div class="d-flex flex-wrap align-items-center gap-2 gap-md-3">
  <label class="form-check mb-0"><input type="checkbox" class="form-check-input" data-table-page><span class="form-check-label">Select this page</span></label>
  <span data-record-selected class="small text-body-secondary me-md-auto"><span class="badge rounded-pill text-bg-primary">0</span> selected across pages</span>
  <button type="button" class="btn btn-primary" data-record-review disabled>Mark reviewed</button>
  <button type="button" class="btn btn-outline-secondary" data-record-undo disabled>Undo</button>
 </div>
 <div class="position-relative small mt-2">
  <span class="d-block invisible" aria-hidden="true">8 selected records marked reviewed. Undo is available.</span>
  <output aria-label="Records status" class="position-absolute top-0 start-0 w-100 text-body-secondary" aria-live="polite">Records ready.</output>
 </div>
</div>
<p id="records-table-help" class="form-text d-xl-none mb-2">Scroll sideways to compare all columns.</p>
<div class="table-responsive position-relative border rounded-3 svh-lg-50" role="region" aria-label="Records comparison" aria-describedby="records-table-help" tabindex="0">
 <table class="table table-hover align-middle mb-0 caption-top" data-vn-table data-vn-resizer><caption class="visually-hidden">Work records</caption><thead class="text-nowrap"><tr>
  <th scope="col"><span class="visually-hidden">Selection</span></th>
  <th scope="col" class="w-100"><button type="button" class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none" data-table-sort="title">Title</button><span data-vn-separator aria-label="Title column width"></span></th>
  <th scope="col">Owner<span data-vn-separator aria-label="Owner column width"></span></th><th scope="col">Status<span data-vn-separator aria-label="Status column width"></span></th>
  <th scope="col"><button type="button" class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none" data-table-sort="updated">Updated</button><span data-vn-separator aria-label="Updated column width"></span></th>
  <th scope="col" class="text-end"><button type="button" class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none" data-table-sort="effort">Effort</button></th><th scope="col"><span class="visually-hidden">Actions</span></th>
 </tr></thead><tbody></tbody>
 <tfoot data-record-empty class="border-top-0" hidden><tr><td colspan="7" class="border-0 px-3 py-0">
 <div class="d-flex flex-column align-items-center text-center py-5">
  <span class="fs-1 lh-1 mb-2 text-body-secondary" aria-hidden="true">${ICONS.funnel ?? ''}</span>
  <h2 class="h6 mb-1">No records match these filters</h2>
  <p class="small text-body-secondary mb-3">Clear the filters to see every record.</p>
  <button type="button" class="btn btn-sm btn-outline-secondary" data-record-clear>Clear filters</button>
 </div>
 </td></tr></tfoot></table>
</div>
<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 gap-sm-3 mt-3">
 <div class="col-12 col-sm-auto d-flex align-items-center gap-2 text-nowrap"><label for="records-limit">Rows per page</label><select id="records-limit" class="form-select form-select-sm w-auto" autocomplete="off" data-table-limit><option value="5">5</option><option value="10">10</option></select></div>
 <span class="position-relative small text-body-secondary"><span class="invisible" aria-hidden="true">1–8 of 8 records · Page 1</span><output class="position-absolute top-0 start-0 w-100 h-100" data-table-range></output></span>
 <nav aria-label="Record pages"><ul class="pagination pagination-sm mb-0">
  <li class="page-item"><button type="button" class="page-link" data-table-move="previous">Previous</button></li>
  <li class="page-item"><button type="button" class="page-link" data-table-move="next">Next</button></li>
 </ul></nav>
</div>`

/**
 * Holds the prices example's search toolbar, the price form with its save bar and editable table, and
 * the pager.
 *
 * @remarks
 * The search and Reset sit outside the form at the toolbar's trailing edge, so a search never reads
 * as a form field. The form wraps the save bar and the table region: the polite Prices status leads
 * the bar over an `invisible` sizer that holds the longest summary, so a status of any length leaves
 * the table in place, and Discard and Save follow it. The region holds `svh-lg-50` from lg and its
 * rows' height below lg. Each editable header carries `px-3`, so its label starts on its control's
 * text, and each required column's label carries "(required)" in a span its controls name. The
 * Category label sits over an `invisible` sizer of the longest category, because a select whose
 * width is a percentage gives its column no minimum (library gap 64). The filtered-empty state is
 * the `tfoot` row `[data-price-empty]`. The pager sits outside the form, and its buttons join the
 * form through their `form` attribute, so a refusal that grows a row as the person leaves a cell
 * waits for their press to land.
 */
export const PRICES_TEMPLATE = `
<div class="row g-2 align-items-end mb-2">
 <div class="col"><label for="prices-search" class="form-label">Find a product</label><div class="input-group"><span class="input-group-text">${ICONS.search ?? ''}</span><input id="prices-search" type="search" class="form-control" autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other"></div></div>
 <div class="col-auto"><button type="button" class="btn btn-outline-secondary" data-vn-confirm data-price-reset>Reset</button></div>
</div>
<p id="prices-help" class="small text-body-secondary mb-3">Edit any underlined cell. Enter prices with cents, such as 12.50.</p>
<form id="prices-form" aria-label="Price list" data-price-form>
 <div class="border rounded-3 bg-body p-2 p-md-3 mb-3">
  <div class="d-flex flex-wrap align-items-center gap-2">
   <div class="position-relative small flex-grow-1">
    <span class="d-block invisible" aria-hidden="true">40 unsaved changes in 8 products. 8 products are out of view. 40 cells need a fix.</span>
    <output aria-label="Prices status" class="position-absolute top-0 start-0 w-100 text-body-secondary" aria-live="polite">No unsaved changes.</output>
   </div>
   <div class="d-flex gap-2 ms-auto">
    <button type="reset" class="btn btn-outline-secondary" data-vn-confirm data-price-discard disabled>Discard</button>
    <button type="submit" class="btn btn-primary" data-price-save disabled>Save</button>
   </div>
  </div>
 </div>
 <p id="prices-table-help" class="form-text mt-0 mb-2">Scroll sideways to compare all columns.</p>
 <div class="table-responsive position-relative border rounded-3 svh-lg-50" role="region" aria-label="Products" aria-describedby="prices-help prices-table-help">
  <table class="table align-middle mb-0 caption-top" data-vn-table data-vn-resizer><caption class="visually-hidden">Price list</caption><thead class="text-nowrap"><tr>
   <th scope="col">SKU<span data-vn-separator aria-label="SKU column width"></span></th>
   <th scope="col" class="w-100 px-3"><button type="button" id="prices-column-name" class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none" data-table-sort="name">Product</button> <span id="prices-required-name" class="small fw-normal text-body-secondary">(required)</span><span data-vn-separator aria-label="Product column width"></span></th>
   <th scope="col" class="px-3"><div class="position-relative"><span class="d-block invisible px-3" aria-hidden="true">Protection</span><span id="prices-column-category" class="position-absolute top-0 start-0">Category</span></div><span data-vn-separator aria-label="Category column width"></span></th>
   <th scope="col" class="px-3 text-end"><button type="button" id="prices-column-price" class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none text-end" data-table-sort="price">Price</button> <span id="prices-required-price" class="small fw-normal text-body-secondary">(required)</span><span data-vn-separator aria-label="Price column width"></span></th>
   <th scope="col" class="px-3 text-end"><span id="prices-column-pack">Pack size</span> <span id="prices-required-pack" class="small fw-normal text-body-secondary">(required)</span><span data-vn-separator aria-label="Pack size column width"></span></th>
   <th scope="col" class="px-3"><button type="button" id="prices-column-effective" class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none" data-table-sort="effective">Effective</button> <span id="prices-required-effective" class="small fw-normal text-body-secondary">(required)</span><span data-vn-separator aria-label="Effective column width"></span></th>
   <th scope="col" class="text-end">On hand</th>
  </tr></thead><tbody></tbody>
  <tfoot data-price-empty class="border-top-0" hidden><tr><td colspan="7" class="border-0 px-3 py-0">
  <div class="d-flex flex-column align-items-center text-center py-5">
   <span class="fs-1 lh-1 mb-2 text-body-secondary" aria-hidden="true">${ICONS.funnel ?? ''}</span>
   <h2 class="h6 mb-1">No products match this search</h2>
   <p class="small text-body-secondary mb-3">Clear the search to see every product. Unsaved changes stay.</p>
   <button type="button" class="btn btn-sm btn-outline-secondary" data-price-clear>Clear search</button>
  </div>
  </td></tr></tfoot></table>
 </div>
</form>
<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 gap-sm-3 mt-3">
 <div class="col-12 col-sm-auto d-flex align-items-center gap-2 text-nowrap"><label for="prices-limit">Rows per page</label><select id="prices-limit" class="form-select form-select-sm w-auto" autocomplete="off" data-table-limit><option value="5">5</option><option value="10">10</option></select></div>
 <span class="position-relative small text-body-secondary"><span class="invisible" aria-hidden="true">1–8 of 8 products · Page 1</span><output class="position-absolute top-0 start-0 w-100 h-100" data-table-range></output></span>
 <nav aria-label="Product pages"><ul class="pagination pagination-sm mb-0">
  <li class="page-item"><button type="button" class="page-link" form="prices-form" data-table-move="previous">Previous</button></li>
  <li class="page-item"><button type="button" class="page-link" form="prices-form" data-table-move="next">Next</button></li>
 </ul></nav>
</div>`

/**
 * Holds one product row of the price list: the SKU row header with its Unsaved badge, the flush
 * controls, and the quantity on hand.
 *
 * @remarks
 * Every control carries `autocomplete="off"` and an `aria-labelledby` that names its column header
 * and, for a required column, the header's "(required)" span; `renderPriceRow` appends the row's SKU
 * span to it and names the control `SKU.COLUMN`. The badge stays rendered and `invisible` while its
 * row is clean, so the SKU column keeps one width. Price and Pack size end-align their text, and Pack
 * size takes `step="any"`, so the whole-number rule words its own refusal.
 */
export const PRICE_ROW_TEMPLATE = `<th scope="row" class="text-nowrap"><span data-price-sku></span> <span class="badge rounded-pill border bg-warning-subtle text-warning-emphasis border-warning-subtle invisible" data-price-unsaved>Unsaved</span></th><td class="px-1 py-1"><input type="text" class="form-control form-control-flush" autocomplete="off" aria-labelledby="prices-column-name prices-required-name" data-price-cell="name"></td><td class="px-1 py-1"><select class="form-select form-control-flush" autocomplete="off" aria-labelledby="prices-column-category" data-price-cell="category"></select></td><td class="px-1 py-1"><input type="text" inputmode="decimal" class="form-control form-control-flush text-end" autocomplete="off" aria-labelledby="prices-column-price prices-required-price" data-price-cell="price"></td><td class="px-1 py-1"><input type="number" step="any" class="form-control form-control-flush text-end" autocomplete="off" aria-labelledby="prices-column-pack prices-required-pack" data-price-cell="pack"></td><td class="px-1 py-1"><input type="date" class="form-control form-control-flush" autocomplete="off" aria-labelledby="prices-column-effective prices-required-effective" data-price-cell="effective"></td><td class="text-end" data-price-stock></td>`

/**
 * Holds the Files window: the intake band, the pane bar, and the splitter frame with the file list
 * and the inspector.
 *
 * @remarks
 * The whole window is the Intake host, a `card`, and carries no background utility, because a
 * `bg-*` utility's important declaration would suppress the composable's over tint. The band is the
 * card's header, whose translucent paint lets that tint show through, so a file drag tints the band
 * with the rest of the window. The pane bar sits outside the collapsing pane, so Hide list and Show
 * list stay reachable. It holds Hide list and Reset, then the List size group at its trailing edge,
 * in the order Tab reaches them: the group is the one part that wraps to a second row where the bar
 * is too narrow for all four, as at 320 px, so Reset never wraps alone. The polite Files status
 * takes the band's last row and stays the template's one `output`; it shares one grid cell with an
 * `invisible` alert-shaped sizer that holds the longest refusal, so a count and a refusal leave the
 * window at one height from lg. Narrow panes take their natural height and scroll with the page.
 */
export const FILES_TEMPLATE = `
<div class="card svh-lg-75" data-vn-intake="files-input">
 <div class="card-header p-3 flex-shrink-0">
  <div class="row g-3 align-items-center">
   <div class="col-12 col-md-7 col-xl-8">
    <label class="form-label h6 mb-1" for="files-input">Add files</label>
    <p id="files-help" class="small text-body-secondary mb-0">Drop files on this window or choose them. PDF, PNG, JPEG, or plain text, up to 5 MiB each, 5 at a time, and 10 in all.</p>
   </div>
   <div class="col-12 col-md-5 col-xl-4"><input class="form-control" id="files-input" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt,application/pdf,image/png,image/jpeg,text/plain" multiple aria-describedby="files-help"></div>
   <div class="col-12"><div class="tab-content level">
    <div class="tab-pane alert py-2 small mb-0 d-none d-lg-flex align-items-center gap-2 invisible" aria-hidden="true"><span class="flex-shrink-0">${ICONS['exclamation-octagon-fill'] ?? ''}</span><ul class="list-unstyled mb-0"><li>No files added. Hold up to 10 files on this page. Remove files or Reset to make room.</li><li>A refusal of a second file reads on its own row.</li></ul></div>
    <output aria-label="Files status" class="tab-pane active align-self-start py-2 small text-body-secondary" aria-live="polite">No files added.</output>
   </div></div>
  </div>
 </div>
 <div class="d-flex flex-wrap flex-shrink-0 align-items-center gap-2 px-3 py-2 border-bottom" role="group" aria-label="Panes">
  <button type="button" class="btn btn-sm btn-outline-secondary" data-files-collapse aria-controls="files-primary" aria-expanded="true">Hide list</button>
  <button type="button" class="btn btn-sm btn-link" data-vn-confirm data-files-reset>Reset</button>
  <div class="col-12 col-sm-auto d-flex gap-2 ms-sm-auto" role="group" aria-label="List size">
   <button type="button" class="btn btn-sm btn-outline-secondary flex-fill flex-sm-grow-0" data-files-smaller>Smaller list</button>
   <button type="button" class="btn btn-sm btn-outline-secondary flex-fill flex-sm-grow-0" data-files-larger>Larger list</button>
  </div>
 </div>
 <div class="flex-grow-1 min-h-0 d-flex flex-column" data-files-frame><div class="flex-grow-1 min-h-0" data-vn-splitter>
  <div id="files-primary" data-vn-pane="primary"><section class="h-100 overflow-auto p-3 text-break d-flex flex-column" aria-label="File list">
   <div class="d-flex align-items-baseline justify-content-between gap-2 mb-3"><h2 class="h6 mb-0">Your files</h2><span class="badge rounded-pill text-bg-secondary" data-files-count>0 files</span></div>
   <div class="flex-grow-1" data-files-empty>
    <div class="d-flex flex-column align-items-center justify-content-center text-center py-5 h-100"><div>
    <span class="d-block fs-1 lh-1 mb-2 text-body-secondary" aria-hidden="true">${ICONS['folder2-open'] ?? ''}</span>
    <h3 class="h6 mb-1">No files yet</h3>
    <p class="small text-body-secondary mb-0">Choose Add files to get started.</p>
    </div></div>
   </div>
   <ul class="list-group mb-0" data-files-list></ul>
  </section></div>
  <div data-vn-separator aria-label="File list size"></div>
  <div data-vn-pane="secondary"><section class="h-100 overflow-auto p-3 text-break d-flex flex-column" aria-label="File details"><h2 class="h6 mb-3">File details</h2><div data-files-details class="flex-grow-1"></div></section></div>
 </div></div>
</div>`

/**
 * Holds retained row controls whose labels are filled from record values.
 *
 * @remarks
 * The status is a `badge` that `renderRecordRow` tones, and the styles sheet ends Details in a
 * chevron that turns with the row's `aria-expanded`.
 */
export const RECORD_ROW_TEMPLATE = `<td><input type="checkbox" class="form-check-input" data-table-select></td><th scope="row"><span class="d-block text-nowrap" data-record-cell="title"></span><span class="d-block small fw-normal text-body-secondary" data-record-cell="id"></span></th><td data-record-cell="owner"></td><td><span class="badge rounded-pill border" data-record-cell="status"></span></td><td class="text-nowrap" data-record-cell="updated"></td><td class="text-end" data-record-cell="effort"></td><td><button type="button" class="btn btn-sm btn-outline-secondary text-nowrap" data-table-expand>Details</button></td>`

/**
 * Holds the unknown-destination page in the reference index's chrome, with its recovery links.
 *
 * @remarks
 * Go to Overview is the primary action and Browse the reference the secondary one.
 */
export const MISSING_TEMPLATE = `<section id="missing" aria-labelledby="missing-title"><p class="d-flex align-items-center gap-2 small fw-semibold text-body-secondary mb-2">${ICONS['layers-half'] ?? ''}Reference</p><h1 id="missing-title" class="h2 fw-semibold mb-2">Destination not found</h1><div class="row"><div class="col-lg-8"><p class="text-body-secondary mb-4">This address does not match an example or a reference page.</p></div></div><div class="d-flex flex-wrap gap-2"><a class="btn btn-primary" href="#overview">Go to Overview</a><a class="btn btn-secondary" href="#reference">Browse the reference</a></div></section>`
