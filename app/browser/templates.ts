import arrowLeftRight from 'bootstrap-icons/icons/arrow-left-right.svg?raw'
import arrowRight from 'bootstrap-icons/icons/arrow-right.svg?raw'
import bell from 'bootstrap-icons/icons/bell.svg?raw'
import boxSeam from 'bootstrap-icons/icons/box-seam.svg?raw'
import boxes from 'bootstrap-icons/icons/boxes.svg?raw'
import braces from 'bootstrap-icons/icons/braces.svg?raw'
import calendarEvent from 'bootstrap-icons/icons/calendar-event.svg?raw'
import checkCircleFill from 'bootstrap-icons/icons/check-circle-fill.svg?raw'
import clockHistory from 'bootstrap-icons/icons/clock-history.svg?raw'
import cpu from 'bootstrap-icons/icons/cpu.svg?raw'
import deviceSsd from 'bootstrap-icons/icons/device-ssd.svg?raw'
import diagram3 from 'bootstrap-icons/icons/diagram-3.svg?raw'
import download from 'bootstrap-icons/icons/download.svg?raw'
import envelope from 'bootstrap-icons/icons/envelope.svg?raw'
import exclamationTriangleFill from 'bootstrap-icons/icons/exclamation-triangle-fill.svg?raw'
import fileEarmarkText from 'bootstrap-icons/icons/file-earmark-text.svg?raw'
import folder2Open from 'bootstrap-icons/icons/folder2-open.svg?raw'
import gear from 'bootstrap-icons/icons/gear.svg?raw'
import gripVertical from 'bootstrap-icons/icons/grip-vertical.svg?raw'
import grid1x2 from 'bootstrap-icons/icons/grid-1x2.svg?raw'
import house from 'bootstrap-icons/icons/house.svg?raw'
import inbox from 'bootstrap-icons/icons/inbox.svg?raw'
import infoCircleFill from 'bootstrap-icons/icons/info-circle-fill.svg?raw'
import journalText from 'bootstrap-icons/icons/journal-text.svg?raw'
import kanban from 'bootstrap-icons/icons/kanban.svg?raw'
import layersHalf from 'bootstrap-icons/icons/layers-half.svg?raw'
import layoutSplit from 'bootstrap-icons/icons/layout-split.svg?raw'
import lightningCharge from 'bootstrap-icons/icons/lightning-charge.svg?raw'
import plusLg from 'bootstrap-icons/icons/plus-lg.svg?raw'
import puzzle from 'bootstrap-icons/icons/puzzle.svg?raw'
import search from 'bootstrap-icons/icons/search.svg?raw'
import sliders from 'bootstrap-icons/icons/sliders.svg?raw'
import starFill from 'bootstrap-icons/icons/star-fill.svg?raw'
import table from 'bootstrap-icons/icons/table.svg?raw'
import uiChecks from 'bootstrap-icons/icons/ui-checks.svg?raw'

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
			'arrow-left-right': arrowLeftRight,
			'arrow-right': arrowRight,
			bell,
			'box-seam': boxSeam,
			boxes,
			braces,
			'calendar-event': calendarEvent,
			'check-circle-fill': checkCircleFill,
			'clock-history': clockHistory,
			cpu,
			'device-ssd': deviceSsd,
			'diagram-3': diagram3,
			download,
			envelope,
			'exclamation-triangle-fill': exclamationTriangleFill,
			'file-earmark-text': fileEarmarkText,
			'folder2-open': folder2Open,
			gear,
			'grid-1x2': grid1x2,
			'grip-vertical': gripVertical,
			house,
			inbox,
			'info-circle-fill': infoCircleFill,
			'journal-text': journalText,
			kanban,
			'layers-half': layersHalf,
			'layout-split': layoutSplit,
			'lightning-charge': lightningCharge,
			'plus-lg': plusLg,
			puzzle,
			search,
			sliders,
			'star-fill': starFill,
			table,
			'ui-checks': uiChecks,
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
 * The selection summary, Clear selection, and Add card share the toolbar; the help paragraph that
 * every column and checkbox names in `aria-describedby` and the polite Board status follow it,
 * before the columns `Board` renders into `[data-board-columns]`.
 */
