import type { ComponentInterface } from '@src/browser'
import { parseDocument } from '@orkestrel/html'
import { htmlToMarkdown, renderMarkdown } from '@orkestrel/markdown'
import { MARKDOWN_GRAMMAR, RICH_TEXT_BLOCKS, RICH_TEXT_COMMANDS } from '../constants.js'
import { buildElement, tokenizeText } from '../helpers.js'

/** Runs one editable region on the editing commands of the browser, with its toolbar and its Markdown. */
export class RichText implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #region: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the region inside the host, and the toolbar and the Markdown where the host holds them.
	 * @param element - The element that holds one region.
	 * @throws Thrown when the host holds no editable region.
	 */
	constructor(element: HTMLElement) {
		const region = element.querySelector<HTMLElement>('[contenteditable]')
		if (region === null) throw new Error('Rich text fragment lacks its region')
		this.#element = element
		this.#region = region
		// Enter opens a paragraph, where the browser opens a `div` by itself.
		document.execCommand('defaultParagraphSeparator', false, 'p')
		element.querySelector('[data-rich-text-source]')?.replaceChildren()
		this.#edit()
		this.#equip()
		this.#write()
	}

	/** Returns the element that holds the region. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the region has released its listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and leaves the text as it stands. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#edit(): void {
		const { signal } = this.#lifetime
		// A deletion after the caret moves no selection, so no `selectionchange` follows it.
		this.#region.addEventListener(
			'input',
			() => {
				this.#write()
				this.#read()
			},
			{ signal },
		)
		this.#region.addEventListener(
			'paste',
			(event) => {
				event.preventDefault()
				const text = event.clipboardData?.getData('text/plain') ?? ''
				if (text !== '') document.execCommand('insertText', false, text)
			},
			{ signal },
		)
	}

	#equip(): void {
		const toolbar = this.#element.querySelector<HTMLElement>('[role="toolbar"]')
		if (toolbar === null) return
		const { signal } = this.#lifetime
		// The press leaves the focus and the selection in the region.
		toolbar.addEventListener('pointerdown', (event) => event.preventDefault(), { signal })
		toolbar.addEventListener(
			'click',
			(event) => {
				if (!(event.target instanceof Element)) return
				const button = event.target.closest('button[command][commandfor]')
				if (button === null || button.getAttribute('aria-disabled') === 'true') return
				this.#run(button.getAttribute('command') ?? '')
			},
			{ signal },
		)
		document.addEventListener('selectionchange', () => this.#read(), { signal })
		// A shortcut at a caret changes the format of the next word and moves no selection.
		this.#region.addEventListener('keyup', () => this.#read(), { signal })
		this.#read()
	}

	// Lists the innermost blocks that the selection touches, and none for a selection outside the region.
	#blocks(): readonly HTMLElement[] {
		const selection = document.getSelection()
		if (selection === null || !this.#region.contains(selection.anchorNode)) return []
		const range = selection.getRangeAt(0)
		const touched = [...this.#region.querySelectorAll<HTMLElement>(RICH_TEXT_BLOCKS)].filter(
			(block) => range.intersectsNode(block),
		)
		const blocks = touched.filter(
			(block) => !touched.some((other) => other !== block && block.contains(other)),
		)
		const last = blocks.at(-1)
		if (last === undefined || blocks.length === 1) return blocks
		// A triple click ends its selection at the start of the next block, and takes no text of it.
		const rest = range.cloneRange()
		rest.setStart(last, 0)
		return rest.toString() === '' ? blocks.slice(0, -1) : blocks
	}

	// Runs one command through the browser, whose undo history then holds it as one step.
	#run(command: string): void {
		const selection = document.getSelection()
		const held = this.#blocks().length > 0
		this.#region.focus({ preventScroll: true })
		// A press before any caret writes at the end of the text.
		if (!held) {
			selection?.selectAllChildren(this.#region)
			selection?.collapseToEnd()
		}
		const [block] = this.#blocks()
		const tag = RICH_TEXT_COMMANDS[command]
		if (tag === undefined) document.execCommand(command.slice(2))
		else {
			// The browser formats one line, and a block of several lines would then hold another block.
			const lines = block?.innerText.includes('\n') === true
			if (lines) selection?.selectAllChildren(block)
			document.execCommand('formatBlock', false, block?.matches(tag) === true ? 'p' : tag)
			if (lines) selection?.collapseToEnd()
		}
		this.#read()
	}

	// Shows on each button whether its format holds the selection, and rests a button with nothing to do.
	#read(): void {
		const blocks = this.#blocks()
		for (const button of this.#element.querySelectorAll(
			'[role="toolbar"] button[command][commandfor]',
		)) {
			const command = button.getAttribute('command') ?? ''
			const name = command.slice(2)
			const tag = RICH_TEXT_COMMANDS[command]
			const toggle = button.hasAttribute('aria-pressed')
			const pressed =
				blocks.length > 0 &&
				(tag === undefined
					? document.queryCommandState(name)
					: blocks.every((block) => block.closest(tag) !== null))
			const nested = blocks.some((block) => block.parentElement !== this.#region)
			const fenced = blocks.some((block) => block.matches('pre'))
			const idle = toggle ? fenced : !document.queryCommandEnabled(name)
			const rests = tag === undefined ? idle : nested || blocks.length > 1
			if (toggle) button.setAttribute('aria-pressed', String(pressed))
			button.classList.toggle('active', pressed)
			button.setAttribute('aria-disabled', String(rests))
			button.classList.toggle('disabled', rests)
		}
	}

	// Writes the Markdown of the region, and marks a region with no text so that its hint shows.
	#write(): void {
		const region = this.#region
		const empty =
			(region.firstElementChild ?? region).textContent === '' &&
			region.querySelector(':scope > * + *, ul, ol, blockquote, pre') === null
		region.toggleAttribute('data-vn-editor-empty', empty)
		const source = this.#element.querySelector('[data-rich-text-source]')
		if (source === null) return
		// A region cleared from a heading keeps the empty heading, which Markdown writes as bare signs.
		const tokens = empty
			? []
			: tokenizeText(
					renderMarkdown(htmlToMarkdown(parseDocument(region.innerHTML))),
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
