import type {
	VeneerHoldInterface,
	BootstrapSwipeInterface,
	BootstrapToastInterface,
	ComponentContext,
	VeneerToasterEntry,
	VeneerToasterInput,
	VeneerToasterInterface,
	VeneerToasterOptions,
	VeneerToasterReason,
} from './types.js'
import { BootstrapSwipe } from './bootstrap/BootstrapSwipe.js'
import { BootstrapToast } from './bootstrap/BootstrapToast.js'
import { attempt, pickDefined } from '@orkestrel/contract'
import { VeneerHold } from './VeneerHold.js'
import {
	VENEER_TOASTER_DEFAULTS,
	VENEER_TOASTER_EVENTS,
	VENEER_TOASTER_FLOOR,
	VENEER_TOASTER_GAP,
	BOOTSTRAP_TOAST_DEFAULTS,
	BOOTSTRAP_TOAST_EVENTS,
	UNDECLARED_CLASS_NAMES,
} from './constants.js'
import {
	bindEventMap,
	buildVeneerError,
	emitVeneerEvent,
	describeToasterCount,
	executeCleanup,
	collectFocusable,
	hasModalOutside,
	matchesShortcut,
	matchesVisibleElement,
	readToasterMarkup,
	resolveToastOptions,
	returnFocus,
} from './helpers.js'
import { parseBootstrapInput } from './parsers.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES, VeneerError } from '@src/core'
import {
	isHTMLElement,
	isHTMLTemplateElement,
	isRealmDocumentFragment,
	isRealmElement,
	isRealmKeyboardEvent,
	isRealmNode,
} from './validators.js'

/** Owns a bounded toast stack, shared timer holds, and persistent live channels. */
export class VeneerToaster implements VeneerToasterInterface {
	// The stacks at the foot of one view share the root's single size, so each keeps its own here.
	static #sizes = new WeakMap<Document, Map<VeneerToaster, number>>()
	#element: HTMLElement
	#context: ComponentContext<VeneerToasterInterface>
	#toasts: ComponentContext<BootstrapToastInterface>
	#options: VeneerToasterOptions
	#limit: number
	#shortcut: string | undefined
	#entries = new Map<HTMLElement, VeneerToasterEntry>()
	#seen = new WeakSet<HTMLElement>()
	#sources = new WeakMap<HTMLElement, HTMLTemplateElement>()
	#keys = new WeakMap<HTMLElement, string>()
	// Each toast that held the focus when its hide began, with the origin of that moment.
	#handoffs = new WeakMap<HTMLElement, HTMLElement | undefined>()
	#delays = new WeakMap<HTMLElement, number>()
	// What each part for the queued count held before the first sentence, put back at teardown.
	#texts = new Map<Element, readonly ChildNode[]>()
	// The element the focus entered the stack from, held until the focus leaves the stack.
	#origin: HTMLElement | undefined
	// The control in the stack that the focus left for a modal surface, which gives it back as it closes.
	#lender: HTMLElement | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	#room: VeneerHoldInterface = new VeneerHold()
	#lifetime = new AbortController()
	#observer: MutationObserver | undefined
	#overlays: MutationObserver | undefined
	#sizer: ResizeObserver | undefined
	// Whether a surface covered the stack at the last pass, and the frame that reads it again.
	#obstructed = false
	#check: number | undefined
	// The toasts that stood at the last measurement, and the frame of the next one.
	#measured: ReadonlySet<HTMLElement> = new Set()
	#frame: number | undefined
	#output: HTMLOutputElement
	#alert: HTMLElement
	#announcements = new Map<HTMLElement, readonly string[]>()
	#speechTimers = new Map<HTMLElement, number>()
	#hover = false
	#pointer: DOMPointReadOnly | undefined
	readonly #touches = new Set<number>()
	#focus = false
	#locked = false
	#unbind: (() => void) | undefined

