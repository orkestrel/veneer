import type {
	ComponentContext,
	VeneerHoldInterface,
	VeneerPopoutEventMap,
	VeneerPopoutInterface,
	VeneerPopoutOpener,
	VeneerPopoutOptions,
	VeneerPopoutStay,
} from './types.js'
import { attempt, isString, optionalOption, resolveOptions } from '@orkestrel/contract'
import { VENEER_POPOUT_EVENTS } from './constants.js'
import {
	bindEventMap,
	buildVeneerError,
	collectCommandButtons,
	emitVeneerEvent,
	matchesDisabledCommand,
	matchesDisabledElement,
	projectPressed,
} from './helpers.js'
import {
	isComponentHooks,
	isHTMLButtonElement,
	isHTMLElement,
	isHTMLVideoElement,
	isPopoutOpener,
} from './validators.js'
import { VeneerHold } from './VeneerHold.js'

/** Moves a host, or a video, to a small window over other windows, and back to its place. */
export class VeneerPopout implements VeneerPopoutInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerPopoutInterface>
	// The document of the page, which a moved host leaves.
	#home: Document
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	readonly #hold: VeneerHoldInterface = new VeneerHold()
	// Retains the last notified state, so a change notifies once per transition; active always reads the platform.
	#observed: boolean
	#stay: VeneerPopoutStay | undefined
	readonly #projected = new Set<HTMLButtonElement>()
	readonly #moves = new Map<Promise<void>, 'enter' | 'exit'>()
	// Answers a button that the moved host left in the page, where `commandfor` finds no host.
	readonly #press = (event: MouseEvent): void => {
		const button = event.currentTarget
		if (
			event.defaultPrevented ||
			!isHTMLButtonElement(button) ||
			button.commandForElement !== null ||
			matchesDisabledElement(button, true)
		)
			return
		// The host returns before the browser activates the button, which would then send the command.
		event.preventDefault()
		void this.toggle()
	}

	/**
	 * Registers a host, listens for its commands and its platform transitions, and hides each bound button where the page has no small window.
	 * @param element - Host to move: a `video`, or any other element.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Initial lifecycle hooks.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerPopoutInterface>,
		options: VeneerPopoutOptions = {},
	) {
		const resolved = resolveOptions(
			options,
			{ on: optionalOption(isComponentHooks<VeneerPopoutEventMap>) },
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerPopout', 'POPOUT_OPTIONS') },
		)
		this.#element = element
		this.#context = context
		this.#home = element.ownerDocument
		this.#observed = this.active
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_POPOUT_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerPopout', 'POPOUT_OPTIONS'),
			)
			const listenerOptions = { signal: this.#lifetime.signal }
			for (const name of ['enterpictureinpicture', 'leavepictureinpicture'])
				element.addEventListener(name, () => this.#change(), listenerOptions)
			// The command event reaches the host in the small window too, where no scope of the page listens.
			element.addEventListener('command', (event) => this.#command(event), listenerOptions)
			if (!this.#supports())
				for (const button of this.#buttons()) {
					this.#hold.attributes.acquire(button, 'hidden')
					button.hidden = true
				}
			if (this.#observed) this.#project(true)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Returns the hold of the attributes and classes this component writes on the host's bound buttons. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Reports whether this host stands in the small window. */
	get active(): boolean {
		return isHTMLVideoElement(this.#element)
			? this.#home.pictureInPictureElement === this.#element
			: this.#element.ownerDocument !== this.#home
	}

	/**
	 * Requests the small window after a cancelable notification and reports any rejection.
	 * @remarks
	 * Requires transient user activation. A host other than a `video` also requires a page that stands in
	 * no frame. Rejections retain the platform's value in the error event and never reject this promise; a
	 * page without the window reports a `NotSupportedError` DOMException. The change notification precedes
	 * settlement.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async enter(): Promise<void> {
		if (this.destroyed || this.active) return
		await this.#move('enter', () => this.#open())
	}

	/**
	 * Returns this host to the page after a cancelable notification.
	 * @remarks The change notification precedes settlement.
	 * @returns Completion of the attempt, including prevention or failure.
	 */
	async exit(): Promise<void> {
		if (this.destroyed || !this.active) return
		await this.#move('exit', () => this.#leave())
	}

	/**
	 * Enters or exits according to where the host stands.
	 * @returns Completion of the selected attempt.
	 */
	async toggle(): Promise<void> {
		if (this.active) await this.exit()
		else await this.enter()
	}

	/**
	 * Returns a moved host to its place, releases listeners and the projected attributes, and releases registry ownership last.
	 * @remarks A video stays in its window while it stands in the page, and leaves the window where the page removes it in the same task.
	 */
	destroy(): void {
		if (this.destroyed) return
		const shown = this.#observed
		this.#lifetime.abort()
		// A page that ends its controllers before it removes their hosts removes them in this task.
		if (shown) queueMicrotask(() => void this.#vacate())
		this.#land()
		this.#unbind?.()
		this.#projected.clear()
		this.#hold.release()
		this.#context.release(this)
	}

	// Joins a second call for a direction to the move that runs there; the other direction runs beside it.
	async #move(direction: 'enter' | 'exit', execute: () => Promise<void>): Promise<void> {
		const move = [...this.#moves].find(([, entry]) => entry === direction)
		if (move !== undefined) {
			await move[0]
			return
		}
		// The move stands before its event, so a call from a listener joins it.
		const { promise, resolve } = Promise.withResolvers<void>()
		this.#moves.set(promise, direction)
		try {
			const name = VENEER_POPOUT_EVENTS[direction]
			const proposal = emitVeneerEvent(this.#element, name, null, true)
			if (proposal.defaultPrevented || this.destroyed) return
			await execute()
			this.#change()
		} catch (error) {
			// A refused move leaves before its event, so a listener can ask again.
			this.#moves.delete(promise)
			if (!this.destroyed)
				emitVeneerEvent(this.#element, VENEER_POPOUT_EVENTS.error, { error }, false)
		} finally {
			this.#moves.delete(promise)
			resolve()
		}
	}

	#supports(): boolean {
		return isHTMLVideoElement(this.#element)
			? this.#home.pictureInPictureEnabled && !this.#element.disablePictureInPicture
			: this.#opener() !== undefined
	}

	// Returns what opens the window of a document, which the platform gives a page that stands in no frame.
	#opener(): VeneerPopoutOpener | undefined {
		const view = this.#home.defaultView
		if (view === null || view.top !== view || !('documentPictureInPicture' in view))
			return undefined
		const opener = view.documentPictureInPicture
		return isPopoutOpener(opener) ? opener : undefined
	}

	async #open(): Promise<void> {
		const element = this.#element
		if (isHTMLVideoElement(element) && this.#supports()) {
			await element.requestPictureInPicture()
			if (this.destroyed) await this.#vacate()
			return
		}
		const opener = this.#opener()
		if (isHTMLVideoElement(element) || opener === undefined)
			throw new (this.#home.defaultView ?? window).DOMException(
				'This page has no small window for the host',
				'NotSupportedError',
			)
		const { width, height } = element.getBoundingClientRect()
		const small = await opener.requestWindow({
			width: Math.ceil(width),
			height: Math.ceil(height),
		})
		if (this.destroyed) small.close()
		else this.#settle(small)
	}

	async #leave(): Promise<void> {
		if (isHTMLVideoElement(this.#element)) await this.#close(this.#element)
		else this.#land()
	}

	// Chromium never settles a call that overlaps another close, so the event settles the wait too.
	async #close(video: HTMLVideoElement): Promise<void> {
		const { promise, resolve } = Promise.withResolvers<void>()
		const wait = new AbortController()
		video.addEventListener('leavepictureinpicture', () => resolve(), {
			once: true,
			signal: wait.signal,
		})
		try {
			await Promise.race([this.#home.exitPictureInPicture(), promise])
		} finally {
			wait.abort()
		}
	}

	// Closes the window of a video that its page removed. The document names no such video as its own, so
	// only the window itself can refuse.
	async #vacate(): Promise<void> {
		if (!isHTMLVideoElement(this.#element) || this.#element.isConnected) return
		await this.#close(this.#element).catch(() => undefined)
	}

	// Moves the host into the small window with the page's sheets, root attributes, and drawings, and holds its place.
	#settle(small: Window): void {
		const element = this.#element
		const target = small.document
		target.title = this.#home.title
		target.body.className = this.#home.body.className
		for (const sheet of this.#home.querySelectorAll('link[rel~="stylesheet"], style'))
			target.head.append(target.importNode(sheet, true))
		// A document adopts the sheets of its own window alone.
		const Sheet = target.defaultView?.CSSStyleSheet
		if (Sheet !== undefined)
			target.adoptedStyleSheets = this.#home.adoptedStyleSheets.map((source) => {
				const { disabled, media } = source
				const copy = new Sheet({ disabled, media: media.mediaText })
				copy.replaceSync([...source.cssRules].map(({ cssText }) => cssText).join('\n'))
				return copy
			})
		this.#reflect(target)
		const observer = new MutationObserver(() => this.#reflect(target))
		observer.observe(this.#home.documentElement, { attributes: true })
		this.#draw(target)
		const frame = this.#home.createElement('div')
		frame.className = element.className
		frame.ariaHidden = 'true'
		frame.style.boxSizing = 'border-box'
		frame.style.blockSize = `${element.offsetHeight}px`
		const focus = this.#focused(this.#home)
		const buttons = [...this.#home.querySelectorAll('button[command="--popout"][commandfor]')]
			.filter(isHTMLButtonElement)
			.filter((button) => button.commandForElement === element && !element.contains(button))
		for (const button of buttons) button.addEventListener('click', this.#press)
		this.#stay = Object.freeze({ window: small, frame, observer, buttons })
		element.replaceWith(frame)
		target.body.append(element)
		focus?.focus()
		small.addEventListener(
			'pagehide',
			() => {
				this.#land()
				this.#change()
			},
			{ once: true },
		)
	}

	// Returns the host to its place, with the focus it holds, and closes the window.
	#land(): void {
		// A button of the page finds no host that lost its place, so each one takes the released state first.
		if (this.#stay !== undefined) this.#project(false)
		const stay = this.#stay
		if (stay === undefined) return
		this.#stay = undefined
		stay.observer.disconnect()
		for (const button of stay.buttons) button.removeEventListener('click', this.#press)
		const focus = this.#focused(stay.window.document)
		if (stay.frame.parentNode === null) this.#home.adoptNode(this.#element)
		else stay.frame.replaceWith(this.#element)
		focus?.focus()
		stay.window.close()
	}

	#focused(document: Document): HTMLElement | undefined {
		const focus = document.activeElement
		return isHTMLElement(focus) && this.#element.contains(focus) ? focus : undefined
	}

	// Copies the language, the direction, the color mode, and the pack, which the page can change while the window stands open.
	#reflect(target: Document): void {
		const root = target.documentElement
		for (const name of root.getAttributeNames())
			if (!this.#home.documentElement.hasAttribute(name)) root.removeAttribute(name)
		for (const { name, value } of this.#home.documentElement.attributes)
			root.setAttribute(name, value)
	}

	// Copies each symbol the host draws from a sprite elsewhere in the page.
	#draw(target: Document): void {
		const symbols = new Set(
			[...this.#element.querySelectorAll('use')].flatMap((use) => {
				const id = /^#(.+)$/u.exec(use.getAttribute('href') ?? '')?.[1]
				const symbol = id === undefined ? null : this.#home.getElementById(id)
				return symbol === null || this.#element.contains(symbol) ? [] : [symbol]
			}),
		)
		if (symbols.size === 0) return
		const sprite = target.createElementNS('http://www.w3.org/2000/svg', 'svg')
		sprite.style.display = 'none'
		sprite.append(...[...symbols].map((symbol) => target.importNode(symbol, true)))
		target.body.append(sprite)
	}

	#command(event: Event): void {
		if (matchesDisabledCommand(event)) return
		if ('command' in event && isString(event.command) && event.command === '--popout')
			void this.toggle()
	}

	#change(): void {
		const active = this.active
		if (this.destroyed || active === this.#observed) return
		this.#observed = active
		this.#project(active)
		if (this.destroyed) return
		emitVeneerEvent(this.#element, VENEER_POPOUT_EVENTS.change, { active }, false)
		this.#project(this.active)
	}

	// Lists the bound buttons of the page and of the small window, with the ones that a moved host left in the page.
	#buttons(): readonly HTMLButtonElement[] {
		return [
			...collectCommandButtons(this.#element, '--popout', [
				...new Set([this.#home, this.#element.ownerDocument]),
			]),
			...(this.#stay?.buttons ?? []).filter((button) =>
				['button', null].includes(button.getAttribute('role')),
			),
		]
	}

	#project(active: boolean): void {
		const buttons = this.#buttons()
		if (active) for (const button of buttons) this.#projected.add(button)
		const targets = active ? buttons : [...new Set([...buttons, ...this.#projected])]
		projectPressed(targets, this.#hold, () => active, this.#lifetime.signal)
		if (!active) this.#projected.clear()
	}
}
