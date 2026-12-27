import type {
	VeneerAutocompleteInterface,
	ComponentContext,
	VeneerComponentInterface,
	VeneerListboxQuery,
} from '@src/browser'
import { createVeneerAutocomplete, computeMatch } from '@src/browser'
import { delayAnswer, describeMatches } from '../helpers.js'

/** Answers the searches of one suggestion field from a sample source inside its host; it fetches nothing. */
export class Remote implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #context: ComponentContext<Remote>
	readonly #lifetime = new AbortController()
	// The texts whose first search failed, on a host that shows a failure.
	readonly #failed = new Set<string>()
	#autocomplete: VeneerAutocompleteInterface | undefined

	/** Binds the sample source to the field's query event, and Retry to the field.
	 * @param element - The `data-vn-autocomplete` host that holds a template of options.
	 * @param context - Registry ownership.
	 */
	constructor(element: HTMLElement, context: ComponentContext<Remote>) {
		this.#element = element
		this.#context = context
		context.own(this)
		try {
			const nouns = element.dataset.remoteSuggestions || 'result,results'
			this.#autocomplete = createVeneerAutocomplete(element, {
				describe: (count, query, barred) => describeMatches(nouns, count, query, barred),
				on: { query: (event) => this.#query(event.detail) },
			})
			element
				.querySelector('[data-remote-retry]')
				?.addEventListener('click', () => this.#autocomplete?.choices?.retry(), {
					signal: this.#lifetime.signal,
				})
		} catch (error) {
			this.destroy()
			throw error
		}
	}

	/** Returns the field's host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the field has released its source. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Cancels the running search, releases the field, and empties it and its list. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		const field = this.#autocomplete
		field?.destroy()
		field?.listbox.replaceChildren()
		if (field) field.input.value = field.input.defaultValue
		this.#context.release(this)
	}

	#query(request: VeneerListboxQuery): void {
		delayAnswer(request.signal, () => {
			if (!this.#element.hasAttribute('data-remote-fails') || this.#failed.has(request.query))
				this.#answer(request.query)
			else {
				this.#failed.add(request.query)
				this.#autocomplete?.choices?.fail()
			}
		})
	}

	// Draws the options of the template that hold the text, in the template's order.
	#answer(query: string): void {
		const source = this.#element.querySelector('template')
		const options = [...(source?.content.querySelectorAll('[role="option"]') ?? [])].filter(
			(option) => computeMatch(option.textContent, query) !== undefined,
		)
		this.#autocomplete?.listbox.replaceChildren(...options.map((option) => option.cloneNode(true)))
		this.#element.setAttribute('aria-busy', 'false')
	}
}
