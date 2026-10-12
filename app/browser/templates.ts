import arrowLeftRight from 'bootstrap-icons/icons/arrow-left-right.svg?raw'
import arrowRight from 'bootstrap-icons/icons/arrow-right.svg?raw'
import bell from 'bootstrap-icons/icons/bell.svg?raw'
import boxSeam from 'bootstrap-icons/icons/box-seam.svg?raw'
import calendarEvent from 'bootstrap-icons/icons/calendar-event.svg?raw'
import checkCircleFill from 'bootstrap-icons/icons/check-circle-fill.svg?raw'
import download from 'bootstrap-icons/icons/download.svg?raw'
import envelope from 'bootstrap-icons/icons/envelope.svg?raw'
import exclamationTriangleFill from 'bootstrap-icons/icons/exclamation-triangle-fill.svg?raw'
import gear from 'bootstrap-icons/icons/gear.svg?raw'
import house from 'bootstrap-icons/icons/house.svg?raw'
import inbox from 'bootstrap-icons/icons/inbox.svg?raw'
import infoCircleFill from 'bootstrap-icons/icons/info-circle-fill.svg?raw'
import plusLg from 'bootstrap-icons/icons/plus-lg.svg?raw'
import search from 'bootstrap-icons/icons/search.svg?raw'
import starFill from 'bootstrap-icons/icons/star-fill.svg?raw'

/**
 * Maps each Bootstrap Icons name the showcase places to its inline `svg.bi` markup.
 *
 * @remarks
 * Each value is the installed `bootstrap-icons/icons/NAME.svg` file with its `bi bi-NAME` class
 * kept, its 16 pixel size replaced by `1em`, and `aria-hidden="true"` and `focusable="false"`
 * added, so the glyph follows the text size and stays out of the accessibility tree. Inline SVG
 * matches Bootstrap's own `.bi` selectors, such as `.icon-link > .bi`, without the icon font's
 * stylesheet.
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
			'calendar-event': calendarEvent,
			'check-circle-fill': checkCircleFill,
			download,
			envelope,
			'exclamation-triangle-fill': exclamationTriangleFill,
			gear,
			house,
			inbox,
			'info-circle-fill': infoCircleFill,
			'plus-lg': plusLg,
			search,
			'star-fill': starFill,
		}).map(([name, source]): readonly [string, string] => [
			name,
			source.replace(
				' width="16" height="16" ',
				' width="1em" height="1em" aria-hidden="true" focusable="false" ',
			),
		]),
	),
)
/** Holds the session board controls and Bootstrap edit dialog. */
export const BOARD_TEMPLATE = `
<div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
 <p class="small text-body-secondary mb-0">Sample board · changes last for this page session</p>
 <button type="button" class="btn btn-primary" data-board-add>Add card</button>
</div>
<p id="board-help" class="small text-body-secondary">Select cards in one stage to move them together. Selecting a card in another stage replaces the selection. Drag a selected card's handle, use Alt + arrow keys on it, or use its movement buttons. An unselected card moves alone.</p>
<div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
 <span class="small text-body-secondary" data-board-selection aria-live="polite">No cards selected.</span>
 <button type="button" class="btn btn-outline-secondary" data-board-clear disabled>Clear selection</button>
</div>
<div class="row g-3" data-board-columns></div>
<output aria-label="Board status" class="d-block small mt-3" aria-live="polite">Board ready.</output>
<p class="small mt-3 mb-0"><a href="#sortable-list">Explore sortable interactions</a></p>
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
/** Holds the records example's native table and external manager controls. */
export const RECORDS_TEMPLATE = `
<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"><p class="small text-body-secondary mb-0">Sample records · changes last for this page session</p><button type="button" class="btn btn-sm btn-outline-secondary" data-record-reset>Reset example</button></div>
<div class="row g-2 g-md-3 align-items-end mb-3">
 <div class="col-12 col-md"><label for="records-search" class="form-label">Find by title</label><input id="records-search" type="search" class="form-control"></div>
 <div class="col-auto col-sm-7 col-md-auto"><label for="records-status" class="form-label">Status</label><select id="records-status" class="form-select"><option value="">All statuses</option><option>Open</option><option>In progress</option><option>Reviewed</option></select></div>
 <div class="col-auto"><button type="button" class="btn btn-outline-secondary" data-record-clear>Clear filters</button></div>
</div>
<div class="records-bulk d-flex flex-wrap align-items-center gap-2 gap-md-3 bg-body-tertiary border rounded p-3 mb-3">
 <div class="d-flex flex-wrap align-items-center gap-1 gap-md-3">
  <label class="form-check mb-0"><input type="checkbox" class="form-check-input" data-table-page><span class="form-check-label">Select this page</span></label>
  <span data-record-selected class="small">0 selected across pages</span>
 </div>
 <div class="d-flex flex-wrap align-items-center gap-2 gap-md-3">
  <button type="button" class="btn btn-primary" data-record-review disabled>Mark selected reviewed</button>
  <button type="button" class="btn btn-outline-secondary" data-record-undo disabled>Undo review</button>
 </div>
</div>
<p id="records-table-help" class="form-text d-xl-none mb-2">Scroll sideways to compare all columns.</p>
<div class="table-responsive border rounded" role="region" aria-label="Records comparison" aria-describedby="records-table-help" tabindex="0">
 <table class="table table-hover align-middle mb-0" data-vn-table><caption class="visually-hidden">Work records</caption><thead><tr>
  <th scope="col"><span class="visually-hidden">Selection</span></th>
  <th scope="col"><button type="button" class="btn btn-sm btn-outline-secondary" data-table-sort="title">Title</button></th>
  <th scope="col">Owner</th><th scope="col">Status</th>
  <th scope="col"><button type="button" class="btn btn-sm btn-outline-secondary" data-table-sort="updated">Updated</button></th>
  <th scope="col" class="text-end"><button type="button" class="btn btn-sm btn-outline-secondary" data-table-sort="effort">Effort</button></th><th scope="col">Details</th>
 </tr></thead><tbody></tbody></table>
