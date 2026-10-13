import type {
	EngineProjection,
	ListboxAnatomy,
	ListboxInterface,
	ListboxOptions,
	ListboxRange,
} from './types.js'
import { attempt } from '@orkestrel/contract'
import { CLASS_NAMES, HIGHLIGHT_NAMES } from '../core/constants.js'
import { LISTBOX_SETTLE } from './constants.js'
import {
	computeMatch,
	describeListboxCount,
	isVisible,
	projectEngineProperty,
	restoreEngineProperties,
} from './helpers.js'
import { isBrowserElement } from './validators.js'

/**
 * Owns the input-driven listbox every listbox kind composes: filtering, the active option, the popup frame, and the status sentence.
 * @example
 * const listbox = new Listbox(readListboxAnatomy(host), { select: (option) => option.click() })
 * listbox.expand()
 * listbox.destroy()
 */
export class Listbox implements ListboxInterface {
	static #serial = 0
	#anatomy: ListboxAnatomy
	#options: ListboxOptions
	#lifetime = new AbortController()
	#projections: readonly EngineProjection[] = []
	#expanded = false
	#active: HTMLElement | undefined
	#ranges: readonly Range[] = []
	#output: HTMLOutputElement | undefined
	#timer: ReturnType<typeof setTimeout> | undefined
	#observer: ResizeObserver | undefined
	#writing = false

