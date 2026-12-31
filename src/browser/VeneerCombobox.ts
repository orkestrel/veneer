import type {
	VeneerListboxInterface,
	VeneerComboboxChange,
	VeneerComboboxEventMap,
	VeneerComboboxInterface,
	VeneerComboboxOptions,
	VeneerComboboxRefusal,
	ComponentContext,
	VeneerProjectionEntry,
	VeneerListboxAnatomy,
	VeneerListboxOption,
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
	defaultOption,
	isSafeInteger,
	isString,
	pickDefined,
} from '@orkestrel/contract'
import {
	VENEER_COMBOBOX_DEFAULTS,
	VENEER_COMBOBOX_EVENTS,
	VENEER_FORM_EVENTS,
} from './constants.js'
import {
	bindListboxQuery,
	computeFold,
	emitVeneerEvent,
	executeCleanup,
	generateId,
	matchesListboxLabel,
	projectVeneerProperty,
	readComboboxMarkup,
	readListboxAnatomy,
	readListboxOption,
	restoreVeneerProperties,
	buildVeneerError,
	describeListboxCount,
} from './helpers.js'
import {
	isHTMLElement,
	isHTMLSelectElement,
	isHTMLOptionElement,
	isHTMLOptGroupElement,
	isRealmElement,
	isRealmFocusEvent,
	isRealmNode,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'
import { VeneerListbox } from './VeneerListbox.js'

/**
 * Owns a searchable select: the options of a borrowed native select rendered into a popup listbox, the commit into the select, and the refusal of text that matches no option.
 * @example
 * const combobox = createVeneerCombobox(host)
 * combobox.show()
 * combobox.destroy()
 */
export class VeneerCombobox implements VeneerComboboxInterface {
	static #controls = new WeakMap<HTMLSelectElement, VeneerCombobox>()

	#element: HTMLElement
	#control: HTMLSelectElement
	#context: ComponentContext<VeneerComboboxInterface>
	#anatomy: VeneerListboxAnatomy
	#message: string
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#listbox: VeneerListboxInterface | undefined
	#observer: MutationObserver | undefined
	// Watches the host's busy state, so the answer over a blank text makes no row active.
	#answers: MutationObserver | undefined
	#projections: readonly VeneerProjectionEntry[] = []
	#sources = new WeakMap<HTMLElement, HTMLOptionElement>()
	#nodes: readonly HTMLElement[] = []
	#options: readonly HTMLElement[] = []
	#value = ''
	#text = ''
	readonly #rereads = new Set<ReturnType<typeof setTimeout>>()
	#reopenDue = false
	#closeDue = false
	#refused = false
	#min = VENEER_COMBOBOX_DEFAULTS.min
	#constraint: string | undefined
	#busy = false

	/**
	 * Validates the field's anatomy, borrows its select, renders the select's options, and composes the listbox.
	 * @param element - Marked `data-vn-combobox` host that wraps one native select, the text-like input, and a `popover="manual"` frame with an empty row.
	 * @param context - Component registry ownership.
	 * @param options - Refusal message, least text count (`min`), status wording, and hooks.
	 * @throws Thrown for a host without exactly one single native select, a select inside the frame, or a select another live combobox owns: VeneerError with code COMBOBOX_CONTROL.
	 * @throws Thrown for an unmarked host with code COMBOBOX_MARKER, a frame without `popover`, a missing empty row, or authored options with code COMBOBOX_PRESENTATION, an invalid option with code COMBOBOX_OPTIONS, or invalid shared anatomy with code LISTBOX_ANATOMY; partial work is rolled back.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerComboboxInterface>,
		options: VeneerComboboxOptions = {},
	) {
		if (!element.hasAttribute(ATTRIBUTE_NAMES.veneer.combobox.host))
			throw new VeneerError(`The combobox host requires ${ATTRIBUTE_NAMES.veneer.combobox.host}`, {
				code: 'COMBOBOX_MARKER',
			})
		const realm = element.ownerDocument.defaultView ?? window
		const selects = element.querySelectorAll('select')
		const control = selects[0]
		if (selects.length !== 1 || !isHTMLSelectElement(control) || control.multiple)
			throw new VeneerError(
				'The combobox host requires exactly one native select without multiple',
				{
					code: 'COMBOBOX_CONTROL',
				},
			)
		const anatomy = readListboxAnatomy(element)
		if (!anatomy.frame.hasAttribute('popover'))
			throw new VeneerError('The combobox listbox requires a popover="manual" frame', {
				code: 'COMBOBOX_PRESENTATION',
			})
		if (anatomy.empty === undefined)
			throw new VeneerError('The combobox frame requires an empty row beside the listbox', {
				code: 'COMBOBOX_PRESENTATION',
			})
		if (anatomy.frame.contains(control))
			throw new VeneerError('The combobox select must sit outside its frame', {
				code: 'COMBOBOX_CONTROL',
			})
		const incumbent = VeneerCombobox.#controls.get(control)
		if (incumbent && !incumbent.destroyed)
			throw new VeneerError('The native select already has a live combobox', {
				code: 'COMBOBOX_CONTROL',
			})
		if (anatomy.listbox.querySelector('[role="option"]') !== null)
			throw new VeneerError(
				'The combobox listbox must hold no options; the engine renders the select options',
				{ code: 'COMBOBOX_PRESENTATION' },
			)
		this.#element = element
		this.#control = control
		this.#context = context
		this.#anatomy = anatomy
		const resolved = resolveOptions(
			{ ...readComboboxMarkup(element), ...pickDefined(options) },
			{
				message: defaultOption(isString, VENEER_COMBOBOX_DEFAULTS.message),
				min: defaultOption(andOf(isSafeInteger, boundsOf(0)), VENEER_COMBOBOX_DEFAULTS.min, {
					limit: 'a nonnegative safe integer',
				}),
				describe: defaultOption(
					isComponentHandler<VeneerListboxDescribeHandler>,
					describeListboxCount,
				),
				on: optionalOption(isComponentHooks<VeneerComboboxEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerCombobox', 'COMBOBOX_OPTIONS') },
		)
		const { message, min } = resolved
		this.#min = min
		this.#message = message.trim() === '' ? VENEER_COMBOBOX_DEFAULTS.message : message
		try {
			context.own(this)
			const owner = VeneerCombobox.#controls.get(control)
			if (owner && !owner.destroyed)
				throw new VeneerError('The native select already has a live combobox', {
					code: 'COMBOBOX_CONTROL',
				})
			VeneerCombobox.#controls.set(control, this)
			const remote = bindListboxQuery<VeneerComboboxEventMap>(
				element,
				VENEER_COMBOBOX_EVENTS,
				resolved.on,
				(fault) => buildVeneerError(fault, 'VeneerCombobox', 'COMBOBOX_OPTIONS'),
			)
			this.#unbind = remote.unbind
			const { input } = anatomy
			const document = element.ownerDocument
			const listenerOptions = { signal: this.#lifetime.signal }
			// Bound before the listbox's keys, so Enter settles typed text and an arrow records whether
			// the list was closed before the listbox acts on the key.
			input.addEventListener('keydown', (event) => this.#prepare(event), listenerOptions)
			// Bound before the listbox's press, so it finds the whole list open over the chosen label and
			// asks a source for typed text alone.
			input.addEventListener('click', () => this.#press(), listenerOptions)
			// Autofill and scripts write a select and dispatch its own events, which no mutation reports.
			control.addEventListener('change', () => this.#reflect(false), listenerOptions)
			// The browser restores the select of a page it loads again after this engine is built.
			realm.addEventListener('pageshow', () => this.#reflect(false), listenerOptions)
			control.addEventListener(
				'focus',
				() => {
					if (!input.disabled) input.focus()
				},
				listenerOptions,
			)
			element.addEventListener('focusout', (event) => this.#leave(event), listenerOptions)
			document.addEventListener('reset', (event) => this.#schedule(event), {
				capture: true,
				signal: this.#lifetime.signal,
			})
			// The form writes its words by `setCustomValidity()`, which no mutation reports.
			element.getRootNode().addEventListener(
				VENEER_FORM_EVENTS.render,
				(event) => {
					if (control.form !== null && event.target === control.form) this.#constrain()
				},
				listenerOptions,
			)
			// Rendered and observed first, so same-turn select writes reach the listbox before aria-busy clears.
			this.#render()
			this.#observer = new realm.MutationObserver((records) => this.#observe(records))
			this.#observer.observe(control, {
				subtree: true,
				childList: true,
				characterData: true,
				attributes: true,
				attributeOldValue: true,
				attributeFilter: [
					'aria-invalid',
					'aria-describedby',
					'required',
					'disabled',
					'aria-readonly',
					'class',
					'label',
					'selected',
					'value',
					'hidden',
					ATTRIBUTE_NAMES.veneer.listbox.pinned,
					ATTRIBUTE_NAMES.veneer.listbox.aside,
					ATTRIBUTE_NAMES.veneer.listbox.keywords,
				],
			})
			this.#listbox = new VeneerListbox(anatomy, {
				query: remote.query,
				automatic: true,
				pressable: true,
				min,
				describe: resolved.describe,
				state: (state) => {
					emitVeneerEvent(element, VENEER_COMBOBOX_EVENTS.state, state, false)
				},
				select: (option, by) => {
					this.#commit(option, by)
				},
			})
			input.addEventListener('keydown', () => this.#reveal(), listenerOptions)
			input.addEventListener('click', () => this.#close(), listenerOptions)
			// Every option matches a blank query, so the listbox's first match is no choice a Tab or an
			// Enter would commit; these listeners run after the listbox's own filter.
			realm.addEventListener(
				'input',
				(event) => {
					if (event.target === input) this.#blank()
				},
				listenerOptions,
			)
			// Created after the listbox's own observers, so it runs after the answer's first row leads.
			this.#answers = new realm.MutationObserver((records) => {
				if (element.getAttribute('aria-busy') === 'true') return
				if (!records.some(({ oldValue }) => oldValue === 'true')) return
				// A pinned row stays active, because a person can move to it before the answer.
				if (this.current?.hasAttribute(ATTRIBUTE_NAMES.veneer.listbox.pinned)) return
				if (input.value.trim() === '') this.#blank()
				else if (input.value === this.#text) this.#choose()
			})
			this.#answers.observe(element, {
				attributes: true,
				attributeFilter: ['aria-busy'],
				attributeOldValue: true,
			})
			this.#set(input, 'hidden', null)
			this.#set(input, 'required', null)
			// Chromium puts a scrollable element without a tabindex in the Tab order, so an open frame
			// that overflows would take Tab's focus from the input and keep it inside the host.
			this.#set(anatomy.frame, 'tabindex', '-1')
			this.#set(control, 'tabindex', '-1')
			this.#set(control, 'aria-hidden', 'true')
			this.#mark(control, CLASS_NAMES.bootstrap.components.visually.hidden.base, true)
			this.#label()
			this.#mirror()
			this.#reflect(true)
			this.#observer.takeRecords()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the composed listbox controller, absent during initialization and after cleanup. The parent owns its lifetime and destroys it during teardown; the DOM listbox remains a separate value. */
	get choices(): VeneerListboxInterface | undefined {
		return this.#listbox
	}

	/** Returns the combobox host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the text-like input the person types into. */
	get input(): HTMLInputElement {
		return this.#anatomy.input
	}
	/** Returns the borrowed native select that holds the value. */
	get control(): HTMLSelectElement {
		return this.#control
	}
	/** Returns the `[role="listbox"]` element the engine renders the select's options into. */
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
	/** Returns the select's value, an empty string when no option with a value is chosen. */
	get value(): string {
		return this.#control.value
	}
	/** Returns the rendered option of the select's chosen option, absent when the chosen option has an empty value or none is chosen. */
	get option(): HTMLElement | undefined {
		return this.#current() === undefined ? undefined : this.#chosen()
	}

	/**
	 * Opens the popup over every option with the chosen option active.
	 * @returns True if the popup opened; false when it already shows or the field is unavailable.
	 */
	show(): boolean {
		if (this.destroyed || this.#busy || !this.#listbox || this.#listbox.shown) return false
		return this.#open()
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
	 * @param option - Enabled rendered option of this field's listbox.
	 * @returns True if the option was committed; false when the field is disabled or read-only, the option is refused, or the select event is prevented.
	 */
	select(option: HTMLElement): boolean {
		return this.#commit(option, 'api')
	}

	/** Renders the select's options again and writes its chosen option into the field, clearing a refusal. */
	refresh(): void {
		if (this.destroyed || this.#busy) return
		this.#render()
		this.#mirror()
		this.#reflect(true)
	}

	/** Empties the field, chooses the select's empty-value option or none, and clears a refusal; leaves the value unchanged and closes an open list when the field is disabled or read-only. */
	clear(): void {
		this.#clear('api')
	}

	/** Removes the rendered options, restores the select and the input, and releases the listbox, hooks, and registry entry; the select keeps its value. */
	destroy(): void {
		if (this.destroyed) return
		// A construction refused before it claimed the select leaves the live owner's refusal alone.
		const owner = VeneerCombobox.#controls.get(this.#control) === this
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => this.#answers?.disconnect(),
			() => {
				this.#observer = undefined
				this.#answers = undefined
			},
			() => {
				for (const timer of this.#rereads) clearTimeout(timer)
			},
			() => this.#rereads.clear(),
			() => this.#listbox?.destroy(),
			() => {
				this.#listbox = undefined
			},
			...this.#nodes.map((node) => () => node.remove()),
			() => {
				this.#nodes = []
				this.#options = []
			},
			() => {
				if (owner) this.#release()
			},
			() => restoreVeneerProperties(this.#projections),
			() => {
				this.#projections = []
			},
			() => {
				if (owner) VeneerCombobox.#controls.delete(this.#control)
			},
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#set(element: HTMLElement, name: string, value: string | null): void {
		if (this.destroyed || element.getAttribute(name) === value) return
		this.#projections = projectVeneerProperty(this.#projections, element, name, value, 'attribute')
	}

	#mark(element: HTMLElement, name: string, active: boolean): void {
		if (this.destroyed) return
		this.#projections = projectVeneerProperty(
			this.#projections,
			element,
			name,
			active ? '' : null,
			'class',
		)
	}

	#label(): void {
		const { input } = this.#anatomy
		if (
			(input.getAttribute('aria-label')?.trim() ?? '') !== '' ||
			(input.getAttribute('aria-labelledby')?.trim() ?? '') !== '' ||
			(input.labels?.length ?? 0) > 0
		)
			return
		const labels = Array.from(this.#control.labels)
		if (labels.length === 0) return
		for (const label of labels)
			if (!label.id) this.#set(label, 'id', generateId(label.ownerDocument, 'vn-combobox-label-'))
		this.#set(input, 'aria-labelledby', labels.map(({ id }) => id).join(' '))
	}

	#render(): void {
		// A remote list stays open, and its active option follows its value into the rendered rows.
		if (this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.filter) !== 'none')
			this.#listbox?.hide()
		for (const node of this.#nodes) node.remove()
		const document = this.#element.ownerDocument
		const nodes: HTMLElement[] = []
		const options: HTMLElement[] = []
		for (const child of this.#control.children) {
			if (isHTMLOptionElement(child)) {
				if (child.hidden) continue
				const option = this.#build(child, false)
				options.push(option)
				nodes.push(option)
			} else if (isHTMLOptGroupElement(child)) {
				if (child.hidden) continue
				const members = Array.from(child.children).filter(
					(member): member is HTMLOptionElement => isHTMLOptionElement(member) && !member.hidden,
				)
				if (members.length === 0) continue
				const group = document.createElement('div')
				const label = document.createElement('div')
				const { utilities } = CLASS_NAMES.bootstrap
				label.id = generateId(document, 'vn-combobox-group-')
				label.setAttribute('role', 'presentation')
				label.className = [
					CLASS_NAMES.bootstrap.components.small,
					utilities.text.uppercase,
					utilities.fw.semibold,
					utilities.font.monospace,
					utilities.text.body.secondary,
					utilities.px['3'],
					utilities.pt['2'],
					utilities.pb['1'],
				].join(' ')
				label.textContent = child.label
				group.setAttribute('role', 'group')
				group.setAttribute('aria-labelledby', label.id)
				group.append(label)
				for (const member of members) {
					const option = this.#build(member, child.disabled)
					option.classList.add(utilities.ps['4'])
					options.push(option)
					group.append(option)
				}
				nodes.push(group)
			}
		}
		this.#anatomy.listbox.append(...nodes)
		this.#nodes = Object.freeze(nodes)
		this.#options = Object.freeze(options)
		this.#check()
	}

	#build(source: HTMLOptionElement, disabled: boolean): HTMLElement {
		const document = this.#element.ownerDocument
		const option = document.createElement('div')
		option.setAttribute('role', 'option')
		option.className = CLASS_NAMES.bootstrap.components.dropdown.item.base
		option.setAttribute(ATTRIBUTE_NAMES.veneer.listbox.value, source.value)
		const rich = source.childElementCount > 0
		const content = rich
			? Array.from(source.childNodes, (node) => node.cloneNode(true))
			: [source.label]
		if (source.value === '') {
			// An aside matches no query, so an option that chooses nothing answers no search.
			const aside = document.createElement('span')
			aside.setAttribute(ATTRIBUTE_NAMES.veneer.listbox.aside, '')
			aside.append(...content)
			option.append(aside)
		} else option.append(...content)
		if (rich || source.value === '')
			option.setAttribute(ATTRIBUTE_NAMES.veneer.listbox.label, this.#name(source))
		if (disabled || source.disabled) option.setAttribute('aria-disabled', 'true')
		const { pinned, keywords } = ATTRIBUTE_NAMES.veneer.listbox
		for (const name of [pinned, keywords]) {
			const text = source.getAttribute(name)
			if (text !== null) option.setAttribute(name, text)
		}
		this.#sources.set(option, source)
		return option
	}

	// Names an option by its `label` attribute, or by its text outside its asides, which only
	// describe it. An option that holds no element has no aside.
	#name(source: HTMLOptionElement): string {
		const copy = source.cloneNode(true)
		if (source.childElementCount === 0 || source.getAttribute('label') || !isHTMLElement(copy))
			return source.label
		for (const aside of copy.querySelectorAll(`[${ATTRIBUTE_NAMES.veneer.listbox.aside}]`))
			aside.remove()
		return copy.textContent.replace(/\s+/gu, ' ').trim()
	}

	#mirror(): void {
		const { input } = this.#anatomy
		const control = this.#control
		const invalid = CLASS_NAMES.bootstrap.components.is.invalid
		const readOnly = control.getAttribute('aria-readonly') === 'true'
		const disabled = control.matches(':disabled')
		this.#set(input, 'aria-invalid', this.#refused ? 'true' : control.getAttribute('aria-invalid'))
		this.#set(input, 'aria-describedby', control.getAttribute('aria-describedby'))
		this.#set(input, 'aria-required', control.required ? 'true' : null)
		this.#set(input, 'disabled', disabled ? '' : null)
		if (readOnly) {
			if (!input.hasAttribute('readonly')) this.#set(input, 'readonly', '')
		} else if (
			this.#projections.some(
				(entry) =>
					entry.element === input &&
					entry.name === 'readonly' &&
					entry.category === 'attribute' &&
					entry.projected.value !== null,
			)
		)
			this.#set(input, 'readonly', null)
		if (disabled || readOnly) this.#listbox?.hide()
		this.#mark(input, invalid, this.#refused || control.classList.contains(invalid))
		this.#constrain()
	}

	#observe(records: readonly MutationRecord[]): void {
		if (this.destroyed) return
		const mirrored = [
			'aria-invalid',
			'aria-describedby',
			'required',
			'disabled',
			'aria-readonly',
			'class',
		]
		const mirror = records.filter(
			(record) =>
				record.target === this.#control &&
				record.type === 'attributes' &&
				mirrored.includes(record.attributeName ?? ''),
		)
		const other = records.filter((record) => !mirror.includes(record))
		if (other.length > 0) {
			const changed = other.some(
				(record) =>
					record.type !== 'attributes' ||
					!isRealmElement(record.target) ||
					record.attributeName === null ||
					record.target.getAttribute(record.attributeName) !== record.oldValue,
			)
			if (changed) {
				// The first options of an open list take the place of the row that asked for text.
				const first =
					this.#min > 0 &&
					!this.#locked() &&
					this.#listbox?.count === 0 &&
					!this.#listbox.failed &&
					this.input.value === this.#text
				this.#render()
				if (first) this.#present()
			} else this.#check()
			if (!(
				!this.#locked() &&
				this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.listbox.filter) === 'none' &&
				this.input.ownerDocument.activeElement === this.input
			))
				this.#reflect(false)
			else this.#constrain()
		}
		if (mirror.length > 0) this.#mirror()
	}

	#current(): VeneerListboxOption | undefined {
		const control = this.#control
		const chosen = control.options.item(control.selectedIndex)
		return chosen === null || chosen.value === ''
			? undefined
			: Object.freeze({ value: chosen.value, label: this.#name(chosen) })
	}

	#chosen(): HTMLElement | undefined {
		const control = this.#control
		const source = control.options.item(control.selectedIndex)
		return source === null
			? undefined
			: this.#options.find((option) => this.#sources.get(option) === source)
	}

	// The options are this engine's own nodes, so their mark needs no projection to restore.
	#check(): void {
		const chosen = this.#chosen()
		for (const option of this.#options)
			option.toggleAttribute(ATTRIBUTE_NAMES.veneer.combobox.chosen, option === chosen)
	}

	#write(text: string): void {
		this.#text = text
		const { input } = this.#anatomy
		if (input.value !== text) input.value = text
		this.#check()
	}

	#reflect(force: boolean): void {
		if (this.destroyed || this.#busy) return
		const value = this.#control.value
		const text = this.#current()?.label ?? ''
		if (force || value !== this.#value) {
			this.#value = value
			// Collapsing ends a remote query for typed text the reread discards.
			if (this.#anatomy.input.value !== text) this.#listbox?.hide()
			this.#write(text)
			this.#release()
		} else {
			if (text !== this.#text && this.#anatomy.input.value === this.#text) this.#write(text)
			this.#constrain()
		}
	}

	#schedule(event: Event): void {
		if (this.destroyed || event.target !== this.#control.form) return
		// A native reset writes the controls after its event's dispatch, so the reread waits a task;
		// a reset a listener cancels leaves the field as it stands.
		const text = this.#anatomy.input.value
		const timer = setTimeout(() => {
			this.#rereads.delete(timer)
			if (this.#stale(event, text)) this.#reflect(true)
		})
		this.#rereads.add(timer)
	}

	// A form binding prevents the reset and writes the defaults itself, so the controls tell.
	#stale(event: Event, text: string): boolean {
		const { value, defaultValue } = this.#anatomy.input
		return (
			!event.defaultPrevented ||
			(value !== text && value === defaultValue) ||
			this.#control.value !== this.#value
		)
	}

	#refuse(by: VeneerListboxSelection['by']): void {
		const { input } = this.#anatomy
		this.#constraint = undefined
		input.setCustomValidity(this.#message)
		this.#control.setCustomValidity(this.#message)
		this.#refused = true
		this.#mirror()
		const refusal: VeneerComboboxRefusal = { text: input.value, by }
		emitVeneerEvent(this.#element, VENEER_COMBOBOX_EVENTS.refuse, refusal, false)
	}

	#release(): void {
		if (this.#refused) {
			for (const element of [this.#anatomy.input, this.#control])
				if (
					element.validity.customError &&
					// An element barred from validation reports no message, so the refusal says whose stands.
					(!element.willValidate || element.validationMessage === this.#message)
				)
					element.setCustomValidity('')
			this.#refused = false
			this.#mirror()
			return
		}
		if (this.destroyed) {
			this.#clearConstraint()
			return
		}
		this.#constrain()
	}

	#constrain(): void {
		if (this.destroyed || this.#refused) return
		const { input } = this.#anatomy
		const { control } = this
		if (control.willValidate && control.validity.valueMissing) {
			const message = control.validationMessage
			this.#constraint = message
			if (!input.validity.customError || input.validationMessage !== message)
				input.setCustomValidity(message)
			return
		}
		this.#clearConstraint()
	}

	#clearConstraint(): void {
		const { input } = this.#anatomy
		if (
			this.#constraint !== undefined &&
			input.validity.customError &&
			// An element barred from validation reports no message, so the held wording says whose stands.
			(!input.willValidate || input.validationMessage === this.#constraint)
		)
			input.setCustomValidity('')
		this.#constraint = undefined
	}

	#dispatch(): boolean {
		const realm = this.#element.ownerDocument.defaultView ?? window
		this.#control.dispatchEvent(new realm.Event('input', { bubbles: true }))
		if (this.destroyed) return false
		this.#control.dispatchEvent(new realm.Event('change', { bubbles: true }))
		return !this.destroyed
	}

	#change(
		from: VeneerListboxOption | undefined,
		by: VeneerListboxSelection['by'],
	): VeneerComboboxChange {
		const to = this.#current()
		return Object.freeze({ ...(from ? { from } : {}), ...(to ? { to } : {}), by })
	}

	#open(): boolean {
		const listbox = this.#listbox
		if (!listbox || this.#locked()) return false
		if (!listbox.shown) this.#pass()
		if (!listbox.shown && !listbox.show()) return false
		this.#present()
		return true
	}

	#present(): void {
		const listbox = this.#listbox
		if (!listbox?.shown) return
		this.#list()
		this.#check()
		this.#choose()
	}

	// Lists every option for an opening. A select with no option of a value has none to list, so its
	// field waits for the least text.
	#list(): void {
		const listbox = this.#listbox
		// A failure stands for the field's own text, and a blank filter would show the rows it hides.
		if (!listbox || listbox.failed) return
		listbox.filter(
			this.#options.some((option) => (this.#sources.get(option)?.value ?? '') !== '')
				? undefined
				: this.#anatomy.input.value,
		)
	}

	// Lists every option ahead of an opening, which the least count would keep from it.
	#pass(): void {
		if (this.#min > 0 && !this.#locked()) this.#list()
	}

	#choose(): void {
		const listbox = this.#listbox
		if (this.destroyed || !listbox?.shown) return
		const chosen = this.#chosen()
		if (!(chosen && listbox.activate(chosen)) && listbox.current !== chosen)
			listbox.activate(undefined)
	}

	// Toggles the whole list over the chosen label. The listbox's own press opens the matches of typed
	// text, except over blank text, whose first option is no choice.
	#press(): void {
		const listbox = this.#listbox
		const { input } = this.#anatomy
		if (this.#busy || !listbox) return
		const kept = input.value === this.#text
		this.#closeDue = kept && listbox.shown
		if (kept) {
			if (!this.#closeDue && this.#open()) input.select()
		} else if (input.value.trim() === '') {
			this.#pass()
			if (listbox.show()) listbox.activate(undefined)
		}
	}

	#close(): void {
		if (!this.#closeDue) return
		this.#closeDue = false
		this.#listbox?.hide()
	}

	#prepare(event: KeyboardEvent): void {
		const listbox = this.#listbox
		if (
			this.destroyed ||
			!listbox ||
			event.defaultPrevented ||
			event.isComposing ||
			// Safari sends the key that ends a composition after it, with this code alone.
			event.keyCode === 229 ||
			event.ctrlKey ||
			event.metaKey
		)
			return
		if (event.key === 'Enter') {
			// The listbox commits no active option while a request is pending, so the text settles. A held
			// Enter settles it one time.
			const busy = this.#element.getAttribute('aria-busy') === 'true'
			if (!event.altKey && !event.repeat && !(listbox.shown && listbox.current && !busy))
				this.#settle('keyboard')
		} else if (event.key === 'Escape') {
			// The listbox answers Escape on an open list; changed text answers the next press of the key.
			if (listbox.shown || this.#anatomy.input.value === this.#text) return
			event.preventDefault()
			event.stopPropagation()
			if (!event.repeat) this.#reflect(true)
		} else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !event.shiftKey) {
			const { value } = this.#anatomy.input
			this.#reopenDue = !listbox.shown && !this.#locked() && value === this.#text
			const blank = !listbox.shown && value.trim() === ''
			// Alt+ArrowUp opens no list.
			if ((this.#reopenDue || blank) && !(event.altKey && event.key === 'ArrowUp')) this.#pass()
		}
	}

	#blank(): void {
		const listbox = this.#listbox
		if (!this.destroyed && listbox?.shown && this.#anatomy.input.value.trim() === '')
			listbox.activate(undefined)
	}

	#reveal(): void {
		if (!this.#reopenDue) return
		this.#reopenDue = false
		this.#present()
	}

	#leave(event: Event): void {
		if (this.destroyed || !isRealmFocusEvent(event)) return
		const next = event.relatedTarget
		if (isRealmNode(next) && this.#element.contains(next)) return
		this.#settle('blur')
	}

	#settle(by: VeneerListboxSelection['by']): void {
		const text = this.#anatomy.input.value
		if (this.destroyed || this.#busy) return
		if (text === this.#text) {
			this.#release()
			return
		}
		// Typed text that a lock overtakes is no choice to refuse, because nobody can correct it.
		if (this.#locked()) {
			this.#reflect(true)
			return
		}
		const query = computeFold(text.replace(/\s+/gu, ' ').trim()).text
		const candidates = this.#options.filter(
			(option) => option.getAttribute('aria-disabled') !== 'true',
		)
		if (query === '') {
			const empty = candidates.find((option) => this.#sources.get(option)?.value === '')
			if (empty === undefined) {
				this.#clear(by)
				return
			}
			if (this.#commit(empty, by)) return
		} else {
			const matches = candidates.filter((option) => matchesListboxLabel(option, text))
			const match = matches[0]
			if (matches.length === 1 && match && this.#commit(match, by)) return
		}
		if (!this.destroyed) this.#refuse(by)
	}

	#locked(): boolean {
		// The select is read too, because the input mirrors it one step later.
		return (
			this.#control.matches(':disabled') ||
			this.#control.getAttribute('aria-readonly') === 'true' ||
			this.input.matches(':disabled') ||
			this.input.readOnly
		)
	}

	#clear(by: VeneerListboxSelection['by']): void {
		const listbox = this.#listbox
		if (this.destroyed || this.#busy || !listbox) return
		if (this.#locked()) {
			listbox.hide()
			return
		}
		this.#busy = true
		try {
			const control = this.#control
			const from = this.#current()
			const before = control.value
			const empty = Array.from(control.options).find((option) => option.value === '')
			if (empty) empty.selected = true
			else control.selectedIndex = -1
			this.#value = control.value
			const changed = control.value !== before
			if (changed && !this.#dispatch()) return
			this.#write('')
			this.#release()
			listbox.hide()
			this.#busy = false
			if (changed)
				emitVeneerEvent(this.#element, VENEER_COMBOBOX_EVENTS.change, this.#change(from, by), false)
		} finally {
			this.#busy = false
		}
	}

	#commit(option: HTMLElement, by: VeneerListboxSelection['by']): boolean {
		const listbox = this.#listbox
		const source = this.#sources.get(option)
		const control = this.#control
		if (
			this.#busy ||
			this.destroyed ||
			!listbox ||
			this.#locked() ||
			source === undefined ||
			!this.#options.includes(option) ||
			!control.contains(source) ||
			option.getAttribute('aria-disabled') === 'true'
		)
			return false
		this.#busy = true
		try {
			const { value, label } = readListboxOption(option)
			const selection: VeneerListboxSelection = Object.freeze({ option, value, label, by })
			if (
				emitVeneerEvent(this.#element, VENEER_COMBOBOX_EVENTS.select, selection, true)
					.defaultPrevented ||
				this.destroyed
			)
				return false
			const from = this.#current()
			const before = control.value
			source.selected = true
			this.#value = control.value
			const changed = control.value !== before
			if (changed && !this.#dispatch()) return false
			this.#write(this.#current()?.label ?? '')
			this.#release()
			listbox.hide()
			this.#busy = false
			if (changed)
				emitVeneerEvent(this.#element, VENEER_COMBOBOX_EVENTS.change, this.#change(from, by), false)
			return !this.destroyed
		} finally {
			this.#busy = false
		}
	}
}
