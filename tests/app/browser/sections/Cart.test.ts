import type { FormSubmission } from '@orkestrel/form'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readClasses,
	readColorContrast,
	readName,
	readRing,
	readStyle,
	render,
	sendProtocol,
	sendTouch,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { createVeneerForm } from '@src/browser'
import { Cart, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/cart.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readPaintedContrast,
	readLabelledButton,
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
const TITLES = [
	'Cart page',
	'Cart drawer',
	'Empty cart',
	'One-page checkout',
	'Invoice',
	'Autofill tokens',
] as const
// The caption holds the page's own code buttons, which no specimen owns.
const CONTROLS = ':is(button, input, select, a.btn):not(figcaption *)'
// A visually-hidden run is clipped to one pixel, so its text box says nothing about the frame.
const DRAWN = ':not(.visually-hidden, :has(.visually-hidden))'
const SUMS = ['subtotal', 'shipping', 'tax', 'total'] as const

describe('Cart specimens', () => {
	// One mount serves every look and the behavior: a look changes the paint alone, and each case
	// returns the cart it changes to its first state.
	beforeAll(async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Cart')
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

		it('keeps every specimen inside its frame at 390 px and 1280 px with a gap between its blocks, targets of 44 px on the phone, its text over 4.5:1, and its marks over 3:1', async () => {
			const root = document.documentElement
			const figures = TITLES.map((title) => resolveSpecimen(title))
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(root.scrollWidth).toBe(root.clientWidth)
				for (const figure of figures) {
					const body = requireValue(figure.querySelector('.card-body'))
					const edge = body.getBoundingClientRect().right
					expect(
						[...body.querySelectorAll(DRAWN)]
							.filter((part) => part.checkVisibility({ visibilityProperty: true }))
							.flatMap((part) => [part.getBoundingClientRect(), ...readLineBoxes(part)])
							.filter((box) => box.right > edge),
					).toStrictEqual([])
					const gaps = [body, ...body.querySelectorAll('.d-flex, .vstack')]
						.map((block) =>
							[...block.children]
								.filter(
									(child) =>
										child.checkVisibility({ visibilityProperty: true }) &&
										!child.matches('.offcanvas'),
								)
								.map((child) => child.getBoundingClientRect()),
						)
						.flatMap((boxes) =>
							boxes.slice(1).map((box, index) => {
								const last = requireValue(boxes[index])
								return Math.max(box.top - last.bottom, box.left - last.right)
							}),
						)
					expect(gaps.filter((space) => space < 4)).toStrictEqual([])
				}
			}
			await page.viewport(390, 844)
			await waitForPaint()
			for (const figure of figures) {
				expect(
					[...figure.querySelectorAll<HTMLElement>(CONTROLS)]
						.filter(
							(control) =>
								control.checkVisibility() &&
								Math.min(control.offsetHeight, control.offsetWidth) < 44,
						)
						.map((control) => control.outerHTML),
				).toStrictEqual([])
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility() &&
						element.closest('[aria-disabled="true"]') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(texts.some((element) => element.closest('.card-body') !== null)).toBe(true)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
				expect(
					[...figure.querySelectorAll('svg, .status-dot')]
						.filter(
							(mark) =>
								mark.checkVisibility({ visibilityProperty: true }) &&
								mark.closest('[aria-disabled="true"]') === null,
						)
						.filter(
							(mark) =>
								(mark.matches('svg')
									? readColorContrast(requireValue(mark.parentElement), readStyle(mark, 'color'))
									: readMarkContrast(mark)) < 3,
						),
				).toStrictEqual([])
			}
		}, 60_000)

		it('keeps the open drawer inside its width, with targets of 44 px and its text over 4.5:1, and reads the need of a refused field over 4.5:1', async () => {
			const figure = resolveSpecimen('Cart drawer')
			const panel = requireValue(figure.querySelector<HTMLElement>('.offcanvas'))
			requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="offcanvas"]')).click()
			await waitForCondition(
				'the drawer is open',
				() => panel.matches('.show:not(.showing)'),
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(panel.scrollWidth).toBe(panel.clientWidth)
			expect(
				[...panel.querySelectorAll<HTMLElement>(CONTROLS)]
					.filter(
						(control) =>
							control.checkVisibility() && Math.min(control.offsetHeight, control.offsetWidth) < 44,
					)
					.map((control) => control.outerHTML),
			).toStrictEqual([])
			const texts = [...panel.querySelectorAll('*')].filter(
				(element) =>
					element.checkVisibility({ visibilityProperty: true }) &&
					element.closest('[aria-disabled="true"]') === null &&
					[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
			)
			expect(texts.length).toBeGreaterThan(4)
			expect(
				texts
					.filter((element) => readPaintedContrast(element) < 4.5)
					.map((element) => element.outerHTML),
			).toStrictEqual([])
			await pressKeys('{Escape}')
			await waitForCondition(
				'the drawer is closed',
				() => !panel.matches('.show, .hiding'),
				COMPONENT_WAIT,
			)
			const form = requireValue(resolveSpecimen('One-page checkout').querySelector('form'))
			requireValue(form.querySelector<HTMLElement>('[type="submit"]')).click()
			await waitForPaint()
			const need = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="code"]'))
			expect(need.innerText).toBe('Enter 3 digits.')
			expect(readPaintedContrast(need)).toBeGreaterThan(4.5)
			form.reset()
		}, 60_000)
	})

	// A look changes no box and no answer, so the states of a control run in one look, on their own mount.
	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			localStorage.removeItem(PACK_STORAGE)
			await buildShowcase()
			await applyTheme('light')
			await enterShowcaseRegion('Cart')
		}, 120_000)

		it('steps and types a quantity between its floor and its ceiling by a pointer, a touch, and keys, and moves the line total and the summary with one spoken line', async () => {
			const figure = resolveSpecimen('Cart page')
			const [strap, blanket] = figure.querySelectorAll<HTMLElement>('[data-cart-line]')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const sums = SUMS.map((sum) => requireValue(figure.querySelector(`[data-cart-sum="${sum}"]`)))
			const amount = requireValue(strap?.querySelector('[data-cart-amount]'))
			const field = requireValue(strap?.querySelector('input'))
			const more = readLabelledButton(figure, 'More Ratchet strap')
			const fewer = readLabelledButton(figure, 'Fewer Ratchet strap')
			const parts = [...figure.querySelectorAll('.card-body *')].filter((part) =>
				part.checkVisibility(),
			)
			const boxes = readOffsetBoxes(
				parts.filter((part) => part.matches('button, input, li, dl, [role="status"], .card')),
				figure,
			)
			expect(figure.querySelectorAll('[role="status"]')).toHaveLength(1)
			expect([amount.textContent.trim(), ...sums.map((sum) => sum.textContent)]).toStrictEqual([
				'€36.80',
				'€73.80',
				'€12.00',
				'€14.76',
				'€100.56',
			])
			expect(readName(field)).toBe('Quantity of Ratchet strap')
			await userEvent.click(more)
			expect([field.value, amount.textContent, document.activeElement]).toStrictEqual([
				'3',
				'€55.20',
				more,
			])
			expect(sums.map((sum) => sum.textContent)).toStrictEqual([
				'€92.20',
				'€12.00',
				'€18.44',
				'€122.64',
			])
			expect(line.textContent).toBe('Ratchet strap: 3 for €55.20. The total is €122.64.')
			fewer.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForPaint()
			await sendTouch('touchStart', fewer, { x: 12, y: 12 })
			await sendTouch('touchEnd')
			await waitForCondition('the touch takes one off', () => field.value === '2')
			fewer.focus()
			await pressKeys('{Enter}')
			expect([field.value, fewer.ariaDisabled, document.activeElement]).toStrictEqual([
				'1',
				'true',
				fewer,
			])
			expect(readRing(fewer)).toBeDefined()
			await pressKeys('{Enter}')
			expect(field.value).toBe('1')
			expect(line.textContent).toBe('Ratchet strap: 1 for €18.40. The total is €78.48.')
			await userEvent.fill(field, '0')
			expect([
				field.ariaInvalid,
				field.classList.contains('is-invalid'),
				field.classList.contains('border-danger'),
				amount.textContent,
			]).toStrictEqual(['true', true, false, '€18.40'])
			expect(line.textContent).toBe('Ratchet strap takes a whole number from 1 to 99.')
			await pressKeys('{Tab}')
			expect([
				field.value,
				field.ariaInvalid,
				field.classList.contains('is-invalid'),
			]).toStrictEqual(['1', 'false', false])
			expect(line.textContent).toBe('Ratchet strap stays at 1.')
			await userEvent.fill(field, '99')
			expect([more.ariaDisabled, amount.textContent]).toStrictEqual(['true', '€1,821.60'])
			expect(sums.map((sum) => sum.textContent)).toStrictEqual([
				'€1,858.60',
				'Free',
				'€371.72',
				'€2,230.32',
			])
			expect(blanket?.querySelector('input')?.value).toBe('1')
			expect(
				readOffsetBoxes(
					parts.filter((part) => part.matches('button, input, li, dl, [role="status"], .card')),
					figure,
				),
			).toStrictEqual(boxes)
			expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
			await userEvent.fill(field, '2')
			expect(sums.map((sum) => sum.textContent)).toStrictEqual([
				'€73.80',
				'€12.00',
				'€14.76',
				'€100.56',
			])
		}, 60_000)

		it('removes a line and brings it back in its place with Undo, keeps the focus in the cart, and empties and refills it', async () => {
			const figure = resolveSpecimen('Cart page')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const undo = requireValue(figure.querySelector<HTMLElement>('[data-cart-undo]'))
			const empty = requireValue(figure.querySelector('[data-cart-empty]'))
			const full = requireValue(figure.querySelector('[data-cart-full]'))
			const total = requireValue(figure.querySelector('[data-cart-sum="total"]'))
			const lines = [...figure.querySelectorAll('[data-cart-line]')]
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(false)
			const top = undo.getBoundingClientRect().top + scrollY
			await userEvent.click(readLabelledButton(figure, 'Remove Cargo blanket'))
			expect([lines.map((row) => row.checkVisibility()), document.activeElement]).toStrictEqual([
				[true, false, true],
				readLabelledButton(figure, 'Remove Corner boards'),
			])
			expect(line.textContent).toBe('Cargo blanket is removed. The total is €71.76.')
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(true)
			expect(undo.getBoundingClientRect().top + scrollY).toBeCloseTo(top, 0)
			expect(readName(undo)).toBe('Undo, bring back Cargo blanket')
			undo.focus()
			await pressKeys('{Enter}')
			expect([lines.map((row) => row.checkVisibility()), document.activeElement]).toStrictEqual([
				[true, true, true],
				readLabelledButton(figure, 'Remove Cargo blanket'),
			])
			expect(line.textContent).toBe('Cargo blanket is back. The total is €100.56.')
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(false)
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(readLabelledButton(figure, 'Remove Corner boards'))
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(readLabelledButton(figure, 'Remove Ratchet strap'))
			await pressKeys('{Enter}')
			expect([lines.some((row) => row.checkVisibility()), document.activeElement]).toStrictEqual([
				false,
				undo,
			])
			expect(readRing(undo)).toBeDefined()
			expect(line.textContent).toBe('Ratchet strap is removed. The cart is empty.')
			expect([empty.checkVisibility(), full.checkVisibility(), total.textContent]).toStrictEqual([
				true,
				false,
				'€0.00',
			])
			await pressKeys('{Enter}')
			undo.click()
			undo.click()
			expect(lines.map((row) => row.checkVisibility())).toStrictEqual([true, true, true])
			expect([empty.checkVisibility(), full.checkVisibility(), total.textContent]).toStrictEqual([
				false,
				true,
				'€100.56',
			])
		}, 60_000)

		it('opens the drawer from a button that names the count, changes the cart inside it, closes back to the button, and hands its total to the checkout', async () => {
			const figure = resolveSpecimen('Cart drawer')
			const button = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="offcanvas"]'))
			const panel = requireValue(figure.querySelector<HTMLElement>('.offcanvas'))
			const line = requireValue(panel.querySelector('[role="status"]'))
			expect(readName(button)).toBe('Cart items: 7')
			button.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the drawer is open',
				() => panel.matches('.show:not(.showing)'),
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(readName(panel)).toBe('Cart')
			expect(panel.contains(document.activeElement)).toBe(true)
			const more = readLabelledButton(panel, 'More Cargo blanket')
			await userEvent.click(more)
			expect(document.activeElement).toBe(more)
			expect(line.textContent).toBe('Cargo blanket: 2 for €48.00. The total is €129.36.')
			await userEvent.click(readLabelledButton(panel, 'Remove Ratchet strap'))
			expect(line.textContent).toBe('Ratchet strap is removed. The total is €85.20.')
			expect(readName(button)).toBe('Cart items: 6')
			await pressKeys('{Escape}')
			await waitForCondition(
				'the drawer is closed and its button has the focus',
				() => !panel.matches('.show, .hiding') && document.activeElement === button,
				COMPONENT_WAIT,
			)
			await pressKeys('{Enter}')
			await waitForCondition(
				'the drawer is open again',
				() => panel.matches('.show:not(.showing)'),
				COMPONENT_WAIT,
			)
			await userEvent.click(requireValue(panel.querySelector('[data-cart-checkout]')))
			const checkout = resolveSpecimen('One-page checkout')
			const heading = requireValue(checkout.querySelector('#cart-checkout-heading'))
			await waitForCondition(
				'the checkout heading has the focus',
				() => !panel.matches('.show, .hiding') && document.activeElement === heading,
				COMPONENT_WAIT,
			)
			expect(checkout.querySelector('[data-cart-sum="total"]')?.textContent).toBe('€85.20')
			requireValue(panel.querySelector<HTMLElement>('[data-cart-undo]')).click()
			readLabelledButton(panel, 'Fewer Cargo blanket').click()
			expect(panel.querySelector('[data-cart-sum="total"]')?.textContent).toBe('€100.56')
			const cart = resolveSpecimen('Cart page')
			requireValue(cart.querySelector<HTMLElement>('[data-cart-checkout]')).click()
			expect(checkout.querySelector('[data-cart-sum="total"]')?.textContent).toBe('€100.56')
		}, 60_000)

		it('states an empty cart with the way back to the shop', async () => {
			const figure = resolveSpecimen('Empty cart')
			const link = requireValue(figure.querySelector<HTMLAnchorElement>('a.btn'))
			expect(figure.querySelector('.card-body')?.textContent).toContain('Your cart is empty')
			expect([link.textContent.trim(), link.hash]).toStrictEqual(['Shop', '#card'])
			const trigger = document.querySelector('[data-bs-target="#cart-drawer-panel"]')
			const caption = requireValue(trigger?.closest('figure')?.querySelector('figcaption'))
			requireValue(
				[...caption.querySelectorAll('button')].filter((button) => button.checkVisibility()).at(-1),
			).focus()
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(link)
			expect(readRing(link)).toBeDefined()
		}, 60_000)

		it('refuses a checkout with an open field, locks fields during Review without moving the baseline, returns on Edit, and pays once', async () => {
			const figure = resolveSpecimen('One-page checkout')
			const form = requireValue(figure.querySelector('form'))
			const adapter = createVeneerForm(form)
			const line = requireValue(figure.querySelector('[role="status"]'))
			const email = requireValue(form.querySelector<HTMLInputElement>('[name="email"]'))
			const city = requireValue(form.querySelector<HTMLInputElement>('[name="city"]'))
			const code = requireValue(form.querySelector<HTMLInputElement>('[name="code"]'))
			const review = requireValue(form.querySelector('[type="submit"]'))
			const fieldsets = [...form.querySelectorAll('fieldset')]
			const steps = [...form.querySelectorAll('.level > .tab-pane')]
			const submitted = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
			adapter.binding.emitter.on('submit', submitted.handler)
			const framed = form.querySelectorAll(
				'fieldset, input, select, .level, [role="status"], button',
			)
			const boxes = readOffsetBoxes(framed, form)
			const rest = line.textContent
			expect(
				[...form.querySelectorAll('input, select')].map((entry) =>
					entry.getAttribute('autocomplete'),
				),
			).toStrictEqual([
				'email',
				'tel',
				'name',
				'address-line1',
				'postal-code',
				'address-level2',
				'country',
				'cc-number',
				'cc-exp',
				'cc-csc',
			])
			expect(form.querySelectorAll('.is-invalid')).toHaveLength(0)
			await userEvent.click(review)
			expect([
				steps.findIndex((step) => step.matches('.active')),
				document.activeElement,
				line.textContent,
			]).toStrictEqual([0, code, '1 field needs an answer.'])
			await expect.element(code).toHaveAccessibleDescription('Enter 3 digits.')
			await userEvent.fill(email, 'mara')
			await userEvent.click(review)
			expect([document.activeElement, line.textContent]).toStrictEqual([
				email,
				'2 fields need an answer.',
			])
			expect(readOffsetBoxes(framed, form)).toStrictEqual(boxes)
			await userEvent.fill(email, 'mara@harbor.example')
			await userEvent.fill(code, '204')
			expect(form.querySelectorAll('.is-invalid')).toHaveLength(0)
			await userEvent.click(review)
			await waitForPaint()
			expect(steps.findIndex((step) => step.matches('.active'))).toBe(1)
			expect(document.activeElement?.textContent.trim()).toBe('Review')
			expect(line.textContent).toBe('Check the details, then pay.')
			expect(fieldsets.every((set) => set.disabled)).toBe(true)
			expect(submitted.calls[0]?.[0].values).toStrictEqual({
				email: 'mara@harbor.example',
				phone: '+47 555 01 42',
				name: 'Mara Lind',
				street: '12 Quay Street',
				postcode: '0150',
				city: 'Oslo',
				country: 'NO',
				card: '4111 1111 1111 1111',
				expires: '09/28',
				code: '204',
			})
			adapter.binding.emitter.off('submit', submitted.handler)
			expect([
				adapter.document.pending,
				adapter.document.errors,
				adapter.document.baseline.email,
				adapter.document.baseline.code,
				form.querySelectorAll('.is-invalid, [aria-invalid="true"]').length,
				form.querySelectorAll('[data-vn-feedback].d-block').length,
			]).toStrictEqual([undefined, [], 'mara.lind@harbor.example', undefined, 0, 0])
			expect(
				Object.fromEntries(
					[...form.querySelectorAll<HTMLElement>('[data-cart-entry]')].map((entry) => [
						entry.dataset.cartEntry,
						entry.textContent,
					]),
				),
			).toStrictEqual({
				email: 'mara@harbor.example',
				name: 'Mara Lind',
				street: '12 Quay Street',
				postcode: '0150',
				city: 'Oslo',
				country: 'Norway',
				card: '1111',
			})
			expect(readOffsetBoxes(framed, form)).toStrictEqual(boxes)
			await userEvent.click(requireValue(form.querySelector('[data-cart-edit]')))
			expect([
				steps.findIndex((step) => step.matches('.active')),
				document.activeElement,
				line.textContent,
				fieldsets.every((set) => !set.disabled),
			]).toStrictEqual([0, email, rest, true])
			await userEvent.fill(city, 'Bergen')
			await userEvent.click(review)
			expect(form.querySelector('[data-cart-entry="city"]')?.textContent).toBe('Bergen')
			expect(fieldsets.every((set) => set.disabled)).toBe(true)
			await userEvent.click(requireValue(form.querySelector('[data-cart-pay]')))
			expect([steps.findIndex((step) => step.matches('.active')), line.textContent]).toStrictEqual([
				2,
				'Paid €100.56.',
			])
			expect(document.activeElement?.textContent.trim()).toBe('Paid')
			expect(email.matches(':disabled')).toBe(true)
			expect(readOffsetBoxes(framed, form)).toStrictEqual(boxes)
			await userEvent.click(requireValue(form.querySelector('[data-cart-restart]')))
			expect([
				steps.findIndex((step) => step.matches('.active')),
				document.activeElement,
				line.textContent,
			]).toStrictEqual([0, email, rest])
			expect([city.value, code.value]).toStrictEqual(['Oslo', ''])
			await userEvent.click(review)
			expect([document.activeElement, line.textContent]).toStrictEqual([
				code,
				'1 field needs an answer.',
			])
			form.reset()
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
		}, 60_000)

		it('keeps every checkout field box in place at 320 px when every field refuses', async () => {
			await page.viewport(320, 844)
			await waitForPaint()
			const figure = resolveSpecimen('One-page checkout')
			const form = requireValue(figure.querySelector('form'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const inputs = [...form.querySelectorAll<HTMLInputElement>('input')]
			const controls = [...form.querySelectorAll('input, select')]
			for (const input of inputs) await userEvent.clear(input)
			await waitForPaint()
			const before = readOffsetBoxes(controls, form)
			await userEvent.click(requireValue(form.querySelector('[type="submit"]')))
			await waitForPaint()
			const feedbacks = [...form.querySelectorAll<HTMLElement>('[data-vn-feedback]')]
			expect(line.textContent).toBe(`${inputs.length} fields need an answer.`)
			expect(feedbacks.every((entry) => entry.classList.contains('d-block'))).toBe(true)
			expect(readOffsetBoxes(controls, form)).toStrictEqual(before)
			form.reset()
		}, 60_000)

		it('takes the amounts of the cart to the checkout and opens a paid one again', async () => {
			const figure = resolveSpecimen('Cart page')
			const checkout = resolveSpecimen('One-page checkout')
			const code = requireValue(checkout.querySelector<HTMLInputElement>('[name="code"]'))
			const button = requireValue(figure.querySelector<HTMLElement>('[data-cart-checkout]'))
			await userEvent.fill(code, '204')
			requireValue(checkout.querySelector<HTMLElement>('[type="submit"]')).click()
			requireValue(checkout.querySelector<HTMLElement>('[data-cart-pay]')).click()
			expect(code.matches(':disabled')).toBe(true)
			await userEvent.click(readLabelledButton(figure, 'More Corner boards'))
			await userEvent.click(button)
			expect(document.activeElement).toBe(checkout.querySelector('#cart-checkout-heading'))
			expect([code.matches(':disabled'), code.value]).toStrictEqual([false, ''])
			expect(
				SUMS.map((sum) => checkout.querySelector(`[data-cart-sum="${sum}"]`)?.textContent),
			).toStrictEqual(['€77.05', '€12.00', '€15.41', '€104.46'])
			await userEvent.click(readLabelledButton(figure, 'Fewer Corner boards'))
			await userEvent.click(button)
			expect(checkout.querySelector('[data-cart-sum="total"]')?.textContent).toBe('€100.56')
		}, 60_000)

		it('adds the lines of the invoice up to its total and prints its sheet alone', async () => {
			const figure = resolveSpecimen('Invoice')
			const sheet = requireValue(figure.querySelector<HTMLElement>('[data-print-sheet]'))
			const rows = [...sheet.querySelectorAll('tbody tr, tfoot tr')].map((row) =>
				[...row.querySelectorAll('td')].map((cell) =>
					Number(cell.textContent.replaceAll(/[^\d.]/gu, '')),
				),
			)
			// The amounts are whole euros and halves of one, so their sums are exact.
			expect(rows).toStrictEqual([
				[4, 185, 4 * 185],
				[1, 65, 65],
				[4, 12.5, 4 * 12.5],
				[740 + 65 + 50],
				[855 / 5],
				[855 + 171],
			])
			expect([...sheet.querySelectorAll('time')].map((time) => time.textContent)).toStrictEqual(
				[...sheet.querySelectorAll('time')].map((time) => time.dateTime),
			)
			const { print } = window
			const printed = createRecorder<readonly []>()
			window.print = printed.handler
			try {
				await userEvent.click(requireValue(figure.querySelector('[data-print-button]')))
				expect(printed.count).toBe(1)
				await sendProtocol('Emulation.setEmulatedMedia', { media: 'print' })
				await waitForPaint()
				expect(sheet.checkVisibility({ visibilityProperty: true })).toBe(true)
				expect(
					[...document.querySelectorAll('figure, nav, button')].filter(
						(element) =>
							!element.contains(sheet) && element.checkVisibility({ visibilityProperty: true }),
					),
				).toStrictEqual([])
			} finally {
				await sendProtocol('Emulation.setEmulatedMedia', { media: '' })
				window.dispatchEvent(new Event('afterprint'))
				window.print = print
			}
		}, 60_000)
	})
})

