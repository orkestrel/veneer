import type {
	ComponentContext,
	VeneerEditorCommand,
	VeneerEditorEventMap,
	VeneerEditorFacts,
	VeneerEditorInterface,
	VeneerEditorLine,
	VeneerEditorOptions,
	VeneerEditorSeat,
	VeneerEditorStep,
} from './types.js'
import {
	attempt,
	defaultOption,
	literalOf,
	optionalOption,
	pickDefined,
	resolveOptions,
} from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, HIGHLIGHT_NAMES, VeneerError } from '@src/core'
import { VeneerMarkupPolicy } from './VeneerMarkupPolicy.js'
import {
	BOOTSTRAP_POPOVER_EVENTS,
	VENEER_EDITOR_COMMANDS,
	VENEER_EDITOR_DEFAULTS,
	VENEER_EDITOR_EVENTS,
	VENEER_FORM_EVENTS,
	VENEER_OVERFLOW_EVENTS,
} from './constants.js'
import {
	bindEventMap,
	buildEditorRange,
	buildVeneerError,
	cleanEditorPaste,
	cleanEditorLine,
	collectEditorLines,
	computeEditorChecks,
	computeEditorLines,
	computeEditorTasks,
	emitVeneerEvent,
	fillEditorMarkup,
	findEditorBox,
	findEditorMark,
	matchesDisabledElement,
	matchesEditorMark,
	measureEditorLine,
	isEditorAddress,
	isEditorBlock,
	readEditorLines,
	readEditorMarkup,
	readEditorSeat,
	readEditorWords,
	renderEditorLines,
	renderEditorMarkup,
	scheduleFormReset,
	wrapEditorRange,
	writeEditorBox,
} from './helpers.js'
import {
	isComponentHandler,
	isComponentHooks,
	isHTMLButtonElement,
	isHTMLElement,
	isHTMLInputElement,
	isHTMLTextAreaElement,
	isRealmElement,
} from './validators.js'
import { VeneerHold } from './VeneerHold.js'

/**
 * Edits a region as a formatted document through the editing commands of the browser, whose undo history it keeps whole.
 * @example
 * const editor = new VeneerEditor(host, context, { level: 3 })
 * editor.apply('--list')
 * editor.destroy()
 */
