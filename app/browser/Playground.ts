import type {
	PlaygroundEdit,
	PlaygroundExample,
	PlaygroundOptions,
	PlaygroundToken,
} from './types.js'
import { createVeneer } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import {
	FRAGMENTS,
	PLAYGROUND_BOX,
	PLAYGROUND_FIELD,
	PLAYGROUND_GRAMMARS,
	PLAYGROUND_INVITATION,
	PLAYGROUND_PAUSE,
} from './constants.js'
import { createIcon } from './factories.js'
import {
	buildElement,
	cleanSource,
	collectClasses,
	collectFigures,
	collectScript,
	collectSymbols,
	expandSource,
	findSpecimens,
	findStrayClass,
	findStrayId,
	findStrayStyle,
	findStrayTag,
	inspectSource,
	matchesToken,
	readSource,
	renderScript,
	tokenizeSource,
	tokenizeText,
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
 * `code` that shows the same text in color, so typing, undo, and a screen reader meet one field. An
 * example that needs a script shows it in a second block, which follows each update of the example.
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
		// A host that stands on the specimen itself is part of what a person copies.
		const whole =
			authored.classList.contains('card') ||
			authored.getAttributeNames().some((attribute) => attribute !== 'class')
		const classes = findSpecimens(figure)
		// An icon stands in the sheet of the section, so the copied code brings the ones it draws.
		const code = authored.querySelector('use')
			? renderScript(
					collectScript(authored.parentElement ?? fragment, this.#options.plugins, classes),
				)
			: ''
		const source = readSource(authored, whole, collectSymbols(authored, fragment, code))

		const copy = buildElement(document, 'pre', 'd-none')
		copy.id = `${id}-text`
		copy.textContent = expandSource(source.text, source.folds)
		const toggle = this.#button(document, 'code-slash', 'Edit code')
		toggle.classList.add('collapsed')
		toggle.dataset.bsToggle = 'collapse'
		toggle.dataset.bsTarget = `#${CSS.escape(id)}`
		toggle.setAttribute('aria-controls', id)
		toggle.ariaExpanded = 'false'
		const tools = buildElement(document, 'div', 'd-flex flex-shrink-0 gap-1')
		const [copier, copied] = this.#copier(document, copy.id, `${id}-copy`, 'Copy code')
		tools.append(copier, copied, toggle, copy)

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
		const field = buildElement(document, 'div', PLAYGROUND_BOX)
		field.append(frame)
		const script = buildElement(document, 'code', 'syntax')
		const lines = buildElement(document, 'pre', `${PLAYGROUND_FIELD} min-w-max mb-0`)
		lines.id = `${id}-script`
		lines.append(script)
		const sheet = buildElement(document, 'div', PLAYGROUND_BOX)
		sheet.role = 'region'
		sheet.tabIndex = 0
		sheet.ariaLabel = `JavaScript of ${name}`
		sheet.append(lines)
		const html = this.#copier(document, copy.id, `${copy.id}-copy`, 'Copy HTML')
		const markup = this.#label(document, 'HTML', html)
		const module = this.#label(
			document,
			'JavaScript',
			this.#copier(document, lines.id, `${lines.id}-copy`, 'Copy JavaScript'),
		)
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
		inner.append(markup, field, foot, module, sheet)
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

		const example = {
			source,
			specimen,
			whole,
			classes,
			editor,
			layer,
			copy,
			toggle,
			copier,
			twin: html[0],
			script,
			parts: [markup, module, sheet],
			reset,
			state,
		}
		this.#examples.set(figure, example)
		// The editor joins the page on the first opening, so closed examples lay out nothing.
		panel.addEventListener(
			'show.bs.collapse',
			(event) => {
				if (event.target !== panel) return
				toggle.classList.add('active')
				if (inner.isConnected) {
					this.#arrange(example, script.textContent !== '')
					return
				}
				editor.value = source.text
				this.#paint(layer, tokenizeSource(source.text))
				this.#write(example, this.#parse(example, source.text))
				panel.append(inner)
			},
			{ signal },
		)
		// A button takes the focus only after its panel shows.
		panel.addEventListener(
			'shown.bs.collapse',
			(event) => {
				if (event.target === panel) this.#arrange(example, script.textContent !== '')
			},
			{ signal },
		)
		panel.addEventListener(
			'hide.bs.collapse',
			(event) => {
				if (event.target !== panel) return
				toggle.classList.remove('active')
				copier.classList.remove('d-none')
			},
			{ signal },
		)
		editor.addEventListener('beforeinput', (event) => this.#indent(event, editor), { signal })
		editor.addEventListener('input', () => this.#wait(example), { signal })
		reset.addEventListener('click', () => this.#restore(example), { signal })
	}

	// The two outcomes of a copy show on the button, and the output says them.
	#copier(
		document: Document,
		target: string,
		id: string,
		name: string,
	): [HTMLElement, HTMLElement] {
		const button = this.#button(document, 'copy', name)
		button.id = id
		button.setAttribute('command', '--copy')
		button.setAttribute('commandfor', target)
		const status = buildElement(document, 'output', 'visually-hidden')
		status.setAttribute('for', id)
		return [button, status]
	}

	#label(document: Document, name: string, copier: readonly HTMLElement[]): HTMLElement {
		const row = buildElement(document, 'div', 'd-flex align-items-center small')
		row.append(buildElement(document, 'span', 'me-auto text-body-secondary', name), ...copier)
		return row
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
	#paint(layer: HTMLElement, tokens: readonly PlaygroundToken[]): void {
		const document = layer.ownerDocument
		const names = CLASS_NAMES.veneer.components.syntax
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

	#parse({ editor, source }: PlaygroundExample, text: string): DocumentFragment {
		const template = editor.ownerDocument.createElement('template')
		template.innerHTML = expandSource(text, source.folds)
		return template.content
	}

	// Shows the script of a markup, or no part of one, and reports whether the page itself runs a line
	// of it.
	#write(example: PlaygroundExample, root: DocumentFragment): boolean {
		const lines = collectScript(root, this.#options.plugins, example.classes)
		const text = renderScript(lines)
		this.#paint(example.script, tokenizeText(text, PLAYGROUND_GRAMMARS.script))
		this.#arrange(example, text !== '')
		return lines.classes.length > 0
	}

	// One copy button shows for one text, and the focus of a button that hides goes to the other one.
	#arrange({ copier, parts, toggle, twin }: PlaygroundExample, scripted: boolean): void {
		const document = copier.ownerDocument
		if (!scripted) {
			copier.classList.remove('d-none')
			if (parts.some((part) => part.contains(document.activeElement)))
				copier.focus({ preventScroll: true })
		}
		for (const part of parts) part.classList.toggle('d-none', !scripted)
		if (!scripted || !toggle.classList.contains('active')) return
		if (document.activeElement === copier) twin.focus({ preventScroll: true })
		copier.classList.toggle('d-none', document.activeElement !== copier)
	}

	#wait(example: PlaygroundExample): void {
		const { copy, editor, layer, reset, source } = example
		// The color follows each key, because the text of the editor itself is transparent.
		this.#paint(layer, tokenizeSource(editor.value))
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
		const content = this.#parse(example, editor.value)
		const removed = cleanSource(content)
		const paged = this.#write(example, content)
		const held = this.#edits.get(example)
		held?.scope.destroy()
		// A body fills the height of its card, so the stage in its place does too.
		const fill = specimen.classList.contains('card') ? '' : 'd-flex flex-column flex-fill'
		const stage = held?.stage ?? (whole ? buildElement(document, 'div', fill) : specimen)
		const nodes = held?.nodes ?? (whole ? [specimen] : [...specimen.childNodes])
		// Findings that the authored example carries by itself stay quiet across edits.
		const absent = held === undefined ? findStrayId(specimen) : held.absent
		const known = held?.known ?? collectClasses(this.#parse(example, source.text))
		if (held === undefined && whole) specimen.replaceWith(stage)
		stage.replaceChildren(content)
		const scope = createVeneer(stage, { plugins: this.#options.plugins })
		this.#edits.set(example, { stage, nodes, scope, absent, known })
		const warning =
			removed > 0
				? 'Scripts and inline handlers do not run here.'
				: this.#warn(example, stage, absent, known)
		if (warning !== undefined) writeState(state, warning, 'warning')
		else if (paged) writeState(state, 'Updated. The page script is off until Reset.', 'success')
		else writeState(state, 'Updated.', 'success')
	}

	// Reads the markup finders in state-line order and skips any finding the authored source already has.
	#warn(
		example: PlaygroundExample,
		stage: HTMLElement,
		absent: string | undefined,
		known: ReadonlySet<string>,
	): string | undefined {
		const { editor, source } = example
		const tag = findStrayTag(editor.value)
		if (tag !== undefined && tag !== findStrayTag(source.text)) return tag
		const id = findStrayId(stage)
		if (id !== undefined && id !== absent) return id
		const name = findStrayClass(stage, known)
		if (name !== undefined) return name
		const style = findStrayStyle(stage)
		if (style !== undefined && style !== findStrayStyle(this.#parse(example, source.text)))
			return style
		return undefined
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
		this.#paint(layer, tokenizeSource(source.text))
		this.#write(example, this.#parse(example, source.text))
		copy.textContent = expandSource(source.text, source.folds)
		// The focus moves before the button turns off, so it does not fall to the page.
		if (editor.ownerDocument.activeElement === reset) editor.focus({ preventScroll: true })
		reset.disabled = true
		writeState(state, 'The authored example is back.', 'secondary')
	}
}
