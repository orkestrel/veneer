import type { ToastInterface } from '@src/browser'
import sheet from '../../dist/src/bootstrap/index.css?raw'
import { COPIER_EVENTS, MODAL_EVENTS, Registry, createToast, createToastPlugin } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { DIALOG_STATUS, THEMES, TITLE } from './constants.js'
import { createShell } from './factories.js'
import { describeState } from './helpers.js'

/**
 * Mounts the showcase page into a document and switches its color mode.
 *
 * @remarks
 * The page holds the built Bootstrap sheet as `style#veneer-bootstrap`, appended to the head. The
 * Color mode buttons select the `data-bs-theme` value of the root element. Inside the main region, a
 * click on a link whose `href` is exactly `#` and the submission of a form do not navigate, as on
 * Bootstrap's documentation pages; every other link keeps its default. A button whose
 * `aria-controls` names a toast shows that toast through the engine, because Bootstrap's data API
 * has no route that shows a toast. The dialog status sentence of the Live components section follows
 * the example dialog as it opens and closes, and the status in each Clipboard copy specimen reports
 * that specimen's copy result.
 * Every header control uses `btn btn-sm btn-outline-dark` in light mode and
 * `btn btn-sm btn-outline-light` in dark mode, with `active` on selected choices and the open
 * Contents disclosure. Bootstrap owns their rest, hover, and pressed colors.
 *
 * Below the `lg` breakpoint the Contents panel is a drawer, and the `open` attribute of the
 * header's `Contents` disclosure is its one state. The panel follows that attribute through
 * Bootstrap's offcanvas classes and transition, with no engine: opening adds `showing` and swaps it
 * for `show` when the `transform` transition ends, and folding adds `hiding` and removes `show`
 * and `hiding` when it ends. A step with no transition to run, under reduced motion or from `lg`,
 * completes in the same task. The drawer folds on a link pick in the panel, on Escape, which returns
 * focus to the summary, on focus or a click outside the panel and the disclosure, and when the
 * viewport reaches `lg`. It traps no focus, declares no dialog role, and locks no scrolling.
 *
 * @example
 * ```ts
 * const showcase = new Showcase(document)
 * showcase.start()
 * document.title // 'Veneer showcase'
 * showcase.destroy()
 * ```
 */
export class Showcase {
	readonly #document: Document
	readonly #bootstrap: HTMLStyleElement
	#page: HTMLElement | undefined
	#controller: AbortController | undefined
	#observer: ResizeObserver | undefined
	readonly #dragObservers = new Set<MutationObserver>()
	readonly #toasts = new Set<ToastInterface>()
	#title = ''
	#attribute: string | undefined
	#style: string | undefined

	/**
	 * Prepares a showcase for one document without changing it.
	 *
	 * @param document - The document the showcase mounts into.
	 */
	constructor(document: Document) {
		this.#document = document
		this.#bootstrap = document.createElement('style')
		this.#bootstrap.id = 'veneer-bootstrap'
		this.#bootstrap.textContent = sheet
	}

