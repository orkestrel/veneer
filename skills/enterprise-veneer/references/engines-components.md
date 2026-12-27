# Component engines

## Read a card

- Paste the fence, then replace its ids, names, and words. Import what `Create` names from `@orkestrel/veneer/browser`.
- Add each icon of the `Symbols` line to the page: `screen.md` § Draw an icon.
- Write a part whose `Written by` cell reads `You`. Only read a part whose cell reads `Engine`.
- Set an option by its `Attribute` on the host. Pass it to the factory or the plugin when that cell reads `none`.
- Where `Create` names no factory, build one host by `scope.md` § Construct one engine, and reach a booted one by `new VeneerRegistry(document).component(createVeneerTreePlugin(), host)`, with the plugin of the card.
- Listen by `scope.md` § Listen to events, and run a `command` by `scope.md` § Invoke commands.
- Read a table that a card leaves out as empty. Expect `element`, `destroyed`, and `destroy()` on every controller.

## VeneerCalendar

| Field     | Value                                                                              |
| --------- | ---------------------------------------------------------------------------------- |
| Take when | The reader picks a day by its marks, a range, or a day with the month in view      |
| Refuse    | A date script of another library; a plain date: take an `input` with `type="date"` |
| Create    | `createVeneerCalendar(host, options)`; `createVeneerCalendarPlugin(options)`       |
| Host      | `data-vn-calendar` on an empty `div`                                               |

```html
<div class="d-flex align-items-center gap-2 mb-3">
	<button
		class="btn btn-body btn-sm"
		type="button"
		commandfor="hire"
		command="--previous"
		aria-label="Previous month"
		title="Previous month"
	>
		<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
			<use href="#chevron-left" />
		</svg>
	</button>
	<button class="btn btn-body btn-sm" type="button" commandfor="hire" command="--today">
		Today
	</button>
	<button
		class="btn btn-body btn-sm"
		type="button"
		commandfor="hire"
		command="--next"
		aria-label="Next month"
		title="Next month"
	>
		<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
			<use href="#chevron-right" />
		</svg>
	</button>
	<output
		class="d-flex align-items-center flex-grow-1 min-w-0 min-lh-2 small"
		aria-label="Chosen day"
	></output>
</div>
<div class="d-flex justify-content-center" id="hire" data-vn-calendar></div>
<input type="hidden" name="hire" />
```

Symbols: `chevron-left`, `chevron-right`.

| Option     | Attribute                              | Default                 | Effect                                                                                                                   |
| ---------- | -------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `month`    | `data-vn-calendar-month`               | the present month       | Month in view at first, as `YYYY-MM`                                                                                     |
| `min`      | `data-vn-calendar-min`                 | none                    | Earliest day, as `YYYY-MM-DD`                                                                                            |
| `max`      | `data-vn-calendar-max`                 | none                    | Latest day, as `YYYY-MM-DD`                                                                                              |
| `range`    | `data-vn-calendar-ranged`, by presence | `false`                 | Two presses choose a range                                                                                               |
| `refuse`   | `data-vn-calendar-refuse`              | none                    | Refused days, which no range crosses: the attribute lists them, separated by spaces; the option takes `(day) => boolean` |
| `marks`    | `data-vn-calendar-marks`               | none                    | Marked days: the attribute holds the id of a list with `time[datetime]` entries; the option takes a map of day to count  |
| `describe` | none                                   | `describeCalendarCount` | Words for the count of a marked day, from `(count)`                                                                      |
| `on`       | none                                   | none                    | Listeners `select`, `change`, `view`                                                                                     |

| Member                                                          | Returns                       | Effect                                                                   |
| --------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| `value`                                                         | `{ start, end } \| undefined` | The chosen days; one day has equal ends                                  |
| `month`                                                         | `string`                      | The month in view, as `YYYY-MM`                                          |
| `select(day)`                                                   | `boolean`                     | Chooses a day as a press does; `false`, with no event, for a refused day |
| `clear()`                                                       | `void`                        | Drops the choice                                                         |
| `refresh()`                                                     | `void`                        | Reads the marks, `refuse`, `lang`, and the present day again             |
| `command="--previous"`, `command="--today"`, `command="--next"` | none                          | Shows the month before, the present month, or the month after            |

