import type {
	BootstrapBackdropInterface,
	BootstrapCloserInterface,
	BootstrapTrapInterface,
	BootstrapLockInterface,
	ComponentContext,
	BootstrapModalInterface,
	BootstrapModalOptions,
	VisibilityPhase,
} from '../types.js'
import { parseInput } from '../parsers.js'
import {
	resolveModalOptions,
	awaitTransition,
	bindEventMap,
	emitEvent,
	readScrollbar,
	reflow,
	findOpener,
	returnFocus,
} from '../helpers.js'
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
	#element: HTMLElement
	#dialog: HTMLElement
	#context: ComponentContext<BootstrapModalInterface>
	#options: BootstrapModalOptions
	#lifetime = new AbortController()
	readonly #pending = new Map<AbortController, 'showing' | 'hiding'>()
	readonly #bounces = new Map<AbortController, string>()
	#backdrop: BootstrapBackdropInterface
	#trap: BootstrapTrapInterface
	#lock: BootstrapLockInterface
	#closer: BootstrapCloserInterface
	#unbind: () => void
	#press: AbortController | undefined
	#role: string | undefined
	#opener: HTMLElement | undefined

	/**
	 * Binds a modal to its owning scope without showing it.
	 * @param element - Bootstrap modal host containing a dialog.
	 * @param context - Registry scope owning this lifetime.
	 * @param options - Typed dismissal, focus, and hook leaves overriding markup.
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
		const resolved = resolveModalOptions(parseInput(element), options, element.ownerDocument)
		this.#options = resolved
		this.#backdrop = new BootstrapBackdrop({
			root: element.ownerDocument.body,
			animation: element.classList.contains(CLASS_NAMES.bootstrap.composables.fade),
			enabled: resolved.dismiss?.backdrop !== false,
		})
		this.#trap = new BootstrapTrap(element)
		this.#lock = new BootstrapLock(element.ownerDocument)
		this.#closer = new BootstrapCloser(element, {
			request: () => {
				if (resolved.dismiss?.escape === false || resolved.dismiss?.backdrop === 'static')
					void this.#prevent()
				else this.hide()
			},
		})
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_MODAL_EVENTS, resolved.on)
		element.addEventListener(
			'keydown',
			(event) => {
				if (event.key !== 'Escape') return
				const refused = this.#options.dismiss?.escape === false
				// A modal that already closes leaves the key to the layer under it.
				if (!refused && !this.visible) return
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
						if (this.#options.dismiss?.backdrop === 'static') void this.#prevent()
						else if (this.#options.dismiss?.backdrop !== false) this.hide()
					},
					{ once: true, signal: this.#press.signal },
				)
			},
			{ signal: this.#lifetime.signal },
		)
		element.ownerDocument.defaultView?.addEventListener(
			'resize',
			() => {
				if (this.phase === 'shown') this.update()
			},
			{ signal: this.#lifetime.signal },
		)
	}

	/** Returns the composed backdrop, present from construction even when disabled. Its element can be absent; the parent owns its lifetime and retains the destroyed controller after teardown. */
	get backdrop(): BootstrapBackdropInterface {
		return this.#backdrop
	}

	/** Returns the focus trap, present from construction. The parent owns its lifetime and retains the destroyed controller after teardown. */
	get trap(): BootstrapTrapInterface {
		return this.#trap
	}

	/** Returns the scroll lock, present from construction before acquisition. The parent owns its lifetime and retains the destroyed controller after teardown. */
	get lock(): BootstrapLockInterface {
		return this.#lock
	}

	/** Returns the watch on the platform's close requests, present from construction and active while the modal is visible. The parent owns its lifetime and retains the destroyed controller after teardown. */
	get closer(): BootstrapCloserInterface {
		return this.#closer
	}

	/** Returns the modal host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether this overlay owns conditional focus return. */
	get returning(): boolean {
		return Boolean(this.#options.returnFocus)
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports the accepted open state from the host and pending show. */
	get visible(): boolean {
		return (
			!this.destroyed &&
			(this.#transits('showing') ||
				this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
		)
	}
	/** Reports the host's transition phase. */
	get phase(): VisibilityPhase {
		if (this.destroyed) return 'hidden'
		if (this.#transits('showing')) return 'showing'
		if (this.#transits('hiding')) return 'hiding'
		return this.visible ? 'shown' : 'hidden'
	}

	/**
	 * Opens a hidden modal unless its show event is prevented.
	 * @param related - Opener carried by the show and shown events.
	 */
	show(related?: Element): void {
		if (this.destroyed || this.visible || this.#pending.size > 0) return
		if (
			emitEvent(this.#element, BOOTSTRAP_MODAL_EVENTS.show, { related }).defaultPrevented ||
			this.destroyed
		)
			return
		const transition = new AbortController()
		this.#pending.set(transition, 'showing')
		this.#opener = findOpener(this.#element, related)
		this.#lock.acquire()
		this.#closer.acquire()
		this.#element.ownerDocument.body.classList.add(UNDECLARED_CLASS_NAMES.modal.open)
		this.update()
		void this.#open(related, transition)
	}

	/** Closes a shown modal unless its hide event is prevented. */
	hide(): void {
		if (this.destroyed || !this.visible || this.#pending.size > 0) return
		if (emitEvent(this.#element, BOOTSTRAP_MODAL_EVENTS.hide).defaultPrevented || this.destroyed)
			return
		const transition = new AbortController()
		this.#pending.set(transition, 'hiding')
		this.#closer.release()
		this.#trap.deactivate()
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		void this.#close(transition)
	}

	/**
	 * Switches the accepted open state.
	 * @param related - Opener carried when opening.
	 */
	toggle(related?: Element): void {
		if (this.visible) this.hide()
		else this.show(related)
	}

	/** Recomputes the modal's overflow compensation using its document width. */
	update(): void {
		if (this.destroyed) return
		const root = this.#element.ownerDocument
		const overflowing = this.#element.scrollHeight > root.documentElement.clientHeight
		const width = readScrollbar(root)
		const rtl = root.documentElement.dir === 'rtl'
		if (width > 0 && !overflowing)
			this.#element.style[rtl ? 'paddingLeft' : 'paddingRight'] = `${width}px`
		if (width === 0 && overflowing)
			this.#element.style[rtl ? 'paddingRight' : 'paddingLeft'] = `${width}px`
	}

	/** Aborts completion work and releases the backdrop, focus, lock, hooks, and registry. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#press?.abort()
		for (const transition of this.#pending.keys()) transition.abort()
		this.#pending.clear()
		for (const transition of this.#bounces.keys()) transition.abort()
		this.#closer.destroy()
		this.#trap.destroy()
		this.#backdrop.destroy()
		this.#lock.destroy()
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.show,
			CLASS_NAMES.bootstrap.components.modal.static,
		)
		this.#element.style.display = 'none'
		this.#element.setAttribute('aria-hidden', 'true')
		this.#element.removeAttribute('aria-modal')
		if (this.#role === undefined) this.#element.removeAttribute('role')
		else this.#element.setAttribute('role', this.#role)
		this.#element.style.paddingLeft = ''
		this.#element.style.paddingRight = ''
		for (const overflow of this.#bounces.values()) this.#element.style.overflowY = overflow
		this.#bounces.clear()
		// The body keeps modal-open only while another engine-owned modal is visible: a frozen
		// `.modal.show` drawn in flow, such as a reference specimen, holds no lock on the body.
		const shown = Array.from(
			this.#element.ownerDocument.querySelectorAll<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.components.modal.base}`,
			),
		).some((element) => {
			const other = this.#context.component(element)
			return other !== undefined && other !== this && !other.destroyed && other.visible
		})
		if (!shown) this.#element.ownerDocument.body.classList.remove(UNDECLARED_CLASS_NAMES.modal.open)
		this.#unbind()
		this.#context.release(this)
	}

	#transits(phase: 'showing' | 'hiding'): boolean {
		return new Set(this.#pending.values()).has(phase)
	}

	async #open(related: Element | undefined, transition: AbortController): Promise<void> {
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
		this.#pending.delete(transition)
		emitEvent(element, BOOTSTRAP_MODAL_EVENTS.open, { related })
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
		this.#pending.delete(transition)
		emitEvent(this.#element, BOOTSTRAP_MODAL_EVENTS.close)
		if (!this.destroyed && !this.visible && this.returning) {
			const options = this.#options.returnFocus
			returnFocus(this.#element, this.#opener, typeof options === 'object' ? options : {})
		}
	}

	async #prevent(): Promise<void> {
		if (this.destroyed || emitEvent(this.#element, BOOTSTRAP_MODAL_EVENTS.prevent).defaultPrevented)
			return
		if (this.destroyed) return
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
