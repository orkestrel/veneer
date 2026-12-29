import type { Result } from '@orkestrel/contract'
import type { VeneerHoldInterface, ComponentContext, VeneerCopierEventMap } from './types.js'
import type { VeneerCopierFormat, VeneerCopierInterface, VeneerCopierOptions } from './types.js'
import {
	attempt,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isNumber,
	isString,
	literalOf,
} from '@orkestrel/contract'
import {
	bindEventMap,
	buildButtonLabel,
	buildCopierIcon,
	describeCopierResult,
	emitVeneerEvent,
	holdWidth,
	inferCopierPaint,
	readCopierMarkup,
	sanitizeMarkup,
	buildVeneerError,
} from './helpers.js'
import {
	HTML_ALLOWLIST,
	VENEER_COPIER_DEFAULTS,
	VENEER_COPIER_DELAY,
	VENEER_COPIER_EVENTS,
} from './constants.js'
import { VeneerHold } from './VeneerHold.js'
import { ATTRIBUTE_NAMES } from '@src/core'
import {
	isHTMLElement,
	isHTMLInputElement,
	isHTMLTextAreaElement,
	isRealmDOMException,
	isComponentHooks,
	isComponentHandler,
} from './validators.js'

/** Owns a host's cancelable clipboard writes, result notifications, and in-button result feedback. */
export class VeneerCopier implements VeneerCopierInterface {
	// At most one copier holds a result on a button, so each hold reads the authored resting state.
	static #labels = new Map<HTMLButtonElement, readonly Node[]>()
	static #holders = new Map<HTMLButtonElement, VeneerCopier>()
	static #copies = 0
	// Adds tables to the shared rules, and drops the ids and relations that repeat where the copy lands.
	static #allowlist: typeof HTML_ALLOWLIST = Object.freeze({
		...HTML_ALLOWLIST,
		'*': Object.freeze(['class', 'dir', 'lang']),
		caption: Object.freeze([]),
		colgroup: Object.freeze([]),
		table: Object.freeze([]),
		tbody: Object.freeze([]),
		td: Object.freeze(['colspan', 'rowspan']),
		tfoot: Object.freeze([]),
		th: Object.freeze(['colspan', 'rowspan', 'scope']),
		thead: Object.freeze([]),
		tr: Object.freeze([]),
	})
	#element: HTMLElement
	#context: ComponentContext<VeneerCopierInterface>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#options: typeof VENEER_COPIER_DEFAULTS & VeneerCopierOptions
	#revision = 0
	#written: VeneerCopierFormat | undefined
	#alerts = new Map<HTMLOutputElement, VeneerHoldInterface>()
	#buttons = new Map<HTMLButtonElement, VeneerHoldInterface>()
	#timers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()
	// The revision of the write that each button waits on, so a write clears its own spinner alone.
	#waits = new Map<HTMLButtonElement, number>()

	/**
	 * Registers a text host and binds its initial hooks.
	 * @param element - Host whose value or trimmed text is copied. Any host element is admitted, because the copy route resolves its host from `commandfor`.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Clipboard format, result wording, the failure word, feedback duration, and initial lifecycle hooks. The format resolves the host's `data-vn-copier-format`, then this record, the last winning.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerCopierInterface>,
		options: VeneerCopierOptions = {},
	) {
		this.#element = element
		this.#context = context
		this.#options = resolveOptions(
			{ ...readCopierMarkup(element), ...pickDefined(options) },
			{
				describe: optionalOption(isComponentHandler<NonNullable<VeneerCopierOptions['describe']>>),
				// Zero and a number that is not finite turn the feedback off.
				duration: defaultOption(isNumber, VENEER_COPIER_DEFAULTS.duration),
				failure: defaultOption(isString, VENEER_COPIER_DEFAULTS.failure),
				format: optionalOption(literalOf('text/html', 'image/png', 'image/svg+xml')),
				on: optionalOption(isComponentHooks<VeneerCopierEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerCopier', 'COPIER_OPTIONS') },
		)
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_COPIER_EVENTS, this.#options.on, (fault) =>
				buildVeneerError(fault, 'VeneerCopier', 'COPIER_OPTIONS'),
			)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns a fresh snapshot of error feedback outputs and their restoration owners. Empty before error feedback and after cleanup; the parent owns the live values and releases them when feedback clears or the parent is destroyed. */
	get alerts(): ReadonlyMap<HTMLOutputElement, VeneerHoldInterface> {
		return new Map(this.#alerts)
	}

	/** Returns a fresh snapshot of the buttons that show a slow write, a success, or a failure, and their restoration owners. Empty before feedback and after restoration; the parent owns the live values and releases them on restoration or destruction. */
	get buttons(): ReadonlyMap<HTMLButtonElement, VeneerHoldInterface> {
		return new Map(this.#buttons)
	}

	/** Returns the format that the newest settled copy wrote beside the plain text, and undefined before a copy, after a failure, and after a copy that wrote the plain text alone. It settles before the result event. */
	get format(): VeneerCopierFormat | undefined {
		return this.#written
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
	 * value. A `format` is written beside the text in one clipboard item. Where the browser does not
	 * report the type, refuses the item, or finds nothing of that type in the host, the plain text is
	 * written alone and `format` stays undefined. Teardown suppresses pending results.
	 * @param trigger - Invoking copy button; omission updates all copy buttons bound to this host.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async copy(trigger?: HTMLButtonElement): Promise<void> {
		if (this.destroyed) return
		const element = this.#element
		const realm = element.ownerDocument.defaultView ?? window
		const text = this.#text()
		if (
			emitVeneerEvent(element, VENEER_COPIER_EVENTS.copy, { text }, true).defaultPrevented ||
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
		const refusal = this.#refuse(realm)
		const delay = setTimeout(() => this.#wait(buttons, revision), VENEER_COPIER_DELAY)
		const written: Result<VeneerCopierFormat | undefined> = refusal
			? { success: false, error: refusal }
			: await this.#write(realm, text, revision)
		clearTimeout(delay)
		if (this.destroyed) return
		if (written.success) {
			await this.#result(text, buttons, revision, written.value)
			return
		}
		const { error } = written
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
			undefined,
			isRealmDOMException(error) ? error : new realm.DOMException(String(error), 'UnknownError'),
		)
	}

	/** Suppresses pending result notifications, removes hooks, restores every button's resting label and paint and every output's role, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#unbind?.()
		for (const button of [...this.#buttons.keys()]) this.#rest(button)
		for (const hold of this.#alerts.values()) hold.release()
		this.#alerts.clear()
		this.#context.release(this)
	}

	// Names the reason a page holds no clipboard to write to.
	#refuse(realm: Window & typeof globalThis): DOMException | undefined {
		if (!realm.isSecureContext)
			return new realm.DOMException('The clipboard needs a secure context', 'NotAllowedError')
		if (realm.navigator.clipboard === undefined)
			return new realm.DOMException(
				'This browser does not support the clipboard API',
				'NotSupportedError',
			)
		return undefined
	}

	// Writes the formatted item, then the plain text alone where the browser refuses that item.
	async #write(
		realm: Window & typeof globalThis,
		text: string,
		revision: number,
	): Promise<Result<VeneerCopierFormat | undefined>> {
		try {
			const item = this.#item(realm, text)
			if (item !== undefined) {
				try {
					await realm.navigator.clipboard.write([item])
					return { success: true, value: this.#options.format }
				} catch (error) {
					// A later copy owns the clipboard, so a second write must not replace it.
					if (this.destroyed || revision !== VeneerCopier.#copies) throw error
				}
			}
			await realm.navigator.clipboard.writeText(text)
			return { success: true, value: undefined }
		} catch (error) {
			return { success: false, error }
		}
	}

	#text(): string {
		const element = this.#element
		if (isHTMLInputElement(element) || isHTMLTextAreaElement(element)) return element.value
		const format = this.#options.format
		// Rendered text parts the cells of a table with tabs and its rows with line breaks.
		if (format === 'text/html') return element.innerText.trim()
		const vector = this.#vector()
		return (
			(format === 'image/png' && this.#image()?.alt.trim()) ||
			(format === 'image/svg+xml' &&
				(
					vector?.getAttribute('aria-label') ?? vector?.querySelector('title')?.textContent
				)?.trim()) ||
			element.textContent.trim()
		)
	}

	#item(realm: Window & typeof globalThis, text: string): ClipboardItem | undefined {
		const format = this.#options.format
		if (format === undefined || !realm.ClipboardItem?.supports?.(format)) return undefined
		const content = this.#content(realm, format)
		if (content === undefined) return undefined
		return new realm.ClipboardItem({
			[format]: content,
			'text/plain': new realm.Blob([text], { type: 'text/plain' }),
		})
	}

	#content(
		realm: Window & typeof globalThis,
		format: VeneerCopierFormat,
	): Blob | Promise<Blob> | undefined {
		if (format === 'image/png') {
			const image = this.#image()
			if (image === undefined || image.naturalWidth === 0) return undefined
			const picture = this.#draw(image)
			// The clipboard write reports this rejection, so the promise itself must not.
			picture.catch(() => undefined)
			return picture
		}
		const vector = this.#vector()
		const element = this.#element
		const markup =
			format === 'image/svg+xml'
				? vector && new realm.XMLSerializer().serializeToString(vector)
				: isHTMLInputElement(element) || isHTMLTextAreaElement(element)
					? undefined
					: sanitizeMarkup(element.outerHTML, { allowList: VeneerCopier.#allowlist })
		return markup ? new realm.Blob([markup], { type: format }) : undefined
	}

	async #draw(image: HTMLImageElement): Promise<Blob> {
		const canvas = image.ownerDocument.createElement('canvas')
		canvas.width = image.naturalWidth
		canvas.height = image.naturalHeight
		canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
		return new Promise((resolve, reject) =>
			canvas.toBlob((blob) =>
				blob === null ? reject(new DOMException('The picture holds no pixels')) : resolve(blob),
			),
		)
	}

	#image(): HTMLImageElement | undefined {
		const element = this.#element
		const realm = element.ownerDocument.defaultView ?? window
		if (element instanceof realm.HTMLImageElement) return element
		return element.querySelector('img') ?? undefined
	}

	#vector(): SVGSVGElement | undefined {
		return this.#element.querySelector('svg') ?? undefined
	}

	async #result(
		text: string,
		buttons: readonly HTMLButtonElement[],
		revision: number,
		format?: VeneerCopierFormat,
		error?: DOMException,
	): Promise<void> {
		if (this.destroyed) return
		if (revision === this.#revision) this.#written = format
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
			const describe = this.#options.describe ?? describeCopierResult
			for (const output of outputs) {
				const word = describe(error)
				// A `describe` callback can destroy the copier, here and at the button's own word.
				if (this.destroyed) return
				output.value = word
			}
			for (const button of buttons) {
				this.#rest(button)
				if (!this.#reports(button)) continue
				// A failure mirrors success with its own word, state attribute, icon, and danger class.
				const word = error ? this.#options.failure : describe(undefined)
				if (this.destroyed) return
				const hold = this.#hold(button, error ? 'failed' : 'copied')
				hold.attributes.acquire(
					button,
					error ? ATTRIBUTE_NAMES.veneer.copier.failed : ATTRIBUTE_NAMES.veneer.copier.copied,
				)
				// Each state name sits at its own write, where the sheet census reads it.
				if (error) button.setAttribute(ATTRIBUTE_NAMES.veneer.copier.failed, '')
				else button.setAttribute(ATTRIBUTE_NAMES.veneer.copier.copied, '')
				// The result holds the name too: a labeled button would otherwise keep naming the old action.
				for (const name of ['aria-labelledby', 'aria-label', 'title'])
					if (button.hasAttribute(name)) hold.attributes.acquire(button, name)
				button.removeAttribute('aria-labelledby')
				for (const name of ['aria-label', 'title'])
					if (button.hasAttribute(name)) button.setAttribute(name, word)
				this.#mark(button, buildButtonLabel(button, word), error ? 'failed' : 'copied')
				this.#timers.set(
					button,
					setTimeout(() => this.#rest(button), this.#options.duration),
				)
			}
		} finally {
			// A painted result ends the wait of its button, so an overtaken write alone rests one here.
			for (const [button, wait] of [...this.#waits]) if (wait === revision) this.#rest(button)
			if (!this.destroyed)
				emitVeneerEvent(
					this.#element,
					VENEER_COPIER_EVENTS.result,
					{ text, ...(format ? { format } : {}), ...(error ? { error } : {}) },
					false,
				)
		}
	}

	// A button that wears another role, such as a palette option, names an action and keeps it.
	#reports(button: HTMLButtonElement): boolean {
		const { duration } = this.#options
		const role = button.getAttribute('role')
		return duration > 0 && Number.isFinite(duration) && (role === null || role === 'button')
	}

	// Shows a spinner on each button of a write that runs on; the words and the name stay.
	#wait(buttons: readonly HTMLButtonElement[], revision: number): void {
		if (this.destroyed || revision !== this.#revision) return
		for (const button of buttons.filter((held) => this.#reports(held))) {
			this.#rest(button)
			const hold = this.#hold(button, 'wait')
			hold.attributes.acquire(button, 'aria-busy')
			button.setAttribute('aria-busy', 'true')
			this.#mark(button, [...button.childNodes], 'wait')
			this.#waits.set(button, revision)
		}
	}

	// Takes a button over from any copier that holds it, keeps its width, and trades its paint. A button
	// that already rests in the class it takes keeps it: the trade replaces the class with itself.
	#hold(button: HTMLButtonElement, state: 'wait' | 'copied' | 'failed'): VeneerHold {
		const holder = VeneerCopier.#holders.get(button)
		if (holder) holder.#rest(button)
		const hold = new VeneerHold()
		holdWidth(button, hold)
		// The paint is read after the release, from the class the author gave.
		const paint = inferCopierPaint(button)
		if (paint) {
			hold.classes.acquire(button, paint.rest)
			hold.classes.acquire(button, paint[state])
			button.classList.replace(paint.rest, paint[state])
		}
		this.#buttons.set(button, hold)
		return hold
	}

	// Writes a label with the mark of a state in the place of the button's first icon.
	#mark(
		button: HTMLButtonElement,
		label: readonly Node[],
		state: 'wait' | 'copied' | 'failed',
	): void {
		// The resting label belongs to the button, so a second copier never keeps result nodes as it.
		if (!VeneerCopier.#labels.has(button))
			VeneerCopier.#labels.set(button, Array.from(button.childNodes))
		VeneerCopier.#holders.set(button, this)
		const icon = [...button.children].find((child) => child.textContent.trim() === '')
		const mark = icon && buildCopierIcon(icon, state)
		button.replaceChildren(...label.map((node) => (mark && node === icon ? mark : node)))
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
			if (isHTMLElement(active)) active.focus({ preventScroll: true })
			selection?.removeAllRanges()
			for (const range of ranges) if (range) selection?.addRange(range)
			if (ranges.length === 1 && anchor && focus)
				selection?.setBaseAndExtent(anchor, anchorOffset, focus, focusOffset)
		}
	}

	// Returns a button to its resting label, paint, and attributes.
	#rest(button: HTMLButtonElement): void {
		clearTimeout(this.#timers.get(button))
		this.#timers.delete(button)
		this.#waits.delete(button)
		if (VeneerCopier.#holders.get(button) === this) {
			const label = VeneerCopier.#labels.get(button)
			if (label !== undefined) button.replaceChildren(...label)
			VeneerCopier.#labels.delete(button)
			VeneerCopier.#holders.delete(button)
		}
		this.#buttons.get(button)?.release()
		this.#buttons.delete(button)
	}
}
