import type { FormControl } from '@orkestrel/form/browser'
import type {
	ComponentContext,
	VeneerFormInterface,
	VeneerWizardInterface,
	VeneerWizardNotice,
	VeneerWizardOptions,
	VeneerWizardEventMap,
	VeneerWizardDescribeHandler,
	VeneerHoldInterface,
} from './types.js'
import { attempt, isString, optionalOption, resolveOptions } from '@orkestrel/contract'
import { isFormControl } from '@orkestrel/form/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { VENEER_WIZARD_EVENTS } from './constants.js'
import {
	bindEventMap,
	describeWizardNotice,
	emitVeneerEvent,
	writeText,
	buildVeneerError,
} from './helpers.js'
import {
	isHTMLButtonElement,
	isHTMLInputElement,
	isRealmElement,
	isRealmNode,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'
import { VeneerHold } from './VeneerHold.js'

/** Shows one step of a form at a time, checks a step before a move forward, and holds the submit until the last one. */
export class VeneerWizard implements VeneerWizardInterface {
	// The steps each invoker command moves by.
	static #commands: ReadonlyMap<string, number> = new Map([
		['--previous', -1],
		['--next', 1],
	])
	#element: HTMLFormElement
	#context: ComponentContext<VeneerWizardInterface>
	#forms: ComponentContext<VeneerFormInterface>
	#options: VeneerWizardOptions
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	#steps: readonly HTMLFieldSetElement[]
	#markers: readonly HTMLElement[]
	#words: readonly HTMLElement[]
	#status: HTMLElement | null
	#authored: readonly ChildNode[]
	#step: HTMLFieldSetElement
	#moves = 0

	/**
	 * Registers a form and shows its first step.
	 * @param element - Form whose `fieldset` steps carry `data-vn-wizard-step`, with an optional `data-vn-wizard-markers` list and an optional `data-vn-wizard-status` line.
	 * @param context - Registry ownership for this component kind.
	 * @param forms - Form lookup from the originating registry, read at each refusal so that a live `VeneerForm` shows its own feedback.
	 * @param options - Wording and initial hooks.
	 * @throws Thrown for a form without a step, a step that is no `fieldset` or holds no `legend`, a count of markers that differs from the steps, or a marker without a button: VeneerError with code WIZARD_ANATOMY.
	 */
	constructor(
		element: HTMLFormElement,
		context: ComponentContext<VeneerWizardInterface>,
		forms: ComponentContext<VeneerFormInterface>,
		options: VeneerWizardOptions = {},
	) {
		const names = ATTRIBUTE_NAMES.veneer.wizard
		const steps = [...element.querySelectorAll<HTMLFieldSetElement>(`fieldset[${names.step}]`)]
		const [first] = steps
		const headings = steps.flatMap((step) => this.#heading(step) ?? [])
		const list = element.querySelector(`[${names.markers}]`)
		const markers = [...(list?.querySelectorAll<HTMLElement>(':scope > *') ?? [])]
		const buttons = markers.flatMap((marker) => marker.querySelector('button') ?? [])
		if (
			first === undefined ||
			steps.length !== element.querySelectorAll(`[${names.step}]`).length ||
			headings.length !== steps.length ||
			(list !== null && (markers.length !== steps.length || buttons.length !== steps.length))
		)
			throw new VeneerError(
				'The wizard requires a fieldset with a legend for each step, and a button in one marker for each step',
				{ code: 'WIZARD_ANATOMY', context: { steps: steps.length, markers: markers.length } },
			)
		this.#element = element
		this.#context = context
		this.#forms = forms
		this.#options = resolveOptions(
			options,
			{
				describe: optionalOption(isComponentHandler<VeneerWizardDescribeHandler>),
				on: optionalOption(isComponentHooks<VeneerWizardEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerWizard', 'WIZARD_OPTIONS') },
		)
		this.#steps = steps
		this.#markers = markers
		this.#words = markers.map(() => {
			const word = element.ownerDocument.createElement('span')
			word.classList.add(CLASS_NAMES.bootstrap.components.visually.hidden.base)
			return word
		})
		this.#status = element.querySelector<HTMLElement>(`[${names.status}]`)
		this.#authored = [...(this.#status?.childNodes ?? [])]
		this.#step = first
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_WIZARD_EVENTS, this.#options.on)
			const listenerOptions = { signal: this.#lifetime.signal }
			element.addEventListener('command', (event) => this.#invoke(event), listenerOptions)
			element.addEventListener('click', (event) => this.#press(event), listenerOptions)
			// A submit button outside the form can name it by its `form` attribute.
			element.ownerDocument.addEventListener(
				'click',
				(event) => {
					if (isRealmNode(event.target) && !element.contains(event.target)) this.#press(event)
				},
				listenerOptions,
			)
			for (const step of steps) this.#hold.attributes.acquire(step, 'hidden')
			for (const marker of markers) this.#hold.attributes.acquire(marker, 'aria-current')
			for (const button of buttons) {
				for (const name of ['disabled', 'type']) this.#hold.attributes.acquire(button, name)
				// A button without a `type` submits, and Enter in a field presses the first one of the form.
				button.type = 'button'
			}
			for (const heading of headings) {
				this.#hold.attributes.acquire(heading, 'tabindex')
				if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
			}
			this.#write()
			const text = this.#describe('step', first)
			// The same words a page authored stay as they are, so a load speaks nothing twice.
			if (this.#status !== null) writeText(this.#status, text)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the form. */
	get element(): HTMLFormElement {
		return this.#element
	}

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the step that shows. */
	get step(): HTMLFieldSetElement {
		return this.#step
	}

	/**
	 * Moves to a step through the cancelable `show` event. A move back checks nothing; a move forward
	 * checks the step that shows, and stops at the first step on the way that holds a refused field.
	 * @param step - Step of this form to show.
	 * @returns True if that step shows after the call; false when a check refuses, the `show` event is prevented, or the form holds no such step.
	 */
	show(step: HTMLFieldSetElement): boolean {
		const target = this.#steps.indexOf(step)
		if (this.destroyed || target < 0) return false
		const place = this.#steps.indexOf(this.#step)
		if (target === place) return true
		if (target < place) return this.#move(step)
		if (this.#refuse()) return this.#shows(step)
		const open = this.#steps
			.slice(place + 1, target)
			.find((entry) => this.#refused(entry).length > 0)
		this.#move(open ?? step)
		return this.#shows(step)
	}

	/** Shows every step again, restores the authored markup, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#unbind?.()
		for (const word of this.#words) word.remove()
		this.#hold.release()
		this.#status?.replaceChildren(...this.#authored)
		this.#context.release(this)
	}

	#heading(step: HTMLFieldSetElement): HTMLLegendElement | null {
		return step.querySelector<HTMLLegendElement>(':scope > legend')
	}

	#describe(reason: VeneerWizardNotice['reason'], step: HTMLFieldSetElement, count = 0): string {
		return (this.#options.describe ?? describeWizardNotice)({
			reason,
			label: this.#heading(step)?.textContent.trim() ?? '',
			position: this.#steps.indexOf(step) + 1,
			total: this.#steps.length,
			refused: count,
		})
	}

	// Reads the fields of a step that its check refuses, a set of radios as its first one and a combobox
	// as its select, because the select carries the name.
	#refused(step: HTMLFieldSetElement): readonly FormControl[] {
		return [...this.#element.elements]
			.filter(isFormControl)
			.filter(
				(control) => step.contains(control) && control.willValidate && !control.validity.valid,
			)
			.filter(
				(control, index, controls) =>
					control.type !== 'radio' ||
					controls.findIndex(({ name, type }) => type === 'radio' && name === control.name) ===
						index,
			)
			.filter((control, _index, controls) => {
				const host = control.closest(`[${ATTRIBUTE_NAMES.veneer.combobox.host}]`)
				return (
					host === null ||
					control.localName === 'select' ||
					!controls.some((other) => other.localName === 'select' && host.contains(other))
				)
			})
	}

	// Marks the refused fields of the step that shows, says their count, and focuses the first.
	#refuse(): boolean {
		const step = this.#step
		const refused = this.#refused(step)
		const [first] = refused
		if (first === undefined) return false
		const form = this.#forms.component(this.#element)?.document
		const bound = refused.filter(
			({ name }) => form?.status === 'editing' && form.field(name) !== undefined,
		)
		for (const { name } of bound) form?.touch(name)
		// Bootstrap's class marks every field of the step, so it stands in where no form document does.
		const { validated } = CLASS_NAMES.bootstrap.components.was
		this.#hold.classes.acquire(step, validated)
		step.classList.toggle(validated, bound.length < refused.length)
		// The browser's own check reports each refused field, so a page hears it through `invalid`.
		for (const control of refused) control.checkValidity()
		if (this.destroyed || this.#step !== step) return true
		if (this.#status !== null)
			this.#status.textContent = this.#describe('refusal', step, refused.length)
		first.focus()
		return true
	}

	#move(step: HTMLFieldSetElement): boolean {
		const from = this.#step
		const moves = this.#moves
		const detail = Object.freeze({ from, to: step })
		const proposal = emitVeneerEvent(this.#element, VENEER_WIZARD_EVENTS.show, detail, true)
		// A handler that moved, even away and back, or destroyed settled the step itself.
		if (proposal.defaultPrevented || this.destroyed || this.#moves !== moves)
			return this.#shows(step)
		from.classList.remove(CLASS_NAMES.bootstrap.components.was.validated)
		this.#step = step
		this.#moves += 1
		this.#write()
		if (this.#status !== null) this.#status.textContent = this.#describe('step', step)
		this.#heading(step)?.focus()
		// A focus handler can move or destroy too, and its own report stands.
		if (this.destroyed || this.#moves !== moves + 1) return this.#shows(step)
		emitVeneerEvent(this.#element, VENEER_WIZARD_EVENTS.change, detail, false)
		return this.#shows(step)
	}

	#shows(step: HTMLFieldSetElement): boolean {
		return !this.destroyed && this.#step === step
	}

	// Shows the current step alone, and gives each marker its mark, its button, and its word.
	#write(): void {
		const place = this.#steps.indexOf(this.#step)
		for (const [index, step] of this.#steps.entries()) {
			step.hidden = index !== place
			const marker = this.#markers[index]
			const button = marker?.querySelector('button')
			const word = this.#words[index]
			if (!marker || !button || !word) continue
			if (index === place) marker.setAttribute('aria-current', 'step')
			else marker.removeAttribute('aria-current')
			button.disabled = index >= place
			if (index >= place) word.remove()
			else {
				word.textContent = ` ${this.#describe('completed', step)}`
				button.append(word)
			}
		}
	}

	#shift(count: number): void {
		const step = this.#steps[this.#steps.indexOf(this.#step) + count]
		if (step !== undefined) this.show(step)
	}

	#invoke(event: Event): void {
		const command = 'command' in event && isString(event.command) ? event.command : ''
		const count = VeneerWizard.#commands.get(command)
		if (count !== undefined) this.#shift(count)
	}

	#press(event: MouseEvent): void {
		const button = isRealmElement(event.target) ? event.target.closest('button, input') : null
		if (event.defaultPrevented || button === null) return
		const finished = this.#steps[this.#markers.findIndex((marker) => marker.contains(button))]
		if (finished !== undefined) this.show(finished)
		else if (
			(isHTMLButtonElement(button) || isHTMLInputElement(button)) &&
			button.form === this.#element &&
			['submit', 'image'].includes(button.type) &&
			!button.formNoValidate
		)
			this.#submit(event)
	}

	// Enter in a field presses the form's submit button, which stands in a hidden step until the last one.
	#submit(event: MouseEvent): void {
		if (this.#step !== this.#steps.at(-1)) {
			event.preventDefault()
			this.#shift(1)
			return
		}
		const open = this.#steps.find((step) => this.#refused(step).length > 0)
		// The second press of a double click sends nothing: the first one moved here, or it submitted.
		if (open === undefined && event.detail < 2) return
		event.preventDefault()
		if (open !== undefined && (open === this.#step || this.#move(open))) this.#refuse()
	}
}
