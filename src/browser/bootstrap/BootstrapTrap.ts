import type { BootstrapTrapInterface, BootstrapTrapOptions } from '../types.js'
import { findFocusable, isDisabled, isVisible } from '../helpers.js'

/**
 * Wraps document focus through the visible enabled descendants of a container.
 * @example
 * const trap = new BootstrapTrap(document.body)
 * trap.activate()
 * trap.destroy()
 */
export class BootstrapTrap implements BootstrapTrapInterface {
	static #owners = new WeakMap<Document, BootstrapTrap>()
	#element: HTMLElement
	#options: BootstrapTrapOptions
	#lifetime = new AbortController()
	#listeners: AbortController | undefined
	#backward = false

	/**
	 * Configures a focus trap without activating it.
	 * @param element - Container receiving initial focus and wrapping escaped focus.
	 * @param options - Initial autofocus switch.
	 */
	constructor(element: HTMLElement, options: BootstrapTrapOptions = {}) {
		this.#element = element
		this.#options = { ...options }
	}
	/** Returns the trapping container. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether this trap owns focus wrapping in its document. */
	get active(): boolean {
		return BootstrapTrap.#owners.get(this.#element.ownerDocument) === this
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Activates document focus wrapping and applies the autofocus option. */
	activate(): void {
		if (this.destroyed || this.active) return
		const root = this.#element.ownerDocument
		if (this.#options.autofocus !== false) {
			const target = Array.from(this.#element.querySelectorAll<HTMLElement>('[autofocus]')).find(
				(candidate) =>
					isVisible(candidate) &&
					!isDisabled(candidate) &&
					!candidate.matches(':disabled') &&
					!candidate.closest('[inert]'),
			)
			;(target ?? this.#element).focus()
		}
		if (this.destroyed) return
		BootstrapTrap.#owners.get(root)?.deactivate()
		this.#listeners = new AbortController()
		BootstrapTrap.#owners.set(root, this)
		root.addEventListener('focusin', (event) => this.#focus(event), {
			signal: this.#listeners.signal,
		})
		root.addEventListener(
			'keydown',
			(event) => {
				if (event.key === 'Tab') this.#backward = event.shiftKey
			},
			{ signal: this.#listeners.signal },
		)
	}

	/** Releases this trap's listeners without disturbing another trap. */
	deactivate(): void {
		this.#listeners?.abort()
		this.#listeners = undefined
		if (this.active) BootstrapTrap.#owners.delete(this.#element.ownerDocument)
	}

	/** Releases focus wrapping and permanently ends this lifetime. */
	destroy(): void {
		this.deactivate()
		this.#lifetime.abort()
	}

	#focus(event: FocusEvent): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (
			event.target === this.#element.ownerDocument ||
			event.target === this.#element ||
			(event.target instanceof realm.Node && this.#element.contains(event.target))
		)
			return
		const candidates = findFocusable(this.#element)
		const target = this.#backward ? candidates.at(-1) : candidates[0]
		;(target ?? this.#element).focus()
	}
}
