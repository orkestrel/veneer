import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	buildMatrixSubjects,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	scanMatrixIdle,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { adoptSheet, readPixels } from '@orkestrel/test/browser'
import { createBootstrapPlugins, createVeneer, createVeneerCopierPlugin } from '@src/browser'
import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	PLAYGROUND_INVITATION,
	PLAYGROUND_PAUSE,
	SECTIONS,
} from '../../../app/browser/constants.js'
import { createSection } from '../../../app/browser/factories.js'
import { tokenizeSource } from '../../../app/browser/helpers.js'
import { readLabelFindings } from '../../setupBrowser.js'
import { Playground } from '../../../app/browser/Playground.js'
import playgroundMatrix from '../../fixtures/matrices/playground.md?raw'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

// The text that a person types for each finding of the matrix, and for a fault.
const PLAYGROUND_TEXTS: Readonly<Record<string, string>> = {
	unread: '<p>Lane</p>',
	nothing: '<p>Lane</p>',
	page: '<p>Lane</p>',
	removed: '<p onclick="run()">Lane</p>',
	stray: '<label for="lane-absent">Lane</label>',
	fault: '<p>Lane',
}

// The start of each sentence of the state line, the longer of two that start alike first.
const PLAYGROUND_WORDS = [
	[PLAYGROUND_INVITATION, 'invitation'],
	['Updated. The page script is off until Reset.', 'off'],
	['Updated.', 'updated'],
	['Scripts and inline handlers do not run here.', 'refused'],
	['for names lane-absent', 'stray'],
	['Line 1: p has no closing tag.', 'fault'],
	['The authored example is back.', 'back'],
] as const

// The phase that Reset and the shown nodes tell after a pause that finds no fault.
const PLAYGROUND_PHASES: Readonly<Record<string, string>> = {
	'disabled nodes': 'authored',
	'enabled scope': 'edited',
}

