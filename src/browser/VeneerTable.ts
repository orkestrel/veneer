import type { GridFilter, GridInterface, GridOrder } from '@orkestrel/table'
import type {
	TableBindingInterface,
	TableBindingOptions,
	GridExpansion,
} from '@orkestrel/table/browser'
import type {
	BootstrapCollapseInterface,
	ComponentContext,
	VeneerProjectionEntry,
	VeneerCollaborator,
	VeneerTableInterface,
	VeneerTableOptions,
	VeneerTableEventMap,
} from './types.js'
import { matchesTerms } from '@orkestrel/table'
import { createTableBinding } from '@orkestrel/table/browser'
import { attempt, optionalOption, resolveOptions, isRecord } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import { BOOTSTRAP_COLLAPSE_EVENTS, VENEER_TABLE_EVENTS } from './constants.js'
import {
	bindEventMap,
	collectAncestors,
	emitVeneerEvent,
	executeCleanup,
	projectVeneerProperty,
	resolveCollaborator,
	restoreVeneerProperties,
	buildVeneerError,
} from './helpers.js'
import { isHTMLElement, isComponentHooks } from './validators.js'
import { BootstrapCollapse } from './bootstrap/BootstrapCollapse.js'

/** Presents a native table binding with Bootstrap selection, opening detail panels, and cancelable sort notifications. */
export class VeneerTable implements VeneerTableInterface {
	readonly #element: HTMLTableElement
	readonly #document: GridInterface
	readonly #context: ComponentContext<VeneerTableInterface>
	readonly #collapses: ComponentContext<BootstrapCollapseInterface>
	readonly #options: VeneerTableOptions
	readonly #lifetime = new AbortController()
	readonly #panels = new Map<
		HTMLElement,
		VeneerCollaborator<BootstrapCollapseInterface> & { readonly key: string }
	>()
	readonly #hides = new Set<HTMLElement>()
	readonly #unbind: (() => void) | undefined
	readonly #expand = this.#onExpand.bind(this)
	readonly #hidden = this.#onHidden.bind(this)
	readonly #render = this.#onRender.bind(this)
	readonly #sort = this.#onSort.bind(this)
	readonly #error = this.#onError.bind(this)
	// Holds each element's own projections, so a write scans no other row's.
	readonly #projections = new Map<HTMLElement, readonly VeneerProjectionEntry[]>()
	#binding: TableBindingInterface | undefined
	#view:
		| {
				readonly page: number
				readonly filters: readonly GridFilter[]
				readonly orders: readonly GridOrder[]
		  }
		| undefined

	/** Creates a presentation adapter over an explicit borrowed table document.
	 * @param element - The native table.
	 * @param document - The caller-owned document.
	 * @param context - Registry ownership for this component kind.
	 * @param collapses - Collapse registry ownership, which supplies a detail panel's live disclosure or registers the one the adapter constructs.
	 * @param options - Native binding and DOM hooks.
	 */
	constructor(
		element: HTMLTableElement,
		document: GridInterface,
		context: ComponentContext<VeneerTableInterface>,
		collapses: ComponentContext<BootstrapCollapseInterface>,
		options: VeneerTableOptions = {},
	) {
		this.#element = element
		this.#document = document
		this.#context = context
		this.#collapses = collapses
		this.#options = resolveOptions(
			options,
			{
				binding: optionalOption((value): value is TableBindingOptions => isRecord(value)),
				on: optionalOption(isComponentHooks<VeneerTableEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerTable', 'TABLE_OPTIONS') },
		)
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_TABLE_EVENTS, this.#options.on, (fault) =>
				buildVeneerError(fault, 'VeneerTable', 'TABLE_OPTIONS'),
			)
			// The binding renders inside its constructor, so these hooks record the first draw and its errors.
			const hooks = { ...this.#options.binding?.on }
			const draws: Array<true> = []
			const failures: unknown[] = []
			this.#binding = createTableBinding(element, document, {
				...this.#options.binding,
				on: {
					...hooks,
					render: () => {
						draws.push(true)
						hooks.render?.()
					},
					error: (error) => {
						failures.push(error)
						hooks.error?.(error)
					},
				},
			})
			if (this.destroyed) {
				this.#binding.destroy()
				return
			}
			this.#binding.emitter.clear('render')
			if (hooks.render !== undefined) this.#binding.emitter.on('render', hooks.render)
			this.#binding.emitter.clear('error')
			if (hooks.error !== undefined) this.#binding.emitter.on('error', hooks.error)
			this.#binding.emitter.on('sort', this.#sort)
			this.#binding.emitter.on('expand', this.#expand)
			this.#binding.emitter.on('render', this.#render)
			this.#binding.emitter.on('error', this.#error)
			if (draws.length > 0) this.#onRender()
			else this.#project()
			for (const error of failures) this.#onError(error)
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns a fresh snapshot of live controllers for tracked detail panels without constructing any. Includes borrowed and created controllers; empty before tracking and after teardown. The parent destroys only controllers it created; borrowed controllers remain caller-owned. */
	get collapses(): ReadonlyMap<HTMLElement, BootstrapCollapseInterface> {
		return new Map(
			[...this.#panels].flatMap(([panel, { component }]) =>
				component.isDisposed() ? [] : [[panel, component] as const],
			),
		)
	}