	/** Mounts live channels and adopts direct toast children.
	 * @param element - Stack host carrying data-vn-toaster.
	 * @param context - Stack registry ownership.
	 * @param toasts - Toast registry ownership.
	 * @param options - Capacity, order, timing, input, wording, and hooks. Each leaf resolves default, then the host's markup, then this record, the last winning; a plugin lays the host's markup over its own record before it constructs.
	 * @throws Thrown for an invalid capacity, delay, order, shortcut, or hook: VeneerError with code TOASTER_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerToasterInterface>,
		toasts: ComponentContext<BootstrapToastInterface>,
		options: VeneerToasterOptions = {},
	) {
		const resolved = Object.freeze({
			...VENEER_TOASTER_DEFAULTS,
			...readToasterMarkup(element),
			...pickDefined(options),
		})
		const limit = resolved.limit
		if (
			!Number.isInteger(limit) ||
			limit < 1 ||
			(resolved.delay !== undefined && (!Number.isFinite(resolved.delay) || resolved.delay < 0))
		)
			throw new VeneerError(
				'Toast capacity must be positive and delay must be finite and nonnegative',
				{
					code: 'TOASTER_OPTIONS',
				},
			)
		if (resolved.order !== 'ascending' && resolved.order !== 'descending')
			throw new VeneerError('Toast order must be ascending or descending', {
				code: 'TOASTER_OPTIONS',
				context: { order: resolved.order },
			})
		const shortcut = resolved.shortcut?.toLowerCase()
		if (shortcut !== undefined && !/^[\p{L}\p{N}]$/u.test(shortcut))
			throw new VeneerError('The toast shortcut must be one letter or digit', {
				code: 'TOASTER_OPTIONS',
				context: { shortcut },
			})
		this.#element = element
		this.#context = context
		this.#toasts = toasts
		this.#options = resolved
		this.#limit = limit
		this.#shortcut = shortcut
		const document = element.ownerDocument
		const realm = document.defaultView ?? window
		const names = ATTRIBUTE_NAMES.veneer.toaster
		this.#output = document.createElement('output')
		this.#alert = document.createElement('div')
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_TOASTER_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerToaster', 'TOASTER_OPTIONS'),
			)
			this.#alert.setAttribute('role', 'alert')
			this.#alert.setAttribute('aria-live', 'assertive')
			for (const region of [this.#output, this.#alert]) {
				region.classList.add(CLASS_NAMES.bootstrap.components.visually.hidden.base)
				region.setAttribute('aria-atomic', 'true')
			}
			for (const name of [names.queued, names.paused, names.swipeable])
				this.#hold.attributes.acquire(element, name)
			if (resolved.swipeable) element.setAttribute(ATTRIBUTE_NAMES.veneer.toaster.swipeable, '')
			element.append(this.#output, this.#alert)
			this.#listen()
			if (shortcut !== undefined)
				document.addEventListener('keydown', (event) => this.#jump(event), {
					signal: this.#lifetime.signal,
				})
			this.#focus = this.#focused()
			this.#hover = element.matches(':hover') && realm.matchMedia('(hover: hover)').matches
			this.#observer = new realm.MutationObserver((records) => {
				for (const record of records)
					for (const node of record.removedNodes)
						if (isHTMLElement(node) && !this.#entries.has(node)) this.#seen.delete(node)
				this.#reconcile()
				// A class or a style of the host can move the stack without a change of its size.
				if (records.some(({ type }) => type === 'attributes')) this.#request()
			})
			this.#observer.observe(element, {
				childList: true,
				attributes: true,
				attributeFilter: ['class', 'style'],
			})
			this.#sizer = new realm.ResizeObserver(() => this.#measure())
			this.#sizer.observe(element)
			if (resolved.overlay) {
				this.#overlays = new realm.MutationObserver(() => this.#watch())
				this.#overlays.observe(document.documentElement, {
					attributes: true,
					attributeFilter: ['aria-modal', 'open'],
					childList: true,
					subtree: true,
				})
			}
			this.#reconcile()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the stack restoration owner, distinct from each toast entry owner. Present from construction and retained after release; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Returns the restoration owner of the room a stack at the foot of the view reserves on the root element. Present from construction and retained after release; the parent owns its lifetime. */
	get room(): VeneerHoldInterface {
		return this.#room
	}

