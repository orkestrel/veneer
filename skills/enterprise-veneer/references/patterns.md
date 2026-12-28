# Patterns

## Write copy

- Word a button as a verb, `Save`, or as the part that it opens, `Filters`: `screen.md` § Write a button.
- Write a caption, a lead, or a help line as one short sentence of plain words. Leave it out where the part names itself.
- Refuse the name of an engine, a class, or a code in words that the reader sees.
- Write the noun beside each count, and the singular for one: `1 shipment`, `3 shipments`.
- End the label of a required field with `(required)`.
- On a page that failed, write what happened in the `h1`, the next step in one sentence, and one `btn btn-primary` that leads out. Put the error code last, with the copy button of `screen.md` § Build the frame.

## Report a result

| Result                                      | Take                                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| A button changed one thing                  | An `output` in the row of the button: `screen.md` § Report without a jump                                      |
| A filter, a sort, or a bulk action ran      | One `role="status"` line in the region that changed                                                            |
| The line must stand out                     | `data-vn-tone="KEY"` on the line while it speaks and `secondary` at rest, with a `status-dot` before the words |
| A value was copied                          | The button itself: `engines-platform.md` § VeneerCopier                                                        |
| The part that held the button left the page | A toast: `engines-components.md` § VeneerToaster                                                               |
| The reader can take the change back         | A toast with an `Undo` button beside the words                                                                 |
| Work runs                                   | `aria-busy="true"` and a `spinner-border spinner-border-sm` in the button; what runs, in the `status` line     |
| A field was refused                         | The words under the field: § Save a form                                                                       |
| An action failed, and the reader must act   | `alert alert-danger` with `role="alert"`, a glyph, and the button that recovers, where the work stopped        |
| No row matches                              | In the place of the rows: an `h2 class="h6"`, one sentence, and a `Clear` button                               |

- Report each result in one place.
- Keep the `output` and the `status` line in the page from the start, and change their words alone.
- On a line that must stand out, write `rounded-2 small px-2 py-1` from the start and change `data-vn-tone` with the words: the attribute paints the words, the fill, and a `status-dot` with no key inside the line, and `secondary` leaves the fill out. Refuse `bg-KEY-subtle`, `text-KEY-emphasis`, and `status-dot-KEY` on that line.
- Write a result as a sentence with its object: `3 shipments delivered.` Name what was left out: `2 are locked and stay open.`
- Write a failure as one line with what failed, what stands, and the next step: `The rates did not save. Your changes are still here. Try again.`
- At the next edit, clear the words of the last result.

## Confirm a destructive action

| Loss                                                    | Take                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| None: the reader can take the action back               | One press, and a toast with `Undo`                                               |
| Small, and the word on the button names it              | Two presses: `engines-components.md` § VeneerConfirm                             |
| One sentence must say what is lost                      | A question in the place of the button                                            |
| A list, a cost, or a second choice stands in the answer | `modal` with `role="alertdialog"`, `aria-describedby`, and the focus on `Cancel` |

- Refuse a dialog where two presses or an `Undo` serve.
- Where a button stands beside the gated one, write `data-vn-confirm-kept` on the gated one: the armed word then moves no neighbor.
- Under `data-vn-confirm-kept`, write an `id` on the button, put its `status` line in an `output` whose `for` names that `id`, paint the line by § Report a result, and pass the sentence in `describe`: `describe: () => 'Press Discard again to drop your changes.'` The engine then puts `btn-danger` in the place of the variant class of the button, writes the sentence in the `output` and `warning` in the `data-vn-tone` around it, and puts all three back before `disarm.vn.confirm` and before the second press acts. Refuse a class swap, and a write of that sentence or that tone, in `arm.vn.confirm` and `disarm.vn.confirm`. Write the result of the action in the `click` of the button, which runs after the engine put the line back.
- Where the action can have nothing to lose, pass `when`: `when: () => model.dirty`.
- For a question, put the button and the question in the two `tab-pane` of one `tab-content level`. Write `role="alertdialog"` and `aria-labelledby` on the question, with the verb and `Cancel` as its buttons. Move `active` to it, focus `Cancel`, take Escape as `Cancel`, and return the focus to the button.
- After a removal, focus the next row, then the row before it, then the button that adds one.

