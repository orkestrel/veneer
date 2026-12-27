import type { VeneerComponentInterface } from '@src/browser'
import { parseDocument } from '@orkestrel/html'
import { htmlToMarkdown, renderMarkdown } from '@orkestrel/markdown'
import { VENEER_EDITOR_EVENTS, createVeneerConfirm, renderEditorMarkup } from '@src/browser'
import { MARKDOWN_GRAMMAR } from '../constants.js'
import { buildElement, fillReset, readClock, tokenizeText, writeState } from '../helpers.js'

/** Writes the Markdown of an edited region beside it at each change that the editor reports, and says whether the note of a form is saved. */
export class RichText implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #region: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the region, and the place of its Markdown or the form around it, inside the host.
	 * @param element - The element that holds one editor, with the place of its Markdown or its form.
	 * @throws Thrown when the host lacks the region, or holds neither a place for its Markdown nor a form.
	 */
	constructor(element: HTMLElement) {
		const region = element.querySelector<HTMLElement>('[data-vn-editor-region]')
		const source = element.querySelector<HTMLElement>('[data-rich-text-source]')
		const form = element.querySelector('form')
		if (region === null || (source === null && form === null))
			throw new Error('Rich text fragment lacks its region, or its Markdown and its form')
		this.#element = element
		this.#region = region
		if (form !== null) this.#guard(form)
		if (source === null) return
		source.replaceChildren()
		element.addEventListener(VENEER_EDITOR_EVENTS.change, () => this.#write(source), {
			signal: this.#lifetime.signal,
		})
		this.#write(source)
	}

	/** Returns the element that holds the region. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the Markdown and the save state have stopped following the region. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases the listeners and leaves the Markdown and the save state as they stand. */
	destroy(): void {
		this.#lifetime.abort()
	}

	// Saves the note in the form, and asks for a second press before a Reset drops an edit.
	#guard(form: HTMLFormElement): void {
		const control = form.querySelector('textarea')
		const reset = form.querySelector<HTMLButtonElement>('button[type="reset"]')
		const line = form.querySelector<HTMLElement>('[data-tone]')
		if (!control || !reset || !line) return
		const { signal } = this.#lifetime
		const warning = 'Press Reset again to return the note to its last saved words.'
		this.#element.addEventListener(
			VENEER_EDITOR_EVENTS.change,
			() => this.#compare(control, line),
			{ signal },
		)
		form.addEventListener(
			'submit',
			(event) => {
				event.preventDefault()
				// The default value is the saved note, so Reset returns to it.
				control.defaultValue = control.value
				writeState(line, `Saved at ${readClock()}`, 'success')
			},
			{ signal },
		)
		const confirm = createVeneerConfirm(reset, {
			kept: true,
			when: () => control.value !== control.defaultValue,
			on: {
				arm: () => {
					fillReset(reset, true)
					writeState(line, warning, 'warning')
				},
				disarm: () => {
					fillReset(reset, false)
					if (line.children[1]?.textContent === warning) this.#compare(control, line)
				},
			},
		})
		signal.addEventListener('abort', () => confirm.destroy(), { once: true })
	}

	#compare(control: HTMLTextAreaElement, line: HTMLElement): void {
		if (control.value === control.defaultValue) writeState(line, 'All changes saved', 'success')
		else writeState(line, 'Unsaved changes', 'warning')
	}

	#write(source: HTMLElement): void {
		const tokens = tokenizeText(
			renderMarkdown(htmlToMarkdown(parseDocument(renderEditorMarkup(this.#region)))),
			MARKDOWN_GRAMMAR,
		)
		// A node that leaves the page ends the typing step of the browser's history, and Undo would then
		// take one letter back, so each span stays and takes other words.
		for (const index of Array(Math.max(tokens.length, source.children.length)).keys()) {
			const token = tokens[index]
			const span = source.children[index] ?? source.appendChild(buildElement(document, 'span'))
			const words = span.firstChild ?? span.appendChild(document.createTextNode(''))
			span.className = token?.family === undefined ? '' : `syntax-${token.family}`
			words.nodeValue = token?.text ?? ''
		}
	}
}
