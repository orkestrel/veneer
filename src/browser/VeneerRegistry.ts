import type {
	ComponentContext,
	ComponentKey,
	ComponentContract,
	PluginInterface,
	VeneerRegistryEntry,
	VeneerRegistryInterface,
} from './types.js'
import { attempt, isString } from '@orkestrel/contract'
import { VeneerError } from '@src/core'
import { isHTMLElement } from './validators.js'
import { destroyComponent, escapeSelector, matchesDestroyedComponent } from './helpers.js'

/**
 * Shares component identity and factory configuration across views of one document.
 * @example
 * const registry = new VeneerRegistry(document)
 * registry.component(createBootstrapModalPlugin(), element)
 */
export class VeneerRegistry implements VeneerRegistryInterface {
	static #entries = new WeakMap<HTMLElement, Map<string, VeneerRegistryEntry>>()
	static #configured = new WeakSet<ComponentContract>()
	#document: Document

	/**
	 * Creates a view of a document's component storage without booting a scope.
	 * @param document - Document whose component identities are shared.
	 */
	constructor(document: Document) {
		this.#document = document
	}

	/**
	 * Returns the live component of a host in any document, as Bootstrap's `getInstance` does.
	 * @param key - Plugin key and implementation guard.
	 * @param element - Host, or a selector of the global document.
	 * @returns The accepted live component, or undefined.
	 */
	static find<T extends ComponentContract>(
		key: ComponentKey<T>,
		element: string | Element,
	): T | undefined {
		const host = VeneerRegistry.#host(element)
		return host && new VeneerRegistry(host.ownerDocument).component(key, host)
	}

	/**
	 * Returns the live component of a host, or builds one, as Bootstrap's `getOrCreateInstance` does.
	 * @param key - Plugin key and implementation guard.
	 * @param element - Host, or a selector of the global document.
	 * @param config - Options of a constructed component; a live component keeps its own.
	 * @param build - Constructs and registers a component when the host has none.
	 * @returns The live or constructed component.
	 * @throws Thrown when no HTML element matches: VeneerError with code COMPONENT_ELEMENT.
	 */
	static resolve<T extends ComponentContract>(
		key: ComponentKey<T>,
		element: string | Element,
		config: object,
		build: (host: HTMLElement, context: ComponentContext<T>) => NoInfer<T>,
	): T {
		const host = VeneerRegistry.#host(element)
		if (host === undefined)
			throw new VeneerError('No HTML element matches', {
				code: 'COMPONENT_ELEMENT',
				context: { element },
			})
		const registry = new VeneerRegistry(host.ownerDocument)
		const incumbent = registry.component(key, host)
		if (incumbent) return incumbent
		const component = registry.#build(key, host, (context) => build(host, context))
		if (Object.keys(config).length > 0) VeneerRegistry.#configured.add(component)
		return component
	}

	/**
	 * Returns a live component accepted by the plugin's guard, or undefined.
	 * @param key - Plugin key and implementation guard.
	 * @param element - Component host.
	 * @returns The accepted live component, or undefined.
	 */
	component<T extends ComponentContract>(
		key: ComponentKey<T>,
		element: HTMLElement,
	): T | undefined {
		const entry = VeneerRegistry.#entries.get(element)?.get(key.name)
		if (entry === undefined) return undefined
		if (matchesDestroyedComponent(entry.component)) {
			VeneerRegistry.#delete(element, key.name)
			return undefined
		}
		// A component that moved its host to another document answers in both.
		if (entry.document !== this.#document && element.ownerDocument !== this.#document)
			return undefined
		return key.is(entry.component) ? entry.component : undefined
	}

	/**
	 * Returns a frozen context for the plugin's component kind.
	 * @param key - Plugin key and implementation guard.
	 * @returns The context for lookup, ownership, and release.
	 */
	context<T extends ComponentContract>(key: ComponentKey<T>): ComponentContext<T> {
		return Object.freeze<ComponentContext<T>>({
			admits: (element) => element.ownerDocument === this.#document,
			component: (element) => this.component(key, element),
			own: (component) => {
				if (!key.is(component))
					throw new VeneerError('The plugin rejects this component', {
						code: 'REGISTRY_COMPONENT',
						context: { plugin: key.name },
					})
				if (component.element.ownerDocument !== this.#document)
					throw new VeneerError('The component belongs to another document', {
						code: 'REGISTRY_COMPONENT',
						context: { plugin: key.name, element: component.element },
					})
				if (matchesDestroyedComponent(component)) return
				const entries =
					VeneerRegistry.#entries.get(component.element) ?? new Map<string, VeneerRegistryEntry>()
				const incumbent = entries.get(key.name)
				if (
					incumbent &&
					!matchesDestroyedComponent(incumbent.component) &&
					incumbent.component !== component
				)
					throw new VeneerError('A live component holds this plugin and host', {
						code: 'REGISTRY_CONFLICT',
						context: { plugin: key.name, element: component.element },
					})
				entries.set(key.name, {
					component,
					document: this.#document,
				})
				VeneerRegistry.#entries.set(component.element, entries)
			},
			release: (component) => {
				const entries = VeneerRegistry.#entries.get(component.element)
				if (entries?.get(key.name)?.component === component)
					VeneerRegistry.#delete(component.element, key.name)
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
	settle<T extends ComponentContract>(
		plugin: PluginInterface<T>,
		element: HTMLElement,
		options: object,
		build: (context: ComponentContext<T>) => NoInfer<T>,
	): T {
		const incumbent = this.component(plugin, element)
		const explicit = Object.keys(options).length > 0
		if (incumbent && (VeneerRegistry.#configured.has(incumbent) || !explicit)) return incumbent
		if (incumbent) destroyComponent(incumbent)
		// The teardown can return the host to the document it left.
		const registry =
			element.ownerDocument === this.#document ? this : new VeneerRegistry(element.ownerDocument)
		const component = registry.#build(plugin, element, build)
		if (explicit) VeneerRegistry.#configured.add(component)
		return component
	}

	// Ends the component that a failed build left on the host, so the next lookup finds the host free.
	#build<T extends ComponentContract>(
		key: ComponentKey<T>,
		element: HTMLElement,
		build: (context: ComponentContext<T>) => T,
	): T {
		const context = this.context(key)
		const owned = new WeakSet<ComponentContract>()
		try {
			return build(
				Object.freeze<ComponentContext<T>>({
					...context,
					own: (component) => {
						context.own(component)
						owned.add(component)
					},
				}),
			)
		} catch (error) {
			const left = this.component(key, element)
			if (left !== undefined && owned.has(left)) {
				attempt(() => destroyComponent(left))
				context.release(left)
			}
			throw error
		}
	}

	// Bootstrap's `getElement` escapes the IDs of a selector and finds nothing for an empty one.
	static #host(element: string | Element): HTMLElement | undefined {
		const host =
			isString(element) && element !== ''
				? document.querySelector(escapeSelector(element))
				: element
		return isHTMLElement(host) ? host : undefined
	}

	static #delete(element: HTMLElement, name: string): void {
		const entries = VeneerRegistry.#entries.get(element)
		entries?.delete(name)
		if (!entries?.size) VeneerRegistry.#entries.delete(element)
	}
}
