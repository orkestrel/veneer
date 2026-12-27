import type {
	BootstrapCloserInterface,
	BootstrapCloserOptions,
	CloseRequestWatcher,
} from '../types.js'
import { isFunction } from '@orkestrel/contract'
import { isCloseRequestWatcher } from '../validators.js'

/**
 * Watches the platform's close requests while a layer is open, and answers them in reverse order of opening.
 * @remarks
 * The Back gesture of a phone sends a close request, and so does an Escape whose default no listener
 * prevents. The browser sends it to one `CloseWatcher`, and the layer opened last in the document
 * answers it, whichever layer's watcher took it. A browser without `CloseWatcher` sends none, so the
 * layers then close through their own Escape handling alone.
 * @example
 * const closer = new BootstrapCloser(panel, { request: () => closer.release() })
 * closer.acquire()
 * closer.watcher?.requestClose()
 * closer.isActive() // false
 */
export class BootstrapCloser implements BootstrapCloserInterface {
	static #layers = new WeakMap<Document, Set<BootstrapCloser>>()
	static #claims = new WeakSet<Event>()
	#element: HTMLElement
	#options: BootstrapCloserOptions
	#lifetime = new AbortController()
	#watcher: CloseRequestWatcher | undefined

	/**
	 * Configures the watch of a layer without starting it.
	 * @param element - Host of the layer, whose document orders the open layers.
	 * @param options - Function that answers a close request.
	 */
	constructor(element: HTMLElement, options: BootstrapCloserOptions) {
		this.#element = element
		this.#options = { ...options }
	}

	/** Returns the host of the layer. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports whether the layer counts among its document's open layers. */
	isActive(): boolean {
		return BootstrapCloser.#layers.get(this.#element.ownerDocument)?.has(this) ?? false
	}
	/** Returns the browser's watcher while the layer is open; absent while it is closed, and in a browser that has none. */
	get watcher(): CloseRequestWatcher | undefined {
		return this.#watcher
	}

	/** Counts the layer as the last opened of its document and starts its watch. */
	acquire(): void {
		if (this.isDisposed() || this.isActive()) return
		const root = this.#element.ownerDocument
		const layers = BootstrapCloser.#layers.get(root) ?? new Set<BootstrapCloser>()
		layers.add(this)
		BootstrapCloser.#layers.set(root, layers)
		this.#watch()
	}

	/** Ends the watch, so the next close request goes to the layer opened before this one. */
	release(): void {
		BootstrapCloser.#layers.get(this.#element.ownerDocument)?.delete(this)
		this.#watcher?.destroy()
		this.#watcher = undefined
	}

	/**
	 * Answers one Escape for this layer, so the same key closes no second layer.
	 * @remarks
	 * An Escape that another layer answered runs nothing. An Escape of a person that lands under another
	 * open layer runs nothing either, and the browser then asks the layer opened last. The default
	 * action of the key is a close request, so the event is prevented where a layer is still open after
	 * the answer.
	 * @param event - Keydown that reached the layer.
	 * @param answer - Function that closes the layer or tells why it stays.
	 */
	claim(event: Event, answer: () => void): void {
		if (BootstrapCloser.#claims.has(event)) return
		const top = this.#top()
		if (event.isTrusted && this.isActive() && top !== this && top?.watcher) return
		BootstrapCloser.#claims.add(event)
		answer()
		if (this.#top()?.watcher) event.preventDefault()
	}

	/** Ends the watch and this lifetime. */
	dispose(): void {
		this.release()
		this.#lifetime.abort()
	}

	#watch(): void {
		const view = this.#element.ownerDocument.defaultView
		const constructor: unknown = view ? Reflect.get(view, 'CloseWatcher') : undefined
		if (!isFunction(constructor)) return
		const watcher: unknown = Reflect.construct(constructor, [])
		if (!isCloseRequestWatcher(watcher)) return
		this.#watcher = watcher
		for (const name of ['cancel', 'close'])
			watcher.addEventListener(name, (event) => this.#answer(event))
	}

	// The browser ends the watcher on its close event, and a layer that refused the request needs another.
	#answer(event: Event): void {
		if (event.type === 'cancel') {
			// The browser asks without a chance to refuse after repeated refusals, and close follows.
			if (!event.cancelable) return
			event.preventDefault()
		} else this.#watcher = undefined
		const top = this.#top()
		if (top) top.#options.request()
		if (!this.#element.isConnected) this.release()
		else if (this.isActive() && !this.#watcher) this.#watch()
	}

	// A layer the page removed while it was open answers nothing.
	#top(): BootstrapCloser | undefined {
		return Array.from(BootstrapCloser.#layers.get(this.#element.ownerDocument) ?? []).findLast(
			(layer) => layer.element.isConnected,
		)
	}
}
