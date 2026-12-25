import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_snap.scss?inline'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { waitForPaint } from '../../../setupBrowser.js'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('snap utilities', () => {
	afterEach(() => teardown.destroy())

	it('names the two classes and writes the snap utility partial in one utilities block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.utilities.scroll.snap).toStrictEqual({
			type: { x: 'scroll-snap-type-x' },
			align: { start: 'scroll-snap-align-start' },
		})
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					declarations: flattenRules(adopted.sheet).map(({ selector, declarations }) => [
						selector,
						declarations.map(({ property, value }) => `${property}: ${value}`),
					]),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				declarations: [
					['.scroll-snap-type-x', ['scroll-snap-type: x mandatory']],
					['.scroll-snap-align-start', ['scroll-snap-align: start']],
				],
			})),
		)
	})

	it('stops a scroll that ends between two children at the start of the nearer one, and reports that child, where a row without the classes stays between them', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			[
				['scroll-snap-type-x', 'scroll-snap-align-start'],
				['', ''],
			]
				.map(
					([row, child]) =>
						`<div class="d-flex gap-3 w-50 overflow-x-auto ${row}">${Array.from(
							{ length: 5 },
							() => `<div class="flex-shrink-0 w-75 ${child}">Card</div>`,
						).join('')}</div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const rows = [...fixture.children]
		const [snapped, plain] = rows
		if (!(snapped instanceof HTMLElement) || !(plain instanceof HTMLElement))
			throw new Error('Missing row')
		expect(rows.map((row) => readStyle(row, 'scroll-snap-type'))).toStrictEqual([
			'x mandatory',
			'none',
		])
		const targets: Array<Element | null> = []
		for (const row of rows)
			row.addEventListener('scrollsnapchange', (event) => {
				const target: unknown = Reflect.get(event, 'snapTargetInline')
				targets.push(target instanceof Element ? target : null)
			})
		await waitForPaint()
		const second = requireValue(snapped.children[1])
		const step =
			second.getBoundingClientRect().left -
			requireValue(snapped.children[0]).getBoundingClientRect().left
		for (const row of rows) row.scrollBy({ left: Math.round(step * 0.7) })
		await waitForCondition('the row reports the child it stopped at', () => targets.length > 0)
		expect(targets).toStrictEqual([second])
		expect(
			Math.abs(second.getBoundingClientRect().left - snapped.getBoundingClientRect().left),
		).toBeLessThan(1)
		expect(plain.scrollLeft).toBe(Math.round(step * 0.7))
	})
})
