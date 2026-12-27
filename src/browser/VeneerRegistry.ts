import type {
	ComponentContext,
	ComponentInterface,
	PluginInterface,
	VeneerRegistryInterface,
} from './types.js'
import { VeneerError } from '@src/core'

/**
 * Shares component identity and factory configuration across views of one document.
 * @example
 * const registry = new VeneerRegistry(document)
 * registry.component(createBootstrapModalPlugin(), element)
 */
export class VeneerRegistry implements VeneerRegistryInterface {
	static #registries = new WeakMap<
		Document,
		WeakMap<HTMLElement, Map<string, ComponentInterface>>
	>()
	static #configured = new WeakSet<ComponentInterface>()
	#entries: WeakMap<HTMLElement, Map<string, ComponentInterface>>
	#document: Document

	/**
	 * Creates a view of a document's component storage without booting a scope.
	 * @param document - Document whose component identities are shared.
	 */
	constructor(document: Document) {
		this.#document = document
		this.#entries = VeneerRegistry.#registries.get(document) ?? new WeakMap()
		VeneerRegistry.#registries.set(document, this.#entries)
	}

	/**
	 * Returns a live component accepted by the plugin's guard, or undefined.
	 * @param plugin - Plugin key and implementation guard.
	 * @param element - Component host.
	 * @returns The accepted live component, or undefined.
	 */
	component<T extends ComponentInterface>(
		plugin: PluginInterface<T>,
		element: HTMLElement,
	): T | undefined {
		const component = this.#entries.get(element)?.get(plugin.name)
		if (component?.destroyed) {
			const entries = this.#entries.get(element)
			entries?.delete(plugin.name)
			if (!entries?.size) this.#entries.delete(element)
			return undefined
		}
		return plugin.is(component) ? component : undefined
	}

	/**
	 * Returns a frozen context for the plugin's component kind.
	 * @param plugin - Plugin key and implementation guard.
	 * @returns The context for lookup, ownership, and release.
	 */
	context<T extends ComponentInterface>(plugin: PluginInterface<T>): ComponentContext<T> {
		return Object.freeze<ComponentContext<T>>({
			admits: (element) => element.ownerDocument === this.#document,
			component: (element) => this.component(plugin, element),
			own: (component) => {
				if (!plugin.is(component))
					throw new VeneerError('The plugin rejects this component', {
						code: 'REGISTRY_COMPONENT',
						context: { plugin: plugin.name },
					})
				if (component.element.ownerDocument !== this.#document)
					throw new VeneerError('The component belongs to another document', {
						code: 'REGISTRY_COMPONENT',
						context: { plugin: plugin.name, element: component.element },
					})
				if (component.destroyed) return
				const entries =
					this.#entries.get(component.element) ?? new Map<string, ComponentInterface>()
				const existing = entries.get(plugin.name)
				if (existing && !existing.destroyed && existing !== component)
					throw new VeneerError('A live component holds this plugin and host', {
						code: 'REGISTRY_CONFLICT',
						context: { plugin: plugin.name, element: component.element },
					})
				entries.set(plugin.name, component)
				this.#entries.set(component.element, entries)
			},
			release: (component) => {
				const entries = this.#entries.get(component.element)
				if (entries?.get(plugin.name) !== component) return
				entries.delete(plugin.name)
				if (!entries.size) this.#entries.delete(component.element)
			},
		})
	}

	/**
	 * Retains a live component or replaces markup configuration when explicit options first arrive.
	 * @param plugin - Plugin key and implementation guard.
	 * @param element - Component host.
	 * @param options - Explicit options; an empty record retains the live component.
	 * @param build - Constructs and registers a component when no configured component is retained.
	 * @returns The retained or constructed component.
	 */
	settle<T extends ComponentInterface>(
		plugin: PluginInterface<T>,
		element: HTMLElement,
		options: object,
		build: (context: ComponentContext<T>) => NoInfer<T>,
	): T {
		const existing = this.component(plugin, element)
		const explicit = Object.keys(options).length > 0
		if (existing && (VeneerRegistry.#configured.has(existing) || !explicit)) return existing
		existing?.destroy()
		const component = build(this.context(plugin))
		if (explicit) VeneerRegistry.#configured.add(component)
		return component
	}
}
