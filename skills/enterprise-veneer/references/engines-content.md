# Content engines

## Read a card

- Paste the fence, then replace its ids, names, files, and words. Draw each name of its `Symbols` line by `screen.md` § Draw an icon.
- Write a part whose `Written by` cell reads `You`. Only read a part whose cell reads `Engine`.
- Set an option by its `Attribute` on the host. Pass it in the call where that cell reads `none`.
- Read `by` as `pointer`, `keyboard`, `api`, or `restore`: a drag that Escape or a lost window focus undid.
- Write what the reader must hear on a status line of your own: no engine of this file adds one.
- Expect `element`, `destroyed`, and `destroy()` on every controller: no card lists them.

## VeneerFollow

| Field     | Value                                                                         |
| --------- | ----------------------------------------------------------------------------- |
| Take when | A log or a chat grows, and its last line must stay in view                    |
| Refuse    | A `scrollTop` write on each line; a jump to the end while the reader reads up |
| Create    | `createVeneerFollow(host, options)`; `createVeneerFollowPlugin(options)`      |
| Host      | `data-vn-follow` on the element that scrolls                                  |

```html
<div
	class="overflow-auto svh-25 border rounded px-3 pt-3"
	id="log"
	role="log"
	aria-label="Log"
	tabindex="0"
	data-vn-follow
>
	<p>The manifest arrived.</p>
	<p>The seal matches.</p>
	<div data-vn-follow-end></div>
</div>
<button
	class="btn btn-body btn-sm d-inline-flex align-items-center gap-2 mt-2"
	type="button"
	commandfor="log"
	command="--follow"
>
	<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
		<use href="#arrow-down" /></svg
	>Follow
</button>
```

Symbols: `arrow-down`.

| Part                 | On                             | Written by | Meaning                    |
| -------------------- | ------------------------------ | ---------- | -------------------------- |
| `data-vn-follow-end` | An empty `div`, the last child | You        | The end that stays in view |
| `data-vn-following`  | The host                       | Engine     | The log rests at its end   |

| Option | Attribute | Default | Effect                      |
| ------ | --------- | ------- | --------------------------- |
| `on`   | none      | none    | Listeners `follow`, `leave` |

| Member               | Returns               | Effect                                                                                  |
| -------------------- | --------------------- | --------------------------------------------------------------------------------------- |
| `following`          | `boolean`             | The log rests at its end                                                                |
| `jump()`             | `void`                | Scrolls to the end and focuses the host                                                 |
| `hold`               | `VeneerHoldInterface` | The restoration owner                                                                   |
| `command="--follow"` | none                  | On a `button` outside the host: runs `jump()`, and hides while the log rests at its end |

| Event                                 | Cancelable | Detail | Fires                                                  |
| ------------------------------------- | ---------- | ------ | ------------------------------------------------------ |
| `follow.vn.follow`, `leave.vn.follow` | No         | `{}`   | After a scroll came to the end; after one went from it |

| Code             | Thrown when                                                                   |
| ---------------- | ----------------------------------------------------------------------------- |
| `FOLLOW_ANATOMY` | The host lacks `data-vn-follow`, or its last child lacks `data-vn-follow-end` |

After:

- `destroy()`: the buttons that it hid show, and the scroll keeps its place.

Rules:

- Insert each entry before the `data-vn-follow-end` element, the oldest first: the log follows with no call of yours.
- Refuse a bottom padding on the host: put that space in the last entry.
- Write `role="log"` where each entry must be spoken, and `role="region"` where a status line speaks for it.
- After the reader sends a message, call `host.scrollTo({ top: host.scrollHeight })`: `jump()` takes the focus from the field.

## VeneerPlayer

| Field     | Value                                                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Take when | Sound or video needs a track list, or controls of the page's look                                                                                                  |
| Refuse    | A `play()` or `keydown` handler of your own; a video with no captions; a file that starts by itself; one file that the browser serves: write `controls`, no engine |
| Create    | `createVeneerPlayer(host, options)`; `createVeneerPlayerPlugin(options)`                                                                                           |
| Host      | `data-vn-player` on an element that wraps one `audio` or `video` and its parts                                                                                     |

