# Form engines

## Read a card

- Paste the fence, then replace its ids, names, and words. Add each symbol of the `Symbols` row to the frame: `screen.md` § Draw an icon.
- Import what `Create` names from `@orkestrel/veneer/browser`.
- Write a part whose `Written by` cell reads `You`. Only read a part whose cell reads `Engine`.
- Set an option by its `Attribute` on the host. Pass it to the factory or the plugin when that cell reads `none`.
- Listen by `scope.md` § Listen to events. Run a `command` by `scope.md` § Invoke commands.
- Expect `element`, `destroyed`, and `destroy()` on every controller: no card lists them. Expect each field to keep its value after `destroy()`.

## VeneerAttach

| Field     | Value                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------ |
| Take when | One form posts the files of several picks                                                        |
| Refuse    | A file list of your own; `VeneerIntake` alone in a form that posts: it empties the input         |
| Create    | `createVeneerAttach(host, options)`; `createVeneerAttachPlugin(options)`                         |
| Host      | `data-vn-attach` beside `data-vn-intake="INPUT_ID"` on a `div` that wraps the input and the list |

```html
<div class="drop-zone rounded-3 p-3" data-vn-attach data-vn-intake="permits" data-vn-limit="5">
	<div class="d-flex align-items-center gap-2 mb-2">
		<label class="form-label mb-0" for="permits">Permits</label>
		<output
			class="flex-grow-1 text-end small min-lh-1"
			for="permits"
			aria-label="Permits result"
		></output>
	</div>
	<input
		class="form-control"
		id="permits"
		name="permits"
		type="file"
		accept=".pdf,application/pdf"
		multiple
		aria-describedby="permits-hint"
	/>
	<p class="form-text mb-0" id="permits-hint">
		PDF, 5 files at most. <span class="d-none d-lg-inline">Drop them here or choose them.</span>
	</p>
	<ul class="list-group mt-2" data-vn-files aria-label="Attached permits"></ul>
</div>
```

| Part            | On             | Written by | Meaning                                           |
| --------------- | -------------- | ---------- | ------------------------------------------------- |
| `data-vn-files` | One empty `ul` | You        | Receives a row with a remove button for each file |

| Option     | Attribute       | Default              | Effect                                 |
| ---------- | --------------- | -------------------- | -------------------------------------- |
| `limit`    | `data-vn-limit` | none                 | Most files in the list                 |
| `describe` | none            | `describeAttachFile` | Name of a remove button, from `(file)` |
| `on`       | none            | none                 | Listeners `change`, `error`            |

| Member                    | Returns                 | Effect                                                                                                       |
| ------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `files`                   | `readonly File[]`       | The files that the form posts, in order                                                                      |
| `remove(file)`, `clear()` | `boolean`               | Removes one entry of `files`; removes every file; `false`, with the list kept, while the input is `disabled` |
| `intake`                  | `VeneerIntakeInterface` | The intake of the host                                                                                       |

| Event              | Cancelable | Detail                     | Fires                                                                           |
| ------------------ | ---------- | -------------------------- | ------------------------------------------------------------------------------- |
| `change.vn.attach` | No         | `{ files }`                | After the list changed                                                          |
| `error.vn.attach`  | No         | `{ reason, files, error }` | After a refusal that kept the list; `reason` is `limit`, `multiple`, or `write` |

| Code             | Thrown when                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------- |
| `ATTACH_ANATOMY` | The host lacks `data-vn-attach`, `data-vn-intake`, or one empty `ul` with `data-vn-files` |
| `ATTACH_LIMIT`   | `limit` is no whole number from `1`                                                       |

After:

- Form reset: the list is empty, and `change` fires.
- `destroy()`: the rows are gone, and the intake that it started has ended.

Rules:

- Give the input a `name` and `multiple`, and the form `method="post" enctype="multipart/form-data"`. Read `new FormData(form)` where your script sends it.
- Set the types, the size, and the count of one pick by § VeneerIntake: its attributes, events, and codes hold on this host, with no plugin of its own.
- Write the refusals of `refuse.vn.intake` and `error.vn.attach` in the `output`.

