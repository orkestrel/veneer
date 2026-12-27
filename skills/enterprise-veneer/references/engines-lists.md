# List engines

## Read a card

- Open § VeneerListbox beside each other card: its parts, its rules, and its code hold for all four.
- Paste the fence, then replace its ids, names, and words. Draw each name of its `Symbols` line by `screen.md` § Draw an icon.
- Write a part whose `Written by` cell reads `You`. Only read a part whose cell reads `Engine`.
- Set an option by its `Attribute` on the host. Pass it in the call where that cell reads `none`.
- Read `by` as `keyboard`, `pointer`, `api`, or `blur`.
- Expect `element`, `destroyed`, and `destroy()` on every controller: no card lists them.

## VeneerAutocomplete

| Field     | Value                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------- |
| Take when | Any text is a valid answer and suggestions save typing                                                                  |
| Refuse    | A `fetch()` on each `input` event; a value that must be listed: take `VeneerCombobox`; many values: take `VeneerTagger` |
| Create    | `createVeneerAutocomplete(host, options)`; `createVeneerAutocompletePlugin(options)`                                    |
| Host      | `data-vn-autocomplete` on a `div` that wraps the field and the frame                                                    |

```html
<label class="form-label" for="port">Destination port</label>
<div data-vn-autocomplete>
	<input
		class="form-control"
		id="port"
		name="port"
		type="text"
		placeholder="Gdańsk"
		autocomplete="off"
		autocapitalize="none"
		autocorrect="off"
		spellcheck="false"
		enterkeyhint="done"
	/>
	<div class="dropdown-menu" popover="manual">
		<div role="listbox" aria-label="Ports">
			<div role="option" class="dropdown-item">Gdańsk</div>
			<div role="option" class="dropdown-item">Gdynia</div>
		</div>
	</div>
</div>
```

| Part            | On        | Written by | Meaning                                                                                      |
| --------------- | --------- | ---------- | -------------------------------------------------------------------------------------------- |
| `data-vn-caret` | The host  | You        | The mark, such as `@`, that opens the list at a word of a `textarea` in place of the `input` |
| `list`          | The input | You        | The id of a `datalist` whose options fill a listbox that you leave empty                     |

| Option     | Attribute                        | Default                | Effect                                                                                         |
| ---------- | -------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------- |
| `press`    | `data-vn-pressable`, by presence | `false`                | A press on the closed field opens the matches of its text, or every option over an empty field |
| `min`      | `data-vn-min`                    | `0`                    | Fewest characters that list a match or send a query                                            |
| `describe` | none                             | `describeListboxCount` | Status sentence from `(count, query, disabled, more)`                                          |
| `on`       | none                             | none                   | Listeners `query`, `select`, `change`, `state`                                                 |

| Member              | Returns                               | Effect                                                                                  |
| ------------------- | ------------------------------------- | --------------------------------------------------------------------------------------- |
| `show()`, `hide()`  | `boolean`                             | Opens the matches of the text, blank text included; closes the list and keeps the text  |
| `select(option)`    | `boolean`                             | Commits an option                                                                       |
| `fail()`, `retry()` | `boolean`                             | Fails the running query; sends the last query again                                     |
| `visible`           | `boolean`                             | The list shows                                                                          |
| `active`            | `HTMLElement \| undefined`            | The active option                                                                       |
| `input`, `listbox`  | elements                              | The field and the option list                                                           |
| `choices`           | `VeneerListboxInterface \| undefined` | The listbox controller                                                                  |
| `command="--clear"` | none                                  | On a `button` whose `commandfor` holds the input's id: empties the field and focuses it |

| Event                    | Cancelable | Detail                         | Fires                                                              |
| ------------------------ | ---------- | ------------------------------ | ------------------------------------------------------------------ |
| `query.vn.autocomplete`  | No         | `{ query, signal }`            | When a host with `data-vn-filter="none"` needs options             |
| `select.vn.autocomplete` | Yes        | `{ option, value, label, by }` | Before a pick writes; prevented, the text and the list stay        |
| `change.vn.autocomplete` | No         | `{ option, value, label, by }` | After a pick wrote the field and closed the list                   |
| `state.vn.autocomplete`  | No         | `{ expanded, active, count }`  | After the expansion, the active option, or the match count changes |

