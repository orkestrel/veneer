import type { ComponentInterface } from '@src/browser'
import { BOOTSTRAP_TAB_EVENTS, createBootstrapTab } from '@src/browser'
import { buildElement, delayAnswer, findExample, showPane, writeState } from '../helpers.js'

/** Runs the tab, pagination, and breadcrumb specimens from their own controls; on load it reads the `tab` parameter of the address alone. */
export class Navs implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #closed = new WeakMap<HTMLElement, readonly [HTMLElement, HTMLElement, number]>()

	/** Binds every specimen control inside the host.
	 * @param element - The element that holds the tab, pagination, or breadcrumb specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#scroll()
		this.#address()
		this.#link()
		this.#quote()
		this.#page()
		this.#turn()
		this.#load()
		this.#say()
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and dropped their running work. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Drops the running work and releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#find(selector: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(selector)]
	}

	// The tab engine focuses a tab without scrolling, so a row that scrolls brings the chosen tab into view.
	#scroll(): void {
		for (const list of this.#find('[data-navs-scroll]'))
			list.addEventListener(
				BOOTSTRAP_TAB_EVENTS.open,
				(event) => {
					if (event.target instanceof HTMLElement) this.#reveal(list, event.target)
				},
				{ signal: this.#lifetime.signal },
			)
	}

	// Scrolls the row alone, because `scrollIntoView` also scrolls the page. The browser drops the
	// fraction of a scroll offset, so each step takes the whole pixel past the edge.
	#reveal(list: HTMLElement, tab: HTMLElement): void {
		const [frame, box] = [list.getBoundingClientRect(), tab.getBoundingClientRect()]
		if (box.left < frame.left) list.scrollLeft += Math.floor(box.left - frame.left)
		if (box.right > frame.right) list.scrollLeft += Math.ceil(box.right - frame.right)
	}

	#address(): void {
		const realm = this.#element.ownerDocument.defaultView
		if (!realm) return
		for (const list of this.#find('[data-navs-address]')) {
			const name = new URL(realm.location.href).searchParams.get('tab')
			const chosen = [...list.querySelectorAll<HTMLElement>('[data-navs-tab]')].find(
				(tab) => tab.dataset.navsTab === name,
			)
			if (chosen) createBootstrapTab(chosen).show()
			list.addEventListener(
				BOOTSTRAP_TAB_EVENTS.open,
				(event) => {
					if (!(event.target instanceof HTMLElement)) return
					const address = new URL(realm.location.href)
					address.searchParams.set('tab', event.target.dataset.navsTab ?? '')
					// The state object belongs to the page, so the entry keeps it.
					realm.history.replaceState(realm.history.state, '', address)
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#link(): void {
		for (const host of this.#find('[data-navs-links]')) {
			const toggle = host.querySelector<HTMLElement>('[data-navs-toggle]')
			const line = host.querySelector<HTMLElement>('[data-tone]')
			if (!toggle || !line) continue
			for (const link of host.querySelectorAll<HTMLElement>('[data-navs-link]'))
				link.addEventListener('click', () => this.#pick(host, toggle, line, link), {
					signal: this.#lifetime.signal,
				})
		}
	}

	// One name can stand in a menu and in a row of pills, so the pick marks every link of that name.
	#pick(host: HTMLElement, toggle: HTMLElement, line: HTMLElement, link: HTMLElement): void {
		const links = [...host.querySelectorAll<HTMLElement>('[data-navs-link]')]
		const names = [...new Set(links.map((peer) => peer.dataset.navsLink))]
		for (const peer of links) {
			const current = peer.dataset.navsLink === link.dataset.navsLink
			peer.classList.toggle('active', current)
			if (current)
				peer.setAttribute(
					'aria-current',
					peer.classList.contains('dropdown-item') ? 'true' : 'page',
				)
			else peer.removeAttribute('aria-current')
		}
		showPane(host.querySelector('[data-navs-panes]'), names.indexOf(link.dataset.navsLink))
		const [word = '', count = ''] = [...link.children].map((part) => part.textContent.trim())
		for (const [selector, text] of [
			['[data-navs-word]', word],
			['[data-navs-count]', count],
		] as const)
			toggle.querySelector(selector)?.replaceChildren(text)
		// The menu closes over its item, so the focus returns to the button that names the choice.
		if (link.closest('.dropdown-menu')) toggle.focus()
		writeState(line, `${count} ${word.toLowerCase()} shown.`, 'secondary')
	}

	#quote(): void {
		const { signal } = this.#lifetime
		for (const host of this.#find('[data-navs-quotes]')) {
			const list = host.querySelector<HTMLElement>('[role="tablist"]')
			const panes = host.querySelector<HTMLElement>('.tab-content')
			const add = host.querySelector<HTMLElement>('[data-navs-add]')
			const undo = host.querySelector<HTMLElement>('[data-navs-undo]')
			const line = host.querySelector<HTMLElement>('[data-tone]')
			if (!list || !panes || !add || !undo || !line) continue
			list.addEventListener(
				'click',
				(event) => {
					const button = event.target instanceof Element ? event.target.closest('.btn-close') : null
					const item = button?.closest('li')
					if (item) this.#close(list, panes, undo, line, item)
				},
				{ signal },
			)
			list.addEventListener(
				'keydown',
				(event) => {
					const item = event.target instanceof Element ? event.target.closest('li') : null
					if (event.key !== 'Delete' || !item) return
					event.preventDefault()
					this.#close(list, panes, undo, line, item)
				},
				{ signal },
			)
			add.addEventListener('click', () => this.#open(list, panes, line), { signal })
			undo.addEventListener('click', () => this.#restore(list, panes, undo, line), { signal })
		}
	}

	#close(
		list: HTMLElement,
		panes: HTMLElement,
		undo: HTMLElement,
		line: HTMLElement,
		item: HTMLElement,
	): void {
		const tab = item.querySelector<HTMLElement>('[role="tab"]')
		const pane = [...panes.children].find(
			(child) => child.id === tab?.getAttribute('aria-controls'),
		)
		const neighbor = (item.nextElementSibling ?? item.previousElementSibling)?.querySelector(
			'[role="tab"]',
		)
		if (!tab || !(pane instanceof HTMLElement)) return
		if (!(neighbor instanceof HTMLElement)) {
			writeState(line, 'The last quote stays open.', 'secondary')
			return
		}
		if (tab.classList.contains('active')) createBootstrapTab(neighbor).show()
		this.#closed.set(list, [item, pane, [...list.children].indexOf(item)])
		neighbor.focus()
		item.remove()
		pane.remove()
		this.#cap(list)
		undo.classList.remove('invisible')
		writeState(line, `${tab.textContent.trim()} is closed.`, 'secondary')
	}

	#open(list: HTMLElement, panes: HTMLElement, line: HTMLElement): void {
		const document = list.ownerDocument
		const held = this.#closed.get(list)?.[0]
		const numbers = [...list.children, ...(held ? [held] : [])].map((item) =>
			Number(item.querySelector('[role="tab"]')?.textContent.replaceAll(/\D/gu, '')),
		)
		const number = Math.max(...numbers) + 1
		const code = `Q-${number}`
		const id = `navs-tabs-close-${number}`
		const item = buildElement(document, 'li', 'nav-item position-relative')
		item.role = 'presentation'
		const tab = buildElement(document, 'button', 'nav-link text-nowrap font-monospace pe-4', code)
		const button = buildElement(
			document,
			'button',
			'btn-close position-absolute top-50 end-0 translate-middle-y',
		)
		const pane = buildElement(document, 'div', 'tab-pane', 'This quote has no lane yet.')
		for (const [element, attributes] of [
			[
				tab,
				{
					id: `${id}-tab`,
					type: 'button',
					role: 'tab',
					'data-bs-toggle': 'tab',
					'data-bs-target': `#${id}`,
					'aria-controls': id,
					'aria-selected': 'false',
					'aria-keyshortcuts': 'Delete',
				},
			],
			[button, { type: 'button', tabindex: '-1', 'aria-label': `Close ${code}` }],
			[pane, { id: id, role: 'tabpanel', 'aria-labelledby': `${id}-tab`, tabindex: '0' }],
		] as const)
			for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
		item.append(tab, button)
		list.append(item)
		panes.append(pane)
		createBootstrapTab(tab).show()
		this.#cap(list)
		writeState(line, `${code} is open.`, 'secondary')
	}

	#restore(list: HTMLElement, panes: HTMLElement, undo: HTMLElement, line: HTMLElement): void {
		const closed = this.#closed.get(list)
		const tab = closed?.[0].querySelector<HTMLElement>('[role="tab"]')
		if (!closed || !tab) return
		const [item, pane, index] = closed
		this.#closed.delete(list)
		list.insertBefore(item, list.children[index] ?? null)
		panes.append(pane)
		createBootstrapTab(tab).show()
		tab.focus()
		this.#cap(list)
		undo.classList.add('invisible')
		writeState(line, `${tab.textContent.trim()} is open.`, 'secondary')
	}

	// The last tab stays open, so its close button is disabled.
	#cap(list: HTMLElement): void {
		for (const button of list.querySelectorAll<HTMLButtonElement>('.btn-close'))
			button.disabled = list.children.length === 1
	}

	#page(): void {
		const { signal } = this.#lifetime
		for (const host of this.#find('[data-navs-pager]')) {
			const jump = host.querySelector('select')
			const list = host.querySelector<HTMLElement>('.pagination')
			const line = host.querySelector<HTMLElement>('[data-tone]')
			if (!jump || !list || !line) continue
			list.addEventListener(
				'click',
				(event) => {
					const button = event.target instanceof Element ? event.target.closest('button') : null
					if (!button || button.getAttribute('aria-disabled') === 'true') return
					const step = Number(button.dataset.navsStep ?? 0)
					this.#visit(
						list,
						jump,
						line,
						step === 0 ? Number(button.textContent) : Number(jump.value) + step,
					)
					if (step === 0)
						list.querySelector<HTMLElement>('[aria-current="page"] > .page-link')?.focus()
				},
				{ signal },
			)
			jump.addEventListener('change', () => this.#visit(list, jump, line, Number(jump.value)), {
				signal,
			})
		}
	}

	#visit(list: HTMLElement, jump: HTMLSelectElement, line: HTMLElement, page: number): void {
		const document = list.ownerDocument
		const total = jump.options.length
		jump.value = String(page)
		const items = this.#window(page, total).map(([first, last]) => {
			const item = buildElement(document, 'li', 'page-item col')
			const classes = 'page-link w-100 px-0 text-center'
			if (first !== last) {
				const mark = buildElement(document, 'span', '', '…')
				mark.ariaHidden = 'true'
				const link = buildElement(document, 'span', classes)
				link.append(
					mark,
					buildElement(
						document,
						'span',
						'visually-hidden',
						`Pages ${first} to ${last} are left out`,
					),
				)
				item.classList.add('disabled')
				item.append(link)
				return item
			}
			const button = buildElement(document, 'button', classes, String(first))
			button.type = 'button'
			button.ariaLabel = `Page ${first}`
			if (first === page) {
				item.classList.add('active')
				item.setAttribute('aria-current', 'page')
			}
			item.append(button)
			return item
		})
		for (const item of [...list.children].slice(1, -1)) item.remove()
		list.firstElementChild?.after(...items)
		this.#stop(list, page, total)
		for (const button of list.querySelectorAll('[data-navs-step]'))
			button
				.closest('.page-item')
				?.classList.toggle('disabled', button.getAttribute('aria-disabled') === 'true')
		writeState(line, `Page ${page} of ${total}.`, 'secondary')
	}

	// Seven slots at every page: a run of pages, or one gap that holds the pages it leaves out.
	#window(page: number, total: number): ReadonlyArray<readonly [number, number]> {
		if (page < 5)
			return [...[1, 2, 3, 4, 5].map((at) => [at, at] as const), [6, total - 1], [total, total]]
		if (page > total - 4)
			return [
				[1, 1],
				[2, total - 5],
				...[4, 3, 2, 1, 0].map((back) => [total - back, total - back] as const),
			]
		return [
			[1, 1],
			[2, page - 2],
			...[page - 1, page, page + 1].map((at) => [at, at] as const),
			[page + 2, total - 1],
			[total, total],
		]
	}

	// A spent step button keeps the focus, so `aria-disabled` stands in place of `disabled`.
	#stop(host: HTMLElement, page: number, total: number): void {
		for (const button of host.querySelectorAll<HTMLElement>('[data-navs-step]'))
			button.setAttribute(
				'aria-disabled',
				String(button.dataset.navsStep === '-1' ? page === 1 : page === total),
			)
	}

	#turn(): void {
		for (const host of this.#find('[data-navs-sheets]')) {
			const sheets = [...host.querySelectorAll('tbody')]
			const counter = host.querySelector('[role="status"]')
			for (const button of host.querySelectorAll<HTMLElement>('[data-navs-step]'))
				button.addEventListener(
					'click',
					() => {
						if (!counter || button.getAttribute('aria-disabled') === 'true') return
						const index =
							sheets.findIndex((sheet) => !sheet.classList.contains('d-none')) +
							Number(button.dataset.navsStep)
						for (const [position, sheet] of sheets.entries())
							sheet.classList.toggle('d-none', position !== index)
						counter.textContent = `Page ${index + 1} of ${sheets.length}`
						this.#stop(host, index + 1, sheets.length)
					},
					{ signal: this.#lifetime.signal },
				)
		}
	}

	#load(): void {
		for (const host of this.#find('[data-navs-feed]')) {
			const button = host.querySelector<HTMLElement>('[data-navs-more]')
			const region = host.querySelector<HTMLElement>('[role="region"]')
			const body = host.querySelector('tbody')
			const line = host.querySelector<HTMLElement>('[data-tone]')
			if (!button || !region || !body || !line) continue
			button.addEventListener(
				'click',
				() => {
					if (button.getAttribute('aria-disabled') === 'true') return
					for (const name of ['aria-busy', 'aria-disabled']) button.setAttribute(name, 'true')
					showPane(button.querySelector('.level'), 1)
					delayAnswer(this.#lifetime.signal, () => this.#fill(host, button, region, body, line))
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#fill(
		host: HTMLElement,
		button: HTMLElement,
		region: HTMLElement,
		body: HTMLElement,
		line: HTMLElement,
	): void {
		const [batch, ...rest] = host.querySelectorAll('template')
		const first = batch?.content.firstElementChild
		if (batch) body.append(batch.content)
		batch?.remove()
		if (first)
			region.scrollTop += first.getBoundingClientRect().top - region.getBoundingClientRect().top
		showPane(button.querySelector('.level'), 0)
		button.setAttribute('aria-busy', 'false')
		button.setAttribute('aria-disabled', String(rest.length === 0))
		const shown = body.children.length
		const total = rest.reduce((sum, next) => sum + next.content.childElementCount, shown)
		writeState(
			line,
			rest.length === 0 ? `All ${total} invoices shown.` : `${shown} of ${total} invoices shown.`,
			'secondary',
		)
	}

	#say(): void {
		for (const button of this.#find('[data-navs-say]')) {
			const line = findExample(button).querySelector<HTMLElement>('[data-tone]')
			if (!line) continue
			button.addEventListener(
				'click',
				() => writeState(line, button.dataset.navsSay ?? '', 'success'),
				{ signal: this.#lifetime.signal },
			)
		}
	}
}
