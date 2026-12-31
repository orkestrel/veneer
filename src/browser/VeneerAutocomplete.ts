import type {
	VeneerProjectionEntry,
	VeneerAutocompleteEventMap,
	VeneerListboxInterface,
	VeneerAutocompleteInterface,
	VeneerAutocompleteOptions,
	ComponentContext,
	VeneerListboxAnatomy,
	VeneerListboxSelection,
	VeneerListboxDescribeHandler,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	andOf,
	attempt,
	boundsOf,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isBoolean,
	isSafeInteger,
} from '@orkestrel/contract'
import { VENEER_AUTOCOMPLETE_DEFAULTS, VENEER_AUTOCOMPLETE_EVENTS } from './constants.js'
import {
	bindListboxQuery,
	emitVeneerEvent,
	executeCleanup,
	projectVeneerProperty,
	readAutocompleteAnatomy,
	readAutocompleteMarkup,
	readListboxOption,
	restoreVeneerProperties,
	buildVeneerError,
	describeListboxCount,
} from './helpers.js'
import { isHTMLTextAreaElement, isComponentHooks, isComponentHandler } from './validators.js'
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
	#projections: readonly VeneerProjectionEntry[] = []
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
		const anatomy = readAutocompleteAnatomy(element)
		const source = isHTMLTextAreaElement(anatomy.input) ? null : anatomy.input.list
		if (source !== null && anatomy.listbox.querySelector('[role="option"]') !== null)
			throw new VeneerError(
				'The autocomplete listbox must hold no options beside a datalist; the engine renders the datalist options',
				{ code: 'AUTOCOMPLETE_PRESENTATION' },
			)
		const resolved = resolveOptions(
			{ ...readAutocompleteMarkup(element), ...pickDefined(options) },
			{
				pressable: defaultOption(isBoolean, VENEER_AUTOCOMPLETE_DEFAULTS.pressable),
				min: defaultOption(andOf(isSafeInteger, boundsOf(0)), VENEER_AUTOCOMPLETE_DEFAULTS.min, {
					limit: 'a nonnegative safe integer',
				}),
				describe: defaultOption(
					isComponentHandler<VeneerListboxDescribeHandler>,
					describeListboxCount,
				),
				on: optionalOption(isComponentHooks<VeneerAutocompleteEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerAutocomplete', 'AUTOCOMPLETE_OPTIONS') },
		)
		this.#element = element
		this.#context = context
		this.#anatomy = anatomy
		try {
			context.own(this)
			const remote = bindListboxQuery(element, VENEER_AUTOCOMPLETE_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerAutocomplete', 'AUTOCOMPLETE_OPTIONS'),
			)
			this.#unbind = remote.unbind
			if (source !== null) this.#borrow(source)
			this.#listbox = new VeneerListbox(anatomy, {
				query: remote.query,
				pressable: resolved.pressable,
				min: resolved.min,
				describe: resolved.describe,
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
	 * Opens on request, including blank text; the nonblank gate applies to typing and its remote response.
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
	 * Empties the field and dispatches the input and change events a person's edit does.
	 * @remarks
	 * Does nothing after destruction or while a commit runs, and closes an open list alone while the field is disabled or read-only.
	 */
	clear(): void {
		if (this.destroyed || this.#busy) return
		const { input } = this.#anatomy
		if (this.#locked()) {
			this.hide()
			return
		}
		const realm = input.ownerDocument.defaultView ?? window
		input.value = ''
		input.dispatchEvent(
			new realm.InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }),
		)
		if (!this.destroyed) input.dispatchEvent(new realm.Event('change', { bubbles: true }))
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
			() => restoreVeneerProperties(this.#projections),
			() => {
				this.#projections = []
			},
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	// Takes the browser's own list off the input while the engine lives, so two lists never open.
	#borrow(source: HTMLDataListElement): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		this.#projections = projectVeneerProperty([], this.#anatomy.input, 'list', null, 'attribute')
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

	#locked(): boolean {
		const { input } = this.#anatomy
		return input.matches(':disabled') || input.readOnly
	}

	#commit(option: HTMLElement, by: VeneerListboxSelection['by']): boolean {
		const listbox = this.#listbox
		if (
			this.#busy ||
			this.destroyed ||
			!listbox ||
			this.#locked() ||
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
