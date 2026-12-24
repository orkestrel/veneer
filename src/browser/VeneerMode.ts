import type {
	BootstrapMode,
	ComponentContext,
	VeneerModeChoice,
	VeneerModeInterface,
	VeneerModeOptions,
} from './types.js'
import { ATTRIBUTE_NAMES } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { VENEER_MODE_CHOICES, VENEER_MODE_DEFAULTS, VENEER_MODE_EVENTS } from './constants.js'
import { bindEventMap, emitEngineEvent } from './helpers.js'

/**
 * Resolves a host's color mode from a choice and the system's preference and paints it as `data-bs-theme`.
 * @example
 * const mode = new VeneerMode(document.documentElement, context, { choice: 'dark' })
 * mode.mode // 'dark'
 */
export class VeneerMode implements VeneerModeInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerModeInterface>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#query: MediaQueryList
	#choice: VeneerModeChoice
	// Retains the last mode written, which tells a preference change from a repeat and the engine's own write from the page's.
	#mode: BootstrapMode
	#authored: string | undefined

	/**
	 * Registers a host and paints the mode its first choice resolves to before it returns.
	 * @param element - Host that carries the mode, such as the document element.
	 * @param context - Registry ownership for this component kind.
	 * @param options - First choice and initial hooks; the choice overrides the host's `data-vn-mode`.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerModeInterface>,
		options: VeneerModeOptions = {},
	) {
		const authored = element.getAttribute(ATTRIBUTE_NAMES.veneer.mode.host)
		const declared = VENEER_MODE_CHOICES.find((candidate) => candidate === authored)
		const resolved = Object.freeze({
			...VENEER_MODE_DEFAULTS,
			...(declared === undefined ? {} : { choice: declared }),
			...options,
		})
		const realm = element.ownerDocument.defaultView ?? window
		this.#element = element
		this.#context = context
		this.#query = realm.matchMedia('(prefers-color-scheme: dark)')
		this.#choice = resolved.choice
		this.#mode = this.#resolve(resolved.choice)
		this.#authored = element.getAttribute('data-bs-theme') ?? undefined
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_MODE_EVENTS, resolved.on)
			this.#query.addEventListener('change', () => this.#follow(), {
				signal: this.#lifetime.signal,
			})
			element.setAttribute('data-bs-theme', this.#mode)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the host that carries the mode. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the choice in force. */
	get choice(): VeneerModeChoice {
		return this.#choice
	}

	/** Returns the mode the choice resolves to, which the host carries in `data-bs-theme`. */
	get mode(): BootstrapMode {
		return this.#mode
	}

	/**
	 * Takes a choice and paints the mode it resolves to; returns true if the choice changed.
	 * @remarks The change notification precedes the return, and the engine stores nothing.
	 * @param choice - A Bootstrap mode, or `system` to follow the system's preference.
	 * @returns True if the choice changed; false when the choice is already in force or teardown ran.
	 */
	choose(choice: VeneerModeChoice): boolean {
		if (this.destroyed || choice === this.#choice) return false
		this.#change(choice)
		return true
	}

	/** Stops following the preference, restores the authored `data-bs-theme` while the host carries the engine's last write, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#unbind?.()
		if (this.#element.getAttribute('data-bs-theme') === this.#mode) {
			if (this.#authored === undefined) this.#element.removeAttribute('data-bs-theme')
			else this.#element.setAttribute('data-bs-theme', this.#authored)
		}
		this.#context.release(this)
	}

	#resolve(choice: VeneerModeChoice): BootstrapMode {
		if (choice !== 'system') return choice
		return this.#query.matches ? 'dark' : 'light'
	}

	#follow(): void {
		if (this.#resolve(this.#choice) !== this.#mode) this.#change(this.#choice)
	}

	#change(choice: VeneerModeChoice): void {
		const mode = this.#resolve(choice)
		this.#choice = choice
		this.#mode = mode
		this.#element.setAttribute('data-bs-theme', mode)
		// An attribute reaction can destroy the engine or take another choice, which reports itself.
		if (this.destroyed || this.#choice !== choice || this.#mode !== mode) return
		emitEngineEvent(this.#element, VENEER_MODE_EVENTS.change, { choice, mode }, false)
	}
}
