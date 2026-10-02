import type {
	EngineRegistryInterface,
	ModalInterface,
	ModalOptions,
	VisibilityPhase,
} from './types.js'
import { activateOverlay, readInput, resolveModalOptions } from './helpers.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { Backdrop } from './Backdrop.js'
import { UNDECLARED_CLASS_NAMES, WIRE_EVENTS } from './constants.js'
import { awaitTransition, bindEventMap, emitEvent, reflow } from './helpers.js'
import { Lock } from './Lock.js'
import { Trap } from './Trap.js'

/**
 * Composes modal dismissal, transitions, focus, and document compensation.
 * @example
 * const modal = createModal(element)
 * modal.show()
 */
export class Modal implements ModalInterface {
	#element: HTMLElement
	#dialog: HTMLElement
	#owner: EngineRegistryInterface
	#options: ModalOptions
	#lifetime = new AbortController()
	#showing: AbortController | undefined
	#hiding: AbortController | undefined
	#bounce: AbortController | undefined
	#overflow: string | undefined
	#backdrop: Backdrop
	#trap: Trap
	#lock: Lock
	#unbind: () => void

	/**
	 * Binds a modal to its owning scope without showing it.
	 * @param element - Bootstrap modal host containing a dialog.
	 * @param owner - Registry scope owning this lifetime.
	 * @param options - Resolved dismissal, focus, and hook options.
	 */
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: ModalOptions = {}) {
		this.#element = element
		this.#dialog =
			element.querySelector<HTMLElement>(
				`.${CLASS_NAMES.bootstrap.components.modal.dialog.base}`,
			) ?? element
		this.#owner = owner
		this.#options = options
		this.#backdrop = new Backdrop({
			root: element.ownerDocument.body,
			animation: element.classList.contains(CLASS_NAMES.bootstrap.composables.fade),
			visible: options.dismiss?.backdrop !== false,
		})
		this.#trap = new Trap(element)
		this.#lock = new Lock(element.ownerDocument)
		this.#unbind = bindEventMap(element, WIRE_EVENTS.modal, options.on)
		owner.own('modal', this)
		element.addEventListener(
			'keydown',
			(event) => {
				if (event.key !== 'Escape') return
				if (this.#options.dismiss?.escape !== false) this.hide()
				else void this.#prevent()
			},
			{ signal: this.#lifetime.signal },
		)
		element.addEventListener(
			'mousedown',
			(down) => {
				element.addEventListener(
					'click',
					(click) => {
						if (down.target !== element || click.target !== element) return
						if (this.#options.dismiss?.backdrop === 'static') void this.#prevent()
						else if (this.#options.dismiss?.backdrop !== false) this.hide()
					},
					{ once: true, signal: this.#lifetime.signal },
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

	/** Returns the modal host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports the accepted open state from the host and pending show. */
	get visible(): boolean {
		return (
			!this.destroyed &&
			(Boolean(this.#showing) ||
				this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show))
		)
	}
	/** Reports the host's transition phase. */
	get phase(): VisibilityPhase {
		if (this.destroyed) return 'hidden'
		if (this.#showing) return 'showing'
		if (this.#hiding) return 'hiding'
		return this.visible ? 'shown' : 'hidden'
	}

	/**
	 * Opens a hidden modal unless its show event is prevented.
	 * @param related - Opener carried by the show and shown events.
	 */
	show(related?: HTMLElement): void {
		if (this.destroyed || this.visible || this.#hiding) return
		if (
			emitEvent(this.#element, WIRE_EVENTS.modal.show, { related }).defaultPrevented ||
			this.destroyed
		)
			return
		this.#showing = new AbortController()
		this.#lock.acquire()
		this.#element.ownerDocument.body.classList.add(UNDECLARED_CLASS_NAMES.modal.open)
		this.update()
		void this.#open(related, this.#showing)
	}

	/** Closes a shown modal unless its hide event is prevented. */
	hide(): void {
		if (this.destroyed || !this.visible || this.#showing || this.#hiding) return
		if (emitEvent(this.#element, WIRE_EVENTS.modal.hide).defaultPrevented || this.destroyed) return
		this.#hiding = new AbortController()
		this.#trap.deactivate()
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		void this.#close(this.#hiding)
	}

	/**
	 * Switches the accepted open state.
	 * @param related - Opener carried when opening.
	 */
	toggle(related?: HTMLElement): void {
		if (this.visible) this.hide()
		else this.show(related)
	}

	/** Recomputes the modal's overflow compensation using its document width. */
	update(): void {
		if (this.destroyed) return
		const root = this.#element.ownerDocument
		const overflowing = this.#element.scrollHeight > root.documentElement.clientHeight
		const width = this.#lock.width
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
		this.#showing?.abort()
		this.#hiding?.abort()
		this.#bounce?.abort()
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
		this.#element.removeAttribute('role')
		this.#element.style.paddingLeft = ''
		this.#element.style.paddingRight = ''
		if (this.#overflow !== undefined) this.#element.style.overflowY = this.#overflow
		if (
			!this.#element.ownerDocument.querySelector(
				`.${CLASS_NAMES.bootstrap.components.modal.base}.${CLASS_NAMES.bootstrap.composables.show}`,
			)
		)
			this.#element.ownerDocument.body.classList.remove(UNDECLARED_CLASS_NAMES.modal.open)
		this.#unbind()
		this.#owner.release('modal', this)
	}

	async #open(related: HTMLElement | undefined, transition: AbortController): Promise<void> {
		const animated = this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.fade)
		const backdrop = this.#backdrop.show()
		if (animated) await backdrop
		if (transition.signal.aborted) return
		const element = this.#element
		if (!element.ownerDocument.body.contains(element)) element.ownerDocument.body.append(element)
		element.style.display = 'block'
		element.removeAttribute('aria-hidden')
		element.setAttribute('aria-modal', 'true')
		element.setAttribute('role', 'dialog')
		element.scrollTop = 0
		const body = this.#dialog.querySelector(`.${CLASS_NAMES.bootstrap.components.modal.body}`)
		if (body) body.scrollTop = 0
		reflow(element)
		element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		if (animated) await awaitTransition(this.#dialog, true, transition.signal)
		if (transition.signal.aborted) return
		if (this.#options.focus !== false) this.#trap.activate()
		this.#showing = undefined
		emitEvent(element, WIRE_EVENTS.modal.open, { related })
	}

	async #close(transition: AbortController): Promise<void> {
		const animated = this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.fade)
		if (animated) await awaitTransition(this.#element, true, transition.signal)
		if (transition.signal.aborted) return
		this.#element.style.display = 'none'
		this.#element.setAttribute('aria-hidden', 'true')
		this.#element.removeAttribute('aria-modal')
		this.#element.removeAttribute('role')
		const backdrop = this.#backdrop.hide()
		if (animated) await backdrop
		if (transition.signal.aborted) return
		this.#element.ownerDocument.body.classList.remove(UNDECLARED_CLASS_NAMES.modal.open)
		this.#element.style.paddingLeft = ''
		this.#element.style.paddingRight = ''
		this.#lock.release()
		this.#hiding = undefined
		emitEvent(this.#element, WIRE_EVENTS.modal.close)
	}

	async #prevent(): Promise<void> {
		if (this.destroyed || emitEvent(this.#element, WIRE_EVENTS.modal.prevent).defaultPrevented)
			return
		const element = this.#element
		if (
			element.style.overflowY === 'hidden' ||
			element.classList.contains(CLASS_NAMES.bootstrap.components.modal.static)
		)
			return
		this.#overflow = element.style.overflowY
		if (element.scrollHeight <= element.ownerDocument.documentElement.clientHeight)
			element.style.overflowY = 'hidden'
		element.classList.add(CLASS_NAMES.bootstrap.components.modal.static)
		const transition = new AbortController()
		this.#bounce = transition
		const wait = awaitTransition(this.#dialog, true, transition.signal)
		element.focus()
		await wait
		if (transition.signal.aborted) return
		element.classList.remove(CLASS_NAMES.bootstrap.components.modal.static)
		await awaitTransition(this.#dialog, true, transition.signal)
		if (transition.signal.aborted) return
		element.style.overflowY = this.#overflow ?? ''
		this.#overflow = undefined
		this.#bounce = undefined
	}
	static {
		Engine.install('modal', {
			create: (element, owner) =>
				new Modal(element, owner, resolveModalOptions(readInput(element, 'modal'))),
			dispatch(component, interaction) {
				if (!(component instanceof Modal)) return
				if (interaction.route.action === 'dismiss') component.hide()
				else {
					// Bootstrap hides any open modal, this one included, before it toggles (modal.js:352-370).
					const opened = component.element.ownerDocument.querySelector<HTMLElement>(
						`.${CLASS_NAMES.bootstrap.components.modal.base}.${CLASS_NAMES.bootstrap.composables.show}`,
					)
					const previous = opened ? interaction.owner.component(opened, 'modal') : undefined
					activateOverlay(
						component,
						interaction.trigger,
						WIRE_EVENTS.modal,
						previous instanceof Modal ? previous : undefined,
						true,
					)
				}
			},
		})
	}
}
