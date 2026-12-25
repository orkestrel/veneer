import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/modifiers/_drag.scss?inline'
import maps from '../../../fixtures/bootstrap/maps.json'
import { CLASS_NAMES } from '@src/core'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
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
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import {
	DRAG_EDGES,
	buildDragCells,
	readAtPlacement,
	readPlacement,
	visitDragCells,
} from '../../../setupStyles.js'

const teardown = createTeardown()
describe('sortable modifiers', () => {
	afterEach(() => teardown.destroy())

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
				host.classList.add('drag-' + key)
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
						readToken(host, '--bs-' + key + '-bg-subtle'),
					),
				).toBe(true)
				host.replaceChildren()
				expect(matchesColor(readStyle(host, 'outline-color'), color)).toBe(true)
				host.append(...children)
				host.removeAttribute('data-vn-over')
				host.classList.remove(...Object.values(CLASS_NAMES.veneer.modifiers.drag), 'drag-harbor')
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
				host.classList.add('drag-' + key)
				for (const edge of DRAG_EDGES) {
					item.setAttribute('data-vn-insert', edge)
					const line = requireValue(
						parseCSSColor(readStyle(item, 'border-' + edge + '-color', '::after')),
					)
					expect(measureContrast(line, background)).toBeGreaterThanOrEqual(3)
				}
				host.classList.remove(...Object.values(CLASS_NAMES.veneer.modifiers.drag), 'drag-harbor')
			}
		})
	})

	it.each(CONTRAST_LOOKS)(
		'tints a colored lane under a drag with the subtle fill of its role, and holds 3:1 between its line and the fill beside it, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const keys = maps['theme-colors'].keys
			const active = CLASS_NAMES.bootstrap.composables.active
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack}><ul class="list-group" data-vn-drag aria-label="Returns queue"><li class="list-group-item">Inspect kettle</li>${keys
					.map((key) => `<li class="list-group-item list-group-item-${key}">Refund order</li>`)
					.join('')}<li class="list-group-item ${active}">Restock shelf</li></ul></div>`,
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.querySelector('ul'))
			const plain = requireValue(host.firstElementChild)
			const kept = Array.from(host.children).slice(1)
			const fills = kept.map((row) => readStyle(row, 'background-color'))
			const ratios: number[] = []
			for (const key of keys) {
				host.classList.add('drag-' + key)
				const rest = [host, plain].map((node) => readStyle(node, 'background-color'))
				host.setAttribute('data-vn-over', '')
				const fill = readToken(host, '--bs-' + key + '-bg-subtle')
				for (const node of [host, plain])
					expect(
						matchesColor(readStyle(node, 'background-color'), fill),
						`${look.name} ${key}`,
					).toBe(true)
				expect(
					kept.map((row) => readStyle(row, 'background-color')),
					`${look.name} ${key}`,
				).toEqual(fills)
				// The line on an active row takes that row's own active ink, which no role class sets.
				for (const row of host.querySelectorAll(`:scope > :not(.${active})`)) {
					row.setAttribute('data-vn-insert', 'top')
					const line = requireValue(parseCSSColor(readStyle(row, 'border-top-color', '::after')))
					const beside = requireValue(parseCSSColor(readStyle(row, 'background-color')))
					row.removeAttribute('data-vn-insert')
					ratios.push(measureContrast(line, beside))
				}
				host.removeAttribute('data-vn-over')
				expect([host, plain].map((node) => readStyle(node, 'background-color'))).toEqual(rest)
				host.classList.remove('drag-' + key)
			}
			console.info(`lane line ${look.name}: ${Math.min(...ratios).toFixed(2)}`)
			expect(ratios).toHaveLength(keys.length * (keys.length + 1))
			expect(Math.min(...ratios)).toBeGreaterThanOrEqual(3)
		},
	)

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
				host.classList.add('drag-' + key)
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
				host.classList.remove(...Object.values(CLASS_NAMES.veneer.modifiers.drag), 'drag-harbor')
			}
			console.log('Sortable plain-island ratios', JSON.stringify({ cell: cell.name, ratios }))
		})
		expect(contextualRatios).toHaveLength(cells.length * keys.length * contextual.length)
		expect(Math.min(...contextualRatios)).toBeGreaterThanOrEqual(3)
	})

	it('keeps an unlisted class, an item class, nested hosts, a grouped neighbor, a background utility, and an author declaration on their documented colors', async () => {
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
			host.classList.add('drag-harbor')
			expect(matchesColor(readStyle(item, 'border-top-color', '::after'), fallback)).toBe(true)
			host.classList.remove(...Object.values(CLASS_NAMES.veneer.modifiers.drag), 'drag-harbor')
			item.classList.add('drag-success')
			expect(matchesColor(readStyle(item, 'border-top-color', '::after'), fallback)).toBe(true)
			item.classList.remove(CLASS_NAMES.veneer.modifiers.drag.success)
			host.classList.add('drag-success')
			const nested = render(
				'<ul class="list-group drag-danger" data-vn-drag><li class="list-group-item" data-vn-insert="top" data-bs-theme="' +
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
			inner.classList.remove(CLASS_NAMES.veneer.modifiers.drag.danger)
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
			neighbor.classList.remove(CLASS_NAMES.veneer.modifiers.drag.success)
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
				'[data-vn-drag].drag-success { --vn-drag-color: var(--bs-danger-text-emphasis); }',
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
			host.classList.remove(...Object.values(CLASS_NAMES.veneer.modifiers.drag), 'drag-harbor')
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
				if (key) host.classList.add('drag-' + key)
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
				host.classList.remove(...Object.values(CLASS_NAMES.veneer.modifiers.drag), 'drag-harbor')
			}
		})
		console.log('Sortable forced-colors readings', JSON.stringify(readings))
		expect(readings.every(({ line, outline }) => line && outline)).toBe(true)
		for (const cell of cells)
			expect(
				new Set(
					readings
						.filter((reading) => reading.cell === cell.name && reading.key !== '')
						.map(({ tint }) => tint),
				).size,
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
				host.classList.add('drag-' + key)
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
				host.classList.remove(...Object.values(CLASS_NAMES.veneer.modifiers.drag), 'drag-harbor')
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

	it('keeps the class color over a composables declaration and yields to a utilities declaration', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet).filter(({ name }) =>
			name.startsWith('plain '),
		)
		for (const layer of ['composables', 'utilities']) {
			const control = adoptSheet(
				'@layer ' +
					layer +
					' { [data-vn-drag] { --vn-drag-color: var(--bs-list-group-active-bg); } }',
			)
			try {
				await visitDragCells(cells, (host) => {
					const item = requireValue(host.lastElementChild)
					item.setAttribute('data-vn-insert', 'top')
					for (const key of maps['theme-colors'].keys) {
						host.classList.add('drag-' + key)
						expect(
							matchesColor(
								readStyle(item, 'border-top-color', '::after'),
								readToken(
									host,
									layer === 'composables'
										? '--bs-' + key + '-text-emphasis'
										: '--bs-list-group-active-bg',
								),
							),
						).toBe(true)
						host.classList.remove('drag-' + key)
					}
				})
			} finally {
				control.release()
			}
		}
	})

	it('keeps the host mode on an island when a control drops the island selector', async () => {
		const control = styles.replace(
			/,\s*\[data-vn-drag\]\.drag-[\w-]+\s*>\s*\[data-bs-theme\]/gu,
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
				host.classList.add('drag-' + key)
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
				host.classList.remove(...Object.values(CLASS_NAMES.veneer.modifiers.drag), 'drag-harbor')
			}
		})
	})

	it('writes the drag modifier partial in one modifiers block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer modifiers', '@layer bootstrap')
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
			{
				blocks: [{ keyword: '@layer', name: 'modifiers', layer: undefined }],
				layers: ['modifiers'],
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})
})