</div>
<p data-record-empty class="bg-body-tertiary rounded p-3 mt-3" hidden>No records match these filters. Clear filters to restore the sample records.</p>
<div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
 <label class="d-flex align-items-center gap-2 text-nowrap flex-shrink-0">Rows per page<select class="form-select form-select-sm w-auto" data-record-limit><option value="5">5</option><option value="10">10</option></select></label>
 <span class="small" data-record-page></span>
 <div class="d-flex gap-2"><button type="button" class="btn btn-outline-secondary" data-record-previous>Previous</button><button type="button" class="btn btn-outline-secondary" data-record-next>Next</button></div>
</div>
<output aria-label="Records status" class="d-block small mt-3" aria-live="polite">Records ready.</output>
<p class="small mt-3 mb-0"><a href="#tables">Explore table components</a></p>`

/** Holds the local file intake, external pane controls, and direct splitter anatomy. */
export const FILES_TEMPLATE = `
<div class="border rounded bg-body-tertiary p-3 mb-3" data-vn-intake="files-input">
 <label class="form-label fw-semibold" for="files-input">Add files</label>
 <input class="form-control" id="files-input" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt,application/pdf,image/png,image/jpeg,text/plain" multiple aria-describedby="files-help files-local">
 <p id="files-help" class="form-text mb-2">PDF, PNG, JPEG, or plain text. Up to 5 MiB per file and 5 files per batch. Drop files here or choose them with Add files.</p>
 <p id="files-local" class="small mb-0">Files stay on this page and are not uploaded. Reloading or resetting clears the list. Hold up to 10 files on this page.</p>
</div>
<div class="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="File workspace actions">
 <button type="button" class="btn btn-outline-secondary" data-files-smaller>Smaller list</button>
 <button type="button" class="btn btn-outline-secondary" data-files-larger>Larger list</button>
 <button type="button" class="btn btn-outline-secondary" data-files-collapse aria-controls="files-primary" aria-expanded="true">Hide list</button>
 <button type="button" class="btn btn-outline-secondary" data-files-reset>Reset files</button>
</div>
<div class="files-panes border rounded bg-body" data-vn-splitter>
 <div id="files-primary" data-vn-pane="primary"><section class="files-content p-3" aria-label="File list">
  <div class="d-flex flex-wrap align-items-baseline justify-content-between gap-2 mb-3"><h2 class="h5 mb-0">Your files</h2><span class="small text-body-secondary" data-files-count>0 files</span></div>
  <p class="text-body-secondary" data-files-empty>No files added. Choose or drop files to start.</p><ul class="list-unstyled mb-0" data-files-list></ul>
 </section></div>
 <div data-vn-separator aria-label="File list size"></div>
 <div data-vn-pane="secondary"><section class="files-content p-3" aria-label="File details"><h2 class="h5 mb-3">File details</h2><div data-files-details><p class="text-body-secondary mb-0">Select a file to review its details.</p></div></section></div>
</div>
<output aria-label="Files status" class="d-block small mt-3" aria-live="polite">No files added.</output>`

/** Holds retained row controls whose labels are filled from record values. */
export const RECORD_ROW_TEMPLATE = `<td><input type="checkbox" class="form-check-input" data-table-select></td><th scope="row"><span class="d-block" data-record-cell="title"></span><span class="d-block small fw-normal text-body-secondary" data-record-cell="id"></span></th><td data-record-cell="owner"></td><td><span class="d-inline-block rounded-pill px-2 py-1 small text-nowrap" data-record-cell="status"></span></td><td class="text-nowrap" data-record-cell="updated"></td><td class="text-end" data-record-cell="effort"></td><td><button type="button" class="btn btn-sm btn-outline-secondary" data-table-expand>Details</button></td>`

/** Holds the typographic opening and its working destination links. */
export const OVERVIEW_TEMPLATE = `<div class="row g-4 align-items-end"><div class="col-12 col-lg-8"><p class="fw-semibold mb-3">Veneer / Bootstrap, working together</p><h1 id="overview-title" class="display-2 fw-bold lh-1 mb-0">Bootstrap.<br>Put to work.</h1></div><div class="col-12 col-lg-4"><p class="lead mb-4">Move a card. Save a preference. Review the work. See familiar components in action.</p><div class="d-flex flex-wrap gap-2"><a class="btn btn-light" href="#board">Try the board</a><a class="btn btn-outline-light" href="#reference">Browse reference</a></div></div></div>`

/** Holds the reference index introduction. */
export const REFERENCE_TEMPLATE = `<section id="reference" aria-labelledby="reference-title"><p class="small text-body-secondary fw-semibold mb-2">COMPONENTS & UTILITIES</p><h1 id="reference-title" class="h2 fw-semibold mb-3">Find the part you need</h1><p class="workbench-reading lead mb-4">Inspect the components, compare the utilities, and try the interactions. Each reference keeps its Bootstrap anatomy.</p></section>`

/** Holds unknown-destination recovery links. */
export const MISSING_TEMPLATE = `<section id="missing" aria-labelledby="missing-title"><h1 id="missing-title" class="h2 mb-3">Destination not found</h1><p>This address does not match an example or reference section.</p><div class="d-flex flex-wrap gap-3"><a href="#overview">Go to Overview</a><a href="#reference">Browse reference</a></div></section>`
