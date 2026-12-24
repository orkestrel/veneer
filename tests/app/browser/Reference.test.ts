import derived from '../../fixtures/styles/one-half.json'
import styles from '../../../dist/src/styles/index.css?raw'
import * as browser from '@src/browser'
import {
	VENEER_COPIER_EVENTS,
	createVeneerAutocompletePlugin,
	createVeneerComboboxPlugin,
	createVeneerCopierPlugin,
	createVeneerFollowPlugin,
	createVeneerFullscreenPlugin,
	createVeneerTime,
	createVeneer,
	createVeneerWake,
	createVeneerWakePlugin,
	createVeneerFullscreen,
	createVeneerFormPlugin,
	createVeneerIntake,
	VENEER_LISTBOX_SETTLE,
	VENEER_SPLITTER_EVENTS,
	Veneer,
	VeneerRegistry,
} from '@src/browser'
import { ATTRIBUTE_NAMES, HIGHLIGHT_NAMES, TOKEN_NAMES } from '@src/core'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	MEDIA_STAGE,
	adoptSheet,
	clickAccessible,
	clickAccessibleWithin,
	collectScrollRegions,
	describeFocus,
	describeTree,
	fillAccessible,
	matchesColor,
	mount,
	pressKeys,
	parseColor,
	parseCSSColor,
	readColorContrast,
	readContrast,
	readName,
	readPerception,
	readRootToken,
	readStyle,
	readToken,
	releaseMedia,
	render,
	resolveRendered,
	stageMedia,
	traverseAccessibleWithin,
	typeAccessible,
	waitForFrame,
} from '@orkestrel/test/browser'
import { isObject, isString } from '@orkestrel/contract'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	BREAKPOINTS,
	EVENT_ROWS,
	FRAGMENTS,
	GROUPS,
	PACK_STORAGE,
	SECTIONS,
} from '../../../app/browser/constants.js'
import { createShell } from '../../../app/browser/factories.js'
import { collectNames, describeColor } from '../../../app/browser/helpers.js'
import { Reference } from '../../../app/browser/Reference.js'
import {
	BODY_BACKGROUNDS,
	COMPONENT_WAIT,
	PACK_BACKGROUNDS,
	applyPack,
	applyTheme,
	buildShowcase,
	clickContents,
	collectBareNavigationIndexes,
	collectControlsById,
	collectExposedIcons,
	collectMarkedInvalid,
	collectOffSurface,
	collectStatusLines,
	collectTablistLines,
	destroyShowcase,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	dropTreeGrip,
	enterShowcaseRegion,
	hasBoxes,
	readActiveMarks,
	readCellWidths,
	readDisabledContrast,
	readDisabledStates,
	readDismissNames,
	readDismissStates,
	readFocusStops,
	readFrameMirror,
	readHighlightText,
	readInlineShortfall,
	readLabelledButton,
	readListboxOptions,
	readListTexts,
	readMarkContrast,
	readMoveEdges,
	readOpacityChain,
	readScrollspySelection,
	readSelectorText,
	readSeparatorRange,
	readTheme,
	readTokenRows,
	readTreeLines,
	releaseNativeDrag,
	resolveSpecimen,
	matchesRingShadow,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const FORM_ACTIONS: readonly string[] = Object.freeze([
	'Save dispatch preferences',
	'Reset dispatch preferences',
])

describe('reference design', () => {
	// The pack is remembered apart from the color mode, and the browser project shares one page across
	// cases, so a case that ends under One Half would open every later case under it.
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	// D10
	it.each(SECTIONS)(
		'keeps $title frames at content height and fills a final row',
		async (section) => {
			await page.viewport(1280, 800)
			await buildShowcase()
			await enterShowcaseRegion(section.title)
			const root = requireValue(document.getElementById(section.id))
			const gaps: string[] = []
			const singles: string[] = []
			const figures = [...root.querySelectorAll<HTMLElement>('figure.card')].filter(
				(figure) =>
					figure.closest('.card-body') === null &&
					figure.getClientRects().length > 0 &&
					figure.querySelector(':scope > .card-body') !== null &&
					figure.querySelector(':scope > figcaption') !== null,
			)
			for (const figure of figures) {
				const body = requireValue(figure.querySelector(':scope > .card-body'))
				const footer = requireValue(figure.querySelector(':scope > figcaption'))
				const ends = [...body.children]
					.filter(
						(child) =>
							child.getClientRects().length > 0 && getComputedStyle(child).position !== 'fixed',
					)
					.map((child) => child.getBoundingClientRect().bottom)
				const gapped =
					ends.length > 0 && footer.getBoundingClientRect().top - Math.max(...ends) > 48
				gaps.push(...(gapped ? [figure.id] : []))
				const column = figure.parentElement
				const row = column?.parentElement
				const last =
					column !== null &&
					row !== null &&
					row !== undefined &&
					row.classList.contains('row') &&
					column === row.lastElementChild
				for (const cell of last ? [column] : []) {
					const line = requireValue(cell.parentElement)
					const top = cell.getBoundingClientRect().top
					const partners = [...line.children].filter(
						(child) => Math.abs(child.getBoundingClientRect().top - top) < 1,
					)
					const isolated =
						partners.length === 1 &&
						cell.getBoundingClientRect().width < line.getBoundingClientRect().width - 1
					singles.push(...(isolated ? [figure.id] : []))
				}
			}
			expect(gaps).toEqual([])
			expect(singles).toEqual([])
		},
	)

	// D11
	it('composes native controls with adjacent readouts and document scrolling', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Clipboard copy')
		expect(document.querySelectorAll('#clipboard-copy [command="--copy"]')).toHaveLength(3)
		for (const button of document.querySelectorAll('#clipboard-copy [command="--copy"]')) {
			expect.soft(button.nextElementSibling?.tagName).toBe('OUTPUT')
			expect.soft(button.querySelector('.bi-clipboard')).not.toBeNull()
		}
		expect
			.soft(
				document
					.querySelector('#clipboard-copy-consignment')
					?.parentElement?.classList.contains('input-group'),
			)
			.toBe(true)
		expect
			.soft(
				document.querySelector(
					'#javascript .ratio, #javascript .overflow-y-auto, #javascript [data-bs-spy]',
				),
			)
			.toBeNull()
		expect.soft(document.querySelector('#example-navigation')).toBeNull()
		for (const button of document.querySelectorAll('#data-tables [data-table-sort]')) {
			expect
				.soft(
					button.classList.contains(
						button.getAttribute('data-table-sort') === 'parcels' ? 'text-end' : 'text-start',
					),
				)
				.toBe(true)
		}
		expect(document.querySelectorAll('#data-tables [data-table-sort]')).toHaveLength(4)
		expect(document.querySelectorAll('#range input')).toHaveLength(3)
		for (const input of document.querySelectorAll('#range input'))
			expect.soft(input.nextElementSibling?.tagName).toBe('OUTPUT')
	})

	// D1
	it('gives each live trigger row one primary action', async () => {
		await buildShowcase()
		for (const id of ['modal', 'offcanvas', 'popovers', 'tooltips']) {
			const row = requireValue(document.querySelector(`#${id} figure .card-body`))
			expect.soft(row.querySelectorAll(':scope > .btn-primary').length, id).toBe(1)
			expect.soft(row.querySelectorAll(':scope > .btn-secondary').length, id).toBe(0)
		}
	})

	// D10
	it('detects stretched cards and an isolated half-width final frame', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Modal')
		const figure = requireValue(document.getElementById('modal-fullscreen'))
		const cell = requireValue(figure.parentElement)
		const row = requireValue(cell.parentElement)
		expect(cell.getBoundingClientRect().width).toBeGreaterThanOrEqual(
			row.getBoundingClientRect().width - 1,
		)
		cell.classList.remove('col-xl-12')
		expect(cell.getBoundingClientRect().width).toBeLessThan(row.getBoundingClientRect().width - 1)
		cell.classList.add('col-xl-12')
		await enterShowcaseRegion('Range')
		const short = requireValue(document.querySelector('#range-default > .card-body'))
		const footer = requireValue(document.querySelector('#range-default > figcaption'))
		const pair = requireValue(short.closest('.row'))
		const specimen = requireValue(short.lastElementChild)
		expect(
			footer.getBoundingClientRect().top - specimen.getBoundingClientRect().bottom,
		).toBeLessThanOrEqual(48)
		pair.classList.remove('align-items-start')
		expect(
			footer.getBoundingClientRect().top - specimen.getBoundingClientRect().bottom,
		).toBeGreaterThan(48)
		pair.classList.add('align-items-start')
	})

	// D11
	it('updates range readouts through keyboard input', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Range')
		const input = requireValue(document.getElementById('range-pallets'))
		const output = requireValue(input.nextElementSibling)
		expect(output.textContent).toBe('18')
		await page.getByRole('slider', { name: 'Pallet count', exact: true }).click()
		await pressKeys('{Home}')
		expect(output.textContent).toBe('0')
		await pressKeys('{ArrowRight}')
		expect(output.textContent).toBe('1')
	})

	// D10
	it('shows every fullscreen breakpoint preview inside its frame', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Modal')
		const dialogs = [...document.querySelectorAll('#modal-fullscreen .modal-dialog')]
		expect(dialogs).toHaveLength(6)
		for (const dialog of dialogs) {
			const frame = requireValue(dialog.closest('.overflow-hidden'))
			expect
				.soft(dialog.getBoundingClientRect().bottom)
				.toBeLessThanOrEqual(frame.getBoundingClientRect().bottom + 1)
		}
	})

	it.each(['light', 'dark'] as const)(
		'keeps every Layout, Helpers, and Utilities section inside the page at 320 and 390 in %s mode, with each sideways region keyboard-scrollable and its row headers in view',
		async (mode) => {
			const sections = GROUPS.filter((group) =>
				['layout', 'helpers', 'utilities'].includes(group.id),
			).flatMap((group) => group.sections)
			const failures: string[] = []
			try {
				for (const width of [320, 390]) {
					await page.viewport(width, 844)
					destroyShowcase()
					await buildShowcase()
					await applyTheme(`${mode}-${width}`)
					for (const section of sections) {
						await enterShowcaseRegion(section.title)
						const root = requireValue(document.getElementById(section.id))
						const tabs = [...root.querySelectorAll<HTMLElement>('[role="tab"]')]
						for (const tab of tabs.length === 0 ? [undefined] : tabs) {
							for (const selected of tab === undefined ? [] : [tab]) await userEvent.click(selected)
							const where = `${mode}-${width} ${section.id} ${tab?.textContent ?? ''}`.trim()
							scrollTo(0, scrollY)
							const wide = document.documentElement.scrollWidth > innerWidth
							failures.push(...(wide ? [`${where}: the page scrolls sideways`] : []))
							for (const region of collectScrollRegions(root, 'inline')) {
								const name = `${where} ${region.getAttribute('aria-labelledby') ?? region.className}`
								region.scrollLeft = 0
								region.focus()
								const focused = document.activeElement === region
								failures.push(...(focused ? [] : [`${name}: the region takes no focus`]))
								for (const reached of focused ? [region] : []) {
									await pressKeys('{ArrowRight}')
									// A key scroll animates, so the offset is read once it moves or the wait lapses.
									await waitForCondition(
										`${name} scrolls under ArrowRight`,
										() => reached.scrollLeft > 0,
										{ budget: 1000 },
									).catch(() => undefined)
									const stuck = reached.scrollLeft <= 0
									failures.push(...(stuck ? [`${name}: ArrowRight scrolls nothing`] : []))
									const dragged = scrollX !== 0
									failures.push(...(dragged ? [`${name}: ArrowRight scrolls the page`] : []))
									reached.scrollTo({ left: reached.scrollWidth, behavior: 'instant' })
									const box = reached.getBoundingClientRect()
									const headers = [
										...reached.querySelectorAll<HTMLElement>('th[scope="row"]'),
									].filter((header) => header.getClientRects().length > 0)
									for (const header of headers) {
										// Only the page moves, so a header that scrolled out of its region stays out.
										const at = header.getBoundingClientRect()
										scrollTo({ top: scrollY + at.top - innerHeight / 2, behavior: 'instant' })
										const cell = header.getBoundingClientRect()
										const outside = cell.left < box.left - 0.5 || cell.right > box.right + 0.5
										failures.push(
											...(outside
												? [`${name}: "${header.textContent.trim()}" leaves the region`]
												: []),
										)
										const top = document.elementFromPoint(
											cell.left + cell.width / 2,
											cell.top + cell.height / 2,
										)
										const covered = top === null || !header.contains(top)
										failures.push(
											...(covered ? [`${name}: "${header.textContent.trim()}" is covered`] : []),
										)
									}
									const shifted = scrollX !== 0
									failures.push(
										...(shifted ? [`${name}: reading the headers scrolls the page`] : []),
									)
								}
							}
						}
					}
				}
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
			expect(failures).toStrictEqual([])
		},
		600_000,
	)

	it.each([390, 1280])(
		'keeps each Tree reference list at its card width in document flow with no nested scroller at %s',
		async (width) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				await enterShowcaseRegion('Tree')
				const lists = [
					...requireValue(document.getElementById('tree')).querySelectorAll<HTMLElement>(
						'.list-group[role="tree"]',
					),
				]
				const labels = lists.map((list) => list.getAttribute('aria-label'))
				expect(labels).toStrictEqual([
					'Project folders',
					'Archive folders',
					'Right-to-left folders',
					'Voyage plan',
				])
				const first = requireValue(lists[0])
				// The showcase writes no style attribute, so removing the planted one restores the list.
				expect(first.hasAttribute('style')).toBe(false)
				const readings: Array<{
					readonly plant: string
					readonly label: string | null
					readonly width: boolean
					readonly flow: boolean
					readonly overflow: string
					readonly scrollers: number
				}> = []
				// Each later pass plants one declaration on the first list that breaks one claim: a half
				// width, an absolute position out of flow, and a scroll region of its own.
				for (const plant of [
					'',
					'width: 50%',
					'position: absolute',
					'overflow-y: auto; max-height: 2rem',
				]) {
					for (const style of plant === '' ? [] : [plant]) first.setAttribute('style', style)
					try {
						readings.push(
							...lists.map((list) => {
								const body = requireValue(list.closest<HTMLElement>('.card-body'))
								const box = list.getBoundingClientRect()
								const frame = body.getBoundingClientRect()
								const left = Number.parseFloat(readStyle(body, 'padding-left'))
								const right = Number.parseFloat(readStyle(body, 'padding-right'))
								const bottom = Number.parseFloat(readStyle(body, 'padding-bottom'))
								return {
									plant,
									label: list.getAttribute('aria-label'),
									// The list fills the card body's content box across.
									width:
										Math.abs(box.left - (frame.left + left)) <= 0.5 &&
										Math.abs(box.right - (frame.right - right)) <= 0.5,
									// The list keeps its place in flow, so the card body grows to hold it.
									flow:
										readStyle(list, 'position') === 'static' &&
										readStyle(list, 'float') === 'none' &&
										box.bottom <= frame.bottom - bottom + 0.5,
									overflow: readStyle(list, 'overflow-y'),
									scrollers: collectScrollRegions(requireValue(list.closest('figure'))).length,
								}
							}),
						)
					} finally {
						first.removeAttribute('style')
					}
				}
				console.info('Tree list fit', JSON.stringify({ width, readings }))
				expect(readings.filter((reading) => reading.plant === '')).toStrictEqual(
					labels.map((label) => ({
						plant: '',
						label,
						width: true,
						flow: true,
						overflow: 'visible',
						scrollers: 0,
					})),
				)
				expect(
					readings
						.filter((reading) => reading.plant !== '' && reading.label === 'Project folders')
						.map(({ label, ...reading }) => reading),
				).toStrictEqual([
					{ plant: 'width: 50%', width: false, flow: true, overflow: 'visible', scrollers: 0 },
					{
						plant: 'position: absolute',
						width: false,
						flow: false,
						overflow: 'visible',
						scrollers: 0,
					},
					{
						plant: 'overflow-y: auto; max-height: 2rem',
						width: true,
						flow: true,
						overflow: 'auto',
						scrollers: 1,
					},
				])
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it.each([390, 1280])(
		'reorders the Tree voyage plan through trusted Alt keys and its four commands at %s',
		async (width) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				await enterShowcaseRegion('Tree')
				const outline = page.getByRole('tree', { name: 'Voyage plan', exact: true }).element()
				const figure = requireValue(outline.closest('figure'))
				// The tab stop's click toggles Departure, so Right opens it again before End reaches
				// Arrival; Tab returns from the toolbar to the outline and typeahead finds Watch rota.
				const steps: ReadonlyArray<readonly [string, string, boolean]> = [
					['treeitem', 'Departure', false],
					['keys', '{ArrowRight}{End}', false],
					['keys', '{Alt>}{ArrowRight}{/Alt}', true],
					['keys', '{Home}{Alt>}{ArrowDown}{/Alt}', true],
					['button', 'Move up', true],
					['keys', '{Tab}{Tab}{Tab}{Tab}w', false],
					['button', 'Outdent', true],
					['button', 'Indent', true],
					['button', 'Move up', true],
					['button', 'Move down', true],
				]
				const readings: string[] = []
				for (const [kind, value, moves] of steps) {
					const press =
						kind === 'keys' ? pressKeys(value) : clickAccessibleWithin('Tree', kind, value)
					await press
					readings.push(
						...(moves
							? [
									Array.from(
										outline.children,
										(row) => `${row.textContent.trim()}(${row.getAttribute('aria-level')})`,
									).join(', '),
								]
							: []),
					)
				}
				expect(readings).toStrictEqual([
					'Departure(1), Crew briefing(2), Cargo checks(2), At sea(1), Watch rota(2), Arrival(2)',
					'At sea(1), Watch rota(2), Arrival(2), Departure(1), Crew briefing(2), Cargo checks(2)',
					'Departure(1), Crew briefing(2), Cargo checks(2), At sea(1), Watch rota(2), Arrival(2)',
					'Departure(1), Crew briefing(2), Cargo checks(2), At sea(1), Arrival(2), Watch rota(1)',
					'Departure(1), Crew briefing(2), Cargo checks(2), At sea(1), Arrival(2), Watch rota(2)',
					'Departure(1), Crew briefing(2), Cargo checks(2), At sea(1), Watch rota(2), Arrival(2)',
					'Departure(1), Crew briefing(2), Cargo checks(2), At sea(1), Arrival(2), Watch rota(2)',
				])
				const output = requireValue(outline.nextElementSibling)
				await waitForCondition(
					'the voyage plan reports the last move',
					() => output.textContent === 'Moved Watch rota into At sea, position 2 of 2',
				)
				expect(document.activeElement?.textContent.trim()).toBe('Move down')
				expect(outline.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1)
				// The figure composes registry classes alone: no element in it carries a style attribute.
				expect([
					figure.hasAttribute('style'),
					figure.querySelectorAll('[style]').length,
				]).toStrictEqual([false, 0])
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it.each([390, 1280])(
		'moves a Tree voyage plan section by a real pointer drop on its grip at %s',
		async (width) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				await enterShowcaseRegion('Tree')
				const outline = page.getByRole('tree', { name: 'Voyage plan', exact: true }).element()
				const figure = requireValue(outline.closest('figure'))
				// The page scrolls smoothly, so an instant scroll puts the outline in view before the mouse
				// reads where its grip and target row sit.
				outline.scrollIntoView({ block: 'center', behavior: 'instant' })
				const rows = Array.from(outline.children)
				const arrival = requireValue(rows.find((row) => row.textContent.trim() === 'Arrival'))
				const sea = requireValue(rows.find((row) => row.textContent.trim() === 'At sea'))
				// The middle of the At sea branch row drops Arrival inside it as its last child.
				await dropTreeGrip(
					requireValue(arrival.querySelector('[draggable="true"]')),
					sea,
					sea.getBoundingClientRect().height / 2,
				)
				const output = requireValue(
					figure.querySelector<HTMLOutputElement>('output[aria-label="Move status"]'),
				)
				await waitForCondition(
					'the voyage plan reports the pointer move',
					() => output.textContent === 'Moved Arrival into At sea, position 2 of 2',
				)
				expect(
					Array.from(
						outline.children,
						(row) => `${row.textContent.trim()}(${row.getAttribute('aria-level')})`,
					).join(', '),
				).toBe(
					'Departure(1), Crew briefing(2), Cargo checks(2), At sea(1), Watch rota(2), Arrival(2)',
				)
				expect(outline.querySelector('[data-vn-dragging], [data-vn-insert]')).toBeNull()
				// The engines wrote no style attribute into the figure during the drag.
				expect(figure.querySelectorAll('[style]').length).toBe(0)
			} finally {
				await releaseNativeDrag()
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)
})

describe('Customize', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('catalogs every Veneer token with its rule, default, and resolved value, and follows the pack', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Tokens')
		const rows = readTokenRows()
		const registry = collectNames(TOKEN_NAMES.veneer)
		expect([...rows.keys()].sort()).toStrictEqual([...registry].sort())
		expect(rows.size).toBe(registry.length)
		// The built styles sheet is a second witness: every token it declares has a row.
		const declared = new Set(styles.match(/--vn-[a-z0-9-]+(?=\s*:)/gu) ?? [])
		expect(declared.size).toBeGreaterThan(0)
		expect([...declared].filter((name) => !rows.has(name))).toStrictEqual([])
		expect(rows.get('--vn-btn-primary-hover-bg')).toStrictEqual([
			':where(:root)',
			'#0b5ed7',
			'#0b5ed7',
		])
		expect(rows.get('--vn-tree-indent')).toStrictEqual(['[data-vn-tree]', '1.25rem', '1.25rem'])
		expect([...rows.values()].filter((cells) => cells.some((cell) => cell === ''))).toStrictEqual(
			[],
		)
		// The pack retunes the resolved value and leaves the styles sheet's default in place.
		await applyPack(true)
		const theme = readTheme()
		const packed = requireValue(readTokenRows().get('--vn-btn-primary-hover-bg'))
		expect(packed[1]).toBe('#0b5ed7')
		expect(packed[2]).toMatch(/^#[\da-f]{6}(?:[\da-f]{2})?$/u)
		expect(matchesColor(requireValue(packed[2]), derived[theme]['--vn-btn-primary-hover-bg'])).toBe(
			true,
		)
		// Control: a removed row is a reported absence.
		document.querySelector('#tokens-tree .card-body > table:last-child > tbody > tr')?.remove()
		expect(registry.filter((name) => !readTokenRows().has(name))).toStrictEqual([
			'--vn-tree-indent',
		])
	})

	it.each([false, true])(
		'frames each Themes specimen in both packs and both modes on a page with the pack %s',
		async (packed) => {
			await buildShowcase()
			await applyPack(packed)
			await enterShowcaseRegion('Themes')
			const figures = [...document.querySelectorAll('#themes figure')].filter(
				(figure) => figure.id !== 'themes-packs',
			)
			expect(figures.map((figure) => figure.id)).toStrictEqual([
				'themes-buttons',
				'themes-tables',
				'themes-checks',
				'themes-validation',
				'themes-navs',
				'themes-list-group',
				'themes-status',
			])
			for (const figure of figures) {
				const frames = [...figure.querySelectorAll<HTMLElement>('[data-vn-theme][data-bs-theme]')]
				expect(
					frames.map((frame) => `${frame.dataset.vnTheme ?? ''} ${frame.dataset.bsTheme ?? ''}`),
				).toStrictEqual(['default light', 'default dark', 'one-half light', 'one-half dark'])
				const backgrounds = [
					BODY_BACKGROUNDS.light,
					BODY_BACKGROUNDS.dark,
					PACK_BACKGROUNDS.light,
					PACK_BACKGROUNDS.dark,
				]
				expect(
					frames.map((frame, index) =>
						matchesColor(readStyle(frame, 'background-color'), requireValue(backgrounds[index])),
					),
				).toStrictEqual([true, true, true, true])
			}
			// The Default pack declares Bootstrap's paint tokens, so both Default frames read Bootstrap's
			// hover on either page, where the One Half dark frame reads One Half Dark's.
			const hovers = [
				'[data-vn-theme="default"][data-bs-theme="light"]',
				'[data-vn-theme="default"][data-bs-theme="dark"]',
				'[data-vn-theme="one-half"][data-bs-theme="dark"]',
			].map((selector) =>
				getComputedStyle(requireValue(document.querySelector(`#themes-buttons ${selector}`)))
					.getPropertyValue('--vn-btn-primary-hover-bg')
					.trim(),
			)
			expect(
				hovers.map((hover, index) =>
					matchesColor(hover, index === 2 ? derived.dark['--vn-btn-primary-hover-bg'] : '#0b5ed7'),
				),
			).toStrictEqual([true, true, true])
		},
	)

	it('reads the color mode of the page and of each frame, and rereads the page after a mode change', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Color modes')
		const theme = readTheme()
		const other = theme === 'light' ? 'dark' : 'light'
		const root = '#color-modes-page [data-workbench-read="--bs-body-bg"]'
		expect(matchesColor(readSelectorText(root), BODY_BACKGROUNDS[theme])).toBe(true)
		const cells = [
			...document.querySelectorAll(
				'#color-modes-packs tbody tr:first-child code[data-workbench-read]',
			),
		].map((cell) => cell.textContent)
		expect(cells.filter((cell) => !/^#[\da-f]{6}(?:[\da-f]{2})?$/u.test(cell ?? ''))).toStrictEqual(
			[],
		)
		expect(
			cells.map((cell, index) =>
				matchesColor(
					cell,
					requireValue(
						[
							BODY_BACKGROUNDS.light,
							BODY_BACKGROUNDS.dark,
							PACK_BACKGROUNDS.light,
							PACK_BACKGROUNDS.dark,
						][index],
					),
				),
			),
		).toStrictEqual([true, true, true, true])
		await applyTheme(other)
		expect(matchesColor(readSelectorText(root), BODY_BACKGROUNDS[other])).toBe(true)
		// A subtree keeps its own mode whatever the page's.
		expect(
			matchesColor(
				readSelectorText('#color-modes-subtree-dark [data-workbench-read]'),
				BODY_BACKGROUNDS.dark,
			),
		).toBe(true)
		expect(
			matchesColor(
				readSelectorText('#color-modes-subtree-light [data-workbench-read]'),
				BODY_BACKGROUNDS.light,
			),
		).toBe(true)
	})

	it('reads each contrast scope beside the Bootstrap value it replaces', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Contrast')
		const hold = requireValue(document.getElementById('contrast-boundary-hold'))
		// The Color modes section reads the same token for its own frames, so each reading names its section.
		const boundary = readSelectorText('#contrast [data-workbench-read="border-top-color"]')
		const bootstrapBoundary = readSelectorText(
			'#contrast [data-workbench-read="--bs-border-color"]',
		)
		// Each reading prints the computed color as lowercase hex, and the hex is the same color.
		const hex = /^#[\da-f]{6}(?:[\da-f]{2})?$/u
		expect(boundary).toMatch(hex)
		expect(bootstrapBoundary).toMatch(hex)
		expect(boundary).toBe(describeColor(readStyle(hold, 'border-top-color')))
		expect(matchesColor(boundary, readStyle(hold, 'border-top-color'))).toBe(true)
		expect(matchesColor(boundary, bootstrapBoundary)).toBe(false)
		expect(readMarkContrast(hold)).toBeGreaterThanOrEqual(3)
		const cancel = requireValue(document.getElementById('contrast-lift-secondary'))
		const ink = readSelectorText(
			'[data-workbench-probe="#contrast-lift-secondary"][data-workbench-read="color"]',
		)
		expect(ink).toMatch(hex)
		expect(ink).toBe(describeColor(readStyle(cancel, 'color')))
		expect(matchesColor(ink, readStyle(cancel, 'color'))).toBe(true)
		expect(
			matchesColor(
				ink,
				readSelectorText(
					'[data-workbench-probe="#contrast-lift-secondary"][data-workbench-read="--bs-btn-color"]',
				),
			),
		).toBe(false)
		// A `contrast-none` group in each specimen reads Bootstrap's own value, the token the scope replaces.
		const stockBoundary = readSelectorText(
			'[data-workbench-probe="#contrast-boundary-stock-hold"][data-workbench-read="border-top-color"]',
		)
		const stockHold = requireValue(document.getElementById('contrast-boundary-stock-hold'))
		expect(stockBoundary).toMatch(hex)
		expect(stockBoundary).toBe(describeColor(readStyle(stockHold, 'border-top-color')))
		expect(matchesColor(stockBoundary, readStyle(stockHold, 'border-top-color'))).toBe(true)
		expect(matchesColor(stockBoundary, bootstrapBoundary)).toBe(true)
		const stockInk = readSelectorText(
			'[data-workbench-probe="#contrast-lift-stock-secondary"][data-workbench-read="color"]',
		)
		const stockSecondary = requireValue(document.getElementById('contrast-lift-stock-secondary'))
		expect(stockInk).toMatch(hex)
		expect(stockInk).toBe(describeColor(readStyle(stockSecondary, 'color')))
		expect(matchesColor(stockInk, readStyle(stockSecondary, 'color'))).toBe(true)
		expect(
			matchesColor(
				stockInk,
				readSelectorText(
					'[data-workbench-probe="#contrast-lift-secondary"][data-workbench-read="--bs-btn-color"]',
				),
			),
		).toBe(true)
		// The field specimen reads its boundary in the secondary text color, and its stock twin reads
		// Bootstrap's border color, which is the token the scope replaces.
		const berth = requireValue(document.getElementById('contrast-field-berth'))
		const fieldBoundary = readSelectorText(
			'[data-workbench-probe="#contrast-field-berth"][data-workbench-read="border-top-color"]',
		)
		const stockField = readSelectorText(
			'[data-workbench-probe="#contrast-field-stock-berth"][data-workbench-read="border-top-color"]',
		)
		expect(fieldBoundary).toBe(describeColor(readStyle(berth, 'border-top-color')))
		expect(fieldBoundary).toMatch(hex)
		expect(stockField).toMatch(hex)
		expect(matchesColor(fieldBoundary, stockField)).toBe(false)
		expect(
			matchesColor(
				stockField,
				readSelectorText(
					'[data-workbench-probe="#contrast-field-berth"][data-workbench-read="--bs-border-color"]',
				),
			),
		).toBe(true)
		expect(readMarkContrast(berth)).toBeGreaterThanOrEqual(3)
		// The disabled specimen reads the secondary pair, and its stock twin reads Bootstrap's own fill.
		const save = requireValue(document.getElementById('contrast-disabled-save'))
		const disabledInk = readSelectorText(
			'[data-workbench-probe="#contrast-disabled-save"][data-workbench-read="color"]',
		)
		const stockDisabledInk = readSelectorText(
			'[data-workbench-probe="#contrast-disabled-stock-save"][data-workbench-read="color"]',
		)
		expect(disabledInk).toMatch(hex)
		expect(disabledInk).toBe(describeColor(readStyle(save, 'color')))
		expect(matchesColor(disabledInk, stockDisabledInk)).toBe(false)
		expect(
			matchesColor(
				readSelectorText(
					'[data-workbench-probe="#contrast-disabled-save"][data-workbench-read="background-color"]',
				),
				readStyle(save, 'background-color'),
			),
		).toBe(true)
		expect(readOpacityChain(save)).toBe(1)
		expect(readContrast(save)).toBeGreaterThanOrEqual(4.5)
		expect(
			readOpacityChain(requireValue(document.getElementById('contrast-disabled-stock-save'))),
		).toBeLessThan(1)
		// Every specimen sits inside the shell's contrast scopes.
		for (const id of [
			'contrast-boundary-specimen',
			'contrast-lift-specimen',
			'contrast-field-specimen',
			'contrast-disabled-specimen',
		]) {
			const shell = document.getElementById(id)?.parentElement?.closest('.contrast-check')
			expect(
				['contrast-outline', 'contrast-field', 'contrast-disabled'].map((name) =>
					shell?.classList.contains(name),
				),
				`${id}`,
			).toEqual([true, true, true])
		}
	})
})