	get element(): HTMLTableElement {
		return this.#element
	}
	get document(): GridInterface {
		return this.#document
	}
	get binding(): TableBindingInterface {
		if (this.#binding === undefined)
			throw new VeneerError('The native table binding is initializing', { code: 'TABLE_BINDING' })
		return this.#binding
	}
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases presentation and binding resources while retaining the borrowed document. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			...Array.from(this.#panels.keys(), (panel) => () => this.#release(panel)),
			() => this.#hides.clear(),
			() => this.#binding?.emitter.off('sort', this.#sort),
			() => this.#binding?.emitter.off('expand', this.#expand),
			() => this.#binding?.emitter.off('render', this.#render),
			() => this.#binding?.emitter.off('error', this.#error),
			() => this.#binding?.destroy(),
			() => restoreVeneerProperties(Array.from(this.#projections.values()).flat()),
			() => this.#projections.clear(),
			() => this.#unbind?.(),
			() => this.#context.release(this),
		])
	}

	#project(): void {
		if (this.destroyed) return
		const present = new Set<HTMLElement>()
		const selected = this.#document.selection.keys
		for (const body of this.#element.tBodies)
			for (const row of body.rows) {
				const key = row.getAttribute('data-table-key')
				if (key === null) continue
				this.#paint(row, CLASS_NAMES.bootstrap.components.table.active, selected.has(key), present)
			}
		const scope = this.#options.binding?.scope ?? this.#element
		for (const input of scope.querySelectorAll<HTMLInputElement>(
			'input[type="checkbox"][data-table-select], input[type="checkbox"][data-table-page]',
		)) {
			const table = input.closest('table')
			if (table !== this.#element && !(table === null && input.hasAttribute('data-table-page')))
				continue
			this.#paint(input, CLASS_NAMES.bootstrap.components.form.check.input, true, present)
		}
		const empty = this.#document.count === 0
		for (const part of scope.querySelectorAll<HTMLElement>(
			`[${ATTRIBUTE_NAMES.veneer.table.empty}]`,
		)) {
			if (!this.#ownsEmpty(part)) continue
			present.add(part)
			const states = this.#projections.get(part) ?? []
			this.#projections.set(
				part,
				projectVeneerProperty(states, part, 'hidden', empty ? null : '', 'attribute'),
			)
		}
		for (const [element, states] of this.#projections) {
			if (present.has(element)) continue
			restoreVeneerProperties(states)
			this.#projections.delete(element)
		}
		this.#reveal()
	}

	#ownsEmpty(part: HTMLElement): boolean {
		const table = part.closest('table')
		if (table !== null) return table === this.#element
		if (part.closest('[role="listbox"]') !== null) return false
		return !Array.from(part.parentElement?.children ?? []).some(
			(child) => child.getAttribute('role') === 'listbox',
		)
	}

	// Projects one class token onto an element and records it, so teardown restores the authored class.
	#paint(element: HTMLElement, name: string, active: boolean, present: Set<HTMLElement>): void {
		present.add(element)
		const states = this.#projections.get(element) ?? []
		const value = active ? '' : null
		this.#projections.set(element, projectVeneerProperty(states, element, name, value, 'class'))
	}

