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
import * as application from '@app/browser'
import * as core from '@src/core'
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
	createVeneerEditorPlugin,
	createVeneerPalettePlugin,
	createVeneerPasswordPlugin,
	createVeneerPlayerPlugin,
	createVeneerPopoutPlugin,
	createVeneerResizerPlugin,
	createVeneerRovePlugin,
	createVeneerSplitterPlugin,
	createVeneerTaggerPlugin,
	createVeneerClockPlugin,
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
	PLAYGROUND_GRAMMARS,
	PLAYGROUND_COMMENT_WIDTH,
	PLAYGROUND_INVITATION,
	PLAYGROUND_PAUSE,
	SECTIONS,
	SPECIMEN_MODULE,
	SPECIMEN_HOSTS,
} from '../../../app/browser/constants.js'
import { createSection } from '../../../app/browser/factories.js'
import {
	collectClasses,
	collectScript,
	collectSymbols,
	expandSource,
	findSpecimens,
	findStrayClass,
	findStrayStyle,
	findStrayTag,
	indentText,
	matchesMarkup,
	nameFactory,
	readSource,
	renderScript,
	tokenizeSource,
	tokenizeText,
} from '../../../app/browser/helpers.js'
import { createRemotePlugin } from '../../../app/browser/sections/plugins.js'
import { Reference } from '../../../app/browser/Reference.js'
import {
	closeSpecimen,
	driveSpecimen,
	driveSpecimens,
	measureSpecimen,
	openSpecimen,
	runScope,
	readLabelFindings,
	readSpecimen,
} from '../../setupBrowser.js'
import { Playground } from '../../../app/browser/Playground.js'
import playgroundMatrix from '../../fixtures/matrices/playground.md?raw'
import scriptMatrix from '../../fixtures/matrices/script.md?raw'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

// The text that a person types for each finding of the matrix, and for a fault.
const PLAYGROUND_TEXTS: Readonly<Record<string, string>> = {
	unread: '<p>Lane</p>',
	nothing: '<p>Lane</p>',
	removed: '<p onclick="run()">Lane</p>',
	tag: '<div>\n<tr><td>Lane</td></tr></div>',
	id: '<label for="lane-absent">Lane</label>',
	class: '<p class="btn-primry">Lane</p>',
	style: '<p style="color: redd">Lane</p>',
	fault: '<p>Lane',
}

