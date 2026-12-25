import type {
	EngineProjection,
	VeneerListboxAnatomy,
	VeneerListboxInterface,
	VeneerListboxOptions,
	VeneerListboxRange,
	VeneerListboxState,
} from './types.js'
import { attempt, isFunction, isInstance, isObject } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, HIGHLIGHT_NAMES } from '@src/core'
import { VENEER_LISTBOX_SETTLE } from './constants.js'
import {
	collectAncestors,
	computeMatch,
	describeListboxCount,
	hasHiddenAncestor,
	isVisible,
	projectEngineProperty,
	readListboxOption,
	restoreEngineProperties,
} from './helpers.js'
import { parseMarkupNumber } from './parsers.js'
import {
	isBrowserElement,
	isBrowserTextArea,
	isRealmElement,
	isRealmInputEvent,
	isRealmNode,
} from './validators.js'

/**
 * Owns the input-driven listbox every listbox kind composes: filtering, the active option, the popup frame, and the status sentence.
 * @example
 * const listbox = new VeneerListbox(readListboxAnatomy(host), { select: (option) => option.click() })
 * listbox.expand()
 * listbox.destroy()
 */
export class VeneerListbox implements VeneerListboxInterface {
	static #serial = 0
	#anatomy: VeneerListboxAnatomy<HTMLInputElement | HTMLTextAreaElement>
	#options: VeneerListboxOptions
	#lifetime = new AbortController()
	#projections: readonly EngineProjection[] = []
	// Owns the admitted expansion projected onto the DOM; external projection writes do not change the admitted state.
	#expanded = false
	// Retains the engine's chosen option; DOM projections and platform focus do not record that identity after external writes.
	#active: HTMLElement | undefined
	#ranges: readonly Range[] = []
	#output: HTMLOutputElement | undefined
	// Stands at the word a text area completes while the list shows, so the sheet places the frame by it.
	#anchor: HTMLElement | undefined
	// Holds where that word starts, so a caret that moves to another word closes the list.
	#start: number | undefined
	#timer: ReturnType<typeof setTimeout> | undefined
	#observer: ResizeObserver | undefined
	#mutations: MutationObserver | undefined
	// Reports every `hidden` write inside the listbox that the filter did not drain as its own, so the author takes that element over.
	#authors: MutationObserver | undefined
	#request: AbortController | undefined
	#debounce: ReturnType<typeof setTimeout> | undefined
	#writing = false
	// Holds the text the composition in flight last filtered; a commit of that text filters nothing.
	#composed: string | undefined
	#notice: ReturnType<typeof setTimeout> | undefined
	// Holds the state the application last learned, first the state at construction.
	#reported: VeneerListboxState | undefined

