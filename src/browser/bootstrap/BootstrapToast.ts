import type {
	ComponentContext,
	BootstrapToastInterface,
	BootstrapToastOptions,
	VisibilityPhase,
} from '../types.js'
import { parseInput } from '../parsers.js'
import { CLASS_NAMES } from '@src/core'
import {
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
} from '../helpers.js'
import { isRealmNode } from '../validators.js'

/** Owns a toast's transitions, automatic dismissal, and interaction pauses. */
export class BootstrapToast implements BootstrapToastInterface {
	#element: HTMLElement
	#context: ComponentContext<BootstrapToastInterface>
	#options: BootstrapToastOptions
	#lifetime = new AbortController()
	#pending = new Map<AbortController, 'showing' | 'hiding'>()
	#timer: number | undefined
	#mouse = false
	#keyboard = false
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
			for (const name of ['show.bs.modal', 'show.bs.offcanvas'])
				element.ownerDocument.addEventListener(name, () => this.hide(), {
					signal: this.#lifetime.signal,
				})
		for (const name of ['mouseover', 'mouseout', 'focusin', 'focusout'])
			element.addEventListener(name, (event) => this.#handleTrigger(event), {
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

	/** Writes Bootstrap's hide sequence after its vetoable event. Supersedes a pending show, which emits no completion event. */
	hide(): void {
		if (this.destroyed || !this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
			return
		if (emitEvent(this.#element, BOOTSTRAP_TOAST_EVENTS.hide).defaultPrevented || this.destroyed)
			return
		this.#clear()
		this.#discard('showing')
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
		this.#context.release(this)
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
	}

	#schedule(): void {
		if (this.destroyed || !this.#options.dismiss?.automatic || this.#mouse || this.#keyboard) return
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

	#handleTrigger(event: Event): void {
		const entering = event.type === 'mouseover' || event.type === 'focusin'
		if (event.type === 'mouseover' || event.type === 'mouseout') this.#mouse = entering
		else this.#keyboard = entering
		if (entering) {
			this.#clear()
			return
		}
		const related = 'relatedTarget' in event ? event.relatedTarget : undefined
		if (isRealmNode(related) && this.#element.contains(related)) return
		this.#schedule()
	}
}
