import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import highcontrast from '../../../../dist/src/highcontrast/index.css?raw'
import partial from '../../../../src/styles/surfaces/_attach.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, releaseMedia, render, stageMedia } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('attach surfaces', () => {
	afterEach(async () => {
		await teardown.destroy()
		await releaseMedia()
	})

	it('writes the attach surface partial in one surfaces block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer surfaces', '@layer bootstrap')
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
			{
				selector: '[data-vn-attach] [data-vn-files] .btn-close',
				declarations: [
					{ property: 'box-sizing', value: 'border-box', important: false },
					{ property: 'flex-shrink', value: '0', important: false },
					{ property: 'inline-size', value: '2.75rem', important: false },
					{ property: 'block-size', value: '2.75rem', important: false },
				],
			},
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'surfaces', layer: undefined }],
				layers: ['surfaces'],
				declarations,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				declarations,
			},
		])
	})

	it('expands the attach remove button to 2.75rem both ways at 390 px and under a coarse pointer while keeping its cross centered, neighbors apart, desktop fine sizing intact, and stock btn-close untouched', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		for (const text of [bootstrap, styles, themes, onehalf, highcontrast]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div data-vn-attach>' +
				'<ul class="list-group" data-vn-files>' +
				'<li class="list-group-item d-flex align-items-center gap-2"><span class="flex-grow-1 text-break">manifest.pdf</span><button type="button" class="btn-close" aria-label="Remove manifest.pdf" data-part="first"></button></li>' +
				'<li class="list-group-item d-flex align-items-center gap-2"><span class="flex-grow-1 text-break">invoice.pdf</span><button type="button" class="btn-close" aria-label="Remove invoice.pdf" data-part="second"></button></li>' +
				'</ul>' +
				'</div>' +
				'<button type="button" class="btn-close" aria-label="Close" data-part="stock"></button>',
		)
		teardown.add(() => fixture.remove())
		const first = requireValue(fixture.querySelector<HTMLElement>('[data-part="first"]'))
		const second = requireValue(fixture.querySelector<HTMLElement>('[data-part="second"]'))
		const stock = requireValue(fixture.querySelector<HTMLElement>('[data-part="stock"]'))
		await page.viewport(1280, 800)
		await stageMedia({ pointer: 'fine' })
		const desktopFirst = first.getBoundingClientRect()
		const desktopStock = stock.getBoundingClientRect()
		expect([desktopFirst.width, desktopFirst.height]).toEqual([
			desktopStock.width,
			desktopStock.height,
		])
		expect([desktopFirst.width, desktopFirst.height]).toEqual([24, 24])
		const crossSize = readStyle(first, 'background-size')
		const crossPosition = readStyle(first, 'background-position')
		for (const condition of [
			{ label: 'narrow fine', width: 390, height: 844, pointer: 'fine' as const },
			{ label: 'desktop coarse', width: 1280, height: 800, pointer: 'coarse' as const },
		]) {
			await page.viewport(condition.width, condition.height)
			await stageMedia({ pointer: condition.pointer })
			const boxFirst = first.getBoundingClientRect()
			const boxSecond = second.getBoundingClientRect()
			const boxStock = stock.getBoundingClientRect()
			expect([boxFirst.width, boxFirst.height], `${condition.label} first`).toEqual([44, 44])
			expect([boxSecond.width, boxSecond.height], `${condition.label} second`).toEqual([44, 44])
			expect(boxFirst.bottom, `${condition.label} no overlap`).toBeLessThanOrEqual(boxSecond.top)
			expect(readStyle(first, 'background-size'), `${condition.label} cross size`).toBe(crossSize)
			expect(readStyle(first, 'background-position'), `${condition.label} cross center`).toBe(
				crossPosition,
			)
			expect([boxStock.width, boxStock.height], `${condition.label} stock`).toEqual([24, 24])
		}
	})
})