## VeneerEditor

| Field     | Value                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| Take when | The reader writes a note or a reply with headings, lists, links, or bold words                             |
| Refuse    | A `textarea` of Markdown; `execCommand` in your script; a document with a table, a picture, or a task item |
| Create    | `createVeneerEditor(host, options)`; `createVeneerEditorPlugin(options)`                                   |
| Host      | `data-vn-editor` with an `id`, on a `card` around the toolbar and the region                               |
| Symbols   | `bold`, `list`, `link`                                                                                     |

```html
<div class="card" id="reply" data-vn-editor data-vn-editor-level="3">
	<div
		class="card-header d-flex gap-1 p-1"
		role="toolbar"
		aria-label="Reply formats"
		aria-controls="reply-text"
		data-vn-rove
	>
		<button
			class="btn btn-body"
			type="button"
			command="--link"
			commandfor="reply"
			aria-label="Link"
			data-bs-toggle="popover"
			data-bs-placement="bottom-start"
			data-bs-auto-close="outside"
			data-bs-role="dialog"
			data-bs-return-focus="true"
			data-vn-popover="reply-link"
		>
			<svg width="1em" height="1em" fill="currentColor" aria-hidden="true">
				<use href="#link" />
			</svg>
		</button>
		<button
			class="btn btn-body"
			type="button"
			command="--bold"
			commandfor="reply"
			aria-label="Bold"
		>
			<svg width="1em" height="1em" fill="currentColor" aria-hidden="true">
				<use href="#bold" />
			</svg>
		</button>
		<button
			class="btn btn-body"
			type="button"
			command="--list"
			commandfor="reply"
			aria-label="List"
		>
			<svg width="1em" height="1em" fill="currentColor" aria-hidden="true">
				<use href="#list" />
			</svg>
		</button>
	</div>
	<div
		class="form-control prose border-0 rounded-top-0"
		id="reply-text"
		contenteditable="true"
		role="textbox"
		aria-multiline="true"
		aria-label="Reply"
		aria-placeholder="Write the reply"
		data-vn-editor-region
	></div>
	<textarea name="reply" hidden data-vn-editor-control></textarea>
</div>
<template data-vn-popover="reply-link">
	<div class="popover" aria-label="Link">
		<div class="popover-arrow"></div>
		<form class="popover-body d-flex gap-1 p-2">
			<input
				class="form-control"
				type="url"
				required
				autofocus
				aria-label="Address"
				placeholder="https://"
			/>
			<button class="btn btn-body" type="submit" command="--link" commandfor="reply">Set</button>
			<button class="btn btn-body" type="button" command="--unlink" commandfor="reply">
				Remove
			</button>
		</form>
	</div>
</template>
```

| Part                     | On                            | Written by | Meaning                                                               |
| ------------------------ | ----------------------------- | ---------- | --------------------------------------------------------------------- |
| `data-vn-editor-region`  | The `contenteditable` element | You        | Holds the document                                                    |
| `data-vn-editor-control` | A `textarea` with `hidden`    | You        | Carries the markup in a form; leave it out where no form reads it     |
| `data-vn-editor-empty`   | The region                    | Engine     | Stands while the region has no text, and shows its `aria-placeholder` |

| Option     | Attribute              | Default | Effect                                                             |
| ---------- | ---------------------- | ------- | ------------------------------------------------------------------ |
| `level`    | `data-vn-editor-level` | `2`     | The heading that `--heading` writes, `1` to `6`                    |
| `sanitize` | none                   | none    | A function from the markup of the control to the markup that loads |
| `on`       | none                   | none    | Listeners `command` and `change`                                   |

