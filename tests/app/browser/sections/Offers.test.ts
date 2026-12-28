import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readColorContrast,
	readRing,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { VeneerRegistry, createVeneerFormPlugin } from '@src/browser'
import { Offers, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import prelaunch from '../../../../app/browser/sections/prelaunch.html?raw'
import errorPages from '../../../../app/browser/sections/error-pages.html?raw'
import newsletter from '../../../../app/browser/sections/newsletter.html?raw'
import pricing from '../../../../app/browser/sections/pricing.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readPaintedContrast,
	readLineBoxes,
	readMarkContrast,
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
	['Pricing', 'One plan alone'],
	['Pricing', 'Plans side by side'],
	['Pricing', 'Price list'],
	['Newsletter', 'Sign-up bar'],
	['Newsletter', 'Sign-up card'],
	['Newsletter', 'Topic picker'],
	['Newsletter', 'Sign-up prompt'],
	['Prelaunch', 'Launch page'],
	['Prelaunch', 'Maintenance page'],
	['Error pages', 'Missing page'],
	['Error pages', 'Refused page'],
	['Error pages', 'Fault page'],
] as const
// The caption holds the page's own code buttons, which no specimen owns.
const CONTROLS =
	':is(a.btn, button, input:not([type="checkbox"], [type="radio"]), .form-check, label.btn, label.list-group-item):not(figcaption *)'
const MARKS = ':is(svg, .status-dot):not(figcaption *)'
// A visually-hidden run is clipped to one pixel, so its text box says nothing about the frame.
const DRAWN = ':not(.visually-hidden, :has(.visually-hidden))'

