import type {
	BootstrapBackdropInterface,
	BootstrapCloserInterface,
	BootstrapTrapInterface,
	BootstrapLockInterface,
	ComponentContext,
	BootstrapOffcanvasInterface,
	BootstrapOffcanvasOptions,
	VisibilityPhase,
} from '../types.js'
import { parseInput } from '../parsers.js'
import {
	resolveOffcanvasOptions,
	awaitTransition,
	bindEventMap,
	emitEvent,
	findOpener,
	returnFocus,
} from '../helpers.js'
import { CLASS_NAMES } from '@src/core'
import { BootstrapBackdrop } from './BootstrapBackdrop.js'
import { BOOTSTRAP_OFFCANVAS_EVENTS } from '../constants.js'
import { BootstrapCloser } from './BootstrapCloser.js'
import { BootstrapLock } from './BootstrapLock.js'
import { BootstrapTrap } from './BootstrapTrap.js'

/**
 * Composes panel dismissal, responsive hiding, focus, and document compensation.
 * @example
 * const panel = createBootstrapOffcanvas(element)
 * panel.show()
 */
export class BootstrapOffcanvas implements BootstrapOffcanvasInterface {
	#element: HTMLElement
	#context: ComponentContext<BootstrapOffcanvasInterface>
	#options: BootstrapOffcanvasOptions
	#lifetime = new AbortController()
	#visible = false
	#epoch = 0
	#settled = 0
	#backdrop: BootstrapBackdropInterface
	#trap: BootstrapTrapInterface
	#lock: BootstrapLockInterface
	#closer: BootstrapCloserInterface
	#unbind: () => void
	#role: string | undefined
	#opener: HTMLElement | undefined

	/**
	 * Binds a panel to its scope without opening it.
	 * @param element - Bootstrap offcanvas host with its append parent.
	 * @param context - Registry scope owning this lifetime.
	 * @param options - Typed dismissal, scrolling, and hook leaves overriding markup.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapOffcanvasInterface>,
		options: BootstrapOffcanvasOptions = {},
	) {
		this.#element = element
		this.#role = element.getAttribute('role') ?? undefined
		this.#context = context
		const resolved = resolveOffcanvasOptions(parseInput(element), options, element.ownerDocument)
		this.#options = resolved
		this.#backdrop = new BootstrapBackdrop({
			root: element.parentElement ?? element.ownerDocument.body,
			class: CLASS_NAMES.bootstrap.components.offcanvas.backdrop,
			animation: true,
			enabled: resolved.dismiss?.backdrop !== false,
			click: () => {
				if (this.#options.dismiss?.backdrop === 'static')
					emitEvent(element, BOOTSTRAP_OFFCANVAS_EVENTS.prevent)
				else this.hide()
			},
		})
		this.#trap = new BootstrapTrap(element)
		this.#lock = new BootstrapLock(element.ownerDocument)
		this.#closer = new BootstrapCloser(element, {
			request: () => {
				if (resolved.dismiss?.escape === false || resolved.dismiss?.backdrop === 'static')
					emitEvent(element, BOOTSTRAP_OFFCANVAS_EVENTS.prevent)
				else this.hide()
			},
		})
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_OFFCANVAS_EVENTS, resolved.on)
		element.addEventListener(
			'keydown',
			(event) => {
				if (event.key !== 'Escape') return
				const refused = this.#options.dismiss?.escape === false
				// A panel that already closes leaves the key to the layer under it.
				if (!refused && !this.visible) return
				this.#closer.claim(event, () => {
					if (refused) emitEvent(element, BOOTSTRAP_OFFCANVAS_EVENTS.prevent)
					else this.hide()
				})
			},
			{ signal: this.#lifetime.signal },
		)
		element.ownerDocument.defaultView?.addEventListener(
			'resize',
			() => {
				if (element.matches('[aria-modal][class*=show][class*=offcanvas-]') && !this.modal)
					this.hide()
			},
			{ signal: this.#lifetime.signal },
		)
	}

	/** Returns the composed backdrop, present from construction even when disabled. Its element can be absent; the parent owns its lifetime and retains the destroyed controller after teardown. */
	get backdrop(): BootstrapBackdropInterface {
		return this.#backdrop
	}

	/** Returns the focus trap, present from construction even when trapping is skipped. The parent owns its lifetime and retains the destroyed controller after teardown. */
	get trap(): BootstrapTrapInterface {
		return this.#trap
	}

	/** Returns the scroll lock, present from construction even when scrolling is permitted. The parent owns its lifetime and retains the destroyed controller after teardown. */
	get lock(): BootstrapLockInterface {
		return this.#lock
	}

	/** Returns the watch on the platform's close requests, present from construction and active while the panel is visible. The parent owns its lifetime and retains the destroyed controller after teardown. */
	get closer(): BootstrapCloserInterface {
		return this.#closer
	}

