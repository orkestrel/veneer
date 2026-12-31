import type {
	VeneerListboxInterface,
	ComponentContext,
	VeneerProjectionEntry,
	VeneerListboxAnatomy,
	VeneerListboxOption,
	VeneerTaggerInterface,
	VeneerTaggerNotice,
	VeneerTaggerOptions,
	VeneerTaggerEventMap,
	VeneerTaggerDescribeHandler,
	VeneerTaggerRenderHandler,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	attempt,
	optionalOption,
	resolveOptions,
	pickDefined,
	andOf,
	boundsOf,
	defaultOption,
	isBoolean,
	isSafeInteger,
} from '@orkestrel/contract'
import {
	VENEER_FORM_EVENTS,
	VENEER_LISTBOX_STATUS_DELAY,
	VENEER_TAGGER_DEFAULTS,
	VENEER_TAGGER_EVENTS,
} from './constants.js'
import {
	bindListboxQuery,
	describeTaggerNotice,
	emitVeneerEvent,
	executeCleanup,
	generateId,
	hasHiddenAncestor,
	matchesListboxLabel,
	placeNode,
	projectVeneerProperty,
	readListboxAnatomy,
	readListboxOption,
	readTaggerMarkup,
	restoreVeneerProperties,
	returnFocus,
	buildVeneerError,
} from './helpers.js'
import {
	isHTMLElement,
	isHTMLSelectElement,
	isHTMLUListElement,
	isRealmNode,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'
import { VeneerListbox } from './VeneerListbox.js'

/** Owns token entry, chip removal, and suggestions over a borrowed native multiple select, and keeps chosen options out of the suggestions. */
export class VeneerTagger implements VeneerTaggerInterface {
	static #refusals: ReadonlyArray<VeneerTaggerNotice['reason']> = Object.freeze([
		'duplicate',
		'limit',
		'unlisted',
	])
	#element: HTMLElement
	#context: ComponentContext<VeneerTaggerInterface>
	#anatomy: VeneerListboxAnatomy
	#control: HTMLSelectElement
	#tokens: HTMLUListElement
	#options: VeneerTaggerOptions & Required<Pick<VeneerTaggerOptions, 'describe' | 'strict' | 'min'>>
	#lifetime = new AbortController()
	#listbox: VeneerListboxInterface | undefined
	#output: HTMLOutputElement | undefined
	#observer: MutationObserver | undefined
	// Reports another author's `hidden` writes inside the listbox, and its child changes.
	#authors: MutationObserver | undefined
	#unbind: (() => void) | undefined
	#projections: readonly VeneerProjectionEntry[] = []
	// Holds the `hidden` this engine wrote on options whose values the field holds; an author's later write on one hands it back.
	#concealed: readonly VeneerProjectionEntry[] = []
	#classed: boolean | undefined
	#chips = new Map<HTMLOptionElement, readonly [HTMLLIElement, HTMLButtonElement, string]>()
	#created = new Set<HTMLOptionElement>()
	#timer: ReturnType<typeof setTimeout> | undefined
	#deletion: ReturnType<typeof setTimeout> | undefined
	readonly #rereads = new Set<ReturnType<typeof setTimeout>>()
	#messages: VeneerTaggerNotice[] = []
	#busy = false
	#composition = false
	// Holds the text the composition in flight last announced; a commit of that text announces nothing.
	#composed: string | undefined
	#backward = false

	/** Borrows the select and composes the token list and suggestion popup.
	 * @param element - Host with `data-vn-tagger`, a parent node, a multiple select, an empty `ul` that carries `data-vn-tokens`, a text input, and a manual listbox popup.
	 * @param context - Component registry ownership.
	 * @param options - Token limit, the listed-values rule, chip content, wording, and hooks. Each leaf resolves default, then the host's markup, then this record, the last winning; a plugin lays the host's markup over its own record before it constructs.
	 * @throws Thrown for invalid controls with code TAGGER_CONTROL, a host with no parent with code TAGGER_PARENT, invalid popup presentation with code TAGGER_PRESENTATION, invalid shared anatomy with code LISTBOX_ANATOMY, or a limit that is not a nonnegative safe integer with code TAGGER_OPTIONS; partial work is restored.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerTaggerInterface>,
		options: VeneerTaggerOptions = {},
	) {
		const realm = element.ownerDocument.defaultView ?? window
		const controls = element.querySelectorAll('select')
		const control = controls[0]
		const tokens = element.querySelector(`[${ATTRIBUTE_NAMES.veneer.tagger.tokens}]`)
		if (
			!element.hasAttribute(ATTRIBUTE_NAMES.veneer.tagger.host) ||
			controls.length !== 1 ||
			!isHTMLSelectElement(control) ||
			!control.multiple ||
			!isHTMLUListElement(tokens) ||
			tokens.children.length !== 0 ||
			tokens.textContent.trim() !== ''
		)
			throw new VeneerError(
				`Tagger requires a multiple select and an empty ul[${ATTRIBUTE_NAMES.veneer.tagger.tokens}]`,
				{ code: 'TAGGER_CONTROL' },
			)
		const anatomy = readListboxAnatomy(element)
		if (element.parentNode === null)
			throw new VeneerError('Tagger requires a host that has a parent for the status output', {
				code: 'TAGGER_PARENT',
			})
		if (
			!anatomy.frame.hasAttribute('popover') ||
			anatomy.frame.closest(`.${CLASS_NAMES.bootstrap.components.input.group.base}`) !== null ||
			anatomy.frame.contains(control) ||
			anatomy.frame.contains(tokens)
		)
			throw new VeneerError(
				'Tagger requires a manual popup outside input groups, the select, and tokens',
				{ code: 'TAGGER_PRESENTATION' },
			)
		const resolved = resolveOptions(
			{ ...readTaggerMarkup(element), ...pickDefined(options) },
			{
				limit: optionalOption(andOf(isSafeInteger, boundsOf(0)), {
					limit: 'a nonnegative safe integer',
				}),
				strict: defaultOption(isBoolean, VENEER_TAGGER_DEFAULTS.strict),
				min: defaultOption(andOf(isSafeInteger, boundsOf(0)), VENEER_TAGGER_DEFAULTS.min, {
					limit: 'a nonnegative safe integer',
				}),
				render: optionalOption(isComponentHandler<VeneerTaggerRenderHandler>),
				describe: defaultOption(
					isComponentHandler<VeneerTaggerDescribeHandler>,
					describeTaggerNotice,
				),
				on: optionalOption(isComponentHooks<VeneerTaggerEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerTagger', 'TAGGER_OPTIONS') },
		)
		this.#element = element
		this.#context = context
		this.#anatomy = anatomy
		this.#control = control
		this.#tokens = tokens
		this.#options = resolved
		try {
			context.own(this)
			const remote = bindListboxQuery(element, VENEER_TAGGER_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerTagger', 'TAGGER_OPTIONS'),
			)
			this.#unbind = remote.unbind
			const { input, frame } = anatomy
			const document = element.ownerDocument
			const listenerOptions = { signal: this.#lifetime.signal }
			element.addEventListener('keydown', () => this.#hideStatus(), {
				...listenerOptions,
				capture: true,
			})
			input.addEventListener('keydown', (event) => this.#keyboard(event), listenerOptions)
			input.addEventListener(
				'beforeinput',
				(event) => {
					if (
						event.inputType !== 'deleteContentBackward' ||
						event.isComposing ||
						input.value !== '' ||
						!this.#available()
					)
						return
					this.#backward = false
					if (this.#deletion !== undefined) clearTimeout(this.#deletion)
					this.#deletion = undefined
					if (event.defaultPrevented) return
					event.preventDefault()
					this.#removeLast()
				},
				listenerOptions,
			)
			input.addEventListener(
				'compositionstart',
				() => {
					this.#composition = true
					this.#composed = undefined
				},
				listenerOptions,
			)
			input.addEventListener(
				'compositionend',
				() => {
					this.#composition = false
				},
				listenerOptions,
			)
			input.addEventListener('paste', (event) => this.#paste(event), listenerOptions)
			input.addEventListener(
				'blur',
				() => {
					this.#backward = false
				},
				listenerOptions,
			)
			tokens.addEventListener('keydown', (event) => this.#navigate(event), listenerOptions)
			tokens.addEventListener(
				'click',
				(event) => {
					if (!isRealmNode(event.target)) return
					for (const [option, [, button]] of this.#chips)
						if (button.contains(event.target)) {
							this.remove(option.value)
							break
						}
				},
				listenerOptions,
			)
			control.addEventListener('focus', () => input.focus(), listenerOptions)
			control.addEventListener('change', () => this.refresh(), listenerOptions)
			// The browser restores the select of a page it loads again after this engine is built.
			realm.addEventListener('pageshow', () => this.refresh(), listenerOptions)
			document.addEventListener('reset', (event) => this.#reset(event), {
				...listenerOptions,
				capture: true,
			})
			document.addEventListener(
				VENEER_FORM_EVENTS.render,
				(event) => {
					if (event.target === control.form) this.refresh()
				},
				listenerOptions,
			)
			// Concealed first, so the options left count as the state the listbox starts from.
			// Observed before the listbox's own observer, so held rows of a remote answer conceal before the popup opens.
			this.#conceal(false)
			this.#authors = new realm.MutationObserver((records) => {
				this.#reconcile(records)
				this.#conceal(records.some(({ type }) => type === 'childList'))
			})
			this.#authors.observe(anatomy.listbox, {
				attributes: true,
				attributeFilter: ['hidden'],
				childList: true,
				subtree: true,
			})
			this.#listbox = new VeneerListbox(anatomy, {
				query: (query) => {
					this.#silence()
					return remote.query(query)
				},
				pressable: true,
				min: resolved.min,
				describe: (count, query) => {
					if (this.#remote() && this.#output && this.#timer === undefined) {
						this.#output.textContent = this.#options.describe({
							reason: 'suggestions',
							query,
							count,
						})
						this.#hideStatus()
					}
					return ''
				},
				state: (state) => {
					emitVeneerEvent(element, VENEER_TAGGER_EVENTS.state, state, false)
				},
				select: (option) => {
					// The commit writes the field, which ends a composition with no `compositionend`.
					this.#composition = false
					if (this.add(readListboxOption(option)) && !this.#remote() && this.#offered())
						this.#listbox?.show()
				},
			})
			realm.addEventListener(
				'input',
				(event) => {
					if (event.target !== input) return
					if (this.#composition) {
						if (this.#composed === input.value) return
						this.#composed = input.value
					}
					this.#silence()
					if (this.#remote() || Array.from(input.value.trim()).length < this.#options.min) return
					this.#announce({
						reason: 'suggestions',
						query: input.value,
						count: this.#listbox?.count ?? 0,
					})
				},
				listenerOptions,
			)
			const output = document.createElement('output')
			output.className = `${CLASS_NAMES.veneer.components.status.tooltip} ${CLASS_NAMES.bootstrap.components.visually.hidden.base}`
			output.setAttribute(ATTRIBUTE_NAMES.veneer.tagger.status, '')
			output.setAttribute('aria-live', 'polite')
			output.setAttribute('aria-atomic', 'true')
			element.after(output)
			this.#output = output
			this.#set(control, 'hidden', null)
			this.#set(control, 'tabindex', '-1')
			this.#set(control, 'aria-hidden', 'true')
			this.#classed = control.hasAttribute('class')
			this.#projections = projectVeneerProperty(
				this.#projections,
				control,
				CLASS_NAMES.bootstrap.components.visually.hidden.base,
				'',
				'class',
			)
			this.#set(input, 'hidden', null)
			this.#set(input, 'name', null)
			this.#set(input, 'required', null)
			this.#set(frame, 'tabindex', '-1')
			const labels = Array.from(control.labels)
			for (const label of labels) {
				if (label.id) continue
				this.#set(label, 'id', generateId(label.ownerDocument, 'vn-tagger-label-'))
			}
			if (labels.length) this.#set(input, 'aria-labelledby', labels.map(({ id }) => id).join(' '))
			this.refresh()
			this.#observer = new realm.MutationObserver(() => this.refresh())
			this.#observer.observe(control, {
				subtree: true,
				childList: true,
				characterData: true,
				attributes: true,
				attributeFilter: [
					'disabled',
					'required',
					'selected',
					'value',
					'label',
					'aria-invalid',
					'aria-describedby',
				],
			})
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the composed listbox controller, absent during initialization and after cleanup. The parent owns its lifetime and destroys it during teardown; the DOM listbox is reachable through the controller's listbox property. */
	get choices(): VeneerListboxInterface | undefined {
		return this.#listbox
	}

	/** Returns the token field host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the `[role="listbox"]` element that holds the suggestions. */
	get listbox(): HTMLElement {
		return this.#anatomy.listbox
	}
	/** Returns the borrowed text input. */
	get input(): HTMLInputElement {
		return this.#anatomy.input
	}
	/** Returns the native multiple select that submits the tokens. */
	get control(): HTMLSelectElement {
		return this.#control
	}
	/** Returns the selected native values and labels in form order. */
	get tokens(): readonly VeneerListboxOption[] {
		return Object.freeze(
			Array.from(this.#control.selectedOptions, ({ value, label }) =>
				Object.freeze({ value, label }),
			),
		)
	}
	/** Reports whether the suggestion popup shows. */
	get shown(): boolean {
		return this.#listbox?.shown ?? false
	}

	/** Adds a token and dispatches native input and change events.
	 * @param token - Free text or a submitted value and displayed label. Text that names exactly one listed option's label commits as that option.
	 * @returns True if committed; false if unavailable, empty, duplicated, unlisted under `strict`, or at the limit. A refusal closes the suggestions until the next input, and a commit that leaves no candidate closes them.
	 */
	add(token: string | VeneerListboxOption): boolean {
		if (!this.#available() || this.#busy) return false
		const chosen = typeof token === 'string' ? this.#resolve(token.trim()) : token
		const value = chosen.value.trim()
		const label = chosen.label.trim()
		if (!value || !label) return false
		if (this.tokens.some((selected) => selected.value === value))
			return this.#refuse('duplicate', label)
		if (this.#options.strict && !this.#carried(value)) return this.#refuse('unlisted', label)
		if (this.#options.limit !== undefined && this.tokens.length >= this.#options.limit)
			return this.#refuse('limit', label)
		this.#busy = true
		try {
			const realm = this.#element.ownerDocument.defaultView ?? window
			const incumbent = Array.from(this.#control.options).find(
				(option) =>
					option.value === value && !option.disabled && !option.closest('optgroup:disabled'),
			)
			if (incumbent) incumbent.selected = true
			else {
				// The page's defaults do not hold the token, so a reset that writes them deselects it.
				const option = new realm.Option(label, value, false, true)
				this.#created.add(option)
				this.#control.add(option)
			}
			this.input.value = ''
			if (this.#remote()) this.#listbox?.hide()
			else {
				this.#listbox?.filter('')
				this.#listbox?.activate(undefined)
			}
			this.#render()
			if (!this.#remote() && !this.#offered()) this.#listbox?.hide()
			this.#announce({ reason: 'add', label, count: this.tokens.length })
			this.#dispatch()
			return !this.destroyed
		} finally {
			this.#busy = false
		}
	}

	/** Removes a token and keeps keyboard focus on a surviving control.
	 * @param value - Submitted value to remove.
	 * @returns True if removed; false if absent or unavailable.
	 */
	remove(value: string): boolean {
		if (!this.#available() || this.#busy) return false
		const option = Array.from(this.#control.selectedOptions).find(
			(selected) => selected.value === value,
		)
		if (!option) return false
		this.#busy = true
		try {
			const chip = this.#chips.get(option)?.[0]
			if (chip?.contains(this.#element.ownerDocument.activeElement))
				returnFocus(chip, this.#button(chip.nextElementSibling), {
					fallback: [this.input],
				})
			if (this.#created.delete(option)) option.remove()
			else option.selected = false
			this.#render()
			this.#announce({ reason: 'remove', label: option.label, count: this.tokens.length })
			this.#dispatch()
			return !this.destroyed
		} finally {
			this.#busy = false
		}
	}

	/** Rereads native selection, validation metadata, and availability. */
	refresh(): void {
		if (this.destroyed) return
		const { input } = this.#anatomy
		this.#set(input, 'disabled', this.#control.disabled ? '' : null)
		this.#set(input, 'aria-required', this.#control.required ? 'true' : null)
		this.#set(input, 'aria-invalid', this.#control.getAttribute('aria-invalid'))
		this.#set(input, 'aria-describedby', this.#control.getAttribute('aria-describedby'))
		if (!this.#available()) this.#listbox?.hide()
		this.#render()
	}

	/** Opens suggestions for the input's text.
	 * @returns True if opened; false otherwise.
	 */
	show(): boolean {
		return this.#available() && !this.#busy ? (this.#listbox?.show() ?? false) : false
	}
	/** Closes suggestions without changing tokens.
	 * @returns True if closed; false otherwise.
	 */
	hide(): boolean {
		return !this.destroyed && !this.#busy ? (this.#listbox?.hide() ?? false) : false
	}

	/** Releases listeners, generated chips, status, and projections while retaining committed values. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => this.#reconcile(),
			() => this.#authors?.disconnect(),
			() => {
				if (this.#deletion !== undefined) clearTimeout(this.#deletion)
			},
			() => {
				for (const timer of this.#rereads) clearTimeout(timer)
			},
			() => this.#rereads.clear(),
			() => this.#silence(),
			() => this.#listbox?.destroy(),
			() => {
				this.#listbox = undefined
			},
			() => restoreVeneerProperties(this.#concealed),
			() => {
				this.#concealed = []
			},
			...Array.from(
				this.#chips.values(),
				([chip]) =>
					() =>
						chip.remove(),
			),
			() => this.#chips.clear(),
			() => this.#created.clear(),
			() => this.#output?.remove(),
			() => {
				this.#output = undefined
			},
			() => restoreVeneerProperties(this.#projections),
			() => {
				if (
					this.#classed !== undefined &&
					!this.#classed &&
					this.#control.getAttribute('class') === ''
				)
					this.#control.removeAttribute('class')
			},
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#available(): boolean {
		return (
			!this.destroyed &&
			!this.#composition &&
			!this.#control.matches(':disabled') &&
			!this.input.matches(':disabled') &&
			!this.input.readOnly
		)
	}

	#set(element: HTMLElement, name: string, value: string | null): void {
		if (element.getAttribute(name) !== value)
			this.#projections = projectVeneerProperty(
				this.#projections,
				element,
				name,
				value,
				'attribute',
			)
	}

	#render(): void {
		const selected = Array.from(this.#control.selectedOptions)
		for (const [option, [chip]] of this.#chips) {
			if (selected.includes(option)) continue
			if (chip.contains(this.#element.ownerDocument.activeElement)) this.input.focus()
			chip.remove()
			this.#chips.delete(option)
		}
		for (const [index, option] of selected.entries()) {
			const held = this.#chips.get(option) ?? this.#build(option)
			const [chip, button, label] =
				held[2] === option.label ? held : this.#replace(option, held[0], held[1])
			const position = this.#tokens.children[index]
			if (position !== chip) placeNode(this.#tokens, chip, position ?? null)
			button.setAttribute(
				'aria-label',
				this.#options.describe({
					reason: 'label',
					label,
					count: selected.length,
				}),
			)
			// A fieldset disables the button itself, and a composition ends before a press on it.
			button.disabled = this.#control.disabled || this.input.readOnly
		}
		this.#conceal(true)
	}

	#build(option: HTMLOptionElement): readonly [HTMLLIElement, HTMLButtonElement, string] {
		const document = this.#element.ownerDocument
		const chip = document.createElement('li')
		chip.className = CLASS_NAMES.veneer.components.chip.base
		const button = document.createElement('button')
		button.type = 'button'
		button.className = `${CLASS_NAMES.bootstrap.components.btn.close.base} ${CLASS_NAMES.veneer.components.chip.remove}`
		button.tabIndex = -1
		chip.append(this.#content(option), button)
		this.#tokens.append(chip)
		const entry: readonly [HTMLLIElement, HTMLButtonElement, string] = [chip, button, option.label]
		this.#chips.set(option, entry)
		return entry
	}

	#replace(
		option: HTMLOptionElement,
		chip: HTMLLIElement,
		button: HTMLButtonElement,
	): readonly [HTMLLIElement, HTMLButtonElement, string] {
		const active = this.#element.ownerDocument.activeElement
		const inside = active !== null && chip.contains(active) && !button.contains(active)
		const next = this.#content(option)
		if (inside) (button.disabled ? this.input : button).focus()
		for (const node of Array.from(chip.childNodes)) if (node !== button) node.remove()
		button.before(next)
		const entry: readonly [HTMLLIElement, HTMLButtonElement, string] = [chip, button, option.label]
		this.#chips.set(option, entry)
		return entry
	}

	#content(option: HTMLOptionElement): Node {
		if (this.#options.render)
			return this.#options.render(Object.freeze({ value: option.value, label: option.label }))
		const span = this.#element.ownerDocument.createElement('span')
		span.textContent = option.label
		return span
	}

	#button(element: Element | null): HTMLButtonElement | undefined {
		if (!element) return undefined
		for (const [chip, button] of this.#chips.values()) if (chip === element) return button
		return undefined
	}

	#collect(): readonly HTMLElement[] {
		return Array.from(this.#anatomy.listbox.querySelectorAll('[role="option"]')).filter(
			isHTMLElement,
		)
	}

	// An option is blocked by its own `hidden` attribute or a hidden ancestor inside the listbox, whoever wrote it.
	#blocked(option: HTMLElement): boolean {
		return option.hasAttribute('hidden') || hasHiddenAncestor(option, this.#anatomy.listbox)
	}

	// Reports whether a candidate shows, a pinned row included, which the listbox's count leaves out.
	#offered(): boolean {
		return this.#collect().some(
			(option) => option.getAttribute('aria-disabled') !== 'true' && !this.#blocked(option),
		)
	}

	#owns(option: HTMLElement): boolean {
		return this.#concealed.some(({ element }) => element === option)
	}

	// Clears the listbox's own query states with a blank filter when one of the options is blocked by a
	// state this engine did not write, so a state that survives the filter is an author's.
	#expose(options: readonly HTMLElement[]): boolean {
		this.#reconcile()
		if (!options.some((option) => !this.#owns(option) && this.#blocked(option))) return false
		this.#listbox?.filter('')
		return true
	}

	// After exposure, an option is listed unless it is `aria-disabled` or an author withholds it; the
	// query's states and this engine's concealment leave it listed.
	#listed(option: HTMLElement): boolean {
		return (
			option.getAttribute('aria-disabled') !== 'true' &&
			(this.#owns(option) || !this.#blocked(option))
		)
	}

	// Text that names exactly one listed option's label commits as that option; other text as itself.
	#resolve(text: string): VeneerListboxOption {
		if (this.#element.getAttribute('aria-busy') === 'true')
			return Object.freeze({ value: text, label: text })
		const named = this.#collect().filter((option) => matchesListboxLabel(option, text))
		this.#expose(named)
		const listed = named.filter((option) => this.#listed(option))
		const [match] = listed
		return listed.length === 1 && match
			? readListboxOption(match)
			: Object.freeze({ value: text, label: text })
	}

	#remote(): boolean {
		return this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.filter) === 'none'
	}

	#carried(value: string): boolean {
		const carriers = this.#collect().filter((option) => readListboxOption(option).value === value)
		this.#expose(carriers)
		return carriers.some((option) => this.#listed(option))
	}

	#refuse(reason: 'duplicate' | 'unlisted' | 'limit', label: string): false {
		this.#announce({ reason, label, count: this.tokens.length })
		this.#listbox?.hide()
		return false
	}

	// Hands each option another author wrote `hidden` on back to that author.
	#reconcile(delivered: readonly MutationRecord[] = []): void {
		const taken = new Set(
			[...delivered, ...(this.#authors?.takeRecords() ?? [])]
				.filter(({ type }) => type === 'attributes')
				.map(({ target }) => target)
				.filter(isHTMLElement),
		)
		if (taken.size === 0) return
		this.#concealed = this.#concealed.filter(({ element }) => !taken.has(element))
	}

	// Hides each option whose value the field holds and returns each released one. With `expose`, a
	// held option another state blocks is first exposed; an attribute record skips that step, because
	// the blank filter's own writes would deliver another record.
	#conceal(expose: boolean): void {
		if (this.destroyed) return
		this.#reconcile()
		const held = new Set(Array.from(this.#control.selectedOptions, ({ value }) => value))
		const options = this.#collect()
		const exposed =
			expose && this.#expose(options.filter((option) => held.has(readListboxOption(option).value)))
		const released = this.#concealed.filter(
			({ element }) => !element.isConnected || !held.has(readListboxOption(element).value),
		)
		const hidden = options.filter(
			(option) =>
				held.has(readListboxOption(option).value) && !this.#owns(option) && !this.#blocked(option),
		)
		restoreVeneerProperties(released)
		this.#concealed = hidden.reduce<readonly VeneerProjectionEntry[]>(
			(states, option) => projectVeneerProperty(states, option, 'hidden', '', 'attribute'),
			this.#concealed.filter((state) => !released.includes(state)),
		)
		// These writes are this engine's own; drain them so only a later write reads as an author's.
		this.#authors?.takeRecords()
		if ((exposed || released.length > 0 || hidden.length > 0) && this.#listbox?.shown)
			this.#listbox.filter(this.input.value)
	}

	#keyboard(event: KeyboardEvent): void {
		if (
			!this.#available() ||
			event.defaultPrevented ||
			event.isComposing ||
			// Safari sends the Enter that ends a composition after it, with this code alone.
			event.keyCode === 229 ||
			event.ctrlKey ||
			event.metaKey ||
			event.altKey
		)
			return
		// Under strict, Enter while busy keeps text and suggestions untouched; without strict, typed text enters.
		const busy = this.#element.getAttribute('aria-busy') === 'true'
		if (event.key === 'Enter' && (busy || !this.#listbox?.current)) {
			event.preventDefault()
			event.stopImmediatePropagation()
			if (!(busy && this.#options.strict)) this.add(this.input.value)
		} else if (event.key === 'Backspace') {
			this.#backward = this.input.value === ''
			if (this.#deletion !== undefined) clearTimeout(this.#deletion)
			if (this.#backward)
				this.#deletion = setTimeout(() => {
					this.#deletion = undefined
					if (!this.#backward || event.defaultPrevented) return
					this.#backward = false
					if (this.input.value === '') this.#removeLast()
				}, 0)
		} else if (
			event.key === 'ArrowLeft' &&
			this.input.selectionStart === 0 &&
			this.input.selectionEnd === 0
		) {
			const button = this.#button(this.#tokens.lastElementChild)
			if (button) {
				event.preventDefault()
				this.#listbox?.hide()
				button.focus()
			}
		}
	}

	#navigate(event: KeyboardEvent): void {
		if (
			!this.#available() ||
			event.defaultPrevented ||
			event.isComposing ||
			event.ctrlKey ||
			event.metaKey ||
			event.altKey
		)
			return
		const active = this.#element.ownerDocument.activeElement
		for (const [option, [chip, remove]] of this.#chips) {
			if (active !== remove) continue
			if (event.key === 'Backspace' || event.key === 'Delete') {
				event.preventDefault()
				this.remove(option.value)
			} else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
				event.preventDefault()
				const sibling =
					event.key === 'ArrowLeft' ? chip.previousElementSibling : chip.nextElementSibling
				const button = this.#button(sibling)
				if (button) button.focus()
				else this.input.focus()
			} else if (event.key === 'Escape') {
				event.preventDefault()
				this.input.focus()
			}
			break
		}
	}

	#removeLast(): void {
		const last = this.tokens.at(-1)
		if (last) this.remove(last.value)
	}

	#paste(event: ClipboardEvent): void {
		if (!this.#available() || event.defaultPrevented) return
		const text = event.clipboardData?.getData('text/plain')
		if (!text || !/[,;\r\n]/u.test(text)) return
		event.preventDefault()
		const input = this.input
		const composed =
			input.value.slice(0, input.selectionStart ?? 0) +
			text +
			input.value.slice(input.selectionEnd ?? input.value.length)
		const refused: string[] = []
		for (const token of composed
			.split(/[,;\r\n]+/u)
			.map((part) => part.trim())
			.filter(Boolean)) {
			if (!this.add(token)) {
				const { value: resolved } = this.#resolve(token)
				if (!this.tokens.some(({ value }) => value === resolved)) refused.push(token)
			}
			if (this.destroyed) return
		}
		input.value = refused.join(', ')
	}

	#dispatch(): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		this.#control.dispatchEvent(new realm.Event('input', { bubbles: true }))
		if (this.destroyed) return
		this.#control.dispatchEvent(new realm.Event('change', { bubbles: true }))
		if (this.destroyed) return
		this.#busy = false
		emitVeneerEvent(this.#element, VENEER_TAGGER_EVENTS.change, { tokens: this.tokens }, false)
	}

	#reset(event: Event): void {
		if (event.target !== this.#control.form) return
		const text = this.input.value
		const timer = setTimeout(() => {
			this.#rereads.delete(timer)
			if (this.destroyed || !this.#stale(event, text)) return
			// A form binding selects a created token again where its own defaults hold one.
			for (const option of this.#created)
				if (!option.selected) {
					option.remove()
					this.#created.delete(option)
				}
			this.input.value = this.input.defaultValue
			this.#listbox?.hide()
			this.#silence()
			this.refresh()
			this.#announce({ reason: 'reset', count: this.tokens.length })
		}, 0)
		this.#rereads.add(timer)
	}

	#stale(event: Event, text: string): boolean {
		const { selectedOptions } = this.#control
		const { value, defaultValue } = this.input
		return (
			!event.defaultPrevented ||
			(value !== text && value === defaultValue) ||
			selectedOptions.length !== this.#chips.size ||
			Array.from(selectedOptions).some((option) => !this.#chips.has(option))
		)
	}

	#announce(notice: VeneerTaggerNotice): void {
		if (this.destroyed || !this.#output) return
		if (this.#timer !== undefined) clearTimeout(this.#timer)
		if (notice.reason !== 'suggestions')
			this.#messages = this.#messages.filter(({ reason }) => reason !== 'suggestions')
		this.#messages.push({
			...notice,
			...(this.#options.limit === undefined ? {} : { limit: this.#options.limit }),
		})
		this.#output.textContent = ''
		this.#hideStatus()
		this.#timer = setTimeout(() => {
			this.#timer = undefined
			if (this.#output) {
				this.#output.textContent = this.#messages
					.map(this.#options.describe)
					.filter(Boolean)
					.filter((said, index, all) => all.lastIndexOf(said) === index)
					.join(' ')
				// The page shows a chip that came or went, so only a batch that refuses one is drawn.
				if (
					this.#output.textContent !== '' &&
					this.#messages.some(({ reason }) => VeneerTagger.#refusals.includes(reason))
				)
					this.#output.classList.remove(CLASS_NAMES.bootstrap.components.visually.hidden.base)
			}
			this.#messages = []
		}, VENEER_LISTBOX_STATUS_DELAY)
	}

	#hideStatus(): void {
		this.#output?.classList.add(CLASS_NAMES.bootstrap.components.visually.hidden.base)
	}

	#silence(): void {
		if (this.#timer !== undefined) clearTimeout(this.#timer)
		this.#timer = undefined
		this.#messages = []
		if (this.#output) this.#output.textContent = ''
		this.#hideStatus()
	}
}
