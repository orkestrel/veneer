import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, readStyle, readText } from '@orkestrel/test/browser'
import { VeneerRegistry, createBootstrapModalPlugin, createVeneerToaster } from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	LONG_RECEIPT,
	buildShowcase,
	collectShownToasts,
	enterPage,
	readPageFit,
	readRowKeys,
	readToastFit,
	resetShowcase,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Accounts', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it.each([390, 1280])(
		'hides the clear button of the search field while its placeholder shows, and shows it with text, at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Accounts')
			const search = requireValue(document.querySelector<HTMLInputElement>('#accounts-search'))
			const clear = requireValue(
				document.querySelector<HTMLButtonElement>('.btn-close[commandfor="accounts-search"]'),
			)
			await expect.element(page.elementLocator(search)).toBeEnabled()
			expect(readStyle(clear, 'visibility')).toBe('hidden')
			await page.elementLocator(search).fill('Northline')
			expect(readStyle(clear, 'visibility')).toBe('visible')
			await userEvent.click(clear)
			expect(search.value).toBe('')
			expect(readStyle(clear, 'visibility')).toBe('hidden')
		},
	)

	it('stops a long receipt at five lines and keeps its close button whole at 320 px', async () => {
		await page.viewport(320, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const host = requireValue(document.querySelector<HTMLElement>('[data-accounts-notifications]'))
		createVeneerToaster(host).push({ text: LONG_RECEIPT })
		await waitForCondition('the receipt shows', () => collectShownToasts(host).length === 1)
		const receipt = requireValue(collectShownToasts(host)[0])
		expect(readToastFit(receipt)).toStrictEqual({
			close: [21, 21],
			whole: true,
			lines: 5,
			scrolls: true,
		})
		expect(receipt.offsetWidth).toBe(document.documentElement.clientWidth - 32)
		expect(readStyle(receipt, 'background-color').split(',')).toHaveLength(3)
	})

	it('keeps the table in place while a selection counts itself and the stages scroll in one row', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const region = page.getByRole('region', { name: 'Customer accounts', exact: true })
		const top = region.element().getBoundingClientRect().top + scrollY
		await page.getByRole('checkbox', { name: 'Select this page', exact: true }).click()
		await expect.element(page.getByText('5 selected', { exact: true })).toBeVisible()
		expect(region.element().getBoundingClientRect().top + scrollY).toBe(top)
		const stages = page.getByRole('list', { name: 'Account stages', exact: true }).element()
		expect(stages.scrollWidth).toBeGreaterThan(stages.clientWidth)
		const tops = [...stages.children].map((stage) => stage.getBoundingClientRect().top)
		expect(new Set(tops).size).toBe(1)
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
	})

	// D9
	it('keeps the one table at 390 with Owner and Clear in Filters, and its rows at 1280', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const region = page.getByRole('region', { name: 'Customer accounts', exact: true })
		await expect.element(region).toHaveAccessibleDescription('Scroll sideways for more columns.')
		expect(region.getByRole('row').elements()).toHaveLength(6)
		const search = page.getByRole('searchbox', { name: 'Find account', exact: true })
		await search.fill('no such account')
		// The sentence stands alone in the region, with no empty header to swipe through.
		await expect.element(region.getByRole('table')).not.toBeInTheDocument()
		expect(region.element().scrollWidth).toBe(region.element().clientWidth)
		await search.fill('')
		await expect.element(region.getByRole('table')).toBeVisible()
		await page.getByRole('button', { name: 'Filters', exact: true }).click()
		await expect.element(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible()
		await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOptions('Alex Morgan')
		await page.getByRole('button', { name: 'Clear', exact: true }).click()
		await expect
			.element(page.getByRole('searchbox', { name: 'Find account', exact: true }))
			.toHaveFocus()
		await page.getByRole('checkbox', { name: 'Select Northline Freight', exact: true }).click()
		await page.getByRole('button', { name: 'Open Northline Freight', exact: true }).click()
		await expect
			.element(page.getByRole('dialog', { name: 'Northline Freight', exact: true }))
			.toBeVisible()
		await page.getByRole('button', { name: 'Edit Northline Freight', exact: true }).click()
		await page
			.getByRole('textbox', { name: 'Name (required)', exact: true })
			.fill('Northline Freight Group')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northline Freight Group', exact: true }))
			.toHaveFocus()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northline Freight Group', exact: true }))
			.toBeChecked()
		await page.viewport(1280, 844)
		await expect
			.element(page.getByRole('button', { name: 'Open Northline Freight Group', exact: true }))
			.toBeVisible()
		await expect
			.element(page.getByRole('checkbox', { name: 'Select Northline Freight Group', exact: true }))
			.toBeChecked()
	})

	it('keeps Save in place while Cancel is armed, and closes the editor on its second press', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'New', exact: true }).click()
		const cancel = requireValue(document.querySelector<HTMLButtonElement>('[data-accounts-cancel]'))
		const save = page.getByRole('button', { name: 'Save', exact: true })
		await page
			.getByRole('textbox', { name: 'Name (required)', exact: true })
			.fill('Amber Coast Freight')
		await waitForPaint()
		const rest = save.element().getBoundingClientRect().toJSON()
		await userEvent.click(cancel)
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-danger'])
		expect(readPerception('Editor status')).toBe('Press Cancel again to drop your changes.')
		expect(save.element().getBoundingClientRect().toJSON()).toStrictEqual(rest)
		await userEvent.click(cancel)
		await waitForCondition(
			'the editor closes',
			() => cancel.closest('.modal')?.classList.contains('show') === false,
		)
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-body'])
		expect(readPerception('Accounts status')).not.toContain('Amber Coast Freight')
	})

	it('arms Cancel on Close of a dirty account and restores the editor line on reopen', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'New', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-accounts-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		const cancel = requireValue(dialog.querySelector<HTMLButtonElement>('[data-accounts-cancel]'))
		const warning = requireValue(dialog.querySelector<HTMLElement>('[data-accounts-warning]'))
		await waitForCondition('the editor opens', () => modal.phase === 'shown', COMPONENT_WAIT)
		await page
			.getByRole('textbox', { name: 'Name (required)', exact: true })
			.fill('Amber Coast Freight')
		await page.getByRole('button', { name: 'Close editor', exact: true }).click()
		expect(modal.phase).toBe('shown')
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-danger'])
		expect(warning.getAttribute('data-vn-tone')).toBe('warning')
		expect(readPerception('Editor status')).toBe('Press Cancel again to drop your changes.')
		await userEvent.click(cancel)
		await waitForCondition('the editor closes', () => modal.phase === 'hidden', COMPONENT_WAIT)
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await waitForCondition('the editor reopens', () => modal.phase === 'shown', COMPONENT_WAIT)
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-body'])
		expect(warning.getAttribute('data-vn-tone')).toBe('secondary')
		expect(readPerception('Editor status')).toBe('Changes last for this page session.')
	})

	it('moves a selected proposal to Contract while an unselected account stays in Proposal', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'Proposal 3 accounts', exact: true }).click()
		expect(readPerception('Accounts status')).toBe('3 of 12 accounts match these filters.')
		await expect
			.element(page.getByRole('button', { name: 'Proposal 3 accounts', exact: true }))
			.toHaveAttribute('aria-pressed', 'true')
		await expect
			.element(page.getByRole('button', { name: 'Contract 3 accounts', exact: true }))
			.toHaveAttribute('aria-pressed', 'false')
		await page.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true }).click()
		expect(
			page.getByRole('checkbox', { name: 'Select Vistula Foods', exact: true }).element(),
		).toHaveProperty('checked', false)
		await page.getByRole('button', { name: 'Move', exact: true }).click()
		await page.getByRole('button', { name: 'Contract', exact: true }).click()
		expect(readPerception('Accounts status')).toBe('1 account moved to Contract, 1 hidden.')
		await expect
			.element(page.getByRole('button', { name: 'Proposal 2 accounts', exact: true }))
			.toBeVisible()
		await expect
			.element(page.getByRole('button', { name: 'Open Vistula Foods', exact: true }))
			.toBeVisible()
		expect(
			page.getByRole('button', { name: 'Open Baltic Reefer Lines', exact: true }).elements(),
		).toHaveLength(0)
		await page.getByRole('button', { name: 'Contract 4 accounts', exact: true }).click()
		await expect
			.element(page.getByRole('button', { name: 'Open Baltic Reefer Lines', exact: true }))
			.toBeVisible()
		expect(
			page.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true }).element(),
		).toHaveProperty('checked', true)
	})

	it('sets two live figures in one dl line at 390 px, wraps without a cut word at 320 px, and updates on Move, Edit, and New', async () => {
		await page.viewport(320, 844)
		await buildShowcase()
		await enterPage('Accounts')
		const set = requireValue(document.querySelector<HTMLDListElement>('[data-accounts-metrics]'))
		expect(set.localName).toBe('dl')
		expect(set.querySelectorAll('.card, button, [data-accounts-change]')).toHaveLength(0)
		const groups = [...set.querySelectorAll(':scope > div')]
		expect(
			groups.map((group) => [
				readText(requireValue(group.querySelector('dt'))),
				readText(requireValue(group.querySelector('dd'))),
			]),
		).toStrictEqual([
			['Open value', '$553.5K'],
			['To contact', '4'],
		])
		const rect320 = set.getBoundingClientRect()
		const cells320 = [...set.querySelectorAll('dt, dd')]
		expect(cells320.every((cell) => cell.scrollWidth <= cell.clientWidth)).toBe(true)
		expect(cells320.every((cell) => cell.getBoundingClientRect().right <= rect320.right + 1)).toBe(
			true,
		)
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'scrolls',
		})
		await page.viewport(390, 844)
		await waitForPaint()
		const tops390 = groups.map((group) => Math.round(group.getBoundingClientRect().top))
		expect(new Set(tops390).size).toBe(1)
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'scrolls',
		})
		await page.viewport(1280, 900)
		await waitForPaint()
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'fits',
		})
		await page.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true }).click()
		await page.getByRole('button', { name: 'Move', exact: true }).click()
		await page.getByRole('button', { name: 'Customer', exact: true }).click()
		expect(readText(requireValue(set.querySelector('[data-accounts-metric="open"]')))).toBe('$522K')
		await page.getByRole('button', { name: 'Open Northline Freight', exact: true }).click()
		await page.getByRole('button', { name: 'Edit Northline Freight', exact: true }).click()
		await page
			.getByRole('spinbutton', { name: 'Annual value (required)', exact: true })
			.fill('44000')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		expect(readText(requireValue(set.querySelector('[data-accounts-metric="open"]')))).toBe('$542K')
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Baltic Timber')
		await page
			.getByRole('spinbutton', { name: 'Annual value (required)', exact: true })
			.fill('10000')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		expect(readText(requireValue(set.querySelector('[data-accounts-metric="contact"]')))).toBe('5')
	})

	it('sorts the Value column numerically with a proportional chart-bar in each cell', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const table = page.getByRole('table', { name: 'Customer accounts', exact: true }).element()
		expect(
			[...table.querySelectorAll('tbody [data-accounts-bar]')].map((bar) =>
				bar.getAttribute('data-vn-share'),
			),
		).toStrictEqual(['23', '30', '37', '44', '51'])
		const sort = page.getByRole('button', { name: 'Value', exact: true })
		await sort.click()
		expect(
			[...table.querySelectorAll('tbody [data-accounts-cell="value"]')].map((element) =>
				readText(element),
			),
		).toStrictEqual(['$24,000', '$31,500', '$39,000', '$46,500', '$54,000'])
		await sort.click()
		expect(
			[...table.querySelectorAll('tbody [data-accounts-cell="value"]')].map((element) =>
				readText(element),
			),
		).toStrictEqual(['$106,500', '$99,000', '$91,500', '$84,000', '$76,500'])
		expect(
			[...table.querySelectorAll('tbody [data-accounts-bar]')].map((bar) =>
				bar.getAttribute('data-vn-share'),
			),
		).toStrictEqual(['100', '93', '86', '79', '72'])
	})

	it('shows native Stage progress in Overview and prepends validated Activity entries in the drawer', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('button', { name: 'Open Baltic Reefer Lines', exact: true }).click()
		const drawer = page.getByRole('dialog', { name: 'Baltic Reefer Lines', exact: true }).element()
		const overview = requireValue(drawer.querySelector('[data-accounts-overview]'))
		expect(overview.querySelector('.badge')).toBeNull()
		const progress = requireValue(overview.querySelector<HTMLProgressElement>('progress'))
		expect([progress.max, progress.value]).toStrictEqual([4, 2])
		expect(readText(overview)).toContain('Proposal, 2 of 4')
		await page.getByRole('tab', { name: 'Activity', exact: true }).click()
		const list = requireValue(drawer.querySelector('[data-accounts-activity]'))
		expect(list.children).toHaveLength(2)
		await page.getByRole('button', { name: 'Add', exact: true }).click()
		const field = page.getByRole('textbox', { name: 'Entry', exact: true })
		await expect.element(field).toHaveFocus()
		await expect.element(field).toHaveAttribute('aria-invalid', 'true')
		await expect.element(page.getByText('Write an entry first.', { exact: true })).toBeVisible()
		expect(list.children).toHaveLength(2)
		await field.fill('Confirmed berth 4 handover.')
		await page.getByRole('button', { name: 'Add', exact: true }).click()
		expect(list.children).toHaveLength(3)
		expect(readText(requireValue(list.querySelector('li p')))).toBe('Confirmed berth 4 handover.')
		expect(list.querySelector('li time[data-vn-time]')).not.toBeNull()
		expect(readPerception('Accounts status')).toBe('Entry added to Baltic Reefer Lines.')
		await page.getByRole('button', { name: 'Close account', exact: true }).click()
		await waitForCondition('the first drawer closes', () => !drawer.classList.contains('show'))
		await page.getByRole('button', { name: 'Open Kestrel Produce', exact: true }).click()
		await page.getByRole('tab', { name: 'Activity', exact: true }).click()
		await page
			.getByRole('textbox', { name: 'Entry', exact: true })
			.fill('Follow-up call completed.')
		await page.getByRole('button', { name: 'Add', exact: true }).click()
		expect(readPerception('Accounts status')).toBe('Entry added to Kestrel Produce.')
		expect(readText(requireValue(document.querySelector('[data-accounts-metric="contact"]')))).toBe(
			'3',
		)
	})

	it('marks each parent page item disabled whenever its pagination button is disabled', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const pager = requireValue(document.querySelector<HTMLElement>('[data-accounts-pager]'))
		const previous = requireValue(
			pager.querySelector<HTMLButtonElement>('button[data-table-move="previous"]'),
		)
		const next = requireValue(
			pager.querySelector<HTMLButtonElement>('button[data-table-move="next"]'),
		)
		const previousItem = requireValue(previous.closest('.page-item'))
		const nextItem = requireValue(next.closest('.page-item'))
		expect([
			previous.disabled,
			previousItem.classList.contains('disabled'),
			next.disabled,
			nextItem.classList.contains('disabled'),
		]).toStrictEqual([true, true, false, false])
		await userEvent.click(next)
		expect([
			previous.disabled,
			previousItem.classList.contains('disabled'),
			next.disabled,
			nextItem.classList.contains('disabled'),
		]).toStrictEqual([false, false, false, false])
		await userEvent.click(next)
		expect([
			previous.disabled,
			previousItem.classList.contains('disabled'),
			next.disabled,
			nextItem.classList.contains('disabled'),
		]).toStrictEqual([false, false, true, true])
	})

	it('returns focus to Move after a bulk stage change', async () => {
		await page.viewport(1200, 900)
		await buildShowcase()
		await enterPage('Accounts')
		await page.getByRole('checkbox', { name: 'Select Baltic Reefer Lines', exact: true }).click()
		const move = page.getByRole('button', { name: 'Move', exact: true })
		await move.click()
		await page.getByRole('button', { name: 'Contract', exact: true }).click()
		await waitForCondition(
			'focus returns to Move',
			() => document.activeElement === move.element(),
			COMPONENT_WAIT,
		)
		expect(document.activeElement).toBe(move.element())
	})

	it('returns drawer and editor focus to each opener at 390 px and 1200 px', async () => {
		await buildShowcase()
		await enterPage('Accounts')
		const name = requireValue(document.querySelector<HTMLInputElement>('#accounts-editor-name'))
		for (const width of [390, 1200] as const) {
			await page.viewport(width, 844)
			await waitForPaint()
			const create = page.getByRole('button', { name: 'New', exact: true })
			const createButton = create.element()
			await create.click()
			await waitForCondition(
				'New editor focuses Name',
				() => document.activeElement === name,
				COMPONENT_WAIT,
			)
			await page.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition(
				'Cancel returns focus to New',
				() => document.activeElement === createButton,
				COMPONENT_WAIT,
			)
			const open = page.getByRole('button', { name: 'Open Northline Freight', exact: true })
			const openButton = open.element()
			await open.click()
			await expect
				.element(page.getByRole('dialog', { name: 'Northline Freight', exact: true }))
				.toBeVisible()
			await page.getByRole('button', { name: 'Edit Northline Freight', exact: true }).click()
			await waitForCondition(
				'Edit editor focuses Name',
				() => document.activeElement === name,
				COMPONENT_WAIT,
			)
			await page.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition(
				'Cancel returns focus to Open Northline Freight',
				() => document.activeElement === openButton,
				COMPONENT_WAIT,
			)
		}
		await page.viewport(390, 844)
		await waitForPaint()
		const filters = page.getByRole('button', { name: 'Filters', exact: true })
		const filtersButton = filters.element()
		await filters.click()
		await expect.element(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Close filters', exact: true }).click()
		await waitForCondition(
			'closing Filters returns focus to Filters at 390 px',
			() => document.activeElement === filtersButton,
			COMPONENT_WAIT,
		)
	})

	it('focuses the saved account row after the editor closes when the account lands on another page', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-accounts-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await waitForCondition('editor opens for New', () => modal.phase === 'shown', COMPONENT_WAIT)
		await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Baltic Timber')
		await page
			.getByRole('spinbutton', { name: 'Annual value (required)', exact: true })
			.fill('10000')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'editor closes and focuses Baltic Timber on page 3',
			() =>
				modal.phase === 'hidden' &&
				document.activeElement ===
					document.querySelector('input[aria-label="Select Baltic Timber"]'),
			COMPONENT_WAIT,
		)
		expect(readPerception('Accounts status')).toBe('Account created. It is on page 3.')
		expect(requireValue(document.querySelector('input[aria-label="Select Baltic Timber"]'))).toBe(
			document.activeElement,
		)
	})

	it('focuses the refused name field through the form binding when Save is disabled while the save runs', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-accounts-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		const form = requireValue(dialog.querySelector<HTMLFormElement>('form[data-accounts-form]'))
		const save = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const name = requireValue(form.querySelector<HTMLInputElement>('#accounts-editor-name'))
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await waitForCondition(
			'editor opens for refusal',
			() => modal.phase === 'shown',
			COMPONENT_WAIT,
		)
		await page
			.getByRole('textbox', { name: 'Name (required)', exact: true })
			.fill('Northline Freight')
		await page
			.getByRole('spinbutton', { name: 'Annual value (required)', exact: true })
			.fill('10000')
		form.addEventListener(
			'submit',
			() => {
				save.disabled = true
			},
			{ once: true },
		)
		await userEvent.click(save)
		expect(save.disabled).toBe(true)
		await waitForCondition(
			'refused name field takes focus',
			() => document.activeElement === name,
			COMPONENT_WAIT,
		)
		await expect
			.element(
				page.getByText(
					'Another account is already named Northline Freight. Choose a different name.',
					{ exact: true },
				),
			)
			.toBeVisible()
		expect(modal.phase).toBe('shown')
	})

	it('focuses Find account when Clear runs inline at 1280 px and returns to Filters after reopening at 390 px', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const search = page.getByRole('searchbox', { name: 'Find account', exact: true })
		const clear = requireValue(
			document.querySelector<HTMLButtonElement>('[data-accounts-filters] [data-accounts-clear]'),
		)
		await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOptions('Alex Morgan')
		await userEvent.click(clear)
		await expect.element(search).toHaveFocus()
		await page.viewport(390, 844)
		await waitForPaint()
		const filters = page.getByRole('button', { name: 'Filters', exact: true })
		await filters.click()
		await expect.element(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible()
		await page.getByRole('combobox', { name: 'Owner', exact: true }).selectOptions('Alex Morgan')
		await userEvent.click(clear)
		await waitForCondition(
			'Clear closes Filters and focuses Find account at 390 px',
			() => document.activeElement === search.element(),
			COMPONENT_WAIT,
		)
		await filters.click()
		await expect.element(page.getByRole('dialog', { name: 'Filters', exact: true })).toBeVisible()
		await page.getByRole('button', { name: 'Close filters', exact: true }).click()
		await waitForCondition(
			'closing Filters after Clear returns focus to Filters at 390 px',
			() => document.activeElement === filters.element(),
			COMPONENT_WAIT,
		)
	})

	it('focuses the saved row after the editor closes when editing sorts the account to another page', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-accounts-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		const seen = createRecorder<readonly [Element | null]>()
		dialog.addEventListener('hidden.bs.modal', () => {
			seen.handler(document.querySelector('input[aria-label="Select Northline Freight"]'))
		})
		await page.getByRole('button', { name: 'Value', exact: true }).click()
		await page.getByRole('button', { name: 'Open Northline Freight', exact: true }).click()
		await expect
			.element(page.getByRole('dialog', { name: 'Northline Freight', exact: true }))
			.toBeVisible()
		await page.getByRole('button', { name: 'Edit Northline Freight', exact: true }).click()
		await waitForCondition('editor opens for Edit', () => modal.phase === 'shown', COMPONENT_WAIT)
		await page
			.getByRole('spinbutton', { name: 'Annual value (required)', exact: true })
			.fill('200000')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'editor closes after sort',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		const box = requireValue(document.querySelector('input[aria-label="Select Northline Freight"]'))
		expect(readPerception('Accounts status')).toBe('Account saved. It is on page 3.')
		expect(seen.count).toBe(1)
		expect(seen.calls[0]?.[0]).toBe(box)
		expect(document.activeElement).toBe(box)
	})

	it('words each account refusal with one sentence on name and value, and accepts zero annual value', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-accounts-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await page.getByRole('button', { name: 'New', exact: true }).click()
		await waitForCondition(
			'editor opens for validation',
			() => modal.phase === 'shown',
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		expect(readPerception('Check the account')).toContain('Enter a name for the account.')
		expect(readPerception('Check the account')).toContain(
			'Enter a whole number of dollars, 0 or more.',
		)
		await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Fjord Lines')
		const value = page.getByRole('spinbutton', { name: 'Annual value (required)', exact: true })
		const valueFeedback = requireValue(
			dialog.querySelector<HTMLElement>('[data-vn-feedback="value"]'),
		)
		for (const refused of ['-5', '12.5']) {
			await value.fill(refused)
			await page.getByRole('button', { name: 'Save', exact: true }).click()
			expect(valueFeedback.textContent).toBe('Enter a whole number of dollars, 0 or more.')
		}
		await value.fill('0')
		await page.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition(
			'editor closes after accepting zero annual value',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		expect(readPerception('Accounts status')).toBe('Account created. It is on page 3.')
	})

	it('filters accounts through data-table-filter, resets to page 1, keeps stage in force, and clears the field after paint', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Accounts')
		const stage = requireValue(document.querySelector<HTMLElement>('#accounts'))
		const search = page.getByRole('searchbox', { name: 'Find account', exact: true })
		const searchInput = requireValue(stage.querySelector<HTMLInputElement>('#accounts-search'))
		const summary = requireValue(stage.querySelector<HTMLOutputElement>('[data-table-range]'))
		const strip = requireValue(stage.querySelector<HTMLElement>('[data-accounts-strip]'))
		const wipe = requireValue(
			stage.querySelector<HTMLButtonElement>(
				'button[command="--clear"][commandfor="accounts-search"]',
			),
		)
		const allPill = requireValue(
			stage.querySelector<HTMLButtonElement>('button[data-accounts-filter=""]'),
		)
		const leadPill = requireValue(
			stage.querySelector<HTMLButtonElement>('button[data-accounts-filter="Lead"]'),
		)
		expect(searchInput.getAttribute('data-table-filter')).toBe('name')
		await page.getByRole('button', { name: 'Next', exact: true }).click()
		await waitForCondition(
			'page 2 draws',
			() => readRowKeys(stage)[0] === 'AC-1006' && summary.textContent === '6–10 of 12 accounts',
		)
		await search.fill('Northline')
		await waitForCondition(
			'search resets to page 1',
			() => readRowKeys(stage).join() === 'AC-1001' && summary.textContent === '1–1 of 1 accounts',
		)
		expect([
			searchInput.value,
			readPerception('Accounts status'),
			summary.textContent,
		]).toStrictEqual(['Northline', '1 of 12 accounts match these filters.', '1–1 of 1 accounts'])
		await userEvent.click(wipe)
		await waitForCondition(
			'clearing search restores page 1',
			() => readRowKeys(stage).length === 5 && summary.textContent === '1–5 of 12 accounts',
		)
		expect([
			searchInput.value,
			readPerception('Accounts status'),
			summary.textContent,
		]).toStrictEqual(['', '12 accounts, no filters set.', '1–5 of 12 accounts'])
		await userEvent.click(leadPill)
		await waitForCondition(
			'stage filter narrows to Lead accounts',
			() =>
				readRowKeys(stage).join() === 'AC-1001,AC-1005,AC-1009' &&
				summary.textContent === '1–3 of 3 accounts',
		)
		expect([
			leadPill.getAttribute('aria-pressed'),
			readPerception('Accounts status'),
		]).toStrictEqual(['true', '3 of 12 accounts match these filters.'])
		await search.fill('Nordic')
		await waitForCondition(
			'search composes with stage filter',
			() => readRowKeys(stage).join() === 'AC-1005' && summary.textContent === '1–1 of 1 accounts',
		)
		expect([
			searchInput.value,
			leadPill.getAttribute('aria-pressed'),
			readPerception('Accounts status'),
			summary.textContent,
		]).toStrictEqual([
			'Nordic',
			'true',
			'1 of 12 accounts match these filters.',
			'1–1 of 1 accounts',
		])
		await userEvent.click(wipe)
		await waitForCondition(
			'clearing search keeps stage filter in force',
			() =>
				readRowKeys(stage).join() === 'AC-1001,AC-1005,AC-1009' &&
				summary.textContent === '1–3 of 3 accounts',
		)
		expect([
			searchInput.value,
			leadPill.getAttribute('aria-pressed'),
			readPerception('Accounts status'),
			summary.textContent,
		]).toStrictEqual(['', 'true', '3 of 12 accounts match these filters.', '1–3 of 3 accounts'])
		await search.fill('no such account')
		await waitForCondition(
			'empty state shows',
			() =>
				readRowKeys(stage).length === 0 &&
				readPerception('Accounts status') === 'No accounts match these filters.',
		)
		expect(strip.getAttribute('data-vn-tone')).toBe('warning')
		const clearButton = requireValue(
			stage.querySelector<HTMLButtonElement>('[data-accounts-empty] button[data-accounts-clear]'),
		)
		clearButton.click()
		expect(searchInput.value).toBe('no such account')
		await waitForCondition(
			'binding clears search field and restores accounts',
			() =>
				searchInput.value === '' &&
				readRowKeys(stage).length === 5 &&
				summary.textContent === '1–5 of 12 accounts',
		)
		expect([
			searchInput.value,
			allPill.getAttribute('aria-pressed'),
			leadPill.getAttribute('aria-pressed'),
			strip.getAttribute('data-vn-tone'),
			readPerception('Accounts status'),
			document.activeElement === searchInput,
		]).toStrictEqual(['', 'true', 'false', 'secondary', '12 accounts, no filters set.', true])
	})
})
