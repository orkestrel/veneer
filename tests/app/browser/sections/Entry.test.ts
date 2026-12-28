import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	parkPointer,
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readPixels,
	readRing,
	readStyle,
	render,
	sendTouch,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Entry, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import codeField from '../../../../app/browser/sections/code-field.html?raw'
import colorSwatches from '../../../../app/browser/sections/color-swatches.html?raw'
import starRating from '../../../../app/browser/sections/star-rating.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readLineBoxes,
	readOffsetBoxes,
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
const SPECIMENS = [
	['Code field', 'Six-digit code'],
	['Code field', 'Four-digit PIN'],
	['Code field', 'Invalid code'],
	['Code field', 'Code with Resend'],
	['Star rating', 'Rating to give'],
	['Star rating', 'Required rating'],
	['Star rating', 'Scale from 0 to 10'],
	['Star rating', 'Scores at three sizes'],
	['Star rating', 'Share of each star count'],
	['Color swatches', 'Role colors'],
	['Color swatches', 'Subtle role colors'],
	['Color swatches', 'Lane color'],
	['Color swatches', 'Row tint'],
] as const
const HELD = '.card-body, .card-body *, figcaption'

describe('Entry', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		// One mount serves every case of a look: each case enters its section and drives its own figure.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps, in the section %s, the specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, and its text over 4.5:1',
			async (section, title) => {
				await enterShowcaseRegion(section)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const body = requireValue(figure.querySelector('.card-body'))
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = body.getBoundingClientRect().right
					expect(readLineBoxes(body).filter((box) => box.right > edge)).toStrictEqual([])
					const blocks = [...body.querySelectorAll('*')]
						// The gutters of a row stand inside its columns.
						.filter((block) => block.checkVisibility() && !block.matches('.row'))
						.map((block) =>
							[...block.children]
								.filter(
									(child) => child.checkVisibility() && !child.matches('.tab-pane, .btn-check'),
								)
								.map((child) => child.getBoundingClientRect()),
						)
					expect(blocks.length).toBeGreaterThan(0)
					// A star of a rating is its own target, so the stars alone stand edge to edge.
					expect(
						blocks
							.filter((boxes) => boxes.length !== 5 || boxes[0]?.top !== boxes[4]?.top)
							.flatMap((boxes) =>
								boxes.slice(1).map((box, index) => {
									const last = requireValue(boxes[index])
									return Math.max(box.top - last.bottom, box.left - last.right)
								}),
							)
							.filter((space) => space < 4),
					).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => element.closest('.card-body') !== null)).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('fills one code field from the keys and from a paste, with no scroll inside it, a ring on it, and its label and hint spoken', async () => {
			await enterShowcaseRegion('Code field')
			const message = render('<input aria-label="Message" value="305817">')
			try {
				for (const [title, code, name, hint] of [
					[
						'Six-digit code',
						'305817',
						'Pickup code',
						'The driver reads it from the booking message.',
					],
					['Four-digit PIN', '3058', 'Dock gate PIN', 'The PIN opens Dock 4 until 18:00.'],
				] as const) {
					const field = requireValue(resolveSpecimen(title).querySelector('input'))
					const [height] = readOffsetBoxes([field], field)
					expect([
						field.autocomplete,
						field.inputMode,
						field.maxLength,
						field.pattern,
					]).toStrictEqual(['one-time-code', 'numeric', code.length, `[0-9]{${code.length}}`])
					const node = await readAccessibilityNode(field)
					expect([node.role, node.name]).toStrictEqual(['textbox', name])
					expect(
						document.getElementById(field.getAttribute('aria-describedby') ?? '')?.innerText,
					).toBe(hint)
					await userEvent.click(field)
					field.select()
					// One character past the last box is refused, so the boxes hold every character.
					await pressKeys(`${code}9`)
					expect([field.value, field.scrollLeft, field.scrollWidth]).toStrictEqual([
						code,
						0,
						field.clientWidth,
					])
					expect(readRing(field)).toBeDefined()
					expect(field.validity.valid).toBe(true)
					field.value = ''
					const source = requireValue(message.querySelector('input'))
					source.focus()
					source.select()
					await pressKeys('{Control>}c{/Control}')
					field.focus()
					await pressKeys('{Control>}v{/Control}')
					await waitForCondition('the paste fills the field', () => field.value === code)
					expect([field.scrollLeft, field.scrollWidth, document.activeElement]).toStrictEqual([
						0,
						field.clientWidth,
						field,
					])
					expect(readOffsetBoxes([field], field)[0]).toBe(height)
				}
			} finally {
				message.remove()
			}
		}, 60_000)

		it('marks a code of five digits as invalid with its message, takes the sixth digit as valid under the same focus, and holds every box', async () => {
			await enterShowcaseRegion('Code field')
			const figure = resolveSpecimen('Invalid code')
			const held = [...figure.querySelectorAll('.card-body, form, label, input, figcaption')]
			const rest = readOffsetBoxes(held, figure)
			const field = requireValue(figure.querySelector('input'))
			const feedback = requireValue(figure.querySelector<HTMLElement>('.invalid-feedback'))
			const plain = requireValue(resolveSpecimen('Six-digit code').querySelector('input'))
			expect([
				field.value.length,
				field.matches(':invalid'),
				feedback.checkVisibility(),
			]).toStrictEqual([5, true, true])
			expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')).toBe(feedback)
			expect(readStyle(field, 'border-top-color')).not.toBe(readStyle(plain, 'border-top-color'))
			await userEvent.click(field)
			await pressKeys('{End}3')
			expect([
				field.value.length,
				field.matches(':valid'),
				feedback.checkVisibility(),
			]).toStrictEqual([6, true, false])
			expect(requireValue(figure.querySelector<HTMLElement>('.valid-feedback')).innerText).toBe(
				'The release code is complete.',
			)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			expect([field.scrollLeft, field.scrollWidth, document.activeElement]).toStrictEqual([
				0,
				field.clientWidth,
				field,
			])
			await pressKeys('{Backspace}')
			expect(feedback.checkVisibility()).toBe(true)
		}, 60_000)

		it('sends the code again, says the wait in the button and one time in the line, refuses a second send, and holds every box and the focus', async () => {
			await enterShowcaseRegion('Code field')
			const figure = resolveSpecimen('Code with Resend')
			const button = requireValue(figure.querySelector('button'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const held = [...figure.querySelectorAll(HELD)]
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(line.textContent))
			observer.observe(line, { childList: true, characterData: true, subtree: true })
			const rest = readOffsetBoxes(held, figure)
			expect(button.offsetHeight).toBe(figure.querySelector('input')?.offsetHeight)
			expect([button.innerText.trim(), line.innerText]).toStrictEqual([
				'Resend',
				'Code sent to the phone ending in 42.',
			])
			try {
				button.focus()
				await pressKeys('{Enter}{Enter}')
				await userEvent.click(button, { force: true })
				await waitForPaint()
				expect(button.innerText.trim()).toMatch(/^Resend in (?:30|29|28) s$/u)
				expect(readPaintedContrast(button)).toBeGreaterThanOrEqual(4.5)
				expect([button.ariaDisabled, document.activeElement]).toStrictEqual(['true', button])
				const node = await readAccessibilityNode(button)
				expect([node.name, node.properties['disabled']]).toStrictEqual(['Resend', true])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				await waitForCondition(
					'the wait counts down',
					() => /in 2[0-7] s$/u.test(button.innerText.trim()),
					COMPONENT_WAIT,
				)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				expect(spoken).toStrictEqual(['Code sent again. The next send is in 30 s.'])
			} finally {
				observer.disconnect()
			}
		}, 60_000)

		it('takes a score from the keys, a mouse, and a touch, fills the stars up to it, speaks each star, and rings the star in focus', async () => {
			await enterShowcaseRegion('Star rating')
			const figure = resolveSpecimen('Rating to give')
			const group = requireValue(figure.querySelector('fieldset'))
			const stars = [...group.querySelectorAll('input')]
			const last = requireValue(stars[4])
			const held = [...figure.querySelectorAll(HELD)]
			const rest = readOffsetBoxes(held, figure)
			const empty = readStyle(last, 'mask-image', '::before')
			expect(stars.map((star) => star.ariaLabel)).toStrictEqual([
				'1 star',
				'2 stars',
				'3 stars',
				'4 stars',
				'5 stars',
			])
			expect((await readAccessibilityNode(requireValue(stars[3]))).name).toBe('4 stars')
			expect(group.querySelector('legend')?.textContent.trim()).toBe('Rate Harbor Haulage')
			for (const star of stars) {
				const box = star.getBoundingClientRect()
				expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24)
				expect(star.name).toBe('star-rating-give')
			}
			expect(stars.map((star) => star.checked)).toStrictEqual([false, false, false, true, false])
			requireValue(stars[3]).focus()
			for (const [count, keys] of [
				[4, '{Shift}'],
				[3, '{ArrowLeft}'],
				[5, '{ArrowRight}{ArrowRight}'],
			] as const) {
				await pressKeys(keys)
				const star = requireValue(stars[count - 1])
				expect([star.checked, document.activeElement]).toStrictEqual([true, star])
				expect(readRing(star)).toBeDefined()
				expect(
					stars.filter((item) => readStyle(item, 'mask-image', '::before') !== empty),
				).toStrictEqual(stars.slice(0, count))
			}
			await userEvent.click(requireValue(stars[0]))
			expect(
				stars.filter((star) => readStyle(star, 'mask-image', '::before') !== empty),
			).toStrictEqual(stars.slice(0, 1))
			await sendTouch('touchStart', requireValue(stars[1]), { x: 8, y: 8 })
			await sendTouch('touchEnd')
			await waitForCondition('the touch checks the second star', () => stars[1]?.checked === true)
			expect(
				stars.filter((star) => readStyle(star, 'mask-image', '::before') !== empty),
			).toStrictEqual(stars.slice(0, 2))
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('asks for a rating left out in the invalid color with its message, clears both at the first star, brings both back from Reset, and holds every box', async () => {
			await enterShowcaseRegion('Star rating')
			const figure = resolveSpecimen('Required rating')
			const held = [...figure.querySelectorAll('.card-body, form, input, button, figcaption')]
			const rest = readOffsetBoxes(held, figure)
			const stars = [...figure.querySelectorAll('input')]
			const feedback = requireValue(figure.querySelector<HTMLElement>('.invalid-feedback'))
			const reset = requireValue(figure.querySelector('button'))
			const first = requireValue(stars[0])
			const wrong = readStyle(first, 'color')
			expect([stars.some((star) => star.checked), feedback.checkVisibility()]).toStrictEqual([
				false,
				true,
			])
			expect(readPaintedContrast(feedback)).toBeGreaterThanOrEqual(4.5)
			first.focus()
			await pressKeys('{ArrowRight}{ArrowRight}')
			expect([stars[2]?.checked, feedback.checkVisibility()]).toStrictEqual([true, false])
			expect(readStyle(first, 'color')).not.toBe(wrong)
			expect(requireValue(figure.querySelector<HTMLElement>('.valid-feedback')).innerText).toBe(
				'The rating is complete.',
			)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
			reset.focus()
			await pressKeys('{Enter}')
			expect([stars.some((star) => star.checked), feedback.checkVisibility()]).toStrictEqual([
				false,
				true,
			])
			expect(document.activeElement).toBe(reset)
		})

		it('takes a number of 0 to 10 from the keys, a mouse, and a touch, fills that button alone, and states both ends of the scale', async () => {
			await enterShowcaseRegion('Star rating')
			const figure = resolveSpecimen('Scale from 0 to 10')
			const group = requireValue(figure.querySelector('fieldset'))
			const inputs = [...group.querySelectorAll('input')]
			const labels = [...group.querySelectorAll('label')]
			const held = [...figure.querySelectorAll(HELD)]
			const rest = readOffsetBoxes(held, figure)
			expect(labels.map((label) => label.innerText.trim())).toStrictEqual(
				Array.from({ length: 11 }, (_, value) => String(value)),
			)
			expect(document.getElementById(group.getAttribute('aria-describedby') ?? '')?.innerText).toBe(
				'0 is never, and 10 is always.',
			)
			for (const label of labels) {
				const box = label.getBoundingClientRect()
				expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24)
			}
			await parkPointer()
			const plain = readStyle(requireValue(labels[0]), 'background-color')
			requireValue(inputs[8]).focus()
			await pressKeys('{ArrowRight}')
			expect(document.activeElement).toBe(inputs[9])
			await waitForCondition(
				'the ninth button alone is filled',
				() =>
					labels
						.filter((label) => readStyle(label, 'background-color') !== plain)
						.map((label) => label.innerText.trim())
						.join() === '9',
			)
			expect(readRing(requireValue(inputs[9]), requireValue(labels[9]))).toBeDefined()
			await userEvent.click(requireValue(labels[3]))
			expect(inputs[3]?.checked).toBe(true)
			await sendTouch('touchStart', requireValue(labels[10]), { x: 12, y: 12 })
			await sendTouch('touchEnd')
			await waitForCondition('the touch takes the ten', () => inputs[10]?.checked === true)
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('shows each score as five stars at the size of its text, says it in words and in digits, and sums the share of each star count', async () => {
			await enterShowcaseRegion('Star rating')
			const scores = [...resolveSpecimen('Scores at three sizes').querySelectorAll('meter')]
			expect(scores.map((score) => score.value)).toStrictEqual([4.3, 3.5, 5])
			const heights = scores.map((score) => score.getBoundingClientRect().height)
			expect(heights).toStrictEqual([...heights].sort((left, right) => left - right))
			expect(new Set(heights).size).toBe(3)
			for (const score of scores) {
				const box = score.getBoundingClientRect()
				expect(box.width / box.height).toBeCloseTo(5.625, 1)
				expect(box.height).toBeCloseTo(readPixels(score, 'font-size'), 0)
				const node = await readAccessibilityNode(score)
				expect(node.role).toBe('meter')
				expect(score.ariaValueText).toBe(`${score.value} of 5 stars`)
				expect(requireValue(score.closest('li')).innerText).toContain(score.value.toFixed(1))
			}
			const share = resolveSpecimen('Share of each star count')
			const bars = [...share.querySelectorAll('progress')]
			const average = requireValue(share.querySelector('meter'))
			const counts = bars.map((bar) => bar.value)
			const total = counts.reduce((sum, count) => sum + count, 0)
			expect(bars.map((bar) => bar.max)).toStrictEqual(Array.from({ length: 5 }, () => total))
			expect(
				counts.reduce((sum, count, index) => sum + count * (5 - index), 0) / total,
			).toBeCloseTo(average.value, 5)
			expect(
				bars.map((bar) => requireValue(bar.closest('li')).innerText.split(/\s+/u)),
			).toStrictEqual(
				counts.map((count, index) => [
					String(5 - index),
					index === 4 ? 'star' : 'stars',
					String(count),
				]),
			)
			const edges = bars.map((bar) => bar.getBoundingClientRect())
			expect(new Set(edges.map((box) => `${box.left} ${box.width}`)).size).toBe(1)
		})

		it('picks one color from the keys, a mouse, and a touch, marks it with the check alone, and names it one time in the line, while every box holds', async () => {
			await enterShowcaseRegion('Color swatches')
			for (const [title, legend, words] of [
				[
					'Lane color',
					'Lane Hamburg to Oslo',
					[
						'Hamburg to Oslo is gray.',
						'Hamburg to Oslo is green.',
						'Hamburg to Oslo is cyan.',
						'Hamburg to Oslo is blue.',
					],
				],
				[
					'Row tint',
					'Late trailers',
					[
						'Late trailers are gray.',
						'Late trailers are green.',
						'Late trailers are cyan.',
						'Late trailers are blue.',
					],
				],
			] as const) {
				const figure = resolveSpecimen(title)
				const tiles = [...figure.querySelectorAll('input')].filter((tile) => !tile.disabled)
				const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
				const held = [...figure.querySelectorAll(HELD)]
				const rest = readOffsetBoxes(held, figure)
				const spoken: string[] = []
				const observer = new MutationObserver(() => spoken.push(line.textContent))
				observer.observe(line, { childList: true, characterData: true, subtree: true })
				expect(figure.querySelector('legend')?.textContent.trim()).toBe(legend)
				expect(line.innerText).toBe(words[3])
				for (const tile of tiles)
					expect((await readAccessibilityNode(tile)).name).toBe(
						requireValue(tile.closest('label')).innerText.trim(),
					)
				try {
					requireValue(tiles[0]).focus()
					await pressKeys('{ArrowRight}')
					expect(document.activeElement).toBe(tiles[1])
					expect(readRing(requireValue(tiles[1]))).toBeDefined()
					await pressKeys('{ArrowRight}')
					await userEvent.click(requireValue(requireValue(tiles.at(-1)).closest('label')))
					await sendTouch('touchStart', requireValue(tiles[0]), { x: 12, y: 12 })
					await sendTouch('touchEnd')
					await waitForCondition(
						'the touch picks the first color',
						() => tiles[0]?.checked === true,
					)
					expect(
						tiles.map((tile) => readStyle(tile, 'content', '::before') !== 'none'),
					).toStrictEqual(tiles.map((_, index) => index === 0))
					await waitForPaint()
					expect(spoken).toStrictEqual(words)
					expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				} finally {
					observer.disconnect()
				}
			}
			const off = requireValue(
				resolveSpecimen('Row tint').querySelector<HTMLInputElement>(':disabled'),
			)
			await userEvent.click(off, { force: true })
			expect(off.checked).toBe(false)
		}, 60_000)

		it('writes a name on or beside every role color, each apart from its card by a fill or an edge', async () => {
			await enterShowcaseRegion('Color swatches')
			for (const [title, suffix] of [
				['Role colors', ''],
				['Subtle role colors', '-subtle'],
			] as const) {
				const items = [...resolveSpecimen(title).querySelectorAll('li')]
				expect(items.map((item) => item.innerText.trim().toLowerCase())).toStrictEqual([
					'primary',
					'secondary',
					'success',
					'info',
					'warning',
					'danger',
					'light',
					'dark',
				])
				for (const item of items) {
					const tile = requireValue(item.firstElementChild)
					expect(tile.classList).toContain(`bg-${item.innerText.trim().toLowerCase()}${suffix}`)
					expect(readStyle(tile, 'border-top-width')).toBe('1px')
					const box = tile.getBoundingClientRect()
					expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24)
				}
			}
		})
	})

	it.each([
		['code-field', codeField, '.form-control-code', 4],
		['star-rating', starRating, '.form-rating, .rating', 6],
		['color-swatches', colorSwatches, '.form-swatch', 12],
	] as const)(
		'carries no style attribute and only registry classes in %s',
		(_id, markup, selector, count) => {
			const host = document.createElement('div')
			host.innerHTML = markup
			const registry = new Set<string>(collectNames(CLASS_NAMES))
			expect(host.querySelectorAll(selector)).toHaveLength(count)
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
		},
	)

	it('offers the code again after 30 s, says it one time, and sends it again', async () => {
		const fixture = render(codeField)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-entry]'))
		const button = requireValue(host.querySelector<HTMLElement>('button'))
		const line = requireValue(host.querySelector('[role="status"]'))
		const entry = new Entry(host)
		const spoken: string[] = []
		const observer = new MutationObserver(() => spoken.push(line.textContent))
		observer.observe(line, { childList: true })
		try {
			const start = performance.now()
			button.focus()
			button.click()
			await waitForCondition('the wait ends', () => button.ariaDisabled === 'false', {
				budget: 40_000,
			})
			const wait = performance.now() - start
			expect(Math.abs(wait - 30_000)).toBeLessThan(1500)
			expect(document.activeElement).toBe(button)
			expect(button.querySelector('.active')?.textContent).toBe('Resend')
			button.click()
			await waitForCondition('the line says the second send', () => spoken.length === 3)
			expect(spoken).toStrictEqual([
				'Code sent again. The next send is in 30 s.',
				'You can send the code again.',
				'Code sent again. The next send is in 30 s.',
			])
		} finally {
			observer.disconnect()
			entry.destroy()
			fixture.remove()
		}
	}, 60_000)

	it('starts nothing until a press or a choice, and answers no control and counts nothing after destroy', async () => {
		const fixture = render(`${codeField}${colorSwatches}`)
		const hosts = [...fixture.querySelectorAll<HTMLElement>('[data-entry]')]
		const before = hosts.map((host) => host.innerHTML)
		const entries = hosts.map((host) => new Entry(host))
		try {
			expect(entries.map((entry) => entry.element)).toStrictEqual(hosts)
			expect(hosts.map((host) => host.innerHTML)).toStrictEqual(before)
			const button = requireValue(fixture.querySelector('button'))
			button.click()
			expect(button.ariaDisabled).toBe('true')
			expect(entries.map((entry) => entry.destroyed)).toStrictEqual([false, false])
			for (const entry of entries) {
				entry.destroy()
				entry.destroy()
			}
			expect(entries.map((entry) => entry.destroyed)).toStrictEqual([true, true])
			// A destroyed wait leaves no button that never answers.
			expect(button.ariaDisabled).toBe('false')
			const after = hosts.map((host) => host.innerHTML)
			button.click()
			for (const tile of fixture.querySelectorAll<HTMLElement>('.form-swatch')) tile.click()
			await waitForDelay(1200)
			expect(hosts.map((host) => host.innerHTML)).toStrictEqual(after)
		} finally {
			for (const entry of entries) entry.destroy()
			fixture.remove()
		}
	})

	it('keeps the resend countdown silent to screen readers on every tick and holds its geometry at 390 px and 1200 px', async () => {
		const spoken: string[] = []
		const rects: Record<string, readonly number[]> = {}
		await page.viewport(1280, 844)
		await buildShowcase()
		await applyPack(false)
		await applyTheme('light')
		await enterShowcaseRegion('Code field')
		const figure = resolveSpecimen('Code with Resend')
		const button = requireValue(figure.querySelector<HTMLElement>('[data-entry-send]'))
		const input = requireValue(figure.querySelector<HTMLElement>('input'))
		const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
		const observer = new MutationObserver(() => spoken.push(line.textContent))
		try {
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const origin = figure.getBoundingClientRect()
				const buttonBox = button.getBoundingClientRect()
				const inputBox = input.getBoundingClientRect()
				const lineBox = line.getBoundingClientRect()
				rects[`rest-${width}`] = [
					Math.round((buttonBox.left - origin.left) * 10) / 10,
					Math.round((buttonBox.top - origin.top) * 10) / 10,
					Math.round(buttonBox.width * 10) / 10,
					Math.round(buttonBox.height * 10) / 10,
					Math.round(inputBox.width * 10) / 10,
					Math.round(inputBox.height * 10) / 10,
					Math.round(lineBox.height * 10) / 10,
				]
			}
			observer.observe(line, { childList: true, characterData: true, subtree: true })
			await userEvent.click(button)
			await waitForCondition(
				'the countdown ticks past two seconds',
				() => /in 2[0-7] s$/u.test(button.innerText.trim()),
				COMPONENT_WAIT,
			)
			for (const width of [1200, 390]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const origin = figure.getBoundingClientRect()
				const buttonBox = button.getBoundingClientRect()
				const inputBox = input.getBoundingClientRect()
				const lineBox = line.getBoundingClientRect()
				rects[`tick-${width}`] = [
					Math.round((buttonBox.left - origin.left) * 10) / 10,
					Math.round((buttonBox.top - origin.top) * 10) / 10,
					Math.round(buttonBox.width * 10) / 10,
					Math.round(buttonBox.height * 10) / 10,
					Math.round(inputBox.width * 10) / 10,
					Math.round(inputBox.height * 10) / 10,
					Math.round(lineBox.height * 10) / 10,
				]
			}
			const readout = requireValue(
				button.querySelector<HTMLElement>('[data-vn-timer-value="second"], [data-entry-wait]'),
			)
			expect(
				button.closest('[aria-live], [role="status"], [role="alert"], [role="timer"]'),
			).toBeNull()
			expect(
				button.querySelector('[aria-live], [role="status"], [role="alert"], [role="timer"]'),
			).toBeNull()
			expect(readout.closest('[aria-hidden="true"]')).not.toBeNull()
			expect((await readAccessibilityNode(button)).name).toBe('Resend')
			expect(spoken).toStrictEqual(['Code sent again. The next send is in 30 s.'])
			expect(rects).toStrictEqual({
				'rest-390': [200.6, 49, 136.9, 38, 175.6, 38, 21],
				'rest-1200': [200.6, 49, 136.9, 38, 175.6, 38, 21],
				'tick-390': [200.6, 49, 136.9, 38, 175.6, 38, 21],
				'tick-1200': [200.6, 49, 136.9, 38, 175.6, 38, 21],
			})
		} finally {
			observer.disconnect()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		}
	}, 60_000)
})