```html
<div class="vstack gap-3" id="alarms" data-vn-player>
	<audio controls preload="metadata" src="door-open.mp3"></audio>
	<div class="list-group" role="group" aria-label="Alarms" data-vn-player-tracks>
		<a class="list-group-item list-group-item-action" href="door-open.mp3">Door open</a>
		<a class="list-group-item list-group-item-action" href="cargo-warm.mp3">Cargo too warm</a>
	</div>
	<div class="d-flex align-items-center gap-2">
		<span class="font-monospace small" data-vn-player-elapsed>0:00</span>
		<input class="form-range" type="range" value="0" aria-label="Time" data-vn-player-seek />
		<span class="font-monospace small" data-vn-player-duration>-:--</span>
	</div>
	<div class="d-flex gap-2">
		<button
			class="btn btn-body"
			type="button"
			commandfor="alarms"
			command="--previous"
			aria-label="Previous"
			title="Previous"
		>
			<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
				<use href="#skip-start-fill" />
			</svg>
		</button>
		<button
			class="btn btn-body"
			type="button"
			commandfor="alarms"
			command="--play"
			aria-label="Play"
			title="Play"
		>
			<span class="tab-content level"
				><span class="tab-pane active"
					><svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
						<use href="#play-fill" /></svg></span
				><span class="tab-pane"
					><svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
						<use href="#pause-fill" /></svg></span
			></span>
		</button>
		<button
			class="btn btn-body"
			type="button"
			commandfor="alarms"
			command="--next"
			aria-label="Next"
			title="Next"
		>
			<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
				<use href="#skip-end-fill" />
			</svg>
		</button>
	</div>
</div>
```

Symbols: `skip-start-fill`, `play-fill`, `pause-fill`, `skip-end-fill`.

| Part                                                | On                             | Written by | Meaning                                                                                             |
| --------------------------------------------------- | ------------------------------ | ---------- | --------------------------------------------------------------------------------------------------- |
| `data-vn-player-tracks`                             | An element that holds links    | You        | The track list: a press on a link plays its file; `aria-current="true"` marks the loaded one        |
| `data-vn-player-seek`                               | An `input` with `type="range"` | You        | Shows and moves the time                                                                            |
| `data-vn-player-volume`                             | An `input` with `type="range"` | You        | Shows and sets the volume; write `value="100"`                                                      |
| `data-vn-player-elapsed`, `data-vn-player-duration` | An element for each            | You        | Receives the present time, as `1:05`; receives the length, or `-:--` while it is unknown            |
| `data-vn-player-captions`                           | An element                     | You        | Receives the lines of the first `captions` or `subtitles` track; without it, the browser draws them |

| Option      | Attribute                              | Default | Effect                                                                                                 |
| ----------- | -------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `exclusive` | `data-vn-player-yielding`, by presence | `false` | Pauses this player when another sound or video of the page starts; write it on each player of the page |
| `on`        | none                                   | none    | Listeners `play`, `change`, `end`, `track`, `error`                                                    |

| Member                                     | Returns            | Effect                                                                                 |
| ------------------------------------------ | ------------------ | -------------------------------------------------------------------------------------- |
| `media`                                    | `HTMLMediaElement` | The `audio` or the `video`; set the speed by its `playbackRate`                        |
| `active`                                   | `boolean`          | The media plays                                                                        |
| `play()`                                   | `Promise<void>`    | Asks for a start; never rejects                                                        |
| `pause()`                                  | `void`             | Pauses and keeps the time                                                              |
| `command="--play"`                         | none               | Plays or pauses; `aria-pressed="true"` while the media plays                           |
| `command="--mute"`                         | none               | Turns the sound off or on; `aria-pressed="true"` while it is off                       |
| `command="--captions"`                     | none               | Turns the captions on or off; `aria-disabled="true"` where the media has none          |
| `command="--previous"`, `command="--next"` | none               | Loads the track before or after; `aria-disabled="true"` where none stands on that side |

| Event              | Cancelable | Detail       | Fires                                                 |
| ------------------ | ---------- | ------------ | ----------------------------------------------------- |
| `play.vn.player`   | Yes        | none         | Before a start; prevented, the media stays paused     |
| `change.vn.player` | No         | `{ active }` | After the media started or paused, whatever caused it |
| `track.vn.player`  | No         | `{ track }`  | After another file began to load; `track` is its link |
| `end.vn.player`    | No         | none         | After the media reached its end                       |
| `error.vn.player`  | No         | `{ error }`  | After the browser refused a start, or no file loaded  |

| Code             | Thrown when                                                |
| ---------------- | ---------------------------------------------------------- |
| `PLAYER_ANATOMY` | The host holds no `audio` and no `video`, or more than one |

After:

- `destroy()`: the browser's controls return, and the media plays on.

Rules:

- Keep `controls` on the media: it serves until the engine starts. Write its `src` as the `href` of one track.
- Keep the name of a button in both states: `aria-pressed` tells the state. On `change`, move `active` to the `tab-pane` of `pause-fill` while `detail.active` reads `true`, and back.
- Give a video `playsinline`, an `aria-label`, and `<track kind="captions" srclang="en" label="English" src="dock.vtt" default />`. Stand it and `<div class="video-caption"><p data-vn-player-captions></p></div>` in one `ratio ratio-16x9`.

## VeneerPopout

