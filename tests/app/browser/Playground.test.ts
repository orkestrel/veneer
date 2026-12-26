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
import { adoptSheet, readPixels, readStyle } from '@orkestrel/test/browser'
import * as browser from '@src/browser'
import {
	createBootstrapPlugins,
	createBootstrapPopoverPlugin,
	createBootstrapTooltipPlugin,
	createVeneer,
	createVeneerAttachPlugin,
	createVeneerAutocompletePlugin,
	createVeneerCalendarPlugin,
	createVeneerComboboxPlugin,
	createVeneerConfirmPlugin,
	createVeneerCopierPlugin,
	createVeneerDragPlugin,
	createVeneerFollowPlugin,
	createVeneerFullscreenPlugin,
	createVeneerIntakePlugin,
	createVeneerMenuPlugin,
	createVeneerOverflowPlugin,
	createVeneerPalettePlugin,
	createVeneerPasswordPlugin,
	createVeneerPlayerPlugin,
	createVeneerPopoutPlugin,
	createVeneerResizerPlugin,
	createVeneerRovePlugin,
	createVeneerSplitterPlugin,
	createVeneerTaggerPlugin,
	createVeneerTimePlugin,
	createVeneerTimerPlugin,
	createVeneerToasterPlugin,
	createVeneerTreePlugin,
	createVeneerWakePlugin,
	createVeneerWizardPlugin,
	VeneerRegistry,
} from '@src/browser'
import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	FRAGMENTS,
	PLAYGROUND_FACTORIES,
	PLAYGROUND_MEASURE,
	PLAYGROUND_INVITATION,
	PLAYGROUND_PAUSE,
	SECTIONS,
} from '../../../app/browser/constants.js'
import { createSection } from '../../../app/browser/factories.js'
import {
	collectScript,
	expandSource,
	nameFactory,
	readSource,
	renderScript,
	tokenizeSource,
} from '../../../app/browser/helpers.js'
import { Reference } from '../../../app/browser/Reference.js'
import { readLabelFindings } from '../../setupBrowser.js'
import { Playground } from '../../../app/browser/Playground.js'
import playgroundMatrix from '../../fixtures/matrices/playground.md?raw'
import scriptMatrix from '../../fixtures/matrices/script.md?raw'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