	/**
	 * Projects the combobox contract on the input and binds the input, frame, and host listeners.
	 * @param anatomy - The record `readListboxAnatomy` returns for the host.
	 * @param options - Selection mode, status wording, the typed-text rule, and the commit handler.
	 * @throws Thrown when a projection or listener fails; partial projections are restored.
	 */
	constructor(anatomy: ListboxAnatomy, options: ListboxOptions) {
		this.#anatomy = anatomy
		this.#options = options
		try {
			const { host, input, frame, listbox } = anatomy
			const document = host.ownerDocument
			const realm = document.defaultView ?? window
			if (!listbox.id) this.#set(listbox, 'id', this.#identify(document, 'vn-listbox'))
			this.#set(input, 'role', 'combobox')
			this.#set(input, 'aria-autocomplete', 'list')
			this.#set(input, 'aria-controls', listbox.id)
			this.#set(input, 'aria-expanded', 'false')
			const output = document.createElement('output')
			output.className = CLASS_NAMES.bootstrap.components.visually.hidden.base
			output.setAttribute('aria-live', 'polite')
			output.setAttribute('aria-atomic', 'true')
			host.append(output)
			this.#output = output
			const settings = { signal: this.#lifetime.signal }
			// A form binding reads typed text from a document listener and repaints its stored values
			// when an observed attribute changes, so the filter's `hidden` writes wait for the window.
			realm.addEventListener(
				'input',
				(event) => {
					if (
						event.target === input &&
						!this.#writing &&
						!(event instanceof realm.InputEvent && event.isComposing)
					)
						this.#type()
				},
				settings,
			)
			input.addEventListener('compositionend', () => this.#type(), settings)
			input.addEventListener('keydown', (event) => this.#keyboard(event), settings)
			host.addEventListener(
				'focusout',
				(event) => {
					const next = event.relatedTarget
					if (!(next instanceof realm.Node && host.contains(next))) this.#dismiss()
				},
				settings,
			)
			// Keeping focus on the input lets a click or the first tap commit with the keyboard up.
			for (const name of ['pointerdown', 'mousedown'])
				frame.addEventListener(name, (event) => event.preventDefault(), settings)
			frame.addEventListener('click', (event) => this.#click(event), settings)
			input.form?.addEventListener('reset', () => this.#dismiss(), settings)
			realm.addEventListener('blur', () => this.#dismiss(), settings)
		} catch (error) {
			this.destroy()
			throw error
		}
	}

	/** Returns the host that wraps the field's box and the frame. */
	get element(): HTMLElement {
		return this.#anatomy.host
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the borrowed text-like input. */
	get input(): HTMLInputElement {
		return this.#anatomy.input
	}
	/** Returns the manual popover or in-flow parent that holds the listbox. */
	get frame(): HTMLElement {
		return this.#anatomy.frame
	}
	/** Returns the `[role="listbox"]` element. */
	get listbox(): HTMLElement {
		return this.#anatomy.listbox
	}
	/** Reports whether the list shows. */
	get expanded(): boolean {
		return this.#expanded
	}
	/** Returns the active option, absent when none is active. */
	get active(): HTMLElement | undefined {
		return this.#active
	}
	/** Returns the number of visible enabled options. */
	get count(): number {
		return this.#candidates().length
	}

	/**
	 * Filters options by folded tokens, paints the matches, schedules the status sentence, and returns the enabled match count.
	 * @param query - Text whose whitespace-separated tokens every visible option contains.
	 * @returns The number of visible enabled options.
	 */
	filter(query: string): number {
		if (this.destroyed) return 0
		const count = this.#filter(query)
		this.#announce(count, query)
		return count
	}

	/**
	 * Filters by the input's text and shows the list.
	 * @returns True if the list became shown; false when it already shows, the input is unavailable, or nothing would show.
	 */
	expand(): boolean {
		if (this.destroyed || this.#expanded || !this.#available()) return false
		const query = this.#anatomy.input.value
		const count = this.#filter(query)
		if (!this.#show()) return false
		this.#announce(count, query)
		return true
	}

	/**
	 * Hides the list, clears the active option, the painted matches, and a pending status sentence.
	 * @returns True if the list was shown; false otherwise.
	 */
	collapse(): boolean {
		if (this.destroyed || !this.#expanded) return false
		const { host, input, frame } = this.#anatomy
		this.#expanded = false
		this.#activate(undefined)
		this.#erase()
		this.#silence()
		this.#observer?.disconnect()
		this.#observer = undefined
		if (frame.matches(':popover-open')) attempt(() => frame.hidePopover())
		this.#set(input, 'aria-expanded', 'false')
		this.#set(host, 'data-vn-expanded', null)
		return true
	}

	/**
	 * Makes a visible enabled option active, or clears the active option with undefined.
	 * @param option - Option to activate, or undefined to clear.
	 * @returns True if the active option changed; false otherwise.
	 */
	activate(option: HTMLElement | undefined): boolean {
		if (this.destroyed || (option !== undefined && !this.#candidates().includes(option)))
			return false
		return this.#activate(option)
	}

	/**
	 * Moves the active option to the next visible enabled option, wrapping.
	 * @returns True if the active option moved; false when the list is collapsed or holds no candidate.
	 */
	next(): boolean {
		return this.#move(1)
	}

	/**
	 * Moves the active option to the previous visible enabled option, wrapping.
	 * @returns True if the active option moved; false when the list is collapsed or holds no candidate.
	 */
	previous(): boolean {
		return this.#move(-1)
	}

	/**
	 * Writes text into the input as the platform's suggestion insertion does, without refiltering.
	 * @param text - Replacement text.
	 * @returns True if the text was written; false after destruction.
	 */
	write(text: string): boolean {
		if (this.destroyed) return false
		const input = this.#anatomy.input
		const realm = input.ownerDocument.defaultView ?? window
		this.#writing = true
		try {
			input.value = text
			attempt(() => input.setSelectionRange(text.length, text.length))
			input.dispatchEvent(
				new realm.InputEvent('input', {
					bubbles: true,
					inputType: 'insertReplacementText',
					data: text,
				}),
			)
		} finally {
			this.#writing = false
		}
		if (!this.destroyed) input.dispatchEvent(new realm.Event('change', { bubbles: true }))
		return true
	}

	/** Releases listeners, the settle timer, painted ranges, the status output, the open frame, and still-owned projections. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#silence()
		this.#observer?.disconnect()
		this.#observer = undefined
		this.#erase()
		this.#output?.remove()
		this.#output = undefined
		const frame = this.#anatomy.frame
		if (this.#expanded && frame.matches(':popover-open')) attempt(() => frame.hidePopover())
		this.#expanded = false
		this.#active = undefined
		restoreEngineProperties(this.#projections)
		this.#projections = []
	}

	#available(): boolean {
		const { host, input } = this.#anatomy
		return (
			!this.destroyed && host.isConnected && !input.disabled && !input.readOnly && isVisible(input)
		)
	}

	#popup(): boolean {
		return this.#anatomy.frame.hasAttribute('popover')
	}

	#collect(): readonly HTMLElement[] {
		return Array.from(this.#anatomy.listbox.querySelectorAll('[role="option"]')).filter(
			isBrowserElement,
		)
	}

	#candidates(): readonly HTMLElement[] {
		return this.#collect().filter(
			(option) => !option.hidden && option.getAttribute('aria-disabled') !== 'true',
		)
	}

	#identify(document: Document, prefix: string): string {
		let id = ''
		do id = `${prefix}-${++Listbox.#serial}`
		while (document.getElementById(id) !== null)
		return id
	}

	#set(element: HTMLElement, name: string, value: string | null): void {
		if (this.destroyed || element.getAttribute(name) === value) return
		this.#projections = projectEngineProperty(this.#projections, element, name, value, 'attribute')
	}

	#filter(query: string): number {
		const { listbox, empty } = this.#anatomy
		this.#erase()
		const realm = listbox.ownerDocument.defaultView ?? window
		const ranges: Range[] = []
		let visible = 0
		for (const option of this.#collect()) {
			if (!option.id) this.#set(option, 'id', this.#identify(option.ownerDocument, listbox.id))
			const matched = computeMatch(option.textContent, query)
			this.#set(option, 'hidden', matched === undefined ? '' : null)
			if (matched === undefined) continue
			visible++
			ranges.push(...this.#paint(realm, option, matched))
		}
		for (const group of listbox.querySelectorAll('[role="group"]'))
			if (isBrowserElement(group))
				this.#set(
					group,
					'hidden',
					group.querySelector('[role="option"]:not([hidden])') === null ? '' : null,
				)
		if (empty) this.#set(empty, 'hidden', visible > 0 ? '' : null)
		if (ranges.length > 0) {
			const registry = realm.CSS.highlights
			const highlight = registry.get(HIGHLIGHT_NAMES.match) ?? new realm.Highlight()
			for (const range of ranges) highlight.add(range)
			registry.set(HIGHLIGHT_NAMES.match, highlight)
			this.#ranges = Object.freeze(ranges)
		}
		const candidates = this.#candidates()
		if (this.#options.automatic === true) this.#activate(candidates[0])
		else if (this.#active && !candidates.includes(this.#active)) this.#activate(undefined)
		return candidates.length
	}

	#paint(
		realm: Window & typeof globalThis,
		option: HTMLElement,
		matched: readonly ListboxRange[],
	): readonly Range[] {
		const ranges: Range[] = []
		const walker = option.ownerDocument.createTreeWalker(option, realm.NodeFilter.SHOW_TEXT)
		let node = walker.nextNode()
		let offset = 0
		for (const { start, end } of matched) {
			const range = option.ownerDocument.createRange()
			while (node && offset + (node.textContent?.length ?? 0) <= start) {
				offset += node.textContent?.length ?? 0
				node = walker.nextNode()
			}
			if (!node) break
			range.setStart(node, start - offset)
			while (node && offset + (node.textContent?.length ?? 0) < end) {
				offset += node.textContent?.length ?? 0
				node = walker.nextNode()
			}
			if (!node) break
			range.setEnd(node, end - offset)
			ranges.push(range)
		}
		return ranges
	}

	#erase(): void {
		if (this.#ranges.length === 0) return
		const registry = (this.#anatomy.host.ownerDocument.defaultView ?? window).CSS.highlights
		const highlight = registry.get(HIGHLIGHT_NAMES.match)
		if (highlight) {
			for (const range of this.#ranges) highlight.delete(range)
			if (highlight.size === 0) registry.delete(HIGHLIGHT_NAMES.match)
		}
		this.#ranges = []
	}

	#show(): boolean {
		const { host, input, frame, empty } = this.#anatomy
		if (this.#collect().every((option) => option.hidden) && empty === undefined) return false
		if (this.#expanded) return true
		if (
			this.#popup() &&
			!frame.matches(':popover-open') &&
			!attempt(() => frame.showPopover()).success
		)
			return false
		this.#expanded = true
		this.#set(input, 'aria-expanded', 'true')
		this.#set(host, 'data-vn-expanded', '')
		if (this.#popup()) {
			const realm = host.ownerDocument.defaultView ?? window
			this.#observer = new realm.ResizeObserver(() => {
				if (!isVisible(input)) this.collapse()
			})
			this.#observer.observe(input)
		}
		return true
	}

	#announce(count: number, query: string): void {
		this.#silence()
		this.#timer = setTimeout(() => {
			this.#timer = undefined
			if (this.destroyed || !this.#output) return
			this.#output.textContent = (this.#options.describe ?? describeListboxCount)(count, query)
		}, LISTBOX_SETTLE)
	}

	#silence(): void {
		if (this.#timer !== undefined) clearTimeout(this.#timer)
		this.#timer = undefined
		if (this.#output) this.#output.textContent = ''
	}

	#activate(option: HTMLElement | undefined): boolean {
		const previous = this.#active
		if (previous === option) return false
		if (previous) {
			this.#set(previous, 'aria-selected', null)
			this.#set(previous, 'data-vn-active', null)
		}
		this.#active = option
		if (option) {
			if (!option.id)
				this.#set(option, 'id', this.#identify(option.ownerDocument, this.#anatomy.listbox.id))
			this.#set(option, 'aria-selected', 'true')
			this.#set(option, 'data-vn-active', '')
			this.#set(this.#anatomy.input, 'aria-activedescendant', option.id)
			option.scrollIntoView({ block: 'nearest', inline: 'nearest' })
		} else this.#set(this.#anatomy.input, 'aria-activedescendant', null)
		return true
	}

	#move(step: 1 | -1): boolean {
		if (this.destroyed || !this.#expanded) return false
		const candidates = this.#candidates()
		if (candidates.length === 0) return false
		const index = this.#active ? candidates.indexOf(this.#active) : -1
		const next =
			index === -1
				? step === 1
					? 0
					: candidates.length - 1
				: (index + step + candidates.length) % candidates.length
		return this.#activate(candidates[next])
	}

	#type(): void {
		if (this.destroyed) return
		const query = this.#anatomy.input.value
		const count = this.#filter(query)
		if (this.#options.automatic !== true) this.#activate(undefined)
		const shown = this.#options.show ? this.#options.show(count, query) : true
		if (shown && this.#available()) {
			if (!this.#show()) this.collapse()
		} else this.collapse()
		this.#announce(count, query)
	}

	#dismiss(): void {
		if (this.#popup()) this.collapse()
	}

	#keyboard(event: KeyboardEvent): void {
		if (this.destroyed || event.isComposing || event.ctrlKey || event.metaKey) return
		const popup = this.#popup()
		const active = this.#active
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			if (event.shiftKey) return
			const down = event.key === 'ArrowDown'
			if (!this.#expanded) {
				if ((event.altKey && !down) || !this.expand()) return
				event.preventDefault()
				const candidates = this.#candidates()
				if (!event.altKey) this.#activate(down ? candidates[0] : candidates.at(-1))
				return
			}
			event.preventDefault()
			if (event.altKey) {
				if (!down) this.collapse()
			} else this.#move(down ? 1 : -1)
		} else if (event.key === 'Home' || event.key === 'End') {
			if (active) this.#activate(undefined)
		} else if (event.key === 'Enter') {
			if (event.altKey || !this.#expanded) return
			if (active) {
				event.preventDefault()
				this.#options.select(active, 'keyboard')
			} else if (popup) this.collapse()
		} else if (event.key === 'Tab') {
			if (this.#expanded && active && popup && !event.altKey)
				this.#options.select(active, 'keyboard')
		} else if (event.key === 'Escape') {
			if (!this.#expanded || !popup) return
			event.preventDefault()
			event.stopPropagation()
			this.collapse()
		}
	}

	#click(event: Event): void {
		const realm = this.#anatomy.host.ownerDocument.defaultView ?? window
		const target = event.target
		if (this.destroyed || !(target instanceof realm.Element)) return
		const option = target.closest('[role="option"]')
		if (
			!isBrowserElement(option) ||
			!this.#anatomy.listbox.contains(option) ||
			!this.#candidates().includes(option)
		)
			return
		this.#options.select(option, 'pointer')
	}
}
