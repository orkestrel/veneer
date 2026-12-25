import type {
	VeneerHoldInterface,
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
import { attempt } from '@orkestrel/contract'
import { VeneerHold } from './VeneerHold.js'
import {
	VENEER_TOASTER_DEFAULTS,
	VENEER_TOASTER_EVENTS,
	BOOTSTRAP_TOAST_DEFAULTS,
} from './constants.js'
import {
	bindEventMap,
	emitEngineEvent,
	describeToasterCount,
	executeCleanup,
	findFocusable,
	isVisible,
	readToasterMarkup,
	resolveToastOptions,
	returnFocus,
} from './helpers.js'
import { parseInput } from './parsers.js'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES, VeneerError } from '@src/core'
import {
	isBrowserElement,
	isBrowserTemplate,
	isRealmDocumentFragment,
	isRealmElement,
	isRealmKeyboardEvent,
	isRealmNode,
} from './validators.js'

/** Owns a bounded toast stack, shared timer holds, and persistent live channels. */
export class VeneerToaster implements VeneerToasterInterface {
	// The stacks at the foot of one view share the root's single size, so each keeps its own here.
	static #sizes = new WeakMap<Document, Map<VeneerToaster, number>>()
	// The shortest time in milliseconds a resumed toast keeps, and the time a channel holds a text.
	static #floor = 2000
	static #gap = 100
	#element: HTMLElement
	#context: ComponentContext<VeneerToasterInterface>
	#toasts: ComponentContext<BootstrapToastInterface>
	#options: VeneerToasterOptions
	#limit: number
	#key: string | undefined
	#entries = new Map<HTMLElement, VeneerToasterEntry>()
	#seen = new WeakSet<HTMLElement>()
	#sources = new WeakMap<HTMLElement, HTMLTemplateElement>()
	#keys = new WeakMap<HTMLElement, string>()
	#handoffs = new WeakSet<HTMLElement>()
	#delays = new WeakMap<HTMLElement, number>()
	#origin: HTMLElement | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	#room: VeneerHoldInterface = new VeneerHold()
	#lifetime = new AbortController()
	#observer: MutationObserver | undefined
	#overlays: MutationObserver | undefined
	#sizer: ResizeObserver | undefined
	#output: HTMLOutputElement
	#alert: HTMLElement
	#announcements = new Map<HTMLElement, readonly string[]>()
	#speaking = new Map<HTMLElement, number>()
	#hover = false
	#pointer: DOMPointReadOnly | undefined
	#contact: string | undefined
	readonly #touches = new Set<number>()
	#focus = false
	#draining = false
	#unbind: (() => void) | undefined

