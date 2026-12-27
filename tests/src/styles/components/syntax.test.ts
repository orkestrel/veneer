import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_syntax.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	buildContrast,
	matchesColor,
	readAccessibilityNode,
	readColorContrast,
	readContrast,
	readPixels,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import vocabularies from '../../../fixtures/styles/syntax.json'
import { collectLeaves } from '../../../setup.js'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import {
	SYNTAX_FAMILIES,
	SYNTAX_PAIRS,
	SYNTAX_PARTS,
	SYNTAX_VERDICTS,
	buildSyntaxBars,
	flattenRules,
	readAtPlacement,
	readPlacement,
	scanSyntaxVerdicts,
} from '../../../setupStyles.js'

const teardown = createTeardown()
const NAMES = CLASS_NAMES.veneer.components.syntax
const TOKENS = TOKEN_NAMES.veneer.syntax
const LEAVES = Object.keys(NAMES)
const STOCK = collectLeaves(CLASS_NAMES).map(([, name]) => name)
// A berth plan with an empty line and one line longer than its block.
const LINES = [
	'const berths = plan.berths',
	'',
	"\treturn berths.filter((berth) => berth.quay === 'North pier' && berth.depth >= vessel.draught)",
	'}',
]
const SOURCE = `${LINES.join('\n')}\n`