describe('Cart', () => {
	it('carries no style attribute and only registry classes', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect(
			[...host.querySelectorAll('figcaption > :first-child')].map((title) => title.textContent),
		).toStrictEqual([...TITLES])
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('changes nothing on load, and answers no control after destroy', () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-cart]'))
		const baskets = [...host.querySelectorAll('[data-cart-basket]')]
		const form = requireValue(host.querySelector<HTMLFormElement>('[data-cart-form]'))
		const basketsBefore = baskets.map((basket) => basket.innerHTML)
		const formBefore = form.outerHTML
		const cart = new Cart(host)
		try {
			expect(cart.element).toBe(host)
			expect(baskets.map((basket) => basket.innerHTML)).toStrictEqual(basketsBefore)
			expect(form.querySelectorAll('.is-invalid')).toHaveLength(0)
			readLabelledButton(host, 'More Ratchet strap').click()
			expect(baskets[0]?.innerHTML).not.toBe(basketsBefore[0])
			expect(cart.destroyed).toBe(false)
			cart.destroy()
			cart.destroy()
			expect(cart.destroyed).toBe(true)
			expect(form.outerHTML).toBe(formBefore)
			const after = host.innerHTML
			for (const control of host.querySelectorAll<HTMLElement>(
				'[data-cart-step], [data-cart-remove], [data-cart-undo], [data-cart-edit], [data-cart-pay], [data-cart-restart]',
			))
				control.click()
			expect(host.innerHTML).toBe(after)
		} finally {
			cart.destroy()
			fixture.remove()
		}
	})
})
