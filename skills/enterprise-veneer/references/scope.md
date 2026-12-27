# Scope

## Load the sheets

- Load the two sheets of every page by `screen.md` § Load and boot. Add `@import '@orkestrel/veneer/styles/themes'` after them only where the page offers a theme pack.
- Link the stylesheet from the page. Import it from the entry module only where `types` of `tsconfig.json` holds `vite/client`.
- Refuse a sheet route in a TypeScript import, as in `import '@orkestrel/veneer/styles'`: the compiler fails with TS2882.
- Refuse Bootstrap's own sheet beside these routes.
- On a page with no bundler, map these names in one `<script type="importmap">` before the first module, each to the `import` file of its package's `exports`: `@orkestrel/veneer`, `@orkestrel/contract`, `@orkestrel/form`, and `@orkestrel/table`, with the `/browser` route of the first, the third, and the fourth, and `@orkestrel/emitter`.
- In a Sass file under Vite, write `@use '@orkestrel/veneer/styles/scss'`. Each of the three routes takes `/scss`.

## Boot a scope

```ts
import {
	createBootstrapPlugins,
	createBootstrapTooltipPlugin,
	createVeneer,
	createVeneerCopierPlugin,
	createVeneerSplitterPlugin,
} from '@orkestrel/veneer/browser'

createVeneer(document, {
	plugins: [
		...createBootstrapPlugins(),
		createBootstrapTooltipPlugin({ boot: true }),
		createVeneerCopierPlugin(),
		createVeneerSplitterPlugin({ min: 20 }),
	],
})
```

- Call `createVeneer` one time for a page, in the entry module, and list every plugin in that call: with no `plugins` it runs nothing. A later call on the same root returns the live scope and reads no plugin.
- Spread `createBootstrapPlugins()` first. A later plugin of the same family replaces the earlier one.
- Add the plugin of an engine for its marked hosts and for its commands. The scope starts each marked host after the window's `load` event, and a host that a command button names at the first press.
- Refuse a host in a plugin factory, as in `createVeneerSplitterPlugin(host)`: it takes options.
- Give a scope on an element, `createVeneer(host, { plugins })`, its own full list. The nearest scope alone serves an element.

## Construct one engine

```ts
import { createVeneerSplitter, isHTMLElement } from '@orkestrel/veneer/browser'

const host = document.querySelector('#panes')
if (!isHTMLElement(host)) throw new Error('The page lacks #panes')
const splitter = createVeneerSplitter(host, {
	min: 20,
	on: { change: (event) => localStorage.setItem('panes', String(event.detail.to)) },
})
splitter.resize(40)
```

- Take the factory for one host, for a host you insert after `load`, and for a controller to call. Take the plugin for every marked host of the page at boot. Copy the call from the `Create` cell of the card.
- Pass the factory the element that carries the `Host` attribute. Refuse a selector, a list, and `document`.
- Narrow the element with `isHTMLElement`, `isHTMLButtonElement`, `isHTMLFormElement`, `isHTMLTableElement`, or `isHTMLInputElement`.
- Call the factory again without options, from any module, to reach the live engine of a host. Wait for `load` where the scope starts that engine.

## Resolve options

Read the sources of an option in this order; the last source that sets it wins.

1. The engine's default.
2. The options of the plugin.
3. The attribute of the host: `data-vn-*` for a Veneer engine; `data-bs-config`, then `data-bs-*`, for a Bootstrap family; `data-bs-*` alone for a Popover and a Tooltip.
4. The options of the factory call.

- Repeat a plugin's options in a factory call that passes options: that call reads sources 1, 3, and 4 alone.
- Pass options in the first factory call for a host. To change them, call `destroy()`, then the factory.
- Write a number attribute as digits, as in `data-vn-min="20"`, with no unit and no `+`.
- Leave out an attribute that a card marks `by presence` to keep it off: `data-vn-overlay="false"` turns it on. Write `"false"` to turn a `data-bs-*` attribute off.

## Listen to events

- Key a listener of the `on` option by the first word of the event: `on: { change }` hears `change.vn.splitter`. Take `on` first in TypeScript: it types `event.detail`.
- Listen on an ancestor for many hosts: `NAME.vn.ENGINE` fires on the host and bubbles, as `change.vn.mode` does. Compare `event.target` with the host where hosts nest.
- Call `preventDefault()` only on an event whose card reads `Yes` under `Cancelable`.
- Read the first state from the controller, as in `createVeneerMode(host).mode`. Pass `on` in the factory call to hear an event that fires as the engine starts.

Key a listener of a Bootstrap family by the following table, with the family's name in the place of `FAMILY`.