| Code                        | Thrown when                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------ |
| `AUTOCOMPLETE_MARKER`       | The host lacks `data-vn-autocomplete`                                                |
| `AUTOCOMPLETE_PRESENTATION` | The frame lacks `popover="manual"`, or the listbox holds options beside a `datalist` |

After:

- A form reset: the list closes, and the restored text fires no `change`.
- `destroy()`: the options of a `datalist` leave the listbox, and the text stays.

Rules:

- Write in `data-vn-value` the text that the field must hold after a pick, where it differs from the label.
- Leave out the `data-vn-empty` row where no source answers.
- Put `invalid-feedback` in the host, after the field. Wrap the field alone in an `input-group`, and keep the frame beside the group.
- Put the button of `--clear` after the input, in the same parent.
- Write `autocomplete="off"` on a `textarea`, and no other typing attribute of the fence.

## VeneerCombobox

| Field     | Value                                                                                                                                                                        |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Take when | The list is long and the value must be listed                                                                                                                                |
| Refuse    | `role="combobox"` of your own; `VeneerAutocomplete` where the value must be listed; a list that the reader sees at a glance: take `form-select`; many values: `VeneerTagger` |
| Create    | `createVeneerCombobox(host, options)`; `createVeneerComboboxPlugin(options)`                                                                                                 |
| Host      | `data-vn-combobox` on a `div` that wraps one `select`, the input, and the frame                                                                                              |

```html
<label class="form-label" for="terminal">Terminal</label>
<div data-vn-combobox>
	<select
		class="form-select"
		id="terminal"
		name="terminal"
		autocomplete="off"
		aria-describedby="terminal-refusal"
	>
		<option value="">Choose a terminal</option>
		<option value="T1">North quay</option>
		<option value="T2">South quay</option>
	</select>
	<input
		class="form-select"
		type="text"
		placeholder="North quay"
		autocomplete="off"
		autocapitalize="none"
		autocorrect="off"
		spellcheck="false"
		enterkeyhint="done"
		hidden
	/>
	<div class="invalid-feedback" id="terminal-refusal">Choose an option from the list.</div>
	<div class="dropdown-menu" popover="manual">
		<div role="listbox" aria-label="Terminals"></div>
		<p class="dropdown-item-text mb-0" data-vn-empty>No matching terminals</p>
	</div>
</div>
```

| Part             | On                        | Written by | Meaning                                                    |
| ---------------- | ------------------------- | ---------- | ---------------------------------------------------------- |
| `label`          | An `option` of the select | You        | The name in the field, for an `option` that holds elements |
| `data-vn-chosen` | An option of the listbox  | Engine     | The choice of the select                                   |

| Option     | Attribute | Default                             | Effect                                                            |
| ---------- | --------- | ----------------------------------- | ----------------------------------------------------------------- |
| `message`  | none      | `'Choose an option from the list.'` | Validity message of refused text; repeat it in `invalid-feedback` |
| `describe` | none      | `describeListboxCount`              | Status sentence from `(count, query, disabled, more)`             |
| `on`       | none      | none                                | Listeners `query`, `select`, `change`, `refuse`, `state`          |

| Member                        | Returns                               | Effect                                                                                      |
| ----------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------- |
| `show()`, `hide()`            | `boolean`                             | Opens every option with the chosen one active; closes the list and keeps the text           |
| `select(option)`              | `boolean`                             | Commits an option of `listbox`                                                              |
| `refresh()`                   | `void`                                | Reads the select again and clears a refusal                                                 |
| `clear()`                     | `void`                                | Chooses the option with an empty value, or none, and clears a refusal                       |
| `value`                       | `string`                              | The value of the select                                                                     |
| `visible`                     | `boolean`                             | The list shows                                                                              |
| `option`, `active`            | `HTMLElement \| undefined`            | The chosen option of the listbox; the active option                                         |
| `input`, `control`, `listbox` | elements                              | The field, the select, and the option list                                                  |
| `choices`                     | `VeneerListboxInterface \| undefined` | The listbox controller                                                                      |
| `command="--clear"`           | none                                  | On a `button` whose `commandfor` holds the input's id: runs `clear()` and focuses the field |