| Event                | Cancelable | Detail      | Fires                                                               |
| -------------------- | ---------- | ----------- | ------------------------------------------------------------------- |
| `select.vn.calendar` | Yes        | `{ value }` | Before a choice; prevented, the former choice stays                 |
| `change.vn.calendar` | No         | `{ value }` | After the choice changed; `value` reads `undefined` after `clear()` |
| `view.vn.calendar`   | No         | `{ month }` | After another month came into view                                  |

| Code               | Thrown when                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `CALENDAR_OPTIONS` | A month or a day is no date, `min` is after `max`, or `data-vn-calendar-marks` names no element |

After:

- `reset` of the form: call `clear()`; the choice stays without it.
- `destroy()`: the month table is gone, and the host stays.

Rules:

- Write `value` from `change.vn.calendar` into the hidden `input` and the `output`: the engine writes no field. Take a range with equal ends as one day.
- Say in words why a day is refused: it takes `aria-disabled="true"` and the focus, and a press on it does nothing.
- Set `lang` on the host or a parent for the words and the first day of the week.
- Call `refresh()` after the entries of the marks list change.

## VeneerConfirm

| Field     | Value                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------- |
| Take when | A button does a small loss, and a second press confirms it in place                               |
| Refuse    | `confirm()`; a dialog for a small loss; a link; an option of `VeneerPalette`, which gates its own |
| Create    | `createVeneerConfirm(host, options)`; `createVeneerConfirmPlugin(options)`                        |
| Host      | `data-vn-confirm` on a `button`                                                                   |

```html
<button class="btn btn-body" type="button" data-vn-confirm>Delete</button>
```

| Part            | On       | Written by | Meaning                    |
| --------------- | -------- | ---------- | -------------------------- |
| `data-vn-armed` | The host | Engine     | Waits for the second press |

| Option     | Attribute                           | Default     | Effect                                                                                  |
| ---------- | ----------------------------------- | ----------- | --------------------------------------------------------------------------------------- |
| `describe` | none                                | `'Confirm'` | Armed label, from `(button)`                                                            |
| `duration` | none                                | `5000`      | Milliseconds that it stays armed; `0` waits for the second press, Escape, or lost focus |
| `keep`     | `data-vn-confirm-kept`, by presence | `false`     | Keeps the button's own content while armed                                              |
| `when`     | none                                | none        | Lets a press act at once on `false`, from `(button)`                                    |
| `on`       | none                                | none        | Listeners `arm`, `disarm`                                                               |

| Member           | Returns                            | Effect                                      |
| ---------------- | ---------------------------------- | ------------------------------------------- |
| `armed`          | `boolean`                          | The button waits for its second press       |
| `receive(event)` | `void`                             | Gates one event; the engine calls it itself |
| `hold`           | `VeneerHoldInterface \| undefined` | The restoration owner while armed           |

| Event               | Cancelable | Detail | Fires                                                              |
| ------------------- | ---------- | ------ | ------------------------------------------------------------------ |
| `arm.vn.confirm`    | No         | `{}`   | After the first press                                              |
| `disarm.vn.confirm` | No         | `{}`   | Before the second press acts, or after the button rests without it |

| Code             | Thrown when             |
| ---------------- | ----------------------- |
| `CONFIRM_BUTTON` | The host is no `button` |

After:

- `destroy()`: the label is back, with no event.

Rules:

- Do the work in the button's own `click`, `command`, or form submission: the first press reaches none of them.
- Confirm by two separate presses: the engine holds back the second click of a double click.
- Name the loss in `describe`, as in `() => 'Delete 3 files'`. Write no glyph in it: the engine draws a warning glyph before the words.
- Under `keep`, show the armed state by `patterns.md` § Confirm a destructive action.

## VeneerDrag

| Field     | Value                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| Take when | The reader sets the order of items, or moves them between lists                                                           |
| Refuse    | `draggable` with handlers of your own; a drag with no keys or buttons; files from outside: take `VeneerIntake`            |
| Create    | `createVeneerDragPlugin(options)`; `createVeneerDrag(host, options)` beside it for one host                               |
| Host      | `data-vn-drag` on a named `ul`, `ol`, `tbody`, or `div` with `role="list"`; one same value on each list that shares items |

