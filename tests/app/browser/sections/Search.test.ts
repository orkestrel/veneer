import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readName,
	readStyle,
	typeInput,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Search, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/search-bar.html?raw'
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

// Names the elements whose boxes hold through every state of a specimen. The chip, the input beside
// it, and the rows of a filtered list change by contract, so their hosts stand for them.
const HELD = [
	'.card',
	'.card-body',
	'.card-header',
	'.form-control:not(.tags-input)',
	'.form-select',
	'.input-group',
	'.level:not(.svh-50 .level)',
	'.svh-50',
	'form .btn:not(.dropdown-menu .btn)',
	'[data-search-state]',
	'[role="status"]',
	'figcaption',
].join(', ')

describe('Search', () => {
	describe.each(LOOKS)('search bar in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// Records every held box of a figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Search bar')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.clear()
			for (const figure of document.querySelectorAll<HTMLElement>('#search-bar figure')) {
				const held = [...figure.querySelectorAll(HELD)]
				const line = figure.querySelector('[data-search-state] [role="status"]')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(figure.id, shapes)
				words.set(figure.id, spoken)
				const observer = new MutationObserver((records) => {
					const origin = figure.getBoundingClientRect()
					shapes.add(
						held
							.map((node) => node.getBoundingClientRect())
							.map((box) =>
								[box.top - origin.top, box.left - origin.left, box.width, box.height]
									.map((length) => length.toFixed(1))
									.join(' '),
							)
							.join('\n'),
					)
					if (records.some((record) => record.target === line && record.type === 'childList'))
						spoken.push(line?.textContent ?? '')
				})
				observer.observe(figure, { attributes: true, childList: true, subtree: true })
				observers.add(observer)
				figure.setAttribute('data-observed', '')
			}
			await waitForPaint()
		})

		afterEach(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('opens a result as the one chip and the page under the field, closes it on Backspace, and keeps the focus in the field', async () => {
			const figure = resolveSpecimen('Search and question bar')
			const spoken = requireValue(words.get(figure.id))
			const box = requireValue(figure.querySelector<HTMLElement>('.tags'))
			const input = requireValue(box.querySelector('input'))
			const chip = requireValue(box.querySelector<HTMLElement>('.chip'))
			const frame = requireValue(figure.querySelector<HTMLElement>('[popover]'))
			const landmark = await readAccessibilityNode(requireValue(figure.querySelector('search')))
			expect([landmark.role, landmark.name]).toStrictEqual(['search', 'Parcels and records'])
			expect(chip.innerText).toBe('HB-2041')

			input.focus()
			await pressKeys('tern')
			await waitForCondition('the results open', () => frame.matches(':popover-open'))
			const options = [...frame.querySelectorAll<HTMLElement>('[role="option"]')]
			expect(
				options
					.filter((option) => option.checkVisibility())
					.map((option) => option.dataset.searchOpen ?? option.innerText.trim()),
			).toStrictEqual([
				'HB-2057',
				'Tern Haulage',
				'Ask \u201Ctern\u201D',
				'All results for \u201Ctern\u201D',
			])
			await waitForPaint()
			const field = box.getBoundingClientRect()
			const panel = frame.getBoundingClientRect()
			expect(panel.width).toBeCloseTo(field.width, 0)
			expect(panel.top).toBeGreaterThanOrEqual(field.bottom)
			for (const option of options.filter((entry) => entry.checkVisibility()))
				expect(
					readPaintedContrast(requireValue(option.querySelector('.d-block, span'))),
				).toBeGreaterThan(4.5)

			await pressKeys('{ArrowDown}{Enter}')
			expect(spoken.at(-1)).toBe('Open: HB-2057')
			expect(chip.innerText).toBe('HB-2057')
			expect(input.value).toBe('')
			expect(frame.matches(':popover-open')).toBe(false)
			expect(document.activeElement).toBe(input)
			expect(
				[...figure.querySelectorAll('.tab-pane.active h2')].map((title) => title.textContent),
			).toStrictEqual(['HB-2057'])

			await pressKeys('{Backspace}')
			expect(chip.checkVisibility()).toBe(false)
			expect(spoken.at(-1)).toBe('Open: none')
			expect(document.activeElement).toBe(input)

			await pressKeys('inv')
			await waitForCondition('the results open again', () => frame.matches(':popover-open'))
			await page.elementLocator(requireValue(options[2])).click()
			expect(spoken.at(-1)).toBe('Open: INV-3081')
			expect(chip.innerText).toBe('INV-3081')
			expect(document.activeElement).toBe(input)
			await page
				.elementLocator(figure)
				.getByRole('button', { name: 'Close INV-3081', exact: true })
				.click()
			expect(spoken.at(-1)).toBe('Open: none')
			expect(document.activeElement).toBe(input)
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			expect(document.documentElement.scrollWidth).toBe(390)
			// Control: a page area without its reservation shrinks to the shown page, and the record reads it.
			requireValue(figure.querySelector('.level')).classList.remove('level')
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(2)
		})

		it('asks the typed question with the open record from Enter, the pinned row, and the button, and refuses a blank one', async () => {
			const figure = resolveSpecimen('Search and question bar')
			const spoken = requireValue(words.get(figure.id))
			const input = requireValue(figure.querySelector('input'))
			const line = requireValue(figure.querySelector<HTMLElement>('[data-search-state]'))
			const frame = requireValue(figure.querySelector<HTMLElement>('[popover]'))
			const answer = requireValue(figure.querySelector<HTMLElement>('[data-search-page=""]'))
			expect(readStyle(line, 'background-color')).toBe('rgba(0, 0, 0, 0)')

			input.focus()
			await pressKeys('When does it land?')
			await waitForCondition('the pinned rows show', () => frame.matches(':popover-open'))
			await pressKeys('{Enter}')
			expect(spoken.at(-1)).toBe('Asked: When does it land?')
			expect(answer.innerText).toContain('When does it land?')
			expect(answer.innerText).toContain('about HB-2041')
			expect(input.value).toBe('')
			expect(document.activeElement).toBe(input)

			await pressKeys('{Backspace}')
			await pressKeys('Who is late?')
			await waitForCondition('the pinned rows show', () => frame.matches(':popover-open'))
			await pressKeys('{ArrowDown}{Enter}')
			expect(spoken.at(-1)).toBe('Asked: Who is late?')
			expect(answer.innerText).not.toContain('about')
			expect(document.activeElement).toBe(input)

			await page.elementLocator(figure).getByRole('button', { name: 'Ask', exact: true }).click()
			expect(spoken.at(-1)).toBe('Enter a question.')
			expect(document.activeElement).toBe(input)
			await waitForPaint()
			expect(line.dataset.vnTone).toBe('danger')
			expect(readPaintedContrast(requireValue(line.lastElementChild))).toBeGreaterThan(4.5)
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('lists recent records and destinations from Browse, starts a record beside its destination, and returns the focus to Browse', async () => {
			const figure = resolveSpecimen('Search and question bar')
			const spoken = requireValue(words.get(figure.id))
			const scope = page.elementLocator(figure)
			const browse = requireValue(figure.querySelector<HTMLElement>('.dropdown-toggle'))
			const panel = requireValue(figure.querySelector<HTMLElement>('.dropdown > .dropdown-menu'))
			const field = requireValue(figure.querySelector<HTMLElement>('.tags'))
			for (const [role, name, sentence] of [
				['link', 'Carriers', 'Open: Carriers'],
				['button', 'New parcel', 'Open: New parcel'],
				['button', 'HB-2057', 'Open: HB-2057'],
			] as const) {
				await scope.getByRole('button', { name: 'Browse', exact: true }).click()
				await waitForCondition(
					'the panel opens',
					() => browse.getAttribute('aria-expanded') === 'true',
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(panel.getBoundingClientRect().width).toBeCloseTo(
					field.getBoundingClientRect().width,
					0,
				)
				expect(panel.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					browse.getBoundingClientRect().bottom,
				)
				expect(document.documentElement.scrollWidth).toBe(390)
				await scope.getByRole(role, { name, exact: true }).click()
				expect(spoken.at(-1)).toBe(sentence)
				expect(panel.checkVisibility()).toBe(false)
				expect(document.activeElement).toBe(browse)
			}
			expect(field.querySelector<HTMLElement>('.chip')?.innerText).toBe('HB-2057')
			await pressKeys('{ArrowDown}')
			await waitForCondition(
				'the first row takes the focus',
				() => panel.contains(document.activeElement),
				COMPONENT_WAIT,
			)
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(browse)
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('carries the text to the page of results, groups what matches, and keeps the page while the words change', async () => {
			const bar = requireValue(resolveSpecimen('Search and question bar').querySelector('input'))
			const figure = resolveSpecimen('Page of results')
			const spoken = requireValue(words.get(figure.id))
			const input = requireValue(figure.querySelector('input'))
			const heading = requireValue(figure.querySelector<HTMLElement>('h2'))
			expect(heading.innerText).toBe('Results for \u201CLisbon\u201D')
			expect(
				requireValue(figure.querySelector('[data-search-state] [role="status"]')).textContent,
			).toBe('4 results')

			bar.focus()
			await pressKeys('tern')
			await waitForCondition(
				'the results open',
				() => document.querySelector('#search-bar :popover-open') !== null,
			)
			await pressKeys('{ArrowUp}{Enter}')
			expect(document.activeElement).toBe(heading)
			expect(input.value).toBe('tern')
			expect(heading.innerText).toBe('Results for \u201Ctern\u201D')
			expect(spoken.at(-1)).toBe('2 results')
			expect(
				[...figure.querySelectorAll('section')]
					.filter((group) => group.checkVisibility())
					.map((group) => [
						readName(group),
						group.querySelector('[data-search-count]')?.textContent,
					]),
			).toStrictEqual([['Records', '2']])

			const row = page.elementLocator(figure).getByRole('button', { name: /^Tern Haulage/u })
			await row.click()
			expect(spoken.at(-1)).toBe('Open: Tern Haulage')
			expect(row.element().getAttribute('aria-current')).toBe('true')
			await waitForPaint()
			expect(
				readPaintedContrast(requireValue(row.element().querySelector('.small'))),
			).toBeGreaterThan(4.5)

			input.focus()
			await pressKeys('zzz{Enter}')
			expect(spoken.at(-1)).toBe('No results')
			expect(figure.innerText).toContain('No record, list, or action matches')
			await page.elementLocator(figure).getByRole('button', { name: 'Clear', exact: true }).click()
			expect(heading.innerText).toBe('All results')
			expect(spoken.at(-1)).toBe('9 results')
			expect(input.value).toBe('')
			expect(document.activeElement).toBe(input)
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			expect(document.documentElement.scrollWidth).toBe(390)
		})

		it('opens a search over the header from its icon, counts the records, and hands the focus back on Escape and Close', async () => {
			const figure = resolveSpecimen('Search from an icon')
			const spoken = requireValue(words.get(figure.id))
			const scope = page.elementLocator(figure)
			const input = requireValue(figure.querySelector('input'))
			const button = scope.getByRole('button', { name: 'Search', exact: true }).element()
			expect(readStyle(input, 'visibility')).toBe('hidden')
			await page.elementLocator(button).click()
			expect(document.activeElement).toBe(input)
			expect(readStyle(button, 'visibility')).toBe('hidden')
			for (const [query, sentence, tone] of [
				['hb-20', '3 records match hb-20.', 'success'],
				['skagen', '1 record matches skagen.', 'success'],
				['HB-9', 'No record matches HB-9.', 'warning'],
				['', 'Enter a code or a name.', 'danger'],
			] as const) {
				typeInput(input, query)
				await pressKeys('{Enter}')
				expect(spoken.at(-1)).toBe(sentence)
				expect(figure.querySelector(`[data-vn-tone="${tone}"]`)).not.toBeNull()
				expect(document.activeElement).toBe(input)
			}
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(button)
			await page.elementLocator(button).click()
			await scope.getByRole('button', { name: 'Close search', exact: true }).click()
			expect(document.activeElement).toBe(button)
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('counts the records of the chosen department in one joined group and counts again when the department changes', async () => {
			const figure = resolveSpecimen('Search in a department')
			const spoken = requireValue(words.get(figure.id))
			const group = requireValue(figure.querySelector('.input-group'))
			const select = requireValue(figure.querySelector('select'))
			const input = requireValue(figure.querySelector('input'))
			expect(
				new Set([...group.children].map((part) => part.getBoundingClientRect().top)).size,
			).toBe(1)
			for (const part of group.children)
				expect(part.getBoundingClientRect().height).toBe(group.getBoundingClientRect().height)
			await page.elementLocator(select).selectOptions('Billing')
			expect(spoken.at(-1)).toBe('2 records in Billing.')
			await page.elementLocator(input).fill('oslo')
			await pressKeys('{Enter}')
			expect(spoken.at(-1)).toBe('No record in Billing matches oslo.')
			expect(document.activeElement).toBe(input)
			await page.elementLocator(select).selectOptions('Dispatch')
			expect(spoken.at(-1)).toBe('2 records in Dispatch match oslo.')
			await page.elementLocator(select).selectOptions('All')
			expect(spoken.at(-1)).toBe('3 records match oslo.')
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
		})

		it('counts the trucks that answer every fact, and names and focuses the first fact it refuses', async () => {
			const figure = resolveSpecimen('Search by several facts')
			const spoken = requireValue(words.get(figure.id))
			const search = page
				.elementLocator(figure)
				.getByRole('button', { name: 'Search', exact: true })
			const [from, to] = [...figure.querySelectorAll('select')]
			const [date, pallets] = [...figure.querySelectorAll('input')]
			expect(
				[from, to, date, pallets].map((field) => requireValue(field).labels?.length),
			).toStrictEqual([1, 1, 1, 1])
			await search.click()
			expect(spoken.at(-1)).toBe('2 trucks have room for 12 pallets.')
			await page.elementLocator(requireValue(pallets)).fill('20')
			await search.click()
			expect(spoken.at(-1)).toBe('1 truck has room for 20 pallets.')
			await page.elementLocator(requireValue(pallets)).fill('33')
			await search.click()
			expect(spoken.at(-1)).toBe('No truck has room for 33 pallets.')
			const toFeedback = requireValue(figure.querySelector<HTMLElement>('[data-vn-feedback="to"]'))
			const dateFeedback = requireValue(
				figure.querySelector<HTMLElement>('[data-vn-feedback="date"]'),
			)
			const palletsFeedback = requireValue(
				figure.querySelector<HTMLElement>('[data-vn-feedback="pallets"]'),
			)
			await page.elementLocator(requireValue(pallets)).fill('40')
			await search.click()
			expect(palletsFeedback.textContent).toBe('Enter 1 to 33 pallets.')
			expect(document.activeElement).toBe(pallets)
			expect([
				pallets?.classList.contains('is-invalid'),
				pallets?.getAttribute('aria-invalid'),
			]).toStrictEqual([true, 'true'])
			await page.elementLocator(requireValue(date)).fill('')
			await search.click()
			expect(dateFeedback.textContent).toBe('Choose a pickup date.')
			expect(document.activeElement).toBe(date)
			expect([
				date?.classList.contains('is-invalid'),
				date?.getAttribute('aria-invalid'),
				pallets?.classList.contains('is-invalid'),
				pallets?.getAttribute('aria-invalid'),
			]).toStrictEqual([true, 'true', true, 'true'])
			await page.elementLocator(requireValue(to)).selectOptions('Oslo')
			await search.click()
			expect(toFeedback.textContent).toBe('Choose two different ports.')
			expect(document.activeElement).toBe(to)
			expect([
				to?.classList.contains('is-invalid'),
				to?.getAttribute('aria-invalid'),
			]).toStrictEqual([true, 'true'])
			// Unknown 1: a date written by a picker that fires change alone reaches the form document.
			await page.elementLocator(requireValue(to)).selectOptions('Bergen')
			await page.elementLocator(requireValue(pallets)).fill('12')
			requireValue(date).value = '2026-01-20'
			requireValue(date).dispatchEvent(new Event('change', { bubbles: true }))
			expect([
				date?.classList.contains('is-invalid'),
				date?.getAttribute('aria-invalid'),
			]).toStrictEqual([false, null])
			await search.click()
			expect(spoken.at(-1)).toBe('1 truck has room for 12 pallets.')
			await waitForPaint()
			expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			expect(document.documentElement.scrollWidth).toBe(390)

			await page.viewport(1280, 844)
			await waitForPaint()
			expect(
				new Set(
					[from, to, date, pallets].map((field) => requireValue(field).getBoundingClientRect().top),
				).size,
			).toBe(1)
		})

		it('fills the phone screen with one search, opens a record from the keyboard, and lists it as recent', async () => {
			const figure = resolveSpecimen('Search over a phone screen')
			const spoken = requireValue(words.get(figure.id))
			const button = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="modal"]'))
			const modal = requireValue(figure.querySelector<HTMLElement>('.modal'))
			const content = requireValue(modal.querySelector('.modal-content'))
			const input = requireValue(modal.querySelector('input'))
			await page.elementLocator(button).click()
			await waitForCondition(
				'the search opens',
				() => document.activeElement === input,
				COMPONENT_WAIT,
			)
			await waitForPaint()
			const screen = content.getBoundingClientRect()
			expect([screen.left, screen.top, screen.width, screen.height]).toStrictEqual([0, 0, 390, 844])
			expect(document.documentElement.scrollWidth).toBe(390)
			await pressKeys('2057')
			await waitForCondition(
				'the list narrows',
				() =>
					[...modal.querySelectorAll('[role="option"]')].filter((option) =>
						option.checkVisibility(),
					).length === 1,
			)
			await pressKeys('{Enter}')
			await waitForCondition(
				'the search closes',
				() => spoken.at(-1) === 'Open: HB-2057',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(button)
			await page.elementLocator(button).click()
			await waitForCondition(
				'the search opens again',
				() => document.activeElement === input,
				COMPONENT_WAIT,
			)
			expect(input.value).toBe('')
			const recent = page.elementLocator(modal).getByRole('group', { name: 'Recent' }).element()
			expect(
				[...recent.querySelectorAll('[role="option"]')].map((option) =>
					option.getAttribute('data-search-open'),
				),
			).toStrictEqual(['HB-2057'])
			await page.elementLocator(modal).getByRole('button', { name: 'Close', exact: true }).click()
			await waitForCondition(
				'the search closes again',
				() => document.activeElement === button,
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(readPaintedContrast(button)).toBeGreaterThan(4.5)
		})

		it('leads with the carrier the typed word starts, says what an empty search looked for, and goes back one step on each Escape', async () => {
			const { host, input, button } = await openPalette('search-bar-phone-screen')
			expect([...requireValue(host.querySelector('.modal-header')).children].map(readName)).toEqual(
				expect.arrayContaining(['Code or name', 'Close']),
			)
			expect([input.type, host.querySelectorAll('.btn-close').length]).toStrictEqual(['text', 1])
			const close = requireValue(host.querySelector('.btn-close')).getBoundingClientRect()
			expect(Math.min(close.width, close.height)).toBeGreaterThanOrEqual(44)
			expect(requireValue(host.querySelector('.modal-footer')).checkVisibility()).toBe(false)
			await pressKeys('tern')
			expect(readPalette(host).options).toStrictEqual(['HB-2057', 'Tern Haulage'])
			expect(readPalette(host).active).toBe('Tern Haulage')
			await pressKeys(' xq')
			await waitForCondition(
				'the empty search shows and speaks its words',
				() =>
					[...readPalette(host).rows, readPalette(host).spoken].join() ===
					'No record has those words.,No record has those words.',
				COMPONENT_WAIT,
			)
			await pressKeys('{Escape}')
			expect([input.value, host.checkVisibility()]).toStrictEqual(['', true])
			await pressKeys('{Escape}')
			await waitForCondition(
				'the second Escape closes the search',
				() => !host.checkVisibility() && document.activeElement === button,
				COMPONENT_WAIT,
			)
		})
	})

	it('carries no style attribute and only registry classes in the search bar section', () => {
		const template = document.createElement('template')
		template.innerHTML = markup
		expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
		expect(template.content.querySelectorAll('figure').length).toBeGreaterThan(0)
		const registry = new Set(collectNames(CLASS_NAMES))
		expect([...readClasses(template.content)].filter((name) => !registry.has(name))).toStrictEqual(
			[],
		)
	})

	it('changes no word on load and answers no control after destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.textContent
		const outside = [...host.querySelectorAll('figure:not(#search-bar-facts)')].map(
			(figure) => figure.textContent,
		)
		const search = new Search(host)
		try {
			expect(search.element).toBe(host)
			expect(search.destroyed).toBe(false)
			expect(
				[...host.querySelectorAll('figure:not(#search-bar-facts)')].map(
					(figure) => figure.textContent,
				),
			).toStrictEqual(outside)
			expect(
				[...host.querySelectorAll('[data-vn-feedback]')].map((feedback) => feedback.textContent),
			).toStrictEqual(['', '', ''])
			const close = requireValue(host.querySelector<HTMLElement>('.chip-remove'))
			search.destroy()
			search.destroy()
			expect(search.destroyed).toBe(true)
			expect(host.textContent).toBe(before)
			close.click()
			await waitForPaint()
			expect(host.textContent).toBe(before)
		} finally {
			search.destroy()
			host.remove()
		}
	})
})
