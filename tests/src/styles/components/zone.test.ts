import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_zone.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseColor,
	parseCSSColor,
	readColorContrast,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const ZONE = CLASS_NAMES.veneer.components.drop.zone
// The host sits on the page, inside a card body, and across a card whose cap paints its own fill.
const SURFACES =
	'<div class="p-3" data-surface="body"><div class="%host%" data-state="body">Drop</div></div>' +
	'<div class="card" data-surface="card"><div class="card-body"><div class="%host%" data-state="card">Drop</div></div></div>' +
	'<div class="card %host%" data-surface="cap" data-state="cap"><div class="card-header">Files</div><div class="card-body">Drop</div></div>'

describe('zone components', () => {
	afterEach(() => teardown.destroy())

	it('writes the zone component partial in one components block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
				}
			} finally {
				adopted.release()
			}
		})
		const selectors = [`.${ZONE}`]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'components', layer: undefined }],
				layers: ['components'],
				selectors,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				selectors,
			},
		])
	})

	it.each(CONTRAST_LOOKS)(
		'draws a dashed outline that reads 3:1 against the page, a card, and a card cap it crosses, where a stock dashed border reads under it, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const [zoned, stock] = ['drop-zone rounded-3 p-3', 'border border-dashed rounded-3 p-3'].map(
				(host) =>
					render(
						`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${SURFACES.replaceAll('%host%', host)}</div>`,
					),
			)
			if (zoned === undefined || stock === undefined) throw new Error('Missing zone fixture')
			teardown.add(() => zoned.remove())
			teardown.add(() => stock.remove())
			for (const state of ['body', 'card', 'cap']) {
				const host = requireValue(zoned.querySelector<HTMLElement>(`[data-state="${state}"]`))
				const twin = requireValue(stock.querySelector<HTMLElement>(`[data-state="${state}"]`))
				// The outline crosses the surface behind the host and the cap fill inside a card.
				const surfaces = [
					requireValue(host.parentElement),
					...(state === 'cap' ? [requireValue(host.querySelector('.card-header'))] : []),
				]
				expect(readStyle(host, 'outline-style'), `${look.name} ${state}`).toBe('dashed')
				for (const surface of surfaces)
					expect(
						readColorContrast(surface, readStyle(host, 'outline-color')),
						`${look.name} ${state}`,
					).toBeGreaterThanOrEqual(3)
				// Control: the stock dashed border draws `--bs-border-color`, which falls under the bar.
				for (const surface of surfaces)
					expect(
						readColorContrast(surface, readStyle(twin, 'border-top-color')),
						`${look.name} stock ${state}`,
					).toBeLessThan(3)
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'yields to the drag-over paint in color and fill and keeps the outline geometry, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3"><div class="drop-zone p-3" data-vn-intake="zone" data-state="rest">Drop</div><div class="drop-zone p-3" data-vn-intake="zone" data-vn-over data-state="over">Drop</div></div>`,
			)
			teardown.add(() => fixture.remove())
			const rest = requireValue(fixture.querySelector<HTMLElement>('[data-state="rest"]'))
			const over = requireValue(fixture.querySelector<HTMLElement>('[data-state="over"]'))
			expect(
				matchesColor(
					readStyle(over, 'outline-color'),
					readToken(over, '--bs-primary-text-emphasis'),
				),
				`${look.name} over outline`,
			).toBe(true)
			expect(
				matchesColor(
					readStyle(over, 'background-color'),
					readToken(over, '--bs-primary-bg-subtle'),
				),
				`${look.name} over fill`,
			).toBe(true)
			// Control: the rest host paints the secondary outline and no fill, so the over host differs.
			expect(
				matchesColor(readStyle(rest, 'outline-color'), readToken(rest, '--bs-secondary-color')),
				`${look.name} rest outline`,
			).toBe(true)
			expect(readStyle(rest, 'background-color')).not.toBe(readStyle(over, 'background-color'))
			for (const property of ['outline-style', 'outline-width', 'outline-offset'])
				expect(readStyle(over, property), `${look.name} ${property}`).toBe(
					readStyle(rest, property),
				)
		},
	)

	it('keeps a visible system-color outline at rest under forced colors, apart from the drag-over highlight', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ forced: true })
		const fixture = render(
			'<div class="p-3"><div class="drop-zone p-3" data-vn-intake="zone" data-state="rest">Drop</div><div class="drop-zone p-3" data-vn-intake="zone" data-vn-over data-state="over">Drop</div></div>',
		)
		teardown.add(() => fixture.remove())
		const rest = requireValue(fixture.querySelector<HTMLElement>('[data-state="rest"]'))
		const over = requireValue(fixture.querySelector<HTMLElement>('[data-state="over"]'))
		const canvas = requireValue(parseCSSColor('Canvas', rest))
		const highlight = requireValue(parseCSSColor('Highlight', rest))
		const color = requireValue(parseColor(readStyle(rest, 'outline-color')))
		expect(readStyle(rest, 'outline-style')).toBe('dashed')
		expect(readStyle(rest, 'outline-width')).not.toBe('0px')
		// A visible system color differs from the canvas it draws on and from the over state's Highlight.
		expect(matchesColor(color, canvas)).toBe(false)
		expect(matchesColor(color, highlight)).toBe(false)
		expect(
			matchesColor(requireValue(parseColor(readStyle(over, 'outline-color'))), highlight),
		).toBe(true)
	})
})