| Field     | Value                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------ |
| Take when | The reader works in another program, and one part must stay over its window                      |
| Refuse    | `window.open()`                                                                                  |
| Create    | `createVeneerPopout(host, options)`; `createVeneerPopoutPlugin(options)`                         |
| Host      | The `video`, or any other element, whose `id` a `--popout` button names; no attribute of its own |

```html
<section class="card shadow-sm" id="steps" aria-labelledby="steps-title">
	<div class="card-body">
		<div class="d-flex align-items-center gap-2 mb-3">
			<h2 class="h5 flex-grow-1 mb-0" id="steps-title">Loading</h2>
			<button
				class="btn btn-body btn-sm"
				type="button"
				commandfor="steps"
				command="--popout"
				aria-label="Small window"
				title="Small window"
			>
				<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
					<use href="#pip" />
				</svg>
			</button>
		</div>
		<p class="mb-0">Seal the doors before the truck leaves.</p>
	</div>
</section>
```

Symbols: `pip`.

| Option | Attribute | Default | Effect                                       |
| ------ | --------- | ------- | -------------------------------------------- |
| `on`   | none      | none    | Listeners `enter`, `exit`, `change`, `error` |

| Member               | Returns         | Effect                                                                                           |
| -------------------- | --------------- | ------------------------------------------------------------------------------------------------ |
| `active`             | `boolean`       | The host stands in the small window                                                              |
| `enter()`, `exit()`  | `Promise<void>` | Moves the host out; moves it back; neither rejects                                               |
| `toggle()`           | `Promise<void>` | Runs `enter()` or `exit()` by `active`                                                           |
| `command="--popout"` | none            | Runs `toggle()`; `aria-pressed="true"` in the small window; hidden where the browser offers none |

| Event                               | Cancelable | Detail       | Fires                                                            |
| ----------------------------------- | ---------- | ------------ | ---------------------------------------------------------------- |
| `enter.vn.popout`, `exit.vn.popout` | Yes        | none         | Before a move out; before a move back; prevented, the host stays |
| `change.vn.popout`                  | No         | `{ active }` | After a move, a window that the reader closed included           |
| `error.vn.popout`                   | No         | `{ error }`  | After the browser refused a move, or offers no small window      |

After:

- `destroy()`: a moved element returns to its place, and a video stays in its window.

Rules:

- Write the button in the markup before `load`: the plugin starts the host of each `--popout` button at boot, and hides the button where the browser offers no small window. For a button that you insert later, call the factory.
- Put the button in a host that moves whole, such as the whole player for sound, and beside a `video`.
- Call `enter()` in the handler of a press: the browser refuses it anywhere else.
- Reach a part of the host by `host.querySelector()`, and hear its events by `on`, never by `document`: the host leaves the page's document.
- Leave a `data-bs-toggle` part and a `--copy` button out of the host: the scope hears no press in the small window.

## VeneerResizer

| Field     | Value                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------- |
| Take when | Values of a table are cut or wrap, and the reader sets the widths                               |
| Refuse    | A pointer handler of your own; a separator in the last column; `colspan` in the last header row |
| Create    | `createVeneerResizer(table, options)`; `createVeneerResizerPlugin(options)`                     |
| Host      | `data-vn-resizer` on a `table` with a `thead`                                                   |

```html
<div class="table-responsive">
	<table class="table text-nowrap mb-0" aria-label="Loads" data-vn-resizer>
		<thead>
			<tr>
				<th scope="col">Load<span data-vn-separator aria-label="Load column width"></span></th>
				<th scope="col">Destination</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<td>NL-4108</td>
				<td>Rotterdam</td>
			</tr>
		</tbody>
	</table>
</div>
```

| Part                | On                                               | Written by | Meaning                                                                                                       |
| ------------------- | ------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------- |
| `data-vn-separator` | An empty `span`, a direct child of a header cell | You        | The edge between this column and the next one; needs `aria-label`; `aria-disabled="true"` refuses each change |
| `data-vn-resizing`  | The table and the separator                      | Engine     | A drag runs                                                                                                   |

| Option | Attribute | Default | Effect                                                         |
| ------ | --------- | ------- | -------------------------------------------------------------- |
| `min`  | none      | `48`    | Narrowest column in pixels; no column narrows past its content |
| `step` | none      | `2`     | Percent of the row that an arrow key moves                     |
| `on`   | none      | none    | Listeners `start`, `resize`, `change`, `end`                   |

| Member                 | Returns                          | Effect                                                                                       |
| ---------------------- | -------------------------------- | -------------------------------------------------------------------------------------------- |
| `resize(column, size)` | `boolean`                        | Sets the column at an index from `0` to a percent of the row; the next column gives the rest |
| `clear()`              | `boolean`                        | Returns the authored widths                                                                  |
| `sizes`                | `readonly number[] \| undefined` | The percent of each column; `undefined` for the authored widths                              |
| `resizing`             | `boolean`                        | A drag runs                                                                                  |

