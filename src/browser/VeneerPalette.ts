import type {
	BootstrapDropdownInterface,
	BootstrapModalInterface,
	ComponentContext,
	VeneerProjectionEntry,
	VeneerListboxAnatomy,
	VeneerListboxInterface,
	VeneerListboxSelection,
	VeneerPaletteEventMap,
	VeneerPaletteGate,
	VeneerPaletteInterface,
	VeneerPaletteOptions,
	VeneerPaletteSelection,
	VeneerPaletteStep,
	VeneerPaletteTarget,
	VeneerPaletteView,
	VeneerListboxDescribeHandler,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES, VeneerError } from '@src/core'
import {
	attempt,
	optionalOption,
	resolveOptions,
	pickDefined,
	arrayOf,
	defaultOption,
	groupOption,
	isNumber,
	isString,
} from '@orkestrel/contract'
import {
	BOOTSTRAP_MODAL_EVENTS,
	VENEER_CONFIRM_DEFAULTS,
	VENEER_PALETTE_DEFAULTS,
	VENEER_PALETTE_EVENTS,
} from './constants.js'
import {
	bindEventMap,
	collectAncestors,
	describeListboxCount,
	executeCleanup,
	emitVeneerEvent,
	findOpener,
	hasHiddenAncestor,
	hasModalOutside,
	matchesShortcut,
	returnFocus,
	projectVeneerProperty,
	readListboxAnatomy,
	readListboxOption,
	readPaletteMarkup,
	resolveCollaborator,
	resolveDropdownToggle,
	restoreVeneerProperties,
	writeText,
	buildVeneerError,
} from './helpers.js'
import {
	isHTMLElement,
	isRealmElement,
	isRealmMouseEvent,
	isRealmNode,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'
import { BootstrapModal } from './bootstrap/BootstrapModal.js'
import { VeneerListbox } from './VeneerListbox.js'

/**
 * Owns a command palette: a filtered list of actions in a Bootstrap modal, its pages, its shortcut, its recent group, and activation after the modal hides.
 * @example
 * const palette = createVeneerPalette(host, { shortcut: 'k' })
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
	#projections: readonly VeneerProjectionEntry[] = []
	// Holds each option's projected `tabindex`, one record for each element.
	#stops = new Map<HTMLElement, readonly VeneerProjectionEntry[]>()
	// Holds the height projected on the host while the palette shows.
	#room: readonly VeneerProjectionEntry[] = []
	#recent: ReadonlyArray<readonly [HTMLElement, HTMLElement]> = []
	#capacity: number
	// Holds the starting values no option carried so far; a later opening tries them again.
	#seeds: readonly string[]
	#opener: HTMLElement | undefined
	#chosen: HTMLElement | undefined
	// Holds the modal's show event until the list fills for it, and the page a script asked it to open on.
	#show: Event | undefined
	#target: VeneerPaletteTarget | undefined
	#view: VeneerPaletteView = { page: undefined, label: '' }
	// Holds the pages and texts to go back to.
	#trail: readonly VeneerPaletteStep[] = []
	// Holds the placeholder projected on the field while a page is open.
	#prompt: readonly VeneerProjectionEntry[] = []
	// Holds each page container's authored `hidden` attribute, absent as null, which destroy restores.
	#covers = new Map<HTMLElement, string | null>()
	#chip: HTMLElement | undefined
	#gate: VeneerPaletteGate | undefined
	// Holds the text each page's rows answer, absent as undefined for a text whose answer never came.
	#asked = new Map<string | undefined, string | undefined>()
	// Holds what the query hook returned for the event in dispatch.
	#answer: Promise<void> | void = undefined
	#observer: MutationObserver | undefined
	#blank = true
	#busy = false
	#locked = false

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
		if (anatomy.frame.hasAttribute('popover'))
			throw new VeneerError('The palette list stays in flow without a popover', {
				code: 'PALETTE_PRESENTATION',
			})
		const { shortcut, ...markup } = readPaletteMarkup(element)
		const resolved = resolveOptions(
			{
				...markup,
				// An explicit undefined turns off the shortcut the markup names.
				...(shortcut === undefined || 'shortcut' in options ? {} : { shortcut }),
				...pickDefined(options),
			},
			{
				shortcut: optionalOption(isString),
				limit: defaultOption(isNumber, Number.POSITIVE_INFINITY),
				delay: defaultOption(isNumber, VENEER_PALETTE_DEFAULTS.delay),
				recent: groupOption({
					limit: defaultOption(isNumber, VENEER_PALETTE_DEFAULTS.recent.limit),
					values: defaultOption(arrayOf(isString), VENEER_PALETTE_DEFAULTS.recent.values),
				}),
				describe: defaultOption(
					isComponentHandler<VeneerListboxDescribeHandler>,
					describeListboxCount,
				),
				on: optionalOption(isComponentHooks<VeneerPaletteEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerPalette', 'PALETTE_OPTIONS') },
		)
		const key = resolved.shortcut?.toLowerCase()
		if (key !== undefined && !/^[\p{L}\p{N}]$/u.test(key))
			throw new VeneerError('The palette shortcut must be one letter or digit', {
				code: 'PALETTE_KEY',
				context: { shortcut: key },
			})
		const document = element.ownerDocument
		const claims = VeneerPalette.#claims.get(document) ?? new Map<string, VeneerPalette>()
		// A palette outside the document answers no key, so it holds no claim against one inside.
		if (key !== undefined && claims.get(key)?.element.isConnected === true)
			throw new VeneerError('A live palette in this document claims the shortcut', {
				code: 'PALETTE_KEY',
				context: { shortcut: key },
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
		this.#group = isHTMLElement(group) ? group : undefined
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
			const listenerOptions = { signal: this.#lifetime.signal }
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
				listenerOptions,
			)
			element.addEventListener(
				BOOTSTRAP_MODAL_EVENTS.shown,
				(event) => {
					if (event.target === element) this.#reveal()
				},
				listenerOptions,
			)
			// The data API returns focus to its trigger from a host listener, so the activation waits
			// for the document and clicks the option after every host listener has run.
			document.addEventListener(
				BOOTSTRAP_MODAL_EVENTS.hidden,
				(event) => {
					if (event.target === element) this.#finish()
				},
				listenerOptions,
			)
			// The Recent group hides before the listbox's own window listener filters typed text.
			realm.addEventListener(
				'input',
				(event) => {
					if (event.target === input) this.#type()
				},
				listenerOptions,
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
			realm.addEventListener('blur', () => this.#interrupt(), listenerOptions)
			input.addEventListener('focus', () => this.#resume(), listenerOptions)
			// A press on an option stops before the scope's capture routes, so the option's click runs
			// once, after the modal hides.
			realm.addEventListener('click', (event) => this.#intercept(event), capture)
			// The modal hides on every Escape that reaches its host, so a step back stops the key first.
			element.addEventListener('keydown', (event) => this.#retreat(event), capture)
			input.addEventListener('keydown', (event) => this.#keyboard(event), listenerOptions)
			anatomy.listbox.addEventListener(
				'pointermove',
				(event) => this.#point(event),
				listenerOptions,
			)
			for (const name of ['resize', 'scroll'])
				realm.visualViewport?.addEventListener(name, () => this.#measure(), listenerOptions)
			if (key !== undefined)
				document.addEventListener('keydown', (event) => this.#shortcut(event), listenerOptions)
			this.#cover(true)
			this.#listbox = new VeneerListbox(anatomy, {
				automatic: true,
				admit: (option) => this.#admit(option),
				limit: resolved.limit,
				delay: resolved.delay,
				describe: (count, query, disabled, more) => {
					if (this.#gate) return VeneerPalette.#hint
					const sentence = this.#bare() ? '' : resolved.describe(count, query, disabled, more)
					return this.#view.page === undefined || query.trim() !== ''
						? sentence
						: [this.#view.label, sentence].filter((part) => part !== '').join('. ')
				},
				query: async (query) => {
					this.#answer = undefined
					emitVeneerEvent(element, VENEER_PALETTE_EVENTS.query, query, false)
					await this.#answer
				},
				state: (state) => {
					if (this.#gate && state.current !== this.#gate.option) this.#disarm()
					emitVeneerEvent(element, VENEER_PALETTE_EVENTS.state, state, false)
				},
				// Every press reaches the palette's own window listener first, so the listbox commits keys alone.
				select: (option, by) => {
					if (by === 'keyboard') this.#commit(option, by)
				},
			})
			this.#projectStops()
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
				this.#projections = projectVeneerProperty(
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
	get current(): HTMLElement | undefined {
		return this.#listbox?.current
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
		if (this.destroyed || modal.isDisposed() || this.#containers(target.page).length === 0)
			return false
		if (modal.phase === 'shown')
			return this.#enter(target.page, target.label ?? this.#name(target.page), target.placeholder)
		if (modal.phase !== 'hidden') return false
		this.#target = target
		modal.show()
		if (modal.isShown()) return true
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
				this.#chosen = undefined
				this.#opener = undefined
				this.#show = undefined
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
				restoreVeneerProperties([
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
				if (this.#owned && !this.#modal.isDisposed()) this.#modal.dispose()
			},
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#prepare(event: Event): void {
		const element = this.#element
		if (this.destroyed || this.#modal.isDisposed() || event.target !== element) return
		const related: unknown = Reflect.get(event, 'relatedTarget')
		this.#opener = findOpener(element, isHTMLElement(related) ? related : undefined)
		this.#chosen = undefined
		this.#anatomy.input.value = ''
		this.#show = event
		// A later listener can still prevent the show. This microtask runs after every listener and
		// before the browser paints the modal; a modal without a fade opens earlier and fills in `#reveal`.
		queueMicrotask(() => this.#fill())
	}

	#fill(): void {
		const show = this.#show
		const target = this.#target
		this.#show = undefined
		if (!show || show.defaultPrevented || this.destroyed || this.#modal.isDisposed()) return
		this.#target = undefined
		this.#measure()
		this.#trail = []
		if (target) {
			this.#trail = [{ page: undefined, label: '', text: '' }]
			this.#turn({
				page: target.page,
				label: target.label ?? this.#name(target.page),
				placeholder: target.placeholder,
				text: '',
			})
		} else this.#turn({ page: undefined, label: '', text: '' })
	}

	#reveal(): void {
		if (this.destroyed || this.#modal.isDisposed() || this.#modal.phase !== 'shown') return
		this.#fill()
		this.#anatomy.input.focus()
		this.#listbox?.show()
	}

	#finish(): void {
		if (this.destroyed || this.#modal.isDisposed()) return
		this.#disarm()
		this.#interrupt()
		this.#listbox?.hide()
		restoreVeneerProperties([...this.#room, ...this.#prompt])
		this.#room = []
		this.#prompt = []
		const chosen = this.#chosen
		const opener = this.#opener
		this.#chosen = undefined
		this.#opener = undefined
		returnFocus(this.#element, opener)
		if (!chosen?.isConnected || !this.#anatomy.listbox.contains(chosen)) return
		this.#record(chosen)
		if (!chosen.matches(':disabled')) this.#dispatch(chosen)
	}

	#dispatch(option: HTMLElement): void {
		this.#locked = true
		try {
			const realm = this.#element.ownerDocument.defaultView ?? window
			option.dispatchEvent(
				new realm.PointerEvent('click', { bubbles: true, cancelable: true, composed: true }),
			)
		} finally {
			this.#locked = false
		}
	}

	// Writes the height a virtual keyboard leaves. A pinch zoom shrinks the visual viewport too, so its
	// scale is taken out.
	#measure(): void {
		const viewport = (this.#element.ownerDocument.defaultView ?? window).visualViewport
		if (this.destroyed || this.#modal.isDisposed() || !this.#modal.isShown() || !viewport) return
		this.#room = projectVeneerProperty(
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
			.filter(isHTMLElement)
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
		if (option === this.#gate?.option || this.#recent.some(([, copy]) => copy === option))
			return true
		return this.#home(option) === this.#view.page ? undefined : false
	}

	// Reports a page that holds no option to search, so its pinned row is the whole answer.
	#bare(): boolean {
		if (this.#view.page === undefined || this.#remote()) return false
		return this.#containers(this.#view.page).every(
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
			container.hidden =
				container.getAttribute(ATTRIBUTE_NAMES.veneer.palette.page) !== this.#view.page
		}
	}

	#enter(page: string, label: string, placeholder?: string): boolean {
		const text = this.#anatomy.input.value
		const same = page === this.#view.page
		if (!same) this.#trail = [...this.#trail, { ...this.#view, text }]
		this.#turn({ page, label, placeholder, text: same ? text : '' })
		return true
	}

	#back(): boolean {
		const last = this.#trail.at(-1)
		if (!last) return false
		this.#trail = this.#trail.slice(0, -1)
		this.#turn(last)
		return true
	}

	// Shows one page over one text: the running query ends, and a source is asked for a text its rows
	// do not answer.
	#turn({ text, ...view }: VeneerPaletteStep): void {
		const listbox = this.#listbox
		const { input } = this.#anatomy
		// A failure stands on the page it met: its text asks again there, and no other page shows it.
		const failed = listbox?.failed === true
		this.#disarm()
		this.#interrupt()
		if (failed) this.#asked.set(this.#view.page, undefined)
		listbox?.hide()
		this.#view = view
		this.#cover()
		this.#tag()
		this.#writePlaceholder()
		input.value = text
		this.#spell()
		this.#arrange()
		// Nobody is typing, so the source is asked with no debounce and can answer before the next frame.
		const resumed = this.#resume(failed)
		if (resumed) listbox?.retry()
		// Showing the list filters it, so a separate filter serves a list that did not show alone.
		const expanded = this.#modal.phase === 'shown' && listbox?.show() === true
		if (!expanded && !resumed) listbox?.filter(text)
		if (this.destroyed || this.#modal.phase !== 'shown') return
		input.focus()
		attempt(() => input.setSelectionRange(text.length, text.length))
	}

	// Draws the label of the open page before the field, with the button that goes back.
	#tag(): void {
		this.#chip?.remove()
		this.#chip = undefined
		if (this.#view.page === undefined) return
		const document = this.#element.ownerDocument
		const chip = document.createElement('span')
		const label = document.createElement('span')
		const button = document.createElement('button')
		chip.className = CLASS_NAMES.veneer.components.chip.base
		label.textContent = this.#view.label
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
	#writePlaceholder(): void {
		const { page, placeholder } = this.#view
		const [container] = page === undefined ? [] : this.#containers(page)
		const words = placeholder ?? container?.getAttribute(ATTRIBUTE_NAMES.veneer.palette.placeholder)
		restoreVeneerProperties(this.#prompt)
		this.#prompt =
			words === undefined || words === null
				? []
				: projectVeneerProperty([], this.#anatomy.input, 'placeholder', words, 'attribute')
	}

	#interrupt(): void {
		if (this.#remote() && this.#element.getAttribute('aria-busy') === 'true')
			this.#asked.set(this.#view.page, undefined)
	}

	// Asks a source for the field's text while its rows answer another one, as the typed text itself does.
	#resume(failed = false): boolean {
		const { input } = this.#anatomy
		if (this.destroyed || !this.#remote() || !this.#modal.isShown()) return false
		const { page } = this.#view
		const last = this.#asked.has(page) ? this.#asked.get(page) : ''
		if (last === input.value && !failed) return false
		this.#send('insertReplacementText')
		return true
	}

	#send(inputType: string): void {
		const { input } = this.#anatomy
		const realm = input.ownerDocument.defaultView ?? window
		input.dispatchEvent(new realm.InputEvent('input', { bubbles: true, inputType }))
	}

	#type(): void {
		this.#disarm()
		if (this.#remote()) this.#asked.set(this.#view.page, this.#anatomy.input.value)
		this.#spell()
		this.#arrange()
	}

	#spell(): void {
		const text = this.#anatomy.input.value.trim()
		for (const element of this.#anatomy.listbox.querySelectorAll(
			`[${ATTRIBUTE_NAMES.veneer.palette.query}]`,
		))
			writeText(element, text)
	}

	#arm(option: HTMLElement): void {
		this.#disarm()
		this.#listbox?.activate(option)
		const note = this.#element.ownerDocument.createElement('small')
		note.className = 'd-block'
		note.setAttribute(ATTRIBUTE_NAMES.veneer.listbox.aside, '')
		note.textContent = VeneerPalette.#hint
		option.setAttribute(ATTRIBUTE_NAMES.veneer.confirm.armed, '')
		option.append(note)
		const timer = setTimeout(() => this.#disarm(), VENEER_CONFIRM_DEFAULTS.duration)
		this.#gate = { option, note, timer }
	}

	#disarm(): void {
		const gate = this.#gate
		if (!gate) return
		this.#gate = undefined
		clearTimeout(gate.timer)
		gate.note.remove()
		gate.option.removeAttribute(ATTRIBUTE_NAMES.veneer.confirm.armed)
	}

	#arrange(): void {
		const group = this.#group
		// The copies stay while the query is nonblank or a page is open; the group's own `hidden` state
		// keeps them out of the listbox's candidates.
		this.#blank = this.#view.page === undefined && this.#anatomy.input.value.trim() === ''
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
			isHTMLElement,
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
			const hidden = this.#listbox?.excludes(source) === true
			if (copy.hidden !== hidden) copy.hidden = hidden
			if (this.#gate?.option !== source && this.#gate?.option !== copy) this.#renew(source, copy)
		}
	}

	// Writes the differences alone, so the copy keeps its place as the active option.
	#renew(source: HTMLElement, copy: HTMLElement): void {
		const next = this.#copy(source)
		if (!next) return
		const own = ['id', 'aria-selected', ATTRIBUTE_NAMES.veneer.listbox.current, 'hidden']
		for (const name of new Set([...next.getAttributeNames(), ...copy.getAttributeNames()])) {
			const value = next.getAttribute(name)
			if (own.includes(name) || copy.getAttribute(name) === value) continue
			if (value === null) copy.removeAttribute(name)
			else copy.setAttribute(name, value)
		}
		if (copy.innerHTML !== next.innerHTML) copy.replaceChildren(...next.childNodes)
	}

	// Projects one `tabindex` for each option, so the Tab key passes the list the arrows move through.
	#projectStops(): void {
		for (const [option, states] of this.#stops) {
			if (this.#anatomy.listbox.contains(option)) continue
			restoreVeneerProperties(states)
			this.#stops.delete(option)
		}
		for (const option of this.#anatomy.listbox.querySelectorAll('[role="option"]'))
			if (isHTMLElement(option) && option.getAttribute('tabindex') !== '-1')
				this.#stops.set(option, projectVeneerProperty([], option, 'tabindex', '-1', 'attribute'))
	}

	#follow(records: readonly MutationRecord[]): void {
		if (this.destroyed) return
		if (records.some(({ type }) => type === 'childList')) {
			this.#cover(true)
			this.#projectStops()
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
		if (!isHTMLElement(copy)) return undefined
		for (const node of copy.querySelectorAll('[id]')) node.removeAttribute('id')
		for (const name of ['id', 'aria-selected', ATTRIBUTE_NAMES.veneer.listbox.current, 'hidden'])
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
			this.#modal.isDisposed() ||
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
					listbox.excludes(element),
			) ||
			option.hidden ||
			hasHiddenAncestor(option, this.#anatomy.listbox)
		)
			return false
		if (source.hasAttribute(ATTRIBUTE_NAMES.veneer.confirm.host) && this.#gate?.option !== option) {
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
				emitVeneerEvent(this.#element, VENEER_PALETTE_EVENTS.select, selection, true)
					.defaultPrevented ||
				this.destroyed ||
				this.#modal.isDisposed()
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
			this.#chosen = source
			this.#modal.hide()
			if (this.destroyed || this.#modal.isDisposed() || this.#modal.phase === 'shown') {
				this.#chosen = undefined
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
		this.#dispatch(source)
		if (this.destroyed || this.#modal.isDisposed() || this.#modal.phase !== 'shown') return true
		input.focus()
		input.select()
		return true
	}

	#shortcut(event: KeyboardEvent): void {
		if (
			this.destroyed ||
			!this.#element.isConnected ||
			this.#key === undefined ||
			!matchesShortcut(event, this.#key)
		)
			return
		const modal = this.#modal
		if (modal.isDisposed()) return
		const document = this.#element.ownerDocument
		// Nothing outside the full-screen element paints, so an opening there would take the page's
		// focus out of sight.
		const screen = document.fullscreenElement
		if (screen && !screen.contains(this.#element)) return
		if (hasModalOutside(this.#element)) return
		event.preventDefault()
		if (modal.isShown()) {
			modal.hide()
			return
		}
		this.#dismiss()
		if (!this.destroyed && !modal.isDisposed()) modal.show()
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
			if (!toggle || !dropdown?.isShown()) continue
			const inside = element.contains(document.activeElement)
			dropdown.hide()
			if (inside && !dropdown.isShown()) toggle.focus()
		}
	}

	#retreat(event: KeyboardEvent): void {
		if (
			this.destroyed ||
			event.key !== 'Escape' ||
			event.defaultPrevented ||
			this.#modal.isDisposed() ||
			this.#modal.phase !== 'shown'
		)
			return
		// The input method takes an Escape of its own, and Safari sends one after a composition with this
		// code alone.
		if (event.isComposing || event.keyCode === 229) {
			event.stopPropagation()
			return
		}
		if (!event.repeat && !this.#gate && this.#anatomy.input.value === '' && !this.#trail.length)
			return
		event.preventDefault()
		event.stopPropagation()
		// One press takes one step.
		if (event.repeat) return
		if (this.#gate) this.#disarm()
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
			const active = this.current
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
		if (!isHTMLElement(option) || option === this.current) return
		// Activation scrolls a row into view, which would move the rows away from under the mouse.
		const places = collectAncestors(option).map((node) => [node, node.scrollTop] as const)
		this.#listbox?.activate(option)
		for (const [node, top] of places) if (node.scrollTop !== top) node.scrollTop = top
	}

	#intercept(event: Event): void {
		if (
			this.destroyed ||
			this.#locked ||
			this.#modal.isDisposed() ||
			this.#modal.phase === 'hidden'
		)
			return
		const target = event.target
		if (!isRealmElement(target)) return
		const option = target.closest('[role="option"]')
		if (!isHTMLElement(option) || !this.#anatomy.listbox.contains(option)) return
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
		// The rest of the multi-click run that armed the option is no second press.
		if (option === this.#gate?.option && pressed !== undefined && pressed.detail > 1) return
		this.#commit(option, pressed?.detail === 0 ? 'keyboard' : 'pointer', secondary)
	}
}
