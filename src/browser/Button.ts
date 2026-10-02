import type { ButtonInterface, ButtonOptions, EngineRegistryInterface } from './types.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { WIRE_EVENTS } from './constants.js'
import { bindEventMap, emitEvent } from './helpers.js'

/** Owns a button's synchronous pressed-state writes and toggle notification. */
export class Button implements ButtonInterface {
	#element: HTMLElement
	#owner: EngineRegistryInterface
	#lifetime = new AbortController()
	#unbind: () => void

	/**
	 * Binds hooks for one registered button lifetime.
	 * @param element - Bootstrap toggle host.
	 * @param owner - Owning registry scope.
	 * @param options - Initial toggle hook.
	 */
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: ButtonOptions = {}) {
		this.#element = element
		this.#owner = owner
		this.#unbind = bindEventMap(element, WIRE_EVENTS.button, options.on)
		owner.own('button', this)
	}

	/** Returns the toggle host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reads the pressed state from the host's class. */
	get active(): boolean {
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.active)
	}

	/** Toggles the class before writing ARIA and notifying observers. */
	toggle(): void {
		if (this.destroyed) return
		this.#element.setAttribute(
			'aria-pressed',
			String(this.#element.classList.toggle(CLASS_NAMES.bootstrap.composables.active)),
		)
		emitEvent(this.#element, WIRE_EVENTS.button.toggle, { active: this.active })
	}

	/** Releases hooks and registry ownership while retaining the pressed state. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#owner.release('button', this)
		this.#unbind()
	}
	static {
		Engine.install('button', {
			create: (element, owner) => new Button(element, owner),
			dispatch: (component) => {
				if (component instanceof Button) component.toggle()
			},
		})
	}
}