| Event               | Cancelable | Detail                 | Fires                                                                           |
| ------------------- | ---------- | ---------------------- | ------------------------------------------------------------------------------- |
| `start.vn.resizer`  | Yes        | `{ column }`           | Before a drag; prevented, none starts                                           |
| `resize.vn.resizer` | Yes        | `{ from, to, by }`     | Before each change; `from` and `to` read as `sizes`; prevented, the widths stay |
| `change.vn.resizer` | No         | `{ from, to, by }`     | After each change                                                               |
| `end.vn.resizer`    | No         | `{ column, canceled }` | After a drag; `canceled` reads `true` where the widths went back                |

| Code              | Thrown when                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RESIZER_ANATOMY` | The host is no `table` with `data-vn-resizer` and a header row; the last header row holds no separator; one stands in the last cell, twice in a cell, or in or before a cell with `colspan` |
| `RESIZER_NAME`    | A separator lacks `aria-label` and `aria-labelledby`                                                                                                                                        |
| `RESIZER_OPTIONS` | `min` is under `0`, or `step` is not over `0` and up to `100`                                                                                                                               |
| `RESIZER_COLUMN`  | `resize()` names a column with no separator                                                                                                                                                 |
| `RESIZER_SIZE`    | `resize()` receives no finite number                                                                                                                                                        |

After:

- `destroy()`: the authored widths return.

Rules:

- Write the separator after the text or the sort button of its cell, never in the button.
- Write `data-vn-resizer` beside `data-vn-table` where the rows also sort, and construct both engines.
- Store `event.detail.to` of `change.vn.resizer`. Restore it by one `resize(column, size)` for each separator, from the first column on, while the table shows.

## VeneerSplitter

| Field     | Value                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| Take when | Two panes stay on screen, and the reader sets their share                                                   |
| Refuse    | The CSS `resize` property; a pointer handler of your own; a padding utility on a pane: pad an element in it |
| Create    | `createVeneerSplitter(host, options)`; `createVeneerSplitterPlugin(options)`                                |
| Host      | `data-vn-splitter` on a `div` that holds a pane, the separator, and a pane, in this order                   |

```html
<div class="d-flex flex-column flex-lg-row border rounded" id="panes" data-vn-splitter>
	<div class="overflow-auto" id="shipments" data-vn-pane="primary">
		<div class="p-3">Shipments</div>
	</div>
	<div class="d-none d-lg-block" data-vn-separator aria-label="Shipment list size"></div>
	<div class="overflow-auto" data-vn-pane="secondary">
		<div class="p-3">Details</div>
	</div>