| Member                                      | Returns       | Effect                                                              |
| ------------------------------------------- | ------------- | ------------------------------------------------------------------- |
| `value`                                     | `string`      | The markup of the document; an empty string without text            |
| `active`                                    | `ReadonlySet` | The commands whose format holds the selection                       |
| `apply(command)`                            | `boolean`     | Runs a command; `false` for a refusal                               |
| `refresh()`                                 | none          | Loads the `value` that your script wrote into the `textarea`        |
| `region`, `control`                         | `HTMLElement` | The two parts; `control` is absent without a `textarea`             |
| `command="--bold"`, `--italic`, `--code`    | none          | Marks the selected words                                            |
| `command="--link"`, `--unlink`              | none          | Links the words to the `url` field of the form, or removes the link |
| `command="--heading"`, `--quote`, `--fence` | none          | Turns one block, and a second press turns it back                   |
| `command="--list"`, `--ordered`             | none          | Lists each selected line, and a second press returns the paragraphs |
| `command="--undo"`, `--redo`                | none          | Takes one step back; takes it again                                 |

| Event               | Cancelable | Detail                 | Fires                                                         |
| ------------------- | ---------- | ---------------------- | ------------------------------------------------------------- |
| `command.vn.editor` | Yes        | `{ command, trigger }` | Before a command writes                                       |
| `change.vn.editor`  | No         | `{ value }`            | After a letter, a paste, a command, an undo, or a `refresh()` |

| Code             | Thrown when                                                |
| ---------------- | ---------------------------------------------------------- |
| `EDITOR_ANATOMY` | The host has no region, or its control is not a `textarea` |

After:

- `destroy()`: the `textarea` keeps the value, the text stays, and each button has its own classes back.

Rules:

- Pass `createBootstrapPopoverPlugin({ boot: true })` beside the engine, or the Link button opens nothing. Give the popover a `data-bs-container` outside your own form.
- Write Link early in a toolbar that folds by `data-vn-overflow`: a popover closes with a button that hides.
- Set `required`, `readonly`, and `disabled` on the `textarea`: it holds the value after each letter, and its state locks the region. Read a count or an `error` from `change.vn.editor`.
- Write a link with `http:`, `https:`, `mailto:`, `tel:`, or no scheme; the engine refuses every other address.
- Undo in a script by `apply('--undo')`. The Undo button rests while the last change of the page stands in another field.
- Expect the text of a paste without its look. Clean the markup again where your server takes it.

## VeneerForm

| Field     | Value                                                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Take when | One field's rule reads another field, or the reader can leave with edits                                                      |
| Refuse    | `is-invalid` writes of your own; a copy of the values that you compare; a form that the browser's own rules serve             |
| Create    | `createVeneerForm(form, model, options)`; `createVeneerFormPlugin(resolve, options)`, where `resolve(form)` returns the model |
| Host      | `data-vn-form` on a `form`                                                                                                    |

```html
<form class="card shadow-sm" data-vn-form aria-label="Vessel">
	<div class="card-body">
		<label class="form-label" for="vessel">Vessel (required)</label>
		<input
			class="form-control"
			id="vessel"
			name="vessel"
			type="text"
			placeholder="Baltic Wind"
			autocomplete="off"
		/>
		<div id="vessel-feedback"></div>
	</div>
	<div class="card-footer d-flex align-items-center gap-2">
		<button class="btn btn-primary" type="submit">Save</button>
		<output
			class="d-flex align-items-center flex-grow-1 min-w-0 min-lh-2 small"
			aria-label="Save result"
		></output>
	</div>
</form>
```

| Part              | On        | Written by | Meaning                                                                    |
| ----------------- | --------- | ---------- | -------------------------------------------------------------------------- |
| `data-vn-changed` | A control | Engine     | Its value differs from the saved one; `form-control-flush` alone paints it |

| Option    | Attribute | Default | Effect                                                                                                                                  |
| --------- | --------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `binding` | none      | none    | `{ feedback, summary, defer, reveal, presentations, on, error }`; take the factory for it, because a plugin shares it between its forms |
| `guard`   | none      | `true`  | Asks before the page unloads with unsaved changes                                                                                       |
| `reserve` | none      | `false` | Keeps one line free under each field for its message                                                                                    |
| `on`      | none      | none    | Listeners `dirty`, `clean`, `render`                                                                                                    |

| Member     | Returns                | Effect                                                     |
| ---------- | ---------------------- | ---------------------------------------------------------- |
| `document` | `FormInterface`        | The model                                                  |
| `binding`  | `FormBindingInterface` | The field binding; `refresh()` reads fields that you added |