describe('syntax components', () => {
	afterEach(() => teardown.destroy())

	it('names the code surface, its parts, and its families and writes the syntax component partial in one components block, beside a planted bootstrap control', () => {
		expect(NAMES).toStrictEqual({
			base: 'syntax',
			...Object.fromEntries(
				[
					'field',
					'line',
					'numbered',
					'marked',
					'inserted',
					'deleted',
					'match',
					'danger',
					'warning',
					'info',
					...SYNTAX_FAMILIES,
				].map((leaf) => [leaf, `syntax-${leaf}`]),
			),
		})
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
						.filter((selector) => !selector.startsWith('.syntax')),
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

	it('rules on every name of every vocabulary exactly one time, beside a planted missing name and a planted unknown name', () => {
		expect(scanSyntaxVerdicts(vocabularies, SYNTAX_VERDICTS, LEAVES, STOCK)).toEqual([])
		const { tag, ...missing } = SYNTAX_VERDICTS.prism
		expect(tag).toBe('tag')
		expect(
			scanSyntaxVerdicts(vocabularies, { ...SYNTAX_VERDICTS, prism: missing }, LEAVES, STOCK),
		).toEqual(['prism tag has no ruling'])
		expect(
			scanSyntaxVerdicts(
				vocabularies,
				{ ...SYNTAX_VERDICTS, prism: { ...SYNTAX_VERDICTS.prism, berth: 'type' } },
				LEAVES,
				STOCK,
			),
		).toEqual(['prism berth is no name of the vocabulary'])
	})

	it('points every ruling at a syntax leaf or a stock registry class and leaves no family or state leaf without a source name', () => {
		const targets = Object.values(SYNTAX_VERDICTS).flatMap((ruling) => Object.values(ruling))
		expect(
			[...new Set(targets.filter((target) => typeof target === 'string'))].sort(),
		).toStrictEqual(LEAVES.filter((leaf) => !['field', 'line', 'numbered'].includes(leaf)).sort())
		expect(SYNTAX_PARTS).toStrictEqual(['field', 'line', 'numbered'])
		expect(
			[
				...new Set(
					targets.flatMap((target) =>
						typeof target === 'string' || target.stock === undefined ? [] : [target.stock],
					),
				),
			].sort(),
		).toStrictEqual([
			'fst-italic',
			'fw-bold',
			'text-body-secondary',
			'text-decoration-line-through',
		])
		// Controls: a leaf and a stock class the registry does not hold, and a leaf no name reaches.
		expect(
			scanSyntaxVerdicts(
				vocabularies,
				{
					...SYNTAX_VERDICTS,
					prism: {
						...SYNTAX_VERDICTS.prism,
						tag: 'element',
						bold: { refusal: 'a weight says it', stock: 'fw-heavy' },
					},
				},
				[...LEAVES, 'berth'],
				STOCK,
			),
		).toEqual([
			'prism bold names no stock class: fw-heavy',
			'prism tag names no leaf: element',
			'berth answers to no name',
		])
	})

	it('declares a paint property for every syntax leaf and reads every family ink from its token', () => {
		const adopted = adoptSheet(styles)
		teardown.add(() => adopted.release())
		const rules = flattenRules(adopted.sheet)
		const painted = LEAVES.filter((leaf) =>
			rules.some(
				({ selector, declarations }) =>
					selector === `.${collectLeaves(NAMES).find(([path]) => path[0] === leaf)?.[1]}` &&
					declarations.some(({ property }) => !property.startsWith('--')),
			),
		)
		expect(painted).toStrictEqual(LEAVES)
		for (const family of SYNTAX_FAMILIES)
			expect(
				rules.find(({ selector }) => selector === `.${NAMES[family]}`)?.declarations,
			).toStrictEqual([{ property: 'color', value: `var(${TOKENS[family]})`, important: false }])
	})

	it.each(CONTRAST_LOOKS)(
		'reads every family ink at 4.5:1 or more on the four surfaces and on an inserted and a deleted line, in $name, beside buildContrast controls',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(`<div data-bs-theme="${look.mode}"${pack}></div>`)
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			const readings = buildSyntaxBars()
				.filter(({ bar }) => bar === 4.5)
				.map(({ foreground, ink, background, bar }) => {
					const probe = render(
						`<span style="color: ${ink}; background-color: var(${background})">Quay</span>`,
					)
					root.append(probe)
					const ratio = readContrast(requireValue(probe.firstElementChild))
					probe.remove()
					return { foreground, background, ratio, bar }
				})
			expect(readings).toHaveLength(SYNTAX_FAMILIES.length * 6)
			expect(
				readings
					.filter(({ ratio, bar }) => ratio < bar)
					.map(
						({ foreground, background, ratio }) =>
							`${foreground} on ${background}: ${ratio.toFixed(2)}`,
					),
			).toEqual([])
			const control = buildContrast(4.5)
			root.append(control.root)
			expect(readContrast(control.refused)).toBeLessThan(4.5)
			expect(readContrast(control.accepted)).toBeGreaterThanOrEqual(4.5)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'paints each pair of families that meet in one line in different inks, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<pre data-bs-theme="${look.mode}"${pack}><code class="${NAMES.base}">${SYNTAX_FAMILIES.map((family) => `<span class="${NAMES[family]}">Quay</span>`).join('')}</code></pre>`,
			)
			teardown.add(() => fixture.remove())
			const inks = new Map(
				LEAVES.flatMap((leaf) =>
					Array.from(fixture.querySelectorAll(`.syntax-${leaf}`), (span) => [
						leaf,
						readStyle(span, 'color'),
					]),
				).map(([leaf, ink]) => [requireValue(leaf), requireValue(ink)]),
			)
			expect(inks.size).toBe(SYNTAX_FAMILIES.length)
			expect(
				SYNTAX_PAIRS.filter(
					([first, second]) => requireValue(inks.get(first)) === requireValue(inks.get(second)),
				),
			).toEqual([])
			// Control: a property and a tag never meet in one line, and share an ink.
			expect(inks.get('property')).toBe(inks.get('tag'))
		},
	)

	it('lays each line on one row, keeps the text of the block byte for byte, and stretches a marked line to the longest line of a scrolled block', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div style="width: 320px"><pre><code class="${NAMES.base}">${LINES.map((line, index) => `<span class="${NAMES.line}${index === 1 ? ` ${NAMES.marked}` : ''}"><span>${line.replaceAll('&', '&amp;').replaceAll('>', '&gt;')}</span>\n</span>`).join('')}</code></pre><pre><code>${SOURCE.replaceAll('&', '&amp;').replaceAll('>', '&gt;')}</code></pre></div>`,
		)
		teardown.add(() => fixture.remove())
		const [block, plain] = Array.from(fixture.querySelectorAll('pre'))
		if (!block || !plain) throw new Error('Missing block')
		const code = requireValue(block.querySelector('code'))
		const lines = Array.from(code.children)
		expect(code.textContent).toBe(SOURCE)
		expect(block.getBoundingClientRect().height).toBe(plain.getBoundingClientRect().height)
		const boxes = lines.map((line) => line.getBoundingClientRect())
		expect(new Set(boxes.map(({ height }) => height)).size).toBe(1)
		expect(boxes.map(({ top }) => top)).toStrictEqual(
			boxes.map((box, index) => requireValue(boxes[0]).top + index * box.height),
		)
		// The block scrolls, and the tint of the empty marked line crosses all of it.
		expect(block.scrollWidth).toBeGreaterThan(block.clientWidth)
		const longest = requireValue(lines[2]?.firstElementChild).getBoundingClientRect().width
		expect(longest).toBeGreaterThan(320)
		expect(requireValue(boxes[1]).width).toBeCloseTo(longest, 0)
		expect(
			matchesColor(
				readStyle(requireValue(lines[1]), 'background-color'),
				readToken(block, '--bs-secondary-bg'),
			),
		).toBe(true)
		// A person's own selection copies the source, its empty line with it.
		const selection = requireValue(getSelection())
		selection.selectAllChildren(code)
		teardown.add(() => selection.removeAllRanges())
		expect(selection.toString().trimEnd()).toBe(SOURCE.trimEnd())
	})

	it('shows the code of a field through its text with a caret and a ring, and leaves a field with no painted code its ink', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const field = 'form-control form-control-sm font-monospace min-h-0 border-0 bg-transparent'
		// Hundreds of tokens on one line part the code from the text wherever each box rounds alone.
		const line = 'a=b '.repeat(400)
		const parts = line.replaceAll('=', '<span>=</span>').replaceAll('b', '<span>b</span>')
		const [painted, bare] = [parts, ''].map(
			(code) =>
				`<div class="form-control form-control-sm ${NAMES.field} overflow-auto p-0"><div class="position-relative min-w-max"><pre class="${field} position-absolute top-0 start-0 h-100 mb-0 overflow-hidden" inert><code class="${NAMES.base}">${code}</code></pre><textarea class="${field} position-relative shadow-none field-sizing-content resize-none" wrap="off">${line}</textarea></div></div>`,
		)
		const fixture = render(
			`<div style="width: 320px">${painted}${bare}<input class="form-control form-control-sm"><p style="color: FieldText">Quay</p></div>`,
		)
		teardown.add(() => fixture.remove())
		const [area, plain] = Array.from(fixture.querySelectorAll('textarea'))
		if (!area || !plain) throw new Error('Missing text area')
		const box = requireValue(area.closest(`.${NAMES.field}`))
		const code = requireValue(box.querySelector('code'))
		const stock = requireValue(fixture.querySelector('input'))
		const ink = readToken(box, '--bs-body-color')
		expect(readStyle(area, 'color')).toBe('rgba(0, 0, 0, 0)')
		expect(matchesColor(readStyle(area, 'caret-color'), ink)).toBe(true)
		expect(matchesColor(readStyle(plain, 'color'), ink)).toBe(true)

		// The text stands on the code at every column, and the box alone scrolls.
		const range = document.createRange()
		range.selectNodeContents(code)
		const edge = readPixels(area, 'padding-right') - area.getBoundingClientRect().right
		expect(Math.abs(range.getBoundingClientRect().right + edge)).toBeLessThan(1)
		expect(box.scrollWidth).toBeGreaterThan(box.clientWidth)
		const loose = adoptSheet(
			`@layer utilities { .${NAMES.field} :is(code, textarea) { letter-spacing: normal } }`,
		)
		const apart =
			range.getBoundingClientRect().right +
			readPixels(area, 'padding-right') -
			area.getBoundingClientRect().right
		loose.release()
		expect(Math.abs(apart)).toBeGreaterThan(1)

		// The box takes the focus of a stock field, and the text area inside draws none.
		stock.focus()
		await waitForAnimations(stock)
		const look = ['border-color', 'box-shadow'].map((property) => readStyle(stock, property))
		area.focus()
		await waitForAnimations(box)
		expect(
			['border-color', 'box-shadow'].map((property) => readStyle(box, property)),
		).toStrictEqual(look)
		expect([readStyle(area, 'box-shadow'), readStyle(area, 'color')]).toStrictEqual([
			'none',
			'rgba(0, 0, 0, 0)',
		])

		await stageMedia({ forced: true })
		const system = readStyle(requireValue(fixture.querySelector('p')), 'color')
		expect(['color', 'caret-color'].map((property) => readStyle(area, property))).toStrictEqual([
			system,
			system,
		])
		expect([readStyle(box, 'outline-style'), readStyle(area, 'outline-style')]).toStrictEqual([
			'solid',
			'none',
		])
	})

	it('numbers each line from one in the comment ink and keeps the numbers out of the text and the accessible name', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const block = `<code class="${NAMES.base} ${NAMES.numbered}">${['Book', 'Load', 'Berth'].map((word) => `<span class="${NAMES.line}">${word}\n</span>`).join('')}</code>`
		const fixture = render(
			`<pre>${block}</pre><button type="button">${block}</button><ol><li>${block}</li></ol>`,
		)
		teardown.add(() => fixture.remove())
		const lines = Array.from(requireValue(fixture.querySelector('pre code')).children)
		for (const line of lines) {
			expect(readStyle(line, 'content', '::before')).toBe('counter(vn-syntax-line) / ""')
			expect(readStyle(line, 'counter-increment')).toBe('vn-syntax-line 1')
			expect(
				matchesColor(readStyle(line, 'color', '::before'), readToken(line, TOKENS.comment)),
			).toBe(true)
			expect(readStyle(line, 'text-align', '::before')).toBe('end')
			expect(readPixels(line, 'width', '::before')).toBeGreaterThan(0)
		}
		for (const code of fixture.querySelectorAll('code')) {
			expect(readStyle(code, 'counter-reset')).toBe('vn-syntax-line 0')
			expect(code.textContent).toBe('Book\nLoad\nBerth\n')
		}
		const name = (await readAccessibilityNode(requireValue(fixture.querySelector('button')))).name
		expect(name).toMatch(/Book\s+Load\s+Berth/u)
		expect(name).not.toMatch(/\d/u)
		// The gutter is a token of the block, so a listing of a thousand lines can widen it.
		const first = requireValue(lines[0])
		const width = readPixels(first, 'width', '::before')
		const wide = adoptSheet(`.${NAMES.numbered} { ${TOKENS.gutter}: 4ch }`)
		teardown.add(() => wide.release())
		expect(readPixels(first, 'width', '::before')).toBeCloseTo(width * 2, 1)
	})

	it.each(CONTRAST_LOOKS)(
		'underlines an error wavy, a warning dashed, and a note dotted at 3:1 or more on each surface, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const surfaces = [
				...new Set(
					buildSyntaxBars()
						.filter(({ bar }) => bar === 3)
						.map(({ background }) => background),
				),
			]
			expect(surfaces).toHaveLength(4)
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack}>${surfaces.map((surface) => `<pre style="background-color: var(${surface})"><code class="${NAMES.base}"><span class="${NAMES.danger}">berht</span> <span class="${NAMES.warning}">draft</span> <span class="${NAMES.info}">spare</span></code></pre>`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			for (const block of fixture.querySelectorAll('pre')) {
				const spans = Array.from(block.querySelectorAll('span'))
				expect(
					spans.map((span) => [
						readStyle(span, 'text-decoration-line'),
						readStyle(span, 'text-decoration-style'),
					]),
				).toStrictEqual([
					['underline', 'wavy'],
					['underline', 'dashed'],
					['underline', 'dotted'],
				])
				for (const span of spans)
					expect(
						readColorContrast(span, readStyle(span, 'text-decoration-color')),
					).toBeGreaterThanOrEqual(3)
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		"paints a match as Bootstrap's mark with no padding, so the columns after it keep their place, and one ink over every token inside it, in $name",
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack}><mark>berth</mark><pre><code class="${NAMES.base}"><span class="${NAMES.match}"><span class="${NAMES.keyword}">let</span> berth</span> <i>=</i></code></pre><pre><code class="${NAMES.base}"><span>let berth</span> <i>=</i></code></pre></div>`,
			)
			teardown.add(() => fixture.remove())
			const mark = requireValue(fixture.querySelector('mark'))
			const match = requireValue(fixture.querySelector(`.${NAMES.match}`))
			for (const property of ['color', 'background-color'])
				expect(matchesColor(readStyle(match, property), readStyle(mark, property))).toBe(true)
			expect([readPixels(match, 'padding-left'), readPixels(match, 'padding-top')]).toStrictEqual([
				0, 0,
			])
			const [after, control] = Array.from(
				fixture.querySelectorAll('i'),
				(part) => part.getBoundingClientRect().left,
			)
			// Layout rounds each box to a sixty-fourth of a pixel; the padding of a `mark` is 2.6 pixels a side.
			expect(after).toBeCloseTo(requireValue(control), 1)
			const inner = requireValue(match.firstElementChild)
			expect(readStyle(inner, 'color')).toBe(readStyle(match, 'color'))
			expect(readContrast(inner)).toBeGreaterThanOrEqual(4.5)
		},
	)

	it('keeps each line state an outline of its own style and a match the system mark colors under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<pre><code class="${NAMES.base}">${[NAMES.marked, NAMES.inserted, NAMES.deleted].map((state) => `<span class="${NAMES.line} ${state}">Berth\n</span>`).join('')}<span class="${NAMES.match}">Berth</span></code></pre><p style="color: MarkText; background-color: Mark; outline: 1px solid CanvasText; forced-color-adjust: none">Berth</p>`,
		)
		teardown.add(() => fixture.remove())
		const lines = Array.from(fixture.querySelectorAll(`.${NAMES.line}`))
		const match = requireValue(fixture.querySelector(`.${NAMES.match}`))
		const system = requireValue(fixture.querySelector('p'))
		expect(lines.map((line) => readStyle(line, 'outline-style'))).toStrictEqual([
			'none',
			'none',
			'none',
		])
		await stageMedia({ forced: true })
		expect(
			lines.map((line) => [
				readStyle(line, 'outline-style'),
				readPixels(line, 'outline-width'),
				readPixels(line, 'outline-offset'),
				readStyle(line, 'outline-color') === readStyle(system, 'outline-color'),
			]),
		).toStrictEqual([
			['dotted', 1, -1, true],
			['solid', 1, -1, true],
			['dashed', 1, -1, true],
		])
		expect(
			['color', 'background-color'].map(
				(property) => readStyle(match, property) === readStyle(system, property),
			),
		).toStrictEqual([true, true])
	})

	it('prints each line state with an outline and prints every family in black on a paper sheet', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const code = `<pre><code class="${NAMES.base}">${[NAMES.marked, NAMES.inserted, NAMES.deleted].map((state) => `<span class="${NAMES.line} ${state}">${SYNTAX_FAMILIES.map((family) => `<span class="${NAMES[family]}">Quay</span>`).join(' ')}\n</span>`).join('')}</code></pre>`
		const fixture = render(
			`<section class="${CLASS_NAMES.veneer.components.paper.base}">${code}</section><section>${code}</section>`,
		)
		teardown.add(() => fixture.remove())
		await stageMedia({ print: true })
		const [sheet, control] = Array.from(fixture.querySelectorAll('section'), (section) => ({
			states: Array.from(section.querySelectorAll(`.${NAMES.line}`), (line) =>
				readStyle(line, 'outline-style'),
			),
			black: Array.from(section.querySelectorAll(`.${NAMES.line} > span`)).filter((span) =>
				matchesColor(readStyle(span, 'color'), 'rgb(0, 0, 0)'),
			).length,
		}))
		const states = ['dotted', 'solid', 'dashed']
		expect(sheet).toStrictEqual({ states, black: SYNTAX_FAMILIES.length * 3 })
		// Control: code outside a paper sheet keeps its inks in print.
		expect(control).toStrictEqual({ states, black: 0 })
	})
})
