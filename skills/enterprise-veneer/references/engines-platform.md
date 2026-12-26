# Platform engines

## Read a card

- Paste the fence, then replace its ids, names, and words. Import what `Create` names from `@orkestrel/veneer/browser`.
- Write a part whose `Written by` cell reads `You`. Only read a part whose cell reads `Engine`.
- Set an option by its `Attribute` on the host. Pass it to the factory or the plugin when that cell reads `none`.
- Key a listener of `on` by the first word of its event, as in `on: { change: (event) => {} }`, and read `event.detail`. Call `preventDefault()` only where `Cancelable` reads `Yes`.
- Run a `command` from a `button` whose `commandfor` holds the host's `id`: `scope.md` § Invoke commands. Put the card's plugin in the scope for it: the factory alone answers no press.
- Call `copy()` and `enter()` in the handler of a press. Write no `catch` for a member that returns a promise: a refusal arrives in the `error` or the `result` event.
- Keep one label on a button with `aria-pressed`: the attribute tells the state.
- Tell the refusal of an `error` event on a `role="status"` line of your own.
- Expect `element`, `destroyed`, and `destroy()` on every controller, and no error code of its own: no card lists them.
- Read `Section` as a showcase id and `Guide` as a heading of `guides/veneer.md`. No task needs either.

## VeneerCopier

| Field     | Value                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------- |
| Take when | The reader takes a value elsewhere                                                                                     |
| Refuse    | Clipboard calls of your own; a tooltip as the only receipt                                                             |
| Create    | `createVeneerCopier(host, options)`; `createVeneerCopierPlugin(options)`                                               |
| Host      | The element whose `id` a `--copy` button names; an `input` or a `textarea` gives its value, any other element its text |
| Section   | `clipboard-copy`                                                                                                       |
| Guide     | § Copy button                                                                                                          |

```html
<code id="reference">NWF-55120-RT</code>
<button
	type="button"
	class="btn btn-body"
	id="copy"
	commandfor="reference"
	command="--copy"
	aria-label="Copy reference"
	title="Copy reference"
>
	<svg aria-hidden="true" width="16" height="16" fill="currentColor"><use href="#copy-icon" /></svg>
</button>
<output class="visually-hidden" for="copy" aria-label="Copy status"></output>
```

| Part                               | On                        | Written by | Meaning                                                  |
| ---------------------------------- | ------------------------- | ---------- | -------------------------------------------------------- |
| `for`                              | An empty `output` you add | You        | The `id` of the button; receives the words of the result |
| `data-vn-copied`, `data-vn-failed` | The button                | Engine     | The result that the button shows                         |
| `aria-busy`                        | The button                | Engine     | A write runs longer than 200 ms                          |

| Option     | Attribute        | Default              | Effect                                                                                         |
| ---------- | ---------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| `format`   | `data-vn-format` | none                 | One more type beside the plain text: `text/html`, `image/png`, or `image/svg+xml`              |
| `describe` | none             | `describeCopyResult` | Words from `(error)`: for the output, and with `undefined` for the success label of the button |
| `failure`  | none             | `'Failed'`           | Label of the button after a failure                                                            |
| `duration` | none             | `2000`               | Milliseconds that the button shows the result; `0` keeps its label                             |
| `on`       | none             | none                 | Listeners `copy`, `result`                                                                     |

| Member              | Returns                           | Effect                                                                                    |
| ------------------- | --------------------------------- | ----------------------------------------------------------------------------------------- |
| `copy(button)`      | `Promise<void>`                   | Copies, and shows the result on `button`; on every `--copy` button of the host without it |
| `format`            | `VeneerCopierFormat \| undefined` | The type that the last copy wrote beside the plain text                                   |
| `buttons`, `alerts` | `ReadonlyMap`                     | The buttons that show a result; the outputs that tell a failure                           |
| `command="--copy"`  | none                              | Runs `copy()` for the pressed button                                                      |

| Event              | Cancelable | Detail                    | Fires                                                                                       |
| ------------------ | ---------- | ------------------------- | ------------------------------------------------------------------------------------------- |
| `copy.vn.copier`   | Yes        | `{ text }`                | Before the write; prevented, the clipboard stays                                            |
| `result.vn.copier` | No         | `{ text, format, error }` | After the write; `error` stands after a failure alone, `format` where that type was written |

Teardown: `destroy()` restores the buttons and the role of each output, and drops a result still to come.

Rules:

- Write the button as a copy icon with `aria-label` and `title`, and no visible word. Refuse a script that trades its icon or its class: the engine shows a spinner, a check on the success color, or an x on the danger color in the box of the icon.
- Give the button `btn-body` or a `btn-KEY` or `btn-outline-KEY` class. Refuse `btn-link`: it takes no result color.
- Keep the button and the `output` out of the host. Put the `output` after an `input-group`, not in it.
- Write `data-vn-format="text/html"` on a `table`, `image/png` on an `img` with an `alt`, and `image/svg+xml` on the parent of an `svg` with an `aria-label`: the `alt` or the `aria-label` is the plain text.
- Give an `img` of another origin `crossorigin="anonymous"`.

