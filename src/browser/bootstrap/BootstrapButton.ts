import type {
	BootstrapButtonInterface,
	BootstrapButtonOptions,
	ComponentContext,
} from '../types.js'
import { CLASS_NAMES } from '../../core/constants.js'
import { BOOTSTRAP_BUTTON_EVENTS } from '../constants.js'
import { bindEventMap, emitEvent } from '../helpers.js'

/** Owns a button's synchronous pressed-state writes and toggle notification. */
export class BootstrapButton implements BootstrapButtonInterface {
	#element: HTMLElement
	#context: ComponentContext<BootstrapButtonInterface>
	#lifetime = new AbortController()
	#unbind: () => void

	/**
	 * Binds hooks for one registered button lifetime.
	 * @param element - Bootstrap toggle host.
	 * @param context - Context for lookup and ownership of this kind.
	 * @param options - Initial toggle hook.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapButtonInterface>,
		options: BootstrapButtonOptions = {},
	) {
		this.#element = element
		this.#context = context
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_BUTTON_EVENTS, options.on)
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
		emitEvent(this.#element, BOOTSTRAP_BUTTON_EVENTS.toggle, { active: this.active })
	}

	/** Releases hooks and registry ownership while retaining the pressed state. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#context.release(this)
		this.#unbind()
	}
}
