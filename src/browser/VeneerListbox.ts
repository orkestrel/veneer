import type {
	VeneerProjectionEntry,
	VeneerListboxAnatomy,
	VeneerListboxFold,
	VeneerListboxInterface,
	VeneerListboxOptions,
	VeneerListboxRange,
	VeneerListboxState,
	VeneerListboxEntry,
	VeneerListboxAdmitHandler,
	VeneerListboxDescribeHandler,
	VeneerListboxWhenHandler,
	VeneerListboxStateHandler,
	VeneerListboxSelectHandler,
} from './types.js'
import {
	andOf,
	attempt,
	boundsOf,
	defaultOption,
	isFunction,
	isInstance,
	isObject,
	isPromiseLike,
	isBoolean,
	isNumber,
	isSafeInteger,
	optionalOption,
	requiredOption,
	resolveOptions,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, HIGHLIGHT_NAMES } from '@src/core'
import { VENEER_LISTBOX_DEFAULTS, VENEER_LISTBOX_STATUS_DELAY } from './constants.js'
import {
	collectAncestors,
	computeFold,
	computeListboxMatch,
	computeListboxRank,
	computeListboxEntry,
	describeListboxCount,
	generateId,
	hasHiddenAncestor,
	matchesVisibleElement,
	projectVeneerProperty,
	readListboxOption,
	restoreVeneerProperties,
	buildVeneerError,
} from './helpers.js'
import { parseMarkupNumber } from './parsers.js'
import {
	isHTMLElement,
	isHTMLTextAreaElement,
	isRealmElement,
	isRealmInputEvent,
	isRealmNode,
	isComponentHandler,
} from './validators.js'

/**
 * Owns the input-driven listbox every listbox kind composes: filtering, the active option, the popup frame, and the status sentence.
 * @example
 * const listbox = new VeneerListbox(readListboxAnatomy(host), { select: (option) => option.click() })
 * listbox.show()
 * listbox.destroy()
 */