	/** Returns a fresh snapshot of queued and admitted toast controllers, excluding unrelated registry incumbents. Empty when no entries are managed and after destruction; the parent owns each controller lifetime. */
	get toasts(): ReadonlyMap<HTMLElement, BootstrapToastInterface> {
		return new Map([...this.#entries].map(([node, entry]) => [node, entry.toast]))
	}

	/** Returns a fresh snapshot of queued and admitted toast restoration owners. Empty when no entries are managed and after destruction; the parent owns their lifetimes and releases them with their entries. */
	get holds(): ReadonlyMap<HTMLElement, VeneerHoldInterface> {
		return new Map([...this.#entries].map(([node, entry]) => [node, entry.hold]))
	}

	/** Returns a fresh snapshot of the gesture controllers of the queued and admitted toasts. Empty when `swipeable` is off, when no entries are managed, and after destruction; the parent owns their lifetimes and releases them with their entries. */
	get swipes(): ReadonlyMap<HTMLElement, BootstrapSwipeInterface> {
		return new Map(
			Array.from(this.#entries).flatMap(([node, { swipe }]) => (swipe ? [[node, swipe]] : [])),
		)
	}

	/** Returns the stack host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Clones a template and queues its text without moving focus, or rewrites the shown or waiting toast that carries the same key.
	 * @param input - Text, title, template name, key, severity, silence, and an explicit dismissal policy.
	 * @returns The clone or the rewritten toast, or undefined when destroyed.
	 * @throws Thrown when the host lacks the named or first template, or the template holds no single `.toast` with a text slot: VeneerError with code TOASTER_ANATOMY.
	 * @throws Thrown for a non-finite or negative delay or an unknown severity: VeneerError with code TOASTER_OPTIONS.
	 */
	push(input: VeneerToasterInput): HTMLElement | undefined {
		if (this.destroyed) return undefined
		const { key } = input
		const toast = this.#draft(input)
		const live =
			key === undefined
				? undefined
				: Array.from(this.#entries).find(
						([, entry]) => entry.key === key && (!entry.active || this.#stays(entry.toast)),
					)
		if (live) {
			this.#rewrite(live[0], toast)
			return live[0]
		}
		if (key !== undefined) this.#keys.set(toast, key)
		this.#place(toast)
		this.#reconcile()
		return toast
	}

	/** Drops every waiting toast and hides every shown one, each released with the reason `clear`. */
	clear(): void {
		if (this.destroyed) return
		const entries = Array.from(this.#entries)
		const locked = this.#locked
		this.#locked = true
		try {
			for (const [node, { active }] of entries) if (!active) this.#release(node, 'clear')
			for (const [node, { active }] of entries) if (active) this.#leave(node, 'clear')
		} finally {
			this.#locked = locked
		}
		this.#refresh()
	}

	/** Releases timers, listeners, and controllers, retaining every authored node.
	 * @throws Rethrows the first cleanup error after all cleanup steps and the final registry release.
	 */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#observer?.disconnect(),
			() => this.#overlays?.disconnect(),
			() => this.#sizer?.disconnect(),
			() => window.cancelAnimationFrame(this.#check ?? 0),
			() => window.cancelAnimationFrame(this.#frame ?? 0),
			...Array.from(this.#speechTimers.values(), (timer) => () => window.clearTimeout(timer)),
			() => this.#speechTimers.clear(),
			() => this.#announcements.clear(),
			() => this.#touches.clear(),
			...Array.from(this.#entries).flatMap(([node, entry]) => [
				() => this.#discard(entry),
				() => {
					if (entry.cloned) node.remove()
				},
			]),
			() => this.#entries.clear(),
			() => this.#output.remove(),
			() => this.#alert.remove(),
			...Array.from(
				this.#texts,
				([part, nodes]) =>
					() =>
						part.replaceChildren(...nodes),
			),
			() => this.#texts.clear(),
			() => this.#resize(0),
			() => this.#hold.release(),
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#listen(): void {
		const element = this.#element
		const document = element.ownerDocument
		const listenerOptions = { signal: this.#lifetime.signal }
		const capture = { ...listenerOptions, capture: true }
		element.addEventListener('focusin', (event) => this.#enter(event), listenerOptions)
		element.addEventListener('focusout', (event) => this.#exit(event), listenerOptions)
		element.addEventListener('keydown', (event) => this.#escape(event), listenerOptions)
		element.addEventListener(
			BOOTSTRAP_TOAST_EVENTS.shown,
			(event) => this.#shown(event),
			listenerOptions,
		)
		element.addEventListener(
			BOOTSTRAP_TOAST_EVENTS.hide,
			(event) => this.#hide(event),
			listenerOptions,
		)
		element.addEventListener(
			BOOTSTRAP_TOAST_EVENTS.hidden,
			(event) => {
				if (isHTMLElement(event.target)) this.#release(event.target)
			},
			listenerOptions,
		)
		element.addEventListener('pointerdown', (event) => this.#touch(event), listenerOptions)
		for (const name of ['pointerover', 'pointermove', 'pointerout'] as const)
			document.addEventListener(name, (event) => this.#point(event), capture)
		for (const name of ['pointerup', 'pointercancel'] as const)
			document.addEventListener(name, (event) => this.#lift(event), capture)
		// A pan cancels the pointer while the finger still rests, so the touch itself ends that hold.
		for (const name of ['touchend', 'touchcancel'] as const)
			document.addEventListener(
				name,
				(event) => {
					if (event.touches.length > 0 || this.#touches.size === 0) return
					this.#touches.clear()
					this.#refresh()
				},
				capture,
			)
		for (const name of ['visibilitychange', ...(this.#options.overlay ? ['fullscreenchange'] : [])])
			document.addEventListener(name, () => this.#refresh(), listenerOptions)
	}

	#draft(input: VeneerToasterInput): HTMLElement {
		const names = ATTRIBUTE_NAMES.veneer.toaster
		if (input.delay !== undefined && (!Number.isFinite(input.delay) || input.delay < 0))
			throw new VeneerError('Toast delay must be finite and nonnegative', {
				code: 'TOASTER_OPTIONS',
			})
		const severity = input.severity ?? 'status'
		if (severity !== 'status' && severity !== 'alert')
			throw new VeneerError('Toast severity must be status or alert', {
				code: 'TOASTER_OPTIONS',
				context: { severity },
			})
		const template = Array.from(this.#element.children)
			.filter(isHTMLTemplateElement)
			.find((child) => {
				const name = child.getAttribute(names.template)
				return name !== null && (input.template === undefined || name === input.template)
			})
		const fragment = template?.content.cloneNode(true)
		const toast =
			isRealmDocumentFragment(fragment) && fragment.childElementCount === 1
				? fragment.firstElementChild
				: undefined
		const text = toast?.querySelector(`[${names.text}]`)
		if (!template || !isHTMLElement(toast) || !this.#matches(toast) || !text)
			throw new VeneerError(
				'A push requires a template that holds one .toast element with a text slot',
				{ code: 'TOASTER_ANATOMY', context: { template: input.template } },
			)
		text.textContent = input.text
		const title = toast.querySelector(`[${names.title}]`)
		if (title && input.title !== undefined) title.textContent = input.title
		toast.setAttribute(ATTRIBUTE_NAMES.veneer.toaster.severity, severity)
		toast.toggleAttribute(ATTRIBUTE_NAMES.veneer.toaster.silent, input.silent ?? false)
		if (input.delay !== undefined)
			toast.setAttribute(ATTRIBUTE_NAMES.bootstrap.toast.delay, String(input.delay))
		const autohide = input.autohide ?? (input.delay === undefined ? undefined : true)
		if (autohide !== undefined)
			toast.setAttribute(ATTRIBUTE_NAMES.bootstrap.toast.autohide, String(autohide))
		this.#sources.set(toast, template)
		return toast
	}

	#place(toast: HTMLElement): void {
		const children = Array.from(this.#element.children)
		const more = `[${ATTRIBUTE_NAMES.veneer.toaster.more}]`
		const reversed = this.#options.order === 'descending'
		const neighbor = children.filter((child) => this.#matches(child)).at(reversed ? 0 : -1)
		const line = children.find((child) => child.matches(more) || child.querySelector(more))
		if (neighbor && reversed) neighbor.before(toast)
		else if (neighbor) neighbor.after(toast)
		else if (line) line.before(toast)
		else this.#element.append(toast)
	}

	// Bootstrap counts a toast as shown until its hide completes, but a toast that leaves takes no
	// rewrite, no key, and no focus.
	#stays({ phase }: BootstrapToastInterface): boolean {
		return phase === 'showing' || phase === 'shown'
	}

	#matches(child: Element): boolean {
		return child.classList.contains(CLASS_NAMES.bootstrap.components.toast.base)
	}

	// Leaves the live toast as a fresh push of the same input draws it, in the node that already stands.
	#rewrite(node: HTMLElement, draft: HTMLElement): void {
		const entry = this.#entries.get(node)
		const source = this.#sources.get(draft)
		if (!entry || !source) return
		const names = ATTRIBUTE_NAMES.veneer.toaster
		const focused = node.contains(node.ownerDocument.activeElement)
		// The change of the toast can take the focus out, and the stack then moves it on its own.
		const origin = this.#origin
		const kept = this.#sources.get(node) === source
		const { toast } = ATTRIBUTE_NAMES.bootstrap
		for (const name of kept
			? [names.severity, names.silent, toast.delay, toast.autohide]
			: new Set([...node.getAttributeNames(), ...draft.getAttributeNames()])) {
			if (name === 'class' || name === 'style') continue
			const value = draft.getAttribute(name)
			if (value === null) node.removeAttribute(name)
			else node.setAttribute(name, value)
		}
		if (kept)
			for (const name of [names.title, names.text]) {
				const slot = node.querySelector(`[${name}]`)
				if (slot) slot.textContent = draft.querySelector(`[${name}]`)?.textContent ?? ''
			}
		else {
			const { fade, show, showing, pointer } = CLASS_NAMES.bootstrap.composables
			const states = [fade, show, showing, pointer.event].filter((name) =>
				node.classList.contains(name),
			)
			node.className = draft.className
			node.classList.add(...states)
			node.style.cssText = draft.style.cssText
			node.replaceChildren(...draft.childNodes)
			this.#sources.set(node, source)
			this.#mute(node, entry.hold)
		}
		const arrivals = entry.arrivals + 1
		const slot = node.querySelector(`[${names.arrivals}]`)
		if (slot) slot.textContent = String(arrivals)
		// A change that takes the focus out of a paused stack starts a timer that `entry` does not hold.
		window.clearTimeout(this.#entries.get(node)?.timer)
		this.#entries.set(node, {
			...entry,
			arrivals,
			left: this.#budget(node, entry.hold),
			started: undefined,
			timer: undefined,
		})
		this.#draw(node, 0)
		if (focused && !node.contains(node.ownerDocument.activeElement)) {
			this.#origin = origin
			const control = collectFocusable(node)[0]
			if (control) control.focus()
			else this.#handoff(node)
		}
		if (entry.active && entry.toast.phase === 'shown') this.#announce(node)
		this.#refresh()
	}

	#reconcile(): void {
		if (this.destroyed) return
		if ([this.#output, this.#alert].some((region) => region.parentElement !== this.#element))
			this.#element.append(this.#output, this.#alert)
		for (const [node, entry] of this.#entries) {
			if (node.parentElement === this.#element) continue
			this.#discard(entry)
			this.#entries.delete(node)
			this.#seen.delete(node)
			this.#forget()
		}
		for (const node of Array.from(this.#element.children)) {
			if (!isHTMLElement(node) || !this.#matches(node) || this.#seen.has(node)) continue
			this.#seen.add(node)
			if (this.#toasts.component(node)) continue
			const toast = new BootstrapToast(node, this.#toasts, { autohide: false })
			const hold = new VeneerHold()
			const { fade, show, showing } = CLASS_NAMES.bootstrap.composables
			for (const name of [show, showing, UNDECLARED_CLASS_NAMES.hide, fade])
				hold.classes.acquire(node, name)
			node.classList.remove(show, showing)
			this.#mute(node, hold)
			this.#entries.set(node, {
				toast,
				hold,
				swipe: this.#options.swipeable
					? new BootstrapSwipe(node, {
							left: () => this.#leave(node, 'swipe'),
							right: () => this.#leave(node, 'swipe'),
						})
					: undefined,
				key: this.#keys.get(node),
				arrivals: 1,
				reason: undefined,
				cloned: this.#sources.has(node),
				active: false,
				left: this.#budget(node, hold),
				started: undefined,
				timer: undefined,
			})
		}
		this.#refresh()
	}

	// Bootstrap documents a live role on the toast itself; the stack's channels speak in its place.
	#mute(node: HTMLElement, hold: VeneerHoldInterface): void {
		for (const part of [node, ...node.querySelectorAll('[aria-live], [role]')]) {
			if (!isHTMLElement(part)) continue
			const live = part.matches('[role="status"], [role="alert"]')
			for (const name of [...(live ? ['role'] : []), 'aria-live']) {
				if (!part.hasAttribute(name)) continue
				hold.attributes.acquire(part, name)
				part.removeAttribute(name)
			}
		}
	}

	// Reads a toast's dismissal policy, and returns its whole delay or undefined for one that stays.
	#budget(node: HTMLElement, hold: VeneerHoldInterface): number | undefined {
		const names = ATTRIBUTE_NAMES.veneer.toaster
		const dismiss = `[${ATTRIBUTE_NAMES.bootstrap.toast.dismiss}="toast"], [tabindex^="-"]`
		const interactive = Array.from(
			node.querySelectorAll(
				'button, a[href], input, select, textarea, [contenteditable="true"], [tabindex]',
			),
		).some((control) => !control.matches(dismiss))
		const input = parseBootstrapInput(node)
		const fallback = 'delay' in input ? undefined : this.#options.delay
		const { delay = BOOTSTRAP_TOAST_DEFAULTS.delay, autohide } = resolveToastOptions(
			input,
			fallback === undefined ? {} : { delay: fallback },
		)
		const persistent =
			'autohide' in input ? !autohide : interactive || node.getAttribute(names.severity) === 'alert'
		if (persistent) this.#delays.delete(node)
		else this.#delays.set(node, delay)
		if (node.querySelector(`[${names.time}]`)) {
			hold.styles.acquire(node, TOKEN_NAMES.veneer.toast.delay)
			if (persistent) node.style.removeProperty(TOKEN_NAMES.veneer.toast.delay)
			else node.style.setProperty(TOKEN_NAMES.veneer.toast.delay, `${delay}ms`)
		}
		return persistent ? undefined : delay
	}

	#discard(entry: VeneerToasterEntry): void {
		executeCleanup([
			() => window.clearTimeout(entry.timer),
			() => entry.swipe?.dispose(),
			() => entry.toast.dispose(),
			() => entry.hold.release(),
		])
	}

	// A dialog, drawer, or full-screen part covers the stack unless the stack stands inside it.
	#blocked(): boolean {
		return this.#overlays !== undefined && hasModalOutside(this.#element)
	}

	// Answers the page's node changes one time for each frame, and only where the cover changed.
	#watch(): void {
		if (this.#check !== undefined || (this.#entries.size === 0 && !this.#obstructed)) return
		this.#check = window.requestAnimationFrame(() => {
			this.#check = undefined
			if (this.#blocked() !== this.#obstructed) this.#refresh()
		})
	}

	#refresh(): void {
		if (this.destroyed || this.#locked) return
		this.#locked = true
		try {
			this.#obstructed = this.#blocked()
			if (!this.#obstructed) this.#admit()
			if (this.destroyed) return
			this.#settle()
			this.#pace()
			this.#count()
			this.#track()
		} finally {
			this.#locked = false
		}
	}

	// Finds the first waiting toast that may enter: an alert, or a status toast with a free place.
	#candidate(): HTMLElement | undefined {
		const entries = Array.from(this.#entries)
		const count = entries.filter(([node, { active }]) => active && !this.#urgent(node)).length
		return entries.find(
			([node, { active }]) => !active && (count < this.#limit || this.#urgent(node)),
		)?.[0]
	}

	// Shows each waiting toast that may enter. A listener can free a place that an earlier toast
	// waits for, so each admission reads the queue from its start.
	#admit(): void {
		while (!this.destroyed) {
			const node = this.#candidate()
			if (node === undefined) return
			const refused = emitVeneerEvent(
				this.#element,
				VENEER_TOASTER_EVENTS.admit,
				{ toast: node },
				true,
			).defaultPrevented
			const entry = this.#entries.get(node)
			if (this.destroyed || !entry) continue
			if (refused || node.parentElement !== this.#element) {
				this.#refuse(node)
				continue
			}
			this.#obstructed = this.#blocked()
			if (this.#obstructed) return
			this.#entries.set(node, { ...entry, active: true })
			entry.toast.show()
			if (!this.destroyed && !this.#stays(entry.toast)) this.#refuse(node)
		}
	}

	#urgent(node: HTMLElement): boolean {
		return node.getAttribute(ATTRIBUTE_NAMES.veneer.toaster.severity) === 'alert'
	}

	#refuse(node: HTMLElement): void {
		const entry = this.#entries.get(node)
		if (!entry) return
		this.#entries.delete(node)
		this.#discard(entry)
		this.#conceal(node)
		if (entry.cloned) node.remove()
	}

	#conceal(node: HTMLElement): void {
		const { show, showing } = CLASS_NAMES.bootstrap.composables
		node.classList.remove(show, showing)
	}

	#pace(): void {
		const held =
			this.#obstructed ||
			this.#hover ||
			this.#focus ||
			this.#touches.size > 0 ||
			this.#element.ownerDocument.hidden
		if (this.#element.hasAttribute(ATTRIBUTE_NAMES.veneer.toaster.paused) !== held)
			this.#element.toggleAttribute(ATTRIBUTE_NAMES.veneer.toaster.paused, held)
		for (const [node, entry] of this.#entries) {
			if (held) {
				if (entry.started === undefined) continue
				window.clearTimeout(entry.timer)
				this.#entries.set(node, {
					...entry,
					left: Math.max(0, (entry.left ?? 0) - (performance.now() - entry.started)),
					started: undefined,
					timer: undefined,
				})
			} else if (
				entry.active &&
				entry.toast.phase === 'shown' &&
				entry.left !== undefined &&
				entry.timer === undefined
			) {
				const whole = this.#delays.get(node) ?? entry.left
				const left = Math.max(entry.left, Math.min(whole, VENEER_TOASTER_FLOOR))
				const timer = window.setTimeout(() => {
					const current = this.#entries.get(node)
					if (!current || this.destroyed) return
					this.#entries.set(node, {
						...current,
						timer: undefined,
						started: undefined,
						left: undefined,
					})
					if (current.toast.phase === 'shown') this.#leave(node, 'delay')
				}, left)
				this.#entries.set(node, { ...entry, left: left, started: performance.now(), timer })
				// The floor and a restart move the time left, so the drawn line follows the timer.
				this.#draw(node, whole - left)
			}
		}
	}

	#draw(node: HTMLElement, spent: number): void {
		for (const slot of node.querySelectorAll(`[${ATTRIBUTE_NAMES.veneer.toaster.time}]`))
			for (const animation of slot.getAnimations()) animation.currentTime = spent
	}

	#count(): void {
		const count = Array.from(this.#entries.values()).filter((entry) => !entry.active).length
		const value = String(count)
		if (this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.toaster.queued) !== value)
			this.#element.setAttribute(ATTRIBUTE_NAMES.veneer.toaster.queued, value)
		const more = this.#element.querySelector(`[${ATTRIBUTE_NAMES.veneer.toaster.more}]`)
		const sentence = (this.#options.describe ?? describeToasterCount)(count)
		if (!more || more.textContent === sentence) return
		if (!this.#texts.has(more)) this.#texts.set(more, [...more.childNodes])
		more.textContent = sentence
	}

	#active(): ReadonlySet<HTMLElement> {
		return new Set(
			Array.from(this.#entries).flatMap(([node, { active }]) => (active ? [node] : [])),
		)
	}

	// Asks for a measurement where a toast landed or left since the last one.
	#track(): void {
		const active = this.#active()
		if (active.size === 0) {
			this.#measured = active
			this.#resize(0)
		} else if (
			active.size !== this.#measured.size ||
			Array.from(active).some((node) => !this.#measured.has(node))
		)
			this.#request()
	}

	// Measures on the next frame, because a reading in the task that writes forces a layout.
	#request(): void {
		if (this.destroyed || this.#frame !== undefined) return
		this.#frame = window.requestAnimationFrame(() => {
			this.#frame = undefined
			const active = this.#active()
			const landed = Array.from(active).filter((node) => !this.#measured.has(node))
			this.#measured = active
			this.#measure()
			this.#uncover(landed)
		})
	}

	// Reads how far a fixed stack that stands nearer the foot of the view than its head reaches up.
	#measure(): void {
		if (this.destroyed) return
		const element = this.#element
		if (this.#active().size === 0) {
			this.#resize(0)
			return
		}
		const height = element.ownerDocument.documentElement.clientHeight
		const { top, bottom } = element.getBoundingClientRect()
		const foot = getComputedStyle(element).position === 'fixed' && height - bottom < top
		this.#resize(foot ? Math.max(0, height - top) : 0)
	}

	#resize(size: number): void {
		const document = this.#element.ownerDocument
		const sizes = VeneerToaster.#sizes.get(document) ?? new Map<VeneerToaster, number>()
		if ((sizes.get(this) ?? 0) === size) return
		const root = document.documentElement
		const name = TOKEN_NAMES.veneer.toaster.size
		if (size > 0) {
			this.#room.styles.acquire(root, name)
			sizes.set(this, size)
		} else {
			sizes.delete(this)
			this.#room.release()
		}
		VeneerToaster.#sizes.set(document, sizes)
		if (sizes.size > 0) root.style.setProperty(name, `${Math.max(...sizes.values())}px`)
	}

	// Answers a landing one time, so a person who scrolls the control back under the stack stays there.
	#uncover(landed: readonly HTMLElement[]): void {
		const { ownerDocument } = this.#element
		const size = VeneerToaster.#sizes.get(ownerDocument)?.get(this) ?? 0
		const active = ownerDocument.activeElement
		if (size === 0 || !isHTMLElement(active) || active === ownerDocument.body) return
		if (active.contains(this.#element) || this.#element.contains(active)) return
		const box = active.getBoundingClientRect()
		if (box.height > ownerDocument.documentElement.clientHeight - size) return
		const covers = landed.some((node) => {
			const { left, right, top, bottom } = node.getBoundingClientRect()
			return box.left < right && box.right > left && box.top < bottom && box.bottom > top
		})
		if (covers) active.scrollIntoView({ block: 'nearest' })
	}

	#shown(event: Event): void {
		const node = event.target
		const entry = isHTMLElement(node) ? this.#entries.get(node) : undefined
		if (!isHTMLElement(node) || !entry?.active) return
		window.clearTimeout(entry.timer)
		this.#entries.set(node, {
			...entry,
			reason: undefined,
			left: this.#delays.get(node),
			started: undefined,
			timer: undefined,
		})
		this.#announce(node)
		this.#refresh()
	}

	#announce(node: HTMLElement): void {
		if (node.hasAttribute(ATTRIBUTE_NAMES.veneer.toaster.silent)) return
		const { header, body: base } = CLASS_NAMES.bootstrap.components.toast
		const title = node.querySelector(`.${header}, [${ATTRIBUTE_NAMES.veneer.toaster.title}]`)
		const body = node.querySelector(`.${base}`) ?? node
		const message = [title, body]
			.map((part) => (part ? this.#read(part, part === body ? title : null) : ''))
			.join(' ')
			.replace(/\s+/gu, ' ')
			.trim()
		if (message === '') return
		const region = this.#urgent(node) ? this.#alert : this.#output
		this.#announcements.set(region, [...(this.#announcements.get(region) ?? []), message])
		if (!this.#speechTimers.has(region)) this.#speak(region)
	}

	// Reads the text a listener needs: no control, no small print, no hidden part, and not the part
	// already read; a block or a break parts two words the markup sets side by side.
	#read(node: Node, spoken: Element | null): string {
		if (!isRealmElement(node)) return node.nodeType === Node.TEXT_NODE ? (node.nodeValue ?? '') : ''
		if (
			node === spoken ||
			node.matches(
				'button, a[href], input, select, textarea, [contenteditable="true"], small, [aria-hidden="true"], [hidden], template, script, style',
			)
		)
			return ' '
		const text = Array.from(node.childNodes, (child) => this.#read(child, spoken)).join('')
		return node.matches('br, div, li, p') ? ` ${text} ` : text
	}

	#speak(region: HTMLElement): void {
		const [message, ...left] = this.#announcements.get(region) ?? []
		if (message === undefined || this.destroyed) return
		this.#announcements.set(region, left)
		this.#speechTimers.set(
			region,
			window.setTimeout(() => {
				if (this.destroyed) return
				region.textContent = message
				this.#speechTimers.set(
					region,
					window.setTimeout(() => {
						region.textContent = ''
						this.#speechTimers.delete(region)
						this.#speak(region)
					}, VENEER_TOASTER_GAP),
				)
			}, 0),
		)
	}

	#hide(event: Event): void {
		const node = event.target
		if (!isHTMLElement(node) || !this.#entries.has(node)) return
		// Focus is read when the hide begins, because it can leave for the body during the fade; the
		// release reads focus that entered since.
		if (node.contains(node.ownerDocument.activeElement)) this.#handoffs.set(node, this.#origin)
		else this.#handoffs.delete(node)
	}

	#escape(event: Event): void {
		if (
			!isRealmKeyboardEvent(event) ||
			event.key !== 'Escape' ||
			event.isComposing ||
			event.defaultPrevented
		)
			return
		const { target } = event
		if (!isRealmNode(target)) return
		for (const [node, entry] of this.#entries) {
			if (!entry.active || !this.#stays(entry.toast) || !node.contains(target)) continue
			event.preventDefault()
			event.stopPropagation()
			this.#leave(node, 'escape')
			return
		}
	}

	#leave(node: HTMLElement, reason: VeneerToasterReason): void {
		const entry = this.#entries.get(node)
		if (!entry || !this.#stays(entry.toast)) return
		this.#entries.set(node, { ...entry, reason })
		entry.toast.hide()
		const current = this.#entries.get(node)
		if (current && this.#stays(current.toast))
			this.#entries.set(node, { ...current, reason: undefined })
	}

	#release(node: HTMLElement, reason?: VeneerToasterReason): void {
		const entry = this.#entries.get(node)
		if (!entry) return
		const origin = this.#origin ?? this.#handoffs.get(node)
		const focused = this.#handoffs.delete(node) || node.contains(node.ownerDocument.activeElement)
		this.#entries.delete(node)
		this.#discard(entry)
		this.#conceal(node)
		if (focused) {
			this.#origin = origin
			this.#handoff(node)
		}
		if (entry.cloned) node.remove()
		emitVeneerEvent(
			this.#element,
			VENEER_TOASTER_EVENTS.release,
			{ toast: node, reason: reason ?? entry.reason ?? 'dismiss' },
			false,
		)
		this.#refresh()
	}

	#handoff(node: HTMLElement): void {
		const shown = Array.from(this.#element.children).filter((child) => {
			if (child === node) return true
			const entry = isHTMLElement(child) ? this.#entries.get(child) : undefined
			return entry !== undefined && entry.active && this.#stays(entry.toast)
		})
		const index = shown.indexOf(node)
		const controls = [shown[index + 1], shown[index - 1]]
			.filter(isHTMLElement)
			.map((toast) => collectFocusable(toast)[0])
		const document = node.ownerDocument
		const locked = this.#locked
		// The focus move's own stack refresh waits for this release's, so the release event still
		// precedes the next admission and an admitted toast never takes the hand-off.
		this.#locked = true
		try {
			returnFocus(node, undefined, {
				fallback: [...controls, this.#origin].filter(isHTMLElement),
			})
			const focused = document.activeElement
			if (focused !== null && focused !== document.body && !node.contains(focused)) return
			if (!this.#element.hasAttribute('tabindex')) {
				this.#hold.attributes.acquire(this.#element, 'tabindex')
				this.#element.setAttribute('tabindex', '-1')
			}
			returnFocus(node, this.#element)
			// The person moved no focus here, so the host's focus pauses no timer.
			this.#focus = false
		} finally {
			this.#locked = locked
			this.#forget()
		}
	}

	#jump(event: KeyboardEvent): void {
		if (this.#shortcut === undefined || !matchesShortcut(event, this.#shortcut)) return
		const element = this.#element
		const document = element.ownerDocument
		if (element.contains(document.activeElement)) {
			event.preventDefault()
			returnFocus(element, this.#origin)
			const { activeElement } = document
			if (isHTMLElement(activeElement) && element.contains(activeElement)) activeElement.blur()
			return
		}
		const node = Array.from(element.children)
			.filter(isHTMLElement)
			.find((child) => {
				const entry = this.#entries.get(child)
				return entry?.active === true && this.#stays(entry.toast)
			})
		if (!node || hasModalOutside(this.#element)) return
		event.preventDefault()
		const control = collectFocusable(node)[0]
		if (!control && !node.hasAttribute('tabindex')) {
			this.#entries.get(node)?.hold.attributes.acquire(node, 'tabindex')
			node.setAttribute('tabindex', '-1')
		}
		;(control ?? node).focus()
	}

	// A focus that a press gave draws no ring and says nothing about reading, so it holds no timer.
	#focused(): boolean {
		const active = this.#element.ownerDocument.activeElement
		return active !== null && this.#element.contains(active) && active.matches(':focus-visible')
	}

	#enter(event: FocusEvent): void {
		const related = event.relatedTarget
		const inside = isRealmNode(related) && this.#element.contains(related)
		// A dialog that closed can still name its control, which takes no focus back.
		const gone = isHTMLElement(related) && !matchesVisibleElement(related)
		const lender = this.#lender
		if (!inside) this.#lender = undefined
		if (isRealmNode(related) && !inside && !gone)
			this.#origin = isHTMLElement(related) ? related : undefined
		else if (!inside && lender !== undefined && lender !== event.target) this.#origin = undefined
		this.#focus = this.#focused()
		this.#refresh()
	}

	#exit(event: FocusEvent): void {
		const related = event.relatedTarget
		if (isRealmNode(related) && this.#element.contains(related)) return
		this.#lender =
			isHTMLElement(event.target) && hasModalOutside(this.#element) ? event.target : undefined
		this.#forget()
		this.#focus = false
		this.#refresh()
	}

	// Drops the origin where the document has the focus outside the stack. A window that loses the
	// focus keeps the active element of its document, so a switch of windows drops nothing. A modal
	// surface gives the focus back to its lender, so the origin stands until the next entry.
	#forget(): void {
		const element = this.#element
		if (!element.contains(element.ownerDocument.activeElement) && this.#lender === undefined)
			this.#origin = undefined
	}

	#point(event: PointerEvent): void {
		if (event.pointerType === 'touch') return
		const inside = isRealmNode(event.target) && this.#element.contains(event.target)
		if (!inside && !this.#hover) return
		const point = new DOMPointReadOnly(event.clientX, event.clientY)
		const { relatedTarget } = event
		const hover =
			event.type === 'pointerout'
				? relatedTarget !== null &&
					((isRealmNode(relatedTarget) && this.#element.contains(relatedTarget)) ||
						this.#bounds(point))
				: inside || this.#bounds(point)
		this.#pointer = hover ? point : undefined
		if (hover === this.#hover) return
		this.#hover = hover
		this.#refresh()
	}

	// A resting pointer sends no event when the toast under it leaves, so the hold reads its place.
	#settle(): void {
		if (!this.#hover || !this.#pointer) return
		const { x, y } = this.#pointer
		const hit = this.#element.ownerDocument.elementFromPoint(x, y)
		this.#hover = this.#element.contains(hit) || this.#bounds(this.#pointer)
		if (!this.#hover) this.#pointer = undefined
	}

	// The box around the shown toasts, with the gaps between them, where a pointer keeps its hold.
	#bounds({ x, y }: DOMPointReadOnly): boolean {
		const boxes = Array.from(this.#entries).flatMap(([node, { active }]) =>
			active ? [node.getBoundingClientRect()] : [],
		)
		return (
			x >= Math.min(...boxes.map(({ left }) => left)) &&
			x <= Math.max(...boxes.map(({ right }) => right)) &&
			y >= Math.min(...boxes.map(({ top }) => top)) &&
			y <= Math.max(...boxes.map(({ bottom }) => bottom))
		)
	}

	#touch(event: PointerEvent): void {
		if (event.pointerType !== 'touch') return
		this.#touches.add(event.pointerId)
		this.#refresh()
	}

	#lift(event: PointerEvent): void {
		if (
			event.type === 'pointercancel' &&
			'ontouchstart' in this.#element.ownerDocument.documentElement
		)
			return
		if (this.#touches.delete(event.pointerId)) this.#refresh()
	}
}
