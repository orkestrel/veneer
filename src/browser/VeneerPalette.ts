import type {
	BootstrapDropdownInterface,
	BootstrapModalInterface,
	ComponentContext,
	EngineProjection,
	VeneerListboxAnatomy,
	VeneerListboxInterface,
	VeneerListboxSelection,
	VeneerPaletteEventMap,
	VeneerPaletteInterface,
	VeneerPaletteOptions,
	VeneerPaletteSelection,
	VeneerPaletteTarget,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES, VeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import {
	BOOTSTRAP_MODAL_EVENTS,
	VENEER_CONFIRM_DURATION,
	VENEER_PALETTE_DEFAULTS,
	VENEER_PALETTE_EVENTS,
} from './constants.js'
import {
	bindEventMap,
	collectAncestors,
	describeListboxCount,
	executeCleanup,
	emitEngineEvent,
	findOpener,
	hasHiddenAncestor,
	returnFocus,
	projectEngineProperty,
	readListboxAnatomy,
	readListboxOption,
	readPaletteMarkup,
	resolveCollaborator,
	resolveDropdownToggle,
	restoreEngineProperties,
	hasListboxPopover,
} from './helpers.js'
import { isBrowserElement, isRealmElement, isRealmMouseEvent, isRealmNode } from './validators.js'
import { BootstrapModal } from './bootstrap/BootstrapModal.js'
import { VeneerListbox } from './VeneerListbox.js'

/**
 * Owns a command palette: a filtered list of actions in a Bootstrap modal, its pages, its shortcut, its recent group, and activation after the modal hides.
 * @example
 * const palette = createVeneerPalette(host, { key: 'k' })
 * palette.modal.show()
 * palette.destroy()
 */
export class VeneerPalette implements VeneerPaletteInterface {
	static #claims = new WeakMap<Document, Map<string, VeneerPalette>>()
	static #hint = 'Press again to run'
	#element: HTMLElement
	#context: ComponentContext<VeneerPaletteInterface>
	#dropdowns: ComponentContext<BootstrapDropdownInterface>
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
	// Holds each option's projected `tabindex`, one record for each element.
	#stops = new Map<HTMLElement, readonly EngineProjection[]>()
	// Holds the height projected on the host while the palette shows.
	#room: readonly EngineProjection[] = []
	#recent: ReadonlyArray<readonly [HTMLElement, HTMLElement]> = []
	#capacity: number
	// Holds the starting values no option carried so far; a later opening tries them again.
	#seeds: readonly string[]
	#opener: HTMLElement | undefined
	#pending: HTMLElement | undefined
	// Holds the modal's show event until the list fills for it, and the page a script asked it to open on.
	#opening: Event | undefined
	#target: VeneerPaletteTarget | undefined
	// Names the open page, absent on the first one, with the pages and texts to go back to.
	#page: string | undefined
	#label = ''
	// Holds the placeholder a script gave the open page, absent for the container's own.
	#placeholder: string | undefined
	#trail: ReadonlyArray<{
		readonly page: string | undefined
		readonly label: string
		readonly text: string
		readonly placeholder?: string | undefined
	}> = []
	// Holds the placeholder projected on the field while a page is open.
	#prompt: readonly EngineProjection[] = []
	// Holds each page container's authored `hidden` attribute, absent as null, which destroy restores.
	#covers = new Map<HTMLElement, string | null>()
	#chip: HTMLElement | undefined
	// Holds the option that waits for its second press, the words the engine shows in it, and its timer.
	#armed: HTMLElement | undefined
	#note: HTMLElement | undefined
	#timer: ReturnType<typeof setTimeout> | undefined
	// Holds the text each page's rows answer, absent as undefined for a text whose answer never came.
	#asked = new Map<string | undefined, string | undefined>()
	// Holds what the query hook returned for the event in dispatch.
	#answer: Promise<void> | void = undefined
	#observer: MutationObserver | undefined
	#blank = true
	#busy = false
	#dispatching = false

	/**
	 * Validates the palette's anatomy, borrows or constructs its modal, and composes its listbox.
	 * @param element - Marked `data-vn-palette` modal host that holds the input and an in-flow list.
	 * @param context - Component registry ownership.
	 * @param modals - Modal registry ownership, which supplies the host's live modal or registers the one the palette constructs.
	 * @param dropdowns - Dropdown registry ownership, which supplies the live menu the shortcut hides.
	 * @param options - Shortcut key, list length, source, recent rows, status wording, and hooks.
	 * @throws Thrown for a host that is not a `.modal`: VeneerError with code PALETTE_MODAL.
	 * @throws Thrown for an unmarked host with code PALETTE_MARKER, a popover frame with code PALETTE_PRESENTATION, or invalid shared anatomy with code LISTBOX_ANATOMY.
	 * @throws Thrown for a key that is not one letter or digit, or a key another live palette of the document claims: VeneerError with code PALETTE_KEY; partial work is rolled back.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerPaletteInterface>,
		modals: ComponentContext<BootstrapModalInterface>,
		dropdowns: ComponentContext<BootstrapDropdownInterface>,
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
		const resolved = Object.freeze({
			...VENEER_PALETTE_DEFAULTS,
			...readPaletteMarkup(element),
			...options,
			recent: Object.freeze({ ...VENEER_PALETTE_DEFAULTS.recent, ...options.recent }),
		})
		const key = resolved.key?.toLowerCase()
		if (key !== undefined && !/^[\p{L}\p{N}]$/u.test(key))
			throw new VeneerError('The palette key must be one letter or digit', {
				code: 'PALETTE_KEY',
				context: { key },
			})
		const document = element.ownerDocument
		const claims = VeneerPalette.#claims.get(document) ?? new Map<string, VeneerPalette>()
		// A palette outside the document answers no key, so it holds no claim against one inside.
		if (key !== undefined && claims.get(key)?.element.isConnected === true)
			throw new VeneerError('A live palette in this document claims the key', {
				code: 'PALETTE_KEY',
				context: { key },
			})
		this.#element = element
		this.#context = context
		this.#dropdowns = dropdowns
		this.#anatomy = anatomy
		this.#key = key
		this.#capacity = Math.max(0, Math.floor(resolved.recent.limit))
		this.#seeds = resolved.recent.values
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
			const capture = { capture: true, signal: this.#lifetime.signal }
			const ask = resolved.on?.query
			this.#unbind = bindEventMap<VeneerPaletteEventMap>(element, VENEER_PALETTE_EVENTS, {
				...resolved.on,
				query: (event) => {
					this.#answer = ask?.(event)
				},
			})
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
					if (event.target === input) this.#type()
				},
				settings,
			)
			// The listbox drops a running query as focus leaves, so the palette notes it first and asks
			// again as focus comes back.
			element.addEventListener(
				'focusout',
				(event) => {
					const next = event.relatedTarget
					if (!(isRealmNode(next) && element.contains(next))) this.#interrupt()
				},
				capture,
			)
			realm.addEventListener('blur', () => this.#interrupt(), settings)
			input.addEventListener('focus', () => this.#resume(), settings)
			// A press on an option stops before the scope's capture routes, so the option's click runs
			// once, after the modal hides.
			realm.addEventListener('click', (event) => this.#intercept(event), capture)
			// The modal hides on every Escape that reaches its host, so a step back stops the key first.
			element.addEventListener('keydown', (event) => this.#retreat(event), capture)
			input.addEventListener('keydown', (event) => this.#keyboard(event), settings)
			anatomy.listbox.addEventListener('pointermove', (event) => this.#point(event), settings)
			for (const name of ['resize', 'scroll'])
				realm.visualViewport?.addEventListener(name, () => this.#measure(), settings)
			if (key !== undefined)
				document.addEventListener('keydown', (event) => this.#shortcut(event), settings)
			this.#cover(true)
			this.#listbox = new VeneerListbox(anatomy, {
				automatic: true,
				admit: (option) => this.#admit(option),
				limit: resolved.limit ?? Number.POSITIVE_INFINITY,
				delay: resolved.delay,
				describe: (count, query, disabled, more) => {
					if (this.#armed) return VeneerPalette.#hint
					const sentence = this.#bare()
						? ''
						: (resolved.describe ?? describeListboxCount)(count, query, disabled, more)
					return this.#page === undefined || query.trim() !== ''
						? sentence
						: [this.#label, sentence].filter((part) => part !== '').join('. ')
				},
				query: async (query) => {
					this.#answer = undefined
					emitEngineEvent(element, VENEER_PALETTE_EVENTS.query, query, false)
					await this.#answer
				},
				state: (state) => {
					if (this.#armed && state.active !== this.#armed) this.#disarm()
					emitEngineEvent(element, VENEER_PALETTE_EVENTS.state, state, false)
				},
				// Every press reaches the palette's own window listener first, so the listbox commits keys alone.
				select: (option, by) => {
					if (by === 'keyboard') this.#commit(option, by)
				},
			})
			this.#release()
			this.#observer = new realm.MutationObserver((records) => this.#follow(records))
			this.#observer.observe(anatomy.listbox, {
				childList: true,
				characterData: true,
				attributes: true,
				attributeFilter: ['hidden', 'aria-checked', 'aria-disabled', 'disabled'],
				subtree: true,
			})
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
	 * Activates an option through the cancelable select event: after the modal hides, in place for an option that carries `data-vn-stay`, or by opening the page `data-vn-opens` names.
	 * @param option - Enabled option of this palette's open page, or a recent copy of one.
	 * @returns True if the modal began hiding toward the activation, the option ran in place, or its page opened; false when the palette is not shown, the option is refused or took the first of its two presses, or the select event or the modal's hide is prevented.
	 */
	select(option: HTMLElement): boolean {
		return this.#commit(option, 'api')
	}

	/**
	 * Opens a named page, and shows the palette on it when the palette is hidden.
	 * @param target - Page to open and the words its label and its field show.
	 * @returns True if the page opened or the modal began showing toward it; false for a name no container declares, during a transition of the modal, or when the show is prevented.
	 */
	open(target: VeneerPaletteTarget): boolean {
		const modal = this.#modal
		if (this.destroyed || modal.destroyed || this.#containers(target.page).length === 0)
			return false
		if (modal.phase === 'shown')
			return this.#enter(target.page, target.label ?? this.#name(target.page), target.placeholder)
		if (modal.phase !== 'hidden') return false
		this.#target = target
		modal.show()
		if (modal.visible) return true
		this.#target = undefined
		return false
	}

	/** Removes the recent copies and the page's label, restores the authored `hidden` state of the Recent group and of every page, the options' `tabindex`, and the field's `placeholder`, releases the shortcut and its claim, destroys a modal the palette constructed, and releases the listbox, hooks, and registry entry. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => this.#disarm(),
			() => {
				this.#pending = undefined
				this.#opener = undefined
				this.#opening = undefined
				this.#target = undefined
				this.#chip?.remove()
				this.#chip = undefined
			},
			...this.#recent.map(
				([, copy]) =>
					() =>
						copy.remove(),
			),
			() => {
				this.#recent = []
			},
			// The listbox reads these writes as the author's before it restores its own projections.
			() => {
				const covers = new Map(this.#covers)
				if (this.#group) covers.set(this.#group, this.#hidden)
				for (const [cover, hidden] of covers) {
					if (hidden === null) cover.removeAttribute('hidden')
					else cover.setAttribute('hidden', hidden)
				}
				this.#covers.clear()
			},
			() => this.#listbox?.destroy(),
			() => {
				this.#listbox = undefined
			},
			() =>
				restoreEngineProperties([
					...this.#projections,
					...this.#room,
					...this.#prompt,
					...Array.from(this.#stops.values()).flat(),
				]),
			() => {
				this.#projections = []
				this.#room = []
				this.#prompt = []
				this.#stops.clear()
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
		const target = this.#target
		this.#opening = undefined
		if (!opening || opening.defaultPrevented || this.destroyed || this.#modal.destroyed) return
		this.#target = undefined
		this.#measure()
		this.#trail = []
		if (target) {
			this.#trail = [{ page: undefined, label: '', text: '' }]
			this.#turn(target.page, target.label ?? this.#name(target.page), '', target.placeholder)
		} else this.#turn(undefined, '', '')
	}

	#reveal(): void {
		if (this.destroyed || this.#modal.destroyed || this.#modal.phase !== 'shown') return
		this.#fill()
		this.#anatomy.input.focus()
		this.#listbox?.expand()
	}

	#finish(): void {
		if (this.destroyed || this.#modal.destroyed) return
		this.#disarm()
		this.#interrupt()
		this.#listbox?.collapse()
		restoreEngineProperties([...this.#room, ...this.#prompt])
		this.#room = []
		this.#prompt = []
		const pending = this.#pending
		const opener = this.#opener
		this.#pending = undefined
		this.#opener = undefined
		returnFocus(this.#element, opener)
		if (!pending?.isConnected || !this.#anatomy.listbox.contains(pending)) return
		this.#record(pending)
		if (!pending.matches(':disabled')) this.#run(pending)
	}

	#run(option: HTMLElement): void {
		this.#dispatching = true
		try {
			const realm = this.#element.ownerDocument.defaultView ?? window
			option.dispatchEvent(
				new realm.PointerEvent('click', { bubbles: true, cancelable: true, composed: true }),
			)
		} finally {
			this.#dispatching = false
		}
	}

	// Writes the height a virtual keyboard leaves. A pinch zoom shrinks the visual viewport too, so its
	// scale is taken out.
	#measure(): void {
		const viewport = (this.#element.ownerDocument.defaultView ?? window).visualViewport
		if (this.destroyed || this.#modal.destroyed || !this.#modal.visible || !viewport) return
		this.#room = projectEngineProperty(
			this.#room,
			this.#element,
			TOKEN_NAMES.veneer.palette.height,
			`${Math.round(viewport.height * viewport.scale)}px`,
			'style',
		)
	}

	#containers(page?: string): readonly HTMLElement[] {
		const name = ATTRIBUTE_NAMES.veneer.palette.page
		return Array.from(this.#anatomy.listbox.querySelectorAll(`[${name}]`))
			.filter(isBrowserElement)
			.filter((element) => page === undefined || element.getAttribute(name) === page)
	}

	#name(page: string): string {
		const [container] = this.#containers(page)
		const ids = container?.getAttribute('aria-labelledby')?.trim().split(/\s+/u) ?? []
		const text = ids
			.map((id) => this.#element.ownerDocument.getElementById(id)?.textContent ?? '')
			.join(' ')
		return (
			[text, container?.getAttribute('aria-label') ?? '']
				.map((words) => words.replace(/\s+/gu, ' ').trim())
				.find((words) => words !== '') ?? page
		)
	}

	#home(option: HTMLElement): string | undefined {
		const container = option.closest(`[${ATTRIBUTE_NAMES.veneer.palette.page}]`)
		return container && this.#anatomy.listbox.contains(container)
			? (container.getAttribute(ATTRIBUTE_NAMES.veneer.palette.page) ?? undefined)
			: undefined
	}

	#admit(option: HTMLElement): boolean | undefined {
		if (option === this.#anatomy.empty) return this.#bare() ? false : undefined
		if (option === this.#armed || this.#recent.some(([, copy]) => copy === option)) return true
		return this.#home(option) === this.#page ? undefined : false
	}

	// Reports a page that holds no option to search, so its pinned row is the whole answer.
	#bare(): boolean {
		if (this.#page === undefined || this.#remote()) return false
		return this.#containers(this.#page).every(
			(container) =>
				container.querySelector(
					`[role="option"]:not([${ATTRIBUTE_NAMES.veneer.listbox.pinned}])`,
				) === null,
		)
	}

	#remote(): boolean {
		return this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.filter) === 'none'
	}

	#cover(late = false): void {
		for (const container of this.#containers()) {
			if (late && this.#covers.has(container)) continue
			if (!this.#covers.has(container))
				this.#covers.set(container, container.getAttribute('hidden'))
			container.hidden = container.getAttribute(ATTRIBUTE_NAMES.veneer.palette.page) !== this.#page
		}
	}

	#enter(page: string, label: string, placeholder?: string): boolean {
		const text = this.#anatomy.input.value
		if (page !== this.#page)
			this.#trail = [
				...this.#trail,
				{ page: this.#page, label: this.#label, text, placeholder: this.#placeholder },
			]
		this.#turn(page, label, page === this.#page ? text : '', placeholder)
		return true
	}

	#back(): boolean {
		const last = this.#trail.at(-1)
		if (!last) return false
		this.#trail = this.#trail.slice(0, -1)
		this.#turn(last.page, last.label, last.text, last.placeholder)
		return true
	}

	// Shows one page over one text: the running query ends, and a source is asked for a text its rows
	// do not answer.
	#turn(page: string | undefined, label: string, text: string, placeholder?: string): void {
		const listbox = this.#listbox
		const { input } = this.#anatomy
		// A failure stands on the page it met: its text asks again there, and no other page shows it.
		const failed = listbox?.failed === true
		this.#disarm()
		this.#interrupt()
		if (failed) this.#asked.set(this.#page, undefined)
		listbox?.collapse()
		this.#page = page
		this.#label = label
		this.#placeholder = placeholder
		this.#cover()
		this.#tag()
		this.#suggest()
		input.value = text
		this.#spell()
		this.#arrange()
		// Nobody is typing, so the source is asked with no debounce and can answer before the next frame.
		if (this.#resume(failed)) listbox?.retry()
		else listbox?.filter(text)
		if (this.destroyed || this.#modal.phase !== 'shown') return
		listbox?.expand()
		input.focus()
		attempt(() => input.setSelectionRange(text.length, text.length))
	}

	// Draws the label of the open page before the field, with the button that goes back.
	#tag(): void {
		this.#chip?.remove()
		this.#chip = undefined
		if (this.#page === undefined) return
		const document = this.#element.ownerDocument
		const chip = document.createElement('span')
		const label = document.createElement('span')
		const button = document.createElement('button')
		chip.className = CLASS_NAMES.veneer.components.chip.base
		label.textContent = this.#label
		button.type = 'button'
		button.className = `btn-close ${CLASS_NAMES.veneer.components.chip.remove}`
		button.tabIndex = -1
		button.setAttribute('aria-label', 'Go back')
		// The field keeps focus, so a virtual keyboard stays up.
		for (const name of ['pointerdown', 'mousedown'])
			button.addEventListener(name, (event) => event.preventDefault())
		button.addEventListener('click', () => this.#back())
		chip.append(label, button)
		this.#anatomy.input.before(chip)
		this.#chip = chip
	}

	// Writes the open page's placeholder into the field, or gives the field its own back.
	#suggest(): void {
		const [container] = this.#page === undefined ? [] : this.#containers(this.#page)
		const words =
			this.#placeholder ?? container?.getAttribute(ATTRIBUTE_NAMES.veneer.palette.placeholder)
		restoreEngineProperties(this.#prompt)
		this.#prompt =
			words === undefined || words === null
				? []
				: projectEngineProperty([], this.#anatomy.input, 'placeholder', words, 'attribute')
	}

	#interrupt(): void {
		if (this.#remote() && this.#element.getAttribute('aria-busy') === 'true')
			this.#asked.set(this.#page, undefined)
	}

	// Asks a source for the field's text while its rows answer another one, as the typed text itself does.
	#resume(failed = false): boolean {
		const { input } = this.#anatomy
		if (this.destroyed || !this.#remote() || !this.#modal.visible) return false
		const last = this.#asked.has(this.#page) ? this.#asked.get(this.#page) : ''
		if (last === input.value && !failed) return false
		this.#send('insertReplacementText')
		return true
	}

	#send(type: string): void {
		const { input } = this.#anatomy
		const realm = input.ownerDocument.defaultView ?? window
		input.dispatchEvent(new realm.InputEvent('input', { bubbles: true, inputType: type }))
	}

	#type(): void {
		this.#disarm()
		if (this.#remote()) this.#asked.set(this.#page, this.#anatomy.input.value)
		this.#spell()
		this.#arrange()
	}

	#spell(): void {
		const text = this.#anatomy.input.value.trim()
		for (const element of this.#anatomy.listbox.querySelectorAll(
			`[${ATTRIBUTE_NAMES.veneer.palette.query}]`,
		))
			if (element.textContent !== text) element.textContent = text
	}

	#arm(option: HTMLElement): void {
		this.#disarm()
		this.#listbox?.activate(option)
		const note = this.#element.ownerDocument.createElement('small')
		note.className = 'd-block'
		note.setAttribute(ATTRIBUTE_NAMES.veneer.listbox.aside, '')
		note.textContent = VeneerPalette.#hint
		this.#armed = option
		this.#note = note
		option.setAttribute(ATTRIBUTE_NAMES.veneer.confirm.armed, '')
		option.append(note)
		this.#timer = setTimeout(() => this.#disarm(), VENEER_CONFIRM_DURATION)
	}

	#disarm(): void {
		if (this.#timer !== undefined) clearTimeout(this.#timer)
		this.#timer = undefined
		this.#note?.remove()
		this.#note = undefined
		const option = this.#armed
		this.#armed = undefined
		option?.removeAttribute(ATTRIBUTE_NAMES.veneer.confirm.armed)
	}

	#arrange(): void {
		const group = this.#group
		// The copies stay while the query is nonblank or a page is open; the group's own `hidden` state
		// keeps them out of the listbox's candidates.
		this.#blank = this.#page === undefined && this.#anatomy.input.value.trim() === ''
		if (!group) return
		if (this.#blank) {
			this.#seed()
			for (const [source, copy] of this.#recent) {
				if (source.isConnected && this.#anatomy.listbox.contains(source)) group.append(copy)
				else copy.remove()
			}
			this.#mirror()
		}
		group.hidden = !this.#blank
	}

	#seed(): void {
		if (this.#seeds.length === 0) return
		const options = Array.from(this.#anatomy.listbox.querySelectorAll('[role="option"]')).filter(
			isBrowserElement,
		)
		const found = this.#seeds.map((value) => ({
			value,
			source: options.find(
				(option) => this.#recurs(option) && readListboxOption(option).value === value,
			),
		}))
		this.#seeds = found.filter(({ source }) => !source).map(({ value }) => value)
		const pairs = found.flatMap(({ source }) => {
			const copy =
				source && !this.#recent.some(([entry]) => entry === source) ? this.#copy(source) : undefined
			return source && copy ? [[source, copy] as const] : []
		})
		this.#recent = Object.freeze([...this.#recent, ...pairs].slice(0, this.#capacity))
	}

	// A page's option reads by its page, and one that repeats typed text or opens more results is no
	// choice to repeat.
	#recurs(option: HTMLElement): boolean {
		const { query, more } = ATTRIBUTE_NAMES.veneer.palette
		return (
			this.#home(option) === undefined &&
			!option.hasAttribute(more) &&
			option.querySelector(`[${query}]`) === null &&
			!this.#recent.some(([, copy]) => copy === option)
		)
	}

	#mirror(): void {
		for (const [source, copy] of this.#recent) {
			const hidden = this.#listbox?.excluded(source) === true
			if (copy.hidden !== hidden) copy.hidden = hidden
			if (this.#armed !== source && this.#armed !== copy) this.#renew(source, copy)
		}
	}

	// Writes the differences alone, so the copy keeps its place as the active option.
	#renew(source: HTMLElement, copy: HTMLElement): void {
		const next = this.#copy(source)
		if (!next) return
		const own = ['id', 'aria-selected', ATTRIBUTE_NAMES.veneer.listbox.active, 'hidden']
		for (const name of new Set([...next.getAttributeNames(), ...copy.getAttributeNames()])) {
			const value = next.getAttribute(name)
			if (own.includes(name) || copy.getAttribute(name) === value) continue
			if (value === null) copy.removeAttribute(name)
			else copy.setAttribute(name, value)
		}
		if (copy.innerHTML !== next.innerHTML) copy.replaceChildren(...next.childNodes)
	}

	// Projects one `tabindex` for each option, so the Tab key passes the list the arrows move through.
	#release(): void {
		for (const [option, states] of this.#stops) {
			if (this.#anatomy.listbox.contains(option)) continue
			restoreEngineProperties(states)
			this.#stops.delete(option)
		}
		for (const option of this.#anatomy.listbox.querySelectorAll('[role="option"]'))
			if (isBrowserElement(option) && option.getAttribute('tabindex') !== '-1')
				this.#stops.set(option, projectEngineProperty([], option, 'tabindex', '-1', 'attribute'))
	}

	#follow(records: readonly MutationRecord[]): void {
		if (this.destroyed) return
		if (records.some(({ type }) => type === 'childList')) {
			this.#cover(true)
			this.#release()
			this.#spell()
		}
		const group = this.#group
		if (!group || !this.#blank || this.#recent.length === 0) return
		// A copy whose source left the list activates nothing, so it leaves with the source.
		for (const [source, copy] of this.#recent)
			if (!this.#anatomy.listbox.contains(source)) copy.remove()
		this.#mirror()
		const hidden = group.querySelector('[role="option"]:not([hidden])') === null
		if (group.hidden !== hidden) group.hidden = hidden
	}

	#record(source: HTMLElement): void {
		if (!this.#group || !this.#recurs(source)) return
		const previous = this.#recent.find(([entry]) => entry === source)
		const copy = previous?.[1] ?? this.#copy(source)
		if (!copy) return
		const recent: ReadonlyArray<readonly [HTMLElement, HTMLElement]> = [
			[source, copy],
			...this.#recent.filter(([entry]) => entry !== source),
		]
		for (const [, dropped] of recent.slice(this.#capacity)) dropped.remove()
		this.#recent = Object.freeze(recent.slice(0, this.#capacity))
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

	#commit(option: HTMLElement, by: VeneerListboxSelection['by'], secondary = false): boolean {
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
		// The limit can hide the source of a copy that shows, so the author's own `hidden` decides for it.
		if (
			[option, source].some(
				(element) =>
					!this.#anatomy.listbox.contains(element) ||
					element.getAttribute('aria-disabled') === 'true' ||
					element.matches(':disabled') ||
					listbox.excluded(element),
			) ||
			option.hidden ||
			hasHiddenAncestor(option, this.#anatomy.listbox)
		)
			return false
		if (source.hasAttribute(ATTRIBUTE_NAMES.veneer.confirm.host) && this.#armed !== option) {
			this.#arm(option)
			return false
		}
		this.#disarm()
		this.#busy = true
		try {
			const names = ATTRIBUTE_NAMES.veneer.palette
			const { value, label } = readListboxOption(source)
			const selection: VeneerPaletteSelection = Object.freeze({
				option: source,
				value,
				label,
				by,
				secondary,
				query:
					source.querySelector(`[${names.query}]`) === null
						? undefined
						: this.#anatomy.input.value.trim(),
			})
			if (
				emitEngineEvent(this.#element, VENEER_PALETTE_EVENTS.select, selection, true)
					.defaultPrevented ||
				this.destroyed ||
				this.#modal.destroyed
			)
				return false
			const page = source.getAttribute(names.opens)
			if (page !== null) {
				const [container] = this.#containers(page)
				if (!container) return false
				const name = this.#name(page)
				return this.#enter(page, name === page ? label : name)
			}
			if (source.hasAttribute(names.stay)) return this.#stay(option, source)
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

	// A tap marks no row on its way, so the row that runs takes the mark here.
	#stay(option: HTMLElement, source: HTMLElement): boolean {
		const { input } = this.#anatomy
		this.#listbox?.activate(option)
		this.#record(source)
		this.#run(source)
		if (this.destroyed || this.#modal.destroyed || this.#modal.phase !== 'shown') return true
		input.focus()
		input.select()
		return true
	}

	#shortcut(event: KeyboardEvent): void {
		if (
			this.destroyed ||
			!this.#element.isConnected ||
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
		const document = this.#element.ownerDocument
		// Nothing outside the full-screen element paints, so an opening there would take the page's
		// focus out of sight.
		const screen = document.fullscreenElement
		if (screen && !screen.contains(this.#element)) return
		// The Modal and Offcanvas engines write aria-modal only while they hold the page, so the
		// attribute names an open dialog or drawer of any class; frozen markup never carries it.
		const open = document.querySelectorAll('[aria-modal="true"]')
		if (Array.from(open).some((element) => element !== this.#element)) return
		event.preventDefault()
		if (modal.visible) {
			modal.hide()
			return
		}
		this.#dismiss()
		if (!this.destroyed && !modal.destroyed) modal.show()
	}

	// Hides every open Dropdown, and stands focus on the toggle of a menu that held it.
	#dismiss(): void {
		const document = this.#element.ownerDocument
		const { menu } = CLASS_NAMES.bootstrap.components.dropdown
		for (const element of document.querySelectorAll(
			`.${menu.base}.${CLASS_NAMES.bootstrap.composables.show}`,
		)) {
			const [toggle] = resolveDropdownToggle(element)
			const dropdown = toggle && this.#dropdowns.component(toggle)
			if (!toggle || !dropdown?.visible) continue
			const inside = element.contains(document.activeElement)
			dropdown.hide()
			if (inside && !dropdown.visible) toggle.focus()
		}
	}

	#retreat(event: KeyboardEvent): void {
		if (
			this.destroyed ||
			event.key !== 'Escape' ||
			event.defaultPrevented ||
			this.#modal.destroyed ||
			this.#modal.phase !== 'shown'
		)
			return
		// The input method takes an Escape of its own, and Safari sends one after a composition with this
		// code alone.
		if (event.isComposing || event.keyCode === 229) {
			event.stopPropagation()
			return
		}
		if (!event.repeat && !this.#armed && this.#anatomy.input.value === '' && !this.#trail.length)
			return
		event.preventDefault()
		event.stopPropagation()
		// One press takes one step.
		if (event.repeat) return
		if (this.#armed) this.#disarm()
		else if (this.#anatomy.input.value !== '') {
			this.#anatomy.input.value = ''
			this.#send('deleteContentBackward')
			if (!this.destroyed) this.#anatomy.input.focus()
		} else this.#back()
	}

	#keyboard(event: KeyboardEvent): void {
		if (
			this.destroyed ||
			event.defaultPrevented ||
			event.isComposing ||
			event.keyCode === 229 ||
			event.altKey ||
			event.shiftKey
		)
			return
		if (event.key === 'Backspace') {
			if (event.repeat || this.#anatomy.input.value !== '' || !this.#back()) return
			event.preventDefault()
		} else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
			event.preventDefault()
			const active = this.active
			// Rows that wait for the field's text commit nothing.
			if (event.repeat || !active || this.#element.getAttribute('aria-busy') === 'true') return
			this.#commit(active, 'keyboard', true)
		}
	}

	// A mouse that moves marks the row under it. The browser also reports a move of zero while rows
	// scroll under a mouse at rest, which marks none.
	#point(event: PointerEvent): void {
		if (
			this.destroyed ||
			event.pointerType !== 'mouse' ||
			(event.movementX === 0 && event.movementY === 0) ||
			!isRealmElement(event.target)
		)
			return
		const option = event.target.closest('[role="option"]')
		if (!isBrowserElement(option) || option === this.active) return
		// Activation scrolls a row into view, which would move the rows away from under the mouse.
		const places = collectAncestors(option).map((node) => [node, node.scrollTop] as const)
		this.#listbox?.activate(option)
		for (const [node, top] of places) if (node.scrollTop !== top) node.scrollTop = top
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
		const pressed = isRealmMouseEvent(event) ? event : undefined
		const secondary = pressed?.ctrlKey === true || pressed?.metaKey === true
		// The browser opens a link of its own for a held modifier, in a tab or a window. A link that asks
		// for two presses stays with the gate.
		if (
			(secondary || pressed?.shiftKey === true) &&
			option.matches(
				`a[href]:not([aria-disabled="true"], [${ATTRIBUTE_NAMES.veneer.confirm.host}])`,
			)
		)
			return
		event.preventDefault()
		event.stopPropagation()
		this.#commit(option, pressed?.detail === 0 ? 'keyboard' : 'pointer', secondary)
	}
}