describe('Offers specimens', () => {
	// One mount serves every look and the behavior: a look changes the paint alone, and each case
	// enters its section and drives its own figure.
	beforeAll(async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
	}, 120_000)

	beforeEach(async () => {
		await page.viewport(390, 844)
		await waitForPaint()
	})

	afterAll(async () => {
		localStorage.removeItem(PACK_STORAGE)
		await resetShowcase(VIEWPORT)
	})

	describe.each(LOOKS)('in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		it.each(SPECIMENS)(
			'keeps, in the section %s, the specimen %s inside its frame at 390 px and 1280 px, with targets of 44 px on the phone, one primary action at most, its text over 4.5:1, and its marks over 3:1',
			async (section, title) => {
				await enterShowcaseRegion(section)
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.querySelector('.card-body > .bg-body.border'))
				for (const width of [1280, 390]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect()
					expect(
						[...frame.querySelectorAll(DRAWN)]
							.flatMap((part) => [part.getBoundingClientRect(), ...readLineBoxes(part)])
							.filter(
								(box) =>
									box.width > 0 &&
									(box.right > edge.right || box.left < edge.left || box.bottom > edge.bottom),
							),
					).toStrictEqual([])
				}
				expect(
					[...figure.querySelectorAll<HTMLElement>(CONTROLS)]
						.filter(
							(control) =>
								control.checkVisibility() &&
								Math.min(control.offsetHeight, control.offsetWidth) < 44,
						)
						.map((control) => control.outerHTML),
				).toStrictEqual([])
				expect(
					[...frame.querySelectorAll('form, .card, .border-top')].filter(
						(part) => part.querySelectorAll('.btn-primary').length > 1,
					),
				).toStrictEqual([])
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => frame.contains(element))).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
				const marks = [...figure.querySelectorAll(MARKS)].filter((mark) =>
					mark.checkVisibility({ visibilityProperty: true }),
				)
				// The price list draws no glyph: its leader is a rule, which the case of the list reads.
				expect(marks.length > 0).toBe(title !== 'Price list')
				expect(
					marks
						.map(
							(mark) =>
								[
									mark.outerHTML,
									mark.matches('.status-dot') ? readMarkContrast(mark) : readPaintedContrast(mark),
								] as const,
						)
						.filter(([, ratio]) => ratio < 3),
				).toStrictEqual([])
			},
			60_000,
		)

		it('stands each feature row level across the three plans at 1280 px and in one column at 390 px, marks the usual choice by a badge and a border at the same width, and speaks each feature left out', async () => {
			await enterShowcaseRegion('Pricing')
			const figure = resolveSpecimen('Plans side by side')
			const cards = [...figure.querySelectorAll('.card-subgrid')]
			expect(cards).toHaveLength(3)
			const rows = cards.map((card) => [...card.querySelectorAll('li')])
			expect(rows.map((row) => row.length)).toStrictEqual([6, 6, 6])
			expect(new Set(cards.map((card) => card.getBoundingClientRect().left)).size).toBe(1)
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(new Set(cards.map((card) => card.getBoundingClientRect().top)).size).toBe(1)
			expect(
				new Set(cards.map((card) => Math.round(card.getBoundingClientRect().width))).size,
			).toBe(1)
			for (const index of requireValue(rows[0]).keys()) {
				const boxes = rows.map((row) => requireValue(row[index]).getBoundingClientRect())
				expect([
					new Set(boxes.map((box) => Math.round(box.top))).size,
					new Set(boxes.map((box) => Math.round(box.height))).size,
				]).toStrictEqual([1, 1])
			}
			// The longest feature wraps in one card alone, so level rows come from the shared tracks.
			expect(
				new Set(rows.flat().map((row) => Math.round(row.getBoundingClientRect().height))).size,
			).toBeGreaterThan(1)
			const usual = cards.filter((card) => card.querySelector('.badge') !== null)
			expect(usual).toHaveLength(1)
			const [marked, plain] = [
				requireValue(usual[0]),
				requireValue(cards.find((card) => !usual.includes(card))),
			]
			expect(marked.querySelector('.badge')?.textContent.trim()).toBe('Usual choice')
			expect(readStyle(marked, 'border-top-color')).not.toBe(readStyle(plain, 'border-top-color'))
			expect(
				readColorContrast(
					requireValue(marked.parentElement),
					readStyle(marked, 'border-top-color'),
				),
			).toBeGreaterThanOrEqual(3)
			// The border in the role color runs around the card alone, so the lines inside match.
			const lines = cards.map((card) =>
				(
					[
						['.card-header', 'border-bottom-color', 'border-bottom-width'],
						['.list-group', 'border-top-color', 'border-top-width'],
						['.list-group', 'border-bottom-color', 'border-bottom-width'],
						['.card-footer', 'border-top-color', 'border-top-width'],
					] as const
				).map(([selector, color, width]) => {
					const part = requireValue(card.querySelector(selector))
					return readStyle(part, width) === '0px' ? 'none' : readStyle(part, color)
				}),
			)
			expect(lines).toStrictEqual([lines[0], lines[0], lines[0]])
			expect(lines[0]?.filter((line) => line !== 'none').length).toBeGreaterThan(0)
			const absent = rows.map((row) =>
				row.filter(
					(entry) => entry.querySelector('use')?.getAttribute('href') === '#pricing-glyph-dash-lg',
				),
			)
			expect(absent.map((row) => row.length)).toStrictEqual([3, 1, 0])
			const shown = rows.flat().filter((row) => !absent.flat().includes(row))
			for (const [group, word] of [
				[absent.flat(), 'Not included: '],
				[shown, 'Included: '],
			] as const)
				expect(
					new Set(group.map((row) => row.querySelector('.visually-hidden')?.textContent)),
				).toStrictEqual(new Set([word]))
			expect(readStyle(requireValue(absent.flat()[0]), 'color')).not.toBe(
				readStyle(requireValue(shown[0]), 'color'),
			)
		})

		it('reads the price list as terms with one price and its unit each, and joins the two by a leader at 390 px and 1280 px', async () => {
			await enterShowcaseRegion('Pricing')
			const groups = [...resolveSpecimen('Price list').querySelectorAll('dl > div')]
			expect(groups).toHaveLength(8)
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				for (const group of groups) {
					const [name, price] = [group.querySelector('dt'), group.querySelector('dd')].map((part) =>
						requireValue(part),
					)
					expect(price?.textContent.replaceAll(/\s+/gu, ' ').trim()).toMatch(/^€\d+ an? \w+$/u)
					expect(price?.querySelector('.font-monospace')?.textContent).toMatch(/^€\d+$/u)
					const rule = requireValue(group.querySelector('[data-offers-leader]'))
					// The rule leads the eye and carries no fact, so it stands far under the words it joins.
					expect(readPaintedContrast(rule)).toBeLessThan(
						readPaintedContrast(requireValue(name)) / 2,
					)
					const leader = rule.getBoundingClientRect()
					expect(leader.width).toBeGreaterThan(8)
					expect(leader.left).toBeGreaterThan(
						Math.max(...readLineBoxes(requireValue(name)).map((box) => box.right)),
					)
					expect(leader.right).toBeLessThan(
						Math.min(...readLineBoxes(requireValue(price)).map((box) => box.left)),
					)
				}
			}
		})
	})

	// A look changes no box and no answer, so the states of a control run in one look.
	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(false)
			await applyTheme('light')
		}, 60_000)

		it('changes each figure, its period, and its saving with the arrow keys, says the change one time, and holds the focus and every box', async () => {
			await enterShowcaseRegion('Pricing')
			const figure = resolveSpecimen('Plans side by side')
			const group = requireValue(figure.querySelector('.btn-group'))
			expect((await readAccessibilityNode(group)).name).toBe('Billing')
			const [monthly, annual] = [...group.querySelectorAll('input')].map((input) =>
				requireValue(input),
			)
			const line = requireValue(figure.querySelector('[role="status"]'))
			const held = figure.querySelectorAll('.card, .card-header, li, .btn, [role="status"]')
			const boxes = readOffsetBoxes(held, figure)
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(line.textContent))
			observer.observe(line, { childList: true })
			const parts = [...figure.querySelectorAll('.card-subgrid .card-header p')]
			const months = [
				'€19 a month',
				'Billed each month',
				'€49 a month',
				'Billed each month',
				'€129 a month',
				'Billed each month',
			]
			const years = [
				'€190 a year',
				'Saves €38 a year',
				'€490 a year',
				'Saves €98 a year',
				'€1,290 a year',
				'Saves €258 a year',
			]
			try {
				requireValue(monthly).focus()
				for (const [keys, choice, texts] of [
					['{Shift}', monthly, months],
					['{ArrowRight}', annual, years],
					['{ArrowLeft}', monthly, months],
				] as const) {
					await pressKeys(keys)
					expect(
						parts.map((part) => part.textContent.replaceAll(/\s+/gu, ' ').trim()),
					).toStrictEqual(texts)
					expect(document.activeElement).toBe(choice)
					expect(
						readRing(requireValue(choice), requireValue(choice?.nextElementSibling)),
					).toBeDefined()
					expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
				}
				expect(spoken).toStrictEqual(['A year costs ten months', 'Prices for each month'])
				const choose = requireValue(figure.querySelector<HTMLElement>('.btn-primary'))
				expect((await readAccessibilityNode(choose)).name).toBe('Choose Pallet')
				choose.focus()
				await pressKeys('{Enter}')
				expect([line.textContent, document.activeElement]).toStrictEqual([
					'Pallet chosen, €49 a month',
					choose,
				])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
			} finally {
				observer.disconnect()
			}
		})

		it.each([
			[
				'Newsletter',
				'Sign-up bar',
				[
					['{Enter}', 'Enter a full email address.', 'email', 'email'],
					['ines@{Enter}', 'Enter a full email address.', 'email', 'email'],
				],
				'example.com{Enter}',
			],
			[
				'Newsletter',
				'Sign-up card',
				[
					['{Enter}', 'Enter a full email address.', 'email', 'email'],
					['ines@example.com{Enter}', 'Check the consent box.', 'checkbox', 'consent'],
				],
				'[Space]{Enter}',
			],
			[
				'Newsletter',
				'Topic picker',
				[
					['{Enter}', 'Choose a topic.', 'checkbox', 'topics'],
					['[Space]{Enter}', 'Enter a full email address.', 'email', 'email'],
				],
				'ines@example.com{Enter}',
			],
			[
				'Newsletter',
				'Sign-up prompt',
				[
					['{Enter}', 'Enter a full email address.', 'email', 'email'],
					['ines@{Enter}', 'Enter a full email address.', 'email', 'email'],
				],
				'example.com{Enter}',
			],
			[
				'Prelaunch',
				'Launch page',
				[
					['{Enter}', 'Enter a full email address.', 'email', 'email'],
					['ines@{Enter}', 'Enter a full email address.', 'email', 'email'],
				],
				'example.com{Enter}',
			],
		] as const)(
			'checks, in the section %s, the form of %s part by part, shows the confirmation in its place with the address it took, and returns to the field from Edit',
			async (section, title, refusals, last) => {
				await enterShowcaseRegion(section)
				const figure = resolveSpecimen(title)
				const form = requireValue(figure.querySelector('form'))
				const field = requireValue(form.querySelector<HTMLInputElement>('[type="email"]'))
				const line = requireValue(figure.querySelector('[role="status"]'))
				const surface = requireValue(line.closest<HTMLElement>('[data-vn-tone]'))
				const held = [figure, form, line, ...figure.querySelectorAll('.border, figcaption')]
				const boxes = readOffsetBoxes(held, figure)
				expect((await readAccessibilityNode(field)).name).toBe('Email')
				expect([line.textContent.trim(), surface.dataset.vnTone]).toStrictEqual([
					'No address sent',
					'secondary',
				])
				field.focus()
				for (const [keys, words, kind, name] of refusals) {
					await pressKeys(keys)
					const focused = requireValue(document.activeElement)
					const feedback = requireValue(
						form.querySelector<HTMLElement>(`[data-vn-feedback="${name}"]`),
					)
					const message = requireValue(feedback.querySelector<HTMLElement>('[data-form-feedback]'))
					expect([
						line.textContent,
						surface.dataset.vnTone,
						message.hidden,
						message.textContent,
						focused.getAttribute('aria-describedby')?.split(' ').includes(message.id),
						focused.getAttribute('type'),
						focused.getAttribute('aria-invalid'),
						focused.matches('.is-invalid'),
						form.contains(focused),
					]).toStrictEqual([
						'No address sent',
						'secondary',
						false,
						words,
						true,
						kind,
						'true',
						true,
						true,
					])
					expect(readRing(focused)).toBeDefined()
					expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
				}
				await pressKeys(last)
				const edit = requireValue(document.activeElement)
				const taken = requireValue(figure.querySelector<HTMLElement>('[data-offers-address]'))
				expect([edit.textContent.trim(), line.textContent, surface.dataset.vnTone]).toStrictEqual([
					'Edit',
					'Address taken',
					'success',
				])
				expect([
					taken.textContent,
					taken.checkVisibility({ visibilityProperty: true }),
					form.checkVisibility({ visibilityProperty: true }),
				]).toStrictEqual(['ines@example.com', true, false])
				expect(edit.getAttribute('aria-describedby')).toBe(taken.closest('[id]')?.id)
				expect(readRing(edit)).toBeDefined()
				expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
				await pressKeys('{Enter}')
				expect([
					document.activeElement,
					field.value,
					field.hasAttribute('aria-invalid'),
					line.textContent,
				]).toStrictEqual([field, 'ines@example.com', false, 'No address sent'])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
			},
		)

		it('repeats the chosen topics in the confirmation of the picker', async () => {
			await enterShowcaseRegion('Newsletter')
			const figure = resolveSpecimen('Topic picker')
			const form = requireValue(figure.querySelector('form'))
			const adapter = requireValue(
				new VeneerRegistry(document).component(createVeneerFormPlugin(), form),
			)
			const topics = [...figure.querySelectorAll<HTMLInputElement>('[type="checkbox"]')]
			const field = requireValue(figure.querySelector<HTMLInputElement>('[type="email"]'))
			for (const [index, topic] of topics.entries()) topic.checked = index !== 1
			field.value = 'ines@example.com'
			field.focus()
			await pressKeys('{Enter}')
			expect([
				adapter.document.field('topics')?.control,
				adapter.document.values.topics,
			]).toStrictEqual(['checkbox', ['Lane rates', 'Customs rules', 'Fuel prices']])
			expect(
				[...figure.querySelectorAll('[data-offers-topics]')].map((part) => part.textContent),
			).toStrictEqual(['Lane rates, Customs rules, and Fuel prices'])
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(field)
		})

		it('closes the prompt to one button that takes the focus, opens it again at the field, and moves nothing', async () => {
			await enterShowcaseRegion('Newsletter')
			const figure = resolveSpecimen('Sign-up prompt')
			const frame = requireValue(figure.querySelector('.card-body > .bg-body.border'))
			const prompt = requireValue(figure.querySelector('.level'))
			const close = requireValue(figure.querySelector<HTMLElement>('.btn-close'))
			const field = requireValue(figure.querySelector<HTMLInputElement>('[type="email"]'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const boxes = readOffsetBoxes([figure, frame, prompt], figure)
			expect(prompt.getBoundingClientRect().bottom).toBeCloseTo(
				frame.getBoundingClientRect().bottom - 1,
				0,
			)
			expect((await readAccessibilityNode(close)).name).toBe('Close')
			close.focus()
			await pressKeys('{Enter}')
			const open = requireValue(document.activeElement)
			expect([open.textContent.trim(), line.textContent]).toStrictEqual([
				'Newsletter',
				'Prompt closed',
			])
			expect(field.checkVisibility({ visibilityProperty: true })).toBe(false)
			expect(readRing(open)).toBeDefined()
			expect(readOffsetBoxes([figure, frame, prompt], figure)).toStrictEqual(boxes)
			await pressKeys('{Enter}')
			expect([document.activeElement, line.textContent]).toStrictEqual([field, 'No address sent'])
			expect(readOffsetBoxes([figure, frame, prompt], figure)).toStrictEqual(boxes)
		})

		it('gives the launch its date in numerals and the time left as text, and the maintenance its window and its one link', async () => {
			await enterShowcaseRegion('Prelaunch')
			const [date, left] = resolveSpecimen('Launch page').querySelectorAll('time')
			expect(date?.textContent.trim()).toMatch(/^\d{4}-\d{2}-\d{2}$/u)
			expect(Number.parseFloat(readStyle(requireValue(date), 'font-size'))).toBeGreaterThan(24)
			expect(left?.dateTime.slice(0, 10)).toBe(date?.textContent.trim())
			expect(left?.textContent).toMatch(/second|minute|hour|day|week|month|year/u)
			const figure = resolveSpecimen('Maintenance page')
			const marks = [...figure.querySelectorAll('time')]
			expect(marks.map((time) => time.textContent.trim())).toStrictEqual([
				expect.stringMatching(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/u),
				expect.stringMatching(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/u),
			])
			expect(marks.map((time) => time.dateTime.replace('T', ' '))).toStrictEqual(
				marks.map((time) => time.textContent.trim()),
			)
			expect(marks.map((time) => time.dateTime).toSorted()).toStrictEqual(
				marks.map((time) => time.dateTime),
			)
			expect(figure.querySelectorAll('li')).toHaveLength(3)
			const links = [...figure.querySelectorAll<HTMLElement>('a')]
			expect(links).toHaveLength(1)
			const [link] = links
			const line = requireValue(figure.querySelector('[role="status"]'))
			expect(line.textContent.trim()).toBe('Page: Maintenance')
			link?.focus()
			await pressKeys('{Enter}')
			expect([line.textContent, document.activeElement, location.hash]).toStrictEqual([
				'Page: Status',
				link,
				'#prelaunch',
			])
		})

		it.each([
			['Missing page', '404', 'NF-404-7K2D'],
			['Refused page', '403', 'NF-403-1M8Q'],
			['Fault page', '500', 'NF-500-4T6R'],
		] as const)(
			'states in the %s the code %s as large text, copies its three facts, and leads home',
			async (title, code, reference) => {
				await enterShowcaseRegion('Error pages')
				const figure = resolveSpecimen(title)
				const heading = requireValue(figure.querySelector('h2'))
				expect(heading.textContent.trim()).toBe(code)
				expect(Number.parseFloat(readStyle(heading, 'font-size'))).toBeGreaterThan(40)
				const facts = requireValue(figure.querySelector('dl'))
				expect(
					[...facts.querySelectorAll('dt')].map((term) => term.textContent.trim()),
				).toStrictEqual(['Reference', 'Time', 'Address'])
				expect(facts.querySelector('dd')?.textContent.trim()).toBe(reference)
				const line = requireValue(figure.querySelector('[role="status"]'))
				expect(line.textContent.trim()).toBe(`Page: ${code}`)
				const held = figure.querySelectorAll(
					'.btn, .border, input, dl, [role="status"], figcaption',
				)
				const boxes = readOffsetBoxes(held, figure)
				const copy = requireValue(figure.querySelector<HTMLElement>('[command="--copy"]'))
				const paste = render('<textarea aria-label="Paste"></textarea>')
				try {
					copy.focus()
					await pressKeys('{Enter}')
					await waitForCondition(
						'the button says Copied',
						() => copy.textContent.trim() === 'Copied',
						COMPONENT_WAIT,
					)
					expect(document.activeElement).toBe(copy)
					expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
					// The clipboard is read by a paste, which needs no permission.
					const area = requireValue(paste.querySelector('textarea'))
					area.focus()
					await pressKeys('{Control>}v{/Control}')
					await waitForCondition('the paste arrives', () => area.value !== '', COMPONENT_WAIT)
					expect(area.value.split(/\n+/u)).toStrictEqual(
						[...facts.querySelectorAll('dt, dd')].map((part) => part.textContent.trim()),
					)
					await waitForCondition(
						'the button says Copy again',
						() => copy.textContent.trim() === 'Copy',
						COMPONENT_WAIT,
					)
				} finally {
					paste.remove()
				}
				const home = requireValue(figure.querySelector<HTMLElement>('a.btn'))
				expect(home.textContent.trim()).toBe('Home')
				home.focus()
				await pressKeys('{Enter}')
				expect([line.textContent, document.activeElement]).toStrictEqual(['Page: Home', home])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
			},
			30_000,
		)

		it('searches from the missing page, and refuses an empty or blank search beside the field', async () => {
			await enterShowcaseRegion('Error pages')
			const figure = resolveSpecimen('Missing page')
			const field = requireValue(figure.querySelector('input'))
			const feedback = requireValue(figure.querySelector<HTMLElement>('[data-vn-feedback="query"]'))
			const message = requireValue(feedback.querySelector<HTMLElement>('[data-form-feedback]'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const before = line.textContent
			const height = figure.getBoundingClientRect().height
			expect((await readAccessibilityNode(field)).name).toBe('Search this site')
			field.focus()
			for (const [keys, status, refused, invalid] of [
				['{Enter}', before, true, 'true'],
				['   {Enter}', before, true, 'true'],
				['{Control>}a{/Control}invoice{Enter}', 'Page: Search for invoice', false, null],
			] as const) {
				await pressKeys(keys)
				expect([
					line.textContent,
					message.hidden,
					message.textContent,
					field.getAttribute('aria-invalid'),
					field.matches('.is-invalid'),
					field.getAttribute('aria-describedby')?.split(' ').includes(message.id) ?? false,
					document.activeElement,
					figure.getBoundingClientRect().height,
				]).toStrictEqual([
					status,
					!refused,
					refused ? 'Enter a word to search for.' : '',
					invalid,
					refused,
					refused,
					field,
					height,
				])
			}
		})

		it.each([
			['Refused page', 'Refused again at'],
			['Fault page', 'Failed again at'],
		] as const)(
			'tries the %s again one time for each press, and keeps the focus and the boxes through the wait',
			async (title, words) => {
				await enterShowcaseRegion('Error pages')
				const figure = resolveSpecimen(title)
				const retry = requireValue(figure.querySelector<HTMLElement>('[data-offers-retry]'))
				const line = requireValue(figure.querySelector('[role="status"]'))
				const spoken: string[] = []
				const observer = new MutationObserver(() => spoken.push(line.textContent))
				observer.observe(line, { childList: true })
				const held = figure.querySelectorAll('.btn, .border, dl, [data-vn-tone], figcaption')
				const boxes = readOffsetBoxes(held, figure)
				try {
					retry.focus()
					await pressKeys('{Enter}{Enter}')
					expect([line.textContent, retry.ariaDisabled, document.activeElement]).toStrictEqual([
						'Loading the page',
						'true',
						retry,
					])
					expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
					await waitForCondition(
						'the answer arrives',
						() => line.textContent.startsWith(words),
						COMPONENT_WAIT,
					)
					expect(line.textContent).toMatch(/ \d{2}:\d{2}$/u)
					expect([spoken.length, retry.ariaDisabled, document.activeElement]).toStrictEqual([
						2,
						null,
						retry,
					])
					expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
				} finally {
					observer.disconnect()
				}
			},
		)

		it('opens the order page of the one plan from its one action', async () => {
			await enterShowcaseRegion('Pricing')
			const figure = resolveSpecimen('One plan alone')
			const [link] = figure.querySelectorAll<HTMLElement>('a.btn')
			await userEvent.click(requireValue(link))
			expect([
				figure.querySelector('[role="status"]')?.textContent,
				document.activeElement,
				location.hash,
			]).toStrictEqual(['Page: Order', link, '#pricing'])
		})
	})

	describe.each(LOOKS)('states in the %s pack and %s mode', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		it.each([
			['Newsletter', 'Sign-up bar'],
			['Newsletter', 'Sign-up card'],
			['Newsletter', 'Topic picker'],
			['Newsletter', 'Sign-up prompt'],
			['Prelaunch', 'Launch page'],
		] as const)(
			'reads, in the section %s, the refusal and the confirmation of %s over 4.5:1',
			async (section, title) => {
				await enterShowcaseRegion(section)
				const figure = resolveSpecimen(title)
				const field = requireValue(figure.querySelector<HTMLInputElement>('[type="email"]'))
				const feedback = requireValue(
					figure.querySelector<HTMLElement>('[data-vn-feedback="email"]'),
				)
				const line = requireValue(figure.querySelector('[role="status"]'))
				const surface = requireValue(line.closest<HTMLElement>('[data-vn-tone]'))
				const taken = requireValue(figure.querySelector('[data-offers-address]'))
				const pane = requireValue(taken.closest('.tab-pane'))
				for (const box of figure.querySelectorAll<HTMLInputElement>('[type="checkbox"]'))
					box.checked = true
				field.focus()
				field.value = 'ines@'
				await pressKeys('{Enter}')
				await waitForPaint()
				expect([
					surface.dataset.vnTone,
					feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden,
					readPaintedContrast(feedback) >= 4.5,
				]).toStrictEqual(['secondary', false, true])
				field.value = 'ines@example.com'
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(surface.dataset.vnTone).toBe('success')
				expect(readPaintedContrast(line)).toBeGreaterThanOrEqual(4.5)
				const parts = [...pane.querySelectorAll('*')].filter(
					(part) => part.textContent.trim() !== '' && part.checkVisibility(),
				)
				expect(parts).toContain(taken)
				expect(parts.filter((part) => readPaintedContrast(part) < 4.5)).toStrictEqual([])
				// Edit returns the form for the look that follows.
				await pressKeys('{Enter}')
				expect(document.activeElement).toBe(field)
			},
		)

		it.each([
			['Refused page', 'Refused again at'],
			['Fault page', 'Failed again at'],
		] as const)('reads the answer of a second try of the %s over 4.5:1', async (title, words) => {
			await enterShowcaseRegion('Error pages')
			const figure = resolveSpecimen(title)
			const line = requireValue(figure.querySelector('[role="status"]'))
			requireValue(figure.querySelector<HTMLElement>('[data-offers-retry]')).click()
			await waitForCondition(
				'the try starts',
				() => line.textContent === 'Loading the page',
				COMPONENT_WAIT,
			)
			await waitForCondition(
				'the answer arrives',
				() => line.textContent.startsWith(words),
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(readPaintedContrast(line)).toBeGreaterThanOrEqual(4.5)
		})
	})
})