```html
<div class="vstack gap-2">
	<ul class="list-group" id="tasks" aria-label="Tasks" data-vn-drag data-vn-disabling>
		<li class="list-group-item d-flex align-items-center gap-2" aria-label="Labels">
			<span class="flex-grow-1 min-w-0">Labels</span>
			<button
				class="btn btn-body btn-sm"
				type="button"
				commandfor="tasks"
				command="--previous"
				aria-label="Move Labels up"
				title="Move Labels up"
			>
				<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
					<use href="#arrow-up" />
				</svg>
			</button>
			<button
				class="btn btn-body btn-sm"
				type="button"
				commandfor="tasks"
				command="--next"
				aria-label="Move Labels down"
				title="Move Labels down"
			>
				<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
					<use href="#arrow-down" />
				</svg>
			</button>
			<button
				class="btn btn-body btn-sm"
				type="button"
				draggable="true"
				aria-label="Move Labels"
				title="Move Labels"
			>
				<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
					<use href="#grip-vertical" />
				</svg>
			</button>
		</li>
	</ul>
</div>
```

Symbols: `arrow-up`, `arrow-down`, `grip-vertical`.

| Part                                 | On                                | Written by | Meaning                                                                     |
| ------------------------------------ | --------------------------------- | ---------- | --------------------------------------------------------------------------- |
| `draggable="true"`                   | A grip in an item, or the item    | You        | Starts the drag, and takes Alt with an arrow key while it holds the focus   |
| `data-vn-key`                        | Each direct child, under `commit` | You        | A key that no other item of the lists carries                               |
| `data-vn-hint`                       | The host                          | You        | Text that an empty list shows                                               |
| `data-vn-dragging`, `data-vn-insert` | An item                           | Engine     | Moves with the drag; the edge of the drop: `top`, `right`, `bottom`, `left` |
| `data-vn-over`                       | The host                          | Engine     | A drag is over the list                                                     |

| Option         | Attribute                        | Default            | Effect                                                                                                        |
| -------------- | -------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------- |
| `availability` | `data-vn-disabling`, by presence | `false`            | Disables each command button that would move nothing                                                          |
| `layout`       | `data-vn-layout`                 | `'linear'`         | `'grid'` for items that wrap into rows                                                                        |
| `selection`    | none                             | none               | Returns the selected direct children of `(source)`, which move together                                       |
| `refuse`       | none                             | none               | Returns the sentence that refuses `{ anchor, members, source, target }` from another list, or `undefined`     |
| `commit`       | none                             | none               | Moves `{ anchor, keys, source, target, before, from, to, by }` in your data; returns `true` after it rendered |
| `describe`     | none                             | `describeDragMove` | Status sentence from `{ count, position, total, label }`; the name of the status output from no argument      |
| `on`           | none                             | none               | Listeners `start`, `move`, `end`                                                                              |

| Member                                                                              | Returns              | Effect                                                         |
| ----------------------------------------------------------------------------------- | -------------------- | -------------------------------------------------------------- |
| `refresh()`                                                                         | `void`               | Sets the command buttons again under `availability`            |
| `end(native)`                                                                       | `void`               | Ends a drag; `true` leaves one by touch or pen                 |
| `layout`                                                                            | `'linear' \| 'grid'` | The layout in force                                            |
| `receive(event, item)`                                                              | `void`               | Takes one input event; the plugin calls it                     |
| `command="--previous"`, `command="--next"`, `command="--first"`, `command="--last"` | none                 | From a button in an item: moves it by one place, or to an end  |
| `command="--backward"`, `command="--forward"`                                       | none                 | From a button in an item: moves it to the list before or after |

| Event           | Cancelable | Detail                                      | Fires                                                                                              |
| --------------- | ---------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `start.vn.drag` | Yes        | `{ anchor, members }`                       | On the list that holds the items, before a drag, a key, or a command                               |
| `move.vn.drag`  | Yes        | `{ anchor, members, source, from, to, by }` | On the list that takes the items, before they move; `by` reads `pointer`, `keyboard`, or `command` |
| `end.vn.drag`   | No         | `{ anchor, members, outcome }`              | On the list that held the items; `outcome` reads `moved`, `unchanged`, or `interrupted`            |

