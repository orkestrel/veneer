import type { MatrixCase } from '@orkestrel/test'
import shipmentMarkup from '../../../app/browser/pages/shipment.html?raw'
import pagesMatrix from '../../fixtures/matrices/pages.md?raw'
import {
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixIdle,
	waitForCondition,
} from '@orkestrel/test'
import { pressKeys, readName, readText, render } from '@orkestrel/test/browser'
import { VENEER_COPIER_EVENTS, VENEER_FORM_EVENTS } from '@src/browser'
import { Shipment } from '@app/browser'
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

	it('holds a partial collection range open after one day press, refuses Next until the last day is chosen, and advances once it closes', async () => {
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

		const collectionStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-collection"]'),
		)
		const reviewStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-review"]'),
		)
		const status = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-wizard-status]'),
		)
		const windowInput = requireValue(
			document.querySelector<HTMLInputElement>('#shipment input[name="window"]'),
		)
		const windowOutput = requireValue(
			document.querySelector<HTMLOutputElement>('#shipment [data-shipment-window]'),
		)
		const calendar = requireValue(document.querySelector<HTMLElement>('#shipment-calendar'))

		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-15"])'),
				),
			)
			.click()
		expect(windowInput.value).toBe('')
		expect(readText(windowOutput)).toBe('15 March 2027. Choose the last day.')

		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect([collectionStep.hidden, reviewStep.hidden]).toStrictEqual([false, true])
		expect(readText(status)).toContain('1')
		expect(readText(windowOutput)).toBe('Choose a first and a last day.')
		expect(calendar.contains(document.activeElement)).toBe(true)

		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-16"])'),
				),
			)
			.click()
		expect(windowInput.value).toBe('2027-03-15/2027-03-16')
		expect(readText(windowOutput)).toBe('15 to 16 March 2027.')

		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect([collectionStep.hidden, reviewStep.hidden]).toStrictEqual([true, false])
		expect(
			readText(
				requireValue(document.querySelector('#shipment [data-shipment-review="collection"]')),
			),
		).toBe('15 to 16 March 2027.')
	})

	it('edits review groups, marks Book busy while holding Back, keeps Book focused and steady, recovers from desk failure, and returns to Collection on a 24 to 25 March refusal', async () => {
		const authored = document.createElement('template')
		authored.innerHTML = shipmentMarkup
		const authoredBook = requireValue(
			authored.content.querySelector<HTMLButtonElement>('[data-shipment-book]'),
		)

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
			const spinner = bookButton.querySelector<HTMLElement>(
				':scope > .spinner-border.spinner-border-sm',
			)
			const idleSpinner = spinner === null ? null : getComputedStyle(spinner).visibility
			const idleBook = bookButton.getBoundingClientRect()
			const idleBack = backButton.getBoundingClientRect()

			await page.elementLocator(bookButton).click()
			expect(readText(orderStatus)).toBe('Booking.')
			const busySpinner = spinner === null ? null : getComputedStyle(spinner).visibility
			expect([
				authoredBook.getAttribute('aria-busy'),
				authoredBook.querySelector(':scope > .spinner-border.spinner-border-sm') !== null,
				bookButton.disabled,
				bookButton.getAttribute('aria-busy'),
				form.getAttribute('aria-busy'),
				backButton.disabled,
				document.activeElement === bookButton,
				idleSpinner,
				busySpinner,
			]).toStrictEqual(['false', true, false, 'true', 'true', true, true, 'hidden', 'visible'])
			const busyBook = bookButton.getBoundingClientRect()
			const busyBack = backButton.getBoundingClientRect()
			expect([busyBook.top, busyBook.left, busyBook.width, busyBook.height]).toStrictEqual([
				idleBook.top,
				idleBook.left,
				idleBook.width,
				idleBook.height,
			])
			expect([busyBack.top, busyBack.left, busyBack.width, busyBack.height]).toStrictEqual([
				idleBack.top,
				idleBack.left,
				idleBack.width,
				idleBack.height,
			])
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
			expect([
				bookButton.disabled,
				bookButton.getAttribute('aria-busy'),
				form.getAttribute('aria-busy'),
				backButton.disabled,
				spinner === null ? null : getComputedStyle(spinner).visibility,
			]).toStrictEqual([false, 'false', 'false', false, 'hidden'])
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

	it('focuses Book before hiding the desk failure alert when Retry submits again', async () => {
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
		await page.getByRole('textbox', { name: 'Reference', exact: true }).fill('OFFLINE')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		const form = requireValue(document.querySelector<HTMLFormElement>('#shipment-form'))
		const bookButton = requireValue(
			document.querySelector<HTMLButtonElement>('#shipment [data-shipment-book]'),
		)
		const failedAlert = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-shipment-failed]'),
		)
		const retryButton = requireValue(
			document.querySelector<HTMLButtonElement>('#shipment [data-shipment-retry]'),
		)
		await page.elementLocator(bookButton).click()
		await waitForCondition(
			'the desk failure alert shows before Retry',
			() => !failedAlert.hidden,
			COMPONENT_WAIT,
		)
		expect(document.activeElement).toBe(retryButton)

		const focusAtSubmit = createRecorder<readonly [Element | null]>()
		const watch = new AbortController()
		form.addEventListener('submit', () => focusAtSubmit.handler(document.activeElement), {
			capture: true,
			signal: watch.signal,
		})
		try {
			await page.elementLocator(retryButton).click()
			expect(focusAtSubmit.calls).toStrictEqual([[bookButton]])
			expect([
				document.activeElement === bookButton,
				failedAlert.hidden,
				bookButton.getAttribute('aria-busy'),
			]).toStrictEqual([true, true, 'true'])
		} finally {
			watch.abort()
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

	it('aligns the wizard status line with the legend, structures the hidden summary region, and opens papers through the browse command', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Shipment')
		const statusHost = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-tone="secondary"]'),
		)
		const statusText = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-wizard-status]'),
		)
		const summary = requireValue(document.querySelector<HTMLElement>('#shipment [data-vn-summary]'))
		const summaryHeading = requireValue(summary.querySelector<HTMLElement>(':scope > h2'))
		const routeStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-route"]'),
		)
		const legend = requireValue(routeStep.querySelector<HTMLElement>(':scope > legend'))

		const dotBox = requireValue(
			statusHost.querySelector<HTMLElement>('.status-dot'),
		).getBoundingClientRect()
		const textBox = statusText.getBoundingClientRect()
		expect(Math.abs(dotBox.top + dotBox.bottom - textBox.top - textBox.bottom)).toBeLessThanOrEqual(
			2,
		)
		// The paint of a refusal needs room around its words.
		expect(textBox.top - statusHost.getBoundingClientRect().top).toBeGreaterThanOrEqual(4)

		expect([
			summary.getAttribute('role'),
			summary.getAttribute('aria-label'),
			summary.getAttribute('tabindex'),
			summary.hidden,
		]).toStrictEqual(['region', 'Check the shipment', '-1', true])
		expect(readText(summaryHeading)).toBe('Check the shipment')
		expect(summaryHeading.classList.contains('d-none')).toBe(true)

		const statusBox = statusHost.getBoundingClientRect()
		const legendBox = legend.getBoundingClientRect()
		const stepBox = routeStep.getBoundingClientRect()
		expect(Math.abs(statusBox.left - legendBox.left)).toBeLessThanOrEqual(1)
		// One vstack gap-3 (16 px) separates status line and fieldset; the hidden summary leaves no extra gap.
		expect(Math.abs(stepBox.top - statusBox.bottom - 16)).toBeLessThanOrEqual(2)
		const label = requireValue(routeStep.querySelector<HTMLElement>('label'))
		expect(label.getBoundingClientRect().top - legendBox.bottom).toBeLessThanOrEqual(18)

		await page.getByRole('combobox', { name: 'Account (required)', exact: true }).click()
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()
		await page.getByRole('combobox', { name: 'Collect from (required)', exact: true }).fill('Oslo')
		await page.getByRole('combobox', { name: 'Deliver to (required)', exact: true }).fill('Bergen')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		const papersInput = requireValue(document.querySelector<HTMLInputElement>('#shipment-papers'))
		const browse = page.getByRole('button', { name: 'Browse', exact: true }).element()
		expect([browse.getAttribute('command'), browse.getAttribute('commandfor')]).toStrictEqual([
			'--browse',
			'shipment-papers-host',
		])
		const clicks = createRecorder<readonly [boolean]>()
		papersInput.addEventListener('click', (event) => {
			event.preventDefault()
			clicks.handler(navigator.userActivation.isActive)
		})
		await userEvent.click(browse)
		expect(clicks.calls).toStrictEqual([[true]])
	})

	it('proves every Shipment act of pages.md with real presses', async () => {
		const parsed = parseMatrix('pages', pagesMatrix)
		expect(scanMatrix(parsed)).toStrictEqual([])
		const table = filterMatrixRows(parsed, (row) => row.section === 'Shipment')
		const cases: MatrixCase[] = []

		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Shipment')
		const form = requireValue(document.querySelector<HTMLFormElement>('#shipment-form'))
		const receipt = requireValue(document.querySelector<HTMLElement>('#shipment-receipt'))
		const routeStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment [name="step-route"]'),
		)
		const goodsStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment [name="step-goods"]'),
		)
		const collectionStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment [name="step-collection"]'),
		)
		const reviewStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment [name="step-review"]'),
		)
		const accountInput = page
			.getByRole('combobox', { name: 'Account (required)', exact: true })
			.element()

		// pages-32: route-refused
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		cases.push({
			subject: { page: 'shipment', act: 'route-refused' },
			observed: {
				outcome: !routeStep.hidden ? 'stays-route' : 'other',
				focus: document.activeElement === accountInput ? 'account' : 'other',
				sentence: readText(
					requireValue(document.querySelector('#shipment [data-vn-feedback="account"]')),
				),
			},
		})

		await page.elementLocator(accountInput).click()
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()

		// pages-35: place-retry
		const originHost = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-shipment-place="origin"]'),
		)
		const origin = page.getByRole('combobox', { name: 'Collect from (required)', exact: true })
		await origin.click()
		await origin.fill('Nar')
		await waitForCondition(
			'Narvik fails on its first query for pages-35',
			() =>
				requireValue(originHost.querySelector<HTMLElement>('[data-vn-failed]')).checkVisibility(),
			COMPONENT_WAIT,
		)
		const failedSentence = readText(
			requireValue(originHost.querySelector('[data-vn-failed] span > span')),
		)
		await page
			.elementLocator(requireValue(originHost.querySelector('[data-shipment-place-retry]')))
			.click()
		await waitForCondition(
			'Retry loads Narvik for pages-35',
			() => originHost.querySelectorAll('[role="option"]').length > 0,
			COMPONENT_WAIT,
		)
		await page.getByRole('option', { name: 'Narvik', exact: true }).click()
		cases.push({
			subject: { page: 'shipment', act: 'place-retry' },
			observed: {
				outcome:
					requireValue(document.querySelector<HTMLInputElement>('#shipment-origin')).value ===
					'Narvik'
						? 'place-loaded'
						: 'other',
				sentence: failedSentence,
			},
		})

		await page.getByRole('combobox', { name: 'Deliver to (required)', exact: true }).fill('Bergen')
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		// pages-33: goods-refused
		const pallets = page.getByRole('spinbutton', { name: 'Pallets (required)', exact: true })
		const weight = page.getByRole('spinbutton', { name: 'Weight (required)', exact: true })
		await pallets.fill('34')
		await weight.fill('25000')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		cases.push({
			subject: { page: 'shipment', act: 'goods-refused' },
			observed: {
				outcome: !goodsStep.hidden ? 'stays-goods' : 'other',
				focus: document.activeElement === pallets.element() ? 'pallets' : 'other',
				sentence: readText(
					requireValue(document.querySelector('#shipment [data-vn-feedback="pallets"]')),
				),
			},
		})

		await pallets.fill('6')
		await weight.fill('4200')
		const papersInput = requireValue(document.querySelector<HTMLInputElement>('#shipment-papers'))
		const papersOutput = requireValue(
			document.querySelector<HTMLOutputElement>('#shipment [data-shipment-papers]'),
		)
		const browse = page.getByRole('button', { name: 'Browse', exact: true }).element()

		// pages-36: paper-size
		dispatchIntakeSelection(papersInput, [OVERSIZE_PDF])
		cases.push({
			subject: { page: 'shipment', act: 'paper-size' },
			observed: {
				outcome:
					document.querySelectorAll('#shipment [data-vn-files] > li').length === 0
						? 'paper-refused'
						: 'other',
				sentence: readText(papersOutput),
			},
		})

		// pages-37: paper-format
		dispatchIntakeSelection(papersInput, [BAD_FILE])
		cases.push({
			subject: { page: 'shipment', act: 'paper-format' },
			observed: {
				outcome:
					document.querySelectorAll('#shipment [data-vn-files] > li').length === 0
						? 'paper-refused'
						: 'other',
				sentence: readText(papersOutput),
			},
		})

		// pages-38: paper-count
		dispatchIntakeSelection(papersInput, EXTRA_PDFS)
		cases.push({
			subject: { page: 'shipment', act: 'paper-count' },
			observed: {
				outcome:
					document.querySelectorAll('#shipment [data-vn-files] > li').length === 0
						? 'paper-refused'
						: 'other',
				sentence: readText(papersOutput),
			},
		})

		// pages-39: last-paper-removed
		dispatchIntakeSelection(papersInput, [GOODS_PDF])
		await page.getByRole('button', { name: 'Remove dangerous-goods.pdf', exact: true }).click()
		cases.push({
			subject: { page: 'shipment', act: 'last-paper-removed' },
			observed: {
				outcome: !requireValue(
					document.querySelector<HTMLElement>('#shipment [data-shipment-papers-empty]'),
				).hidden
					? 'papers-empty'
					: 'other',
				focus: document.activeElement === browse ? 'browse' : 'other',
				sentence: readText(
					requireValue(document.querySelector('#shipment [data-shipment-papers-empty]')),
				),
			},
		})

		// pages-40: hazardous-no-paper
		await page.getByRole('checkbox', { name: 'Hazardous goods', exact: true }).click()
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		cases.push({
			subject: { page: 'shipment', act: 'hazardous-no-paper' },
			observed: {
				outcome: !goodsStep.hidden ? 'stays-goods' : 'other',
				focus: document.activeElement === browse ? 'browse' : 'other',
				sentence: readText(papersOutput),
			},
		})

		dispatchIntakeSelection(papersInput, [GOODS_PDF])
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		const calendar = requireValue(document.querySelector<HTMLElement>('#shipment-calendar'))
		const windowOutput = requireValue(
			document.querySelector<HTMLOutputElement>('#shipment [data-shipment-window]'),
		)

		// pages-34: collection-refused
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		cases.push({
			subject: { page: 'shipment', act: 'collection-refused' },
			observed: {
				outcome: !collectionStep.hidden ? 'stays-collection' : 'other',
				focus: calendar.contains(document.activeElement) ? 'calendar' : 'other',
				sentence: readText(windowOutput),
			},
		})

		// pages-41: day-refused
		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-17"])'),
				),
			)
			.click({ force: true })
		cases.push({
			subject: { page: 'shipment', act: 'day-refused' },
			observed: {
				outcome:
					requireValue(document.querySelector<HTMLInputElement>('#shipment input[name="window"]'))
						.value === ''
						? 'window-unchanged'
						: 'other',
				focus: calendar.contains(document.activeElement) ? 'calendar' : 'other',
				sentence: readText(windowOutput),
			},
		})

		// pages-42: range-across (16 March then 18 March crosses 17 March and leaves range open)
		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-16"])'),
				),
			)
			.click()
		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-18"])'),
				),
			)
			.click()
		cases.push({
			subject: { page: 'shipment', act: 'range-across' },
			observed: {
				outcome:
					requireValue(document.querySelector<HTMLInputElement>('#shipment input[name="window"]'))
						.value === ''
						? 'window-open'
						: 'other',
				focus: calendar.contains(document.activeElement) ? 'calendar' : 'other',
				sentence: readText(windowOutput),
			},
		})

		// pages-43: open-range-next (range is still open on 16 March)
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		cases.push({
			subject: { page: 'shipment', act: 'open-range-next' },
			observed: {
				outcome: !collectionStep.hidden ? 'stays-collection' : 'other',
				focus: calendar.contains(document.activeElement) ? 'calendar' : 'other',
				sentence: readText(windowOutput),
			},
		})

		// Close 16 March as a one-day range, then pick 24 to 25 March with OFFLINE reference.
		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-16"])'),
				),
			)
			.click()
		expect(readText(windowOutput)).toBe('16 March 2027.')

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

		// pages-45: desk-offline
		const retryButton = requireValue(
			document.querySelector<HTMLButtonElement>('#shipment [data-shipment-retry]'),
		)
		await page.getByRole('button', { name: 'Book', exact: true }).click()
		await waitForCondition(
			'the desk failure alert shows for pages-45',
			() =>
				requireValue(document.querySelector<HTMLElement>('#shipment [data-shipment-failed]'))
					.hidden === false,
			COMPONENT_WAIT,
		)
		cases.push({
			subject: { page: 'shipment', act: 'desk-offline' },
			observed: {
				outcome: !reviewStep.hidden ? 'stays-review' : 'other',
				focus: document.activeElement === retryButton ? 'retry' : 'other',
				sentence: readText(
					requireValue(document.querySelector('#shipment [data-shipment-failed] span > span')),
				),
			},
		})

		// pages-44: window-refused
		await page.elementLocator(retryButton).click()
		await waitForCondition(
			'the window refusal returns to Collection for pages-44',
			() => !collectionStep.hidden,
			COMPONENT_WAIT,
		)
		cases.push({
			subject: { page: 'shipment', act: 'window-refused' },
			observed: {
				outcome: !collectionStep.hidden ? 'returns-collection' : 'other',
				focus: calendar.contains(document.activeElement) ? 'calendar' : 'other',
				sentence: readText(
					requireValue(document.querySelector('#shipment [data-vn-feedback="window"]')),
				),
			},
		})

		// Widen window, book, and press Another for pages-46.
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
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('button', { name: 'Book', exact: true }).click()
		await waitForCondition(
			'the receipt shows before Another for pages-46',
			() => !receipt.hidden,
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Another', exact: true }).click()
		await waitForCondition(
			'Another resets to Route for pages-46',
			() => !form.hidden && receipt.hidden && !routeStep.hidden,
			COMPONENT_WAIT,
		)
		cases.push({
			subject: { page: 'shipment', act: 'another' },
			observed: {
				outcome:
					!routeStep.hidden &&
					requireValue(document.querySelector<HTMLSelectElement>('#shipment-account')).value === ''
						? 'reset-route'
						: 'other',
				focus:
					document.activeElement === routeStep.querySelector(':scope > legend')
						? 'route-legend'
						: 'other',
				sentence: readText(windowOutput),
			},
		})

		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		expect(
			scanMatrixIdle(
				table,
				cases.map(({ subject }) => subject),
			),
		).toStrictEqual([])
	})

	it('keeps Collection open with the window refusal on Next and books after another range clears the fault', async () => {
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

		const form = requireValue(document.querySelector<HTMLFormElement>('#shipment-form'))
		const receipt = requireValue(document.querySelector<HTMLElement>('#shipment-receipt'))
		const collectionStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-collection"]'),
		)
		const reviewStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-review"]'),
		)
		const status = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-wizard-status]'),
		)
		const calendar = requireValue(document.querySelector<HTMLElement>('#shipment-calendar'))
		const windowFeedback = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-vn-feedback="window"]'),
		)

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
		await page.getByRole('button', { name: 'Book', exact: true }).click()
		await waitForCondition(
			'the 24 to 25 March refusal returns to Collection',
			() => !collectionStep.hidden,
			COMPONENT_WAIT,
		)

		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect([
			collectionStep.hidden,
			reviewStep.hidden,
			windowFeedback.checkVisibility(),
			readText(windowFeedback),
			calendar.contains(document.activeElement),
			document.activeElement?.getAttribute('tabindex'),
		]).toStrictEqual([
			false,
			true,
			true,
			'No carrier has room on those days. Choose a wider window.',
			true,
			'0',
		])
		expect(readText(status)).toContain('1')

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
		expect(windowFeedback.checkVisibility()).toBe(false)
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect([collectionStep.hidden, reviewStep.hidden]).toStrictEqual([true, false])

		await page.getByRole('button', { name: 'Book', exact: true }).click()
		await waitForCondition(
			'the widened window books and shows the receipt',
			() => !receipt.hidden,
			COMPONENT_WAIT,
		)
		expect(form.hidden).toBe(true)
		expect(readText(requireValue(receipt.querySelector('#shipment-code')))).toBe('HL-24083')
	})

	it('keeps Review open for each edit button, marker, and Back while a booking runs, and lets them leave it after each end', async () => {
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

		const form = requireValue(document.querySelector<HTMLFormElement>('#shipment-form'))
		const receipt = requireValue(document.querySelector<HTMLElement>('#shipment-receipt'))
		const routeStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-route"]'),
		)
		const goodsStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-goods"]'),
		)
		const collectionStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-collection"]'),
		)
		const reviewStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-review"]'),
		)
		const calendar = requireValue(document.querySelector<HTMLElement>('#shipment-calendar'))
		const bookButton = requireValue(
			document.querySelector<HTMLButtonElement>('#shipment [data-shipment-book]'),
		)
		const backButton = requireValue(
			document.querySelector<HTMLButtonElement>(
				'#shipment [name="step-review"] button[command="--previous"]',
			),
		)
		const failedAlert = requireValue(
			document.querySelector<HTMLElement>('#shipment [data-shipment-failed]'),
		)
		const editButtons = [
			...document.querySelectorAll<HTMLButtonElement>('#shipment [data-shipment-edit]'),
		]
		const markerButtons = [
			...document.querySelectorAll<HTMLButtonElement>('#shipment [data-vn-wizard-markers] button'),
		]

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

		await page.elementLocator(bookButton).click()
		expect([
			backButton.disabled,
			editButtons.map((button) => button.disabled),
			document.activeElement === bookButton,
		]).toStrictEqual([true, [true, true, true], true])
		await page.elementLocator(requireValue(editButtons[2])).click({ force: true })
		await page.elementLocator(requireValue(markerButtons[2])).click({ force: true })
		expect([reviewStep.hidden, collectionStep.hidden]).toStrictEqual([false, true])

		await waitForCondition(
			'the offline desk alert settles the first run',
			() => !failedAlert.hidden,
			COMPONENT_WAIT,
		)
		expect([
			form.getAttribute('aria-busy'),
			bookButton.getAttribute('aria-busy'),
			backButton.disabled,
			editButtons.map((button) => button.disabled),
		]).toStrictEqual(['false', 'false', false, [false, false, false]])

		await page.elementLocator(requireValue(editButtons[1])).click()
		expect(goodsStep.hidden).toBe(false)
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.elementLocator(requireValue(markerButtons[0])).click()
		expect(routeStep.hidden).toBe(false)
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		await page.elementLocator(bookButton).click()
		expect([
			backButton.disabled,
			editButtons.map((button) => button.disabled),
			document.activeElement === bookButton,
		]).toStrictEqual([true, [true, true, true], true])
		await waitForCondition(
			'refused days return to Collection',
			() => !collectionStep.hidden,
			COMPONENT_WAIT,
		)
		expect([
			form.getAttribute('aria-busy'),
			bookButton.getAttribute('aria-busy'),
			backButton.disabled,
			editButtons.map((button) => button.disabled),
		]).toStrictEqual(['false', 'false', false, [false, false, false]])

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
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect([backButton.disabled, editButtons.map((button) => button.disabled)]).toStrictEqual([
			false,
			[false, false, false],
		])

		await page.elementLocator(bookButton).click()
		expect([
			backButton.disabled,
			editButtons.map((button) => button.disabled),
			document.activeElement === bookButton,
		]).toStrictEqual([true, [true, true, true], true])
		await waitForCondition(
			'the accepted order shows the receipt',
			() => !receipt.hidden,
			COMPONENT_WAIT,
		)
		expect([
			form.getAttribute('aria-busy'),
			bookButton.getAttribute('aria-busy'),
			backButton.disabled,
			editButtons.map((button) => button.disabled),
		]).toStrictEqual(['false', 'false', false, [false, false, false]])

		await page.getByRole('button', { name: 'Another', exact: true }).click()
		await waitForCondition(
			'Another returns to Route before the reset-while-busy check',
			() => !form.hidden && receipt.hidden && !routeStep.hidden,
			COMPONENT_WAIT,
		)

		await page.getByRole('combobox', { name: 'Account (required)', exact: true }).click()
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()
		await page.getByRole('combobox', { name: 'Collect from (required)', exact: true }).fill('Oslo')
		await page.getByRole('combobox', { name: 'Deliver to (required)', exact: true }).fill('Bergen')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('spinbutton', { name: 'Pallets (required)', exact: true }).fill('4')
		await page.getByRole('spinbutton', { name: 'Weight (required)', exact: true }).fill('1200')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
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
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		await page.elementLocator(bookButton).click()
		expect([
			form.getAttribute('aria-busy'),
			backButton.disabled,
			editButtons.map((button) => button.disabled),
		]).toStrictEqual(['true', true, [true, true, true]])

		form.reset()
		await waitForCondition(
			'reset during a busy order returns to Route',
			() => !routeStep.hidden,
			COMPONENT_WAIT,
		)
		expect([
			form.getAttribute('aria-busy'),
			bookButton.getAttribute('aria-busy'),
			backButton.disabled,
			editButtons.map((button) => button.disabled),
		]).toStrictEqual(['false', 'false', false, [false, false, false]])

		await page.getByRole('combobox', { name: 'Account (required)', exact: true }).click()
		await page.getByRole('option', { name: 'Northwind Ceramics', exact: true }).click()
		await page.getByRole('combobox', { name: 'Collect from (required)', exact: true }).fill('Oslo')
		await page.getByRole('combobox', { name: 'Deliver to (required)', exact: true }).fill('Bergen')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.getByRole('spinbutton', { name: 'Pallets (required)', exact: true }).fill('4')
		await page.getByRole('spinbutton', { name: 'Weight (required)', exact: true }).fill('1200')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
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
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		expect([backButton.disabled, editButtons.map((button) => button.disabled)]).toStrictEqual([
			false,
			[false, false, false],
		])
		await page.elementLocator(bookButton).click()
		await waitForCondition(
			'the order books cleanly after the earlier reset',
			() => !receipt.hidden,
			COMPONENT_WAIT,
		)
	})

	it('settles an order without a chosen window by returning to Collection and clearing the busy state', async () => {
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

		const form = requireValue(document.querySelector<HTMLFormElement>('#shipment-form'))
		const receipt = requireValue(document.querySelector<HTMLElement>('#shipment-receipt'))
		const collectionStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-collection"]'),
		)
		const reviewStep = requireValue(
			document.querySelector<HTMLFieldSetElement>('#shipment fieldset[name="step-review"]'),
		)
		const calendar = requireValue(document.querySelector<HTMLElement>('#shipment-calendar'))
		const windowOutput = requireValue(
			document.querySelector<HTMLOutputElement>('#shipment [data-shipment-window]'),
		)
		const bookButton = requireValue(
			document.querySelector<HTMLButtonElement>('#shipment [data-shipment-book]'),
		)
		const orderStatus = requireValue(
			document.querySelector<HTMLOutputElement>('#shipment [data-shipment-status]'),
		)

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
		await page.getByRole('button', { name: 'Next', exact: true }).click()

		// Open a partial range so Review holds no chosen window when the form submits.
		requireValue(
			calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-15"])'),
		).click()
		form.requestSubmit()
		expect([form.getAttribute('aria-busy'), bookButton.getAttribute('aria-busy')]).toStrictEqual([
			'true',
			'true',
		])

		await waitForCondition(
			'the order without a chosen window settles',
			() => readText(orderStatus) === '',
			COMPONENT_WAIT,
		)
		expect([
			form.getAttribute('aria-busy'),
			bookButton.getAttribute('aria-busy'),
			collectionStep.hidden,
			reviewStep.hidden,
			readText(windowOutput),
			calendar.contains(document.activeElement),
			document.activeElement?.getAttribute('tabindex'),
		]).toStrictEqual(['false', 'false', false, true, 'Choose a first and a last day.', true, '0'])

		await page
			.elementLocator(
				requireValue(
					calendar.querySelector<HTMLButtonElement>('button:has(time[datetime="2027-03-16"])'),
				),
			)
			.click()
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await page.elementLocator(bookButton).click()
		await waitForCondition(
			'a closed window books after the unchosen-window return',
			() => !receipt.hidden,
			COMPONENT_WAIT,
		)
		expect(form.hidden).toBe(true)
	})

	it('restores aria-busy on a place field when destroyed after a settled place query', async () => {
		const root = render(shipmentMarkup)
		const originHost = requireValue(
			root.querySelector<HTMLElement>('[data-shipment-place="origin"]'),
		)
		const originInput = requireValue(originHost.querySelector<HTMLInputElement>('input'))
		const shipment = new Shipment(document, root)
		try {
			originInput.focus()
			await pressKeys('oslo')
			await waitForCondition(
				'the place query settles',
				() =>
					originHost.getAttribute('aria-busy') === 'false' &&
					originHost.querySelectorAll('[role="option"]').length > 0,
				COMPONENT_WAIT,
			)
			shipment.destroy()
			expect(originHost.hasAttribute('aria-busy')).toBe(false)
		} finally {
			shipment.destroy()
			root.remove()
		}
	})
})