| Event                | Cancelable | Detail                         | Fires                                                                                  |
| -------------------- | ---------- | ------------------------------ | -------------------------------------------------------------------------------------- |
| `query.vn.combobox`  | No         | `{ query, signal }`            | When a host with `data-vn-filter="none"` needs options                                 |
| `select.vn.combobox` | Yes        | `{ option, value, label, by }` | Before a pick writes; prevented, the text and the choice stay                          |
| `change.vn.combobox` | No         | `{ from, to, by }`             | After the value changed; `from` and `to` hold `{ value, label }`, absent for no choice |
| `refuse.vn.combobox` | No         | `{ text, by }`                 | After text that names no option marked the field invalid                               |
| `state.vn.combobox`  | No         | `{ expanded, active, count }`  | After the expansion, the active option, or the match count changes                     |

| Code                    | Thrown when                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `COMBOBOX_MARKER`       | The host lacks `data-vn-combobox`                                                                            |
| `COMBOBOX_CONTROL`      | The host lacks one `select` without `multiple`, the frame holds the select, or another live combobox owns it |
| `COMBOBOX_PRESENTATION` | The frame lacks `popover="manual"` or a `data-vn-empty` row, or the listbox holds options                    |

After:

- A form reset: the engine reads the select again by itself. Leave out `refresh()`.
- `destroy()`: the select shows again with its value. Destroy the `VeneerForm` of the field first.

Rules:

- Leave `hidden` on the input: the engine shows it in the place of the select. Put the `id`, the `name`, `required`, and `aria-describedby` on the select, never on the input. Give the input an id only for `--clear`.
- Write every option in the select, in an `optgroup` for a group. Give the option that chooses nothing an empty `value`.
- Write `data-vn-pinned` or `data-vn-keywords` on an `option`, and `data-vn-aside` on an element in it: the engine reads no other option part there.
- Answer a query in the select: replace its options with `new Option(label, value)`, and keep the chosen one.
- Call `refresh()` after your script writes the value of the select.

## VeneerListbox

| Field     | Value                                                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Take when | `VeneerAutocomplete`, `VeneerCombobox`, `VeneerPalette`, or `VeneerTagger` shows the list, and you set how it matches, looks, or asks a source |
| Refuse    | A direct construction in an application: take one of the four; a filter in your script                                                         |
| Create    | `new VeneerListbox(readListboxAnatomy(host), options)`; no factory, no plugin                                                                  |
| Host      | The host of the engine that shows the list                                                                                                     |

```html
<div id="carriers" data-vn-autocomplete data-vn-filter="none" data-vn-debounce="150">
	<input
		class="form-control"
		type="text"
		aria-label="Carrier"
		placeholder="Nordfreight"
		autocomplete="off"
		autocapitalize="none"
		autocorrect="off"
		spellcheck="false"
		enterkeyhint="search"
	/>
	<div class="dropdown-menu" popover="manual">
		<div role="listbox" aria-label="Carriers"></div>
		<p class="dropdown-item-text mb-0" data-vn-loading>
			<span class="d-flex align-items-center gap-2"
				><span class="spinner-border spinner-border-sm flex-shrink-0" aria-hidden="true"></span
				>Searching carriers</span
			>
		</p>
		<p class="dropdown-item-text mb-0" data-vn-empty>No matching carriers</p>
		<div class="dropdown-item-text" data-vn-failed>
			<span class="d-flex align-items-center gap-3"
				><span class="flex-grow-1 min-w-0">The search failed.</span
				><button type="button" class="btn btn-body btn-sm">Retry</button></span
			>
		</div>
	</div>
</div>
```

```ts
import { createVeneerAutocomplete, isHTMLElement } from '@orkestrel/veneer/browser'

const host = document.querySelector('#carriers')
if (!isHTMLElement(host)) throw new Error('The page lacks #carriers')
const field = createVeneerAutocomplete(host, {
	on: {
		query: async ({ detail: { query, signal } }) => {
			const answer = await fetch(`/carriers?name=${encodeURIComponent(query)}`, { signal })
			if (!answer.ok) throw new Error(`The source answered ${answer.status}`)
			const names: readonly string[] = await answer.json()
			field.listbox.replaceChildren(
				...names.map((name) => {
					const option = document.createElement('div')
					option.className = 'dropdown-item'
					option.setAttribute('role', 'option')
					option.append(name)
					return option
				}),
			)
			host.setAttribute('aria-busy', 'false')
		},
	},
})
host.querySelector('[data-vn-failed] button')?.addEventListener('click', () => field.retry())
```