| Code          | Thrown when                                                     |
| ------------- | --------------------------------------------------------------- |
| `TREE_LAYOUT` | `layout` reads `'grid'` on a host whose `VeneerTree` moves rows |

After:

- `destroy()`: the status output is gone, each button has its own `disabled` state back, and the order stays.

Rules:

- Compose `createVeneerDragPlugin()` in the scope even where you call the factory: the plugin brings the pointer, the keys, and the commands.
- Keep the list in the `vstack gap-2`: the engine writes its status `output` after the list, and an empty one takes a row elsewhere.
- Where lists share items, give each item `--backward` and `--forward` buttons too.
- Return a whole sentence from `refuse`: the status output says it, the list takes `drag-danger` and no drop line, `move.vn.drag` does not fire, and `outcome` reads `unchanged`.
- Give a draggable item `tabindex="0"`. Write `aria-disabled="true"` on an item that must stay.
- Phone: write `draggable` on a grip, never on a whole item of a list that scrolls. A finger on a `draggable` part scrolls nothing.
- Save the order on `end.vn.drag` when `outcome` reads `moved`, and read the list from `members[0].parentElement`.
- Pass one `commit` function to every list that shares items, through the plugin, where a framework renders them.

## VeneerMenu

| Field     | Value                                                                                     |
| --------- | ----------------------------------------------------------------------------------------- |
| Take when | A right press, the Menu key, or Shift+F10 on a part opens the actions of its menu button  |
| Refuse    | A `contextmenu` handler; an action in that menu alone                                     |
| Create    | `createVeneerMenuPlugin(options)` beside `createBootstrapPlugins()`; no factory           |
| Host      | `data-vn-menu` on a `button` with `data-bs-toggle="dropdown"`, beside its `dropdown-menu` |

```html
<div class="card" id="manifest" tabindex="0" role="group" aria-label="manifest.pdf">
	<div class="card-body d-flex align-items-center gap-2">
		<span class="flex-grow-1 min-w-0">manifest.pdf</span>
		<div class="dropdown">
			<button
				class="btn btn-body btn-sm"
				type="button"
				data-bs-toggle="dropdown"
				aria-expanded="false"
				aria-label="More"
				title="More"
				data-vn-menu
				data-vn-targets="manifest"
			>
				<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
					<use href="#three-dots" />
				</svg>
			</button>
			<div class="dropdown-menu dropdown-menu-end">
				<button class="dropdown-item" type="button">Rename</button>
			</div>
		</div>
	</div>
</div>
```

Symbols: `three-dots`.

| Part | On                            | Written by | Meaning                               |
| ---- | ----------------------------- | ---------- | ------------------------------------- |
| `id` | Each part that opens the menu | You        | The name that `data-vn-targets` lists |

| Option    | Attribute                       | Default | Effect                                                                                            |
| --------- | ------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `context` | `data-vn-targets`               | none    | Parts that open the menu: the attribute lists ids, separated by spaces; the option takes elements |
| `pointer` | `data-vn-detached`, by presence | `false` | Opens the menu at the pointer in place of the button                                              |

| Member     | Returns                      | Effect                                                     |
| ---------- | ---------------------------- | ---------------------------------------------------------- |
| `dropdown` | `BootstrapDropdownInterface` | Opens by `dropdown.show()` and closes by `dropdown.hide()` |

| Code            | Thrown when                       |
| --------------- | --------------------------------- |
| `DROPDOWN_MENU` | The button has no `dropdown-menu` |

After:

- `destroy()`: each part has the browser's own menu back, and a Dropdown that Bootstrap's plugin built stays.

Rules:

- Keep the button in view, and do the work in each item's own `click`. Write one button and one menu for each record: no event names the part that opened the menu.
- Write `disabled` on the button to give its parts the browser's own menu.
- Give each part that holds no control `tabindex="0"`, a role, and a name.

## VeneerOverflow

