# Form engines

## Read a card

- Paste the fence, then replace its ids, names, and words. Import what `Create` names from `@orkestrel/veneer/browser`.
- Write a part whose `Written by` cell reads `You`. Only read a part whose cell reads `Engine`.
- Set an option by its `Attribute` on the host. Pass it to the factory or the plugin when that cell reads `none`.
- Key a listener of `on` by the first word of its event, as in `on: { change: (event) => {} }`, and read `event.detail`. Call `preventDefault()` only where `Cancelable` reads `Yes`.
- Run a `command` from a `button` whose `commandfor` holds the host's `id`: `scope.md` § Invoke commands.
- Expect `element`, `destroyed`, and `destroy()` on every controller: no card lists them. Expect each field to keep its value after `destroy()`.
- Read `Section` as a showcase id and `Guide` as a heading of `guides/veneer.md`. No task needs either.

## VeneerAttach

| Field     | Value                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------ |
| Take when | One form posts the files of several picks                                                        |
| Refuse    | A file list of your own; `VeneerIntake` alone in a form that posts: it empties the input         |
| Create    | `createVeneerAttach(host, options)`; `createVeneerAttachPlugin(options)`                         |
| Host      | `data-vn-attach` beside `data-vn-intake="INPUT_ID"` on a `div` that wraps the input and the list |
| Section   | `file-drop`                                                                                      |
| Guide     | § Retained file selection                                                                        |

```html
<div class="drop-zone rounded-3 p-3" data-vn-attach data-vn-intake="permits">
	<label class="form-label" for="permits">Attach permits</label>
	<input class="form-control mb-3" id="permits" name="permits" type="file" multiple />
	<ul class="list-group" data-vn-files aria-label="Attached permits"></ul>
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

| Member                    | Returns                 | Effect                                           |
| ------------------------- | ----------------------- | ------------------------------------------------ |
| `files`                   | `readonly File[]`       | The files that the form posts, in order          |
| `remove(file)`, `clear()` | `boolean`               | Removes one entry of `files`; removes every file |
| `intake`                  | `VeneerIntakeInterface` | The intake of the host                           |

| Event              | Cancelable | Detail                     | Fires                                                                           |
| ------------------ | ---------- | -------------------------- | ------------------------------------------------------------------------------- |
| `change.vn.attach` | No         | `{ files }`                | After the list changed, a form reset included                                   |
| `error.vn.attach`  | No         | `{ reason, files, error }` | After a refusal that kept the list; `reason` is `limit`, `multiple`, or `write` |

| Code             | Thrown when                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------- |
| `ATTACH_ANATOMY` | The host lacks `data-vn-attach`, `data-vn-intake`, or one empty `ul` with `data-vn-files` |
| `ATTACH_LIMIT`   | `limit` is no whole number from `1`                                                       |

Teardown: `destroy()` removes the rows, and the intake that it started.

Rules:

- Give the input a `name` and `multiple`, and the form `method="post" enctype="multipart/form-data"`. Read `new FormData(form)` where your script sends it.
- Set the types, the size, and the count of one pick by § VeneerIntake: its attributes, events, and codes hold on this host, with no plugin of its own. Write the refusals of `refuse.vn.intake` and `error.vn.attach` in a `role="status"` line.

## VeneerForm

| Field     | Value                                                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Take when | One field's rule reads another field, or the reader can leave with edits                                                      |
| Refuse    | `is-invalid` writes of your own; a copy of the values that you compare; a form that the browser's own rules serve             |
| Create    | `createVeneerForm(form, model, options)`; `createVeneerFormPlugin(resolve, options)`, where `resolve(form)` returns the model |
| Host      | `data-vn-form` on a `form`                                                                                                    |
| Section   | `form-state`, `validation`                                                                                                    |
| Guide     | § Form presentation                                                                                                           |

```html
<form data-vn-form>
	<label class="form-label" for="vessel">Vessel</label>
	<input class="form-control" id="vessel" name="vessel" type="text" autocomplete="off" />
	<div id="vessel-feedback"></div>
	<button type="submit" class="btn btn-primary mt-3">Save</button>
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

Teardown: `destroy()` removes the messages and the marks and keeps the model: call `model.destroy()` after it.

Rules:

- Build the model with `createForm` of `@orkestrel/form`: `createForm({ fields: [{ control: 'text', name: 'vessel', label: 'Vessel', rule: { required: true } }] }, { values, messages })`. Match each `name` to a field, and write the starting value of each field in `values`: the engine overwrites the markup's own.
- Set `control` by the element: `text` for a text, email, url, tel, or search input; `editor` for a `textarea`; `select` with `choices: [{ value, label }]` for a `select` or radios; `confirm` for one checkbox; `checkbox` with `choices` for several; `datetime` for `datetime-local`; `number`, `date`, `time`, `color`, `password`, or `file` for that `type`. A wrong pair throws from the factory, and the plugin leaves the form alone with no error.
- Write rules in `rule`, in the place of the element's attributes: `required`, `minimum`, `maximum`, `step`, `pattern`, `email`, `url`, `integer`, `alphanumeric`. Read `minimum` and `maximum` as a count of characters for text. Word each rule in `messages` by its name, as in `messages: { required: 'Enter a vessel.' }`.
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
| Section   | `file-drop`                                                                                                                       |
| Guide     | § File intake                                                                                                                     |

