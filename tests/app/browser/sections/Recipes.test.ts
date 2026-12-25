import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	matchesColor,
	measureLuminance,
	parseCSSColor,
	pressKeys,
	readClasses,
	readContrast,
	readPixels,
	readStyle,
	readToken,
	render,
	sendFileDrag,
	typeInput,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Recipes, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/recipes.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	enterShowcaseRegion,
	matchesRingShadow,
	readRingWidth,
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

// Names the elements whose boxes hold through every state of a pattern. The open row's edge, the
// chip, and the input beside it change by contract, so their hosts stand for them.
const HELD = [
	'.card',
	'.card-body',
	'.card-footer',
	'.form-control:not(.tags-input)',
	'.list-group',
	'.list-group-item > span',
	'.level',
	'button:not(.list-group-item, .chip-remove)',
	'input[type="checkbox"]',
	'li',
	'time',
	'[data-recipes-state]:not(.badge)',
	'[role="status"]',
	'figcaption',
].join(', ')

describe('Recipes', () => {
	describe.each(LOOKS.slice(1))(
		'recipes paint in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			beforeEach(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await enterShowcaseRegion('Recipes')
				await applyPack(packed)
				await applyTheme(mode)
				await page.viewport(390, 844)
				await waitForPaint()
			})

			afterEach(async () => {
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			})

			it('reads each icon tile over 3:1 on its own tint and the footer-band card lighter than its page', () => {
				const tiles = [
					...resolveSpecimen('Icon tile').querySelectorAll<HTMLElement>('.rounded-3.fs-5'),
				]
				expect(tiles).toHaveLength(6)
				for (const tile of tiles) expect(readContrast(tile)).toBeGreaterThan(3)
				expect(
					new Set(tiles.slice(0, 5).map((tile) => readStyle(tile, 'background-color'))).size,
				).toBe(5)
				const figure = resolveSpecimen('Card with a footer band')
				const [ground, surface] = ['.bg-page', '.card'].map((selector) =>
					measureLuminance(
						requireValue(
							parseCSSColor(
								readStyle(requireValue(figure.querySelector(selector)), 'background-color'),
							),
						),
					),
				)
				expect(requireValue(surface)).toBeGreaterThan(requireValue(ground))
			})
		},
	)

	// A pattern behaves the same in every look, so its cases run in the first look alone.
	describe.each(LOOKS.slice(0, 1))(
		'recipes in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			const boxes = new Map<string, Set<string>>()
			const words = new Map<string, string[]>()
			const observers = new Set<MutationObserver>()

			// Records every box a figure lays out and every sentence its live line speaks, at rest and at
			// each change of the figure, so a case reads the phases that pass between its own steps.
			beforeEach(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await enterShowcaseRegion('Recipes')
				await applyPack(packed)
				await applyTheme(mode)
				await page.viewport(390, 844)
				await waitForPaint()
				boxes.clear()
				words.clear()
				for (const figure of document.querySelectorAll<HTMLElement>('#recipes figure')) {
					const held = [...figure.querySelectorAll(HELD)]
					const line = figure.querySelector('[role="status"]')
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

			it('moves the active class and aria-current to the pressed row and holds every row in place', async () => {
				const figure = resolveSpecimen('Row list')
				const rows = [...figure.querySelectorAll('button')]
				expect(rows.map((row) => row.getAttribute('aria-current'))).toStrictEqual([
					'true',
					null,
					null,
				])
				for (const [index, detail] of [
					[2, 'HB-2063 reaches Bergen on 2027-01-19.'],
					[1, 'HB-2057 reaches Lisbon on 2027-01-16.'],
				] as const) {
					requireValue(rows[index]).focus()
					await pressKeys('{Enter}')
					expect(rows.map((row) => row.classList.contains('active'))).toStrictEqual(
						rows.map((_, position) => position === index),
					)
					expect(rows.map((row) => row.getAttribute('aria-current') === 'true')).toStrictEqual(
						rows.map((_, position) => position === index),
					)
					expect(document.activeElement).toBe(rows[index])
					await waitForPaint()
					expect(readContrast(requireValue(rows[index]?.querySelector('.small')))).toBeGreaterThan(
						4.5,
					)
					expect(words.get(figure.id)?.at(-1)).toBe(detail)
				}
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('rings the compound field only while its input holds focus, and removes and replaces the open parcel with no change of its box', async () => {
				const figure = resolveSpecimen('Compound field')
				const box = requireValue(figure.querySelector<HTMLElement>('.tags'))
				const input = requireValue(box.querySelector('input'))
				await waitForPaint()
				const border = readStyle(box, 'border-top-color')
				expect(readStyle(box, 'box-shadow')).toBe('none')

				input.focus()
				await waitForPaint()
				expect(matchesRingShadow(readStyle(box, 'box-shadow'), box)).toBe(true)
				expect(
					matchesColor(
						readStyle(box, 'border-top-color'),
						readToken(box, '--vn-form-focus-border'),
					),
				).toBe(true)
				expect(readStyle(input, 'box-shadow')).toBe('none')
				expect(readStyle(input, 'outline-style')).toBe('none')

				await pressKeys('{Backspace}')
				expect(box.querySelector('.chip')).toBeNull()
				await clickAccessible('button', 'Add')
				expect(words.get(figure.id)?.at(-1)).toBe('Open a parcel first.')

				await clickAccessible('button', 'HB-2057')
				expect(box.querySelectorAll('.chip')).toHaveLength(1)
				await clickAccessible('button', 'HB-2063')
				expect([...box.querySelectorAll('.chip')].map((chip) => chip.textContent)).toStrictEqual([
					'HB-2063',
				])
				expect(document.activeElement).toBe(input)

				// The remove button leaves the Tab order to Backspace, so a pointer presses it by its name.
				await page.getByRole('button', { name: 'Remove HB-2063', exact: true }).click()
				expect(box.querySelector('.chip')).toBeNull()
				expect(document.activeElement).toBe(input)
				await waitForPaint()
				expect(matchesRingShadow(readStyle(box, 'box-shadow'), box)).toBe(true)

				await clickAccessible('button', 'HB-2041')
				await pressKeys('Seal checked')
				await pressKeys('{Backspace}')
				expect(input.value).toBe('Seal checke')
				expect(box.querySelectorAll('.chip')).toHaveLength(1)
				await clickAccessible('button', 'Add')
				expect(words.get(figure.id)?.at(-1)).toBe('Added to HB-2041.')
				expect(input.value).toBe('')

				requireValue(figure.querySelector<HTMLElement>('[type="submit"]')).focus()
				await waitForPaint()
				expect(readStyle(box, 'box-shadow')).toBe('none')
				expect(matchesColor(readStyle(box, 'border-top-color'), border)).toBe(true)
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('tints the whole page under a file drag and reports each batch in one line that holds its box', async () => {
				const figure = resolveSpecimen('Page-wide drop')
				const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-intake]'))
				const input = requireValue(host.querySelector('input'))
				const line = requireValue(host.querySelector<HTMLElement>('[data-recipes-state]'))
				const rest = readStyle(host, 'background-color')
				expect(readStyle(host, 'outline-style')).toBe('none')
				expect(readStyle(line, 'background-color')).toBe('rgba(0, 0, 0, 0)')
				await sendFileDrag('dragEnter', 'heading', 'Papers for HB-2041', ['over.txt'])
				try {
					await sendFileDrag('dragOver', 'heading', 'Papers for HB-2041', ['over.txt'])
					await waitForCondition('the page reads the drag', () => host.matches('[data-vn-over]'))
					await waitForPaint()
					expect(
						matchesColor(
							readStyle(host, 'background-color'),
							readToken(host, '--bs-primary-bg-subtle'),
						),
					).toBe(true)
				} finally {
					await sendFileDrag('dragCancel', 'heading', 'Papers for HB-2041', ['over.txt'])
				}
				await waitForCondition('the drag leaves the page', () => !host.matches('[data-vn-over]'))
				await waitForPaint()
				expect(readStyle(host, 'background-color')).toBe(rest)

				const presses: Event[] = []
				input.addEventListener('click', (event) => {
					event.preventDefault()
					presses.push(event)
				})
				await clickAccessible('button', 'Browse')
				expect(presses).toHaveLength(1)
				dispatchIntakeSelection(input, [new File(['a'], 'rate-sheet.txt', { type: 'text/plain' })])
				await waitForPaint()
				expect(words.get(figure.id)?.at(-1)).toBe('Added rate-sheet.txt. 1 held on this page.')
				expect(line.classList.contains('bg-success-subtle')).toBe(true)
				for (const [files, text] of [
					[
						[new File(['a'], 'route.zip', { type: 'application/zip' })],
						'Refused. route.zip must be PDF, PNG, JPEG, or plain text.',
					],
					[
						[
							new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'dock-photo.png', {
								type: 'image/png',
							}),
						],
						'Refused. dock-photo.png exceeds 5 MiB.',
					],
					[
						Array.from(
							{ length: 6 },
							(_, index) => new File(['a'], `page-${index}.txt`, { type: 'text/plain' }),
						),
						'Refused. Choose up to 5 files per batch.',
					],
				] as const) {
					dispatchFilesDrop(host, files)
					await waitForPaint()
					expect(words.get(figure.id)?.at(-1)).toBe(text)
					expect(line.classList.contains('bg-danger-subtle')).toBe(true)
					expect(readContrast(requireValue(line.lastElementChild))).toBeGreaterThan(4.5)
				}
				dispatchFilesDrop(requireValue(figure.querySelector<HTMLElement>('h2')), [
					new File(['a'], 'seal.txt', { type: 'text/plain' }),
					new File(['b'], 'route.txt', { type: 'text/plain' }),
				])
				await waitForPaint()
				expect(words.get(figure.id)?.at(-1)).toBe('Added 2 files. 3 held on this page.')
				// An unreadable restriction refuses the batch the way an unreadable drop entry does.
				input.accept = 'text/*'
				dispatchFilesDrop(host, [new File(['a'], 'seal.txt', { type: 'text/plain' })])
				await waitForPaint()
				expect(words.get(figure.id)?.at(-1)).toBe('Refused. An entry could not be read as a file.')
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('rings the wide table region under keyboard focus, scrolls it with the arrow keys, and holds the page still', async () => {
				const figure = resolveSpecimen('Wide table')
				const region = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
				expect(
					page
						.getByRole('region', { name: 'Carrier invoices due in January 2027', exact: true })
						.elements(),
				).toStrictEqual([region])
				expect(requireValue(region.querySelector('table')).offsetWidth).toBeGreaterThan(390)
				expect(readStyle(region, 'box-shadow')).toBe('none')
				expect(readStyle(region, 'outline-style')).toBe('none')
				region.scrollIntoView({ behavior: 'instant', block: 'center' })
				requireValue(resolveSpecimen('Page-wide drop').querySelector<HTMLElement>('button')).focus({
					preventScroll: true,
				})
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(region)
				await waitForPaint()
				expect(readStyle(region, 'outline-style')).toBe('solid')
				expect(readPixels(region, 'outline-width')).toBe(readRingWidth(region))
				expect(
					matchesColor(
						readStyle(region, 'outline-color'),
						readToken(region, '--bs-focus-ring-color'),
					),
				).toBe(true)
				const top = scrollY
				await pressKeys('{ArrowRight}')
				await waitForCondition(
					'the table scrolls sideways',
					() => region.scrollLeft > 0,
					COMPONENT_WAIT,
				)
				expect([scrollX, scrollY]).toStrictEqual([0, top])
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				region.blur()
				await waitForPaint()
				expect(readStyle(region, 'outline-style')).toBe('none')
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('speaks one word for each phase and one sentence for each ending, and moves nothing through a done, a stopped, and a failed check', async () => {
				const figure = resolveSpecimen('Working line')
				const spoken = requireValue(words.get(figure.id))
				const run = requireValue(figure.querySelector<HTMLElement>('[data-recipes-run]'))
				const badges = [...figure.querySelectorAll<HTMLElement>('.badge')]
				const count = requireValue(figure.querySelector('[data-recipes-count]'))
				const time = requireValue(figure.querySelector('time'))
				expect(count.closest('[role="status"]')).toBeNull()
				expect(time.closest('[role="status"]')).toBeNull()

				await clickAccessible('button', 'Run')
				expect(run.innerText).toBe('Stop')
				expect(figure.querySelectorAll('.spinner-border-sm')).toHaveLength(1)
				expect(badges.map((badge) => badge.textContent)).toStrictEqual([
					'Working',
					'Waiting',
					'Waiting',
					'Waiting',
				])
				await waitForCondition('the check ends', () => run.innerText === 'Run', {
					budget: 5000,
				})
				expect(spoken.splice(0)).toStrictEqual([
					'Reading',
					'Matching',
					'Comparing',
					'Totaling',
					'Done. 12 checks passed.',
				])
				expect(count.textContent).toBe('12 of 12')
				expect(time.textContent).toBe('0:02')
				expect(badges.map((badge) => badge.textContent)).toStrictEqual([
					'Done',
					'Done',
					'Done',
					'Done',
				])
				expect(figure.querySelectorAll('.spinner-border')).toHaveLength(0)
				expect(figure.querySelectorAll('.status-dot-success')).toHaveLength(5)
				expect(document.activeElement).toBe(run)

				await clickAccessible('button', 'Run')
				await waitForCondition(
					'the second step starts',
					() => spoken.at(-1) === 'Matching',
					COMPONENT_WAIT,
				)
				await clickAccessible('button', 'Stop')
				expect(spoken.splice(0)).toStrictEqual([
					'Reading',
					'Matching',
					expect.stringMatching(/^Stopped\. [7-9] checks not run\.$/u),
				])
				expect(badges.map((badge) => badge.textContent)).toStrictEqual([
					'Done',
					'Stopped',
					'Skipped',
					'Skipped',
				])

				await clickAccessible('switch', 'Include an invoice with no rate')
				await clickAccessible('button', 'Run')
				await waitForCondition('the check fails', () => run.innerText === 'Run', {
					budget: 5000,
				})
				expect(spoken.splice(0)).toStrictEqual([
					'Reading',
					'Matching',
					'Comparing',
					'Failed. INV-3084 has no rate.',
				])
				expect(badges.map((badge) => badge.textContent)).toStrictEqual([
					'Done',
					'Done',
					'Failed',
					'Skipped',
				])
				await waitForPaint()
				for (const badge of badges) expect(readContrast(badge)).toBeGreaterThan(4.5)
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('holds the save button through Saving, writes a receipt with Undo, and gives the reason of a refused rate in the same line', async () => {
				const figure = resolveSpecimen('Button to receipt')
				const spoken = requireValue(words.get(figure.id))
				const input = requireValue(figure.querySelector('input'))
				const save = requireValue(figure.querySelector<HTMLElement>('[type="submit"]'))
				const undo = requireValue(figure.querySelector<HTMLElement>('[data-recipes-undo]'))
				expect(readStyle(undo, 'visibility')).toBe('hidden')
				typeInput(input, '151.5')
				const press = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
				await press.click()
				expect(save.innerText.trim()).toBe('Saving')
				expect(save.getAttribute('aria-disabled')).toBe('true')
				await waitForCondition(
					'the rate is saved',
					() => save.innerText.trim() === 'Save',
					COMPONENT_WAIT,
				)
				expect(spoken.at(-1)).toMatch(/^Saved 151\.50 at \d\d:\d\d\.$/u)
				expect(input.value).toBe('151.50')

				await clickAccessible('button', 'Undo')
				expect(input.value).toBe('148.00')
				expect(spoken.at(-1)).toBe('Undone. The rate is 148.00.')
				expect(document.activeElement).toBe(save)
				expect(readStyle(undo, 'visibility')).toBe('hidden')

				for (const [value, text] of [
					['212', 'Not saved. The limit is 200.00.'],
					['', 'Not saved. Enter a rate.'],
				] as const) {
					typeInput(input, value)
					await press.click()
					await waitForCondition(
						'the rate is refused',
						() => spoken.at(-1) === text,
						COMPONENT_WAIT,
					)
					expect(save.getAttribute('aria-disabled')).toBe('false')
					expect(input.getAttribute('aria-invalid')).toBe('true')
					expect(readStyle(undo, 'visibility')).toBe('hidden')
				}
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('states the count held after each accepted batch, so the same file added a second time changes the status and no box', async () => {
				const figure = resolveSpecimen('Page-wide drop')
				const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-intake]'))
				const input = requireValue(host.querySelector('input'))
				const line = requireValue(host.querySelector<HTMLElement>('[data-recipes-state]'))
				const sheet = new File(['a'], 'rate-sheet.txt', { type: 'text/plain' })
				const shown: string[] = []
				dispatchIntakeSelection(input, [sheet])
				await waitForPaint()
				shown.push(line.innerText.trim())
				dispatchFilesDrop(host, [sheet])
				await waitForPaint()
				shown.push(line.innerText.trim())
				expect(shown).toStrictEqual([
					'Added rate-sheet.txt. 1 held on this page.',
					'Added rate-sheet.txt. 2 held on this page.',
				])
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('saves a decimal rate with at most two decimal places and refuses every other text with a reason, in a line that holds its box', async () => {
				const figure = resolveSpecimen('Button to receipt')
				const spoken = requireValue(words.get(figure.id))
				const input = requireValue(figure.querySelector('input'))
				const save = requireValue(figure.querySelector<HTMLElement>('[type="submit"]'))
				const press = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
				const outcomes: Array<readonly [string, string | undefined, string]> = []
				const typed = ['0x10', '0.001', '199.999', '1e2', 'forty', '0.00', '199.99', '150', '.5']
				for (const text of typed) {
					typeInput(input, text)
					await press.click()
					await waitForCondition(
						`the save of ${text} settles`,
						() => save.getAttribute('aria-disabled') === 'false',
						COMPONENT_WAIT,
					)
					outcomes.push([text, spoken.at(-1)?.replace(/ at .+$/u, ''), input.value])
				}
				expect(outcomes).toStrictEqual([
					['0x10', 'Not saved. Enter it as 148.50.', '0x10'],
					['0.001', 'Not saved. Enter it as 148.50.', '0.001'],
					['199.999', 'Not saved. Enter it as 148.50.', '199.999'],
					['1e2', 'Not saved. Enter it as 148.50.', '1e2'],
					['forty', 'Not saved. Enter it as 148.50.', 'forty'],
					['0.00', 'Not saved. Enter a rate.', '0.00'],
					['199.99', 'Saved 199.99', '199.99'],
					['150', 'Saved 150.00', '150.00'],
					['.5', 'Saved 0.50', '0.50'],
				])
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			}, 30_000)

			it('counts from no badge through 9, 10, and 99+ and moves neither the button nor what stands beside it', async () => {
				const figure = resolveSpecimen('Count beside a button')
				const read = requireValue(figure.querySelector<HTMLElement>('[data-recipes-read]'))
				const badge = requireValue(figure.querySelector<HTMLElement>('.badge'))
				expect(readStyle(badge, 'visibility')).toBe('hidden')
				expect(page.getByRole('button', { name: 'Mark read', exact: true }).elements()).toEqual([
					read,
				])
				const next = requireValue(figure.querySelector<HTMLElement>('[data-recipes-add="1"]'))
				const tens = requireValue(figure.querySelector<HTMLElement>('[data-recipes-add="10"]'))
				const presses = [
					...Array.from({ length: 10 }, () => next),
					...Array.from({ length: 9 }, () => tens),
				]
				const counts: string[] = []
				for (const press of presses) {
					press.focus()
					await pressKeys('{Enter}')
					counts.push(requireValue(badge.firstElementChild?.textContent))
					expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(
						next.getBoundingClientRect().left,
					)
				}
				expect(counts.slice(0, 10)).toStrictEqual([
					'1',
					'2',
					'3',
					'4',
					'5',
					'6',
					'7',
					'8',
					'9',
					'10',
				])
				expect(counts.slice(-2)).toStrictEqual(['90', '99+'])
				expect(
					page
						.getByRole('button', { name: 'Mark read 99+ unread notices', exact: true })
						.elements(),
				).toEqual([read])
				await clickAccessible('button', 'Mark read 99+ unread notices')
				expect(readStyle(badge, 'visibility')).toBe('hidden')
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('draws one square tile for each of the five roles from its own subtle tint, border, and emphasis ink', () => {
				const figure = resolveSpecimen('Icon tile')
				const tiles = [...figure.querySelectorAll<HTMLElement>('.rounded-3.fs-5')]
				expect(tiles).toHaveLength(6)
				for (const [index, role] of [
					'primary',
					'success',
					'warning',
					'danger',
					'purple',
					'primary',
				].entries()) {
					const tile = requireValue(tiles[index])
					expect(tile.classList.contains(`bg-${role}-subtle`)).toBe(true)
					expect(tile.classList.contains(`border-${role}-subtle`)).toBe(true)
					expect(tile.classList.contains(`text-${role}-emphasis`)).toBe(true)
					expect(tile.getAttribute('aria-hidden')).toBe('true')
					expect(tile.offsetWidth).toBe(tile.offsetHeight)
					expect(tile.offsetWidth).toBe(tiles[0]?.offsetWidth)
					expect(readContrast(tile)).toBeGreaterThan(3)
					expect(tile.nextElementSibling?.textContent.trim()).not.toBe('')
				}
				expect(
					new Set(tiles.slice(0, 5).map((tile) => readStyle(tile, 'background-color'))).size,
				).toBe(5)
			})

			it('stands the footer-band card lighter than its page and stacks its closing actions with the primary first', async () => {
				const figure = resolveSpecimen('Card with a footer band')
				const frame = requireValue(figure.querySelector('.bg-page'))
				const card = requireValue(figure.querySelector('.card'))
				const [ground, surface] = [frame, card].map((node) =>
					measureLuminance(requireValue(parseCSSColor(readStyle(node, 'background-color')))),
				)
				expect(requireValue(surface)).toBeGreaterThan(requireValue(ground))
				const footer = requireValue(figure.querySelector('.card-footer'))
				const [approve, back] = [...footer.querySelectorAll('button')].map((button) =>
					button.getBoundingClientRect(),
				)
				expect(approve?.width).toBe(back?.width)
				expect(approve?.width).toBe(
					requireValue(footer.querySelector('[role="status"]')).getBoundingClientRect().width,
				)
				expect(approve?.bottom).toBeLessThan(requireValue(back).top)
				expect(footer.querySelectorAll('.btn-primary')).toHaveLength(1)
				await clickAccessible('button', 'Return')
				expect(words.get(figure.id)).toStrictEqual(['Returned to Tern Haulage.'])
				await clickAccessible('button', 'Approve')
				expect(words.get(figure.id)?.at(-1)).toBe('Approved for payment.')
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('keeps the block box while it loads, fills, and fails, and hands the focus of Retry to the button that stays', async () => {
				const figure = resolveSpecimen('Loading block and failed block')
				const block = requireValue(figure.querySelector<HTMLElement>('[role="region"]'))
				const load = requireValue(figure.querySelector<HTMLElement>('[data-recipes-load]'))
				const height = block.getBoundingClientRect().height
				expect(block.innerText).toContain('Northline Freight')

				await clickAccessible('switch', 'Take the server offline')
				await clickAccessible('button', 'Reload')
				expect(block.getAttribute('aria-busy')).toBe('true')
				expect(block.innerText.trim()).toBe('Loading the carrier rates.')
				await waitForCondition(
					'the block fails',
					() => block.getAttribute('aria-busy') === 'false',
					COMPONENT_WAIT,
				)
				const alert = requireValue(block.querySelector('[role="alert"]'))
				expect(block.innerText).toContain('The rate server is offline.')
				expect(block.innerText).not.toContain('Northline Freight')
				await waitForPaint()
				expect(readContrast(alert)).toBeGreaterThan(4.5)

				await clickAccessible('switch', 'Take the server offline')
				await clickAccessible('button', 'Retry')
				expect(block.getAttribute('aria-busy')).toBe('true')
				expect(document.activeElement).toBe(load)
				await waitForCondition(
					'the block fills',
					() => block.getAttribute('aria-busy') === 'false',
					COMPONENT_WAIT,
				)
				expect(block.innerText).toContain('Northline Freight')
				expect(document.activeElement).toBe(load)
				expect(block.getBoundingClientRect().height).toBe(height)
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
				// Control: a block without its reservation shrinks to the filled pane, and the record reads it.
				requireValue(block.querySelector('.level')).classList.remove('level')
				await waitForPaint()
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(2)
			})

			it('names every save state in words, glyph, and tint beside the heading and moves nothing', async () => {
				const figure = resolveSpecimen('Save state in words')
				const line = requireValue(figure.querySelector<HTMLElement>('[data-recipes-state]'))
				const input = requireValue(figure.querySelector('input'))
				const spoken = requireValue(words.get(figure.id))
				expect(line.innerText.trim()).toBe('Saved at 09:40')
				await clickAccessible('button', 'Depot')
				expect(input.value).toBe('Depot 2, Lisbon')
				const save = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
				await save.click()
				await waitForCondition('the address is saved', () => spoken.length === 3, COMPONENT_WAIT)
				typeInput(input, '')
				await save.click()
				await waitForCondition('the address is refused', () => spoken.length === 6, COMPONENT_WAIT)
				expect(spoken).toStrictEqual([
					'Unsaved changes',
					'Saving',
					expect.stringMatching(/^Saved at \d\d:\d\d$/u),
					'Unsaved changes',
					'Saving',
					'Not saved. Enter an address.',
				])
				await waitForPaint()
				expect(line.classList.contains('bg-danger-subtle')).toBe(true)
				expect(line.firstElementChild?.classList.contains('status-dot-danger')).toBe(true)
				expect(readContrast(line)).toBeGreaterThan(4.5)
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)
			})

			it('stacks the phone actions at 40 px or more under sm, in one row from sm, and at the stock height from md', async () => {
				const figure = resolveSpecimen('Phone actions')
				const group = requireValue(figure.querySelector('[role="group"]'))
				const actions = [...group.querySelectorAll('button')]
				expect(actions[0]?.classList.contains('btn-primary')).toBe(true)
				expect(actions.map((action) => action.getBoundingClientRect().width)).toStrictEqual(
					actions.map(() => group.getBoundingClientRect().width),
				)
				for (const action of actions)
					expect(action.getBoundingClientRect().height).toBeGreaterThanOrEqual(40)
				const tops = actions.map((action) => action.getBoundingClientRect().top)
				expect(tops).toStrictEqual([...new Set(tops)].sort((first, second) => first - second))
				await clickAccessible('button', 'Hold')
				expect(words.get(figure.id)).toStrictEqual(['Held at the dock.'])
				expect([...requireValue(boxes.get(figure.id))]).toHaveLength(1)

				await page.viewport(576, 844)
				await waitForPaint()
				expect(new Set(actions.map((action) => action.getBoundingClientRect().top)).size).toBe(1)
				await page.viewport(768, 844)
				await waitForPaint()
				const stock = render('<button type="button" class="btn btn-body">Hold</button>')
				try {
					for (const action of actions)
						expect(action.getBoundingClientRect().height).toBe(
							stock.firstElementChild?.getBoundingClientRect().height,
						)
				} finally {
					stock.remove()
				}
			})
		},
	)

	it('carries no style attribute and only registry classes in the recipes section', () => {
		const template = document.createElement('template')
		template.innerHTML = markup
		expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
		expect(template.content.querySelectorAll('figure')).toHaveLength(12)
		const registry = new Set(collectNames(CLASS_NAMES))
		expect([...readClasses(template.content)].filter((name) => !registry.has(name))).toStrictEqual(
			[],
		)
	})

	it('starts nothing until a press and stops the recipes work in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const recipes = new Recipes(host)
		try {
			expect(recipes.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const run = requireValue(host.querySelector<HTMLElement>('[data-recipes-run]'))
			const count = requireValue(host.querySelector<HTMLElement>('[data-recipes-count]'))
			run.click()
			await waitForCondition('the check counts', () => count.dataset.recipesCount === '1')
			recipes.destroy()
			recipes.destroy()
			expect(recipes.destroyed).toBe(true)
			const held = count.dataset.recipesCount
			run.click()
			await waitForPaint()
			expect(count.dataset.recipesCount).toBe(held)
		} finally {
			recipes.destroy()
			host.remove()
		}
	})
})
