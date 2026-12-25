import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_text.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// Layout resolves a block size to a sixty-fourth of a pixel, so half a pixel separates rounding
// from a wrong line count.
const ROUNDING = 0.5
// A fixed line height keeps every reading a whole multiple of it.
const LINE = 24

describe('text utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the text utility partial in one utilities block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					declarations: flattenRules(adopted.sheet).map(({ selector, declarations }) => ({
						selector,
						declarations,
					})),
				}
			} finally {
				adopted.release()
			}
		})
		const declarations = [
			...['1', '2', '3'].map((lines) => ({
				selector: `.min-lh-${lines}`,
				declarations: [{ property: 'min-height', value: `${lines}lh`, important: false }],
			})),
			...['2', '3', '6'].map((lines) => ({
				selector: `.max-lh-${lines}`,
				declarations: [{ property: 'max-height', value: `${lines}lh`, important: false }],
			})),
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'utilities', layer: undefined }],
				layers: ['utilities'],
				declarations,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				declarations,
			},
		])
	})

	it('reserves one, two, or three lines of its own line height for a status whose length changes, and grows past the reservation when its text needs more, beside an unclassed control', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const entries = Object.entries(CLASS_NAMES.veneer.utilities.min.lh)
		expect(entries.map(([lines]) => lines)).toEqual(['1', '2', '3'])
		const words = Array.from({ length: 40 }, () => 'delayed').join(' ')
		const fixture = render(
			`<div style="inline-size: 200px; line-height: ${LINE}px">` +
				entries
					.map(
						([, name]) =>
							`<p class="${name} mb-0" data-status="${name}"></p><p class="${name} mb-0" data-status="${name} long">${words}</p>`,
					)
					.join('') +
				'<p class="mb-0" data-status="empty"></p><p class="mb-0" data-status="short">Ready</p></div>',
		)
		teardown.add(() => fixture.remove())
		const readings = Object.fromEntries(
			Array.from(fixture.querySelectorAll('[data-status]'), (element) => [
				element.getAttribute('data-status'),
				[element.getBoundingClientRect().height, readStyle(element, 'min-height')],
			]),
		)
		// The controls: an empty paragraph has no height and a short status one line.
		expect([readings['empty']?.[0], readings['short']?.[0]]).toEqual([0, LINE])
		for (const [lines, name] of entries) {
			const reserved = Number(lines) * LINE
			expect(readings[name]).toEqual([reserved, `${reserved}px`])
			// A sentence that wraps past three lines keeps its own height.
			const grown = requireValue(readings[`${name} long`])
			expect(grown[1]).toBe(`${reserved}px`)
			expect(grown[0]).toBeGreaterThan(reserved)
			expect(Math.abs(grown[0] / LINE - Math.round(grown[0] / LINE))).toBeLessThan(ROUNDING / LINE)
		}
	})

	it('caps a text of ten lines at two, three, or six lines of its own line height and keeps a text of one line at one line, beside an unclassed control', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const entries = Object.entries(CLASS_NAMES.veneer.utilities.max.lh)
		expect(entries.map(([lines]) => lines)).toEqual(['2', '3', '6'])
		const lines = Array.from({ length: 10 }, (_, index) => `Line ${index + 1}`).join('<br>')
		const names = [...entries.map(([, name]) => name), '']
		for (const height of [LINE, LINE + 8]) {
			const fixture = render(
				`<div style="line-height: ${LINE}px">${names
					.map(
						(name) =>
							`<p class="${name} mb-0" style="line-height: ${height}px">${lines}</p><p class="${name} mb-0" style="line-height: ${height}px">Ready</p>`,
					)
					.join('')}</div>`,
			)
			try {
				const texts = Array.from(fixture.querySelectorAll('p'), (text) => ({
					height: text.getBoundingClientRect().height,
					content: text.scrollHeight,
				}))
				expect(texts).toHaveLength(names.length * 2)
				for (const [index, [count]] of entries.entries()) {
					const long = requireValue(texts[index * 2])
					expect(Math.abs(long.height - Number(count) * height)).toBeLessThan(ROUNDING)
					// The class caps the box alone: the text keeps its ten lines for the page to clip or scroll.
					expect(Math.abs(long.content - 10 * height)).toBeLessThan(ROUNDING)
					expect(requireValue(texts[index * 2 + 1]).height).toBe(height)
				}
				// The control: with no class, ten lines take ten lines.
				expect(texts.slice(-2).map((text) => text.height)).toEqual([10 * height, height])
			} finally {
				fixture.remove()
			}
		}
	})
})
