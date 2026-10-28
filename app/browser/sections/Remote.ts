import type {
	VeneerAutocompleteInterface,
	ComponentContext,
	ComponentInterface,
	VeneerListboxQuery,
} from '@src/browser'
import { createVeneerAutocomplete, computeMatch } from '@src/browser'

/** Runs the remote-suggestion specimen against its delayed sample directory. */
export class Remote implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #context: ComponentContext<Remote>
	#autocomplete: VeneerAutocompleteInterface | undefined
	#timer: ReturnType<typeof setTimeout> | undefined
	#destroyed = false

	/** Binds the sample source to the field's production query event.
	 * @param element - Remote suggestion host.
	 * @param context - Registry ownership.
	 */
	constructor(element: HTMLElement, context: ComponentContext<Remote>) {
		this.#element = element
		this.#context = context
		context.own(this)
		try {
			this.#autocomplete = createVeneerAutocomplete(element, {
				on: { query: (event) => this.#query(event.detail) },
			})
		} catch (error) {
			this.destroy()
			throw error
		}
	}

	/** Returns the specimen's host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether the specimen has released its source. */
	get destroyed(): boolean {
		return this.#destroyed
	}

	/** Cancels the sample source and releases the field. */
	destroy(): void {
		if (this.#destroyed) return
		this.#destroyed = true
		this.#autocomplete?.destroy()
		if (this.#timer !== undefined) clearTimeout(this.#timer)
		this.#context.release(this)
	}

	// Returns the first output among the host's following siblings that matches the selector, and
	// stops at the next Autocomplete host, so a neighbouring specimen's output is never taken.
	#find(selector: string): HTMLOutputElement | null {
		return this.#scan(this.#element.nextElementSibling, selector)
	}

	#scan(sibling: Element | null, selector: string): HTMLOutputElement | null {
		if (sibling === null || sibling.matches('[data-vn-autocomplete]')) return null
		return sibling instanceof HTMLOutputElement && sibling.matches(selector)
			? sibling
			: this.#scan(sibling.nextElementSibling, selector)
	}

	#query(request: VeneerListboxQuery): void {
		const output = this.#find('[data-remote-status]')
		if (output) output.value = `Searching for “${request.query}”…`
		const timer = setTimeout(
			() => {
				if (request.signal.aborted || this.destroyed) return
				this.#timer = undefined
				const source = this.#element.querySelector('template')
				const listbox = this.#autocomplete?.listbox
				if (!source || !listbox) return
				const options = Array.from(source.content.querySelectorAll('[role="option"]')).filter(
					(option) => computeMatch(option.textContent, request.query) !== undefined,
				)
				listbox.replaceChildren(...options.map((option) => option.cloneNode(true)))
				this.#element.setAttribute('aria-busy', 'false')
				if (output)
					output.value =
						options.length === 0
							? 'No matching ports. Try another name.'
							: `${options.length} ports found.`
			},
			request.query === 'g' ? 1800 : 650,
		)
		this.#timer = timer
		request.signal.addEventListener(
			'abort',
			() => {
				clearTimeout(timer)
				if (this.#timer !== timer) return
				this.#timer = undefined
				const canceled = this.#find('[data-remote-canceled]')
				if (canceled && !this.destroyed) canceled.value = `Canceled search for “${request.query}”.`
			},
			{ once: true },
		)
	}
}
