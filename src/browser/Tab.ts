import type { EngineRegistryInterface, TabInterface, TabOptions } from './types.js'
import { Engine } from './Engine.js'
import { CLASS_NAMES } from '../core/constants.js'
import { WIRE_EVENTS } from './constants.js'
import { awaitTransition, bindEventMap, emitEvent, findNext, resolveTargets } from './helpers.js'
import { isBrowserElement, isDisabled } from './validators.js'

/** Owns a tab selection, its pane, and keyboard navigation within an engine scope. */
export class Tab implements TabInterface {
	#element: HTMLElement
	#owner: EngineRegistryInterface
	#parent: Element | null
	#controller = new AbortController()
	#unbind: () => void
	#snapshots = new Map<HTMLElement, Map<string, string | null>>()

	/** Initializes tab roles and binds the host's keyboard and hook listeners.
	 * @param element - Tab, pill, or list toggle.
	 * @param options - Initial typed hooks.
	 * @param owner - Registry context supplied by the factory.
	 */
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: TabOptions) {
		this.#element = element
		this.#owner = owner
		this.#parent = element.closest(
			`.${CLASS_NAMES.bootstrap.components.list.group.base}, .${CLASS_NAMES.bootstrap.components.nav.base}, [role="tablist"]`,
		)
		this.#unbind = bindEventMap(element, WIRE_EVENTS.tab, options.on)
		owner.own('tab', this)
		if (!isBrowserElement(this.#parent)) return
		this.#attribute(this.#parent, 'role', 'tablist', true)
		for (const child of this.#children()) {
			const active = child.classList.contains(CLASS_NAMES.bootstrap.composables.active)
			const outer =
				child.closest(
					`.${CLASS_NAMES.bootstrap.components.nav.item}, .${CLASS_NAMES.bootstrap.components.list.group.item.base}`,
				) ?? child
			this.#attribute(child, 'aria-selected', String(active))
			if (outer !== child && isBrowserElement(outer))
				this.#attribute(outer, 'role', 'presentation', true)
			if (!active) this.#attribute(child, 'tabindex', '-1')
			this.#attribute(child, 'role', 'tab', true)
			const panel = resolveTargets(child)[0]
			if (panel) {
				this.#attribute(panel, 'role', 'tabpanel', true)
				if (child.id) this.#attribute(panel, 'aria-labelledby', child.id, true)
			}
		}
		element.addEventListener('keydown', (event) => this.#keydown(event), {
			signal: this.#controller.signal,
		})
	}

	/** Returns the toggle host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown has aborted this lifetime. */
	get destroyed(): boolean {
		return this.#controller.signal.aborted
	}
	/** Reports the active state from the toggle's class. */
	get active(): boolean {
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.active)
	}
	/** Resolves the toggle's pane from its target attributes. */
	get panel(): HTMLElement | undefined {
		return resolveTargets(this.#element)[0]
	}

	/** Activates the toggle and its pane after the outgoing and incoming veto events. */
	show(): void {
		if (this.destroyed || this.active) return
		const active = this.#children().find((child) =>
			child.classList.contains(CLASS_NAMES.bootstrap.composables.active),
		)
		const hide = active
			? emitEvent(active, WIRE_EVENTS.tab.hide, { related: this.#element })
			: undefined
		const show = active
			? emitEvent(this.#element, WIRE_EVENTS.tab.show, { related: active })
			: emitEvent(this.#element, WIRE_EVENTS.tab.show, {}, { relatedTarget: null })
		if (show.defaultPrevented || hide?.defaultPrevented || this.destroyed) return
		this.#deactivate(active, this.#element)
		this.#activate(this.#element, active ?? null)
	}

	/** Aborts pending completion, releases listeners and registration, and restores owned writes. */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		this.#unbind()
		for (const [element, attributes] of this.#snapshots)
			for (const [name, value] of attributes)
				if (value === null) element.removeAttribute(name)
				else element.setAttribute(name, value)
		this.#snapshots.clear()
		this.#owner.release('tab', this)
	}

	#children(): readonly HTMLElement[] {
		const classes = CLASS_NAMES.bootstrap.components
		const selector = `.${classes.nav.link}:not(.${classes.dropdown.toggle.base}), .${classes.list.group.item.base}:not(.${classes.dropdown.toggle.base}), [role="tab"]:not(.${classes.dropdown.toggle.base}), [data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]`
		return Array.from(this.#parent?.querySelectorAll(selector) ?? []).filter(isBrowserElement)
	}
	#remember(element: HTMLElement, name: string): void {
		const attributes = this.#snapshots.get(element) ?? new Map<string, string | null>()
		if (!attributes.has(name)) attributes.set(name, element.getAttribute(name))
		this.#snapshots.set(element, attributes)
	}
	#attribute(element: HTMLElement, name: string, value: string, absent = false): void {
		if (absent && element.hasAttribute(name)) return
		this.#remember(element, name)
		element.setAttribute(name, value)
	}
	#activate(element: HTMLElement | undefined, related?: HTMLElement | null): void {
		if (!element || this.destroyed) return
		this.#remember(element, 'class')
		element.classList.add(CLASS_NAMES.bootstrap.composables.active)
		this.#activate(resolveTargets(element)[0])
		if (element.classList.contains(CLASS_NAMES.bootstrap.composables.fade))
			void this.#finishActivation(element, related)
		else this.#activated(element, related)
	}
	#deactivate(element: HTMLElement | undefined, related?: HTMLElement): void {
		if (!element || this.destroyed) return
		this.#remember(element, 'class')
		element.classList.remove(CLASS_NAMES.bootstrap.composables.active)
		element.blur()
		this.#deactivate(resolveTargets(element)[0])
		if (element.classList.contains(CLASS_NAMES.bootstrap.composables.fade))
			void this.#finishDeactivation(element, related)
		else this.#deactivated(element, related)
	}
	async #finishActivation(element: HTMLElement, related?: HTMLElement | null): Promise<void> {
		await awaitTransition(element, true, this.#controller.signal)
		if (!this.destroyed) this.#activated(element, related)
	}
	async #finishDeactivation(element: HTMLElement, related?: HTMLElement): Promise<void> {
		await awaitTransition(element, true, this.#controller.signal)
		if (!this.destroyed) this.#deactivated(element, related)
	}
	#activated(element: HTMLElement, related?: HTMLElement | null): void {
		if (element.getAttribute('role') !== 'tab') {
			element.classList.add(CLASS_NAMES.bootstrap.composables.show)
			return
		}
		this.#remember(element, 'tabindex')
		element.removeAttribute('tabindex')
		this.#attribute(element, 'aria-selected', 'true')
		this.#dropdown(element, true)
		if (related) emitEvent(element, WIRE_EVENTS.tab.open, { related })
		else emitEvent(element, WIRE_EVENTS.tab.open, {}, { relatedTarget: related })
	}
	#deactivated(element: HTMLElement, related?: HTMLElement): void {
		if (element.getAttribute('role') !== 'tab') {
			element.classList.remove(CLASS_NAMES.bootstrap.composables.show)
			return
		}
		this.#attribute(element, 'aria-selected', 'false')
		this.#attribute(element, 'tabindex', '-1')
		this.#dropdown(element, false)
		emitEvent(element, WIRE_EVENTS.tab.close, related ? { related } : {}, {
			relatedTarget: related,
		})
	}
	#dropdown(element: HTMLElement, open: boolean): void {
		const classes = CLASS_NAMES.bootstrap.components
		const outer =
			element.closest(`.${classes.nav.item}, .${classes.list.group.item.base}`) ?? element
		if (!isBrowserElement(outer) || !outer.classList.contains(classes.dropdown.base)) return
		for (const [selector, name] of [
			[classes.dropdown.toggle.base, CLASS_NAMES.bootstrap.composables.active],
			[classes.dropdown.menu.base, CLASS_NAMES.bootstrap.composables.show],
		]) {
			const target = outer.querySelector(`.${selector}`)
			if (isBrowserElement(target) && name) {
				this.#remember(target, 'class')
				target.classList.toggle(name, open)
			}
		}
		this.#attribute(outer, 'aria-expanded', String(open))
	}
	#keydown(event: KeyboardEvent): void {
		if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key))
			return
		event.stopPropagation()
		event.preventDefault()
		const children = this.#children().filter((child) => !isDisabled(child))
		const next =
			event.key === 'Home'
				? children[0]
				: event.key === 'End'
					? children.at(-1)
					: findNext(
							children,
							isBrowserElement(event.target) ? event.target : this.#element,
							['ArrowRight', 'ArrowDown'].includes(event.key),
							true,
						)
		if (!next) return
		next.focus({ preventScroll: true })
		const existing = this.#owner.component(next, 'tab')
		const tab = existing instanceof Tab ? existing : new Tab(next, this.#owner, {})
		tab.show()
	}
	static {
		Engine.install('tab', {
			create: (element, owner) => new Tab(element, owner, {}),
			dispatch: (component, interaction) => {
				if (component instanceof Tab && interaction.route.action !== 'load') component.show()
			},
		})
	}
}
