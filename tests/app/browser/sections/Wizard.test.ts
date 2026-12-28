import { createRecorder, requireValue } from '@orkestrel/test'
import { pressKeys, readAccessibilityNode, readClasses, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Wizard, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import cart from '../../../../app/browser/sections/cart.html?raw'
import markup from '../../../../app/browser/sections/form-wizard.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	findWizardButton,
	findWizardField,
	findWizardStep,
	readOffsetBoxes,
	readWizard,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
	walkWizard,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const BOOKING_LINES = [
	'Step 1 of 4: Parcel (secondary)',
	'Parcel: 1 field needs attention. (danger)',
	'Step 2 of 4: Pickup (secondary)',
	'Pickup: 1 field needs attention. (danger)',
	'Step 3 of 4: Delivery (secondary)',
	'Step 4 of 4: Review (secondary)',
]
const SPECIMENS = [
	['Booking in four steps', BOOKING_LINES],
	['Steps down the side', BOOKING_LINES],
	[
		'Checkout in three steps',
		[
			'Step 1 of 3: Contact (secondary)',
			'Step 2 of 3: Address (secondary)',
			'Address: 1 field needs attention. (danger)',
			'Step 3 of 3: Payment (secondary)',
			'Payment: 1 field needs attention. (danger)',
		],
	],
] as const
const TITLES = [
	'Booking in four steps',
	'Steps down the side',
	'Checkout in three steps',
	'Wizard attributes',
	'Options and methods',
	'Commands and events',
	'Classes and states',
]
// The answer of each field a specimen leaves open.
const ANSWERS: ReadonlyMap<string, string> = new Map([
	['weight', '120'],
	['origin', 'Oslo'],
	['city', 'Oslo'],
	['code', '305'],
])
// One valid answer for every required field across the three wizard specimens.
const ALL_ANSWERS: ReadonlyMap<string, string> = new Map([
	['contents', 'Brake discs'],
	['weight', '120'],
	['origin', 'Oslo'],
	['date', '2027-01-12'],
	['destination', 'Gdańsk'],
	['email', 'mara.lind@harbor.example'],
	['phone', '+47 555 01 42'],
	['name', 'Mara Lind'],
	['street', '12 Quay Street'],
	['postcode', '0150'],
	['city', 'Oslo'],
	['card', '4111 1111 1111 1111'],
	['expires', '09/28'],
	['code', '305'],
])
const START = { shown: ['parcel'], line: 'Step 1 of 4: Parcel', current: 0, open: [] }

describe('Wizard specimens', () => {
	// One mount serves every look and the behavior: a look changes the paint alone, and each walk
	// ends in Restart, which returns the first state.
	beforeAll(async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Form wizard')
	}, 120_000)

	beforeEach(async () => {
		await page.viewport(1280, 844)
		await waitForPaint()
	})

	afterAll(async () => {
		localStorage.removeItem(PACK_STORAGE)
		await resetShowcase(VIEWPORT)
	})

	describe.each(LOOKS)('in the %s pack and %s mode', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(packed)
			await applyTheme(mode)
		}, 60_000)

		it.each(SPECIMENS)(
			'keeps every state of %s inside its frame at 390 px and 1280 px, with a gap between its blocks, no move at a refusal, targets of 44 px on the phone, its text over 4.5:1, and its marks over 3:1',
			async (title, lines) => {
				const figure = resolveSpecimen(title)
				expect(figure.querySelectorAll('.btn-primary')).toHaveLength(1)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(await walkWizard(figure, ANSWERS)).toStrictEqual({ findings: [], lines })
				}
			},
			120_000,
		)

		it('shows the markers in a row from md, down the side from lg, and the line alone below', async () => {
			const forms = ['Booking in four steps', 'Steps down the side'].map((title) =>
				requireValue(resolveSpecimen(title).querySelector('form')),
			)
			const readings: unknown[] = []
			for (const width of [390, 767, 768, 991, 992, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				readings.push(
					forms.map((form) => {
						const boxes = [...form.querySelectorAll('ol > li')]
							.filter((marker) => marker.checkVisibility())
							.map((marker) => marker.getBoundingClientRect())
						const { left } = findWizardStep(form).getBoundingClientRect()
						return {
							markers: boxes.length,
							lines: new Set(boxes.map(({ top }) => Math.round(top))).size,
							beside: boxes.some(({ right }) => right <= left),
							line: form.querySelector('[role="status"]')?.checkVisibility(),
						}
					}),
				)
			}
			const none = { markers: 0, lines: 0, beside: false, line: true }
			const row = { markers: 4, lines: 1, beside: false, line: true }
			const side = { markers: 4, lines: 4, beside: true, line: true }
			expect(readings).toStrictEqual([
				[none, none],
				[none, none],
				[row, none],
				[row, none],
				[row, side],
				[row, side],
			])
		}, 60_000)
	})

	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await applyPack(false)
			await applyTheme('light')
		}, 60_000)

		it('refuses a step with its count and its need, moves on Enter to the next legend, returns by a marker, and keeps the answers', async () => {
			const form = requireValue(resolveSpecimen('Booking in four steps').querySelector('form'))
			const weight = findWizardField(form, 'weight')
			expect(readWizard(form)).toStrictEqual(START)
			await userEvent.click(findWizardButton(form, 'Next'))
			expect(readWizard(form)).toStrictEqual({
				...START,
				line: 'Parcel: 1 field needs attention.',
			})
			const need = document.getElementById(weight.getAttribute('aria-describedby') ?? '')
			expect([
				document.activeElement,
				(await readAccessibilityNode(weight)).name,
				need?.innerText,
				weight.classList.contains('is-invalid'),
				findWizardStep(form, 'parcel').classList.contains('was-validated'),
			]).toStrictEqual([weight, 'Weight in kg', 'Enter 1 to 900.', true, false])
			await pressKeys('120')
			expect(need?.innerText).toBe('')
			await pressKeys('{Enter}')
			expect(readWizard(form)).toStrictEqual({
				shown: ['pickup'],
				line: 'Step 2 of 4: Pickup',
				current: 1,
				open: ['Parcel Completed'],
			})
			expect(document.activeElement).toBe(findWizardStep(form, 'pickup').querySelector('legend'))
			await userEvent.click(page.getByRole('button', { name: 'Parcel Completed' }))
			expect(readWizard(form)).toStrictEqual(START)
			expect(weight.value).toBe('120')
			form.reset()
		}, 60_000)

		it('lists each answer in the review, returns to a step by Edit, books one time, and starts over', async () => {
			const figure = resolveSpecimen('Booking in four steps')
			const form = requireValue(figure.querySelector('form'))
			const answers = [...form.querySelectorAll<HTMLElement>('dt + dd')]
			const sent = createRecorder<readonly [Event]>()
			const listening = new AbortController()
			form.addEventListener('submit', sent.handler, { signal: listening.signal })
			await userEvent.fill(findWizardField(form, 'weight'), '120')
			await userEvent.click(findWizardButton(form, 'Next'))
			await userEvent.fill(findWizardField(form, 'origin'), 'Oslo')
			await userEvent.click(findWizardButton(form, 'Next'))
			await userEvent.selectOptions(requireValue(form.querySelector('select')), 'Express')
			await userEvent.click(findWizardButton(form, 'Next'))
			expect(answers.map(({ innerText }) => innerText)).toStrictEqual([
				'Brake discs, 120 kg',
				'Oslo, 2027-01-12',
				'Gdańsk, Express',
			])
			await userEvent.click(findWizardButton(form, 'Edit parcel'))
			expect(readWizard(form)).toStrictEqual(START)
			expect(document.activeElement).toBe(findWizardStep(form, 'parcel').querySelector('legend'))
			await userEvent.fill(findWizardField(form, 'weight'), '80')
			for (const step of ['pickup', 'delivery', 'review']) {
				await userEvent.click(findWizardButton(form, 'Next'))
				expect(readWizard(form).shown).toStrictEqual([step])
			}
			expect(answers[0]?.innerText).toBe('Brake discs, 80 kg')
			await userEvent.click(findWizardButton(form, 'Book'))
			listening.abort()
			expect([
				sent.count,
				form.checkVisibility({ visibilityProperty: true }),
				document.activeElement?.textContent.trim(),
			]).toStrictEqual([1, false, 'Booked'])
			await userEvent.click(requireValue(figure.querySelector('[data-wizard-restart]')))
			expect(readWizard(form)).toStrictEqual(START)
			expect(findWizardField(form, 'weight').value).toBe('')
		}, 60_000)

		it('pays by Enter alone from the last step, over the fields and the autofill tokens of the one-page checkout', async () => {
			const figure = resolveSpecimen('Checkout in three steps')
			const form = requireValue(figure.querySelector('form'))
			const source = document.createElement('div')
			source.innerHTML = cart
			const [fields, authored] = [form, source].map((root) =>
				[...root.querySelectorAll<HTMLInputElement>('fieldset :is(input, select)')].map(
					({ name, type, autocomplete, required, pattern }) =>
						[name, type, autocomplete, required, pattern].join(' '),
				),
			)
			expect(fields).toHaveLength(10)
			expect(fields).toStrictEqual(authored)
			findWizardField(form, 'email').focus()
			await pressKeys('{Enter}')
			findWizardField(form, 'city').focus()
			await pressKeys('Oslo{Enter}')
			findWizardField(form, 'code').focus()
			await pressKeys('30{Enter}')
			expect(readWizard(form).line).toBe('Payment: 1 field needs attention.')
			await pressKeys('{End}5{Enter}')
			expect(document.activeElement?.textContent.trim()).toBe('Paid')
			await userEvent.click(requireValue(figure.querySelector('[data-wizard-restart]')))
			expect(readWizard(form).shown).toStrictEqual(['contact'])
		}, 60_000)

		it('keeps every field box of every wizard step in place at 320 px when every field refuses', async () => {
			await page.viewport(320, 844)
			await waitForPaint()
			for (const [title] of SPECIMENS) {
				const figure = resolveSpecimen(title)
				const form = requireValue(figure.querySelector('form'))
				for (const step of form.querySelectorAll('fieldset')) {
					const inputs = [...step.querySelectorAll<HTMLInputElement>('input[required]')]
					const controls = [...step.querySelectorAll('input, select')]
					for (const input of inputs) {
						input.value = ''
						input.dispatchEvent(new Event('input', { bubbles: true }))
					}
					await waitForPaint()
					const before = readOffsetBoxes(controls, step)
					const forward = requireValue(step.querySelector<HTMLElement>('button.ms-auto'))
					for (const _ of inputs.length > 0 ? [0] : []) {
						forward.click()
						await waitForPaint()
						const feedbacks = [...step.querySelectorAll<HTMLElement>('[data-vn-feedback]')]
						expect(feedbacks.every((entry) => entry.classList.contains('d-block'))).toBe(true)
						expect(readOffsetBoxes(controls, step), `${title} ${step.name}`).toStrictEqual(before)
						for (const input of inputs) {
							input.value = requireValue(ALL_ANSWERS.get(input.name))
							input.dispatchEvent(new Event('input', { bubbles: true }))
						}
					}
					forward.click()
					await waitForPaint()
				}
				requireValue(figure.querySelector<HTMLElement>('[data-wizard-restart]')).click()
				await waitForPaint()
			}
		}, 120_000)
	})
})