describe('Reference', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('owns one root scope and releases acquired wake and fullscreen on destroy', async () => {
		const root = mount(createShell(document, 'light'))
		const reference = new Reference(root)
		const scope = createVeneer(root)
		try {
			for (const id of ['wake-lock', 'fullscreen']) {
				const section = requireValue(root.querySelector<HTMLElement>(`#${id}`))
				requireValue(section.closest<HTMLElement>('[data-workbench-screen]')).hidden = false
			}
			expect(createVeneer(root)).toBe(scope)
			expect(() => new Veneer(root)).toThrow('The root has a live scope')
			const wake = createVeneerWake(
				requireValue(root.querySelector<HTMLElement>('#dispatch-checklist')),
			)
			const host = requireValue(root.querySelector<HTMLElement>('#fullscreen-preview'))
			const fullscreen = createVeneerFullscreen(host)
			// Control: the unacquired engines hold no platform resource.
			expect(wake.pressed).toBe(false)
			expect(fullscreen.active).toBe(false)
			await wake.acquire()
			expect(wake.pressed).toBe(true)
			await page
				.getByRole('region', { name: 'Dispatch preview', exact: true })
				.getByRole('button', { name: 'Fullscreen', exact: true })
				.click()
			await waitForCondition(
				'the reference preview enters native fullscreen',
				() => document.fullscreenElement === host,
				COMPONENT_WAIT,
			)
			expect(fullscreen.active).toBe(true)
			reference.destroy()
			await waitForCondition(
				'destroy releases fullscreen',
				() => document.fullscreenElement === null,
				COMPONENT_WAIT,
			)
			expect(wake.pressed).toBe(false)
			expect(wake.active).toBe(false)
			expect(scope.destroyed).toBe(true)
			expect(fullscreen.destroyed).toBe(true)
			reference.destroy()
		} finally {
			reference.destroy()
			const exit = document.fullscreenElement === null ? undefined : document.exitFullscreen()
			await exit
			root.remove()
		}
	})

	it('uses the same reference lifetime for a test mount and production departure', async () => {
		await buildShowcase()
		const time = createVeneerTime(
			requireValue(document.querySelector<HTMLElement>('#relative-time time')),
		)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
		expect(time.destroyed).toBe(false)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
		expect(time.destroyed).toBe(true)
		expect(document.querySelector('main')).toBeNull()
	})

	it('opens the Dropdowns context menu from the manifest card by a secondary click, Shift+F10, and the Menu key, and returns keyboard focus to the card', async () => {
		await buildShowcase()
		await clickContents('Dropdowns')
		const card = resolveRendered('group', 'manifest.pdf')
		const toggle = resolveRendered('button', 'Actions for manifest.pdf')
		const readings: Array<readonly [string, string | null, string]> = []
		await userEvent.click(card, { button: 'right' })
		readings.push([
			'secondary click',
			toggle.getAttribute('aria-expanded'),
			document.activeElement?.textContent?.trim() ?? '',
		])
		await pressKeys('{Escape}')
		readings.push([
			'Escape after the secondary click',
			toggle.getAttribute('aria-expanded'),
			document.activeElement?.textContent?.trim() ?? '',
		])
		await userEvent.click(card)
		await pressKeys('{Shift>}{F10}{/Shift}')
		readings.push([
			'Shift+F10',
			toggle.getAttribute('aria-expanded'),
			document.activeElement?.textContent?.trim() ?? '',
		])
		await pressKeys('{Escape}')
		readings.push([
			'Escape',
			toggle.getAttribute('aria-expanded'),
			document.activeElement?.textContent?.trim() ?? '',
		])
		await pressKeys('{ContextMenu}')
		readings.push([
			'Menu key',
			toggle.getAttribute('aria-expanded'),
			document.activeElement?.textContent?.trim() ?? '',
		])
		await pressKeys('{ArrowDown}{Enter}')
		readings.push([
			'Rename manifest',
			toggle.getAttribute('aria-expanded'),
			document.activeElement?.textContent?.trim() ?? '',
		])
		expect(readings).toStrictEqual([
			['secondary click', 'true', 'Actions for manifest.pdf'],
			['Escape after the secondary click', 'false', 'manifest.pdf'],
			['Shift+F10', 'true', 'Open manifest'],
			['Escape', 'false', 'manifest.pdf'],
			['Menu key', 'true', 'Open manifest'],
			['Rename manifest', 'false', 'manifest.pdf'],
		])
	})

	it('shows an example in the empty Autocomplete and Combobox port fields and the Mail To field, and leaves each name to its label', async () => {
		await buildShowcase()
		const autocomplete = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
		await clickContents(autocomplete.title)
		const suggested = resolveRendered('combobox', 'Destination port')
		expect(suggested).toHaveProperty('value', '')
		expect(suggested.getAttribute('placeholder')).toBe('e.g. Gdańsk')
		expect(suggested.matches(':placeholder-shown')).toBe(true)
		const combobox = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(combobox.title)
		const searchable = resolveRendered('combobox', 'Destination port (required)')
		expect(searchable).toHaveProperty('value', '')
		expect(searchable.getAttribute('placeholder')).toBe('e.g. Gdańsk')
		expect(searchable.matches(':placeholder-shown')).toBe(true)
		const recipient = requireValue(document.getElementById('mail-compose-to'))
		expect(recipient.getAttribute('placeholder')).toBe('e.g. marta@balticbroker.test')
		// Control: the placeholder never joins a name, so a label-less field reads no name.
		const bare = document.createElement('input')
		bare.placeholder = 'e.g. Gdańsk'
		expect(readName(bare)).toBe('')
	})

	it('suggests ports for folded spellings, reports a pick, and keeps free text', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
		await clickContents(section.title)
		const host = requireValue(
			document.querySelector<HTMLElement>('#autocomplete [data-vn-autocomplete]'),
		)
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#autocomplete .card-body > output'),
		)
		expect(readListboxOptions(listbox)).toHaveLength(16)
		expect(output.value).toBe('')
		// The plain spelling reaches the accented port, and the painted range keeps its accent.
		await typeAccessible('Destination port', 'arh')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toStrictEqual(['Århus'])
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Årh'])
		await pressKeys('{ArrowDown}{Enter}')
		expect(input.value).toBe('Århus')
		expect(output.value).toBe('Picked: Århus')
		expect(frame.matches(':popover-open')).toBe(false)
		// A pointer pick writes the port's name, accent kept, and names the port.
		await typeAccessible('Destination port', 'gd')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk', 'Gdynia'])
		await page.getByRole('option', { name: 'Gdańsk', exact: true }).click()
		expect(input.value).toBe('Gdańsk')
		expect(output.value).toBe('Picked: Gdańsk')
		expect(document.activeElement).toBe(input)
		// Control: text that matches no port stays as typed, closes the list, and clears the pick.
		await typeAccessible('Destination port', 'Dover')
		await waitForCondition('the pick readout clears', () => output.value === '', COMPONENT_WAIT)
		expect(input.value).toBe('Dover')
		expect(frame.matches(':popover-open')).toBe(false)
		await pressKeys('{Enter}')
		expect(input.value).toBe('Dover')
		expect(output.value).toBe('')
	})

	it.each([
		[1280, 32],
		[390, 44],
	])(
		'opens the port suggestions under the field at its width at %s with options %s px tall',
		async (width, height) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				const section = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
				await clickContents(section.title)
				const host = requireValue(
					document.querySelector<HTMLElement>('#autocomplete [data-vn-autocomplete]'),
				)
				const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
				const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
				await typeAccessible('Destination port', 'g')
				await waitForCondition(
					'the suggestions open',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
				const first = requireValue(options[0]).getBoundingClientRect()
				console.info(
					'Autocomplete suggestions geometry',
					JSON.stringify({
						width,
						field: field.toJSON(),
						frame: box.toJSON(),
						count: options.length,
						first: first.toJSON(),
					}),
				)
				expect(box.width).toBe(field.width)
				expect(box.left).toBe(field.left)
				expect(box.top - field.bottom).toBeGreaterThan(0)
				expect(box.top - field.bottom).toBeLessThanOrEqual(4)
				expect(box.height).toBeLessThanOrEqual(256)
				expect(first.height).toBe(height)
				expect(document.activeElement).toBe(host.querySelector('input'))
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it('picks a port through the keyboard and Check reports it, where a bare Check reports the required message', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(section.title)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		// Control: a bare Check refuses the empty required select and reports no port.
		await clickAccessible('button', 'Check')
		expect(select.validity.valueMissing).toBe(true)
		expect(output.value).toBe(select.validationMessage)
		expect(output.value).not.toBe('')
		expect(output.value.startsWith('Port:')).toBe(false)
		await waitForCondition(
			'the refusal marks the field',
			() => input.classList.contains('is-invalid') && input.getAttribute('aria-invalid') === 'true',
			COMPONENT_WAIT,
		)
		// Typing replaces the refusal, so no readout or mark outlives the text it described.
		await typeAccessible('Destination port (required)', 'gdan')
		expect(output.value).toBe('')
		await waitForCondition(
			'the mark leaves the field',
			() => !input.classList.contains('is-invalid') && !input.hasAttribute('aria-invalid'),
			COMPONENT_WAIT,
		)
		expect(
			readListboxOptions(requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))),
		).toStrictEqual(['Gdańsk'])
		await pressKeys('{Enter}')
		expect([select.value, input.value]).toStrictEqual(['gdansk', 'Gdańsk'])
		expect(document.activeElement).toBe(input)
		expect(output.value).toBe('')
		await clickAccessible('button', 'Check')
		expect(output.value).toBe('Port: Gdańsk')
		expect(select.validity.valid).toBe(true)
		expect(select.classList.contains('is-invalid')).toBe(false)
		expect(input.classList.contains('is-invalid')).toBe(false)
	})

	it('keeps text that matches no port on Tab, marks the field invalid, and Check reports the message without a port', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(section.title)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		const check = resolveRendered('button', 'Check')
		// A port is chosen first, so the select holds a value that the refused text must not borrow.
		await typeAccessible('Destination port (required)', 'gdan')
		await pressKeys('{Enter}')
		expect(select.value).toBe('gdansk')
		await typeAccessible('Destination port (required)', 'Paris')
		await pressKeys('{Tab}')
		expect(document.activeElement).toBe(check)
		expect(input.value).toBe('Paris')
		expect(select.value).toBe('gdansk')
		for (const field of [input, select])
			expect([field.validity.customError, field.validationMessage]).toStrictEqual([
				true,
				'Choose an option from the list.',
			])
		expect(input.matches(':invalid')).toBe(true)
		// Check reports the message and no port, and the field wears the mark Bootstrap draws.
		await pressKeys('{Enter}')
		expect(output.value).toBe('Choose an option from the list.')
		expect(output.value.startsWith('Port:')).toBe(false)
		expect([input.value, select.value]).toStrictEqual(['Paris', 'gdansk'])
		await waitForCondition(
			'the refusal marks the field',
			() => input.classList.contains('is-invalid') && input.getAttribute('aria-invalid') === 'true',
			COMPONENT_WAIT,
		)
		// Control: a name from the list ends the refusal, and Check then reports the port.
		await typeAccessible('Destination port (required)', 'Gdynia')
		expect(output.value).toBe('')
		await pressKeys('{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.valid]).toStrictEqual([
			'gdynia',
			'Gdynia',
			true,
		])
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Gdynia')
		expect(input.classList.contains('is-invalid')).toBe(false)
	})

	it('commits a folded exact match on Tab and refuses a partial one that the list was not asked to complete', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(section.title)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		const check = resolveRendered('button', 'Check')
		// Control: a partial name with the list dismissed is no exact match, so it stays and is refused.
		await typeAccessible('Destination port (required)', 'arh')
		await pressKeys('{Escape}{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.customError]).toStrictEqual(['', 'arh', true])
		// The plain spelling of the accented port, with the list dismissed, commits on leaving.
		await typeAccessible('Destination port (required)', 'arhus')
		await pressKeys('{Escape}{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.valid]).toStrictEqual([
			'arhus',
			'Århus',
			true,
		])
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Århus')
		// With the list open the same spelling commits the active match on Tab.
		await typeAccessible('Destination port (required)', 'GOTEBORG')
		await pressKeys('{Tab}')
		expect([select.value, input.value]).toStrictEqual(['goteborg', 'Göteborg'])
		expect(document.activeElement).toBe(check)
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Göteborg')
	})

	it('opens the whole list on a press with the chosen port active, and narrows it for typed text', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(section.title)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		expect(readListboxOptions(listbox)).toHaveLength(17)
		await typeAccessible('Destination port (required)', 'kiel')
		await pressKeys('{Enter}')
		expect(input.value).toBe('Kiel')
		expect(frame.matches(':popover-open')).toBe(false)
		// A press lists every port, not the matches of the label, and marks the chosen one active.
		await clickAccessible('combobox', 'Destination port (required)')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toHaveLength(17)
		expect(listbox.querySelector('[data-vn-active]')?.textContent).toBe('Kiel')
		expect(listbox.querySelector('[data-vn-active]')?.getAttribute('aria-selected')).toBe('true')
		expect(input.value).toBe('Kiel')
		// A second press closes the list and keeps the choice.
		await clickAccessible('combobox', 'Destination port (required)')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(input.value).toBe('Kiel')
		// Control: typed text lists its matches only.
		await typeAccessible('Destination port (required)', 'gd')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk', 'Gdynia'])
		expect(listbox.querySelector('[data-vn-active]')?.textContent).toBe('Gdańsk')
	})

	it.each([
		[1280, 32],
		[390, 44],
	])(
		'opens the whole port list under the field at its width at %s with options %s px tall',
		async (width, height) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
				await clickContents(section.title)
				const host = requireValue(
					document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'),
				)
				const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
				const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
				expect(frame.matches(':popover-open')).toBe(false)
				await clickAccessible('combobox', 'Destination port (required)')
				await waitForCondition(
					'the list opens',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
				const first = requireValue(options[0]).getBoundingClientRect()
				console.info(
					'Combobox list geometry',
					JSON.stringify({
						width,
						field: field.toJSON(),
						frame: box.toJSON(),
						count: options.length,
						first: first.toJSON(),
						scroll: [frame.scrollHeight, frame.clientHeight],
					}),
				)
				expect(options).toHaveLength(17)
				expect(box.width).toBe(field.width)
				expect(box.left).toBe(field.left)
				expect(box.top - field.bottom).toBeGreaterThan(0)
				expect(box.top - field.bottom).toBeLessThanOrEqual(4)
				expect(box.height).toBeLessThanOrEqual(256)
				expect(box.bottom).toBeLessThanOrEqual(innerHeight)
				expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
				expect(first.height).toBe(height)
				expect(
					document.elementFromPoint(first.left + first.width / 2, first.top + first.height / 2),
				).toBe(options[0])
				expect(document.activeElement).toBe(host.querySelector('input'))
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)
})

