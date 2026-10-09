import type { ComponentContext } from '../types.js'
import type { CopierInterface, CopierOptions } from './types.js'
import { attempt } from '@orkestrel/contract'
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
	 * Requires user activation or clipboard-write permission. An insecure context, an absent clipboard
	 * API, or a rejected write tries selection copying while activation remains. A failed attempt
	 * reports a DOMException through the result event and does not reject this promise: a
	 * `NotAllowedError` in an insecure context, a `NotSupportedError` when a secure context has no
	 * clipboard API, the platform rejection, or an `UnknownError` that wraps any other rejection
	 * value. Teardown suppresses pending results.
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
			if (!realm.isSecureContext)
				throw new realm.DOMException('The clipboard needs a secure context', 'NotAllowedError')
			if (realm.navigator.clipboard === undefined)
				throw new realm.DOMException(
					'This browser does not support the clipboard API',
					'NotSupportedError',
				)
			await realm.navigator.clipboard.writeText(text)
		} catch (error) {
			if (this.destroyed) return
			if (realm.navigator.userActivation.isActive) {
				const copied = attempt(() => this.#copySelection(text))
				if (copied.success && copied.value) {
					if (!this.destroyed) emitEvent(element, COPIER_EVENTS.result, { text })
					return
				}
			}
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

	#copySelection(text: string): boolean {
		const document = this.#element.ownerDocument
		const realm = document.defaultView ?? window
		const active = document.activeElement
		const selection = document.getSelection()
		const ranges = Array.from({ length: selection?.rangeCount ?? 0 }, (_, index) =>
			selection?.getRangeAt(index).cloneRange(),
		)
		const anchor = selection?.anchorNode
		const anchorOffset = selection?.anchorOffset ?? 0
		const focus = selection?.focusNode
		const focusOffset = selection?.focusOffset ?? 0
		const textarea = document.createElement('textarea')
		textarea.value = text
		textarea.readOnly = true
		textarea.tabIndex = -1
		textarea.style.cssText = 'position:fixed;left:-10000px;top:0'
		const listener = new realm.AbortController()
		let canceled = false
		try {
			this.#element.after(textarea)
			textarea.select()
			if (document.activeElement !== textarea) return false
			realm.addEventListener(
				'copy',
				(event) => {
					canceled = event.defaultPrevented
				},
				{ once: true, signal: listener.signal },
			)
			return document.execCommand('copy') && !canceled
		} finally {
			listener.abort()
			textarea.remove()
			if (active instanceof realm.HTMLElement) active.focus({ preventScroll: true })
			selection?.removeAllRanges()
			for (const range of ranges) if (range) selection?.addRange(range)
			if (ranges.length === 1 && anchor && focus)
				selection?.setBaseAndExtent(anchor, anchorOffset, focus, focusOffset)
		}
	}

	/** Releases hooks and registry ownership and suppresses pending result notifications. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#context.release(this)
		this.#unbind()
	}
}
