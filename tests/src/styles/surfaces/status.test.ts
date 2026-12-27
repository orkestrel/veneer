import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/surfaces/_status.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readContrast, readStyle, render, waitForFrame } from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS, renderContrastLook } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

// A host of each kind with its shown line, which carries the name of its host.
const LINE = '<output class="status-tooltip" data-line>The dock is full.</output>'
const LIST = `<ul class="list-group" style="flex:0 0 7rem" data-vn-drag data-host><li class="list-group-item">Lamps</li></ul>${LINE}`
const TREE = `<div class="list-group" style="flex:0 0 7rem" role="tree" data-vn-tree data-host><div class="list-group-item" role="treeitem">Lamps</div></div>${LINE}`
const FIELD = `<div style="flex:0 0 7rem" data-vn-tagger data-host><div class="form-control tags"><input class="tags-input" autocomplete="off" aria-label="Dock"></div></div>${LINE}`
const TABLE = `<table class="table mb-0" data-host><tbody data-vn-drag><tr><td>Lamps</td></tr></tbody></table>${LINE}`

// The places where a line can read the anchor of another host.
const STAGES: Readonly<Record<string, string>> = {
	'one above the other': `<div>${LIST}${TREE}${FIELD}${TABLE}${LIST}</div>`,
	'side by side': `<div class="d-flex gap-3">${FIELD}${TREE}${LIST}</div>`,
	'one inside the other': `<div class="d-flex gap-3">${LIST}<ul class="list-group" data-vn-drag data-host><li class="list-group-item">${LIST}</li><li class="list-group-item">${FIELD}</li></ul>${LINE}</div>`,
	'in a scrolled box': `<div class="position-relative overflow-auto" style="height:12rem" data-scroll><div style="height:4rem"></div><div class="d-flex gap-3">${LIST}${FIELD}</div><div style="height:20rem"></div></div>`,
	'from the right': `<div dir="rtl" class="d-flex gap-3">${LIST}${TREE}</div>`,
	'in a container': `<div style="container-type:inline-size"><div class="position-relative d-flex gap-3">${LIST}${LIST}</div></div>`,
}

describe('status surfaces', () => {
	afterEach(() => teardown.destroy())

	beforeEach(async () => {
		const [width, height] = [innerWidth, innerHeight]
		teardown.add(() => page.viewport(width, height))
		await page.viewport(800, 700)
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
	})

	it('writes the status surface partial in one surfaces block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer surfaces', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual([
			{ blocks: [{ keyword: '@layer', name: 'surfaces', layer: undefined }], layers: ['surfaces'] },
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it.each(Object.entries(STAGES))(
		'stands each line under the start edge of its own host %s, beside hosts that name the anchor themselves',
		async (_stage, markup) => {
			const readings: string[][] = []
			for (const planted of [
				'',
				'[data-host] { anchor-name: --vn-status !important } [data-host]::after { content: none !important }',
			]) {
				const sheet = adoptSheet(planted)
				const root = render(markup)
				try {
					for (const box of root.querySelectorAll('[data-scroll]')) box.scrollTop = 40
					await waitForFrame()
					await waitForFrame()
					readings.push(
						[...root.querySelectorAll('[data-line]')].map((line) => {
							const own = requireValue(line.previousElementSibling).getBoundingClientRect()
							const box = line.getBoundingClientRect()
							const start = readStyle(line, 'direction') === 'rtl' ? 'right' : 'left'
							return Math.abs(box[start] - own[start]) < 1 && Math.abs(box.top - own.bottom - 2) < 1
								? 'own'
								: 'away'
						}),
					)
				} finally {
					root.remove()
					sheet.release()
				}
			}
			expect(readings[0]).toStrictEqual(readings[0]?.map(() => 'own'))
			expect(readings[1]).toContain('away')
		},
	)

	it('keeps a long refusal inside 320 px at either edge, turns it over a host at the foot, and lets a press through', async () => {
		await page.viewport(320, 700)
		const words = 'The dock is full until the crane leaves, so it takes no crate today.'
		const root = render(
			`<ul class="list-group position-fixed" style="top:20px;left:8px;width:60px" data-vn-drag><li>A</li></ul><output class="status-tooltip">${words}</output><ul class="list-group position-fixed" style="top:20px;right:8px;width:60px" data-vn-drag><li>B</li></ul><output class="status-tooltip">${words}</output><ul class="list-group position-fixed" style="bottom:4px;left:8px;width:60px" data-vn-drag><li>C</li></ul><output class="status-tooltip">${words}</output>`,
		)
		teardown.add(() => root.remove())
		await waitForFrame()
		const boxes = [...root.querySelectorAll('output')].map((line) => ({
			line: line.getBoundingClientRect(),
			host: requireValue(line.previousElementSibling).getBoundingClientRect(),
		}))
		expect(boxes.map(({ line }) => line.left >= 0 && line.right <= 320)).toStrictEqual([
			true,
			true,
			true,
		])
		expect(boxes.map(({ line }) => line.width >= 190)).toStrictEqual([true, true, true])
		expect(
			boxes.map(({ line, host }) => (line.top >= host.bottom ? 'under' : 'over')),
		).toStrictEqual(['under', 'under', 'over'])
		const first = requireValue(boxes[0]).line
		expect(document.elementFromPoint(first.left + 10, first.top + 10)?.matches('output')).toBe(
			false,
		)
	})

	it('forgets a turn over its host while it is hidden, so the next refusal stands under a host with room', async () => {
		const root = render(
			`<ul class="list-group position-fixed" style="top:660px;left:8px;width:200px" data-vn-drag><li>A</li></ul>${LINE}`,
		)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('ul'))
		const line = requireValue(root.querySelector('output'))
		const sides: string[] = []
		for (const [top, hidden] of [
			['660px', false],
			['660px', true],
			['100px', true],
			['100px', false],
		] as const) {
			host.style.top = top
			line.classList.toggle('visually-hidden', hidden)
			await waitForFrame()
			await waitForFrame()
			const under = line.getBoundingClientRect().top >= host.getBoundingClientRect().bottom
			sides.push(...(hidden ? [] : [under ? 'under' : 'over']))
		}
		expect(sides).toStrictEqual(['over', 'under'])
	})

	it('stands the line under a sortable nav-indicator, which keeps its mark', async () => {
		const root = render(
			`<ul class="nav nav-indicator" data-vn-drag><li class="nav-item"><a class="nav-link active" href="#bay">Bay</a></li></ul>${LINE}`,
		)
		teardown.add(() => root.remove())
		await waitForFrame()
		const nav = requireValue(root.querySelector('ul'))
		const link = requireValue(root.querySelector('a')).getBoundingClientRect()
		const line = requireValue(root.querySelector('output')).getBoundingClientRect()
		expect(line.top - nav.getBoundingClientRect().bottom).toBeCloseTo(2, 0)
		expect(parseFloat(getComputedStyle(nav, '::after').width)).toBeCloseTo(link.width, 0)
		expect(getComputedStyle(nav, '::after').borderBlockEndWidth).toBe('2px')
	})

	it.each(CONTRAST_LOOKS)('reads a refusal at 4.5:1 or more, in $name', (look) => {
		const root = renderContrastLook(look, '', LIST)
		teardown.add(() => root.remove())
		for (const line of root.querySelectorAll('output'))
			expect(readContrast(line)).toBeGreaterThanOrEqual(4.5)
	})
})
