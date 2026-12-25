import type {
	VeneerListboxInterface,
	ComponentContext,
	EngineProjection,
	VeneerListboxAnatomy,
	VeneerListboxSelection,
	BootstrapModalInterface,
	VeneerPaletteInterface,
	VeneerPaletteOptions,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import {
	BOOTSTRAP_MODAL_EVENTS,
	VENEER_PALETTE_DEFAULTS,
	VENEER_PALETTE_EVENTS,
	VENEER_PALETTE_RECENT,
} from './constants.js'
import {
	bindEventMap,
	executeCleanup,
	emitEngineEvent,
	findOpener,
	hasHiddenAncestor,
	returnFocus,
	projectEngineProperty,
	readListboxAnatomy,
	readListboxOption,
	resolveCollaborator,
	restoreEngineProperties,
	hasListboxPopover,
} from './helpers.js'
import { isBrowserElement, isRealmElement, isRealmMouseEvent } from './validators.js'
import { BootstrapModal } from './bootstrap/BootstrapModal.js'
import { VeneerListbox } from './VeneerListbox.js'

/**
 * Owns a command palette: a filtered list of actions in a Bootstrap modal, its shortcut, its recent group, and activation after the modal hides.
 * @example
 * const palette = createVeneerPalette(host, { key: 'k' })
 * palette.modal.show()
 * palette.destroy()
 */
export class VeneerPalette implements VeneerPaletteInterface {
	static #claims = new WeakMap<Document, Map<string, VeneerPalette>>()
	#element: HTMLElement
	#context: ComponentContext<VeneerPaletteInterface>
	#anatomy: VeneerListboxAnatomy
	#modal: BootstrapModalInterface
	#owned: boolean
	#key: string | undefined
	#group: HTMLElement | undefined
	// The Recent group's authored `hidden` attribute, absent as null, which destroy restores.
	#hidden: string | null = null
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#listbox: VeneerListboxInterface | undefined
	#projections: readonly EngineProjection[] = []
	#recent: ReadonlyArray<readonly [HTMLElement, HTMLElement]> = []
	#opener: HTMLElement | undefined
	#pending: HTMLElement | undefined
	// Holds the modal's show event until the list fills for it.
	#opening: Event | undefined
	#observer: MutationObserver | undefined
	#blank = true
	#busy = false
	#dispatching = false

	/**
	 * Validates the palette's anatomy, borrows or constructs its modal, and composes its listbox.
	 * @param element - Marked `data-vn-palette` modal host that holds the input and an in-flow list.
	 * @param context - Component registry ownership.
	 * @param modals - Modal registry ownership, which supplies the host's live modal or registers the one the palette constructs.
	 * @param options - Shortcut key, status wording, and hooks.
	 * @throws Thrown for a host that is not a `.modal`: VeneerError with code PALETTE_MODAL.
	 * @throws Thrown for an unmarked host with code PALETTE_MARKER, a popover frame with code PALETTE_PRESENTATION, or invalid shared anatomy with code LISTBOX_ANATOMY.
	 * @throws Thrown for a key that is not one letter or digit, or a key another live palette of the document claims: VeneerError with code PALETTE_KEY; partial work is rolled back.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerPaletteInterface>,
		modals: ComponentContext<BootstrapModalInterface>,
		options: VeneerPaletteOptions = {},
	) {
		if (!element.classList.contains(CLASS_NAMES.bootstrap.components.modal.base))
			throw new VeneerError('The palette host must be a .modal element', { code: 'PALETTE_MODAL' })
		if (!element.hasAttribute(ATTRIBUTE_NAMES.veneer.palette.host))
			throw new VeneerError(`The palette host requires ${ATTRIBUTE_NAMES.veneer.palette.host}`, {
				code: 'PALETTE_MARKER',
			})
		const anatomy = readListboxAnatomy(element)
		if (hasListboxPopover(anatomy))
			throw new VeneerError('The palette list stays in flow without a popover', {
				code: 'PALETTE_PRESENTATION',
			})
		const resolved = Object.freeze({ ...VENEER_PALETTE_DEFAULTS, ...options })
		const key = resolved.key?.toLowerCase()
		if (key !== undefined && !/^[\p{L}\p{N}]$/u.test(key))
			throw new VeneerError('The palette key must be one letter or digit', {
				code: 'PALETTE_KEY',
				context: { key },
			})
		const document = element.ownerDocument
		const claims = VeneerPalette.#claims.get(document) ?? new Map<string, VeneerPalette>()
		if (key !== undefined && claims.has(key))
			throw new VeneerError('A live palette in this document claims the key', {
				code: 'PALETTE_KEY',
				context: { key },
			})
		this.#element = element
		this.#context = context
		this.#anatomy = anatomy
		this.#key = key
		const group = anatomy.listbox.querySelector(
			`[role="group"][${ATTRIBUTE_NAMES.veneer.palette.recent}]`,
		)
		this.#group = isBrowserElement(group) ? group : undefined
		this.#hidden = this.#group?.getAttribute('hidden') ?? null
		const modal = resolveCollaborator(
			element,
			modals,
			(supplied) => new BootstrapModal(element, supplied),
		)
		this.#modal = modal.component
		this.#owned = modal.owned
		try {
			context.own(this)
			if (key !== undefined) {
				claims.set(key, this)
				VeneerPalette.#claims.set(document, claims)
			}
			const { input } = anatomy
			const realm = document.defaultView ?? window
			const settings = { signal: this.#lifetime.signal }
			this.#unbind = bindEventMap(element, VENEER_PALETTE_EVENTS, resolved.on)
			element.addEventListener(
				BOOTSTRAP_MODAL_EVENTS.show,
				(event) => this.#prepare(event),
				settings,
			)
			element.addEventListener(
				BOOTSTRAP_MODAL_EVENTS.open,
				(event) => {
					if (event.target === element) this.#reveal()
				},
				settings,
			)
			// The data API returns focus to its trigger from a host listener, so the activation waits
			// for the document and clicks the option after every host listener has run.
			document.addEventListener(
				BOOTSTRAP_MODAL_EVENTS.close,
				(event) => {
					if (event.target === element) this.#finish()
				},
				settings,
			)
			// The Recent group hides before the listbox's own window listener filters typed text.
			realm.addEventListener(
				'input',
				(event) => {
					if (event.target === input) this.#arrange(input.value)
				},
				settings,
			)
			// A press on an option stops before the scope's capture routes, so the option's click runs
			// once, after the modal hides.
			realm.addEventListener('click', (event) => this.#intercept(event), {
				capture: true,
				signal: this.#lifetime.signal,
			})
			if (key !== undefined)
				document.addEventListener('keydown', (event) => this.#shortcut(event), settings)
			this.#listbox = new VeneerListbox(anatomy, {
				automatic: true,
				...(resolved.describe ? { describe: resolved.describe } : {}),
				state: (state) => {
					emitEngineEvent(element, VENEER_PALETTE_EVENTS.state, state, false)
				},
				select: (option, by) => {
					this.#commit(option, by)
				},
			})
			if (this.#group) {
				this.#observer = new realm.MutationObserver(() => this.#follow())
				this.#observer.observe(anatomy.listbox, {
					childList: true,
					attributes: true,
					attributeFilter: ['hidden', 'aria-disabled'],
					subtree: true,
				})
			}
			if (key !== undefined) {
				const letter = key.toUpperCase()
				this.#projections = projectEngineProperty(
					this.#projections,
					input,
					'aria-keyshortcuts',
					`Control+${letter} Meta+${letter}`,
					'attribute',
				)
			}
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the composed listbox controller, absent during initialization and after cleanup. The parent owns its lifetime and destroys it during teardown; the DOM listbox remains a separate value. */
	get choices(): VeneerListboxInterface | undefined {
		return this.#listbox
	}

	/** Returns the palette's modal host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the borrowed or owned modal that shows the palette. */
	get modal(): BootstrapModalInterface {
		return this.#modal
	}
	/** Returns the borrowed text-like input. */
	get input(): HTMLInputElement {
		return this.#anatomy.input
	}
	/** Returns the `[role="listbox"]` element. */
	get listbox(): HTMLElement {
		return this.#anatomy.listbox
	}
	/** Returns the active option, absent when none is active. */
	get active(): HTMLElement | undefined {
		return this.#listbox?.active
	}

	/**
	 * Activates an option through the cancelable select event, after the modal hides.
	 * @param option - Enabled option of this palette's listbox, or a recent copy of one.
	 * @returns True if the modal began hiding toward the activation; false when the palette is not shown, the option is refused, or the select event or the modal's hide is prevented.
	 */
	select(option: HTMLElement): boolean {
		return this.#commit(option, 'api')
	}

	/** Removes the recent copies and restores the Recent group's authored `hidden` state, releases the shortcut and its claim, destroys a modal the palette constructed, and releases the listbox, hooks, and registry entry. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => {
				this.#pending = undefined
				this.#opener = undefined
				this.#opening = undefined
			},
			...this.#recent.map(
				([, copy]) =>
					() =>
						copy.remove(),
			),
			() => {
				this.#recent = []
			},
			// The listbox reads this write as the author's before it restores its own projections.
			() => {
				if (this.#hidden === null) this.#group?.removeAttribute('hidden')
				else this.#group?.setAttribute('hidden', this.#hidden)
			},
			() => this.#listbox?.destroy(),
			() => {
				this.#listbox = undefined
			},
			() => restoreEngineProperties(this.#projections),
			() => {
				this.#projections = []
			},
			() => {
				const claims = VeneerPalette.#claims.get(this.#element.ownerDocument)
				if (this.#key !== undefined && claims?.get(this.#key) === this) claims.delete(this.#key)
			},
			() => {
				if (this.#owned && !this.#modal.destroyed) this.#modal.destroy()
			},
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#prepare(event: Event): void {
		const element = this.#element
		if (this.destroyed || this.#modal.destroyed || event.target !== element) return
		const related: unknown = Reflect.get(event, 'relatedTarget')
		this.#opener = findOpener(element, isBrowserElement(related) ? related : undefined)
		this.#pending = undefined
		this.#anatomy.input.value = ''
		this.#opening = event
		// A later listener can still prevent the show. This microtask runs after every listener and
		// before the browser paints the modal; a modal without a fade opens earlier and fills in `#reveal`.
		queueMicrotask(() => this.#fill())
	}

	#fill(): void {
		const opening = this.#opening
		this.#opening = undefined
		if (!opening || opening.defaultPrevented || this.destroyed || this.#modal.destroyed) return
		this.#arrange('')
		this.#listbox?.filter('')
	}

	#reveal(): void {
		if (this.destroyed || this.#modal.destroyed || this.#modal.phase !== 'shown') return
		this.#fill()
		this.#anatomy.input.focus()
		this.#listbox?.expand()
	}

	#finish(): void {
		if (this.destroyed || this.#modal.destroyed) return
		this.#listbox?.collapse()
		const pending = this.#pending
		const opener = this.#opener
		this.#pending = undefined
		this.#opener = undefined
		returnFocus(this.#element, opener)
		if (!pending?.isConnected || !this.#anatomy.listbox.contains(pending)) return
		this.#record(pending)
		if (pending.matches(':disabled')) return
		this.#dispatching = true
		try {
			const realm = this.#element.ownerDocument.defaultView ?? window
			pending.dispatchEvent(
				new realm.PointerEvent('click', { bubbles: true, cancelable: true, composed: true }),
			)
		} finally {
			this.#dispatching = false
		}
	}

	#arrange(query: string): void {
		const group = this.#group
		if (!group) return
		const blank = query.trim() === ''
		// The copies stay while the query is nonblank; the group's own `hidden` state keeps them out of
		// the listbox's candidates.
		this.#blank = blank
		if (blank) {
			if (this.#recent.some(([source]) => this.#concealed(source))) this.#listbox?.filter('')
			for (const [source, copy] of this.#recent) {
				if (source.isConnected && this.#anatomy.listbox.contains(source)) group.append(copy)
				else copy.remove()
			}
			this.#mirror()
		}
		group.hidden = !blank
	}

	#concealed(option: HTMLElement): boolean {
		return option.hasAttribute('hidden') || hasHiddenAncestor(option, this.#anatomy.listbox)
	}

	#mirror(): void {
		for (const [source, copy] of this.#recent) {
			const hidden = this.#concealed(source)
			if (copy.hidden !== hidden) copy.hidden = hidden
			const disabled = source.getAttribute('aria-disabled')
			if (copy.getAttribute('aria-disabled') === disabled) continue
			if (disabled === null) copy.removeAttribute('aria-disabled')
			else copy.setAttribute('aria-disabled', disabled)
		}
	}

	#follow(): void {
		const group = this.#group
		if (this.destroyed || !group || !this.#blank || this.#recent.length === 0) return
		// A copy whose source left the list activates nothing, so it leaves with the source.
		for (const [source, copy] of this.#recent)
			if (!this.#anatomy.listbox.contains(source)) copy.remove()
		this.#mirror()
		const hidden = group.querySelector('[role="option"]:not([hidden])') === null
		if (group.hidden !== hidden) group.hidden = hidden
	}

	#record(source: HTMLElement): void {
		if (!this.#group) return
		const previous = this.#recent.find(([entry]) => entry === source)
		const copy = previous?.[1] ?? this.#copy(source)
		if (!copy) return
		const recent: ReadonlyArray<readonly [HTMLElement, HTMLElement]> = [
			[source, copy],
			...this.#recent.filter(([entry]) => entry !== source),
		]
		for (const [, dropped] of recent.slice(VENEER_PALETTE_RECENT)) dropped.remove()
		this.#recent = Object.freeze(recent.slice(0, VENEER_PALETTE_RECENT))
	}

	#copy(source: HTMLElement): HTMLElement | undefined {
		const copy = source.cloneNode(true)
		if (!isBrowserElement(copy)) return undefined
		for (const node of copy.querySelectorAll('[id]')) node.removeAttribute('id')
		for (const name of ['id', 'aria-selected', ATTRIBUTE_NAMES.veneer.listbox.active, 'hidden'])
			copy.removeAttribute(name)
		if (source.id) copy.id = `${source.id}-recent`
		return copy
	}

	#commit(option: HTMLElement, by: VeneerListboxSelection['by']): boolean {
		const listbox = this.#listbox
		if (
			this.#busy ||
			this.destroyed ||
			!listbox ||
			this.#modal.destroyed ||
			this.#modal.phase !== 'shown' ||
			option.getAttribute('role') !== 'option'
		)
			return false
		const source = this.#recent.find(([, copy]) => copy === option)?.[0] ?? option
		if (
			[option, source].some(
				(element) =>
					!this.#anatomy.listbox.contains(element) ||
					element.hidden ||
					hasHiddenAncestor(element, this.#anatomy.listbox) ||
					element.getAttribute('aria-disabled') === 'true',
			)
		)
			return false
		this.#busy = true
		try {
			const { value, label } = readListboxOption(source)
			const selection: VeneerListboxSelection = Object.freeze({ option: source, value, label, by })
			if (
				emitEngineEvent(this.#element, VENEER_PALETTE_EVENTS.select, selection, true)
					.defaultPrevented ||
				this.destroyed ||
				this.#modal.destroyed
			)
				return false
			this.#pending = source
			this.#modal.hide()
			if (this.destroyed || this.#modal.destroyed || this.#modal.phase === 'shown') {
				this.#pending = undefined
				return false
			}
			return true
		} finally {
			this.#busy = false
		}
	}

	#shortcut(event: KeyboardEvent): void {
		if (
			this.destroyed ||
			event.defaultPrevented ||
			event.repeat ||
			event.isComposing ||
			event.altKey ||
			event.shiftKey ||
			!(event.ctrlKey || event.metaKey) ||
			(event.key.toLowerCase() !== this.#key &&
				!(/^[a-z]$/u.test(this.#key ?? '') && event.code.toLowerCase() === `key${this.#key}`))
		)
			return
		const modal = this.#modal
		if (modal.destroyed) return
		// The Modal and Offcanvas engines write aria-modal only while they hold the page, so the
		// attribute names an open dialog or drawer of any class; frozen markup never carries it.
		const open = this.#element.ownerDocument.querySelectorAll('[aria-modal="true"]')
		if (Array.from(open).some((element) => element !== this.#element)) return
		event.preventDefault()
		if (modal.visible) modal.hide()
		else modal.show()
	}

	#intercept(event: Event): void {
		if (
			this.destroyed ||
			this.#dispatching ||
			this.#modal.destroyed ||
			this.#modal.phase === 'hidden'
		)
			return
		const target = event.target
		if (!isRealmElement(target)) return
		const option = target.closest('[role="option"]')
		if (!isBrowserElement(option) || !this.#anatomy.listbox.contains(option)) return
		event.preventDefault()
		event.stopPropagation()
		this.#commit(option, isRealmMouseEvent(event) && event.detail === 0 ? 'keyboard' : 'pointer')
	}
}
