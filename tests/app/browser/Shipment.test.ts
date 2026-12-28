import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, readName, readText } from '@orkestrel/test/browser'
import { VENEER_COPIER_EVENTS, VENEER_FORM_EVENTS } from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	buildShowcase,
	dispatchIntakeSelection,
	enterPage,
	readPageFit,
	resetShowcase,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const GOODS_PDF = new File(['manifest'], 'dangerous-goods.pdf', { type: 'application/pdf' })
const EXTRA_PDFS = Object.freeze(
	[1, 2, 3, 4, 5, 6].map(
		(index) => new File(['data'], `paper-${index}.pdf`, { type: 'application/pdf' }),
	),
)
const BAD_FILE = new File(['plain'], 'notes.txt', { type: 'text/plain' })
const OVERSIZE_PDF = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'huge.pdf', {
	type: 'application/pdf',
})

describe('Shipment', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	// Matrix rows pages-1 and pages-6.
	it('fits every width from 320 px to 1280 px, keeping no sideways scroll, spills, repeated names, or table region', async () => {
		await buildShowcase()
		await enterPage('Shipment')
		for (const width of [320, 390, 768, 1280]) {
			await page.viewport(width, 844)
			expect(readPageFit(), `${width} px`).toStrictEqual({
				repeated: 'nothing',
				sideways: 'fits',
				spill: 'nothing',
				region: 'nothing',
			})
			expect(document.documentElement.scrollWidth, `${width} px scrollWidth`).toBeLessThanOrEqual(
				width,
			)
		}
		await page.viewport(390, 844)
		const markers = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-wizard-markers]'),
		)
		expect(markers.checkVisibility()).toBe(false)
		await page.viewport(1280, 844)
		expect(markers.checkVisibility()).toBe(true)
	})

	it('shows empty states for unmatched accounts, unmatched places, absent papers, and an unchosen window', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Shipment')
		const account = page.getByRole('combobox', { name: 'Account (required)', exact: true })
		await account.click()
		await account.fill('NoSuchAccount')
		await expect.element(page.getByText('No account matches.', { exact: true })).toBeVisible()
		await pressKeys('{Escape}')
		await account.fill('')
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()

		const originHost = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-shipment-place="origin"]'),
		)
		const origin = page.getByRole('combobox', { name: 'Collect from (required)', exact: true })
		await origin.click()
		await origin.fill('H')
		await expect
			.element(page.elementLocator(requireValue(originHost.querySelector('[data-vn-short]'))))
			.toBeVisible()
		expect(readText(requireValue(originHost.querySelector('[data-vn-short]')))).toBe(
			'Type 2 letters.',
		)
		await origin.fill('Hammerfest')
		await expect
			.element(page.elementLocator(requireValue(originHost.querySelector('[data-vn-empty]'))))
			.toBeVisible()
		expect(readText(requireValue(originHost.querySelector('[data-vn-empty]')))).toBe(
			'No saved place matches. Your text stays.',
		)
		await pressKeys('{Escape}')

		const destination = page.getByRole('combobox', { name: 'Deliver to (required)', exact: true })
		await destination.fill('Tromso')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		await expect.element(page.getByText('No papers yet.', { exact: true })).toBeVisible()
		await page.getByRole('spinbutton', { name: 'Pallets (required)', exact: true }).fill('4')
		await page.getByRole('spinbutton', { name: 'Weight (required)', exact: true }).fill('1200')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		const windowOutput = requireValue(
			document.querySelector<HTMLOutputElement>('#shipment [data-shipment-window]'),
		)
		expect(readText(windowOutput)).toBe('No days chosen.')
	})

	it('shows the slow row during place lookup and recovers on Retry once the first Narvik query fails', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Shipment')
		const origin = page.getByRole('combobox', { name: 'Collect from (required)', exact: true })
		const host = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-shipment-place="origin"]'),
		)
		await origin.click()
		await origin.fill('Nar')
		await waitForCondition(
			'the slow row shows while Narvik loads',
			() => requireValue(host.querySelector<HTMLElement>('[data-vn-slow]')).checkVisibility(),
			COMPONENT_WAIT,
		)
		expect(readText(requireValue(host.querySelector('[data-vn-slow]')))).toBe('Still looking.')
		await waitForCondition(
			'the first Narvik query fails',
			() => requireValue(host.querySelector<HTMLElement>('[data-vn-failed]')).checkVisibility(),
			COMPONENT_WAIT,
		)
		expect(readText(requireValue(host.querySelector('[data-vn-failed]')))).toContain(
			'Places did not load.',
		)
		await page
			.elementLocator(requireValue(host.querySelector('[data-shipment-place-retry]')))
			.click()
		await waitForCondition(
			'Retry loads Narvik options',
			() => host.querySelectorAll('[role="option"]').length > 0,
			COMPONENT_WAIT,
		)
		await page.getByRole('option', { name: 'Narvik', exact: true }).click()
		expect(origin.element()).toHaveValue('Narvik')
	})

	it('refuses empty route fields, focuses Account, and advances on Enter from free text in Deliver to', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Shipment')
		const status = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-wizard-status]'),
		)
		const accountInput = page
			.getByRole('combobox', { name: 'Account (required)', exact: true })
			.element()
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect(readText(status)).toContain('3')
		expect(document.activeElement).toBe(accountInput)
		await expect
			.element(page.getByText('Choose an account from the list.', { exact: true }))
			.toBeVisible()

		await page.elementLocator(accountInput).click()
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()
		await page
			.getByRole('combobox', { name: 'Collect from (required)', exact: true })
			.fill('Bergen')

		const destinationHost = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-shipment-place="destination"]'),
		)
		const destination = page.getByRole('combobox', { name: 'Deliver to (required)', exact: true })
		await destination.click()
		await destination.fill('Hammerfest')
		await waitForCondition(
			'the free-text empty row opens in Deliver to',
			() =>
				requireValue(
					destinationHost.querySelector<HTMLElement>('[data-vn-empty]'),
				).checkVisibility(),
			COMPONENT_WAIT,
		)
		await pressKeys('{Enter}')
		await expect.element(page.getByRole('group', { name: 'Goods', exact: true })).toBeVisible()
		expect(document.querySelectorAll('#shipment [popover]:popover-open')).toHaveLength(0)
	})

	it('refuses invalid pallets, weight, file format, file size, a sixth paper, and hazardous goods lacking a note', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Shipment')
		await page.getByRole('combobox', { name: 'Account (required)', exact: true }).click()
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()
		await page.getByRole('combobox', { name: 'Collect from (required)', exact: true }).fill('Oslo')
		await page.getByRole('combobox', { name: 'Deliver to (required)', exact: true }).fill('Bergen')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		const pallets = page.getByRole('spinbutton', { name: 'Pallets (required)', exact: true })
		const weight = page.getByRole('spinbutton', { name: 'Weight (required)', exact: true })
		await pallets.fill('34')
		await weight.fill('25000')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await expect.element(page.getByText('Enter 1 to 33 pallets.', { exact: true })).toBeVisible()
		await expect.element(page.getByText('Enter up to 24,000 kg.', { exact: true })).toBeVisible()

		await pallets.fill('6')
		await weight.fill('4200')
		const papersInput = requireValue(document.querySelector<HTMLInputElement>('#shipment-papers'))
		const papersOutput = requireValue(
			document.querySelector<HTMLOutputElement>('#shipment [data-shipment-papers]'),
		)
		dispatchIntakeSelection(papersInput, [BAD_FILE])
		expect(readText(papersOutput)).toBe('notes.txt is not a PDF or an image.')

		dispatchIntakeSelection(papersInput, [OVERSIZE_PDF])
		expect(readText(papersOutput)).toBe('huge.pdf is over 10 MB.')

		dispatchIntakeSelection(papersInput, EXTRA_PDFS)
		expect(readText(papersOutput)).toBe('Only 5 papers fit.')

		dispatchIntakeSelection(papersInput, [GOODS_PDF])
		const remove = page.getByRole('button', { name: 'Remove dangerous-goods.pdf', exact: true })
		await expect.element(remove).toBeVisible()
		await remove.click()
		const browse = page.getByRole('button', { name: 'Browse', exact: true }).element()
		expect(document.activeElement).toBe(browse)
		await expect.element(page.getByText('No papers yet.', { exact: true })).toBeVisible()

		await page.getByRole('checkbox', { name: 'Hazardous goods', exact: true }).click()
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		const status = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-wizard-status]'),
		)
		expect(readText(status)).toContain('1')
		expect(readText(papersOutput)).toBe('Add the dangerous goods note.')
		expect(document.activeElement).toBe(browse)

		dispatchIntakeSelection(papersInput, [GOODS_PDF])
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await expect.element(page.getByRole('group', { name: 'Collection', exact: true })).toBeVisible()
	})

	it('refuses an unchosen window, weekends, and 17 March on Collection', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Shipment')
		await page.getByRole('combobox', { name: 'Account (required)', exact: true }).click()
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()
		await page.getByRole('combobox', { name: 'Collect from (required)', exact: true }).fill('Oslo')
		await page.getByRole('combobox', { name: 'Deliver to (required)', exact: true }).fill('Bergen')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('spinbutton', { name: 'Pallets (required)', exact: true }).fill('4')
		await page.getByRole('spinbutton', { name: 'Weight (required)', exact: true }).fill('1200')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		const status = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-wizard-status]'),
		)
		const windowOutput = requireValue(
			document.querySelector<HTMLOutputElement>('#shipment [data-shipment-window]'),
		)
		const calendar = requireValue(document.querySelector<HTMLElement>('#shipment-calendar'))
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect(readText(status)).toContain('1')
		expect(readText(windowOutput)).toBe('Choose a first and a last day.')
		expect(calendar.contains(document.activeElement)).toBe(true)

		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-20"])'),
				),
			)
			.click({ force: true })
		expect(readText(windowOutput)).toBe('The depot is closed at weekends.')

		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-17"])'),
				),
			)
			.click({ force: true })
		expect(readText(windowOutput)).toBe('The depot is closed on 17 March.')

		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-15"])'),
				),
			)
			.click()
		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-16"])'),
				),
			)
			.click()
		expect(readText(windowOutput)).toBe('15 to 16 March 2027.')
	})

	it('edits review groups, holds Book and Back during submission, recovers from desk failure, and returns to Collection on a 24 to 25 March refusal', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Shipment')
		await page.getByRole('combobox', { name: 'Account (required)', exact: true }).click()
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()
		await page.getByRole('combobox', { name: 'Collect from (required)', exact: true }).fill('Oslo')
		await page.getByRole('combobox', { name: 'Deliver to (required)', exact: true }).fill('Bergen')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('spinbutton', { name: 'Pallets (required)', exact: true }).fill('8')
		await page.getByRole('spinbutton', { name: 'Weight (required)', exact: true }).fill('3600')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		const calendar = requireValue(document.querySelector<HTMLElement>('#shipment-calendar'))
		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-24"])'),
				),
			)
			.click()
		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-25"])'),
				),
			)
			.click()
		await page.getByRole('textbox', { name: 'Reference', exact: true }).fill('OFFLINE')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		await expect.element(page.getByRole('group', { name: 'Review', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Edit goods', exact: true }).click()
		await expect.element(page.getByRole('group', { name: 'Goods', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		const form = requireValue(document.querySelector<HTMLFormElement>('#shipment-form'))
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener(VENEER_FORM_EVENTS.submit, submits.handler)
		try {
			const bookButton = requireValue(
				document.querySelector<HTMLButtonElement>('#shipment [data-shipment-book]'),
			)
			const backButton = requireValue(
				document.querySelector<HTMLButtonElement>(
					'#shipment [name="step-review"] button[command="--previous"]',
				),
			)
			const orderStatus = requireValue(
				document.querySelector<HTMLOutputElement>('#shipment [data-shipment-status]'),
			)
			await page.elementLocator(bookButton).click()
			expect(readText(orderStatus)).toBe('Booking.')
			expect([bookButton.disabled, backButton.disabled]).toStrictEqual([true, true])
			// A second press while the desk works sends nothing.
			bookButton.click()
			expect(submits.count).toBe(1)

			await waitForCondition(
				'the desk failure alert shows',
				() =>
					requireValue(document.querySelector<HTMLElement>('#shipment [data-shipment-failed]'))
						.hidden === false,
				COMPONENT_WAIT,
			)
			await expect
				.element(
					page.getByText('Not booked. The desk did not answer, and your entries are still here.', {
						exact: true,
					}),
				)
				.toBeVisible()
			await page
				.elementLocator(requireValue(document.querySelector('#shipment [data-shipment-retry]')))
				.click()

			await waitForCondition(
				'the desk refusal returns to Collection',
				() =>
					requireValue(document.querySelector<HTMLElement>('#shipment [name="step-collection"]'))
						.hidden === false,
				COMPONENT_WAIT,
			)
			await expect
				.element(
					page.getByText('No carrier has room on those days. Choose a wider window.', {
						exact: true,
					}),
				)
				.toBeVisible()
			expect(calendar.contains(document.activeElement)).toBe(true)
			expect(document.activeElement?.getAttribute('tabindex')).toBe('0')
		} finally {
			form.removeEventListener(VENEER_FORM_EVENTS.submit, submits.handler)
		}
	})

	it.each([390, 1280])(
		'completes the shipment journey at %i px, copies the code, and resets the form on Another',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Shipment')
			const form = requireValue(document.querySelector<HTMLFormElement>('#shipment-form'))
			const receipt = requireValue(document.querySelector<HTMLElement>('#shipment-receipt'))
			const status = requireValue(
				document.querySelector<HTMLElement>('#shipment [data-vn-wizard-status]'),
			)
			const accountInput = page
				.getByRole('combobox', { name: 'Account (required)', exact: true })
				.element()

			// Step 1: empty refusal, Northwind Ceramics, Narvik fail + retry, free text + Enter.
			await page.getByRole('button', { name: 'Next', exact: true }).click()
			expect(readText(status)).toContain('3')
			expect(document.activeElement).toBe(accountInput)
			await page.elementLocator(accountInput).click()
			await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()

			const originHost = requireValue(
				document.querySelector<HTMLElement>('#shipment [data-shipment-place="origin"]'),
			)
			const origin = page.getByRole('combobox', { name: 'Collect from (required)', exact: true })
			await origin.click()
			await origin.fill('Nar')
			await waitForCondition(
				'Narvik fails on its first query',
				() =>
					requireValue(originHost.querySelector<HTMLElement>('[data-vn-failed]')).checkVisibility(),
				COMPONENT_WAIT,
			)
			await page
				.elementLocator(requireValue(originHost.querySelector('[data-shipment-place-retry]')))
				.click()
			await waitForCondition(
				'Narvik loads on Retry',
				() => originHost.querySelectorAll('[role="option"]').length > 0,
				COMPONENT_WAIT,
			)
			await page.getByRole('option', { name: 'Narvik', exact: true }).click()

			const destinationHost = requireValue(
				document.querySelector<HTMLElement>('#shipment [data-shipment-place="destination"]'),
			)
			const destination = page.getByRole('combobox', { name: 'Deliver to (required)', exact: true })
			await destination.click()
			await destination.fill('Hammerfest')
			await waitForCondition(
				'Deliver to opens with free text empty row',
				() =>
					requireValue(
						destinationHost.querySelector<HTMLElement>('[data-vn-empty]'),
					).checkVisibility(),
				COMPONENT_WAIT,
			)
			await pressKeys('{Enter}')
			await expect.element(page.getByRole('group', { name: 'Goods', exact: true })).toBeVisible()
			expect(document.querySelectorAll('#shipment [popover]:popover-open')).toHaveLength(0)

			// Step 2: pallets, weight, PDF + refused file, remove PDF, hazardous refusal, add note.
			await page.getByRole('spinbutton', { name: 'Pallets (required)', exact: true }).fill('5')
			await page.getByRole('spinbutton', { name: 'Weight (required)', exact: true }).fill('1800')
			const papersInput = requireValue(document.querySelector<HTMLInputElement>('#shipment-papers'))
			dispatchIntakeSelection(papersInput, [GOODS_PDF])
			dispatchIntakeSelection(papersInput, [BAD_FILE])
			expect(
				readText(requireValue(document.querySelector('#shipment [data-shipment-papers]'))),
			).toBe('notes.txt is not a PDF or an image.')
			await page.getByRole('button', { name: 'Remove dangerous-goods.pdf', exact: true }).click()
			expect(document.activeElement).toBe(
				page.getByRole('button', { name: 'Browse', exact: true }).element(),
			)
			await page.getByRole('checkbox', { name: 'Hazardous goods', exact: true }).click()
			await page.getByRole('button', { name: 'Next', exact: true }).click()
			expect(
				readText(requireValue(document.querySelector('#shipment [data-shipment-papers]'))),
			).toBe('Add the dangerous goods note.')
			dispatchIntakeSelection(papersInput, [GOODS_PDF])
			await page.getByRole('button', { name: 'Next', exact: true }).click()

			// Step 3: missing window, weekend, 24–25 March refused by desk, widen to 23–25 March.
			const calendar = requireValue(document.querySelector<HTMLElement>('#shipment-calendar'))
			const windowOutput = requireValue(
				document.querySelector<HTMLOutputElement>('#shipment [data-shipment-window]'),
			)
			await page.getByRole('button', { name: 'Next', exact: true }).click()
			expect(readText(windowOutput)).toBe('Choose a first and a last day.')
			await page
				.elementLocator(
					requireValue(
						calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-20"])'),
					),
				)
				.click({ force: true })
			expect(readText(windowOutput)).toBe('The depot is closed at weekends.')
			await page
				.elementLocator(
					requireValue(
						calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-24"])'),
					),
				)
				.click()
			await page
				.elementLocator(
					requireValue(
						calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-25"])'),
					),
				)
				.click()
			await page.getByRole('button', { name: 'Next', exact: true }).click()

			// Step 4: Book refused, returns to Collection and focuses active day.
			await page.getByRole('button', { name: 'Book', exact: true }).click()
			await waitForCondition(
				'refused window returns to Collection',
				() =>
					requireValue(document.querySelector<HTMLElement>('#shipment [name="step-collection"]'))
						.hidden === false,
				COMPONENT_WAIT,
			)
			expect(calendar.contains(document.activeElement)).toBe(true)

			await page
				.elementLocator(
					requireValue(
						calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-23"])'),
					),
				)
				.click()
			await page
				.elementLocator(
					requireValue(
						calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-25"])'),
					),
				)
				.click()
			expect(readText(windowOutput)).toBe('23 to 25 March 2027.')
			await page.getByRole('button', { name: 'Next', exact: true }).click()

			// Book succeeds -> Receipt replaces form after accept.
			await page.getByRole('button', { name: 'Book', exact: true }).click()
			await waitForCondition('the receipt replaces the form', () => !receipt.hidden, COMPONENT_WAIT)
			expect(form.hidden).toBe(true)
			expect(readText(requireValue(receipt.querySelector('h2')))).toBe('Booked')
			expect(readText(requireValue(receipt.querySelector('#shipment-code')))).toBe('HL-24083')
			expect(readText(requireValue(receipt.querySelector('[data-shipment-summary]')))).toBe(
				'Baltic Cargo collects between 23 and 25 March 2027.',
			)
			expect(document.activeElement).toBe(receipt.querySelector('h2'))

			const codeNode = requireValue(receipt.querySelector<HTMLElement>('#shipment-code'))
			const copyButton = page.getByRole('button', { name: 'Copy', exact: true }).element()
			expect(readName(copyButton)).toBe('Copy')
			const copies = createRecorder<readonly [Event]>()
			codeNode.addEventListener(VENEER_COPIER_EVENTS.copy, copies.handler)
			try {
				await userEvent.click(copyButton)
				expect(copies.count).toBe(1)
			} finally {
				codeNode.removeEventListener(VENEER_COPIER_EVENTS.copy, copies.handler)
			}

			// Another resets form without calling calendar.clear() or wizard.show().
			await page.getByRole('button', { name: 'Another', exact: true }).click()
			await waitForCondition(
				'Another returns to an empty Route step',
				() =>
					!form.hidden &&
					receipt.hidden &&
					requireValue(document.querySelector<HTMLElement>('#shipment [name="step-route"]'))
						.hidden === false,
				COMPONENT_WAIT,
			)
			expect(accountInput).toHaveValue('')
			expect(origin.element()).toHaveValue('')
			expect(destination.element()).toHaveValue('')
			expect(readText(windowOutput)).toBe('No days chosen.')
			expect(
				requireValue(document.querySelector<HTMLElement>('#shipment [data-shipment-papers-empty]'))
					.hidden,
			).toBe(false)
			expect(document.querySelectorAll('#shipment [data-vn-files] > li')).toHaveLength(0)
		},
	)
})