	/** Returns the panel host. */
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
	/** Reports whether the instance accepted a show without a later hide. */
	get visible(): boolean {
		return !this.destroyed && this.#visible
	}
	/** Reports the pending transition or settled visibility. */
	get phase(): VisibilityPhase {
		if (this.destroyed) return 'hidden'
		if (this.#settled !== this.#epoch) return this.visible ? 'showing' : 'hiding'
		return this.visible ? 'shown' : 'hidden'
	}
	/** Reports whether the panel presents as a drawer: its computed `position`, read from the owning window on each read, is `fixed`. */
	get modal(): boolean {
		return (
			this.#element.ownerDocument.defaultView?.getComputedStyle(this.#element).position === 'fixed'
		)
	}

	/**
	 * Opens a panel unless its show event is prevented.
	 * @param related - Opener carried by the show and shown events.
	 */
	show(related?: Element): void {
		if (this.destroyed || this.visible) return
		if (
			emitEvent(this.#element, BOOTSTRAP_OFFCANVAS_EVENTS.show, { related }).defaultPrevented ||
			this.destroyed
		)
			return
		const hiding = this.phase === 'hiding'
		this.#visible = true
		this.#epoch += 1
		this.#opener = findOpener(this.#element, related)
		// Bootstrap's pending backdrop removal survives a superseding show.
		if (hiding && this.#backdrop.element?.isConnected)
			this.#backdrop.element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		else void this.#backdrop.show()
		if (!this.#options.scroll) this.#lock.acquire()
		this.#closer.acquire()
		this.#element.setAttribute('aria-modal', 'true')
		this.#element.setAttribute('role', this.#role ?? 'dialog')
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.showing)
		void this.#open(related, this.#epoch)
	}

	/** Closes a shown or showing panel unless its hide event is prevented. */
	hide(): void {
		if (this.destroyed || !this.visible) return
		if (
			emitEvent(this.#element, BOOTSTRAP_OFFCANVAS_EVENTS.hide).defaultPrevented ||
			this.destroyed
		)
			return
		this.#trap.deactivate()
		this.#element.blur()
		// A focus listener can destroy the panel.
		if (this.destroyed) return
		this.#visible = false
		this.#closer.release()
		this.#epoch += 1
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.hiding)
		void this.#backdrop.hide()
		void this.#close(this.#epoch)
	}

	/**
	 * Switches the accepted open state.
	 * @param related - Opener carried when opening.
	 */
	toggle(related?: Element): void {
		if (this.visible) this.hide()
		else this.show(related)
	}

	/** Aborts completions and releases the backdrop, focus, lock, hooks, and registry. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#closer.destroy()
		this.#trap.destroy()
		this.#backdrop.destroy()
		this.#lock.destroy()
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.show,
			CLASS_NAMES.bootstrap.composables.showing,
			CLASS_NAMES.bootstrap.composables.hiding,
		)
		this.#element.removeAttribute('aria-modal')
		if (this.#role === undefined) this.#element.removeAttribute('role')
		else this.#element.setAttribute('role', this.#role)
		this.#unbind()
		this.#context.release(this)
	}

	async #open(related: Element | undefined, epoch: number): Promise<void> {
		await awaitTransition(this.#element, true, this.#lifetime.signal)
		if (this.destroyed || epoch < this.#settled) return
		if (!this.#options.scroll || this.#options.dismiss?.backdrop !== false) {
			if (this.visible) this.#trap.activate()
			else this.#element.focus()
			// A focus listener can destroy the panel.
			if (this.destroyed) return
		}
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.showing,
			...(epoch === this.#epoch ? [CLASS_NAMES.bootstrap.composables.hiding] : []),
		)
		this.#settled = epoch
		emitEvent(this.#element, BOOTSTRAP_OFFCANVAS_EVENTS.open, { related })
	}
	async #close(epoch: number): Promise<void> {
		await awaitTransition(this.#element, true, this.#lifetime.signal)
		if (this.destroyed || epoch < this.#settled) return
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.show,
			CLASS_NAMES.bootstrap.composables.hiding,
			...(epoch === this.#epoch ? [CLASS_NAMES.bootstrap.composables.showing] : []),
		)
		// A later show opened the panel again, so it stays a dialog and keeps its lock.
		if (!this.visible) {
			this.#element.removeAttribute('aria-modal')
			if (this.#role === undefined) this.#element.removeAttribute('role')
			else this.#element.setAttribute('role', this.#role)
			if (!this.#options.scroll) this.#lock.release()
		}
		this.#settled = epoch
		emitEvent(this.#element, BOOTSTRAP_OFFCANVAS_EVENTS.close)
		if (!this.destroyed && !this.visible && this.returning) {
			const options = this.#options.returnFocus
			returnFocus(this.#element, this.#opener, typeof options === 'object' ? options : {})
		}
	}
}