describe('Playground', () => {
	it('shows an edit in the example, starts its components, and returns the authored nodes on Reset', async () => {
		const section = createSection(
			document,
			requireValue(SECTIONS.find(({ id }) => id === 'collapse')),
			new Map(),
		)
		const screen = document.createElement('main')
		screen.append(section)
		document.body.append(screen)
		const plugins = [...createBootstrapPlugins(), createVeneerCopierPlugin()]
		const scope = createVeneer(section, { plugins })
		const playground = new Playground({ plugins })
		try {
			playground.reveal(screen)
			playground.reveal(screen)
			const figure = requireValue(section.querySelector('figure.card'))
			const toggles = figure.querySelectorAll<HTMLElement>('[aria-label="Edit code"]')
			expect(toggles).toHaveLength(1)
			for (const caption of section.querySelectorAll('figcaption'))
				expect(readLabelFindings(caption)).toStrictEqual([])
			const specimen = requireValue(figure.querySelector<HTMLElement>('.card-body'))
			const authored = [...specimen.childNodes]
			await userEvent.click(requireValue(toggles[0]))
			const editor = requireValue(figure.querySelector('textarea'))
			const state = requireValue(figure.querySelector('output[for$="-editor"]'))
			const reset = requireValue(figure.querySelector('[aria-label="Reset"]'))
			expect(editor.value).not.toBe('')
			editor.focus()
			editor.select()
			await userEvent.keyboard('<div>')
			await waitForCondition('the open tag is named', () => state.textContent.startsWith('Line 1'))
			expect([...specimen.childNodes]).toStrictEqual(authored)
			editor.select()
			document.execCommand(
				'insertText',
				false,
				'<div>\n  <button type="button" class="btn btn-body" data-bs-toggle="collapse" data-bs-target="#lane" onclick="location.reload()">Lane</button>\n  <div class="collapse" id="lane">North</div>\n</div>',
			)
			await waitForCondition('the edit shows', () => specimen.querySelector('#lane') !== null)
			const button = requireValue(specimen.querySelector('button'))
			expect(button.hasAttribute('onclick')).toBe(false)
			expect(state.textContent).toBe('Scripts and inline handlers do not run here.')
			await userEvent.click(button)
			await waitForCondition(
				'the edited collapse opens',
				() => specimen.querySelector('#lane.collapse.show') !== null,
			)
			const copy = requireValue(figure.querySelector('pre[id$="-text"]'))
			expect(copy.textContent).toBe(editor.value)
			await userEvent.click(reset)
			expect([...specimen.childNodes]).toStrictEqual(authored)
			expect(copy.textContent).not.toContain('lane')
		} finally {
			playground.destroy()
			scope.destroy()
			screen.remove()
		}
	})

	it('keeps the authored nodes and Reset off after a change is typed and undone inside the pause', async () => {
		const section = createSection(
			document,
			requireValue(SECTIONS.find(({ id }) => id === 'collapse')),
			new Map(),
		)
		const screen = document.createElement('main')
		screen.append(section)
		document.body.append(screen)
		const plugins = createBootstrapPlugins()
		const scope = createVeneer(section, { plugins })
		const playground = new Playground({ plugins })
		try {
			playground.reveal(screen)
			const figure = requireValue(section.querySelector('figure.card'))
			const specimen = requireValue(figure.querySelector<HTMLElement>('.card-body'))
			const authored = [...specimen.childNodes]
			await userEvent.click(requireValue(figure.querySelector('[aria-label="Edit code"]')))
			const editor = requireValue(figure.querySelector('textarea'))
			const state = requireValue(figure.querySelector('output[for$="-editor"]'))
			const reset = requireValue(figure.querySelector<HTMLButtonElement>('[aria-label="Reset"]'))
			const text = editor.value
			const words = state.textContent
			editor.focus()
			document.execCommand('insertText', false, 'x')
			expect([editor.value === text, reset.disabled]).toStrictEqual([false, false])
			document.execCommand('delete')
			expect([editor.value === text, reset.disabled]).toStrictEqual([true, true])
			// The pause ends with no event when it changes nothing, so a later timer stands after it.
			await waitForDelay(PLAYGROUND_PAUSE + 50)
			expect([...specimen.childNodes]).toStrictEqual(authored)
			expect([reset.disabled, state.textContent]).toStrictEqual([true, words])
		} finally {
			playground.destroy()
			scope.destroy()
			screen.remove()
		}
	})

	it.each([
		['longest', 'charts', 'charts-days-title'],
		['widest', 'map-pins', 'map-pins-route-title'],
	])(
		'shows the %s source in color behind the editor glyph for glyph at 412 px, through keys, undo, and Reset',
		async (_name, id, title) => {
			const sheet = adoptSheet(bootstrapSheet + stylesSheet)
			await page.viewport(412, 860)
			const section = createSection(
				document,
				requireValue(SECTIONS.find((entry) => entry.id === id)),
				new Map(),
			)
			document.body.append(section)
			const plugins = createBootstrapPlugins()
			const scope = createVeneer(section, { plugins })
			const playground = new Playground({ plugins })
			try {
				playground.reveal(document.body)
				const figure = requireValue(section.querySelector(`[aria-labelledby="${title}"]`))
				requireValue(figure.querySelector<HTMLElement>('[aria-label="Edit code"]')).click()
				const editor = requireValue(figure.querySelector('textarea'))
				const layer = requireValue(figure.querySelector('code.syntax'))
				const block = requireValue(layer.parentElement)
				const box = requireValue(editor.closest('.syntax-field'))
				await waitForCondition('the panel stands open', () => editor.clientHeight > 0)
				const source = editor.value
				expect(layer.textContent).toBe(source)
				expect(layer.querySelectorAll('.syntax-tag').length).toBeGreaterThan(0)
				// One text for a screen reader: the code behind the editor takes no part.
				expect([block.inert, block.contains(document.activeElement)]).toStrictEqual([true, false])
				const range = document.createRange()
				range.selectNodeContents(layer)
				const edge = Math.max(...Array.from(range.getClientRects(), ({ right }) => right))
				const area = editor.getBoundingClientRect()
				expect(Math.abs(edge + readPixels(editor, 'padding-right') - area.right)).toBeLessThan(1)
				expect(Math.abs(area.width - editor.scrollWidth)).toBeLessThan(1)
				expect(block.getBoundingClientRect()).toStrictEqual(area)
				expect(box.scrollWidth).toBeGreaterThan(box.clientWidth)

				// Each step changes other tokens: one text, one more tag, an open comment, and its end.
				editor.focus({ preventScroll: true })
				for (const [at, text] of [
					[source.indexOf('class="') + 7, 'mt-3 '],
					[source.indexOf('>') + 1, '<b>One &amp; two</b>\n'],
					[0, '<!--'],
					[4, ' a -->'],
					[0, ' '],
				] as const) {
					editor.setSelectionRange(at, at)
					document.execCommand('insertText', false, text)
					expect(
						Array.from(layer.childNodes, (node) => [node.textContent, node.parentNode === layer]),
					).toStrictEqual(tokenizeSource(editor.value).map((token) => [token.text, true]))
					expect(Array.from(layer.children, ({ className }) => className)).toStrictEqual(
						tokenizeSource(editor.value).flatMap(({ family }) =>
							family === undefined ? [] : [`syntax-${family}`],
						),
					)
				}
				document.execCommand('undo')
				expect(layer.textContent).toBe(editor.value)
				requireValue(figure.querySelector<HTMLElement>('[aria-label="Reset"]')).click()
				expect([editor.value, layer.textContent]).toStrictEqual([source, source])
			} finally {
				playground.destroy()
				scope.destroy()
				section.remove()
				sheet.release()
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it('matches every row of the playground matrix that an example can reach, beside a planted outcome', async () => {
		const matrix = parseMatrix('playground', playgroundMatrix)
		const lanes = [
			...buildMatrixSubjects({
				event: ['type', 'reset', 'destroy'],
				text: ['same', 'clean', 'fault'],
				held: [true, false],
				finding: ['unread'],
				view: ['open'],
			}),
			...buildMatrixSubjects({
				event: ['settle'],
				text: ['clean'],
				held: [true, false],
				finding: ['nothing', 'page', 'removed', 'stray'],
				view: ['open'],
			}),
			// The authored text drops no script and loses no id, so it reads these findings alone.
			...buildMatrixSubjects({
				event: ['settle'],
				text: ['same'],
				held: [true],
				finding: ['nothing', 'page'],
				view: ['open'],
			}),
			...buildMatrixSubjects({
				event: ['settle'],
				text: ['fault'],
				held: [true, false],
				finding: ['unread'],
				view: ['open'],
			}),
			...buildMatrixSubjects({
				event: ['settle'],
				text: ['same'],
				held: [false],
				finding: ['unread'],
				view: ['open', 'closed', 'away'],
			}),
			...buildMatrixSubjects({
				event: ['settle'],
				text: ['clean'],
				held: [false],
				finding: ['nothing'],
				view: ['closed', 'away'],
			}),
		]
		const screen = document.createElement('main')
		screen.append(
			...['tokens', 'typography', 'buttons', 'progress'].map((name) =>
				createSection(document, requireValue(SECTIONS.find(({ id }) => id === name)), new Map()),
			),
		)
		document.body.append(screen)
		const plugins = createBootstrapPlugins()
		const scope = createVeneer(screen, { plugins })
		const playground = new Playground({ plugins })
		const lines: MatrixCase[] = []
		const controls: MatrixCase[] = []
		const phases: MatrixCase[] = []
		const colors: MatrixCase[] = []
		try {
			playground.reveal(screen)
			const figures = [...screen.querySelectorAll('figure')].filter(
				(figure) =>
					figure.querySelector(':scope [aria-label="Edit code"]') !== null &&
					figure.querySelector(':scope > .card') === null,
			)
			const hooked = figures.filter((figure) =>
				/ data-(?!bs-|vn-)/u.test(figure.querySelector('pre[id$="-text"]')?.textContent ?? ''),
			)
			const plain = figures.filter((figure) => !hooked.includes(figure))
			const pages = lanes.filter(({ finding }) => finding === 'page')
			const rest = lanes.filter(({ finding }) => finding !== 'page')
			const stands = [...pages, ...rest].map((subject, index) => ({
				subject,
				figure: requireValue([...hooked.slice(0, pages.length), ...plain][index]),
			}))
			const closed = requireValue(plain[rest.length])
			for (const { figure } of stands)
				requireValue(figure.querySelector<HTMLElement>('[aria-label="Edit code"]')).click()
			const examples = stands.map(({ subject, figure }) => ({
				subject,
				figure,
				editor: requireValue(figure.querySelector('textarea')),
				reset: requireValue(figure.querySelector<HTMLButtonElement>('[aria-label="Reset"]')),
				state: requireValue(figure.querySelector('output[for$="-editor"]')),
				copy: requireValue(figure.querySelector('pre[id$="-text"]')),
				authored: figure.querySelector('pre[id$="-text"]')?.textContent ?? '',
				specimen: requireValue(figure.querySelector(':scope > :not(figcaption)')),
				source: requireValue(figure.querySelector('textarea')).value,
				node: requireValue(figure.querySelector(':scope > :not(figcaption)')).firstChild,
			}))
			// An example that holds an edit took one before, and each other one had a fault, so no later
			// event reads the words that it writes as words that stood.
			for (const { subject, editor } of examples) {
				editor.focus()
				editor.select()
				document.execCommand(
					'insertText',
					false,
					subject.held === true ? '<b>Berth</b>' : '<b>Berth',
				)
			}
			await waitForDelay(PLAYGROUND_PAUSE + 50)
			// The text, the event, and the reading of a key and of Reset stand in one task, ahead of every
			// pause. A pause that ends dispatches nothing, so a later timer stands after it.
			for (const { events, pauses } of [
				{ events: ['settle'], pauses: [PLAYGROUND_PAUSE + 50] },
				{ events: ['type', 'reset'], pauses: [] },
				{ events: ['destroy'], pauses: [PLAYGROUND_PAUSE + 50] },
			]) {
				const taken = examples
					.filter(({ subject }) => events.includes(String(subject.event)))
					.map((example) => ({ ...example, before: example.state.textContent }))
				for (const { subject, figure, editor, reset, source } of taken) {
					editor.focus()
					editor.select()
					document.execCommand(
						'insertText',
						false,
						subject.text === 'same'
							? source
							: requireValue(
									PLAYGROUND_TEXTS[String(subject.text === 'fault' ? 'fault' : subject.finding)],
								),
					)
					for (const button of subject.event === 'reset' ? [reset] : []) button.click()
					for (const toggle of subject.view === 'closed'
						? figure.querySelectorAll<HTMLElement>('[aria-label="Edit code"]')
						: [])
						toggle.click()
					figure.hidden = subject.view === 'away'
				}
				for (const ended of events.includes('destroy') ? [playground] : []) ended.destroy()
				for (const pause of pauses) await waitForDelay(pause)
				for (const example of taken) {
					const { subject, authored, before, copy, editor, reset, specimen, state } = example
					const { event, held, text, view } = subject
					const said = state.textContent
					const words =
						event !== 'settle' && said === before
							? 'standing'
							: (PLAYGROUND_WORDS.find(([start]) => said.startsWith(start))?.[1] ?? said)
					const off = reset.disabled ? 'disabled' : 'enabled'
					const runs = specimen.firstChild === example.node ? 'nodes' : 'scope'
					const back = event === 'reset' && words === 'back'
					lines.push({ subject, observed: { words } })
					for (const live of event === 'destroy' ? [] : [subject])
						controls.push({
							subject: {
								...live,
								text: back ? 'same' : requireValue(text),
								held: !back && (held === true || (event === 'settle' && text === 'clean')),
							},
							observed: {
								reset: off,
								runs,
								copies:
									new Map([
										[editor.value, 'typed'],
										[authored, 'authored'],
									]).get(copy.textContent) ?? 'stale',
							},
						})
					for (const settled of event === 'settle' ? [subject] : [])
						phases.push({
							subject: { ...settled, from: 'waiting' },
							observed: {
								to: words === 'fault' ? 'faulty' : (PLAYGROUND_PHASES[`${off} ${runs}`] ?? 'stale'),
							},
						})
					const layer = requireValue(example.figure.querySelector('code.syntax'))
					colors.push({
						subject: { view: requireValue(view) },
						observed: {
							ink:
								layer.innerHTML !== '' &&
								Array.from(layer.childNodes, (node) => node.textContent).join('\n') ===
									tokenizeSource(editor.value)
										.map((token) => token.text)
										.join('\n')
									? 'current'
									: 'stale',
						},
					})
				}
			}
			colors.push({
				subject: { view: 'unopened' },
				observed: { ink: closed.querySelector('code.syntax') === null ? 'empty' : 'current' },
			})
		} finally {
			playground.destroy()
			scope.destroy()
			screen.remove()
		}
		const line = filterMatrixRows(matrix, (row) => row.section === 'State line')
		expect(scanMatrixCases(line, lines)).toStrictEqual([])
		expect(
			scanMatrixIdle(
				line,
				lines.map(({ subject }) => subject),
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Controls'),
				controls,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions'),
				phases,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Color'),
				colors,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(line, 'playground-18', 'words', 'updated'), lines).map(
				({ rule }) => rule,
			),
		).toContain('outcome')
	})
})