## Save a form

| State    | Buttons                                         | Words                                                                                  |
| -------- | ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| Clean    | `Save` and `Discard` with `disabled`            | `No unsaved changes.`                                                                  |
| Changed  | Both on                                         | `3 unsaved changes.`                                                                   |
| Refused  | Both on; the focus in the first refused field   | A line under each refused field, and the `summary` over the first field                |
| Saving   | `Save` with `aria-busy="true"` and a spinner    | `Saving.`                                                                              |
| Saved    | As Clean, or as Changed after an edit meanwhile | `Saved 3 changes.`                                                                     |
| Failed   | Both on                                         | An `alert alert-danger` over the first field, with `Retry`                             |
| Conflict | Both on                                         | An `alert alert-warning` over the first field, with `Reload` that asks for two presses |

- Bind the form, save it, and end each submission by the rules of `engines-forms.md` § VeneerForm. Where the engine read the markup, take `model` from `createVeneerForm(form).document`.
- In `on: { render: () => {} }`, read Clean and Changed from `model.dirty`, and count the changes by `extractChanges(model.values, model.baseline).size` of `@orkestrel/form`.
- While a save runs, leave the fields open. Say `Saved` only after `model.accept(receipt)` returned `true`.
- Put `Save`, then `Discard`, then the `status` line after the last field, in a `card-footer` or a `modal-footer`. On a button outside the form, write `form="FORM_ID"` with the `id` of the form.
- Write `type="reset"` on `Discard`, and gate it by § Confirm a destructive action.
- Before you write `disabled` on a button that holds the focus, move the focus to the last edited field.
- Put the message of a field after its control and before its help line.
- Write `autocomplete` on each `input`, `select`, and `textarea` that takes text or a choice: the token of the reader's own data, such as `email`, or `off` on a search, a filter, and a value of the product.
- In a `modal` or an `offcanvas`, guard the draft by the rule of `engines-components.md` § VeneerConfirm, with `when: () => model.dirty`. Call `model.clear()` in the `click` of `Cancel`: the second press closes the dialog itself. After a save, call `hide()` only after `model.accept(receipt)` returned `true`.
- Before your own router leaves a form whose `model.dirty` reads `true`, ask: the engine guards the unload of the page alone.
- To keep a draft over a reload, write `JSON.stringify(model.values)` in `localStorage` on the form's `input` and `change`, and say `Draft saved.` in the `status` line. After the bind, call `model.fill(values)` with the stored object: `model.dirty` then reads `true`. Remove the draft after a save and on `Discard`.
- In a form without `VeneerForm`, write the stored values into the fields before you construct an engine on them.

## Edit rows in place

```html
<form class="card" aria-label="Rates">
	<div class="table-responsive max-svh-lg-50">
		<table class="table align-middle mb-0" data-vn-table aria-label="Rates">
			<thead class="text-nowrap">
				<tr>
					<th scope="col" class="w-100">Lane</th>
					<th scope="col" class="px-3">Rate (required)</th>
				</tr>
			</thead>
			<tbody></tbody>
		</table>
	</div>
	<template>
		<th scope="row" class="text-nowrap"></th>
		<td class="p-1">
			<input class="form-control form-control-flush" type="number" step="any" autocomplete="off" />
		</td>
	</template>
	<div class="card-footer d-flex align-items-center gap-2">
		<button type="submit" class="btn btn-primary">Save</button>
		<button type="reset" class="btn btn-body">Discard</button>
		<output
			class="d-flex align-items-center flex-grow-1 min-w-0 min-lh-2 small"
			aria-label="Save result"
		></output>
	</div>
</form>
```

