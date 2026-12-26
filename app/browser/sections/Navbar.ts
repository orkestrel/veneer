import type { BootstrapTooltipInterface, ComponentInterface } from '@src/browser'
import {
	BOOTSTRAP_COLLAPSE_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	createBootstrapDropdown,
	createBootstrapOffcanvas,
	createBootstrapTooltip,
} from '@src/browser'

/** Runs the navbar, page header, and sidebar specimens from their own controls; nothing starts on load. */
export class Navbar implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// Holds the tooltip of each link and of the toggle in a folded rail.
	readonly #tooltips = new Map<HTMLElement, BootstrapTooltipInterface>()

	/**
	 * Binds every specimen inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#links()
		this.#say()
		this.#search()
		this.#depots()
		this.#groups()
		this.#rail()
		this.#menus()
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and tooltips. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and every tooltip of a folded rail. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const tooltip of this.#tooltips.values()) tooltip.destroy()
		this.#tooltips.clear()
	}

	#listen(target: Element, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Returns the open drawer or full-screen menu that holds an element.
	#panel(source: Element): HTMLElement | undefined {
		const panel = source.closest<HTMLElement>('.offcanvas, .offcanvas-lg')
		return panel?.matches('.show, .showing') === true ? panel : undefined
	}

	// Reads the name a control shows, apart from the count beside it.
	#name(control: Element): string {
		return ((control.querySelector('[data-navbar-name]') ?? control).textContent ?? '').trim()
	}

	// Writes the line of a specimen. An open drawer hides the page from a screen reader, so the line
	// waits for the drawer to close, and a menu closes on the press, so its toggle takes the focus.
	#report(source: Element, text: string): void {
		const line = source.closest('figure')?.querySelector('[data-navbar-line]')
		if (!line) return
		source
			.closest('.dropdown-menu')
			?.parentElement?.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]')
			?.focus()
		const panel = this.#panel(source)
		if (panel === undefined) {
			line.textContent = text
			return
		}
		panel.addEventListener(BOOTSTRAP_OFFCANVAS_EVENTS.close, () => (line.textContent = text), {
			once: true,
			signal: this.#lifetime.signal,
		})
	}

	// Stands for the application's navigation: a press moves the current mark, where the group holds
	// one, shows the pane that the link addresses and the title of the page, where the specimen holds
	// them, and names the page. A choice in a drawer closes the drawer.
	#links(): void {
		for (const group of this.#element.querySelectorAll('[data-navbar-links]'))
			this.#listen(group, 'click', (event) => {
				const link = event.target instanceof Element ? event.target.closest('a') : null
				if (!link) return
				event.preventDefault()
				if (group.querySelector('[aria-current]'))
					for (const other of group.querySelectorAll('a')) {
						other.classList.toggle('active', other === link)
						if (other === link) other.setAttribute('aria-current', 'page')
						else other.removeAttribute('aria-current')
					}
				// Focus alone leaves a link cut at the edge of a row that scrolls sideways.
				link.scrollIntoView({ block: 'nearest', inline: 'nearest' })
				const pane = group.closest('figure')?.querySelector(`.tab-pane[id="${link.hash.slice(1)}"]`)
				for (const other of pane?.parentElement?.children ?? [])
					other.classList.toggle('active', other === pane)
				const title = group.closest('figure')?.querySelector('[data-navbar-title]')
				if (title) title.textContent = this.#name(link)
				this.#report(link, `Page: ${this.#name(link)}`)
				const panel = this.#panel(link)
				if (panel) createBootstrapOffcanvas(panel).hide()
			})
	}

	#say(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-navbar-say]'))
			this.#listen(button, 'click', () => this.#report(button, button.dataset.navbarSay ?? ''))
	}

	#search(): void {
		for (const form of this.#element.querySelectorAll<HTMLFormElement>('[data-navbar-search]')) {
			const input = form.querySelector('input')
			if (!input) continue
			this.#listen(form, 'submit', (event) => {
				event.preventDefault()
				const query = input.value.trim()
				const count = (form.dataset.navbarSearch ?? '')
					.split(' ')
					.filter((code) => code.includes(query.toUpperCase())).length
				this.#report(
					form,
					query === ''
						? 'Enter a tracking number.'
						: count === 0
							? `No parcel matches ${query}.`
							: count === 1
								? `1 parcel matches ${query}.`
								: `${count} parcels match ${query}.`,
				)
				input.focus()
			})
		}
	}

	#depots(): void {
		for (const host of this.#element.querySelectorAll('[data-navbar-depot]')) {
			const name = host.querySelector('[data-navbar-name]')
			const items = host.querySelectorAll<HTMLElement>('.dropdown-item')
			if (!name) continue
			for (const item of items)
				this.#listen(item, 'click', () => {
					for (const other of items) {
						other.classList.toggle('active', other === item)
						if (other === item) other.setAttribute('aria-current', 'true')
						else other.removeAttribute('aria-current')
					}
					name.textContent = this.#name(item)
					this.#report(item, `Depot: ${this.#name(item)}`)
				})
		}
	}

	// Shows the closed or the open chevron of a folding group, whose cell keeps one size.
	#groups(): void {
		for (const button of this.#element.querySelectorAll('[data-navbar-group]')) {
			const group = button.nextElementSibling
			if (!group) continue
			for (const [index, name] of [
				BOOTSTRAP_COLLAPSE_EVENTS.hide,
				BOOTSTRAP_COLLAPSE_EVENTS.show,
			].entries())
				this.#listen(group, name, () => {
					for (const [position, glyph] of [...button.querySelectorAll('.tab-pane')].entries())
						glyph.classList.toggle('active', position === index)
				})
		}
	}

	// Folds a sidebar to its glyphs. The words stay in the accessible name, and a tooltip shows them.
	// The word of the toggle names what the next press does.
	#rail(): void {
		for (const rail of this.#element.querySelectorAll('[data-navbar-rail]')) {
			const toggle = rail.querySelector('[data-navbar-rail-toggle]')
			if (!toggle) continue
			this.#listen(toggle, 'click', () => {
				const folded = toggle.getAttribute('aria-expanded') === 'true'
				toggle.setAttribute('aria-expanded', String(!folded))
				const word = toggle.querySelector('[data-navbar-name]')
				if (word) word.textContent = folded ? 'Unfold' : 'Fold'
				for (const link of rail.querySelectorAll<HTMLElement>('.nav-link')) {
					link.querySelector('[data-navbar-name]')?.classList.toggle('visually-hidden', folded)
					if (folded)
						this.#tooltips.set(
							link,
							createBootstrapTooltip(link, {
								content: { title: this.#name(link) },
								position: { side: 'right' },
							}),
						)
					else {
						this.#tooltips.get(link)?.destroy()
						this.#tooltips.delete(link)
					}
				}
			})
		}
	}

	// Closes the menus of a drawer with the drawer: a press on the backdrop reaches no menu, which
	// would stand open at the next opening.
	#menus(): void {
		for (const panel of this.#element.querySelectorAll('.offcanvas, .offcanvas-lg'))
			this.#listen(panel, BOOTSTRAP_OFFCANVAS_EVENTS.close, () => {
				for (const toggle of panel.querySelectorAll<HTMLElement>(
					'[data-bs-toggle="dropdown"][aria-expanded="true"]',
				))
					createBootstrapDropdown(toggle).hide()
			})
	}
}
