import type { ComponentContext } from './types.js'
import type { CopierInterface, CopierOptions } from './types.js'
import { attempt } from '@orkestrel/contract'
import { bindEventMap, describeCopyResult, emitEvent } from './helpers.js'
import { COPIER_DEFAULTS, COPIER_EVENTS } from './constants.js'
import { Hold } from './Hold.js'
import { ATTRIBUTE_NAMES } from '../core/constants.js'

/** Owns a host's cancelable clipboard writes and result notifications. */
export class Copier implements CopierInterface {
	#element: HTMLElement
	#context: ComponentContext<Copier>
	#lifetime = new AbortController()
	#unbind: () => void
	#options: CopierOptions
	#revision = 0
	#alerts = new Map<HTMLOutputElement, Hold>()
	#hooks = new Map<HTMLButtonElement, Hold>()
	#timers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()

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
		this.#options = options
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
	 * @param trigger - Invoking copy button; omission updates all copy buttons bound to this host.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async copy(trigger?: HTMLButtonElement): Promise<void> {
		if (this.destroyed) return
		const element = this.#element
		const realm = element.ownerDocument.defaultView ?? window
		const text =
			element instanceof realm.HTMLInputElement || element instanceof realm.HTMLTextAreaElement
				? element.value
				: element.textContent.trim()
		if (emitEvent(element, COPIER_EVENTS.copy, { text }).defaultPrevented || this.destroyed) return
		const revision = ++this.#revision
		const buttons = trigger
			? [trigger]
			: Array.from(
					element.ownerDocument.querySelectorAll<HTMLButtonElement>(
						'button[command="--copy"][commandfor]',
					),
				).filter((button) => button.commandForElement === element)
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
					await this.#result(text, buttons, revision)
					return
				}
			}
			await this.#result(
				text,
				buttons,
				revision,
				error instanceof realm.DOMException
					? error
					: new realm.DOMException(String(error), 'UnknownError'),
			)
			return
		}
		await this.#result(text, buttons, revision)
	}

	async #result(
		text: string,
		buttons: readonly HTMLButtonElement[],
		revision: number,
		error?: DOMException,
	): Promise<void> {
		if (this.destroyed) return
		try {
			if (revision !== this.#revision) return
			const document = this.#element.ownerDocument
			const outputs = Array.from(
				document.querySelectorAll<HTMLOutputElement>('output[for]'),
			).filter((output) =>
				buttons.some((button) => button.id !== '' && output.htmlFor.contains(button.id)),
			)
			for (const output of outputs) {
				output.value = ''
				if (error) {
					if (!this.#alerts.has(output)) {
						const hold = new Hold()
						hold.attributes.acquire(output, 'role')
						this.#alerts.set(output, hold)
					}
					output.setAttribute('role', 'alert')
				} else {
					this.#alerts.get(output)?.release()
					this.#alerts.delete(output)
				}
			}
			if (outputs.length) await new Promise<void>((resolve) => setTimeout(resolve, 0))
			if (this.destroyed || revision !== this.#revision) return
			for (const output of outputs)
				output.value = (this.#options.describe ?? describeCopyResult)(error)
			for (const button of buttons) {
				clearTimeout(this.#timers.get(button))
				this.#timers.delete(button)
				this.#hooks.get(button)?.release()
				this.#hooks.delete(button)
				const duration = this.#options.duration ?? 0
				if (!error && duration > 0 && Number.isFinite(duration)) {
					const hold = new Hold()
					hold.attributes.acquire(button, ATTRIBUTE_NAMES.copied)
					this.#hooks.set(button, hold)
					button.setAttribute(ATTRIBUTE_NAMES.copied, '')
					this.#timers.set(
						button,
						setTimeout(() => {
							hold.release()
							this.#hooks.delete(button)
							this.#timers.delete(button)
						}, duration),
					)
				}
			}
		} finally {
			if (!this.destroyed)
				emitEvent(this.#element, COPIER_EVENTS.result, { text, ...(error ? { error } : {}) })
		}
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
		for (const timer of this.#timers.values()) clearTimeout(timer)
		this.#timers.clear()
		for (const hold of [...this.#hooks.values(), ...this.#alerts.values()]) hold.release()
		this.#hooks.clear()
		this.#alerts.clear()
		this.#context.release(this)
		this.#unbind()
	}
}