export class VeneerListbox implements VeneerListboxInterface {
	#anatomy: VeneerListboxAnatomy<HTMLInputElement | HTMLTextAreaElement>
	#options: typeof VENEER_LISTBOX_DEFAULTS & VeneerListboxOptions
	#lifetime = new AbortController()
	// Keeps one record for each attribute name of each element, so a write costs the same in a list of any length.
	#projections = new Map<Element, Map<string, VeneerProjectionEntry>>()
	// Holds each option's folded words until its text, label, or keywords change.
	#words = new WeakMap<HTMLElement, VeneerListboxEntry>()
	// Owns the admitted expansion projected onto the DOM; external projection writes do not change the admitted state.
	#expanded = false
	// Retains the engine's chosen option; DOM projections and platform focus do not record that identity after external writes.
	#active: HTMLElement | undefined
	#ranges: readonly Range[] = []
	#output: HTMLOutputElement | undefined
	// Stands at the word a text area completes while the list shows, so the sheet places the frame by it.
	#anchor: HTMLElement | undefined
	// Holds the size the anchor wears, so a scroll of the field writes a place alone.
	#size = ''
	// Holds where that word starts, so a caret that moves to another word closes the list.
	#start: number | undefined
	#timer: ReturnType<typeof setTimeout> | undefined
	#observer: ResizeObserver | undefined
	// Watches the field while a popup shows, so the list leaves with it.
	#sight: IntersectionObserver | undefined
	#mutations: MutationObserver | undefined
	// Reports every `hidden` write inside the listbox that the filter did not drain as its own, so the author takes that element over.
	#authors: MutationObserver | undefined
	#request: AbortController | undefined
	#debounce: ReturnType<typeof setTimeout> | undefined
	// Holds the text of the last query, which `retry` sends again; a query canceled in flight leaves none.
	#asked: string | undefined
	// Reports that a query left, so the rows can answer a text other than a blank one.
	#sent = false
	// Holds the request an opening waits for; its answer opens the list past the `when` option.
	#pressed: AbortController | undefined
	// Holds the text whose query failed, so the failure stands for that text alone.
	#failed: string | undefined
	// Reports a busy host that outlasted the `delay` option, and holds the timer that says so.
	#slow = false
	#wait: ReturnType<typeof setTimeout> | undefined
	// Reports that the limit keeps matches of the last filter out of the list.
	#more = false
	// Reports that the last filter ran while the host was busy, so no option leads yet.
	#held = false
	// Reports that the owner asked for the whole list, which the least count holds back for typed text alone.
	#whole = false
	#silent = false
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
		this.#options = resolveOptions(
			options,
			{
				query: optionalOption(isComponentHandler<NonNullable<VeneerListboxOptions['query']>>),
				automatic: defaultOption(isBoolean, VENEER_LISTBOX_DEFAULTS.automatic),
				min: defaultOption(andOf(isSafeInteger, boundsOf(0)), VENEER_LISTBOX_DEFAULTS.min, {
					limit: 'a nonnegative safe integer',
				}),
				pressable: defaultOption(isBoolean, VENEER_LISTBOX_DEFAULTS.pressable),
				admit: optionalOption(isComponentHandler<VeneerListboxAdmitHandler>),
				limit: optionalOption(isNumber),
				delay: optionalOption(isNumber),
				describe: optionalOption(isComponentHandler<VeneerListboxDescribeHandler>),
				when: optionalOption(isComponentHandler<VeneerListboxWhenHandler>),
				state: optionalOption(isComponentHandler<VeneerListboxStateHandler>),
				select: requiredOption(isComponentHandler<VeneerListboxSelectHandler>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerListbox', 'LISTBOX_OPTIONS') },
		)
		try {
			const { host, input, frame, listbox } = anatomy
			const document = host.ownerDocument
			const realm = document.defaultView ?? window
			if (!listbox.id) this.#set(listbox, 'id', generateId(document, 'vn-listbox-'))
			this.#set(input, 'aria-autocomplete', 'list')
			this.#set(input, 'aria-controls', listbox.id)
			// A text area admits no other role, and its own role reports no expansion.
			if (isHTMLTextAreaElement(input)) this.#set(input, 'aria-haspopup', 'listbox')
			else this.#set(input, 'role', 'combobox')
			this.#expose(false)
			const output = document.createElement('output')
			output.className = CLASS_NAMES.bootstrap.components.visually.hidden.base
			output.setAttribute('aria-live', 'polite')
			output.setAttribute('aria-atomic', 'true')
			host.append(output)
			this.#output = output
			const listenerOptions = { signal: this.#lifetime.signal }
			// A form binding reads typed text from a document listener and repaints its stored values
			// when an observed attribute changes, so the filter's `hidden` writes wait for the window.
			realm.addEventListener(
				'input',
				(event) => {
					if (event.target !== input || this.#silent) return
					if (isRealmInputEvent(event) && event.isComposing) this.#compose()
					else this.#type()
				},
				listenerOptions,
			)
			input.addEventListener(
				'compositionstart',
				() => {
					this.#composed = undefined
					this.#abort()
				},
				listenerOptions,
			)
			// Every change of the composed text reports an `input` event, so only a held query waits here.
			input.addEventListener(
				'compositionend',
				() => {
					if (this.#remote() && this.#options.query) this.#type()
				},
				listenerOptions,
			)
			const field: HTMLElement = input
			field.addEventListener('keydown', (event) => this.#keyboard(event), listenerOptions)
			if (this.#options.pressable)
				field.addEventListener('click', () => this.#press(), listenerOptions)
			if (isHTMLTextAreaElement(input)) {
				input.addEventListener(
					'selectionchange',
					() => {
						if (this.#expanded && this.#word()?.start !== this.#start) this.#dismiss()
					},
					listenerOptions,
				)
				input.addEventListener(
					'scroll',
					() => {
						if (this.#expanded) this.#locate()
					},
					listenerOptions,
				)
			}
			host.addEventListener(
				'focusout',
				(event) => {
					const next = event.relatedTarget
					if (!(isRealmNode(next) && host.contains(next))) this.#dismiss()
				},
				listenerOptions,
			)
			// Keeping focus on the input lets a click or the first tap commit with the keyboard up.
			for (const name of ['pointerdown', 'mousedown'])
				frame.addEventListener(name, (event) => event.preventDefault(), listenerOptions)
			frame.addEventListener('click', (event) => this.#click(event), listenerOptions)
			input.form?.addEventListener('reset', () => this.#dismiss(), listenerOptions)
			realm.addEventListener('blur', () => this.#dismiss(), listenerOptions)
			// A virtual keyboard resizes the view after the press that opened the list.
			realm.addEventListener(
				'resize',
				() => {
					if (this.#expanded && anatomy.frame.hasAttribute('popover') && input.matches(':focus'))
						this.#reveal()
				},
				listenerOptions,
			)
			this.#mutations = new realm.MutationObserver(() => this.#refresh())
			this.#mutations.observe(listbox, {
				childList: true,
				subtree: true,
				characterData: true,
				attributes: true,
				attributeFilter: [
					ATTRIBUTE_NAMES.veneer.listbox.pinned,
					ATTRIBUTE_NAMES.veneer.listbox.aside,
					ATTRIBUTE_NAMES.veneer.listbox.keywords,
				],
			})
			this.#mutations.observe(host, { attributes: true, attributeFilter: ['aria-busy'] })
			this.#authors = new realm.MutationObserver((records) => this.#review(records))
			this.#authors.observe(listbox, {
				attributes: true,
				attributeFilter: ['hidden', 'aria-disabled', 'disabled'],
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
	get shown(): boolean {
		return this.#expanded
	}
	/** Returns the active option, absent when none is active. */
	get current(): HTMLElement | undefined {
		return this.#active
	}
	/** Returns the number of enabled visible options that are not pinned, from the live options' `hidden`, the `hidden` attribute of their ancestors inside the listbox, and their disabled state, or zero while the host reads `aria-busy="true"`. */
	get count(): number {
		return this.#candidates().filter((option) => !this.#pinned(option)).length
	}
	/** Reports whether the last query failed, no later one was sent, and the field still holds its text. */
	get failed(): boolean {
		return this.#failed !== undefined && this.#failed === this.#query()
	}

	/**
	 * Filters options by folded tokens, paints the matches, schedules the status sentence, and returns the enabled match count.
	 * @param query - Text whose whitespace-separated tokens every visible option that is not pinned contains outside its asides or in its `data-vn-keywords`. Default: none, which lists every option under any `min` until the next text or close.
	 * @returns The number of visible enabled options that are not pinned.
	 */
	filter(query?: string): number {
		if (this.destroyed) return 0
		this.#whole = query === undefined
		const count = this.#filter(query ?? '')
		this.#announce(count, query ?? '')
		return count
	}

	/**
	 * Filters by the input's text, or by the marked word at the caret of a text area, and shows the list.
	 * @returns True if the list became shown; false when it already shows, the input is unavailable, the caret stands in no marked word, or nothing would show.
	 * @remarks
	 * Opens on request, independently of the typed-text gate of `when`. A popup of a remote host asks for a text its rows do not answer.
	 */
	show(): boolean {
		if (this.destroyed || this.#expanded || !this.#available()) return false
		const query = this.#query()
		if (query === undefined) return false
		// The container of an in-flow list decides what its source is asked.
		if (this.#anatomy.frame.hasAttribute('popover')) this.#ask(query)
		// An abort listener of the replaced request can destroy the engine or open the list.
		if (this.destroyed || this.#expanded) return false
		const text = this.#whole ? '' : query
		const count = this.#filter(text)
		if (!this.#show()) {
			this.#close()
			return false
		}
		this.#announce(count, text)
		return true
	}

	/**
	 * Hides the list, clears the active option, the painted matches, and a pending status sentence.
	 * @returns True if the list was shown; false otherwise.
	 */
	hide(): boolean {
		this.#abort()
		return this.#close()
	}

	#close(): boolean {
		if (this.destroyed) return false
		const { host, frame } = this.#anatomy
		const shown = this.#expanded
		this.#expanded = false
		this.#whole = false
		this.#report()
		this.#activate(undefined)
		this.#erase()
		this.#silence()
		if (!shown) return false
		this.#unwatch()
		if (frame.matches(':popover-open')) attempt(() => frame.hidePopover())
		this.#release()
		this.#expose(false)
		this.#set(host, ATTRIBUTE_NAMES.veneer.listbox.shown, null)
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
	 * Reports whether the author, rather than a filter of this engine, keeps an option out of the list.
	 * @param option - Option of this listbox.
	 * @returns True if the option or an ancestor inside the listbox carries a `hidden` attribute the engine did not write; false otherwise.
	 */
	excludes(option: HTMLElement): boolean {
		const records = this.#authors?.takeRecords() ?? []
		// Records taken here reach no observer callback, so their review runs now.
		if (records.length > 0) this.#review(records)
		return this.#excluded(option)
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
	 * @remarks
	 * A space follows a completed word of a text area where none does, and the caret stands after that space.
	 */
	write(text: string): boolean {
		if (this.destroyed) return false
		const input = this.#anatomy.input
		const realm = input.ownerDocument.defaultView ?? window
		const word = this.#word()
		const { start, end } = isHTMLTextAreaElement(input)
			? (word ?? { start: input.selectionStart, end: input.selectionEnd })
			: { start: 0, end: input.value.length }
		const space = word && !/^[^\S\r\n]/u.test(input.value.slice(end)) ? ' ' : ''
		const caret = start + text.length + (word ? 1 : 0)
		this.#silent = true
		try {
			input.value = `${input.value.slice(0, start)}${text}${space}${input.value.slice(end)}`
			attempt(() => input.setSelectionRange(caret, caret))
			input.dispatchEvent(
				new realm.InputEvent('input', {
					bubbles: true,
					inputType: 'insertReplacementText',
					data: `${text}${space}`,
				}),
			)
		} finally {
			this.#silent = false
		}
		if (!this.destroyed) input.dispatchEvent(new realm.Event('change', { bubbles: true }))
		return true
	}

	/**
	 * Reports that the running query failed: shows the `data-vn-failed` row in place of the options and announces it.
	 * @returns True if the last sent query failed; false when none stands, the query waits for its debounce, or it failed before.
	 * @remarks
	 * The failure stands while the text it answers stands in the field, so a reopened list shows it again, and the next query clears it.
	 */
	fail(): boolean {
		if (
			this.destroyed ||
			!this.#request ||
			this.#debounce !== undefined ||
			this.#failed !== undefined
		)
			return false
		this.#failed = this.#asked
		// The failure of the text in the field ends the listing of every option.
		this.#whole = false
		this.#set(this.#anatomy.host, 'aria-busy', 'false')
		this.#refresh()
		return true
	}

	/**
	 * Sends the last query text again, with no debounce.
	 * @returns True if the query was sent; false after destruction, before a first query, after a canceled one, and on a host that sends none.
	 * @remarks
	 * A focused control of the frame, such as a Retry button in the `data-vn-failed` row, hands its focus to the input first.
	 */
	retry(): boolean {
		const query = this.#asked
		if (this.destroyed || query === undefined || !this.#remote() || !this.#options.query)
			return false
		const { frame, input } = this.#anatomy
		// The row that holds the control hides, and focus lost with it would close the list.
		if (frame.contains(input.ownerDocument.activeElement)) input.focus()
		const request = this.#begin(query)
		if (!request) return false
		// The pinned row that led the failure gives way, so the answer leads as the answer to typed text does.
		if (this.#options.automatic) this.#activate(undefined)
		this.#refresh()
		this.#send(query, request)
		return true
	}

	/** Releases listeners, the settle timer, a pending state report, painted ranges, the status output, the open frame, and still-owned projections. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		if (this.#notice !== undefined) clearTimeout(this.#notice)
		this.#notice = undefined
		this.#reported = undefined
		if (this.#wait !== undefined) clearTimeout(this.#wait)
		this.#wait = undefined
		this.#abort()
		this.#mutations?.disconnect()
		this.#mutations = undefined
		this.#reconcile()
		this.#authors?.disconnect()
		this.#authors = undefined
		this.#silence()
		this.#unwatch()
		this.#erase()
		this.#output?.remove()
		this.#output = undefined
		const frame = this.#anatomy.frame
		if (this.#expanded && frame.matches(':popover-open')) attempt(() => frame.hidePopover())
		this.#release()
		this.#expanded = false
		this.#active = undefined
		restoreVeneerProperties(
			Array.from(this.#projections.values()).flatMap((states) => Array.from(states.values())),
		)
		this.#projections.clear()
	}

	#available(): boolean {
		const { host, input } = this.#anatomy
		return (
			!this.destroyed &&
			host.isConnected &&
			!input.matches(':disabled') &&
			!input.readOnly &&
			matchesVisibleElement(input)
		)
	}

	#expose(expanded: boolean): void {
		const { input } = this.#anatomy
		if (!isHTMLTextAreaElement(input)) this.#set(input, 'aria-expanded', String(expanded))
	}

	#mark(): string {
		return this.#anatomy.host.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.caret)?.trim() ?? ''
	}

	// Finds the word that holds the caret of a text area and opens with the host's mark. The caret
	// stands after the mark, and text selected in the field stands in no word.
	#word(): VeneerListboxRange | undefined {
		const { input } = this.#anatomy
		const mark = this.#mark()
		if (!isHTMLTextAreaElement(input) || mark === '' || input.selectionStart !== input.selectionEnd)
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
		if (!isHTMLTextAreaElement(input)) return input.value
		const word = this.#word()
		return word && input.value.slice(word.start + this.#mark().length, word.end)
	}

	// Scrolls the field's scroll margin into view. The sheet makes it the room of three rows on a short
	// viewport, so the frame opens under a field that stood at the foot of the view.
	#reveal(): void {
		const { input } = this.#anatomy
		if (input.localName === 'input')
			input.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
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
		const size = `inline-size: min(16rem, ${field.width}px); block-size: ${box.height}px`
		if (!anchor.isConnected || size !== this.#size) {
			anchor.setAttribute('aria-hidden', 'true')
			anchor.style.cssText = `position: absolute; inset: 0 auto auto 0; ${size}; pointer-events: none; anchor-name: --vn-listbox`
			if (!anchor.isConnected) host.append(anchor)
		}
		const origin = anchor.getBoundingClientRect()
		const left = Math.max(field.left, Math.min(box.left, field.right - origin.width))
		anchor.style.left = `${Number.parseFloat(anchor.style.left) + left - origin.left}px`
		anchor.style.top = `${Number.parseFloat(anchor.style.top) + box.top - origin.top}px`
		this.#anchor = anchor
		this.#size = size
	}

	#release(): void {
		this.#anchor?.remove()
		this.#anchor = undefined
		this.#start = undefined
	}

	#collect(): readonly HTMLElement[] {
		return Array.from(this.#anatomy.listbox.querySelectorAll('[role="option"]')).filter(
			isHTMLElement,
		)
	}

	// A pinned option stays a candidate while the host is busy; every other option waits for the answer.
	#candidates(): readonly HTMLElement[] {
		const busy = this.#busy()
		return this.#collect().filter(
			(option) =>
				(!busy || this.#pinned(option)) && !this.#concealed(option) && !this.#barred(option),
		)
	}

	#barred(option: HTMLElement): boolean {
		return option.getAttribute('aria-disabled') === 'true' || option.matches(':disabled')
	}

	#pinned(option: HTMLElement): boolean {
		return option.hasAttribute(ATTRIBUTE_NAMES.veneer.listbox.pinned)
	}

	// Sorts options by how well the query names them, and keeps the order of those it names alike.
	#rank(
		options: readonly HTMLElement[],
		words: ReadonlyMap<HTMLElement, VeneerListboxEntry>,
		query: VeneerListboxFold,
	): readonly HTMLElement[] {
		if (query.text.trim() === '') return options
		return options
			.map((option) => ({
				option,
				rank: computeListboxRank(words.get(option) ?? this.#fold(option), query),
			}))
			.toSorted((left, right) => left.rank - right.rank)
			.map(({ option }) => option)
	}

	// Reports a row for further matches while none stands behind the limit.
	#spare(option: HTMLElement): boolean {
		return (
			this.#options.limit !== undefined &&
			!this.#more &&
			option.hasAttribute(ATTRIBUTE_NAMES.veneer.palette.more)
		)
	}

	// The best match leads, the first of several that rank the same; a pinned candidate leads only
	// after an answer that holds no match.
	#lead(
		candidates: readonly HTMLElement[],
		ranked: readonly HTMLElement[],
	): HTMLElement | undefined {
		return (
			ranked.find((option) => candidates.includes(option)) ??
			(this.#busy() ? undefined : candidates[0])
		)
	}

	// Reads an option's words, and folds them only where they changed after the last reading.
	#fold(option: HTMLElement): VeneerListboxEntry {
		const names = ATTRIBUTE_NAMES.veneer.listbox
		const text = this.#text(option)
		const label = option.getAttribute(names.label) ?? text
		const keywords = option.getAttribute(names.keywords) ?? ''
		const last = this.#words.get(option)
		if (last?.text === text && last.label === label && last.keywords === keywords) return last
		const words = computeListboxEntry(text, label, keywords)
		this.#words.set(option, words)
		return words
	}

	// The candidate that takes over from an active option a mutation removed reads the same value.
	#succeed(active: HTMLElement, candidates: readonly HTMLElement[]): HTMLElement | undefined {
		if (this.#anatomy.listbox.contains(active)) return undefined
		const { value } = readListboxOption(active)
		return candidates.find((option) => readListboxOption(option).value === value)
	}

	#state(): VeneerListboxState {
		return Object.freeze({ shown: this.#expanded, current: this.#active, count: this.count })
	}

	// A timer runs in a later task, so every change of this one joins the same report.
	#report(): void {
		if (this.destroyed || !this.#options.state || this.#notice !== undefined) return
		this.#notice = setTimeout(() => {
			this.#notice = undefined
			const state = this.#state()
			const last = this.#reported
			if (
				last?.shown === state.shown &&
				last.current === state.current &&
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
	#excluded(element: HTMLElement): boolean {
		return collectAncestors(element, this.#anatomy.listbox).some(
			(node) => node.hasAttribute('hidden') && this.#projections.get(node)?.has('hidden') !== true,
		)
	}

	// Hands each element whose `hidden` attribute someone else wrote to that author by dropping the
	// engine's projection of it, so the filter leaves it alone and destroy restores the author's state.
	#reconcile(delivered: readonly MutationRecord[] = []): void {
		for (const { attributeName, target } of [...delivered, ...(this.#authors?.takeRecords() ?? [])])
			if (attributeName === 'hidden' && isHTMLElement(target))
				this.#projections.get(target)?.delete('hidden')
	}

	#review(records: readonly MutationRecord[]): void {
		this.#reconcile(records)
		if (this.destroyed) return
		this.#report()
		if (this.#active && !this.#candidates().includes(this.#active)) this.#activate(undefined)
		if (this.#expanded && !this.#show()) this.#close()
	}

	#set(element: HTMLElement, name: string, value: string | null): void {
		if (this.destroyed || element.getAttribute(name) === value) return
		const states = this.#projections.get(element) ?? new Map<string, VeneerProjectionEntry>()
		const last = states.get(name)
		const [state] = projectVeneerProperty(last ? [last] : [], element, name, value, 'attribute')
		if (state) states.set(name, state)
		this.#projections.set(element, states)
	}

	#row(name: keyof typeof ATTRIBUTE_NAMES.veneer.listbox): HTMLElement | undefined {
		const row = this.#anatomy.frame.querySelector(`[${ATTRIBUTE_NAMES.veneer.listbox[name]}]`)
		return isHTMLElement(row) ? row : undefined
	}

	#short(query: string): boolean {
		return Array.from(query.trim()).length < this.#options.min
	}

	#filter(query: string, automatic = true): number {
		const { listbox, empty } = this.#anatomy
		this.#erase()
		this.#reconcile()
		const realm = listbox.ownerDocument.defaultView ?? window
		const busy = this.#busy()
		const remote = this.#remote()
		const failed = this.#lapsed(query)
		const short = !this.#whole && this.#short(query)
		// Rows on show stay while a later query runs. A query with no answer to show lists no row.
		const kept = busy && this.#expanded && !short
		const unlisted = failed || short || busy
		const typed = computeFold(query)
		// A blank query matches every option, so it reads the words of none.
		const blank = typed.text.trim() === ''
		const words = new Map<HTMLElement, VeneerListboxEntry>()
		const found = this.#collect()
			.filter((option) => !this.#excluded(option))
			.map((option) => {
				const pinned = this.#pinned(option)
				const admitted = this.#options.admit?.(option)
				const read = !pinned && admitted !== false && (!unlisted || kept)
				if (read && !blank) words.set(option, this.#fold(option))
				const entry = words.get(option)
				const matched = entry ? computeListboxMatch(entry, typed) : read ? [] : undefined
				const listed = pinned
					? admitted !== false
					: (admitted ?? (kept ? !option.hidden : !unlisted && (remote || matched !== undefined)))
				return { option, pinned, matched, listed, counted: !pinned && admitted === undefined }
			})
		const rows = found.filter((entry) => entry.listed && !entry.pinned)
		const counted = new Set(rows.filter((entry) => entry.counted).map(({ option }) => option))
		const limit = Math.max(0, this.#options.limit ?? counted.size)
		const leads = automatic && this.#options.automatic
		const ranked =
			leads || counted.size > limit
				? this.#rank(
						rows.map(({ option }) => option),
						words,
						typed,
					)
				: []
		// Names the matches the limit keeps out: the best ones stay, and the rows keep the author's order.
		const dropped = new Set(ranked.filter((option) => counted.has(option)).slice(limit))
		// Rows kept through a later query stand within the limit already, so the last reading stands with them.
		this.#more = dropped.size > 0 || (kept && this.#more)
		const matches = found.map(({ option, pinned, matched, listed }) => {
			const shown = listed && !dropped.has(option) && !(pinned && this.#spare(option))
			this.#set(option, 'hidden', shown ? null : '')
			if (pinned || !shown) return undefined
			return matched === undefined ? [] : this.#paint(option, matched)
		})
		const ranges = matches.flatMap((matched) => matched ?? [])
		for (const group of listbox.querySelectorAll('[role="group"]'))
			if (isHTMLElement(group) && !this.#excluded(group))
				this.#set(
					group,
					'hidden',
					group.querySelector('[role="option"]:not([hidden])') === null ? '' : null,
				)
		if (empty)
			this.#set(
				empty,
				'hidden',
				matches.some((matched) => matched !== undefined) ||
					unlisted ||
					this.#options.admit?.(empty) === false
					? ''
					: null,
			)
		for (const [name, shown] of [
			['slow', busy && !short && (this.#slow || this.#options.delay === undefined)],
			['failed', failed],
			['short', short && !failed],
		] as const) {
			const row = this.#row(name)
			if (row) this.#set(row, 'hidden', shown ? null : '')
		}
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
		this.#held = busy
		if (leads) this.#activate(this.#lead(candidates, ranked))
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
						// Most nodes here are text, for which the brand check throws and catches an error.
						if (node.nodeType === node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT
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
		return node.nodeType === node.TEXT_NODE ? (node.textContent ?? '') : ' '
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
		const { host, input, frame } = this.#anatomy
		if (
			this.#collect().every((option) => this.#concealed(option)) &&
			(['empty', 'slow', 'failed', 'short'] as const).every(
				(name) => this.#row(name)?.hidden !== false,
			) &&
			// A list that waits for a late loading row holds its place without one.
			!(this.#busy() && this.#options.delay !== undefined)
		)
			return false
		this.#locate()
		if (this.#expanded) return true
		if (this.#anatomy.frame.hasAttribute('popover') && !frame.matches(':popover-open')) {
			this.#reveal()
			attempt(() => frame.showPopover())
			// A `beforetoggle` listener can destroy the engine before the browser shows the frame.
			if (this.destroyed) {
				attempt(() => frame.hidePopover())
				return false
			}
			// Such a listener can also prevent the opening, which the browser reports by no error.
			if (!frame.matches(':popover-open')) {
				this.#release()
				return false
			}
		}
		this.#expanded = true
		this.#report()
		this.#expose(true)
		this.#set(host, ATTRIBUTE_NAMES.veneer.listbox.shown, '')
		if (this.#anatomy.frame.hasAttribute('popover')) {
			this.#follow()
			const realm = host.ownerDocument.defaultView ?? window
			this.#observer = new realm.ResizeObserver(() => {
				if (!matchesVisibleElement(input)) this.hide()
				else this.#locate()
			})
			this.#observer.observe(input)
			this.#sight = new realm.IntersectionObserver((entries) => {
				if (entries.at(-1)?.isIntersecting === false) this.hide()
			})
			this.#sight.observe(input)
		}
		return true
	}

	#unwatch(): void {
		this.#observer?.disconnect()
		this.#observer = undefined
		this.#sight?.disconnect()
		this.#sight = undefined
	}

	// Reports whether a filter shows the failure of the query it reads, which a listing of every option does not.
	#lapsed(query: string): boolean {
		return !this.#whole && this.failed && query === this.#failed
	}

	// Reads the sentence of a state row, without the controls the row holds.
	#sentence(name: 'failed' | 'short'): string | undefined {
		const row = this.#row(name)
		if (!row) return undefined
		const { NodeFilter } = row.ownerDocument.defaultView ?? window
		const walker = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT)
		const first = walker.nextNode()
		if (!first) return undefined
		return Array.from(this.#walk(walker, first))
			.filter((node) => node.parentElement?.closest('a, button') === null)
			.map((node) => this.#span(node))
			.join('')
			.replace(/\s+/gu, ' ')
			.trim()
	}

	#announce(count: number, query: string): void {
		this.#silence()
		if (this.#busy()) return
		this.#timer = setTimeout(() => {
			this.#timer = undefined
			if (this.destroyed || !this.#output || this.#busy()) return
			if (this.#lapsed(query))
				this.#output.textContent = this.#sentence('failed') ?? 'The search failed'
			else if (!this.#whole && this.#short(query))
				this.#output.textContent = this.#sentence('short') ?? ''
			else
				this.#output.textContent = (this.#options.describe ?? describeListboxCount)(
					count,
					query,
					this.#collect().filter(
						(option) => !this.#pinned(option) && !this.#concealed(option) && this.#barred(option),
					).length,
					this.#more,
				)
		}, VENEER_LISTBOX_STATUS_DELAY)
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
			this.#set(previous, ATTRIBUTE_NAMES.veneer.listbox.current, null)
		}
		this.#active = option
		this.#report()
		if (option) {
			if (!option.id)
				this.#set(option, 'id', generateId(option.ownerDocument, `${this.#anatomy.listbox.id}-`))
			this.#set(option, 'aria-selected', 'true')
			this.#set(option, ATTRIBUTE_NAMES.veneer.listbox.current, '')
			this.#set(this.#anatomy.input, 'aria-activedescendant', option.id)
			// A closed popup has no rows to scroll, and its opening follows the active option.
			if (this.#expanded || !this.#anatomy.frame.hasAttribute('popover')) this.#follow()
		} else this.#set(this.#anatomy.input, 'aria-activedescendant', null)
		return true
	}

	// Scrolls the active option into view, with the visible label of a group it opens.
	#follow(): void {
		const option = this.#active
		if (!option) return
		this.#title(option)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
		option.scrollIntoView({ block: 'nearest', inline: 'nearest' })
	}

	// Finds the visible label of the group whose first shown option this is.
	#title(option: HTMLElement): Element | undefined {
		const group = option.closest('[role="group"]')
		if (!group || !this.#anatomy.listbox.contains(group)) return undefined
		const first = this.#collect().find((entry) => group.contains(entry) && !this.#concealed(entry))
		if (first !== option) return undefined
		const label = group.ownerDocument.getElementById(group.getAttribute('aria-labelledby') ?? '')
		return label && group.contains(label) ? label : undefined
	}

	// Moves by the whole rows the list shows, and stops at each end.
	#page(step: 1 | -1): void {
		const candidates = this.#candidates()
		const { listbox } = this.#anatomy
		const realm = listbox.ownerDocument.defaultView ?? window
		const box = collectAncestors(listbox)
			.find(
				(node) =>
					node.scrollHeight > node.clientHeight &&
					['auto', 'scroll'].includes(realm.getComputedStyle(node).overflowY),
			)
			?.getBoundingClientRect()
		const top = Math.max(0, box?.top ?? 0)
		const bottom = Math.min(realm.innerHeight, box?.bottom ?? realm.innerHeight)
		const rows = candidates.filter((option) => {
			const row = option.getBoundingClientRect()
			// Half a pixel admits a row whose edge a fractional scroll offset puts on the border.
			return row.top >= top - 0.5 && row.bottom <= bottom + 0.5
		}).length
		const index = this.#active
			? candidates.indexOf(this.#active)
			: step === 1
				? -1
				: candidates.length
		const next = index + step * Math.max(1, rows)
		this.#activate(candidates[Math.max(0, Math.min(candidates.length - 1, next))])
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
		this.#whole = false
		if (this.#remote() && this.#options.query) {
			if (this.#short(query)) this.#abort()
			else this.#schedule(query)
		}
		if (this.destroyed) return
		// The field is read before the filter writes, so the reading forces no layout of the new rows.
		const available = this.#available()
		const open = this.#expanded
		const count = this.#filter(query)
		if (!this.#options.automatic) this.#activate(undefined)
		const shown = this.#options.when ? this.#options.when(count, query) : true
		if (!(shown && available && !this.destroyed && this.#show())) this.#close()
		// Rows that come back before the active one push it out of the frame.
		else if (open) this.#follow()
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

	#press(): void {
		if (this.#expanded || !this.#available()) return
		const query = this.#query()
		if (query !== undefined) this.#ask(query)
		this.show()
	}

	// Rows that answer another text would be a false answer to this one, so a remote host asks first.
	#ask(query: string): void {
		if (!this.#answered(query) && !this.#short(query) && this.#remote() && this.#options.query)
			this.#schedule(query)
		this.#pressed = this.#request
	}

	// Rows that stand before the first query answer a blank text, and the label of the option a
	// Combobox marks as chosen, because its select wrote the label and the rows together.
	#answered(query: string): boolean {
		if (query === this.#asked) return true
		if (this.#sent) return false
		return (
			query.trim() === '' ||
			this.#collect().some(
				(option) =>
					option.hasAttribute(ATTRIBUTE_NAMES.veneer.combobox.chosen) &&
					readListboxOption(option).label === query,
			)
		)
	}

	#dismiss(): void {
		this.#abort()
		if (this.#anatomy.frame.hasAttribute('popover')) this.hide()
	}

	#remote(): boolean {
		return this.#anatomy.host.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.filter) === 'none'
	}

	#busy(): boolean {
		return this.#anatomy.host.getAttribute('aria-busy') === 'true'
	}

	// Starts the wait after which a busy host shows that it works.
	#linger(): void {
		const { delay } = this.#options
		if (delay === undefined || this.#slow || this.#wait !== undefined) return
		this.#wait = setTimeout(
			() => {
				this.#wait = undefined
				if (this.destroyed || !this.#busy()) return
				this.#slow = true
				this.#set(this.#anatomy.host, ATTRIBUTE_NAMES.veneer.listbox.slow, '')
				this.#refresh()
			},
			Math.max(0, Math.min(delay, 2147483647)),
		)
	}

	#hasten(): void {
		if (this.#wait !== undefined) clearTimeout(this.#wait)
		this.#wait = undefined
		if (!this.#slow) return
		this.#slow = false
		this.#set(this.#anatomy.host, ATTRIBUTE_NAMES.veneer.listbox.slow, null)
	}

	#abort(): void {
		if (this.#debounce !== undefined) clearTimeout(this.#debounce)
		this.#debounce = undefined
		const request = this.#request
		this.#request = undefined
		if (request && this.#busy()) {
			this.#asked = undefined
			this.#set(this.#anatomy.host, 'aria-busy', 'false')
			this.#hasten()
		}
		request?.abort()
	}

	// Opens the request that replaces the last one; an abort listener can destroy the engine or type again.
	#begin(query: string): AbortController | undefined {
		if (this.#debounce !== undefined) clearTimeout(this.#debounce)
		this.#debounce = undefined
		const previous = this.#request
		const request = new AbortController()
		this.#request = request
		previous?.abort()
		if (this.destroyed || this.#request !== request) return undefined
		this.#asked = query
		this.#failed = undefined
		this.#set(this.#anatomy.host, 'aria-busy', 'true')
		this.#hasten()
		this.#silence()
		return request
	}

	#send(query: string, request: AbortController): void {
		if (this.destroyed || request.signal.aborted) return
		this.#linger()
		this.#sent = true
		const answer: unknown = this.#options.query?.(Object.freeze({ query, signal: request.signal }))
		if (isPromiseLike(answer))
			void Promise.resolve(answer).then(
				() => {
					void Promise.resolve().then(() => {
						if (
							!this.destroyed &&
							this.#request === request &&
							!request.signal.aborted &&
							this.#debounce === undefined &&
							this.#busy()
						) {
							this.#set(this.#anatomy.host, 'aria-busy', 'false')
							this.#refresh()
						}
					})
				},
				() => {
					if (this.#request === request) this.fail()
				},
			)
	}

	#schedule(query: string): void {
		const request = this.#begin(query)
		if (!request) return
		const delay =
			parseMarkupNumber(this.#anatomy.host.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.debounce)) ??
			0
		this.#debounce = setTimeout(
			() => {
				this.#debounce = undefined
				this.#send(query, request)
			},
			Math.max(0, Math.min(delay, 2147483647)),
		)
	}

	#refresh(): void {
		if (this.destroyed) return
		this.#report()
		// An answer to an earlier text can clear the busy state the waiting query set.
		if (this.#debounce !== undefined) this.#set(this.#anatomy.host, 'aria-busy', 'true')
		else if (this.#busy()) this.#linger()
		else this.#hasten()
		if (!this.#expanded && !this.#request && !this.#active) return
		const query = this.#whole ? '' : (this.#query() ?? '')
		// The answer a busy host held back leads as typed text does, unless a person chose a row meanwhile.
		const count = this.#filter(query, this.#held && !this.#busy() && !this.#active)
		if (
			this.#expanded ||
			(this.#request &&
				!this.#request.signal.aborted &&
				this.input.ownerDocument.activeElement === this.input &&
				this.#available() &&
				(this.#request === this.#pressed || (this.#options.when?.(count, query) ?? true)))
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
			// Safari sends the Enter that ends a composition after it, with this code alone.
			event.keyCode === 229 ||
			event.ctrlKey ||
			event.metaKey
		)
			return
		const popup = this.#anatomy.frame.hasAttribute('popover')
		const area = isHTMLTextAreaElement(this.input)
		const active = this.#active
		// Rows that wait for the field's text commit nothing.
		const settled = this.#busy() || this.#debounce !== undefined ? undefined : active
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			if (event.shiftKey) return
			const down = event.key === 'ArrowDown'
			if (!this.#expanded) {
				// An arrow alone moves the caret of a text area between its lines.
				if (event.altKey ? !down : area) return
				const shown = this.show()
				// An opening that waits for its answer keeps the caret, though no row shows yet.
				if (shown || (this.#request && this.#request === this.#pressed)) event.preventDefault()
				if (!shown) return
				const candidates = this.#candidates()
				// Under automatic activation the opening made the best match active.
				const first = this.#options.automatic ? this.#active : candidates[0]
				this.#activate(event.altKey ? undefined : down ? first : candidates.at(-1))
				return
			}
			event.preventDefault()
			if (event.altKey) {
				if (!down) this.hide()
			} else this.#move(down ? 1 : -1)
		} else if (event.key === 'Home' || event.key === 'End') {
			if (active && !this.#options.automatic) this.#activate(undefined)
		} else if (event.key === 'PageDown' || event.key === 'PageUp') {
			if (event.altKey || event.shiftKey || !this.#expanded) return
			event.preventDefault()
			this.#page(event.key === 'PageDown' ? 1 : -1)
		} else if (event.key === 'Enter') {
			if (event.altKey || (area && !this.#expanded)) return
			if (event.repeat) {
				// A held Enter answers one press: it commits nothing further and submits no form.
				event.preventDefault()
				return
			}
			if (!this.#expanded) return
			if (settled) {
				event.preventDefault()
				this.#options.select(settled, 'keyboard')
			} else if (popup) this.hide()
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
			!isHTMLElement(option) ||
			!this.#anatomy.listbox.contains(option) ||
			this.#concealed(option) ||
			this.#barred(option)
		)
			return
		// A row kept through a later query takes a press, because the person presses the words it shows.
		this.#options.select(option, 'pointer')
	}
}
