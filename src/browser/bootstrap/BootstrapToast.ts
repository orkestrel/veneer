import type {
	ComponentContext,
	BootstrapToastInterface,
	BootstrapToastOptions,
	VeneerHoldInterface,
	VisibilityPhase,
} from '../types.js'
import { VeneerHold } from '../VeneerHold.js'
import { parseInput } from '../parsers.js'
import { CLASS_NAMES } from '@src/core'
import {
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	BOOTSTRAP_TOAST_DEFAULTS,
	UNDECLARED_CLASS_NAMES,
	BOOTSTRAP_TOAST_EVENTS,
} from '../constants.js'
import {
	awaitTransition,
	bindEventMap,
	emitEvent,
	reflow,
	resolveToastOptions,
	returnFocus,
} from '../helpers.js'
import { isBrowserElement, isRealmNode } from '../validators.js'

/** Owns a toast's transitions, automatic dismissal, interaction pauses, and focus return. */
export class BootstrapToast implements BootstrapToastInterface {
	#element: HTMLElement
	#context: ComponentContext<BootstrapToastInterface>
	#options: BootstrapToastOptions
	#lifetime = new AbortController()
	readonly #pending = new Map<AbortController, 'showing' | 'hiding'>()
	#timer: number | undefined
	#hovered = false
	#focused = false
	#origin: HTMLElement | undefined
	#pressed = false
	#returning = false
	#hold: VeneerHoldInterface = new VeneerHold()
	#unbind: () => void