describe('Offers', () => {
	it.each([
		['pricing', pricing],
		['newsletter', newsletter],
		['prelaunch', prelaunch],
		['error-pages', errorPages],
	])('carries no style attribute and only registry classes in the section %s', (_id, markup) => {
		const host = render(markup)
		try {
			const names = new Set(collectNames(CLASS_NAMES))
			expect(host.querySelectorAll('figure').length).toBeGreaterThan(0)
			expect(host.querySelectorAll('[style]')).toHaveLength(0)
			expect([...readClasses(host)].filter((name) => !names.has(name))).toStrictEqual([])
		} finally {
			host.remove()
		}
	})

	it.each([
		['pricing', pricing, '[data-offers-billing][value="annual"]', 0],
		['newsletter', newsletter, '[data-offers-close]', 4],
		['error-pages', errorPages, '[data-offers-retry]', 1],
	])(
		'writes nothing on load in the section %s, and answers nothing after destroy',
		(_id, markup, control, bound) => {
			const host = render(markup)
			const root = requireValue(host.querySelector<HTMLElement>('[data-offers]'))
			const rest = [...root.querySelectorAll('[role="status"]')].map((line) => line.textContent)
			const offers = new Offers(root)
			try {
				expect([
					offers.element,
					offers.destroyed,
					root.querySelectorAll('form[aria-busy="false"]').length,
					[...root.querySelectorAll('[role="status"]')].map((line) => line.textContent),
				]).toStrictEqual([root, false, bound, rest])
				const button = requireValue(root.querySelector<HTMLElement>(control))
				button.click()
				const answered = root.outerHTML
				offers.destroy()
				expect([offers.destroyed, root.querySelectorAll('form[aria-busy]').length]).toStrictEqual([
					true,
					0,
				])
				const released = root.outerHTML
				button.click()
				expect([answered === released, root.outerHTML]).toStrictEqual([bound === 0, released])
			} finally {
				offers.destroy()
				host.remove()
			}
		},
	)
})