| Key in `on`     | Event                                 | Families                                                           | Cancelable    |
| --------------- | ------------------------------------- | ------------------------------------------------------------------ | ------------- |
| `show`, `hide`  | `show.bs.FAMILY`, `hide.bs.FAMILY`    | Collapse, Dropdown, Modal, Offcanvas, Popover, Tab, Toast, Tooltip | Yes           |
| `open`, `close` | `shown.bs.FAMILY`, `hidden.bs.FAMILY` | The same                                                           | No            |
| `prevent`       | `hidePrevented.bs.FAMILY`             | Modal, Offcanvas                                                   | On Modal only |
| `insert`        | `inserted.bs.FAMILY`                  | Popover, Tooltip                                                   | No            |
| `close`         | `close.bs.alert`                      | Alert                                                              | Yes           |
| `remove`        | `closed.bs.alert`                     | Alert                                                              | No            |
| `slide`         | `slide.bs.carousel`                   | Carousel                                                           | Yes           |
| `change`        | `slid.bs.carousel`                    | Carousel                                                           | No            |
| `activate`      | `activate.bs.scrollspy`               | Scrollspy                                                          | No            |
| `toggle`        | `toggle.vn.button`                    | Button                                                             | No            |

## Invoke commands

```html
<button class="btn btn-body" type="button" commandfor="book" command="--next">Next</button>
```

- Name the target's id in `commandfor` and the command in `command`, on a `button` with `type="button"`.
- Meet the `Needs` cell of the command: without it, the press does nothing.
- Write `aria-disabled="true"` on the button to refuse the press and keep the focus.
- Call the controller's method from a script: `command` serves a press alone.

| Command                                                                | Target                                                 | Needs                                                                             |
| ---------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `--copy`                                                               | The element that holds the text                        | `createVeneerCopierPlugin()`                                                      |
| `--clear`                                                              | The input                                              | `createVeneerAutocompletePlugin()`; `createVeneerComboboxPlugin()` for a combobox |
| `--follow`                                                             | The `data-vn-follow` host                              | `createVeneerFollowPlugin()`                                                      |
| `--fullscreen`                                                         | The element to enlarge                                 | `createVeneerFullscreenPlugin()`                                                  |
| `--popout`                                                             | The element to move out                                | `createVeneerPopoutPlugin()`                                                      |
| `--wake`                                                               | The element that keeps the screen on                   | `createVeneerWakePlugin()`                                                        |
| `--previous`, `--next`, `--first`, `--last`, `--backward`, `--forward` | The `data-vn-drag` host; the button stands in the item | `createVeneerDragPlugin()`                                                        |
| `--previous`, `--next`, `--indent`, `--outdent`                        | The `data-vn-tree` host with `data-vn-reorder`         | `createVeneerTreePlugin()`                                                        |
| `--previous`, `--today`, `--next`                                      | The `data-vn-calendar` host                            | A live `VeneerCalendar`                                                           |
| `--previous`, `--next`                                                 | The `data-vn-wizard` form                              | A live `VeneerWizard`                                                             |
| `--play`, `--mute`, `--captions`, `--previous`, `--next`               | The `data-vn-player` host                              | A live `VeneerPlayer`                                                             |
| `--reveal`                                                             | The `data-vn-password` host                            | A live `VeneerPassword`                                                           |

## Catch errors

```ts
import { isVeneerError } from '@orkestrel/veneer'

window.addEventListener('error', (event) => {
	if (isVeneerError(event.error)) console.error(event.error.code, event.error.context)
})
```

- Expect a throw from a factory call and from a method. Expect a window `error` event from a boot and from a press.
- Read `code`, then correct the markup or the option that the engine's card names for it. Refuse a `catch` that hides it.

| Code                 | Thrown when                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| `VENEER_ROOT`        | `new Veneer()` meets a live scope on its root: call `createVeneer`                                 |
| `VENEER_DESTROYED`   | An engine starts through a destroyed scope                                                         |
| `VENEER_DESTROY`     | An engine failed as its scope was destroyed; `context.errors` holds each failure                   |
| `REGISTRY_CONFLICT`  | `create()` or `new` meets a live engine of the same family on the host                             |
| `REGISTRY_COMPONENT` | The host belongs to another document, or the plugin does not admit the engine                      |
| `DROPDOWN_MENU`      | `show()` on a Dropdown toggle with no `dropdown-menu`                                              |
| `TIP_HIDDEN`         | `show()` on a Tooltip or a Popover whose trigger has `display: none` in its `style`                |
| `TIP_OPTIONS`        | A function stands as a title, a body, a class, or a side; `data-vn-popover` names no full template |

## Tear down

