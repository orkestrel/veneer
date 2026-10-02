import type {
	EngineRegistryInterface,
	ToastInterface,
	ToastOptions,
	VisibilityPhase,
} from './types.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { BROWSER_DEFAULTS, UNDECLARED_CLASS_NAMES, WIRE_EVENTS } from './constants.js'
import {
	awaitTransition,
	bindEventMap,
	emitEvent,
	readInput,
	reflow,
	resolveToastOptions,
} from './helpers.js'

/** Owns a toast's transitions, automatic dismissal, and interaction holds. */
export class Toast implements ToastInterface {
	#element: HTMLElement
	#owner: EngineRegistryInterface
	#options: ToastOptions
	#lifetime = new AbortController()
	#pending = new Map<AbortController, 'showing' | 'hiding'>()
	#timer: number | undefined
	#mouse = false
	#keyboard = false
	#unbind: () => void

	/**
	 * Resolves markup options and binds hooks and interaction listeners.
	 * @param element - Bootstrap toast host.
	 * @param owner - Owning registry scope.
	 * @param options - Typed leaves overriding markup.
	 */
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: ToastOptions = {}) {
		this.#element = element
		this.#owner = owner
		this.#options = resolveToastOptions(readInput(element, 'toast'), options)
		this.#unbind = bindEventMap(element, WIRE_EVENTS.toast, options.on)
		owner.own('toast', this)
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
	/** Derives the phase from the latest pending operation and the shown class. */
	get phase(): VisibilityPhase {
		return (
			Array.from(this.#pending.values()).at(-1) ??
			(this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show)
				? 'shown'
				: 'hidden')
		)
	}

	/** Writes Bootstrap's show sequence and schedules dismissal after completion. */
	show(): void {
		if (this.destroyed) return
		if (emitEvent(this.#element, WIRE_EVENTS.toast.show).defaultPrevented || this.destroyed) return
		this.#clear()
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

	/** Writes Bootstrap's hide sequence after its vetoable event. */
	hide(): void {
		if (this.destroyed || !this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
			return
		if (emitEvent(this.#element, WIRE_EVENTS.toast.hide).defaultPrevented || this.destroyed) return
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
		this.#owner.release('toast', this)
		this.#unbind()
	}

	async #wait(pending: AbortController): Promise<void> {
		await awaitTransition(this.#element, true, pending.signal)
		if (pending.signal.aborted) return
		const phase = this.#pending.get(pending)
		this.#pending.delete(pending)
		if (phase === 'showing') this.#open()
		else this.#close()
	}

	#open(): void {
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.showing)
		emitEvent(this.#element, WIRE_EVENTS.toast.open)
		this.#schedule()
	}

	#close(): void {
		this.#element.classList.add(UNDECLARED_CLASS_NAMES.hide)
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.showing,
			CLASS_NAMES.bootstrap.composables.show,
		)
		emitEvent(this.#element, WIRE_EVENTS.toast.close)
	}

	#schedule(): void {
		if (this.destroyed || !this.#options.dismiss?.automatic || this.#mouse || this.#keyboard) return
		this.#timer = window.setTimeout(
			() => this.hide(),
			this.#options.dismiss.delay ?? BROWSER_DEFAULTS.toast.delay,
		)
	}

	#clear(): void {
		window.clearTimeout(this.#timer)
		this.#timer = undefined
	}

	#interact(event: Event): void {
		const entering = event.type === 'mouseover' || event.type === 'focusin'
		if (event.type === 'mouseover' || event.type === 'mouseout') this.#mouse = entering
		else this.#keyboard = entering
		if (entering) {
			this.#clear()
			return
		}
		const realm = this.#element.ownerDocument.defaultView ?? window
		const related = 'relatedTarget' in event ? event.relatedTarget : undefined
		if (related instanceof realm.Node && this.#element.contains(related)) return
		this.#schedule()
	}
	static {
		Engine.install('toast', {
			create: (element, owner) => new Toast(element, owner),
			dispatch: (component) => {
				if (component instanceof Toast) component.hide()
			},
		})
	}
}