```html
<div class="drop-zone rounded-3 p-3" data-vn-intake="papers" data-vn-size="5242880">
	<label class="form-label" for="papers">Add papers</label>
	<input class="form-control" id="papers" type="file" accept=".pdf,application/pdf" multiple />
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

Teardown: `destroy()` removes `data-vn-over`.

Rules:

- Take the files from `accept.vn.intake` and send them yourself: the engine empties the input and keeps no file.
- List extensions and types in `accept`, as in `.png,image/png`. Refuse a wildcard other than `image/*`, `audio/*`, and `video/*`.
- Write one sentence for each `reason` in a `role="status"` line: `format`, `size`, `count`, or `payload`, an entry that cannot be read. Name `files[index]` only where no `payload` issue has an `index`.
- Write `webkitdirectory` on the input for folders. An input without it refuses a dropped folder.
- Write `disabled` on the input to refuse files, or `aria-disabled="true"` on the host to refuse drops alone.

## VeneerPassword

| Field     | Value                                                                        |
| --------- | ---------------------------------------------------------------------------- |
| Take when | The reader sets a password, or wants to see it                               |
| Refuse    | A word for strength; a script that switches `type`; a block on paste         |
| Create    | `createVeneerPassword(host, options)`; `createVeneerPasswordPlugin(options)` |
| Host      | `data-vn-password` on a `div` that wraps one `input` with `type="password"`  |
| Section   | `password-fields`                                                            |
| Guide     | § Password                                                                   |

```html
<div id="secret" data-vn-password>
	<label class="form-label" for="pass">New password</label>
	<input class="form-control" id="pass" name="password" type="password" minlength="12" />
	<button type="button" class="btn btn-body" commandfor="secret" command="--reveal">
		Show password
	</button>
	<p class="form-rule" id="pass-rule" data-vn-password-rule="length">12 characters or more</p>
</div>
```

| Part                        | On                                       | Written by | Meaning                                                                                         |
| --------------------------- | ---------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `data-vn-password-rule`     | A `form-rule`                            | You        | `length`, `lower`, `upper`, `digit`, `symbol`, `differ`, or `match`; `is-valid` marks a met one |
| `data-vn-password-field`    | A `differ` or `match` rule               | You        | The id of the input that it compares                                                            |
| `data-vn-password-required` | A rule                                   | You        | Holds the form back while the rule is unmet                                                     |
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

Teardown: `destroy()` hides the text and restores the words, the marks, and the meter.

Rules:

- Add `autocomplete="new-password"` to the input, and `aria-describedby` with the id of its rules. At a sign-in, leave out the rules and `minlength`, and write `autocomplete="current-password"`.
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
| Section   | `form-wizard`                                                            |
| Guide     | § Wizard                                                                 |

```html
<form id="book" data-vn-wizard>
	<p role="status" data-vn-wizard-status>Step 1 of 2: Parcel</p>
	<fieldset name="parcel" data-vn-wizard-step>
		<legend class="h5">Parcel</legend>
		<label class="form-label" for="weight">Weight in kg</label>
		<input class="form-control" id="weight" name="weight" type="number" min="1" required />
		<button type="button" class="btn btn-body" commandfor="book" command="--next">Next</button>
	</fieldset>
	<fieldset name="pickup" data-vn-wizard-step>
		<legend class="h5">Pickup</legend>
		<label class="form-label" for="city">City</label>
		<input class="form-control" id="city" name="city" type="text" required />
		<button type="button" class="btn btn-body" commandfor="book" command="--previous">Back</button>
		<button type="submit" class="btn btn-primary">Book</button>
	</fieldset>
</form>
```

| Part                     | On                                                        | Written by | Meaning                                                                     |
| ------------------------ | --------------------------------------------------------- | ---------- | --------------------------------------------------------------------------- |
| `data-vn-wizard-step`    | A `fieldset` that starts with its `legend`                | You        | One step                                                                    |
| `data-vn-wizard-status`  | An element with `role="status"`                           | You        | Receives the step, or the count of refused fields                           |
| `data-vn-wizard-markers` | A list with one item for each step and a `button` in each | You        | Receives `aria-current="step"`; the button of a finished step returns to it |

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

Teardown: `destroy()` shows every step and restores the status, the legends, and the markers.

Rules:

- Put the submit button in the last step: Enter in an earlier step moves forward through it. Send the form from its own `submit` event, which fires after every step passes. After that button, add one with `formnovalidate` to save an unfinished form.
- Draw the markers as `list-group list-group-numbered list-group-horizontal-md steps` on an `ol`, with `list-group-item` items and `stretched-link bg-transparent border-0 text-reset text-start p-0` on each `button` with `type="button"` and `disabled`.
- Fill a review step on `change.vn.wizard`, and call `show(step)` from its Edit buttons. Read `event.detail.to.name`.
- Put an `invalid-feedback` with its words after each required field, or add `data-vn-form` to the same form and take its messages from § VeneerForm.
