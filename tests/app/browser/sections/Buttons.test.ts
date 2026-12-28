import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	driveHold,
	measureContrast,
	parseCSSColor,
	pressKeys,
	readClasses,
	readRing,
	readStyle,
	releasePointer,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Buttons, collectNames } from '@app/browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import toolbars from '../../../../app/browser/sections/button-group.html?raw'
import markup from '../../../../app/browser/sections/buttons.html?raw'
import closers from '../../../../app/browser/sections/close-button.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectTextSubjects,
	enterShowcaseRegion,
	readPaintedContrast,
	readLineBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every press.
const HELD = '.card, .card-body, .card-footer, button, [role="status"], figcaption'
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
// The specimens that answer a press, or show a size or a shape, by section and caption title.
const SPECIMENS = [
	['Buttons', 'Input elements as buttons'],
	['Buttons', 'Size scale'],
	['Buttons', 'Pill, square, and offer'],
	['Buttons', 'Button that fills'],
	['Buttons', 'Follow, like, and save'],
	['Buttons', 'Sign in, follow, and share'],
	['Buttons', 'Hold to delete'],
	['Button group', 'Toolbar with arrow keys'],
	['Button group', 'Native arrow keys and a menu'],
	['Close button', 'Word, key, and dark disc'],
] as const