```ts
import { createVeneerSplitter } from '@orkestrel/veneer/browser'

export function mountPanes(host: HTMLElement): () => void {
	const splitter = createVeneerSplitter(host, { min: 20, max: 80 })
	return () => splitter.destroy()
}
```

- Call `destroy()` on each engine that your factory call made, before its host leaves the page, then on the scope that `createVeneer` returned. The scope destroys only the engines that it started.
- In a framework component, construct in the mount hook and destroy in the unmount hook. Keep its bindings off each attribute, class, and child that the engine writes.
- Expect `destroy()` to remove what the engine drew and to restore the attributes, classes, and styles that it wrote. Expect the values, the text, and the order that the reader set to stay.
- Call `hide()` on a shown Modal, Offcanvas, or Toast, and call `destroy()` in its `close` listener: `destroy()` alone hides it at once, with no motion and no event.
- Read `destroyed`, not an event, to learn that an engine ended.

## Bootstrap families

- Refuse Bootstrap's own script and Popper on the page. Call the factory of the family, as `createBootstrapModal(host, options)` in the place of `new bootstrap.Modal(host, options)`.
- Take the whole markup and the `data-bs-*` options from `enterprise-bootstrap`, and write the parts of the following table: the plugins read them.
- Start a Popover or a Tooltip by its factory, or by its plugin with `{ boot: true }` after the spread. Show a Toast by `createBootstrapToast(host).show()`. Any other family starts at boot or at its first press.
- Call the factory for a Carousel with `data-bs-ride`, a Scrollspy, or a searchable Collapse that you insert after `load`.

| Family    | Parts                                                                                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alert     | `data-bs-dismiss="alert"` on a `button` in the `alert`                                                                                                                                            |
| Button    | `data-bs-toggle="button"` on a `button` that holds a pressed state and does no more: the plugin writes `active` and `aria-pressed`                                                                |
| Carousel  | `carousel-item` parts in the `carousel`; `data-bs-target="#ID"` with `data-bs-slide="next"` or `data-bs-slide-to="N"` on a `button`; `data-bs-ride="carousel"` on the host to move from the start |
| Collapse  | `data-bs-toggle="collapse"` and `data-bs-target="#ID"` on a `button`; the `id` on the `collapse`                                                                                                  |
| Dropdown  | `data-bs-toggle="dropdown"` on a `button` beside its `dropdown-menu`                                                                                                                              |
| Modal     | `data-bs-toggle="modal"` and `data-bs-target="#ID"` on the opener; a `modal-dialog` in the `modal`; `data-bs-dismiss="modal"` on a `button` in it; `fade` on the `modal` for the motion           |
| Offcanvas | `data-bs-toggle="offcanvas"` and `data-bs-target="#ID"` on the opener; `data-bs-dismiss="offcanvas"` on a `button` in the `offcanvas`                                                             |
| Popover   | `data-bs-toggle="popover"`, `data-bs-title`, and `data-bs-content` on the trigger                                                                                                                 |
| Scrollspy | `data-bs-spy="scroll"` and `data-bs-target="#NAV_ID"` on the part that scrolls; `href="#SECTION_ID"` on each link of the navigation                                                               |
| Tab       | `data-bs-toggle="tab"`, `"pill"`, or `"list"` with `data-bs-target="#PANE_ID"` on each `button`; the `id` on each `tab-pane`                                                                      |
| Toast     | `data-bs-dismiss="toast"` on a `button` in the `toast`                                                                                                                                            |
| Tooltip   | `data-bs-toggle="tooltip"` and `title` on the trigger                                                                                                                                             |

Add an attribute of the following table to the host, or to the toggle of a Dropdown, a Popover, or a Tooltip.

| Veneer attribute               | Family                    | Effect                                                                |
| ------------------------------ | ------------------------- | --------------------------------------------------------------------- |
| `data-bs-searchable="true"`    | Collapse                  | The browser's search finds the text of the closed panel and opens it  |
| `data-bs-return-focus="true"`  | Dropdown                  | The focus returns to the toggle after a press on an item              |
| `data-bs-return-focus="true"`  | Modal, Offcanvas, Popover | The focus returns to the opener after a close                         |
| `data-vn-popover="NAME"`       | Popover                   | Shows a clone of the `popover` in `<template data-vn-popover="NAME">` |
| `data-bs-role="dialog"`        | Popover                   | Makes the panel a dialog that takes the focus                         |
| `data-bs-persistent="true"`    | Popover, Tooltip          | Escape closes it, and the pointer over the panel holds it             |
| `data-bs-auto-close="outside"` | Popover, Tooltip          | A press outside closes it                                             |
| `data-bs-padding="N"`          | Popover, Tooltip          | Keeps `N` pixels between the panel and the edge of its boundary       |