| Field     | Value                                                                               |
| --------- | ----------------------------------------------------------------------------------- |
| Take when | A row of tabs, pills, links, or buttons can be wider than its place                 |
| Refuse    | Tabs that wrap to a second row; a copy of an item in the menu                       |
| Create    | `createVeneerOverflowPlugin(options)` beside `createBootstrapPlugins()`; no factory |
| Host      | `data-vn-overflow` on the row                                                       |

```html
<nav class="nav nav-pills gap-1" aria-label="Records" data-vn-overflow>
	<a class="nav-link active" aria-current="page" href="#parcels">Parcels</a>
	<a class="nav-link" href="#claims">Claims</a>
	<div class="dropdown" data-vn-overflow-more hidden>
		<button
			class="nav-link dropdown-toggle"
			type="button"
			data-bs-toggle="dropdown"
			data-bs-return-focus="true"
			aria-expanded="false"
		>
			More
		</button>
		<div class="dropdown-menu dropdown-menu-end"></div>
	</div>
</nav>
```

| Part                    | On                        | Written by | Meaning                                                              |
| ----------------------- | ------------------------- | ---------- | -------------------------------------------------------------------- |
| `data-vn-overflow-more` | The last child of the row | You        | Holds the More button and an empty `dropdown-menu`; carries `hidden` |

| Option | Attribute | Default | Effect            |
| ------ | --------- | ------- | ----------------- |
| `on`   | none      | none    | Listener `change` |

| Event                | Cancelable | Detail      | Fires                                                                |
| -------------------- | ---------- | ----------- | -------------------------------------------------------------------- |
| `change.vn.overflow` | No         | `{ count }` | After the count of items behind More changed, the first fit included |

| Code               | Thrown when                                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| `OVERFLOW_ANATOMY` | No child carries `data-vn-overflow-more`, or it lacks a `data-bs-toggle="dropdown"` or a `dropdown-menu` |

After:

- `destroy()`: every item stands in the row with its classes.

Rules:

- Write the More part of a `ul` as `li class="nav-item dropdown"`, with `role="presentation"` on it and on its menu under a `tablist`. Leave `nav-item` out in a `nav`.
- Find an item by its `id`, never by its place: the engine moves it into the menu and back.
- Add `text-nowrap` to a row of buttons in a `d-flex`, and give each button a word: the menu shows it as a line.
- Write `data-vn-rove` beside it on a toolbar: the arrow keys reach More.

## VeneerRove

| Field     | Value                                                                           |
| --------- | ------------------------------------------------------------------------------- |
| Take when | One Tab stop serves a whole toolbar or menu bar, and the arrow keys move in it  |
| Refuse    | `tabindex` writes of your own; a `tablist`, whose keys Bootstrap's tabs own     |
| Create    | `createVeneerRovePlugin(options)` beside `createBootstrapPlugins()`; no factory |
| Host      | `data-vn-rove` on a named element with a `role`, such as `toolbar` or `menubar` |

```html
<div class="btn-toolbar gap-2" role="toolbar" aria-label="Label text" data-vn-rove>
	<button class="btn btn-body active" type="button" aria-pressed="true">Bold</button>
	<button class="btn btn-body" type="button" aria-pressed="false">Italic</button>
</div>
```

| Part                          | On         | Written by | Meaning                                                     |
| ----------------------------- | ---------- | ---------- | ----------------------------------------------------------- |
| `aria-orientation="vertical"` | The host   | You        | Up and Down move in place of Left and Right                 |
| `aria-disabled="true"`        | An item    | You        | Stays in the order of the keys; a `disabled` item leaves it |
| `tabindex`                    | Every item | Engine     | `0` on the Tab stop, `-1` on the rest                       |

| Option | Attribute                        | Default | Effect                                    |
| ------ | -------------------------------- | ------- | ----------------------------------------- |
| `wrap` | `data-vn-rove-wrap`, by presence | `false` | An arrow key at one end goes to the other |

| Member   | Returns                    | Effect                           |
| -------- | -------------------------- | -------------------------------- |
| `active` | `HTMLElement \| undefined` | The item that holds the Tab stop |

| Code           | Thrown when            |
| -------------- | ---------------------- |
| `ROVE_ANATOMY` | The host has no `role` |