	/**
	 * Projects the combobox contract on the input and binds the input, frame, and host listeners.
	 * @param anatomy - The record `readListboxAnatomy` returns for the host, or one whose field is a text area and whose host names its mark in `data-vn-caret`.
	 * @param options - Selection mode, status wording, the typed-text rule, and the state and commit handlers.
	 * @throws Thrown when a projection or listener fails; partial projections are restored.
	 */
	constructor(
		anatomy: VeneerListboxAnatomy<HTMLInputElement | HTMLTextAreaElement>,
		options: VeneerListboxOptions,
	) {
		this.#anatomy = anatomy
		this.#options = Object.freeze({ ...options })
		try {
			const { host, input, frame, listbox } = anatomy
			const document = host.ownerDocument
			const realm = document.defaultView ?? window
			if (!listbox.id) this.#set(listbox, 'id', this.#identify(document, 'vn-listbox'))
			this.#set(input, 'aria-autocomplete', 'list')
			this.#set(input, 'aria-controls', listbox.id)
			// A text area admits no other role, and its own role reports no expansion.
			if (isBrowserTextArea(input)) this.#set(input, 'aria-haspopup', 'listbox')
			else this.#set(input, 'role', 'combobox')
			this.#expose(false)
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
					if (event.target !== input || this.#writing) return
					if (isRealmInputEvent(event) && event.isComposing) this.#compose()
					else this.#type()
				},
				settings,
			)
			input.addEventListener(
				'compositionstart',
				() => {
					this.#composed = undefined
					this.#cancel()
				},
				settings,
			)
			// Every change of the composed text reports an `input` event, so only a held query waits here.
			input.addEventListener(
				'compositionend',
				() => {
					if (this.#remote() && this.#options.query) this.#type()
				},
				settings,
			)
			const field: HTMLElement = input
			field.addEventListener('keydown', (event) => this.#keyboard(event), settings)
			if (isBrowserTextArea(input)) {
				input.addEventListener(
					'selectionchange',
					() => {
						if (this.#expanded && this.#word()?.start !== this.#start) this.#dismiss()
					},
					settings,
				)
				input.addEventListener('scroll', () => this.#locate(), settings)
			}
			host.addEventListener(
				'focusout',
				(event) => {
					const next = event.relatedTarget
					if (!(isRealmNode(next) && host.contains(next))) this.#dismiss()
				},
				settings,
			)
			// Keeping focus on the input lets a click or the first tap commit with the keyboard up.
			for (const name of ['pointerdown', 'mousedown'])
				frame.addEventListener(name, (event) => event.preventDefault(), settings)
			frame.addEventListener('click', (event) => this.#click(event), settings)
			input.form?.addEventListener('reset', () => this.#dismiss(), settings)
			realm.addEventListener('blur', () => this.#dismiss(), settings)
			this.#mutations = new realm.MutationObserver(() => this.#refresh())
			this.#mutations.observe(listbox, {
				childList: true,
				subtree: true,
				characterData: true,
				attributes: true,
				attributeFilter: [
					ATTRIBUTE_NAMES.veneer.listbox.pinned,
					ATTRIBUTE_NAMES.veneer.listbox.aside,
				],
			})
			this.#mutations.observe(host, { attributes: true, attributeFilter: ['aria-busy'] })
			this.#authors = new realm.MutationObserver((records) => this.#review(records))
			this.#authors.observe(listbox, {
				attributes: true,
				attributeFilter: ['hidden', 'aria-disabled'],
				subtree: true,
			})
			if (this.#options.state) this.#reported = this.#state()
		} catch (error) {
			attempt(() => this.destroy())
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
	/** Returns the borrowed text-like field. */
	get input(): HTMLInputElement | HTMLTextAreaElement {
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
	/** Returns the number of enabled visible options that are not pinned, from the live options' `hidden`, the `hidden` attribute of their ancestors inside the listbox, and `aria-disabled`, or zero while the host reads `aria-busy="true"`. */
	get count(): number {
		return this.#candidates().filter((option) => !this.#pinned(option)).length
	}

	/**
	 * Filters options by folded tokens, paints the matches, schedules the status sentence, and returns the enabled match count.
	 * @param query - Text whose whitespace-separated tokens every visible option that is not pinned contains outside its asides.
	 * @returns The number of visible enabled options that are not pinned.
	 */
	filter(query: string): number {
		if (this.destroyed) return 0
		const count = this.#filter(query)
		this.#announce(count, query)
		return count
	}

	/**
	 * Filters by the input's text, or by the marked word at the caret of a text area, and shows the list.
	 * @returns True if the list became shown; false when it already shows, the input is unavailable, the caret stands in no marked word, or nothing would show.
	 * @remarks
	 * Opens on request, independently of the typed-text show gate.
	 */
	expand(): boolean {
		if (this.destroyed || this.#expanded || !this.#available()) return false
		const query = this.#query()
		if (query === undefined) return false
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
		this.#cancel()
		return this.#close()
	}

	#close(): boolean {
		if (this.destroyed) return false
		const { host, frame } = this.#anatomy
		const shown = this.#expanded
		this.#expanded = false
		this.#report()
		this.#activate(undefined)
		this.#erase()
		this.#silence()
		if (!shown) return false
		this.#observer?.disconnect()
		this.#observer = undefined
		if (frame.matches(':popover-open')) attempt(() => frame.hidePopover())
		this.#release()
		this.#expose(false)
		this.#set(host, ATTRIBUTE_NAMES.veneer.listbox.expanded, null)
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
	 * @param text - Replacement text for the input, or for the marked word at the caret of a text area.
	 * @returns True if the text was written; false after destruction.
	 */
	write(text: string): boolean {
		if (this.destroyed) return false
		const input = this.#anatomy.input
		const realm = input.ownerDocument.defaultView ?? window
		const { start, end } = isBrowserTextArea(input)
			? (this.#word() ?? { start: input.selectionStart, end: input.selectionEnd })
			: { start: 0, end: input.value.length }
		const caret = start + text.length
		this.#writing = true
		try {
			input.value = `${input.value.slice(0, start)}${text}${input.value.slice(end)}`
			attempt(() => input.setSelectionRange(caret, caret))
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

	/** Releases listeners, the settle timer, a pending state report, painted ranges, the status output, the open frame, and still-owned projections. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		if (this.#notice !== undefined) clearTimeout(this.#notice)
		this.#notice = undefined
		this.#reported = undefined
		this.#cancel()
		this.#mutations?.disconnect()
		this.#mutations = undefined
		this.#reconcile()
		this.#authors?.disconnect()
		this.#authors = undefined
		this.#silence()
		this.#observer?.disconnect()
		this.#observer = undefined
		this.#erase()
		this.#output?.remove()
		this.#output = undefined
		const frame = this.#anatomy.frame
		if (this.#expanded && frame.matches(':popover-open')) attempt(() => frame.hidePopover())
		this.#release()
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

	// States the contract of `hasListboxPopover` for a field that can be a text area.
	#popup(): boolean {
		return this.#anatomy.frame.hasAttribute('popover')
	}

	#expose(expanded: boolean): void {
		const { input } = this.#anatomy
		if (!isBrowserTextArea(input)) this.#set(input, 'aria-expanded', String(expanded))
	}

	#mark(): string {
		return this.#anatomy.host.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.caret)?.trim() ?? ''
	}

	// Finds the word that holds the caret of a text area and opens with the host's mark. The caret
	// stands after the mark, and text selected in the field stands in no word.
	#word(): VeneerListboxRange | undefined {
		const { input } = this.#anatomy
		const mark = this.#mark()
		if (!isBrowserTextArea(input) || mark === '' || input.selectionStart !== input.selectionEnd)
			return undefined
		const before = input.value.slice(0, input.selectionStart)
		const start = before.search(/\S*$/u)
		if (!before.startsWith(mark, start)) return undefined
		const rest = input.value.slice(before.length).search(/\s|$/u)
		return { start, end: before.length + rest }
	}

	// Reads the text the options are filtered by; a text area with no marked word at its caret has none.
	#query(): string | undefined {
		const { input } = this.#anatomy
		if (!isBrowserTextArea(input)) return input.value
		const word = this.#word()
		return word && input.value.slice(word.start + this.#mark().length, word.end)
	}

	// Stands the anchor over the word's first character, no further right than the list's width allows
	// inside the field. A browser that gives no range over a field's text leaves the list under the field.
	#locate(): void {
		const { host, input } = this.#anatomy
		const word = this.#word()
		if (!word) return
		this.#start = word.start
		const realm = host.ownerDocument.defaultView ?? window
		const create: unknown = Reflect.get(input, 'createValueRange')
		const range: unknown = isFunction(create)
			? Reflect.apply(create, input, [word.start, word.start + 1])
			: undefined
		const read: unknown = isObject(range) ? Reflect.get(range, 'getBoundingClientRect') : undefined
		const box: unknown = isFunction(read) && range ? Reflect.apply(read, range, []) : undefined
		if (!isInstance(box, realm.DOMRect)) return
		const field = input.getBoundingClientRect()
		const anchor = this.#anchor ?? host.ownerDocument.createElement('span')
		anchor.setAttribute('aria-hidden', 'true')
		anchor.style.cssText = `position: absolute; inset: 0 auto auto 0; inline-size: min(16rem, ${field.width}px); block-size: ${box.height}px; pointer-events: none; anchor-name: --vn-listbox`
		if (!anchor.isConnected) host.append(anchor)
		const origin = anchor.getBoundingClientRect()
		const left = Math.max(field.left, Math.min(box.left, field.right - origin.width))
		anchor.style.left = `${left - origin.left}px`
		anchor.style.top = `${box.top - origin.top}px`
		this.#anchor = anchor
	}

	#release(): void {
		this.#anchor?.remove()
		this.#anchor = undefined
		this.#start = undefined
	}

	#collect(): readonly HTMLElement[] {
		return Array.from(this.#anatomy.listbox.querySelectorAll('[role="option"]')).filter(
			isBrowserElement,
		)
	}

	// A pinned option stays a candidate while the host is busy; every other option waits for the answer.
	#candidates(): readonly HTMLElement[] {
		const pending = this.#pending()
		return this.#collect().filter(
			(option) =>
				(!pending || this.#pinned(option)) &&
				!this.#concealed(option) &&
				option.getAttribute('aria-disabled') !== 'true',
		)
	}

	#pinned(option: HTMLElement): boolean {
		return option.hasAttribute(ATTRIBUTE_NAMES.veneer.listbox.pinned)
	}

	// The first match leads; a pinned candidate leads only after an answer that holds no match.
	#lead(candidates: readonly HTMLElement[]): HTMLElement | undefined {
		return (
			candidates.find((option) => !this.#pinned(option)) ??
			(this.#pending() ? undefined : candidates[0])
		)
	}

	// The candidate that takes over from an active option a mutation removed reads the same value.
	#succeed(active: HTMLElement, candidates: readonly HTMLElement[]): HTMLElement | undefined {
		if (this.#anatomy.listbox.contains(active)) return undefined
		const { value } = readListboxOption(active)
		return candidates.find((option) => readListboxOption(option).value === value)
	}

	#state(): VeneerListboxState {
		return Object.freeze({ expanded: this.#expanded, active: this.#active, count: this.count })
	}

	// A timer runs in a later task, so every change of this one joins the same report.
	#report(): void {
		if (this.destroyed || !this.#options.state || this.#notice !== undefined) return
		this.#notice = setTimeout(() => {
			this.#notice = undefined
			const state = this.#state()
			const last = this.#reported
			if (
				last?.expanded === state.expanded &&
				last.active === state.active &&
				last.count === state.count
			)
				return
			this.#reported = state
			this.#options.state?.(state)
		})
	}

	// An option is concealed by its own `hidden` state or by a `hidden` ancestor inside the listbox, whoever wrote it.
	#concealed(option: HTMLElement): boolean {
		return option.hidden !== false || hasHiddenAncestor(option, this.#anatomy.listbox)
	}

	// An element is excluded when it or an ancestor inside the listbox carries a `hidden` attribute the engine holds no projection for.
	#excluded(element: HTMLElement, owned: ReadonlySet<Element>): boolean {
		return collectAncestors(element, this.#anatomy.listbox).some(
			(node) => node.hasAttribute('hidden') && !owned.has(node),
		)
	}

	// Hands each element whose `hidden` attribute someone else wrote to that author by dropping the
	// engine's projection of it, so the filter leaves it alone and destroy restores the author's state.
	#reconcile(delivered: readonly MutationRecord[] = []): void {
		const taken = new Set(
			[...delivered, ...(this.#authors?.takeRecords() ?? [])]
				.filter(({ attributeName }) => attributeName === 'hidden')
				.map(({ target }) => target)
				.filter(isBrowserElement),
		)
		if (taken.size === 0) return
		this.#projections = this.#projections.filter(
			(state) => !(state.name === 'hidden' && taken.has(state.element)),
		)
	}

	#review(records: readonly MutationRecord[]): void {
		this.#reconcile(records)
		if (this.destroyed) return
		this.#report()
		if (this.#active && !this.#candidates().includes(this.#active)) this.#activate(undefined)
		if (this.#expanded && !this.#show()) this.#close()
	}

	#identify(document: Document, prefix: string): string {
		for (;;) {
			const id = `${prefix}-${++VeneerListbox.#serial}`
			if (document.getElementById(id) === null) return id
		}
	}

	#set(element: HTMLElement, name: string, value: string | null): void {
		if (this.destroyed || element.getAttribute(name) === value) return
		this.#projections = projectEngineProperty(this.#projections, element, name, value, 'attribute')
	}

	#filter(query: string, automatic = true): number {
		const { listbox, empty } = this.#anatomy
		this.#erase()
		this.#reconcile()
		const owned = new Set(
			this.#projections.filter(({ name }) => name === 'hidden').map(({ element }) => element),
		)
		const realm = listbox.ownerDocument.defaultView ?? window
		const matches = this.#collect().map((option) => {
			if (!option.id) this.#set(option, 'id', this.#identify(option.ownerDocument, listbox.id))
			if (this.#excluded(option, owned)) return undefined
			const pinned = this.#pinned(option)
			const matched =
				pinned || this.#pending()
					? undefined
					: computeMatch(this.#text(option), this.#remote() ? '' : query)
			this.#set(option, 'hidden', pinned || matched !== undefined ? null : '')
			return matched === undefined ? undefined : this.#paint(option, matched)
		})
		const ranges = matches.flatMap((matched) => matched ?? [])
		for (const group of listbox.querySelectorAll('[role="group"]'))
			if (isBrowserElement(group) && !this.#excluded(group, owned))
				this.#set(
					group,
					'hidden',
					group.querySelector('[role="option"]:not([hidden])') === null ? '' : null,
				)
		if (empty)
			this.#set(
				empty,
				'hidden',
				matches.some((matched) => matched !== undefined) || this.#pending() ? '' : null,
			)
		const loading = this.#anatomy.frame.querySelector(`[${ATTRIBUTE_NAMES.veneer.listbox.loading}]`)
		if (isBrowserElement(loading)) this.#set(loading, 'hidden', this.#pending() ? null : '')
		if (ranges.length > 0) {
			const registry = realm.CSS.highlights
			const highlight = registry.get(HIGHLIGHT_NAMES.match) ?? new realm.Highlight()
			for (const range of ranges) highlight.add(range)
			registry.set(HIGHLIGHT_NAMES.match, highlight)
			this.#ranges = Object.freeze(ranges)
		}
		// The filter's own `hidden` writes are no author's; drain them before anyone else writes.
		this.#authors?.takeRecords()
		const candidates = this.#candidates()
		if (automatic && this.#options.automatic === true) this.#activate(this.#lead(candidates))
		else if (this.#active && !candidates.includes(this.#active))
			this.#activate(this.#succeed(this.#active, candidates))
		this.#report()
		return candidates.filter((option) => !this.#pinned(option)).length
	}

	// Walks the option's text nodes. An option that holds an aside also yields each aside itself, which
	// stands for one space, so no match spans an aside.
	#walker(option: HTMLElement): TreeWalker {
		const { NodeFilter } = option.ownerDocument.defaultView ?? window
		const { aside } = ATTRIBUTE_NAMES.veneer.listbox
		return option.querySelector(`[${aside}]`) === null
			? option.ownerDocument.createTreeWalker(option, NodeFilter.SHOW_TEXT)
			: option.ownerDocument.createTreeWalker(
					option,
					NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
					(node) => {
						const parent = node.parentElement
						if (parent !== option && parent?.hasAttribute(aside)) return NodeFilter.FILTER_REJECT
						return isRealmElement(node) && !node.hasAttribute(aside)
							? NodeFilter.FILTER_SKIP
							: NodeFilter.FILTER_ACCEPT
					},
				)
	}

	#text(option: HTMLElement): string {
		if (option.querySelector(`[${ATTRIBUTE_NAMES.veneer.listbox.aside}]`) === null)
			return option.textContent
		const walker = this.#walker(option)
		const first = walker.nextNode()
		return first ? Array.from(this.#walk(walker, first), (node) => this.#span(node)).join('') : ''
	}

	#span(node: Node): string {
		return isRealmElement(node) ? ' ' : (node.textContent ?? '')
	}

	#paint(option: HTMLElement, matched: readonly VeneerListboxRange[]): readonly Range[] {
		const ranges: Range[] = []
		const walker = this.#walker(option)
		matched.reduce<readonly [Node | null, number]>(
			([node, offset], { start, end }) => {
				if (!node) return [node, offset]
				const range = option.ownerDocument.createRange()
				const first = this.#seek(walker, node, offset, start, false)
				if (!first[0]) return first
				range.setStart(first[0], start - first[1])
				const last = this.#seek(walker, first[0], first[1], end, true)
				if (!last[0]) return last
				range.setEnd(last[0], end - last[1])
				ranges.push(range)
				return last
			},
			[walker.nextNode(), 0],
		)
		return ranges
	}

	#seek(
		walker: TreeWalker,
		node: Node | null,
		offset: number,
		target: number,
		inclusive: boolean,
	): readonly [Node | null, number] {
		if (!node) return [node, offset]
		const nodes = this.#walk(walker, node)
		return nodes.reduce<readonly [Node | null, number]>(
			([, position], current) => {
				const end = position + this.#span(current).length
				if (inclusive ? end >= target : end > target) {
					nodes.return()
					return [current, position]
				}
				return [null, end]
			},
			[node, offset],
		)
	}

	*#walk(walker: TreeWalker, node: Node): Generator<Node, void, unknown> {
		yield node
		for (;;) {
			const next = walker.nextNode()
			if (!next) return
			yield next
		}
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
		if (
			this.#collect().every((option) => this.#concealed(option)) &&
			(empty === undefined || empty.hidden) &&
			frame.querySelector(`[${ATTRIBUTE_NAMES.veneer.listbox.loading}]:not([hidden])`) === null
		)
			return false
		this.#locate()
		if (this.#expanded) return true
		if (this.#popup() && !frame.matches(':popover-open')) {
			if (!attempt(() => frame.showPopover()).success) return false
			// A `beforetoggle` listener can destroy the engine before the browser shows the frame.
			if (this.destroyed) {
				attempt(() => frame.hidePopover())
				return false
			}
		}
		this.#expanded = true
		this.#report()
		this.#expose(true)
		this.#set(host, ATTRIBUTE_NAMES.veneer.listbox.expanded, '')
		if (this.#popup()) {
			const realm = host.ownerDocument.defaultView ?? window
			this.#observer = new realm.ResizeObserver(() => {
				if (!isVisible(input)) this.collapse()
				else this.#locate()
			})
			this.#observer.observe(input)
		}
		return true
	}

	#announce(count: number, query: string): void {
		this.#silence()
		if (this.#pending()) return
		this.#timer = setTimeout(() => {
			this.#timer = undefined
			if (this.destroyed || !this.#output || this.#pending()) return
			this.#output.textContent = (this.#options.describe ?? describeListboxCount)(count, query)
		}, VENEER_LISTBOX_SETTLE)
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
			this.#set(previous, ATTRIBUTE_NAMES.veneer.listbox.active, null)
		}
		this.#active = option
		this.#report()
		if (option) {
			if (!option.id)
				this.#set(option, 'id', this.#identify(option.ownerDocument, this.#anatomy.listbox.id))
			this.#set(option, 'aria-selected', 'true')
			this.#set(option, ATTRIBUTE_NAMES.veneer.listbox.active, '')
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
		const query = this.#query()
		if (query === undefined) {
			this.#dismiss()
			return
		}
		if (this.#remote() && this.#options.query) this.#schedule(query)
		if (this.destroyed) return
		const count = this.#filter(query)
		if (this.#options.automatic !== true) this.#activate(undefined)
		const shown = this.#options.show ? this.#options.show(count, query) : true
		if (shown && this.#available()) {
			if (!this.#show()) this.#close()
		} else this.#close()
		this.#announce(count, query)
	}

	// The browser commits a composition with an `input` event for the text it already reported. A host
	// that sends queries asks for the text after the composition ends.
	#compose(): void {
		const text = this.#anatomy.input.value
		if (text === this.#composed || (this.#remote() && this.#options.query)) return
		this.#composed = text
		this.#type()
	}

	#dismiss(): void {
		this.#cancel()
		if (this.#popup()) this.collapse()
	}

	#remote(): boolean {
		return this.#anatomy.host.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.filter) === 'none'
	}

	#pending(): boolean {
		return this.#anatomy.host.getAttribute('aria-busy') === 'true'
	}

	#cancel(): void {
		if (this.#debounce !== undefined) clearTimeout(this.#debounce)
		this.#debounce = undefined
		const request = this.#request
		this.#request = undefined
		if (request && this.#pending()) this.#set(this.#anatomy.host, 'aria-busy', 'false')
		request?.abort()
	}

	#schedule(query: string): void {
		if (this.#debounce !== undefined) clearTimeout(this.#debounce)
		this.#debounce = undefined
		const previous = this.#request
		const request = new AbortController()
		this.#request = request
		previous?.abort()
		if (this.destroyed || this.#request !== request) return
		this.#set(this.#anatomy.host, 'aria-busy', 'true')
		this.#silence()
		const delay =
			parseMarkupNumber(this.#anatomy.host.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.debounce)) ??
			0
		this.#debounce = setTimeout(
			() => {
				this.#debounce = undefined
				if (!this.destroyed && !request.signal.aborted)
					this.#options.query?.(Object.freeze({ query, signal: request.signal }))
			},
			Math.max(0, Math.min(delay, 2147483647)),
		)
	}

	#refresh(): void {
		if (this.destroyed) return
		this.#report()
		// An answer to an earlier text can clear the busy state the waiting query set.
		if (this.#debounce !== undefined) this.#set(this.#anatomy.host, 'aria-busy', 'true')
		if (!this.#expanded && !this.#request && !this.#active) return
		const query = this.#query() ?? ''
		const count = this.#filter(query, false)
		if (
			this.#expanded ||
			(this.#request &&
				!this.#request.signal.aborted &&
				this.input.ownerDocument.activeElement === this.input &&
				this.#available() &&
				(this.#options.show?.(count, query) ?? true))
		) {
			if (!this.#show()) this.#close()
		}
		this.#announce(count, query)
	}

	#keyboard(event: KeyboardEvent): void {
		if (
			this.destroyed ||
			event.defaultPrevented ||
			event.isComposing ||
			event.ctrlKey ||
			event.metaKey
		)
			return
		const popup = this.#popup()
		const area = isBrowserTextArea(this.input)
		const active = this.#active
		// Rows that wait for the field's text commit nothing.
		const settled = this.#pending() || this.#debounce !== undefined ? undefined : active
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			if (event.shiftKey) return
			const down = event.key === 'ArrowDown'
			if (!this.#expanded) {
				// An arrow alone moves the caret of a text area between its lines.
				if ((event.altKey ? !down : area) || !this.expand()) return
				event.preventDefault()
				const candidates = this.#candidates()
				const first = this.#options.automatic === true ? this.#lead(candidates) : candidates[0]
				this.#activate(event.altKey ? undefined : down ? first : candidates.at(-1))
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
			if (settled) {
				event.preventDefault()
				this.#options.select(settled, 'keyboard')
			} else if (popup) this.collapse()
		} else if (event.key === 'Tab') {
			if (this.#expanded && settled && popup && !event.altKey) {
				// A completed word is a part of the text area's text, so the person goes on writing.
				if (area) event.preventDefault()
				this.#options.select(settled, 'keyboard')
			}
		} else if (event.key === 'Escape') {
			if (!this.#expanded || !popup) return
			event.preventDefault()
			event.stopPropagation()
			this.#dismiss()
		}
	}

	#click(event: Event): void {
		const target = event.target
		if (this.destroyed || !isRealmElement(target)) return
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
