import type { VeneerHoldInterface, ComponentContext } from './types.js'
import type { VeneerCopierInterface, VeneerCopierOptions } from './types.js'
import { attempt } from '@orkestrel/contract'
import {
	bindEventMap,
	buildButtonLabel,
	describeCopyResult,
	emitEngineEvent,
	holdWidth,
	inferCopierPaint,
} from './helpers.js'
import { VENEER_COPIER_DEFAULTS, VENEER_COPIER_EVENTS } from './constants.js'
import { VeneerHold } from './VeneerHold.js'
import { ATTRIBUTE_NAMES } from '@src/core'
import {
	isBrowserElement,
	isBrowserInput,
	isBrowserTextArea,
	isRealmDOMException,
} from './validators.js'

/** Owns a host's cancelable clipboard writes, result notifications, and in-button result feedback. */
export class VeneerCopier implements VeneerCopierInterface {
	// At most one copier holds a result on a button, so each hold reads the authored resting state.
	static #labels = new Map<HTMLButtonElement, readonly Node[]>()
	static #holders = new Map<HTMLButtonElement, VeneerCopier>()
	static #copies = 0
	#element: HTMLElement
	#context: ComponentContext<VeneerCopierInterface>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#options: VeneerCopierOptions
	#revision = 0
	#alerts = new Map<HTMLOutputElement, VeneerHoldInterface>()
	#hooks = new Map<HTMLButtonElement, VeneerHoldInterface>()
	#timers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()

