import type {
	BootstrapAlertInterface,
	BootstrapAlertOptions,
	ComponentContext,
	VisibilityPhase,
} from '../types.js'
import { CLASS_NAMES } from '@src/core'
import { BOOTSTRAP_ALERT_EVENTS } from '../constants.js'
import { awaitTransition, bindEventMap, emitEvent } from '../helpers.js'

/** Owns an alert's cancellable close and detached completion within an engine scope. */
export class BootstrapAlert implements BootstrapAlertInterface {
	#element: HTMLElement
	#context: ComponentContext<BootstrapAlertInterface>
	#lifetime = new AbortController()
	readonly #pending = new Set<AbortController>()
	#unbind: () => void

	/**
	 * Binds the alert's hooks to its owning lifetime.
	 * @param element - Alert host.
	 * @param context - Registry context created by the engine.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapAlertInterface>,
		options: BootstrapAlertOptions = {},
	) {
		this.#element = element
		this.#context = context
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_ALERT_EVENTS, options.on)
	}

	/** Returns the alert host, including after removal. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether this lifetime has ended. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports whether the alert remains connected and open. A host without the fade class needs no show class to stand visible. */
	get visible(): boolean {
		return (
			this.#element.isConnected &&
			this.#pending.size === 0 &&
			(!this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.fade) ||
				this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
		)
	}
	/** Derives the phase from the pending close and the host. */
	get phase(): VisibilityPhase {
		return this.#pending.size ? 'hiding' : this.visible ? 'shown' : 'hidden'
	}

	/** Dispatches a vetoable close and removes the host after its fade. */
	close(): void {
		if (this.destroyed) return
		if (emitEvent(this.#element, BOOTSTRAP_ALERT_EVENTS.close).defaultPrevented || this.destroyed)
			return
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		if (this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.fade)) {
			const pending = new AbortController()
			this.#pending.add(pending)
			void this.#complete(pending)
		} else this.#remove()
	}

	/** Aborts pending removal and releases hooks and registry ownership. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const pending of this.#pending) pending.abort()
		this.#pending.clear()
		this.#unbind()
		this.#context.release(this)
	}

	async #complete(pending: AbortController): Promise<void> {
		await awaitTransition(this.#element, true, pending.signal)
		if (pending.signal.aborted) return
		this.#pending.delete(pending)
		this.#remove()
	}

	#remove(): void {
		this.#element.remove()
		emitEvent(this.#element, BOOTSTRAP_ALERT_EVENTS.remove)
		this.destroy()
	}
}