describe('Wizard', () => {
	it('carries no style attribute and only registry classes', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect(
			[...host.querySelectorAll('figcaption > :first-child')].map((title) => title.textContent),
		).toStrictEqual(TITLES)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('shows the first step of each form on load, and every step, with no answer to a control, after destroy', () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-wizard]'))
		const forms = [...host.querySelectorAll('form')]
		const wizard = new Wizard(host)
		try {
			expect([wizard.element, wizard.destroyed]).toStrictEqual([host, false])
			expect(forms.map((form) => readWizard(form).shown)).toStrictEqual([
				['parcel'],
				['parcel'],
				['contact'],
			])
			const first = requireValue(forms[0])
			const tone = requireValue(first.querySelector<HTMLElement>('[data-vn-tone]'))
			requireValue(first.querySelector<HTMLElement>('button[command="--next"]')).click()
			expect(tone.dataset.vnTone).toBe('danger')
			wizard.destroy()
			wizard.destroy()
			expect(wizard.destroyed).toBe(true)
			expect(tone.dataset.vnTone).toBe('secondary')
			expect(forms.map((form) => readWizard(form).shown.length)).toStrictEqual([4, 4, 3])
			const before = host.innerHTML
			for (const button of host.querySelectorAll<HTMLElement>('[command], [data-wizard-edit]'))
				button.click()
			expect(host.innerHTML).toBe(before)
		} finally {
			wizard.destroy()
			fixture.remove()
		}
	})
})