## VeneerFullscreen

| Field     | Value                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Take when | A map, a preview, or a board needs the whole screen                              |
| Refuse    | `requestFullscreen()` in your script                                             |
| Create    | `createVeneerFullscreen(host, options)`; `createVeneerFullscreenPlugin(options)` |
| Host      | The element whose `id` a `--fullscreen` button names; no attribute of its own    |
| Section   | `fullscreen`                                                                     |
| Guide     | § Fullscreen toggle                                                              |

```html
<section class="bg-body overflow-auto p-3" id="yard" aria-label="Yard map">
	<button
		type="button"
		class="btn btn-body"
		commandfor="yard"
		command="--fullscreen"
		aria-pressed="false"
	>
		Fullscreen
	</button>
</section>
```

| Part           | On         | Written by                       | Meaning                                |
| -------------- | ---------- | -------------------------------- | -------------------------------------- |
| `aria-pressed` | The button | You, as `false`; then the engine | `true` while the host fills the screen |

| Option | Attribute | Default | Effect                                       |
| ------ | --------- | ------- | -------------------------------------------- |
| `on`   | none      | none    | Listeners `enter`, `exit`, `change`, `error` |

| Member                          | Returns         | Effect                                                  |
| ------------------------------- | --------------- | ------------------------------------------------------- |
| `active`                        | `boolean`       | The host fills the screen                               |
| `enter()`, `exit()`, `toggle()` | `Promise<void>` | Asks for the screen; leaves it; does either by `active` |
| `command="--fullscreen"`        | none            | Runs `toggle()`                                         |

| Event                                       | Cancelable | Detail       | Fires                                                                    |
| ------------------------------------------- | ---------- | ------------ | ------------------------------------------------------------------------ |
| `enter.vn.fullscreen`, `exit.vn.fullscreen` | Yes        | none         | Before `enter()` asks; before `exit()` leaves; prevented, the host stays |
| `change.vn.fullscreen`                      | No         | `{ active }` | After the host entered or left, by the browser too                       |
| `error.vn.fullscreen`                       | No         | `{ error }`  | After the browser refused                                                |

Teardown: `destroy()` restores `aria-pressed` and leaves the host on the screen: call `exit()` before it.

Rules:

- Put the button in the host, and give the host `bg-body overflow-auto`.
- Put in the host each part that must show with it. Pass `container: host` to `createBootstrapTooltip()` or `createBootstrapPopover()` for a trigger in the host.

## VeneerMode

| Field     | Value                                                                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Take when | The reader chooses light, dark, or system, and the choice outlives the page load                                                         |
| Refuse    | A media query of your own; a write of `data-bs-theme` on the host; a part that stays in one mode: write `data-bs-theme` on it, no engine |
| Create    | `createVeneerMode(host, options)`; `createVeneerModePlugin(options)`                                                                     |
| Host      | `data-vn-mode` on `html` for the page, or on a part with a mode of its own                                                               |
| Section   | `color-modes`                                                                                                                            |
| Guide     | § Color mode                                                                                                                             |

```html
<section class="bg-body text-body p-3" data-vn-mode="system">
	<div class="btn-group" role="group" aria-label="Color mode">
		<button type="button" class="btn btn-outline-secondary" value="light">Light</button>
		<button type="button" class="btn btn-outline-secondary" value="dark">Dark</button>
		<button type="button" class="btn btn-outline-secondary" value="system">System</button>
	</div>
</section>
```

| Part            | On       | Written by | Meaning             |
| --------------- | -------- | ---------- | ------------------- |
| `data-bs-theme` | The host | Engine     | The mode that shows |

| Option   | Attribute            | Default    | Effect                                                               |
| -------- | -------------------- | ---------- | -------------------------------------------------------------------- |
| `choice` | `data-vn-mode`       | `'system'` | First choice: `light`, `dark`, or `system`, which follows the device |
| `print`  | `data-vn-mode-print` | none       | Mode on paper: `light` or `dark`                                     |
| `on`     | none                 | none       | Listener `change`                                                    |

| Member           | Returns                         | Effect                                          |
| ---------------- | ------------------------------- | ----------------------------------------------- |
| `choose(choice)` | `boolean`                       | Takes a choice; `false` where it stands already |
| `choice`         | `'light' \| 'dark' \| 'system'` | The choice; `data-vn-mode` keeps the first one  |
| `mode`           | `'light' \| 'dark'`             | The mode of the choice                          |

| Event            | Cancelable | Detail             | Fires                                                         |
| ---------------- | ---------- | ------------------ | ------------------------------------------------------------- |
| `change.vn.mode` | No         | `{ choice, mode }` | After the choice changed, or the device's mode under `system` |

Teardown: `destroy()` restores the host's own `data-bs-theme`.

Rules:

