import type {
	ComponentContext,
	ComponentInterface,
	EngineInterface,
	PluginInterface,
	RegistryInterface,
} from './types.js'
import { attempt } from '@orkestrel/contract'
import { VeneerError } from '@src/core'
import { Registry } from './Registry.js'
import { resolvePlugins } from './helpers.js'
import { isBrowserElement } from './validators.js'

/**
 * Owns a boot scope, its components, and capture-phase plugin routing.
 * @example
 * const engine = new Engine(document, [])
 * engine.destroy()
 */
export class Engine implements EngineInterface {
	static #scopes = new WeakMap<Document | HTMLElement, Engine>()
	#root: Document | HTMLElement
	#document: Document
	#plugins: readonly PluginInterface[]
	#controller = new AbortController()
	#owned = new Map<ComponentInterface, PluginInterface>()
	#context: RegistryInterface
	#scoped: RegistryInterface

	/**
	 * Creates a scope over an unbooted root with the supplied plugins.
	 * @param root - Document or subtree whose interactions this scope owns. Default: document.
	 * @param plugins - Plugins in dispatch order. Default: none.
	 * @throws Thrown when the root has a live scope: VeneerError with code ENGINE_ROOT.
	 */
	constructor(root: Document | HTMLElement = document, plugins: readonly PluginInterface[] = []) {
		const existing = Engine.#scopes.get(root)
		if (existing && !existing.destroyed)
			throw new VeneerError('ENGINE_ROOT', 'The root has a live scope', { root })
		this.#root = root
		this.#document = 'documentElement' in root ? root : root.ownerDocument
		this.#plugins = resolvePlugins(plugins)
		const registry = new Registry(this.#document)
		this.#context = Object.freeze<RegistryInterface>({
			component: (plugin, element) => registry.component(plugin, element),
			context: (plugin) => this.#componentContext(registry, plugin),
			settle: (plugin, element, options, build) => {
				if (this.destroyed)
					throw new VeneerError('ENGINE_DESTROYED', 'The scope is destroyed', { root: this.#root })
				return registry.settle(plugin, element, options, () =>
					build(this.#componentContext(registry, plugin)),
				)
			},
		})
		this.#scoped = Object.freeze<RegistryInterface>({
			...this.#context,
			component: (plugin, element) =>
				this.#nearest(element) === this ? registry.component(plugin, element) : undefined,
			context: (plugin) =>
				Object.freeze({
					...this.#context.context(plugin),
					component: (element: HTMLElement) => this.#scoped.component(plugin, element),
				}),
		})
		Engine.#scopes.set(root, this)
		const events = new Set(
			this.#plugins.flatMap((plugin) => plugin.routes.map((route) => route.event)),
		)
		for (const name of events)
			this.#document.addEventListener(name, (event) => this.#route(event), {
				capture: true,
				signal: this.#controller.signal,
			})
		for (const name of new Set(this.#plugins.flatMap((plugin) => plugin.clear?.events ?? [])))
			this.#document.addEventListener(name, (event) => this.#clear(event), {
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
	 * Returns the live scope for a root, creating it with the plugins when absent.
	 * @param root - Root to boot.
	 * @param plugins - Plugins used only when creating a scope.
	 * @returns The unique live scope for this root.
	 */
	static resolve(
		root: Document | HTMLElement,
		plugins: readonly PluginInterface[],
	): EngineInterface {
		const existing = Engine.#scopes.get(root)
		return existing && !existing.destroyed ? existing : new Engine(root, plugins)
	}

	/**
	 * Destroys owned components and removes listeners even when a component teardown throws.
	 * @throws Thrown when component teardown fails: VeneerError with code ENGINE_DESTROY and context containing errors.
	 */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		const errors: unknown[] = []
		const owned = [...this.#owned]
		this.#owned.clear()
		for (const [component, plugin] of owned) {
			const result = attempt(() => component.destroy())
			if (!result.success) errors.push(result.error)
			this.#context.context(plugin).release(component)
		}
		if (Engine.#scopes.get(this.#root) === this) Engine.#scopes.delete(this.#root)
		if (errors.length)
			throw new VeneerError('ENGINE_DESTROY', 'Component teardown failed', { errors })
	}

	#componentContext<T extends ComponentInterface>(
		registry: RegistryInterface,
		plugin: PluginInterface<T>,
	): ComponentContext<T> {
		const context = registry.context(plugin)
		return Object.freeze<ComponentContext<T>>({
			component: (element) => context.component(element),
			own: (component) => {
				if (this.destroyed)
					throw new VeneerError('ENGINE_DESTROYED', 'The scope is destroyed', { root: this.#root })
				context.own(component)
				if (this.destroyed) {
					context.release(component)
					throw new VeneerError('ENGINE_DESTROYED', 'The scope is destroyed', { root: this.#root })
				}
				if (component.destroyed) return
				this.#owned.set(component, plugin)
			},
			release: (component) => {
				context.release(component)
				this.#owned.delete(component)
			},
		})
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
		if (this.destroyed) return
		const realm = this.#document.defaultView ?? window
		const target =
			event.target instanceof realm.Element
				? event.target
				: event.target instanceof realm.Node
					? event.target.parentElement
					: undefined
		const path = event.composedPath()
		for (const plugin of this.#plugins) {
			if (this.destroyed) return
			if (!target || this.#owner(path, target) !== this) continue
			for (const route of plugin.routes) {
				if (this.destroyed) return
				if (route.event !== event.type) continue
				const result = attempt(() => {
					const trigger = target.closest(route.selector)
					if (!isBrowserElement(trigger) || this.#owner(path, trigger) !== this) return
					route.execute({
						trigger,
						event,
						registry: this.#context,
						signal: this.#controller.signal,
					})
				})
				if (!result.success) realm.reportError(result.error)
			}
		}
	}

	#clear(event: Event): void {
		for (const plugin of this.#plugins) {
			if (this.destroyed) return
			const clear = plugin.clear
			if (!clear?.events.includes(event.type)) continue
			const result = attempt(() => clear.execute(event, this.#scoped))
			if (!result.success) (this.#document.defaultView ?? window).reportError(result.error)
		}
	}

	#boot(): void {
		try {
			this.#initialize()
		} catch (error) {
			const result = attempt(() => this.destroy())
			if (!result.success) (this.#document.defaultView ?? window).reportError(result.error)
			throw error
		}
	}

	#initialize(): void {
		for (const plugin of this.#plugins) {
			if (this.destroyed) return
			const boot = plugin.boot
			if (!boot) continue
			const hosts = Array.from(this.#root.querySelectorAll(boot.selector))
			if (isBrowserElement(this.#root) && this.#root.matches(boot.selector))
				hosts.unshift(this.#root)
			for (const host of hosts) {
				if (this.destroyed) return
				if (isBrowserElement(host) && this.#nearest(host) === this)
					boot.execute({ trigger: host, registry: this.#context, signal: this.#controller.signal })
			}
		}
	}
}
