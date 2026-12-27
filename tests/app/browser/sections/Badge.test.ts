import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	clickAccessible,
	matchesColor,
	measureContrast,
	parseCSSColor,
	pressKeys,
	readBackdrop,
	readClasses,
	readRing,
	readStyle,
	readToken,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Badge, collectNames } from '@app/browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import avatars from '../../../../app/browser/sections/avatars.html?raw'
import markup from '../../../../app/browser/sections/badge.html?raw'
import statusDots from '../../../../app/browser/sections/status-dots.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readPaintedContrast,
	readLineBoxes,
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
	['Badge', 'Glyph, dot, and outline'],
	['Badge', 'Seal, role, and plan'],
	['Badge', 'Labels in a menu'],
	['Badge', 'Count on an icon'],
	['Badge', 'Labels on product tiles'],
	['Avatars', 'Stack with a count'],
	['Avatars', 'Presence dots and story rings'],
	['Status dots', 'Rail of marks'],
] as const
// Names the elements whose boxes hold while the count changes.
const HELD = '.card, .card-body, button, figcaption'

describe('Badge', () => {
	describe('count beside a button at 390 px', () => {
		const boxes = new Set<string>()
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure at rest and at each change of the figure, so a case reads
		// the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Badge')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			const figure = resolveSpecimen('Count beside a button')
			const held = [...figure.querySelectorAll(HELD)]
			const observer = new MutationObserver(() => {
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
			})
			observer.observe(figure, { attributes: true, childList: true, subtree: true })
			observers.add(observer)
			figure.setAttribute('data-observed', '')
			await waitForPaint()
		})

		afterEach(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('counts from no badge through 9, 10, and 99+ and moves neither the button nor what stands beside it', async () => {
			const figure = resolveSpecimen('Count beside a button')
			const read = requireValue(figure.querySelector<HTMLElement>('[data-badge-read]'))
			const badge = requireValue(read.querySelector<HTMLElement>('.badge'))
			expect(readStyle(badge, 'visibility')).toBe('hidden')
			expect(page.getByRole('button', { name: 'Mark read', exact: true }).elements()).toEqual([
				read,
			])
			const next = requireValue(figure.querySelector<HTMLElement>('[data-badge-add="1"]'))
			const tens = requireValue(figure.querySelector<HTMLElement>('[data-badge-add="10"]'))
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
			expect(counts.slice(0, 10)).toStrictEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
			expect(counts.slice(-2)).toStrictEqual(['90', '99+'])
			expect(
				page.getByRole('button', { name: 'Mark read 99+ unread notices', exact: true }).elements(),
			).toEqual([read])
			await clickAccessible('button', 'Mark read 99+ unread notices')
			expect(readStyle(badge, 'visibility')).toBe('hidden')
			expect([...boxes]).toHaveLength(1)
		})
	})

	describe.each(LOOKS)(
		'badge and avatar forms in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			// One mount serves every case of a look, and each case reads its own figure.
			beforeAll(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await enterShowcaseRegion('Badge')
				await applyPack(packed)
				await applyTheme(mode)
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
				'keeps the %s specimen, %s, inside its frame at 390 px and 1280 px with its text over 4.5:1',
				async (region, title) => {
					await enterShowcaseRegion(region)
					const root = document.documentElement
					const figure = resolveSpecimen(title)
					// The shared text sweep leaves the body of a specimen card out, so the case reads every
					// painted element that holds a text of its own.
					const texts = [...figure.querySelectorAll('*')].filter(
						(element) =>
							element.checkVisibility() &&
							element.closest('.visually-hidden') === null &&
							[...element.childNodes].some(
								(node) => node instanceof Text && node.data.trim() !== '',
							),
					)
					expect(texts.some((element) => element.closest('.card-body') !== null)).toBe(true)
					for (const width of [390, 1280]) {
						await page.viewport(width, 844)
						await waitForPaint()
						expect(root.scrollWidth).toBe(root.clientWidth)
						const edge = figure.getBoundingClientRect().right
						expect(
							texts
								.flatMap((element) =>
									[...element.childNodes].some((node) => node instanceof Element)
										? []
										: readLineBoxes(element),
								)
								.filter((box) => box.right > edge),
						).toStrictEqual([])
					}
					expect(
						texts
							.filter((element) => readPaintedContrast(element) < 4.5)
							.map((element) => element.outerHTML),
					).toStrictEqual([])
				},
				60_000,
			)

			it('names each state by a glyph and a word, runs a live dot at badge size, and draws an outline in the color of its role', async () => {
				await enterShowcaseRegion('Badge')
				const figure = resolveSpecimen('Glyph, dot, and outline')
				const badges = [...figure.querySelectorAll<HTMLElement>('.badge')]
				const marks = badges.filter((badge) => badge.querySelector('svg[aria-hidden="true"]'))
				expect(marks.map((badge) => badge.innerText.trim())).toStrictEqual([
					'Delivered',
					'Held',
					'Refused',
				])
				const live = requireValue(figure.querySelector<HTMLElement>('.badge .status-dot-live'))
				const badge = requireValue(live.closest<HTMLElement>('.badge'))
				expect([readStyle(live, 'width'), readStyle(live, 'height')]).toStrictEqual([
					readStyle(badge, 'font-size'),
					readStyle(badge, 'font-size'),
				])
				expect(badge.textContent.replaceAll(/\s+/gu, ' ').trim()).toBe('Live: 3 in transit')
				// The dot adds nothing to the line, so a live badge stands as tall as one with a glyph.
				expect(badge.offsetHeight).toBe(requireValue(marks[0]).offsetHeight)
				const outlines = badges.filter((entry) => entry.matches('.border'))
				expect(outlines).toHaveLength(4)
				for (const [index, key] of ['success', 'primary', 'danger', 'secondary'].entries()) {
					const outline = requireValue(outlines[index])
					expect(readStyle(outline, 'background-color')).toBe('rgba(0, 0, 0, 0)')
					const edge = requireValue(parseCSSColor(readStyle(outline, 'border-top-color')))
					expect(matchesColor(edge, readToken(outline, `--bs-${key}`))).toBe(true)
				}
			}, 60_000)

			it('seals a verified name, labels a role and a plan, and marks menu rows and product tiles', async () => {
				await enterShowcaseRegion('Badge')
				const names = resolveSpecimen('Seal, role, and plan')
				expect(
					[...names.querySelectorAll('li')].map((row) =>
						row.textContent.replaceAll(/\s+/gu, ' ').trim(),
					),
				).toStrictEqual([
					'Northline Freight Verified carrier Pro',
					'Ines Duarte Admin',
					'Tomas Berg Driver',
				])
				const seal = requireValue(names.querySelector('svg'))
				expect(seal.classList).toContain('bi-patch-check-fill')
				const name = requireValue(seal.closest('li')?.querySelector('.fw-semibold'))
				const [glyph, text] = [seal.getBoundingClientRect(), requireValue(readLineBoxes(name)[0])]
				expect(glyph.left).toBeGreaterThanOrEqual(text.right)
				expect(
					Math.abs(glyph.top + glyph.height / 2 - (text.top + text.height / 2)),
				).toBeLessThanOrEqual(2)
				const rows = [...resolveSpecimen('Labels in a menu').querySelectorAll<HTMLElement>('a')]
				expect(rows.map((row) => row.innerText.split(/\s*\n\s*/u))).toStrictEqual([
					['Dispatch', 'v2.4'],
					['Prices', 'Beta'],
					['Board', '3 of 5'],
				])
				const ends = rows.map((row) =>
					requireValue(row.querySelector('.badge')).getBoundingClientRect().right.toFixed(1),
				)
				expect(new Set(ends).size).toBe(1)
				const tiles = [
					...resolveSpecimen('Labels on product tiles').querySelectorAll<HTMLElement>('.col'),
				]
				expect(tiles.map((tile) => tile.querySelector('.badge')?.textContent.trim())).toStrictEqual(
					['In stock', 'Low stock', 'Sold out'],
				)
				for (const tile of tiles) expect(tile.querySelectorAll('.badge svg')).toHaveLength(1)
			}, 60_000)

			it('counts the checked filters on the corner of an icon button, names the count, says it, and holds the button and the focus', async () => {
				await enterShowcaseRegion('Badge')
				const figure = resolveSpecimen('Count on an icon')
				const button = requireValue(
					figure.querySelector<HTMLElement>('[data-bs-toggle="collapse"]'),
				)
				const badge = requireValue(button.querySelector<HTMLElement>('.badge'))
				const line = requireValue(figure.querySelector('[role="status"]'))
				const panel = requireValue(figure.querySelector<HTMLElement>('.collapse'))
				const rest = [button.offsetWidth, button.offsetHeight]
				expect(figure.querySelectorAll('button:not(figcaption *)')).toHaveLength(1)
				expect([button.ariaLabel, button.title]).toStrictEqual(['2 filters', '2 filters'])
				button.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the filters are open',
					() => panel.matches('.collapse.show'),
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(button)
				expect(readRing(button)).toBeDefined()
				const inputs = [...panel.querySelectorAll('input')]
				const height = figure.getBoundingClientRect().height
				for (const [index, count, name, text] of [
					[2, '3', '3 filters', '3 filters are on.'],
					[0, '2', '2 filters', '2 filters are on.'],
					[1, '1', '1 filter', '1 filter is on.'],
					[2, '0', 'Filters', 'No filter is on.'],
				] as const) {
					const input = requireValue(inputs[index])
					input.focus()
					await pressKeys('{ }')
					await waitForPaint()
					expect(document.activeElement).toBe(input)
					expect([
						badge.textContent,
						button.ariaLabel,
						button.title,
						line.textContent,
					]).toStrictEqual([count, name, name, text])
					expect(badge.checkVisibility({ visibilityProperty: true })).toBe(count !== '0')
					// The count centers on the corner, whatever its width.
					const [box, mark] = [button.getBoundingClientRect(), badge.getBoundingClientRect()]
					expect(Math.abs(mark.left + mark.width / 2 - box.right)).toBeLessThanOrEqual(1.5)
					expect(Math.abs(mark.top + mark.height / 2 - box.top)).toBeLessThanOrEqual(1.5)
					expect([button.offsetWidth, button.offsetHeight]).toStrictEqual(rest)
					expect(figure.getBoundingClientRect().height).toBe(height)
				}
			}, 60_000)

			it('overlaps a crew in one stack that ends in a spoken count, and covers no initials', async () => {
				await enterShowcaseRegion('Avatars')
				const figure = resolveSpecimen('Stack with a count')
				const stacks = [...figure.querySelectorAll<HTMLElement>('.avatar-group')]
				expect(
					stacks.map((stack) =>
						[...(stack.lastElementChild?.children ?? [])].map((part) => [
							part.textContent,
							part.getAttribute('aria-hidden') ?? part.className,
						]),
					),
				).toStrictEqual([
					[
						['+3', 'true'],
						['3 more drivers', 'visually-hidden'],
					],
					[
						['+12', 'true'],
						['12 more drivers', 'visually-hidden'],
					],
				])
				for (const stack of stacks) {
					const items = [...stack.children].map((item) => item.getBoundingClientRect())
					expect(items.length).toBeGreaterThan(2)
					for (const [index, next] of items.slice(1).entries()) {
						const box = requireValue(items[index])
						const item = requireValue(stack.children[index])
						expect(box.right - next.left).toBeCloseTo(box.width / 5, 0)
						expect(readLineBoxes(item).filter((run) => run.right > next.left)).toStrictEqual([])
					}
					for (const item of stack.children) {
						// The ring takes the color of the surface under the stack, so it reads as a gap.
						const ring = requireValue(
							parseCSSColor(requireValue(readStyle(item, 'box-shadow').match(/^.*?\)/u))[0]),
						)
						expect(matchesColor(ring, readBackdrop(stack, CANVAS_COLOR))).toBe(true)
					}
				}
			}, 60_000)

			it('sets a presence dot with a spoken word at the corner of an avatar and a story ring inside its square', async () => {
				await enterShowcaseRegion('Avatars')
				const figure = resolveSpecimen('Presence dots and story rings')
				const dots = [...figure.querySelectorAll<HTMLElement>('.status-dot')]
				expect(
					dots.map((dot) => dot.parentElement?.querySelector('.visually-hidden')?.textContent),
				).toStrictEqual(['On duty', 'On a break', 'Off duty'])
				for (const dot of dots) {
					const holder = requireValue(dot.closest('.position-relative')).getBoundingClientRect()
					const mark = dot.getBoundingClientRect()
					expect([mark.right, mark.bottom]).toStrictEqual([holder.right, holder.bottom])
					expect(mark.width).toBeLessThanOrEqual(holder.width * 0.4)
				}
				const rings = [...figure.querySelectorAll<HTMLImageElement>('img.border')]
				expect(rings.map((ring) => ring.alt)).toStrictEqual([
					'Lena Moss, unseen update',
					'Kai Ito, seen update',
				])
				for (const ring of rings) {
					expect([ring.offsetWidth, ring.offsetHeight]).toStrictEqual([40, 40])
				}
				// The ring of an unseen update stands out, and a seen one reads quieter beside it.
				const [unseen, seen] = rings.map((ring) =>
					measureContrast(
						requireValue(parseCSSColor(readStyle(ring, 'border-top-color'))),
						readBackdrop(ring, CANVAS_COLOR),
					),
				)
				expect(unseen).toBeGreaterThanOrEqual(3)
				expect(seen).toBeLessThan(requireValue(unseen))
			}, 60_000)

			it('opens each row of the rail of marks with one status dot, its word, its sentence, and its time, with no timeline ring', async () => {
				await enterShowcaseRegion('Status dots')
				const figure = resolveSpecimen('Rail of marks')
				const list = requireValue(figure.querySelector('ol.list-group'))
				expect(list.classList.contains('timeline')).toBe(false)
				const rows = [...list.querySelectorAll('li')]
				expect(rows).toHaveLength(4)
				expect(
					rows.map((row) => [
						row.querySelectorAll('.status-dot').length,
						row.querySelector('.status-dot')?.getAttribute('aria-hidden'),
						row.querySelector('.fw-semibold')?.textContent.trim(),
						row.querySelector('time')?.hasAttribute('datetime'),
					]),
				).toStrictEqual([
					[1, 'true', 'Delivered', true],
					[1, 'true', 'Delayed', true],
					[1, 'true', 'Received', true],
					[1, 'true', 'Departed', true],
				])
				for (const row of rows) {
					const dot = requireValue(row.querySelector('.status-dot')).getBoundingClientRect()
					const word = requireValue(row.querySelector('.fw-semibold')).getBoundingClientRect()
					expect(dot.right).toBeLessThanOrEqual(word.left)
				}
			}, 60_000)
		},
	)

	it.each([
		['badge', markup, 5],
		['avatars', avatars, 2],
		['status-dots', statusDots, 1],
	] as const)(
		'carries no style attribute and only registry and glyph classes in the added specimens of %s',
		(_id, text, count) => {
			const host = document.createElement('div')
			host.innerHTML = text
			const figures = [...host.querySelectorAll('figure')].filter((figure) =>
				SPECIMENS.some(
					([, title]) =>
						title === figure.querySelector('figcaption .fw-semibold')?.textContent.trim(),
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

	it('starts nothing until a press and answers no control after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const counts = new Badge(host)
		try {
			expect(counts.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const buttons = [...host.querySelectorAll<HTMLElement>('#badge-button-count button')]
			const count = requireValue(host.querySelector<HTMLElement>('[data-badge-count]'))
			requireValue(buttons[1]).click()
			expect(count.textContent).toBe('1 unread notice')
			counts.destroy()
			counts.destroy()
			expect(counts.destroyed).toBe(true)
			const held = host.innerHTML
			for (const button of buttons) button.click()
			expect(host.innerHTML).toBe(held)
		} finally {
			counts.destroy()
			host.remove()
		}
	})
})