</div>
```

| Part                | On                                     | Written by | Meaning                                                                                        |
| ------------------- | -------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| `data-vn-pane`      | Two direct children of the host        | You        | `primary`, with an `id`, takes the size and collapses; `secondary` takes the rest              |
| `data-vn-separator` | An empty `div`, a direct child between | You        | The grip; needs `aria-label`; `aria-disabled="true"`, here or on the host, refuses each change |
| `data-vn-resizing`  | The host                               | Engine     | A drag runs                                                                                    |

| Option        | Attribute                          | Default    | Effect                                                     |
| ------------- | ---------------------------------- | ---------- | ---------------------------------------------------------- |
| `size`        | `data-vn-size`                     | `50`       | Percent of the primary pane at first                       |
| `min`, `max`  | `data-vn-min`, `data-vn-max`       | `10`, `90` | Least percent, over `0`; most percent, under `100`         |
| `step`        | `data-vn-step`                     | `5`        | Percent that an arrow key moves                            |
| `vertical`    | `data-vn-vertical`, by presence    | `false`    | Stacks the panes; give the host a height, such as `svh-50` |
| `collapsible` | `data-vn-collapsible`, by presence | `false`    | Lets Enter and `collapse()` close the primary pane         |
| `on`          | none                               | none       | Listeners `start`, `resize`, `change`, `end`               |

| Member                   | Returns   | Effect                                                                    |
| ------------------------ | --------- | ------------------------------------------------------------------------- |
| `resize(size)`           | `boolean` | Sets the percent, held between `min` and `max`                            |
| `collapse()`, `expand()` | `boolean` | Closes the primary pane, with `collapsible`; opens it at its last percent |
| `size`                   | `number`  | The percent of the primary pane; `0` while it is closed                   |
| `collapsed`, `resizing`  | `boolean` | The primary pane is closed; a drag runs                                   |

| Event                | Cancelable | Detail                   | Fires                                                           |
| -------------------- | ---------- | ------------------------ | --------------------------------------------------------------- |
| `start.vn.splitter`  | Yes        | `{ size }`               | Before a drag; prevented, none starts                           |
| `resize.vn.splitter` | Yes        | `{ from, to, by }`       | Before each change of the percent; prevented, the panes stay    |
| `change.vn.splitter` | No         | `{ from, to, by }`       | After each change                                               |
| `end.vn.splitter`    | No         | `{ from, to, canceled }` | After a drag; `canceled` reads `true` where the panes went back |

| Code               | Thrown when                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `SPLITTER_ANATOMY` | The host lacks `data-vn-splitter`, or its direct children lack one `primary` with an `id`, one separator, or one `secondary`           |
| `SPLITTER_ID`      | Another element carries the `id` of the primary pane                                                                                   |
| `SPLITTER_NAME`    | The separator lacks `aria-label` and `aria-labelledby`                                                                                 |
| `SPLITTER_OPTIONS` | `min` is not over `0` and under `max`, `max` is not under `100`, `size` stands outside them, or `step` is not over `0` and up to `100` |
| `SPLITTER_SIZE`    | `resize()` receives no finite number                                                                                                   |

After:

- `destroy()`: the percent leaves, and a closed pane opens.

Rules:

- Give a collapsible pane a `button` outside the panes that calls `collapse()` or `expand()`: a closed pane leaves the pointer no grip.
- Store `event.detail.to` of `change.vn.splitter`, and pass it as `size`. Restore a stored `0` by `collapse()`: `size` refuses it.
- Phone: leave `data-vn-splitter` out of the markup, and start the engine by `screen.md` § Stack on a phone. The engine never stacks the panes by itself, and `data-vn-vertical` stacks them at every width.

## VeneerTable

| Field     | Value                                                                                                                             |
| --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Take when | The reader sorts, filters, selects, opens, or pages rows of data                                                                  |
| Refuse    | A sort of the rows in your script; a table that the reader only reads: take `table`                                               |
| Create    | `createVeneerTable(table, model, options)`; `createVeneerTablePlugin(resolve, options)`, where `resolve(table)` returns the model |
| Host      | `data-vn-table` on a `table` with one `tbody`                                                                                     |

```html
<div class="card shadow-sm" id="loads">
	<div class="card-header">
		<input
			class="form-control"
			type="search"
			aria-label="Search loads"
			placeholder="NL-4108"
			autocomplete="off"
		/>
	</div>
	<div class="table-responsive">
		<table
			class="table table-hover text-nowrap mb-0"
			aria-label="Loads"
			data-vn-table
			data-table-key="load"
		>
			<thead>
				<tr>
					<th class="ps-3" scope="col">
						<input
							class="form-check-input"
							type="checkbox"
							autocomplete="off"
							aria-label="Select the page"
							data-table-page
						/>
					</th>
					<th class="w-100" scope="col" data-table-column="load" data-table-cell="text">
						<button
							class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none"
							type="button"
							data-table-sort="load"
						>
							Load
						</button>
					</th>
					<th
						class="text-end pe-3"
						scope="col"
						data-table-column="pallets"
						data-table-cell="number"
					>
						<button
							class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none"
							type="button"
							data-table-sort="pallets"
						>
							Pallets
						</button>
					</th>
				</tr>
			</thead>
			<tbody>
				<tr data-table-key="NL-4108">
					<td class="ps-3">
						<input
							class="form-check-input"
							type="checkbox"
							autocomplete="off"
							aria-label="Select NL-4108"
							data-table-select
						/>
					</td>
					<td data-table-column="load">NL-4108</td>
					<td class="text-end pe-3" data-table-column="pallets">14</td>
				</tr>
			</tbody>
		</table>
	</div>
	<div class="card-footer d-flex align-items-center gap-2">
		<select
			class="form-select form-select-sm w-auto"
			aria-label="Rows of a page"
			autocomplete="off"
			data-table-limit
		>
			<option value="20">20</option>
			<option value="50">50</option>
		</select>
		<output class="flex-grow-1 text-end small" aria-label="Rows in view" data-table-range></output>
		<button
			class="btn btn-body btn-sm"
			type="button"
			aria-label="Previous"
			title="Previous"
			data-table-move="previous"
		>
			<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
				<use href="#chevron-left" />
			</svg>
		</button>
		<button
			class="btn btn-body btn-sm"
			type="button"
			aria-label="Next"
			title="Next"
			data-table-move="next"
		>
			<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
				<use href="#chevron-right" />
			</svg>
		</button>
	</div>
</div>
```

Symbols: `chevron-left`, `chevron-right`.

```ts
import { createGrid } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import {
	createVeneerTable,
	isHTMLElement,
	isHTMLInputElement,
	isHTMLTableElement,
} from '@orkestrel/veneer/browser'