| Event                            | Cancelable | Detail | Fires                                                                     |
| -------------------------------- | ---------- | ------ | ------------------------------------------------------------------------- |
| `dirty.vn.form`, `clean.vn.form` | No         | none   | After the values first differ from the saved ones; after they match again |
| `render.vn.form`                 | No         | none   | After the engine wrote the fields, at the start too                       |

| Code            | Thrown when                                     |
| --------------- | ----------------------------------------------- |
| `FORM_HOST`     | The plugin meets a host that is no `form`       |
| `FORM_BINDING`  | `binding` is read before the factory returns    |
| `FORM_DOCUMENT` | The factory names another model for a live form |

After:

- Form reset: the fields hold the saved values, and the messages are gone.
- `destroy()`: the messages and the marks are gone, and the model stays: call `model.destroy()` after it.

Rules:

- Build the model with `createForm` of `@orkestrel/form`: `createForm({ fields: [{ control: 'text', name: 'vessel', label: 'Vessel', rule: { required: true } }] }, { values, messages })`. Match each `name` to a field, and write the starting value of each field in `values`: the engine overwrites the markup's own.
- Set `control` by the element: `text` for a text, email, url, tel, or search input; `editor` for a `textarea`; `select` with `choices: [{ value, label }]` for a `select` or radios; `confirm` for one checkbox; `checkbox` with `choices` for several; `datetime` for `datetime-local`; `number`, `date`, `time`, `color`, `password`, or `file` for that `type`. A wrong pair throws from the factory, and the plugin leaves the form alone with no error.
- Write rules in `rule`, in the place of the element's attributes: `required`, `minimum`, `maximum`, `step`, `pattern`, `email`, `url`, `integer`, `alphanumeric`. Read `minimum` and `maximum` as a count of characters for text, and as the value for a number. Word each rule in `messages` by its name, as in `messages: { required: 'Enter a vessel.' }`.
- Read another field in `custom`, which returns `true` or the message, and pass a blank field: `custom: (value, values) => value === undefined || value === values.port || 'Choose the same port.'`.
- Pass `binding: { feedback: new Map([['vessel', element]]) }` with one empty element with no class for each field: the engine writes its classes. Pass an empty element as `summary` for a list of every message. Pass `defer: true` where a message can move a button.
- Save in `binding: { on: { submit: (receipt) => {} } }`: send `receipt.values`, then call `model.accept(receipt)`. On a failure call `model.invalidate(name, message, receipt)` for a refused field, then `model.abort(receipt)`. Call one of `accept` and `abort` each time: until then the form refuses the next submission.

## VeneerIntake

| Field     | Value                                                                                                                             |
| --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Take when | A type, size, or count rule, or a drop target                                                                                     |
| Refuse    | A `dragover` handler of your own; a plain pick of any file: take `form-control`; a form that posts the files: take `VeneerAttach` |
| Create    | `createVeneerIntake(host, input, options)`; `createVeneerIntakePlugin(options)`                                                   |
| Host      | `data-vn-intake="INPUT_ID"` on a `div` that wraps the input, or on one that wraps the page, without `drop-zone`                   |

```html
<div class="drop-zone rounded-3 p-3" data-vn-intake="papers" data-vn-size="5242880">
	<div class="d-flex align-items-center gap-2 mb-2">
		<label class="form-label mb-0" for="papers">Papers</label>
		<output
			class="flex-grow-1 text-end small min-lh-1"
			for="papers"
			aria-label="Papers result"
		></output>
	</div>
	<input
		class="form-control"
		id="papers"
		type="file"
		accept=".pdf,application/pdf"
		multiple
		aria-describedby="papers-hint"
	/>
	<p class="form-text mb-0" id="papers-hint">
		PDF, up to 5 MiB each. <span class="d-none d-lg-inline">Drop them here or choose them.</span>
	</p>
</div>
```

| Part           | On       | Written by | Meaning                                       |
| -------------- | -------- | ---------- | --------------------------------------------- |
| `data-vn-over` | The host | Engine     | Files are dragged over it; the sheet tints it |