	/**
	 * Mounts the page under the light color mode, restarting a mounted page.
	 *
	 * @remarks
	 * Appends the Bootstrap sheet to the head, sets the document title and `data-bs-theme="light"`,
	 * appends the page to the body, and listens to the header's buttons, to clicks and submissions in
	 * the main region, to the copier's results, and to the example dialog's open and close events.
	 * Drives the contents drawer from the disclosure's `toggle` event, the panel's transitions, link
	 * clicks, and focus, and the document's clicks and Escape key. A `pagehide` event on the
	 * document's window destroys the mount. Observes the header's height to reserve its space for
	 * anchor scrolling and to place the contents panel under it. The title and the root element's `data-bs-theme` and inline
	 * style in place before the first start are what `destroy` restores.
	 * Observes each native sortable host's state attributes and renders them with admitted
	 * Bootstrap border and opacity utilities, without adding a sheet or inline style.
	 *
	 * @example
	 * ```ts
	 * new Showcase(document).start()
	 * document.documentElement.dataset.bsTheme // 'light'
	 * ```
	 */
	start(): void {
		this.destroy()
		const document = this.#document
		this.#title = document.title
		this.#attribute = document.documentElement.getAttribute('data-bs-theme') ?? undefined
		this.#style = document.documentElement.getAttribute('style') ?? undefined
		document.head.append(this.#bootstrap)
		document.title = TITLE
		document.documentElement.setAttribute('data-bs-theme', 'light')
		const page = createShell(document, 'light')
		const controller = new AbortController()
		const signal = controller.signal
		page.querySelector('header')?.addEventListener('click', (event) => this.#select(event.target), {
			signal,
		})
		const main = page.querySelector('main')
		main?.addEventListener('click', (event) => this.#guard(event), { signal })
		main?.addEventListener('click', (event) => this.#notify(event.target), { signal })
		main?.addEventListener('submit', (event) => event.preventDefault(), { signal })
		main?.addEventListener(COPIER_EVENTS.result, (event) => this.#announce(event), { signal })
		for (const name of [MODAL_EVENTS.open, MODAL_EVENTS.close])
			page.addEventListener(name, (event) => this.#report(event), { signal })
		const disclosure = page.querySelector('header details')
		const panel = page.querySelector<HTMLElement>('#contents-panel')
		if (disclosure instanceof HTMLDetailsElement && panel !== null) {
			disclosure.addEventListener('toggle', () => this.#drive(disclosure, panel), { signal })
			disclosure.addEventListener(
				'focusout',
				(event) => this.#leave(disclosure, panel, event.relatedTarget),
				{ signal },
			)
			for (const name of ['transitionend', 'transitioncancel'])
				panel.addEventListener(name, (event) => this.#finish(panel, event), { signal })
			panel.addEventListener('click', (event) => this.#pick(disclosure, event.target), { signal })
			panel.addEventListener(
				'focusout',
				(event) => this.#leave(disclosure, panel, event.relatedTarget),
				{ signal },
			)
			document.addEventListener('click', (event) => this.#leave(disclosure, panel, event.target), {
				signal,
			})
			document.addEventListener('keydown', (event) => this.#escape(disclosure, event), { signal })
		}
		document.defaultView?.addEventListener('pagehide', () => this.destroy(), { once: true, signal })
		document.body.append(page)
		this.#page = page
		this.#controller = controller
		for (const host of page.querySelectorAll('[data-vn-drag]')) {
			const observer = new MutationObserver((records) => {
				for (const item of new Set(records.map((record) => record.target))) {
					if (!(item instanceof Element) || item.parentElement !== host) continue
					const side = item.getAttribute('data-vn-insert')
					const inserted =
						side === 'top' || side === 'right' || side === 'bottom' || side === 'left'
					item.classList.toggle('opacity-50', item.hasAttribute('data-vn-dragging'))
					item.classList.toggle('border-top', side === 'top')
					item.classList.toggle('border-bottom', side === 'bottom')
					item.classList.toggle('border-start', side === 'left')
					item.classList.toggle('border-end', side === 'right')
					item.classList.toggle('border-primary', inserted)
					item.classList.toggle('border-2', inserted)
				}
			})
			observer.observe(host, {
				attributes: true,
				subtree: true,
				attributeFilter: ['data-vn-dragging', 'data-vn-insert'],
			})
			this.#dragObservers.add(observer)
		}
		const header = page.querySelector('header')
		if (header !== null) {
			this.#observer = new ResizeObserver(() => this.#offset())
			this.#observer.observe(header, { box: 'border-box' })
			this.#offset()
		}
	}

	/**
	 * Removes the page and its sheet, and restores the title, root theme, and inline style.
	 *
	 * @remarks
	 * Disconnects the header and sortable-state observers and destroys its factory-created toasts.
	 * Does nothing when the showcase is not mounted.
	 * A later `start` mounts the page again.
	 *
	 * @example
	 * ```ts
	 * const showcase = new Showcase(document)
	 * showcase.start()
	 * showcase.destroy()
	 * document.getElementById('veneer-bootstrap') // null
	 * ```
	 */
	destroy(): void {
		const page = this.#page
		if (page === undefined) return
		this.#controller?.abort()
		this.#controller = undefined
		this.#observer?.disconnect()
		this.#observer = undefined
		for (const observer of this.#dragObservers) observer.disconnect()
		this.#dragObservers.clear()
		// Factory-created components belong to their creator rather than the boot scope.
		for (const toast of this.#toasts) toast.destroy()
		this.#toasts.clear()
		page.remove()
		this.#page = undefined
		this.#bootstrap.remove()
		const document = this.#document
		document.title = this.#title
		if (this.#attribute === undefined) document.documentElement.removeAttribute('data-bs-theme')
		else document.documentElement.setAttribute('data-bs-theme', this.#attribute)
		if (this.#style === undefined) document.documentElement.removeAttribute('style')
		else document.documentElement.setAttribute('style', this.#style)
	}

	// The contents panel and native anchors reserve the toolbar's measured space after every reflow:
	// the panel's top and height place the drawer under the header and bound the sticky sidebar. A
	// panel that is no longer fixed has left the drawer's breakpoint, so an open drawer folds at once.
	#offset(): void {
		const header = this.#page?.querySelector('header')
		if (header === undefined || header === null) return
		const height = header.getBoundingClientRect().height
		this.#document.documentElement.style.scrollPaddingTop = `${height + 8}px`
		const sticky = this.#page?.querySelector<HTMLElement>('.sticky-lg-top')
		if (sticky === undefined || sticky === null) return
		sticky.style.top = `${height}px`
		sticky.style.maxHeight = `calc(100vh - ${height}px)`
		const disclosure = this.#page?.querySelector('header details')
		if (
			!(disclosure instanceof HTMLDetailsElement) ||
			!disclosure.open ||
			getComputedStyle(sticky).position === 'fixed'
		)
			return
		const { hiding, show, showing } = CLASS_NAMES.bootstrap.composables
		sticky.classList.remove(show, showing, hiding)
		disclosure.open = false
	}

	// The disclosure's open attribute is the drawer's one state; the summary and the panel follow it.
	#drive(disclosure: HTMLDetailsElement, panel: HTMLElement): void {
		const { hiding, show, showing } = CLASS_NAMES.bootstrap.composables
		const open = disclosure.open
		const summary = disclosure.querySelector('summary')
		summary?.classList.toggle('active', open)
		const classes = panel.classList
		if (open) {
			if (classes.contains(showing) || (classes.contains(show) && !classes.contains(hiding))) return
			classes.remove(hiding)
			classes.add(showing)
		} else {
			if (classes.contains(hiding) || !(classes.contains(show) || classes.contains(showing))) return
			classes.remove(showing)
			classes.add(hiding)
		}
		if (!this.#moving(panel)) this.#settle(panel)
	}

	// A reversed transition cancels the one it replaces, so an end or a cancel that leaves a transform
	// transition running belongs to the step a later route superseded.
	#finish(panel: HTMLElement, event: Event): void {
		if (
			event.target !== panel ||
			!(event instanceof TransitionEvent) ||
			event.propertyName !== 'transform' ||
			this.#moving(panel)
		)
			return
		this.#settle(panel)
	}

	// Completes the pending step the panel's classes name, as Bootstrap's offcanvas completes it.
	#settle(panel: HTMLElement): void {
		const { hiding, show, showing } = CLASS_NAMES.bootstrap.composables
		const classes = panel.classList
		if (classes.contains(hiding)) classes.remove(show, hiding)
		else if (classes.contains(showing)) classes.replace(showing, show)
	}

	// A zero transition-duration, under reduced motion or from lg, starts no transition to wait for.
	#moving(panel: HTMLElement): boolean {
		return panel
			.getAnimations()
			.some(
				(animation) =>
					animation instanceof CSSTransition && animation.transitionProperty === 'transform',
			)
	}

	// A link pick folds the drawer and leaves its hash navigation to run.
	#pick(disclosure: HTMLDetailsElement, target: EventTarget | null): void {
		if (target instanceof Element && target.closest('a') !== null) disclosure.open = false
	}

	// Focus that moves to no element, as when the focused link blurs or hides, keeps the drawer open.
	#leave(disclosure: HTMLDetailsElement, panel: HTMLElement, target: EventTarget | null): void {
		if (
			disclosure.open &&
			target instanceof Element &&
			!panel.contains(target) &&
			!disclosure.contains(target)
		)
			disclosure.open = false
	}

	// Escape returns focus to the summary, because the folded panel takes its focused link with it.
	#escape(disclosure: HTMLDetailsElement, event: KeyboardEvent): void {
		if (event.key !== 'Escape' || !disclosure.open) return
		disclosure.open = false
		disclosure.querySelector('summary')?.focus()
	}

	// A placeholder href would jump to the top and rewrite the URL; Bootstrap's docs stop both.
	#guard(event: Event): void {
		const target = event.target
		if (target instanceof Element && target.closest('a')?.getAttribute('href') === '#')
			event.preventDefault()
	}

	// Bootstrap's data API has no route that shows a toast, so the button that controls one does.
	#notify(target: EventTarget | null): void {
		if (!(target instanceof Element)) return
		const controls = target.closest('button[aria-controls]')?.getAttribute('aria-controls')
		if (controls === undefined || controls === null) return
		const toast = this.#page?.querySelector(`#${CSS.escape(controls)}`)
		if (
			!(toast instanceof HTMLElement) ||
			!toast.classList.contains(CLASS_NAMES.bootstrap.components.toast.base)
		)
			return
		const existing = new Registry(this.#document).component(createToastPlugin(), toast)
		const component = existing ?? createToast(toast)
		if (existing === undefined) this.#toasts.add(component)
		component.show()
	}

	// A copier specimen's figure holds the one status that reports that copier's result.
	#announce(event: Event): void {
		if (!(event instanceof CustomEvent) || !(event.target instanceof Element)) return
		const output = event.target.closest('figure')?.querySelector('output')
		if (output) output.textContent = Object.hasOwn(event.detail, 'error') ? 'Copy failed' : 'Copied'
	}

	// Writes the dialog status sentence after the example dialog opens or closes.
	#report(event: Event): void {
		if (!(event.target instanceof Element) || event.target.id !== 'example-modal') return
		const status = this.#page?.querySelector('#dialog-status')
		if (status)
			status.textContent =
				event.type === MODAL_EVENTS.open ? DIALOG_STATUS.open : DIALOG_STATUS.close
	}

	// The root data-bs-theme value is the one color-mode state; the buttons and the status follow it.
	#select(target: EventTarget | null): void {
		const page = this.#page
		if (page === undefined || !(target instanceof Element)) return
		const button = target.closest('button')
		if (button === null) return
		const theme = THEMES.find((choice) => choice.value === button.value)?.value
		if (theme !== undefined) this.#document.documentElement.setAttribute('data-bs-theme', theme)
		const mode =
			this.#document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light'
		for (const control of page.querySelectorAll('header .btn')) {
			control.classList.toggle('btn-outline-dark', mode === 'light')
			control.classList.toggle('btn-outline-light', mode === 'dark')
		}
		for (const choice of page.querySelectorAll('header button')) {
			if (!(choice instanceof HTMLButtonElement)) continue
			const pressed = choice.value === mode
			choice.classList.toggle('active', pressed)
			choice.setAttribute('aria-pressed', String(pressed))
		}
		const status = page.querySelector('header [role="status"]')
		if (status !== null) status.textContent = describeState(mode)
	}
}