const scope = document.querySelector('#loads')
const table = scope?.querySelector('table')
const search = scope?.querySelector('input[type="search"]')
if (!isHTMLElement(scope) || !isHTMLTableElement(table) || !isHTMLInputElement(search))
	throw new Error('The page lacks a part of #loads')
const { schema, rows } = readTable(table)
const model = createGrid(schema, {
	rows,
	limit: 20,
	matchers: {
		load: (cell, filter) =>
			filter.operator === 'contains' &&
			String(cell).toLowerCase().includes(filter.text.toLowerCase()),
	},
})
createVeneerTable(table, model, { binding: { scope } })
search.addEventListener('input', () => {
	if (search.value === '') model.filter.remove('load')
	else model.filter.set({ column: 'load', operator: 'contains', text: search.value })
})
```

| Part                                   | On                                                  | Written by | Meaning                                                                                              |
| -------------------------------------- | --------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------- |
| `data-table-key`                       | The `table`; each `tr` of the body                  | You        | The column that names a row; the row's own value in that column                                      |
| `data-table-column`                    | A header cell; each body cell under it              | You        | The key of the column; leave it out on an empty body cell                                            |
| `data-table-cell`                      | The same header cell                                | You        | `text`, `number`, `flag` for `true` or `false`, or `choice`                                          |
| `data-table-choices`                   | A header cell of a `choice` column                  | You        | A JSON list of `{ value, label }`, in sort order                                                     |
| `data-table-sort`                      | A `button` in a header cell                         | You        | Sorts by the column that it names: ascending, descending, then the first order                       |
| `data-table-select`, `data-table-page` | A checkbox in a row; one in the header or the scope | You        | Selects the row, which takes `table-active`; selects each row of the page                            |
| `data-table-expand`                    | A `button` in a row; one in the scope               | You        | Opens the row's detail; with the value `page`, the details of the page                               |
| `data-table-move`                      | A `button` in the scope                             | You        | `previous` or `next` page; disabled at the ends                                                      |
| `data-table-limit`                     | A `select` in the scope                             | You        | Rows of a page, from the `value` of each `option`; an empty `value` shows every row                  |
| `data-table-range`                     | An `output` in the scope                            | You        | Receives the rows in view, as `1 to 20 of 64`, with no `limit` too; `0 to 0 of 0` where none matches |

| Option    | Attribute | Default | Effect                                                                                           |
| --------- | --------- | ------- | ------------------------------------------------------------------------------------------------ |
| `binding` | none      | none    | `{ row, detail, scope, describe, on, error }`: the handlers and the scope of the following rules |
| `on`      | none      | none    | Listeners `sort`, `render`, `error`                                                              |

| Member      | Returns                 | Effect                                                               |
| ----------- | ----------------------- | -------------------------------------------------------------------- |
| `document`  | `GridInterface`         | The model                                                            |
| `binding`   | `TableBindingInterface` | The tie of table and model; `binding.refresh()` draws the rows again |
| `collapses` | `ReadonlyMap`           | The Collapse controller of each detail panel, by its element         |

| Event             | Cancelable | Detail                    | Fires                                                                                    |
| ----------------- | ---------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `sort.vn.table`   | Yes        | `[{ column, direction }]` | Before a press sorts, with an empty list for the first order; prevented, the order stays |
| `render.vn.table` | No         | none                      | After each draw, the first included                                                      |
| `error.vn.table`  | No         | `{ error }`               | After a cell, a control, or a handler failed                                             |

| Code             | Thrown when                                             |
| ---------------- | ------------------------------------------------------- |
| `TABLE_HOST`     | The plugin receives a host that is no `table`           |
| `TABLE_BINDING`  | A listener reads `binding` while the factory still runs |
| `TABLE_DOCUMENT` | The factory meets a live table that holds another model |

After:

- `destroy()`: the details leave, every authored row shows in the model's first order, and the model stays live. Call `model.destroy()` after it.

Rules:

- Take the factory while you write the markup: the plugin leaves a table that its model does not match unbound, with no report.
- Change the model alone: the engine draws the rows again after each change of its rows, its order, its filter, its selection, or its page.
- Write a formatted value as `<data value="1280">1,280</data>`, a choice as `<data value="held">On hold</data>`, and a time as `<time datetime="2026-10-08T09:00:00Z">09:00</time>`: the model reads the attribute, and a time in a `text` column sorts by it.
- Filter a `text` or a `choice` column by `operator: 'contains'`, any column by `{ column, operator: 'equals', value }`, and a `text` or a `number` column by `{ column, operator: 'between', minimum, maximum }`. End every filter by `model.filter.remove()`.
- For several values of one column, join them in the `text` of `contains`, and pass `matchers: { status: (cell, filter) => filter.operator === 'contains' && filter.text.split(' ').includes(String(cell)) }`.
- For one search over several columns, filter the key column by `contains`, and read the record of `cell` in its matcher: `matchers: { load: (cell, filter) => filter.operator === 'contains' && textByLoad.get(String(cell)).includes(filter.text.toLowerCase()) }`.
- Word the range by `binding: { describe: { range: ({ first, last, count }) => '' } }`. It runs each time the range changes: show the empty state from its `count`.
- Read the picked keys from `model.selection.keys`, and hear them by `on: { select: (keys) => {} }` of `createGrid`.
- For rows from a source, leave the `tbody` empty, write the schema as `{ key: 'load', columns: [{ key: 'load', cell: 'text', label: 'Load' }] }`, and fill each `tr` in `binding: { row: (element, row) => {} }`: append its cells, and a checkbox with `data-table-select` where the reader selects. The engine writes the row's `data-table-key`.
- Expect the same `tr` for a row in every draw: where `element.cells.length` is `0`, append its controls and construct an engine for each, as `createVeneerConfirm`. In a later call, write its words alone.
- Change those rows by `model.rows.add(row)`, `model.rows.update(row)`, and `model.rows.remove(key)`. Change an authored row in its cells.
- For a detail, pass `binding: { detail: (element, row) => {} }`. Give `element.cells[0]` the class `py-0` and one `div class="collapse"` in the first call, and write the content in that `div` in each call.

## VeneerTime

| Field     | Value                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------- |
| Take when | The age of an event, or the time left to a date, matters more than the date; the page shows the time of day |
| Refuse    | A timer of your own; a count of seconds for a date weeks away                                               |
| Create    | `createVeneerTime(host, options)`; `createVeneerTimePlugin(options)`                                        |
| Host      | `data-vn-time` on a `time`                                                                                  |

```html
<p>Updated <time datetime="2026-10-07T09:30:00Z" data-vn-time>2026-10-07</time></p>
```

| Part                | On                 | Written by | Meaning                                                                                            |
| ------------------- | ------------------ | ---------- | -------------------------------------------------------------------------------------------------- |
| `datetime`          | The host           | You        | The instant, as an ISO date-time that ends in `Z` or an offset; the engine writes it under `clock` |
| `data-vn-time-hand` | A part of the dial | You        | `hour`, `minute`, or `second`: the hand that turns                                                 |

| Option  | Attribute            | Default           | Effect                                                                            |
| ------- | -------------------- | ----------------- | --------------------------------------------------------------------------------- |
| `clock` | `data-vn-time-clock` | none              | `minute` or `second`: writes the time of day to that unit in the place of the age |
| `zone`  | `data-vn-time-zone`  | the reader's zone | The time zone of the clock, as `Europe/Amsterdam`                                 |
| `dial`  | `data-vn-time-dial`  | none              | The dial of the clock: the attribute holds its `id`; the option takes the element |
| `on`    | none                 | none              | Listeners `change`, `tick`, `error`                                               |

| Member    | Returns   | Effect                                     |
| --------- | --------- | ------------------------------------------ |
| `write()` | `void`    | Reads `datetime` again and writes the text |
| `active`  | `boolean` | The engine waits for the next change       |

| Event            | Cancelable | Detail                | Fires                                                                                  |
| ---------------- | ---------- | --------------------- | -------------------------------------------------------------------------------------- |
| `change.vn.time` | No         | `{ value, unit }`     | After the age changed, the first text included; `value` is under `0` for the past      |
| `tick.vn.time`   | No         | `{ instant, offset }` | After a clock wrote; `offset` holds the minutes that its zone is ahead of the reader's |
| `error.vn.time`  | No         | `{ error }`           | After a `datetime` that is missing or no date; the authored text stays                 |

| Code           | Thrown when                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `TIME_OPTIONS` | The clock is neither `minute` nor `second`, `data-vn-time-dial` names no element, or the browser does not know the zone |

After:

- `destroy()`: the updates stop, and the last text stays.

Rules:

- Call `write()` after your script changes `datetime`.
- Set `lang` on the host or a parent for the words.
- For a clock, write `<time class="font-monospace" data-vn-time data-vn-time-clock="minute">--:--</time>`, with no `datetime`.
- Draw a dial as an `svg` with an `id`, `viewBox="0 0 100 100"`, `role="img"`, and an `aria-label`. Draw each hand from the point 50 50 to twelve.

## VeneerTimer

| Field     | Value                                                                                                                |
| --------- | -------------------------------------------------------------------------------------------------------------------- |
| Take when | The page measures a duration, or counts down to a deadline                                                           |
| Refuse    | A live region that speaks each second; a `setInterval()` count of your own; a deadline weeks away: take `VeneerTime` |
| Create    | `createVeneerTimer(host, options)`; `createVeneerTimerPlugin(options)`                                               |
| Host      | `data-vn-timer` on an element that wraps its parts                                                                   |

```html
<div
	class="card shadow-sm"
	data-vn-timer
	data-vn-timer-duration="300000"
	data-vn-timer-marks="60000"
	data-vn-timer-next="release"