describe('reference specimen names', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it.each([
		[
			'Navs and tabs',
			[
				'Tabs with panes',
				'Pills with panes',
				'Level panes',
				'Disabled tab selection',
				'Disabled pill selection',
			],
		],
		['List group', ['Warehouse', 'Disabled list selection']],
	])(
		'names every tablist in %s, after the title its figure shows where it has one, and in no engine vocabulary',
		async (title, names) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			expect(collectTablistLines(region)).toStrictEqual(names.map((name) => `tablist "${name}"`))
			expect(collectTablistLines(region).filter((line) => /refusal/iu.test(line))).toStrictEqual([])
			const labelled = [...region.querySelectorAll('[role="tablist"][aria-labelledby]')]
			expect(labelled.length).toBeGreaterThan(0)
			for (const tablist of labelled)
				expect(readName(tablist)).toBe(
					requireValue(
						document.getElementById(requireValue(tablist.getAttribute('aria-labelledby'))),
					).textContent.trim(),
				)
			// Control: a tablist without a name reads as a bare line, so a missing name shows.
			const planted = region.appendChild(document.createElement('div'))
			planted.setAttribute('role', 'tablist')
			try {
				expect(collectTablistLines(region)).toContain('tablist')
			} finally {
				planted.remove()
			}
		},
	)

	it.each([
		[
			'Popovers',
			[
				'Customs status',
				'Delivery status',
				'Billing status',
				'HTML content',
				'Sanitized HTML',
				'Container',
				'Hover trigger and delay',
				'Custom class',
				'Delegated first',
				'Delegated second',
			],
		],
		[
			'Tooltips',
			[
				'Hint above',
				'Hint to the right',
				'Hint below',
				'Hint to the left',
				'HTML content',
				'Sanitized HTML',
				'Container',
				'Delay',
				'Click trigger',
				'Custom class',
				'Delegated first',
				'Delegated second',
			],
		],
	])(
		'leaves the %s previews out of the tab order and the accessibility tree and keeps their live triggers',
		async (title, live) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			const triggers = live.map((name) => `button "${name}"`)
			// The five previews are aria-hidden; the delegated children of the Options figure are live
			// buttons that carry no toggle of their own. The Disabled trigger figure's button is neither:
			// its own case reads it disabled beside the wrapper that carries the toggle.
			const previews = [
				...region.querySelectorAll('figure button:not([data-bs-toggle], [data-tip], :disabled)'),
			]
			expect(previews).toHaveLength(5)
			expect(
				readTreeLines(region).filter(
					(line) => line.startsWith('button ') && !line.endsWith(' [disabled]'),
				),
			).toStrictEqual(triggers)
			expect(readFocusStops(region)).toStrictEqual(triggers)
			// The panels the previews draw stay in the tree.
			expect(readTreeLines(region).filter((line) => line === 'tooltip')).toHaveLength(5)
			// Control: a preview trigger left as a plain button joins both readings.
			const trigger = requireValue(previews[0])
			const kept = ['aria-hidden', 'tabindex'].map(
				(name) => [name, trigger.getAttribute(name)] as const,
			)
			for (const [name] of kept) trigger.removeAttribute(name)
			try {
				const plain = `button "${trigger.textContent.trim()}"`
				expect(readTreeLines(region)).toContain(plain)
				expect(readFocusStops(region)).toContain(plain)
			} finally {
				for (const [name, value] of kept.flatMap(([key, held]) =>
					held === null ? [] : [[key, held] as const],
				))
					trigger.setAttribute(name, value)
			}
		},
	)

	// AF
	it.each(['State classes', 'Alerts'])(
		'hides static controls in %s from the tree and tab order',
		async (title) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			const previews = [
				...region.querySelectorAll(
					title === 'State classes' ? 'button, a[href="#"]' : '#alerts-frozen .btn-close',
				),
			]
			expect(previews).toHaveLength(title === 'State classes' ? 7 : 1)
			for (const preview of previews) {
				expect(preview.getAttribute('tabindex')).toBe('-1')
				expect(preview.getAttribute('aria-hidden')).toBe('true')
			}
			const trigger = requireValue(previews[0])
			const containers = [
				...region.querySelectorAll(
					'ul[aria-label="Report period"], [role="group"][aria-label="Layout"], h4.accordion-header',
				),
			]
			expect(containers).toHaveLength(title === 'State classes' ? 4 : 0)
			for (const container of containers) {
				expect(describeTree(container)).toBe('')
				container.removeAttribute('aria-hidden')
				expect(describeTree(container)).not.toBe('')
				container.setAttribute('aria-hidden', 'true')
			}
			const hidden = describeTree(region)
			const stops = describeFocus(region)
			trigger
				.closest('ul[aria-hidden], [role="group"][aria-hidden]')
				?.removeAttribute('aria-hidden')
			trigger.removeAttribute('aria-hidden')
			trigger.removeAttribute('tabindex')
			expect(describeTree(region)).not.toBe(hidden)
			expect(describeFocus(region)).not.toBe(stops)
		},
	)

	// AF
	it('names the action field by its visible prompt and keeps the dialog named', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Command palette')
		await page.getByRole('button', { name: 'Actions', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Actions', exact: true })
		await expect.element(dialog).toBeVisible()
		const field = requireValue(dialog.element().querySelector('input'))
		expect(readName(field)).toBe('Find an action')
		expect(field.placeholder).toBe('Find an action')
	})

	it('names every Navbar landmark but the text example that Bootstrap writes without a name', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Navbar')
		const region = page.getByRole('region', { name: 'Navbar', exact: true }).element()
		expect(
			readTreeLines(region).filter((line) => line.startsWith('navigation "')).length,
		).toBeGreaterThan(5)
		expect(collectBareNavigationIndexes(region)).toHaveLength(1)
		expect(readTreeLines(region)[requireValue(collectBareNavigationIndexes(region)[0]) + 1]).toBe(
			'link "Ines Duarte"',
		)
		// Control: a landmark planted without a name joins the bare readings.
		const planted = region.appendChild(document.createElement('nav'))
		try {
			expect(collectBareNavigationIndexes(region)).toHaveLength(2)
		} finally {
			planted.remove()
		}
	})

	it('names the retained notification status of the Toasts section', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Toasts')
		const region = page.getByRole('region', { name: 'Toasts', exact: true }).element()
		expect(collectStatusLines(region)).toStrictEqual([
			'status "Retained notification" [live=polite]',
		])
		// Control: the same status without its label reads as a bare line.
		const toast = requireValue(document.getElementById('toasts-refusal-toast'))
		const label = toast.getAttribute('aria-labelledby')
		toast.removeAttribute('aria-labelledby')
		try {
			expect(collectStatusLines(region)).toStrictEqual(['status [live=polite]'])
		} finally {
			for (const id of label === null ? [] : [label]) toast.setAttribute('aria-labelledby', id)
		}
	})

	it.each([
		['Alerts', ['Close the unsaved changes alert', 'Close the notice']],
		[
			'Toasts',
			[
				'Close the build pipeline toast',
				'Close the invoice toast',
				'Close the Mira Patel toast',
				'Close the calendar toast',
				'Close the upload toast',
				'Close the retained notification toast',
			],
		],
	])(
		'names every dismiss control in %s for its action and never for its state',
		async (title, names) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			expect(readDismissNames(region)).toStrictEqual(names)
			expect(readDismissStates(region)).toStrictEqual([])
			// Control: a control named for its state is caught by the same reading.
			const planted = region.appendChild(document.createElement('button'))
			planted.className = 'btn-close'
			planted.setAttribute('aria-label', 'Disabled alert dismissal')
			try {
				expect(readDismissStates(region)).toStrictEqual(['Disabled alert dismissal'])
			} finally {
				planted.remove()
			}
		},
	)

	it('draws each alert status with an icon of its own and keeps every icon out of the accessibility tree', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Alerts')
		const region = page.getByRole('region', { name: 'Alerts', exact: true }).element()
		const figure = requireValue(
			region.querySelector('figure[aria-labelledby="alerts-icons-title"]'),
		)
		const icons = [...figure.querySelectorAll('.alert')].map((alert) => [
			[...alert.classList].find((token) =>
				/^alert-(?:primary|success|warning|danger)$/u.test(token),
			),
			[...requireValue(alert.querySelector('svg')).classList].find((token) =>
				token.startsWith('bi-'),
			),
		])
		expect(icons).toStrictEqual([
			['alert-primary', 'bi-info-circle-fill'],
			['alert-success', 'bi-check-circle-fill'],
			['alert-warning', 'bi-exclamation-triangle-fill'],
			['alert-danger', 'bi-exclamation-octagon-fill'],
		])
		expect(new Set(icons.map(([, icon]) => icon)).size).toBe(icons.length)
		expect(region.querySelectorAll('svg').length).toBeGreaterThanOrEqual(icons.length)
		expect(collectExposedIcons(region)).toStrictEqual([])
		// Control: an icon planted without aria-hidden is exposed to the same reading.
		const planted = region.appendChild(
			document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
		)
		try {
			expect(collectExposedIcons(region)).toStrictEqual([planted])
		} finally {
			planted.remove()
		}
	})

	it("keeps the six display headings of Bootstrap's own markup in their documented figure, beside the section title as the only other h1", async () => {
		await buildShowcase()
		await enterShowcaseRegion('Typography')
		const region = page.getByRole('region', { name: 'Typography', exact: true }).element()
		const documented = requireValue(
			region.querySelector('figure[aria-labelledby="typography-documented-display-title"]'),
		)
		const headings = [...region.querySelectorAll('h1')]
		expect(
			headings
				.filter((heading) => !documented.contains(heading))
				.map((heading) => heading.textContent),
		).toStrictEqual(['Typography'])
		expect(
			headings
				.filter((heading) => documented.contains(heading))
				.map((heading) => heading.textContent),
		).toStrictEqual(['Display 1', 'Display 2', 'Display 3', 'Display 4', 'Display 5', 'Display 6'])
	})
})

