import type {
	EngineRegistryInterface,
	OffcanvasInterface,
	OffcanvasOptions,
	VisibilityPhase,
} from './types.js'
import { activateOverlay, readInput, resolveOffcanvasOptions } from './helpers.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { Backdrop } from './Backdrop.js'
import { WIRE_EVENTS } from './constants.js'
import { awaitTransition, bindEventMap, emitEvent } from './helpers.js'
import { Lock } from './Lock.js'
import { Trap } from './Trap.js'

/**
 * Composes panel dismissal, responsive hiding, focus, and document compensation.
 * @example
 * const panel = createOffcanvas(element)
 * panel.show()
 */
export class Offcanvas implements OffcanvasInterface {
	#element: HTMLElement
	#owner: EngineRegistryInterface
	#options: OffcanvasOptions
	#lifetime = new AbortController()
	#showing: Promise<void> | undefined
	#hiding: Promise<void> | undefined
	#backdrop: Backdrop
	#trap: Trap
	#lock: Lock
	#unbind: () => void

	/**
	 * Binds a panel to its scope without opening it.
	 * @param element - Bootstrap offcanvas host with its append parent.
	 * @param owner - Registry scope owning this lifetime.
	 * @param options - Resolved dismissal, scrolling, and hook options.
	 */
	constructor(
		element: HTMLElement,
		owner: EngineRegistryInterface,
		options: OffcanvasOptions = {},
	) {
		this.#element = element
		this.#owner = owner
		this.#options = options
		this.#backdrop = new Backdrop({
			root: element.parentElement ?? element.ownerDocument.body,
			class: CLASS_NAMES.bootstrap.components.offcanvas.backdrop,
			animation: true,
			visible: options.dismiss?.backdrop !== false,
			click: () => {
				if (this.#options.dismiss?.backdrop === 'static')
					emitEvent(element, WIRE_EVENTS.offcanvas.prevent)
				else this.hide()
			},
		})
		this.#trap = new Trap(element)
		this.#lock = new Lock(element.ownerDocument)
		this.#unbind = bindEventMap(element, WIRE_EVENTS.offcanvas, options.on)
		element.addEventListener(
			'keydown',
			(event) => {
				if (event.key !== 'Escape') return
				if (this.#options.dismiss?.escape !== false) this.hide()
				else emitEvent(element, WIRE_EVENTS.offcanvas.prevent)
			},
			{ signal: this.#lifetime.signal },
		)
		element.ownerDocument.defaultView?.addEventListener(
			'resize',
			() => {
				if (
					element.matches('[aria-modal][class*=show][class*=offcanvas-]') &&
					getComputedStyle(element).position !== 'fixed'
				)
					this.hide()
			},
			{ signal: this.#lifetime.signal },
		)
		owner.own('offcanvas', this)
	}

	/** Returns the panel host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports the accepted open state from its pending show and dialog attributes. */
	get visible(): boolean {
		return (
			!this.destroyed &&
			!this.#hiding &&
			(Boolean(this.#showing) ||
				(this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show) &&
					this.#element.hasAttribute('aria-modal')))
		)
	}
	/** Reports the pending transition or settled visibility. */
	get phase(): VisibilityPhase {
		if (this.destroyed) return 'hidden'
		if (this.#hiding) return 'hiding'
		if (this.#showing) return 'showing'
		return this.visible ? 'shown' : 'hidden'
	}

	/**
	 * Opens a panel unless its show event is prevented.
	 * @param related - Opener carried by the show and shown events.
	 */
	show(related?: HTMLElement): void {
		if (this.destroyed || this.visible) return
		if (
			emitEvent(this.#element, WIRE_EVENTS.offcanvas.show, { related }).defaultPrevented ||
			this.destroyed
		)
			return
		void this.#backdrop.show()
		if (!this.#options.scroll) this.#lock.acquire()
		this.#element.setAttribute('aria-modal', 'true')
		this.#element.setAttribute('role', 'dialog')
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.showing)
		this.#hiding = undefined
		this.#showing = this.#open(related)
	}

	/** Closes a shown or showing panel unless its hide event is prevented. */
	hide(): void {
		if (this.destroyed || !this.visible) return
		if (emitEvent(this.#element, WIRE_EVENTS.offcanvas.hide).defaultPrevented || this.destroyed)
			return
		this.#trap.deactivate()
		this.#element.blur()
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.hiding)
		void this.#backdrop.hide()
		this.#showing = undefined
		this.#hiding = this.#close()
	}

	/**
	 * Switches the accepted open state.
	 * @param related - Opener carried when opening.
	 */
	toggle(related?: HTMLElement): void {
		if (this.visible) this.hide()
		else this.show(related)
	}

	/** Aborts completions and releases the backdrop, focus, lock, hooks, and registry. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#trap.destroy()
		this.#backdrop.destroy()
		this.#lock.destroy()
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.show,
			CLASS_NAMES.bootstrap.composables.showing,
			CLASS_NAMES.bootstrap.composables.hiding,
		)
		this.#element.removeAttribute('aria-modal')
		this.#element.removeAttribute('role')
		this.#unbind()
		this.#owner.release('offcanvas', this)
	}

	async #open(related: HTMLElement | undefined): Promise<void> {
		await awaitTransition(this.#element, true, this.#lifetime.signal)
		if (this.destroyed) return
		if (!this.#options.scroll || this.#options.dismiss?.backdrop !== false) this.#trap.activate()
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.showing)
		this.#showing = undefined
		emitEvent(this.#element, WIRE_EVENTS.offcanvas.open, { related })
	}
	async #close(): Promise<void> {
		await awaitTransition(this.#element, true, this.#lifetime.signal)
		if (this.destroyed) return
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.show,
			CLASS_NAMES.bootstrap.composables.hiding,
		)
		this.#element.removeAttribute('aria-modal')
		this.#element.removeAttribute('role')
		if (!this.#options.scroll) this.#lock.release()
		this.#hiding = undefined
		emitEvent(this.#element, WIRE_EVENTS.offcanvas.close)
	}
	static {
		Engine.install('offcanvas', {
			create: (element, owner) =>
				new Offcanvas(element, owner, resolveOffcanvasOptions(readInput(element, 'offcanvas'))),
			dispatch(component, interaction) {
				if (!(component instanceof Offcanvas)) return
				if (interaction.route.action === 'dismiss') component.hide()
				else if (interaction.route.action === 'load') component.show()
				else {
					// Bootstrap hides another open panel, never the panel itself, before it toggles (offcanvas.js:272-285).
					const opened = component.element.ownerDocument.querySelector<HTMLElement>(
						`.${CLASS_NAMES.bootstrap.components.offcanvas.base}.${CLASS_NAMES.bootstrap.composables.show}`,
					)
					const previous =
						opened && opened !== component.element
							? interaction.owner.component(opened, 'offcanvas')
							: undefined
					activateOverlay(
						component,
						interaction.trigger,
						WIRE_EVENTS.offcanvas,
						previous instanceof Offcanvas ? previous : undefined,
						false,
					)
				}
			},
		})
	}
}