```ts
import type { FormInterface, FormSubmission } from '@orkestrel/form'
import type { GridInterface } from '@orkestrel/table'
import { createVeneerForm, createVeneerTable } from '@orkestrel/veneer/browser'

export function bindRates(
	form: HTMLFormElement,
	model: FormInterface,
	grid: GridInterface,
	submit: (receipt: FormSubmission) => void,
): void {
	const table = form.querySelector('table')
	const cells = form.querySelector('template')
	if (table === null || cells === null) throw new Error('The form lacks a part')
	const names = model.schema.fields.map((field) => field.name)
	const feedback = new Map(names.map((name) => [name, document.createElement('div')]))
	createVeneerTable(table, grid, {
		binding: {
			row: (element, { lane }) => {
				if (element.cells.length > 0) return
				element.append(cells.content.cloneNode(true))
				const name = String(lane)
				const input = element.querySelector('input')
				element.querySelector('th')?.append(name)
				input?.setAttribute('name', name)
				input?.setAttribute('aria-label', `Rate, ${name}`)
				input?.after(feedback.get(name) ?? '')
			},
		},
	})
	createVeneerForm(form, {
		document: model,
		binding: { defer: true, feedback, on: { submit } },
	})
}
```

- Build `grid` from the saved rows, and `model` with one field for each cell that the reader edits. Name the field by the key of the row, and add the column where a row holds more fields: `R-12.rate`.
- Hold the pending cells in `model` and the saved ones in `grid`: an edit then outlasts a sort, a search, and a page.
- In `submit`, store the rows of the fields that `extractChanges(receipt.values, model.baseline)` names. Then call `grid.rows.update(rows)`, which takes one row or a list, and call `model.accept(receipt)` last.
- Where `grid.rows.update(rows)` returns `false` or throws, call `model.abort(receipt)`, and report the failure by § Report a result.
- Draw the controls of a row in the first call of `row` alone: the engine writes their values.
- Write `form-control-flush` beside `form-control` or `form-select`, and `min-w-max` on a select. Leave `data-vn-changed` to the engine, and count the changes in the `status` line.
- Put the search outside the form, and the pager inside it.
- To bring a refused cell back into view, pass `binding: { reveal: (name) => {} }`: empty the search, then call `grid.pagination.move(page)` with the page that `grid.pagination.locate(key)` returns.
- Where the list holds more than 512 such cells, edit in a form for each record: one model refuses more fields.

## Write a time

| The reader needs            | Write                                                                          |
| --------------------------- | ------------------------------------------------------------------------------ |
| The age                     | `Updated <time datetime="2027-01-11T10:00:00Z" data-vn-time>2027-01-11</time>` |
| The day                     | `<time datetime="2027-01-11">Jan 11, 2027</time>`                              |
| The moment                  | `<time datetime="2027-01-11T10:00:00Z">Jan 11, 2027, 10:00 UTC</time>`         |
| The length                  | `<time datetime="PT2H30M">2 h 30 min</time>`                                   |
| The time of day, as it runs | `<time data-vn-clock data-vn-clock-zone="Europe/Amsterdam"></time>`            |

- Take the age for events of the last days, and the day for a deadline, a booking, and a record.
- Leave the words of an age as the engine writes them, in lower case, and write the sentence around the `time`.
- Write no `datetime` and no words in a `data-vn-clock` host: the engine writes both. Leave `data-vn-clock-zone` out for the reader's own zone.
- Write every day of the product in one form, by one `Intl.DateTimeFormat`. Refuse `04/05/2027`.
- Name the zone beside a moment.

## Show a figure with its trend

```html
<div class="row row-cols-2 row-cols-xl-4 g-2">
	<div class="col">
		<div class="card h-100">
			<div class="card-body p-2 p-sm-3">
				<h3 class="h6 fw-normal text-body-secondary mb-0">Shipments</h3>
				<p class="fs-2 lh-sm fw-semibold font-tabular mb-1">128</p>
				<p class="lh-1 mb-0">
					<span
						class="badge bg-success-subtle text-success-emphasis d-inline-flex align-items-center gap-1"
					>
						<svg class="bi" width="1em" height="1em" fill="currentColor" aria-hidden="true">
							<use href="#arrow-up-right" />
						</svg>
						Up 4%
					</span>
				</p>
			</div>
		</div>
	</div>
</div>
```

| Change  | Icon               | Words         | Color                            |
| ------- | ------------------ | ------------- | -------------------------------- |
| It rose | `arrow-up-right`   | `Up 4%`       | `success` better, `danger` worse |
| It fell | `arrow-down-right` | `Down 12 pts` | `success` better, `danger` worse |
| It held | `dash`             | `No change`   | `secondary`                      |