| Part               | On                                         | Written by | Meaning                                                                  |
| ------------------ | ------------------------------------------ | ---------- | ------------------------------------------------------------------------ |
| `data-vn-filter`   | An Autocomplete, Combobox, or Palette host | You        | `none`, its one value, leaves the matches and their order to your source |
| `data-vn-debounce` | The same host                              | You        | Milliseconds between typing and the query; `0` without it                |
| `data-vn-value`    | An option of the listbox                   | You        | The committed value; the label without it                                |
| `data-vn-label`    | An option of the listbox                   | You        | The label; the option's whole text without it                            |
| `data-vn-keywords` | An option of the listbox                   | You        | More words that match                                                    |
| `data-vn-pinned`   | An option                                  | You        | Stays under every query, outside the count                               |
| `data-vn-aside`    | An element in an option                    | You        | Text that does not match                                                 |
| `data-vn-empty`    | One row in the frame, after the listbox    | You        | Shows while nothing matches                                              |
| `data-vn-loading`  | A row beside it                            | You        | Shows while a query runs                                                 |
| `data-vn-failed`   | A row beside it                            | You        | Shows after a failed query                                               |
| `data-vn-short`    | A row beside it                            | You        | Shows while the text is shorter than `min`                               |
| `data-vn-shown`    | The host                                   | Engine     | The list shows                                                           |
| `data-vn-current`  | An option                                  | Engine     | The active option, beside `aria-selected="true"`                         |

| Option      | Attribute | Default                | Effect                                                |
| ----------- | --------- | ---------------------- | ----------------------------------------------------- |
| `select`    | none      | required               | Receives each commit as `(option, by)`                |
| `query`     | none      | none                   | Receives each query as `{ query, signal }`            |
| `automatic` | none      | `false`                | Makes the best match active as the text changes       |
| `min`       | none      | `0`                    | Fewest characters that list a match or send a query   |
| `press`     | none      | `false`                | A press on the closed field opens the list            |
| `admit`     | none      | none                   | Lists an option on `true`, hides it on `false`        |
| `limit`     | none      | none                   | Most matches that show                                |
| `delay`     | none      | none                   | Milliseconds before the `data-vn-loading` row shows   |
| `describe`  | none      | `describeListboxCount` | Status sentence from `(count, query, disabled, more)` |
| `show`      | none      | none                   | Holds the list closed for typed text on `false`       |
| `state`     | none      | none                   | Receives `{ expanded, active, count }` after a change |

| Member                      | Returns                    | Effect                                               |
| --------------------------- | -------------------------- | ---------------------------------------------------- |
| `expand()`, `collapse()`    | `boolean`                  | Shows the matches of the text; hides the list        |
| `filter(query)`             | `number`                   | Filters by a text and returns the match count        |
| `activate(option)`          | `boolean`                  | Makes an option active; `undefined` clears it        |
| `next()`, `previous()`      | `boolean`                  | Moves the active option and wraps                    |
| `excluded(option)`          | `boolean`                  | Reports an option that your own `hidden` keeps out   |
| `write(text)`               | `boolean`                  | Writes the field and dispatches `input` and `change` |
| `fail()`, `retry()`         | `boolean`                  | Fails the running query; sends the last query again  |
| `expanded`, `failed`        | `boolean`                  | The list shows; the last query failed                |
| `active`                    | `HTMLElement \| undefined` | The active option                                    |
| `count`                     | `number`                   | The enabled matches                                  |
| `input`, `frame`, `listbox` | elements                   | The field, the frame, and the option list            |