- For the page, call `createVeneerMode(document.documentElement, { choice })` in a script of the `head` with `type="module"` and `blocking="render"`. Take the plugin for a part alone.
- Store `event.detail.choice` on `change`, and pass it as `choice` at the next load: the engine stores nothing.
- Read a stored value or a button's `value` by `VENEER_MODE_CHOICES.find((choice) => choice === value) ?? 'system'`.
- Call `choose()` in the `click` of each button. Write `aria-pressed` and `active` on the buttons from `choice`, at the start and on `change`.

## VeneerSticky

| Field     | Value                                                         |
| --------- | ------------------------------------------------------------- |
| Take when | A `fixed-top` part covers the page                            |
| Refuse    | A banner height written in CSS; a write of `--vn-sticky-size` |
| Create    | `createVeneerSticky(host)`; `createVeneerStickyPlugin()`      |
| Host      | `data-vn-sticky` on the `fixed-top` part, one for a page      |
| Section   | `sticky-offset`                                               |
| Guide     | § Sticky offset                                               |

```html
<header class="navbar fixed-top bg-body border-bottom" data-vn-sticky>
	<div class="container-fluid"><a class="navbar-brand" href="/">Northline</a></div>
</header>
<main class="sticky-offset"><h2 class="sticky-target" id="docks">Docks</h2></main>
```

| Part                              | On                           | Written by | Meaning                                                           |
| --------------------------------- | ---------------------------- | ---------- | ----------------------------------------------------------------- |
| `sticky-offset`                   | The content after the host   | You        | Starts at the foot of the host                                    |
| `sticky-target`                   | A part that a `#` link names | You        | Lands clear of the host                                           |
| `sticky-below`, `sticky-lg-below` | A part that sticks           | You        | Sticks under the host, in the place of `sticky-top`; from `lg` up |
| `--vn-sticky-size`                | The root                     | Engine     | The height of the host                                            |

| Option | Attribute | Default | Effect |
| ------ | --------- | ------- | ------ |
| none   | none      | none    | none   |

| Member | Returns               | Effect                                    |
| ------ | --------------------- | ----------------------------------------- |
| `size` | `number`              | The height of the host in pixels          |
| `hold` | `VeneerHoldInterface` | The restoration owner of the root's token |

| Event | Cancelable | Detail | Fires |
| ----- | ---------- | ------ | ----- |
| none  | none       | none   | none  |

Teardown: `destroy()` restores the root's own `--vn-sticky-size`.

Rules:

- Call the factory in the entry module. Take the plugin, which waits for `load`, only for a page that no address with a `#` opens.
- Write `sticky-lg-below` on a part that is a drawer under `lg`.
- Add `overflow-y-auto` to a `sticky-below` part that can outgrow the window.

## VeneerWake

| Field     | Value                                                                   |
| --------- | ----------------------------------------------------------------------- |
| Take when | The reader looks at the page and does not touch it                      |
| Refuse    | A lock with no switch; a `visibilitychange` handler that asks again     |
| Create    | `createVeneerWake(host, options)`; `createVeneerWakePlugin(options)`    |
| Host      | The element whose `id` a `--wake` button names; no attribute of its own |
| Section   | `wake-lock`                                                             |
| Guide     | § Keep-screen-on toggle                                                 |

```html
<section id="checklist" aria-label="Dispatch checklist">
	<button
		type="button"
		class="btn btn-body"
		commandfor="checklist"
		command="--wake"
		aria-pressed="false"
	>
		Keep screen on
	</button>
</section>
```

| Part           | On         | Written by                       | Meaning                |
| -------------- | ---------- | -------------------------------- | ---------------------- |
| `aria-pressed` | The button | You, as `false`; then the engine | The value of `pressed` |

| Option | Attribute | Default | Effect                                            |
| ------ | --------- | ------- | ------------------------------------------------- |
| `on`   | none      | none    | Listeners `acquire`, `release`, `change`, `error` |

| Member                               | Returns         | Effect                                                              |
| ------------------------------------ | --------------- | ------------------------------------------------------------------- |
| `pressed`                            | `boolean`       | The reader asked for the lock                                       |
| `active`                             | `boolean`       | The lock holds; the browser can end it while `pressed` stays `true` |
| `acquire()`, `release()`, `toggle()` | `Promise<void>` | Asks for the lock; drops it; does either by `pressed`               |
| `command="--wake"`                   | none            | Runs `toggle()`                                                     |

| Event                                | Cancelable | Detail       | Fires                                                                              |
| ------------------------------------ | ---------- | ------------ | ---------------------------------------------------------------------------------- |
| `acquire.vn.wake`, `release.vn.wake` | Yes        | none         | Before a request; before `release()` drops a held lock; prevented, nothing changes |
| `change.vn.wake`                     | No         | `{ active }` | After the lock began or ended, by the browser too                                  |
| `error.vn.wake`                      | No         | `{ error }`  | After the browser refused; `pressed` reads `false`                                 |

Teardown: `destroy()` ends the lock and restores `aria-pressed`.

Rules:

- Serve the page over HTTPS.
- Tell on the status line whether the screen stays on, from `active` on `change`.
- For a `form-switch`, await `toggle()` in its `change` listener, then write its `checked` from `pressed`.