- Write one `col` for each figure. Leave an odd last one at half the width.
- Carry the direction by the word and the icon, and the judgment by the color. Write `success` on a fall that is better: `Down 2` on exceptions.
- Refuse an empty badge: write `No change`.
- Keep the words of the badge in one line of a `col` at 320 px: `pts` for points.
- Where the figure has no earlier value, leave the badge out.
- Write the compared period one time, beside the heading of the set: `vs. yesterday`.

## Show formatted text

- Store formatted words as Markdown, and write `host.innerHTML = renderMarkdownHTML(parseMarkdown(text))` of `@orkestrel/markdown` in an element with `prose`: the call writes markup of the source as text.
- Where the column is wide, put `mw-measure` beside `prose`. Where an address can be long, put `text-break` beside it.
- Where the reader edits those words, load `renderMarkdownHTML(parseMarkdown(text))` through the `textarea` of `engines-forms.md` § VeneerEditor, and store `renderMarkdown(htmlToMarkdown(parseDocument(editor.value)))`, with `parseDocument` of `@orkestrel/html`: a task, the `start` of a list, and the language of a code block return as they left.

## Compose a screen

| Screen                   | Parts                                                                                                                                                                                                                                                                                                                                              | Rule                                                                                                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Board of cards in stages | A `card` for each stage; `createVeneerDrag` on its list, with `drag-primary`; a `Move` `dropdown` on each item, with the commands of the engine; `modal` for the fields                                                                                                                                                                            | Stack the stages, `col-12 col-lg-4`, and give each list a `data-vn-hint` for the time it is empty                                                                                                             |
| Settings                 | One `card`; a section with a `border-bottom` for each group: its name in `col-lg-4`, its fields in `col-lg-8`; `createVeneerForm`; `card-footer`                                                                                                                                                                                                   | Save all the groups by one `card-footer`                                                                                                                                                                      |
| Records                  | A search and a filter with `Clear`; a strip in `border rounded-3 bg-body` with `data-table-page`, the count, and the bulk buttons; `createVeneerTable`; `createVeneerResizer`; `pagination`                                                                                                                                                        | Scroll the table alone sideways: `text-nowrap` on its cells, and show a line of `small text-body-secondary` over it, `Swipe for more columns.`, while its `scrollWidth` passes its `clientWidth`              |
| Files                    | A `card` as the host of `createVeneerAttach`; `drop-zone` around the input; a `button` that opens the file, from `render`, in each row; `createVeneerSplitter` over the list and the details; `active` on the open file                                                                                                                            | Stack the list over the details by `screen.md` § Stack on a phone                                                                                                                                             |
| Workspace of documents   | A list with a search; one draft under `createVeneerForm`; a `modal` for a name; `createVeneerConfirm` on `Remove`                                                                                                                                                                                                                                  | Put the list before the draft, each at its own height                                                                                                                                                         |
| Dispatch                 | `offcanvas-lg offcanvas-start` with the views as `nav-pills`; the figures by § Show a figure with its trend; `createVeneerTable`; a `timeline` of events; `createVeneerConfirm` on `Resolve`; `createVeneerToaster` with `Undo`                                                                                                                    | Write the compared period one time, beside the heading, and rewrite the figures in place when the period changes                                                                                              |
| Mail                     | Folders in `offcanvas-lg offcanvas-start`; the list; the reader in `offcanvas-lg offcanvas-end`; a `modal` with `createVeneerTagger` for a message; `createVeneerToaster` with `Undo`                                                                                                                                                              | Keep the list in the page, open the reader over it, and return the focus to the message                                                                                                                       |
| Accounts                 | Stages as `nav-pills`; `createVeneerTable`; the record in `offcanvas offcanvas-end` with `nav-tabs`; a `modal` with `createVeneerForm` to edit                                                                                                                                                                                                     | Show the one table at every width by the rule of Records, and put the filters in `offcanvas-lg`                                                                                                               |
| Launch of a product      | `navbar navbar-expand-lg`; a claim beside a picture; `row-cols-fit` with `card-subgrid` for the plans; `carousel` with no `data-bs-ride`; `accordion`                                                                                                                                                                                              | Put the claim and one `btn btn-primary` before the picture, and close the menu after a press on a link in it                                                                                                  |
| Sign in                  | One `card` with `nav-tabs` and `tab-content level`; `createVeneerForm` on each form; `createVeneerPassword`; a `modal` over the page when a session ends                                                                                                                                                                                           | Hide the text of the panel beside the form, `d-none d-lg-block`, and stretch the main button by `d-grid`                                                                                                      |
| Article                  | `mw-measure` on the text; one `list-group` of its parts in `offcanvas-lg offcanvas-end` inside `sticky-lg-below`, under `createBootstrapScrollspy(article, { target: list, edges: true })`; a `d-lg-none` button that opens it, a list icon alone named `Contents`; a Popover for a note; `command="--copy"`; `command="--fullscreen"` on a figure | Create the drawer with `returnFocus: true`; on a press of a link in it, and on `hashchange`, call `hide()`; refuse `data-bs-dismiss` on a link, and a second list; scroll code and tables in their own region |