After:

- `destroy()`: each `tabindex` is back, and an open menu stays open.

Rules:

- Write `aria-pressed` and `active` together in the `click` of a button that holds a state: the engine moves the focus alone.
- Take `role="menubar"` only where every item is a `dropdown` toggle. Write `role="menuitem"`, `aria-haspopup="menu"`, and `data-bs-return-focus="true"` on each toggle, `role="menu"` with a name on its `dropdown-menu`, `role="menuitem"` on each `dropdown-item`, and `role="none"` on each `dropdown` and `li`.
- Put a text field, a `select`, a range, or a radio last in the bar: it keeps its own keys and its own Tab stop.

## VeneerToaster

| Field     | Value                                                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Take when | A result has no place beside its control, or results arrive in a burst                                                                  |
| Refuse    | A toast for an error that needs action: write it in the page or the dialog; one timer for each toast; a padding utility on a fixed host |
| Create    | `createVeneerToaster(host, options)`; `createVeneerToasterPlugin(options)`; either beside `createBootstrapPlugins()`                    |
| Host      | `data-vn-toaster` on the `toast-container`                                                                                              |

```html
<div
	class="toast-container position-fixed bottom-0 end-0 align-items-end"
	role="group"
	aria-label="Receipts"
	data-vn-toaster
>
	<template data-vn-toast="receipt">
		<div class="toast bg-body" aria-atomic="true">
			<div class="d-flex align-items-center">
				<div class="toast-body me-auto" data-vn-toast-text></div>
				<button
					class="btn-close me-2"
					type="button"
					data-bs-dismiss="toast"
					aria-label="Close"
					title="Close"
				></button>
			</div>
		</div>
	</template>
	<p class="badge text-bg-secondary" data-vn-toaster-more></p>
</div>
```

| Part                                        | On                              | Written by | Meaning                                                                                  |
| ------------------------------------------- | ------------------------------- | ---------- | ---------------------------------------------------------------------------------------- |
| `data-vn-toast`                             | A direct `template` of the host | You        | One look that holds one `toast`; its value is the `template` of a push                   |
| `data-vn-toast-text`, `data-vn-toast-title` | An element of the template      | You        | Receives `text`, required; receives `title`                                              |
| `data-vn-toast-arrivals`                    | An element of the template      | You        | Receives the arrivals of a `key`, from the second push                                   |
| `data-vn-toast-time`                        | An element of the template      | You        | Draws the time left                                                                      |
| `data-vn-toaster-more`                      | An element after the templates  | You        | Receives the words for the waiting toasts                                                |
| `data-vn-severity`, `data-vn-silent`        | A `toast` that you author       | You        | `alert` speaks at once and counts outside `limit`; speaks nothing                        |
| `data-vn-toaster-waiting`, `data-vn-paused` | The host                        | Engine     | How many toasts wait; every timer rests, as while the pointer or the focus is on a toast |

| Option     | Attribute                        | Default                | Effect                                                                                     |
| ---------- | -------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------ |
| `limit`    | `data-vn-limit`                  | `3`                    | Most status toasts that show together                                                      |
| `delay`    | `data-vn-delay`                  | `5000`                 | Milliseconds for a toast that carries no delay                                             |
| `order`    | `data-vn-order`                  | `'ascending'`          | `'descending'` puts an arrival first                                                       |
| `swipe`    | `data-vn-swipeable`, by presence | `false`                | A sideways swipe by touch dismisses                                                        |
| `shortcut` | `data-vn-shortcut`               | none                   | One letter or digit; Control or Meta with it moves the focus into the stack and back       |
| `overlay`  | `data-vn-overlay`, by presence   | `false`                | Holds arrivals and timers while a dialog, a drawer, or a full-screen part covers the stack |
| `describe` | none                             | `describeToasterCount` | Words for the waiting toasts, from `(count)`                                               |
| `on`       | none                             | none                   | Listeners `admit`, `release`                                                               |

