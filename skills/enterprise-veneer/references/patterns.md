# Patterns

## Write copy

- Show one word on a button, an icon, or an icon before the word. The word is the verb, as in `Save`, or the part that opens, as in `Filters`.
- Write two words only where one word names nothing, or names two buttons side by side alike. Refuse three.
- Let the heading, the row, or the field beside a button name the object. Refuse the object in the button.
- Show an icon alone only in a toolbar, a row, an `input-group`, or a header, and only for close, menu, search, add, edit, remove, copy, download, upload, settings, more, filter, refresh, show, help, print, full screen, a color mode, or a direction. Write its name in `aria-label`, and the same name in `title`. Write `text-decoration-none` on an icon that is a link or a `btn-link`.
- Show the word on the main button of a page, a card, or a form.
- Where two buttons of a region show the same word, start each name with that word: `Copy<span class="visually-hidden"> link</span>`, or `aria-label="Remove manifest.pdf"` on an icon.
- Write a caption, a lead, or a help line as one short sentence of plain words. Leave it out where the part speaks for itself.
- Write the reader's words. Refuse the name of an engine, a class, or a code.
- Write the noun beside each count, and the singular for one: `1 shipment`, `3 shipments`.
- End the label of a required field with `(required)`.
- On a page that failed, write what happened in the `h1`, the next step in one sentence, and one `btn btn-primary` that leads out. Put the code last, with a `Copy` button.

## Report a result

| Result                                      | Take                                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| A button changed one thing                  | An empty `output class="small text-body-secondary"` directly after the button                              |
| A filter, a sort, or a bulk action ran      | One `role="status"` line in the region that changed                                                        |
| The line must stand out                     | `rounded px-2 py-2 bg-KEY-subtle text-KEY-emphasis` on the line, with a glyph before the words             |
| A value was copied                          | The button itself: `engines-platform.md` § VeneerCopier                                                    |
| The part that held the button left the page | A toast: `engines-components.md` § VeneerToaster                                                           |
| The reader can take the change back         | A toast with an `Undo` button beside the words                                                             |
| Work runs                                   | `aria-busy="true"` and a `spinner-border spinner-border-sm` in the button; what runs, in the `status` line |
| A field was refused                         | The words under the field: § Save a form                                                                   |
| An action failed, and the reader must act   | `alert alert-danger` with `role="alert"`, a glyph, and the button that recovers, where the work stopped    |
| No row matches                              | In the place of the rows: an `h2 class="h6"`, one sentence, and a `Clear` button                           |

- Report each result in one place.
- Keep the `output` and the `status` line in the page from the start, and change their words alone. Write `min-lh-1` or `min-lh-2` on a line that has content under it.
- Write a result as a sentence with its object: `3 shipments delivered.` Name what was left out: `2 are locked and stay open.`
- Write a failure as one line with what failed, what stands, and the next step: `The rates did not save. Your changes are still here. Try again.`
- Clear the words of the last result at the next edit.

## Confirm a destructive action

| Loss                                                    | Take                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| None: the reader can take the action back               | One press, and a toast with `Undo`                                               |
| Small, and the word on the button names it              | Two presses: `engines-components.md` § VeneerConfirm                             |
| One sentence must say what is lost                      | A question in the place of the button                                            |
| A list, a cost, or a second choice stands in the answer | `modal` with `role="alertdialog"`, `aria-describedby`, and the focus on `Cancel` |

- Refuse a dialog where two presses or an `Undo` serve.
- Write `data-vn-confirm-keep` where a button stands beside the gated one. On `arm.vn.confirm`, put `btn-danger` in the place of `btn-body` and write the `status` line: `Press Discard again to drop your changes.` On `disarm.vn.confirm`, undo both.
- Pass `when` where the action can have nothing to lose: `when: () => model.dirty`.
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

- Bind the form, save it, and end each submission by the rules of `engines-forms.md` § VeneerForm.
- Read Clean and Changed from `model.dirty`, and count the changes by `extractChanges(model.values, model.baseline).size` of `@orkestrel/form`. Do both in `on: { render: () => {} }`.
- Leave the fields open while a save runs. Say `Saved` only after `model.accept(receipt)` returned `true`.
- Put `Save`, then `Discard`, then the `status` line after the last field: a `card-footer` or a `modal-footer`. Write `form="FORM_ID"` on a button outside the form.
- Write `type="reset"` on `Discard`, and gate it by § Confirm a destructive action.
- Move the focus to the last edited field before you write `disabled` on the button that holds it.
- Put the message of a field after its control and before its help line.
- Write `autocomplete` on each `input`, `select`, and `textarea` that takes text or a choice: the token of the reader's own data, as `email`, or `off` on a search, a filter, and a value of the product.
- In a `modal`, listen to `hide.bs.modal` while `model.dirty` reads `true`: call `preventDefault()`, then `click()` on the gated `Cancel` where its `armed` reads `false`. On the second press, call `model.clear()`, then `hide()`.
- Ask before your own router leaves a form whose `model.dirty` reads `true`: the engine guards the unload of the page alone.