- Draw one element for a phone and a desktop. Refuse a second copy under `d-lg-none` or `d-md-none`.
- Write `btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none` on a sort button, with `text-start`, or with `text-end` over a column of figures.
- Write `position-relative` on a `table-responsive` whose table holds a `visually-hidden` label.
- Put a check box on `bg-body`, and refuse `bg-body-tertiary` under it.
- Say in words what a filter did to a selection: `3 selected, 1 hidden by the filter`.
- Answer a refused sign-in with one sentence for both fields, empty the password, and focus it.

## Offer a theme choice

```ts
import { createBootstrapButton } from '@orkestrel/veneer/browser'

export function choosePack(
	buttons: Iterable<HTMLButtonElement>,
	pack: string | undefined,
): boolean {
	const root = document.documentElement
	if (pack === undefined) root.removeAttribute('data-vn-theme')
	else root.setAttribute('data-vn-theme', pack)
	for (const button of buttons) createBootstrapButton(button).toggle(button.value === pack)
	try {
		if (pack === undefined) localStorage.removeItem('pack')
		else localStorage.setItem('pack', pack)
		return true
	} catch {
		return false
	}
}
```

- Offer the pack in a `btn-group` of its own, named `Theme`: `paint.md` § Pick a pack and a mode. Offer the mode by `engines-platform.md` § VeneerMode.
- Write one `button` for each pack that the page offers, with the pack as its `value` and `aria-pressed="false"`. Refuse `data-bs-toggle="button"` on it.
- In the `click` of a button, call `choosePack(buttons, button.value)`. Where `data-vn-theme` of `html` equals that `value`, call `choosePack(buttons, undefined)`.
- Refuse a write of `active` or `aria-pressed` of your own on these buttons: `toggle(on)` writes both.
- Store the pack and the mode under two keys, and remove the key of the pack with its attribute.
- Read each key in its own `try`, and set the pack in the script that starts the mode, before the page draws. Take a stored value only where it equals one that you offer.
- After the buttons stand, call `choosePack(buttons, pack)` one time with the pack in force.
- Where the browser refuses to store the choice, keep it on the page and say `This browser could not remember the choice.`
- Under `sm`, show each mode as an icon alone.

## Offer Go to

- Take `engines-lists.md` § VeneerPalette, with `data-vn-shortcut="k"`.
- Build its options from the list that draws the visible navigation. Refuse a place that Go to alone reaches.
- Open it from a search icon alone in the header, named `Go to`, at every width.
- Write the `data-vn-recent` group first, labeled `Recent`, and leave its options to the engine. Then write one group for each group of the navigation, in the same order. Label a group by `engines-lists.md` § VeneerListbox.
- Write each place as `a class="dropdown-item text-wrap ps-4"` with `role="option"`, its title alone, and no icon.
- Word the count by `describe`: `1 matching page`, `4 matching pages`, `No matching pages`.
- After a choice, focus the heading of the place, with `tabindex="-1"` on it. On a fresh load, move no focus.
- Where the page goes elsewhere while the palette is open, call `hide()` on the `modal` of the controller.