| Member          | Returns                                             | Effect                                                                                                                                                                           |
| --------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `push(input)`   | `HTMLElement \| undefined`                          | Queues a toast, or rewrites the one of the same `key`; `input` takes `text`, and `title`, `template`, `delay`, `autohide`, `severity` (`'status'` or `'alert'`), `silent`, `key` |
| `clear()`       | `void`                                              | Drops every waiting toast and hides every shown one                                                                                                                              |
| `toasts`        | `ReadonlyMap<HTMLElement, BootstrapToastInterface>` | The waiting and the shown toasts with their controllers                                                                                                                          |
| `holds`, `hold` | `VeneerHoldInterface`                               | The restoration owners: of each toast, in a map by its element; of the stack                                                                                                     |

| Event                | Cancelable | Detail              | Fires                                                                                |
| -------------------- | ---------- | ------------------- | ------------------------------------------------------------------------------------ |
| `admit.vn.toaster`   | Yes        | `{ toast }`         | Before a toast shows; prevented, a pushed one is removed                             |
| `release.vn.toaster` | No         | `{ toast, reason }` | After a toast left; `reason` reads `delay`, `dismiss`, `escape`, `swipe`, or `clear` |

| Code              | Thrown when                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| `TOASTER_ANATOMY` | A push finds no `template` of its name, or one that lacks a single `toast` with `data-vn-toast-text`    |
| `TOASTER_OPTIONS` | `limit` is no whole number from `1`, or a `delay`, an `order`, a `shortcut`, or a `severity` is invalid |

After:

- `destroy()`: each pushed toast is gone, each authored one stays, and the host is as you wrote it.

Rules:

- Author one stack for the page, with one template for each look, and a second one only inside a dialog that raises results of its own. Write `data-vn-overlay` where the page opens a `modal` or an `offcanvas`.
- Pass `autohide: false` to keep a toast until it is dismissed. Pass `delay` to end an alert, or a toast that holds a control beside its close button.
- Pass one `key` to turn work that waits into its result in the same toast.
- Commit an Undo toast's work on `release.vn.toaster`, for each toast that your Undo handler did not record.
- Put `data-vn-toast-text` on a `span` beside a button or a glyph, never around it. Give an alert a glyph.
- Phone: write no width. Under `sm`, a `position-fixed` stack and its toasts take the full width.

## VeneerTree

| Field     | Value                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------- |
| Take when | Nested rows have many levels, load late, carry checks, move, or need the arrow keys                      |
| Refuse    | Arrow keys of your own; a nested list in the host; two levels with few entries: take `details` in a `ul` |
| Create    | `createVeneerTreePlugin(options)`; no factory                                                            |
| Host      | `data-vn-tree` on a named element with `role="tree"`                                                     |

```html
<div class="list-group" role="tree" aria-label="Folders" data-vn-tree>
	<div
		class="list-group-item list-group-item-action"
		role="treeitem"
		aria-level="1"
		aria-expanded="true"
	>
		Projects
	</div>
	<a
		class="list-group-item list-group-item-action active"
		role="treeitem"
		aria-level="2"
		aria-current="page"
		href="#brief"
		>Brief</a
	>
</div>
```

| Part                   | On                                 | Written by | Meaning                                                |
| ---------------------- | ---------------------------------- | ---------- | ------------------------------------------------------ |
| `role="treeitem"`      | Each direct child of the host      | You        | One row; its children follow it as the next rows       |
| `aria-level`           | Each row                           | You        | Depth from `1`; a child is one deeper than its parent  |
| `aria-expanded="true"` | A parent row                       | You        | Starts open; a parent without it starts closed         |
| `data-vn-lazy`         | A row with no children in the page | You        | Asks for its children by `request.vn.tree` as it opens |
| `data-vn-container`    | An empty row                       | You        | Takes children in a move                               |
| `data-vn-current`      | A row                              | Engine     | Holds the Tab stop                                     |