describe('getting started sections', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('lists the layer order every loaded sheet declares and lets a later layer win over a more specific earlier rule', async () => {
		await buildShowcase()
		await clickContents('Stylesheets')
		const section = requireValue(document.getElementById('stylesheets'))
		const listed = [...section.querySelectorAll('#stylesheets-layers ol > li > code')].map(
			(code) => code.textContent,
		)
		expect(listed).toStrictEqual([
			'reset',
			'bootstrap',
			'theme',
			'elements',
			'components',
			'surfaces',
			'composables',
			'modifiers',
			'utilities',
		])
		const statements = [...document.styleSheets]
			.filter(
				(sheet) =>
					sheet.ownerNode instanceof HTMLStyleElement &&
					['veneer-bootstrap', 'veneer-styles', 'veneer-themes'].includes(sheet.ownerNode.id),
			)
			.map((sheet) =>
				[...sheet.cssRules].flatMap((rule) =>
					rule instanceof CSSLayerStatementRule ? [[...rule.nameList]] : [],
				),
			)
		expect(statements).toStrictEqual([[listed], [listed], [listed]])
		const bare = requireValue(document.getElementById('stylesheets-bare'))
		expect(readStyle(bare, 'border-top-left-radius')).toBe('6px')
		// An id rule in the earlier bootstrap layer loses to the element default's selector of no
		// specificity, because the elements layer comes later.
		const layered = adoptSheet('@layer bootstrap { #stylesheets-bare { border-radius: 0 } }')
		try {
			expect(readStyle(bare, 'border-top-left-radius')).toBe('6px')
		} finally {
			layered.release()
		}
		// Control: the same rule outside every layer wins, so the reading tells the cascades apart.
		const unlayered = adoptSheet('#stylesheets-bare { border-radius: 0 }')
		try {
			expect(readStyle(bare, 'border-top-left-radius')).toBe('0px')
		} finally {
			unlayered.release()
		}
	})

	it('mirrors the Environments disclosure marker, closed chevron, and link order inside the right-to-left frame', async () => {
		await buildShowcase()
		await clickContents('Environments')
		const frame = requireValue(document.querySelector<HTMLElement>('#environments-rtl [dir="rtl"]'))
		const mirrored = readFrameMirror(frame)
		expect(mirrored[0]).not.toBe('none')
		expect(mirrored[2]).toBe(true)
		// Control: a copy of the frame read left to right turns both chevrons toward the other side and
		// reverses the order.
		const copy = frame.cloneNode(true)
		if (!(copy instanceof HTMLElement)) throw new TypeError('The frame copy is no element')
		requireValue(frame.parentElement).append(copy)
		try {
			copy.dir = 'ltr'
			const plain = readFrameMirror(copy)
			expect(plain[0]).not.toBe(mirrored[0])
			expect(plain[1]).not.toBe(mirrored[1])
			expect(plain[2]).toBe(false)
		} finally {
			copy.remove()
		}
	})

	it('closes each Options menu by the source that set its behavior last, the script over the markup it shares', async () => {
		await buildShowcase()
		await clickContents('Options')
		const heading = requireValue(document.getElementById('options-title'))
		const readings: Array<readonly [string, boolean, boolean]> = []
		for (const name of ['Defaults menu', 'Configuration menu', 'Attribute menu', 'Script menu']) {
			const toggle = resolveRendered('button', name)
			const menu = requireValue(toggle.nextElementSibling)
			await clickAccessible('button', name)
			await waitForCondition(`${name} opens`, () => menu.classList.contains('show'), COMPONENT_WAIT)
			await page.elementLocator(menu).getByRole('button', { name: 'Hold shipment' }).click()
			await waitForFrame()
			const item = !menu.classList.contains('show')
			for (const reopened of item ? [name] : []) await clickAccessible('button', reopened)
			await waitForCondition(
				`${name} is open`,
				() => menu.classList.contains('show'),
				COMPONENT_WAIT,
			)
			await page.elementLocator(heading).click()
			await waitForFrame()
			const outside = !menu.classList.contains('show')
			for (const lingering of outside ? [] : [name]) await clickAccessible('button', lingering)
			await waitForCondition(
				`${name} closes`,
				() => !menu.classList.contains('show'),
				COMPONENT_WAIT,
			)
			readings.push([name, item, outside])
		}
		// The Attribute and Script menus carry the same markup, so only the script source separates them.
		expect(readings).toStrictEqual([
			['Defaults menu', true, true],
			['Configuration menu', false, true],
			['Attribute menu', true, false],
			['Script menu', false, false],
		])
	})

	it('generates one Events row for every published wire event and cancels a show while the switch is on', async () => {
		await buildShowcase()
		await clickContents('Events')
		const table = requireValue(document.getElementById('events-table'))
		const rendered = [...table.querySelectorAll('tbody tr')].map(
			(row) => row.querySelector('td:nth-child(3)')?.textContent ?? '',
		)
		// The published maps are read from the entry, apart from the rows the table renders.
		const published = Object.entries(browser)
			.filter(([key]) => key.endsWith('_EVENTS'))
			.flatMap(([, map]) => (isObject(map) ? Object.values(map) : []))
			.flatMap((value) =>
				isString(value) ? [value] : isObject(value) ? Object.values(value).filter(isString) : [],
			)
		expect(published).toContain('hidePrevented.bs.modal')
		expect(published).toContain('inserted.bs.popover')
		expect([...rendered].sort()).toStrictEqual([...published].sort())
		for (const row of EVENT_ROWS) {
			expect(Object.keys(row.payload).sort()).toStrictEqual(Object.keys(row.events).sort())
			expect(row.cancelable.filter((hook) => !Object.hasOwn(row.events, hook))).toStrictEqual([])
		}
		const log = requireValue(document.getElementById('events-entries'))
		const dialog = requireValue(document.getElementById('events-modal'))
		await clickAccessible('switch', 'Cancel show events')
		await clickAccessible('button', 'Open dialog')
		await waitForCondition(
			'the canceled show is logged',
			() => log.textContent.includes('show.bs.modal canceled'),
			COMPONENT_WAIT,
		)
		expect(dialog.classList.contains('show')).toBe(false)
		expect([...log.children].map((entry) => entry.textContent)).toStrictEqual([
			'show.bs.modal canceled',
		])
		// Control: with the switch off, the same press opens the dialog and logs an uncanceled show.
		await clickAccessible('switch', 'Cancel show events')
		await clickAccessible('button', 'Open dialog')
		await waitForCondition(
			'the dialog opens',
			() => log.lastElementChild?.textContent === 'shown.bs.modal',
			COMPONENT_WAIT,
		)
		await clickAccessible('button', 'Done')
		await waitForCondition(
			'the dialog closes',
			() => log.lastElementChild?.textContent === 'hidden.bs.modal',
			COMPONENT_WAIT,
		)
		expect([...log.children].map((entry) => entry.textContent).slice(0, 2)).toStrictEqual([
			'show.bs.modal canceled',
			'show.bs.modal',
		])
		await clickAccessible('button', 'Clear log')
		expect(log.childElementCount).toBe(0)
		const region = page.getByRole('log', { name: 'Event log', exact: true }).element()
		expect(region instanceof HTMLElement ? region.innerText.trim() : '').toBe('No events yet.')
	})

	it('reports the refused close of the locked Events dialog through its prevent hook', async () => {
		await buildShowcase()
		await clickContents('Events')
		const locked = requireValue(document.getElementById('events-locked'))
		const status = requireValue(
			document.querySelector<HTMLOutputElement>('output[aria-label="Locked dialog status"]'),
		)
		await clickAccessible('button', 'Open locked dialog')
		await waitForCondition(
			'the locked dialog opens',
			() => locked.classList.contains('show') && locked.contains(document.activeElement),
			COMPONENT_WAIT,
		)
		expect(status.value).toBe('')
		await pressKeys('{Escape}')
		await waitForCondition(
			'the refusal bounces the dialog',
			() => locked.classList.contains('modal-static'),
			COMPONENT_WAIT,
		)
		expect(status.value).toBe('The dialog stayed open.')
		expect(locked.classList.contains('show')).toBe(true)
		await clickAccessible('button', 'Release')
		await waitForCondition(
			'the release closes the dialog',
			() => status.value === 'Released.',
			COMPONENT_WAIT,
		)
		expect(locked.classList.contains('show')).toBe(false)
		// The close returns focus to the opener, outside the dialog, where the status now reads.
		expect(readPerception('Locked dialog status')).toBe('Released.')
	})

	it('copies through a command with its target, runs nothing for a command whose target is missing, and lists every routed command', async () => {
		await buildShowcase()
		await clickContents('Commands')
		const section = requireValue(document.getElementById('commands'))
		const listed = [...section.querySelectorAll('#commands-table tbody th code')].map(
			(code) => code.textContent,
		)
		expect(listed).toStrictEqual([
			'--copy',
			'--fullscreen',
			'--wake',
			'--clear',
			'--follow',
			'--first',
			'--previous',
			'--next',
			'--last',
			'--backward',
			'--forward',
		])
		// Every command a plugin route names in its selector has a row.
		const routed = [
			createVeneerCopierPlugin(),
			createVeneerFullscreenPlugin(),
			createVeneerWakePlugin(),
			createVeneerAutocompletePlugin(),
			createVeneerComboboxPlugin(),
			createVeneerFollowPlugin(),
		].flatMap((plugin) =>
			plugin.routes.flatMap(
				(route) => /command="(--[a-z]+)"/u.exec(route.selector)?.slice(1) ?? [],
			),
		)
		expect(new Set(routed)).toStrictEqual(
			new Set(['--copy', '--fullscreen', '--wake', '--clear', '--follow']),
		)
		expect(routed.filter((command) => !listed.includes(command))).toStrictEqual([])
		const copies: string[] = []
		const recording = new AbortController()
		document.addEventListener(
			VENEER_COPIER_EVENTS.copy,
			(event) => {
				const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
				const text: unknown = isObject(detail) ? Reflect.get(detail, 'text') : undefined
				if (isString(text)) copies.push(text)
			},
			{ signal: recording.signal },
		)
		const [working, refused] = ['Reference copy status', 'Archived reference copy status'].map(
			(label) =>
				requireValue(section.querySelector<HTMLOutputElement>(`output[aria-label="${label}"]`)),
		)
		try {
			await clickAccessible('button', 'Copy archived reference')
			await waitForFrame()
			expect(copies).toStrictEqual([])
			expect(requireValue(refused).value).toBe('')
			// Control: the button whose target exists copies that target's text and writes a result.
			await clickAccessible('button', 'Copy reference')
			await waitForCondition(
				'the copy writes a result',
				() => requireValue(working).value !== '',
				COMPONENT_WAIT,
			)
			expect(copies).toStrictEqual(['NWF-55120-RT'])
			expect(requireValue(refused).value).toBe('')
		} finally {
			recording.abort()
		}
	})
})

