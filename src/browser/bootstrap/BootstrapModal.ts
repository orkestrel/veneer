import type {
	BootstrapBackdropInterface,
	BootstrapCloserInterface,
	BootstrapTrapInterface,
	BootstrapLockInterface,
	ComponentContext,
	ComponentKey,
	BootstrapModalInterface,
	BootstrapModalOptions,
	VisibilityPhase,
} from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { parseBootstrapInput } from '../parsers.js'
import {
	resolveModalOptions,
	awaitTransition,
	bindEventMap,
	emitBootstrapEvent,
	readScrollbar,
	reflow,
	findOpener,
	returnFocus,
} from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'
import { CLASS_NAMES } from '@src/core'
import { BootstrapBackdrop } from './BootstrapBackdrop.js'
import { UNDECLARED_CLASS_NAMES, BOOTSTRAP_MODAL_EVENTS } from '../constants.js'
import { BootstrapCloser } from './BootstrapCloser.js'
import { BootstrapLock } from './BootstrapLock.js'
import { BootstrapTrap } from './BootstrapTrap.js'

/**
 * Composes modal dismissal, transitions, focus, and document compensation.
 * @example
 * const modal = createBootstrapModal(element)
 * modal.show()
 */
export class BootstrapModal implements BootstrapModalInterface {
	static #key: ComponentKey<BootstrapModalInterface> = Object.freeze({
		name: 'modal',
		is: (value: unknown): value is BootstrapModal => isInstance(value, BootstrapModal),
	})
	#element: HTMLElement
	#dialog: HTMLElement
	#context: ComponentContext<BootstrapModalInterface>
	#options: BootstrapModalOptions
	#lifetime = new AbortController()
	readonly #waits = new Map<AbortController, 'showing' | 'hiding'>()
	readonly #bounces = new Map<AbortController, string>()
	#backdrop: BootstrapBackdropInterface
	#trap: BootstrapTrapInterface
	#lock: BootstrapLockInterface
	#closer: BootstrapCloserInterface
	#unbind: (() => void) | undefined
	#press: AbortController | undefined
	#role: string | undefined
	#opener: HTMLElement | undefined

	/**
	 * Binds a modal to its owning scope without showing it.
	 * @param element - Bootstrap modal host containing a dialog.
	 * @param context - Registry scope owning this lifetime.
	 * @param options - Typed backdrop, keyboard, focus, and hook leaves overriding markup.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapModalInterface>,
		options: BootstrapModalOptions = {},
	) {
		this.#element = element
		this.#role = element.getAttribute('role') ?? undefined
		this.#dialog =
			element.querySelector<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.components.modal.dialog.base}`,
			) ?? element
		this.#context = context
		const resolved = resolveModalOptions(
			parseBootstrapInput(element),
			options,
			element.ownerDocument,
		)
		this.#options = resolved
		this.#backdrop = new BootstrapBackdrop({
			root: element.ownerDocument.body,
			animation: element.classList.contains(CLASS_NAMES.bootstrap.composables.fade),
			enabled: resolved.backdrop !== false,
		})
		this.#trap = new BootstrapTrap(element)
		this.#lock = new BootstrapLock(element.ownerDocument)
		this.#closer = new BootstrapCloser(element, {
			request: () => {
				if (resolved.keyboard === false || resolved.backdrop === 'static') void this.#prevent()
				else this.hide()
			},
		})
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_MODAL_EVENTS, resolved.on)
		element.addEventListener(
			'keydown',
			(event) => {
				if (event.key !== 'Escape') return
				const refused = this.#options.keyboard === false
				// A modal that already closes leaves the key to the layer under it.
				if (!refused && !this.isShown()) return
				this.#closer.claim(event, () => {
					if (refused) void this.#prevent()
					else this.hide()
				})
			},
			{ signal: this.#lifetime.signal },
		)
		element.addEventListener(
			'mousedown',
			(down) => {
				// A press that sends no click, such as one of the right button, leaves its listener bound.
				this.#press?.abort()
				this.#press = new AbortController()
				element.addEventListener(
					'click',
					(click) => {
						if (down.target !== element || click.target !== element) return
						if (this.#options.backdrop === 'static') void this.#prevent()
						else if (this.#options.backdrop !== false) this.hide()
					},
					{ once: true, signal: this.#press.signal },
				)
			},
			{ signal: this.#lifetime.signal },
		)
		element.ownerDocument.defaultView?.addEventListener(
			'resize',
			() => {
				if (this.phase === 'shown') this.handleUpdate()
			},
			{ signal: this.#lifetime.signal },
		)
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapModalInterface | null {
		return VeneerRegistry.find(BootstrapModal.#key, element) ?? null
	}

	/**
	 * Returns the live component of a host, and creates it when the host has none.
	 * @param element - Host, or a selector of the global document.
	 * @param config - Options of a created component; a live component keeps its own.
	 * @returns The live component.
	 * @throws Thrown when no HTML element matches: VeneerError with code COMPONENT_ELEMENT.
	 */
	static getOrCreateInstance(
		element: string | Element,
		config: BootstrapModalOptions = {},
	): BootstrapModalInterface {
		return VeneerRegistry.resolve(
			BootstrapModal.#key,
			element,
			config,
			(host, context) => new BootstrapModal(host, context, config),
		)
	}

	/** Returns the composed backdrop, present from construction even when disabled. Its element can be absent; the parent owns its lifetime and retains the disposed controller after teardown. */
	get backdrop(): BootstrapBackdropInterface {
		return this.#backdrop
	}

	/** Returns the focus trap, present from construction. The parent owns its lifetime and retains the disposed controller after teardown. */
	get trap(): BootstrapTrapInterface {
		return this.#trap
	}

	/** Returns the scroll lock, present from construction before acquisition. The parent owns its lifetime and retains the disposed controller after teardown. */
	get lock(): BootstrapLockInterface {
		return this.#lock
	}

	/** Returns the watch on the platform's close requests, present from construction and active while the modal is shown. The parent owns its lifetime and retains the disposed controller after teardown. */
	get closer(): BootstrapCloserInterface {
		return this.#closer
	}

	/** Returns the signal that `dispose` aborts. */
	get signal(): AbortSignal {
		return this.#lifetime.signal
	}

	/** Returns the modal host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether this overlay owns conditional focus return. */
	returnsFocus(): boolean {
		return Boolean(this.#options.returnFocus)
	}
	/** Reports whether teardown ran. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports the accepted open state from the host and pending show. */
	isShown(): boolean {
		return (
			!this.isDisposed() &&
			(this.#transits('showing') ||
				this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
		)
	}
	/** Reports the host's transition phase. */
	get phase(): VisibilityPhase {
		if (this.isDisposed()) return 'hidden'
		if (this.#transits('showing')) return 'showing'
		if (this.#transits('hiding')) return 'hiding'
		return this.isShown() ? 'shown' : 'hidden'
	}

	/**
	 * Opens a hidden modal unless its show event is prevented.
	 * @param relatedTarget - Opener carried by the show and shown events.
	 */
	show(relatedTarget?: Element): void {
		if (this.isDisposed() || this.isShown() || this.#waits.size > 0) return
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_MODAL_EVENTS.show, { relatedTarget })
				.defaultPrevented ||
			this.isDisposed()
		)
			return
		const transition = new AbortController()
		this.#waits.set(transition, 'showing')
		this.#opener = findOpener(this.#element, relatedTarget)
		this.#lock.acquire()
		this.#closer.acquire()
		this.#element.ownerDocument.body.classList.add(UNDECLARED_CLASS_NAMES.modal.open)
		this.handleUpdate()
		void this.#open(relatedTarget, transition)
	}

	/** Closes a shown modal unless its hide event is prevented. */
	hide(): void {
		if (this.isDisposed() || !this.isShown() || this.#waits.size > 0) return
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_MODAL_EVENTS.hide).defaultPrevented ||
			this.isDisposed()
		)
			return
		const transition = new AbortController()
		this.#waits.set(transition, 'hiding')
		this.#closer.release()
		this.#trap.deactivate()
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		void this.#close(transition)
	}

	/**
	 * Switches the accepted open state.
	 * @param relatedTarget - Opener carried when opening.
	 */
	toggle(relatedTarget?: Element): void {
		if (this.isShown()) this.hide()
		else this.show(relatedTarget)
	}

	/** Recomputes the modal's overflow compensation using its document width. */
	handleUpdate(): void {
		if (this.isDisposed()) return
		const root = this.#element.ownerDocument
		const overflows = this.#element.scrollHeight > root.documentElement.clientHeight
		const width = readScrollbar(root)
		const rtl = root.documentElement.dir === 'rtl'
		if (width > 0 && !overflows)
			this.#element.style[rtl ? 'paddingLeft' : 'paddingRight'] = `${width}px`
		if (width === 0 && overflows)
			this.#element.style[rtl ? 'paddingRight' : 'paddingLeft'] = `${width}px`
	}

	/** Aborts completion work and releases the backdrop, focus, lock, hooks, and registry. */
	dispose(): void {
		if (this.isDisposed()) return
		// A modal at rest holds none of the writes of an opening, so its markup and the body stay as the page wrote them.
		// The lock tells an open modal whose class another writer replaced.
		const idle =
			!this.isShown() &&
			!this.#lock.isActive() &&
			this.#waits.size === 0 &&
			this.#bounces.size === 0
		this.#lifetime.abort()
		this.#press?.abort()
		for (const transition of this.#waits.keys()) transition.abort()
		this.#waits.clear()
		for (const transition of this.#bounces.keys()) transition.abort()
		this.#closer.dispose()
		this.#trap.dispose()
		this.#backdrop.dispose()
		this.#lock.dispose()
		if (!idle) this.#clear()
		this.#unbind?.()
		this.#context.release(this)
	}

	#clear(): void {
		const element = this.#element
		element.classList.remove(
			CLASS_NAMES.bootstrap.composables.show,
			CLASS_NAMES.bootstrap.components.modal.static,
		)
		element.style.display = 'none'
		element.setAttribute('aria-hidden', 'true')
		element.removeAttribute('aria-modal')
		if (this.#role === undefined) element.removeAttribute('role')
		else element.setAttribute('role', this.#role)
		element.style.paddingLeft = ''
		element.style.paddingRight = ''
		for (const overflow of this.#bounces.values()) element.style.overflowY = overflow
		this.#bounces.clear()
		// The body keeps modal-open only while another engine-owned modal is visible: a frozen
		// `.modal.show` drawn in flow, such as a reference specimen, holds no lock on the body.
		const shown = Array.from(
			element.ownerDocument.querySelectorAll<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.components.modal.base}`,
			),
		).some((host) => {
			const other = this.#context.component(host)
			return other !== undefined && other !== this && !other.isDisposed() && other.isShown()
		})
		if (!shown) element.ownerDocument.body.classList.remove(UNDECLARED_CLASS_NAMES.modal.open)
	}

	#transits(phase: 'showing' | 'hiding'): boolean {
		return new Set(this.#waits.values()).has(phase)
	}

	async #open(relatedTarget: Element | undefined, transition: AbortController): Promise<void> {
		const animated = this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.fade)
		const backdrop = this.#backdrop.show()
		if (animated) await backdrop
		if (transition.signal.aborted) return
		const element = this.#element
		if (!element.ownerDocument.body.contains(element)) element.ownerDocument.body.append(element)
		element.style.display = 'block'
		element.removeAttribute('aria-hidden')
		element.setAttribute('aria-modal', 'true')
		element.setAttribute('role', this.#role ?? 'dialog')
		element.scrollTop = 0
		const body = this.#dialog.querySelector(`.${CLASS_NAMES.bootstrap.components.modal.body}`)
		if (body) body.scrollTop = 0
		reflow(element)
		element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		if (animated) await awaitTransition(this.#dialog, true, transition.signal)
		if (transition.signal.aborted) return
		if (this.#options.focus !== false) this.#trap.activate()
		// A focus listener can destroy the modal.
		if (transition.signal.aborted) return
		this.#waits.delete(transition)
		emitBootstrapEvent(element, BOOTSTRAP_MODAL_EVENTS.shown, { relatedTarget })
	}

	async #close(transition: AbortController): Promise<void> {
		const animated = this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.fade)
		if (animated) await awaitTransition(this.#element, true, transition.signal)
		if (transition.signal.aborted) return
		this.#element.style.display = 'none'
		this.#element.setAttribute('aria-hidden', 'true')
		this.#element.removeAttribute('aria-modal')
		if (this.#role === undefined) this.#element.removeAttribute('role')
		else this.#element.setAttribute('role', this.#role)
		const backdrop = this.#backdrop.hide()
		if (animated) await backdrop
		if (transition.signal.aborted) return
		this.#element.ownerDocument.body.classList.remove(UNDECLARED_CLASS_NAMES.modal.open)
		this.#element.style.paddingLeft = ''
		this.#element.style.paddingRight = ''
		this.#lock.release()
		this.#waits.delete(transition)
		emitBootstrapEvent(this.#element, BOOTSTRAP_MODAL_EVENTS.hidden)
		if (!this.isDisposed() && !this.isShown() && this.returnsFocus()) {
			const options = this.#options.returnFocus
			returnFocus(this.#element, this.#opener, typeof options === 'object' ? options : {})
		}
	}

	async #prevent(): Promise<void> {
		if (
			this.isDisposed() ||
			emitBootstrapEvent(this.#element, BOOTSTRAP_MODAL_EVENTS.hidePrevented).defaultPrevented
		)
			return
		if (this.isDisposed()) return
		const element = this.#element
		if (
			element.style.overflowY === 'hidden' ||
			element.classList.contains(CLASS_NAMES.bootstrap.components.modal.static)
		)
			return
		const overflow = element.style.overflowY
		if (element.scrollHeight <= element.ownerDocument.documentElement.clientHeight)
			element.style.overflowY = 'hidden'
		element.classList.add(CLASS_NAMES.bootstrap.components.modal.static)
		const transition = new AbortController()
		this.#bounces.set(transition, overflow)
		const wait = awaitTransition(this.#dialog, true, transition.signal)
		element.focus()
		await wait
		if (transition.signal.aborted) return
		element.classList.remove(CLASS_NAMES.bootstrap.components.modal.static)
		await awaitTransition(this.#dialog, true, transition.signal)
		if (transition.signal.aborted) return
		element.style.overflowY = overflow
		this.#bounces.delete(transition)
	}
}