export class VeneerEditor implements VeneerEditorInterface {
	// The shortcuts that no browser runs by itself, by the code of the key that Shift changes.
	static #keys: ReadonlyMap<string, VeneerEditorCommand> = new Map([
		['KeyE', '--code'],
		['KeyK', '--link'],
		['Shift+Digit8', '--list'],
		['Shift+Digit7', '--ordered'],
		['Shift+Digit9', '--task'],
		['Shift+Period', '--quote'],
	])
	#element: HTMLElement
	#region: HTMLElement
	#control: HTMLTextAreaElement | undefined
	#context: ComponentContext<VeneerEditorInterface>
	#options: VeneerEditorOptions & typeof VENEER_EDITOR_DEFAULTS
	#policy: VeneerMarkupPolicy
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold = new VeneerHold()
	// The attributes of a region whose control a person cannot change.
	#lock = new VeneerHold()
	// What the control says of its state on the region, and the field of a prompt whose address the engine refused.
	#says = new VeneerHold()
	#flaw = new VeneerHold()
	// The state that the region says, as one text.
	#said = ''
	// The control failed a check of its form and nothing repaired it since.
	#refused = false
	// The text that the address of an open prompt takes, painted while the field holds the focus.
	#shade: Range | undefined
	#mutations: MutationObserver | undefined
	// The value that the last notice carried.
	#value = ''
	// The text of the control that the engine read or wrote last, which can spell the value outside the markup law.
	#text: string | undefined
	// The markup of the region after the last change that the engine read.
	#markup = ''
	// A refresh waits for the end of a composition, because the page wrote the control during it.
	#refreshDue = false
	// A reset of the form, a paint of its document, or a restore of the browser owns the text of the control, and the engine writes none until it has loaded that text.
	#reset = false
	#composition = false
	#busy = false
	// The first line of a task that a person parts, whose other parts take a box after the change.
	#parted: number | undefined
	// The last selection in the region, which a field of the page can take away.
	#seat: VeneerEditorSeat | undefined
	// The paragraph separator of the page, held while the focus stands in the region.
	#separator: string | undefined
	// Each step of a person with the count of the browser's own steps in it, because one command takes several, and a write into the control ends the browser's step at each letter.
	#steps: readonly VeneerEditorStep[] = []
	// The count of the steps that an Undo has not taken back.
	#at = 0
	// The step that the next letter joins, with the caret after its last one.
	#burst:
		| {
				readonly removes: boolean
				readonly node: Node | null
				readonly offset: number
				readonly written: boolean
		  }
		| undefined
	// The part of the page outside the region that holds the last step, because a page has one history for all of its fields.
	#other: Element | undefined
	#states: string[] = []
	// The selection of the page stood in the region, or reached into it, at the last check.
	#near = false

	/**
	 * Registers a host, writes its document under the markup law, and follows its buttons and its form.
	 * @param element - Host that holds the `data-vn-editor-region` part and can hold a `textarea` with `data-vn-editor-control`.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Heading level, transform of the markup the editor reads, and initial hooks. The level resolves the host's markup, then this record, the last winning.
	 * @throws Thrown for a host without a region, or with a control that is no `textarea`: VeneerError with code EDITOR_ANATOMY.
	 * @throws Thrown for a level outside 1 to 6, a transform that is no function, or hooks that are no record: VeneerError with code EDITOR_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerEditorInterface>,
		options: VeneerEditorOptions = {},
	) {
		const names = ATTRIBUTE_NAMES.veneer.editor
		const region = element.querySelector(`[${names.region}]`)
		const control = element.querySelector(`[${names.control}]`)
		if (!isHTMLElement(region) || (control !== null && !isHTMLTextAreaElement(control)))
			throw new VeneerError(
				'An editor requires a region part, and a control part must be a textarea',
				{ code: 'EDITOR_ANATOMY' },
			)
		this.#options = resolveOptions(
			{ ...readEditorMarkup(element), ...pickDefined(options) },
			{
				level: defaultOption(literalOf(1, 2, 3, 4, 5, 6), VENEER_EDITOR_DEFAULTS.level, {
					limit: 'a heading level from 1 to 6',
				}),
				sanitize: optionalOption(isComponentHandler<NonNullable<VeneerEditorOptions['sanitize']>>, {
					limit: 'a function',
				}),
				on: optionalOption(isComponentHooks<VeneerEditorEventMap>, { limit: 'a record of hooks' }),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerEditor', 'EDITOR_OPTIONS') },
		)
		this.#element = element
		this.#region = region
		this.#control = control ?? undefined
		this.#context = context
		this.#policy = new VeneerMarkupPolicy(this.#realm)
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_EDITOR_EVENTS, this.#options.on, (fault) =>
				buildVeneerError(fault, 'VeneerEditor', 'EDITOR_OPTIONS'),
			)
			this.#hold.attributes.acquire(region, names.empty)
			this.#value = this.#clean(this.#control?.value || region.innerHTML)
			this.#write(this.#value)
			this.#listen()
			this.#secure()
			this.#say()
			if (this.#page.activeElement === region) this.#open()
			this.#project()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the editable part. */
	get region(): HTMLElement {
		return this.#region
	}

	/** Returns the `textarea` part, absent on a host without one. */
	get control(): HTMLTextAreaElement | undefined {
		return this.#control
	}

	/** Returns the markup of the region under the markup law, an empty string without text. */
	get value(): string {
		return renderEditorMarkup(this.#region)
	}

	/** Returns the commands whose format holds the whole selection in the region. */
	get formats(): ReadonlySet<VeneerEditorCommand> {
		const range = this.destroyed ? undefined : this.#held()
		return new Set(
			range === undefined
				? []
				: VENEER_EDITOR_COMMANDS.filter((command) => this.#holds(command, this.#read(range))),
		)
	}

	/**
	 * Runs a command on the selection after a cancelable notification.
	 * @param command - Command to run.
	 * @param trigger - Button that asks for it.
	 * @returns True if the command ran; false for a refusal, a prevention, or a destroyed editor.
	 */
	apply(command: VeneerEditorCommand, trigger?: HTMLButtonElement): boolean {
		if (this.destroyed || this.#busy) return false
		this.#recover()
		if (this.destroyed || !this.#admits(command, this.#range())) return false
		const address = command === '--link' ? this.#address(trigger) : ''
		if (address === undefined) {
			this.#fault(trigger)
			return false
		}
		const detail = trigger === undefined ? { command } : { command, trigger }
		if (
			emitVeneerEvent(this.#element, VENEER_EDITOR_EVENTS.command, detail, true).defaultPrevented ||
			this.destroyed
		)
			return false
		const range = this.#range()
		if (!this.#admits(command, range)) return false
		const seat = readEditorSeat(this.#region, range)
		this.#busy = true
		this.#fade()
		if (command === '--link') this.#flaw.release()
		try {
			if (this.#page.activeElement !== this.#region) this.#region.focus({ preventScroll: true })
			this.#select(range)
			this.#states = [this.#region.innerHTML]
			this.#run(command, address, range)
			const states = this.#states
			const size = states.length - 1
			const [start = '', end = ''] = [states.at(0), states.at(-1)]
			// Steps that changed nothing together leave the history.
			if (start === end) for (const _ of states.slice(1)) this.#page.execCommand('undo')
			else this.#keep({ start, end, size, limit: size, seat })
		} finally {
			this.#busy = false
		}
		this.#settle()
		this.#dismiss(trigger)
		return true
	}

	/** Writes the value of the control into the region under the markup law, after a composition ends. */
	refresh(): void {
		if (this.destroyed || this.#busy) return
		const control = this.#control
		// A form that hears the editor's own write asks for a refresh, and nothing differs then.
		const own = control?.value === this.#value && this.#region.innerHTML === this.#markup
		this.#refreshDue = this.#composition && control !== undefined && !own
		if (this.#composition || own) return
		if (control !== undefined) {
			this.#text = control.value
			const markup = this.#clean(control.value)
			if (markup === this.value) {
				if (control.value !== markup && !this.#reset) control.value = markup
				return
			}
			this.#write(markup)
		}
		this.#settle()
	}

	/** Releases every listener, restores each projection, leaves the region and the control as the person left them, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#shut()
		this.#lifetime.abort()
		this.#mutations?.disconnect()
		this.#unbind?.()
		this.#fade()
		this.#flaw.release()
		this.#says.release()
		this.#lock.release()
		this.#hold.release()
		this.#context.release(this)
	}

	get #page(): Document {
		return this.#element.ownerDocument
	}

	get #realm(): Window & typeof globalThis {
		return this.#page.defaultView ?? window
	}

	#listen(): void {
		const region = this.#region
		const listenerOptions = { signal: this.#lifetime.signal }
		const capture = { capture: true, signal: this.#lifetime.signal }
		region.addEventListener('beforeinput', (event) => this.#guard(event), listenerOptions)
		region.addEventListener('input', (event) => this.#follow(event), listenerOptions)
		region.addEventListener('keydown', (event) => this.#key(event), listenerOptions)
		// A shortcut at a caret changes the format of the next word and moves no selection.
		region.addEventListener(
			'keyup',
			() => {
				if (this.#nears()) this.#project()
			},
			listenerOptions,
		)
		region.addEventListener('paste', (event) => this.#paste(event), listenerOptions)
		region.addEventListener('click', (event) => this.#press(event), listenerOptions)
		region.addEventListener('focusin', () => this.#open(), listenerOptions)
		region.addEventListener(
			'focusout',
			() => {
				this.#shut()
				this.#burst = undefined
			},
			listenerOptions,
		)
		region.addEventListener(
			'compositionstart',
			() => {
				this.#composition = true
			},
			listenerOptions,
		)
		region.addEventListener(
			'compositionend',
			() => {
				this.#composition = false
				if (this.#refreshDue) this.#load(this.#reset)
				else if (this.#mend()) this.#settle()
			},
			listenerOptions,
		)
		this.#element.addEventListener('command', (event) => this.#command(event), listenerOptions)
		this.#page.addEventListener('selectionchange', () => this.#move(), listenerOptions)
		// A press on a button of the host in a toolbar leaves the focus and the selection in the region.
		this.#page.addEventListener(
			'pointerdown',
			(event) => {
				const button = isRealmElement(event.target) ? event.target.closest('button') : null
				if (button?.commandForElement === this.#element && button.closest('[role="toolbar"]'))
					event.preventDefault()
			},
			listenerOptions,
		)
		this.#page.addEventListener('input', (event) => this.#hear(event), capture)
		this.#page.addEventListener('submit', (event) => this.#submit(event), capture)
		this.#page.addEventListener('reset', (event) => this.#restore(event), capture)
		// Overflow writes back the classes that a button wore before it moved.
		this.#page.addEventListener(
			VENEER_OVERFLOW_EVENTS.change,
			() => this.#project(),
			listenerOptions,
		)
		this.#page.addEventListener(
			BOOTSTRAP_POPOVER_EVENTS.inserted,
			(event) => this.#prompt(event),
			listenerOptions,
		)
		this.#page.addEventListener(
			BOOTSTRAP_POPOVER_EVENTS.hidden,
			(event) => {
				if (this.#buttons('--link').some((button) => button === event.target)) this.#fade()
			},
			listenerOptions,
		)
		this.#mutations = new this.#realm.MutationObserver(() => {
			this.#secure()
			this.#say()
			this.#project()
		})
		this.#mutations.observe(region, { attributes: true, attributeFilter: ['contenteditable'] })
		const control = this.#control
		if (control === undefined) return
		// The browser restores the control of a page it loads again after this engine is built, and a form binding paints its document into it, both with no event of the control.
		this.#realm.addEventListener('pageshow', () => this.#adopt(), listenerOptions)
		region.addEventListener('focusin', () => this.#recover(), listenerOptions)
		this.#page.addEventListener(
			VENEER_FORM_EVENTS.render,
			(event) => {
				if (event.target === control.form) this.#adopt()
			},
			listenerOptions,
		)
		control.addEventListener('invalid', (event) => this.#refuse(event), listenerOptions)
		const fieldsets = [...this.#page.querySelectorAll('fieldset')].filter((fieldset) =>
			fieldset.contains(control),
		)
		for (const target of [control, ...fieldsets])
			this.#mutations.observe(target, {
				attributes: true,
				attributeFilter: ['disabled', 'readonly', 'required', 'aria-invalid', 'class'],
			})
	}

	// Closes the region to typing while its control takes no change: a disabled one leaves the Tab order, and a read-only one stays in it.
	#secure(): void {
		const control = this.#control
		const disabled = control?.matches(':disabled') === true
		if (!disabled && control?.readOnly !== true) {
			this.#lock.release()
			return
		}
		const region = this.#region
		const states: ReadonlyArray<readonly [string, string | undefined]> = [
			['contenteditable', 'false'],
			['aria-disabled', disabled ? 'true' : undefined],
			['aria-readonly', disabled ? undefined : 'true'],
			['tabindex', disabled ? undefined : '0'],
		]
		for (const [name, value] of states) {
			this.#lock.attributes.acquire(region, name)
			if (value === undefined) region.removeAttribute(name)
			else if (region.getAttribute(name) !== value) region.setAttribute(name, value)
		}
	}

	// Says on the region what its control says: required, and invalid after a check of the form or by its own mark. The marks of the page return as the control says neither.
	#say(): void {
		const control = this.#control
		if (control === undefined) return
		const invalid = CLASS_NAMES.bootstrap.components.is.invalid
		if (control.validity.valid || !control.willValidate) this.#refused = false
		const mark = this.#refused ? 'true' : control.getAttribute('aria-invalid')
		const paints = this.#refused || control.classList.contains(invalid)
		const said = [control.required, mark, paints].join()
		if (said === this.#said) return
		this.#said = said
		this.#says.release()
		for (const [name, value] of [
			['aria-required', control.required ? 'true' : null],
			['aria-invalid', mark],
		] as const) {
			if (value === null) continue
			this.#says.attributes.acquire(this.#region, name)
			this.#region.setAttribute(name, value)
		}
		if (!paints) return
		this.#says.classes.acquire(this.#region, invalid)
		this.#region.classList.add(invalid)
	}

	// Answers a check that the control fails, whose message the browser cannot show beside a hidden control.
	#refuse(event: Event): void {
		const control = this.#control
		event.preventDefault()
		this.#refused = true
		this.#say()
		const first = [...(control?.form?.elements ?? [])].find(
			(entry) => entry.matches(':invalid') && !entry.matches('fieldset'),
		)
		if (first !== undefined && first !== control) return
		// The browser moves the focus to a later control that fails after the event, and a task follows that.
		this.#realm.setTimeout(() => {
			if (!this.destroyed) this.#region.focus()
		})
	}

	// Marks the field whose address no link takes, until its next letter.
	#fault(trigger: HTMLButtonElement | undefined): void {
		const field = this.#field(trigger)
		if (field === undefined || trigger?.value.trim()) return
		const invalid = CLASS_NAMES.bootstrap.components.is.invalid
		this.#flaw.release()
		this.#flaw.attributes.acquire(field, 'aria-invalid')
		this.#flaw.classes.acquire(field, invalid)
		field.setAttribute('aria-invalid', 'true')
		field.classList.add(invalid)
		const listenerOptions = { once: true, signal: this.#lifetime.signal }
		field.addEventListener('input', () => this.#flaw.release(), listenerOptions)
	}

	// Paints the text that a link takes, in the one entry of the page that every editor shares.
	#cast(range: Range): void {
		this.#fade()
		const registry = this.#realm.CSS.highlights
		const highlight = registry.get(HIGHLIGHT_NAMES.selection) ?? new this.#realm.Highlight()
		registry.set(HIGHLIGHT_NAMES.selection, highlight.add(range))
		this.#shade = range
	}

	#fade(): void {
		if (this.#shade === undefined) return
		const registry = this.#realm.CSS.highlights
		const highlight = registry.get(HIGHLIGHT_NAMES.selection)
		highlight?.delete(this.#shade)
		if (highlight?.size === 0) registry.delete(HIGHLIGHT_NAMES.selection)
		this.#shade = undefined
	}

	// Holds the paragraph as the block that Enter opens, which is a setting of the whole page.
	#open(): void {
		if (this.#separator !== undefined) return
		this.#separator = this.#page.queryCommandValue('defaultParagraphSeparator')
		this.#page.execCommand('defaultParagraphSeparator', false, 'p')
	}

	#shut(): void {
		if (this.#separator === undefined) return
		this.#page.execCommand('defaultParagraphSeparator', false, this.#separator)
		this.#separator = undefined
	}

	// Reads the markup of a page through the option and the markup law, in a document that runs nothing.
	#clean(html: string): string {
		return renderEditorMarkup(this.#parse(this.#options.sanitize?.(html) ?? html))
	}

	#parse(html: string): HTMLElement {
		return new DOMParser().parseFromString(this.#policy.trust(html), 'text/html').body
	}

	// Writes a document into the region, whose history ends there.
	#write(value: string): void {
		const markup = fillEditorMarkup(value)
		if (this.#region.innerHTML !== markup) this.#region.innerHTML = this.#policy.trust(markup)
		if (this.#control !== undefined && this.#control.value !== value && !this.#reset)
			this.#control.value = value
		// The browser spells the box of a task otherwise than the value does.
		this.#markup = this.#region.innerHTML
		this.#steps = []
		this.#at = 0
		this.#burst = undefined
		this.#seat = undefined
		this.#mark()
	}

	// Shows the hint of a region whose one block holds only the line of the caret.
	#mark(): void {
		const region = this.#region
		region.toggleAttribute(
			ATTRIBUTE_NAMES.veneer.editor.empty,
			(region.firstElementChild ?? region).textContent === '' &&
				region.querySelector(':scope > * + *, ul, ol, blockquote, pre') === null,
		)
	}

	// Reads the document after a change, writes a value that differs into the control, and reports it.
	#settle(): void {
		const markup = this.#region.innerHTML
		const value = this.value
		const range = this.#held()
		this.#markup = markup
		this.#seat = range === undefined ? undefined : readEditorSeat(this.#region, range)
		this.#mark()
		this.#project()
		if (value === this.#value) {
			this.#say()
			return
		}
		this.#value = value
		this.#sync()
		if (this.destroyed) return
		this.#say()
		// A listener of the control can write the document again or destroy the editor.
		if (this.#value === value && !this.destroyed)
			emitVeneerEvent(this.#element, VENEER_EDITOR_EVENTS.change, { value }, false)
	}

	// Writes the value into the control, except where the page wrote it last.
	#sync(): void {
		const control = this.#control
		if (control === undefined || this.#refreshDue || this.#reset) return
		this.#text = this.#value
		if (control.value === this.#value) return
		control.value = this.#value
		if (this.#burst !== undefined) this.#burst = { ...this.#burst, written: true }
		control.dispatchEvent(new this.#realm.InputEvent('input', { bubbles: true }))
	}

	#submit(event: SubmitEvent): void {
		const button = event.submitter
		if (!isHTMLButtonElement(button) || !this.#buttons().includes(button)) return
		event.preventDefault()
		if (matchesDisabledElement(button, true)) return
		this.#ask(button.getAttribute('command'), button)
	}

	// The browser resets the control after the event, unless a later listener prevents it without writing defaults.
	#restore(event: Event): void {
		const control = this.#control
		const form = control?.form
		if (control === undefined || form === null || event.target !== form) return
		const before = control.value
		const differs = before !== this.#value
		this.#reset = true
		// A press of a Reset button runs the microtasks before the browser resets the control, and a task after it.
		scheduleFormReset(
			form,
			event,
			this.#lifetime.signal,
			() => this.#reconcile(event, true, differs),
			() => this.#reconcile(event, control.value !== before, differs),
		)
	}

	// Loads the control where the reset wrote it, or where it differed from the text of the engine before the reset.
	#reconcile(event: Event, effective: boolean, differs: boolean): void {
		if (this.destroyed) return
		if (effective) this.#refused = false
		if (effective || differs) {
			this.#say()
			// The lawful form over the text that a binding wrote reads as an edit at the next `input` event of the form.
			this.#load(event.defaultPrevented)
		} else {
			this.#reset = false
			this.#sync()
		}
	}

	// The browser restores a control while the page loads and tells of it on `pageshow` alone, and a
	// letter or a command before that event would write over the text.
	#recover(): void {
		if (this.#page.readyState !== 'complete') this.#adopt()
	}

	// Loads a text that the control took with no event. A form renders at each letter, so a text that the engine already read costs nothing, and a reset that stands loads its own text.
	#adopt(): void {
		const text = this.#control?.value
		if (text === undefined || this.#reset) return
		if (text !== this.#value && text !== this.#text) this.#load(true)
	}

	// Reads the control into the region and, where the control keeps its text, writes nothing over it, also where a composition delays the read.
	#load(keeps: boolean): void {
		this.#reset = keeps
		try {
			this.refresh()
		} finally {
			this.#reset = keeps && this.#refreshDue
		}
	}

	#command(event: Event): void {
		const source = 'source' in event ? event.source : undefined
		if (isRealmElement(source) && matchesDisabledElement(source, true)) return
		if ('command' in event && event.target === this.#element)
			this.#ask(event.command, isHTMLButtonElement(source) ? source : undefined)
	}

	#name(value: unknown): VeneerEditorCommand | undefined {
		return VENEER_EDITOR_COMMANDS.find((command) => command === value)
	}

	#ask(name: unknown, trigger?: HTMLButtonElement): boolean {
		const command = this.#name(name)
		return command !== undefined && this.apply(command, trigger)
	}

	// Takes the two formats of the browser's own shortcuts, and refuses each one outside the markup law.
	#guard(event: InputEvent): void {
		this.#recover()
		this.#track()
		if (this.#burst === undefined) this.#markup = this.#region.innerHTML
		this.#parted = undefined
		if (event.defaultPrevented) return
		if (event.inputType === 'insertFromPaste') event.preventDefault()
		if (['insertParagraph', 'deleteContentBackward'].includes(event.inputType)) this.#part(event)
		// The browser keeps the steps from before a write of the whole document, and one of them would change the document that stands.
		const place = ['historyUndo', 'historyRedo'].indexOf(event.inputType)
		if (place >= 0 && this.#steps[this.#at - 1 + place] === undefined && this.#other === undefined)
			event.preventDefault()
		if (!event.inputType.startsWith('format')) return
		event.preventDefault()
		if (!event.isComposing) this.#ask(`--${event.inputType.slice(6).toLowerCase()}`)
	}

	// Takes Enter in a task without words and Backspace in front of the first word, which the browser answers with a lost or a doubled box.
	#part(event: InputEvent): void {
		const range = this.#held()
		const node = range?.startContainer
		const item = (isRealmElement(node) ? node : node?.parentElement)?.closest('li')
		if (range === undefined || !item || findEditorBox(item) === undefined) return
		const enters = event.inputType === 'insertParagraph'
		const start = readEditorSeat(this.#region, range)?.start
		if (enters) this.#parted = start?.line
		const front = range.collapsed && start?.offset === 0
		if (!front || this.#composition || !event.cancelable) return
		if (enters && readEditorWords(item).trim() !== '') {
			// A caret in front of the box leaves the box, and its check, with the words.
			this.#page.getSelection()?.collapse(item, 0)
			return
		}
		event.preventDefault()
		this.#parted = undefined
		if (enters) this.apply(item.parentElement?.matches('ol') === true ? '--ordered' : '--list')
		else this.apply('--task')
	}

	// Checks the task whose box a person pressed. The sheet lets the press through, because a disabled box reports none.
	#press(event: MouseEvent): void {
		if (event.defaultPrevented || !this.#editable()) return
		const line = collectEditorLines(this.#region).findIndex((item) => {
			const box = findEditorBox(item)?.getBoundingClientRect()
			return (
				box !== undefined &&
				event.clientX >= box.left &&
				event.clientX <= box.right &&
				event.clientY >= box.top &&
				event.clientY <= box.bottom
			)
		})
		if (line < 0) return
		const end = { line, offset: Infinity }
		this.#select(buildEditorRange(this.#region, { start: end, end }))
		this.apply('--check')
	}

	#key(event: KeyboardEvent): void {
		// Two arrow keys in one frame can return the caret to its place before the page reports a move.
		this.#track()
		if (event.defaultPrevented || event.isComposing || event.altKey) return
		if (!event.ctrlKey && !event.metaKey) return
		const command = VeneerEditor.#keys.get(`${event.shiftKey ? 'Shift+' : ''}${event.code}`)
		if (command === undefined) return
		const [prompt] = this.#buttons('--link')
		if (command === '--link' && prompt === undefined) return
		event.preventDefault()
		if (command !== '--link') this.apply(command)
		else if (prompt !== undefined && !matchesDisabledElement(prompt, true)) prompt.click()
	}

	// Takes the page of a clipboard under the markup law, and its text where the place holds no such markup.
	#paste(event: ClipboardEvent): void {
		const text = (event.clipboardData?.getData('text/plain') ?? '').replaceAll(/\r\n?/gu, '\n')
		const page = this.#parse(event.clipboardData?.getData('text/html') ?? '')
		cleanEditorPaste(page)
		// Files without words are left to a file intake around the editor, and the guard keeps the browser from writing them.
		if (event.clipboardData?.files.length && text === '' && this.#clean(page.innerHTML) === '')
			return
		event.preventDefault()
		this.#recover()
		const range = this.#held()
		if (this.#composition || !this.#editable() || range === undefined) return
		const { coded, fenced, lines } = this.#read(range)
		const whole = range.toString().trim() === this.#region.textContent?.trim()
		// A selection of every word of several lines leaves none of them, whatever block they stand in.
		const all = whole && lines.length > 1
		const markup = (fenced || coded) && !all ? '' : this.#clean(page.innerHTML)
		const blocks = markup === '' ? [] : [...this.#parse(fillEditorMarkup(markup)).children]
		const [block] = blocks
		const inline = !all && blocks.length === 1 && block?.matches('p, h1, h2, h3, h4, h5, h6')
		const plain = [lines.at(0), lines.at(-1)].every(
			(line) => line?.parentElement === this.#region && line.matches('p, h1, h2, h3, h4, h5, h6'),
		)
		const parts = blocks.length > 0 && !inline && (whole || plain)
		if (text === '' && !inline && !parts) return
		const seat = readEditorSeat(this.#region, range)
		const [first] = lines
		if (first !== undefined && findEditorBox(first) !== undefined && seat !== undefined) {
			this.#parted = seat.start.line
			// Words in front of a box stand behind it.
			this.#select(buildEditorRange(this.#region, seat))
		}
		this.#busy = true
		try {
			this.#states = [this.#region.innerHTML]
			if (parts) this.#insert(blocks, range, whole)
			else if (inline && block !== undefined) this.#phrase(range, block)
			else this.#execute('insertText', text)
		} finally {
			this.#busy = false
		}
		const [start = '', end = start] = [this.#states.at(0), this.#states.at(-1)]
		const size = Math.max(1, this.#states.length - 1)
		this.#keep({ start, end, size, limit: size, seat })
		this.#mend()
		this.#settle()
	}

	// Writes the words of a pasted line into the line of the selection. The browser puts the words behind a line break outside the block.
	#phrase(range: Range, source: Element): void {
		if (this.#lines(range).length > 1) this.#execute('delete')
		const seat = readEditorSeat(this.#region, this.#held() ?? range)
		if (seat === undefined) return
		const line = seat.start.line
		this.#rewrite(seat, (place) => {
			const node = place.startContainer
			const holder = (isRealmElement(node) ? node : node.parentElement)?.closest(
				'p, h1, h2, h3, h4, h5, h6, li, blockquote',
			)
			const phrase = this.#page.createDocumentFragment()
			phrase.append(...source.cloneNode(true).childNodes)
			// A mark that holds the place holds the words too.
			for (const kind of ['b, strong', 'i, em', 'a'])
				if ((isRealmElement(node) ? node : node.parentElement)?.closest(kind))
					for (const mark of phrase.querySelectorAll(kind)) mark.replaceWith(...mark.childNodes)
			place.deleteContents()
			// The line break of an empty line holds the caret alone.
			if (holder && readEditorWords(holder).trim() === '') holder.querySelector('br')?.remove()
			place.insertNode(phrase)
			cleanEditorLine(place.startContainer)
		})
		const end = { line, offset: seat.start.offset + measureEditorLine(source) }
		this.#select(buildEditorRange(this.#region, { start: end, end }))
	}

	// Writes the blocks of a paste over the whole document, or between the two parts of the lines around the selection.
	#insert(blocks: readonly Element[], range: Range, whole: boolean): void {
		const lines = this.#lines(range)
		const [first, last] = [lines.at(0), lines.at(-1)]
		const index = first === undefined ? 0 : collectEditorLines(this.#region).indexOf(first)
		const children = [...this.#region.children]
		const holder = this.#page.createElement('div')
		const part = this.#page.createRange()
		const sides = [first, last].map((line, side) => {
			if (line === undefined || whole) return ''
			part.selectNodeContents(line)
			if (side === 0) part.setEnd(range.startContainer, range.startOffset)
			else part.setStart(range.endContainer, range.endOffset)
			const copy = line.cloneNode(false)
			copy.appendChild(part.cloneContents())
			holder.replaceChildren(copy)
			const markup = copy.textContent?.trim() === '' ? '' : renderEditorMarkup(holder)
			return markup === '' ? '' : fillEditorMarkup(markup)
		})
		holder.replaceChildren(...blocks)
		const markup = `${sides[0]}${holder.innerHTML}${sides[1]}`
		const count = collectEditorLines(holder).length
		if (children.length === 0) this.#execute('insertHTML', markup)
		else
			this.#replace(
				whole
					? children
					: children.slice(
							children.findIndex((child) => child === first),
							children.findIndex((child) => child === last) + 1,
						),
				markup,
			)
		const end = {
			line: (whole ? 0 : index) + (sides[0] === '' ? 0 : 1) + count - 1,
			offset: Infinity,
		}
		this.#select(buildEditorRange(this.#region, { start: end, end }))
	}

	// Follows a change of the browser, and takes the browser's steps of one step back or forth together.
	#follow(event: Event): void {
		if (this.#busy) return
		const name = 'inputType' in event ? String(event.inputType) : ''
		if (name !== 'historyUndo' && name !== 'historyRedo') {
			this.#type(name)
			this.#mend()
		} else {
			this.#busy = true
			try {
				this.#trace(name === 'historyUndo' ? 'undo' : 'redo', 1)
			} finally {
				this.#busy = false
			}
		}
		this.#settle()
	}

	// Marks the history of the page as another field's, whose step an Undo of this toolbar would take back.
	#hear(event: Event): void {
		const target = event.target
		if (!event.isTrusted || !('inputType' in event) || !isRealmElement(target)) return
		if (this.#region.contains(target)) return
		const heard = this.#other === target
		this.#other = target
		this.#burst = undefined
		// The browser drops what stands before a Redo at each step of the page.
		if (!String(event.inputType).startsWith('history')) this.#steps = this.#steps.slice(0, this.#at)
		if (!heard) this.#project()
	}

	// Adds a step behind the ones that stand, which ends every Redo.
	#keep(step: VeneerEditorStep): void {
		this.#burst = undefined
		this.#steps = [...this.#steps.slice(0, this.#at), step].slice(-300)
		this.#at = this.#steps.length
		this.#other = undefined
	}

	// Joins the letters of one go into one step, as the browser does: a moved caret starts the next step, and so does a deletion after a letter.
	#type(name: string): void {
		const end = this.#region.innerHTML
		const burst = this.#burst
		const last = this.#steps[this.#at - 1]
		const removes = /^delete\w*(?:Backward|Forward)$/u.test(name)
		const types = removes || /^insert(?:Text|Paragraph|LineBreak|CompositionText)$/u.test(name)
		if (types && burst !== undefined && last !== undefined && (burst.removes || !removes)) {
			// The browser holds a composition as one step, whatever the page writes during it.
			const grows = burst.written && !(this.#composition && name === 'insertCompositionText')
			const joined = { ...last, end, size: last.size + (grows ? 1 : 0), limit: last.limit + 1 }
			this.#steps = [...this.#steps.slice(0, this.#at - 1), joined]
		} else this.#keep({ start: this.#markup, end, size: 1, limit: 1 })
		const selection = this.#page.getSelection()
		this.#burst = types
			? {
					removes,
					node: selection?.anchorNode ?? null,
					offset: selection?.anchorOffset ?? 0,
					written: false,
				}
			: undefined
	}

	// Keeps one box in front of each task after a change of the browser, which a composition ends first. The change and its repair are one step.
	#mend(): boolean {
		const range = this.#held()
		const last = this.#steps[this.#at - 1]
		if (this.#composition || range === undefined || last === undefined) return false
		const seat = readEditorSeat(this.#region, range)
		const lines = collectEditorLines(this.#region)
		const place = seat?.start.line ?? 0
		const block = [...this.#region.children].find((entry) => entry.contains(range.startContainer))
		const parts = this.#parted === undefined ? [] : lines.slice(this.#parted, place + 1)
		this.#parted = undefined
		const broken = lines.flatMap((line) => {
			const boxes = line.querySelectorAll('input:not(:scope :is(ul, ol) input)')
			const [box] = boxes
			const whole =
				box === undefined
					? !parts.includes(line) || !line.matches('li')
					: boxes.length === 1 && line.matches('li') && line.firstChild === box
			return whole || block?.contains(line) !== true
				? []
				: [[line, line.matches('li') ? box?.hasAttribute('checked') === true : undefined] as const]
		})
		if (broken.length === 0 || seat === undefined) return false
		this.#busy = true
		try {
			this.#states = [this.#region.innerHTML]
			for (const [line, checked] of broken) {
				const copy = line.cloneNode(true)
				if (!isRealmElement(copy)) continue
				writeEditorBox(copy, checked)
				this.#page.getSelection()?.selectAllChildren(line)
				// The browser writes inside a mark that holds a line break alone, and over one that holds a letter.
				if (line.textContent === '' && line.firstElementChild?.matches('br') === false) {
					this.#execute('insertHTML', 'x')
					this.#page.getSelection()?.selectAllChildren(line)
				}
				this.#execute('insertHTML', copy.innerHTML)
			}
			this.#select(buildEditorRange(this.#region, seat))
		} finally {
			this.#busy = false
		}
		const limit = last.limit + this.#states.length - 1
		const step = { ...last, end: this.#region.innerHTML, limit }
		this.#steps = [...this.#steps.slice(0, this.#at - 1), step]
		this.#burst = undefined
		return true
	}

	// Ends the step of typing where the caret left the place behind its last letter.
	#track(): void {
		const selection = this.#page.getSelection()
		if (
			selection?.isCollapsed !== true ||
			selection.anchorNode !== this.#burst?.node ||
			selection.anchorOffset !== this.#burst.offset
		)
			this.#burst = undefined
	}

	// Runs the browser's steps of one step after the ones that ran, and moves the count of the steps that stand.
	#trace(name: 'undo' | 'redo', ran: number): void {
		const back = name === 'undo'
		const place = back ? this.#at - 1 : this.#at
		const step = this.#steps[place]
		this.#burst = undefined
		if (step === undefined) return
		const aim = back ? step.start : step.end
		for (const count of Array.from({ length: step.limit - ran }).keys()) {
			if (count + ran >= step.size && this.#region.innerHTML === aim) break
			if (!this.#page.execCommand(name)) break
		}
		const now = this.#region.innerHTML
		// The browser can take two steps in one, where a letter after a command joined it.
		const met = this.#steps.findLastIndex(({ start }, index) => index < place && start === now)
		const next = this.#steps.findIndex(({ end }, index) => index > place && end === now)
		const other = back ? met : next < 0 ? next : next + 1
		this.#at = now === aim || other < 0 ? place + (back ? 0 : 1) : other
		if (step.seat !== undefined) this.#select(buildEditorRange(this.#region, step.seat))
	}

	#move(): void {
		if (this.#busy || !this.#nears()) return
		this.#track()
		const range = this.#held()
		if (range !== undefined) this.#seat = readEditorSeat(this.#region, range)
		this.#project()
	}

	// Checks whether the selection of the page stands in the region or reaches into it, or did at the last check, because no other move changes a button.
	#nears(): boolean {
		const near = this.#near
		this.#near = this.#held() !== undefined || this.#crosses()
		return near || this.#near
	}

	// Returns the selection of the page where both of its ends stand in the region.
	#held(): Range | undefined {
		const selection = this.#page.getSelection()
		if (selection === null || selection.rangeCount === 0) return undefined
		const range = selection.getRangeAt(0)
		return this.#region.contains(range.commonAncestorContainer) ? range : undefined
	}

	// Returns the selection that a command takes: the held one, else the last one, else the end of the text.
	#range(): Range {
		const end = { line: Infinity, offset: Infinity }
		return this.#held() ?? buildEditorRange(this.#region, this.#seat ?? { start: end, end })
	}

	#select(range: Range): void {
		const selection = this.#page.getSelection()
		selection?.setBaseAndExtent(
			range.startContainer,
			range.startOffset,
			range.endContainer,
			range.endOffset,
		)
	}

	#lines(range: Range): readonly Element[] {
		const seat = readEditorSeat(this.#region, range)
		return seat === undefined
			? []
			: collectEditorLines(this.#region).slice(seat.start.line, seat.end.line + 1)
	}

	#editable(): boolean {
		const control = this.#control
		return (
			this.#region.isContentEditable &&
			(control === undefined || (!control.readOnly && !control.matches(':disabled')))
		)
	}

	// Checks for a selection that reaches into the region from outside, which no command and no paste can take.
	#crosses(): boolean {
		const selection = this.#page.getSelection()
		return (
			selection !== null &&
			!selection.isCollapsed &&
			this.#held() === undefined &&
			selection.getRangeAt(0).intersectsNode(this.#region)
		)
	}

	#admits(command: VeneerEditorCommand, range: Range): boolean {
		if (!this.#editable() || this.#composition || this.#crosses()) return false
		return this.#takes(command, this.#read(range))
	}

	// Reads what every rule asks of a range, so that the buttons share one reading.
	#read(range: Range): VeneerEditorFacts {
		const lines = this.#lines(range)
		return {
			lines,
			code: findEditorMark(range, 'code'),
			link: findEditorMark(range, 'a[href]'),
			caret: range.toString().trim() === '',
			fenced: lines.some((line) => line.matches('pre')),
			coded: [range.startContainer, range.endContainer].some((node) =>
				Boolean((isRealmElement(node) ? node : node.parentElement)?.closest('code')),
			),
		}
	}

	// Checks whether the lines of a range take a command under the markup law.
	#takes(command: VeneerEditorCommand, facts: VeneerEditorFacts): boolean {
		const { caret, code, coded, fenced, lines, link } = facts
		switch (command) {
			case '--undo':
			case '--redo':
				return (
					this.#steps[command === '--undo' ? this.#at - 1 : this.#at] !== undefined &&
					this.#other?.isConnected !== true &&
					this.#page.queryCommandEnabled(command.slice(2))
				)
			case '--bold':
			case '--italic':
				// The browser reads a line that is bold by its own style as marked, and no command takes that off.
				return (
					!fenced &&
					!coded &&
					lines.some((line) => {
						const { fontStyle, fontWeight } = this.#realm.getComputedStyle(line)
						return command === '--bold' ? Number(fontWeight) < 600 : fontStyle === 'normal'
					})
				)
			case '--code':
				return lines.length === 1 && !fenced && (code !== undefined || !caret)
			case '--link':
				return !fenced && (link !== undefined || !caret)
			case '--unlink':
				return link !== undefined
			case '--check':
				return lines.some((line) => findEditorBox(line) !== undefined)
			case '--list':
			case '--ordered':
			case '--task':
				return (
					lines.length > 0 &&
					lines.every(
						(line) =>
							line.matches('li') ||
							(line.parentElement === this.#region && !line.matches('pre, blockquote')),
					)
				)
			default:
				return (
					(lines.length === 1 && lines[0]?.parentElement === this.#region) ||
					(command === '--quote' && this.#quote(lines) !== undefined)
				)
		}
	}

	// Returns the quote of the region that holds each line as a paragraph.
	#quote(lines: readonly Element[]): Element | undefined {
		const quote = lines[0]?.parentElement ?? undefined
		return quote?.matches('blockquote') === true &&
			quote.parentElement === this.#region &&
			lines.every((line) => line.parentElement === quote)
			? quote
			: undefined
	}

	#holds(command: VeneerEditorCommand, { code, fenced, lines, link }: VeneerEditorFacts): boolean {
		if (lines.length === 0) return false
		const boxes = lines.flatMap((line) => findEditorBox(line) ?? [])
		switch (command) {
			case '--bold':
			case '--italic':
				return boxes.length > 0
					? this.#marks(command)
					: this.#page.queryCommandState(command.slice(2))
			case '--task':
				return boxes.length === lines.length
			case '--check':
				return boxes.length > 0 && boxes.every((box) => box.hasAttribute('checked'))
			case '--code':
				return !fenced && code !== undefined
			case '--link':
				return link !== undefined
			case '--heading':
			case '--quote':
			case '--fence':
				return lines.every((line) => line.closest(this.#tag(command)) !== null)
			case '--list':
			case '--ordered':
				return lines.every(
					(line) => line.matches('li') && line.parentElement?.matches(this.#tag(command)) === true,
				)
			default:
				return false
		}
	}

	// Reads whether a mark holds the selected words of a task list, because the browser counts the space behind a box as a word without the mark.
	#marks(command: VeneerEditorCommand): boolean {
		const range = this.#held()
		return range === undefined || range.collapsed
			? this.#page.queryCommandState(command.slice(2))
			: matchesEditorMark(range, command === '--bold' ? 'b, strong' : 'i, em')
	}

	#tag(command: VeneerEditorCommand): string {
		if (command === '--heading') return `h${this.#options.level}`
		if (command === '--quote') return 'blockquote'
		if (command === '--fence') return 'pre'
		return command === '--ordered' ? 'ol' : 'ul'
	}

	// Reads the address that a button carries, or the field of its form; a script and an empty address name none.
	#address(trigger: HTMLButtonElement | undefined): string | undefined {
		const address = trigger?.value.trim() || (this.#field(trigger)?.value.trim() ?? '')
		return isEditorAddress(address) ? address : undefined
	}

	// Returns the form of a prompt that a button sends. A form around the host holds the fields of the page, and no address of a link.
	#sender(trigger: HTMLButtonElement | undefined): HTMLFormElement | undefined {
		const form = trigger?.form ?? undefined
		return form?.contains(this.#element) === true ? undefined : form
	}

	#field(trigger: HTMLButtonElement | undefined): HTMLInputElement | undefined {
		return [...(this.#sender(trigger)?.elements ?? [])].find(
			(entry): entry is HTMLInputElement => isHTMLInputElement(entry) && entry.type === 'url',
		)
	}

	#run(command: VeneerEditorCommand, address: string, range: Range): void {
		// A region that lost its last block still takes a step back.
		if (command === '--undo' || command === '--redo') {
			this.#trace(command === '--undo' ? 'undo' : 'redo', 0)
			return
		}
		const seat = readEditorSeat(this.#region, range)
		const { code, lines, link } = this.#read(range)
		const quote = command === '--quote' ? this.#quote(lines) : undefined
		const [line] = lines
		if (seat === undefined || line === undefined) return
		const { start, end } = seat
		switch (command) {
			case '--bold':
			case '--italic':
				if (start.line === end.line && start.offset === end.offset) {
					this.#execute(command.slice(2))
					// The next word of a caret takes the format, and a write over its line would drop that.
					return
				}
				this.#paint(command, lines, seat)
				this.#rewrite(seat, ({ startContainer }) => cleanEditorLine(startContainer))
				break
			case '--link':
				this.#link(seat, address)
				break
			case '--unlink':
				// The browser takes the link off the selected part alone, so the whole link is selected first.
				if (link !== undefined) this.#page.getSelection()?.selectAllChildren(link)
				this.#execute('unlink')
				break
			case '--code':
				this.#code(line, seat, code)
				break
			case '--list':
			case '--ordered':
			case '--task':
			case '--check':
				this.#list(command, lines)
				break
			default:
				if (quote === undefined) this.#format(line, this.#tag(command))
				else this.#replace([quote], quote.innerHTML)
		}
		this.#select(buildEditorRange(this.#region, seat))
	}

	// Runs one command of the browser, and records the markup that its history holds after it.
	#execute(name: string, value = ''): void {
		this.#page.execCommand(name, false, name === 'insertHTML' ? this.#policy.trust(value) : value)
		const markup = this.#region.innerHTML
		if (markup !== this.#states.at(-1)) this.#states.push(markup)
	}

	// Marks the selected words, or takes the mark off them. A selection over a box would put the box inside the mark, so each line of a task list takes its own.
	#paint(command: VeneerEditorCommand, lines: readonly Element[], seat: VeneerEditorSeat): void {
		const name = command.slice(2)
		if (lines.every((line) => findEditorBox(line) === undefined)) {
			// A selection can end in front of the box of the next line, and takes nothing of that line.
			this.#select(buildEditorRange(this.#region, seat))
			this.#execute(name)
			return
		}
		const held = this.#marks(command)
		const { start, end } = seat
		for (const index of lines.keys()) {
			const line = start.line + index
			const range = buildEditorRange(this.#region, {
				start: { line, offset: index === 0 ? start.offset : 0 },
				end: { line, offset: line === end.line ? end.offset : Infinity },
			})
			if (range.toString().trim() === '') continue
			this.#select(range)
			if (this.#page.queryCommandState(name) === held) this.#execute(name)
		}
	}

	// Changes the one block of a line. The browser formats one row of a block with line breaks, so the whole block is selected first.
	#format(line: Element, tag: string): void {
		const place = [...this.#region.children].indexOf(line)
		const target = line.matches(tag) ? 'p' : tag
		if (line.matches('pre') || tag === 'pre') this.#strip(place)
		this.#page.getSelection()?.selectAllChildren(this.#region.children[place] ?? this.#region)
		this.#execute('formatBlock', target)
	}

	// Takes every mark off a block, because a fence holds text alone.
	#strip(place: number): void {
		for (const name of ['unlink', 'removeFormat']) {
			const block = this.#region.children[place]
			if (!block?.querySelector(name === 'unlink' ? 'a' : 'strong, b, em, i, code')) continue
			this.#page.getSelection()?.selectAllChildren(block)
			this.#execute(name)
		}
	}

	// Marks the selected text of one line as code, or takes the whole mark around it off.
	#code(line: Element, seat: VeneerEditorSeat, code: Element | undefined): void {
		// The browser keeps a mark that holds the whole line when plain text takes its place.
		if (code?.parentElement === line && line.childNodes.length === 1) {
			this.#page.getSelection()?.selectAllChildren(code)
			this.#execute('removeFormat')
			return
		}
		this.#rewrite(seat, (range) => {
			const mark = findEditorMark(range, 'code')
			if (mark === undefined) wrapEditorRange(range, this.#page.createElement('code'))
			else mark.replaceWith(...mark.childNodes)
		})
	}

	// Links the selected text of each line, or gives the link around it the other address.
	#link(seat: VeneerEditorSeat, address: string): void {
		this.#rewrite(seat, (range) => {
			const link = findEditorMark(range, 'a[href]')
			if (link !== undefined) link.setAttribute('href', address)
			else if (!range.collapsed && range.toString() !== '') {
				const element = this.#page.createElement('a')
				element.setAttribute('href', address)
				wrapEditorRange(range, element)
			}
		})
	}

	// Changes the selected text of each line in a copy of its block, and writes the line back whole, because the browser joins two lines that one write covers.
	#rewrite(seat: VeneerEditorSeat, change: (range: Range) => void): void {
		const places = collectEditorLines(this.#region)
			.slice(seat.start.line, seat.end.line + 1)
			.map((line) => [...this.#region.children].findIndex((block) => block.contains(line)))
		for (const place of new Set(places)) {
			const block = this.#region.children[place]
			if (block === undefined) continue
			const first = collectEditorLines(this.#region).findIndex((line) => block.contains(line))
			const copy = this.#page.createElement('div')
			copy.append(block.cloneNode(true))
			const twins = collectEditorLines(copy)
			const touched = [...twins.keys()].filter(
				(index) => first + index >= seat.start.line && first + index <= seat.end.line,
			)
			for (const line of touched)
				change(
					buildEditorRange(copy, {
						start: { line, offset: first + line === seat.start.line ? seat.start.offset : 0 },
						end: { line, offset: first + line === seat.end.line ? seat.end.offset : Infinity },
					}),
				)
			if (copy.innerHTML === block.outerHTML) continue
			// A write over the words of an item leaves a line break before the list inside it.
			if (twins.some((twin) => twin.querySelector('ul, ol') !== null)) {
				this.#replace([block], copy.innerHTML)
				continue
			}
			for (const index of touched) {
				const line = collectEditorLines(this.#region)[first + index]
				const markup = twins[index]?.innerHTML ?? ''
				if (line === undefined || line.innerHTML === markup) continue
				this.#page.getSelection()?.selectAllChildren(line)
				this.#execute('insertHTML', markup)
			}
		}
	}

	#compute(
		command: VeneerEditorCommand,
		lines: readonly VeneerEditorLine[],
	): readonly VeneerEditorLine[] {
		if (command === '--task') return computeEditorTasks(lines)
		if (command === '--check') return computeEditorChecks(lines)
		return computeEditorLines(lines, command === '--list' ? 'ul' : 'ol')
	}

	// Lists the lines, returns them to paragraphs, or changes their boxes, and joins a list of the same kind that stands beside a line that went into a list.
	#list(command: VeneerEditorCommand, lines: readonly Element[]): void {
		const children = [...this.#region.children]
		const touched = children.filter((entry) => lines.some((line) => entry.contains(line)))
		const [first, last] = [touched.at(0), touched.at(-1)]
		if (first === undefined || last === undefined) return
		const source = readEditorLines(touched, lines)
		const result = this.#compute(command, source)
		const [before, after] = [first.previousElementSibling, last.nextElementSibling]
		const [opens, closes] = [[0, before] as const, [-1, after] as const].map(
			([end, list]) =>
				['ul', 'ol'].includes(result.at(end)?.tag ?? '') &&
				source.at(end)?.tag !== result.at(end)?.tag &&
				list?.localName === result.at(end)?.tag,
		)
		const blocks = [
			...(opens && before !== null ? [before] : []),
			...touched,
			...(closes && after !== null ? [after] : []),
		]
		this.#replace(blocks, renderEditorLines(this.#compute(command, readEditorLines(blocks, lines))))
	}

	// Writes markup over whole blocks. The browser nests a write inside a first block that is no paragraph, so that block turns into one first.
	#replace(blocks: readonly Element[], markup: string): void {
		const [first, last] = [blocks.at(0), blocks.at(-1)]
		const selection = this.#page.getSelection()
		if (first === undefined || last === undefined || selection === null) return
		const [lead, tail] = [first.previousSibling, last.nextSibling]
		const range = this.#page.createRange()
		const line = [...last.querySelectorAll('li, p')].at(-1) ?? last
		const quoted = first.matches('blockquote') && first.querySelector(':scope > p') !== null
		// The browser keeps a last line that is empty or ends in a line break, and joins the block after such a heading or quote. A letter there leaves with the write.
		const open = [
			...(first !== last && first.matches('blockquote, h1, h2, h3, h4, h5, h6') && !quoted
				? [first].filter(({ lastChild }) => lastChild?.nodeName === 'BR')
				: []),
			...[line].filter((end) => end.textContent === '' || end.lastChild?.nodeName === 'BR'),
		]
		for (const end of open) {
			const blank = findEditorBox(end) !== undefined && readEditorWords(end).trim() === ''
			// A letter behind the box of a task without words leaves the line break behind it, so the letter takes the place of both.
			range.setStart(end, blank ? 0 : end.childNodes.length)
			range.setEnd(end, end.childNodes.length)
			this.#select(range)
			this.#execute('insertHTML', 'x')
		}
		if (quoted || first.matches('ul, ol')) {
			selection.collapse(first.querySelector(quoted ? 'p' : 'li') ?? first, 0)
			this.#execute('outdent')
			const nodes = [...this.#region.childNodes]
			const rest = nodes.slice(lead === null ? 0 : nodes.indexOf(lead) + 1)
			const stop = rest.findIndex((node) => node === tail || isEditorBlock(node))
			const run = rest.slice(0, stop < 0 ? undefined : stop)
			const [from, to] = [run.at(0), run.at(-1)]
			if (from !== undefined && to !== undefined) {
				range.setStartBefore(from)
				range.setEndAfter(to)
				this.#select(range)
				this.#execute('formatBlock', 'p')
			}
		} else if (!first.matches('p')) {
			selection.selectAllChildren(first)
			this.#execute('formatBlock', 'p')
		}
		const from = lead === null ? this.#region.firstChild : lead.nextSibling
		const to = tail === null ? this.#region.lastChild : tail.previousSibling
		if (from === null || to === null) return
		range.setStartBefore(from)
		range.setEndAfter(to)
		const written = this.#page.createElement('div')
		written.append(range.cloneContents())
		// The first block alone can hold the result, and a write of the same markup would take an Undo that shows nothing.
		if (written.innerHTML === markup) return
		range.setStart(from, 0)
		range.setEnd(to, to.childNodes.length)
		this.#select(range)
		this.#execute('insertHTML', markup)
	}

	// Lists the buttons bound to the host, or the ones of one command. ARIA admits `aria-pressed` on a button only, so a bound button that wears another role keeps its own state.
	#buttons(command?: VeneerEditorCommand): readonly HTMLButtonElement[] {
		const name = command === undefined ? '[command]' : `[command="${command}"]`
		return [...this.#page.querySelectorAll(`button${name}[commandfor]`)].flatMap((button) =>
			isHTMLButtonElement(button) &&
			button.commandForElement === this.#element &&
			['button', null].includes(button.getAttribute('role'))
				? [button]
				: [],
		)
	}

	// Shows on each button whether its format holds the selection, and rests a button with nothing to do.
	#project(): void {
		if (this.destroyed) return
		const range = this.#range()
		const held = this.#held() !== undefined
		const facts = this.#read(range)
		const closed = !this.#editable() || this.#crosses()
		const paint = CLASS_NAMES.bootstrap.composables.active
		const disabled = CLASS_NAMES.bootstrap.components.disabled
		for (const button of this.#buttons()) {
			const command = this.#name(button.getAttribute('command'))
			if (command === undefined) continue
			const rests = closed || !this.#takes(command, facts)
			this.#hold.attributes.acquire(button, 'aria-disabled')
			this.#hold.classes.acquire(button, disabled)
			button.setAttribute('aria-disabled', String(rests))
			button.classList.toggle(disabled, rests)
			// A button of a prompt sends an address, and shows no format.
			if (['--unlink', '--undo', '--redo'].includes(command) || this.#sender(button)) continue
			const pressed = held && this.#holds(command, facts)
			this.#hold.attributes.acquire(button, 'aria-pressed')
			this.#hold.classes.acquire(button, paint)
			button.setAttribute('aria-pressed', String(pressed))
			button.classList.toggle(paint, pressed)
		}
	}

	// Finds the open popover that a button of the host shows for a link.
	#panels(): ReadonlyArray<readonly [HTMLButtonElement, HTMLElement]> {
		return this.#buttons('--link').flatMap((button) =>
			['aria-controls', 'aria-describedby']
				.flatMap((name) => button.getAttribute(name)?.split(/\s+/u) ?? [])
				.map((id) => this.#page.getElementById(id))
				.filter((panel) => panel?.matches(`.${CLASS_NAMES.bootstrap.components.popover.base}`))
				.flatMap((panel) => (panel === null ? [] : [[button, panel] as const])),
		)
	}

	// Fills the field of a prompt that opens with the address of the link around the selection.
	#prompt(event: Event): void {
		const [, panel] = this.#panels().find(([button]) => button === event.target) ?? []
		const field = panel?.querySelector('input[type="url"]')
		if (!isHTMLInputElement(field)) return
		const range = this.#range()
		const link = findEditorMark(range, 'a[href]')
		this.#flaw.release()
		field.value = link?.getAttribute('href') ?? ''
		const text = range.cloneRange()
		if (link !== undefined) text.selectNodeContents(link)
		this.#cast(text)
		this.#project()
	}

	// Closes the prompt whose button ran, through the button that opened it.
	#dismiss(trigger: HTMLButtonElement | undefined): void {
		if (trigger === undefined) return
		this.#panels()
			.find(([, panel]) => panel.contains(trigger))?.[0]
			.click()
	}
}