	/**
	 * Resolves markup options and binds hooks and interaction listeners.
	 * @param element - Bootstrap toast host.
	 * @param context - Context for lookup and ownership of this kind.
	 * @param options - Typed leaves overriding markup.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapToastInterface>,
		options: BootstrapToastOptions = {},
	) {
		this.#element = element
		this.#context = context
		this.#options = resolveToastOptions(parseInput(element), options)
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_TOAST_EVENTS, options.on)
		if (this.#options.dismiss?.overlay)
			for (const name of [BOOTSTRAP_MODAL_EVENTS.show, BOOTSTRAP_OFFCANVAS_EVENTS.show])
				element.ownerDocument.addEventListener(name, () => this.hide(), {
					signal: this.#lifetime.signal,
				})
		// A press leaves the ring on a control that a key focused before, so the last input decides.
		for (const [target, name] of [
			[element, 'pointerdown'],
			[element.ownerDocument, 'keydown'],
		] as const)
			target.addEventListener(name, () => (this.#pressed = name === 'pointerdown'), {
				capture: true,
				signal: this.#lifetime.signal,
			})
		for (const name of ['mouseover', 'mouseout', 'focusin', 'focusout'])
			element.addEventListener(name, (event) => this.#interact(event), {
				signal: this.#lifetime.signal,
			})
	}

	/** Returns the toast host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Derives the accepted open state from the class and pending transition. */
	get visible(): boolean {
		return (
			this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show) &&
			this.phase !== 'hiding'
		)
	}
	/** Derives the phase from the pending transitions, which share one phase, and the shown class. */
	get phase(): VisibilityPhase {
		const phases = new Set(this.#pending.values())
		if (phases.has('hiding')) return 'hiding'
		if (phases.has('showing')) return 'showing'
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show)
			? 'shown'
			: 'hidden'
	}

	/** Writes Bootstrap's show sequence after its vetoable event and schedules dismissal after completion. Supersedes a pending hide, which emits no completion event. */
	show(): void {
		if (this.destroyed) return
		if (emitEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.show).defaultPrevented || this.destroyed)
			return
		this.#clear()
		this.#discard('hiding')
		if (this.#options.animation) this.#element.classList.add(CLASS_NAMES.bootstrap.composables.fade)
		this.#element.classList.remove(UNDECLARED_CLASS_NAMES.hide)
		reflow(this.#element)
		this.#element.classList.add(
			CLASS_NAMES.bootstrap.composables.show,
			CLASS_NAMES.bootstrap.composables.showing,
		)
		if (this.#options.animation) {
			const pending = new AbortController()
			this.#pending.set(pending, 'showing')
			void this.#wait(pending)
		} else this.#open()
	}

	/** Writes Bootstrap's hide sequence after its vetoable event. Supersedes a pending show, which emits no completion event. A focus a key gave the toast returns to the element that held it before, or to the main landmark when that element is gone. */
	hide(): void {
		if (this.destroyed || !this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
			return
		if (emitEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.hide).defaultPrevented || this.destroyed)
			return
		this.#clear()
		this.#discard('showing')
		// The fade can drop the focus to the body, so the hide reads it here.
		const { activeElement } = this.#element.ownerDocument
		this.#returning =
			!this.#pressed &&
			activeElement !== null &&
			this.#element.contains(activeElement) &&
			activeElement.matches(':focus-visible')
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.showing)
		if (this.#options.animation) {
			const pending = new AbortController()
			this.#pending.set(pending, 'hiding')
			void this.#wait(pending)
		} else this.#close()
	}

	/** Aborts timers and waits, removes the shown class, and releases owned listeners. */
	destroy(): void {
		if (this.destroyed) return
		this.#clear()
		this.#lifetime.abort()
		for (const pending of this.#pending.keys()) pending.abort()
		this.#pending.clear()
		if (this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
			this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#hold.release()
		this.#unbind()
		this.#context.release(this)
	}

	async #wait(pending: AbortController): Promise<void> {
		await awaitTransition(this.#element, true, pending.signal)
		if (pending.signal.aborted) return
		const phase = this.#pending.get(pending)
		this.#pending.delete(pending)
		if (phase === 'showing') this.#open()
		else this.#close()
	}

	#discard(phase: 'showing' | 'hiding'): void {
		for (const [pending, current] of this.#pending) {
			if (current !== phase) continue
			pending.abort()
			this.#pending.delete(pending)
		}
	}

	#open(): void {
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.showing)
		emitEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.open)
		this.#schedule()
	}

	#close(): void {
		this.#element.classList.add(UNDECLARED_CLASS_NAMES.hide)
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.showing,
			CLASS_NAMES.bootstrap.composables.show,
		)
		emitEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.close)
		if (this.#returning && !this.destroyed && !this.visible) this.#restore()
		this.#returning = false
	}

	#restore(): void {
		const element = this.#element
		returnFocus(element, this.#origin)
		const document = element.ownerDocument
		const main = document.querySelector('main, [role="main"]')
		const { activeElement } = document
		if (
			activeElement !== null &&
			activeElement !== document.body &&
			!element.contains(activeElement)
		)
			return
		if (!isBrowserElement(main)) return
		if (!main.hasAttribute('tabindex')) {
			this.#hold.attributes.acquire(main, 'tabindex')
			main.setAttribute('tabindex', '-1')
			main.addEventListener('blur', () => this.#hold.release(), {
				once: true,
				signal: this.#lifetime.signal,
			})
		}
		returnFocus(element, main)
	}

	#schedule(): void {
		if (this.destroyed || !this.#options.dismiss?.automatic || this.#hovered || this.#focused)
			return
		if (!this.visible) return
		this.#clear()
		this.#timer = window.setTimeout(
			() => this.hide(),
			this.#options.dismiss.delay ?? BOOTSTRAP_TOAST_DEFAULTS.delay,
		)
	}

	#clear(): void {
		window.clearTimeout(this.#timer)
		this.#timer = undefined
	}

	#interact(event: Event): void {
		const entering = event.type === 'mouseover' || event.type === 'focusin'
		if (event.type === 'mouseover' || event.type === 'mouseout') this.#hovered = entering
		else this.#focused = entering
		const related = 'relatedTarget' in event ? event.relatedTarget : undefined
		if (event.type === 'focusin' && !(isRealmNode(related) && this.#element.contains(related)))
			this.#origin = isBrowserElement(related) ? related : undefined
		if (entering) {
			this.#clear()
			return
		}
		if (isRealmNode(related) && this.#element.contains(related)) return
		this.#schedule()
	}
}
