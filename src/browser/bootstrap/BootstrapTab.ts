import type {
	VeneerHoldInterface,
	ComponentContext,
	ComponentKey,
	BootstrapTabInterface,
	BootstrapTabOptions,
} from '../types.js'
import { attempt, isInstance } from '@orkestrel/contract'
import { CLASS_NAMES } from '@src/core'
import { BOOTSTRAP_TAB_EVENTS } from '../constants.js'
import {
	awaitTransition,
	bindEventMap,
	emitBootstrapEvent,
	findNeighbor,
	resolveSelector,
	collectTargets,
	matchesDisabledElement,
} from '../helpers.js'
import { VeneerRegistry } from '../VeneerRegistry.js'
import { isHTMLElement } from '../validators.js'
import { VeneerHold } from '../VeneerHold.js'

/** Owns a tab selection, its pane, and keyboard navigation within an engine scope. */
export class BootstrapTab implements BootstrapTabInterface {
	static #key: ComponentKey<BootstrapTabInterface> = Object.freeze({
		name: 'tab',
		is: (value: unknown): value is BootstrapTab => isInstance(value, BootstrapTab),
	})
	#element: HTMLElement
	#context: ComponentContext<BootstrapTabInterface>
	#parent: Element | null
	#failed = false
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	readonly #fades = new Map<Promise<void>, HTMLElement>()

	/** Initializes tab roles and binds the host's keyboard and hook listeners.
	 * @param element - Tab, pill, or list toggle.
	 * @param options - Initial typed hooks.
	 * @param context - Context for lookup and ownership of this kind.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapTabInterface>,
		options: BootstrapTabOptions = {},
	) {
		this.#element = element
		this.#context = context
		this.#parent = element.closest(
			`.${CLASS_NAMES.bootstrap.components.list.group.base}, .${CLASS_NAMES.bootstrap.components.nav.base}, [role="tablist"]`,
		)
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_TAB_EVENTS, options.on)
		if (!isHTMLElement(this.#parent)) return
		this.#hold.attributes.acquire(this.#parent, 'role')
		for (const child of this.#children()) {
			this.#acquire(child)
			const outer = child.closest(
				`.${CLASS_NAMES.bootstrap.components.nav.item}, .${CLASS_NAMES.bootstrap.components.list.group.item.base}`,
			)
			if (isHTMLElement(outer) && outer !== child) this.#hold.attributes.acquire(outer, 'role')
			const panel = collectTargets(child)[0]
			if (panel) {
				this.#acquire(panel)
				if (child.id) this.#hold.attributes.acquire(panel, 'aria-labelledby')
			}
		}
		this.#writeAttribute(this.#parent, 'role', 'tablist', true)
		for (const child of this.#children()) {
			const active = child.classList.contains(CLASS_NAMES.bootstrap.composables.active)
			const outer =
				child.closest(
					`.${CLASS_NAMES.bootstrap.components.nav.item}, .${CLASS_NAMES.bootstrap.components.list.group.item.base}`,
				) ?? child
			this.#writeAttribute(child, 'aria-selected', String(active))
			if (outer !== child && isHTMLElement(outer))
				this.#writeAttribute(outer, 'role', 'presentation', true)
			if (!active) this.#writeAttribute(child, 'tabindex', '-1')
			this.#writeAttribute(child, 'role', 'tab', true)
			const target = attempt(() => this.#target(child))
			if (!target.success) {
				this.#failed = true
				return
			}
			const panel = target.value
			if (panel) {
				this.#writeAttribute(panel, 'role', 'tabpanel', true)
				if (child.id) this.#writeAttribute(panel, 'aria-labelledby', child.id, true)
			}
		}
		element.addEventListener('keydown', (event) => this.#keydown(event), {
			signal: this.#lifetime.signal,
		})
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapTabInterface | null {
		return VeneerRegistry.find(BootstrapTab.#key, element) ?? null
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
		config: BootstrapTabOptions = {},
	): BootstrapTabInterface {
		return VeneerRegistry.resolve(
			BootstrapTab.#key,
			element,
			config,
			(host, context) => new BootstrapTab(host, context, config),
		)
	}

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Returns the toggle host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown has aborted this lifetime. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reports the active state from the toggle's class. */
	isActive(): boolean {
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.active)
	}
	/** Resolves the toggle's pane from its target attributes. */
	get pane(): HTMLElement | undefined {
		return collectTargets(this.#element)[0]
	}

	/** Activates the toggle and its pane after the outgoing and incoming veto events. */
	show(): void {
		if (this.isDisposed() || this.isActive() || !this.#parent || this.#failed) return
		const active = this.#selected()
		const hide = active
			? emitBootstrapEvent(active, BOOTSTRAP_TAB_EVENTS.hide, { relatedTarget: this.#element })
			: undefined
		const show = emitBootstrapEvent(this.#element, BOOTSTRAP_TAB_EVENTS.show, {
			relatedTarget: active ?? null,
		})
		if (show.defaultPrevented || hide?.defaultPrevented || this.isDisposed()) return
		// A listener of either event can select a tab itself, and that selection replaces this one.
		if (this.#selected() !== active) return
		this.#deactivate(active, this.#element)
		this.#activate(this.#element, active ?? null)
	}

	/** Aborts pending completion, releases listeners and registration, and restores its held slots. While another tab of the list has a component, sets `show` on each pane whose fade it abandons to match the pane's `active` class. Leaves the dropdown toggle's active class, menu's show class, and outer element's aria-expanded coupling writes. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#lifetime.abort()
		this.#unbind?.()
		this.#hold.release()
		this.#context.release(this)
		if (this.#children().some((child) => this.#context.component(child) !== undefined))
			for (const element of this.#fades.values())
				if (element.getAttribute('role') !== 'tab')
					element.classList.toggle(
						CLASS_NAMES.bootstrap.composables.show,
						element.classList.contains(CLASS_NAMES.bootstrap.composables.active),
					)
		this.#fades.clear()
	}

	#target(element: HTMLElement): HTMLElement | undefined {
		const selector = resolveSelector(element)
		const target = selector ? this.#element.ownerDocument.querySelector(selector) : undefined
		return isHTMLElement(target) ? target : undefined
	}
	#children(): readonly HTMLElement[] {
		const classes = CLASS_NAMES.bootstrap.components
		const selector = `.${classes.nav.link}:not(.${classes.dropdown.toggle.base}), .${classes.list.group.item.base}:not(.${classes.dropdown.toggle.base}), [role="tab"]:not(.${classes.dropdown.toggle.base}), [data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]`
		return Array.from(this.#parent?.querySelectorAll(selector) ?? []).filter(isHTMLElement)
	}
	#selected(): HTMLElement | undefined {
		return this.#children().find((child) =>
			child.classList.contains(CLASS_NAMES.bootstrap.composables.active),
		)
	}
	#acquire(element: HTMLElement): void {
		this.#hold.classes.acquire(element, CLASS_NAMES.bootstrap.composables.active)
		this.#hold.classes.acquire(element, CLASS_NAMES.bootstrap.composables.show)
		for (const name of ['role', 'aria-selected', 'tabindex'])
			this.#hold.attributes.acquire(element, name)
	}
	#writeAttribute(element: HTMLElement, name: string, value: string, absent = false): void {
		this.#hold.attributes.acquire(element, name)
		if (absent && element.hasAttribute(name)) return
		element.setAttribute(name, value)
	}
	#activate(element: HTMLElement | undefined, related?: HTMLElement | null): void {
		if (!element || this.isDisposed()) return
		this.#acquire(element)
		element.classList.add(CLASS_NAMES.bootstrap.composables.active)
		this.#activate(this.#target(element))
		if (element.classList.contains(CLASS_NAMES.bootstrap.composables.fade))
			void this.#finishActivation(element, related)
		else this.#open(element, related)
	}
	#deactivate(element: HTMLElement | undefined, related?: HTMLElement): void {
		if (!element || this.isDisposed()) return
		this.#acquire(element)
		element.classList.remove(CLASS_NAMES.bootstrap.composables.active)
		element.blur()
		this.#deactivate(this.#target(element))
		if (element.classList.contains(CLASS_NAMES.bootstrap.composables.fade))
			void this.#finishDeactivation(element, related)
		else this.#close(element, related)
	}
	async #finishActivation(element: HTMLElement, related?: HTMLElement | null): Promise<void> {
		await this.#fade(element)
		if (this.isDisposed() || !element.classList.contains(CLASS_NAMES.bootstrap.composables.active))
			return
		this.#open(element, related)
	}
	async #finishDeactivation(element: HTMLElement, related?: HTMLElement): Promise<void> {
		await this.#fade(element)
		if (this.isDisposed() || element.classList.contains(CLASS_NAMES.bootstrap.composables.active))
			return
		this.#close(element, related)
	}
	async #fade(element: HTMLElement): Promise<void> {
		const wait = awaitTransition(element, true, this.#lifetime.signal)
		this.#fades.set(wait, element)
		await wait
		this.#fades.delete(wait)
	}
	#open(element: HTMLElement, related?: HTMLElement | null): void {
		if (element.getAttribute('role') !== 'tab') {
			element.classList.add(CLASS_NAMES.bootstrap.composables.show)
			return
		}
		this.#hold.attributes.acquire(element, 'tabindex')
		element.removeAttribute('tabindex')
		this.#writeAttribute(element, 'aria-selected', 'true')
		this.#toggleDropdown(element, true)
		emitBootstrapEvent(element, BOOTSTRAP_TAB_EVENTS.shown, { relatedTarget: related })
	}
	#close(element: HTMLElement, related?: HTMLElement): void {
		if (element.getAttribute('role') !== 'tab') {
			element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
			return
		}
		this.#writeAttribute(element, 'aria-selected', 'false')
		this.#writeAttribute(element, 'tabindex', '-1')
		this.#toggleDropdown(element, false)
		emitBootstrapEvent(element, BOOTSTRAP_TAB_EVENTS.hidden, { relatedTarget: related })
	}
	#toggleDropdown(element: HTMLElement, open: boolean): void {
		const classes = CLASS_NAMES.bootstrap.components
		const outer =
			element.closest(`.${classes.nav.item}, .${classes.list.group.item.base}`) ?? element
		if (!isHTMLElement(outer) || !outer.classList.contains(classes.dropdown.base)) return
		for (const [selector, name] of [
			[classes.dropdown.toggle.base, CLASS_NAMES.bootstrap.composables.active],
			[classes.dropdown.menu.base, CLASS_NAMES.bootstrap.composables.show],
		]) {
			const target = outer.querySelector(`.${selector}`)
			if (isHTMLElement(target) && name) {
				target.classList.toggle(name, open)
			}
		}
		outer.setAttribute('aria-expanded', String(open))
	}
	#keydown(event: KeyboardEvent): void {
		if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key))
			return
		event.stopPropagation()
		event.preventDefault()
		const children = this.#children().filter((child) => !matchesDisabledElement(child))
		const next =
			event.key === 'Home'
				? children[0]
				: event.key === 'End'
					? children.at(-1)
					: findNeighbor(
							children,
							isHTMLElement(event.target) ? event.target : this.#element,
							['ArrowRight', 'ArrowDown'].includes(event.key),
							true,
						)
		if (!next) return
		next.focus({ preventScroll: true })
		const incumbent = this.#context.component(next)
		const tab = incumbent !== undefined ? incumbent : new BootstrapTab(next, this.#context, {})
		tab.show()
	}
}