| Option    | Attribute                        | Default        | Effect                                                                                                                                                                    |
| --------- | -------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reorder` | `data-vn-reorder`, by presence   | none           | Moves branches; the option takes `depth`, the deepest level, `accept(move)`, which refuses on `false`, and `describe`, the status sentence, `describeTreeMove` by default |
| `check`   | `data-vn-checkable`, by presence | `false`        | Keeps the checkbox of each parent in step with the rows under it                                                                                                          |
| `match`   | none                             | `computeMatch` | Decides which rows a filter shows, from `(node, query)`                                                                                                                   |
| `on`      | none                             | none           | Listeners `request`, `load`, `error`, `filter`, `move`, `change`                                                                                                          |

| Member                                                                                  | Returns                    | Effect                                                                                                |
| --------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------- |
| `active`                                                                                | `HTMLElement \| undefined` | The row that holds the Tab stop                                                                       |
| `activate(node)`, `reveal(node)`                                                        | `boolean`                  | Focuses a row that shows; opens every parent of a row                                                 |
| `expand(node)`, `collapse(node)`                                                        | `boolean`                  | Opens a parent or asks for its children; closes it                                                    |
| `filter(query)`                                                                         | `void`                     | Shows the rows that match, with their parents; a blank text ends it                                   |
| `can(node, placement)`, `move(node, placement)`                                         | `boolean`                  | Tests a move; moves a branch under `placement.parent`, before `placement.before` or last              |
| `refresh()`                                                                             | `void`                     | Reads the levels and the checks again                                                                 |
| `command="--previous"`, `command="--next"`, `command="--indent"`, `command="--outdent"` | none                       | Under `reorder`: moves the active branch, or the one that holds the button, by one place or one level |

| Event             | Cancelable | Detail                                                      | Fires                                                                       |
| ----------------- | ---------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| `request.vn.tree` | Yes        | `{ node, signal, respond }`                                 | As a `data-vn-lazy` row opens                                               |
| `load.vn.tree`    | No         | `{ node, children }`                                        | After the children stand in the tree                                        |
| `error.vn.tree`   | No         | `{ node, error }`                                           | After a request failed, or a change of the rows broke the levels            |
| `filter.vn.tree`  | No         | `{ query, count, partial }`                                 | After a filter; `partial` reads `true` while a lazy row is not loaded       |
| `move.vn.tree`    | Yes        | `{ node, members, source, target, level, position, total }` | Before a branch moves                                                       |
| `change.vn.tree`  | No         | The detail of `move.vn.tree`, or `{ node, leaves }`         | After a branch moved, or after a check; `leaves` holds the checked end rows |

| Code            | Thrown when                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| `TREE_ANATOMY`  | The host lacks `role="tree"`, or a `role="treeitem"` is no direct child of it                                        |
| `TREE_LEVEL`    | An `aria-level` is no whole number from `1` or skips a level, or `depth` is no whole number from `1`                 |
| `TREE_LAYOUT`   | The host takes `reorder` and the grid layout of `VeneerDrag`                                                         |
| `TREE_CHILDREN` | Never: `error.vn.tree` carries it when a response holds a row twice, a row in the page, or an element that is no row |

After:

- `reset` of the form, under `data-vn-checkable`: the boxes and their parents are back, with no `change.vn.tree`. Write your count again in a task after the `reset` event.
- `destroy()`: the loaded rows and the status output are gone, the attributes are back, and the moved order and the checks stay.

Rules:

- Write a place as an `a` row, with `active` and `aria-current="page"` on the present one. Act in the `click` of any other row: Enter clicks a row too.
- Write `aria-disabled="true"` on a row that must not open.
- Call `respond(children)` inside the `request.vn.tree` listener, with detached `role="treeitem"` rows or a promise of them, and pass `signal` to the source. Write the wait and the fault in a `role="status"` line of your own.
- Offer the four commands as buttons with `data-vn-reorder`, and put them and the host in a `vstack gap-2`. Alt with an arrow key on the row does the same.
- For a drag under `data-vn-reorder`, add `data-vn-drag` to the host, `createVeneerDragPlugin()` to the scope, and to each row `d-flex align-items-center` and a last `span class="btn btn-body btn-sm ms-auto"` with `draggable="true"`, `aria-hidden="true"`, and the `grip-vertical` icon.
- Put one `form-check-input` in each row under `data-vn-checkable`, with a `name` and a `value` on the end rows alone. Call `refresh()` after your script writes one, and tell a check from a move by `'leaves' in event.detail`.
- Add `tree-lines` to the host for lines between the levels.
