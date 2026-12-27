import type {
	ComponentContext,
	VeneerEditorCommand,
	VeneerEditorFacts,
	VeneerEditorInterface,
	VeneerEditorOptions,
	VeneerEditorSeat,
} from './types.js'
import { attempt } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { BootstrapPolicy } from './bootstrap/BootstrapPolicy.js'
import {
	BOOTSTRAP_TIP_EVENTS,
	HTML_URI_PATTERN,
	VENEER_EDITOR_COMMANDS,
	VENEER_EDITOR_DEFAULTS,
	VENEER_EDITOR_EVENTS,
	VENEER_OVERFLOW_EVENTS,
} from './constants.js'
import {
	bindEventMap,
	buildEditorRange,
	cleanEditorLine,
	collectEditorLines,
	computeEditorLines,
	emitEngineEvent,
	fillEditorMarkup,
	findEditorMark,
	isDisabled,
	isEditorBlock,
	readEditorLines,
	readEditorMarkup,
	readEditorSeat,
	renderEditorLines,
	renderEditorMarkup,
	wrapEditorRange,
} from './helpers.js'
import {
	isBrowserButton,
	isBrowserElement,
	isBrowserInput,
	isBrowserTextArea,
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
		['Shift+Period', '--quote'],
	])
	#element: HTMLElement
	#region: HTMLElement
	#control: HTMLTextAreaElement | undefined
	#context: ComponentContext<VeneerEditorInterface>
	#options: VeneerEditorOptions & typeof VENEER_EDITOR_DEFAULTS
	#policy: BootstrapPolicy
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold = new VeneerHold()
	#mutations: MutationObserver | undefined
	// The value that the last notice carried.
	#value = ''
	// The markup of the region after the last step of the browser's history.
	#markup = ''
	// The control lacks the last change of a person, whose typing step a write into it would end.
	#stale = false
	// A refresh waits for the end of a composition.
	#waiting = false
	// The reset of a form writes the control after its event.
	#reset = false
	#composing = false
	#busy = false
	// The last selection in the region, which a field of the page can take away.
	#seat: VeneerEditorSeat | undefined
	// The paragraph separator of the page, held while the focus stands in the region.
	#separator: string | undefined
	// Each command with the markup after every step of it, because one press can take several steps of the browser.
	#steps: ReadonlyArray<{
		readonly states: readonly string[]
		readonly seat: VeneerEditorSeat | undefined
	}> = []
	#states: string[] = []

	/**
	 * Registers a host, writes its document under the markup law, and follows its buttons and its form.
	 * @param element - Host that holds the `data-vn-editor-region` part and can hold a `textarea` with `data-vn-editor-control`.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Heading level, transform of a control's markup, and initial hooks. The level resolves the host's markup, then this record, the last winning.
	 * @throws Thrown for a host without a region, or with a control that is no `textarea`: VeneerError with code EDITOR_ANATOMY.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerEditorInterface>,
		options: VeneerEditorOptions = {},
	) {
		const names = ATTRIBUTE_NAMES.veneer.editor
		const region = element.querySelector(`[${names.region}]`)
		const control = element.querySelector(`[${names.control}]`)
		if (!isBrowserElement(region) || (control !== null && !isBrowserTextArea(control)))
			throw new VeneerError(
				'An editor requires a region part, and a control part must be a textarea',
				{ code: 'EDITOR_ANATOMY' },
			)
		this.#element = element
		this.#region = region
		this.#control = control ?? undefined
		this.#context = context
		this.#options = Object.freeze({
			...VENEER_EDITOR_DEFAULTS,
			...readEditorMarkup(element),
			...options,
		})
		this.#policy = new BootstrapPolicy(this.#realm)
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_EDITOR_EVENTS, this.#options.on)
			this.#hold.attributes.acquire(region, names.empty)
			const source = this.#control?.value ?? ''
			this.#value = source === '' ? renderEditorMarkup(region) : this.#clean(source)
			this.#write(this.#value)
			this.#listen()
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
	get active(): ReadonlySet<VeneerEditorCommand> {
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
		if (this.destroyed || this.#busy || !this.#admits(command, this.#range())) return false
		const address = command === '--link' ? this.#address(trigger) : ''
		if (address === undefined) return false
		const detail = trigger === undefined ? { command } : { command, trigger }
		if (
			emitEngineEvent(this.#element, VENEER_EDITOR_EVENTS.command, detail, true).defaultPrevented ||
			this.destroyed
		)
			return false
		const range = this.#range()
		if (!this.#admits(command, range)) return false
		const seat = readEditorSeat(this.#region, range)
		this.#busy = true
		try {
			if (this.#page.activeElement !== this.#region) this.#region.focus({ preventScroll: true })
			this.#select(range)
			this.#states = [this.#region.innerHTML]
			this.#run(command, address, range)
			const states = this.#states
			// A heading that the page draws bold takes no mark, so the steps that changed nothing leave the history.
			if (states.length > 1 && states[0] === states.at(-1))
				for (const _ of states.slice(1)) this.#page.execCommand('undo')
			else if (states.length > 1) this.#steps = [...this.#steps, { states, seat }].slice(-100)
		} finally {
			this.#busy = false
		}
		this.#settle()
		this.#sync()
		this.#dismiss(trigger)
		return true
	}

	/** Writes the value of the control into the region under the markup law, after a composition ends. */
	refresh(): void {
		if (this.destroyed || this.#busy) return
		this.#waiting = true
		if (this.#composing) return
		this.#waiting = false
		if (this.#control !== undefined) {
			const markup = this.#clean(this.#control.value)
			if (markup === this.value) return
			this.#write(markup)
		}
		this.#settle()
	}

	/** Writes the value into the control, releases every listener, restores each projection, leaves the region as the person left it, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#sync()
		this.#shut()
		this.#lifetime.abort()
		this.#mutations?.disconnect()
		this.#unbind?.()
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
		const settings = { signal: this.#lifetime.signal }
		const capture = { capture: true, signal: this.#lifetime.signal }
		region.addEventListener('beforeinput', (event) => this.#guard(event), settings)
		region.addEventListener('input', (event) => this.#follow(event), settings)
		region.addEventListener('keydown', (event) => this.#key(event), settings)
		// A shortcut at a caret changes the format of the next word and moves no selection.
		region.addEventListener('keyup', () => this.#project(), settings)
		region.addEventListener('paste', (event) => this.#paste(event), settings)
		region.addEventListener('focusin', () => this.#open(), settings)
		region.addEventListener(
			'focusout',
			() => {
				this.#shut()
				this.#sync()
			},
			settings,
		)
		region.addEventListener(
			'compositionstart',
			() => {
				this.#composing = true
			},
			settings,
		)
		region.addEventListener(
			'compositionend',
			() => {
				this.#composing = false
				if (this.#waiting) this.refresh()
			},
			settings,
		)
		this.#element.addEventListener('command', (event) => this.#command(event), settings)
		this.#page.addEventListener('selectionchange', () => this.#move(), settings)
		// A press on a button of the toolbar leaves the focus and the selection in the region.
		this.#page.addEventListener(
			'pointerdown',
			(event) => {
				const button = isRealmElement(event.target) ? event.target.closest('button') : null
				const toolbar = button?.closest('[role="toolbar"]')
				if (this.#buttons().some((entry) => toolbar?.contains(entry) === true))
					event.preventDefault()
			},
			settings,
		)
		this.#page.addEventListener('submit', (event) => this.#submit(event), capture)
		this.#page.addEventListener(
			'formdata',
			(event) => {
				const control = this.#control
				if (control === undefined || event.target !== control.form || !this.#stale) return
				this.#sync()
				if (control.name !== '' && !control.matches(':disabled'))
					event.formData.set(control.name, control.value)
			},
			capture,
		)
		this.#page.addEventListener('reset', (event) => this.#restore(event), capture)
		// Overflow writes back the classes that a button wore before it moved.
		this.#page.addEventListener(VENEER_OVERFLOW_EVENTS.change, () => this.#project(), settings)
		this.#page.addEventListener(
			BOOTSTRAP_TIP_EVENTS.popover.insert,
			(event) => this.#prompt(event),
			settings,
		)
		this.#mutations = new this.#realm.MutationObserver(() => this.#project())
		this.#mutations.observe(region, { attributes: true, attributeFilter: ['contenteditable'] })
		if (this.#control !== undefined)
			this.#mutations.observe(this.#control, {
				attributes: true,
				attributeFilter: ['disabled', 'readonly'],
			})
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
		const source = this.#options.sanitize?.(html) ?? html
		return renderEditorMarkup(
			new DOMParser().parseFromString(this.#policy.trust(source), 'text/html').body,
		)
	}

	// Writes a document into the region, whose history ends there.
	#write(value: string): void {
		const markup = fillEditorMarkup(value)
		if (this.#region.innerHTML !== markup) this.#region.innerHTML = this.#policy.trust(markup)
		if (this.#control !== undefined && this.#control.value !== value) this.#control.value = value
		this.#markup = markup
		this.#stale = false
		this.#steps = []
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

	// Reads the document after a change, and reports a value that differs.
	#settle(): void {
		const markup = this.#region.innerHTML
		const value = this.value
		const range = this.#held()
		this.#markup = markup
		this.#seat = range === undefined ? undefined : readEditorSeat(this.#region, range)
		this.#mark()
		this.#project()
		if (value === this.#value) return
		this.#value = value
		this.#stale = this.#control !== undefined && this.#control.value !== value
		emitEngineEvent(this.#element, VENEER_EDITOR_EVENTS.change, { value }, false)
	}

	// Writes the value into the control, except where the page wrote it last.
	#sync(): void {
		const control = this.#control
		if (control === undefined || !this.#stale) return
		if (this.#waiting || this.#reset) return
		control.value = this.value
		this.#stale = false
		control.dispatchEvent(new this.#realm.InputEvent('input', { bubbles: true }))
	}

	#submit(event: SubmitEvent): void {
		if (this.#control !== undefined && event.target === this.#control.form) this.#sync()
		const button = event.submitter
		if (!isBrowserButton(button) || !this.#buttons().includes(button)) return
		event.preventDefault()
		this.#ask(button.getAttribute('command'), button)
	}

	// The browser resets the control after the event, unless a later listener prevents it.
	#restore(event: Event): void {
		if (this.#control === undefined || event.target !== this.#control.form) return
		this.#reset = true
		this.#realm.queueMicrotask(() => {
			this.#reset = false
			if (event.defaultPrevented) return
			this.refresh()
		})
	}

	#command(event: Event): void {
		const source = 'source' in event ? event.source : undefined
		if (isRealmElement(source) && isDisabled(source, true)) return
		if ('command' in event && event.target === this.#element)
			this.#ask(event.command, isBrowserButton(source) ? source : undefined)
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
		if (!event.inputType.startsWith('format')) return
		event.preventDefault()
		if (!event.isComposing) this.#ask(`--${event.inputType.slice(6).toLowerCase()}`)
	}

	#key(event: KeyboardEvent): void {
		if (event.defaultPrevented || event.isComposing || event.altKey) return
		if (!event.ctrlKey && !event.metaKey) return
		const command = VeneerEditor.#keys.get(`${event.shiftKey ? 'Shift+' : ''}${event.code}`)
		if (command === undefined) return
		const [prompt] = this.#buttons('--link')
		if (command === '--link' && prompt === undefined) return
		event.preventDefault()
		if (command !== '--link') this.apply(command)
		else if (prompt !== undefined && !isDisabled(prompt, true)) prompt.click()
	}

	#paste(event: ClipboardEvent): void {
		event.preventDefault()
		const text = event.clipboardData?.getData('text/plain') ?? ''
		if (text !== '' && this.#editable()) this.#page.execCommand('insertText', false, text)
	}

	// Follows a change of the browser, and takes the steps of one command back or forth together.
	#follow(event: Event): void {
		if (this.#busy) return
		const name = 'inputType' in event ? event.inputType : ''
		if (name === 'historyUndo' || name === 'historyRedo') {
			this.#busy = true
			try {
				this.#trace(name === 'historyUndo' ? 'undo' : 'redo')
			} finally {
				this.#busy = false
			}
		}
		this.#settle()
	}

	#trace(name: 'undo' | 'redo'): void {
		const before = this.#markup
		const now = this.#region.innerHTML
		this.#markup = now
		const step = this.#steps.findLast(({ states }) => {
			const at = states.indexOf(before)
			return at >= 0 && states[at + (name === 'undo' ? -1 : 1)] === now
		})
		if (step === undefined) return
		const at = step.states.indexOf(now)
		if (at > 0 && at < step.states.length - 1) {
			this.#page.execCommand(name)
			this.#trace(name)
		} else if (step.seat !== undefined) this.#select(buildEditorRange(this.#region, step.seat))
	}

	#move(): void {
		if (this.#busy) return
		const range = this.#held()
		if (range !== undefined) this.#seat = readEditorSeat(this.#region, range)
		this.#project()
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

	#admits(command: VeneerEditorCommand, range: Range): boolean {
		return this.#editable() && !this.#composing && this.#takes(command, this.#read(range))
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
				return this.#page.queryCommandEnabled(command.slice(2))
			case '--bold':
			case '--italic':
				return lines.length > 0 && !fenced && !coded
			case '--code':
				return lines.length === 1 && !fenced && (code !== undefined || !caret)
			case '--link':
				return !fenced && (link !== undefined || !caret)
			case '--unlink':
				return link !== undefined
			case '--list':
			case '--ordered':
				return (
					lines.length > 0 &&
					lines.every(
						(line) =>
							line.matches('li') ||
							(line.parentElement === this.#region && !line.matches('pre, blockquote')),
					)
				)
			default:
				return lines.length === 1 && lines[0]?.parentElement === this.#region
		}
	}

	#holds(command: VeneerEditorCommand, { code, fenced, lines, link }: VeneerEditorFacts): boolean {
		if (lines.length === 0) return false
		switch (command) {
			case '--bold':
			case '--italic':
				return this.#page.queryCommandState(command.slice(2))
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

	#tag(command: VeneerEditorCommand): string {
		if (command === '--heading') return `h${this.#options.level}`
		if (command === '--quote') return 'blockquote'
		if (command === '--fence') return 'pre'
		return command === '--ordered' ? 'ol' : 'ul'
	}

	// Reads the address that a button carries, or the field of its form; a script and an empty address name none.
	#address(trigger: HTMLButtonElement | undefined): string | undefined {
		const field = [...(trigger?.form?.elements ?? [])].find(
			(entry) => isBrowserInput(entry) && entry.type === 'url',
		)
		const address = trigger?.value.trim() || (isBrowserInput(field) ? field.value.trim() : '')
		return address !== '' && HTML_URI_PATTERN.test(address) ? address : undefined
	}

	#run(command: VeneerEditorCommand, address: string, range: Range): void {
		const seat = readEditorSeat(this.#region, range)
		const { code, lines, link } = this.#read(range)
		const [line] = lines
		if (seat === undefined || line === undefined) return
		const { start, end } = seat
		switch (command) {
			case '--undo':
			case '--redo':
				this.#page.execCommand(command.slice(2))
				this.#trace(command === '--undo' ? 'undo' : 'redo')
				return
			case '--bold':
			case '--italic':
				this.#execute(command.slice(2))
				// The next word of a caret takes the format, and a write over its line would drop that.
				if (start.line === end.line && start.offset === end.offset) return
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
				this.#list(command === '--list' ? 'ul' : 'ol', lines)
				break
			default:
				this.#format(line, this.#tag(command))
		}
		this.#select(buildEditorRange(this.#region, seat))
	}

	// Runs one command of the browser, and records the markup that its history holds after it.
	#execute(name: string, value = ''): void {
		this.#page.execCommand(name, false, name === 'insertHTML' ? this.#policy.trust(value) : value)
		const markup = this.#region.innerHTML
		if (markup !== this.#states.at(-1)) this.#states.push(markup)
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

	// Lists the lines, or returns them to paragraphs, and joins a list of the same kind that stands beside them.
	#list(tag: 'ul' | 'ol', lines: readonly Element[]): void {
		const children = [...this.#region.children]
		const touched = children.filter((entry) => lines.some((line) => entry.contains(line)))
		const [first, last] = [touched.at(0), touched.at(-1)]
		if (first === undefined || last === undefined) return
		const result = computeEditorLines(readEditorLines(touched, lines), tag)
		const [before, after] = [first.previousElementSibling, last.nextElementSibling]
		const opens = result.at(0)?.tag === tag && before?.matches(tag) === true
		const closes = result.at(-1)?.tag === tag && after?.matches(tag) === true
		const blocks = [
			...(opens && before !== null ? [before] : []),
			...touched,
			...(closes && after !== null ? [after] : []),
		]
		this.#replace(
			blocks,
			renderEditorLines(computeEditorLines(readEditorLines(blocks, lines), tag)),
		)
	}

	// Writes markup over whole blocks. The browser nests a write inside a first block that is no paragraph, so that block turns into one first.
	#replace(blocks: readonly Element[], markup: string): void {
		const [first, last] = [blocks.at(0), blocks.at(-1)]
		const selection = this.#page.getSelection()
		if (first === undefined || last === undefined || selection === null) return
		const [lead, tail] = [first.previousSibling, last.nextSibling]
		const range = this.#page.createRange()
		const item = [...last.querySelectorAll('li')].at(-1)
		// The browser keeps an empty last item, and a letter in it leaves with the write.
		if (item?.textContent === '') {
			selection.collapse(item, 0)
			this.#execute('insertHTML', 'x')
		}
		if (first.matches('ul, ol')) {
			selection.collapse(first.querySelector('li') ?? first, 0)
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
			isBrowserButton(button) &&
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
		const editable = this.#editable()
		const paint = CLASS_NAMES.bootstrap.composables.active
		const disabled = CLASS_NAMES.bootstrap.components.disabled
		for (const button of this.#buttons()) {
			const command = this.#name(button.getAttribute('command'))
			if (command === undefined) continue
			const rests = !editable || !this.#takes(command, facts)
			this.#hold.attributes.acquire(button, 'aria-disabled')
			this.#hold.classes.acquire(button, disabled)
			button.setAttribute('aria-disabled', String(rests))
			button.classList.toggle(disabled, rests)
			// A button of a form sends an address, and shows no format.
			if (['--unlink', '--undo', '--redo'].includes(command) || button.form !== null) continue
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
		if (!isBrowserInput(field)) return
		field.value = findEditorMark(this.#range(), 'a[href]')?.getAttribute('href') ?? ''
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
