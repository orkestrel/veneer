import type { ComponentInterface, VeneerDragCrossing } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { createVeneerDrag } from '@src/browser'
import { writeTreeStatus } from '../helpers.js'

/** Runs the list specimens that hold rules, times, and links: lanes that refuse a load, a route whose rows move, and a shelf that takes a dropped link; nothing starts on load. */
export class Sortable implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every specimen inside the host.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#lanes()
		this.#route()
		for (const host of this.#find(element, '[data-sortable-shelf]')) this.#shelf(host)
		// The scope starts its lists at `load`, behind this constructor on a fresh page.
		if (document.readyState === 'complete') this.#space()
		else window.addEventListener('load', () => this.#space(), { signal: this.#lifetime.signal })
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their engines and listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases the engines and every listener, and leaves the rows as they stand. */
	destroy(): void {
		if (!this.destroyed) this.#lifetime.abort()
	}

	#find(within: Element, selector: string): readonly HTMLElement[] {
		return [...within.querySelectorAll<HTMLElement>(selector)]
	}

	#drag(
		host: HTMLElement,
		settle: () => void,
		refuse?: (crossing: VeneerDragCrossing) => string | undefined,
	): void {
		const drag = createVeneerDrag(host, {
			...(refuse ? { refuse } : {}),
			on: { end: settle },
		})
		this.#lifetime.signal.addEventListener('abort', () => drag.destroy(), { once: true })
	}

	#lanes(): void {
		const lanes = this.#find(this.#element, '[data-sortable-lane]')
		for (const lane of lanes) {
			const [host] = this.#find(lane, '[data-vn-drag]')
			if (host)
				this.#drag(
					host,
					() => {
						for (const held of lanes) this.#sum(held)
					},
					(crossing) => this.#judge(crossing),
				)
		}
	}

	// The markup of each lane states its rules: the most loads it holds, and the kind it does not take.
	#judge({ members, target }: VeneerDragCrossing): string | undefined {
		const { sortableLimit: limit, sortableRefuse: kind } = target.dataset
		if (kind && members.some((member) => member.dataset.sortableKind === kind))
			return `${target.ariaLabel} takes no ${kind} loads.`
		return limit && target.children.length + members.length > Number(limit)
			? `${target.ariaLabel} holds ${limit} loads at most.`
			: undefined
	}

	#sum(lane: HTMLElement): void {
		const rows = this.#find(lane, '[data-sortable-weight]')
		const weight = rows.reduce((sum, row) => sum + Number(row.dataset.sortableWeight), 0)
		for (const count of this.#find(lane, '[data-sortable-count]'))
			count.textContent = String(rows.length)
		for (const total of this.#find(lane, '[data-sortable-total]'))
			total.textContent = weight.toLocaleString('en-US')
		this.#rank(lane)
	}

	#rank(within: HTMLElement): void {
		for (const [index, rank] of this.#find(within, '[data-sortable-rank]').entries())
			rank.textContent = String(index + 1)
	}

	#route(): void {
		for (const host of this.#find(this.#element, '[data-sortable-start]'))
			this.#drag(host, () => {
				this.#rank(host)
				this.#time(host)
			})
	}

	// Each stop is reached its own number of minutes after the stop before it.
	#time(host: HTMLElement): void {
		const [hours = 0, minutes = 0] = (host.dataset.sortableStart ?? '').split(':').map(Number)
		this.#find(host, '[data-sortable-minutes]').reduce(
			(sum, row) => {
				const reached = sum + Number(row.dataset.sortableMinutes)
				for (const time of this.#find(row, '[data-sortable-time]'))
					time.textContent = [Math.floor(reached / 60) % 24, reached % 60]
						.map((part) => String(part).padStart(2, '0'))
						.join(':')
				return reached
			},
			hours * 60 + minutes,
		)
	}

	#shelf(host: HTMLElement): void {
		const { signal } = this.#lifetime
		const [zone] = this.#find(host, '.drop-zone')
		const form = host.querySelector('form')
		const field = host.querySelector('input')
		if (!zone || !form || !field) return
		for (const name of ['dragenter', 'dragover'] as const)
			zone.addEventListener(name, (event) => this.#hover(zone, event), { signal })
		zone.addEventListener(
			'dragleave',
			(event) => {
				if (!(event.relatedTarget instanceof Node && zone.contains(event.relatedTarget)))
					this.#paint(zone)
			},
			{ signal },
		)
		zone.addEventListener(
			'drop',
			(event) => {
				event.preventDefault()
				this.#paint(zone)
				this.#take(zone, this.#read(event.dataTransfer))
			},
			{ signal },
		)
		form.addEventListener(
			'submit',
			(event) => {
				event.preventDefault()
				const taken = this.#take(zone, field.value)
				field.classList.toggle('is-invalid', !taken)
				if (taken) field.removeAttribute('aria-invalid')
				else field.setAttribute('aria-invalid', 'true')
				if (taken) field.value = ''
				field.focus({ preventScroll: true })
			},
			{ signal },
		)
	}

	// The browser sends a drop only where the effect is one the source allows, and a refusal is said at
	// the drop, so a drag without a link keeps an allowed effect too.
	#hover(zone: HTMLElement, event: DragEvent): void {
		const { dataTransfer } = event
		if (!dataTransfer) return
		event.preventDefault()
		dataTransfer.dropEffect = dataTransfer.effectAllowed === 'link' ? 'link' : 'copy'
		this.#paint(zone, dataTransfer.types.includes('text/uri-list') ? 'primary' : 'danger')
	}

	#paint(zone: HTMLElement, tone?: SpecimenTone): void {
		for (const name of ['primary', 'danger'] as const)
			zone.classList.toggle(`bg-${name}-subtle`, name === tone)
	}

	// A uri-list holds one address on each line and a comment on each line that opens with a hash.
	#read(transfer: DataTransfer | null): string {
		const lines = transfer?.getData('text/uri-list').split('\n') ?? []
		return (
			lines.map((line) => line.trim()).find((line) => line !== '' && !line.startsWith('#')) ?? ''
		)
	}

	#take(zone: HTMLElement, address: string): boolean {
		const url = URL.parse(address)
		const reason = this.#fault(zone, address, url)
		if (reason || !url) {
			writeTreeStatus(zone, `Refused. ${reason}`, 'danger')
			return false
		}
		this.#add(zone, url)
		writeTreeStatus(zone, `Added ${url.host}.`, 'success')
		return true
	}

	#fault(zone: HTMLElement, address: string, url: URL | null): string | undefined {
		if (address.trim() === '') return 'There is no link to add.'
		if (!url || !/^https?:$/u.test(url.protocol)) return 'That is not a web address.'
		return [...zone.querySelectorAll('a')].some((link) => link.href === url.href)
			? 'The shelf holds that link.'
			: undefined
	}

	#add(zone: HTMLElement, url: URL): void {
		const template = zone.querySelector('template')
		const row = template?.content.cloneNode(true)
		if (!(row instanceof DocumentFragment)) return
		const link = row.querySelector('a')
		const [host, path] = link?.children ?? []
		if (!link || !host || !path) return
		link.href = url.href
		host.textContent = url.host
		path.textContent = url.pathname + url.search
		for (const empty of this.#find(zone, '[data-sortable-empty]')) empty.remove()
		zone.querySelector('ul')?.append(row)
	}

	// The sentence that a list speaks has no class of its own; the line keeps its height while it is
	// empty, so a move leaves the page in place.
	#space(): void {
		for (const host of this.#element.querySelectorAll(':is(ul, tbody)[data-vn-drag]')) {
			const output = (host.closest('table') ?? host).nextElementSibling
			if (output?.localName === 'output')
				output.classList.add('d-block', 'small', 'mt-2', 'min-lh-1', 'text-secondary-emphasis')
		}
	}
}