describe('reference actions with nothing to do', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('streams a new dispatch entry and releases its timer on teardown', async () => {
		await buildShowcase()
		await clickContents('Log tail')
		const log = page.getByRole('log', { name: 'Dispatch activity', exact: true }).element()
		await clickAccessible('button', 'Stream dispatch update')
		await waitForCondition('streaming begins', () => log.getAttribute('aria-busy') === 'true')
		await waitForCondition(
			'streamed text arrives',
			() => log.querySelector('article:last-of-type')?.textContent.includes('The loading') === true,
		)
		const count = log.querySelectorAll('article').length
		expect(count).toBe(6)
		destroyShowcase()
		const text = log.textContent
		await waitForDelay(160)
		expect(log.textContent).toBe(text)
		expect(log.hasAttribute('aria-busy')).toBe(false)
	})

	it('pushes reference receipts into the bounded stack', async () => {
		await buildShowcase()
		await clickContents('Toast queue')
		const stack = page.getByRole('group', { name: 'Receipts', exact: true }).element()
		await clickAccessible('button', 'Push receipt')
		await waitForCondition(
			'the receipt queues',
			() => stack.getAttribute('data-vn-hidden-count') === '1',
		)
		expect(stack.textContent).toContain('1 more')
		await clickAccessible('button', 'Close silent receipt')
		await expect
			.element(page.getByRole('button', { name: 'Close receipt', exact: true }))
			.toBeVisible()
		expect(stack.textContent).toContain('Receipt saved.')
	})

	it('holds Save and Reset disabled while the Form changes specimen is clean, and returns focus to the edited field when a press ends the edit', async () => {
		await buildShowcase()
		await clickContents('Form state')
		const section = requireValue(document.getElementById('form-state'))
		expect(readDisabledStates(section, FORM_ACTIONS)).toStrictEqual([true, true])
		expect(readPerception('Save status')).toBe('All changes saved')
		const field = resolveRendered('textbox', 'Dispatch reference')
		await typeAccessible('Dispatch reference', 'Southbound parcels')
		expect(readPerception('Save status')).toBe('Unsaved changes')
		expect(readDisabledStates(section, FORM_ACTIONS)).toStrictEqual([false, false])
		await clickAccessible('button', 'Save dispatch preferences')
		await waitForCondition(
			'the save is acknowledged',
			() => readPerception('Save status') === 'All changes saved',
			COMPONENT_WAIT,
		)
		expect(readDisabledStates(section, FORM_ACTIONS)).toStrictEqual([true, true])
		expect(document.activeElement).toBe(field)
		// Reset after another edit returns the baseline and ends in the same place.
		await typeAccessible('Dispatch reference', 'Eastbound parcels')
		expect(readDisabledStates(section, FORM_ACTIONS)).toStrictEqual([false, false])
		// Reset drops the edit, so its first press arms it and the save status names the loss.
		await clickAccessible('button', 'Reset dispatch preferences')
		expect(field).toHaveProperty('value', 'Eastbound parcels')
		expect(readPerception('Save status')).toBe(
			'Reset returns the dispatch preferences to their last saved values. Choose Confirm to reset.',
		)
		await pressKeys('{Escape}')
		expect(readPerception('Save status')).toBe('Unsaved changes')
		await clickAccessible('button', 'Reset dispatch preferences')
		await clickAccessible('button', 'Confirm')
		expect(readDisabledStates(section, FORM_ACTIONS)).toStrictEqual([true, true])
		expect(field).toHaveProperty('value', 'Southbound parcels')
		expect(document.activeElement).toBe(field)
		// Control: the same markup with no controller keeps both actions live under a clean status.
		const bare = render(requireValue(FRAGMENTS['form-state']))
		try {
			expect([...bare.querySelectorAll('button')].map((button) => button.disabled)).toStrictEqual([
				false,
				false,
			])
		} finally {
			bare.remove()
		}
	})

	it('saves the Flush controls booking on each Enter, so the changed mark clears every time with no binding error', async () => {
		await buildShowcase()
		await clickContents('Flush controls')
		const host = requireValue(
			document.querySelector<HTMLFormElement>('#flush-controls form[data-vn-form]'),
		)
		// The registry hands back the specimen's live adapter by plugin name; the resolver never runs.
		const adapter = requireValue(
			new VeneerRegistry(document).component(
				createVeneerFormPlugin(() => {
					throw new Error('The specimen form is already bound')
				}),
				host,
			),
		)
		const errors = createRecorder<readonly [unknown]>()
		adapter.binding.emitter.on('error', errors.handler)
		const field = resolveRendered('textbox', 'Berth reference')
		const changed = ATTRIBUTE_NAMES.veneer.form.changed
		for (const berth of ['NP-16', 'NP-18']) {
			await typeAccessible('Berth reference', berth)
			expect(field.hasAttribute(changed), `${berth} marks the field`).toBe(true)
			await pressKeys('{Enter}')
			// The submission settles one way or the other: a save moves the baseline, and a refusal
			// leaves a receipt pending or reports an error.
			await waitForCondition(
				`Enter submits ${berth}`,
				() =>
					adapter.document.baseline.berth === berth ||
					adapter.document.pending !== undefined ||
					errors.count > 0,
				COMPONENT_WAIT,
			)
			await waitForDelay()
			expect.soft(adapter.document.baseline.berth, `${berth} is saved`).toBe(berth)
			expect.soft(field.hasAttribute(changed), `${berth} clears the mark`).toBe(false)
			expect.soft(errors.calls, `${berth} reports no error`).toStrictEqual([])
		}
	})

	it('arms Reset recipients while the recipients differ from the authored ones and restores them on the second press', async () => {
		await buildShowcase()
		await clickContents('Tags input')
		const reset = page.getByRole('button', { name: 'Reset recipients', exact: true }).element()
		// Unchanged recipients have nothing to lose, so the first press resets without arming.
		await clickAccessible('button', 'Reset recipients')
		expect(reset.hasAttribute('data-vn-armed')).toBe(false)
		await page
			.getByRole('combobox', { name: 'Recipients (required)', exact: true })
			.fill('crew@harborexpress.test')
		await pressKeys('{Enter}')
		await expect
			.element(page.getByRole('button', { name: 'Remove crew@harborexpress.test', exact: true }))
			.toBeVisible()
		await clickAccessible('button', 'Reset recipients')
		expect(reset.hasAttribute('data-vn-armed')).toBe(true)
		expect(document.activeElement).toBe(reset)
		expect(readPerception('Recipients status')).toBe(
			'Reset returns the recipients to Harbor desk. Choose Confirm to reset.',
		)
		expect(
			page.getByRole('button', { name: 'Remove crew@harborexpress.test', exact: true }).elements(),
		).toHaveLength(1)
		await clickAccessible('button', 'Confirm')
		await waitForCondition(
			'Reset removes the added recipient',
			() =>
				page.getByRole('button', { name: 'Remove crew@harborexpress.test', exact: true }).elements()
					.length === 0,
		)
		await expect
			.element(page.getByRole('button', { name: 'Remove Harbor desk', exact: true }))
			.toBeVisible()
		expect(reset.hasAttribute('data-vn-armed')).toBe(false)
	})

	it('disables each sortable move that has nowhere to go and hands focus to its grip, in the lists and across the parcel board', async () => {
		await buildShowcase()
		await clickContents('Sortable list')
		const section = requireValue(document.getElementById('sortable-list'))
		const priorities = [
			'Review orders',
			'Prepare labels',
			'Pack parcels',
			'Book collection',
			'Confirm dispatch',
		]
		expect(readMoveEdges(section, priorities)).toStrictEqual([
			[true, false],
			[false, false],
			[false, false],
			[false, false],
			[false, true],
		])
		await clickAccessible('button', 'Move Review orders down')
		expect(readMoveEdges(section, ['Prepare labels', 'Review orders'])).toStrictEqual([
			[true, false],
			[false, false],
		])
		// The press that returns the row to the top leaves its Up with nowhere to go, so focus moves to the grip.
		await clickAccessible('button', 'Move Review orders up')
		expect(readMoveEdges(section, ['Review orders'])).toStrictEqual([[true, false]])
		expect(document.activeElement).toBe(readLabelledButton(section, 'Move Review orders'))
		// The parcel board holds each list's outer edge: nothing moves before the first list or after the last.
		expect(
			['Desk lamp', 'Garden hose'].map((item) => [
				readLabelledButton(section, `Move ${item} to the previous list`).disabled,
				readLabelledButton(section, `Move ${item} to the next list`).disabled,
			]),
		).toStrictEqual([
			[true, false],
			[false, true],
		])
		await clickAccessible('button', 'Move Desk lamp to the next list')
		expect([
			readLabelledButton(section, 'Move Desk lamp to the previous list').disabled,
			readLabelledButton(section, 'Move Desk lamp to the next list').disabled,
		]).toStrictEqual([false, true])
		expect(document.activeElement).toBe(readLabelledButton(section, 'Move Desk lamp'))
		// Control: the same markup with no controller keeps every move live.
		const bare = render(requireValue(FRAGMENTS['sortable-list']))
		try {
			expect(
				[...bare.querySelectorAll<HTMLButtonElement>('button[command]')].filter(
					(button) => button.disabled,
				),
			).toStrictEqual([])
			expect(bare.querySelectorAll('button[command]').length).toBeGreaterThan(10)
		} finally {
			bare.remove()
		}
	})
})

describe('Sortable list tile grid', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it.each([
		[390, 2],
		[1280, 4],
	])(
		'keeps the Tile grid inside the page at %i with %i tiles to a row, and moves a tile into the row below and back with Alt and the arrow keys',
		async (width, columns) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				await clickContents('Sortable list')
				const grid = requireValue(
					document.querySelector<HTMLElement>('ul[aria-label="Shipping documents"]'),
				)
				const names = [
					'Invoice',
					'Manifest',
					'Packing slip',
					'Customs form',
					'Delivery note',
					'Label sheet',
					'Receipt',
				]
				expect(Array.from(grid.children, (tile) => tile.textContent.trim())).toEqual(names)
				// The seven tiles fill rows of the breakpoint's count and leave the last row uneven.
				const tops = Array.from(grid.children, (tile) =>
					Math.round(tile.getBoundingClientRect().top),
				)
				expect(new Set(tops).size).toBe(Math.ceil(names.length / columns))
				expect(tops.filter((top) => top === tops[0])).toHaveLength(columns)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
				const manifest = requireValue(grid.children[1])
				// The click scrolls the grip into view, so each reading is relative to the grid.
				await clickAccessible('button', 'Move Manifest')
				const origin = grid.getBoundingClientRect()
				const before = manifest.getBoundingClientRect()
				await pressKeys('{Alt>}{ArrowDown}{/Alt}')
				// The tile takes the place of the nearest center in the next row: the same column.
				const moved = grid.getBoundingClientRect()
				const after = manifest.getBoundingClientRect()
				expect(after.top - moved.top).toBeGreaterThan(before.bottom - origin.top)
				expect(Math.abs(after.left - moved.left - (before.left - origin.left))).toBeLessThan(1)
				const position = columns + 2
				expect(
					Array.from(grid.children, (tile) => tile.textContent.trim()).indexOf('Manifest'),
				).toBe(position - 1)
				await waitForCondition(
					'the grid announces the move',
					() => grid.nextElementSibling?.textContent === `Moved to position ${position} of 7`,
				)
				expect(document.activeElement?.getAttribute('aria-label')).toBe('Move Manifest')
				await pressKeys('{Alt>}{ArrowUp}{/Alt}')
				expect(Array.from(grid.children, (tile) => tile.textContent.trim())).toEqual(names)
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
		120_000,
	)
})

