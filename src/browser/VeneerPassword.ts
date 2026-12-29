import type {
	ComponentContext,
	VeneerPasswordDescribeHandler,
	VeneerPasswordInterface,
	VeneerPasswordNotice,
	VeneerPasswordOptions,
	VeneerPasswordRule,
	VeneerPasswordState,
	VeneerPasswordEventMap,
	VeneerHoldInterface,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	attempt,
	isString,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isNumber,
} from '@orkestrel/contract'
import {
	VENEER_PASSWORD_DEFAULTS,
	VENEER_PASSWORD_EVENTS,
	VENEER_PASSWORD_RULES,
} from './constants.js'
import {
	bindEventMap,
	collectCommandButtons,
	describePasswordNotice,
	emitVeneerEvent,
	generateId,
	matchesDisabledElement,
	matchesVisibleElement,
	projectPressed,
	readPasswordLabel,
	readPasswordMarkup,
	buildVeneerError,
} from './helpers.js'
import {
	isHTMLElement,
	isHTMLInputElement,
	isRealmElement,
	isRealmKeyboardEvent,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'
import { VeneerHold } from './VeneerHold.js'

/** Owns a host's password field: its text in view, its rules, its level, and its Caps Lock hint. */
export class VeneerPassword implements VeneerPasswordInterface {
	// A space is no symbol, because a person who reads the rule does not type one for it.
	static #characters: ReadonlyMap<VeneerPasswordRule, RegExp> = new Map([
		['lower', /\p{Ll}/u],
		['upper', /\p{Lu}/u],
		['digit', /\p{Nd}/u],
		['symbol', /[\p{P}\p{S}]/u],
	])
	#element: HTMLElement
	#context: ComponentContext<VeneerPasswordInterface>
	#options: typeof VENEER_PASSWORD_DEFAULTS & VeneerPasswordOptions
	#input: HTMLInputElement
	// Each rule with its element and the field it compares; no entry holds a value.
	#rules: ReadonlyArray<
		Readonly<{
			element: HTMLElement
			rule: VeneerPasswordRule
			field: HTMLInputElement | undefined
		}>
	>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	// The text each written part had before the engine.
	#texts = new Map<Element, readonly ChildNode[]>()
	// Tracks bound reveal buttons so concealing a removed host still updates them.
	#buttons = new Set<HTMLButtonElement>()
	#state: VeneerPasswordState
	// Whether the custom validity of the field is this engine's.
	#refused = false
	#timeout: ReturnType<typeof setTimeout> | undefined
	#observer: MutationObserver | undefined

	/**
	 * Registers a host, checks its rules, and writes its parts.
	 * @param element - Host that holds one password input and the parts that carry the `data-vn-password-rule`, `data-vn-password-word`, `data-vn-password-meter`, `data-vn-password-level`, and `data-vn-password-caps` attributes.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Duration, words, and initial hooks. Each leaf resolves the host's markup, then this record, the last winning.
	 * @throws Thrown for a host without exactly one password input, an unknown rule, a comparison whose id names no input, or a length rule on an input without `minlength`: VeneerError with code PASSWORD_ANATOMY.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerPasswordInterface>,
		options: VeneerPasswordOptions = {},
	) {
		const names = ATTRIBUTE_NAMES.veneer.password
		const [input, extra] = element.querySelectorAll('input[type="password" i]')
		if (!isHTMLInputElement(input) || extra !== undefined)
			throw new VeneerError('The password host must hold one password input', {
				code: 'PASSWORD_ANATOMY',
			})
		const rules = [...element.querySelectorAll(`[${names.rule}]`)]
			.filter(isHTMLElement)
			.map((part) => {
				const name = part.getAttribute(names.rule)
				const rule = VENEER_PASSWORD_RULES.find((entry) => entry === name)
				const id = part.getAttribute(names.field)
				const field = id === null ? null : element.ownerDocument.getElementById(id)
				const compares = rule === 'differ' || rule === 'match'
				if (
					rule === undefined ||
					(rule === 'length' && input.minLength < 1) ||
					(compares && !isHTMLInputElement(field))
				)
					throw new VeneerError(
						'A password rule must be a known one, a comparison must name an input by its id, and a length needs minlength on the password input',
						{ code: 'PASSWORD_ANATOMY', context: { rule: name, field: id } },
					)
				return Object.freeze({
					element: part,
					rule,
					field: compares && isHTMLInputElement(field) ? field : undefined,
				})
			})
		this.#element = element
		this.#context = context
		this.#options = resolveOptions(
			{ ...readPasswordMarkup(element), ...pickDefined(options) },
			{
				describe: optionalOption(isComponentHandler<VeneerPasswordDescribeHandler>),
				// Zero and a number that is not finite keep the text in view.
				duration: defaultOption(isNumber, VENEER_PASSWORD_DEFAULTS.duration),
				on: optionalOption(isComponentHooks<VeneerPasswordEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerPassword', 'PASSWORD_OPTIONS') },
		)
		this.#input = input
		this.#rules = rules
		this.#state = Object.freeze({
			revealed: false,
			caps: false,
			level: 0,
			total: rules.length,
			valid: false,
		})
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_PASSWORD_EVENTS, this.#options.on, (fault) =>
				buildVeneerError(fault, 'VeneerPassword', 'PASSWORD_OPTIONS'),
			)
			const document = element.ownerDocument
			const listenerOptions = { signal: this.#lifetime.signal }
			// The document's capture phase runs before every listener of the form.
			const ahead = { ...listenerOptions, capture: true }
			element.addEventListener(
				'command',
				(event) => {
					if (
						'source' in event &&
						isRealmElement(event.source) &&
						matchesDisabledElement(event.source, true)
					)
						return
					if ('command' in event && isString(event.command) && event.command === '--reveal')
						this.#show(!this.#state.revealed)
				},
				listenerOptions,
			)
			for (const field of new Set([input, ...rules.flatMap((rule) => rule.field ?? [])]))
				field.addEventListener('input', () => this.#write(), listenerOptions)
			for (const name of ['keydown', 'keyup'])
				input.addEventListener(
					name,
					(event) => this.#warn(isRealmKeyboardEvent(event) && event.getModifierState('CapsLock')),
					listenerOptions,
				)
			input.addEventListener('focus', () => this.#release(), listenerOptions)
			input.addEventListener(
				'blur',
				() => {
					this.#wait()
					this.#warn(false)
				},
				listenerOptions,
			)
			// A `submit()` call sends no submit event, and every path that reads the field sends `formdata`.
			for (const name of ['submit', 'formdata'])
				document.addEventListener(
					name,
					(event) => {
						if (event.target === input.form) this.#show(false)
					},
					ahead,
				)
			// The platform empties the fields after the event, so the check waits a task.
			document.addEventListener('reset', () => setTimeout(() => this.#write()), ahead)
			for (const hint of this.#parts(names.caps)) {
				this.#hold.attributes.acquire(hint, 'hidden')
				hint.hidden = true
			}
			this.#hold.attributes.acquire(input, 'aria-describedby')
			this.#tie(false)
			this.#project(false)
			this.#write(false)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the password host. */
	get element(): HTMLElement {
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

	/** Returns the password field the host holds. */
	get input(): HTMLInputElement {
		return this.#input
	}

	/** Returns what the last event, call, or field change left. */
	get state(): VeneerPasswordState {
		return this.#state
	}

	/**
	 * Shows the text and keeps the caret; without the focus in the field, the text hides again after `duration`.
	 * @returns True if the text came into view; false when it was in view or the component is destroyed.
	 */
	reveal(): boolean {
		return this.#show(true) && this.#state.revealed
	}

	/**
	 * Hides the text and keeps the caret.
	 * @returns True if the text left the view; false when it was hidden or the component is destroyed.
	 */
	conceal(): boolean {
		return this.#show(false)
	}

	/** Hides the text, returns every part to the page's markup, and releases registry ownership last. The value stays. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#release()
		this.#unwatch()
		if (this.#state.revealed) this.#turn('password')
		this.#state = Object.freeze({ ...this.#state, revealed: false, caps: false })
		this.#unbind?.()
		if (this.#refused) this.#input.setCustomValidity('')
		for (const [part, nodes] of this.#texts) part.replaceChildren(...nodes)
		this.#texts.clear()
		this.#buttons.clear()
		this.#hold.release()
		this.#context.release(this)
	}

	// Turns the text into view or out of it, and returns whether that changed anything.
	#show(revealed: boolean): boolean {
		if (this.destroyed || this.#state.revealed === revealed) return false
		this.#release()
		this.#unwatch()
		if (revealed) {
			// A browser can send the text of a plain field to a spelling service, and a phone capitalizes it.
			for (const [name, value] of [
				['spellcheck', 'false'],
				['autocapitalize', 'none'],
			] as const) {
				this.#hold.attributes.acquire(this.#input, name)
				this.#input.setAttribute(name, value)
			}
		}
		this.#turn(revealed ? 'text' : 'password')
		this.#project(revealed)
		if (revealed) this.#watch()
		if (revealed && this.#element.ownerDocument.activeElement !== this.#input) this.#wait(true)
		this.#settle({ revealed })
		return true
	}

	// A change of the type drops the selection, so it is written again.
	#turn(type: 'text' | 'password'): void {
		const input = this.#input
		const { selectionStart, selectionEnd, selectionDirection } = input
		input.type = type
		input.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined)
	}

	// Hides revealed text after the duration, unless the focus comes back before it ends.
	#wait(revealed = this.#state.revealed): void {
		const { duration } = this.#options
		this.#release()
		if (!revealed || !(duration > 0) || !Number.isFinite(duration)) return
		// Browser timers accept only signed 32-bit delays.
		this.#timeout = setTimeout(() => this.#show(false), Math.min(duration, 2147483647))
	}

	#release(): void {
		clearTimeout(this.#timeout)
		this.#timeout = undefined
	}

	// Watches the field and its ancestors only while text is in view, concealing on display none,
	// visibility hidden, hidden steps, closed modals, or removal.
	#watch(): void {
		this.#unwatch()
		const realm = this.#element.ownerDocument.defaultView ?? window
		const observer = new realm.MutationObserver((records) =>
			this.#check(records.some((record) => record.type === 'childList')),
		)
		this.#observer = observer
		this.#bind(observer, this.#input)
	}

	#bind(observer: MutationObserver, node: Node | null): void {
		if (node === null) return
		if (isRealmElement(node)) observer.observe(node, { attributes: true })
		const parent =
			node.parentNode ??
			(node.nodeType === Node.DOCUMENT_FRAGMENT_NODE && 'host' in node && isRealmElement(node.host)
				? node.host
				: null)
		if (parent !== null) {
			observer.observe(parent, { childList: true })
			this.#bind(observer, parent)
		}
	}

	#check(moved: boolean): void {
		if (this.destroyed || !this.#state.revealed) return
		if (!this.#input.isConnected || !matchesVisibleElement(this.#input)) this.#show(false)
		else if (moved) this.#watch()
	}

	#unwatch(): void {
		this.#observer?.disconnect()
		this.#observer = undefined
	}

	#warn(caps: boolean): void {
		if (this.destroyed || this.#state.caps === caps) return
		for (const hint of this.#parts(ATTRIBUTE_NAMES.veneer.password.caps)) hint.hidden = !caps
		this.#tie(caps)
		this.#settle({ caps })
	}

	// Lists the hints in the description of the field while they show, because a reader speaks the text of a hidden one too.
	#tie(caps: boolean): void {
		const input = this.#input
		const hints = this.#parts(ATTRIBUTE_NAMES.veneer.password.caps).map((hint) => {
			if (hint.id === '') {
				this.#hold.attributes.acquire(hint, 'id')
				hint.id = generateId(hint.ownerDocument, 'vn-password-caps-')
			}
			return hint.id
		})
		const ids = (input.getAttribute('aria-describedby') ?? '')
			.split(/\s+/u)
			.filter((id) => id !== '' && !hints.includes(id))
		const list = caps ? [...ids, ...hints] : ids
		if (list.length > 0) input.setAttribute('aria-describedby', list.join(' '))
		else input.removeAttribute('aria-describedby')
	}

	// Checks every rule, and writes the marks, the words, the meter, the level, and the validity.
	#write(notify = true): void {
		if (this.destroyed) return
		const names = ATTRIBUTE_NAMES.veneer.password
		const marks = this.#rules.map((entry) => ({
			...entry,
			met: this.#meets(entry.rule, entry.field),
			required: entry.element.hasAttribute(names.required),
		}))
		const count = marks.filter(({ met }) => met).length
		const total = marks.length
		const describe = this.#options.describe ?? describePasswordNotice
		const valid = CLASS_NAMES.bootstrap.components.is.valid
		for (const { element, met } of marks) {
			this.#hold.classes.acquire(element, valid)
			element.classList.toggle(valid, met)
			for (const word of element.querySelectorAll(`[${names.word}]`))
				this.#print(word, { reason: met ? 'met' : 'unmet', level: count, total }, describe)
		}
		for (const part of this.#parts(names.level))
			this.#print(part, { reason: 'level', level: count, total }, describe)
		for (const part of this.#parts(names.meter)) {
			for (const [name, value] of [
				['max', String(total)],
				['value', String(count)],
				['aria-valuetext', describe({ reason: 'level', level: count, total })],
			] as const) {
				this.#hold.attributes.acquire(part, name)
				part.setAttribute(name, value)
			}
		}
		const required = marks.filter((mark) => mark.required)
		const unmet = required.find(({ met }) => !met)
		if (unmet !== undefined) this.#input.setCustomValidity(readPasswordLabel(unmet.element))
		else if (this.#refused) this.#input.setCustomValidity('')
		this.#refused = unmet !== undefined
		const next = { level: count, valid: unmet === undefined }
		if (notify) this.#settle(next)
		else this.#state = Object.freeze({ ...this.#state, ...next })
	}

	#meets(rule: VeneerPasswordRule, field: HTMLInputElement | undefined): boolean {
		const { value, minLength } = this.#input
		if (value === '') return false
		if (rule === 'length') return value.length >= minLength
		if (rule === 'differ') return value.toLowerCase() !== field?.value.toLowerCase()
		if (rule === 'match') return value === field?.value
		return VeneerPassword.#characters.get(rule)?.test(value) ?? false
	}

	#print(
		part: Element,
		notice: VeneerPasswordNotice,
		describe: VeneerPasswordDescribeHandler,
	): void {
		const text = describe(notice)
		if (part.textContent === text) return
		if (!this.#texts.has(part)) this.#texts.set(part, [...part.childNodes])
		part.textContent = text
	}

	#parts(name: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll(`[${name}]`)].filter(isHTMLElement)
	}

	#project(revealed: boolean): void {
		const current = collectCommandButtons(this.#element, '--reveal')
		for (const button of current) this.#buttons.add(button)
		const buttons = this.#element.isConnected
			? current
			: [...this.#buttons].filter(
					(button) =>
						button.getAttribute('command') === '--reveal' &&
						button.getAttribute('commandfor') === this.#element.id,
				)
		projectPressed(buttons, this.#hold, () => revealed, this.#lifetime.signal)
	}

	// Reports the state where a member of it differs from the last one.
	#settle(change: Partial<VeneerPasswordState>): void {
		const { revealed, caps, level, valid } = this.#state
		const next = Object.freeze({ ...this.#state, ...change })
		this.#state = next
		if (
			next.revealed !== revealed ||
			next.caps !== caps ||
			next.level !== level ||
			next.valid !== valid
		)
			emitVeneerEvent(this.#element, VENEER_PASSWORD_EVENTS.state, next, false)
	}
}
