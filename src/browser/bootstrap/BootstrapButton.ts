import type {
	BootstrapButtonInterface,
	BootstrapButtonOptions,
	ComponentContext,
	ComponentKey,
} from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { CLASS_NAMES } from '@src/core'
import { BOOTSTRAP_BUTTON_EVENTS } from '../constants.js'
import { bindEventMap, emitVeneerEvent } from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'

/** Owns a button's synchronous pressed-state writes and toggle notification. */
export class BootstrapButton implements BootstrapButtonInterface {
	static #key: ComponentKey<BootstrapButtonInterface> = Object.freeze({
		name: 'button',
		is: (value: unknown): value is BootstrapButton => isInstance(value, BootstrapButton),
	})
	#element: HTMLElement
	#context: ComponentContext<BootstrapButtonInterface>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined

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

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapButtonInterface | null {
		return VeneerRegistry.find(BootstrapButton.#key, element) ?? null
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
		config: BootstrapButtonOptions = {},
	): BootstrapButtonInterface {
		return VeneerRegistry.resolve(
			BootstrapButton.#key,
			element,
			config,
			(host, context) => new BootstrapButton(host, context, config),
		)
	}

	/** Returns the toggle host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reads the pressed state from the host's class. */
	isActive(): boolean {
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.active)
	}

	/** Toggles or sets the class before writing ARIA and notifying observers when state changes. */
	toggle(force?: boolean): void {
		if (this.isDisposed()) return
		const before = this.isActive()
		const active = this.#element.classList.toggle(CLASS_NAMES.bootstrap.composables.active, force)
		const pressed = String(active)
		if (
			force === undefined ||
			active !== before ||
			this.#element.getAttribute('aria-pressed') !== pressed
		)
			this.#element.setAttribute('aria-pressed', pressed)
		if (active !== before)
			emitVeneerEvent(
				this.#element,
				BOOTSTRAP_BUTTON_EVENTS.toggle,
				{ active: this.isActive() },
				false,
			)
	}

	/** Releases hooks and registry ownership while retaining the pressed state. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#lifetime.abort()
		this.#unbind?.()
		this.#context.release(this)
	}
}
