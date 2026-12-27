import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_prose.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	readPixels,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAME = CLASS_NAMES.veneer.components.prose
// The output of `renderMarkdownHTML(parseMarkdown(text))` in `@orkestrel/markdown` 0.0.44, with the
// address of its picture put in.
const PICTURE =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='720' height='240'/%3E"
const DOCUMENT = `<h1>Loading the night train</h1><p>The <strong>night train</strong> leaves Pier 4 at <em>22:10</em>. Read the <a href="https://example.com/plan">loading plan</a> first, then open <code>dock.json</code>.
Trucks wait on the quay,<br>and drivers wait in the yard.</p><h2>Before the gate opens</h2><ol><li>Check the seal of each container.</li><li><p>Weigh the load:</p><ul><li>the full pallets</li><li><p>the loose crates</p><ul><li>marked <code>HL-24071</code></li></ul></li></ul></li><li>Hand the papers to the foreman.</li></ol><ul><li><input type="checkbox" disabled> Clear the ramp</li><li><input type="checkbox" checked disabled> Charge the scanner</li></ul><h2>Tonight</h2><h3>Weights</h3><table><thead><tr><th align="left">Container</th><th align="center">Pallets</th><th align="right">Weight</th></tr></thead><tbody><tr><td align="left">HL-24071</td><td align="center">24</td><td align="right">8,120 kg</td></tr></tbody></table><blockquote><p>A load over 10,000 kg waits for the crane.</p><p>It never crosses the ramp.</p></blockquote><pre><code class="language-ts">const load = await weigh('HL-24071')
if (load.weight &gt; 10_000) await crane.request(load)</code></pre><p><img src="${PICTURE}" alt="Containers on the quay" title="Quay"></p><hr><ul><li><p>The crane stops at 23:00.</p><p>The inspection takes one hour.</p></li><li>The gate stays open.</li></ul><p>The foreman signs the plan.</p>`

