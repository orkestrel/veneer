import type {
	VeneerHoldInterface,
	ComponentContext,
	VeneerConfirmGate,
	VeneerConfirmInterface,
	VeneerConfirmOptions,
	VeneerConfirmEventMap,
} from './types.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	attempt,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isBoolean,
	isNumber,
} from '@orkestrel/contract'
import {
	BOOTSTRAP_OFFCANVAS_PANEL,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	VENEER_CONFIRM_DEFAULTS,
	VENEER_CONFIRM_EVENTS,
	VENEER_CONFIRM_ICON,
} from './constants.js'
import {
	bindEventMap,
	buildIcon,
	emitVeneerEvent,
	holdWidth,
	matchesDisabledElement,
	matchesVisibleElement,
	resolveDismissTarget,
	buildVeneerError,
} from './helpers.js'
import { VeneerHold } from './VeneerHold.js'
import { VeneerToneHold } from './VeneerToneHold.js'
import {
	isHTMLButtonElement,
	isHTMLElement,
	isRealmKeyboardEvent,
	isRealmMouseEvent,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'

/** Owns a button's two-press confirmation, its armed label, kept paint and output, guarded surface, and the window that ends it. */
export class VeneerConfirm implements VeneerConfirmInterface {
	static readonly #variants: ReadonlySet<string> = new Set([
		CLASS_NAMES.veneer.components.btn.body,
		CLASS_NAMES.bootstrap.components.btn.link,
		...Object.entries(CLASS_NAMES.bootstrap.components.btn.outline).flatMap(([key, outline]) => [
			outline,
			`${CLASS_NAMES.bootstrap.components.btn.base}-${key}`,
		]),
	])
	static #passes = new WeakMap<HTMLElement, Event>()
	static #outputs = new WeakMap<
		HTMLOutputElement,
		{
			readonly owner: VeneerConfirm
			readonly rest: readonly Node[]
			readonly written: Text
			readonly sentence: string
		}
	>()

	static #holds(
		output: HTMLOutputElement,
		entry: { readonly written: Text; readonly sentence: string },
	): boolean {
		return (
			output.childNodes.length === 1 &&
			output.firstChild === entry.written &&
			entry.written.data === entry.sentence
		)
	}

	#element: HTMLButtonElement
	#context: ComponentContext<VeneerConfirmInterface>
	#options: typeof VENEER_CONFIRM_DEFAULTS & VeneerConfirmOptions
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#observer: MutationObserver | undefined
	// The documents whose window already carries the gates.
	readonly #documents = new WeakSet<Document>()
	#read = new WeakSet<Event>()
	#gate: VeneerConfirmGate | undefined
	readonly #tone = new VeneerToneHold()

	/**
	 * Gates a native button and listens ahead of every page listener for its presses.
	 * @param element - Native button whose action waits for a second press.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Armed label or output wording, window, kept resting content, surface guard, initial hooks, and which presses arm; explicit `kept` and `guarded` options override `data-vn-confirm-kept` and `data-vn-confirm-guarded`.
	 * @throws Thrown when the host is not a native button: VeneerError with code CONFIRM_BUTTON.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerConfirmInterface>,
		options: VeneerConfirmOptions = {},
	) {
		if (!isHTMLButtonElement(element))
			throw new VeneerError('The confirmation host must be a native button', {
				code: 'CONFIRM_BUTTON',
			})
		this.#element = element
		this.#context = context
		this.#options = resolveOptions(
			{
				...(element.hasAttribute(ATTRIBUTE_NAMES.veneer.confirm.kept) ? { kept: true } : {}),
				...(element.hasAttribute(ATTRIBUTE_NAMES.veneer.confirm.guarded) ? { guarded: true } : {}),
				...pickDefined(options),
			},
			{
				describe: optionalOption(isComponentHandler<NonNullable<VeneerConfirmOptions['describe']>>),
				// Zero and a number that is not finite keep the button armed.
				duration: defaultOption(isNumber, VENEER_CONFIRM_DEFAULTS.duration),
				guarded: defaultOption(isBoolean, VENEER_CONFIRM_DEFAULTS.guarded),
				kept: defaultOption(isBoolean, VENEER_CONFIRM_DEFAULTS.kept),
				when: optionalOption(isComponentHandler<NonNullable<VeneerConfirmOptions['when']>>),
				on: optionalOption(isComponentHooks<VeneerConfirmEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerConfirm', 'CONFIRM_OPTIONS') },
		)
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_CONFIRM_EVENTS, this.#options.on)
			// A close can reach the surface before any contact reaches the button, so a guard also hears the move.
			if (this.#options.guarded) this.#observer = new MutationObserver(() => this.#follow())
			this.#follow()
			// The button's own listeners move with it, and the first contact binds the window it stands in.
			for (const name of ['pointerdown', 'focusin', 'keydown', 'click'])
				element.addEventListener(
					name,
					(event) => {
						this.#follow()
						this.receive(event)
					},
					{ capture: true, signal: this.#lifetime.signal },
				)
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
	 * name of a host that carries `aria-label` or `aria-labelledby`. Under `kept`, arming trades a
	 * known button variant class for `btn-danger`, writes a non-empty `describe` sentence into each
	 * `output[for]` naming the button, and sets `data-vn-tone="warning"` on each output's nearest
	 * toned ancestor-or-self, restoring each on disarm where it still holds the engine's write.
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
			if (this.#options.guarded) {
				const surface = this.#surface()
				if (surface !== undefined) VeneerConfirm.#passes.set(surface, event)
			}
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
		this.#observer?.disconnect()
		this.#restore()
		this.#unbind?.()
		this.#context.release(this)
	}

	// Binds the gates one time in each document the button stands in, and keeps them for its return.
	#follow(): void {
		const document = this.#element.ownerDocument
		if (this.destroyed || this.#documents.has(document)) return
		this.#documents.add(document)
		const realm = document.defaultView ?? window
		const listenerOptions = { capture: true, signal: this.#lifetime.signal }
		// The window's capture phase runs before the scope's document routes and every page listener.
		realm.addEventListener('click', (event) => this.receive(event), listenerOptions)
		realm.addEventListener('keydown', (event) => this.receive(event), listenerOptions)
		if (!this.#options.guarded) return
		this.#observer?.observe(document, { childList: true, subtree: true })
		document.addEventListener(
			BOOTSTRAP_MODAL_EVENTS.hide,
			(event) => this.#guard(event, 'modal'),
			listenerOptions,
		)
		document.addEventListener(
			BOOTSTRAP_OFFCANVAS_EVENTS.hide,
			(event) => this.#guard(event, 'offcanvas'),
			listenerOptions,
		)
	}

	#arm(): void {
		const element = this.#element
		const kept = this.#options.kept
		const described = this.#options.describe?.(element)
		if (this.destroyed) return
		const word = kept ? undefined : (described ?? 'Confirm')
		const hold = new VeneerHold()
		if (word !== undefined) holdWidth(element, hold)
		hold.attributes.acquire(element, ATTRIBUTE_NAMES.veneer.confirm.armed)
		element.setAttribute(ATTRIBUTE_NAMES.veneer.confirm.armed, '')
		const rest = word === undefined ? [] : this.#relabel(word, hold)
		const paint = kept ? this.#paint(element) : undefined
		const outputs =
			kept && described !== undefined && described !== '' ? this.#announce(element, described) : []
		const { duration } = this.#options
		const timer =
			duration > 0 && Number.isFinite(duration)
				? setTimeout(() => this.#disarm(), Math.min(duration, 2147483647))
				: undefined
		this.#gate = {
			hold,
			rest,
			timer,
			...(paint === undefined ? {} : { paint }),
			outputs,
		}
		emitVeneerEvent(element, VENEER_CONFIRM_EVENTS.arm, {}, false)
		if (this.armed && element.ownerDocument.activeElement !== element)
			element.focus({ preventScroll: true })
	}

	#paint(element: HTMLButtonElement): { readonly rest: string | undefined } | undefined {
		const base = CLASS_NAMES.bootstrap.components.btn.base
		const danger = CLASS_NAMES.bootstrap.components.btn.danger
		if (!element.classList.contains(base) || element.classList.contains(danger)) return undefined
		const variant = [...element.classList].find((name) => VeneerConfirm.#variants.has(name))
		if (variant !== undefined) {
			element.classList.replace(variant, danger)
			return { rest: variant }
		}
		element.classList.add(danger)
		return { rest: undefined }
	}

	#announce(element: HTMLButtonElement, sentence: string): readonly HTMLOutputElement[] {
		if (element.id === '') return []
		const outputs = Array.from(
			element.ownerDocument.querySelectorAll<HTMLOutputElement>('output[for]'),
		).filter((output) => output.htmlFor.contains(element.id))
		if (outputs.length === 0) return []
		const toneAttribute = ATTRIBUTE_NAMES.veneer.tone
		const tones: HTMLElement[] = []
		for (const output of outputs) {
			const last = VeneerConfirm.#outputs.get(output)
			const rest =
				last !== undefined && VeneerConfirm.#holds(output, last)
					? last.rest
					: Array.from(output.childNodes)
			const written = output.ownerDocument.createTextNode(sentence)
			VeneerConfirm.#outputs.set(output, { owner: this, rest, written, sentence })
			output.replaceChildren(written)
			const carrier = output.closest(`[${toneAttribute}]`)
			if (isHTMLElement(carrier) && !tones.includes(carrier)) tones.push(carrier)
		}
		for (const carrier of tones) this.#tone.acquire(carrier, 'warning')
		return outputs
	}

	#surface(kind?: 'modal' | 'offcanvas'): HTMLElement | undefined {
		const element = this.#element
		const dismiss = element.getAttribute('data-bs-dismiss')
		if (dismiss !== 'modal' && dismiss !== 'offcanvas') return undefined
		if (kind !== undefined && dismiss !== kind) return undefined
		const selector =
			dismiss === 'modal'
				? `.${CLASS_NAMES.bootstrap.components.modal.base}`
				: BOOTSTRAP_OFFCANVAS_PANEL
		return resolveDismissTarget(element, selector)[0]
	}

	#guard(event: Event, kind: 'modal' | 'offcanvas'): void {
		const element = this.#element
		if (this.destroyed || event.defaultPrevented) return
		const surface = this.#surface(kind)
		if (surface === undefined || event.target !== surface) return
		// A responsive offcanvas widening past its breakpoint clears drawer state without trapping.
		if (
			kind === 'offcanvas' &&
			!surface.classList.contains(CLASS_NAMES.bootstrap.components.offcanvas.base) &&
			(surface.ownerDocument.defaultView ?? window).getComputedStyle(surface).position !== 'fixed'
		)
			return
		const pass = VeneerConfirm.#passes.get(surface)
		if (pass !== undefined && pass.eventPhase !== pass.NONE) return
		if (
			matchesDisabledElement(element, true) ||
			element.matches(':disabled') ||
			element.closest('[inert]') !== null ||
			!matchesVisibleElement(element)
		)
			return
		try {
			if (this.#options.when?.(element) === false) return
		} catch (error) {
			event.preventDefault()
			throw error
		}
		event.preventDefault()
		if (!this.armed && !this.destroyed) this.#arm()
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
		const element = this.#element
		if (!this.#options.kept) element.replaceChildren(...gate.rest)
		if (gate.paint !== undefined) {
			const danger = CLASS_NAMES.bootstrap.components.btn.danger
			const untouched =
				element.classList.contains(danger) &&
				![...element.classList].some((name) => name !== danger && VeneerConfirm.#variants.has(name))
			if (untouched) {
				if (gate.paint.rest !== undefined) element.classList.replace(danger, gate.paint.rest)
				else element.classList.remove(danger)
			}
		}
		for (const output of gate.outputs) {
			const entry = VeneerConfirm.#outputs.get(output)
			if (entry?.owner !== this) continue
			VeneerConfirm.#outputs.delete(output)
			if (VeneerConfirm.#holds(output, entry)) output.replaceChildren(...entry.rest)
		}
		this.#tone.release()
		gate.hold.release()
		return true
	}
}