	/**
	 * Registers a text host and binds its initial hooks.
	 * @param element - Host whose value or trimmed text is copied. Any host element is admitted, because the copy route resolves its host from `commandfor`.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Result wording, the failure word, feedback duration, and initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerCopierInterface>,
		options: VeneerCopierOptions = {},
	) {
		this.#element = element
		this.#context = context
		this.#options = Object.freeze({ ...VENEER_COPIER_DEFAULTS, ...options })
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_COPIER_EVENTS, this.#options.on)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns a fresh snapshot of error feedback outputs and their restoration owners. Empty before error feedback and after cleanup; the parent owns the live values and releases them when feedback clears or the parent is destroyed. */
	get alerts(): ReadonlyMap<HTMLOutputElement, VeneerHoldInterface> {
		return new Map(this.#alerts)
	}

	/** Returns a fresh snapshot of result feedback buttons, success or failure, and their restoration owners. Empty before result feedback and after restoration; the parent owns the live values and releases them on restoration or destruction. */
	get buttons(): ReadonlyMap<HTMLButtonElement, VeneerHoldInterface> {
		return new Map(this.#hooks)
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
	 * API, or a rejected write tries selection copying while transient activation remains and no
	 * later copy on the page has started. A failed attempt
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
			isBrowserInput(element) || isBrowserTextArea(element)
				? element.value
				: element.textContent.trim()
		if (
			emitEngineEvent(element, VENEER_COPIER_EVENTS.copy, { text }, true).defaultPrevented ||
			this.destroyed
		)
			return
		const revision = ++VeneerCopier.#copies
		this.#revision = revision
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
			if (revision === VeneerCopier.#copies && realm.navigator.userActivation.isActive) {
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
				isRealmDOMException(error) ? error : new realm.DOMException(String(error), 'UnknownError'),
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
			for (const [output, hold] of this.#alerts) {
				if (output.value !== '' || outputs.includes(output)) continue
				hold.release()
				this.#alerts.delete(output)
			}
			for (const output of outputs) {
				output.value = ''
				if (error) {
					if (!this.#alerts.has(output)) {
						const hold = new VeneerHold()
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
			const describe = this.#options.describe ?? describeCopyResult
			for (const output of outputs) {
				const word = describe(error)
				// A `describe` callback can destroy the copier, here and at the button's own word.
				if (this.destroyed) return
				output.value = word
			}
			for (const button of buttons) {
				this.#rest(button)
				const duration = this.#options.duration ?? VENEER_COPIER_DEFAULTS.duration
				// A button that wears another role, such as a palette option, names an action and keeps it.
				const role = button.getAttribute('role')
				if (duration > 0 && Number.isFinite(duration) && (role === null || role === 'button')) {
					// A failure mirrors success with its own word, state attribute, and danger class.
					const word = error
						? (this.#options.failure ?? VENEER_COPIER_DEFAULTS.failure)
						: describe(undefined)
					if (this.destroyed) return
					const holder = VeneerCopier.#holders.get(button)
					if (holder) holder.#rest(button)
					const hold = new VeneerHold()
					holdWidth(button, hold)
					hold.attributes.acquire(
						button,
						error ? ATTRIBUTE_NAMES.veneer.copier.failed : ATTRIBUTE_NAMES.veneer.copier.copied,
					)
					// Each state name sits at its own write, where the sheet census reads it.
					if (error) button.setAttribute(ATTRIBUTE_NAMES.veneer.copier.failed, '')
					else button.setAttribute(ATTRIBUTE_NAMES.veneer.copier.copied, '')
					const paint = inferCopierPaint(button)
					if (paint) {
						// A button that already rests in the result's class keeps it: the trade replaces it with itself.
						const worn = error ? paint.failure : paint.success
						hold.classes.acquire(button, paint.rest)
						hold.classes.acquire(button, worn)
						button.classList.replace(paint.rest, worn)
					}
					// The result holds the name too: a labeled button would otherwise keep naming the old action.
					for (const name of ['aria-labelledby', 'aria-label'])
						if (button.hasAttribute(name)) hold.attributes.acquire(button, name)
					button.removeAttribute('aria-labelledby')
					if (button.hasAttribute('aria-label')) button.setAttribute('aria-label', word)
					// The resting label belongs to the button, so a second copier never keeps result nodes as it.
					if (!VeneerCopier.#labels.has(button))
						VeneerCopier.#labels.set(button, Array.from(button.childNodes))
					VeneerCopier.#holders.set(button, this)
					button.replaceChildren(...buildButtonLabel(button, word))
					this.#hooks.set(button, hold)
					this.#timers.set(
						button,
						setTimeout(() => this.#rest(button), duration),
					)
				}
			}
		} finally {
			if (!this.destroyed)
				emitEngineEvent(
					this.#element,
					VENEER_COPIER_EVENTS.result,
					{ text, ...(error ? { error } : {}) },
					false,
				)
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
		const canceled: boolean[] = []
		try {
			this.#element.after(textarea)
			textarea.select()
			if (document.activeElement !== textarea) return false
			realm.addEventListener(
				'copy',
				(event) => {
					canceled.push(event.defaultPrevented)
				},
				{ once: true, signal: listener.signal },
			)
			return document.execCommand('copy') && !canceled.includes(true)
		} finally {
			listener.abort()
			textarea.remove()
			if (isBrowserElement(active)) active.focus({ preventScroll: true })
			selection?.removeAllRanges()
			for (const range of ranges) if (range) selection?.addRange(range)
			if (ranges.length === 1 && anchor && focus)
				selection?.setBaseAndExtent(anchor, anchorOffset, focus, focusOffset)
		}
	}

	/** Suppresses pending result notifications, removes hooks, restores every button's resting label and paint and every output's role, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#unbind?.()
		for (const button of [...this.#hooks.keys()]) this.#rest(button)
		for (const hold of this.#alerts.values()) hold.release()
		this.#alerts.clear()
		this.#context.release(this)
	}

	// Returns a button to its resting label, paint, and attributes.
	#rest(button: HTMLButtonElement): void {
		clearTimeout(this.#timers.get(button))
		this.#timers.delete(button)
		if (VeneerCopier.#holders.get(button) === this) {
			const label = VeneerCopier.#labels.get(button)
			if (label !== undefined) button.replaceChildren(...label)
			VeneerCopier.#labels.delete(button)
			VeneerCopier.#holders.delete(button)
		}
		this.#hooks.get(button)?.release()
		this.#hooks.delete(button)
	}
}