export const BOARD_TEMPLATE = `
<div class="d-flex flex-wrap align-items-center gap-2 mb-2">
 <span class="small me-auto" data-board-selection aria-live="polite">No cards selected.</span>
 <button type="button" class="btn btn-outline-secondary" data-board-clear disabled>Clear selection</button>
 <button type="button" class="btn btn-primary d-inline-flex align-items-center gap-2" data-board-add>${ICONS['plus-lg'] ?? ''}Add card</button>
</div>
<p id="board-help" class="small text-body-secondary workbench-reading mb-2">Select cards in one stage to move them together. Drag a card's Move handle, press <kbd>Alt</kbd> + an arrow key on it, or use its buttons. An unselected card moves alone.</p>
<output aria-label="Board status" class="d-block small mb-3" aria-live="polite">Board ready.</output>
<div class="row g-3" data-board-columns></div>
<div class="modal fade" id="board-editor" tabindex="-1" aria-labelledby="board-editor-title">
 <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
  <div class="modal-header"><h4 class="modal-title fs-5" id="board-editor-title">Add card</h4><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close card editor"></button></div>
  <form aria-label="Card editor" novalidate>
   <div class="modal-body">
    <div class="mb-3"><label class="form-label" for="board-card-title">Card title</label><input class="form-control" id="board-card-title" name="title" maxlength="120" required aria-describedby="board-error"><div id="board-error" class="invalid-feedback">Enter a card title.</div></div>
    <div><label class="form-label" for="board-notes">Notes</label><textarea class="form-control" id="board-notes" name="notes" rows="4" maxlength="800"></textarea></div>
   </div>
   <div class="modal-footer"><button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancel</button><button type="submit" class="btn btn-primary">Save card</button></div>
  </form>
 </div></div>
</div>`
/**
 * Holds the records example's toolbar, bulk strip, native table, and pager.
 *
 * @remarks
 * Search, the status filter, Clear filters, and Reset example share the toolbar. The polite Records
 * status ends the bulk strip beside the actions it reports, and stays the template's one `output`.
 */
export const RECORDS_TEMPLATE = `
<div class="row g-2 align-items-end mb-3">
 <div class="col-12 col-md"><label for="records-search" class="form-label">Find by title</label><div class="input-group"><span class="input-group-text">${ICONS.search ?? ''}</span><input id="records-search" type="search" class="form-control"></div></div>
 <div class="col-6 col-sm col-md-auto"><label for="records-status" class="form-label">Status</label><select id="records-status" class="form-select"><option value="">All statuses</option><option>Open</option><option>In progress</option><option>Reviewed</option></select></div>
 <div class="col-auto"><button type="button" class="btn btn-outline-secondary" data-record-clear>Clear filters</button></div>
 <div class="col-auto ms-md-auto"><button type="button" class="btn btn-outline-secondary" data-record-reset>Reset example</button></div>
</div>
<div class="records-bulk d-flex flex-wrap align-items-center gap-2 gap-md-3 bg-body-tertiary border rounded-3 p-2 p-md-3 mb-2 mb-md-3">
 <div class="d-flex flex-wrap align-items-center gap-1 gap-md-3">
  <label class="form-check mb-0"><input type="checkbox" class="form-check-input" data-table-page><span class="form-check-label">Select this page</span></label>
  <span data-record-selected class="small">0 selected across pages</span>
 </div>
 <div class="d-flex flex-wrap align-items-center gap-2 gap-md-3">
  <button type="button" class="btn btn-primary" data-record-review disabled>Mark selected reviewed</button>
  <button type="button" class="btn btn-outline-secondary" data-record-undo disabled>Undo review</button>
 </div>
 <output aria-label="Records status" class="small ms-lg-auto" aria-live="polite">Records ready.</output>
</div>
<p id="records-table-help" class="form-text d-xl-none mb-2">Scroll sideways to compare all columns.</p>
<div class="table-responsive border rounded-3" role="region" aria-label="Records comparison" aria-describedby="records-table-help" tabindex="0">
 <table class="table table-hover align-middle mb-0" data-vn-table><caption class="visually-hidden">Work records</caption><thead><tr>
  <th scope="col"><span class="visually-hidden">Selection</span></th>
  <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 fw-semibold link-body-emphasis text-decoration-none" data-table-sort="title">Title</button></th>
  <th scope="col">Owner</th><th scope="col">Status</th>
  <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 fw-semibold link-body-emphasis text-decoration-none" data-table-sort="updated">Updated</button></th>
  <th scope="col" class="text-end"><button type="button" class="btn btn-link btn-sm p-0 fw-semibold link-body-emphasis text-decoration-none" data-table-sort="effort">Effort</button></th><th scope="col">Details</th>
 </tr></thead><tbody></tbody></table>
</div>
<p data-record-empty class="bg-body-tertiary rounded p-3 mt-3" hidden>No records match these filters. Clear filters to restore the sample records.</p>
<div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
 <label class="d-flex align-items-center gap-2 text-nowrap flex-shrink-0">Rows per page<select class="form-select form-select-sm w-auto" data-record-limit><option value="5">5</option><option value="10">10</option></select></label>
 <span class="small" data-record-page></span>
 <div class="d-flex gap-2"><button type="button" class="btn btn-outline-secondary" data-record-previous>Previous</button><button type="button" class="btn btn-outline-secondary" data-record-next>Next</button></div>
</div>`

