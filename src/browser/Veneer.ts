import type {
	ComponentContext,
	ComponentKey,
	ComponentContract,
	VeneerInterface,
	VeneerOptions,
	PluginInterface,
	VeneerRegistryInterface,
} from './types.js'
import { attempt } from '@orkestrel/contract'
import { VeneerError } from '@src/core'
import { VeneerRegistry } from './VeneerRegistry.js'
import {
	collectAncestors,
	destroyComponent,
	matchesDestroyedComponent,
	resolvePlugins,
} from './helpers.js'
import { isHTMLElement, isRealmDocument, isRealmElement, isRealmNode } from './validators.js'

/**
 * Owns a boot scope, its components, and capture-phase plugin routing.
 * @example
 * const veneer = new Veneer(document)
 * veneer.destroy()
 */
export class Veneer implements VeneerInterface {
	static #scopes = new WeakMap<Document | HTMLElement, Veneer>()
	static #listeners = new WeakMap<Document, Map<string, ReadonlySet<Veneer>>>()
	#root: Document | HTMLElement
	#document: Document
	#plugins: readonly PluginInterface[]
	#lifetime = new AbortController()
	#owned = new Map<ComponentContract, ComponentKey<ComponentContract>>()
	#registry: VeneerRegistryInterface
	#scoped: VeneerRegistryInterface