| Code              | Thrown when                                                                                                                                                                                                                                                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LISTBOX_ANATOMY` | The host lacks one text, search, email, url, or tel input with `autocomplete="off"`, or, under `data-vn-caret`, a mark and one such `textarea`; it lacks one `role="listbox"` in a frame that leaves the input out; a `popover` is not `manual`; an `input-group` holds the listbox; the `data-vn-empty` row is doubled or in the listbox |

After:

- A form reset: the list closes.
- `destroy()`: each `hidden` that you wrote stays.

Rules:

- Write `data-vn-label` on an option that holds a `data-vn-aside` element.
- Group options in a `role="group"` whose `aria-labelledby` names a `role="presentation"` label in `small text-uppercase fw-semibold font-monospace text-body-secondary px-3 pt-2 pb-1`. Add `ps-4` to its options that lead with no icon. Refuse `dropdown-header`: its color misses the contrast in dark.
- Put a flex row in an option, a group, or a state row. Refuse a display utility on the part itself.
- Write `aria-disabled="true"` on an option that cannot be chosen, and its reason in a `data-vn-aside` element.
- Set the host's `aria-busy` to `false` after each answer, an empty one included.
- Let the promise of the `query` listener under `on` reject for a failure: the failed row shows. In a listener added to the host, catch the rejection and call `choices.fail()`.
- Call `choices.retry()` where the controller has no `retry()`.
- Size the popup with `listbox-sm` or `listbox-lg` on the host, or with `--vn-listbox-height`.
- Phone: write `interactive-widget=resizes-content` in the viewport `meta` of the page.

## VeneerPalette

| Field     | Value                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| Take when | The product has more places and commands than a menu holds, and the reader finds one from the keyboard       |
| Refuse    | A `keydown` handler of your own; `fade` on the modal; a second text input in the modal                       |
| Create    | `createVeneerPalette(host, options)`; `createVeneerPalettePlugin(options)` beside `createBootstrapPlugins()` |
| Host      | `data-vn-palette` on a `modal`                                                                               |

```html
<button
	class="btn btn-body d-inline-flex align-items-center gap-2"
	type="button"
	data-bs-toggle="modal"
	data-bs-target="#find"
>
	<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
		<use href="#search" /></svg
	>Find
</button>
<div class="modal" id="find" tabindex="-1" aria-label="Find" data-vn-palette data-vn-shortcut="k">
	<div class="modal-dialog modal-dialog-scrollable modal-fullscreen-sm-down">
		<div class="modal-content">
			<div class="modal-header gap-2">
				<svg
					class="flex-shrink-0 text-body-secondary"
					width="1em"
					height="1.5em"
					fill="currentColor"
					aria-hidden="true"
				>
					<use href="#search" />
				</svg>
				<input
					class="form-control form-control-lg border-0 bg-transparent shadow-none ps-1 pe-0"
					type="text"
					aria-label="Find a place or a command"
					placeholder="Parcels"
					autocomplete="off"
					autocapitalize="none"
					autocorrect="off"
					spellcheck="false"
					enterkeyhint="go"
				/>
				<button
					class="btn-close flex-shrink-0 p-3"
					type="button"
					data-bs-dismiss="modal"
					aria-label="Close"
					title="Close"
				></button>
			</div>
			<div class="modal-body p-0">
				<div class="dropdown-menu position-static d-block w-100 border-0 rounded-0">
					<div role="listbox" aria-label="Places and commands">
						<div role="group" aria-labelledby="find-places">
							<div
								class="small text-uppercase fw-semibold font-monospace text-body-secondary px-3 pt-2 pb-1"
								id="find-places"
								role="presentation"
							>
								Places
							</div>
							<a role="option" class="dropdown-item" href="/parcels"
								><span class="d-flex align-items-center gap-3"
									><svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
										<use href="#box-seam" /></svg
									>Parcels</span
								></a
							>
						</div>
						<div role="group" aria-labelledby="find-commands">
							<div
								class="small text-uppercase fw-semibold font-monospace text-body-secondary px-3 pt-2 pb-1"
								id="find-commands"
								role="presentation"
							>
								Commands
							</div>
							<div role="option" class="dropdown-item" id="print" data-vn-keywords="paper">
								<span class="d-flex align-items-center gap-3"
									><svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
										<use href="#printer" /></svg
									>Print</span
								>
							</div>
						</div>
					</div>
					<p class="dropdown-item-text mb-0" data-vn-empty>No command has those words</p>
				</div>
			</div>
		</div>
	</div>