- Put every space beside a `collapse` panel inside it, as padding of one child: `div class="collapse"`, then `div class="pt-3"`, then the content. Refuse a `gap` of the parent, a margin on the content, and a border, a padding, or `card` on the panel: each makes the page jump at an end of the motion.
- Put a `collapse-horizontal` panel in a `d-flex` row with no wrap, and give its content one width with `text-nowrap`. Refuse `flex-wrap`: the panel drops under the button as it grows.
- Write `data-bs-return-focus='{"fallback":["#next-row"]}'` where the opener can leave the page.
- Give a Popover that holds controls a named template with a `popover-header`, `data-bs-role="dialog"`, and `data-bs-return-focus="true"`. Close it by a `button` of the template with `data-bs-dismiss="popover"`.
- Open a submenu by a `dropdown-item` with `data-bs-toggle="dropdown"`, directly in a `dropend` of the menu.
- Write `aria-labelledby` on a Modal, and `aria-describedby` where it asks a question: the engine writes `aria-modal`, and `role="dialog"` where the markup names no role.
- Expect a Modal with a `'static'` backdrop or `escape: false` to bounce at a refused close and to fire `hidePrevented.bs.modal`.
- Name the policy `veneer` in `trusted-types` where the page requires Trusted Types.

Set a factory's options by the names of the following table: Bootstrap's own names serve the attributes alone. Read the value after a name as its default.

| Family    | Options beside `on`                                                                                                                                                                                                                                                                                                                                                        | Members beside `visible`, `element`, `destroyed`, and `destroy()`                                                        |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Alert     | none                                                                                                                                                                                                                                                                                                                                                                       | `close()`                                                                                                                |
| Button    | none                                                                                                                                                                                                                                                                                                                                                                       | `active`, `toggle()`; no `visible`                                                                                       |
| Carousel  | `autoplay: { interval: 5000, ride: false, hover: true }`, `keyboard: true`, `touch: true`, `wrap: true`; `ride` is `false`, `'interaction'`, or `'load'`                                                                                                                                                                                                                   | `index`, `cycling`, `sliding`, `next()`, `previous()`, `select(index)`, `start()`, `pause()`, `resume()`; no `visible`   |
| Collapse  | `parent`, `toggle: true`, `searchable: false`; pass `toggle: false`, or the call opens or closes the panel                                                                                                                                                                                                                                                                 | `show()`, `hide()`, `toggle()`                                                                                           |
| Dropdown  | `dismiss: { inside: true, outside: true }`, `position: { reference: 'toggle', display: 'dynamic', offset, boundary, config }`, `returnFocus: false`                                                                                                                                                                                                                        | `menu`, `placement`, `show()`, `hide()`, `toggle()`, `update()`                                                          |
| Modal     | `dismiss: { backdrop: true, escape: true }`, `focus: true`, `returnFocus: false`; `backdrop` is `true`, `false`, or `'static'`                                                                                                                                                                                                                                             | `show(opener)`, `hide()`, `toggle(opener)`, `update()`                                                                   |
| Offcanvas | `dismiss` of Modal, `scroll: false`, `returnFocus: false`                                                                                                                                                                                                                                                                                                                  | `modal`, `show(opener)`, `hide()`, `toggle(opener)`                                                                      |
| Popover   | Those of Tooltip, with `side: 'right'` and `click` alone in `trigger`; `body` in `content`; `role: 'tooltip'`, `returnFocus: false`                                                                                                                                                                                                                                        | Those of Tooltip; `write({ title, body })`                                                                               |
| Scrollspy | `target`, `intersection: { margin: '0px 0px -25%', threshold: [0.1, 0.5, 1], offset }`, `scroll: { smooth: false }`, `edges: false`                                                                                                                                                                                                                                        | `current`, `refresh()`; no `visible`                                                                                     |
| Tab       | none                                                                                                                                                                                                                                                                                                                                                                       | `active`, `panel`, `show()`; no `visible`                                                                                |
| Toast     | `animation: true`, `dismiss: { automatic: true, delay: 5000, overlay: false }`; pass `automatic: false` to keep the toast until a press                                                                                                                                                                                                                                    | `show()`, `hide()`                                                                                                       |
| Tooltip   | `content: { title, html: false, template, class }`, `position: { side: 'top', fallback, boundary, offset, padding: 8, config }`, `trigger: { click: false, hover: true, focus: true }`, `delay: { show: 0, hide: 0 }`, `dismiss: { outside: false }`, `persistent: false`, `animation: true`, `container`, `selector`, `sanitize: { enabled: true, allowlist, transform }` | `enabled`, `panel`, `placement`, `show()`, `hide()`, `toggle()`, `enable()`, `disable()`, `update()`, `write({ title })` |