| Option  | Attribute                       | Default | Effect                                                         |
| ------- | ------------------------------- | ------- | -------------------------------------------------------------- |
| `limit` | `data-vn-size`, `data-vn-count` | none    | `{ size, count }`: most bytes of a file, most files of a batch |
| `on`    | none                            | none    | Listeners `intake`, `accept`, `refuse`                         |

| Member  | Returns            | Effect                          |
| ------- | ------------------ | ------------------------------- |
| `input` | `HTMLInputElement` | The file input                  |
| `over`  | `boolean`          | Files are dragged over the host |

| Event              | Cancelable | Detail                  | Fires                                                                                     |
| ------------------ | ---------- | ----------------------- | ----------------------------------------------------------------------------------------- |
| `intake.vn.intake` | Yes        | `{ files, by }`         | Before a valid batch is delivered; prevented, nothing follows; `by` is `picker` or `drop` |
| `accept.vn.intake` | No         | `{ files, by }`         | With each valid batch                                                                     |
| `refuse.vn.intake` | No         | `{ files, by, issues }` | With a batch refused whole; `issues` holds `{ reason, index }`                            |

| Code           | Thrown when                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `INTAKE_INPUT` | The host lacks `data-vn-intake`, or its input is no `type="file"` or stands outside the host; for the plugin, the attribute names no input |
| `INTAKE_LIMIT` | `size` is no whole number from `0`, or `count` none from `1`                                                                               |
| `INTAKE_OWNER` | Another live intake owns the input, or the factory names another input for a live host                                                     |

After:

- `destroy()`: `data-vn-over` is gone.

Rules:

- Take the files from `accept.vn.intake` and send them yourself: the engine empties the input and keeps no file.
- List extensions and types in `accept`, as in `.png,image/png`. Refuse a wildcard other than `image/*`, `audio/*`, and `video/*`.
- Write one sentence for each `reason` in the `output`: `format`, `size`, `count`, or `payload`, an entry that cannot be read. Name `files[index]` only where no `payload` issue has an `index`.
- Write `webkitdirectory` on the input for folders. An input without it refuses a dropped folder.
- Write `disabled` on the input to refuse files, or `aria-disabled="true"` on the host to refuse drops alone.

## VeneerPassword

| Field     | Value                                                                        |
| --------- | ---------------------------------------------------------------------------- |
| Take when | The reader sets a password, or wants to see it                               |
| Refuse    | A word for strength; a script that switches `type`; a block on paste         |
| Create    | `createVeneerPassword(host, options)`; `createVeneerPasswordPlugin(options)` |
| Host      | `data-vn-password` on a `div` that wraps one `input` with `type="password"`  |
| Symbols   | `eye`                                                                        |

```html
<div class="vstack gap-2" id="secret" data-vn-password>
	<label for="pass">New password (required)</label>
	<div class="input-group">
		<input
			class="form-control"
			id="pass"
			name="password"
			type="password"
			minlength="12"
			autocomplete="new-password"
			required
			aria-describedby="pass-rules"
		/>
		<button
			class="btn btn-body"
			type="button"
			commandfor="secret"
			command="--reveal"
			aria-label="Show password"
			title="Show password"
		>
			<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
				<use href="#eye" />
			</svg>
		</button>
	</div>
	<ul class="row row-cols-1 row-cols-sm-2 g-2 list-unstyled small mb-0" id="pass-rules">
		<li class="col">
			<div class="form-rule" data-vn-password-rule="length" data-vn-password-required>
				12 characters or more <span class="visually-hidden" data-vn-password-word>Not met</span>
			</div>
		</li>
		<li class="col">
			<div class="form-rule" data-vn-password-rule="digit" data-vn-password-required>
				A digit <span class="visually-hidden" data-vn-password-word>Not met</span>
			</div>
		</li>
	</ul>
</div>
```