describe('Buttons', () => {
	describe('phone actions at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Buttons')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Phone actions')
			const held = [...figure.querySelectorAll(HELD)]
			const line = figure.querySelector('[role="status"]')
			const observer = new MutationObserver((records) => {
				const origin = figure.getBoundingClientRect()
				boxes.add(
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
					words.push(line?.textContent ?? '')
			})
			observer.observe(figure, { attributes: true, childList: true, subtree: true })
			observers.add(observer)
			figure.setAttribute('data-observed', '')
			await waitForPaint()
		}, 60_000)

		afterEach(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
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
			expect(words).toStrictEqual(['Held at the dock.'])
			expect([...boxes]).toHaveLength(1)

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
		}, 60_000)
	})

	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const boxes = new Map<string, Set<string>>()
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// One mount serves every case of a look: each case drives its own figure and reads its own log.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Buttons')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			for (const [region, title] of SPECIMENS) {
				await enterShowcaseRegion(region)
				await waitForPaint()
				const figure = resolveSpecimen(title)
				const held = [
					...figure.querySelectorAll(
						'.card, .card-body, .card-body > *, .btn, input, img, .level, [role="status"], figcaption',
					),
				]
				const line = figure.querySelector('[role="status"]')
				const shapes = new Set<string>()
				const spoken: string[] = []
				boxes.set(title, shapes)
				words.set(title, spoken)
				const observer = new MutationObserver((records) => {
					const origin = figure.getBoundingClientRect()
					// A figure in a section that is not shown lays out no box.
					if (origin.width > 0 && innerWidth === 390)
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
				await waitForPaint()
			}
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the %s specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, one primary action at most, and its text over 4.5:1',
			async (region, title) => {
				await enterShowcaseRegion(region)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					expect(readLineBoxes(frame).filter((box) => box.right > edge)).toStrictEqual([])
					// Blocks of one row stand side by side, so the gap between them runs along the row.
					const blocks = [...figure.querySelectorAll('.card-body, form')].flatMap((body) =>
						[...body.children]
							.map((block) => block.getBoundingClientRect())
							.map((box, index, all) => {
								const next = all[index + 1]
								return next ? Math.max(next.top - box.bottom, next.left - box.right) : Infinity
							}),
					)
					expect(blocks.length).toBeGreaterThan(0)
					expect(blocks.filter((space) => space < 4)).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				// The shared text sweep leaves the body of a specimen card out, so the case reads every
				// painted element there that holds a text of its own. WCAG 1.4.3 exempts a disabled control.
				const painted = [...figure.querySelectorAll('.card-body *')].filter(
					(element) =>
						element.checkVisibility() &&
						element.closest('.visually-hidden, :disabled') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(painted.length).toBeGreaterThan(0)
				expect(
					[...collectTextSubjects(figure), ...painted]
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
				// A faint ink planted in the body fails this reading.
				const ink = requireValue(painted[0])
				ink.classList.add('opacity-25')
				expect(painted.filter((element) => readPaintedContrast(element) < 4.5)).toContain(ink)
				ink.classList.remove('opacity-25')
			},
			60_000,
		)

		it('saves, fills, and resets a count through input elements that match the button boxes, and prints through a named picture', async () => {
			await enterShowcaseRegion('Buttons')
			const figure = resolveSpecimen('Input elements as buttons')
			const field = requireValue(figure.querySelector<HTMLInputElement>('input[type="number"]'))
			const feedback = requireValue(
				figure.querySelector<HTMLElement>('[data-vn-feedback="pallets"]'),
			)
			const message = requireValue(feedback.querySelector<HTMLElement>('[data-form-feedback]'))
			const [save, reset, fill, print] = ['submit', 'reset', 'button', 'image'].map((type) =>
				requireValue(figure.querySelector<HTMLInputElement>(`input[type="${type}"]`)),
			)
			if (!save || !reset || !fill || !print) throw new Error('Missing input button')
			const stock = render('<button type="button" class="btn btn-body">Save</button>')
			const height = stock.firstElementChild?.getBoundingClientRect().height
			stock.remove()
			expect(
				[save, reset, fill, print].map((input) => input.getBoundingClientRect().height),
			).toStrictEqual([height, height, height, height])
			fill.focus()
			await pressKeys('{Enter}')
			expect(field.value).toBe('24')
			expect(document.activeElement).toBe(fill)
			reset.focus()
			await pressKeys('{Enter}')
			expect(field.value).toBe('12')
			field.focus()
			field.select()
			await pressKeys('30{Enter}')
			expect([
				field.getAttribute('aria-invalid'),
				field.matches('.is-invalid'),
				message.hidden,
				message.textContent,
				field.getAttribute('aria-describedby')?.split(' ').includes(message.id) ?? false,
				document.activeElement === field,
			]).toStrictEqual(['true', true, false, 'Enter 1 to 24 pallets.', true, true])
			expect(readPaintedContrast(feedback)).toBeGreaterThanOrEqual(4.5)
			await userEvent.click(fill)
			expect([
				field.value,
				field.hasAttribute('aria-invalid'),
				field.matches('.is-invalid'),
				message.hidden,
			]).toStrictEqual(['24', false, false, true])
			field.focus()
			field.select()
			await pressKeys('18{Enter}')
			expect([field.hasAttribute('aria-invalid'), field.matches('.is-invalid')]).toStrictEqual([
				false,
				false,
			])
			expect(
				page.elementLocator(figure).getByRole('button', { name: 'Print', exact: true }).element(),
			).toBe(print)
			save.focus()
			await pressKeys('{Tab}{Tab}{Tab}')
			expect(document.activeElement).toBe(print)
			expect(readRing(print)).toBeDefined()
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(print)
			// A printed label leaves the saved value where it stands.
			await userEvent.click(fill)
			await userEvent.click(print)
			await userEvent.click(reset)
			expect(field.value).toBe('18')
			await waitForPaint()
			expect(words.get('Input elements as buttons')).toStrictEqual([
				'Filled to 24 pallets.',
				'Reset to 12 pallets.',
				'Filled to 24 pallets.',
				'Saved 18 pallets.',
				'Label sent for 18 pallets.',
				'Filled to 24 pallets.',
				'Label sent for 24 pallets.',
				'Reset to 18 pallets.',
			])
			expect([...requireValue(boxes.get('Input elements as buttons'))]).toHaveLength(1)
		}, 60_000)

		it('stands the five sizes in one row, rounds the pill to its half height, squares the glyph button at the stock height, and names its offer', async () => {
			await enterShowcaseRegion('Buttons')
			const sizes = [...resolveSpecimen('Size scale').querySelectorAll('.card-body .btn')].map(
				(button) => button.getBoundingClientRect(),
			)
			expect(sizes.map(({ height }) => height)).toStrictEqual([24, 31, 38, 48, 58])
			// One row: every button crosses the middle of the tallest.
			const middle = requireValue(sizes[4]).top + 29
			expect(sizes.every((box) => box.top < middle && box.bottom > middle)).toBe(true)
			const figure = resolveSpecimen('Pill, square, and offer')
			const pill = requireValue(figure.querySelector('.rounded-pill:not(.badge)'))
			expect(Number.parseFloat(readStyle(pill, 'border-top-left-radius'))).toBeGreaterThanOrEqual(
				pill.getBoundingClientRect().height / 2,
			)
			const square = requireValue(figure.querySelector<HTMLElement>('[aria-label="Add"]'))
			expect(square.title).toBe('Add')
			expect([
				square.getBoundingClientRect().width,
				square.getBoundingClientRect().height,
			]).toStrictEqual([38, 38])
			const offer = requireValue(figure.querySelector<HTMLElement>('.btn:has(.badge)'))
			expect(offer.innerText.replaceAll(/\s+/gu, ' ').trim()).toBe('Insure 10% off')
			const primary = requireValue(figure.querySelector('.btn-primary'))
			const line = requireValue(
				document.getElementById(requireValue(primary.getAttribute('aria-describedby'))),
			)
			expect(line.className).toContain('small text-body-secondary')
			expect(line.getBoundingClientRect().top).toBeGreaterThan(
				primary.getBoundingClientRect().bottom,
			)
		}, 60_000)

		it('fills the upload button by quarters, says each share, stops on the second press, and keeps a loading button in its box', async () => {
			await enterShowcaseRegion('Buttons')
			const figure = resolveSpecimen('Button that fills')
			const spoken = requireValue(words.get('Button that fills'))
			const [upload, save] = [...figure.querySelectorAll('button')]
			if (!upload || !save) throw new Error('Missing progress button')
			const bar = requireValue(upload.querySelector('.progress-bar'))
			expect([upload.innerText.trim(), bar.getBoundingClientRect().width]).toStrictEqual([
				'Upload',
				0,
			])
			upload.focus()
			await pressKeys('{Enter}')
			expect(upload.getAttribute('aria-busy')).toBe('true')
			expect(upload.innerText.trim()).toBe('Stop')
			await waitForCondition(
				'the half share is said',
				() => spoken.includes('50% uploaded.'),
				COMPONENT_WAIT,
			)
			// A busy button that still takes a press reads at full strength over its fill.
			expect(readStyle(upload, 'opacity')).toBe('1')
			// The bar lies beside the word, not under it in the tree, so its fill is read by itself.
			expect(
				measureContrast(
					requireValue(
						parseCSSColor(
							readStyle(requireValue(upload.querySelector('.tab-pane:nth-child(2)')), 'color'),
						),
					),
					requireValue(parseCSSColor(readStyle(bar, 'background-color'))),
				),
			).toBeGreaterThan(4.5)
			await waitForCondition(
				'the bar passes a third of the button',
				() => bar.getBoundingClientRect().width > upload.getBoundingClientRect().width / 3,
				COMPONENT_WAIT,
			)
			await pressKeys('{Enter}')
			expect(spoken.at(-1)).toMatch(/^Stopped at (?:50|75)%\.$/u)
			expect(upload.getAttribute('aria-busy')).toBe('false')
			expect(upload.innerText.trim()).toBe('Upload')
			expect(bar.getBoundingClientRect().width).toBe(0)
			expect(document.activeElement).toBe(upload)
			expect(readRing(upload)).toBeDefined()
			const before = spoken.length
			await pressKeys('{Enter}')
			await waitForCondition(
				'the upload ends',
				() => spoken.at(-1) === 'Manifest uploaded.',
				COMPONENT_WAIT,
			)
			expect(spoken.slice(before)).toStrictEqual([
				'0% uploaded.',
				'25% uploaded.',
				'50% uploaded.',
				'75% uploaded.',
				'100% uploaded.',
				'Manifest uploaded.',
			])
			expect([upload.innerText.trim(), document.activeElement === upload]).toStrictEqual([
				'Upload',
				true,
			])
			save.focus()
			await pressKeys('{Enter}{Enter}')
			expect(save.innerText.trim()).toBe('Saving')
			expect([save.getAttribute('aria-disabled'), save.getAttribute('aria-busy')]).toStrictEqual([
				'true',
				'true',
			])
			await waitForCondition(
				'the manifest is saved',
				() => spoken.at(-1) === 'Manifest saved.',
				COMPONENT_WAIT,
			)
			expect(spoken.filter((text) => text === 'Manifest saved.')).toHaveLength(1)
			expect([save.innerText.trim(), document.activeElement === save]).toStrictEqual(['Save', true])
			expect([...requireValue(boxes.get('Button that fills'))]).toHaveLength(1)
		}, 60_000)

		it('keeps Follow and Like pressed, moves the count by one, reads Saved after a press, and says each change one time', async () => {
			await enterShowcaseRegion('Buttons')
			const figure = resolveSpecimen('Follow, like, and save')
			const [follow, like, save] = [...figure.querySelectorAll('button')]
			if (!follow || !like || !save) throw new Error('Missing state button')
			follow.focus()
			const rest = readStyle(follow, 'background-color')
			await pressKeys('{Enter}')
			await waitForPaint()
			expect([follow.getAttribute('aria-pressed'), follow.innerText.trim()]).toStrictEqual([
				'true',
				'Follow',
			])
			expect(readStyle(follow, 'background-color')).not.toBe(rest)
			expect(readRing(follow)).toBeDefined()
			await pressKeys('{Tab}{Enter}')
			await waitForPaint()
			expect(document.activeElement).toBe(like)
			expect([
				like.getAttribute('aria-pressed'),
				like.innerText.replaceAll(/\s+/gu, ' ').trim(),
			]).toStrictEqual(['true', 'Like 129'])
			for (const subject of [follow, like, requireValue(like.querySelector('.badge'))])
				expect(readPaintedContrast(subject)).toBeGreaterThan(4.5)
			await pressKeys('{Enter}')
			expect(like.innerText.replaceAll(/\s+/gu, ' ').trim()).toBe('Like 128')
			await pressKeys('{Tab}{Enter}')
			expect(document.activeElement).toBe(save)
			expect([save.innerText.trim(), save.hasAttribute('aria-pressed')]).toStrictEqual([
				'Saved',
				false,
			])
			await pressKeys('{Enter}')
			expect(save.innerText.trim()).toBe('Save')
			await waitForPaint()
			expect(words.get('Follow, like, and save')).toStrictEqual([
				'You follow this lane.',
				'129 people like this lane.',
				'128 people like this lane.',
				'The lane is on your list.',
				'The lane is off your list.',
			])
			expect([...requireValue(boxes.get('Follow, like, and save'))]).toHaveLength(1)
		}, 60_000)

		it('says what a sign-in does here, keeps Follow pressed, and copies the link where the browser shares nothing', async () => {
			await enterShowcaseRegion('Buttons')
			const figure = resolveSpecimen('Sign in, follow, and share')
			const spoken = requireValue(words.get('Sign in, follow, and share'))
			const [sign, follow, share] = [...figure.querySelectorAll('button')]
			if (!sign || !follow || !share) throw new Error('Missing social button')
			expect([sign, follow, share].map((button) => button.innerText.trim())).toStrictEqual([
				'Sign in',
				'Follow',
				'Share',
			])
			sign.focus()
			await pressKeys('{Enter}{Tab}{Enter}')
			expect(follow.getAttribute('aria-pressed')).toBe('true')
			expect('share' in navigator).toBe(false)
			await userEvent.click(share)
			await waitForCondition(
				'the link is copied',
				() => spoken.at(-1) === 'Link copied.',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(share)
			expect(spoken).toStrictEqual([
				'This sample opens no provider page.',
				'You follow Northline Freight.',
				'Link copied.',
			])
			expect([...requireValue(boxes.get('Sign in, follow, and share'))]).toHaveLength(1)
		}, 60_000)

		it('deletes a parcel only after a full hold by key or pointer, and Undo returns it and the focus', async () => {
			await enterShowcaseRegion('Buttons')
			const figure = resolveSpecimen('Hold to delete')
			const spoken = requireValue(words.get('Hold to delete'))
			const [undo, remove] = [...figure.querySelectorAll('button')]
			if (!undo || !remove) throw new Error('Missing hold button')
			const bar = requireValue(remove.querySelector('.progress-bar'))
			const facts = requireValue(figure.querySelector<HTMLElement>('.card-body > .level'))
			remove.focus()
			await pressKeys('{Enter}')
			expect(spoken).toStrictEqual(['Hold until the button fills.'])
			expect(bar.getBoundingClientRect().width).toBe(0)
			expect(facts.innerText).toContain('HB-2071')
			await pressKeys('[Space>]')
			expect(bar.getBoundingClientRect().width).toBeGreaterThan(0)
			expect(
				measureContrast(
					requireValue(parseCSSColor(readStyle(remove, 'color'))),
					requireValue(parseCSSColor(readStyle(bar, 'background-color'))),
				),
			).toBeGreaterThan(4.5)
			await waitForCondition(
				'the held key deletes the parcel',
				() => spoken.at(-1) === 'HB-2071 is deleted.',
				COMPONENT_WAIT,
			)
			// The key still repeats after the deletion, and presses nothing.
			await pressKeys('[Space>3/]')
			expect(spoken.at(-1)).toBe('HB-2071 is deleted.')
			expect(document.activeElement).toBe(remove)
			expect(remove.getAttribute('aria-disabled')).toBe('true')
			expect(bar.getBoundingClientRect().width).toBe(0)
			expect(facts.innerText).not.toContain('HB-2071')
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement).toBe(undo)
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(remove)
			expect(remove.getAttribute('aria-disabled')).toBe('false')
			expect(facts.innerText).toContain('HB-2071')
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(false)
			await driveHold(() => remove, 'Delete')
			await releasePointer()
			expect(spoken.at(-1)).toBe('Hold until the button fills.')
			try {
				await driveHold(() => remove, 'Delete')
				await waitForCondition(
					'the held pointer deletes the parcel',
					() => spoken.at(-1) === 'HB-2071 is deleted.',
					COMPONENT_WAIT,
				)
			} finally {
				await releasePointer()
			}
			await userEvent.click(undo)
			await waitForPaint()
			expect(spoken).toStrictEqual([
				'Hold until the button fills.',
				'HB-2071 is deleted.',
				'HB-2071 is back.',
				'Hold until the button fills.',
				'HB-2071 is deleted.',
				'HB-2071 is back.',
			])
			expect([...requireValue(boxes.get('Hold to delete'))]).toHaveLength(1)
		}, 60_000)

		it('takes one Tab stop for the scripted toolbar, moves by the arrow keys, Home, and End, and keeps its buttons pressed', async () => {
			await enterShowcaseRegion('Button group')
			const figure = resolveSpecimen('Toolbar with arrow keys')
			const toolbar = requireValue(figure.querySelector('[role="toolbar"]'))
			const text = requireValue(figure.querySelector<HTMLElement>('[data-buttons-text]'))
			const buttons = [...toolbar.querySelectorAll('button')]
			const names = buttons.map((button) => button.innerText.trim())
			expect(names).toStrictEqual(['Bold', 'Italic', 'Underline', 'Start', 'Center', 'End'])
			requireValue(buttons[0]).focus()
			const steps: string[] = []
			for (const keys of [
				'{ArrowRight}',
				'{End}',
				'{ArrowRight}',
				'{ArrowLeft}',
				'{Home}',
				'{ArrowRight}',
			]) {
				await pressKeys(keys)
				steps.push(document.activeElement?.textContent?.trim() ?? '')
				expect(buttons.filter((button) => button.tabIndex === 0)).toStrictEqual([
					document.activeElement,
				])
			}
			expect(steps).toStrictEqual(['Italic', 'End', 'Bold', 'End', 'Bold', 'Italic'])
			await pressKeys('{Tab}')
			expect(toolbar.contains(document.activeElement)).toBe(false)
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement).toBe(buttons[1])
			await pressKeys('{Enter}')
			await waitForPaint()
			expect(readStyle(text, 'font-style')).toBe('italic')
			expect(readRing(requireValue(buttons[1]))).toBeDefined()
			expect(readPaintedContrast(requireValue(buttons[1]))).toBeGreaterThan(4.5)
			await pressKeys('{ArrowRight}{ArrowRight}{ArrowRight}{Enter}')
			expect(readStyle(text, 'text-align')).toBe('center')
			expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toStrictEqual([
				'false',
				'true',
				'false',
				'false',
				'true',
				'false',
			])
			await pressKeys('{Enter}')
			expect(buttons[4]?.getAttribute('aria-pressed')).toBe('true')
			await userEvent.click(requireValue(buttons[1]))
			await waitForPaint()
			expect(document.activeElement).toBe(buttons[1])
			expect(requireValue(buttons[1]).tabIndex).toBe(0)
			expect(words.get('Toolbar with arrow keys')).toStrictEqual([
				'Italic is on.',
				'Center is on.',
				'Italic is off.',
			])
			expect([...requireValue(boxes.get('Toolbar with arrow keys'))]).toHaveLength(1)
		}, 60_000)

		it('moves through a focusgroup toolbar and a menu of buttons by the arrow keys of the browser, beside a toolbar without the attribute', async () => {
			await enterShowcaseRegion('Button group')
			const figure = resolveSpecimen('Native arrow keys and a menu')
			const [groups, menu] = [...figure.querySelectorAll('[role="toolbar"]')]
			if (!groups || !menu) throw new Error('Missing native toolbar')
			expect(menu.localName).toBe('menu')
			expect(figure.querySelectorAll('[tabindex]')).toHaveLength(0)
			for (const toolbar of [groups, menu]) {
				const buttons = [...toolbar.querySelectorAll('button')]
				requireValue(buttons[0]).focus()
				await pressKeys('{ArrowRight}')
				expect(document.activeElement).toBe(buttons[1])
				await pressKeys('{End}{ArrowRight}')
				expect(document.activeElement).toBe(buttons[0])
				await pressKeys('{ArrowLeft}')
				expect(document.activeElement).toBe(buttons.at(-1))
				await pressKeys('{Home}{ArrowRight}{Tab}')
				expect(toolbar.contains(document.activeElement)).toBe(false)
				await pressKeys('{Shift>}{Tab}{/Shift}')
				expect(document.activeElement).toBe(buttons[1])
				await pressKeys('{Enter}')
				expect(buttons[1]?.getAttribute('aria-pressed')).toBe('true')
				expect(document.activeElement).toBe(buttons[1])
			}
			// Control: the same buttons without the attribute stop at every Tab and answer no arrow key.
			const plain = render(groups.outerHTML.replace(/ focusgroup="[^"]*"/u, ''))
			try {
				const buttons = [...plain.querySelectorAll('button')]
				requireValue(buttons[0]).focus()
				await pressKeys('{ArrowRight}')
				expect(document.activeElement).toBe(buttons[0])
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(buttons[1])
			} finally {
				plain.remove()
			}
			await waitForPaint()
			expect(words.get('Native arrow keys and a menu')).toStrictEqual([
				'Italic is on.',
				'Mono is on.',
			])
			expect([...requireValue(boxes.get('Native arrow keys and a menu'))]).toHaveLength(1)
		}, 60_000)

		it('closes a notice by its word, a note by Escape, and a photo by its dark disc, hands the focus to Open, and returns it', async () => {
			await enterShowcaseRegion('Close button')
			const figure = resolveSpecimen('Word, key, and dark disc')
			const panels = [...figure.querySelectorAll('.card')]
			expect(panels).toHaveLength(3)
			const spoken: string[] = []
			for (const [index, name, thing] of [
				[0, 'Close notice', 'notice'],
				[1, 'Close note', 'note'],
				[2, 'Close photo', 'photo'],
			] as const) {
				const panel = requireValue(panels[index])
				const button = page
					.elementLocator(panel)
					.getByRole('button', { name, exact: true })
					.element()
				if (!(button instanceof HTMLElement)) throw new Error(`Missing ${name}`)
				button.focus()
				await pressKeys(index === 1 ? '{Escape}' : '{Enter}')
				const open = page
					.elementLocator(panel)
					.getByRole('button', { name: `Open ${thing}`, exact: true })
					.element()
				expect(document.activeElement).toBe(open)
				expect(button.checkVisibility({ visibilityProperty: true })).toBe(false)
				await pressKeys('{Enter}')
				expect(document.activeElement).toBe(button)
				spoken.push(`The ${thing} is closed.`, `The ${thing} is open.`)
			}
			await waitForPaint()
			// The keycap sits inside the button's own line, so the two worded buttons stand equally tall.
			expect(
				[...figure.querySelectorAll('[data-buttons-close].btn')].map(
					(button) => button.getBoundingClientRect().height,
				),
			).toStrictEqual([38, 38])
			const disc = requireValue(figure.querySelector('.bg-dark.rounded-circle'))
			const box = disc.getBoundingClientRect()
			expect(box.width).toBe(box.height)
			expect(box.width).toBeGreaterThanOrEqual(24)
			expect(disc.closest('.position-relative')?.querySelector('img')?.alt).not.toBe('')
			expect(words.get('Word, key, and dark disc')).toStrictEqual(spoken)
			expect([...requireValue(boxes.get('Word, key, and dark disc'))]).toHaveLength(1)
		}, 60_000)
	})

	it.each([
		['buttons', markup, 7],
		['button-group', toolbars, 2],
		['close-button', closers, 1],
	] as const)(
		'carries no style attribute and only registry classes in the specimens this script serves in %s',
		(_id, text, count) => {
			const host = document.createElement('div')
			host.innerHTML = text
			const titles = SPECIMENS.map(([, title]) => title)
			const figures = [...host.querySelectorAll('figure')].filter((figure) =>
				titles.some(
					(title) => title === figure.querySelector('figcaption .fw-semibold')?.textContent.trim(),
				),
			)
			expect(figures).toHaveLength(count)
			const registry = new Set<string>(collectNames(CLASS_NAMES))
			for (const figure of figures) {
				expect(figure.querySelectorAll('[style]')).toHaveLength(0)
				// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
				for (const glyph of figure.querySelectorAll('svg.bi'))
					glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
				expect([...readClasses(figure)].filter((name) => !registry.has(name))).toStrictEqual([])
			}
		},
	)

	it.each([
		['buttons', markup, 'Pickup booked.', 1],
		['button-group', toolbars, 'Bold is on.', 0],
		['close-button', closers, 'The notice is closed.', 0],
	] as const)(
		'binds its count form alone in %s until a press, and releases it and answers no control after destroy',
		(_id, text, spoken, bound) => {
			const fixture = render(text)
			const host = requireValue(fixture.querySelector<HTMLElement>('[data-buttons]'))
			const rest = [...host.querySelectorAll('[role="status"]')].map((line) => line.textContent)
			const actions = new Buttons(host)
			try {
				expect([
					actions.element,
					host.querySelectorAll('form[aria-busy="false"]').length,
					[...host.querySelectorAll('[role="status"]')].map((line) => line.textContent),
				]).toStrictEqual([host, bound, rest])
				const control = requireValue(
					host.querySelector<HTMLElement>(
						'[data-buttons-say], [data-buttons-mark], [data-buttons-close]',
					),
				)
				const line = requireValue(
					control.closest('figure')?.querySelector<HTMLElement>('[role="status"]'),
				)
				control.click()
				expect(line.textContent).toBe(spoken)
				actions.destroy()
				actions.destroy()
				expect([actions.destroyed, host.querySelectorAll('form[aria-busy]').length]).toStrictEqual([
					true,
					0,
				])
				const after = host.innerHTML
				for (const button of host.querySelectorAll<HTMLElement>('button')) button.click()
				expect(host.innerHTML).toBe(after)
			} finally {
				actions.destroy()
				fixture.remove()
			}
		},
	)

	it('drops a running upload and a running hold when it is destroyed', async () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-buttons]'))
		const actions = new Buttons(host)
		try {
			const upload = requireValue(host.querySelector<HTMLElement>('[data-buttons-upload]'))
			const remove = requireValue(host.querySelector<HTMLElement>('[data-buttons-remove]'))
			const bar = requireValue(remove.querySelector('.progress-bar'))
			upload.click()
			remove.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }))
			expect(bar.className).not.toBe('progress-bar bg-danger-subtle')
			actions.destroy()
			expect(bar.className).toBe('progress-bar bg-danger-subtle')
			const lines = [...host.querySelectorAll('[role="status"]')].map((line) => line.textContent)
			// Two steps of the running specimens fit in this window, so a step that outlives the
			// teardown would write its sentence.
			await new Promise<void>((resolve) => setTimeout(resolve, 1300))
			expect(
				[...host.querySelectorAll('[role="status"]')].map((line) => line.textContent),
			).toStrictEqual(lines)
		} finally {
			actions.destroy()
			fixture.remove()
		}
	})

	it('hands the link to the share sheet where the browser has one, and says so when the reader dismisses it', async () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-buttons]'))
		const actions = new Buttons(host)
		const shared = createRecorder<readonly [ShareData | undefined]>()
		// The harness browser has no share sheet, so a boundary stub answers as one does.
		Object.defineProperty(navigator, 'share', {
			configurable: true,
			value: (data?: ShareData) => {
				shared.handler(data)
				return shared.calls.length === 1
					? Promise.resolve()
					: Promise.reject(new DOMException('Dismissed', 'AbortError'))
			},
		})
		try {
			const button = requireValue(host.querySelector<HTMLElement>('[data-buttons-share]'))
			const line = requireValue(button.closest('figure')?.querySelector('[role="status"]'))
			for (const text of ['Link shared.', 'Nothing shared.']) {
				button.click()
				await waitForCondition(`the line reads ${text}`, () => line.textContent === text)
			}
			const link = requireValue(host.querySelector('[data-buttons-link]')).textContent.trim()
			expect(shared.calls.map(([data]) => data?.url)).toStrictEqual([link, link])
		} finally {
			Reflect.deleteProperty(navigator, 'share')
			actions.destroy()
			fixture.remove()
		}
	})
})
