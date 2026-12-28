import type {
	BootstrapBackdropInterface,
	BootstrapCloserInterface,
	BootstrapTrapInterface,
	BootstrapLockInterface,
	ComponentContext,
	ComponentKey,
	BootstrapOffcanvasInterface,
	BootstrapOffcanvasOptions,
	VisibilityPhase,
} from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { parseBootstrapInput } from '../parsers.js'
import {
	resolveOffcanvasOptions,
	awaitTransition,
	bindEventMap,
	emitBootstrapEvent,
	findOpener,
	returnFocus,
} from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'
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
	static #key: ComponentKey<BootstrapOffcanvasInterface> = Object.freeze({
		name: 'offcanvas',
		is: (value: unknown): value is BootstrapOffcanvas => isInstance(value, BootstrapOffcanvas),
	})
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
	#unbind: (() => void) | undefined
	#role: string | undefined
	#opener: HTMLElement | undefined

	/**
	 * Binds a panel to its scope without opening it.
	 * @param element - Bootstrap offcanvas host with its append parent.
	 * @param context - Registry scope owning this lifetime.
	 * @param options - Typed backdrop, keyboard, scroll, focus return, and hook leaves overriding markup.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapOffcanvasInterface>,
		options: BootstrapOffcanvasOptions = {},
	) {
		this.#element = element
		this.#role = element.getAttribute('role') ?? undefined
		this.#context = context
		const resolved = resolveOffcanvasOptions(
			parseBootstrapInput(element),
			options,
			element.ownerDocument,
		)
		this.#options = resolved
		this.#backdrop = new BootstrapBackdrop({
			root: element.parentElement ?? element.ownerDocument.body,
			class: CLASS_NAMES.bootstrap.components.offcanvas.backdrop,
			animation: true,
			enabled: resolved.backdrop !== false,
			click: () => {
				if (this.#options.backdrop === 'static')
					emitBootstrapEvent(element, BOOTSTRAP_OFFCANVAS_EVENTS.hidePrevented)
				else this.hide()
			},
		})
		this.#trap = new BootstrapTrap(element)
		this.#lock = new BootstrapLock(element.ownerDocument)
		this.#closer = new BootstrapCloser(element, {
			request: () => {
				if (resolved.keyboard === false || resolved.backdrop === 'static')
					emitBootstrapEvent(element, BOOTSTRAP_OFFCANVAS_EVENTS.hidePrevented)
				else this.hide()
			},
		})
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_OFFCANVAS_EVENTS, resolved.on)
		element.addEventListener(
			'keydown',
			(event) => {
				if (event.key !== 'Escape') return
				const refused = this.#options.keyboard === false
				// A panel that already closes leaves the key to the layer under it.
				if (!refused && !this.isShown()) return
				this.#closer.claim(event, () => {
					if (refused) emitBootstrapEvent(element, BOOTSTRAP_OFFCANVAS_EVENTS.hidePrevented)
					else this.hide()
				})
			},
			{ signal: this.#lifetime.signal },
		)
		element.ownerDocument.defaultView?.addEventListener(
			'resize',
			() => {
				if (element.matches('[aria-modal][class*=show][class*=offcanvas-]') && !this.isFixed())
					this.hide()
			},
			{ signal: this.#lifetime.signal },
		)
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapOffcanvasInterface | null {
		return VeneerRegistry.find(BootstrapOffcanvas.#key, element) ?? null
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
		config: BootstrapOffcanvasOptions = {},
	): BootstrapOffcanvasInterface {
		return VeneerRegistry.resolve(
			BootstrapOffcanvas.#key,
			element,
			config,
			(host, context) => new BootstrapOffcanvas(host, context, config),
		)
	}

	/** Returns the composed backdrop, present from construction even when disabled. Its element can be absent; the parent owns its lifetime and retains the disposed controller after teardown. */
	get backdrop(): BootstrapBackdropInterface {
		return this.#backdrop
	}

	/** Returns the focus trap, present from construction even when trapping is skipped. The parent owns its lifetime and retains the disposed controller after teardown. */
	get trap(): BootstrapTrapInterface {
		return this.#trap
	}

	/** Returns the scroll lock, present from construction even when scrolling is permitted. The parent owns its lifetime and retains the disposed controller after teardown. */
	get lock(): BootstrapLockInterface {
		return this.#lock
	}

	/** Returns the watch on the platform's close requests, present from construction and active while the panel is shown. The parent owns its lifetime and retains the disposed controller after teardown. */
	get closer(): BootstrapCloserInterface {
		return this.#closer
	}

	/** Returns the signal that `dispose` aborts. */
	get signal(): AbortSignal {
		return this.#lifetime.signal
	}

	/** Returns the panel host. */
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
	/** Reports whether the instance accepted a show without a later hide. */
	isShown(): boolean {
		return !this.isDisposed() && this.#visible
	}
	/** Reports the pending transition or settled visibility. */
	get phase(): VisibilityPhase {
		if (this.isDisposed()) return 'hidden'
		if (this.#settled !== this.#epoch) return this.isShown() ? 'showing' : 'hiding'
		return this.isShown() ? 'shown' : 'hidden'
	}
	/** Reports whether the panel presents as a drawer: its computed `position`, read from the owning window on each read, is `fixed`. */
	isFixed(): boolean {
		return (
			this.#element.ownerDocument.defaultView?.getComputedStyle(this.#element).position === 'fixed'
		)
	}

	/**
	 * Opens a panel unless its show event is prevented.
	 * @param relatedTarget - Opener carried by the show and shown events.
	 */
	show(relatedTarget?: Element): void {
		if (this.isDisposed() || this.isShown()) return
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_OFFCANVAS_EVENTS.show, { relatedTarget })
				.defaultPrevented ||
			this.isDisposed()
		)
			return
		const hides = this.phase === 'hiding'
		this.#visible = true
		this.#epoch += 1
		this.#opener = findOpener(this.#element, relatedTarget)
		// Bootstrap's pending backdrop removal survives a superseding show.
		if (hides && this.#backdrop.element?.isConnected)
			this.#backdrop.element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		else void this.#backdrop.show()
		if (!this.#options.scroll) this.#lock.acquire()
		this.#closer.acquire()
		this.#element.setAttribute('aria-modal', 'true')
		this.#element.setAttribute('role', this.#role ?? 'dialog')
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.showing)
		void this.#open(relatedTarget, this.#epoch)
	}

	/** Closes a shown or showing panel unless its hide event is prevented. */
	hide(): void {
		if (this.isDisposed() || !this.isShown()) return
		if (
			emitBootstrapEvent(this.#element, BOOTSTRAP_OFFCANVAS_EVENTS.hide).defaultPrevented ||
			this.isDisposed()
		)
			return
		this.#trap.deactivate()
		this.#element.blur()
		// A focus listener can destroy the panel.
		if (this.isDisposed()) return
		this.#visible = false
		this.#closer.release()
		this.#epoch += 1
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.hiding)
		void this.#backdrop.hide()
		void this.#close(this.#epoch)
	}

	/**
	 * Switches the accepted open state.
	 * @param relatedTarget - Opener carried when opening.
	 */
	toggle(relatedTarget?: Element): void {
		if (this.isShown()) this.hide()
		else this.show(relatedTarget)
	}

	/** Aborts completions and releases the backdrop, focus, lock, hooks, and registry. */
	dispose(): void {
		if (this.isDisposed()) return
		// A panel at rest holds none of the writes of an opening, so its markup stays as the page wrote it.
		const idle = this.phase === 'hidden'
		this.#lifetime.abort()
		this.#closer.dispose()
		this.#trap.dispose()
		this.#backdrop.dispose()
		this.#lock.dispose()
		if (!idle) {
			this.#element.classList.remove(
				CLASS_NAMES.bootstrap.composables.show,
				CLASS_NAMES.bootstrap.composables.showing,
				CLASS_NAMES.bootstrap.composables.hiding,
			)
			this.#element.removeAttribute('aria-modal')
			if (this.#role === undefined) this.#element.removeAttribute('role')
			else this.#element.setAttribute('role', this.#role)
		}
		this.#unbind?.()
		this.#context.release(this)
	}

	async #open(relatedTarget: Element | undefined, epoch: number): Promise<void> {
		await awaitTransition(this.#element, true, this.#lifetime.signal)
		if (this.isDisposed() || epoch < this.#settled) return
		if (!this.#options.scroll || this.#options.backdrop !== false) {
			if (this.isShown()) this.#trap.activate()
			else this.#element.focus()
			// A focus listener can destroy the panel.
			if (this.isDisposed()) return
		}
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.showing,
			...(epoch === this.#epoch ? [CLASS_NAMES.bootstrap.composables.hiding] : []),
		)
		this.#settled = epoch
		emitBootstrapEvent(this.#element, BOOTSTRAP_OFFCANVAS_EVENTS.shown, { relatedTarget })
	}
	async #close(epoch: number): Promise<void> {
		await awaitTransition(this.#element, true, this.#lifetime.signal)
		if (this.isDisposed() || epoch < this.#settled) return
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.composables.show,
			CLASS_NAMES.bootstrap.composables.hiding,
			...(epoch === this.#epoch ? [CLASS_NAMES.bootstrap.composables.showing] : []),
		)
		// A later show opened the panel again, so it stays a dialog and keeps its lock.
		if (!this.isShown()) {
			this.#element.removeAttribute('aria-modal')
			if (this.#role === undefined) this.#element.removeAttribute('role')
			else this.#element.setAttribute('role', this.#role)
			if (!this.#options.scroll) this.#lock.release()
		}
		this.#settled = epoch
		emitBootstrapEvent(this.#element, BOOTSTRAP_OFFCANVAS_EVENTS.hidden)
		if (!this.isDisposed() && !this.isShown() && this.returnsFocus()) {
			const options = this.#options.returnFocus
			returnFocus(this.#element, this.#opener, typeof options === 'object' ? options : {})
		}
	}
}
