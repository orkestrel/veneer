import type { MatrixCase } from '@orkestrel/test'
import {
	buildMatrixSubjects,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
} from '@orkestrel/test'
import {
	isRendered,
	parkPointer,
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { createVeneerEditor } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { RichText, buildElement, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/rich-text.html?raw'
import matrixSource from '../../../fixtures/matrices/editor.md?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	driveFormat,
	enterShowcaseRegion,
	readMarks,
	readOffsetBoxes,
	readPaintedContrast,
	resetShowcase,
	resolveSpecimen,
	selectText,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const matrix = parseMatrix('editor', matrixSource)
// The hint has no words for a screen reader, which reads `aria-placeholder`.
const HINT = '"Write to the night shift" / ""'
const BLOCKS: Readonly<Record<string, string>> = {
	'--heading': 'h4',
	'--quote': 'blockquote',
	'--fence': 'pre',
}
// What each press runs: the button of the editor, or the bare command of the browser as its twin.
const PRESSES: Readonly<Record<string, (button: HTMLButtonElement) => void>> = {
	editor: (button) => button.click(),
	browser: (button) => {
		const name = requireValue(button.getAttribute('command'))
		const tag = BLOCKS[name]
		const block = document.getSelection()?.anchorNode?.parentElement
		document.execCommand(
			tag === undefined ? name.slice(2) : 'formatBlock',
			false,
			tag !== undefined && block?.closest(tag) ? 'p' : tag,
		)
	},
}
const FORMATS = buildMatrixSubjects({
	command: ['bold', 'italic', 'heading', 'quote', 'fence'],
	selection: ['caret', 'word', 'block', 'triple', 'two', 'empty'],
	context: ['plain', 'same', 'heading', 'quote', 'fence', 'loaded', 'list', 'coded'],
	lines: ['one', 'several'],
}).filter(
	({ command, context, lines, selection }) =>
		command !== context && (selection !== 'empty' || (lines === 'one' && context !== 'coded')),
)
const CLIPBOARDS: Readonly<Record<string, ReadonlyArray<readonly [string, string]>>> = {
	markup: [
		['text/html', '<h2 style="color: red">Late <b>load</b></h2>'],
		['text/plain', 'Late <b>load</b>'],
	],
	lines: [['text/plain', 'Late\nload']],
	bare: [],
}
// What takes the region through its history, which starts empty.
const STEPS: ReadonlyArray<readonly [string, (figure: HTMLElement) => void]> = [
	['fresh', (figure) => figure.querySelector<HTMLElement>('[contenteditable]')?.focus()],
	['changed', () => document.execCommand('insertText', false, 'Late')],
	['undone', (figure) => figure.querySelector<HTMLElement>('[command="--undo"]')?.click()],
	['changed', (figure) => figure.querySelector<HTMLElement>('[command="--redo"]')?.click()],
]
const CONTENTS: Readonly<Record<string, string>> = {
	break: '<p><br></p>',
	word: '<p>Late</p>',
	heading: '<h4><br></h4>',
	item: '<ul><li><br></li></ul>',
	quote: '<blockquote><br></blockquote>',
	fence: '<pre><br></pre>',
	several: '<p><br></p><p><br></p>',
}

describe('RichText', () => {
	describe('editing surface at 390 px', () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Rich text')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterEach(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		// This case stands first, because the browser keeps one history for the whole page of the file.
		it('turns Undo and Redo on and off with the history, as editor.md rules', async () => {
			const table = filterMatrixRows(matrix, (row) => row.section === 'History')
			const figure = resolveSpecimen('Editing surface')
			const [undo, redo] = ['Undo', 'Redo'].map((name) =>
				requireValue(figure.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)),
			)
			const cases: MatrixCase[] = []
			for (const [history, step] of STEPS) {
				step(figure)
				await waitForPaint()
				cases.push({
					subject: { history },
					observed: {
						back: undo?.ariaDisabled === 'true' ? 'rests' : 'ready',
						forth: redo?.ariaDisabled === 'true' ? 'rests' : 'ready',
					},
				})
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'editor-9', 'back', 'ready'), cases),
			).not.toHaveLength(0)
		})

		it.each([
			['editor', []],
			[
				'browser',
				['editor-3', 'editor-4', 'editor-5', 'editor-6', 'editor-66', 'editor-7', 'editor-8'],
			],
		] as const)(
			'formats, refuses, and undoes as editor.md rules through the %s, where the browser alone breaks each row that the editor adds',
			{ timeout: 120_000 },
			async (route, broken) => {
				const figure = resolveSpecimen('Editing surface')
				const press = requireValue(PRESSES[route])
				const cases: MatrixCase[] = []
				for (const subject of FORMATS) cases.push(await driveFormat(figure, subject, press))
				const findings = scanMatrixCases(
					filterMatrixRows(matrix, (row) => row.section === 'Formats'),
					cases,
				)
				expect([...new Set(findings.map(({ id }) => id))].toSorted()).toStrictEqual(broken)
			},
		)

		it('takes the text of a paste and no markup, which one undo takes out, as editor.md rules', async () => {
			const table = filterMatrixRows(matrix, (row) => row.section === 'Paste')
			const region = requireValue(
				resolveSpecimen('Editing surface').querySelector<HTMLElement>('[contenteditable]'),
			)
			const cases: MatrixCase[] = []
			for (const [clipboard, entries] of Object.entries(CLIPBOARDS)) {
				region.innerHTML = '<p>Seal the trailer</p>'
				region.focus()
				selectText(region, 5, 8)
				const before = region.innerHTML
				const clipboardData = new DataTransfer()
				for (const [type, data] of entries) clipboardData.setData(type, data)
				const taken = region.dispatchEvent(
					new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
				)
				const after = region.innerHTML
				const undone = after !== before && document.execCommand('undo')
				cases.push({
					subject: { clipboard },
					observed: {
						arrives:
							new Map([
								[before, 'nothing'],
								['<p>Seal Late &lt;b&gt;load&lt;/b&gt; trailer</p>', 'text'],
								['<p>Seal Late</p><p>load trailer</p>', 'blocks'],
							]).get(after) ?? after,
						return: region.innerHTML === before ? (undone ? 'exact' : 'nothing') : region.innerHTML,
					},
				})
				expect(taken).toBe(false)
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'editor-12', 'arrives', 'blocks'), cases),
			).not.toHaveLength(0)
		})

		it('shows the hint of a region that a person cleared and hides it at the first word, as editor.md rules', () => {
			const table = filterMatrixRows(matrix, (row) => row.section === 'Hint')
			const region = requireValue(
				resolveSpecimen('Empty region').querySelector<HTMLElement>('[contenteditable]'),
			)
			const cases = Object.entries(CONTENTS).map(([content, text]): MatrixCase => {
				region.innerHTML = text
				region.dispatchEvent(new InputEvent('input', { bubbles: true }))
				return {
					subject: { content },
					observed: {
						hint:
							new Map([
								[HINT, 'shown'],
								['none', 'gone'],
							]).get(readStyle(region, 'content', '::before')) ?? 'another',
					},
				}
			})
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'editor-16', 'hint', 'shown'), cases),
			).not.toHaveLength(0)
		})

		it('returns the hint after the keyboard clears the last word, in the place of the first line', async () => {
			const region = requireValue(
				resolveSpecimen('Empty region').querySelector<HTMLElement>('[contenteditable]'),
			)
			const height = region.offsetHeight
			await userEvent.click(region)
			await userEvent.keyboard('Late')
			expect(region.innerHTML.trim()).toBe('<p>Late</p>')
			expect(readStyle(region, 'content', '::before')).toBe('none')
			await pressKeys('{Control>}a{/Control}')
			await pressKeys('{Backspace}')
			expect(region.textContent?.trim()).toBe('')
			expect(readStyle(region, 'content', '::before')).toBe(HINT)
			expect(region.offsetHeight).toBe(height)
			await userEvent.keyboard('Load')
			expect(region.innerHTML.trim()).toBe('<p>Load</p>')
		})

		it('writes the Markdown at each change, which a deletion after the caret, an undo, and a format are', async () => {
			const figure = resolveSpecimen('Editing surface')
			const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
			const source = requireValue(figure.querySelector('[data-rich-text-source]'))
			expect(source.textContent?.trim()).toBe(
				[
					'#### Crane 2',
					'The crane **stops at 23:00** for its inspection.',
					'- Load the reefers first.\n- Keep the ramp clear.',
					'Call the foreman when the *wind* rises.',
				].join('\n\n'),
			)
			expect(
				Array.from(source.querySelectorAll('[class^="syntax-"]'), ({ className, textContent }) => [
					className,
					textContent,
				]),
			).toStrictEqual([
				['syntax-keyword', '#### Crane 2'],
				['syntax-attribute', '**stops at 23:00**'],
				['syntax-punctuation', '- '],
				['syntax-punctuation', '- '],
				['syntax-attribute', '*wind*'],
			])
			region.innerHTML = '<p>Seal the trailer</p>'
			region.focus()
			selectText(region, 5, 5)
			await pressKeys('{Delete}')
			expect(source.textContent?.trim()).toBe('Seal he trailer')
			document.execCommand('undo')
			expect(source.textContent?.trim()).toBe('Seal the trailer')
			await userEvent.keyboard('{Enter}')
			expect(source.textContent?.trim()).toBe('Seal\n\nthe trailer')
			requireValue(figure.querySelector<HTMLElement>('[command="--fence"]')).click()
			expect(source.textContent?.trim()).toBe('Seal\n\n```\nthe trailer\n```')
			expect(source.querySelector('.syntax-string')?.textContent).toContain('the trailer')
		})

		it('takes a typed phrase back in one Undo, while the Markdown follows each letter', async () => {
			const figure = resolveSpecimen('Editing surface')
			const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
			const source = requireValue(figure.querySelector('[data-rich-text-source]'))
			const undo = requireValue(figure.querySelector<HTMLElement>('[aria-label="Undo"]'))
			region.innerHTML = '<p>Gate</p>'
			region.focus()
			selectText(region, 4, 4)
			await userEvent.keyboard(' opens **late')
			expect(source.textContent?.trim()).toBe('Gate opens \\*\\*late')
			undo.click()
			expect(region.textContent).toBe('Gate')
			expect(source.textContent?.trim()).toBe('Gate')
			// A node that leaves the page after each letter splits the phrase for the browser, and the engine takes the steps together.
			region.addEventListener('input', () => {
				source.append(buildElement(document, 'i'))
				source.lastChild?.remove()
			})
			await userEvent.keyboard(' opens')
			undo.click()
			expect(region.textContent).toBe('Gate')
		})

		it('keeps the empty line that a person types inside a code block', async () => {
			const figure = resolveSpecimen('Editing surface')
			const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
			region.innerHTML = '<pre>a</pre>'
			region.focus()
			getSelection()?.selectAllChildren(requireValue(region.querySelector('pre')))
			getSelection()?.collapseToEnd()
			await userEvent.keyboard('{Enter}{Enter}b')
			await waitForPaint()
			expect(figure.querySelector('[data-rich-text-source]')?.textContent.trim()).toBe(
				'```\na\n\nb\n```',
			)
		})

		it('writes no Markdown for a region cleared from a heading, and shows a shortcut at a caret before the next word', async () => {
			const figure = resolveSpecimen('Editing surface')
			const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
			const source = requireValue(figure.querySelector('[data-rich-text-source]'))
			const bold = requireValue(figure.querySelector<HTMLElement>('[aria-label="Bold"]'))
			region.focus()
			await pressKeys('{Control>}a{/Control}')
			await pressKeys('{Backspace}')
			// Control: the browser keeps the element of the heading in the cleared region.
			expect(region.querySelector('h4')).not.toBeNull()
			expect(source.textContent).toBe('')
			expect(bold.ariaPressed).toBe('false')
			await pressKeys('{Control>}b{/Control}')
			expect(bold.ariaPressed).toBe('true')
			await userEvent.keyboard('Late')
			expect(source.textContent?.trim()).toBe('#### **Late**')
		})

		it('formats the last block after a press before any caret, and gives the region the focus', () => {
			const figure = resolveSpecimen('Editing surface')
			const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
			document.getSelection()?.removeAllRanges()
			requireValue(figure.querySelector<HTMLElement>('[command="--quote"]')).click()
			expect(document.activeElement).toBe(region)
			expect([...region.children].map(({ localName }) => localName)).toStrictEqual([
				'h4',
				'p',
				'ul',
				'blockquote',
			])
		})

		it('keeps the focus and the selection through a press in the row and in More, shows both states of the format, and moves no box above the change', async () => {
			const figure = resolveSpecimen('Editing surface')
			const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
			const toolbar = requireValue(figure.querySelector('[role="toolbar"]'))
			const bold = page.elementLocator(figure).getByRole('button', { name: 'Bold', exact: true })
			const more = page.elementLocator(figure).getByRole('button', { name: 'More', exact: true })
			const quote = requireValue(figure.querySelector<HTMLElement>('[command="--quote"]'))
			const paragraph = requireValue(region.children[1])
			// Each press then finds its button in view and scrolls nothing itself.
			region.scrollIntoView({ behavior: 'instant', block: 'center' })
			region.focus()
			selectText(paragraph, 0, 9)
			await waitForPaint()
			const held = [toolbar, region, ...toolbar.children]
			const boxes = readOffsetBoxes(held, figure)
			const top = scrollY
			await userEvent.click(bold)
			await parkPointer()
			await waitForPaint()
			expect(readMarks(paragraph, 'b, strong').slice(0, 11)).toBe('#########.#')
			expect(bold.element().classList.contains('active')).toBe(true)
			expect((await readAccessibilityNode(bold.element())).properties['pressed']).toBe('true')
			expect(String(document.getSelection())).toBe('The crane')
			expect(document.activeElement).toBe(region)
			expect([readOffsetBoxes(held, figure), scrollY]).toStrictEqual([boxes, top])
			await userEvent.click(more)
			await waitForPaint()
			expect(quote.closest('.dropdown-menu')).not.toBeNull()
			expect(isRendered(quote)).toBe(true)
			await userEvent.click(quote)
			await parkPointer()
			await waitForPaint()
			expect(region.children[1]?.localName).toBe('blockquote')
			expect([quote.ariaPressed, quote.classList.contains('active')]).toStrictEqual(['true', true])
			expect(document.activeElement).toBe(region)
			expect(readOffsetBoxes([toolbar], figure)).toStrictEqual(boxes.slice(0, 1))
			expect(scrollY).toBe(top)
		})

		it('lists and numbers from More, links through the prompt, and moves no box above the change', async () => {
			const figure = resolveSpecimen('Editing surface')
			const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
			const toolbar = requireValue(figure.querySelector('[role="toolbar"]'))
			const source = requireValue(figure.querySelector('[data-rich-text-source]'))
			const more = page.elementLocator(figure).getByRole('button', { name: 'More', exact: true })
			const link = page.elementLocator(figure).getByRole('button', { name: 'Link', exact: true })
			region.innerHTML = '<p>One</p><p>Two</p><p>Three</p><p>After</p>'
			region.scrollIntoView({ behavior: 'instant', block: 'center' })
			region.focus()
			selectText(region, 4, 8)
			await waitForPaint()
			const boxes = readOffsetBoxes([toolbar, region], figure).map((box) =>
				box.split(' ').slice(0, 3),
			)
			const top = scrollY
			await userEvent.click(more)
			await userEvent.click(requireValue(figure.querySelector('[command="--ordered"]')))
			expect(region.innerHTML).toBe('<p>One</p><ol><li>Two</li><li>Three</li></ol><p>After</p>')
			await userEvent.click(more)
			await userEvent.click(requireValue(figure.querySelector('[command="--list"]')))
			expect(source.textContent?.trim()).toBe('One\n\n- Two\n- Three\n\nAfter')
			selectText(region, 0, 3)
			await userEvent.click(link)
			await waitForPaint()
			const prompt = requireValue(figure.querySelector('.popover'))
			const field = requireValue(prompt.querySelector('input'))
			expect(document.activeElement).toBe(field)
			expect((await readAccessibilityNode(prompt)).name).toBe('Link')
			await userEvent.keyboard('https://example.org/{Enter}')
			await parkPointer()
			await waitForPaint()
			expect(region.firstElementChild?.innerHTML).toBe('<a href="https://example.org/">One</a>')
			expect(document.activeElement).toBe(region)
			expect(prompt.isConnected).toBe(false)
			expect(link.element().ariaPressed).toBe('true')
			expect(
				readOffsetBoxes([toolbar, region], figure).map((box) => box.split(' ').slice(0, 3)),
			).toStrictEqual(boxes)
			expect(scrollY).toBe(top)
		})

		it.each([320, 360, 390])(
			'keeps the Link button in the row at %i px, because a prompt closes with a button that folds',
			async (width) => {
				await page.viewport(width, 844)
				await waitForPaint()
				const figure = resolveSpecimen('Editing surface')
				const folded = figure.querySelectorAll('.dropdown-menu > [command]')
				expect(folded.length).toBeGreaterThan(0)
				expect(figure.querySelector('.dropdown-menu > [command="--link"]')).toBeNull()
			},
		)

		it.each(LOOKS)(
			'stands every control in one row of one height, no wider than the region, and reads clearly in the %s pack and %s mode',
			async (_pack, mode, custom) => {
				await applyPack(custom)
				await applyTheme(mode)
				const figure = resolveSpecimen('Editing surface')
				const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
				const toolbar = requireValue(figure.querySelector<HTMLElement>('[role="toolbar"]'))
				region.focus()
				selectText(requireValue(region.children[1]), 0, 9)
				await waitForPaint()
				const shown = [...toolbar.querySelectorAll('button')].filter((button) => isRendered(button))
				expect(shown.length).toBeGreaterThan(3)
				expect(new Set(shown.map((button) => button.getBoundingClientRect().height)).size).toBe(1)
				expect(new Set(shown.map((button) => button.getBoundingClientRect().top)).size).toBe(1)
				expect(toolbar.scrollWidth).toBeLessThanOrEqual(toolbar.clientWidth)
				for (const button of shown.filter(({ ariaDisabled }) => ariaDisabled !== 'true'))
					expect(readPaintedContrast(requireValue(button.querySelector('svg')))).toBeGreaterThan(3)
				for (const part of figure.querySelectorAll(
					'[data-rich-text-source] > span, #rich-text-note-source',
				))
					expect(readPaintedContrast(part)).toBeGreaterThanOrEqual(4.5)
				const reply = requireValue(
					resolveSpecimen('Empty region').querySelector<HTMLElement>('[contenteditable]'),
				)
				expect(readStyle(reply, 'content', '::before')).toBe(HINT)
			},
		)
	})

	it('follows the changes that the editor reports and none after its teardown', () => {
		const host = render(markup)
		const figure = requireValue(host.querySelector<HTMLElement>('#rich-text-editor'))
		const region = requireValue(figure.querySelector<HTMLElement>('[contenteditable]'))
		const source = requireValue(figure.querySelector('[data-rich-text-source]'))
		const text = new RichText(figure)
		const editor = createVeneerEditor(
			requireValue(figure.querySelector<HTMLElement>('[data-vn-editor]')),
		)
		try {
			expect([text.element, text.destroyed]).toStrictEqual([figure, false])
			region.focus()
			selectText(requireValue(region.children[1]), 0, 9)
			expect(editor.apply('--code')).toBe(true)
			expect(source.textContent).toContain('`The crane` **stops at 23:00**')
			const readout = source.innerHTML
			text.destroy()
			text.destroy()
			expect(text.destroyed).toBe(true)
			expect(editor.apply('--code')).toBe(true)
			expect(source.innerHTML).toBe(readout)
		} finally {
			editor.destroy()
			host.remove()
		}
	})

	it('refuses a host without a region or a place for its Markdown', () => {
		const host = document.createElement('div')
		for (const part of ['', '<div data-vn-editor-region></div>', '<i data-rich-text-source></i>']) {
			host.innerHTML = part
			expect(() => new RichText(host)).toThrow(
				'Rich text fragment lacks its region or its Markdown',
			)
		}
	})

	it('writes registered class names alone', () => {
		const host = render(markup)
		const names = new Set(collectNames(CLASS_NAMES))
		try {
			for (const figure of host.querySelectorAll<HTMLElement>('[data-rich-text]')) {
				const editor = new RichText(figure)
				expect([...readClasses(figure)].filter((name) => !names.has(name))).toStrictEqual([])
				editor.destroy()
			}
		} finally {
			host.remove()
		}
	})
})
