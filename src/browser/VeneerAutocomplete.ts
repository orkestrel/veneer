import type {
	EngineProjection,
	VeneerAutocompleteEventMap,
	VeneerListboxInterface,
	VeneerAutocompleteInterface,
	VeneerAutocompleteOptions,
	ComponentContext,
	VeneerListboxAnatomy,
	VeneerListboxSelection,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { VENEER_AUTOCOMPLETE_DEFAULTS, VENEER_AUTOCOMPLETE_EVENTS } from './constants.js'
import {
	bindEventMap,
	emitVeneerEvent,
	executeCleanup,
	projectEngineProperty,
	readAutocompleteMarkup,
	readListboxAnatomy,
	readListboxOption,
	restoreEngineProperties,
	hasListboxPopover,
} from './helpers.js'
import { isHTMLElement, isHTMLTextAreaElement } from './validators.js'
import { VeneerListbox } from './VeneerListbox.js'

/** Owns a free-text field's suggestion popup, its cancelable commit, and the value write a form binding reads. */
export class VeneerAutocomplete implements VeneerAutocompleteInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerAutocompleteInterface>
	#anatomy: VeneerListboxAnatomy<HTMLInputElement | HTMLTextAreaElement>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#listbox: VeneerListboxInterface | undefined
	#busy = false
	// Holds what the query hook returned for the event in dispatch.
	#answer: unknown
	#projections: readonly EngineProjection[] = []
	#nodes: readonly HTMLElement[] = []
	#observer: MutationObserver | undefined

	/**
	 * Validates the field's anatomy, borrows the `datalist` its input names, and composes its listbox.
	 * @param element - Marked `data-vn-autocomplete` host that wraps the field and a `popover="manual"` frame. A host that carries `data-vn-caret` wraps a text area, and the attribute's value is the mark that opens the list.
	 * @param context - Component registry ownership.
	 * @param options - Press, least text, status wording, and hooks.
	 * @throws Thrown for an unmarked host with code AUTOCOMPLETE_MARKER, a frame that is not a manual popover or authored options beside a borrowed `datalist` with code AUTOCOMPLETE_PRESENTATION, or invalid shared anatomy with code LISTBOX_ANATOMY; partial work is rolled back.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerAutocompleteInterface>,
		options: VeneerAutocompleteOptions = {},
	) {
		if (!element.hasAttribute(ATTRIBUTE_NAMES.veneer.autocomplete.host))
			throw new VeneerError(
				`The autocomplete host requires ${ATTRIBUTE_NAMES.veneer.autocomplete.host}`,
				{ code: 'AUTOCOMPLETE_MARKER' },
			)
		const anatomy = element.hasAttribute(ATTRIBUTE_NAMES.veneer.listbox.caret)
			? this.#read(element)
			: this.#present(readListboxAnatomy(element))
		const source = isHTMLTextAreaElement(anatomy.input) ? null : anatomy.input.list
		if (source !== null && anatomy.listbox.querySelector('[role="option"]') !== null)
			throw new VeneerError(
				'The autocomplete listbox must hold no options beside a datalist; the engine renders the datalist options',
				{ code: 'AUTOCOMPLETE_PRESENTATION' },
			)
		const resolved = Object.freeze({
			...VENEER_AUTOCOMPLETE_DEFAULTS,
			...readAutocompleteMarkup(element),
			...options,
		})
		this.#element = element
		this.#context = context
		this.#anatomy = anatomy
		try {
			context.own(this)
			const ask = resolved.on?.query
			this.#unbind = bindEventMap<VeneerAutocompleteEventMap>(element, VENEER_AUTOCOMPLETE_EVENTS, {
				...resolved.on,
				query: (event) => {
					this.#answer = ask?.(event)
				},
			})
			if (source !== null) this.#borrow(source)
			this.#listbox = new VeneerListbox(anatomy, {
				query: async (query) => {
					this.#answer = undefined
					emitVeneerEvent(element, VENEER_AUTOCOMPLETE_EVENTS.query, query, false)
					await this.#answer
				},
				...(resolved.pressable === undefined ? {} : { pressable: resolved.pressable }),
				...(resolved.min === undefined ? {} : { min: resolved.min }),
				...(resolved.describe ? { describe: resolved.describe } : {}),
				// Free text needs no empty popup, and the listbox already refuses to show no option.
				when: (_count, query) => query.trim() !== '' || isHTMLTextAreaElement(anatomy.input),
				state: (state) => {
					emitVeneerEvent(element, VENEER_AUTOCOMPLETE_EVENTS.state, state, false)
				},
				select: (option, by) => {
					this.#commit(option, by)
				},
			})
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the composed listbox controller, absent during initialization and after cleanup. The parent owns its lifetime and destroys it during teardown; the DOM listbox remains a separate value. */
	get choices(): VeneerListboxInterface | undefined {
		return this.#listbox
	}

	/** Returns the autocomplete host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the borrowed text-like input, or the text area of a host that carries `data-vn-caret`. */
	get input(): HTMLInputElement | HTMLTextAreaElement {
		return this.#anatomy.input
	}
	/** Returns the `[role="listbox"]` element. */
	get listbox(): HTMLElement {
		return this.#anatomy.listbox
	}
	/** Reports whether the popup shows. */
	get shown(): boolean {
		return this.#listbox?.shown ?? false
	}
	/** Returns the active option, absent when none is active. */
	get current(): HTMLElement | undefined {
		return this.#listbox?.current
	}

	/**
	 * Opens the popup over the matches of the input's text.
	 * @returns True if the popup opened; false when it already shows or nothing would show.
	 * @remarks
	 * Opens on request, including blank text; the nonblank show gate applies to typing and its remote response.
	 */
	show(): boolean {
		if (this.destroyed || this.#busy || !this.#listbox) return false
		return this.#listbox.show()
	}

	/**
	 * Closes the popup and keeps the text.
	 * @returns True if the popup closed; false when it was closed.
	 */
	hide(): boolean {
		if (this.destroyed || this.#busy || !this.#listbox) return false
		return this.#listbox.hide()
	}

	/**
	 * Commits an option through the cancelable select event.
	 * @param option - Enabled option of this field's listbox.
	 * @returns True if the value was written; false when the field is disabled or read-only, the option is refused, or the select event is prevented.
	 */
	select(option: HTMLElement): boolean {
		return this.#commit(option, 'api')
	}

	/**
	 * Reports that the running query failed: shows the `data-vn-failed` row in place of the options and announces it.
	 * @returns True if the last sent query failed; false when none stands, the query waits for its debounce, or it failed before.
	 */
	fail(): boolean {
		return this.#listbox?.fail() ?? false
	}

	/**
	 * Sends the last query text again, with no debounce.
	 * @returns True if the query was sent; false after destruction, before a first query, after a canceled one, and on a host that sends none.
	 */
	retry(): boolean {
		return this.#listbox?.retry() ?? false
	}

	/** Closes the popup without events, gives a borrowed `datalist` back to its input, and releases the listbox, hooks, and registry entry. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => {
				this.#observer = undefined
			},
			() => this.#listbox?.destroy(),
			() => {
				this.#listbox = undefined
			},
			...this.#nodes.map((node) => () => node.remove()),
			() => {
				this.#nodes = []
			},
			() => restoreEngineProperties(this.#projections),
			() => {
				this.#projections = []
			},
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#present(anatomy: VeneerListboxAnatomy): VeneerListboxAnatomy {
		if (!hasListboxPopover(anatomy))
			throw new VeneerError('The autocomplete listbox requires a popover="manual" frame', {
				code: 'AUTOCOMPLETE_PRESENTATION',
			})
		return anatomy
	}

	// Takes the browser's own list off the input while the engine lives, so two lists never open.
	#borrow(source: HTMLDataListElement): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		this.#projections = projectEngineProperty([], this.#anatomy.input, 'list', null, 'attribute')
		this.#render(source)
		this.#observer = new realm.MutationObserver(() => this.#render(source))
		this.#observer.observe(source, {
			childList: true,
			subtree: true,
			characterData: true,
			attributes: true,
		})
	}

	// Renders each suggestion a browser would read: an option with a value. A label other than the
	// value stands under it and matches too.
	#render(source: HTMLDataListElement): void {
		const { listbox } = this.#anatomy
		const { value, label, pinned, keywords } = ATTRIBUTE_NAMES.veneer.listbox
		const { components, utilities } = CLASS_NAMES.bootstrap
		const document = this.#element.ownerDocument
		const nodes = Array.from(source.options)
			.filter((entry) => entry.value !== '')
			.map((entry) => {
				const option = document.createElement('div')
				option.setAttribute('role', 'option')
				option.className = components.dropdown.item.base
				option.setAttribute(value, entry.value)
				option.setAttribute(label, entry.value)
				option.textContent = entry.value
				if (entry.label !== '' && entry.label !== entry.value) {
					const line = document.createElement('span')
					line.className = `${components.small} ${utilities.d.block}`
					line.textContent = entry.label
					option.append(' ', line)
				}
				if (entry.disabled) option.setAttribute('aria-disabled', 'true')
				for (const name of [pinned, keywords]) {
					const text = entry.getAttribute(name)
					if (text !== null) option.setAttribute(name, text)
				}
				return option
			})
		for (const node of this.#nodes) node.remove()
		listbox.append(...nodes)
		this.#nodes = Object.freeze(nodes)
	}

	// Reads the anatomy of a text area, which `readListboxAnatomy` refuses as a field.
	#read(host: HTMLElement): VeneerListboxAnatomy<HTMLTextAreaElement> {
		const { caret, empty } = ATTRIBUTE_NAMES.veneer.listbox
		const fields = host.querySelectorAll('textarea')
		const lists = host.querySelectorAll('[role="listbox"]')
		const input = fields[0]
		const listbox = lists[0]
		const frame = listbox?.closest('[popover="manual" i]')
		const row = frame?.querySelector(`[${empty}]`)
		if (
			host.getAttribute(caret)?.trim() === '' ||
			fields.length !== 1 ||
			!isHTMLTextAreaElement(input) ||
			input.getAttribute('autocomplete')?.trim().toLowerCase() !== 'off' ||
			lists.length !== 1 ||
			!isHTMLElement(listbox) ||
			listbox.closest(`.${CLASS_NAMES.bootstrap.components.input.group.base}`) !== null ||
			!isHTMLElement(frame) ||
			frame === host ||
			!host.contains(frame) ||
			frame.contains(input)
		)
			throw new VeneerError(
				`A host that carries ${caret} requires a mark in it, one textarea with autocomplete="off", and one [role="listbox"] in a popover="manual" frame outside any input group`,
				{ code: 'LISTBOX_ANATOMY' },
			)
		return Object.freeze({
			host,
			input,
			frame,
			listbox,
			empty: isHTMLElement(row) ? row : undefined,
		})
	}

	#commit(option: HTMLElement, by: VeneerListboxSelection['by']): boolean {
		const listbox = this.#listbox
		const { input } = this.#anatomy
		if (
			this.#busy ||
			this.destroyed ||
			!listbox ||
			input.matches(':disabled') ||
			input.readOnly ||
			option.getAttribute('role') !== 'option' ||
			!this.#anatomy.listbox.contains(option) ||
			option.getAttribute('aria-disabled') === 'true' ||
			option.matches(':disabled')
		)
			return false
		this.#busy = true
		try {
			const { value, label } = readListboxOption(option)
			const selection: VeneerListboxSelection = Object.freeze({ option, value, label, by })
			if (
				emitVeneerEvent(this.#element, VENEER_AUTOCOMPLETE_EVENTS.select, selection, true)
					.defaultPrevented ||
				this.destroyed
			)
				return false
			listbox.write(value)
			if (this.destroyed) return false
			listbox.hide()
			this.#busy = false
			emitVeneerEvent(this.#element, VENEER_AUTOCOMPLETE_EVENTS.change, selection, false)
			return !this.destroyed
		} finally {
			this.#busy = false
		}
	}
}
