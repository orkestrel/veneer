import type {
	AlertInterface,
	AlertOptions,
	EngineRegistryInterface,
	VisibilityPhase,
} from './types.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { WIRE_EVENTS } from './constants.js'
import { awaitTransition, bindEventMap, emitEvent } from './helpers.js'

/** Owns an alert's cancellable close and detached completion within an engine scope. */
export class Alert implements AlertInterface {
	#element: HTMLElement
	#owner: EngineRegistryInterface
	#lifetime = new AbortController()
	#pending = new Set<AbortController>()
	#unbind: () => void

	/**
	 * Binds the alert's hooks to its owning lifetime.
	 * @param element - Alert host.
	 * @param owner - Registry context created by the engine.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: AlertOptions = {}) {
		this.#element = element
		this.#owner = owner
		this.#unbind = bindEventMap(element, WIRE_EVENTS.alert, options.on)
		owner.own('alert', this)
	}

	/** Returns the alert host, including after removal. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether this lifetime has ended. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports whether the alert remains connected and open. */
	get visible(): boolean {
		return (
			this.#element.isConnected &&
			this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show) &&
			this.#pending.size === 0
		)
	}
	/** Derives the phase from the pending close and the host. */
	get phase(): VisibilityPhase {
		return this.#pending.size ? 'hiding' : this.visible ? 'shown' : 'hidden'
	}

	/** Dispatches a vetoable close and removes the host after its fade. */
	close(): void {
		if (this.destroyed) return
		if (emitEvent(this.#element, WIRE_EVENTS.alert.close).defaultPrevented || this.destroyed) return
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
		this.#owner.release('alert', this)
		this.#unbind()
	}

	async #complete(pending: AbortController): Promise<void> {
		await awaitTransition(this.#element, true, pending.signal)
		if (pending.signal.aborted) return
		this.#pending.delete(pending)
		this.#remove()
	}

	#remove(): void {
		this.#element.remove()
		emitEvent(this.#element, WIRE_EVENTS.alert.remove)
		this.destroy()
	}
	static {
		Engine.install('alert', {
			create: (element, owner) => new Alert(element, owner),
			dispatch: (component) => {
				if (component instanceof Alert) component.close()
			},
		})
	}
}
