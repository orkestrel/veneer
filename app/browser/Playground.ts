import type { PlaygroundEdit, PlaygroundExample, PlaygroundOptions } from './types.js'
import { createVeneer } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import {
	FRAGMENTS,
	PLAYGROUND_FIELD,
	PLAYGROUND_INVITATION,
	PLAYGROUND_PAUSE,
} from './constants.js'
import { createIcon } from './factories.js'
import {
	buildElement,
	cleanSource,
	collectFigures,
	expandSource,
	findStrayId,
	inspectSource,
	matchesToken,
	readSource,
	tokenizeSource,
	writeState,
} from './helpers.js'

/**
 * Gives each authored example of the reference its markup to copy and to edit, with the result in
 * the example itself.
 *
 * @remarks
 * The first edit sets the authored nodes aside with their components and listeners, and Reset
 * returns the same nodes. An edited example runs in a scope of its own, so a page script that holds
 * the authored nodes does not reach it. The editor is a `textarea`, whose value is exact text, over a
 * `code` that shows the same text in color, so typing, undo, and a screen reader meet one field.
 *
 * @example
 * ```ts
 * const playground = new Playground({ plugins: createBootstrapPlugins() })
 * playground.reveal(screen)
 * playground.destroy()
 * ```
 */
export class Playground {
	readonly #options: PlaygroundOptions
	readonly #examples = new Map<HTMLElement, PlaygroundExample>()
	readonly #edits = new Map<PlaygroundExample, PlaygroundEdit>()
	readonly #pauses = new Map<PlaygroundExample, number>()
	readonly #lifetime = new AbortController()

	/** Holds the plugins of the edited examples.
	 * @param options - The plugins that start the components of an edited example.
	 */
	constructor(options: PlaygroundOptions) {
		this.#options = options
	}