| Part                        | On                                       | Written by | Meaning                                                                                         |
| --------------------------- | ---------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `data-vn-password-rule`     | A `form-rule`                            | You        | `length`, `lower`, `upper`, `digit`, `symbol`, `differ`, or `match`; `is-valid` marks a met one |
| `data-vn-password-field`    | A `differ` or `match` rule               | You        | The id of the input that it compares                                                            |
| `data-vn-password-required` | A rule                                   | You        | While the rule is unmet, the browser refuses the submission and shows the rule's words          |
| `data-vn-password-word`     | A `visually-hidden` element in each rule | You        | Receives the word of its state                                                                  |
| `data-vn-password-meter`    | A `meter`                                | You        | Receives the count of met rules                                                                 |
| `data-vn-password-level`    | An element with `role="status"`          | You        | Receives that count in words                                                                    |
| `data-vn-password-caps`     | An element with `hidden`                 | You        | Shows while Caps Lock is on                                                                     |

| Option     | Attribute                   | Default                  | Effect                                                                                      |
| ---------- | --------------------------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| `duration` | `data-vn-password-duration` | `5000`                   | Milliseconds that shown text outlasts the focus; `0` keeps it until a press or a submission |
| `describe` | none                        | `describePasswordNotice` | Every word, from `{ reason, count, total }`; `reason` is `met`, `unmet`, or `level`         |
| `on`       | none                        | none                     | Listener `state`                                                                            |

| Member                  | Returns                                   | Effect                                                                                   |
| ----------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| `reveal()`, `conceal()` | `boolean`                                 | Shows the text; hides it                                                                 |
| `state`                 | `{ revealed, caps, level, total, valid }` | The text shows, Caps Lock is on, the met rules, all rules, and every required one is met |
| `input`                 | `HTMLInputElement`                        | The field                                                                                |
| `command="--reveal"`    | none                                      | Shows or hides the text and writes `aria-pressed` on the button                          |

| Event               | Cancelable | Detail               | Fires                             |
| ------------------- | ---------- | -------------------- | --------------------------------- |
| `state.vn.password` | No         | The value of `state` | After a member of `state` changed |

| Code               | Thrown when                                                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `PASSWORD_ANATOMY` | The host lacks one password input, a rule has another name, `differ` or `match` names no input, or `length` meets an input without `minlength` |

After:

- Form reset: the rules read the emptied field one task later, and shown text stays shown: call `conceal()`.
- `destroy()`: the text is hidden, and the words, the marks, and the meter are the page's own.

Rules:

- At a sign-in, leave out the rules, `aria-describedby`, and `minlength`, and write `autocomplete="current-password"`.
- Keep the button's name `Show password` while the text shows: `aria-pressed` says the rest.
- Put a second password in a host of its own, with a `match` rule that names the first input.
- With `data-vn-password-required`, leave `novalidate` off the form. In a form of `VeneerForm`, leave that attribute out and write the rule in the model.

## VeneerWizard

| Field     | Value                                                                    |
| --------- | ------------------------------------------------------------------------ |
| Take when | A form splits into steps, and later fields depend on earlier ones        |
| Refuse    | One form for each step; a step that a script of yours hides              |
| Create    | `createVeneerWizard(form, options)`; `createVeneerWizardPlugin(options)` |
| Host      | `data-vn-wizard` on a `form`                                             |

