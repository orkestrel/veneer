import type {
	BootstrapAlertInterface,
	BootstrapAlertOptions,
	ComponentContext,
	ComponentKey,
	FocusReturnOptions,
	VisibilityPhase,
} from '../types.js'
import { isBoolean, isInstance } from '@orkestrel/contract'
import { CLASS_NAMES } from '@src/core'
import { BOOTSTRAP_ALERT_EVENTS } from '../constants.js'
import {
	awaitTransition,
	bindEventMap,
	emitBootstrapEvent,
	resolveFocusReturn,
	returnFocus,
} from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'

/** Owns an alert's cancellable close and detached completion within an engine scope. */
export class BootstrapAlert implements BootstrapAlertInterface {
	static #key: ComponentKey<BootstrapAlertInterface> = Object.freeze({
		name: 'alert',
		is: (value: unknown): value is BootstrapAlert => isInstance(value, BootstrapAlert),
	})
	#element: HTMLElement
	#context: ComponentContext<BootstrapAlertInterface>
	#lifetime = new AbortController()
	readonly #waits = new Set<AbortController>()
	#returnFocus: FocusReturnOptions | undefined
	#unbind: (() => void) | undefined

	/**
	 * Binds the alert's hooks to its owning lifetime.
	 * @param element - Alert host.
	 * @param context - Registry context created by the engine.
	 * @param options - Initial lifecycle hooks and optional focus return.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapAlertInterface>,
		options: BootstrapAlertOptions = {},
	) {
		this.#element = element
		this.#context = context
		context.own(this)
		const focus =
			options.returnFocus === undefined
				? undefined
				: resolveFocusReturn(options.returnFocus, element.ownerDocument)
		this.#returnFocus = isBoolean(focus) ? undefined : focus
		this.#unbind = bindEventMap(element, BOOTSTRAP_ALERT_EVENTS, options.on)
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapAlertInterface | null {
		return VeneerRegistry.find(BootstrapAlert.#key, element) ?? null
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
		config: BootstrapAlertOptions = {},
	): BootstrapAlertInterface {
		return VeneerRegistry.resolve(
			BootstrapAlert.#key,
			element,
			config,
			(host, context) => new BootstrapAlert(host, context, config),
		)
	}

	/** Returns the alert host, including after removal. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether this lifetime has ended. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports whether the alert remains connected and open. A host without the fade class needs no show class to stand visible. */
	isShown(): boolean {
		return (
			this.#element.isConnected &&
			this.#waits.size === 0 &&
			(!this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.fade) ||
				this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
		)
	}
	/** Derives the phase from the pending close and the host. */
	get phase(): VisibilityPhase {
		return this.#waits.size ? 'hiding' : this.isShown() ? 'shown' : 'hidden'
	}

	/** Dispatches a vetoable close and removes the host after its fade. */
	close(): void {
		if (this.isDisposed()) return
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_ALERT_EVENTS.close).defaultPrevented ||
			this.isDisposed()
		)
			return
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		if (this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.fade)) {
			const wait = new AbortController()
			this.#waits.add(wait)
			void this.#complete(wait)
		} else this.#remove()
	}

	/** Aborts pending removal and releases hooks and registry ownership. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#lifetime.abort()
		for (const wait of this.#waits) wait.abort()
		this.#waits.clear()
		this.#unbind?.()
		this.#context.release(this)
	}

	async #complete(wait: AbortController): Promise<void> {
		await awaitTransition(this.#element, true, wait.signal)
		if (wait.signal.aborted) return
		this.#waits.delete(wait)
		this.#remove()
	}

	#remove(): void {
		const focused = this.#element.contains(this.#element.ownerDocument.activeElement)
		this.#element.remove()
		emitBootstrapEvent(this.#element, BOOTSTRAP_ALERT_EVENTS.closed)
		try {
			if (focused && !this.isDisposed() && this.#returnFocus)
				returnFocus(this.#element, undefined, this.#returnFocus)
		} finally {
			this.dispose()
		}
	}
}
