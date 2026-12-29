import type {
	ComponentContext,
	ComponentKey,
	BootstrapToastInterface,
	BootstrapToastOptions,
	VeneerHoldInterface,
	VisibilityPhase,
} from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { VeneerHold } from '../VeneerHold.js'
import { parseBootstrapInput } from '../parsers.js'
import { CLASS_NAMES } from '@src/core'
import {
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	UNDECLARED_CLASS_NAMES,
	BOOTSTRAP_TOAST_EVENTS,
} from '../constants.js'
import {
	awaitTransition,
	bindEventMap,
	emitBootstrapEvent,
	reflow,
	resolveToastOptions,
	returnFocus,
} from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'
import { isHTMLElement, isRealmNode } from '../validators.js'

/** Owns a toast's transitions, automatic dismissal, interaction pauses, and focus return. */
export class BootstrapToast implements BootstrapToastInterface {
	static #key: ComponentKey<BootstrapToastInterface> = Object.freeze({
		name: 'toast',
		is: (value: unknown): value is BootstrapToast => isInstance(value, BootstrapToast),
	})
	#element: HTMLElement
	#context: ComponentContext<BootstrapToastInterface>
	#options: BootstrapToastOptions
	#lifetime = new AbortController()
	readonly #waits = new Map<AbortController, 'showing' | 'hiding'>()
	#timer: number | undefined
	#hovered = false
	#focused = false
	#origin: HTMLElement | undefined
	#pressed = false
	#returnDue = false
	#hold: VeneerHoldInterface = new VeneerHold()
	#unbind: (() => void) | undefined

	/**
	 * Resolves markup options and binds hooks, overlay dismissal listeners, and interaction listeners.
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
		this.#options = resolveToastOptions(parseBootstrapInput(element), options)
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_TOAST_EVENTS, options.on)
		if (this.#options.overlay)
			for (const name of [
				BOOTSTRAP_MODAL_EVENTS.show,
				BOOTSTRAP_MODAL_EVENTS.shown,
				BOOTSTRAP_OFFCANVAS_EVENTS.show,
				BOOTSTRAP_OFFCANVAS_EVENTS.shown,
			])
				element.ownerDocument.addEventListener(
					name,
					(event) => {
						if (!event.defaultPrevented) this.hide()
					},
					{ signal: this.#lifetime.signal },
				)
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
			element.addEventListener(name, (event) => this.#receive(event), {
				signal: this.#lifetime.signal,
			})
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapToastInterface | null {
		return VeneerRegistry.find(BootstrapToast.#key, element) ?? null
	}

	/**
	 * Returns the live component of a host, and creates it when the host has none.
	 * @param element - Host, or a selector of the global document.
	 * @param config - Options of a created component; a live component keeps its own.
	 * @returns The live component.
	 * @throws Thrown when no HTML element matches: VeneerError with code COMPONENT_ELEMENT.
	 */
	static getOrCreateInstance(
		element: string | Element,
		config: BootstrapToastOptions = {},
	): BootstrapToastInterface {
		return VeneerRegistry.resolve(
			BootstrapToast.#key,
			element,
			config,
			(host, context) => new BootstrapToast(host, context, config),
		)
	}

	/** Returns the DOM restoration owner of the `tabindex` a returned focus writes on the main landmark. Present from construction and retained after release or teardown; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Returns the toast host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports whether the host has class `show`, which a hide removes after its transition. */
	isShown(): boolean {
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show)
	}
	/** Derives the phase from the pending transitions, which share one phase, and the shown class. */
	get phase(): VisibilityPhase {
		const phases = new Set(this.#waits.values())
		if (phases.has('hiding')) return 'hiding'
		if (phases.has('showing')) return 'showing'
		return this.isShown() ? 'shown' : 'hidden'
	}

	/** Writes Bootstrap's show sequence after its vetoable event and schedules dismissal after completion. Supersedes a pending hide, which emits no completion event. */
	show(): void {
		if (this.isDisposed()) return
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.show).defaultPrevented ||
			this.isDisposed()
		)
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
			const wait = new AbortController()
			this.#waits.set(wait, 'showing')
			void this.#wait(wait)
		} else this.#open()
	}

	/** Writes Bootstrap's hide sequence after its vetoable event. Ignores a second call during a hide transition or after a hide listener already ran one, and supersedes a pending show, which emits no completion event. A focus a key gave the toast returns to the element that held it before, or to the main landmark when that element is gone. */
	hide(): void {
		if (this.isDisposed() || !this.isShown() || this.phase === 'hiding') return
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.hide).defaultPrevented ||
			this.isDisposed() ||
			!this.isShown() ||
			new Set(this.#waits.values()).has('hiding')
		)
			return
		this.#clear()
		this.#discard('showing')
		// The fade can drop the focus to the body, so the hide reads it here.
		const { activeElement } = this.#element.ownerDocument
		this.#returnDue =
			!this.#pressed &&
			activeElement !== null &&
			this.#element.contains(activeElement) &&
			activeElement.matches(':focus-visible')
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.showing)
		if (this.#options.animation) {
			const wait = new AbortController()
			this.#waits.set(wait, 'hiding')
			void this.#wait(wait)
		} else this.#close()
	}

	/** Aborts timers and waits, removes the shown class, and releases owned listeners. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#clear()
		this.#lifetime.abort()
		for (const wait of this.#waits.keys()) wait.abort()
		this.#waits.clear()
		if (this.isShown()) this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#hold.release()
		this.#unbind?.()
		this.#context.release(this)
	}

	async #wait(wait: AbortController): Promise<void> {
		await awaitTransition(this.#element, true, wait.signal)
		if (wait.signal.aborted) return
		const phase = this.#waits.get(wait)
		this.#waits.delete(wait)
		if (phase === 'showing') this.#open()
		else this.#close()
	}

	#discard(phase: 'showing' | 'hiding'): void {
		for (const [wait, current] of this.#waits) {
			if (current !== phase) continue
			wait.abort()
			this.#waits.delete(wait)
		}
	}

	#open(): void {
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.showing)
		emitBootstrapEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.shown)
		this.#schedule()
	}

	#close(): void {
		this.#element.classList.add(UNDECLARED_CLASS_NAMES.hide)
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.showing,
			CLASS_NAMES.bootstrap.composables.show,
		)
		emitBootstrapEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.hidden)
		const { phase } = this
		if (this.#returnDue && !this.isDisposed() && phase !== 'showing' && phase !== 'shown')
			this.#restore()
		this.#returnDue = false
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
		if (!isHTMLElement(main)) return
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
		if (this.isDisposed() || !this.#options.autohide || this.#hovered || this.#focused) return
		if (!this.isShown() || this.phase === 'hiding') return
		this.#clear()
		this.#timer = window.setTimeout(() => this.hide(), this.#options.delay)
	}

	#clear(): void {
		window.clearTimeout(this.#timer)
		this.#timer = undefined
	}

	#receive(event: Event): void {
		const enters = event.type === 'mouseover' || event.type === 'focusin'
		if (event.type === 'mouseover' || event.type === 'mouseout') this.#hovered = enters
		else this.#focused = enters
		const related = 'relatedTarget' in event ? event.relatedTarget : undefined
		if (event.type === 'focusin' && !(isRealmNode(related) && this.#element.contains(related)))
			this.#origin = isHTMLElement(related) ? related : undefined
		if (enters) {
			this.#clear()
			return
		}
		if (isRealmNode(related) && this.#element.contains(related)) return
		this.#schedule()
	}
}