	/** Mounts live channels and adopts direct toast children.
	 * @param element - Stack host carrying data-vn-toaster.
	 * @param context - Stack registry ownership.
	 * @param toasts - Toast registry ownership.
	 * @param options - Capacity, order, timing, input, wording, and hooks. Each leaf resolves default, then the host's markup, then this record, the last winning; a plugin lays the host's markup over its own record before it constructs.
	 * @throws Thrown for an invalid capacity, delay, order, or shortcut: VeneerError with code TOASTER_OPTIONS.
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
			...options,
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
		const key = resolved.shortcut?.toLowerCase()
		if (key !== undefined && !/^[\p{L}\p{N}]$/u.test(key))
			throw new VeneerError('The toast shortcut must be one letter or digit', {
				code: 'TOASTER_OPTIONS',
				context: { key },
			})
		this.#element = element
		this.#context = context
		this.#toasts = toasts
		this.#options = resolved
		this.#limit = limit
		this.#key = key
		const document = element.ownerDocument
		const realm = document.defaultView ?? window
		const names = ATTRIBUTE_NAMES.veneer.toaster
		this.#output = document.createElement('output')
		this.#alert = document.createElement('div')
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_TOASTER_EVENTS, resolved.on)
			this.#alert.setAttribute('role', 'alert')
			this.#alert.setAttribute('aria-live', 'assertive')
			for (const region of [this.#output, this.#alert]) {
				region.classList.add('visually-hidden')
				region.setAttribute('aria-atomic', 'true')
			}
			for (const name of [names.count, names.paused, names.swipe])
				this.#hold.attributes.acquire(element, name)
			if (resolved.swipe) element.setAttribute(ATTRIBUTE_NAMES.veneer.toaster.swipe, '')
			element.append(this.#output, this.#alert)
			this.#listen()
			if (key !== undefined)
				document.addEventListener('keydown', (event) => this.#shortcut(event), {
					signal: this.#lifetime.signal,
				})
			this.#focus = this.#focused()
			this.#hover = element.matches(':hover') && realm.matchMedia('(hover: hover)').matches
			this.#observer = new realm.MutationObserver((records) => {
				for (const record of records)
					for (const node of record.removedNodes)
						if (isBrowserElement(node) && !this.#entries.has(node)) this.#seen.delete(node)
				this.#reconcile()
			})
			this.#observer.observe(element, {
				childList: true,
				attributes: true,
				attributeFilter: ['class', 'style'],
			})
			this.#sizer = new realm.ResizeObserver(() => this.#measure())
			this.#sizer.observe(element)
			if (resolved.overlay) {
				this.#overlays = new realm.MutationObserver(() => this.#refresh())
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

	/** Returns a fresh snapshot of queued and admitted toast controllers, excluding unrelated registry incumbents. Empty when no entries are managed and after destruction; the parent owns each controller lifetime. */
	get toasts(): ReadonlyMap<HTMLElement, BootstrapToastInterface> {
		return new Map([...this.#entries].map(([node, entry]) => [node, entry.toast]))
	}

	/** Returns a fresh snapshot of queued and admitted toast restoration owners. Empty when no entries are managed and after destruction; the parent owns their lifetimes and releases them with their entries. */
	get holds(): ReadonlyMap<HTMLElement, VeneerHoldInterface> {
		return new Map([...this.#entries].map(([node, entry]) => [node, entry.hold]))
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
						([, entry]) => entry.key === key && (!entry.active || entry.toast.visible),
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
		const draining = this.#draining
		this.#draining = true
		try {
			for (const [node, { active }] of entries) if (!active) this.#release(node, 'clear')
			for (const [node, { active }] of entries) if (active) this.#leave(node, 'clear')
		} finally {
			this.#draining = draining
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
			...Array.from(this.#speaking.values(), (timer) => () => window.clearTimeout(timer)),
			() => this.#speaking.clear(),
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
			() => this.#resize(0),
			() => this.#hold.release(),
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#listen(): void {
		const element = this.#element
		const document = element.ownerDocument
		const settings = { signal: this.#lifetime.signal }
		const capture = { ...settings, capture: true }
		element.addEventListener('focusin', (event) => this.#enter(event), settings)
		element.addEventListener('focusout', (event) => this.#exit(event), settings)
		element.addEventListener('keydown', (event) => this.#escape(event), settings)
		element.addEventListener('shown.bs.toast', (event) => this.#shown(event), settings)
		element.addEventListener('hide.bs.toast', (event) => this.#hide(event), settings)
		element.addEventListener(
			'hidden.bs.toast',
			(event) => {
				if (isBrowserElement(event.target)) this.#release(event.target)
			},
			settings,
		)
		element.addEventListener('pointerdown', (event) => this.#touch(event), settings)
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
			document.addEventListener(name, () => this.#refresh(), settings)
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
			.filter(isBrowserTemplate)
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
		if (!template || !isBrowserElement(toast) || !toast.matches('.toast') || !text)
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
		const descending = this.#options.order === 'descending'
		const neighbor = children.filter((child) => child.matches('.toast')).at(descending ? 0 : -1)
		const line = children.find((child) => child.matches(more) || child.querySelector(more))
		if (neighbor && descending) neighbor.before(toast)
		else if (neighbor) neighbor.after(toast)
		else if (line) line.before(toast)
		else this.#element.append(toast)
	}

	// Leaves the live toast as a fresh push of the same input draws it, in the node that already stands.
	#rewrite(node: HTMLElement, draft: HTMLElement): void {
		const entry = this.#entries.get(node)
		const source = this.#sources.get(draft)
		if (!entry || !source) return
		const names = ATTRIBUTE_NAMES.veneer.toaster
		const focused = node.contains(node.ownerDocument.activeElement)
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
		window.clearTimeout(entry.timer)
		this.#entries.set(node, {
			...entry,
			arrivals,
			remaining: this.#schedule(node, entry.hold),
			started: undefined,
			timer: undefined,
		})
		this.#draw(node, 0)
		if (focused && !node.contains(node.ownerDocument.activeElement)) {
			const control = findFocusable(node)[0]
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
		}
		for (const node of Array.from(this.#element.children)) {
			if (!isBrowserElement(node) || !node.matches('.toast') || this.#seen.has(node)) continue
			this.#seen.add(node)
			if (this.#toasts.component(node)) continue
			const toast = new BootstrapToast(node, this.#toasts, { dismiss: { automatic: false } })
			const hold = new VeneerHold()
			for (const name of ['show', 'showing', 'hide', 'fade']) hold.classes.acquire(node, name)
			node.classList.remove('show', 'showing')
			this.#mute(node, hold)
			this.#entries.set(node, {
				toast,
				hold,
				swipe: this.#options.swipe
					? new BootstrapSwipe(node, {
							left: () => this.#sweep(node),
							right: () => this.#sweep(node),
						})
					: undefined,
				key: this.#keys.get(node),
				arrivals: 1,
				reason: undefined,
				cloned: this.#sources.has(node),
				active: false,
				remaining: this.#schedule(node, hold),
				started: undefined,
				timer: undefined,
			})
		}
		this.#refresh()
	}

	// Bootstrap documents a live role on the toast itself; the stack's channels speak in its place.
	#mute(node: HTMLElement, hold: VeneerHoldInterface): void {
		for (const part of [node, ...node.querySelectorAll('[aria-live], [role]')]) {
			if (!isBrowserElement(part)) continue
			const live = part.matches('[role="status"], [role="alert"]')
			for (const name of [...(live ? ['role'] : []), 'aria-live']) {
				if (!part.hasAttribute(name)) continue
				hold.attributes.acquire(part, name)
				part.removeAttribute(name)
			}
		}
	}

	// Reads a toast's dismissal policy, and returns its whole delay or undefined for one that stays.
	#schedule(node: HTMLElement, hold: VeneerHoldInterface): number | undefined {
		const names = ATTRIBUTE_NAMES.veneer.toaster
		const dismiss = `[${ATTRIBUTE_NAMES.bootstrap.toast.dismiss}="toast"], [tabindex^="-"]`
		const interactive = Array.from(
			node.querySelectorAll(
				'button, a[href], input, select, textarea, [contenteditable="true"], [tabindex]',
			),
		).some((control) => !control.matches(dismiss))
		const input = parseInput(node)
		const fallback = 'delay' in input ? undefined : this.#options.delay
		const policy = resolveToastOptions(
			input,
			fallback === undefined ? {} : { dismiss: { delay: fallback } },
		).dismiss
		const delay = policy?.delay ?? BOOTSTRAP_TOAST_DEFAULTS.delay
		const automatic = policy?.automatic ?? BOOTSTRAP_TOAST_DEFAULTS.autohide
		const persistent =
			'autohide' in input
				? !automatic
				: interactive || node.getAttribute(names.severity) === 'alert'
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
			() => entry.swipe?.destroy(),
			() => entry.toast.destroy(),
			() => entry.hold.release(),
		])
	}

	// A dialog, drawer, or full-screen part covers the stack unless the stack stands inside it.
	#covered(): boolean {
		const element = this.#element
		return Array.from(element.ownerDocument.querySelectorAll('[aria-modal="true"], :modal')).some(
			(surface) => isBrowserElement(surface) && !surface.contains(element) && isVisible(surface),
		)
	}

	#blocked(): boolean {
		return this.#overlays !== undefined && this.#covered()
	}

	#refresh(): void {
		if (this.destroyed || this.#draining) return
		this.#draining = true
		try {
			const blocked = this.#blocked()
			const landed = this.#admit(blocked)
			if (this.destroyed) return
			this.#settle()
			this.#pace(blocked)
			this.#count()
			this.#measure()
			this.#uncover(landed)
		} finally {
			this.#draining = false
		}
	}

	// Shows each waiting toast that may enter, and returns the toasts that this pass showed.
	#admit(blocked: boolean): readonly HTMLElement[] {
		const before = new Set(
			Array.from(this.#entries).flatMap(([node, { active }]) => (active ? [node] : [])),
		)
		for (const [node, entry] of this.#entries) {
			if (this.destroyed) return []
			const count = Array.from(this.#entries).filter(
				([other, { active }]) => active && !this.#urgent(other),
			).length
			if (entry.active || blocked || (count >= this.#limit && !this.#urgent(node))) continue
			const refused = emitEngineEvent(
				this.#element,
				VENEER_TOASTER_EVENTS.admit,
				{ toast: node },
				true,
			).defaultPrevented
			if (this.destroyed) return []
			if (!this.#entries.has(node)) continue
			if (refused || node.parentElement !== this.#element) {
				this.#refuse(node)
				continue
			}
			if (this.#blocked()) break
			this.#entries.set(node, { ...(this.#entries.get(node) ?? entry), active: true })
			entry.toast.show()
			if (this.destroyed) return []
			if (!entry.toast.visible) this.#refuse(node)
		}
		return Array.from(this.#entries).flatMap(([node, { active }]) =>
			active && !before.has(node) ? [node] : [],
		)
	}

	#urgent(node: HTMLElement): boolean {
		return node.getAttribute(ATTRIBUTE_NAMES.veneer.toaster.severity) === 'alert'
	}

	#refuse(node: HTMLElement): void {
		const entry = this.#entries.get(node)
		if (!entry) return
		this.#entries.delete(node)
		this.#discard(entry)
		node.classList.remove('show', 'showing')
		if (entry.cloned) node.remove()
	}

	#pace(blocked: boolean): void {
		const held =
			blocked ||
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
					remaining: Math.max(0, (entry.remaining ?? 0) - (performance.now() - entry.started)),
					started: undefined,
					timer: undefined,
				})
			} else if (
				entry.active &&
				entry.toast.phase === 'shown' &&
				entry.remaining !== undefined &&
				entry.timer === undefined
			) {
				const whole = this.#delays.get(node) ?? entry.remaining
				const remaining = Math.max(entry.remaining, Math.min(whole, VeneerToaster.#floor))
				const timer = window.setTimeout(() => {
					const current = this.#entries.get(node)
					if (!current || this.destroyed) return
					this.#entries.set(node, {
						...current,
						timer: undefined,
						started: undefined,
						remaining: undefined,
					})
					if (current.toast.phase === 'shown') this.#leave(node, 'delay')
				}, remaining)
				this.#entries.set(node, { ...entry, remaining, started: performance.now(), timer })
				// The floor and a restart move the time left, so the drawn line follows the timer.
				this.#draw(node, whole - remaining)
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
		if (this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.toaster.count) !== value)
			this.#element.setAttribute(ATTRIBUTE_NAMES.veneer.toaster.count, value)
		const more = this.#element.querySelector(`[${ATTRIBUTE_NAMES.veneer.toaster.more}]`)
		const sentence = (this.#options.describe ?? describeToasterCount)(count)
		if (more && more.textContent !== sentence) more.textContent = sentence
	}

	// Reads how far a fixed stack that stands nearer the foot of the view than its head reaches up.
	#measure(): void {
		if (this.destroyed) return
		const element = this.#element
		if (!Array.from(this.#entries.values()).some(({ active }) => active)) {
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
		if (size === 0 || !isBrowserElement(active) || active === ownerDocument.body) return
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
		const entry = isBrowserElement(node) ? this.#entries.get(node) : undefined
		if (!isBrowserElement(node) || !entry?.active) return
		window.clearTimeout(entry.timer)
		this.#entries.set(node, {
			...entry,
			reason: undefined,
			remaining: this.#delays.get(node),
			started: undefined,
			timer: undefined,
		})
		this.#announce(node)
		this.#refresh()
	}

	#announce(node: HTMLElement): void {
		if (node.hasAttribute(ATTRIBUTE_NAMES.veneer.toaster.silent)) return
		const title = node.querySelector(`.toast-header, [${ATTRIBUTE_NAMES.veneer.toaster.title}]`)
		const body = node.querySelector('.toast-body') ?? node
		const message = [title, body]
			.map((part) => (part ? this.#read(part, part === body ? title : null) : ''))
			.join(' ')
			.replace(/\s+/gu, ' ')
			.trim()
		if (message === '') return
		const region = this.#urgent(node) ? this.#alert : this.#output
		this.#announcements.set(region, [...(this.#announcements.get(region) ?? []), message])
		if (!this.#speaking.has(region)) this.#speak(region)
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
		const [message, ...remaining] = this.#announcements.get(region) ?? []
		if (message === undefined || this.destroyed) return
		this.#announcements.set(region, remaining)
		this.#speaking.set(
			region,
			window.setTimeout(() => {
				if (this.destroyed) return
				region.textContent = message
				this.#speaking.set(
					region,
					window.setTimeout(() => {
						region.textContent = ''
						this.#speaking.delete(region)
						this.#speak(region)
					}, VeneerToaster.#gap),
				)
			}, 0),
		)
	}

	#hide(event: Event): void {
		const node = event.target
		if (!isBrowserElement(node) || !this.#entries.has(node)) return
		// Focus is read when the hide begins, because it can leave for the body during the fade; the
		// release reads focus that entered since.
		if (node.contains(node.ownerDocument.activeElement)) this.#handoffs.add(node)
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
			if (!entry.active || !entry.toast.visible || !node.contains(target)) continue
			event.preventDefault()
			event.stopPropagation()
			this.#leave(node, 'escape')
			return
		}
	}

	#sweep(node: HTMLElement): void {
		// The swipe recognizer answers a mouse release with the travel a canceled touch left behind.
		if (this.#contact !== 'mouse') this.#leave(node, 'swipe')
	}

	#leave(node: HTMLElement, reason: VeneerToasterReason): void {
		const entry = this.#entries.get(node)
		if (!entry?.toast.visible) return
		this.#entries.set(node, { ...entry, reason })
		entry.toast.hide()
		const current = this.#entries.get(node)
		if (current?.toast.visible) this.#entries.set(node, { ...current, reason: undefined })
	}

	#release(node: HTMLElement, reason?: VeneerToasterReason): void {
		const entry = this.#entries.get(node)
		if (!entry) return
		const focused = this.#handoffs.delete(node) || node.contains(node.ownerDocument.activeElement)
		this.#entries.delete(node)
		this.#discard(entry)
		node.classList.remove('show', 'showing')
		if (focused) this.#handoff(node)
		if (entry.cloned) node.remove()
		emitEngineEvent(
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
			const entry = isBrowserElement(child) ? this.#entries.get(child) : undefined
			return entry !== undefined && entry.active && entry.toast.visible
		})
		const index = shown.indexOf(node)
		const controls = [shown[index + 1], shown[index - 1]]
			.filter(isBrowserElement)
			.map((toast) => findFocusable(toast)[0])
		const document = node.ownerDocument
		const draining = this.#draining
		// The focus move's own stack refresh waits for this release's, so the release event still
		// precedes the next admission and an admitted toast never takes the hand-off.
		this.#draining = true
		try {
			returnFocus(node, undefined, {
				fallback: [...controls, this.#origin].filter(isBrowserElement),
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
			this.#draining = draining
		}
	}

	#shortcut(event: KeyboardEvent): void {
		if (
			event.defaultPrevented ||
			event.repeat ||
			event.isComposing ||
			event.altKey ||
			event.shiftKey ||
			!(event.ctrlKey || event.metaKey) ||
			(event.key.toLowerCase() !== this.#key &&
				!(/^[a-z]$/u.test(this.#key ?? '') && event.code.toLowerCase() === `key${this.#key}`))
		)
			return
		const element = this.#element
		const document = element.ownerDocument
		if (element.contains(document.activeElement)) {
			event.preventDefault()
			returnFocus(element, this.#origin)
			const { activeElement } = document
			if (isBrowserElement(activeElement) && element.contains(activeElement)) activeElement.blur()
			return
		}
		const node = Array.from(element.children)
			.filter(isBrowserElement)
			.find((child) => {
				const entry = this.#entries.get(child)
				return entry?.active === true && entry.toast.visible
			})
		if (!node || this.#covered()) return
		event.preventDefault()
		const control = findFocusable(node)[0]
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
		if (!isRealmNode(related) || !this.#element.contains(related))
			this.#origin = isBrowserElement(related) ? related : undefined
		this.#focus = this.#focused()
		this.#refresh()
	}

	#exit(event: FocusEvent): void {
		const related = event.relatedTarget
		if (isRealmNode(related) && this.#element.contains(related)) return
		this.#focus = false
		this.#refresh()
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
		this.#contact = event.pointerType
		if (
			event.type === 'pointercancel' &&
			'ontouchstart' in this.#element.ownerDocument.documentElement
		)
			return
		if (this.#touches.delete(event.pointerId)) this.#refresh()
	}
}
