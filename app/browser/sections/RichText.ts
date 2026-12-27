import type { VeneerComponentInterface } from '@src/browser'
import { parseDocument } from '@orkestrel/html'
import { htmlToMarkdown, renderMarkdown } from '@orkestrel/markdown'
import { VENEER_EDITOR_EVENTS, renderEditorMarkup } from '@src/browser'
import { MARKDOWN_GRAMMAR } from '../constants.js'
import { buildElement, tokenizeText } from '../helpers.js'

/** Writes the Markdown of an edited region beside it, at each change that the editor reports. */
export class RichText implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #region: HTMLElement
	readonly #source: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the region and the place of its Markdown inside the host.
	 * @param element - The element that holds one editor and the place of its Markdown.
	 * @throws Thrown when the host lacks the region or the place of its Markdown.
	 */
	constructor(element: HTMLElement) {
		const region = element.querySelector<HTMLElement>('[data-vn-editor-region]')
		const source = element.querySelector<HTMLElement>('[data-rich-text-source]')
		if (region === null || source === null)
			throw new Error('Rich text fragment lacks its region or its Markdown')
		this.#element = element
		this.#region = region
		this.#source = source
		source.replaceChildren()
		element.addEventListener(VENEER_EDITOR_EVENTS.change, () => this.#write(), {
			signal: this.#lifetime.signal,
		})
		this.#write()
	}

	/** Returns the element that holds the region. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the Markdown has stopped following the region. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases the listener and leaves the Markdown as it stands. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#write(): void {
		const source = this.#source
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
