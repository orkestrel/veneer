import type { ToastInterface } from '@src/browser'
import sheet from '../../dist/src/bootstrap/index.css?raw'
import { MODAL_EVENTS, Registry, createToast, createToastPlugin } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { DIALOG_STATUS, FACES, THEMES, TITLE } from './constants.js'
import { createShell } from './factories.js'
import { describeState } from './helpers.js'
import { recipe, unexcluded } from './recipe.json'

/**
 * Mounts the showcase page into a document and switches its face and color mode.
 *
 * @remarks
 * The `bootstrap` face holds the built Bootstrap sheet alone, as `style#veneer-bootstrap`. The
 * `unexcluded` face holds `style#veneer-unexcluded`, the compile without the Veneer import, directly
 * before that sheet. The `tailwindcss` face holds `style#veneer-tailwindcss`, the whole recipe
 * compile alone. Each face occupies the Bootstrap sheet's original position in the head.
 * The Stylesheets and Color mode buttons
 * select the face and the `data-bs-theme` value of the root element. Inside the main region, a
 * click on a link whose `href` is exactly `#` and the submission of a form do not navigate, as on
 * Bootstrap's documentation pages; every other link keeps its default. A button whose
 * `aria-controls` names a toast shows that toast through the engine, because Bootstrap's data API
 * has no route that shows a toast. The dialog status sentence of the Live components section follows
 * the example dialog as it opens and closes.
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
	readonly #unexcluded: HTMLStyleElement
	readonly #tailwindcss: HTMLStyleElement
	#page: HTMLElement | undefined
	#controller: AbortController | undefined
	#observer: ResizeObserver | undefined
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
		this.#unexcluded = document.createElement('style')
		this.#unexcluded.id = 'veneer-unexcluded'
		this.#unexcluded.textContent = unexcluded
		this.#tailwindcss = document.createElement('style')
		this.#tailwindcss.id = 'veneer-tailwindcss'
		this.#tailwindcss.textContent = recipe
	}

	/**
	 * Mounts the page under the Bootstrap face and the light color mode, restarting a mounted page.
	 *
	 * @remarks
	 * Appends only the Bootstrap sheet to the head, sets the document title and `data-bs-theme="light"`,
	 * appends the page to the body, and listens to the header's buttons, to clicks and submissions in
	 * the main region, and to the example dialog's open and close events. A `pagehide` event on the
	 * document's window destroys the mount. Observes the header's height to reserve its space for
	 * anchor scrolling and the sticky contents. The title and the root element's `data-bs-theme`
	 * and inline style in place before the first start are what `destroy` restores.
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
		const page = createShell(document, 'bootstrap', 'light')
		const controller = new AbortController()
		const signal = controller.signal
		page.querySelector('header')?.addEventListener('click', (event) => this.#select(event.target), {
			signal,
		})
		const main = page.querySelector('main')
		main?.addEventListener('click', (event) => this.#guard(event), { signal })
		main?.addEventListener('click', (event) => this.#notify(event.target), { signal })
		main?.addEventListener('submit', (event) => event.preventDefault(), { signal })
		for (const name of [MODAL_EVENTS.open, MODAL_EVENTS.close])
			page.addEventListener(name, (event) => this.#report(event), { signal })
		document.defaultView?.addEventListener('pagehide', () => this.destroy(), { once: true, signal })
		document.body.append(page)
		this.#page = page
		this.#controller = controller
		const header = page.querySelector('header')
		if (header !== null) {
			this.#observer = new ResizeObserver(() => this.#offset())
			this.#observer.observe(header, { box: 'border-box' })
			this.#offset()
		}
	}

	/**
	 * Removes the page and every face's sheets, and restores the title, root theme, and inline style.
	 *
	 * @remarks
	 * Disconnects the header observer. Does nothing when the showcase is not mounted.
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
		// A factory-created component belongs to its creator, so the showcase releases the toast it made.
		for (const toast of this.#toasts) toast.destroy()
		this.#toasts.clear()
		page.remove()
		this.#page = undefined
		this.#tailwindcss.remove()
		this.#unexcluded.remove()
		this.#bootstrap.remove()
		const document = this.#document
		document.title = this.#title
		if (this.#attribute === undefined) document.documentElement.removeAttribute('data-bs-theme')
		else document.documentElement.setAttribute('data-bs-theme', this.#attribute)
		if (this.#style === undefined) document.documentElement.removeAttribute('style')
		else document.documentElement.setAttribute('style', this.#style)
	}

	// The contents and native anchors reserve the toolbar's measured space after every reflow.
	#offset(): void {
		const header = this.#page?.querySelector('header')
		if (header === undefined || header === null) return
		const height = header.getBoundingClientRect().height
		this.#document.documentElement.style.scrollPaddingTop = `${height + 8}px`
		const sticky = this.#page?.querySelector<HTMLElement>('.sticky-lg-top')
		if (sticky !== undefined && sticky !== null) {
			sticky.style.top = `${height}px`
			sticky.style.maxHeight = `calc(100vh - ${height}px)`
		}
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

	// Writes the dialog status sentence after the example dialog opens or closes.
	#report(event: Event): void {
		if (!(event.target instanceof Element) || event.target.id !== 'example-modal') return
		const status = this.#page?.querySelector('#dialog-status')
		if (status)
			status.textContent =
				event.type === MODAL_EVENTS.open ? DIALOG_STATUS.open : DIALOG_STATUS.close
	}

	// A face replaces the sheet in place so host sheets retain their position across every transition.
	#select(target: EventTarget | null): void {
		const page = this.#page
		if (page === undefined || !(target instanceof Element)) return
		const button = target.closest('button')
		if (button === null) return
		const face = FACES.find((choice) => choice.value === button.value)?.value
		const theme = THEMES.find((choice) => choice.value === button.value)?.value
		const current = this.#tailwindcss.isConnected
			? 'tailwindcss'
			: this.#unexcluded.isConnected
				? 'unexcluded'
				: 'bootstrap'
		if (face === current) return
		if (face === 'tailwindcss') {
			this.#unexcluded.remove()
			this.#bootstrap.replaceWith(this.#tailwindcss)
		} else if (face !== undefined) {
			if (this.#tailwindcss.isConnected) this.#tailwindcss.replaceWith(this.#bootstrap)
			if (face === 'unexcluded') this.#bootstrap.before(this.#unexcluded)
			else this.#unexcluded.remove()
		}
		if (theme !== undefined) this.#document.documentElement.setAttribute('data-bs-theme', theme)
		const selected = this.#tailwindcss.isConnected
			? 'tailwindcss'
			: this.#unexcluded.isConnected
				? 'unexcluded'
				: 'bootstrap'
		const mode =
			this.#document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light'
		for (const choice of page.querySelectorAll('header button')) {
			if (!(choice instanceof HTMLButtonElement)) continue
			const pressed = choice.value === selected || choice.value === mode
			choice.classList.toggle('active', pressed)
			choice.classList.toggle('text-body-emphasis', !pressed)
			choice.setAttribute('aria-pressed', String(pressed))
		}
		const status = page.querySelector('header [role="status"]')
		if (status !== null) status.textContent = describeState(selected, mode)
	}
}