/**
 * Holds the local file intake, its status, the external pane controls, and the direct splitter
 * anatomy.
 *
 * @remarks
 * The polite Files status sits directly under the intake and stays the template's one `output`.
 */
export const FILES_TEMPLATE = `
<div class="border rounded-3 bg-body-tertiary p-3 p-lg-4 mb-3" data-vn-intake="files-input">
 <div class="d-flex gap-3">
  <span class="fs-3 lh-1 text-body-secondary flex-shrink-0">${ICONS['folder2-open'] ?? ''}</span>
  <div class="flex-grow-1">
   <label class="form-label fw-semibold" for="files-input">Add files</label>
   <input class="form-control" id="files-input" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt,application/pdf,image/png,image/jpeg,text/plain" multiple aria-describedby="files-help files-local">
   <p id="files-help" class="form-text mb-2">PDF, PNG, JPEG, or plain text. Up to 5 MiB per file and 5 files per batch. Drop files here or choose them with Add files.</p>
   <p id="files-local" class="small mb-0">Files stay on this page and are not uploaded. Reloading or resetting clears the list. Hold up to 10 files on this page.</p>
  </div>
 </div>
</div>
<output aria-label="Files status" class="d-block small mb-3" aria-live="polite">No files added.</output>
<div class="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="File workspace actions">
 <button type="button" class="btn btn-outline-secondary" data-files-smaller>Smaller list</button>
 <button type="button" class="btn btn-outline-secondary" data-files-larger>Larger list</button>
 <button type="button" class="btn btn-outline-secondary" data-files-collapse aria-controls="files-primary" aria-expanded="true">Hide list</button>
 <button type="button" class="btn btn-outline-secondary ms-sm-auto" data-files-reset>Reset files</button>
</div>
<div class="files-panes border rounded-3 bg-body" data-vn-splitter>
 <div id="files-primary" data-vn-pane="primary"><section class="files-content p-3" aria-label="File list">
  <div class="d-flex flex-wrap align-items-baseline justify-content-between gap-2 mb-3"><h2 class="h5 mb-0">Your files</h2><span class="small text-body-secondary" data-files-count>0 files</span></div>
  <p class="text-body-secondary" data-files-empty>No files added. Choose or drop files to start.</p><ul class="list-unstyled mb-0" data-files-list></ul>
 </section></div>
 <div data-vn-separator aria-label="File list size"></div>
 <div data-vn-pane="secondary"><section class="files-content p-3" aria-label="File details"><h2 class="h5 mb-3">File details</h2><div data-files-details><p class="text-body-secondary mb-0">Select a file to review its details.</p></div></section></div>
</div>`

/** Holds retained row controls whose labels are filled from record values. */
export const RECORD_ROW_TEMPLATE = `<td><input type="checkbox" class="form-check-input" data-table-select></td><th scope="row"><span class="d-block" data-record-cell="title"></span><span class="d-block small fw-normal text-body-secondary" data-record-cell="id"></span></th><td data-record-cell="owner"></td><td><span class="d-inline-block rounded-pill px-2 py-1 small text-nowrap" data-record-cell="status"></span></td><td class="text-nowrap" data-record-cell="updated"></td><td class="text-end" data-record-cell="effort"></td><td><button type="button" class="btn btn-sm btn-outline-secondary" data-table-expand>Details</button></td>`

/**
 * Holds the unknown-destination page in the reference index's chrome, with its recovery links.
 *
 * @remarks
 * Go to Overview is the primary action and Browse the reference the quiet outline one.
 */
export const MISSING_TEMPLATE = `<section id="missing" aria-labelledby="missing-title"><p class="d-flex align-items-center gap-2 small fw-semibold text-body-secondary mb-2">${ICONS['layers-half'] ?? ''}Reference</p><h1 id="missing-title" class="h2 fw-semibold mb-2">Destination not found</h1><p class="text-body-secondary workbench-reading mb-4">This address does not match an example or a reference page.</p><div class="d-flex flex-wrap gap-2"><a class="btn btn-primary" href="#overview">Go to Overview</a><a class="btn btn-outline-secondary" href="#reference">Browse the reference</a></div></section>`