>
	<div class="card-body">
		<p class="fs-1 lh-1 font-monospace" data-vn-timer-text>00:05:00</p>
		<div class="d-flex align-items-center gap-2">
			<button class="btn btn-primary" type="button" data-timer-toggle>
				<span class="tab-content level"
					><span class="tab-pane active">Start</span><span class="tab-pane">Pause</span></span
				>
			</button>
			<button class="btn btn-body" type="button" data-timer-reset>Reset</button>
			<output
				class="d-flex align-items-center flex-grow-1 min-w-0 min-lh-2 small"
				aria-label="Timer status"
			></output>
		</div>
		<p class="fw-semibold mt-3 mb-0" id="release" hidden>Release trailer 214.</p>
	</div>
</div>
```

| Part                                        | On                  | Written by | Meaning                                                                                                             |
| ------------------------------------------- | ------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------- |
| `data-vn-timer-text`                        | An element          | You        | Receives the hours, minutes, and seconds, as `00:05:00`                                                             |
| `data-vn-timer-value`, `data-vn-timer-word` | An element for each | You        | `day`, `hour`, `minute`, or `second`: receives the count of that unit; receives its word, in the language of `lang` |
| `data-vn-timer-progress`                    | A `progress`        | You        | Shows the time left; needs `duration`, a name, `value="1"`, and `max="1"`                                           |

| Option     | Attribute                | Default | Effect                                                                                              |
| ---------- | ------------------------ | ------- | --------------------------------------------------------------------------------------------------- |
| `duration` | `data-vn-timer-duration` | none    | Milliseconds to count down; without it and `deadline`, the timer counts up                          |
| `deadline` | `data-vn-timer-deadline` | none    | The instant to count down to: the attribute holds an ISO date-time; the option takes a `Date`       |
| `marks`    | `data-vn-timer-marks`    | none    | Milliseconds left that fire `mark`: the attribute separates them by spaces; the option takes a list |
| `next`     | `data-vn-timer-next`     | none    | What shows at zero and hides before: the attribute holds its `id`; the option takes the element     |
| `on`       | none                     | none    | Listeners `start`, `pause`, `resume`, `lap`, `mark`, `end`, `clear`                                 |

| Member                | Returns                      | Effect                                                   |
| --------------------- | ---------------------------- | -------------------------------------------------------- |
| `start()`, `clear()`  | `void`                       | Runs from the top; returns to the top and drops the laps |
| `pause()`, `resume()` | `void`                       | Holds the time; runs on from it                          |
| `lap()`               | `void`                       | Records a lap of a running timer that counts up          |
| `phase`               | `string`                     | `resting`, `running`, `paused`, or `ended`               |
| `reading`             | `number`                     | Milliseconds left, or run where the timer counts up      |
| `laps`                | `readonly { time, total }[]` | Milliseconds of each lap, and from the start to its end  |

| Event                                                                   | Cancelable | Detail            | Fires                                          |
| ----------------------------------------------------------------------- | ---------- | ----------------- | ---------------------------------------------- |
| `start.vn.timer`, `pause.vn.timer`, `resume.vn.timer`, `clear.vn.timer` | No         | none              | After the method of that name                  |
| `lap.vn.timer`                                                          | No         | `{ time, total }` | After `lap()`                                  |
| `mark.vn.timer`                                                         | No         | `{ mark }`        | After the time left reached a value of `marks` |
| `end.vn.timer`                                                          | No         | none              | At zero                                        |

| Code            | Thrown when                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| `TIMER_OPTIONS` | `duration` or a mark is no number over `0`, `deadline` is no date, or `data-vn-timer-next` names no element |

After:

- `destroy()`: the count stops, and the last text stays.

Rules:

- Call the methods from the `click` of your own buttons: the engine answers no `command`. By `phase`, call `pause()` for `running`, `resume()` for `paused`, and `start()` for the rest.
- On `start`, `pause`, `resume`, `clear`, and `end`, move `active` to the `tab-pane` of `Pause` while `phase` reads `running`, and back.
- Write each mark and the end in the `output`, and `font-monospace` on each part that shows digits.
- Give a deadline no Start, Pause, or Reset: it runs from the first call, and each method leaves it as it is. Pass `duration` beside it for the whole length of a `progress`.
- Put a Reset that drops laps behind § VeneerConfirm of `engines-components.md`.