	/** Adds the controls to each authored example of a shown screen, one time.
	 * @param root - The screen, whose sections name their fragments by id.
	 */
	reveal(root: HTMLElement): void {
		if (this.#lifetime.signal.aborted) return
		for (const section of root.querySelectorAll<HTMLElement>('section[id]')) {
			const markup = FRAGMENTS[section.id]
			if (markup === undefined) continue
			const figures = collectFigures(section).filter((figure) => !this.#examples.has(figure))
			if (figures.length === 0) continue
			const template = root.ownerDocument.createElement('template')
			template.innerHTML = markup
			for (const figure of figures) this.#equip(figure, template.content)
		}
	}

	/** Ends every edited example and drops the listeners of the controls. */
	destroy(): void {
		this.#lifetime.abort()
		for (const pause of this.#pauses.values()) window.clearTimeout(pause)
		for (const { scope } of this.#edits.values()) scope.destroy()
		this.#pauses.clear()
		this.#edits.clear()
		this.#examples.clear()
	}

	#equip(figure: HTMLElement, fragment: DocumentFragment): void {
		const label = figure.getAttribute('aria-labelledby') ?? ''
		const title = figure.querySelector<HTMLElement>(`:scope > figcaption > [id="${label}"]`)
		const specimen = figure.querySelector<HTMLElement>(':scope > :not(figcaption)')
		const authored = fragment.querySelector(`figure[aria-labelledby="${label}"] > :not(figcaption)`)
		if (title === null || specimen === null || authored === null) return
		// A script writes the rows of an empty table, so its markup shows a reader nothing.
		if (authored.querySelector('tbody:empty') !== null) return
		const document = figure.ownerDocument
		const signal = this.#lifetime.signal
		const name = title.textContent.trim()
		const id = `${figure.id}-playground`
		const whole = specimen.classList.contains('card')
		const source = readSource(authored, whole)

		const copy = buildElement(document, 'pre', 'd-none')
		copy.id = `${id}-text`
		copy.textContent = expandSource(source.text, source.folds)
		const status = buildElement(document, 'output', 'visually-hidden')
		const copier = this.#button(document, 'copy', 'Copy code')
		copier.id = `${id}-copy`
		copier.setAttribute('command', '--copy')
		copier.setAttribute('commandfor', copy.id)
		status.setAttribute('for', copier.id)
		const toggle = this.#button(document, 'code-slash', 'Edit code')
		toggle.classList.add('collapsed')
		toggle.dataset.bsToggle = 'collapse'
		toggle.dataset.bsTarget = `#${CSS.escape(id)}`
		toggle.setAttribute('aria-controls', id)
		toggle.ariaExpanded = 'false'
		const tools = buildElement(document, 'div', 'd-flex flex-shrink-0 gap-1')
		tools.append(copier, status, toggle, copy)

		// The code and the editor lay out one text in one place, and one box scrolls both.
		const layer = buildElement(document, 'code', 'syntax')
		const block = buildElement(
			document,
			'pre',
			`${PLAYGROUND_FIELD} position-absolute top-0 start-0 h-100 mb-0 overflow-hidden`,
		)
		block.inert = true
		block.append(layer)
		const editor = document.createElement('textarea')
		editor.className = `${PLAYGROUND_FIELD} position-relative shadow-none field-sizing-content resize-none`
		editor.id = `${id}-editor`
		editor.wrap = 'off'
		editor.spellcheck = false
		editor.autocapitalize = 'off'
		editor.setAttribute('autocorrect', 'off')
		editor.translate = false
		editor.ariaLabel = `Edit the code of ${name}`
		const frame = buildElement(document, 'div', 'position-relative min-w-max')
		frame.append(block, editor)
		const field = buildElement(
			document,
			'div',
			'form-control form-control-sm syntax-field overflow-auto max-svh-50 p-0',
		)
		field.append(frame)
		const state = buildElement(
			document,
			'div',
			'd-flex align-items-start gap-2 flex-grow-1 min-w-0 small rounded px-2 py-1 text-secondary-emphasis',
		)
		state.dataset.tone = 'secondary'
		const glyph = buildElement(
			document,
			'span',
			'status-dot status-dot-secondary flex-shrink-0 mt-1',
		)
		glyph.ariaHidden = 'true'
		const words = buildElement(document, 'output', 'min-w-0', PLAYGROUND_INVITATION)
		words.setAttribute('for', editor.id)
		state.append(glyph, words)
		const reset = this.#button(document, 'arrow-clockwise', 'Reset')
		reset.disabled = true
		const foot = buildElement(document, 'div', 'd-flex align-items-center gap-2')
		foot.append(state, reset)
		const inner = buildElement(document, 'div', 'vstack gap-2 pt-2')
		inner.append(field, foot)
		const panel = buildElement(document, 'div', 'collapse')
		panel.id = id

		const head = buildElement(
			document,
			'div',
			'd-flex align-items-start justify-content-between gap-2',
		)
		title.before(head)
		head.append(title, tools)
		head.after(panel)

		const example = { source, specimen, whole, editor, layer, copy, reset, state }
		this.#examples.set(figure, example)
		// The editor joins the page on the first opening, so closed examples lay out nothing.
		panel.addEventListener(
			'show.bs.collapse',
			(event) => {
				if (event.target !== panel) return
				toggle.classList.add('active')
				if (inner.isConnected) return
				editor.value = source.text
				this.#paint(layer, source.text)
				panel.append(inner)
			},
			{ signal },
		)
		panel.addEventListener(
			'hide.bs.collapse',
			(event) => {
				if (event.target === panel) toggle.classList.remove('active')
			},
			{ signal },
		)
		editor.addEventListener('beforeinput', (event) => this.#indent(event, editor), { signal })
		editor.addEventListener('input', () => this.#wait(example), { signal })
		reset.addEventListener('click', () => this.#restore(example), { signal })
	}

	#button(document: Document, icon: string, name: string): HTMLButtonElement {
		const button = buildElement(document, 'button', 'btn btn-sm btn-body')
		button.type = 'button'
		button.ariaLabel = name
		button.title = name
		button.append(createIcon(document, icon))
		return button
	}

	// A line break keeps the indentation of its line, through the browser's own undo history.
	#indent(event: InputEvent, editor: HTMLTextAreaElement): void {
		if (event.inputType !== 'insertLineBreak') return
		const before = editor.value.slice(0, editor.selectionStart)
		const [indent = ''] = /^ */u.exec(before.slice(before.lastIndexOf('\n') + 1)) ?? []
		if (indent === '') return
		event.preventDefault()
		editor.ownerDocument.execCommand('insertText', false, `\n${indent}`)
	}

	// A key changes few tokens of a long source, so the tokens before and after them keep their nodes.
	#paint(layer: HTMLElement, text: string): void {
		const document = layer.ownerDocument
		const names = CLASS_NAMES.veneer.components.syntax
		const tokens = tokenizeSource(text)
		const nodes = [...layer.childNodes]
		const start = tokens.findIndex((token, index) => !matchesToken(nodes[index], token))
		const head = start === -1 ? tokens.length : start
		const room = Math.min(tokens.length, nodes.length) - head
		const end = tokens
			.slice(tokens.length - room)
			.findLastIndex((token, index) => !matchesToken(nodes[nodes.length - room + index], token))
		const tail = room - 1 - end
		const stale = nodes.slice(head, nodes.length - tail)
		const fresh = tokens.slice(head, tokens.length - tail)
		const [node] = stale
		const [token] = fresh
		// Most keys change the text of one token, and new text in a standing node costs no style work.
		if (stale.length === 1 && fresh.length === 1 && node && token) {
			if (matchesToken(node, { text: node.textContent ?? '', family: token.family })) {
				const holder = node.firstChild ?? node
				holder.nodeValue = token.text
				return
			}
		}
		const code = document.createDocumentFragment()
		for (const { family, text: part } of fresh)
			code.append(family === undefined ? part : buildElement(document, 'span', names[family], part))
		for (const old of stale) old.remove()
		layer.insertBefore(code, nodes[nodes.length - tail] ?? null)
	}

	#wait(example: PlaygroundExample): void {
		const { copy, editor, layer, reset, source } = example
		// The color follows each key, because the text of the editor itself is transparent.
		this.#paint(layer, editor.value)
		copy.textContent = expandSource(editor.value, source.folds)
		reset.disabled = editor.value === source.text && !this.#edits.has(example)
		window.clearTimeout(this.#pauses.get(example))
		this.#pauses.set(
			example,
			window.setTimeout(() => this.#apply(example), PLAYGROUND_PAUSE),
		)
	}

	#apply(example: PlaygroundExample): void {
		const { editor, source, specimen, state, whole } = example
		// A change that a person takes back is no edit, so the authored nodes stand and Reset stays off.
		if (editor.value === source.text && !this.#edits.has(example)) {
			writeState(state, PLAYGROUND_INVITATION, 'secondary')
			return
		}
		const fault = inspectSource(editor.value)
		if (fault !== undefined) {
			writeState(state, `${fault} The example keeps its last result.`, 'warning')
			return
		}
		const document = editor.ownerDocument
		const template = document.createElement('template')
		template.innerHTML = expandSource(editor.value, source.folds)
		const removed = cleanSource(template.content)
		const held = this.#edits.get(example)
		held?.scope.destroy()
		const stage = held?.stage ?? (whole ? buildElement(document, 'div') : specimen)
		const nodes = held?.nodes ?? (whole ? [specimen] : [...specimen.childNodes])
		// An example can name an absent id on purpose, so only an id that the edit loses counts.
		const absent = held === undefined ? findStrayId(specimen) : held.absent
		if (held === undefined && whole) specimen.replaceWith(stage)
		stage.replaceChildren(template.content)
		const scope = createVeneer(stage, { plugins: this.#options.plugins })
		this.#edits.set(example, { stage, nodes, scope, absent })
		const stray = findStrayId(stage)
		if (removed > 0) writeState(state, 'Scripts and inline handlers do not run here.', 'warning')
		else if (stray !== undefined && stray !== absent) writeState(state, stray, 'warning')
		else if (/ data-(?!bs-|vn-)/u.test(source.text))
			writeState(state, 'Updated. The page script is off until Reset.', 'success')
		else writeState(state, 'Updated.', 'success')
	}

	#restore(example: PlaygroundExample): void {
		window.clearTimeout(this.#pauses.get(example))
		const { copy, editor, layer, reset, source, state, whole } = example
		const edit = this.#edits.get(example)
		if (edit !== undefined) {
			this.#edits.delete(example)
			edit.scope.destroy()
			if (whole) edit.stage.replaceWith(...edit.nodes)
			else edit.stage.replaceChildren(...edit.nodes)
		}
		editor.value = source.text
		this.#paint(layer, source.text)
		copy.textContent = expandSource(source.text, source.folds)
		// The focus moves before the button turns off, so it does not fall to the page.
		if (editor.ownerDocument.activeElement === reset) editor.focus({ preventScroll: true })
		reset.disabled = true
		writeState(state, 'The authored example is back.', 'secondary')
	}
}
