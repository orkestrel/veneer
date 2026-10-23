import type {
	VeneerHoldInterface,
	BootstrapToastInterface,
	ComponentContext,
	VeneerToasterEntry,
	VeneerToasterInput,
	VeneerToasterInterface,
	VeneerToasterOptions,
} from './types.js'
import { BootstrapToast } from './bootstrap/BootstrapToast.js'
import { attempt } from '@orkestrel/contract'
import { VeneerHold } from './VeneerHold.js'
import {
	VENEER_TOASTER_DEFAULTS,
	VENEER_TOASTER_EVENTS,
	BOOTSTRAP_TOAST_DEFAULTS,
} from './constants.js'
import { bindEventMap, emitEngineEvent, describeToasterCount } from './helpers.js'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import {
	isBrowserElement,
	isBrowserTemplate,
	isRealmDocumentFragment,
	isRealmNode,
} from './validators.js'

/** Owns a bounded toast stack, shared timer holds, and persistent live channels. */
export class VeneerToaster implements VeneerToasterInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerToasterInterface>
	#toasts: ComponentContext<BootstrapToastInterface>
	#options: VeneerToasterOptions
	#limit: number
	#entries = new Map<HTMLElement, VeneerToasterEntry>()
	#seen = new WeakSet<HTMLElement>()
	#clones = new WeakSet<HTMLElement>()
	#hold: VeneerHoldInterface = new VeneerHold()
	#lifetime = new AbortController()
	#observer: MutationObserver | undefined
	#overlays: MutationObserver | undefined
	#output: HTMLOutputElement
	#alert: HTMLElement
	#announcements = new Map<HTMLElement, readonly string[]>()
	#speaking = new Map<HTMLElement, number>()
	#hover = false
	#focus = false
	#draining = false
	#unbind: (() => void) | undefined

	/** Mounts live channels and adopts direct toast children.
	 * @param element - Stack host carrying data-vn-toaster.
	 * @param context - Stack registry ownership.
	 * @param toasts - Toast registry ownership.
	 * @param options - Capacity, timing, wording, and hooks.
	 * @throws Thrown for invalid capacity or delay: VeneerError with code TOASTER_OPTIONS.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerToasterInterface>,
		toasts: ComponentContext<BootstrapToastInterface>,
		options: VeneerToasterOptions = {},
	) {
		const markup = Number(
			element.getAttribute(ATTRIBUTE_NAMES.veneer.toaster.limit) ?? VENEER_TOASTER_DEFAULTS.limit,
		)
		const resolved = Object.freeze({ ...VENEER_TOASTER_DEFAULTS, limit: markup, ...options })
		const limit = resolved.limit ?? markup
		if (
			!Number.isInteger(limit) ||
			limit < 1 ||
			(resolved.delay !== undefined && (!Number.isFinite(resolved.delay) || resolved.delay < 0))
		)
			throw new VeneerError(
				'TOASTER_OPTIONS',
				'Toast capacity must be positive and delay must be finite and nonnegative',
			)
		this.#element = element
		this.#context = context
		this.#toasts = toasts
		this.#options = resolved
		this.#limit = limit
		const document = element.ownerDocument
		const realm = document.defaultView ?? window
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
			this.#hold.attributes.acquire(element, ATTRIBUTE_NAMES.veneer.toaster.count)
			element.append(this.#output, this.#alert)
			const settings = { signal: this.#lifetime.signal }
			for (const name of ['mouseover', 'mouseout', 'focusin', 'focusout'])
				element.addEventListener(name, (event) => this.#interact(event), settings)
			element.addEventListener('shown.bs.toast', (event) => this.#shown(event), settings)
			element.addEventListener(
				'hidden.bs.toast',
				(event) => {
					if (isBrowserElement(event.target)) this.#release(event.target)
				},
				settings,
			)
			this.#focus = element.contains(document.activeElement)
			this.#hover = element.matches(':hover')
			this.#observer = new realm.MutationObserver((records) => {
				for (const record of records)
					for (const node of record.removedNodes)
						if (isBrowserElement(node) && !this.#entries.has(node)) this.#seen.delete(node)
				this.#reconcile()
			})
			this.#observer.observe(element, { childList: true })
			if (resolved.overlay ?? element.hasAttribute(ATTRIBUTE_NAMES.veneer.toaster.overlay)) {
				this.#overlays = new realm.MutationObserver(() => this.#refresh())
				this.#overlays.observe(document.documentElement, {
					attributes: true,
					attributeFilter: ['aria-modal'],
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

	/** Clones the authored template and queues its text without moving focus.
	 * @param input - Text, severity, silence, and an explicit automatic dismissal delay.
	 * @returns The clone, or undefined when destroyed or the template anatomy is invalid.
	 * @throws Thrown when a valid template receives a non-finite or negative delay: VeneerError with code TOASTER_OPTIONS.
	 */
	push(input: VeneerToasterInput): HTMLElement | undefined {
		if (this.destroyed) return undefined
		const template = this.#element.querySelector(
			`:scope > template[${ATTRIBUTE_NAMES.veneer.toaster.template}]`,
		)
		if (!isBrowserTemplate(template)) return undefined
		const fragment = template.content.cloneNode(true)
		if (!isRealmDocumentFragment(fragment) || fragment.childElementCount !== 1) return undefined
		const toast = fragment.firstElementChild
		if (
			!isBrowserElement(toast) ||
			!toast.matches('.toast') ||
			toast.matches('[aria-live], [role="status"], [role="alert"]') ||
			toast.querySelector('[aria-live], [role="status"], [role="alert"]')
		)
			return undefined
		const text = toast.querySelector(`[${ATTRIBUTE_NAMES.veneer.toaster.text}]`)
		if (!text) return undefined
		if (input.delay !== undefined && (!Number.isFinite(input.delay) || input.delay < 0))
			throw new VeneerError('TOASTER_OPTIONS', 'Toast delay must be finite and nonnegative')
		text.textContent = input.text
		toast.setAttribute(ATTRIBUTE_NAMES.veneer.toaster.severity, input.severity ?? 'status')
		toast.toggleAttribute(ATTRIBUTE_NAMES.veneer.toaster.silent, input.silent ?? false)
		if (input.delay !== undefined) {
			toast.setAttribute(ATTRIBUTE_NAMES.bootstrap.toast.delay, String(input.delay))
			toast.setAttribute(ATTRIBUTE_NAMES.bootstrap.toast.autohide, 'true')
		}
		this.#clones.add(toast)
		this.#element.append(toast)
		this.#reconcile()
		return toast
	}

	/** Releases timers, listeners, and controllers, retaining every authored node.
	 * @throws Rethrows the first cleanup error after all cleanup steps and the final registry release.
	 */
	destroy(): void {
		if (this.destroyed) return
		const results = [
			attempt(() => this.#lifetime.abort()),
			attempt(() => this.#observer?.disconnect()),
			attempt(() => this.#overlays?.disconnect()),
			...Array.from(this.#speaking.values(), (timer) => attempt(() => window.clearTimeout(timer))),
			attempt(() => this.#speaking.clear()),
			attempt(() => this.#announcements.clear()),
			...Array.from(this.#entries).flatMap(([node, entry]) => [
				attempt(() => window.clearTimeout(entry.timer)),
				attempt(() => entry.toast.destroy()),
				attempt(() => entry.hold.release()),
				attempt(() => {
					if (entry.cloned) node.remove()
				}),
			]),
			attempt(() => this.#entries.clear()),
			attempt(() => this.#output.remove()),
			attempt(() => this.#alert.remove()),
			attempt(() => this.#hold.release()),
			attempt(() => this.#unbind?.()),
			attempt(() => this.#context.release(this)),
		]
		const failure = results.find((result) => !result.success)
		if (failure?.success === false) throw failure.error
	}

	#reconcile(): void {
		if (this.destroyed) return
		for (const [node, entry] of this.#entries) {
			if (node.parentElement === this.#element) continue
			window.clearTimeout(entry.timer)
			entry.toast.destroy()
			entry.hold.release()
			this.#entries.delete(node)
			this.#seen.delete(node)
		}
		for (const node of Array.from(this.#element.children)) {
			if (!isBrowserElement(node) || !node.matches('.toast') || this.#seen.has(node)) continue
			this.#seen.add(node)
			if (
				node.matches('[aria-live], [role="status"], [role="alert"]') ||
				node.querySelector('[aria-live], [role="status"], [role="alert"]') ||
				this.#toasts.component(node)
			)
				continue
			const toast = new BootstrapToast(node, this.#toasts, { dismiss: { automatic: false } })
			const hold = new VeneerHold()
			for (const name of ['show', 'showing', 'hide', 'fade']) hold.classes.acquire(node, name)
			node.classList.remove('show', 'showing')
			const interactive = Array.from(
				node.querySelectorAll(
					'button, a[href], input, select, textarea, [contenteditable="true"], [tabindex]',
				),
			).some((control) => !control.matches(`[${ATTRIBUTE_NAMES.bootstrap.toast.dismiss}="toast"]`))
			const automatic = node.getAttribute(ATTRIBUTE_NAMES.bootstrap.toast.autohide)
			const delay = Number(
				node.getAttribute(ATTRIBUTE_NAMES.bootstrap.toast.delay) ??
					this.#options.delay ??
					BOOTSTRAP_TOAST_DEFAULTS.delay,
			)
			const persistent =
				automatic === 'false' ||
				(automatic !== 'true' &&
					(interactive || node.getAttribute(ATTRIBUTE_NAMES.veneer.toaster.severity) === 'alert'))
			this.#entries.set(node, {
				toast,
				hold,
				cloned: this.#clones.has(node),
				active: false,
				remaining: persistent || !Number.isFinite(delay) || delay < 0 ? undefined : delay,
				started: undefined,
				timer: undefined,
			})
		}
		this.#refresh()
	}

	#blocked(): boolean {
		return (
			this.#overlays !== undefined &&
			this.#element.ownerDocument.querySelector('[aria-modal="true"]') !== null
		)
	}

	#refresh(): void {
		if (this.destroyed || this.#draining) return
		this.#draining = true
		try {
			const blocked = this.#blocked()
			const active = Array.from(this.#entries.values()).filter((entry) => entry.active).length
			const admissions: VeneerToasterEntry[] = []
			for (const [node, entry] of this.#entries) {
				if (this.destroyed) return
				const count = admissions.reduce(
					(total, admission) => total + Number(admission.active),
					active,
				)
				if (entry.active || blocked || count >= this.#limit) continue
				const refused = emitEngineEvent(
					this.#element,
					VENEER_TOASTER_EVENTS.admit,
					{ toast: node },
					true,
				).defaultPrevented
				if (this.destroyed) return
				if (refused || node.parentElement !== this.#element) {
					this.#entries.delete(node)
					entry.toast.destroy()
					entry.hold.release()
					node.classList.remove('show', 'showing')
					if (entry.cloned) node.remove()
					continue
				}
				if (this.#blocked()) break
				this.#entries.set(node, { ...entry, active: true })
				entry.toast.show()
				if (this.destroyed) return
				if (!entry.toast.visible) {
					this.#entries.delete(node)
					entry.toast.destroy()
					entry.hold.release()
					node.classList.remove('show', 'showing')
					if (entry.cloned) node.remove()
					continue
				}
				admissions.push(Object.freeze({ ...entry, active: true }))
			}
			for (const [node, entry] of this.#entries) {
				if (this.#hover || this.#focus || blocked) {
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
					const timer = window.setTimeout(() => {
						const current = this.#entries.get(node)
						if (!current || this.destroyed) return
						this.#entries.set(node, {
							...current,
							timer: undefined,
							started: undefined,
							remaining: undefined,
						})
						current.toast.hide()
					}, entry.remaining)
					this.#entries.set(node, { ...entry, started: performance.now(), timer })
				}
			}
			const count = Array.from(this.#entries.values()).filter((entry) => !entry.active).length
			const value = String(count)
			if (this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.toaster.count) !== value)
				this.#element.setAttribute(ATTRIBUTE_NAMES.veneer.toaster.count, value)
			const more = this.#element.querySelector(`[${ATTRIBUTE_NAMES.veneer.toaster.more}]`)
			const sentence = (this.#options.describe ?? describeToasterCount)(count)
			if (more && more.textContent !== sentence) more.textContent = sentence
		} finally {
			this.#draining = false
		}
	}

	#shown(event: Event): void {
		const node = event.target
		if (!isBrowserElement(node) || !this.#entries.get(node)?.active) return
		if (!node.hasAttribute(ATTRIBUTE_NAMES.veneer.toaster.silent)) {
			const region =
				node.getAttribute(ATTRIBUTE_NAMES.veneer.toaster.severity) === 'alert'
					? this.#alert
					: this.#output
			const message = (node.querySelector('.toast-body') ?? node).textContent?.trim() ?? ''
			this.#announcements.set(region, [...(this.#announcements.get(region) ?? []), message])
			if (!this.#speaking.has(region)) this.#speak(region)
		}
		this.#refresh()
	}

	#speak(region: HTMLElement): void {
		const [message, ...remaining] = this.#announcements.get(region) ?? []
		if (message === undefined || this.destroyed) return
		this.#announcements.set(region, remaining)
		region.textContent = ''
		this.#speaking.set(
			region,
			window.setTimeout(() => {
				if (this.destroyed) return
				region.textContent = message
				this.#speaking.delete(region)
				if ((this.#announcements.get(region)?.length ?? 0) > 0)
					this.#speaking.set(
						region,
						window.setTimeout(() => {
							this.#speaking.delete(region)
							this.#speak(region)
						}, 100),
					)
			}, 0),
		)
	}

	#release(node: HTMLElement): void {
		const entry = this.#entries.get(node)
		if (!entry) return
		this.#entries.delete(node)
		window.clearTimeout(entry.timer)
		entry.toast.destroy()
		entry.hold.release()
		node.classList.remove('show', 'showing')
		if (entry.cloned) node.remove()
		emitEngineEvent(this.#element, VENEER_TOASTER_EVENTS.release, { toast: node }, false)
		this.#refresh()
	}

	#interact(event: Event): void {
		const entering = event.type === 'mouseover' || event.type === 'focusin'
		const related = 'relatedTarget' in event ? event.relatedTarget : undefined
		if (!entering && isRealmNode(related) && this.#element.contains(related)) return
		if (event.type === 'mouseover' || event.type === 'mouseout') this.#hover = entering
		else this.#focus = entering
		this.#refresh()
	}
}
