import type {
	ComponentContext,
	EngineProjection,
	VeneerTreeEntry,
	VeneerTreeInterface,
	VeneerTreeOptions,
	VeneerTreeRequest,
} from './types.js'
import { attempt } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import { VENEER_TREE_EVENTS, VENEER_TREE_SETTLE } from './constants.js'
import {
	bindEventMap,
	computeFolding,
	emitEngineEvent,
	isVisible,
	projectEngineProperty,
	readTreeEntries,
	restoreEngineProperties,
} from './helpers.js'
import { isBrowserElement, isRealmElement } from './validators.js'

/** Owns flat tree disclosure, roving focus, typeahead, and abortable lazy children. */
export class VeneerTree implements VeneerTreeInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerTreeInterface>
	#lifetime = new AbortController()
	#projections: readonly EngineProjection[] = []
	#entries: readonly VeneerTreeEntry[] = []
	// Retains the engine's chosen tab stop; DOM markers and platform focus do not record that choice after external writes.
	#active: HTMLElement | undefined
	#requests = new Map<HTMLElement, AbortController>()
	#children: readonly HTMLElement[] = []
	#observer: MutationObserver | undefined
	#unbind: (() => void) | undefined
	#prefix = ''
	#typed = 0

	/**
	 * Adopts direct tree rows and binds navigation without selecting a row.
	 * @param element - Named role=tree host containing flat role=treeitem rows.
	 * @param context - Component registry ownership.
	 * @param options - Lazy child event hooks.
	 * @throws Thrown for invalid hierarchy; partial projections are restored.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerTreeInterface>,
		options: VeneerTreeOptions = {},
	) {
		if (element.getAttribute('role') !== 'tree')
			throw new VeneerError('TREE_ANATOMY', 'The tree host requires its tree role')
		readTreeEntries(element)
		const resolved = Object.freeze({ ...options })
		this.#element = element
		this.#context = context
		try {
			context.own(this)
			this.#unbind = bindEventMap(element, VENEER_TREE_EVENTS, resolved.on)
			this.refresh()
			const settings = { signal: this.#lifetime.signal }
			element.addEventListener('keydown', (event) => this.#keyboard(event), settings)
			element.addEventListener('click', (event) => this.#click(event), settings)
			element.addEventListener(
				'focusin',
				(event) => {
					const node = this.#target(event)
					if (node && this.#available(node)) this.#mark(node)
				},
				settings,
			)
			const realm = element.ownerDocument.defaultView ?? window
			this.#observer = new realm.MutationObserver(() => {
				const result = attempt(() => this.refresh())
				if (!result.success && !this.destroyed)
					emitEngineEvent(
						element,
						VENEER_TREE_EVENTS.error,
						{ node: element, error: result.error },
						false,
					)
			})
			this.#observer.observe(element, { childList: true })
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the flat tree host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Returns the tree's tab stop independently of selected or current state. */
	get active(): HTMLElement | undefined {
		return this.#active
	}

	/** Reconciles the authored hierarchy and the visible tab stop without stealing outside focus. */
	refresh(): void {
		if (this.destroyed) return
		const entries = readTreeEntries(this.#element)
		const removed = this.#entries.filter(
			({ node }) => !entries.some((entry) => entry.node === node),
		)
		for (const { node } of removed) {
			this.#abort(node)
			const projections = this.#projections.filter((projection) => projection.element === node)
			restoreEngineProperties(projections)
			this.#projections = this.#projections.filter((projection) => projection.element !== node)
		}
		const prior = this.#entries.find(({ node }) => node === this.#active)
		const focused = this.#element.contains(this.#element.ownerDocument.activeElement)
		this.#entries = entries
		const groups = new Map<HTMLElement | undefined, readonly VeneerTreeEntry[]>()
		for (const entry of entries)
			groups.set(entry.parent, [...(groups.get(entry.parent) ?? []), entry])
		for (const siblings of groups.values()) {
			for (const [index, { node, level }] of siblings.entries()) {
				this.#set(node, 'aria-level', String(level))
				this.#set(node, 'aria-setsize', String(siblings.length))
				this.#set(node, 'aria-posinset', String(index + 1))
				if (groups.has(node) || node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.lazy))
					this.#set(
						node,
						'aria-expanded',
						node.getAttribute('aria-expanded') === 'true' ? 'true' : 'false',
					)
				else this.#set(node, 'aria-expanded', null)
			}
		}
		for (const { node, parent } of entries) {
			const hidden =
				parent !== undefined && (parent.hidden || parent.getAttribute('aria-expanded') !== 'true')
			this.#set(node, 'hidden', hidden ? '' : null)
			if (hidden) this.#abort(node)
		}
		const visible = this.#visible()
		const next = visible.includes(this.#active ?? this.#element)
			? this.#active
			: (visible.find((node) => node === prior?.parent) ?? visible[0])
		this.#mark(next)
		if (focused && next && this.#element.ownerDocument.activeElement !== next) next.focus()
	}

	/**
	 * Focuses a visible row without changing selection or current state.
	 * @param node - Direct tree row.
	 * @returns True if focus was admitted; false otherwise.
	 */
	activate(node: HTMLElement): boolean {
		if (!this.#available(node)) return false
		this.#mark(node)
		node.focus()
		return !this.destroyed && this.#active === node
	}

	/**
	 * Expands a parent or dispatches its abortable child request.
	 * @param node - Direct parent row.
	 * @returns True if expansion or a request started; false otherwise.
	 */
	expand(node: HTMLElement): boolean {
		if (
			!this.#available(node) ||
			node.getAttribute('aria-disabled') === 'true' ||
			!node.hasAttribute('aria-expanded') ||
			node.getAttribute('aria-expanded') === 'true' ||
			this.#requests.has(node)
		)
			return false
		if (node.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.lazy)) return this.#request(node)
		this.#set(node, 'aria-expanded', 'true')
		this.refresh()
		return true
	}

	/**
	 * Collapses a branch and aborts its outstanding child requests.
	 * @param node - Direct parent row.
	 * @returns True if disclosure or pending work changed; false otherwise.
	 */
	collapse(node: HTMLElement): boolean {
		if (
			this.destroyed ||
			!this.#entries.some((entry) => entry.node === node) ||
			(node.getAttribute('aria-expanded') !== 'true' && !this.#requests.has(node))
		)
			return false
		this.#abort(node)
		this.#set(node, 'aria-expanded', 'false')
		const index = this.#entries.findIndex((entry) => entry.node === node)
		const branch = this.#entries[index]
		if (branch) {
			for (const entry of this.#entries.slice(index + 1)) {
				if (entry.level <= branch.level) break
				this.#abort(entry.node)
				if (entry.node === this.#active) this.#mark(node)
			}
		}
		this.refresh()
		return true
	}

	/** Releases requests, listeners, the observer, registry ownership, and still-owned projections. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const node of this.#requests.keys()) this.#abort(node)
		this.#observer?.disconnect()
		this.#unbind?.()
		for (const child of this.#children) if (child.parentElement === this.#element) child.remove()
		this.#children = []
		restoreEngineProperties(this.#projections)
		this.#projections = []
		this.#entries = []
		this.#active = undefined
		this.#context.release(this)
	}

	#set(node: HTMLElement, name: string, value: string | null): void {
		if (!this.destroyed && node.getAttribute(name) !== value)
			this.#projections = projectEngineProperty(this.#projections, node, name, value, 'attribute')
	}

	#visible(): readonly HTMLElement[] {
		const rendered = isVisible(this.#element)
		return this.#entries
			.filter(({ node }) => !node.hidden && (!rendered || isVisible(node)))
			.map(({ node }) => node)
	}

	#available(node: HTMLElement): boolean {
		return (
			!this.destroyed &&
			this.#element.isConnected &&
			node.parentElement === this.#element &&
			this.#element.getAttribute('aria-disabled') !== 'true' &&
			this.#visible().includes(node) &&
			isVisible(node)
		)
	}

	#mark(node: HTMLElement | undefined): void {
		this.#active = node
		for (const entry of this.#entries) {
			this.#set(entry.node, 'tabindex', entry.node === node ? '0' : '-1')
			this.#set(entry.node, ATTRIBUTE_NAMES.veneer.tree.active, entry.node === node ? '' : null)
		}
		this.#set(this.#element, 'tabindex', node ? null : '0')
	}

	#target(event: Event): HTMLElement | undefined {
		const target = event.target
		return isBrowserElement(target) &&
			target.parentElement === this.#element &&
			this.#entries.some(({ node }) => node === target)
			? target
			: undefined
	}

	#keyboard(event: KeyboardEvent): void {
		const node = this.#target(event)
		if (
			!node ||
			!this.#available(node) ||
			event.isComposing ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			(event.shiftKey && event.key !== '*')
		)
			return
		const visible = this.#visible()
		if (
			!['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowRight', 'ArrowLeft', '*', 'Enter'].includes(
				event.key,
			)
		) {
			if (event.key.length !== 1 || event.key === ' ') return
			this.#type(event.key, node)
			event.preventDefault()
			return
		}
		const next = this.#navigate(event.key, node, visible)
		this.#prefix = ''
		event.preventDefault()
		if (next) this.activate(next)
	}

	#navigate(
		key: string,
		node: HTMLElement,
		visible: readonly HTMLElement[],
	): HTMLElement | undefined {
		const index = visible.indexOf(node)
		const entry = this.#entries.find((candidate) => candidate.node === node)
		switch (key) {
			case 'ArrowDown':
				return visible[index + 1]
			case 'ArrowUp':
				return visible[index - 1]
			case 'Home':
				return visible[0]
			case 'End':
				return visible.at(-1)
			case 'ArrowRight':
				if (node.getAttribute('aria-expanded') === 'true')
					return this.#entries.find(
						(candidate) => candidate.parent === node && visible.includes(candidate.node),
					)?.node
				this.expand(node)
				break
			case 'ArrowLeft':
				if (node.getAttribute('aria-expanded') === 'true' || this.#requests.has(node))
					this.collapse(node)
				else return entry?.parent
				break
			case '*':
				for (const sibling of this.#entries)
					if (sibling.parent === entry?.parent) this.expand(sibling.node)
				break
			case 'Enter':
				if (node.getAttribute('aria-disabled') !== 'true') node.click()
				break
		}
		return undefined
	}

	#type(key: string, node: HTMLElement): void {
		const time = performance.now()
		const letter = computeFolding(key).text
		this.#prefix = time - this.#typed > VENEER_TREE_SETTLE ? letter : this.#prefix + letter
		this.#typed = time
		const repeated = [...this.#prefix].every((character) => character === letter)
		const prefix = repeated ? letter : this.#prefix
		const visible = this.#visible()
		const start = visible.indexOf(node) + (repeated ? 1 : 0)
		const ordered = [...visible.slice(start), ...visible.slice(0, start)]
		const match = ordered.find((candidate) =>
			computeFolding(
				(candidate.getAttribute('aria-label') ?? candidate.textContent).trim(),
			).text.startsWith(prefix),
		)
		if (match) this.activate(match)
	}

	#click(event: MouseEvent): void {
		const target = event.target
		const node = isRealmElement(target) ? target.closest('[role="treeitem"]') : undefined
		if (!isBrowserElement(node) || !this.#available(node)) return
		if (node.getAttribute('aria-disabled') === 'true') {
			event.preventDefault()
			return
		}
		this.activate(node)
		if (node.hasAttribute('aria-expanded')) {
			if (node.getAttribute('aria-expanded') === 'true' || this.#requests.has(node))
				this.collapse(node)
			else this.expand(node)
		}
	}

	#request(node: HTMLElement): boolean {
		const controller = new AbortController()
		this.#requests.set(node, controller)
		this.#set(node, 'aria-busy', 'true')
		const response = new AbortController()
		const request: VeneerTreeRequest = Object.freeze({
			node,
			signal: controller.signal,
			respond: (children: readonly HTMLElement[] | Promise<readonly HTMLElement[]>) => {
				if (response.signal.aborted) return
				response.abort()
				void this.#load(node, controller, children)
			},
		})
		const event = emitEngineEvent(this.#element, VENEER_TREE_EVENTS.request, request, true)
		const supplied = response.signal.aborted
		response.abort()
		if (event.defaultPrevented || !supplied || this.destroyed || !this.#available(node)) {
			this.#abort(node)
			return false
		}
		return true
	}

	async #load(
		node: HTMLElement,
		controller: AbortController,
		pending: readonly HTMLElement[] | Promise<readonly HTMLElement[]>,
	): Promise<void> {
		try {
			const children = await pending
			if (controller.signal.aborted || this.destroyed || !this.#available(node)) return
			if (
				new Set(children).size !== children.length ||
				children.some(
					(child) =>
						!isBrowserElement(child) ||
						child.parentNode !== null ||
						child.ownerDocument !== node.ownerDocument ||
						child.getAttribute('role') !== 'treeitem' ||
						child.querySelector('[role="treeitem"]') !== null,
				)
			)
				throw new VeneerError(
					'TREE_CHILDREN',
					'Lazy children must be unique detached tree rows from the same document',
				)
			const level = this.#entries.find((entry) => entry.node === node)?.level
			if (level === undefined) return
			for (const child of children) this.#set(child, 'aria-level', String(level + 1))
			this.#children = [...this.#children, ...children]
			node.after(...children)
			if (controller.signal.aborted || this.destroyed) {
				for (const child of children) if (child.parentElement === this.#element) child.remove()
				this.#children = this.#children.filter((child) => !children.includes(child))
				const projections = this.#projections.filter((projection) =>
					children.includes(projection.element),
				)
				restoreEngineProperties(projections)
				this.#projections = this.#projections.filter(
					(projection) => !children.includes(projection.element),
				)
				this.refresh()
				return
			}
			this.#set(node, ATTRIBUTE_NAMES.veneer.tree.lazy, null)
			this.#set(node, 'aria-expanded', children.length ? 'true' : null)
			this.#requests.delete(node)
			this.#set(node, 'aria-busy', null)
			this.refresh()
			if (!this.destroyed)
				emitEngineEvent(
					this.#element,
					VENEER_TREE_EVENTS.load,
					{ node, children: Object.freeze([...children]) },
					false,
				)
		} catch (error) {
			if (!controller.signal.aborted && !this.destroyed) {
				this.#requests.delete(node)
				this.#set(node, 'aria-busy', null)
				emitEngineEvent(this.#element, VENEER_TREE_EVENTS.error, { node, error }, false)
			}
		} finally {
			if (this.#requests.get(node) === controller) this.#abort(node)
		}
	}

	#abort(node: HTMLElement): void {
		const controller = this.#requests.get(node)
		this.#requests.delete(node)
		this.#set(node, 'aria-busy', null)
		controller?.abort()
	}
}