```html
<form class="card shadow-sm" id="book" data-vn-wizard aria-label="Book a parcel">
	<div class="card-body vstack gap-3">
		<ol
			class="list-group list-group-numbered list-group-horizontal-md steps d-none d-md-flex"
			aria-label="Booking steps"
			data-vn-wizard-markers
		>
			<li class="list-group-item" aria-current="step">
				<button
					class="stretched-link bg-transparent border-0 text-reset text-start p-0"
					type="button"
					disabled
				>
					Parcel
				</button>
			</li>
			<li class="list-group-item">
				<button
					class="stretched-link bg-transparent border-0 text-reset text-start p-0"
					type="button"
					disabled
				>
					Pickup
				</button>
			</li>
		</ol>
		<p class="small text-body-secondary mb-0" role="status" data-vn-wizard-status>
			Step 1 of 2: Parcel
		</p>
		<fieldset name="parcel" data-vn-wizard-step>
			<legend class="visually-hidden">Parcel</legend>
			<label class="form-label" for="weight">Weight in kg (required)</label>
			<input
				class="form-control"
				id="weight"
				name="weight"
				type="number"
				min="1"
				max="900"
				placeholder="120"
				autocomplete="off"
				required
				aria-describedby="weight-refusal"
			/>
			<p class="invalid-feedback mb-0" id="weight-refusal">Enter 1 to 900.</p>
			<div class="d-flex gap-2 mt-3">
				<button class="btn btn-body ms-auto" type="button" commandfor="book" command="--next">
					Next
				</button>
			</div>
		</fieldset>
		<fieldset name="pickup" data-vn-wizard-step>
			<legend class="visually-hidden">Pickup</legend>
			<label class="form-label" for="city">City (required)</label>
			<input
				class="form-control"
				id="city"
				name="city"
				type="text"
				placeholder="Rotterdam"
				autocomplete="off"
				required
				aria-describedby="city-refusal"
			/>
			<p class="invalid-feedback mb-0" id="city-refusal">Enter a city.</p>
			<div class="d-flex gap-2 mt-3">
				<button class="btn btn-body" type="button" commandfor="book" command="--previous">
					Back
				</button>
				<button class="btn btn-primary ms-auto" type="submit">Book</button>
			</div>
		</fieldset>
	</div>
</form>
```

| Part                     | On                                                        | Written by | Meaning                                                                     |
| ------------------------ | --------------------------------------------------------- | ---------- | --------------------------------------------------------------------------- |
| `data-vn-wizard-step`    | A `fieldset` that starts with its `legend`                | You        | One step                                                                    |
| `data-vn-wizard-status`  | An element with `role="status"`                           | You        | Receives the step, or the count of refused fields                           |
| `data-vn-wizard-markers` | A list with one item for each step and a `button` in each | You        | Receives `aria-current="step"`; the button of a finished step returns to it |
| `was-validated`          | A refused step                                            | Engine     | Shows the `invalid-feedback` of each refused field                          |

| Option     | Attribute | Default                | Effect                                                                                                          |
| ---------- | --------- | ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| `describe` | none      | `describeWizardNotice` | Every sentence, from `{ reason, label, position, total, count }`; `reason` is `step`, `refusal`, or `completed` |
| `on`       | none      | none                   | Listeners `move`, `change`                                                                                      |

| Member                                     | Returns               | Effect                                                                    |
| ------------------------------------------ | --------------------- | ------------------------------------------------------------------------- |
| `step`                                     | `HTMLFieldSetElement` | The step that shows                                                       |
| `show(step)`                               | `boolean`             | Moves to a step; forward, it stops at the first step with a refused field |
| `command="--previous"`, `command="--next"` | none                  | Shows the step before; checks the step, then shows the next               |

| Event              | Cancelable | Detail         | Fires                                                                |
| ------------------ | ---------- | -------------- | -------------------------------------------------------------------- |
| `move.vn.wizard`   | Yes        | `{ from, to }` | Before a move that the check lets through; prevented, the step stays |
| `change.vn.wizard` | No         | `{ from, to }` | After the step shows and its `legend` has the focus                  |

| Code             | Thrown when                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `WIZARD_ANATOMY` | The host is no `form` or holds no step, a step is no `fieldset` or lacks its `legend`, or the markers or their buttons differ in number from the steps |

After:

- Refused step: the first refused field has the focus. The check reads each field of the step, the `select` of a `VeneerCombobox` too.
- Form reset: the step stays: call `show()` with the first `fieldset`.
- `destroy()`: every step shows, and the status, the legends, and the markers are the page's own.

Rules:

- Put the submit button in the last step: Enter in an earlier step moves forward through it. Send the form from its own `submit` event, which fires after every step passes. After that button, add one with `formnovalidate` to save an unfinished form.
- Fill a review step on `change.vn.wizard`, and call `show(step)` from its Edit buttons. Read `event.detail.to.name`.
- Name each step unlike every field, as `step-cost` beside the field `cost`: `form.elements` reads both names.
- To take the messages from § VeneerForm, add `data-vn-form` to the same form and leave out each `invalid-feedback`.
- Phone: hide the markers under `md`, and keep the status line: `screen.md` § Mark the current step.