</div>
```

Symbols: `search`, `box-seam`, `printer`.

| Part                  | On                                    | Written by | Meaning                                                               |
| --------------------- | ------------------------------------- | ---------- | --------------------------------------------------------------------- |
| `data-vn-recent`      | A `role="group"` in the listbox       | You        | Receives copies of the last choices; hides while the field holds text |
| `data-vn-stay`        | An option                             | You        | Runs while the palette stays open                                     |
| `data-vn-confirm`     | An option                             | You        | Runs on its second press                                              |
| `data-vn-page`        | A container of options in the listbox | You        | Names a page, hidden until it opens                                   |
| `data-vn-opens`       | An option                             | You        | Opens the page of that name                                           |
| `data-vn-placeholder` | A page                                | You        | The field's placeholder while the page is open                        |
| `data-vn-query`       | An element in an option               | You        | Receives the typed text, and puts it in the `select` detail           |
| `data-vn-more`        | An option with `data-vn-pinned`       | You        | Shows only while `limit` holds matches back                           |
| `data-vn-armed`       | An option                             | Engine     | Waits for its second press                                            |
| `data-vn-loading`     | The host                              | Engine     | A query passed `delay`                                                |

| Option     | Attribute          | Default                    | Effect                                                                                     |
| ---------- | ------------------ | -------------------------- | ------------------------------------------------------------------------------------------ |
| `key`      | `data-vn-shortcut` | none                       | One letter or digit; Control or Meta with it opens and closes the palette                  |
| `limit`    | `data-vn-limit`    | none                       | Most matches that show                                                                     |
| `delay`    | none               | `150`                      | Milliseconds before a running query shows                                                  |
| `recent`   | none               | `{ limit: 5, values: [] }` | Most recent rows, and the `data-vn-value` of each row to start with, the last choice first |
| `describe` | none               | `describeListboxCount`     | Status sentence from `(count, query, disabled, more)`                                      |
| `on`       | none               | none                       | Listeners `query`, `select`, `state`                                                       |

| Member                               | Returns                               | Effect                                                           |
| ------------------------------------ | ------------------------------------- | ---------------------------------------------------------------- |
| `modal`                              | `BootstrapModalInterface`             | Opens by `modal.show()` and closes by `modal.hide()`             |
| `open({ page, label, placeholder })` | `boolean`                             | Opens a page, over a hidden palette too; only `page` is required |
| `select(option)`                     | `boolean`                             | Runs an option of the open palette                               |
| `active`                             | `HTMLElement \| undefined`            | The active option                                                |
| `input`, `listbox`                   | elements                              | The field and the option list                                    |
| `choices`                            | `VeneerListboxInterface \| undefined` | The listbox controller                                           |

| Event               | Cancelable | Detail                                           | Fires                                                                                              |
| ------------------- | ---------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `query.vn.palette`  | No         | `{ query, signal }`                              | When a host with `data-vn-filter="none"` needs options                                             |
| `select.vn.palette` | Yes        | `{ option, value, label, by, secondary, query }` | Before a choice runs; prevented, the palette stays; `secondary` reads `true` under Control or Meta |
| `state.vn.palette`  | No         | `{ expanded, active, count }`                    | After the expansion, the active option, or the match count changes                                 |

| Code                   | Thrown when                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `PALETTE_MODAL`        | The host is no `modal`                                                                                                          |
| `PALETTE_MARKER`       | The host lacks `data-vn-palette`                                                                                                |
| `PALETTE_PRESENTATION` | The frame carries `popover`                                                                                                     |
| `PALETTE_KEY`          | The key is not one letter or digit, or another live palette holds it; a plugin reports it as a window `error` and drops the key |

After:

- `destroy()`: the recent copies and the page label leave, and a modal that stood before the palette stays live.

Rules:

- Leave `n`, `t`, and `w` out of `key`: the browser keeps them.
- Do the work in the option's own `click`: a link navigates, a `button` with `command` and `commandfor` runs its command, and any other option takes your listener.
- Use `select.vn.palette` to refuse a choice, to read `secondary` or `query`, and to store the values of `recent`.
- Name a page with `aria-label` or `aria-labelledby` on its `data-vn-page` container. For typed text, give the page an option with `data-vn-pinned` that holds a `data-vn-query` element.
- Where a source answers, put a `spinner-border spinner-border-sm flex-shrink-0` with `aria-hidden="true"` between the glyph and the input: the engine shows one of the two.
- Phone: keep the button of the fence, because a phone has no `key`.

## VeneerTagger

| Field     | Value                                                                                                            |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Take when | One field takes many values, from a long set or as free text                                                     |
| Refuse    | A `select` with `multiple` alone; a comma list in one field; a few answers that fit on screen: take `form-check` |
| Create    | `createVeneerTagger(host, options)`; `createVeneerTaggerPlugin(options)`                                         |
| Host      | `data-vn-tagger` on a `div` that wraps one `select` with `multiple`, the token list, the input, and the frame    |

```html
<label class="form-label" for="recipients">Recipients</label>
<div data-vn-tagger>
	<select
		class="form-select"
		id="recipients"
		name="recipients"
		multiple
		autocomplete="off"
		aria-describedby="recipients-hint"
	>
		<option value="desk@example.test" selected>Harbor desk</option>
	</select>
	<div class="form-control tags">
		<ul
			class="d-flex flex-wrap gap-1 list-unstyled m-0"
			data-vn-tokens
			aria-label="Recipients"
		></ul>
		<input
			class="tags-input"
			type="text"
			placeholder="dock@example.test"
			autocomplete="off"
			autocapitalize="none"
			autocorrect="off"
			spellcheck="false"
			enterkeyhint="done"
		/>
	</div>
	<div class="dropdown-menu" popover="manual">
		<div role="listbox" aria-label="Contacts">
			<div role="option" class="dropdown-item" data-vn-value="crew@example.test">Crew</div>
		</div>
		<p class="dropdown-item-text mb-0" data-vn-empty>No matching contacts left</p>
	</div>
