import type { BootstrapTrapInterface, BootstrapTrapOptions } from '../types.js'
import { collectFocusable, matchesDisabledElement, matchesVisibleElement } from '../helpers.js'
import { isRealmNode } from '../validators.js'

/**
 * Wraps document focus through the visible enabled descendants of a container.
 * @example
 * const trap = new BootstrapTrap(document.body)
 * trap.activate()
 * trap.dispose()
 */
export class BootstrapTrap implements BootstrapTrapInterface {
	static #owners = new WeakMap<Document, Set<BootstrapTrap>>()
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
	/** Reports whether this trap owns focus wrapping in its document: it is the last activated trap whose container is connected. */
	isActive(): boolean {
		return (
			Array.from(BootstrapTrap.#owners.get(this.#element.ownerDocument) ?? []).findLast(
				(trap) => trap.element.isConnected,
			) === this
		)
	}
	/** Reports whether teardown ran. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Takes document focus wrapping from the earlier traps and applies the autofocus option. */
	activate(): void {
		if (this.isDisposed() || this.isActive()) return
		const root = this.#element.ownerDocument
		const owners = BootstrapTrap.#owners.get(root) ?? new Set<BootstrapTrap>()
		owners.delete(this)
		owners.add(this)
		BootstrapTrap.#owners.set(root, owners)
		if (!this.#listeners) this.#listen(root)
		if (this.#options.autofocus === false) return
		const target = Array.from(this.#element.querySelectorAll<HTMLElement>('[autofocus]')).find(
			(candidate) =>
				matchesVisibleElement(candidate) &&
				!matchesDisabledElement(candidate) &&
				!candidate.matches(':disabled') &&
				!candidate.closest('[inert]'),
		)
		// A focus listener can deactivate or destroy this trap, so no write follows the focus.
		;(target ?? this.#element).focus()
	}

	/** Releases this trap alone, so the trap activated before it owns focus wrapping again. */
	deactivate(): void {
		this.#listeners?.abort()
		this.#listeners = undefined
		BootstrapTrap.#owners.get(this.#element.ownerDocument)?.delete(this)
	}

	/** Releases focus wrapping and permanently ends this lifetime. */
	dispose(): void {
		this.deactivate()
		this.#lifetime.abort()
	}

	#listen(root: Document): void {
		this.#listeners = new AbortController()
		const { signal } = this.#listeners
		root.addEventListener('focusin', (event) => this.#focus(event), { signal })
		root.addEventListener(
			'keydown',
			(event) => {
				if (event.key === 'Tab') this.#backward = event.shiftKey
			},
			{ signal },
		)
	}

	#focus(event: FocusEvent): void {
		if (
			!this.isActive() ||
			event.target === this.#element.ownerDocument ||
			event.target === this.#element ||
			(isRealmNode(event.target) && this.#element.contains(event.target))
		)
			return
		const candidates = collectFocusable(this.#element)
		const target = this.#backward ? candidates.at(-1) : candidates[0]
		;(target ?? this.#element).focus()
	}
}
