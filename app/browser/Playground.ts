import type { ComponentContract, ComponentKey, VeneerInterface } from '@src/browser'
import type {
	PlaygroundEdit,
	PlaygroundExample,
	PlaygroundOptions,
	PlaygroundToken,
} from './types.js'
import { attempt } from '@orkestrel/contract'
import {
	createVeneer,
	destroyComponent,
	VeneerMarkupPolicy,
	VeneerRegistry,
	writeStatus,
} from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import {
	FRAGMENTS,
	PLAYGROUND_BOX,
	PLAYGROUND_FIELD,
	PLAYGROUND_GRAMMARS,
	PLAYGROUND_INVITATION,
	PLAYGROUND_MODULES,
	PLAYGROUND_PAUSE,
} from './constants.js'
import { createIcon } from './factories.js'
import {
	buildElement,
	cleanSource,
	collectClasses,
	collectFigures,
	collectPlaygroundKeys,
	collectScript,
	collectSymbols,
	executeScript,
	expandSource,
	findSpecimens,
	findStrayClass,
	findStrayId,
	findStrayStyle,
	findStrayTag,
	inspectScript,
	inspectSource,
	matchesToken,
	readSource,
	renderScript,
	tokenizeSource,
	tokenizeText,
} from './helpers.js'

/**
 * Gives each authored example of the reference its markup and JavaScript to copy and to edit, with
 * the result in the example itself.
 *
 * @remarks
 * The first edit sets the authored element aside with its components and listeners, and Reset
 * returns the same element. Each run places the markup in a fresh stage and executes the JavaScript
 * on that stage alone, so no listener from an earlier run stays on the example. Each editor is a
 * `textarea`, whose value is exact text, over a `code` that shows the same text in color, so
 * typing, undo, and a screen reader meet one field. The JavaScript editor follows markup updates
 * until edited and stays until Reset.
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
	readonly #cleanup: ReadonlyArray<ComponentKey<ComponentContract>>
	readonly #examples = new Map<HTMLElement, PlaygroundExample>()
	readonly #edits = new Map<PlaygroundExample, PlaygroundEdit>()
	readonly #pauses = new Map<PlaygroundExample, number>()
	readonly #checks = new Map<PlaygroundExample, AbortController>()
	readonly #revisions = new Map<PlaygroundExample, number>()
	readonly #authored = new Map<PlaygroundExample, string>()
	readonly #custom = new Set<PlaygroundExample>()
	readonly #lifetime = new AbortController()

	/** Holds the plugins of the edited examples.
	 * @param options - The plugins that start the components of an edited example.
	 */
	constructor(options: PlaygroundOptions) {
		this.#options = options
		this.#cleanup = collectPlaygroundKeys(options.plugins)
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
			template.innerHTML = new VeneerMarkupPolicy(root.ownerDocument.defaultView ?? window).trust(
				markup,
			)
			for (const figure of figures) this.#equip(figure, template.content)
		}
	}

	/** Ends every edited example, aborts pending checks, and drops the listeners of the controls. */
	destroy(): void {
		this.#lifetime.abort()
		for (const pause of this.#pauses.values()) window.clearTimeout(pause)
		for (const check of this.#checks.values()) check.abort()
		for (const edit of this.#edits.values()) this.#teardown(edit)
		this.#pauses.clear()
		this.#checks.clear()
		this.#edits.clear()
		this.#revisions.clear()
		this.#authored.clear()
		this.#custom.clear()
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
		const lines = buildElement(
			document,
			'pre',
			`${PLAYGROUND_FIELD} position-absolute top-0 start-0 h-100 mb-0 overflow-hidden`,
		)
		lines.inert = true
		lines.id = `${id}-script`
		lines.append(script)
		const program = document.createElement('textarea')
		program.className = `${PLAYGROUND_FIELD} position-relative shadow-none field-sizing-content resize-none`
		program.id = `${id}-script-editor`
		program.wrap = 'off'
		program.spellcheck = false
		program.autocapitalize = 'off'
		program.setAttribute('autocorrect', 'off')
		program.translate = false
		program.ariaLabel = `Edit the JavaScript of ${name}`
		const scriptFrame = buildElement(document, 'div', 'position-relative min-w-max')
		scriptFrame.append(lines, program)
		const sheet = buildElement(document, 'div', PLAYGROUND_BOX)
		sheet.append(scriptFrame)

		const html = this.#copier(document, copy.id, `${copy.id}-copy`, 'Copy HTML')
		const markup = this.#label(document, 'HTML', html)
		const module = this.#label(
			document,
			'JavaScript',
			this.#copier(document, program.id, `${lines.id}-copy`, 'Copy JavaScript'),
		)
		const state = buildElement(
			document,
			'div',
			'd-flex align-items-start gap-2 flex-grow-1 min-w-0 small rounded px-2 py-1',
		)
		state.dataset.vnTone = 'secondary'
		const glyph = buildElement(document, 'span', 'status-dot flex-shrink-0 mt-1')
		glyph.ariaHidden = 'true'
		const words = buildElement(document, 'output', 'min-w-0', PLAYGROUND_INVITATION)
		words.setAttribute('for', `${editor.id} ${program.id}`)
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

		const example: PlaygroundExample = {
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
			program,
			script,
			parts: [markup, module, sheet],
			reset,
			state,
		}
		this.#examples.set(figure, example)
		// The editors join the page on the first opening, so closed examples lay out nothing.
		panel.addEventListener(
			'show.bs.collapse',
			(event) => {
				if (event.target !== panel) return
				toggle.classList.add('active')
				if (inner.isConnected) {
					this.#arrange(example, this.#shown(example))
					return
				}
				editor.value = source.text
				this.#paint(layer, tokenizeSource(source.text))
				const text = this.#write(example, this.#parse(example, source.text))
				this.#authored.set(example, text)
				panel.append(inner)
			},
			{ signal },
		)
		// A button takes the focus only after its panel shows.
		panel.addEventListener(
			'shown.bs.collapse',
			(event) => {
				if (event.target === panel) this.#arrange(example, this.#shown(example))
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
		editor.addEventListener('input', () => this.#wait(example, 'markup'), { signal })
		program.addEventListener('beforeinput', (event) => this.#indent(event, program), { signal })
		program.addEventListener('input', () => this.#wait(example, 'script'), { signal })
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
		template.innerHTML = new VeneerMarkupPolicy(editor.ownerDocument.defaultView ?? window).trust(
			expandSource(text, source.folds),
		)
		return template.content
	}

	#shown(example: PlaygroundExample): boolean {
		return this.#custom.has(example) || example.program.value !== ''
	}

	// Shows the generated script of a markup in the JavaScript editor, or hides the editor without one.
	#write(example: PlaygroundExample, root: DocumentFragment): string {
		const lines = collectScript(root, this.#options.plugins, example.classes)
		const text = renderScript(lines)
		example.program.value = text
		this.#paint(example.script, tokenizeText(text, PLAYGROUND_GRAMMARS.script))
		this.#arrange(example, text !== '')
		return text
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

	// Cancels any pending pause or syntax check for an example and advances its revision.
	#bump(example: PlaygroundExample): number {
		window.clearTimeout(this.#pauses.get(example))
		this.#pauses.delete(example)
		this.#checks.get(example)?.abort()
		this.#checks.delete(example)
		const revision = (this.#revisions.get(example) ?? 0) + 1
		this.#revisions.set(example, revision)
		return revision
	}

	#teardown({ scopes, stage }: PlaygroundEdit): void {
		for (const scope of scopes) attempt(() => scope.destroy())
		const registry = new VeneerRegistry(stage.ownerDocument)
		for (const element of [stage, ...stage.querySelectorAll<HTMLElement>('*')])
			for (const plugin of this.#cleanup) {
				const component = registry.component(plugin, element)
				if (component !== undefined) attempt(() => destroyComponent(component))
			}
	}

	#wait(example: PlaygroundExample, origin: 'markup' | 'script'): void {
		const { copy, editor, layer, program, reset, script, source } = example
		const authoredScript = this.#authored.get(example) ?? ''
		if (origin === 'markup') {
			// The color follows each key, because the text of the editor itself is transparent.
			this.#paint(layer, tokenizeSource(editor.value))
			copy.textContent = expandSource(editor.value, source.folds)
		} else {
			this.#paint(script, tokenizeText(program.value, PLAYGROUND_GRAMMARS.script))
			if (
				program.value === authoredScript &&
				editor.value === source.text &&
				!this.#edits.has(example)
			)
				this.#custom.delete(example)
			else this.#custom.add(example)
		}
		reset.disabled =
			editor.value === source.text &&
			(!this.#custom.has(example) || program.value === authoredScript) &&
			!this.#edits.has(example)
		const revision = this.#bump(example)
		this.#pauses.set(
			example,
			window.setTimeout(() => void this.#apply(example, revision), PLAYGROUND_PAUSE),
		)
	}

	async #apply(example: PlaygroundExample, revision: number): Promise<void> {
		if (this.#lifetime.signal.aborted || this.#revisions.get(example) !== revision) return
		this.#pauses.delete(example)
		const { editor, program, reset, source, specimen, state, whole } = example
		const authoredScript = this.#authored.get(example) ?? ''
		// A change that a person takes back is no edit, so the authored nodes stand and Reset stays off.
		if (
			!this.#edits.has(example) &&
			editor.value === source.text &&
			(!this.#custom.has(example) || program.value === authoredScript)
		) {
			this.#custom.delete(example)
			reset.disabled = true
			writeStatus(state, PLAYGROUND_INVITATION, 'secondary')
			return
		}
		const fault = inspectSource(editor.value)
		if (fault !== undefined) {
			writeStatus(state, `${fault} The example keeps its last result.`, 'warning')
			return
		}
		const document = editor.ownerDocument
		const content = this.#parse(example, editor.value)
		const removed = cleanSource(content)
		const scriptText = this.#custom.has(example) ? program.value : this.#write(example, content)
		if (scriptText.trim() !== '') {
			const check = new AbortController()
			this.#checks.set(example, check)
			const syntax = await inspectScript(document, scriptText, check.signal)
			if (this.#checks.get(example) === check) this.#checks.delete(example)
			if (this.#lifetime.signal.aborted || this.#revisions.get(example) !== revision) return
			if (syntax !== undefined) {
				writeStatus(state, syntax, 'warning')
				return
			}
		}
		const held = this.#edits.get(example)
		if (held !== undefined) this.#teardown(held)
		// A fresh stage drops every listener that the last run placed on the example.
		const fill = specimen.classList.contains('card') ? '' : 'd-flex flex-column flex-fill'
		const stage = whole
			? buildElement(document, 'div', fill)
			: Object.assign(document.createElement(specimen.localName), { className: specimen.className })
		// Findings that the authored example carries by itself stay quiet across edits.
		const absent = held === undefined ? findStrayId(specimen) : held.absent
		const known = held?.known ?? collectClasses(this.#parse(example, source.text))
		if (held === undefined) specimen.replaceWith(stage)
		else held.stage.replaceWith(stage)
		stage.replaceChildren(content)
		const scopes: VeneerInterface[] = []
		const edit: PlaygroundEdit = { stage, scopes, absent, known }
		this.#edits.set(example, edit)
		const error =
			scriptText.trim() === ''
				? undefined
				: executeScript(stage, scriptText, PLAYGROUND_MODULES, scopes)
		// A Reset, a newer key, or destroy() during a run releases any late scopes and stays quiet.
		if (this.#lifetime.signal.aborted || this.#revisions.get(example) !== revision) {
			this.#teardown(edit)
			return
		}
		if (!scopes.some((scope) => scope.root === stage))
			scopes.push(createVeneer(stage, { plugins: [] }))
		const warning =
			removed > 0
				? 'Scripts and inline handlers do not run here.'
				: (error ?? this.#warn(example, stage, absent, known))
		if (warning !== undefined) writeStatus(state, warning, 'warning')
		else writeStatus(state, 'Updated.', 'success')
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
		this.#bump(example)
		const { copy, editor, layer, reset, source, specimen, state } = example
		const edit = this.#edits.get(example)
		if (edit !== undefined) {
			this.#edits.delete(example)
			this.#teardown(edit)
			edit.stage.replaceWith(specimen)
		}
		this.#custom.delete(example)
		editor.value = source.text
		this.#paint(layer, tokenizeSource(source.text))
		const text = this.#write(example, this.#parse(example, source.text))
		this.#authored.set(example, text)
		copy.textContent = expandSource(source.text, source.folds)
		// The focus moves before the button turns off, so it does not fall to the page.
		if (editor.ownerDocument.activeElement === reset) editor.focus({ preventScroll: true })
		reset.disabled = true
		writeStatus(state, 'The authored example is back.', 'secondary')
	}
}
