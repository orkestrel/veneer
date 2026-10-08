import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/surfaces/_drag.scss?inline'
import maps from '../../../fixtures/bootstrap/maps.json'
import { CLASS_NAMES } from '@src/core'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	blendColor,
	matchesColor,
	measureContrast,
	parseCSSColor,
	parseColor,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	adoptSheet,
	DRAG_EDGES,
	buildDragCells,
	readAtPlacement,
	readPlacement,
	visitDragCells,
} from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('sortable surfaces', () => {
	it('recolors the line, the over tint, and the empty outline for every theme color on every list-group variant', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const keys = maps['theme-colors'].keys
		expect(new Set(keys)).toEqual(
			new Set(
				Object.keys(CLASS_NAMES.bootstrap.components.list.group.item).filter(
					(key) => key !== 'action' && key !== 'base',
				),
			),
		)
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const modes = new Map<string, readonly string[]>()
		const defaults = new Map<string, string>()
		const pairs: boolean[] = []
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			const children = Array.from(host.children)
			item.setAttribute('data-vn-insert', 'top')
			const uncolored = readStyle(item, 'border-top-color', '::after')
			const colors: string[] = []
			for (const key of keys) {
				host.setAttribute('data-vn-color', key)
				const color = readToken(host, '--bs-' + key + '-text-emphasis')
				const expected = readToken(
					item,
					item.classList.contains(CLASS_NAMES.bootstrap.composables.active)
						? '--bs-list-group-active-color'
						: '--bs-' + key + '-text-emphasis',
				)
				for (const edge of DRAG_EDGES) {
					item.setAttribute('data-vn-insert', edge)
					expect(
						matchesColor(readStyle(item, 'border-' + edge + '-color', '::after'), expected),
					).toBe(true)
				}
				colors.push(readStyle(item, 'border-left-color', '::after'))

				host.setAttribute('data-vn-over', '')
				expect(
					matchesColor(
						readStyle(host, 'background-color'),
						'color-mix(in oklab, ' + color + ' 15%, transparent)',
					),
				).toBe(true)
				host.replaceChildren()
				expect(matchesColor(readStyle(host, 'outline-color'), color)).toBe(true)
				host.append(...children)
				host.removeAttribute('data-vn-over')
				host.removeAttribute('data-vn-color')
			}
			item.removeAttribute('data-vn-insert')
			if (!item.classList.contains(CLASS_NAMES.bootstrap.composables.active)) {
				pairs.push(
					matchesColor(
						requireValue(colors[keys.indexOf('light')]),
						requireValue(colors[keys.indexOf('dark')]),
					) === cell.name.endsWith(' light'),
				)
			}
			if (cell.name.startsWith('plain ')) {
				modes.set(cell.name, colors)
				defaults.set(cell.name, uncolored)
			}
		})
		expect(modes.size).toBe(2)
		expect(pairs.every(Boolean)).toBe(true)
		for (const [name, colors] of modes)
			expect(
				matchesColor(
					requireValue(colors[keys.indexOf('primary')]),
					requireValue(defaults.get(name)),
				),
			).toBe(false)
		for (const index of keys.keys())
			expect(
				matchesColor(
					requireValue(modes.get('plain light')?.[index]),
					requireValue(modes.get('plain dark')?.[index]),
				),
			).toBe(false)
	})

	it('holds 3:1 between every color line and its item background in both modes', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const keys = maps['theme-colors'].keys
		expect(new Set(keys)).toEqual(
			new Set(
				Object.keys(CLASS_NAMES.bootstrap.components.list.group.item).filter(
					(key) => key !== 'action' && key !== 'base',
				),
			),
		)
		const cells = buildDragCells(requireValue(sheets[0]).sheet).filter(
			({ name }) => !name.startsWith(CLASS_NAMES.bootstrap.composables.active + ' '),
		)
		await visitDragCells(cells, (host) => {
			const item = requireValue(host.lastElementChild)
			const background = blendColor(
				requireValue(parseCSSColor(readStyle(item, 'background-color'))),
				requireValue(parseCSSColor(readToken(host, '--bs-body-bg'))),
			)
			for (const key of keys) {
				host.setAttribute('data-vn-color', key)
				for (const edge of DRAG_EDGES) {
					item.setAttribute('data-vn-insert', edge)
					const line = requireValue(
						parseCSSColor(readStyle(item, 'border-' + edge + '-color', '::after')),
					)
					expect(measureContrast(line, background)).toBeGreaterThanOrEqual(3)
				}
				host.removeAttribute('data-vn-color')
			}
		})
	})

	it("resolves a colored host's line in the color mode of an item that carries its own", async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const keys = maps['theme-colors'].keys
		const contextual = Object.entries(CLASS_NAMES.bootstrap.components.list.group.item).filter(
			([key]) => key !== 'action' && key !== 'base',
		)
		expect(new Set(keys)).toEqual(new Set(contextual.map(([key]) => key)))
		const cells = buildDragCells(requireValue(sheets[0]).sheet).filter(({ name }) =>
			name.startsWith('plain '),
		)
		const contextualRatios: number[] = []
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			item.setAttribute('data-bs-theme', cell.name.endsWith(' light') ? 'dark' : 'light')
			item.setAttribute('data-vn-insert', 'top')
			const ratios: Record<string, number> = {}
			for (const key of keys) {
				host.setAttribute('data-vn-color', key)
				const expected = readToken(item, '--bs-' + key + '-text-emphasis')
				expect(matchesColor(expected, readToken(host, '--bs-' + key + '-text-emphasis'))).toBe(
					false,
				)
				for (const variant of [...contextual.map(([, name]) => name), '']) {
					if (variant) item.classList.add(variant)
					const line = requireValue(parseCSSColor(readStyle(item, 'border-top-color', '::after')))
					expect(matchesColor(line, expected)).toBe(true)
					const background = blendColor(
						requireValue(parseCSSColor(readStyle(item, 'background-color'))),
						requireValue(parseCSSColor(readToken(host, '--bs-body-bg'))),
					)
					const ratio = measureContrast(line, background)
					if (variant) {
						contextualRatios.push(ratio)
						item.classList.remove(variant)
					} else ratios[key] = ratio
				}
				host.removeAttribute('data-vn-color')
			}
			console.log('Sortable plain-island ratios', JSON.stringify({ cell: cell.name, ratios }))
		})
		expect(contextualRatios).toHaveLength(cells.length * keys.length * contextual.length)
		expect(Math.min(...contextualRatios)).toBeGreaterThanOrEqual(3)
	})

	it('keeps an unlisted value, an item attribute, nested hosts, a grouped neighbor, a background utility, and an author declaration on their documented colors', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const keys = maps['theme-colors'].keys
		expect(new Set(keys)).toEqual(
			new Set(
				Object.keys(CLASS_NAMES.bootstrap.components.list.group.item).filter(
					(key) => key !== 'action' && key !== 'base',
				),
			),
		)
		const cells = buildDragCells(requireValue(sheets[0]).sheet).filter(({ name }) =>
			name.startsWith('plain '),
		)
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			item.setAttribute('data-vn-insert', 'top')
			const fallback = readToken(item, '--bs-list-group-active-bg')
			host.setAttribute('data-vn-color', 'harbor')
			expect(matchesColor(readStyle(item, 'border-top-color', '::after'), fallback)).toBe(true)
			host.removeAttribute('data-vn-color')
			item.setAttribute('data-vn-color', 'success')
			expect(matchesColor(readStyle(item, 'border-top-color', '::after'), fallback)).toBe(true)
			item.removeAttribute('data-vn-color')
			host.setAttribute('data-vn-color', 'success')
			const nested = render(
				'<ul class="list-group" data-vn-drag data-vn-color="danger"><li class="list-group-item" data-vn-insert="top" data-bs-theme="' +
					(cell.name.endsWith(' light') ? 'dark' : 'light') +
					'">Nested parcel</li></ul>',
			)
			item.append(nested)
			const inner = requireValue(nested.querySelector('ul'))
			const child = requireValue(inner.firstElementChild)
			expect(
				matchesColor(
					readStyle(child, 'border-top-color', '::after'),
					readToken(child, '--bs-danger-text-emphasis'),
				),
			).toBe(true)
			inner.removeAttribute('data-vn-color')
			expect(
				matchesColor(
					readStyle(child, 'border-top-color', '::after'),
					readToken(host, '--bs-success-text-emphasis'),
				),
			).toBe(true)
			inner.style.setProperty('--vn-drag-color', 'initial')
			expect(
				matchesColor(
					readStyle(child, 'border-top-color', '::after'),
					readToken(child, '--bs-list-group-active-bg'),
				),
			).toBe(true)
			nested.remove()
			const neighbor = host.cloneNode(true)
			if (!(neighbor instanceof HTMLUListElement)) throw new Error('Missing group neighbor')
			host.after(neighbor)
			host.setAttribute('data-vn-drag', 'returns')
			neighbor.setAttribute('data-vn-drag', 'returns')
			neighbor.removeAttribute('data-vn-color')
			expect(
				matchesColor(
					readStyle(item, 'border-top-color', '::after'),
					readToken(host, '--bs-success-text-emphasis'),
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(requireValue(neighbor.lastElementChild), 'border-top-color', '::after'),
					fallback,
				),
			).toBe(true)
			for (const key of keys) {
				const utility = Object.entries(CLASS_NAMES.bootstrap.utilities.bg).find(
					([name]) => name === key,
				)?.[1]
				if (typeof utility !== 'object' || !('base' in utility))
					throw new Error('Missing background utility ' + key)
				host.classList.add(utility.base)
				const background = readStyle(host, 'background-color')
				host.setAttribute('data-vn-over', '')
				expect(matchesColor(readStyle(host, 'background-color'), background)).toBe(true)
				host.removeAttribute('data-vn-over')
				host.classList.remove(utility.base)
			}
			const author = adoptSheet(
				'[data-vn-drag][data-vn-color="success"] { --vn-drag-color: var(--bs-danger-text-emphasis); }',
			)
			try {
				expect(
					matchesColor(
						readStyle(item, 'border-top-color', '::after'),
						readToken(host, '--bs-danger-text-emphasis'),
					),
				).toBe(true)
				item.setAttribute('data-bs-theme', cell.name.endsWith(' light') ? 'dark' : 'light')
				expect(
					matchesColor(
						readStyle(item, 'border-top-color', '::after'),
						readToken(item, '--bs-success-text-emphasis'),
					),
				).toBe(true)
			} finally {
				author.release()
			}
			host.removeAttribute('data-vn-color')
		})
	})

	it('paints every theme color alike under forced colors', async () => {
		teardown.add(() => releaseMedia())
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const keys = maps['theme-colors'].keys
		expect(new Set(keys)).toEqual(
			new Set(
				Object.keys(CLASS_NAMES.bootstrap.components.list.group.item).filter(
					(key) => key !== 'action' && key !== 'base',
				),
			),
		)
		await stageMedia({ forced: true })
		const highlight = requireValue(parseCSSColor('Highlight'))
		const cells = buildDragCells(requireValue(sheets[0]).sheet).filter(
			({ name }) =>
				name.startsWith('plain ') ||
				name.startsWith(CLASS_NAMES.bootstrap.composables.active + ' '),
		)
		const readings: Array<{
			readonly cell: string
			readonly key: string
			readonly line: boolean
			readonly outline: boolean
			readonly tint: string
		}> = []
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			const children = Array.from(host.children)
			item.setAttribute('data-vn-insert', 'top')
			host.setAttribute('data-vn-over', '')
			for (const key of ['', ...keys]) {
				if (key) host.setAttribute('data-vn-color', key)
				const line = matchesColor(
					requireValue(parseColor(readStyle(item, 'border-top-color', '::after'))),
					highlight,
				)
				const tint = readStyle(host, 'background-color')
				host.replaceChildren()
				const outline = matchesColor(
					requireValue(parseColor(readStyle(host, 'outline-color'))),
					highlight,
				)
				host.append(...children)
				readings.push({ cell: cell.name, key, line, outline, tint })
				host.removeAttribute('data-vn-color')
			}
		})
		console.log('Sortable forced-colors readings', JSON.stringify(readings))
		expect(readings.every(({ line, outline }) => line && outline)).toBe(true)
		for (const cell of cells)
			expect(
				new Set(readings.filter((reading) => reading.cell === cell.name).map(({ tint }) => tint))
					.size,
			).toBe(1)
	})

	it('misses the emphasis color and the contrast floor when a control reads the base theme colors', async () => {
		const control = styles.replace(/(--vn-drag-color:\s*var\(--bs-[\w-]+)-text-emphasis\)/gu, '$1)')
		expect(control).not.toBe(styles)
		const sheets = [bootstrap, control].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const keys = maps['theme-colors'].keys
		expect(new Set(keys)).toEqual(
			new Set(
				Object.keys(CLASS_NAMES.bootstrap.components.list.group.item).filter(
					(key) => key !== 'action' && key !== 'base',
				),
			),
		)
		const cells = buildDragCells(requireValue(sheets[0]).sheet).filter(
			({ name }) => !name.startsWith(CLASS_NAMES.bootstrap.composables.active + ' '),
		)
		const failed: string[] = []
		const readings: Array<{
			readonly cell: string
			readonly key: string
			readonly actual: string
			readonly expected: string
			readonly matches: boolean
			readonly tokensMatch: boolean
		}> = []
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			item.setAttribute('data-vn-insert', 'top')
			const background = blendColor(
				requireValue(parseCSSColor(readStyle(item, 'background-color'))),
				requireValue(parseCSSColor(readToken(host, '--bs-body-bg'))),
			)
			for (const key of keys) {
				host.setAttribute('data-vn-color', key)
				const line = requireValue(parseCSSColor(readStyle(item, 'border-top-color', '::after')))
				const expected = readToken(item, '--bs-' + key + '-text-emphasis')
				const base = readToken(item, '--bs-' + key)
				readings.push({
					cell: cell.name,
					key,
					actual: readStyle(item, 'border-top-color', '::after'),
					expected,
					matches: matchesColor(line, expected),
					tokensMatch: matchesColor(base, expected),
				})
				if (cell.name.startsWith('plain ') && measureContrast(line, background) < 3)
					failed.push(cell.name + ' ' + key)
				host.removeAttribute('data-vn-color')
			}
		})
		const differing = readings.filter(({ tokensMatch }) => !tokensMatch)
		const matched = readings
			.filter(({ matches }) => matches)
			.map(({ cell, key }) => ({ cell, key }))
		const equal = readings
			.filter(({ tokensMatch }) => tokensMatch)
			.map(({ cell, key }) => ({ cell, key }))
		console.log(
			'Sortable base-color control',
			JSON.stringify({ matched, equal, differing: differing.length, failed }),
		)
		expect(readings).toHaveLength(cells.length * keys.length)
		expect(failed).toEqual([
			'plain light info',
			'plain light warning',
			'plain light light',
			'plain dark dark',
		])
		expect(differing.every(({ matches }) => !matches)).toBe(true)
		expect(matched).toEqual(equal)
	})

	it('loses every theme color when a control declares a composables default', async () => {
		const control =
			styles +
			'\n@layer composables { [data-vn-drag] { --vn-drag-color: var(--bs-list-group-active-bg); } }'
		const sheets = [bootstrap, control].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const keys = maps['theme-colors'].keys
		expect(new Set(keys)).toEqual(
			new Set(
				Object.keys(CLASS_NAMES.bootstrap.components.list.group.item).filter(
					(key) => key !== 'action' && key !== 'base',
				),
			),
		)
		const cells = buildDragCells(requireValue(sheets[0]).sheet).filter(
			({ name }) => !name.startsWith(CLASS_NAMES.bootstrap.composables.active + ' '),
		)
		await visitDragCells(cells, (host) => {
			const item = requireValue(host.lastElementChild)
			item.setAttribute('data-vn-insert', 'top')
			for (const key of keys) {
				host.setAttribute('data-vn-color', key)
				expect(
					matchesColor(
						readStyle(item, 'border-top-color', '::after'),
						readToken(item, '--bs-' + key + '-text-emphasis'),
					),
				).toBe(false)
				host.removeAttribute('data-vn-color')
			}
		})
	})

	it('keeps the host mode on an island when a control drops the island selector', async () => {
		const control = styles.replace(
			/,\s*\[data-vn-drag\]\[data-vn-color=[^\]]+\]\s*>\s*\[data-bs-theme\]/gu,
			'',
		)
		expect(control).not.toBe(styles)
		const sheets = [bootstrap, control].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const keys = maps['theme-colors'].keys
		const contextual = Object.entries(CLASS_NAMES.bootstrap.components.list.group.item).filter(
			([key]) => key !== 'action' && key !== 'base',
		)
		expect(new Set(keys)).toEqual(new Set(contextual.map(([key]) => key)))
		const cells = buildDragCells(requireValue(sheets[0]).sheet).filter(({ name }) =>
			name.startsWith('plain '),
		)
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			item.setAttribute('data-bs-theme', cell.name.endsWith(' light') ? 'dark' : 'light')
			item.setAttribute('data-vn-insert', 'top')
			for (const key of keys) {
				host.setAttribute('data-vn-color', key)
				for (const [, variant] of contextual) {
					item.classList.add(variant)
					const line = requireValue(parseCSSColor(readStyle(item, 'border-top-color', '::after')))
					expect(matchesColor(line, readToken(item, '--bs-' + key + '-text-emphasis'))).toBe(false)
					expect(matchesColor(line, readToken(host, '--bs-' + key + '-text-emphasis'))).toBe(true)
					const background = blendColor(
						requireValue(parseCSSColor(readStyle(item, 'background-color'))),
						requireValue(parseCSSColor(readToken(host, '--bs-body-bg'))),
					)
					expect(measureContrast(line, background)).toBeLessThan(3)
					item.classList.remove(variant)
				}
				host.removeAttribute('data-vn-color')
			}
		})
	})

	it('writes the drag surface partial in one surfaces block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer surfaces', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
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

	it('sets the grab cursor, touch action, and selection on every handle of every list-group variant', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const readings: unknown[] = []
		await visitDragCells(cells, (host, cell) => {
			const [item, disabled, last] = Array.from(host.children)
			const handles = [item, last?.querySelector('[draggable="true"]')].map((entry) =>
				requireValue(entry),
			)
			const refused = requireValue(disabled?.querySelector('[draggable="true"]'))
			readings.push([
				cell.name,
				handles.map((handle) =>
					['cursor', 'touch-action', 'user-select'].map((property) => readStyle(handle, property)),
				),
				readStyle(refused, 'cursor'),
			])
		})
		expect(readings).toEqual(
			cells.map(({ name }) => [
				name,
				[
					['grab', 'none', 'none'],
					['grab', 'none', 'none'],
				],
				'default',
			]),
		)
	})

	it('leaves a draggable control outside every sortable host to Bootstrap, and loses to it from reset', () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const fixture = render(
			'<ul class="list-group" data-vn-drag><li class="list-group-item"><button type="button" draggable="true">Move Review orders</button></li></ul><button type="button" draggable="true">Move Prepare labels</button>',
		)
		teardown.add(() => fixture.remove())
		const inside = requireValue(fixture.querySelector('li button'))
		const outside = requireValue(fixture.lastElementChild)
		expect([readStyle(inside, 'cursor'), readStyle(outside, 'cursor')]).toEqual(['grab', 'pointer'])
		const late = requireValue(sheets[1])
		late.release()
		const early = adoptSheet(partial.replace('@layer surfaces', '@layer reset'))
		teardown.add(() => early.release())
		expect(readStyle(inside, 'cursor')).toBe('pointer')
	})

	it('keeps one item content height on an empty grouped host and none on an empty ungrouped host', () => {
		const fixture = render(
			'<ul class="list-group" data-vn-drag="parcels" aria-label="Packing queue"><li class="list-group-item">Desk lamp</li></ul><ul class="list-group" data-vn-drag="parcels" aria-label="Loading dock"></ul><ul class="list-group" data-vn-drag aria-label="Held parcels"></ul>',
		)
		teardown.add(() => fixture.remove())
		const [full, grouped, single] = Array.from(fixture.children)
		if (!full || !grouped || !single) throw new Error('Missing hosts')
		expect([grouped, single].map((host) => host.getBoundingClientRect().height)).toEqual([0, 0])
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const item = requireValue(full.firstElementChild)
		const content =
			2 * Number.parseFloat(readStyle(item, 'padding-top')) +
			Number.parseFloat(readStyle(item, 'line-height'))
		expect(content).toBeGreaterThan(0)
		expect([grouped, single].map((host) => host.getBoundingClientRect().height)).toEqual([
			content,
			0,
		])
		expect(readStyle(grouped, 'min-block-size')).toBe(`${content}px`)
		grouped.append(item)
		expect(readStyle(grouped, 'min-block-size')).not.toBe(`${content}px`)
	})
})