// The text that a person types for each finding of the matrix, and for a fault.
const PLAYGROUND_TEXTS: Readonly<Record<string, string>> = {
	unread: '<p>Lane</p>',
	nothing: '<p>Lane</p>',
	page: '<p data-tone="light">Lane</p>',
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

// Every plugin that the package creates from the markup alone, in the order of the page.
const SCRIPT_PLUGINS = [
	...createBootstrapPlugins(),
	createBootstrapTooltipPlugin({ boot: true }),
	createBootstrapPopoverPlugin({ boot: true }),
	createVeneerCopierPlugin(),
	createVeneerAutocompletePlugin(),
	createVeneerComboboxPlugin(),
	createVeneerTaggerPlugin(),
	createVeneerPalettePlugin(),
	createVeneerMenuPlugin(),
	createVeneerDragPlugin(),
	createVeneerFollowPlugin(),
	createVeneerToasterPlugin(),
	createVeneerFullscreenPlugin(),
	createVeneerTimePlugin(),
	createVeneerTimerPlugin(),
	createVeneerPasswordPlugin(),
	createVeneerCalendarPlugin(),
	createVeneerWizardPlugin(),
	createVeneerPlayerPlugin(),
	createVeneerPopoutPlugin(),
	createVeneerRovePlugin(),
	createVeneerOverflowPlugin(),
	createVeneerWakePlugin(),
	createVeneerTreePlugin(),
	createVeneerSplitterPlugin(),
	createVeneerIntakePlugin(),
	createVeneerAttachPlugin(),
	createVeneerConfirmPlugin(),
	createVeneerResizerPlugin(),
]

// The address of each module that a printed import names, where the package is its built entry.
const SCRIPT_MODULES: Readonly<Record<string, string>> = {
	'@orkestrel/veneer/browser': new URL('../../../dist/src/browser/index.js', import.meta.url).href,
	'@orkestrel/form': new URL('/@id/@orkestrel/form', location.href).href,
	'@orkestrel/table': new URL('/@id/@orkestrel/table', location.href).href,
	'@orkestrel/table/browser': new URL('/@id/@orkestrel/table/browser', location.href).href,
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

	it('labels the markup and the script of an example, copies each with one button, and follows an edit to none and back', async () => {
		const sheet = adoptSheet(bootstrapSheet + stylesSheet)
		await page.viewport(412, 860)
		const section = createSection(
			document,
			requireValue(SECTIONS.find(({ id }) => id === 'collapse')),
			new Map(),
		)
		document.body.append(section)
		const plugins = [...createBootstrapPlugins(), createVeneerCopierPlugin()]
		const scope = createVeneer(section, { plugins })
		const playground = new Playground({ plugins })
		try {
			playground.reveal(document.body)
			const figure = requireValue(section.querySelector('figure.card'))
			const toggle = requireValue(figure.querySelector<HTMLElement>('[aria-label="Edit code"]'))
			const title = requireValue(figure.querySelector<HTMLElement>('[aria-label="Copy code"]'))
			const place = toggle.getBoundingClientRect().x
			const moves: MatrixCase[] = []
			title.focus()
			// A press from a script leaves the focus where it stands, as a press in Safari does.
			toggle.click()
			const editor = requireValue(figure.querySelector('textarea'))
			const html = requireValue(figure.querySelector<HTMLElement>('[aria-label="Copy HTML"]'))
			await waitForCondition(
				'the panel stands open',
				() => figure.querySelector('.collapsing') === null,
			)
			moves.push({
				subject: { holder: 'title', change: 'open' },
				observed: { focus: document.activeElement === html ? 'html' : 'lost' },
			})
			expect([title.checkVisibility(), toggle.getBoundingClientRect().x]).toStrictEqual([
				false,
				place,
			])
			const script = requireValue(figure.querySelector('pre[id$="-script"]'))
			const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
			const labels = [...figure.querySelectorAll<HTMLElement>('.vstack > .small')].filter(
				(row) => row.querySelector('[command]') !== null,
			)
			const authored = script.textContent
			expect(labels.map((row) => row.textContent)).toStrictEqual(['HTML', 'JavaScript'])
			expect(authored).toContain('plugins: [createBootstrapCollapsePlugin()]')
			expect(script.querySelector('.syntax-keyword')?.textContent).toBe('import')
			region.focus()
			expect([document.activeElement === region, region.ariaLabel]).toStrictEqual([
				true,
				`JavaScript of ${figure.querySelector('.fw-semibold')?.textContent}`,
			])
			expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
			const box = requireValue(editor.closest('.syntax-field'))
			for (const [part, other, names] of [
				[region, box, ['border-top-width', 'border-radius', 'background-color', 'max-height']],
				[script, editor, ['font-family', 'font-size', 'line-height', 'padding', 'white-space']],
			] as const)
				expect(names.map((name) => readStyle(part, name))).toStrictEqual(
					names.map((name) => readStyle(other, name)),
				)
			const copied: unknown[] = []
			section.addEventListener('copy.vn.copier', (event) => {
				copied.push(event instanceof CustomEvent ? event.detail.text : undefined)
			})
			for (const button of labels.flatMap((row) => [...row.querySelectorAll('button')]))
				await userEvent.click(button)
			expect(copied).toStrictEqual([editor.value, authored])

			const button = '<button type="button" data-bs-toggle="button">Lane</button>'
			for (const [text, shown, holder, part] of [
				['<p>Lane</p>', '', 'html', html],
				[button, 'createBootstrapButtonPlugin', 'title', title],
				['<p>Berth</p>', '', 'script', region],
			] as const) {
				editor.focus()
				editor.select()
				document.execCommand('insertText', false, text)
				part.focus()
				await waitForCondition('the script follows', () =>
					shown === '' ? script.textContent === '' : script.textContent.includes(shown),
				)
				expect([...labels, region].map((block) => block.checkVisibility())).toStrictEqual(
					[1, 2, 3].map(() => shown !== ''),
				)
				expect(title.checkVisibility()).toBe(shown === '')
				moves.push({
					subject: { holder, change: shown === '' ? 'leave' : 'come' },
					observed: {
						focus:
							[
								{ name: 'html', button: html },
								{ name: 'title', button: title },
							].find((row) => row.button === document.activeElement)?.name ?? 'lost',
					},
				})
			}
			const focus = filterMatrixRows(
				parseMatrix('playground', playgroundMatrix),
				(row) => row.section === 'Focus',
			)
			expect(scanMatrixCases(focus, moves)).toStrictEqual([])
			expect(
				scanMatrixIdle(
					focus,
					moves.map(({ subject }) => subject),
				),
			).toStrictEqual([])
			await userEvent.click(requireValue(figure.querySelector('[aria-label="Reset"]')))
			expect(script.textContent).toBe(authored)
			toggle.click()
			expect(title.checkVisibility()).toBe(true)
		} finally {
			playground.destroy()
			scope.destroy()
			section.remove()
			sheet.release()
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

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
				finding: ['nothing', 'page'],
				view: ['closed', 'away'],
			}),
		]
		const screen = document.createElement('main')
		screen.append(
			...['tokens', 'typography', 'buttons', 'progress', 'badge'].map((name) =>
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
		const scripts: MatrixCase[] = []
		const copies: MatrixCase[] = []
		try {
			playground.reveal(screen)
			const figures = [...screen.querySelectorAll('figure')].filter(
				(figure) =>
					figure.querySelector(':scope [aria-label="Edit code"]') !== null &&
					// The specimen of these examples stays in its place, so its first node tells what runs.
					figure.querySelector(':scope > .card-body')?.getAttributeNames().join() === 'class',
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
							},
						})
					const script = example.figure.querySelector('pre[id$="-script"]')?.textContent
					const needed = renderScript(collectScript(specimen, plugins))
					scripts.push({
						subject: { script: needed !== '', view: requireValue(view) },
						observed: {
							parts: [...example.figure.querySelectorAll('.collapse > .vstack > .d-none')].length
								? 'html'
								: 'both',
							title: example.figure
								.querySelector('[aria-label="Copy code"]')
								?.classList.contains('d-none')
								? 'hidden'
								: 'shown',
						},
					})
					for (const button of event === 'destroy' ? [] : ['code', 'script'])
						copies.push({
							subject: { text: back ? 'same' : requireValue(text), button },
							observed: {
								copies:
									button === 'code'
										? (new Map([
												[editor.value, 'typed'],
												[authored, 'authored'],
											]).get(copy.textContent) ?? 'stale')
										: script === needed
											? 'running'
											: 'stale',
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
			scripts.push({
				subject: { script: false, view: 'unopened' },
				observed: {
					parts: closed.querySelector('.collapse > .vstack') === null ? 'empty' : 'both',
					title: closed.querySelector('.d-none[aria-label="Copy code"]') ? 'hidden' : 'shown',
				},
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
		for (const [name, cases] of [
			['Script part', scripts],
			['Copy', copies],
		] as const) {
			const rows = filterMatrixRows(matrix, (row) => row.section === name)
			expect(scanMatrixCases(rows, cases)).toStrictEqual([])
			expect(
				scanMatrixIdle(
					rows,
					cases.map(({ subject }) => subject),
				),
			).toStrictEqual([])
		}
		expect(
			scanMatrixCases(replaceMatrixOutcome(line, 'playground-18', 'words', 'updated'), lines).map(
				({ rule }) => rule,
			),
		).toContain('outcome')
	})

	it('prints for each example the plugins that start a component on it, and no plugin that leaves none', () => {
		const names = Object.keys(browser).filter((name) => /^create[A-Z]\w*[a-z]Plugin$/u.test(name))
		expect(
			[
				...new Set(
					[...SCRIPT_PLUGINS, ...PLAYGROUND_FACTORIES, { name: 'sticky' }].map(({ name }) =>
						nameFactory(name),
					),
				),
			].toSorted(),
		).toStrictEqual(names.toSorted())
		const registry = new VeneerRegistry(document)
		const lifetime = new AbortController()
		// A press follows no link, sends no form, and opens no picker, and it still reaches every route.
		document.addEventListener(
			'click',
			(event) => {
				const targets = event.composedPath().filter((target) => target instanceof Element)
				for (const _ of targets.filter((target) => target.matches('a, [type="submit"], input')))
					event.preventDefault()
			},
			{ signal: lifetime.signal },
		)
		const stage = document.createElement('div')
		document.body.append(stage)
		const examples = Object.values(FRAGMENTS).flatMap((markup) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			return [
				...template.content.querySelectorAll(
					'figure[aria-labelledby] > :first-child:not(figcaption)',
				),
			].map((specimen) => readSource(specimen, true))
		})
		const lost: string[] = []
		const idle = new Set<string>()
		try {
			for (const { text, folds } of examples) {
				stage.innerHTML = expandSource(text, folds)
				const printed = collectScript(stage, SCRIPT_PLUGINS).plugins.map(({ name }) => name)
				const scope = createVeneer(stage, { plugins: SCRIPT_PLUGINS })
				const started = new Set<string>()
				for (const routes of [[], SCRIPT_PLUGINS.flatMap((plugin) => plugin.routes)]) {
					for (const { event, selector } of routes)
						for (const trigger of event === 'click' ? stage.querySelectorAll(selector) : [])
							trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
					for (const element of stage.querySelectorAll<HTMLElement>('*'))
						for (const plugin of SCRIPT_PLUGINS.filter(
							(candidate) => registry.component(candidate, element) !== undefined,
						))
							started.add(plugin.name)
				}
				scope.destroy()
				lost.push(...[...started].filter((name) => !printed.includes(name)))
				for (const name of printed.filter((entry) => !started.has(entry))) idle.add(name)
			}
		} finally {
			lifetime.abort()
			stage.remove()
		}
		expect(examples.length).toBeGreaterThan(800)
		expect(lost).toStrictEqual([])
		// A press takes the closed alert and toast away with their component, a queue holds its toasts in
		// a template, and one copy button names no element on purpose.
		expect([...idle].toSorted()).toStrictEqual(['alert', 'copier', 'toast'])
	})

	it('prints on the page the script that the whole package gives each example, and matches every row of the script matrix beside a planted outcome', () => {
		const matrix = parseMatrix('script', scriptMatrix)
		const families = filterMatrixRows(matrix, (row) => row.section === 'Families')
		const part = filterMatrixRows(matrix, (row) => row.section === 'Part')
		const prints: MatrixCase[] = []
		const parts: MatrixCase[] = []
		const strays: string[] = []
		const unsaid: string[] = []
		const wide: string[] = []
		const screen = document.createElement('main')
		screen.append(...SECTIONS.map((section) => createSection(document, section, new Map())))
		document.body.append(screen)
		const reference = new Reference(screen)
		try {
			reference.reveal(screen)
			for (const panel of screen.querySelectorAll('figcaption > [id$="-playground"]')) {
				// The panel writes its parts as it opens, and this event is how it hears of that.
				panel.dispatchEvent(new CustomEvent('show.bs.collapse'))
				const template = document.createElement('template')
				template.innerHTML =
					panel.parentElement?.querySelector('pre[id$="-text"]')?.textContent ?? ''
				const needs = collectScript(template.content, SCRIPT_PLUGINS)
				const text = panel.querySelector('pre[id$="-script"]')?.textContent ?? ''
				strays.push(...[panel.id].filter(() => text !== renderScript(needs)))
				parts.push({
					subject: {
						plugins: needs.plugins.length > 0,
						factories: needs.factories.length > 0,
						hooks: needs.hooks.length > 0,
					},
					observed: {
						head: /^\/\/ npm install .*\n[\s\S]*^import /mu.test(text) ? 'printed' : 'absent',
						part:
							panel.querySelectorAll('.vstack > :not(.d-none)').length === 5 ? 'shown' : 'absent',
					},
				})
				const [packages = ''] = /(?<=^\/\/ npm install ).*/u.exec(text) ?? []
				const imports = [...text.matchAll(/^import \{([^}]*)\} from '([^']*)'$/gmu)]
				const entry =
					imports.find(([, , module]) => module === '@orkestrel/veneer/browser')?.[1] ?? ''
				for (const { name } of [...needs.plugins, ...needs.factories]) {
					const factory = nameFactory(name)
					const engine = factory.slice(0, -'Plugin'.length)
					const call =
						[
							[`${factory}()`, 'plugin'],
							[`${factory}({ boot: true })`, 'boot'],
							[`${engine}(`, 'lines'],
						].find(([mark = '']) => text.includes(mark))?.[1] ?? 'missing'
					const own = packages.includes(`@orkestrel/${name}`)
					prints.push({
						subject: { family: name },
						observed: {
							home:
								call === 'lines'
									? 'factory'
									: factory.startsWith('createBootstrap')
										? 'bootstrap'
										: 'veneer',
							import: entry.includes(call === 'lines' ? engine : factory)
								? own
									? 'model'
									: 'browser'
								: 'absent',
							install: own ? name : packages.includes('@orkestrel/veneer') ? 'veneer' : 'absent',
							call,
							listens: new RegExp(`^//   .*\\.${name}\\b`, 'mu').test(text) ? 'listed' : 'silent',
							runner: call === 'lines' ? 'page' : 'scope',
						},
					})
				}
				// Only the selector of a hook can run past the measure, because it stays whole.
				wide.push(
					...text
						.split('\n')
						.filter((line) => line.startsWith('//') && line.length > PLAYGROUND_MEASURE)
						.filter((line) => !needs.hooks.includes(line.slice('//   '.length, -1))),
				)
				unsaid.push(...needs.hooks.filter((selector) => !text.includes(`\n//   ${selector}:`)))
				// A script without a plugin and without a host of its own shows what a hook alone prints.
				for (const family of needs.hooks.length > 0 && entry === '' ? ['hook'] : [])
					prints.push({
						subject: { family },
						observed: {
							home: 'page',
							import: imports.length === 0 ? 'absent' : 'browser',
							install: packages === '' ? 'absent' : 'veneer',
							call: text.includes('(document') ? 'plugin' : 'sentence',
							listens: text.includes('// Events:') ? 'listed' : 'silent',
							runner: needs.plugins.length === 0 ? 'page' : 'scope',
						},
					})
			}
		} finally {
			reference.destroy()
			screen.remove()
		}
		expect([strays, unsaid, wide]).toStrictEqual([[], [], []])
		expect(scanMatrixCases(families, prints)).toStrictEqual([])
		expect(scanMatrixCases(part, parts)).toStrictEqual([])
		for (const [rows, cases] of [
			[families, prints],
			[part, parts],
		] as const)
			expect(
				scanMatrixIdle(
					rows,
					cases.map(({ subject }) => subject),
				),
			).toStrictEqual([])
		// The checklist holds the screen from a checkbox, so no example shows the button of a wake lock.
		expect(
			[...new Set([...SCRIPT_PLUGINS, ...PLAYGROUND_FACTORIES].map(({ name }) => name))].filter(
				(name) => !prints.some(({ subject }) => subject.family === name),
			),
		).toStrictEqual(['wake'])
		expect(
			scanMatrixCases(replaceMatrixOutcome(families, 'script-2', 'call', 'plugin'), prints).map(
				({ rule }) => rule,
			),
		).toContain('outcome')
	})

	it.each([
		{
			home: 'bootstrap',
			figure: 'accordion-default-figure',
			press: (root: Document) => {
				requireValue(root.querySelector<HTMLElement>('.accordion-button.collapsed')).click()
			},
			reads: (root: Document) =>
				root.querySelector('.accordion-item:nth-child(2) .accordion-button')?.ariaExpanded,
			rest: 'false',
			answer: 'true',
		},
		{
			home: 'veneer',
			figure: 'splitter-horizontal',
			press: (root: Document) => {
				requireValue(root.querySelector('[role="separator"]')).dispatchEvent(
					new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
				)
			},
			reads: (root: Document) =>
				root.querySelector('[role="separator"]')?.getAttribute('aria-valuenow'),
			rest: '50',
			answer: '55',
		},
		...['flush-controls-changed', 'form-state-guard'].map((figure) => ({
			home: 'factory form',
			figure,
			press: (root: Document) => {
				const field = requireValue(root.querySelector('input'))
				field.value = 'NP-15'
				field.dispatchEvent(new InputEvent('input', { bubbles: true }))
			},
			reads: (root: Document) => root.querySelector('input')?.hasAttribute('data-vn-changed'),
			rest: false,
			answer: true,
		})),
		{
			home: 'factory form',
			figure: 'form-state-feedback',
			press: (root: Document) => {
				const field = requireValue(root.querySelector('input'))
				field.value = 'dispatch'
				field.dispatchEvent(new InputEvent('input', { bubbles: true }))
				field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
			},
			reads: (root: Document) => root.querySelector('input')?.classList.contains('is-invalid'),
			rest: false,
			answer: true,
		},
		{
			home: 'factory table',
			figure: 'data-tables-columns',
			press: (root: Document) => {
				requireValue(root.querySelector<HTMLElement>('[data-table-sort="reference"]')).click()
			},
			reads: (root: Document) => root.querySelector('tbody td')?.textContent,
			rest: 'Harbour',
			answer: 'Coastal',
		},
		{
			home: 'factory table',
			figure: 'data-tables-pages',
			press: (root: Document) => {
				const field = requireValue(root.querySelector<HTMLInputElement>('[type="search"]'))
				field.value = 'North'
				field.dispatchEvent(new InputEvent('input', { bubbles: true }))
			},
			reads: (root: Document) => root.querySelectorAll('tbody tr').length,
			rest: 3,
			answer: 1,
		},
		{
			home: 'factory mode',
			figure: 'color-modes-choice-figure',
			press: (root: Document) => {
				requireValue(root.querySelector<HTMLElement>('button[value="dark"]')).click()
			},
			reads: (root: Document) =>
				root.querySelector('[data-vn-mode]')?.getAttribute('data-bs-theme'),
			rest: 'light',
			answer: 'dark',
		},
	])(
		'runs the printed $home script of $figure on its printed markup in a page with the two sheets alone',
		async ({ figure, press, reads, rest, answer }) => {
			const section = createSection(
				document,
				requireValue(SECTIONS.find(({ id }) => figure.startsWith(`${id}-`))),
				new Map(),
			)
			document.body.append(section)
			const playground = new Playground({ plugins: SCRIPT_PLUGINS })
			const frame = document.createElement('iframe')
			try {
				playground.reveal(document.body)
				requireValue(section.querySelector(`#${figure}-playground`)).dispatchEvent(
					new CustomEvent('show.bs.collapse'),
				)
				const [markup, script] = ['text', 'script'].map((part) =>
					requireValue(section.querySelector(`#${figure}-playground-${part}`)?.textContent),
				)
				const code = requireValue(script).replaceAll(
					/(?<=^(?:import|\}).* from ')[^']*/gmu,
					(module) => requireValue(SCRIPT_MODULES[module]),
				)
				const loaded = new Promise((resolve) => {
					frame.addEventListener('load', resolve, { once: true })
				})
				frame.srcdoc = `<!doctype html><html><head><style>${bootstrapSheet}</style><style>${stylesSheet}</style></head><body>${markup}<script type="module">${code}</script></body></html>`
				document.body.append(frame)
				await loaded
				const inside = requireValue(frame.contentDocument)
				const before = reads(inside)
				press(inside)
				await waitForCondition('the printed script answers', () => reads(inside) !== before)
				expect(before).toBe(rest)
				expect(reads(inside)).toBe(answer)
			} finally {
				playground.destroy()
				frame.remove()
				section.remove()
			}
		},
	)
})