describe('Suggestion lists, Status dots, and Scrollspy', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('filters the tall port list by folded words, paints each match, writes the count sentence after the settle, and bounds the open list at its height token', async () => {
		await buildShowcase()
		await clickContents('Suggestion lists')
		const section = requireValue(document.getElementById('suggestion-lists'))
		const host = requireValue(
			section.querySelector<HTMLElement>('[data-vn-autocomplete]:not([data-vn-filter])'),
		)
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const status = requireValue(host.querySelector<HTMLOutputElement>(':scope > output'))
		expect(readListboxOptions(listbox)).toHaveLength(24)
		expect(readToken(host, '--vn-listbox-height')).toBe('16rem')
		await typeAccessible('Port of call', 'hav')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toStrictEqual(['Bremerhaven', 'Cuxhaven', 'Le Havre'])
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Hav', 'hav', 'hav'])
		// The sentence waits out the settle, so it is still empty right after the last keystroke.
		expect(status.textContent).toBe('')
		await waitForDelay(VENEER_LISTBOX_SETTLE)
		await waitForCondition(
			'the count sentence settles',
			() => status.textContent === '3 results',
			COMPONENT_WAIT,
		)
		// A plain spelling reaches the accented port, and the painted range keeps the accent.
		await typeAccessible('Port of call', 'riga')
		expect(readListboxOptions(listbox)).toStrictEqual(['Rīga'])
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Rīga'])
		await pressKeys('{Escape}')
		expect(frame.matches(':popover-open')).toBe(false)
		// ArrowDown on blank text opens every port, and the frame stops at the token and scrolls.
		await fillAccessible('Port of call', '')
		await pressKeys('{ArrowDown}')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toHaveLength(24)
		expect(frame.getBoundingClientRect().height).toBeLessThanOrEqual(256)
		expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
		await pressKeys('{Escape}')
	})

	it('keeps the source order under the none filter and completes the busy search when the source clears aria-busy', async () => {
		await buildShowcase()
		await clickContents('Suggestion lists')
		const section = requireValue(document.getElementById('suggestion-lists'))
		const host = requireValue(section.querySelector<HTMLElement>('[data-vn-filter="none"]'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const loading = requireValue(host.querySelector<HTMLElement>('[data-vn-loading]'))
		expect(readListboxOptions(listbox, '')).toStrictEqual([])
		await typeAccessible('Port directory', 'ro')
		expect(host.getAttribute('aria-busy')).toBe('true')
		await waitForCondition('the loading row shows', () => !loading.hidden, COMPONENT_WAIT)
		await waitForCondition(
			'the source completes the search',
			() => host.getAttribute('aria-busy') === 'false',
			COMPONENT_WAIT,
		)
		expect(loading.hidden).toBe(true)
		// The directory ranks Rotterdam first, so the list reads in the source's order; the
		// alphabetical reading is the control it departs from.
		const shown = readListboxOptions(listbox)
		expect(shown).toStrictEqual(['Rotterdam', 'Rostock', 'Rosyth'])
		expect([...shown].sort((left, right) => left.localeCompare(right))).not.toStrictEqual(shown)
		expect(readPerception('Port directory status')).toBe('3 ports found.')
		await pressKeys('{Escape}')
	})

	it('flips the open list above its field when only the room above holds it', async () => {
		await page.viewport(1280, 800)
		try {
			await buildShowcase()
			await clickContents('Suggestion lists')
			const field = resolveRendered('combobox', 'Vessel')
			const host = requireValue(field.closest<HTMLElement>('[data-vn-autocomplete]'))
			const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
			// The field lands at the foot of the viewport the way a Tab to it lands there.
			field.scrollIntoView({ block: 'end', behavior: 'instant' })
			await clickAccessible('combobox', 'Vessel')
			await pressKeys('{ArrowDown}')
			await waitForCondition('the list opens', () => frame.matches(':popover-open'), COMPONENT_WAIT)
			const box = frame.getBoundingClientRect()
			const anchor = field.getBoundingClientRect()
			expect(innerHeight - anchor.bottom).toBeLessThan(box.height)
			expect(box.bottom).toBeLessThanOrEqual(anchor.top)
			expect(box.width).toBe(anchor.width)
			// Control: with the field at the top, the same list opens under it.
			await pressKeys('{Escape}')
			field.scrollIntoView({ block: 'center', behavior: 'instant' })
			await pressKeys('{ArrowDown}')
			await waitForCondition(
				'the list reopens',
				() => frame.matches(':popover-open'),
				COMPONENT_WAIT,
			)
			expect(frame.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				field.getBoundingClientRect().bottom,
			)
			await pressKeys('{Escape}')
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it.each([[1280], [390]])(
		'bounds the open anchorage list at 24rem under listbox-lg, and at 16rem once the class is removed, at %s',
		async (width) => {
			await page.viewport(width, 1000)
			try {
				await buildShowcase()
				await clickContents('Suggestion lists')
				const field = resolveRendered('combobox', 'Anchorage')
				const host = requireValue(field.closest<HTMLElement>('[data-vn-autocomplete]'))
				const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
				const options = [...host.querySelectorAll<HTMLElement>('[role="option"]')]
				// The field lands mid-window, so the room under it holds the tallest list.
				field.scrollIntoView({ block: 'center', behavior: 'instant' })
				expect(host.classList.contains('listbox-lg')).toBe(true)
				expect(readToken(host, '--vn-listbox-height')).toBe('24rem')
				await clickAccessible('combobox', 'Anchorage')
				await pressKeys('{ArrowDown}')
				await waitForCondition(
					'the list opens',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				// The options pass 24rem, so the frame stops at the token and scrolls.
				expect(frame.scrollHeight).toBeGreaterThan(384)
				expect(frame.getBoundingClientRect().height).toBeCloseTo(384, 0)
				expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
				// The last row shown is cut by the frame's end, so the list reads as longer than it shows.
				const end = frame.getBoundingClientRect().bottom
				expect(
					options.filter((option) => {
						const box = option.getBoundingClientRect()
						return box.top < end && box.bottom > end
					}),
				).toHaveLength(1)
				expect(host.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
				await pressKeys('{Escape}')
				// Control: with the class removed, the same options stop at the 16rem default.
				host.classList.remove('listbox-lg')
				expect(readToken(host, '--vn-listbox-height')).toBe('16rem')
				await pressKeys('{ArrowDown}')
				await waitForCondition(
					'the list reopens',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				expect(frame.getBoundingClientRect().height).toBeCloseTo(256, 0)
				expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
				await pressKeys('{Escape}')
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it('draws each status key in a glyph of its own beside its word, names each mark that stands alone, and leaves Steps and timeline its steps and timeline', async () => {
		await buildShowcase()
		await clickContents('Status dots')
		const section = requireValue(document.getElementById('status-dots'))
		const keys = ['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'dark']
		const worded = [...section.querySelectorAll<HTMLElement>('.status-dot[aria-hidden="true"]')]
		expect(
			worded.map((mark) => [...mark.classList].find((name) => name.startsWith('status-dot-'))),
		).toStrictEqual(keys.map((key) => `status-dot-${key}`))
		expect(worded.map((mark) => mark.parentElement?.textContent.trim())).toStrictEqual([
			'Scheduled',
			'Queued',
			'Complete',
			'Update',
			'At risk',
			'Failed',
			'Draft',
			'Paused',
		])
		expect(new Set(worded.map((mark) => readStyle(mark, 'mask-image'))).size).toBe(keys.length)
		const named = [...section.querySelectorAll<HTMLElement>('.status-dot[role="img"]')]
		expect(named.map(readName)).toStrictEqual(['Delivered', 'Delayed', 'Held at customs'])
		// Control: Steps and timeline keeps its steps and timeline and no status mark.
		const sequences = render(requireValue(FRAGMENTS['steps-timeline']))
		try {
			expect(sequences.querySelectorAll('.status-dot')).toHaveLength(0)
			expect(sequences.querySelector('.steps')).not.toBeNull()
			expect(sequences.querySelector('.timeline')).not.toBeNull()
		} finally {
			sequences.remove()
		}
	})

	it.each([
		[1280, 'light'],
		[390, 'light'],
		[390, 'dark'],
	] as const)(
		'gives each Avatars row one round square per identity form, holds the size a font-size class sets on the avatar, and wraps every row inside its card with no sideways scroll at %s in %s',
		async (width, mode) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				await applyTheme(`${mode}-${width}`)
				await enterShowcaseRegion('Avatars')
				const section = requireValue(document.getElementById('avatars'))
				const groups = [...section.querySelectorAll<HTMLElement>('[role="group"]')]
				expect(groups.map(readName)).toStrictEqual([
					'35 px in small text',
					'40 px in body text',
					'50 px in fs-5 text',
					'60 px in fs-4 text from 1200 px wide',
					'35 px from small text alone',
					'50 px from fs-5 on each avatar in small text',
				])
				const sizes = groups.map((group) => {
					const row = requireValue(group.querySelector<HTMLElement>(':scope > div'))
					const avatars = [...row.querySelectorAll<HTMLElement>(':scope > .avatar')]
					const frame = row.getBoundingClientRect()
					const boxes = avatars.map((avatar) => avatar.getBoundingClientRect())
					expect(boxes.length, `${readName(group)}`).toBeGreaterThanOrEqual(3)
					// Every square sits inside its row, and no two squares overlap.
					for (const [index, box] of boxes.entries()) {
						expect(box.width, `${readName(group)}`).toBe(box.height)
						expect(box.width, `${readName(group)}`).toBe(requireValue(boxes[0]).width)
						expect(box.left).toBeGreaterThanOrEqual(frame.left - 0.5)
						expect(box.right).toBeLessThanOrEqual(frame.right + 0.5)
						for (const other of boxes.slice(index + 1))
							expect(
								box.right <= other.left + 0.5 ||
									other.right <= box.left + 0.5 ||
									box.bottom <= other.top + 0.5 ||
									other.bottom <= box.top + 0.5,
								`${readName(group)} squares overlap`,
							).toBe(true)
					}
					for (const avatar of avatars.filter((entry) => !(entry instanceof HTMLImageElement))) {
						expect(avatar.scrollWidth).toBeLessThanOrEqual(avatar.clientWidth)
						expect(avatar.scrollHeight).toBeLessThanOrEqual(avatar.clientHeight)
						expect(
							readColorContrast(avatar, readStyle(avatar, 'color')),
							`${mode} ${readName(avatar)} ink`,
						).toBeGreaterThanOrEqual(4.5)
					}
					return requireValue(boxes[0]).width
				})
				const [small, body, larger, largest, alone, sized] = sizes
				expect([small, body, larger, alone, sized]).toStrictEqual([35, 40, 50, 35, 50])
				// Bootstrap's responsive fs-4 reaches 1.5rem from 1200 px and stays above fs-5 below it.
				const [low, high] = width === 1280 ? [60, 60] : [50.5, 59.5]
				expect(largest).toBeGreaterThanOrEqual(low)
				expect(largest).toBeLessThanOrEqual(high)
				scrollTo(0, scrollY)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it.each([
		[1280, 'light'],
		[390, 'dark'],
	] as const)(
		'reads the chevrons of both Options carousels at 3:1 or more on their slides at %s in %s, where the same carousels on adaptive slides read under it',
		async (width, mode) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				await applyTheme(`${mode}-${width}`)
				await enterShowcaseRegion('Carousel')
				const figure = requireValue(document.getElementById('carousel-options'))
				const carousels = [...figure.querySelectorAll<HTMLElement>('.carousel')]
				expect(carousels.map((carousel) => carousel.id)).toStrictEqual([
					'carousel-options-ride',
					'carousel-options-inert',
				])
				// A chevron is the control's white mark, or its black mark where the mode's filter inverts it,
				// drawn at the control's own opacity over the slide it overlays.
				const readings: Array<readonly number[]> = []
				for (const adaptive of [false, true]) {
					// The planted control is the same figure with no color-mode scope on adaptive slides.
					for (const carousel of adaptive ? carousels : []) {
						carousel.removeAttribute('data-bs-theme')
						for (const slide of carousel.querySelectorAll('.text-bg-dark'))
							slide.classList.replace('text-bg-dark', 'bg-body-secondary')
					}
					readings.push(
						carousels.flatMap((carousel) =>
							['prev', 'next'].map((side) => {
								const control = requireValue(carousel.querySelector(`.carousel-control-${side}`))
								const slide = requireValue(
									carousel.querySelector('.carousel-item.active .ratio > div'),
								)
								// Bootstrap sets the mode's filter on the control, which inverts the white chevron.
								const ink =
									readStyle(control, 'filter') === 'none' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)'
								return readColorContrast(slide, ink, { opacity: readOpacityChain(control) })
							}),
						),
					)
				}
				const [scoped, planted] = readings
				expect(requireValue(scoped), `${mode} ${width}`).toHaveLength(4)
				for (const ratio of requireValue(scoped))
					expect(ratio, `${mode} ${width}`).toBeGreaterThanOrEqual(3)
				for (const ratio of requireValue(planted)) expect(ratio, `${mode} ${width}`).toBeLessThan(3)
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it('gives the Offcanvas Options buttons one class set, and a solid button planted among them reads differently', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Offcanvas')
		const figure = requireValue(document.getElementById('offcanvas-options'))
		const buttons = [...figure.querySelectorAll<HTMLElement>(':scope > .card-body > button')]
		expect(buttons.map(readName)).toStrictEqual([
			'Scrolling page',
			'No backdrop',
			'Static backdrop',
			'Escape ignored',
		])
		expect(buttons.map((button) => button.className)).toStrictEqual(
			buttons.map(() => 'btn btn-outline-secondary'),
		)
		const fills = buttons.map((button) => readStyle(button, 'background-color'))
		expect(new Set(fills).size).toBe(1)
		// Control: the solid class the figure's first button carried before reads another fill.
		const planted = requireValue(buttons[0]).cloneNode(true)
		if (!(planted instanceof HTMLElement)) throw new TypeError('The button is not an HTML element')
		planted.className = 'btn btn-secondary'
		requireValue(figure.querySelector(':scope > .card-body')).append(planted)
		try {
			expect(readStyle(planted, 'background-color')).not.toBe(requireValue(fills[0]))
		} finally {
			planted.remove()
		}
	})

	it('reads each Timeline and Grouped history timestamp at 4.5:1 or more against its row in every look, where a current row dimmed by a color class reads under it', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Steps and timeline')
		const stamps = ['Timeline', 'Grouped history'].flatMap((title) => [
			...resolveSpecimen(title).querySelectorAll<HTMLElement>('.timeline > .list-group-item > p'),
		])
		expect(stamps.map((stamp) => stamp.innerText)).toStrictEqual([
			'Oct 14, 2026, 09:00 UTC',
			'Oct 14, 2026, 10:00 UTC',
			'Oct 14, 2026, 11:00 UTC',
			'09:00 UTC',
			'10:00 UTC',
			'08:30 UTC',
			'14:00 UTC',
		])
		const current = stamps.filter(
			(stamp) => stamp.parentElement?.hasAttribute('aria-current') === true,
		)
		expect(current.map((stamp) => stamp.innerText)).toStrictEqual([
			'Oct 14, 2026, 11:00 UTC',
			'14:00 UTC',
		])
		for (const [pack, mode] of [
			[false, 'light'],
			[false, 'dark'],
			[true, 'light'],
			[true, 'dark'],
		] as const) {
			await applyPack(pack)
			await applyTheme(mode)
			const look = `${pack ? 'One Half ' : ''}${mode}`
			for (const stamp of stamps)
				expect(readContrast(stamp), `${look} ${stamp.innerText}`).toBeGreaterThanOrEqual(4.5)
			// Control: the current row's time dimmed through the secondary text class reads under the bar.
			for (const stamp of current) {
				stamp.classList.add('text-body-secondary')
				try {
					expect(readContrast(stamp), `${look} dimmed ${stamp.innerText}`).toBeLessThan(4.5)
				} finally {
					stamp.classList.remove('text-body-secondary')
				}
			}
		}
	})

	it.each([1280, 390])(
		'draws Grouped history as two timelines named by their day labels with times alone, its current row equal to an .active row, and no sideways scroll at %s',
		async (width) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				await enterShowcaseRegion('Steps and timeline')
				const figure = resolveSpecimen('Grouped history')
				const lists = [...figure.querySelectorAll<HTMLElement>('ol.timeline')]
				expect(lists.map(readName)).toStrictEqual(['Oct 14, 2026', 'Oct 15, 2026'])
				expect(
					lists.map((list) =>
						[...list.querySelectorAll<HTMLElement>('p')].map((stamp) => stamp.innerText),
					),
				).toStrictEqual([
					['09:00 UTC', '10:00 UTC'],
					['08:30 UTC', '14:00 UTC'],
				])
				// The one current row sits last, in the later day.
				const row = requireValue(requireValue(lists[1]).lastElementChild)
				expect([...figure.querySelectorAll('[aria-current]')]).toStrictEqual([row])
				const properties = [
					'color',
					'background-color',
					'border-top-color',
					'font-weight',
					'z-index',
				]
				const current = [
					...properties.map((property) => readStyle(row, property)),
					readStyle(row, 'background-color', '::before'),
				]
				row.removeAttribute('aria-current')
				row.classList.add('active')
				try {
					expect([
						...properties.map((property) => readStyle(row, property)),
						readStyle(row, 'background-color', '::before'),
					]).toStrictEqual(current)
				} finally {
					row.classList.remove('active')
					row.setAttribute('aria-current', 'step')
				}
				// Control: a rest row of the same list reads another paint.
				const rest = requireValue(requireValue(lists[1]).firstElementChild)
				expect(readStyle(rest, 'background-color')).not.toBe(requireValue(current[1]))
				for (const list of lists) expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth)
				expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
				scrollTo(0, scrollY)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it('marks the voyage stage in view, holds the last stage at the region end, follows a stage link, and reports each mark', async () => {
		await page.viewport(1280, 800)
		try {
			await buildShowcase()
			await clickContents('Scrollspy')
			const region = resolveRendered('region', 'Voyage log')
			const stages = { navigation: 'Voyage stages' }
			await waitForCondition(
				'the first stage is marked',
				() => readScrollspySelection(stages) === 'Booked',
				COMPONENT_WAIT,
			)
			expect(readPerception('Marked stage')).toBe('Booked')
			region.scrollTo({ top: region.scrollHeight, behavior: 'instant' })
			await waitForCondition(
				'the region end marks the last stage',
				() => readScrollspySelection(stages) === 'Berthed',
				COMPONENT_WAIT,
			)
			expect(readPerception('Marked stage')).toBe('Berthed')
			region.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition(
				'the region start marks the first stage',
				() => readScrollspySelection(stages) === 'Booked',
				COMPONENT_WAIT,
			)
			await clickAccessible('link', 'At sea')
			await waitForCondition(
				'the stage link scrolls its section into the band',
				() => readScrollspySelection(stages) === 'At sea' && region.scrollTop > 0,
				COMPONENT_WAIT,
			)
			expect(readPerception('Marked stage')).toBe('At sea')
			// The pills follow their own region from markup alone.
			await waitForCondition(
				'the pills mark their first hold',
				() => readScrollspySelection({ navigation: 'Cargo holds' }) === 'Forward hold',
				COMPONENT_WAIT,
			)
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('bounds both Scrollspy regions from lg and gives them their natural height below it, where the page scroll moves the voyage mark', async () => {
		try {
			for (const [width, height, bounded] of [
				[1280, 800, true],
				[390, 844, false],
			] as const) {
				await page.viewport(width, height)
				await buildShowcase()
				await clickContents('Scrollspy')
				for (const name of ['Voyage log', 'Cargo plan']) {
					const region = resolveRendered('region', name)
					expect(readStyle(region, 'overflow-y'), `${name} at ${width}`).toBe(
						bounded ? 'auto' : 'visible',
					)
					expect(region.scrollHeight > region.clientHeight, `${name} at ${width}`).toBe(bounded)
				}
				for (const stages of bounded ? [] : [{ navigation: 'Voyage stages' }]) {
					const berthed = requireValue(document.getElementById('scrollspy-berthed'))
					berthed.scrollIntoView({ block: 'center', behavior: 'instant' })
					await waitForCondition(
						'the page scroll marks the stage in view',
						() => readScrollspySelection(stages) === 'Berthed',
						COMPONENT_WAIT,
					)
				}
			}
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('widens and narrows the Data tables reference columns from a header separator by keyboard and restores the authored widths', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Data tables')
		const table = requireValue(
			document.querySelector<HTMLTableElement>('#data-tables table[data-vn-resizer]'),
		)
		const head = requireValue(table.tHead?.rows[0])
		const authored = readCellWidths(head)
		const names = page
			.getByRole('separator')
			.elements()
			.filter((element) => table.contains(element))
			.map((element) => readName(element))
		expect(names).toEqual([
			'Reference column width',
			'Service column width',
			'Parcels column width',
			'Updated column width',
		])
		const separator = page.getByRole('separator', { name: 'Reference column width', exact: true })
		// The separator is the Tab stop after the Reference sort button.
		page.getByRole('button', { name: 'Reference', exact: true }).element().focus()
		await userEvent.keyboard('{Tab}')
		expect(document.activeElement).toBe(separator.element())
		await userEvent.keyboard('{ArrowLeft}')
		const narrowed = readCellWidths(head)
		expect(requireValue(narrowed[0])).toBeLessThan(requireValue(authored[0]))
		// Reference gives Service exactly what it loses.
		expect(requireValue(narrowed[1]) - requireValue(authored[1])).toBeCloseTo(
			requireValue(authored[0]) - requireValue(narrowed[0]),
			0,
		)
		await userEvent.keyboard('{ArrowRight}{ArrowRight}')
		expect(requireValue(readCellWidths(head)[0])).toBeGreaterThan(requireValue(authored[0]))
		await userEvent.keyboard('{Enter}')
		expect(readCellWidths(head).map(Math.round)).toEqual(authored.map(Math.round))
		// Control: the selection table beside it carries no marker and no separator.
		const plain = requireValue(
			document.querySelector('#data-tables table[data-vn-table]:not([data-vn-resizer])'),
		)
		expect(plain.querySelector('[data-vn-separator]')).toBeNull()
	})

	it('shows the longest option whole in the Data tables select with min-w-max and cuts it in the select without', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Data tables')
		const [stock, floored] = Array.from(
			document.querySelectorAll<HTMLSelectElement>('#data-tables-select table select'),
		)
		expect(floored?.classList.contains('min-w-max')).toBe(true)
		expect(stock?.classList.contains('min-w-max')).toBe(false)
		try {
			for (const width of [1280, 390]) {
				await page.viewport(width, 800)
				expect(
					readInlineShortfall(requireValue(floored)),
					`with at ${width} px`,
				).toBeLessThanOrEqual(0.5)
				expect(readInlineShortfall(requireValue(stock)), `without at ${width} px`).toBeGreaterThan(
					0.5,
				)
			}
			// Control: with the class removed, the same select cuts its option.
			requireValue(floored).classList.remove('min-w-max')
			try {
				expect(readInlineShortfall(requireValue(floored))).toBeGreaterThan(0.5)
			} finally {
				requireValue(floored).classList.add('min-w-max')
			}
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('keeps the Level panes figure at its longest pane, where the same panes without level change the height', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Navs and tabs')
		const short = requireValue(document.getElementById('navs-tabs-level-parcels'))
		const long = requireValue(document.getElementById('navs-tabs-level-remarks'))
		const content = requireValue(short.parentElement)
		expect(content.classList.contains('level')).toBe(true)
		requireValue(document.getElementById('navs-tabs-level-remarks-tab')).scrollIntoView({
			block: 'center',
			behavior: 'instant',
		})
		const reach = content.getBoundingClientRect().height
		expect(reach).toBeGreaterThan(long.getBoundingClientRect().height)
		expect(readStyle(short, 'visibility')).toBe('visible')
		expect(readStyle(long, 'visibility')).toBe('hidden')
		await page.getByRole('tab', { name: 'Remarks', exact: true }).click()
		await waitForCondition(
			'the Remarks pane takes the content',
			() =>
				readStyle(long, 'visibility') === 'visible' && readStyle(short, 'visibility') === 'hidden',
			COMPONENT_WAIT,
		)
		expect(content.getBoundingClientRect().height).toBeCloseTo(reach, 0)
		// Control: without level, the short pane stacks above the hidden long one and the height follows the active pane.
		await page.getByRole('tab', { name: 'Parcels', exact: true }).click()
		await waitForCondition(
			'the Parcels pane takes the content',
			() => readStyle(short, 'visibility') === 'visible',
			COMPONENT_WAIT,
		)
		content.classList.remove('level')
		try {
			expect(content.getBoundingClientRect().height).toBeLessThan(reach)
		} finally {
			content.classList.add('level')
		}
	})

	it('shows the minimums as the Minimum size matrix and truncates the flex child only with min-w-0', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Sizing')
		const matrix = requireValue(document.getElementById('sizing-minimum-size'))
		expect([...matrix.querySelectorAll('code')].map((code) => code.textContent)).toEqual(
			expect.arrayContaining(['w-0', 'h-0', 'w-max']),
		)
		// Control: the zero minimums leave the Minimum viewport size matrix.
		const viewport = requireValue(document.getElementById('sizing-minimum-viewport-size'))
		expect([...viewport.querySelectorAll('code')].map((code) => code.textContent)).not.toContain(
			'w-0',
		)
		await enterShowcaseRegion('Text truncation')
		const [without, shrinking] = [
			...document.querySelectorAll<HTMLElement>('#text-truncation-shrink .overflow-hidden'),
		].map((frame) => requireValue(frame.querySelector<HTMLElement>('.text-truncate')))
		const frames = [without, shrinking].map(
			(child) => requireValue(child).scrollWidth > requireValue(child).clientWidth,
		)
		expect(frames).toEqual([false, true])
		expect(requireValue(shrinking).parentElement?.classList.contains('min-w-0')).toBe(true)
	})
})

describe('reference foundations', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	afterEach(async () => {
		if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
		await page.viewport(VIEWPORT.width, VIEWPORT.height)
	})

	it('names the active breakpoint from display classes alone at each minimum width and on the printed page', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await clickContents('Breakpoints')
		const strip = requireValue(document.getElementById('breakpoints-active'))
		for (const [width, mark] of [
			[390, 'Base, under 576 px'],
			[575, 'Base, under 576 px'],
			[576, 'sm, 576 px and up'],
			[767, 'sm, 576 px and up'],
			[768, 'md, 768 px and up'],
			[991, 'md, 768 px and up'],
			[992, 'lg, 992 px and up'],
			[1199, 'lg, 992 px and up'],
			[1200, 'xl, 1200 px and up'],
			[1399, 'xl, 1200 px and up'],
			[1400, 'xxl, 1400 px and up'],
		] as const) {
			await page.viewport(width, 844)
			expect(readActiveMarks(strip, hasBoxes), `at ${width} px`).toStrictEqual([mark])
		}
		await stageMedia({ print: true })
		expect(readActiveMarks(strip, hasBoxes)).toStrictEqual(['print, the printed page'])
		await releaseMedia()
		// Control: a mark that loses its upper bound shows beside the next one.
		const small = requireValue(strip.children[1])
		small.classList.remove('d-md-none')
		await page.viewport(768, 844)
		expect(readActiveMarks(strip, hasBoxes)).toStrictEqual([
			'sm, 576 px and up',
			'md, 768 px and up',
		])
	})

	it('lists each breakpoint at the minimum width and the container width the Bootstrap sheet resolves', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await clickContents('Breakpoints')
		const rows = [...document.querySelectorAll('#breakpoints-widths tbody tr')].map((row) =>
			[...row.children].map((cell) => cell.textContent.trim()),
		)
		expect(rows.map((row) => row[1])).toStrictEqual(['None', ...BREAKPOINTS])
		// The widths table sits in a keyboard-reachable region that fits a 390 px phone with no scroll.
		const region = requireValue(document.querySelector('#breakpoints-widths .table-responsive'))
		expect(region.getAttribute('role')).toBe('region')
		expect(region.getAttribute('tabindex')).toBe('0')
		expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
		const container = mount(document.createElement('div'))
		container.className = 'container'
		try {
			expect(readRootToken('--bs-breakpoint-xs')).toBe('0')
			expect(readStyle(container, 'max-width')).toBe('none')
			const sized = rows.filter((row) => row[1] !== 'None' && row[1] !== 'print')
			expect(sized.map((row) => row[1])).toStrictEqual(BREAKPOINTS.filter((key) => key !== 'print'))
			for (const [, infix, minimum, width] of sized) {
				expect(readRootToken(`--bs-breakpoint-${infix}`)).toBe(minimum?.replace(' px', 'px'))
				await page.viewport(Number.parseInt(minimum ?? '', 10), 844)
				expect(readStyle(container, 'max-width'), `${infix}`).toBe(width?.replace(' px', 'px'))
			}
			// Control: one pixel under the small minimum the container keeps the base width.
			await page.viewport(575, 844)
			expect(readStyle(container, 'max-width')).toBe('none')
		} finally {
			container.remove()
		}
	})

	it('resizes the side-by-side panes by keyboard, reports each change, and collapses and restores them on Enter', async () => {
		await buildShowcase()
		await clickContents('Splitter')
		const separator = resolveRendered('separator', 'Shipment list size')
		const host = requireValue(separator.parentElement)
		const primary = requireValue(document.getElementById('splitter-horizontal-primary'))
		const output = requireValue(host.parentElement?.querySelector(':scope > output'))
		expect(readSeparatorRange(separator)).toStrictEqual(['50', '0', '90', 'vertical'])
		expect(output.textContent).toBe('No event yet.')
		const recorder = createRecorder<readonly [string, boolean]>()
		for (const name of Object.values(VENEER_SPLITTER_EVENTS))
			host.addEventListener(name, (event) => recorder.handler(event.type, event.cancelable))
		await traverseAccessibleWithin('Splitter', 'separator', 'Shipment list size')
		await pressKeys('{ArrowRight}')
		expect(readSeparatorRange(separator)[0]).toBe('55')
		expect(readToken(host, '--vn-splitter-size')).toBe('55')
		// The State and tokens table states the handle thickness the sheet resolves on the host.
		const handle = [...document.querySelectorAll('#splitter-state tbody tr')].find(
			(row) => row.children[0]?.textContent.trim() === '--vn-splitter-handle',
		)
		expect(readToken(host, '--vn-splitter-handle')).toBe('1.5rem')
		expect(handle?.children[1]?.textContent).toContain(readToken(host, '--vn-splitter-handle'))
		expect(output.textContent).toBe('change.vn.splitter {"from":50,"to":55,"by":"keyboard"}')
		// The Events table states the cancelable flag each key event carries.
		const table = new Map(
			[...document.querySelectorAll('#splitter-events tbody tr')].map((row) => [
				row.children[0]?.textContent.trim(),
				row.children[2]?.textContent.trim() === 'Yes',
			]),
		)
		expect(recorder.calls).toStrictEqual([
			[VENEER_SPLITTER_EVENTS.resize, table.get(VENEER_SPLITTER_EVENTS.resize)],
			[VENEER_SPLITTER_EVENTS.change, table.get(VENEER_SPLITTER_EVENTS.change)],
		])
		expect(recorder.calls.map(([, cancelable]) => cancelable)).toStrictEqual([true, false])
		await pressKeys('{Home}')
		expect(readSeparatorRange(separator)[0]).toBe('10')
		await pressKeys('{End}')
		expect(readSeparatorRange(separator)[0]).toBe('90')
		await pressKeys('{Enter}')
		expect([
			readSeparatorRange(separator)[0],
			separator.getAttribute('aria-valuetext'),
		]).toStrictEqual(['0', 'Collapsed'])
		expect([primary.hidden, primary.inert]).toStrictEqual([true, true])
		expect(document.activeElement).toBe(separator)
		await pressKeys('{Enter}')
		expect(readSeparatorRange(separator)[0]).toBe('90')
		expect(primary.hidden).toBe(false)
		expect(output.textContent).toBe('change.vn.splitter {"from":0,"to":90,"by":"keyboard"}')
	})

	it('stacks the route panes within their own bounds and step, and refuses every key on the disabled separator', async () => {
		await buildShowcase()
		await clickContents('Splitter')
		const separator = resolveRendered('separator', 'Route map size')
		const host = requireValue(separator.parentElement)
		expect(readSeparatorRange(separator)).toStrictEqual(['40', '25', '75', 'horizontal'])
		expect(readStyle(host, 'flex-direction')).toBe('column')
		const primary = requireValue(document.getElementById('splitter-vertical-primary'))
		const secondary = requireValue(host.lastElementChild)
		expect(primary.getBoundingClientRect().height).toBeLessThan(
			secondary.getBoundingClientRect().height,
		)
		await traverseAccessibleWithin('Splitter', 'separator', 'Route map size')
		await pressKeys('{ArrowDown}')
		expect(readSeparatorRange(separator)[0]).toBe('50')
		await pressKeys('{Home}')
		expect(readSeparatorRange(separator)[0]).toBe('25')
		await pressKeys('{End}')
		expect(readSeparatorRange(separator)[0]).toBe('75')
		// The vertical pair does not collapse, so Enter leaves it where it stands.
		await pressKeys('{Enter}')
		expect(readSeparatorRange(separator)[0]).toBe('75')
		const disabled = requireValue(
			document.querySelector<HTMLElement>('#splitter [aria-label="Archive list size"]'),
		)
		expect([
			disabled.getAttribute('role'),
			disabled.getAttribute('aria-valuenow'),
			disabled.getAttribute('aria-valuemin'),
		]).toStrictEqual(['separator', '50', '0'])
		disabled.focus()
		await pressKeys('{ArrowRight}{End}{Enter}')
		expect(disabled.getAttribute('aria-valuenow')).toBe('50')
		expect(
			matchesColor(
				readStyle(disabled, 'border-left-color', '::after'),
				readToken(disabled, '--bs-tertiary-color'),
			),
		).toBe(true)
		// Control: the enabled grip at rest does not take the tertiary color.
		expect(
			matchesColor(
				readStyle(separator, 'border-top-color', '::after'),
				readToken(separator, '--bs-tertiary-color'),
			),
		).toBe(false)
	})

	it('leaves every bare control neutral until Check the controls validates its form, then marks each invalid and focuses the first', async () => {
		await buildShowcase()
		await clickContents('Reboot')
		const figure = requireValue(document.getElementById('reboot-controls'))
		const fields = [...figure.querySelectorAll<HTMLElement>('input, select, textarea')]
		const first = requireValue(fields[0])
		const invalid = readToken(first, '--bs-form-invalid-color')
		expect(fields.length).toBeGreaterThan(0)
		expect(collectMarkedInvalid(fields, invalid)).toStrictEqual([])
		await clickAccessible('button', 'Check the controls')
		expect(collectMarkedInvalid(fields, invalid)).toStrictEqual(fields)
		expect(document.activeElement).toBe(first)
		// The focused field draws Bootstrap's ring, no outline, and keeps its invalid border.
		expect(readStyle(first, 'outline-style')).toBe('none')
		expect(matchesRingShadow(readStyle(first, 'box-shadow'), first)).toBe(true)
		// Control: a field given a valid value leaves the marked set.
		await typeAccessible('Port name (required)', 'Gdańsk')
		expect(collectMarkedInvalid(fields, invalid)).toStrictEqual(fields.slice(1))
	})

	it('paints the disabled bare controls on the secondary surface and the read-only fields on the tertiary surface', async () => {
		await buildShowcase()
		await clickContents('Reboot')
		const disabled = collectControlsById('reboot-disabled')
		const readonly = collectControlsById('reboot-readonly')
		const rest = collectControlsById('reboot-controls')
		expect(disabled.length).toBeGreaterThan(0)
		expect(readonly.length).toBeGreaterThan(0)
		expect(collectOffSurface(disabled, '--bs-secondary-bg')).toStrictEqual([])
		expect(collectOffSurface(readonly, '--bs-tertiary-bg')).toStrictEqual([])
		// Each disabled control keeps the height of its counterpart at rest.
		expect(disabled.map((control) => control.getBoundingClientRect().height)).toStrictEqual(
			rest.map((control) => control.getBoundingClientRect().height),
		)
		// Control: a field at rest stands on neither surface.
		const field = requireValue(rest[0])
		expect(collectOffSurface([field], '--bs-secondary-bg')).toStrictEqual([field])
		expect(collectOffSurface([field], '--bs-tertiary-bg')).toStrictEqual([field])
	})

	it('lists an accepted batch, refuses a mixed batch with a reason for each file, and refuses a batch over the count', async () => {
		await buildShowcase()
		await clickContents('File drop')
		const input = requireValue(document.getElementById('file-drop-input'))
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		const host = requireValue(input.closest<HTMLElement>('[data-vn-intake]'))
		expect(readPerception('Intake status')).toBe('No files accepted.')
		expect(readListTexts('file-drop-accepted')).toStrictEqual(['None yet'])
		const manifest = new File(['manifest'], 'manifest.txt', { type: 'text/plain' })
		const label = new File([new Uint8Array(2048)], 'label.pdf', { type: 'application/pdf' })
		dispatchIntakeSelection(input, [manifest, label])
		expect(readPerception('Intake status')).toBe('2 files accepted from the file picker.')
		expect(readListTexts('file-drop-accepted')).toStrictEqual([
			'manifest.txt Text · 8 bytes',
			'label.pdf PDF · 2048 bytes (2 KiB)',
		])
		expect(readListTexts('file-drop-refused')).toStrictEqual(['None yet'])
		const invalid = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'unaccepted.exe', {
			type: 'application/octet-stream',
		})
		dispatchIntakeSelection(input, [manifest, invalid])
		expect(readPerception('Intake status')).toBe('No files accepted from the file picker.')
		expect(readListTexts('file-drop-refused')).toStrictEqual([
			'unaccepted.exe must be PDF, PNG, JPEG, or plain text.',
			'unaccepted.exe exceeds 5 MiB.',
		])
		expect(readListTexts('file-drop-accepted')).toStrictEqual(['None yet'])
		dispatchIntakeSelection(
			input,
			Array.from({ length: 6 }, () => manifest),
		)
		expect(readListTexts('file-drop-refused')).toStrictEqual(['Choose up to 5 files per batch.'])
		dispatchFilesDrop(host, [manifest])
		expect(readPerception('Intake status')).toBe('1 file accepted from the drop.')
		expect(readListTexts('file-drop-accepted')).toStrictEqual(['manifest.txt Text · 8 bytes'])
		expect(readListTexts('file-drop-refused')).toStrictEqual(['None yet'])
		// Control: the same markup with no engine leaves its lists as authored after a selection.
		const bare = render(requireValue(FRAGMENTS['file-drop']))
		try {
			const field = requireValue(bare.querySelector('input'))
			if (!(field instanceof HTMLInputElement)) throw new Error('Missing native input')
			dispatchIntakeSelection(field, [manifest])
			expect(
				[...bare.querySelectorAll('figure[aria-labelledby="file-drop-area-title"] ul')].map(
					(list) => list.textContent.trim(),
				),
			).toStrictEqual(['None yet', 'None yet'])
		} finally {
			bare.remove()
		}
	})

	it('keeps attached files across picker visits in the Attachments form, words each refusal, and submits and resets what its list shows', async () => {
		await buildShowcase()
		await clickContents('File drop')
		const input = requireValue(document.getElementById('file-drop-attach-input'))
		if (!(input instanceof HTMLInputElement) || input.form === null)
			throw new Error('Missing attachments input')
		const form = input.form
		const list = requireValue(form.querySelector('ul[data-vn-files]'))
		const manifest = new File(['manifest'], 'manifest.txt', { type: 'text/plain' })
		const label = new File([new Uint8Array(2048)], 'label.pdf', { type: 'application/pdf' })
		const packing = new File(['packing'], 'packing.txt', { type: 'text/plain' })
		expect(readPerception('Attachment status')).toBe('No files attached.')
		// P1: two visits keep every file, in order, and Submit reads the form's own data.
		dispatchIntakeSelection(input, [manifest, label])
		expect(readPerception('Attachment status')).toBe('2 files attached.')
		dispatchIntakeSelection(input, [packing])
		expect([...list.children].map((row) => row.textContent.trim())).toStrictEqual([
			'manifest.txt',
			'label.pdf',
			'packing.txt',
		])
		expect(readPerception('Attachment status')).toBe('3 files attached.')
		await clickAccessible('button', 'Submit')
		expect(readPerception('Attachment status')).toBe(
			'Submitted 3 files: manifest.txt, label.pdf, packing.txt.',
		)
		// P3: a refused visit and a visit past the limit each word the refusal and change nothing.
		dispatchIntakeSelection(input, [
			new File(['program'], 'unaccepted.exe', { type: 'application/octet-stream' }),
		])
		expect(readPerception('Attachment status')).toBe(
			'Nothing attached. unaccepted.exe must be PDF, PNG, JPEG, or plain text.',
		)
		expect([...list.children].map((row) => row.textContent.trim())).toStrictEqual([
			'manifest.txt',
			'label.pdf',
			'packing.txt',
		])
		expect(
			new FormData(form)
				.getAll('attachments')
				.flatMap((entry) => (entry instanceof File && entry.name !== '' ? [entry.name] : [])),
		).toStrictEqual(['manifest.txt', 'label.pdf', 'packing.txt'])
		dispatchIntakeSelection(
			input,
			['crew.txt', 'route.txt', 'berth.txt'].map(
				(name) => new File([name], name, { type: 'text/plain' }),
			),
		)
		expect(readPerception('Attachment status')).toBe(
			'Nothing attached. This form holds up to 5 files; remove one to attach another.',
		)
		expect([...list.children].map((row) => row.textContent.trim())).toStrictEqual([
			'manifest.txt',
			'label.pdf',
			'packing.txt',
		])
		expect(
			new FormData(form)
				.getAll('attachments')
				.flatMap((entry) => (entry instanceof File && entry.name !== '' ? [entry.name] : [])),
		).toStrictEqual(['manifest.txt', 'label.pdf', 'packing.txt'])
		// A drop whose entry the browser cannot read sends the person to this form's own control. The
		// test helpers send no drop, so a transfer with the browser's declared shape stands in for it.
		const drop = new DragEvent('drop', { bubbles: true, cancelable: true })
		Object.defineProperty(drop, 'dataTransfer', {
			value: { types: ['Files'], items: [{ kind: 'file', getAsFile: () => null }], files: [] },
		})
		requireValue(input.closest('[data-vn-attach]')).dispatchEvent(drop)
		expect(readPerception('Attachment status')).toBe(
			'Nothing attached. A dropped entry could not be read as a file. Choose files with Attach files instead.',
		)
		expect([...list.children].map((row) => row.textContent.trim())).toStrictEqual([
			'manifest.txt',
			'label.pdf',
			'packing.txt',
		])
		expect(
			new FormData(form)
				.getAll('attachments')
				.flatMap((entry) => (entry instanceof File && entry.name !== '' ? [entry.name] : [])),
		).toStrictEqual(['manifest.txt', 'label.pdf', 'packing.txt'])
		// P4: a row's button removes its file from the next submission, and Reset clears on Confirm.
		await clickAccessible('button', 'Remove label.pdf')
		expect([...list.children].map((row) => row.textContent.trim())).toStrictEqual([
			'manifest.txt',
			'packing.txt',
		])
		expect(readPerception('Attachment status')).toBe('2 files attached.')
		await clickAccessible('button', 'Submit')
		expect(readPerception('Attachment status')).toBe(
			'Submitted 2 files: manifest.txt, packing.txt.',
		)
		const reset = requireValue(form.querySelector('button[type="reset"]'))
		await clickAccessible('button', 'Reset')
		expect(reset.hasAttribute('data-vn-armed')).toBe(true)
		expect(readPerception('Attachment status')).toBe(
			'Reset removes every attached file. Choose Confirm to reset.',
		)
		expect(input.files).toHaveLength(2)
		expect(list.children).toHaveLength(2)
		// Focus leaving the armed Reset disarms it, and the status returns to the count it replaced.
		await pressKeys('{Shift>}{Tab}{/Shift}')
		await waitForCondition(
			'Reset disarms when focus leaves it',
			() => !reset.hasAttribute('data-vn-armed'),
		)
		expect(readPerception('Attachment status')).toBe('2 files attached.')
		expect(input.files).toHaveLength(2)
		expect(list.children).toHaveLength(2)
		await clickAccessible('button', 'Reset')
		expect(reset.hasAttribute('data-vn-armed')).toBe(true)
		await clickAccessible('button', 'Confirm')
		await waitForCondition(
			'Reset clears the attached files',
			() => list.children.length === 0 && input.files?.length === 0,
		)
		expect(readPerception('Attachment status')).toBe('No files attached.')
		await clickAccessible('button', 'Submit')
		expect(readPerception('Attachment status')).toBe('Submitted no files.')
		// P2, control: an intake alone empties its picker after an accepted visit, so the form sends no
		// named file, and with no engine a second visit replaces the first.
		const bare = render(requireValue(FRAGMENTS['file-drop']))
		const accepts = createRecorder<readonly [Event]>()
		try {
			const field = requireValue(bare.querySelector('#file-drop-attach-input'))
			const host = requireValue(field.closest<HTMLElement>('[data-vn-attach]'))
			if (!(field instanceof HTMLInputElement) || field.form === null)
				throw new Error('Missing control input')
			host.removeAttribute('data-vn-attach')
			const intake = createVeneerIntake(host, field, { on: { accept: accepts.handler } })
			try {
				dispatchIntakeSelection(field, [manifest])
				expect(accepts.count).toBe(1)
				expect(field.files).toHaveLength(0)
				expect(
					new FormData(field.form)
						.getAll('attachments')
						.flatMap((entry) => (entry instanceof File && entry.name !== '' ? [entry.name] : [])),
				).toStrictEqual([])
			} finally {
				intake.destroy()
			}
			dispatchIntakeSelection(field, [manifest, label])
			dispatchIntakeSelection(field, [packing])
			expect(Array.from(field.files ?? [], ({ name }) => name)).toStrictEqual(['packing.txt'])
		} finally {
			bare.remove()
		}
	})
})

describe('Wave 1 specimens', () => {
	afterEach(() => {
		destroyShowcase()
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it('fills each plain placeholder of the Placeholders specimen in the text color under forced colors and keeps each bg-KEY placeholder its utility color, in light and dark', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Placeholders')
		const marks = Array.from(
			requireValue(document.getElementById('placeholders')).querySelectorAll('.placeholder'),
		)
		const keyed = marks.filter((mark) => [...mark.classList].some((name) => name.startsWith('bg-')))
		// The Loading card's `.btn.disabled.placeholder` is a plain placeholder here: the shell's
		// `contrast-disabled` scope leaves it to the placeholder paint.
		const plain = marks.filter((mark) => !keyed.includes(mark))
		expect(plain.filter((mark) => mark.matches('.btn.disabled'))).toHaveLength(1)
		expect(
			keyed.map((mark) => [...mark.classList].filter((name) => name.startsWith('bg-')).join()),
		).toEqual(['bg-primary', 'bg-success', 'bg-warning', 'bg-secondary'])
		expect(plain.length).toBeGreaterThan(10)
		for (const theme of ['light', 'dark']) {
			await applyTheme(theme)
			// Bootstrap's `.btn` transitions its fill, and a keyed mark or any surface behind it, up to the
			// card, the shell, and the body, can transition too, so a reading taken the frame after a theme
			// or media change holds the fill it left: each reading waits until nothing in the document has
			// a running transition. A running `CSSAnimation`, such as a spinner, never holds the wait.
			await waitForCondition(`${theme} placeholders settle`, () =>
				document.getAnimations().every((animation) => !(animation instanceof CSSTransition)),
			)
			const rest = keyed.map((mark) => readStyle(mark, 'background-color'))
			// Each plain fill reads whether it is the text color, beside the placeholder's own color
			// adjustment. Control: at rest none is, so the forced reading is a change.
			expect(
				plain.map((mark) => [
					matchesColor(
						requireValue(parseColor(readStyle(mark, 'background-color'))),
						requireValue(parseCSSColor('CanvasText', mark)),
					),
					readStyle(mark, 'forced-color-adjust'),
				]),
				`${theme}`,
			).toEqual(plain.map(() => [false, 'auto']))
			await stageMedia({ forced: true })
			try {
				await waitForCondition(`${theme} forced placeholders settle`, () =>
					document.getAnimations().every((animation) => !(animation instanceof CSSTransition)),
				)
				expect(
					plain.map((mark) => [
						matchesColor(
							requireValue(parseColor(readStyle(mark, 'background-color'))),
							requireValue(parseCSSColor('CanvasText', mark)),
						),
						readStyle(mark, 'forced-color-adjust'),
					]),
					`${theme}`,
				).toEqual(plain.map(() => [true, 'none']))
				// A `bg-KEY` placeholder keeps its utility color, and its fill stays a fill that the surface
				// does not repaint.
				expect(
					keyed.map((mark) => readStyle(mark, 'background-color')),
					`${theme}`,
				).toEqual(rest)
				// Idea 408: each `bg-KEY` fill at Bootstrap's 0.5 placeholder opacity reads against the page
				// the forced surface draws, which is the same in light and dark. The ratios are the measured
				// ones, to one decimal place: primary, success, warning, then secondary.
				const ratios = keyed.map((mark) =>
					readColorContrast(requireValue(mark.parentElement), readStyle(mark, 'background-color'), {
						opacity: 0.5,
					}),
				)
				expect(ratios, `${theme}`).toHaveLength(4)
				for (const [index, expected] of [2.06, 2.0, 1.29, 1.95].entries())
					expect(requireValue(ratios[index]), `${theme} ${index}`).toBeCloseTo(expected, 1)
			} finally {
				await releaseMedia()
			}
		}
	}, 120_000)

	it('reads the Loading card placeholder button as the same button outside the contrast-disabled scope reads it, in light and dark', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Placeholders')
		const figure = requireValue(
			document.getElementById('placeholders-card-title')?.closest('figure'),
		)
		const button = requireValue(figure.querySelector('.btn.disabled.placeholder'))
		// The twin is the same figure outside the shell, where no `contrast-disabled` scope reaches it.
		const fixture = render('<div></div>')
		try {
			const twin = figure.cloneNode(true)
			if (!(twin instanceof HTMLElement)) throw new TypeError('The figure is not an HTML element')
			for (const node of twin.querySelectorAll('[id]')) node.removeAttribute('id')
			twin.removeAttribute('id')
			requireValue(fixture.firstElementChild).append(twin)
			const stock = requireValue(twin.querySelector('.btn.disabled.placeholder'))
			expect(button.closest('.contrast-disabled:not(.contrast-none)')).not.toBeNull()
			expect(stock.closest('.contrast-disabled')).toBeNull()
			for (const theme of ['light', 'dark']) {
				await applyTheme(theme)
				await waitForCondition(`${theme} buttons settle`, () =>
					[button, stock].every((mark) =>
						mark.getAnimations().every((animation) => !(animation instanceof CSSTransition)),
					),
				)
				expect(
					['background-color', 'color', 'border-top-color', 'opacity'].map((property) =>
						readStyle(button, property),
					),
					`${theme}`,
				).toEqual(
					['background-color', 'color', 'border-top-color', 'opacity'].map((property) =>
						readStyle(stock, property),
					),
				)
				// Control: the stock fill is Bootstrap's dimmed primary, never the secondary background that
				// the scope paints on every other disabled solid button.
				expect(
					matchesColor(
						requireValue(parseColor(readStyle(stock, 'background-color'))),
						requireValue(parseCSSColor(readToken(stock, '--bs-secondary-bg'), stock)),
					),
					`${theme}`,
				).toBe(false)
				expect(Number(readStyle(stock, 'opacity')), `${theme}`).toBeLessThan(1)
			}
		} finally {
			fixture.remove()
		}
	}, 120_000)

	it('fills each growing spinner of the Spinners specimen in the text color under forced colors, in light and dark', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Spinners')
		const figure = requireValue(document.getElementById('spinners-grow-title')?.closest('figure'))
		const marks = Array.from(figure.querySelectorAll('.spinner-grow'))
		expect(
			marks.map((mark) => [...mark.classList].filter((name) => name.startsWith('text-')).join()),
		).toEqual([
			'text-primary',
			'text-secondary',
			'text-success',
			'text-danger',
			'text-warning',
			'text-info',
			'text-body-secondary',
		])
		for (const theme of ['light', 'dark']) {
			await applyTheme(theme)
			// Each fill reads whether it is the text color, beside the spinner's own color adjustment.
			// Control: at rest none is, so the forced reading is a change.
			expect(
				marks.map((mark) => [
					matchesColor(
						requireValue(parseColor(readStyle(mark, 'background-color'))),
						requireValue(parseCSSColor('CanvasText', mark)),
					),
					readStyle(mark, 'forced-color-adjust'),
				]),
				`${theme}`,
			).toEqual(marks.map(() => [false, 'auto']))
			await stageMedia({ forced: true })
			try {
				expect(
					marks.map((mark) => [
						matchesColor(
							requireValue(parseColor(readStyle(mark, 'background-color'))),
							requireValue(parseCSSColor('CanvasText', mark)),
						),
						readStyle(mark, 'forced-color-adjust'),
					]),
					`${theme}`,
				).toEqual(marks.map(() => [true, 'none']))
			} finally {
				await releaseMedia()
			}
		}
	}, 120_000)

	it('reads both Button states specimen buttons at 4.5:1 or more with no dimming in light and dark, where the same buttons outside the contrast-disabled scope read dimmed', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Button states')
		const section = requireValue(document.getElementById('button-states'))
		const buttons = Array.from(section.querySelectorAll('button[aria-disabled="true"]'))
		expect(buttons.map((button) => button.textContent.trim())).toEqual([
			'Save route',
			'Export route',
		])
		// The twin is the same figure outside the shell, where no `contrast-disabled` scope reaches it.
		const fixture = render('<div></div>')
		try {
			const twin = requireValue(section.querySelector('figure')).cloneNode(true)
			if (!(twin instanceof HTMLElement)) throw new TypeError('The figure is not an HTML element')
			for (const node of twin.querySelectorAll('[id]')) node.removeAttribute('id')
			twin.removeAttribute('id')
			requireValue(fixture.firstElementChild).append(twin)
			const twins = Array.from(twin.querySelectorAll('button[aria-disabled="true"]'))
			expect(twins).toHaveLength(2)
			for (const theme of ['light', 'dark']) {
				await applyTheme(theme)
				expect(
					buttons.map((button) => [readOpacityChain(button), readDisabledContrast(button) >= 4.5]),
					`${theme}`,
				).toEqual([
					[1, true],
					[1, true],
				])
				// Control: outside the scope Bootstrap dims each button, and the outline button's dimmed text
				// reads under 4.5:1 against the page.
				expect(
					twins.map((button) => readOpacityChain(button) < 1),
					`${theme}`,
				).toEqual([true, true])
				const outline = requireValue(twins[1])
				expect(
					readColorContrast(requireValue(outline.parentElement), readStyle(outline, 'color'), {
						opacity: readOpacityChain(outline),
					}),
					`${theme}`,
				).toBeLessThan(4.5)
			}
			// The shell's scope reaches the specimen and never the twin, so the two readings differ by it.
			expect(
				buttons.map((button) => button.closest('.contrast-disabled:not(.contrast-none)') !== null),
			).toEqual([true, true])
			expect(twins.map((button) => button.closest('.contrast-disabled'))).toEqual([null, null])
		} finally {
			fixture.remove()
		}
	}, 120_000)
})
