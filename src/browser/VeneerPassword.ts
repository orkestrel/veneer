import type {
	ComponentContext,
	VeneerPasswordInterface,
	VeneerPasswordNotice,
	VeneerPasswordOptions,
	VeneerPasswordRule,
	VeneerPasswordState,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { attempt, isString } from '@orkestrel/contract'
import {
	VENEER_PASSWORD_DEFAULTS,
	VENEER_PASSWORD_EVENTS,
	VENEER_PASSWORD_RULES,
} from './constants.js'
import {
	bindEventMap,
	describePasswordNotice,
	emitEngineEvent,
	readPasswordMarkup,
} from './helpers.js'
import {
	isBrowserButton,
	isBrowserElement,
	isBrowserInput,
	isRealmKeyboardEvent,
} from './validators.js'
import { VeneerHold } from './VeneerHold.js'

/** Owns a host's password field: its text in view, its rules, its level, and its Caps Lock hint. */
export class VeneerPassword implements VeneerPasswordInterface {
	static #serial = 0
	// A space is no symbol, because a person who reads the rule does not type one for it.
	static #characters: ReadonlyMap<VeneerPasswordRule, RegExp> = new Map([
		['lower', /\p{Ll}/u],
		['upper', /\p{Lu}/u],
		['digit', /\p{Nd}/u],
		['symbol', /[\p{P}\p{S}]/u],
	])
	#element: HTMLElement
	#context: ComponentContext<VeneerPasswordInterface>
	#options: VeneerPasswordOptions & Required<Pick<VeneerPasswordOptions, 'duration'>>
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
	#hold = new VeneerHold()
	// The text each written part had before the engine.
	#texts = new Map<Element, readonly ChildNode[]>()
	#state: VeneerPasswordState
	// Whether the custom validity of the field is this engine's.
	#held = false
	#timeout: ReturnType<typeof setTimeout> | undefined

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
		if (!isBrowserInput(input) || extra !== undefined)
			throw new VeneerError('The password host must hold one password input', {
				code: 'PASSWORD_ANATOMY',
			})
		const rules = [...element.querySelectorAll(`[${names.rule}]`)]
			.filter(isBrowserElement)
			.map((part) => {
				const name = part.getAttribute(names.rule)
				const rule = VENEER_PASSWORD_RULES.find((entry) => entry === name)
				const id = part.getAttribute(names.field)
				const field = id === null ? null : element.ownerDocument.getElementById(id)
				const compares = rule === 'differ' || rule === 'match'
				if (
					rule === undefined ||
					(rule === 'length' && input.minLength < 1) ||
					(compares && !isBrowserInput(field))
				)
					throw new VeneerError(
						'A password rule must be a known one, a comparison must name an input by its id, and a length needs minlength on the password input',
						{ code: 'PASSWORD_ANATOMY', context: { rule: name, field: id } },
					)
				return Object.freeze({
					element: part,
					rule,
					field: compares && isBrowserInput(field) ? field : undefined,
				})
			})
		this.#element = element
		this.#context = context
		this.#options = Object.freeze({
			...VENEER_PASSWORD_DEFAULTS,
			...readPasswordMarkup(element),
			...options,
		})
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
			this.#unbind = bindEventMap(element, VENEER_PASSWORD_EVENTS, this.#options.on)
			const document = element.ownerDocument
			const settings = { signal: this.#lifetime.signal }
			// The document's capture phase runs before every listener of the form.
			const ahead = { ...settings, capture: true }
			element.addEventListener(
				'command',
				(event) => {
					if ('command' in event && isString(event.command) && event.command === '--reveal')
						this.#show(!this.#state.revealed)
				},
				settings,
			)
			for (const field of new Set([input, ...rules.flatMap((rule) => rule.field ?? [])]))
				field.addEventListener('input', () => this.#write(), settings)
			for (const name of ['keydown', 'keyup'])
				input.addEventListener(
					name,
					(event) => this.#warn(isRealmKeyboardEvent(event) && event.getModifierState('CapsLock')),
					settings,
				)
			input.addEventListener('focus', () => this.#release(), settings)
			input.addEventListener(
				'blur',
				() => {
					this.#wait()
					this.#warn(false)
				},
				settings,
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
		if (this.#state.revealed) this.#turn('password')
		this.#state = Object.freeze({ ...this.#state, revealed: false, caps: false })
		this.#unbind?.()
		if (this.#held) this.#input.setCustomValidity('')
		for (const [part, nodes] of this.#texts) part.replaceChildren(...nodes)
		this.#texts.clear()
		this.#hold.release()
		this.#context.release(this)
	}

	// Turns the text into view or out of it, and returns whether that changed anything.
	#show(revealed: boolean): boolean {
		if (this.destroyed || this.#state.revealed === revealed) return false
		this.#release()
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
				hint.id = this.#identify()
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

	#identify(): string {
		const id = `vn-password-caps-${++VeneerPassword.#serial}`
		return this.#element.ownerDocument.getElementById(id) === null ? id : this.#identify()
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
				this.#print(word, { reason: met ? 'met' : 'unmet', count, total }, describe)
		}
		for (const part of this.#parts(names.level))
			this.#print(part, { reason: 'level', count, total }, describe)
		for (const part of this.#parts(names.meter)) {
			for (const [name, value] of [
				['max', String(total)],
				['value', String(count)],
				['aria-valuetext', describe({ reason: 'level', count, total })],
			] as const) {
				this.#hold.attributes.acquire(part, name)
				part.setAttribute(name, value)
			}
		}
		const required = marks.filter((mark) => mark.required)
		const missing = required.find(({ met }) => !met)
		if (missing !== undefined) this.#input.setCustomValidity(this.#label(missing.element))
		else if (this.#held) this.#input.setCustomValidity('')
		this.#held = missing !== undefined
		const next = { level: count, valid: missing === undefined }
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

	// Reads the text of a rule without its state word, for the message of the browser.
	#label(rule: HTMLElement): string {
		const copy = rule.cloneNode(true)
		if (isBrowserElement(copy))
			for (const word of copy.querySelectorAll(`[${ATTRIBUTE_NAMES.veneer.password.word}]`))
				word.remove()
		const text = (copy.textContent ?? '').replaceAll(/\s+/gu, ' ').trim()
		// An empty message would let the form go.
		return text === '' ? (rule.getAttribute(ATTRIBUTE_NAMES.veneer.password.rule) ?? 'rule') : text
	}

	#print(
		part: Element,
		notice: VeneerPasswordNotice,
		describe: (notice: VeneerPasswordNotice) => string,
	): void {
		const text = describe(notice)
		if (part.textContent === text) return
		if (!this.#texts.has(part)) this.#texts.set(part, [...part.childNodes])
		part.textContent = text
	}

	#parts(name: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll(`[${name}]`)].filter(isBrowserElement)
	}

	// Writes the state onto each bound button that can wear `aria-pressed`, with the class that paints it, as the fullscreen engine does.
	#project(revealed: boolean): void {
		for (const button of this.#element.ownerDocument.querySelectorAll(
			'button[command="--reveal"][commandfor]',
		)) {
			const role = button.getAttribute('role')
			if (
				isBrowserButton(button) &&
				button.commandForElement === this.#element &&
				(role === null || role === 'button')
			) {
				const paint = CLASS_NAMES.bootstrap.composables.active
				this.#hold.attributes.acquire(button, 'aria-pressed')
				this.#hold.classes.acquire(button, paint)
				button.classList.toggle(paint, revealed)
				button.setAttribute('aria-pressed', String(revealed))
			}
		}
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
			emitEngineEvent(this.#element, VENEER_PASSWORD_EVENTS.state, next, false)
	}
}