describe('prose component', () => {
	beforeEach(() => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
	})

	afterEach(() => teardown.destroy())

	it('names the prose class and writes the prose component partial in one components block, beside a planted bootstrap control', () => {
		expect(NAME).toBe('prose')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					foreign: readPlacement(adopted.sheet)
						.map(({ selector }) => selector)
						.filter((selector) => !selector.startsWith('.prose')),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				foreign: [],
			})),
		)
	})

	it('trims the outer margins, spaces a heading from the text before it, and leaves a classed descendant its own values', () => {
		const fixture = render(
			`<div class="${NAME}">${DOCUMENT}</div><div class="${NAME}"><h2 class="mt-5 mb-3">Docks</h2><p>Dock 1</p><h3 class="mt-5">Dock 2</h3><blockquote class="blockquote"><p>Wait</p></blockquote><blockquote class="callout"><p>Wait</p></blockquote><details><summary>Dock 3</summary><p>Closed</p></details></div><blockquote class="blockquote">Wait</blockquote>`,
		)
		teardown.add(() => fixture.remove())
		const [written, classed] = [...fixture.querySelectorAll(`.${NAME}`)]
		if (!written || !classed) throw new Error('Missing document')
		const frame = written.getBoundingClientRect()
		expect(requireValue(written.firstElementChild).getBoundingClientRect().top).toBe(frame.top)
		expect(requireValue(written.lastElementChild).getBoundingClientRect().bottom).toBe(frame.bottom)
		// The first heading leads, the third follows a list, and the last follows a heading.
		expect(
			[...written.querySelectorAll('h1, h2, h3')].map((heading) => [
				readPixels(heading, 'margin-top'),
				readPixels(heading, 'margin-bottom'),
			]),
		).toEqual([
			[0, 8],
			[24, 8],
			[24, 8],
			[0, 8],
		])
		const rule = requireValue(written.querySelector('hr'))
		expect(['top', 'bottom'].map((side) => readPixels(rule, `margin-${side}`))).toEqual([24, 24])
		expect(
			['blockquote > p:last-child', 'ol p', 'ul p:first-child', 'ul p + p'].map((selector) =>
				readPixels(requireValue(written.querySelector(selector)), 'margin-bottom'),
			),
		).toEqual([0, 0, 0, 16])

		const [lead, next] = [...classed.querySelectorAll('h2, h3')]
		if (!lead || !next) throw new Error('Missing heading')
		expect([
			readPixels(lead, 'margin-top'),
			readPixels(lead, 'margin-bottom'),
			readPixels(next, 'margin-top'),
		]).toEqual([48, 16, 48])
		const [quote, callout] = [...classed.querySelectorAll('blockquote')]
		if (!quote || !callout) throw new Error('Missing quote')
		const stock = requireValue(fixture.lastElementChild)
		const names = ['border-left-width', 'padding-left', 'font-size', 'margin-bottom']
		expect(names.map((name) => readStyle(quote, name))).toEqual(
			names.map((name) => readStyle(stock, name)),
		)
		expect(readPixels(callout, 'border-left-width')).toBe(4)
		expect(readPixels(requireValue(classed.lastElementChild), 'margin-bottom')).toBe(0)
	})

	it('draws the cells of an unclassed table with padding and a rule, keeps a table that carries table on the values of Bootstrap, and aligns a header cell by its align attribute', () => {
		const rows =
			'<thead><tr><th align="left">Container</th><th align="center">Pallets</th><th align="right">Weight</th></tr></thead><tbody><tr><td align="left">HL-24071</td><td align="center">24</td><td align="right">8,120 kg</td></tr></tbody>'
		const fixture = render(
			`<div class="${NAME}"><table>${rows}</table><table class="table">${rows}</table><p>Loaded</p></div><table class="table">${rows}</table><table>${rows}</table>`,
		)
		teardown.add(() => fixture.remove())
		const [plain, classed, stock, bare] = [...fixture.querySelectorAll('table')]
		if (!plain || !classed || !stock || !bare) throw new Error('Missing table')
		const cells = [...plain.querySelectorAll('th, td')]
		expect(
			cells.map((cell) =>
				['top', 'right', 'bottom', 'left'].map((side) => readPixels(cell, `padding-${side}`)),
			),
		).toEqual(
			[0, 1].flatMap(() => [
				[8, 8, 8, 0],
				[8, 8, 8, 8],
				[8, 0, 8, 8],
			]),
		)
		for (const cell of cells) {
			expect(readPixels(cell, 'border-bottom-width')).toBe(1)
			expect(
				matchesColor(readStyle(cell, 'border-bottom-color'), readToken(cell, '--bs-border-color')),
			).toBe(true)
		}
		const sides = ['left', 'center', 'right']
		expect(cells.map((cell) => readStyle(cell, 'text-align'))).toEqual([...sides, ...sides])
		// Control: Reboot aligns a header cell outside the class with the text around it.
		expect(
			[...bare.querySelectorAll('th')].map((cell) => readStyle(cell, 'text-align')),
		).not.toEqual(sides)
		const names = ['display', 'width', 'overflow-x', 'padding', 'border-bottom', 'margin-bottom']
		expect(
			[classed, ...classed.querySelectorAll('th, td')].map((element) =>
				names.map((name) => readStyle(element, name)),
			),
		).toEqual(
			[stock, ...stock.querySelectorAll('th, td')].map((element) =>
				names.map((name) => readStyle(element, name)),
			),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'draws the box of a task item in the place of its marker, in $name',
		(look) => {
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const list =
				'<ul><li>Words</li><li><input type="checkbox" disabled> <b>Tight</b></li><li><input type="checkbox" checked disabled> <b>Checked</b></li><li><p><input type="checkbox" checked disabled> <b>Loose</b></p><p>More</p></li><li><input class="form-check-input" type="checkbox" checked disabled> <b>Classed</b></li><li><b>Late</b> <input type="checkbox" disabled></li></ul>'
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body"><div class="${NAME}">${list}</div>${list}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [items, stock] = [`.${NAME} li`, `.${NAME} + ul li`].map((selector) =>
				Array.from(fixture.querySelectorAll(selector)),
			)
			expect(items?.map((item) => readStyle(item, 'list-style-type'))).toEqual([
				'disc',
				'none',
				'none',
				'none',
				'none',
				'disc',
			])
			// Control: outside the class every item keeps its marker.
			expect(new Set(stock?.map((item) => readStyle(item, 'list-style-type')))).toEqual(
				new Set(['disc']),
			)
			const drawn = items?.slice(1, 4) ?? []
			for (const [index, item] of drawn.entries()) {
				const box = requireValue(item.querySelector('input'))
				const edges = box.getBoundingClientRect()
				const start = item.getBoundingClientRect().left
				const words = requireValue(item.querySelector('b')).getBoundingClientRect()
				expect([edges.width, edges.height]).toEqual([16, 16])
				expect(edges.right).toBeLessThan(start)
				expect(Math.abs(words.left - start)).toBeLessThan(1)
				expect(Math.abs((edges.top + edges.bottom - words.top - words.bottom) / 2)).toBeLessThan(2)
				expect(
					matchesColor(
						readStyle(box, 'background-color'),
						readToken(box, index === 0 ? '--bs-secondary-color' : '--bs-primary'),
					),
				).toBe(true)
			}
			// A box with a class of Bootstrap, and one after the words of its item, keep their own look.
			for (const index of [4, 5])
				expect(readStyle(requireValue(items?.[index]?.querySelector('input')), 'mask-image')).toBe(
					'none',
				)
		},
	)

	it('marks a quote with a start edge, gives a code block the tertiary surface, and holds an image inside its column at 390', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await page.viewport(390, 844)
		const fixture = render(`<div class="${NAME}">${DOCUMENT}</div>`)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector(`.${NAME}`))
		const quote = requireValue(host.querySelector('blockquote'))
		expect(
			['left', 'right'].map((side) => [
				readPixels(quote, `border-${side}-width`),
				readPixels(quote, `padding-${side}`),
			]),
		).toEqual([
			[3, 16],
			[0, 0],
		])
		const code = requireValue(host.querySelector('pre'))
		expect(
			matchesColor(readStyle(code, 'background-color'), readToken(code, '--bs-tertiary-bg')),
		).toBe(true)
		expect(readPixels(code, 'padding-top')).toBe(16)
		const image = requireValue(host.querySelector('img'))
		await image.decode()
		const box = image.getBoundingClientRect()
		expect(box.width).toBeCloseTo(host.getBoundingClientRect().width, 1)
		expect(box.width / box.height).toBeCloseTo(3, 1)
	})

	it('scrolls a table wider than its column inside itself at 390, and leaves the page its width and the table its role', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await page.viewport(390, 844)
		const table = `<table><tbody><tr>${'<td>MSKU-2024-HL_24071</td>'.repeat(6)}</tr></tbody></table>`
		const fixture = render(`<div class="${NAME}">${table}</div>`)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector('table'))
		expect(host.scrollWidth).toBeGreaterThan(host.clientWidth)
		expect(host.scrollHeight).toBe(host.clientHeight)
		expect(document.documentElement.scrollWidth).toBe(390)
		await expect.element(page.getByRole('table')).toBeInTheDocument()
		// Control: the same table outside the class widens the page.
		const control = render(table)
		teardown.add(() => control.remove())
		expect(document.documentElement.scrollWidth).toBeGreaterThan(390)
	})

	it.each(CONTRAST_LOOKS)(
		'shows the placeholder of an empty or cleared editable region in the secondary color, on the line of its caret and outside its accessible name, and draws the form control ring on focus in each pack, in $name',
		(look) => {
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const region =
				'contenteditable="true" role="textbox" aria-multiline="true" aria-label="Reply" aria-placeholder="Write to the night shift"'
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body"><div class="form-control ${NAME}" ${region}></div><div class="form-control ${NAME}" ${region}><p>Loaded</p></div><div class="form-control ${NAME}" data-vn-editor-empty ${region}><p><br></p></div><div class="form-control ${NAME}" ${region}><p><br></p></div><input class="form-control" aria-label="Berth"></div>`,
			)
			teardown.add(() => fixture.remove())
			const [empty, filled, cleared, bare, field] = [
				...fixture.querySelectorAll<HTMLElement>('[contenteditable], input'),
			]
			if (!empty || !filled || !cleared || !bare || !field) throw new Error('Missing region')
			for (const shown of [empty, cleared]) {
				expect(readStyle(shown, 'content', '::before')).toBe('"Write to the night shift" / ""')
				expect(
					matchesColor(
						readStyle(shown, 'color', '::before'),
						readToken(shown, '--bs-secondary-color'),
					),
				).toBe(true)
			}
			// Without the mark the block of a cleared region hides the words, and with it the words take no
			// room of their own.
			expect(readStyle(bare, 'content', '::before')).toBe('none')
			expect(cleared.offsetHeight).toBe(bare.offsetHeight)
			expect(cleared.firstElementChild?.getBoundingClientRect().left).toBe(
				cleared.getBoundingClientRect().left +
					Number.parseFloat(readStyle(cleared, 'padding-left')) +
					Number.parseFloat(readStyle(cleared, 'border-left-width')),
			)
			expect(readStyle(filled, 'content', '::before')).toBe('none')
			const rings = [empty, field].map((control) => {
				const rest = readStyle(control, 'box-shadow')
				control.focus()
				for (const turn of control.getAnimations()) turn.finish()
				return [rest, readStyle(control, 'box-shadow'), readStyle(control, 'border-top-color')]
			})
			expect(rings[0]).toEqual(rings[1])
			expect(rings[0]?.[0]).toBe('none')
			expect(rings[0]?.[1]).not.toBe('none')
		},
	)
})
