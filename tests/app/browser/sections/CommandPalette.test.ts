import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	render,
	waitForFrame,
} from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { VENEER_PALETTE_EVENTS, createVeneerPalette } from '@src/browser'
import {
	CommandPalette,
	collectNames,
	collectScript,
	inferModifier,
	renderScript,
} from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/command-palette.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	openPalette,
	readPalette,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const

// Names each palette by its id, with the button that opens it and the form it takes on a phone.
const PALETTES = [
	['command-palette-bar-dialog', 'Find', 'full'],
	['command-palette-confirm-dialog', 'Note', 'floating'],
	['command-palette-stay-dialog', 'View', 'floating'],
	['command-palette-pages-dialog', 'Commands', 'floating'],
	['command-palette-source-dialog', 'Reports', 'floating'],
	['command-palette-recent-dialog', 'Routes', 'floating'],
	['command-palette-lists-long', 'Ports', 'full'],
	['command-palette-lists-short', 'Modes', 'floating'],
] as const

const STARTS = [
	'HB-2041',
	'HB-2057',
	'Parcels',
	'Carriers',
	'New parcel',
	'Print the manifest',
	'Close the month',
]

const NOTE = ['Copy the note', 'Full screen', 'Delete the note']

describe('CommandPalette', () => {
	describe('specimens at 1280 px', () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Command palette')
			await waitForPaint()
		})

		afterEach(async () => {
			await resetShowcase(VIEWPORT)
		})

		it('opens nothing and speaks nothing on load', () => {
			const region = requireValue(document.querySelector('#command-palette'))
			expect(region.querySelectorAll('.modal.show, .modal[data-vn-slow]')).toHaveLength(0)
			expect(
				[...region.querySelectorAll('[data-palette-state] [role="status"]')].map((line) =>
					line.textContent.trim(),
				),
			).toStrictEqual([
				'No record is open.',
				'The note is ready.',
				'DSP-2051 is planned.',
				'No report ran.',
				'No route is open.',
				'Nothing is chosen.',
			])
		})

		it('opens the bar with its button and its shortcut, and stands records, lists, commands, and the locked row in one list', async () => {
			const { host, input, button } = await openPalette('command-palette-bar-dialog')
			expect(readPalette(host).options).toStrictEqual(STARTS)
			expect(readPalette(host).active).toBe('HB-2041')
			for (const option of host.querySelectorAll('[role="option"]'))
				expect(option.querySelectorAll('svg')).toHaveLength(1)
			await pressKeys('{Escape}')
			await waitForCondition(
				'the bar closes and gives the focus back',
				() => !host.checkVisibility() && document.activeElement === button,
				COMPONENT_WAIT,
			)
			await pressKeys('{Control>}i{/Control}')
			await waitForCondition(
				'the shortcut opens the bar',
				() => document.activeElement === input && host.hasAttribute('data-vn-shown'),
				COMPONENT_WAIT,
			)
			await pressKeys('{Control>}i{/Control}')
			await waitForCondition(
				'the shortcut closes the bar',
				() => !host.checkVisibility(),
				COMPONENT_WAIT,
			)
		})

		it('finds records late, holds the rest behind the row for more, and opens every record from it', async () => {
			const { host, line } = await openPalette('command-palette-bar-dialog')
			const glyph = requireValue(host.querySelector('.modal-header > svg'))
			const spinner = requireValue(host.querySelector('.modal-header > .spinner-border'))
			expect([glyph.checkVisibility(), spinner.checkVisibility()]).toStrictEqual([true, false])
			await pressKeys('hb')
			await waitForCondition(
				'the late search shows',
				() => host.hasAttribute('data-vn-slow'),
				COMPONENT_WAIT,
			)
			expect(readPalette(host).rows).toStrictEqual(['Searching the records'])
			expect([glyph.checkVisibility(), spinner.checkVisibility()]).toStrictEqual([false, true])
			await waitForCondition(
				'the count is spoken',
				() => readPalette(host).spoken === '7 results, and more',
				COMPONENT_WAIT,
			)
			expect(readPalette(host).options).toHaveLength(8)
			expect(readPalette(host).options.at(-1)).toBe('See every record for \u201Chb\u201D')
			await pressKeys('{ArrowUp}')
			expect(readPalette(host).active).toBe('See every record for \u201Chb\u201D')
			await pressKeys('{Enter}')
			await waitForCondition(
				'every record opens',
				() => line?.textContent === 'Open: every record for \u201Chb\u201D',
				COMPONENT_WAIT,
			)
		})

		it('leads with the name that starts with the typed word, and finds a command by a word it never shows', async () => {
			const { host, input, line } = await openPalette('command-palette-bar-dialog')
			await pressKeys('tern')
			await waitForCondition(
				'the carrier leads',
				() => readPalette(host).active === 'Tern Haulage',
				COMPONENT_WAIT,
			)
			expect(readPalette(host).options).toStrictEqual([
				'HB-2057',
				'HB-2068',
				'HB-2079',
				'HB-2090',
				'Tern Haulage',
			])
			input.select()
			await pressKeys('paper')
			await waitForCondition(
				'the command answers to its keyword',
				() => readPalette(host).active === 'Print the manifest',
				COMPONENT_WAIT,
			)
			await pressKeys('{Enter}')
			await waitForCondition(
				'the command runs',
				() => line?.textContent === 'Printed: the manifest',
				COMPONENT_WAIT,
			)
			await openPalette('command-palette-bar-dialog')
			await waitForCondition(
				'the bar starts over',
				() => readPalette(host).options.join() === STARTS.join(),
				COMPONENT_WAIT,
			)
			expect(input.value).toBe('')
		})

		it('shows the second keys on the active record alone, opens it on Enter, and pins it on Control or Meta with Enter', async () => {
			for (const [moves, active, keys, text] of [
				['{ArrowDown}{ArrowUp}', 'HB-2041', '{Enter}', 'Open: HB-2041'],
				['{ArrowDown}', 'HB-2057', '{Control>}{Enter}{/Control}', 'Pinned: HB-2057'],
				['{ArrowDown}{ArrowUp}', 'HB-2041', '{Meta>}{Enter}{/Meta}', 'Pinned: HB-2041'],
			] as const) {
				const { host, line } = await openPalette('command-palette-bar-dialog')
				await pressKeys(moves)
				await waitForCondition(
					`the keys stand on ${active} alone`,
					() =>
						[...host.querySelectorAll('[data-palette-chord]')]
							.filter((chord) => !chord.classList.contains('invisible'))
							.map((chord) => chord.closest('[role="option"]')?.getAttribute('data-vn-label'))
							.join() === active,
					COMPONENT_WAIT,
				)
				await pressKeys(keys)
				await waitForCondition(
					`the choice speaks ${text}`,
					() => line?.textContent === text,
					COMPONENT_WAIT,
				)
			}
			// A list has no second act, so no keys stand on its row.
			const { host } = await openPalette('command-palette-bar-dialog')
			await pressKeys('{ArrowDown}{ArrowDown}')
			await waitForCondition(
				'no key stands on a list',
				() => host.querySelector('[data-palette-chord]:not(.invisible)') === null,
				COMPONENT_WAIT,
			)
			expect(readPalette(host).active).toBe('Parcels')
		})

		it('refuses the locked command, which stands last with its lock and its reason', async () => {
			const { host, line } = await openPalette('command-palette-bar-dialog')
			const locked = requireValue(host.querySelector<HTMLElement>('[aria-disabled="true"]'))
			expect(locked.innerText).toBe('Close the month\nNeeds the billing role')
			expect(locked.querySelector('use')?.getAttribute('href')).toBe('#command-palette-glyph-lock')
			const node = await readAccessibilityNode(locked)
			expect([node.role, node.name]).toStrictEqual([
				'option',
				'Close the month Needs the billing role',
			])
			await pressKeys('{ArrowUp}')
			expect(readPalette(host).active).toBe('Print the manifest')
			await page.elementLocator(locked).click({ force: true })
			await waitForPaint()
			expect([host.checkVisibility(), line?.textContent]).toStrictEqual([
				true,
				'No record is open.',
			])
			await pressKeys('month')
			await waitForCondition(
				'the locked row is spoken as not available',
				() => readPalette(host).spoken === '1 result, not available',
				COMPONENT_WAIT,
			)
		})

		it.each([
			['command-palette-bar-dialog', 'No record, list, or command has those words.'],
			['command-palette-confirm-dialog', 'No command has those words.'],
			['command-palette-stay-dialog', 'No command has those words.'],
			['command-palette-pages-dialog', 'No command has those words.'],
			['command-palette-recent-dialog', 'No route has those words.'],
			['command-palette-lists-short', 'No mode has those words.'],
		])(
			'shows and speaks one sentence in %s where nothing has the typed words: %s',
			async (id, words) => {
				const { host, input } = await openPalette(id)
				await pressKeys('xqz')
				await waitForCondition(
					'the palette shows and speaks its words',
					() => readPalette(host).rows.join() === words && readPalette(host).spoken === words,
					COMPONENT_WAIT,
				)
				await pressKeys('{Escape}')
				expect([input.value, host.checkVisibility()]).toStrictEqual(['', true])
				await pressKeys('{Escape}')
				await waitForCondition('the palette closes', () => !host.checkVisibility(), COMPONENT_WAIT)
			},
		)

		it('offers the next step where no port has the typed words, and takes it on Enter', async () => {
			const { host, line } = await openPalette('command-palette-lists-long')
			const words = 'No port has those words.'
			await pressKeys('xqz')
			await waitForCondition(
				'the palette shows and speaks its words',
				() => readPalette(host).rows.join() === words && readPalette(host).spoken === words,
				COMPONENT_WAIT,
			)
			expect(readPalette(host).active).toBe('Ask the desk for another port')
			await pressKeys('{Enter}')
			await waitForCondition(
				'the next step runs',
				() => line?.textContent === 'Asked the desk for another port.',
				COMPONENT_WAIT,
			)
		})

		it('deletes the note on the second press alone, and brings it back', async () => {
			const { host, figure, line } = await openPalette('command-palette-confirm-dialog')
			const note = requireValue(document.getElementById('command-palette-note'))
			const height = figure.getBoundingClientRect().height
			expect(readPalette(host).options).toStrictEqual(NOTE)
			await pressKeys('del{Enter}')
			const armed = requireValue(host.querySelector<HTMLElement>('[data-vn-armed]'))
			expect(armed.innerText).toContain('Press again to run')
			expect(line?.textContent).toBe('The note is ready.')
			expect([
				host.checkVisibility(),
				note.checkVisibility({ visibilityProperty: true }),
			]).toStrictEqual([true, true])
			await pressKeys('{Enter}')
			await waitForCondition(
				'the note is deleted',
				() => line?.textContent === 'The note is deleted.',
				COMPONENT_WAIT,
			)
			expect(note.checkVisibility({ visibilityProperty: true })).toBe(false)
			await openPalette('command-palette-confirm-dialog')
			expect(readPalette(host).options).toStrictEqual(['Restore the note'])
			await pressKeys('{Enter}')
			await waitForCondition(
				'the note is back',
				() => line?.textContent === 'The note is back.',
				COMPONENT_WAIT,
			)
			expect(note.checkVisibility({ visibilityProperty: true })).toBe(true)
			expect(figure.getBoundingClientRect().height).toBe(height)
			await openPalette('command-palette-confirm-dialog')
			expect(readPalette(host).options).toStrictEqual(NOTE)
		})

		it('copies the note and fills the screen with its preview, from a palette that covers the page', async () => {
			const { host, line } = await openPalette('command-palette-confirm-dialog')
			const preview = requireValue(document.getElementById('command-palette-preview'))
			expect(preview.contains(host)).toBe(false)
			await pressKeys('clip{Enter}')
			await waitForCondition(
				'the copy is spoken',
				() => line?.textContent !== 'The note is ready.',
				COMPONENT_WAIT,
			)
			expect(line?.textContent).toBe('The note is copied.')
			await openPalette('command-palette-confirm-dialog')
			await pressKeys('full{Enter}')
			await waitForCondition(
				'the preview fills the screen',
				() =>
					document.fullscreenElement === preview &&
					line?.textContent === 'The note fills the screen.',
				COMPONENT_WAIT,
			)
			await document.exitFullscreen()
			await waitForCondition(
				'the preview is back',
				() => line?.textContent === 'The note is back on the page.',
				COMPONENT_WAIT,
			)
		})

		it('switches a part of the list in place, with the field focused and every box still', async () => {
			const { host, input, figure } = await openPalette('command-palette-stay-dialog')
			const list = requireValue(figure.querySelector<HTMLElement>('.list-group'))
			const row = requireValue(host.querySelector<HTMLElement>('[data-palette-toggle="carriers"]'))
			const boxes = [list, row].map((node) => JSON.stringify(node.getBoundingClientRect()))
			expect(row.querySelector('svg')).toBeNull()
			expect(getComputedStyle(row, '::before').visibility).toBe('hidden')
			expect((await readAccessibilityNode(row)).name).toBe('Show carriers Off')
			expect(list.innerText).not.toContain('Tern Haulage')
			await pressKeys('{ArrowDown}{Enter}')
			expect((await readAccessibilityNode(row)).name).toBe('Show carriers On')
			expect(row.getAttribute('aria-checked')).toBe('true')
			expect(getComputedStyle(row, '::before').visibility).toBe('visible')
			expect(list.innerText).toContain('Tern Haulage')
			expect([list, row].map((node) => JSON.stringify(node.getBoundingClientRect()))).toStrictEqual(
				boxes,
			)
			expect([host.checkVisibility(), document.activeElement === input]).toStrictEqual([true, true])
			expect(readPalette(host).active).toBe('Show carriers')
			await pressKeys('{Enter}')
			expect(row.getAttribute('aria-checked')).toBe('false')
			expect(getComputedStyle(row, '::before').visibility).toBe('hidden')
			expect(list.innerText).not.toContain('Tern Haulage')
		})

		it('opens a page of choices, goes back in each of the three ways, and sets the status', async () => {
			const { host, input, figure, line } = await openPalette('command-palette-pages-dialog')
			const root = ['Set the status', 'Find a parcel', 'Print the labels']
			expect(readPalette(host).options).toStrictEqual(root)
			expect(input.placeholder).toBe('Find a command')
			for (const back of ['{Escape}', '{Backspace}']) {
				await pressKeys('{Enter}')
				expect(readPalette(host).options).toStrictEqual(['Planned', 'Loaded', 'Delivered'])
				expect(requireValue(host.querySelector('.chip')).textContent).toContain('Status')
				expect(input.placeholder).toBe('Find a status')
				await pressKeys(back)
				expect(readPalette(host).options).toStrictEqual(root)
				expect(input.placeholder).toBe('Find a command')
			}
			await pressKeys('{Enter}')
			expect(readPalette(host).options).toStrictEqual(['Planned', 'Loaded', 'Delivered'])
			await page.elementLocator(host).getByRole('button', { name: 'Go back' }).click()
			expect(readPalette(host).options).toStrictEqual(root)
			expect(document.activeElement).toBe(input)
			await pressKeys('{Enter}{ArrowDown}{Enter}')
			await waitForCondition(
				'the status is set',
				() => line?.textContent === 'DSP-2051 is loaded.',
				COMPONENT_WAIT,
			)
			await page.elementLocator(figure).getByRole('button', { name: 'Status', exact: true }).click()
			await waitForCondition(
				'the page opens from script',
				() => document.activeElement === input && host.hasAttribute('data-vn-shown'),
				COMPONENT_WAIT,
			)
			expect(requireValue(host.querySelector('.chip')).textContent).toContain('DSP-2051')
			const statuses = [...host.querySelectorAll<HTMLElement>('[data-palette-status]')]
			expect(statuses.every((option) => option.querySelector('svg') === null)).toBe(true)
			expect(
				statuses.map((option) => getComputedStyle(option, '::before').visibility),
			).toStrictEqual(['hidden', 'visible', 'hidden'])
			expect(
				[...host.querySelectorAll('[aria-checked="true"]')].map((option) =>
					option.getAttribute('data-vn-label'),
				),
			).toStrictEqual(['Loaded'])
			await pressKeys('{Escape}')
			expect(readPalette(host).options).toStrictEqual(root)
			expect(host.querySelector('[data-palette-value]')?.textContent).toBe('Loaded')
		})

		it('carries the typed text of a page to its row, and runs nothing before a text stands in the field', async () => {
			const { host, input, line } = await openPalette('command-palette-pages-dialog')
			await pressKeys('{ArrowDown}{Enter}{Enter}')
			expect(input.placeholder).toBe('Type a code')
			await waitForPaint()
			expect([host.checkVisibility(), line?.textContent]).toStrictEqual([
				true,
				'DSP-2051 is planned.',
			])
			expect(readPalette(host).options).toHaveLength(1)
			await pressKeys('HB-2041')
			expect(host.querySelector('[data-vn-query]')?.textContent).toBe('HB-2041')
			await pressKeys('{Enter}')
			await waitForCondition(
				'the text is carried',
				() => line?.textContent === 'Found: parcel \u201CHB-2041\u201D',
				COMPONENT_WAIT,
			)
		})

		it('waits, fails, and answers on Retry, with the command of the page in the list throughout', async () => {
			const { host, input, line } = await openPalette('command-palette-source-dialog')
			const kept = 'Print the page'
			expect(readPalette(host).options).toStrictEqual(['Weekly volume', 'Late parcels', kept])
			await pressKeys('customs')
			await waitForCondition(
				'the wait shows',
				() => readPalette(host).rows.join() === 'Searching the reports',
				COMPONENT_WAIT,
			)
			expect(readPalette(host).options).toContain(kept)
			await waitForCondition(
				'the failure shows',
				() => readPalette(host).rows.join() === 'The search failed. Retry',
				COMPONENT_WAIT,
			)
			expect(readPalette(host).options).toStrictEqual([kept])
			await page.elementLocator(host).getByRole('button', { name: 'Retry', exact: true }).click()
			await waitForCondition(
				'Retry answers',
				() => readPalette(host).options.length === 3,
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(input)
			expect(readPalette(host).options).toStrictEqual(['Customs hours', 'Customs refusals', kept])
			expect(readPalette(host).rows).toStrictEqual([])
			await pressKeys('{Enter}')
			await waitForCondition(
				'the report runs',
				() => line?.textContent === 'Ran: Customs hours',
				COMPONENT_WAIT,
			)
			const reopened = openPalette('command-palette-source-dialog')
			while (!host.checkVisibility()) await waitForFrame()
			expect(readPalette(host).options).toStrictEqual(['Weekly volume', 'Late parcels', kept])
			// Each opening starts the schedule again, and the search after the failed one answers.
			await reopened
			await pressKeys('fuel')
			await waitForCondition(
				'the first search fails again',
				() => readPalette(host).rows.join() === 'The search failed. Retry',
				COMPONENT_WAIT,
			)
			await pressKeys(' b')
			await waitForCondition(
				'the second search answers',
				() => readPalette(host).options.join() === `Fuel by carrier,${kept}`,
				COMPONENT_WAIT,
			)
			expect(readPalette(host).active).toBe('Fuel by carrier')
			await pressKeys('xq')
			await waitForCondition(
				'an empty answer shows and speaks its words',
				() =>
					[...readPalette(host).rows, readPalette(host).spoken].join() ===
					'No report has those words.,No report has those words.',
				COMPONENT_WAIT,
			)
		})

		it(
			'starts Recent with the kept route, puts the last choice first, and holds three',
			{ timeout: 30_000 },
			async () => {
				const all = ['Antwerp', 'Bergen', 'Hamburg', 'Rotterdam']
				const kept = ['Hamburg']
				for (const route of ['Antwerp', 'Bergen', 'Rotterdam']) {
					const { host, line } = await openPalette('command-palette-recent-dialog')
					expect(readPalette(host).options).toStrictEqual([...kept, ...all])
					await pressKeys(route.toLowerCase())
					expect(requireValue(host.querySelector('[data-vn-recent]')).checkVisibility()).toBe(false)
					await pressKeys('{Enter}')
					await waitForCondition(
						`${route} opens`,
						() => line?.textContent === `Open: ${route}`,
						COMPONENT_WAIT,
					)
					kept.unshift(route)
				}
				const { host, line } = await openPalette('command-palette-recent-dialog')
				expect(readPalette(host).options).toStrictEqual([
					...['Rotterdam', 'Bergen', 'Antwerp'],
					...all,
				])
				// A row of Recent opens the route it copies.
				await pressKeys('{ArrowDown}{Enter}')
				await waitForCondition(
					'the route opens from Recent',
					() => line?.textContent === 'Open: Bergen',
					COMPONENT_WAIT,
				)
			},
		)
	})

	describe('specimens at 390 px', () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Command palette')
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterEach(async () => {
			await resetShowcase(VIEWPORT)
		})

		it.each(PALETTES)(
			'holds %s in the view of a phone with no footer, and above a 300 px keyboard to its last row',
			async (id, _name, form) => {
				const { host } = await openPalette(id)
				const { dialog, narrow } = readPalette(host)
				expect(dialog.join() === '0,0,390,844').toBe(form === 'full')
				expect(narrow).toStrictEqual([])
				expect(requireValue(host.querySelector('.modal-footer')).checkVisibility()).toBe(false)
				expect(document.documentElement.scrollWidth).toBe(390)
				const close = page.elementLocator(host).getByRole('button', { name: 'Close', exact: true })
				const box = close.element().getBoundingClientRect()
				expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
				host.style.setProperty(TOKEN_NAMES.veneer.palette.height, '544px')
				await waitForPaint()
				const inset = readPalette(host)
				for (const [, top = 0, , height = 0] of [inset.dialog, inset.list])
					expect(top + height).toBeLessThanOrEqual(544)
				await pressKeys('{ArrowUp}')
				await waitForPaint()
				const { active, whole } = readPalette(host)
				expect(whole).toContain(active)
				await close.click()
				await waitForCondition('the palette closes', () => !host.checkVisibility(), COMPONENT_WAIT)
			},
		)
	})

	it.each(LOOKS)(
		'reads every part of the bar at 4.5:1 or more in the %s pack and %s mode',
		{ timeout: 30_000 },
		async (_pack, mode, packed) => {
			await page.viewport(1280, 844)
			try {
				await buildShowcase()
				await enterShowcaseRegion('Command palette')
				await applyPack(packed)
				await applyTheme(mode)
				expect(resolveSpecimen('Records, lists, and commands').id).toBe('command-palette-bar')
				const { host } = await openPalette('command-palette-bar-dialog')
				await waitForCondition(
					'the first record stands active with its keys',
					() => host.querySelector('[data-palette-chord]:not(.invisible)') !== null,
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const parts = [
					...host.querySelectorAll<HTMLElement>(
						'[role="presentation"], [role="option"]:not([aria-disabled]) span:not(:has(*)), .modal-footer span',
					),
				].filter((part) => part.checkVisibility() && part.innerText.trim() !== '')
				expect(parts.length).toBeGreaterThan(10)
				expect(
					parts.filter((part) => readPaintedContrast(part) < 4.5).map((part) => part.innerText),
				).toStrictEqual([])
			} finally {
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			}
		},
	)

	it('names every option, method, event, detail key, attribute, and token of the engine in the reference', () => {
		const root = render(markup)
		const text = requireValue(root.querySelector('#command-palette-reference')).textContent
		const palette = createVeneerPalette(requireValue(root.querySelector<HTMLElement>('.modal')))
		try {
			const members = [
				...Object.getOwnPropertyNames(Object.getPrototypeOf(palette)),
				'fail',
				'retry',
			].filter((name) => !['constructor', 'element', 'destroyed'].includes(name))
			const names = [
				...members,
				...Object.values(VENEER_PALETTE_EVENTS),
				...['shortcut', 'limit', 'delay', 'recent', 'values', 'describe', 'on'],
				...['query', 'signal', 'option', 'value', 'label', 'by', 'secondary'],
				...['shown', 'current', 'count', 'disabled', 'more', 'page'],
				...[
					...[
						'palette',
						'shortcut',
						'limit',
						'filter',
						'debounce',
						'recent',
						'page',
						'opens',
						'query',
					],
					...['more', 'pinned', 'stay', 'confirm', 'armed', 'keywords', 'aside', 'label', 'value'],
					...['empty', 'slow', 'failed', 'current', 'shown', 'placeholder'],
				].map((name) => `data-vn-${name}`),
				TOKEN_NAMES.veneer.palette.height,
			]
			expect(
				names.filter((name) => {
					const word = new RegExp(`(?<![\\w-])${name.replaceAll('.', '\\.')}(?![\\w-])`, 'u')
					return !word.test(text)
				}),
			).toStrictEqual([])
			expect(text).not.toMatch(/\bMeta\b/u)
		} finally {
			palette.destroy()
			root.remove()
		}
	})

	it('writes one header in every palette, and only registry classes', () => {
		const template = document.createElement('template')
		template.innerHTML = markup
		const headers = [...template.content.querySelectorAll('.modal-header')]
		expect(headers).toHaveLength(PALETTES.length)
		expect(new Set(headers.map((header) => [...readClasses(header)].sort().join(' '))).size).toBe(1)
		for (const header of headers) {
			expect([...header.children].map((part) => part.localName)).toStrictEqual([
				'h2',
				'svg',
				'span',
				'input',
				'button',
			])
			const input = requireValue(header.querySelector('input'))
			expect([input.type, input.getAttribute('aria-label')]).toStrictEqual([
				'text',
				input.placeholder,
			])
		}
		const sources = [
			template.content,
			...[...template.content.querySelectorAll('template')].map(({ content }) => content),
		]
		const registry = new Set(collectNames(CLASS_NAMES))
		for (const source of sources) {
			expect(source.querySelectorAll('[style]')).toHaveLength(0)
			expect([...readClasses(source)].filter((name) => !registry.has(name))).toStrictEqual([])
		}
	})

	it('names the key of the platform on the button and in each row, and returns to its authored markup on destroy', async () => {
		const root = render(markup)
		const host = requireValue(root.querySelector<HTMLElement>('[data-command-palette]'))
		const authored = host.innerHTML
		const palettes = new CommandPalette(host)
		try {
			expect([palettes.element, palettes.destroyed]).toStrictEqual([host, false])
			const name = inferModifier(navigator.userAgent)
			expect(
				new Set(
					[...host.querySelectorAll('[data-palette-modifier]')].map((key) => key.textContent),
				),
			).toStrictEqual(new Set([name]))
			for (const [id, keys, settled] of [
				['command-palette-bar-dialog', 'northline', 'Northline Freight'],
				['command-palette-stay-dialog', '{ArrowDown}{Enter}', 'Show carriers'],
				['command-palette-pages-dialog', '{Enter}{ArrowDown}', 'Loaded'],
				['command-palette-recent-dialog', 'berg', 'Bergen'],
			] as const) {
				const dialog = requireValue(document.getElementById(id))
				const palette = createVeneerPalette(dialog)
				palette.modal.show()
				await waitForCondition(
					`${id} opens`,
					() => document.activeElement === palette.input,
					COMPONENT_WAIT,
				)
				await pressKeys(keys)
				await waitForCondition(
					`${settled} is active`,
					() => readPalette(dialog).active === settled,
					COMPONENT_WAIT,
				)
				await pressKeys('{Enter}')
				palette.modal.hide()
				await waitForCondition(
					`${id} closes`,
					() => palette.modal.phase === 'hidden',
					COMPONENT_WAIT,
				)
			}
			expect(host.innerHTML).not.toBe(authored)
			palettes.destroy()
			palettes.destroy()
			expect(palettes.destroyed).toBe(true)
			// The Modal engine leaves its own marks on a modal that opened, as Bootstrap does. A mark is
			// written before it is removed, because Chromium keeps an emptied style past a bare removal.
			for (const modal of host.querySelectorAll('.modal'))
				for (const mark of ['style', 'aria-hidden']) {
					modal.setAttribute(mark, '')
					modal.removeAttribute(mark)
				}
			expect(host.innerHTML).toBe(authored)
		} finally {
			palettes.destroy()
			root.remove()
		}
	})

	it('omits hand-written aria-busy and fail calls from playground code and restores aria-busy on destroy after a settled source query', async () => {
		const root = render(markup)
		const host = requireValue(root.querySelector<HTMLElement>('[data-command-palette]'))
		const figure = requireValue(host.querySelector<HTMLElement>('#command-palette-source'))
		const script = renderScript(collectScript(figure, [], ['CommandPalette']))
		const palettes = new CommandPalette(host)
		try {
			const dialog = requireValue(document.getElementById('command-palette-bar-dialog'))
			const palette = createVeneerPalette(dialog)
			palette.modal.show()
			await waitForCondition(
				'command-palette-bar-dialog opens',
				() => document.activeElement === palette.input,
				COMPONENT_WAIT,
			)
			await pressKeys('northline')
			await waitForCondition(
				'Northline Freight settles',
				() =>
					dialog.getAttribute('aria-busy') === 'false' &&
					readPalette(dialog).active === 'Northline Freight',
				COMPONENT_WAIT,
			)
			palettes.destroy()
			expect(dialog.hasAttribute('aria-busy')).toBe(false)
			expect(script).not.toContain('aria-busy')
			expect(script).not.toContain('.fail(')
		} finally {
			palettes.destroy()
			root.remove()
		}
	})
})
