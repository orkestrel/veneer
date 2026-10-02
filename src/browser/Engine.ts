import type {
	BrowserPlugin,
	ComponentInterface,
	EngineAdapter,
	EngineInterface,
	EngineRoute,
	EngineScopeInterface,
} from './types.js'
import { DROPDOWN_TOGGLE, ENGINE_ROUTES } from './constants.js'
import { Alert } from './Alert.js'
import { Button } from './Button.js'
import { Toast } from './Toast.js'
import { resolveTargets } from './helpers.js'
import { isBrowserElement, isDisabled, isTrigger } from './validators.js'

/**
 * Owns a boot scope, its components, and capture-phase Bootstrap data API routing.
 * @example
 * const engine = Engine.resolve(document)
 * engine.destroy()
 */
export class Engine implements EngineInterface {
	static #scopes = new WeakMap<Document | HTMLElement, Engine>()
	static #registries = new WeakMap<
		Document,
		Map<HTMLElement, Map<BrowserPlugin, ComponentInterface>>
	>()
	static #adapters = new Map<BrowserPlugin, EngineAdapter>([
		[
			'toast',
			{
				create: (element, owner) => new Toast(element, owner),
				dispatch: (component) => {
					if (component instanceof Toast) component.hide()
				},
			},
		],
		[
			'button',
			{
				create: (element, owner) => new Button(element, owner),
				dispatch: (component) => {
					if (component instanceof Button) component.toggle()
				},
			},
		],
		[
			'alert',
			{
				create: (element, owner) => new Alert(element, owner),
				dispatch: (component) => {
					if (component instanceof Alert) component.close()
				},
			},
		],
	])
	#root: Document | HTMLElement
	#document: Document
	#controller = new AbortController()
	#registry = new Map<HTMLElement, Map<BrowserPlugin, ComponentInterface>>()
	#owned = new Map<ComponentInterface, BrowserPlugin>()
	#context: EngineScopeInterface
	#scoped: EngineScopeInterface

	/**
	 * Creates a scope over an unbooted root; use resolve for repeated boot.
	 * @param root - Document or subtree whose interactions this scope owns.
	 */
	constructor(root: Document | HTMLElement = document) {
		this.#root = root
		this.#document = 'documentElement' in root ? root : root.ownerDocument
		const signal = this.#controller.signal
		this.#context = Object.freeze({
			root,
			get destroyed() {
				return signal.aborted
			},
			component: (element: HTMLElement, plugin: BrowserPlugin) => this.#component(element, plugin),
			own: (plugin: BrowserPlugin, component: ComponentInterface) => this.#own(plugin, component),
			release: (plugin: BrowserPlugin, component: ComponentInterface) =>
				this.#release(plugin, component),
			destroy: () => this.destroy(),
		})
		// A document clear reaches every scope, so each one resolves only the components it owns.
		this.#scoped = Object.freeze({
			...this.#context,
			component: (element: HTMLElement, plugin: BrowserPlugin) => {
				const component = this.#component(element, plugin)
				return component && this.#owned.has(component) ? component : undefined
			},
		})
		const existing = Engine.#scopes.get(root)
		if (existing && !existing.destroyed) return existing
		this.#registry = Engine.#registries.get(this.#document) ?? new Map()
		Engine.#registries.set(this.#document, this.#registry)
		Engine.#scopes.set(root, this)
		for (const name of ['click', 'keydown', 'keyup'])
			this.#document.addEventListener(name, (event) => this.#route(event), {
				capture: true,
				signal: this.#controller.signal,
			})
		if (this.#document.readyState === 'complete') this.#boot()
		else
			this.#document.defaultView?.addEventListener('load', () => this.#boot(), {
				once: true,
				signal: this.#controller.signal,
			})
	}

	/** Returns the root whose data API this scope serves. */
	get root(): Document | HTMLElement {
		return this.#root
	}
	/** Reports whether teardown has aborted this scope's listeners. */
	get destroyed(): boolean {
		return this.#controller.signal.aborted
	}

	/**
	 * Returns the live scope for a root, creating it when absent.
	 * @param root - Root to boot. Default: document.
	 * @returns The unique live scope for this root.
	 */
	static resolve(root: Document | HTMLElement = document): EngineScopeInterface {
		const existing = Engine.#scopes.get(root)
		return (existing && !existing.destroyed ? existing : new Engine(root)).#context
	}

	/**
	 * Installs a family's adapter without attaching document listeners.
	 * @param plugin - Plugin namespace.
	 * @param adapter - Family implementation boundary.
	 * @returns Teardown that removes this adapter only while it is still installed.
	 */
	static install(plugin: BrowserPlugin, adapter: EngineAdapter): () => void {
		Engine.#adapters.set(plugin, adapter)
		return () => {
			if (Engine.#adapters.get(plugin) === adapter) Engine.#adapters.delete(plugin)
		}
	}

	/** Destroys owned components and removes listeners even when a component teardown throws. */
	destroy(): void {
		if (this.destroyed) return
		const errors: unknown[] = []
		const owned = [...this.#owned]
		this.#owned.clear()
		for (const [component, plugin] of owned) {
			try {
				component.destroy()
			} catch (error) {
				errors.push(error)
			}
			this.#release(plugin, component)
		}
		this.#controller.abort()
		if (Engine.#scopes.get(this.#root) === this) Engine.#scopes.delete(this.#root)
		if (errors.length)
			throw Object.assign(new AggregateError(errors, 'Component teardown failed'), {
				code: 'ENGINE_DESTROY',
			})
	}

	#component(element: HTMLElement, plugin: BrowserPlugin): ComponentInterface | undefined {
		const component = this.#registry.get(element)?.get(plugin)
		if (component?.destroyed) {
			this.#release(plugin, component)
			return undefined
		}
		return component
	}

	#own(plugin: BrowserPlugin, component: ComponentInterface): ComponentInterface {
		const existing = this.#component(component.element, plugin)
		if (existing) return existing
		if (this.destroyed || component.destroyed) return component
		const entries = this.#registry.get(component.element) ?? new Map()
		entries.set(plugin, component)
		this.#registry.set(component.element, entries)
		this.#owned.set(component, plugin)
		return component
	}

	#release(plugin: BrowserPlugin, component: ComponentInterface): void {
		const entries = this.#registry.get(component.element)
		if (entries?.get(plugin) === component) {
			entries.delete(plugin)
			if (entries.size === 0) this.#registry.delete(component.element)
		}
		this.#owned.delete(component)
	}

	#nearest(element: Element): Engine | undefined {
		for (let node: Element | null = element; node; node = node.parentElement) {
			if (!isBrowserElement(node)) continue
			const scope = Engine.#scopes.get(node)
			if (scope && !scope.destroyed) return scope
		}
		return Engine.#scopes.get(element.ownerDocument)
	}

	// The composed path is fixed at dispatch, so an earlier listener that removes the target cannot move ownership.
	#owner(path: readonly EventTarget[], start: Element): Engine | undefined {
		const index = path.indexOf(start)
		if (index === -1) return this.#nearest(start)
		for (const node of path.slice(index)) {
			if (!isBrowserElement(node)) continue
			const scope = Engine.#scopes.get(node)
			if (scope && !scope.destroyed) return scope
		}
		return Engine.#scopes.get(start.ownerDocument)
	}

	#route(event: Event): void {
		const realm = this.#document.defaultView ?? window
		const target =
			event.target instanceof realm.Element
				? event.target
				: event.target instanceof realm.Node
					? event.target.parentElement
					: null
		const path = event.composedPath()
		if (this.destroyed) return
		// Bootstrap clears open dropdowns on every document click and key release, so each scope clears its own before the target's scope is known.
		if (event.type === 'click' || event.type === 'keyup')
			Engine.#adapters.get('dropdown')?.clear?.(event, this.#scoped)
		if (!target || this.#owner(path, target) !== this) return
		for (const route of ENGINE_ROUTES) {
			if (route.event !== event.type) continue
			const trigger = target.closest(route.selector)
			if (!isBrowserElement(trigger) || this.#owner(path, trigger) !== this) continue
			const adapter = Engine.#adapters.get(route.plugin)
			if (!adapter) continue
			const hosts = this.#targets(trigger, route)
			const gate = route.gate
			if (gate !== undefined && !hosts.some((host) => host.matches(gate))) continue
			if (
				event.type === 'click' &&
				(isTrigger(trigger, 'A') ||
					isTrigger(trigger, 'AREA') ||
					route.plugin === 'button' ||
					route.plugin === 'dropdown' ||
					route.plugin === 'carousel')
			)
				event.preventDefault()
			if (route.guard && isDisabled(trigger)) continue
			for (const host of hosts) this.#dispatch(host, route, trigger, event)
		}
	}

	#targets(trigger: HTMLElement, route: EngineRoute): readonly HTMLElement[] {
		if (route.target === 'self') return [trigger]
		if (route.target === 'dropdown') {
			// Bootstrap takes the enabled toggle by previous sibling, next sibling, then the parent (dropdown.js:413-417).
			if (trigger.matches(DROPDOWN_TOGGLE)) return [trigger]
			for (const direction of ['previousElementSibling', 'nextElementSibling'] as const)
				for (let sibling = trigger[direction]; sibling; sibling = sibling[direction])
					if (isBrowserElement(sibling) && sibling.matches(DROPDOWN_TOGGLE)) return [sibling]
			const toggle = trigger.parentElement?.querySelector(DROPDOWN_TOGGLE)
			return isBrowserElement(toggle) ? [toggle] : []
		}
		const targets = resolveTargets(trigger)
		if (targets.length || route.target === 'selector')
			return route.plugin === 'collapse' ? targets : targets.slice(0, 1)
		const ancestor = trigger.closest(`.${route.plugin}`)
		return isBrowserElement(ancestor) ? [ancestor] : []
	}

	#dispatch(host: HTMLElement, route: EngineRoute, trigger: HTMLElement, event?: Event): void {
		const adapter = Engine.#adapters.get(route.plugin)
		if (!adapter) return
		const component =
			this.#component(host, route.plugin) ??
			this.#own(route.plugin, adapter.create(host, this.#context))
		adapter.dispatch(component, { route, trigger, ...(event ? { event } : {}) })
	}

	#boot(): void {
		if (this.destroyed) return
		for (const route of ENGINE_ROUTES) {
			if (route.event !== 'load') continue
			const hosts = Array.from(this.#root.querySelectorAll(route.selector))
			if (isBrowserElement(this.#root) && this.#root.matches(route.selector))
				hosts.unshift(this.#root)
			for (const host of hosts)
				if (isBrowserElement(host) && this.#nearest(host) === this)
					this.#dispatch(host, route, host)
		}
	}
}