## Edit rows in place

```html
<form class="card" aria-label="Rates">
	<div class="table-responsive svh-lg-50">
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
	<div class="card-footer">
		<button type="submit" class="btn btn-primary">Save</button>
		<button type="reset" class="btn btn-body">Discard</button>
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
	createVeneerForm(form, model, { binding: { defer: true, feedback, on: { submit } } })
}
```

- Build `grid` from the saved rows, and `model` with one field for each cell that the reader edits. Name the field by the key of the row, and add the column where a row holds more fields: `R-12.rate`.
- Let `model` hold the pending cells and `grid` the saved ones: an edit then outlasts a sort, a search, and a page.
- In `submit`, store the rows of `extractChanges(receipt.values, model.baseline)`, the names of the changed fields. Then call `grid.rows.update(rows)`, and `model.accept(receipt)` last.
- Draw the controls of a row in the first call of `row` alone. The engine writes their values.
- Write `form-control-flush` beside `form-control` or `form-select`, and `min-w-max` on a select. Leave `data-vn-changed` to the engine, and count the changes in the `status` line.
- Put the search outside the form, and the pager inside it.
- Bring a refused cell back into view in `binding: { reveal: (name) => {} }`: empty the search, then call `grid.pagination.move(page)` with the page that `grid.pagination.locate(key)` returns.
- Edit in a form for each record where the list holds more than 512 such cells: one model refuses more fields.

## Write a time

| The reader needs | Write                                                                          |
| ---------------- | ------------------------------------------------------------------------------ |
| The age          | `Updated <time datetime="2027-01-11T10:00:00Z" data-vn-time>2027-01-11</time>` |
| The day          | `<time datetime="2027-01-11">Jan 11, 2027</time>`                              |
| The moment       | `<time datetime="2027-01-11T10:00:00Z">Jan 11, 2027, 10:00 UTC</time>`         |
| The length       | `<time datetime="PT2H30M">2 h 30 min</time>`                                   |

- Take the age for events of the last days, and the day for a deadline, a booking, and a record.
- Leave the words of an age as the engine writes them, in lower case, and write the sentence around the `time`.
- Write every day of the product in one form, by one `Intl.DateTimeFormat`. Refuse `04/05/2027`.
- Name the zone beside a moment.

## Compose a screen