	// The binding places each detail row after its keyed row. A panel that arrives with a newly opened
	// row opens through Collapse; a panel whose row left the expansion returns to its authored hidden
	// state, so the binding's retained row opens again from closed. A paged-out open row keeps its
	// open panel.
	#reveal(): void {
		const expansion = this.#document.expansion.keys
		const present = new Map<HTMLElement, string>()
		Array.from(this.#element.tBodies)
			.flatMap((body) => Array.from(body.rows))
			.reduce<string | null>((key, row) => {
				if (row.hasAttribute('data-table-key')) return row.getAttribute('data-table-key')
				if (key === null || !expansion.has(key)) return key
				for (const cell of row.cells)
					for (const panel of cell.children)
						if (
							isHTMLElement(panel) &&
							panel.classList.contains(CLASS_NAMES.bootstrap.components.collapse.base)
						)
							present.set(panel, key)
				return key
			}, null)
		for (const [panel, held] of [...this.#panels])
			if (!present.has(panel) && !expansion.has(held.key)) this.#release(panel)
		for (const [panel, held] of present) {
			if (this.#panels.has(panel) || this.destroyed) continue
			const collaborator = resolveCollaborator(
				panel,
				this.#collapses,
				(context) => new BootstrapCollapse(panel, context, { toggle: false }),
			)
			this.#panels.set(panel, { ...collaborator, key: held })
			if (!collaborator.component.isDisposed()) collaborator.component.show()
		}
	}

	#release(panel: HTMLElement): void {
		const collaborator = this.#panels.get(panel)
		this.#panels.delete(panel)
		this.#hides.delete(panel)
		if (collaborator?.owned && !collaborator.component.isDisposed())
			collaborator.component.dispose()
	}

	// A request that closes a row whose panel is shown stays with Collapse: the request is prevented,
	// each panel of the row hides over its transition, and the last hidden event clears the key so the
	// next render removes the row. A row press while its panel is in transition is refused, as Collapse
	// refuses a toggle there; a page press applies to the other rows and leaves a panel in transition
	// to finish. Records is the page whose detail rows close through this path. A key with no panel in
	// play clears at once, and an opening in the same request applies through the document.
	#onExpand(request: CustomEvent<readonly GridExpansion[]>): void {
		if (this.destroyed || request.defaultPrevented) return
		const collapsed = request.detail.filter((change) => !change.expanded)
		const targets = collapsed.map((change) => this.#collect(change.key))
		if (
			!targets.some((list) =>
				list.some((collapse) => !collapse.isDisposed() && collapse.phase !== 'hidden'),
			)
		)
			return
		request.preventDefault()
		for (const change of request.detail)
			if (change.expanded) this.#document.expansion.expand(change.key)
		for (const [index, change] of collapsed.entries()) {
			const list = targets[index] ?? []
			if (list.every((collapse) => collapse.isDisposed() || collapse.phase === 'hidden')) {
				this.#document.expansion.clear(change.key)
				continue
			}
			if (!list.some((collapse) => !collapse.isDisposed() && collapse.phase === 'shown')) continue
			for (const collapse of list) {
				if (!collapse.isDisposed() && collapse.phase === 'shown') collapse.hide()
				if (collapse.isDisposed() || collapse.phase !== 'hiding') continue
				this.#hides.add(collapse.element)
				collapse.element.addEventListener(BOOTSTRAP_COLLAPSE_EVENTS.hidden, this.#hidden, {
					signal: this.#lifetime.signal,
				})
			}
		}
	}

	#collect(key: string): readonly BootstrapCollapseInterface[] {
		return Array.from(this.#panels.values()).flatMap(({ key: held, component }) =>
			held === key && !component.isDisposed() ? [component] : [],
		)
	}

	#onHidden(event: Event): void {
		const panel = event.target
		if (!isHTMLElement(panel) || !this.#hides.delete(panel)) return
		const collaborator = this.#panels.get(panel)
		if (collaborator === undefined || collaborator.component.isDisposed() || this.destroyed) return
		const { key } = collaborator
		if (this.#collect(key).some((collapse) => collapse.phase !== 'hidden')) return
		this.#document.expansion.clear(key)
	}

	#onRender(): void {
		if (this.destroyed) return
		const next = {
			page: this.#document.pagination.page,
			filters: this.#document.filter.filters(),
			orders: this.#document.sort.orders(),
		}
		const prior = this.#view
		this.#view = next
		this.#project()
		if (!this.destroyed && prior !== undefined && this.#changed(prior, next)) this.#rewind()
		if (!this.destroyed) emitVeneerEvent(this.#element, VENEER_TABLE_EVENTS.render, null, false)
	}

	#changed(
		prior: {
			readonly page: number
			readonly filters: readonly GridFilter[]
			readonly orders: readonly GridOrder[]
		},
		next: {
			readonly page: number
			readonly filters: readonly GridFilter[]
			readonly orders: readonly GridOrder[]
		},
	): boolean {
		return (
			prior.page !== next.page ||
			!matchesTerms(
				prior.orders,
				next.orders,
				(left, right) => left.direction === right.direction,
			) ||
			!matchesTerms(prior.filters, next.filters, (left, right) => {
				if (left.operator !== right.operator) return false
				if (left.operator === 'contains' && right.operator === 'contains')
					return left.text === right.text
				if (left.operator === 'between' && right.operator === 'between')
					return left.minimum === right.minimum && left.maximum === right.maximum
				return (
					left.operator === 'equals' && right.operator === 'equals' && left.value === right.value
				)
			})
		)
	}

	#rewind(): void {
		const owner = this.#element.ownerDocument
		const view = owner.defaultView
		if (view === null) return
		for (const ancestor of collectAncestors(this.#element.parentElement)) {
			if (
				!isHTMLElement(ancestor) ||
				ancestor === owner.documentElement ||
				ancestor === owner.body ||
				ancestor === owner.scrollingElement
			)
				continue
			const { overflowY } = view.getComputedStyle(ancestor)
			if (overflowY !== 'auto' && overflowY !== 'scroll' && overflowY !== 'overlay') continue
			if (ancestor.scrollHeight <= ancestor.clientHeight && ancestor.scrollTop === 0) continue
			if (ancestor.scrollTop !== 0) ancestor.scrollTop = 0
			return
		}
	}

	#onSort(request: CustomEvent<readonly GridOrder[]>): void {
		if (this.destroyed || request.defaultPrevented) return
		if (
			emitVeneerEvent(
				this.#element,
				VENEER_TABLE_EVENTS.sort,
				{ orders: Object.freeze([...request.detail]) },
				true,
			).defaultPrevented ||
			this.destroyed
		)
			request.preventDefault()
	}

	#onError(error: unknown): void {
		if (!this.destroyed) emitVeneerEvent(this.#element, VENEER_TABLE_EVENTS.error, { error }, false)
	}
}
