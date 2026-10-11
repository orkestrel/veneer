import type { TableInterface, TableOrder } from '@orkestrel/table'
import type { TableBindingInterface } from '@orkestrel/table/browser'
import type {
	ComponentContext,
	VeneerClassState,
	VeneerTableInterface,
	VeneerTableOptions,
} from './types.js'
import { createTableBinding } from '@orkestrel/table/browser'
import { VeneerError } from '../core/errors.js'
import { TABLE_DEFAULTS, TABLE_EVENTS } from './constants.js'
import { bindEventMap, emitEvent, projectVeneerClasses, restoreVeneerClasses } from './helpers.js'

/** Presents a native table binding with Bootstrap selection and cancelable sort notifications. */
export class VeneerTable implements VeneerTableInterface {
	readonly #element: HTMLTableElement
	readonly #document: TableInterface
	readonly #context: ComponentContext<VeneerTable>
	readonly #options: VeneerTableOptions
	readonly #lifetime = new AbortController()
	readonly #classes = new Map<Element, VeneerClassState>()
	readonly #unbind: () => void
	readonly #render = this.#onRender.bind(this)
	readonly #sort = this.#onSort.bind(this)
	readonly #error = this.#onError.bind(this)
	#binding: TableBindingInterface | undefined

	/** Creates a presentation adapter over an explicit borrowed table document.
	 * @param element - The native table.
	 * @param document - The caller-owned document.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Native binding and DOM hooks.
	 */
	constructor(
		element: HTMLTableElement,
		document: TableInterface,
		context: ComponentContext<VeneerTable>,
		options: VeneerTableOptions = TABLE_DEFAULTS,
	) {
		this.#element = element
		this.#document = document
		this.#context = context
		this.#options = { ...options }
		this.#unbind = bindEventMap(element, TABLE_EVENTS, options.on)
		try {
			context.own(this)
			this.#binding = createTableBinding(element, document, options.binding)
			if (this.destroyed) {
				this.#binding.destroy()
				return
			}
			this.#binding.emitter.on('sort', this.#sort)
			this.#binding.emitter.on('render', this.#render)
			this.#binding.emitter.on('error', this.#error)
			this.#project()
		} catch (error) {
			this.destroy()
			throw error
		}
	}

	get element(): HTMLTableElement {
		return this.#element
	}
	get document(): TableInterface {
		return this.#document
	}
	get binding(): TableBindingInterface {
		if (this.#binding === undefined)
			throw new VeneerError('REGISTRY_COMPONENT', 'The native table binding is initializing')
		return this.#binding
	}
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases presentation and binding resources while retaining the borrowed document. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#binding?.emitter.off('sort', this.#sort)
		this.#binding?.emitter.off('render', this.#render)
		this.#binding?.emitter.off('error', this.#error)
		this.#binding?.destroy()
		for (const [element, state] of this.#classes) restoreVeneerClasses(element, state)
		this.#classes.clear()
		this.#unbind()
		this.#context.release(this)
	}

	#project(): void {
		if (this.destroyed) return
		const present = new Set<Element>()
		for (const body of this.#element.tBodies)
			for (const row of body.rows) {
				const key = row.getAttribute('data-table-key')
				if (key === null) continue
				present.add(row)
				this.#classes.set(
					row,
					projectVeneerClasses(
						row,
						{ 'table-active': this.#document.selection.keys.has(key) },
						this.#classes.get(row),
					),
				)
			}
		const scope = this.#options.binding?.scope ?? this.#element
		for (const input of scope.querySelectorAll(
			'input[type="checkbox"][data-table-select], input[type="checkbox"][data-table-page]',
		)) {
			const table = input.closest('table')
			if (table !== this.#element && !(table === null && input.hasAttribute('data-table-page')))
				continue
			present.add(input)
			this.#classes.set(
				input,
				projectVeneerClasses(input, { 'form-check-input': true }, this.#classes.get(input)),
			)
		}
		for (const [element, state] of this.#classes)
			if (!present.has(element)) {
				restoreVeneerClasses(element, state)
				this.#classes.delete(element)
			}
	}

	#onRender(): void {
		if (this.destroyed) return
		this.#project()
		if (!this.destroyed) emitEvent(this.#element, TABLE_EVENTS.render)
	}

	#onSort(request: CustomEvent<readonly TableOrder[]>): void {
		if (this.destroyed || request.defaultPrevented) return
		if (
			emitEvent(this.#element, TABLE_EVENTS.sort, request.detail).defaultPrevented ||
			this.destroyed
		)
			request.preventDefault()
	}

	#onError(error: unknown): void {
		if (!this.destroyed) emitEvent(this.#element, TABLE_EVENTS.error, { error })
	}
}