// The start of each sentence of the state line, the longer of two that start alike first.
const PLAYGROUND_WORDS = [
	[PLAYGROUND_INVITATION, 'invitation'],
	['Updated. The page script is off until Reset.', 'off'],
	['Updated.', 'updated'],
	['Scripts and inline handlers do not run here.', 'refused'],
	['tr has no place in div, so the browser drops it.', 'tag'],
	['for names lane-absent', 'id'],
	['btn-primry is no class of Bootstrap or Veneer.', 'class'],
	['The browser refuses the style color: redd.', 'style'],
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
	createRemotePlugin(),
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
	createVeneerClockPlugin(),
	createVeneerTimerPlugin(),
	createVeneerPasswordPlugin(),
	createVeneerCalendarPlugin(),
	createVeneerWizardPlugin(),
	createVeneerPlayerPlugin(),
	createVeneerPopoutPlugin(),
	createVeneerRovePlugin(),
	createVeneerOverflowPlugin(),
	createVeneerEditorPlugin(),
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
	'@orkestrel/veneer': new URL('../../../dist/src/core/index.js', import.meta.url).href,
	'@orkestrel/contract': new URL('/@id/@orkestrel/contract', location.href).href,
	'@orkestrel/form/browser': new URL('/@id/@orkestrel/form/browser', location.href).href,
	'@orkestrel/form': new URL('/@id/@orkestrel/form', location.href).href,
	'@orkestrel/html': new URL('/@id/@orkestrel/html', location.href).href,
	'@orkestrel/markdown': new URL('/@id/@orkestrel/markdown', location.href).href,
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

	it('takes the code of a hook out of the script with the hook, returns it with the hook, and prints no script without any', async () => {
		const section = createSection(
			document,
			requireValue(SECTIONS.find(({ id }) => id === 'sidebars')),
			new Map(),
		)
		document.body.append(section)
		const playground = new Playground({ plugins: SCRIPT_PLUGINS })
		try {
			playground.reveal(document.body)
			const figure = requireValue(
				section.querySelector<HTMLElement>('figure[aria-labelledby="sidebars-rail-title"]'),
			)
			requireValue(figure.querySelector('figcaption > [id$="-playground"]')).dispatchEvent(
				new CustomEvent('show.bs.collapse'),
			)
			const editor = requireValue(figure.querySelector('textarea'))
			const script = requireValue(figure.querySelector('pre[id$="-script"]'))
			const authored = editor.value
			const whole = script.textContent
			expect(whole).toContain('this.#rail()')
			const plain = authored.replace(' data-navbar-rail ', ' ')
			for (const [text, has, lacks] of [
				[plain, 'this.#links()', '#rail()'],
				[plain.replace(' data-navbar-links', ''), '', 'Navbar'],
				[authored, whole, 'script of your own'],
			] as const) {
				editor.focus()
				editor.select()
				document.execCommand('insertText', false, text)
				await waitForDelay(PLAYGROUND_PAUSE + 50)
				expect(script.textContent).toContain(has)
				expect(script.textContent).not.toContain(lacks)
			}
			expect(script.textContent).toBe(whole)
		} finally {
			playground.destroy()
			section.remove()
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
				finding: ['nothing', 'page', 'removed', 'tag', 'id', 'class', 'style'],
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
			...['tokens', 'typography', 'buttons', 'progress', 'badge', 'card'].map((name) =>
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
			const hooked = figures.filter((figure) => {
				const specimen = requireValue(figure.querySelector(':scope > .card-body'))
				return collectScript(specimen, [], findSpecimens(figure)).classes.length > 0
			})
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
				for (const { authored, subject, figure, editor, reset, source } of taken) {
					editor.focus()
					editor.select()
					document.execCommand(
						'insertText',
						false,
						subject.text === 'same'
							? source
							: // The authored hooks stay, so the class of the page still runs the example.
								(PLAYGROUND_TEXTS[String(subject.text === 'fault' ? 'fault' : subject.finding)] ??
									`${authored}<p>Lane</p>`),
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
							: (PLAYGROUND_WORDS.find(([part]) => said.includes(part))?.[1] ?? said)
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
					const needed = renderScript(
						collectScript(specimen, plugins, findSpecimens(example.figure)),
					)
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

	it('orders every adjacent pair of findings in both source orders as Finding order rules, beside a planted outcome', async () => {
		const matrix = parseMatrix('playground', playgroundMatrix)
		const order = filterMatrixRows(matrix, (row) => row.section === 'Finding order')
		const pairs = [
			['removed', 'tag', `${PLAYGROUND_TEXTS.removed}\n${PLAYGROUND_TEXTS.tag}`],
			['tag', 'removed', `${PLAYGROUND_TEXTS.tag}\n${PLAYGROUND_TEXTS.removed}`],
			['tag', 'id', `${PLAYGROUND_TEXTS.tag}\n${PLAYGROUND_TEXTS.id}`],
			['id', 'tag', `${PLAYGROUND_TEXTS.id}\n${PLAYGROUND_TEXTS.tag}`],
			['id', 'class', `${PLAYGROUND_TEXTS.id}\n${PLAYGROUND_TEXTS.class}`],
			['class', 'id', `${PLAYGROUND_TEXTS.class}\n${PLAYGROUND_TEXTS.id}`],
			['class', 'style', `${PLAYGROUND_TEXTS.class}\n${PLAYGROUND_TEXTS.style}`],
			['style', 'class', `${PLAYGROUND_TEXTS.style}\n${PLAYGROUND_TEXTS.class}`],
			['style', 'page', 'before'],
			['page', 'style', 'after'],
		] as const
		const screen = document.createElement('main')
		screen.append(
			...['badge', 'buttons'].map((name) =>
				createSection(document, requireValue(SECTIONS.find(({ id }) => id === name)), new Map()),
			),
		)
		document.body.append(screen)
		const plugins = createBootstrapPlugins()
		const scope = createVeneer(screen, { plugins })
		const playground = new Playground({ plugins })
		const observed: MatrixCase[] = []
		try {
			playground.reveal(screen)
			const figures = [...screen.querySelectorAll('figure')].filter(
				(figure) =>
					figure.querySelector(':scope [aria-label="Edit code"]') !== null &&
					figure.querySelector(':scope > .card-body')?.getAttributeNames().join() === 'class',
			)
			const hooked = figures.filter((figure) => {
				const specimen = requireValue(figure.querySelector(':scope > .card-body'))
				return collectScript(specimen, [], findSpecimens(figure)).classes.length > 0
			})
			const plain = figures.filter((figure) => !hooked.includes(figure))
			const stands = pairs.map(([first, second, markup], index) => ({
				first,
				second,
				markup,
				figure: requireValue(
					first === 'page' || second === 'page' ? hooked[index - 8] : plain[index],
				),
			}))
			for (const { figure } of stands)
				requireValue(figure.querySelector<HTMLElement>('[aria-label="Edit code"]')).click()
			const examples = stands.map((entry) => ({
				...entry,
				editor: requireValue(entry.figure.querySelector('textarea')),
				state: requireValue(entry.figure.querySelector('output[for$="-editor"]')),
				authored: requireValue(entry.figure.querySelector('textarea')).value,
			}))
			for (const { editor, markup, authored } of examples) {
				editor.focus()
				editor.select()
				document.execCommand(
					'insertText',
					false,
					markup === 'before'
						? `${PLAYGROUND_TEXTS.style}\n${authored}`
						: markup === 'after'
							? `${authored}\n${PLAYGROUND_TEXTS.style}`
							: markup,
				)
			}
			await waitForDelay(PLAYGROUND_PAUSE + 50)
			const labels: Readonly<Record<string, string>> = {
				refused: 'removed',
				tag: 'tag',
				id: 'id',
				class: 'class',
				style: 'style',
				off: 'page',
			}
			for (const { first, second, state } of examples) {
				const said = state.textContent
				const word = PLAYGROUND_WORDS.find(([part]) => said.includes(part))?.[1] ?? said
				const winner = labels[word] ?? word
				observed.push({
					subject: { first, second },
					observed: {
						leads: winner === first ? 'first' : winner === second ? 'second' : winner,
					},
				})
			}
		} finally {
			playground.destroy()
			scope.destroy()
			screen.remove()
		}
		expect(scanMatrixCases(order, observed)).toStrictEqual([])
		expect(
			scanMatrixIdle(
				order,
				observed.map(({ subject }) => subject),
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				replaceMatrixOutcome(order, 'playground-46', 'leads', 'second'),
				observed,
			).map(({ rule }) => rule),
		).toContain('outcome')
	})

	it('finds no stray tag, class, or style in any authored example when its authored classes stay known', () => {
		const examples = Object.entries(FRAGMENTS).flatMap(([section, markup]) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			return [
				...template.content.querySelectorAll(
					'figure[aria-labelledby] > :first-child:not(figcaption)',
				),
			]
				.filter((authored) => authored.querySelector('tbody:empty') === null)
				.map((authored) => {
					const whole =
						authored.classList.contains('card') ||
						authored.getAttributeNames().some((attribute) => attribute !== 'class')
					const symbols = authored.querySelector('use')
						? collectSymbols(authored, template.content, '')
						: []
					const source = readSource(authored, whole, symbols)
					const parsed = document.createElement('template')
					parsed.innerHTML = expandSource(source.text, source.folds)
					return {
						section,
						tag: findStrayTag(source.text),
						name: findStrayClass(parsed.content, collectClasses(parsed.content)),
						style: findStrayStyle(parsed.content),
					}
				})
		})
		expect(examples.length).toBeGreaterThan(800)
		expect(
			examples.filter(
				({ tag, name, style }) => tag !== undefined || name !== undefined || style !== undefined,
			),
		).toStrictEqual([])
	})

	it('keeps authored non-registry classes quiet across edits while naming a newly typed stray class', async () => {
		const section = createSection(
			document,
			requireValue(SECTIONS.find(({ id }) => id === 'carousel')),
			new Map(),
		)
		document.body.append(section)
		const plugins = createBootstrapPlugins()
		const scope = createVeneer(section, { plugins })
		const playground = new Playground({ plugins })
		try {
			playground.reveal(document.body)
			const figure = requireValue(
				[...section.querySelectorAll('figure')].find(
					(entry) => entry.querySelector('.slide') !== null,
				),
			)
			requireValue(figure.querySelector<HTMLElement>('[aria-label="Edit code"]')).click()
			const editor = requireValue(figure.querySelector('textarea'))
			const state = requireValue(figure.querySelector('output[for$="-editor"]'))
			const authored = editor.value
			expect(authored).toContain('slide')
			editor.value = `${authored}\n`
			editor.dispatchEvent(new Event('input'))
			await waitForDelay(PLAYGROUND_PAUSE + 50)
			expect(state.textContent).toBe('Updated.')
			editor.value = `${authored}\n<p class="btn-primry">Lane</p>`
			editor.dispatchEvent(new Event('input'))
			await waitForDelay(PLAYGROUND_PAUSE + 50)
			expect(state.textContent).toBe('btn-primry is no class of Bootstrap or Veneer.')
		} finally {
			playground.destroy()
			scope.destroy()
			section.remove()
		}
	})

	it('updates the longest authored example with all finders under a human-visible pause', async () => {
		const entries = Object.entries(FRAGMENTS).flatMap(([section, markup]) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			return [...template.content.querySelectorAll('figure[aria-labelledby]')]
				.filter((figure) => figure.querySelector('tbody:empty') === null)
				.map((figure) => {
					const authored = requireValue(figure.querySelector(':scope > :not(figcaption)'))
					const whole =
						authored.classList.contains('card') ||
						authored.getAttributeNames().some((attribute) => attribute !== 'class')
					return {
						section,
						label: figure.getAttribute('aria-labelledby') ?? '',
						length: readSource(authored, whole).text.length,
					}
				})
		})
		const longest = requireValue(entries.toSorted((left, right) => right.length - left.length)[0])
		const section = createSection(
			document,
			requireValue(SECTIONS.find(({ id }) => id === longest.section)),
			new Map(),
		)
		document.body.append(section)
		const plugins = SCRIPT_PLUGINS
		const scope = createVeneer(section, { plugins })
		const playground = new Playground({ plugins })
		const marks: number[] = []
		try {
			playground.reveal(document.body)
			const figure = requireValue(
				section.querySelector(`figure[aria-labelledby="${longest.label}"]`),
			)
			requireValue(figure.querySelector<HTMLElement>('[aria-label="Edit code"]')).click()
			const editor = requireValue(figure.querySelector('textarea'))
			const state = requireValue(figure.querySelector('output[for$="-editor"]'))
			const authored = editor.value
			editor.value = `${authored} `
			editor.dispatchEvent(new Event('input'))
			const queued = performance.now()
			window.setTimeout(() => marks.push(performance.now()), PLAYGROUND_PAUSE)
			await waitForCondition('the longest update finishes', () => marks.length === 1)
			const elapsed = Number((requireValue(marks[0]) - queued - PLAYGROUND_PAUSE).toFixed(2))
			expect(state.textContent.startsWith('Updated.')).toBe(true)
			expect(elapsed).toBeLessThan(100)
		} finally {
			playground.destroy()
			scope.destroy()
			section.remove()
		}
	})

	it('prints for each example the plugins that start a component on it, and no plugin that leaves none', () => {
		const names = Object.keys(browser).filter((name) => /^create[A-Z]\w*[a-z]Plugin$/u.test(name))
		expect(
			[
				...new Set(
					[
						...SCRIPT_PLUGINS.map(({ name }) => name).filter((name) => name !== 'remote'),
						...['form', 'mode', 'sticky', 'table'],
					].map((name) => nameFactory(name)),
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
				const printed = collectScript(stage, SCRIPT_PLUGINS, []).plugins.map(({ name }) => name)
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

	it('prints for each example the plugins, the class, and the statements that its markup needs, reads every hook that a class reads, declares every name, and matches every row of the script matrix beside a planted outcome', () => {
		const matrix = parseMatrix('script', scriptMatrix)
		const families = filterMatrixRows(matrix, (row) => row.section === 'Families')
		const part = filterMatrixRows(matrix, (row) => row.section === 'Part')
		const statement = filterMatrixRows(matrix, (row) => row.section === 'Statement')
		const member = filterMatrixRows(matrix, (row) => row.section === 'Member')
		const prints: MatrixCase[] = []
		const lasts: MatrixCase[] = []
		const parts: MatrixCase[] = []
		const stands: MatrixCase[] = []
		const strays: string[] = []
		const unread: string[] = []
		const undeclared: string[] = []
		const wide: string[] = []
		const names = new Set(
			[browser, core, application, SPECIMEN_MODULE.parts, SPECIMEN_MODULE.imports].flatMap(
				(entry) => Object.keys(entry),
			),
		)
		const screen = document.createElement('main')
		screen.append(...SECTIONS.map((section) => createSection(document, section, new Map())))
		document.body.append(screen)
		const reference = new Reference(screen)
		try {
			reference.reveal(screen)
			for (const panel of screen.querySelectorAll('figcaption > [id$="-playground"]')) {
				// The panel writes its parts as it opens, and this event is how it hears of that.
				panel.dispatchEvent(new CustomEvent('show.bs.collapse'))
				const markup = panel.parentElement?.querySelector('pre[id$="-text"]')?.textContent ?? ''
				const template = document.createElement('template')
				template.innerHTML = markup
				const hosts = findSpecimens(requireValue(panel.closest('figure')))
				const needs = collectScript(template.content, SCRIPT_PLUGINS, hosts)
				const text = panel.querySelector('pre[id$="-script"]')?.textContent ?? ''
				strays.push(...[panel.id].filter(() => text !== renderScript(needs)))
				parts.push({
					subject: {
						plugins: needs.plugins.length > 0,
						class: needs.classes.length > 0,
					},
					observed: {
						head: /^\/\/ npm install .*\n\/\/ In your stylesheet:\n/u.test(text)
							? 'printed'
							: 'absent',
						scope: /^createVeneer\(document/mu.test(text) ? 'printed' : 'absent',
						code: /^class (\w+) \{[\s\S]*^new \1\(document\.body\)$/mu.test(text)
							? 'printed'
							: 'absent',
						events: text.includes('\n// Events:\n') ? 'listed' : 'absent',
						part:
							panel.querySelectorAll('.vstack > :not(.d-none)').length === 5 ? 'shown' : 'absent',
					},
				})
				for (const { name } of needs.plugins) {
					const factory = nameFactory(name)
					prints.push({
						subject: { family: name },
						observed: {
							home: text.includes(`\nfunction ${factory}(`)
								? 'page'
								: factory.startsWith('createBootstrap')
									? 'bootstrap'
									: 'veneer',
							call:
								[
									[`${factory}({ boot: true })`, 'boot'],
									[`${factory}()`, 'plugin'],
								].find(([mark = '']) =>
									text.slice(text.lastIndexOf('createVeneer(document')).includes(mark),
								)?.[1] ?? 'missing',
						},
					})
				}
				for (const name of [...needs.parts.keys()].filter(
					(owner) => owner in SPECIMEN_MODULE.classes,
				)) {
					const { members, statements } = requireValue(SPECIMEN_MODULE.classes[name])
					const code = requireValue(needs.parts.get(name)).text
					for (const [key, { text: body }] of Object.entries(members)) {
						const lines = indentText(body.replace(/^\n+/u, ''), 1)
						const rest = code.replace(lines, '')
						const calls = key.startsWith('.') ? [`this${key}`, `${name}${key}`] : [`.${key}`]
						const read = calls.some((call) =>
							new RegExp(`${RegExp.escape(call)}\\b`, 'u').test(rest),
						)
						lasts.push({
							subject: {
								reader: read
									? 'code'
									: key === '.element' && code.includes('.own(this)')
										? 'engine'
										: 'absent',
							},
							observed: { lasts: rest === code ? 'cut' : 'whole' },
						})
					}
					for (const { binds, fills = [], hooks, selectors, text: line, uses } of statements) {
						const lines = indentText(line.replace(/^\n/u, ''), 2)
						const rest = code.replace(lines, '')
						const acts = binds === undefined || uses.some((use) => use in members)
						// The class behind a plugin prints whole, so nothing gates its statements.
						const held = [selectors, hooks].map((list) =>
							list === undefined || !needs.classes.includes(name)
								? 'open'
								: list.some(
											(selector) =>
												selector !== '[data-tone]' && matchesMarkup(template.content, selector),
									  )
									? 'held'
									: 'absent',
						)
						stands.push({
							subject: acts
								? {
										gate: requireValue(held[0]),
										hook: requireValue(held[1]),
										fills: fills.some((field) => rest.includes(field)),
										binds: 'runs',
									}
								: {
										binds: binds.some((bind) => new RegExp(`(?<!\\w)${bind}\\b`, 'u').test(rest))
											? 'read'
											: 'unread',
									},
							observed: { stands: rest === code ? 'gone' : 'kept' },
						})
					}
				}
				const source = hosts.map((name) => JSON.stringify(SPECIMEN_MODULE.classes[name])).join('')
				// The table engine of the package reads the `data-table-` attributes itself.
				const lost = [
					...new Set(markup.match(/(?<=\s)data-(?!bs-|vn-|table-|tone\b)[a-z][a-z-]*/gu)),
				].filter((name) => {
					const key = name
						.slice(5)
						.replaceAll(/-(\w)/gu, (_, letter: string) => letter.toUpperCase())
					const marks = [`[${name}`, `'${name}'`, `dataset.${key}`, `{ ${key}`, `, ${key}`]
					return (
						marks.some((mark) => source.includes(mark)) &&
						!marks.some((mark) => text.includes(mark)) &&
						!needs.classes.some((host) =>
							SPECIMEN_MODULE.classes[host]?.statements.some(
								({ hooks = [], selectors = [], text: line }) =>
									text.includes(indentText(line.trimStart(), 2)) &&
									[...hooks, ...selectors].some((selector) => selector.includes(`[${name}`)),
							),
						)
					)
				})
				unread.push(...lost.map((name) => `${panel.id} ${name}`))
				// Only the expressions of a template literal are code.
				const plain = text.replaceAll(/`[^`]*`/gu, (literal) =>
					[...literal.matchAll(/\$\{([^}]*)\}/gu)].map(([, inner]) => inner).join(' '),
				)
				const code = tokenizeText(plain, PLAYGROUND_GRAMMARS.script)
					.map((token) =>
						token.family === 'comment' || token.family === 'string' ? ' ' : token.text,
					)
					.join('')
				const declared = new Set([
					...[...code.matchAll(/^import \{([^}]*)\}/gmu)].flatMap(([, list = '']) =>
						list.split(',').map((entry) => entry.trim()),
					),
					...[...code.matchAll(/^(?:function|class|const) (\w+)/gmu)].map(([, name]) => name),
				])
				const used = Array.from(code.matchAll(/(?<![\w.#$])[A-Za-z]\w*\b(?!:)/gu), ([name]) => name)
				undeclared.push(
					...used
						.filter((name) => names.has(name) && !declared.has(name))
						.map((name) => `${panel.id} ${name}`),
				)
				wide.push(
					...text
						.split('\n')
						.filter((line) => line.startsWith('//') && line.length > PLAYGROUND_COMMENT_WIDTH),
				)
				strays.push(...[panel.id].filter(() => text.includes('script of your own')))
			}
		} finally {
			reference.destroy()
			screen.remove()
		}
		expect([strays, unread, [...new Set(undeclared)], wide]).toStrictEqual([[], [], [], []])
		expect(parts.length).toBeGreaterThan(800)
		for (const [rows, cases] of [
			[families, prints],
			[part, parts],
			[statement, stands],
			[member, lasts],
		] as const) {
			expect(scanMatrixCases(rows, cases)).toStrictEqual([])
			expect(
				scanMatrixIdle(
					rows,
					cases.map(({ subject }) => subject),
				),
			).toStrictEqual([])
		}
		// The checklist holds the screen from a checkbox, so no example shows the button of a wake lock.
		expect(
			SCRIPT_PLUGINS.map(({ name }) => name).filter(
				(name) => !prints.some(({ subject }) => subject.family === name),
			),
		).toStrictEqual(['wake'])
		expect(
			scanMatrixCases(replaceMatrixOutcome(families, 'script-2', 'call', 'plugin'), prints).map(
				({ rule }) => rule,
			),
		).toContain('outcome')
	})

	it(
		'starts the printed scope of every example without a class on its printed markup alone, beside a planted fault',
		{ timeout: 60_000 },
		async () => {
			const screen = document.createElement('main')
			screen.append(...SECTIONS.map((section) => createSection(document, section, new Map())))
			document.body.append(screen)
			const reference = new Reference(screen)
			reference.reveal(screen)
			const scopes = [...screen.querySelectorAll('figcaption > [id$="-playground"]')].flatMap(
				(panel) => {
					panel.dispatchEvent(new CustomEvent('show.bs.collapse'))
					const markup = panel.parentElement?.querySelector('pre[id$="-text"]')?.textContent
					const script = panel.querySelector('pre[id$="-script"]')?.textContent ?? ''
					return !markup || script === '' || /^new \w+\(document\.body\)$/mu.test(script)
						? []
						: [{ id: panel.id, markup, script }]
				},
			)
			// The page of every open example takes long to paint, and each run waits for a paint.
			reference.destroy()
			screen.remove()
			expect(scopes.length).toBeGreaterThan(80)
			const { markup: host, script: base } = requireValue(scopes[0])
			const frame = await openSpecimen({
				markup: '',
				script: '',
				width: 600,
				sheet: bootstrapSheet + stylesSheet,
				modules: SCRIPT_MODULES,
			})
			const met: string[] = []
			try {
				for (const { id, markup, script } of [
					...scopes,
					{ id: 'planted', markup: host, script: `${base}\nabsentName()` },
				])
					met.push(
						...(await runScope(frame, markup, script, SCRIPT_MODULES)).map(
							(fault) => `${id}: ${fault}`,
						),
					)
			} finally {
				frame.remove()
			}
			expect(met).toStrictEqual(['planted: Uncaught ReferenceError: absentName is not defined'])
		},
	)

	it.each(SPECIMEN_HOSTS)(
		'runs the printed %s of every example on its printed markup alone, from its start to its end without a fault, and reads the answer of the page to the same presses',
		{ timeout: 60_000 },
		async (name, host) => {
			const adopted = adoptSheet(bootstrapSheet + stylesSheet)
			await page.viewport(1280, 900)
			const screen = document.createElement('main')
			screen.append(
				...SECTIONS.filter(({ id }) => {
					const template = document.createElement('template')
					template.innerHTML = FRAGMENTS[id] ?? ''
					return host === `#${id}` || matchesMarkup(template.content, host)
				}).map((section) => createSection(document, section, new Map())),
			)
			document.body.append(screen)
			const reference = new Reference(screen)
			const start = `\nnew ${name}(document.body)`
			try {
				reference.reveal(screen)
				const examples = [...screen.querySelectorAll<HTMLElement>('figure')].flatMap((figure) => {
					const panel = figure.querySelector('figcaption > [id$="-playground"]')
					panel?.dispatchEvent(new CustomEvent('show.bs.collapse'))
					const markup = figure.querySelector('pre[id$="-text"]')?.textContent
					const script = figure.querySelector('pre[id$="-script"]')?.textContent ?? ''
					const specimen = figure.querySelector(':scope > :not(figcaption)')
					return markup === undefined || specimen === null || !script.includes(start)
						? []
						: [{ id: figure.id, markup, script, specimen }]
				})
				expect(examples.length).toBeGreaterThan(0)
				const frames = await Promise.all(
					examples.map(({ markup, script, specimen }) =>
						openSpecimen({
							markup,
							script,
							width: measureSpecimen(specimen, markup),
							sheet: bootstrapSheet + stylesSheet,
							modules: SCRIPT_MODULES,
						}),
					),
				)
				const { answer, index } = await driveSpecimens(examples.map(({ specimen }) => specimen))
				const main = requireValue(frames[index]?.contentDocument?.querySelector('main'))
				const alone = main.querySelector(':scope > .card-body') ?? main
				await driveSpecimen(alone, answer.presses)
				const pair = [requireValue(examples[index]).specimen, alone]
				// A page that is loading starts its engines later, so more of their first texts count there.
				await waitForCondition(
					`${examples[index]?.id} answers alone as in the page`,
					() => {
						const [first, second] = pair.map((stage) => readSpecimen(stage, /\d+(?= changes)/u))
						return first?.join('\n') === second?.join('\n')
					},
					{ budget: 8000 },
				).catch(() => undefined)
				const [first, second] = pair.map((stage) => readSpecimen(stage, /\d+(?= changes)/u))
				expect([answer.answered, second]).toStrictEqual([true, first])
				expect(frames.flatMap((frame) => closeSpecimen(frame))).toStrictEqual([])
			} finally {
				reference.destroy()
				screen.remove()
				adopted.release()
			}
		},
	)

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
			try {
				playground.reveal(document.body)
				requireValue(section.querySelector(`#${figure}-playground`)).dispatchEvent(
					new CustomEvent('show.bs.collapse'),
				)
				const [markup, script] = ['text', 'script'].map((part) =>
					requireValue(section.querySelector(`#${figure}-playground-${part}`)?.textContent),
				)
				const frame = await openSpecimen({
					markup: requireValue(markup),
					script: requireValue(script),
					width: 640,
					sheet: bootstrapSheet + stylesSheet,
					modules: SCRIPT_MODULES,
				})
				const inside = requireValue(frame.contentDocument)
				const before = reads(inside)
				press(inside)
				await waitForCondition('the printed script answers', () => reads(inside) !== before)
				expect(before).toBe(rest)
				expect(reads(inside)).toBe(answer)
				expect(closeSpecimen(frame)).toStrictEqual([])
			} finally {
				playground.destroy()
				section.remove()
			}
		},
	)
})