	/**
	 * Creates a scope over an unbooted root with the supplied plugins.
	 * @param root - Document or subtree whose interactions this scope owns. Default: document.
	 * @param options - Plugins of the scope. Default: none.
	 * @throws Thrown when the root has a live scope: VeneerError with code VENEER_ROOT.
	 */
	constructor(root: Document | HTMLElement = document, options: VeneerOptions = {}) {
		const incumbent = Veneer.#scopes.get(root)
		if (incumbent && !incumbent.destroyed)
			throw new VeneerError('The root has a live scope', { code: 'VENEER_ROOT', context: { root } })
		this.#root = root
		this.#document = isRealmDocument(root) ? root : root.ownerDocument
		this.#plugins = resolvePlugins(options.plugins ?? [])
		const store = new VeneerRegistry(this.#document)
		this.#registry = Object.freeze<VeneerRegistryInterface>({
			component: (key, element) => store.component(key, element),
			context: (key) => this.#componentContext(store.context(key), key),
			settle: (plugin, element, config, build) => {
				this.#requireLive()
				return store.settle(plugin, element, config, (context) =>
					build(this.#componentContext(context, plugin)),
				)
			},
		})
		this.#scoped = Object.freeze<VeneerRegistryInterface>({
			...this.#registry,
			component: (key, element) =>
				this.#nearest(element) === this ? store.component(key, element) : undefined,
			context: (key) =>
				Object.freeze({
					...this.#registry.context(key),
					component: (element: HTMLElement) => this.#scoped.component(key, element),
				}),
		})
		Veneer.#scopes.set(root, this)
		try {
			const events = new Set(
				this.#plugins.flatMap((plugin) => plugin.routes.map((route) => route.event)),
			)
			if (events.size) {
				const listeners =
					Veneer.#listeners.get(this.#document) ?? new Map<string, ReadonlySet<Veneer>>()
				for (const name of events) {
					const scopes = listeners.get(name)
					if (!scopes) this.#document.addEventListener(name, Veneer.#dispatch, true)
					listeners.set(name, new Set([...(scopes ?? []), this]))
				}
				Veneer.#listeners.set(this.#document, listeners)
			}
			for (const name of new Set(this.#plugins.flatMap((plugin) => plugin.dismiss?.events ?? [])))
				this.#document.addEventListener(name, (event) => this.#dismiss(event), {
					signal: this.#lifetime.signal,
				})
			if (this.#plugins.some((plugin) => plugin.boot)) {
				if (this.#document.readyState === 'complete') this.#boot(root)
				else
					this.#document.defaultView?.addEventListener('load', () => this.#boot(root), {
						once: true,
						signal: this.#lifetime.signal,
					})
			}
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the root whose data API this scope serves. */
	get root(): Document | HTMLElement {
		return this.#root
	}
	/** Reports whether teardown has aborted this scope's listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/**
	 * Returns the live scope for a root, creating it with the plugins when absent.
	 * @param root - Root to boot.
	 * @param options - Plugins used only when creating a scope. Default: none.
	 * @returns The unique live scope for this root.
	 */
	static resolve(root: Document | HTMLElement, options: VeneerOptions = {}): VeneerInterface {
		const incumbent = Veneer.#scopes.get(root)
		return incumbent && !incumbent.destroyed ? incumbent : new Veneer(root, options)
	}

	/**
	 * Boots the plugins on hosts that entered the root after the scope booted.
	 * @param element - Element that holds the added hosts, or is one.
	 * @throws Thrown after teardown: VeneerError with code VENEER_DESTROYED.
	 */
	start(element: Element): void {
		this.#requireLive()
		this.#boot(element)
	}

	/**
	 * Destroys the owned components on an element and inside it, and leaves the scope live.
	 * @param element - Element that holds the hosts, or is one.
	 * @throws Thrown when component teardown fails: VeneerError with code VENEER_DESTROY and context containing errors.
	 */
	stop(element: Element): void {
		this.#release([...this.#owned].filter(([component]) => element.contains(component.element)))
	}

	/**
	 * Destroys owned components and removes listeners even when a component teardown throws.
	 * @throws Thrown when component teardown fails: VeneerError with code VENEER_DESTROY and context containing errors.
	 */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		const listeners = Veneer.#listeners.get(this.#document)
		for (const [name, scopes] of listeners ?? []) {
			if (!scopes.has(this)) continue
			const others = new Set([...scopes].filter((scope) => scope !== this))
			if (others.size) listeners?.set(name, others)
			else {
				this.#document.removeEventListener(name, Veneer.#dispatch, true)
				listeners?.delete(name)
			}
		}
		if (!listeners?.size) Veneer.#listeners.delete(this.#document)
		if (Veneer.#scopes.get(this.#root) === this) Veneer.#scopes.delete(this.#root)
		this.#release([...this.#owned])
	}

	// Tears each component down whatever the others throw, and reports every failure in one error.
	#release(owned: ReadonlyArray<[ComponentContract, ComponentKey<ComponentContract>]>): void {
		const errors: unknown[] = []
		for (const [component, key] of owned) {
			if (!matchesDestroyedComponent(component)) {
				const result = attempt(() => destroyComponent(component))
				if (!result.success) errors.push(result.error)
			}
			this.#registry.context(key).release(component)
		}
		if (errors.length)
			throw new VeneerError('Component teardown failed', {
				code: 'VENEER_DESTROY',
				context: { errors },
			})
	}

	#componentContext<T extends ComponentContract>(
		context: ComponentContext<T>,
		key: ComponentKey<T>,
	): ComponentContext<T> {
		return Object.freeze<ComponentContext<T>>({
			admits: (element) => !this.destroyed && this.#nearest(element) === this,
			component: (element) => context.component(element),
			own: (component) => {
				this.#requireLive()
				context.own(component)
				if (this.destroyed) context.release(component)
				this.#requireLive()
				if (matchesDestroyedComponent(component)) return
				this.#owned.set(component, key)
			},
			release: (component) => {
				context.release(component)
				this.#owned.delete(component)
			},
		})
	}

	#requireLive(): void {
		if (this.destroyed)
			throw new VeneerError('The scope is destroyed', {
				code: 'VENEER_DESTROYED',
				context: { root: this.#root },
			})
	}

	#report(error: unknown): void {
		;(this.#document.defaultView ?? window).reportError(error)
	}

	#nearest(element: Element): Veneer | undefined {
		for (const ancestor of collectAncestors(element)) {
			const scope = isHTMLElement(ancestor) ? Veneer.#scopeFor(ancestor) : undefined
			if (scope) return scope
		}
		return Veneer.#scopeFor(element.ownerDocument)
	}

	// A root inside a shadow tree or in another document serves nothing; it is read at lookup because a root can move after construction.
	static #scopeFor(root: Document | HTMLElement): Veneer | undefined {
		const scope = Veneer.#scopes.get(root)
		return scope &&
			!scope.destroyed &&
			(root.ownerDocument ?? root) === scope.#document &&
			Node.prototype.getRootNode.call(root) ===
				Node.prototype.getRootNode.call(root, { composed: true })
			? scope
			: undefined
	}

	static #dispatch(event: Event): void {
		if (!isRealmDocument(event.currentTarget)) return
		const target = isRealmElement(event.target)
			? event.target
			: isRealmNode(event.target)
				? event.target.parentElement
				: undefined
		if (!target) return
		const path = event.composedPath().filter(isRealmElement)
		const owners = new Map<Element, Veneer | undefined>()
		path.reduceRight<Veneer | undefined>((outer, element) => {
			const scope = (isHTMLElement(element) ? Veneer.#scopeFor(element) : undefined) ?? outer
			owners.set(element, scope)
			return scope
		}, Veneer.#scopeFor(event.currentTarget))
		const scopes = [...new Set(path.map((element) => owners.get(element)))].filter(
			(scope) => scope !== undefined,
		)
		// Fix every match before route callbacks or error reports can change markers or scopes.
		const admissions = scopes
			.flatMap((scope) =>
				scope.#plugins.flatMap((plugin) =>
					plugin.routes
						.filter((route) => route.event === event.type)
						.map((route) => ({
							scope,
							route,
							match: attempt(() => target.closest(route.selector)),
						})),
				),
			)
			.filter(
				({ scope, match }) =>
					!match.success || (match.value !== null && owners.get(match.value) === scope),
			)
		for (const { scope, route, match } of admissions) {
			if (Veneer.#scopeFor(scope.#root) !== scope) continue
			if (!match.success) {
				scope.#report(match.error)
				continue
			}
			const trigger = match.value
			if (!trigger) continue
			const result = attempt(() =>
				route.execute({
					trigger,
					event,
					registry: scope.#registry,
					signal: scope.#lifetime.signal,
				}),
			)
			if (!result.success) scope.#report(result.error)
		}
	}

	#dismiss(event: Event): void {
		for (const plugin of this.#plugins) {
			if (Veneer.#scopeFor(this.#root) !== this) return
			const dismiss = plugin.dismiss
			if (!dismiss?.events.includes(event.type)) continue
			const result = attempt(() => dismiss.execute(event, this.#scoped))
			if (!result.success) this.#report(result.error)
		}
	}

	#boot(root: Document | Element): void {
		for (const plugin of this.#plugins) {
			if (this.destroyed) return
			const boot = plugin.boot
			if (!boot) continue
			const matches = attempt(() => {
				const triggers = Array.from(root.querySelectorAll(boot.selector))
				if (isRealmElement(root) && root.matches(boot.selector)) triggers.unshift(root)
				return triggers
			})
			if (!matches.success) {
				this.#report(matches.error)
				continue
			}
			for (const trigger of matches.value) {
				if (this.destroyed) return
				if (this.#nearest(trigger) !== this) continue
				const result = attempt(() =>
					boot.execute({ trigger, registry: this.#registry, signal: this.#lifetime.signal }),
				)
				if (!result.success) this.#report(result.error)
			}
		}
	}
}