</div>
<p class="form-text mb-0" id="recipients-hint">Press Enter to add an address.</p>
```

| Part             | On                         | Written by | Meaning                                                                                       |
| ---------------- | -------------------------- | ---------- | --------------------------------------------------------------------------------------------- |
| `data-vn-tokens` | An empty `ul`              | You        | Receives one `chip` with a remove button for each chosen value                                |
| `data-vn-status` | An `output` after the host | Engine     | Says each change to a screen reader, and shows a refusal under the field until the next input |

| Option     | Attribute                     | Default                | Effect                                                                                                                                                                         |
| ---------- | ----------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `maximum`  | none                          | none                   | Most values                                                                                                                                                                    |
| `strict`   | `data-vn-strict`, by presence | `false`                | Refuses a value that no option of the listbox carries                                                                                                                          |
| `describe` | none                          | `describeTaggerNotice` | Every sentence and remove label, from `{ reason, label, count, maximum }`; `reason` is `add`, `remove`, `duplicate`, `maximum`, `unlisted`, `suggestions`, `reset`, or `label` |
| `on`       | none                          | none                   | Listeners `change`, `state`                                                                                                                                                    |

| Member             | Returns                               | Effect                                                     |
| ------------------ | ------------------------------------- | ---------------------------------------------------------- |
| `add(token)`       | `boolean`                             | Adds a text or a `{ value, label }`; `false` for a refusal |
| `remove(value)`    | `boolean`                             | Removes a value                                            |
| `refresh()`        | `void`                                | Reads the select again                                     |
| `show()`, `hide()` | `boolean`                             | Opens the suggestions of the text; closes them             |
| `values`           | `readonly { value, label }[]`         | The chosen values in form order                            |
| `visible`          | `boolean`                             | The suggestions show                                       |
| `input`, `control` | elements                              | The field and the select                                   |
| `choices`          | `VeneerListboxInterface \| undefined` | The listbox controller                                     |

| Event              | Cancelable | Detail                        | Fires                                                                                                                        |
| ------------------ | ---------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `change.vn.tagger` | No         | `[{ value, label }]`          | After the reader, `add()`, or `remove()` changed the values, with every chosen value; `refresh()` and a form reset fire none |
| `state.vn.tagger`  | No         | `{ expanded, active, count }` | After the expansion, the active option, or the match count changes                                                           |

| Code                  | Thrown when                                                                                           |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| `TAGGER_CONTROL`      | The host lacks `data-vn-tagger`, one `select` with `multiple`, or an empty `ul` with `data-vn-tokens` |
| `TAGGER_PARENT`       | The host has no parent node                                                                           |
| `TAGGER_PRESENTATION` | The frame lacks `popover="manual"`, stands in an `input-group`, or holds the select or the token list |
| `TAGGER_LIMIT`        | `maximum` is no whole number from `0`                                                                 |

After:

- A form reset: the authored `selected` values return, the text empties, and the list closes. Redraw what depends on the values in a `reset` listener, one task later.
- `destroy()`: the chips and the status sentence leave, and the select keeps the chosen values.

Rules:

- Put the `id`, the `name`, `required`, and `aria-describedby` on the select, never on the input.
- Write each suggestion as an option of the listbox, with its value in `data-vn-value`: this engine asks no source.
- Write no status line and no `chip` of your own. Refused text stays in the field for the reader to correct; of a pasted list, the refused values alone stay.
- Write an `option` in the `select` for each chosen value alone: the engine adds one for a value that it takes.
- React to a change in `change.vn.tagger` alone, never again after your own `add()` or `remove()`.
- Call `refresh()` after your script writes `selected` on an option.
- Refuse `--clear` on this input: remove a value by `remove(value)`.
