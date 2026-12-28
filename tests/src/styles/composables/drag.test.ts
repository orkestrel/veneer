import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/composables/_drag.scss?inline'
import { createRecorder, createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	build,
	matchesColor,
	parseCSSColor,
	parseColor,
	readColorContrast,
	readRootToken,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { VeneerListbox, readListboxAnatomy } from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS, renderListboxFixture } from '../../../setupBrowser.js'
import {
	DRAG_EDGES,
	buildDragCells,
	readAtPlacement,
	readDragItem,
	readPlacement,
	scanSheetRules,
	visitDragCells,
} from '../../../setupStyles.js'

const teardown = createTeardown()
const ACTIVE = CLASS_NAMES.bootstrap.composables.active
const NUMBERED = CLASS_NAMES.bootstrap.components.list.group.numbered
const HINT = ATTRIBUTE_NAMES.veneer.drag.hint

describe('sortable composables', () => {
	afterEach(() => teardown.destroy())

	it('writes the drag composable partial in one composables block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer composables', '@layer bootstrap')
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
				blocks: [{ keyword: '@layer', name: 'composables', layer: undefined }],
				layers: ['composables'],
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it('draws the line on the named edge of every list-group variant without moving the item', async () => {
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const size = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
		const readings: Array<{
			readonly label: string
			readonly row: boolean
			readonly widths: readonly string[]
			readonly color: boolean
			readonly events: string
			readonly kept: boolean
			readonly marker: string
			readonly radii: readonly string[]
			readonly stack: readonly number[]
		}> = []
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			const color = readToken(
				item,
				item.classList.contains(ACTIVE)
					? '--bs-list-group-active-color'
					: '--bs-list-group-active-bg',
			)
			const rest = readDragItem(item)
			for (const edge of DRAG_EDGES) {
				item.setAttribute('data-vn-insert', edge)
				readings.push({
					label: `${cell.name} ${edge}`,
					row: readStyle(host, 'flex-direction') === 'row',
					widths: DRAG_EDGES.map((side) => readStyle(item, `border-${side}-width`, '::after')),
					color: matchesColor(readStyle(item, `border-${edge}-color`, '::after'), color),
					events: readStyle(item, 'pointer-events', '::after'),
					kept: JSON.stringify(readDragItem(item)) === JSON.stringify(rest),
					marker: rest.marker,
					radii: rest.radii,
					stack: [
						Number(readStyle(item, 'z-index', '::after')),
						Number(readStyle(item, 'z-index')),
					],
				})
				item.removeAttribute('data-vn-insert')
			}
		})
		expect(
			readings.map(({ label, row, widths, color, events, kept }) => ({
				label,
				row,
				widths,
				color,
				events,
				kept,
			})),
		).toEqual(
			cells.flatMap((cell) =>
				DRAG_EDGES.map((edge) => ({
					label: `${cell.name} ${edge}`,
					row: cell.row,
					widths: DRAG_EDGES.map((side) => (side === edge ? size : '0px')),
					color: true,
					events: 'none',
					kept: true,
				})),
			),
		)
		expect(
			new Set(
				readings
					.filter(({ label }) => label.startsWith(`${NUMBERED} `))
					.map(({ marker }) => marker === 'none'),
			),
		).toEqual(new Set([false]))
		const plain = requireValue(readings.find(({ label }) => label === 'plain light bottom'))
		expect(plain.radii.slice(2).map((radius) => radius === '0px')).toEqual([false, false])
		const raised = requireValue(readings.find(({ label }) => label === `${ACTIVE} light top`))
		expect(requireValue(raised.stack[0])).toBeGreaterThan(requireValue(raised.stack[1]))
	})

	it('moves the item when a control draws the line with the item border', async () => {
		const control = styles.replace(
			/\[data-vn-insert=['"]?top['"]?\]::after/u,
			'[data-vn-insert=top]',
		)
		expect(control).not.toBe(styles)
		const sheets = [bootstrap, control].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const readings: boolean[] = []
		await visitDragCells(
			cells.filter(({ name }) => name === 'plain light'),
			(host) => {
				const item = requireValue(host.lastElementChild)
				const rest = readDragItem(item)
				item.setAttribute('data-vn-insert', 'top')
				readings.push(JSON.stringify(readDragItem(item)) === JSON.stringify(rest))
			},
		)
		expect(readings).toEqual([false])
	})

	it('changes the numbered marker when a control draws the line on ::before', async () => {
		const control = styles.replaceAll('::after', '::before')
		expect(control).not.toBe(styles)
		const sheets = [bootstrap, control].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cells = buildDragCells(requireValue(sheets[0]).sheet)
		const readings: boolean[] = []
		await visitDragCells(
			cells.filter(({ name }) => name === `${NUMBERED} light`),
			(host) => {
				const item = requireValue(host.lastElementChild)
				const marker = readDragItem(item).marker
				item.setAttribute('data-vn-insert', 'top')
				readings.push(readDragItem(item).marker === marker)
			},
		)
		expect(readings).toEqual([false])
	})

	it('dims the dragged item through the transition mixin, stops it under reduced motion, and yields to an author opacity utility', async () => {
		teardown.add(() => releaseMedia())
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		for (const adopted of sheets) teardown.add(() => adopted.release())
		const cell = requireValue(buildDragCells(requireValue(sheets[0]).sheet)[0])
		const fixture = render(cell.markup)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector('ul'))
		const source = requireValue(host.firstElementChild)
		await stageMedia({ motion: true })
		source.setAttribute('data-vn-grabbed', '')
		expect(
			['transition-property', 'transition-duration'].map((property) => readStyle(source, property)),
		).toEqual(['opacity', '0.15s'])
		source.removeAttribute('data-vn-grabbed')
		await stageMedia({ motion: false })
		source.setAttribute('data-vn-grabbed', '')
		expect(readStyle(source, 'transition-duration')).toBe('0s')
		expect(readStyle(source, 'opacity')).toBe(readToken(host, '--vn-drag-opacity'))
		source.classList.add(CLASS_NAMES.bootstrap.utilities.opacity['25'])
		expect(readStyle(source, 'opacity')).toBe('0.25')
	})

	it('keeps the line in the system highlight under forced colors, where a box-shadow line vanishes', async () => {
		teardown.add(() => releaseMedia())
		const control = styles.replaceAll(
			/border-(top|right|bottom|left)-width:\s*var\(--vn-drag-size\)/gu,
			'box-shadow: 0 0 0 var(--vn-drag-size) currentcolor',
		)
		expect(control).not.toBe(styles)
		const bootstrapSheet = adoptSheet(bootstrap)
		teardown.add(() => bootstrapSheet.release())
		const size = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
		const cells = buildDragCells(bootstrapSheet.sheet).filter(({ name }) =>
			['plain light', `${ACTIVE} light`].includes(name),
		)
		const readings: string[][] = []
		const shadowed = adoptSheet(control)
		teardown.add(() => shadowed.release())
		for (const forced of [false, true]) {
			await stageMedia({ forced })
			await visitDragCells(cells, (host) => {
				const item = requireValue(host.lastElementChild)
				item.setAttribute('data-vn-insert', 'top')
				readings.push([
					readStyle(item, 'border-top-width', '::after'),
					readStyle(item, 'box-shadow', '::after') === 'none' ? 'none' : 'shadow',
				])
			})
		}
		expect(readings).toEqual([
			['0px', 'shadow'],
			['0px', 'shadow'],
			['0px', 'none'],
			['0px', 'none'],
		])
		shadowed.release()
		const painted = adoptSheet(styles)
		teardown.add(() => painted.release())
		// A probe element forces any color but a system one, so computed strings parse without a probe.
		const highlight = requireValue(parseCSSColor('Highlight'))
		const lines: unknown[] = []
		await visitDragCells(cells, (host, cell) => {
			const item = requireValue(host.lastElementChild)
			for (const edge of DRAG_EDGES) {
				item.setAttribute('data-vn-insert', edge)
				lines.push([
					`${cell.name} ${edge}`,
					readStyle(item, `border-${edge}-width`, '::after'),
					matchesColor(
						requireValue(parseColor(readStyle(item, `border-${edge}-color`, '::after'))),
						highlight,
					),
				])
			}
		})
		expect(cells).toHaveLength(2)
		expect(lines).toEqual(
			cells.flatMap(({ name }) => DRAG_EDGES.map((edge) => [`${name} ${edge}`, size, true])),
		)
	})

	it('tints the over host and outlines an empty one, in the system highlight under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<ul class="list-group" data-vn-drag aria-label="Dispatch priorities"><li class="list-group-item">Review orders</li></ul><ul class="list-group" data-vn-drag aria-label="Held parcels"></ul>',
		)
		teardown.add(() => fixture.remove())
		const full = requireValue(fixture.firstElementChild)
		const empty = requireValue(fixture.lastElementChild)
		const size = `${2 * Number.parseFloat(readRootToken('--bs-border-width'))}px`
		const rest = readStyle(full, 'background-color')
		for (const host of [full, empty]) host.setAttribute('data-vn-over', '')
		const tint = parseCSSColor(
			`color-mix(in oklab, ${readToken(full, '--bs-list-group-active-bg')} 15%, transparent)`,
		)
		expect(matchesColor(readStyle(full, 'background-color'), requireValue(tint))).toBe(true)
		expect(readStyle(full, 'background-color')).not.toBe(rest)
		// Chromium 153 keeps the specified outline width under outline-style none, so only the style is read.
		expect([full, empty].map((host) => readStyle(host, 'outline-style'))).toEqual([
			'none',
			'dashed',
		])
		expect(readStyle(empty, 'outline-width')).toBe(size)
		await stageMedia({ forced: true })
		expect(
			matchesColor(
				requireValue(parseColor(readStyle(empty, 'outline-color'))),
				requireValue(parseCSSColor('Highlight')),
			),
		).toBe(true)
	})

	it('paints a tint token on the host and on each row with no fill of its own, and leaves the rows of a host with no token and of a host that is no list group', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = `<li class="list-group-item">Inspect kettle</li><li class="list-group-item ${CLASS_NAMES.bootstrap.components.disabled}">Restock shelf</li><li class="list-group-item list-group-item-warning">Refund order</li><li class="list-group-item ${ACTIVE}">Print label</li>`
		const fixture = render(
			`<ul class="list-group" data-vn-drag aria-label="Tinted" style="--vn-drag-tint: rgb(1, 2, 3)">${rows}</ul><ul class="list-group" data-vn-drag aria-label="Plain">${rows}</ul><ul class="list-unstyled" data-vn-drag aria-label="Cards" style="--vn-drag-tint: rgb(1, 2, 3)"><li>Release notes</li></ul>`,
		)
		teardown.add(() => fixture.remove())
		const [tinted, plain, cards] = Array.from(fixture.children)
		if (!tinted || !plain || !cards) throw new Error('Missing hosts')
		const rest = [tinted, plain, cards].map((host) =>
			Array.from(host.children, (row) => readStyle(row, 'background-color')),
		)
		for (const host of [tinted, plain, cards]) host.setAttribute('data-vn-over', '')
		const over = [tinted, plain, cards].map((host) =>
			Array.from(host.children, (row) => readStyle(row, 'background-color')),
		)
		expect([tinted, cards].map((host) => readStyle(host, 'background-color'))).toEqual([
			'rgb(1, 2, 3)',
			'rgb(1, 2, 3)',
		])
		expect(over[0]).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)', ...(rest[0]?.slice(2) ?? [])])
		expect(over.slice(1)).toEqual(rest.slice(1))
	})

	it('clears the cell fill of an over host to its tint and writes the cell ink in the emphasis color, in one rule of the sheet', () => {
		const adopted = adoptSheet(styles)
		teardown.add(() => adopted.release())
		const rules = scanSheetRules(adopted.sheet).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule && rule.selectorText === '[data-vn-drag][data-vn-over]'
				? [rule.style]
				: [],
		)
		expect(
			rules.map((style) =>
				['--bs-table-bg', '--bs-table-color'].map((name) => style.getPropertyValue(name).trim()),
			),
		).toStrictEqual([['var(--vn-drag-tint, transparent)', 'var(--bs-emphasis-color)']])
	})

	it.each(CONTRAST_LOOKS)(
		'paints the cells of a table body, head, or foot under the pointer in the tint of a list host, with each drag class and with none, in forced colors too, at 4.5:1 and with the insertion line in its place, in $name',
		async (look) => {
			teardown.add(() => releaseMedia())
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const keys = ['', ...Object.keys(CLASS_NAMES.veneer.modifiers.drag)]
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${keys
					.map((key) => {
						const names = key === '' ? '' : ` drag-${key}`
						const parts = ['thead', 'tbody', 'tfoot']
							.map(
								(tag) =>
									`<${tag} class="${names}" data-vn-drag><tr data-vn-insert="bottom"><td>Gdynia</td></tr><tr class="table-warning"><td>Held</td></tr></${tag}>`,
							)
							.join('')
						return `<div data-key="${key}"><ul class="list-group${names}" data-vn-drag aria-label="Lanes"><li class="list-group-item">Gdynia</li></ul><table class="table">${parts}</table><table class="table table-dark">${parts}</table></div>`
					})
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const groups = Array.from(fixture.querySelectorAll<HTMLElement>('[data-key]'), (group) => ({
				list: requireValue(group.querySelector('ul')),
				parts: [...group.querySelectorAll<HTMLElement>('thead, tbody, tfoot')].map((host) => ({
					host,
					cells: [...host.querySelectorAll('td')],
					row: requireValue(host.querySelector('tr')),
				})),
			}))
			expect(groups.map(({ parts }) => parts.length)).toStrictEqual(keys.map(() => 6))
			// The insertion line and a contextual cell read the same at rest and under the pointer.
			const [rest, over] = [false, true].map((entered) => {
				for (const host of fixture.querySelectorAll('[data-vn-drag]'))
					host.toggleAttribute('data-vn-over', entered)
				return groups.flatMap(({ parts }) =>
					parts.map(({ row, cells }) => [
						readStyle(requireValue(cells[1]), 'background-color'),
						...['top', 'bottom', 'left', 'right', 'width', 'border-bottom-width'].map((name) =>
							readStyle(row, name, '::after'),
						),
					]),
				)
			})
			expect(over).toStrictEqual(rest)
			for (const { parts } of groups)
				for (const { cells } of parts)
					expect(
						readColorContrast(requireValue(cells[0]), readStyle(requireValue(cells[0]), 'color')),
					).toBeGreaterThanOrEqual(4.5)
			expect(
				new Set(groups.map(({ list }) => readStyle(list, 'background-color'))).size,
			).toBeGreaterThan(5)
			for (const forced of [false, true]) {
				await stageMedia({ forced })
				for (const { list, parts } of groups)
					// The first fill that holds a color, from the cell out, is the one a person sees.
					expect(
						parts.map(({ host, cells, row }) =>
							[requireValue(cells[0]), row, host]
								.map((element) => readStyle(element, 'background-color'))
								.find((color) => !/^rgba\(.*, 0\)$/u.test(color)),
						),
					).toStrictEqual(parts.map(() => readStyle(list, 'background-color')))
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'shows an empty host its authored hint at 4.5:1 inside a dashed outline at 3:1, on the page and in a card, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const host = `<ul class="list-group" data-vn-drag="parcels" ${HINT}="Drop parcels here" aria-label="Loading dock"></ul>`
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3"><div class="p-3" data-surface="page">${host}</div><div class="card"><div class="card-body" data-surface="card">${host}</div></div></div>`,
			)
			teardown.add(() => fixture.remove())
			for (const surface of fixture.querySelectorAll<HTMLElement>('[data-surface]')) {
				const empty = requireValue(surface.querySelector<HTMLElement>('[data-vn-drag]'))
				const place = String(surface.getAttribute('data-surface'))
				const ink = readColorContrast(surface, readStyle(empty, 'color', '::before'))
				const outline = readColorContrast(surface, readStyle(empty, 'outline-color'))
				console.info(
					`hint ${look.name} ${place}: ink ${ink.toFixed(2)}, outline ${outline.toFixed(2)}`,
				)
				expect(readStyle(empty, 'content', '::before'), `${look.name} ${place}`).not.toBe('none')
				expect(readStyle(empty, 'outline-style'), `${look.name} ${place}`).toBe('dashed')
				expect(ink, `${look.name} ${place} ink`).toBeGreaterThanOrEqual(4.5)
				expect(outline, `${look.name} ${place} outline`).toBeGreaterThanOrEqual(3)
			}
		},
	)

	it('keeps a long hint inside its empty host at 320, wrapping it within the host', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await page.viewport(320, 700)
		expect(innerWidth).toBe(320)
		const fixture = render(
			`<div class="p-3"><ul class="list-group" data-vn-drag="board" ${HINT}="Drop a shipment here to move it to the Complete stage" aria-label="Complete"></ul></div>`,
		)
		teardown.add(() => fixture.remove())
		const empty = requireValue(fixture.querySelector<HTMLElement>('[data-vn-drag]'))
		const line = Number.parseFloat(readStyle(empty, 'line-height', '::before'))
		expect({
			wide: empty.scrollWidth <= empty.clientWidth,
			tall: empty.scrollHeight <= empty.clientHeight,
			fits: Number.parseFloat(readStyle(empty, 'width', '::before')) <= empty.clientWidth,
			wraps: Number.parseFloat(readStyle(empty, 'height', '::before')) > line * 1.5,
			inside: empty.getBoundingClientRect().right <= innerWidth,
		}).toEqual({ wide: true, tall: true, fits: true, wraps: true, inside: true })
	})

	it('leaves the words of an empty host the padding of an item, draws the frame inside its box, and counts a host of hidden items as empty', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<ul class="list-group" data-vn-drag="orders" ${HINT}="Drop an order here"></ul><ul class="list-unstyled" data-vn-drag="cards" ${HINT}="Drop a card here"></ul><ul class="list-unstyled" data-vn-drag="cards" ${HINT}="Drop a card here"><li hidden>Navigation labels</li></ul><ul class="list-unstyled" data-vn-drag="cards" ${HINT}="Drop a card here"><li hidden>Navigation labels</li><li>Keyboard flow</li></ul>`,
		)
		teardown.add(() => fixture.remove())
		expect(
			Array.from(fixture.children, (host) => [
				readStyle(host, 'content', '::before'),
				readStyle(host, 'padding', '::before'),
				readStyle(host, 'outline-style'),
				readStyle(host, 'outline-offset'),
			]),
		).toEqual([
			['"Drop an order here"', '8px 16px', 'dashed', '-2px'],
			['"Drop a card here"', '16px', 'dashed', '-2px'],
			['"Drop a card here"', '16px', 'dashed', '-2px'],
			['none', '0px', 'none', '0px'],
		])
	})

	it('lets a Listbox frame beside a hinted Drag host construct and never toggles the host hidden', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = renderListboxFixture({ empty: true })
		teardown.add(() => fixture.root.remove())
		const drag = build('ul', {
			classes: 'list-group',
			attributes: {
				[ATTRIBUTE_NAMES.veneer.drag.host]: 'parcels',
				[HINT]: 'Drop parcels here',
				'aria-label': 'Loading dock',
			},
		})
		fixture.frame.append(drag)
		const toggles = createRecorder<readonly [MutationRecord]>()
		const observer = new MutationObserver((records) => {
			for (const record of records) toggles.handler(record)
		})
		observer.observe(drag, { attributes: true, attributeFilter: ['hidden'] })
		teardown.add(() => observer.disconnect())
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			select: () => undefined,
		})
		teardown.add(() => listbox.destroy())
		const empty = requireValue(fixture.empty)
		const rows = ['baltic', 'HAM', '  '].map((query) => {
			const count = listbox.filter(query)
			return [query, count > 0, empty.hidden, drag.hidden]
		})
		observer.takeRecords().forEach((record) => toggles.handler(record))
		expect(rows).toEqual([
			['baltic', false, false, false],
			['HAM', true, true, false],
			['  ', true, true, false],
		])
		expect(toggles.count).toBe(0)
	})

	it('paints an empty host without a hint as before, with no generated text and no outline, beside a hinted one', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<ul class="list-group" data-vn-drag="parcels" aria-label="Packing queue"></ul><ul class="list-group" data-vn-drag="parcels" ${HINT}="Drop parcels here" aria-label="Loading dock"></ul>`,
		)
		teardown.add(() => fixture.remove())
		const [plain, hinted] = Array.from(fixture.children)
		if (!plain || !hinted) throw new Error('Missing hosts')
		expect(
			[plain, hinted].map((host) => [
				readStyle(host, 'content', '::before'),
				readStyle(host, 'outline-style'),
			]),
		).toEqual([
			['none', 'none'],
			[expect.not.stringMatching(/^none$/u), 'dashed'],
		])
		expect(readStyle(plain, 'min-block-size')).toBe(readStyle(hinted, 'min-block-size'))
		expect(plain.getBoundingClientRect().height).toBe(
			Number.parseFloat(readStyle(plain, 'min-block-size')),
		)
	})

	it.each([
		{ named: 'an active', mark: 'class="active text-danger"' },
		{ named: 'a current', mark: 'class="text-danger" aria-current="true"' },
	])(
		'colors the insertion line on $named pill item from nav-pills active ink and falls back to currentcolor outside list groups and pills',
		({ mark }) => {
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div class="nav nav-pills flex-column" data-vn-drag aria-label="Pills"><div ${mark} data-vn-insert="top">One</div></div><ul class="list-unstyled" data-vn-drag aria-label="Plain"><li ${mark} data-vn-insert="top">One</li></ul>`,
			)
			teardown.add(() => fixture.remove())
			const [pill, plain] = Array.from(fixture.querySelectorAll('[data-vn-insert]'))
			expect(
				matchesColor(
					readStyle(requireValue(pill), 'border-top-color', '::after'),
					readToken(requireValue(pill), '--bs-nav-pills-link-active-color'),
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(requireValue(plain), 'border-top-color', '::after'),
					readStyle(requireValue(plain), 'color'),
				),
			).toBe(true)
		},
	)

	it('shows the drop hint and over outline while every child is hidden, and hides them when a child shows', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<ul class="list-group" data-vn-drag="parcels" ${HINT}="Drop parcels here" aria-label="Filtered"><li class="list-group-item" hidden>Crate A</li><li class="list-group-item" hidden>Crate B</li></ul>`,
		)
		teardown.add(() => fixture.remove())
		const list = requireValue(fixture.firstElementChild)
		expect(readStyle(list, 'outline-style')).toBe('dashed')
		expect(readStyle(list, 'content', '::before')).toBe('"Drop parcels here"')
		const restOutline = readStyle(list, 'outline-color')
		list.setAttribute('data-vn-over', '')
		expect(readStyle(list, 'outline-style')).toBe('dashed')
		expect(readStyle(list, 'outline-color')).not.toBe(restOutline)
		await stageMedia({ forced: true })
		expect(
			matchesColor(
				requireValue(parseColor(readStyle(list, 'outline-color'))),
				requireValue(parseCSSColor('Highlight')),
			),
		).toBe(true)
		await stageMedia({ forced: false })
		list.removeAttribute('data-vn-over')
		requireValue(list.firstElementChild).removeAttribute('hidden')
		expect(readStyle(list, 'outline-style')).toBe('none')
		expect(readStyle(list, 'content', '::before')).toBe('none')
	})
})