| Screen                        | Parts                                                                                                                                                                                                                                | Rule                                                                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Board of cards in stages      | A `card` for each stage; `createVeneerDrag` on its list, with `drag-primary`; a `Move` `dropdown` on each item, with the commands of the engine; `modal` for the fields                                                              | Stack the stages, `col-12 col-lg-4`, and give each list a `data-vn-hint` for the time it is empty                                                                                                |
| Settings                      | One `card`; a section with a `border-bottom` for each group: its name in `col-lg-4`, its fields in `col-lg-8`; `createVeneerForm`; `card-footer`                                                                                     | Let the name of a group stand over its fields, and stack `Save` over `Discard` by `d-grid gap-2 d-sm-flex`                                                                                       |
| Records                       | A search and a filter with `Clear`; a strip in `border rounded-3 bg-body` with `data-table-page`, the count, and the bulk buttons; `createVeneerTable`; `createVeneerResizer`; `pagination`                                          | Scroll the table alone sideways: `text-nowrap` on its cells, and show a line of `small text-body-secondary` over it, `Swipe for more columns.`, while its `scrollWidth` passes its `clientWidth` |
| Prices                        | A search; the form of § Edit rows in place; `pagination` in that form                                                                                                                                                                | Write `d-flex flex-column flex-sm-row-reverse gap-2` on the `card-footer`, with the `status` line last                                                                                           |
| Files                         | A `card` as the host of `createVeneerIntake`; `drop-zone` around the input; `createVeneerSplitter` over the list and the details; `active` on the open file                                                                          | Stack the list over the details: write `data-vn-splitter` and construct the engine only while `matchMedia('(min-width: 768px)')` matches, with `d-none d-md-block` on the separator              |
| Workspace of documents        | A list with a search; one draft under `createVeneerForm`; a `modal` for a name; `createVeneerConfirm` on `Remove`                                                                                                                    | Put the list before the draft, each at its own height                                                                                                                                            |
| Dispatch, to watch and to act | `offcanvas-lg` with `nav-pills` for the views; a `card` for each figure, with its name and period; `createVeneerTable`; `createVeneerTime`; `createVeneerToaster`                                                                    | Put two figures in a line, `row row-cols-2 row-cols-xl-4 g-2`, and the views behind a `Views` button in the bar                                                                                  |
| Mail                          | Folders in `offcanvas-lg offcanvas-start`; the list; the reader in `offcanvas-lg offcanvas-end`; a `modal` with `createVeneerTagger` for a message; `createVeneerToaster` with `Undo`                                                | Keep the list in the page, open the reader over it, and return the focus to the message                                                                                                          |
| Accounts                      | Stages as `nav-pills`; `createVeneerTable`; the record in `offcanvas offcanvas-end` with `nav-tabs`; a `modal` with `createVeneerForm` to edit                                                                                       | Draw the page of rows as a `list-group d-md-none` from the same model, and put the filters in `offcanvas-md`                                                                                     |
| Launch of a product           | `navbar navbar-expand-lg`; a claim beside a picture; `row-cols-fit` with `card-subgrid` for the plans; `carousel` with no `data-bs-ride`; `accordion`                                                                                | Put the claim and one `btn btn-primary` before the picture, and close the menu after a press on a link in it                                                                                     |
| Sign in                       | One `card` with `nav-tabs` and `tab-content level`; `createVeneerForm` on each form; `createVeneerPassword`; a `modal` over the page when a session ends                                                                             | Hide the text of the panel beside the form, `d-none d-lg-block`, and stretch the main button by `d-grid`                                                                                         |
| Article                       | `mw-measure` on the text; a `list-group` of its parts in `sticky-lg-below`, under `createBootstrapScrollspy(article, { target: list, edges: true })`; a Popover for a note; `command="--copy"`; `command="--fullscreen"` on a figure | Write the parts as links over the text, `d-lg-none`, and scroll code and tables in their own region                                                                                              |

- Lay out each window, drawer, and bar by `layout.md`.
- Give a page one `btn btn-primary` for its task, and `btn-body` to every other button.
- Write `btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none` on a sort button, with `text-start`, or with `text-end` over a column of figures.
- Write `position-relative` on a `table-responsive` whose table holds a `visually-hidden` label.
- Put a check box on `bg-body`, and refuse `bg-body-tertiary` under it.
- Say in words what a filter did to a selection: `3 selected, 1 hidden by the filter`.
- Answer a refused sign-in with one sentence for both fields, empty the password, and focus it.

## Offer a theme choice

```ts
export function choosePack(button: HTMLButtonElement, on: boolean): boolean {
	const root = document.documentElement
	if (on) root.setAttribute('data-vn-theme', 'one-half')
	else root.removeAttribute('data-vn-theme')
	button.classList.toggle('active', on)
	button.setAttribute('aria-pressed', String(on))
	try {
		if (on) localStorage.setItem('pack', 'one-half')
		else localStorage.removeItem('pack')
		return true
	} catch {
		return false
	}
}
```

- Offer the pack in a `btn-group` of its own, named `Theme`: `paint.md` § Pick a pack and a mode. Offer the mode by `engines-platform.md` § VeneerMode.
- Store the pack and the mode under two keys, and remove the key of the pack with its attribute.
- Read each key in its own `try`, and set the pack in the script that starts the mode, before the page draws. Take a stored value only where it equals one that you offer.
- Keep the choice on the page where the browser refuses to store it, and say `This browser could not remember the choice.`
- Under `sm`, show each mode as an icon alone.

## Offer Go to

- Take `engines-lists.md` § VeneerPalette, with `data-vn-key="k"`.
- Build its options from the list that draws the visible navigation. Refuse a place that Go to alone reaches.
- Open it from a `Go to` button in the header, `d-none d-md-inline-flex`, and keep the menu for a narrow screen.
- Write the `Recent` group first, then one group for each group of the navigation, in the same order. Label a group by `engines-lists.md` § VeneerListbox.
- Write each place as `a class="dropdown-item text-wrap ps-4"` with `role="option"`, its title alone, and no icon.
- Word the count by `describe`: `1 matching page`, `4 matching pages`, `No matching pages`.
- After a choice, focus the heading of the place, with `tabindex="-1"` on it. On a fresh load, move no focus.
- Call `modal.hide()` when the page goes elsewhere while the palette is open.
