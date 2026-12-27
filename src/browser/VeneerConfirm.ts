import type {
	VeneerHoldInterface,
	ComponentContext,
	VeneerConfirmGate,
	VeneerConfirmInterface,
	VeneerConfirmOptions,
	VeneerConfirmEventMap,
} from './types.js'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import {
	attempt,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isBoolean,
	isNumber,
} from '@orkestrel/contract'
import { VENEER_CONFIRM_DEFAULTS, VENEER_CONFIRM_EVENTS, VENEER_CONFIRM_ICON } from './constants.js'
import {
	bindEventMap,
	buildIcon,
	emitVeneerEvent,
	holdWidth,
	matchesDisabledElement,
	buildVeneerError,
} from './helpers.js'
import { VeneerHold } from './VeneerHold.js'
import {
	isHTMLButtonElement,
	isRealmKeyboardEvent,
	isRealmMouseEvent,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'

/** Owns a button's two-press confirmation, its armed label, and the window that ends it. */
export class VeneerConfirm implements VeneerConfirmInterface {
	#element: HTMLButtonElement
	#context: ComponentContext<VeneerConfirmInterface>
	#options: typeof VENEER_CONFIRM_DEFAULTS & VeneerConfirmOptions
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#read = new WeakSet<Event>()
	#gate: VeneerConfirmGate | undefined

	/**
	 * Gates a native button and listens ahead of every page listener for its presses.
	 * @param element - Native button whose action waits for a second press.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Armed label wording, window, kept resting content, initial hooks, and which presses arm; the `kept` option overrides the button's `data-vn-confirm-kept`.
	 * @throws Thrown when the host is not a native button: VeneerError with code CONFIRM_BUTTON.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerConfirmInterface>,
		options: VeneerConfirmOptions = {},
	) {
		const realm = element.ownerDocument.defaultView ?? window
		if (!isHTMLButtonElement(element))
			throw new VeneerError('The confirmation host must be a native button', {
				code: 'CONFIRM_BUTTON',
			})
		this.#element = element
		this.#context = context
		this.#options = resolveOptions(
			{
				...(element.hasAttribute(ATTRIBUTE_NAMES.veneer.confirm.kept) ? { kept: true } : {}),
				...pickDefined(options),
			},
			{
				describe: optionalOption(isComponentHandler<NonNullable<VeneerConfirmOptions['describe']>>),
				// Zero and a number that is not finite keep the button armed.
				duration: defaultOption(isNumber, VENEER_CONFIRM_DEFAULTS.duration),
				kept: defaultOption(isBoolean, VENEER_CONFIRM_DEFAULTS.kept),
				when: optionalOption(isComponentHandler<NonNullable<VeneerConfirmOptions['when']>>),
				on: optionalOption(isComponentHooks<VeneerConfirmEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerConfirm', 'CONFIRM_OPTIONS') },
		)
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_CONFIRM_EVENTS, this.#options.on)
			// The window's capture phase runs before the scope's document routes and every page listener.
			const listenerOptions = { capture: true, signal: this.#lifetime.signal }
			realm.addEventListener('click', (event) => this.receive(event), listenerOptions)
			realm.addEventListener('keydown', (event) => this.receive(event), listenerOptions)
			element.addEventListener('focusout', () => this.#disarm(), { signal: this.#lifetime.signal })
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the armed restoration owner, absent while unarmed and after disarm or destruction. The parent owns its lifetime; each arming creates a replacement without reading this property allocating one. */
	get hold(): VeneerHoldInterface | undefined {
		return this.#gate?.hold
	}

	/** Returns the gated button. */
	get element(): HTMLButtonElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports whether the button waits for its second press. */
	get armed(): boolean {
		return this.#gate !== undefined
	}

	/**
	 * Gates one click or Escape key press that reaches the button; an event the gate already read passes untouched.
	 * @remarks
	 * A press while resting arms the button and holds the press back. A press while armed disarms
	 * the button and lets the press act, unless it belongs to a multi-click run. Each repeat of a held
	 * Enter is prevented, so it neither arms the button nor acts. Escape while armed disarms without
	 * acting and stops there, so an enclosing dialog stays open. A disabled button and every other
	 * event pass untouched. The `when` option decides whether a press of the resting button arms it;
	 * a press it declines passes untouched and acts at once. A `when` that throws holds the press back
	 * like an armed press and rethrows, so the error still reaches the error channel.
	 * Arming moves focus to the button. Without the `kept` option it also sets the armed word as the
	 * name of a host that carries `aria-label` or `aria-labelledby`.
	 * @param event - Event whose path the button may lie on.
	 */
	receive(event: Event): void {
		const element = this.#element
		if (this.destroyed || this.#read.has(event) || !event.composedPath().includes(element)) return
		this.#read.add(event)
		if (event.type === 'keydown') {
			if (!isRealmKeyboardEvent(event) || matchesDisabledElement(element, true)) return
			// Chromium clicks a button for each repeat of a held Enter, which would confirm its own arming.
			if (event.key === 'Enter' && event.repeat) event.preventDefault()
			if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !this.armed)
				return
			event.preventDefault()
			event.stopImmediatePropagation()
			this.#disarm()
			return
		}
		if (event.type !== 'click' || matchesDisabledElement(element, true)) return
		if (this.armed && !(isRealmMouseEvent(event) && event.detail > 1)) {
			this.#disarm()
			return
		}
		if (!this.armed) {
			try {
				if (this.#options.when?.(element) === false) return
			} catch (error) {
				event.preventDefault()
				event.stopImmediatePropagation()
				throw error
			}
		}
		event.preventDefault()
		event.stopImmediatePropagation()
		if (!this.armed && !this.destroyed) this.#arm()
	}

	/** Restores the resting button and releases listeners, hooks, and registry ownership. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#restore()
		this.#unbind?.()
		this.#context.release(this)
	}

	#arm(): void {
		const element = this.#element
		const word = this.#options.kept ? undefined : (this.#options.describe?.(element) ?? 'Confirm')
		if (this.destroyed) return
		const hold = new VeneerHold()
		if (word !== undefined) holdWidth(element, hold)
		hold.attributes.acquire(element, ATTRIBUTE_NAMES.veneer.confirm.armed)
		element.setAttribute(ATTRIBUTE_NAMES.veneer.confirm.armed, '')
		const rest = word === undefined ? [] : this.#relabel(word, hold)
		const { duration } = this.#options
		const timer =
			duration > 0 && Number.isFinite(duration)
				? setTimeout(() => this.#disarm(), Math.min(duration, 2147483647))
				: undefined
		this.#gate = { hold, rest, timer }
		emitVeneerEvent(element, VENEER_CONFIRM_EVENTS.arm, {}, false)
		if (this.armed && element.ownerDocument.activeElement !== element)
			element.focus({ preventScroll: true })
	}

	// Shows the warning glyph and the armed word, names the button by that word, and returns the nodes they replaced.
	#relabel(word: string, hold: VeneerHoldInterface): readonly Node[] {
		const element = this.#element
		const rest = Array.from(element.childNodes)
		element.replaceChildren(buildIcon(element.ownerDocument, VENEER_CONFIRM_ICON), ` ${word}`)
		if (element.hasAttribute('aria-labelledby')) {
			hold.attributes.acquire(element, 'aria-labelledby')
			element.removeAttribute('aria-labelledby')
		}
		if (element.hasAttribute('aria-label')) {
			hold.attributes.acquire(element, 'aria-label')
			element.setAttribute('aria-label', word)
		}
		return rest
	}

	#disarm(): void {
		if (this.destroyed || !this.#restore()) return
		emitVeneerEvent(this.#element, VENEER_CONFIRM_EVENTS.disarm, {}, false)
	}

	// Returns whether an armed button was restored.
	#restore(): boolean {
		const gate = this.#gate
		if (gate === undefined) return false
		this.#gate = undefined
		clearTimeout(gate.timer)
		if (!this.#options.kept) this.#element.replaceChildren(...gate.rest)
		gate.hold.release()
		return true
	}
}
