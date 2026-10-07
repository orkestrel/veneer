import type { ComponentContext } from '../types.js'
import type { CopierInterface, CopierOptions } from './types.js'
import { bindEventMap, emitEvent } from '../helpers.js'
import { COPIER_DEFAULTS, COPIER_EVENTS } from './constants.js'

/** Owns a host's cancelable clipboard writes and result notifications. */
export class Copier implements CopierInterface {
	#element: HTMLElement
	#context: ComponentContext<Copier>
	#lifetime = new AbortController()
	#unbind: () => void

	/**
	 * Registers a text host and binds its initial hooks.
	 * @param element - Host whose value or trimmed text is copied.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<Copier>,
		options: CopierOptions = COPIER_DEFAULTS,
	) {
		this.#element = element
		this.#context = context
		context.own(this)
		this.#unbind = bindEventMap(element, COPIER_EVENTS, options.on)
	}

	/** Returns the text host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/**
	 * Copies the current host text after a cancelable notification and reports the settled write.
	 * @remarks
	 * Requires user activation or clipboard-write permission. A rejected write reports a DOMException
	 * through the result event and does not reject this promise. Teardown suppresses pending results.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async copy(): Promise<void> {
		if (this.destroyed) return
		const element = this.#element
		const realm = element.ownerDocument.defaultView ?? window
		const text =
			element instanceof realm.HTMLInputElement || element instanceof realm.HTMLTextAreaElement
				? element.value
				: element.textContent.trim()
		if (emitEvent(element, COPIER_EVENTS.copy, { text }).defaultPrevented || this.destroyed) return
		try {
			await realm.navigator.clipboard.writeText(text)
		} catch (error) {
			if (!this.destroyed)
				emitEvent(element, COPIER_EVENTS.result, {
					text,
					error:
						error instanceof realm.DOMException
							? error
							: new realm.DOMException(String(error), 'UnknownError'),
				})
			return
		}
		if (!this.destroyed) emitEvent(element, COPIER_EVENTS.result, { text })
	}

	/** Releases hooks and registry ownership and suppresses pending result notifications. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#context.release(this)
		this.#unbind()
	}
}
