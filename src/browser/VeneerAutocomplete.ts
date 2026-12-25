import type {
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
	emitEngineEvent,
	executeCleanup,
	readListboxAnatomy,
	readListboxOption,
	hasListboxPopover,
} from './helpers.js'
import { isBrowserElement, isBrowserTextArea } from './validators.js'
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

	/**
	 * Validates the field's anatomy and composes its listbox.
	 * @param element - Marked `data-vn-autocomplete` host that wraps the field and a `popover="manual"` frame. A host that carries `data-vn-caret` wraps a text area, and the attribute's value is the mark that opens the list.
	 * @param context - Component registry ownership.
	 * @param options - Status wording and hooks.
	 * @throws Thrown for an unmarked host with code AUTOCOMPLETE_MARKER, a frame that is not a manual popover with code AUTOCOMPLETE_PRESENTATION, or invalid shared anatomy with code LISTBOX_ANATOMY; partial work is rolled back.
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
		const resolved = Object.freeze({ ...VENEER_AUTOCOMPLETE_DEFAULTS, ...options })
		this.#element = element
		this.#context = context
		this.#anatomy = anatomy
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_AUTOCOMPLETE_EVENTS, resolved.on)
			this.#listbox = new VeneerListbox(anatomy, {
				query: (query) => {
					emitEngineEvent(element, VENEER_AUTOCOMPLETE_EVENTS.query, query, false)
				},
				...(resolved.describe ? { describe: resolved.describe } : {}),
				// Free text needs no empty popup, and the listbox already refuses to show no option.
				show: (_count, query) => query.trim() !== '' || isBrowserTextArea(anatomy.input),
				state: (state) => {
					emitEngineEvent(element, VENEER_AUTOCOMPLETE_EVENTS.state, state, false)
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
	get visible(): boolean {
		return this.#listbox?.expanded ?? false
	}
	/** Returns the active option, absent when none is active. */
	get active(): HTMLElement | undefined {
		return this.#listbox?.active
	}

	/**
	 * Opens the popup over the matches of the input's text.
	 * @returns True if the popup opened; false when it already shows or nothing would show.
	 * @remarks
	 * Opens on request, including blank text; the nonblank show gate applies to typing and its remote response.
	 */
	show(): boolean {
		if (this.destroyed || this.#busy || !this.#listbox) return false
		return this.#listbox.expand()
	}

	/**
	 * Closes the popup and keeps the text.
	 * @returns True if the popup closed; false when it was closed.
	 */
	hide(): boolean {
		if (this.destroyed || this.#busy || !this.#listbox) return false
		return this.#listbox.collapse()
	}

	/**
	 * Commits an option through the cancelable select event.
	 * @param option - Enabled option of this field's listbox.
	 * @returns True if the value was written; false when the option is refused or the select event is prevented.
	 */
	select(option: HTMLElement): boolean {
		return this.#commit(option, 'api')
	}

	/** Closes the popup without events and releases the listbox, hooks, and registry entry. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#listbox?.destroy(),
			() => {
				this.#listbox = undefined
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
			!isBrowserTextArea(input) ||
			input.getAttribute('autocomplete')?.trim().toLowerCase() !== 'off' ||
			lists.length !== 1 ||
			!isBrowserElement(listbox) ||
			listbox.closest(`.${CLASS_NAMES.bootstrap.components.input.group.base}`) !== null ||
			!isBrowserElement(frame) ||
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
			empty: isBrowserElement(row) ? row : undefined,
		})
	}

	#commit(option: HTMLElement, by: VeneerListboxSelection['by']): boolean {
		const listbox = this.#listbox
		if (
			this.#busy ||
			this.destroyed ||
			!listbox ||
			option.getAttribute('role') !== 'option' ||
			!this.#anatomy.listbox.contains(option) ||
			option.getAttribute('aria-disabled') === 'true'
		)
			return false
		this.#busy = true
		try {
			const { value, label } = readListboxOption(option)
			const selection: VeneerListboxSelection = Object.freeze({ option, value, label, by })
			if (
				emitEngineEvent(this.#element, VENEER_AUTOCOMPLETE_EVENTS.select, selection, true)
					.defaultPrevented ||
				this.destroyed
			)
				return false
			listbox.write(value)
			if (this.destroyed) return false
			listbox.collapse()
			this.#busy = false
			emitEngineEvent(this.#element, VENEER_AUTOCOMPLETE_EVENTS.change, selection, false)
			return !this.destroyed
		} finally {
			this.#busy = false
		}
	}
}
