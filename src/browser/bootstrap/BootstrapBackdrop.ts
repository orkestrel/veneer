import type { BootstrapBackdropInterface, BootstrapBackdropOptions } from '../types.js'
import { CLASS_NAMES } from '@src/core'
import { awaitTransition, reflow } from '../helpers.js'

/**
 * Owns a Bootstrap backdrop node with abortable transition completion.
 * @example
 * const backdrop = new BootstrapBackdrop({ animation: true })
 * await backdrop.show()
 * backdrop.dispose()
 */
export class BootstrapBackdrop implements BootstrapBackdropInterface {
	#options: BootstrapBackdropOptions
	#element: HTMLElement | undefined
	#lifetime = new AbortController()
	readonly #pending = new Set<AbortController>()
	#listeners: AbortController | undefined

	/**
	 * Configures a backdrop without creating a node.
	 * @param options - Root, class, animation, visibility, and mousedown callback.
	 */
	constructor(options: BootstrapBackdropOptions = {}) {
		this.#options = { ...options }
	}
	/** Returns the backdrop node after its first creation. */
	get element(): HTMLElement | undefined {
		return this.#element
	}
	/** Reports whether teardown ran. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Appends and shows the backdrop, resolving after its transition. */
	async show(): Promise<void> {
		if (this.isDisposed() || this.#options.enabled === false) return
		this.#discard()
		const transition = new AbortController()
		this.#pending.add(transition)
		const root = this.#options.root ?? document.body
		if (!this.#element) {
			this.#element = root.ownerDocument.createElement('div')
			this.#element.className =
				this.#options.class ?? CLASS_NAMES.bootstrap.components.modal.backdrop
			if (this.#options.animation)
				this.#element.classList.add(CLASS_NAMES.bootstrap.composables.fade)
		}
		if (this.#element.parentNode !== root) {
			root.append(this.#element)
			this.#listeners?.abort()
			this.#listeners = new AbortController()
			this.#element.addEventListener('mousedown', (event) => this.#options.click?.(event), {
				signal: this.#listeners.signal,
			})
		}
		if (this.#options.animation) reflow(this.#element)
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		if (this.#options.animation) await awaitTransition(this.#element, true, transition.signal)
		this.#pending.delete(transition)
	}

	/** Hides and removes the backdrop after its transition. */
	async hide(): Promise<void> {
		if (this.isDisposed() || !this.#element) return
		this.#discard()
		const transition = new AbortController()
		this.#pending.add(transition)
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		if (this.#options.animation) await awaitTransition(this.#element, true, transition.signal)
		this.#pending.delete(transition)
		if (transition.signal.aborted) return
		this.#element.remove()
		this.#listeners?.abort()
	}

	/** Aborts pending work and removes the node and all owned listeners. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#discard()
		this.#lifetime.abort()
		this.#listeners?.abort()
		this.#element?.remove()
	}

	#discard(): void {
		for (const transition of this.#pending) transition.abort()
		this.#pending.clear()
	}
}
