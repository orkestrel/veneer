import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	parkPointer,
	readHit,
	readPerception,
	readStyle,
	readText,
	typeAccessible,
} from '@orkestrel/test/browser'
import {
	BOOTSTRAP_MODAL_EVENTS,
	VeneerRegistry,
	createBootstrapModalPlugin,
	createVeneerToaster,
} from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	LONG_RECEIPT,
	PAGE_WIDTHS,
	buildShowcase,
	clickContents,
	collectShownToasts,
	enterPage,
	readListboxOptions,
	readPageFit,
	readToastFit,
	resetShowcase,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Mail', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it.each([390, 1280])(
		'hides the clear button of the search field while its placeholder shows, and shows it with text, at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Mail')
			const search = requireValue(document.querySelector<HTMLInputElement>('#mail-search'))
			const clear = requireValue(
				document.querySelector<HTMLButtonElement>('.btn-close[commandfor="mail-search"]'),
			)
			await expect.element(page.elementLocator(search)).toBeEnabled()
			expect(readStyle(clear, 'visibility')).toBe('hidden')
			await page.elementLocator(search).fill('dock')
			expect(readStyle(clear, 'visibility')).toBe('visible')
			await userEvent.click(clear)
			expect(search.value).toBe('')
			expect(readStyle(clear, 'visibility')).toBe('hidden')
		},
	)

	it('hides reader actions until selection and filters the named query within each folder', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		const screen = page
			.getByRole('region', { name: 'Work through the dispatch inbox', exact: true })
			.element()
		expect(readPerception('Search results')).toBe('6 messages in Inbox, 4 unread.')
		expect(page.getByRole('button', { name: 'Reply', exact: true }).elements()).toHaveLength(0)
		expect(page.getByRole('button', { name: 'Flag', exact: true }).elements()).toHaveLength(0)
		expect(page.getByRole('button', { name: 'Copy', exact: true }).elements()).toHaveLength(0)
		expect(page.getByRole('button', { name: 'More', exact: true }).elements()).toHaveLength(0)
		await expect
			.element(page.getByText('Sample attachment. There is no file to open.', { exact: true }))
			.not.toBeVisible()
		await expect.element(page.getByRole('button', { name: 'Compose', exact: true })).toBeVisible()
		const search = page.getByRole('searchbox', { name: 'Search mail', exact: true })
		expect(search.element().getAttribute('name')).toBe('query')
		await search.fill('customs')
		expect(readPerception('Search results')).toBe('1 of 6 messages in Inbox match “customs”.')
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await expect.element(page.getByRole('button', { name: 'Flag', exact: true })).toBeVisible()
		await expect
			.element(page.getByRole('textbox', { name: 'Reply to Marta Nowak', exact: true }))
			.toBeVisible()
		expect(readPerception('Search results')).toBe('1 of 6 messages in Inbox match “customs”.')
		await search.fill('absent-mail')
		expect(readPerception('Search results')).toBe('No messages in Inbox match “absent-mail”.')
		expect(readText(screen)).toContain('Clear the search to see the folder.')
		await page
			.getByRole('search', { name: 'Search mail', exact: true })
			.getByRole('button', { name: 'Clear', exact: true })
			.click()
		expect(readPerception('Search results')).toBe('6 messages in Inbox, 3 unread.')
		await page
			.getByRole('navigation', { name: 'Folders', exact: true })
			.getByRole('button', { name: 'Sent', exact: true })
			.click()
		expect(readPerception('Search results')).toBe('1 message in Sent, 0 unread.')
		expect(page.getByRole('button', { name: 'Flag', exact: true }).elements()).toHaveLength(0)
		await page
			.getByRole('navigation', { name: 'Folders', exact: true })
			.getByRole('button', { name: 'Flagged 1 unread', exact: true })
			.click()
		expect(readPerception('Search results')).toBe('2 messages in Flagged, 1 unread.')
	})

	it('shows Clear only beside typed text and leaves the field and the list in place', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Mail')
		const search = page.getByRole('searchbox', { name: 'Search mail', exact: true })
		const form = page.getByRole('search', { name: 'Search mail', exact: true })
		const list = page.getByRole('region', { name: 'Inbox', exact: true })
		const clear = form.getByRole('button', { name: 'Clear', exact: true })
		expect(clear.elements()).toHaveLength(0)
		const field = search.element().getBoundingClientRect().toJSON()
		const top = list.element().getBoundingClientRect().top
		await search.fill('customs')
		await expect.element(clear).toBeVisible()
		expect(search.element().getBoundingClientRect().toJSON()).toStrictEqual(field)
		expect(list.element().getBoundingClientRect().top).toBe(top)
		await clear.click()
		await expect.element(search).toHaveFocus()
		expect(clear.elements()).toHaveLength(0)
	})

	it('stops a long receipt at five lines and keeps its Undo and close buttons whole at 320 px', async () => {
		await page.viewport(320, 844)
		await buildShowcase()
		await enterPage('Mail')
		const host = requireValue(document.querySelector<HTMLElement>('[data-mail-notifications]'))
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

	it('filters derived label views without dots, keeps Shipment and Attachment icons apart from label badges, and shows the empty label state at 1280 px', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		const nav = page.getByRole('navigation', { name: 'Folders', exact: true })
		await expect.element(nav.getByRole('heading', { name: 'Labels', exact: true })).toBeVisible()
		const labelButtons = [
			...document.querySelectorAll('[data-mail-labellist] button[data-mail-label]'),
		]
		expect(labelButtons.map((button) => button.textContent.trim())).toStrictEqual([
			'Customs',
			'Billing',
			'Carrier',
		])
		expect(labelButtons.every((button) => button.querySelector('.status-dot') === null)).toBe(true)
		// No row carries a Flagged badge, an avatar, or a dot inside any badge; the unread dot is the row's only dot.
		const rows = [...document.querySelectorAll('[data-mail-messages] > li')]
		expect(rows.every((row) => row.querySelector('.avatar') === null)).toBe(true)
		expect(rows.every((row) => row.querySelectorAll('.badge').length <= 3)).toBe(true)
		expect(rows.every((row) => row.querySelector('.badge .status-dot') === null)).toBe(true)
		expect(rows.every((row) => row.querySelectorAll('.status-dot').length <= 1)).toBe(true)
		expect(
			rows.some((row) =>
				[...row.querySelectorAll('.badge')].some((badge) => badge.textContent.trim() === 'Flagged'),
			),
		).toBe(false)
		// Row 1 carries a plain label badge beside an icon-marked Shipment badge.
		const firstRowBadges = [...requireValue(rows[0]).querySelectorAll('.badge')]
		expect(
			firstRowBadges.map((badge) => [
				readText(badge),
				badge.querySelector('svg')?.getAttribute('class') ?? null,
				badge.querySelector('svg')?.getAttribute('aria-hidden') ?? null,
			]),
		).toStrictEqual([
			['Customs', null, null],
			['Shipment', 'bi bi-truck', 'true'],
		])
		// Sent holds an Attachment badge marked with its own icon.
		await nav.getByRole('button', { name: 'Sent', exact: true }).click()
		const sentBadges = [...document.querySelectorAll('[data-mail-messages] > li .badge')]
		expect(
			sentBadges.map((badge) => [
				readText(badge),
				badge.querySelector('svg')?.getAttribute('class') ?? null,
				badge.querySelector('svg')?.getAttribute('aria-hidden') ?? null,
			]),
		).toStrictEqual([['Attachment', 'bi bi-file-earmark', 'true']])
		const customs = nav.getByRole('button', { name: 'Customs', exact: true })
		await customs.click()
		expect(customs.element().classList.contains('active')).toBe(true)
		expect(customs.element().getAttribute('aria-current')).toBe('true')
		expect(requireValue(document.querySelector('#mail-list-title')).textContent.trim()).toBe(
			'Customs',
		)
		expect(document.querySelectorAll('[data-mail-messages] > li')).toHaveLength(1)
		expect(document.querySelector('[data-mail-messages] .badge .status-dot')).toBeNull()
		const carrier = nav.getByRole('button', { name: 'Carrier', exact: true })
		await carrier.click()
		expect(requireValue(document.querySelector('#mail-list-title')).textContent.trim()).toBe(
			'Carrier',
		)
		expect(document.querySelectorAll('[data-mail-messages] > li')).toHaveLength(2)
		const billing = nav.getByRole('button', { name: 'Billing', exact: true })
		await billing.click()
		expect(requireValue(document.querySelector('#mail-list-title')).textContent.trim()).toBe(
			'Billing',
		)
		expect(document.querySelectorAll('[data-mail-messages] > li')).toHaveLength(0)
		await expect
			.element(page.getByRole('heading', { name: 'No messages with this label.', exact: true }))
			.toBeVisible()
		expect(
			requireValue(document.querySelector<HTMLButtonElement>('[data-mail-empty-clear]')).hidden,
		).toBe(true)
	})

	it('reaches label views through the Folders drawer at 390 px', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: 'Folders', exact: true }).click()
		const drawer = requireValue(document.querySelector<HTMLElement>('#mail-folders'))
		await waitForCondition(
			'Folders drawer opens',
			() => drawer.classList.contains('show') && !drawer.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Billing', exact: true }).click()
		await waitForCondition(
			'Folders drawer closes',
			() => !drawer.classList.contains('show') && !drawer.classList.contains('hiding'),
			COMPONENT_WAIT,
		)
		expect(requireValue(document.querySelector('#mail-list-title')).textContent.trim()).toBe(
			'Billing',
		)
		await expect
			.element(page.getByRole('heading', { name: 'No messages with this label.', exact: true }))
			.toBeVisible()
	})

	it('reaches the row checkbox, row flag, and stretched opener by real pointer presses', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Mail')
		const reader = requireValue(document.querySelector<HTMLElement>('#mail-reader'))
		const check = requireValue(
			document.querySelector<HTMLInputElement>(
				'input[aria-label="Select: Customs documents for Hamburg"]',
			),
		)
		const flag = requireValue(
			document.querySelector<HTMLButtonElement>(
				'button[aria-label="Flag: Customs documents for Hamburg"]',
			),
		)
		expect(readHit(check)).toBe(check)
		expect(flag.contains(readHit(flag) ?? null)).toBe(true)
		await userEvent.click(check)
		expect(check.checked).toBe(true)
		expect(reader.classList.contains('show')).toBe(false)
		await userEvent.click(flag)
		expect(
			requireValue(
				document.querySelector<HTMLButtonElement>(
					'button[aria-label="Flag: Customs documents for Hamburg"]',
				),
			).getAttribute('aria-pressed'),
		).toBe('true')
		expect(reader.classList.contains('show')).toBe(false)
		await userEvent.click(
			requireValue(
				document.querySelector<HTMLButtonElement>('button[data-mail-message="mail-message-1"]'),
			),
		)
		await waitForCondition(
			'reader drawer opens from row body press',
			() => reader.classList.contains('show') && !reader.classList.contains('showing'),
			COMPONENT_WAIT,
		)
	})

	it('toggles Flag in the row and in the reader action row without a toast and drops Flag from More', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		const host = requireValue(document.querySelector<HTMLElement>('[data-mail-notifications]'))
		const rowFlag = page.getByRole('button', {
			name: 'Flag: Customs documents for Hamburg',
			exact: true,
		})
		expect(rowFlag.element().getAttribute('aria-pressed')).toBe('false')
		expect(rowFlag.element().querySelector('svg.bi-flag')).not.toBeNull()
		await rowFlag.click()
		expect(rowFlag.element().getAttribute('aria-pressed')).toBe('true')
		expect(rowFlag.element().querySelector('svg.bi-flag-fill')).not.toBeNull()
		expect(readPerception('Search results')).toBe('Flagged. 3 in Flagged.')
		expect(collectShownToasts(host)).toHaveLength(0)
		await rowFlag.click()
		expect(rowFlag.element().getAttribute('aria-pressed')).toBe('false')
		expect(rowFlag.element().querySelector('svg.bi-flag')).not.toBeNull()
		expect(readPerception('Search results')).toBe('Flag removed. 2 in Flagged.')
		expect(collectShownToasts(host)).toHaveLength(0)
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		const readerFlag = page.getByRole('button', { name: 'Flag', exact: true })
		expect(readerFlag.element().getAttribute('aria-pressed')).toBe('false')
		await readerFlag.click()
		expect(readerFlag.element().getAttribute('aria-pressed')).toBe('true')
		expect(readerFlag.element().querySelector('svg.bi-flag-fill')).not.toBeNull()
		expect(rowFlag.element().getAttribute('aria-pressed')).toBe('true')
		expect(readPerception('Search results')).toBe('Flagged. 3 in Flagged.')
		expect(collectShownToasts(host)).toHaveLength(0)
		await page.getByRole('button', { name: 'More', exact: true }).click()
		const items = [...document.querySelectorAll('[data-mail-menu] button')].map((button) =>
			button.textContent.trim(),
		)
		expect(items).toStrictEqual(['Mark unread'])
	})

	it('toggles the active class with aria-pressed on both row and reader Flag buttons', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		const firstFlag = page.getByRole('button', {
			name: 'Flag: Customs documents for Hamburg',
			exact: true,
		})
		const secondFlag = page.getByRole('button', {
			name: 'Flag: Revised Rotterdam arrival',
			exact: true,
		})
		expect([
			firstFlag.element().getAttribute('aria-pressed'),
			firstFlag.element().classList.contains('active'),
			secondFlag.element().getAttribute('aria-pressed'),
			secondFlag.element().classList.contains('active'),
		]).toStrictEqual(['false', false, 'true', true])
		await firstFlag.click()
		expect([
			firstFlag.element().getAttribute('aria-pressed'),
			firstFlag.element().classList.contains('active'),
		]).toStrictEqual(['true', true])
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		const readerFlag = page.getByRole('button', { name: 'Flag', exact: true })
		expect([
			readerFlag.element().getAttribute('aria-pressed'),
			readerFlag.element().classList.contains('active'),
		]).toStrictEqual(['true', true])
		await readerFlag.click()
		expect([
			readerFlag.element().getAttribute('aria-pressed'),
			readerFlag.element().classList.contains('active'),
			firstFlag.element().getAttribute('aria-pressed'),
			firstFlag.element().classList.contains('active'),
		]).toStrictEqual(['false', false, 'false', false])
	})

	it('auto-dismisses non-undoable receipts and drops held Undo state when an undoable toast closes', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		const host = requireValue(document.querySelector<HTMLElement>('[data-mail-notifications]'))
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await page.getByRole('button', { name: 'Archive message', exact: true }).click()
		await waitForCondition('archive toast shows', () => collectShownToasts(host).length === 1)
		const archived = requireValue(collectShownToasts(host)[0])
		expect(archived.getAttribute('data-bs-autohide')).toBe('false')
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		await waitForCondition(
			'returned receipt shows',
			() =>
				collectShownToasts(host).length === 1 &&
				readText(requireValue(collectShownToasts(host)[0])).includes('Message returned to Inbox.'),
		)
		const returned = requireValue(collectShownToasts(host)[0])
		expect(returned.getAttribute('data-bs-autohide')).toBe('true')
		await parkPointer()
		await waitForCondition(
			'non-undoable receipt auto-dismisses',
			() => collectShownToasts(host).length === 0,
			{ budget: 8000 },
		)
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await page.getByRole('button', { name: 'Archive message', exact: true }).click()
		await waitForCondition(
			'second archive toast shows',
			() => collectShownToasts(host).length === 1,
		)
		await page.getByRole('button', { name: 'Close notification', exact: true }).click()
		await waitForCondition(
			'dismissed archive toast leaves',
			() => collectShownToasts(host).length === 0,
		)
		const list = requireValue(document.querySelector<HTMLElement>('[data-mail-messages]'))
		expect(list.querySelectorAll(':scope > li')).toHaveLength(5)
		createVeneerToaster(host).push({ text: 'Check', autohide: false })
		await waitForCondition('check toast shows', () => collectShownToasts(host).length === 1)
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		expect(list.querySelectorAll(':scope > li')).toHaveLength(5)
	})

	it('measures whether the bulk bar count and three buttons fit one line at 390 px and at 320 px', async () => {
		await buildShowcase()
		await enterPage('Mail')
		await userEvent.click(
			requireValue(
				document.querySelector<HTMLInputElement>(
					'input[aria-label="Select: Customs documents for Hamburg"]',
				),
			),
		)
		await userEvent.click(
			requireValue(
				document.querySelector<HTMLInputElement>(
					'input[aria-label="Select: Revised Rotterdam arrival"]',
				),
			),
		)
		const boxes: Record<
			string,
			Readonly<{ lines: number; spills: number; widths: readonly number[]; row: number }>
		> = {}
		for (const width of [390, 320]) {
			await page.viewport(width, 844)
			await waitForPaint()
			const bar = requireValue(document.querySelector<HTMLElement>('[data-mail-bulk] > div'))
			const rowBox = bar.getBoundingClientRect()
			const parts = [...bar.children].map((child) => child.getBoundingClientRect())
			const lines = new Set(parts.map((box) => Math.round((box.top + box.bottom) / 2))).size
			const spills = parts.filter((box) => box.right > Math.ceil(rowBox.right)).length
			boxes[String(width)] = {
				lines,
				spills,
				widths: parts.map((box) => Math.round(box.width)),
				row: Math.round(rowBox.width),
			}
		}
		expect(boxes).toStrictEqual({
			'390': { lines: 1, spills: 0, widths: expect.any(Array), row: expect.any(Number) },
			'320': { lines: 1, spills: 0, widths: expect.any(Array), row: expect.any(Number) },
		})
	})

	it('marks selected messages read, clears selection, and archives multiple messages with one Undo', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		const first = page.getByRole('checkbox', {
			name: 'Select: Customs documents for Hamburg',
			exact: true,
		})
		const second = page.getByRole('checkbox', {
			name: 'Select: Revised Rotterdam arrival',
			exact: true,
		})
		await first.click()
		await second.click()
		expect(requireValue(document.querySelector('[data-mail-selected]')).textContent.trim()).toBe(
			'2 selected',
		)
		await page.getByRole('button', { name: 'Clear selection', exact: true }).click()
		await expect.element(first).not.toBeChecked()
		await expect.element(second).not.toBeChecked()
		expect(
			requireValue(document.querySelector('#mail-list-title')).classList.contains('active'),
		).toBe(true)
		await first.click()
		await second.click()
		await page.getByRole('button', { name: 'Mark read', exact: true }).click()
		expect(readPerception('Search results')).toBe('2 messages marked as read.')
		expect(
			requireValue(document.querySelector('#mail-list-title')).classList.contains('active'),
		).toBe(true)
		await first.click()
		await second.click()
		await page.getByRole('button', { name: 'Archive selected', exact: true }).click()
		const list = requireValue(document.querySelector<HTMLElement>('[data-mail-messages]'))
		expect(list.querySelectorAll(':scope > li')).toHaveLength(4)
		expect(list.contains(document.activeElement)).toBe(true)
		const host = requireValue(document.querySelector<HTMLElement>('[data-mail-notifications]'))
		await waitForCondition('archive toast shows', () => collectShownToasts(host).length === 1)
		expect(readText(requireValue(collectShownToasts(host)[0]))).toContain('2 messages archived.')
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		expect(list.querySelectorAll(':scope > li')).toHaveLength(6)
	})

	it('validates, grows, sends, and undoes a quick reply outside the reader scroller at 1280 px', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		const body = requireValue(document.querySelector<HTMLElement>('[data-mail-body]'))
		const foot = requireValue(document.querySelector<HTMLElement>('[data-mail-replyfoot]'))
		expect(body.contains(foot)).toBe(false)
		await expect.element(page.elementLocator(foot)).toBeVisible()
		const field = page.getByRole('textbox', { name: 'Reply to Marta Nowak', exact: true })
		const send = page.getByRole('button', { name: 'Send', exact: true })
		await send.click()
		await expect.element(page.getByText('Write a reply first.', { exact: true })).toBeVisible()
		expect([
			field.element().classList.contains('is-invalid'),
			field.element().getAttribute('aria-invalid'),
		]).toStrictEqual([true, 'true'])
		const oneLine = field.element().getBoundingClientRect().height
		await field.fill('Line 1\nLine 2\nLine 3\nLine 4')
		expect(field.element().classList.contains('is-invalid')).toBe(false)
		await waitForPaint()
		const grown = field.element().getBoundingClientRect().height
		expect(grown).toBeGreaterThan(oneLine)
		await field.fill('1\n2\n3\n4\n5\n6\n7\n8\n9\n10')
		await waitForPaint()
		const capped = field.element().getBoundingClientRect().height
		expect(field.element().scrollHeight).toBeGreaterThan(Math.ceil(capped))
		await field.fill('Confirmed for afternoon handover.')
		await send.click()
		await expect.element(field).toHaveValue('')
		expect(readPerception('Search results')).toBe('Reply sent to Marta Nowak.')
		const host = requireValue(document.querySelector<HTMLElement>('[data-mail-notifications]'))
		await waitForCondition('reply toast shows', () => collectShownToasts(host).length === 1)
		expect(readText(requireValue(collectShownToasts(host)[0]))).toContain(
			'Reply sent to Marta Nowak.',
		)
		await page
			.getByRole('navigation', { name: 'Folders', exact: true })
			.getByRole('button', { name: 'Sent', exact: true })
			.click()
		expect(readPerception('Search results')).toBe('2 messages in Sent, 0 unread.')
		await expect
			.element(page.getByRole('button', { name: /Re: Customs documents for Hamburg/u }).first())
			.toBeVisible()
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		expect(readPerception('Search results')).toBe('1 message in Sent, 0 unread.')
	})

	it('sends a quick reply from the reader drawer at 390 px and releases its Undo toast when the drawer closes', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		const reader = requireValue(document.querySelector<HTMLElement>('#mail-reader'))
		await waitForCondition(
			'reader drawer opens',
			() => reader.classList.contains('show') && !reader.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		const body = requireValue(document.querySelector<HTMLElement>('[data-mail-body]'))
		const foot = requireValue(document.querySelector<HTMLElement>('[data-mail-replyfoot]'))
		expect(body.contains(foot)).toBe(false)
		await expect.element(page.elementLocator(foot)).toBeVisible()
		const field = page.getByRole('textbox', { name: 'Reply to Marta Nowak', exact: true })
		const send = page.getByRole('button', { name: 'Send', exact: true })
		await send.click()
		await expect.element(page.getByText('Write a reply first.', { exact: true })).toBeVisible()
		await field.fill('Confirmed for afternoon handover.')
		await send.click()
		await expect.element(field).toHaveValue('')
		expect(readPerception('Mail status')).toBe('Reply sent to Marta Nowak.')
		expect(readPerception('Search results')).toBe('Reply sent to Marta Nowak.')
		await page.getByRole('button', { name: 'Close message', exact: true }).click()
		await waitForCondition(
			'reader drawer closes',
			() => !reader.classList.contains('show') && !reader.classList.contains('hiding'),
			COMPONENT_WAIT,
		)
		const host = requireValue(document.querySelector<HTMLElement>('[data-mail-notifications]'))
		await waitForCondition(
			'reply toast shows after drawer closes',
			() => collectShownToasts(host).length === 1,
		)
		expect(readText(requireValue(collectShownToasts(host)[0]))).toContain(
			'Reply sent to Marta Nowak.',
		)
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		await page.getByRole('button', { name: 'Folders', exact: true }).click()
		await page.getByRole('button', { name: 'Sent', exact: true }).click()
		expect(readPerception('Search results')).toBe('1 message in Sent, 0 unread.')
	})

	it.each(PAGE_WIDTHS)(
		'keeps no repeated control name, sideways scroll, or edge spill at %d px across views and selection',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Mail')
			await waitForPaint()
			expect(readPageFit()).toStrictEqual({
				repeated: 'nothing',
				sideways: 'fits',
				spill: 'nothing',
				region: 'nothing',
			})
			await page
				.getByRole('checkbox', { name: 'Select: Customs documents for Hamburg', exact: true })
				.click()
			await waitForPaint()
			expect(readPageFit()).toStrictEqual({
				repeated: 'nothing',
				sideways: 'fits',
				spill: 'nothing',
				region: 'nothing',
			})
		},
	)

	it('keeps no repeated control name, sideways scroll, or edge spill at 1280 px with selection and reader open together', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		await page
			.getByRole('checkbox', { name: 'Select: Customs documents for Hamburg', exact: true })
			.click()
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await waitForPaint()
		expect(readPageFit()).toStrictEqual({
			repeated: 'nothing',
			sideways: 'fits',
			spill: 'nothing',
			region: 'nothing',
		})
	})

	it('keeps focus on Flag in the reader and returns focus to More after Mark unread at 390 px and 1200 px', async () => {
		await buildShowcase()
		await enterPage('Mail')
		const reader = requireValue(document.querySelector<HTMLElement>('#mail-reader'))
		const readerFlag = page.getByRole('button', { name: 'Flag', exact: true })
		const more = page.getByRole('button', { name: 'More', exact: true })
		await page.viewport(1200, 900)
		await waitForPaint()
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await readerFlag.click()
		expect(document.activeElement).toBe(readerFlag.element())
		await more.click()
		await page.getByRole('button', { name: 'Mark unread', exact: true }).click()
		expect(document.activeElement).toBe(more.element())
		await page.viewport(390, 844)
		await waitForPaint()
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await waitForCondition(
			'reader drawer opens at 390 px',
			() => reader.classList.contains('show') && !reader.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		await readerFlag.click()
		expect(document.activeElement).toBe(readerFlag.element())
		await more.click()
		await page.getByRole('button', { name: 'Mark unread', exact: true }).click()
		expect(document.activeElement).toBe(more.element())
		await page.getByRole('button', { name: 'Close message', exact: true }).click()
		await waitForCondition(
			'reader drawer closes at 390 px',
			() => !reader.classList.contains('show') && !reader.classList.contains('hiding'),
			COMPONENT_WAIT,
		)
	})

	it('returns focus from the reader drawer to the message button after closing, flagging, and archiving at 390 px and keeps list focus at 1200 px', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Mail')
		const reader = requireValue(document.querySelector<HTMLElement>('#mail-reader'))
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await waitForCondition(
			'reader drawer opens first time',
			() => reader.classList.contains('show') && !reader.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Close message', exact: true }).click()
		await waitForCondition(
			'closing reader drawer returns focus to message 1',
			() =>
				!reader.classList.contains('show') &&
				document.activeElement ===
					document.querySelector('button[data-mail-message="mail-message-1"]'),
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await waitForCondition(
			'reader drawer opens before flagging',
			() => reader.classList.contains('show') && !reader.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Flag', exact: true }).click()
		await page.getByRole('button', { name: 'Close message', exact: true }).click()
		await waitForCondition(
			'closing reader drawer after flagging returns focus to message 1',
			() =>
				!reader.classList.contains('show') &&
				document.activeElement ===
					document.querySelector('button[data-mail-message="mail-message-1"]'),
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await waitForCondition(
			'reader drawer opens before archiving',
			() => reader.classList.contains('show') && !reader.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Archive message', exact: true }).click()
		await waitForCondition(
			'archiving inside reader drawer returns focus to nearest neighbor message 2',
			() =>
				!reader.classList.contains('show') &&
				document.activeElement ===
					document.querySelector('button[data-mail-message="mail-message-2"]'),
			COMPONENT_WAIT,
		)
		await page.viewport(1200, 900)
		await waitForPaint()
		await userEvent.click(
			requireValue(
				document.querySelector<HTMLButtonElement>('button[data-mail-message="mail-message-2"]'),
			),
		)
		const archive = page.getByRole('button', { name: 'Archive message', exact: true })
		await archive.click()
		expect(document.activeElement).toBe(archive.element())
	})

	it('keeps the row and reader flag button geometry and glyphs at 390 px and 1200 px', async () => {
		const rects: Record<string, readonly number[]> = {}
		await page.viewport(1200, 900)
		await buildShowcase()
		await enterPage('Mail')
		const reader = requireValue(document.querySelector<HTMLElement>('#mail-reader'))
		const readerFlag = requireValue(
			document.querySelector<HTMLButtonElement>('button[data-mail-flag]'),
		)
		const readerGlyph = requireValue(readerFlag.firstElementChild)
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await waitForPaint()
		const rowFlagInitial = requireValue(
			document.querySelector<HTMLButtonElement>('button[data-mail-row-flag="mail-message-1"]'),
		)
		for (const [state, outline, filled] of [
			['off', 'visible', 'hidden'],
			['on', 'hidden', 'visible'],
		] as const) {
			const rowFlag = requireValue(
				document.querySelector<HTMLButtonElement>('button[data-mail-row-flag="mail-message-1"]'),
			)
			expect([rowFlag, readerFlag.firstElementChild]).toStrictEqual([rowFlagInitial, readerGlyph])
			expect([
				readStyle(requireValue(rowFlag.querySelector('svg.bi-flag')), 'visibility'),
				readStyle(requireValue(rowFlag.querySelector('svg.bi-flag-fill')), 'visibility'),
				readStyle(requireValue(readerFlag.querySelector('svg.bi-flag')), 'visibility'),
				readStyle(requireValue(readerFlag.querySelector('svg.bi-flag-fill')), 'visibility'),
			]).toStrictEqual([outline, filled, outline, filled])
			const rowBox = rowFlag.getBoundingClientRect()
			const readerBox = readerFlag.getBoundingClientRect()
			rects[`1200-${state}`] = [
				Math.round(rowBox.width * 10) / 10,
				Math.round(rowBox.height * 10) / 10,
				Math.round(readerBox.width * 10) / 10,
				Math.round(readerBox.height * 10) / 10,
			]
			await userEvent.click(readerFlag)
			await waitForPaint()
		}
		await page.viewport(390, 844)
		await waitForPaint()
		const rowFlag390 = requireValue(
			document.querySelector<HTMLButtonElement>('button[data-mail-row-flag="mail-message-1"]'),
		)
		const rowBox390 = rowFlag390.getBoundingClientRect()
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		await waitForCondition(
			'reader drawer opens for flag measurement at 390 px',
			() => reader.classList.contains('show') && !reader.classList.contains('showing'),
			COMPONENT_WAIT,
		)
		const readerBox390 = readerFlag.getBoundingClientRect()
		rects['390-off'] = [
			Math.round(rowBox390.width * 10) / 10,
			Math.round(rowBox390.height * 10) / 10,
			Math.round(readerBox390.width * 10) / 10,
			Math.round(readerBox390.height * 10) / 10,
		]
		expect(rects).toStrictEqual({
			'1200-off': [31, 31, 82.1, 38],
			'1200-on': [31, 31, 82.1, 38],
			'390-off': [31, 31, 82.1, 38],
		})
	})
})

describe('Mail compose recipient', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it('keeps Send in place while Cancel is armed, and closes Compose on its second press', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const cancel = requireValue(document.querySelector<HTMLButtonElement>('[data-mail-cancel]'))
		const send = page.getByRole('button', { name: 'Send', exact: true })
		await page
			.getByRole('textbox', { name: 'Subject (required)', exact: true })
			.fill('Unsent draft')
		await waitForPaint()
		const rest = send.element().getBoundingClientRect().toJSON()
		await userEvent.click(cancel)
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-danger'])
		expect(readPerception('Compose status')).toBe('Press Cancel again to drop this message.')
		expect(send.element().getBoundingClientRect().toJSON()).toStrictEqual(rest)
		await userEvent.click(cancel)
		await waitForCondition(
			'Compose closes',
			() => cancel.closest('.modal')?.classList.contains('show') === false,
			COMPONENT_WAIT,
		)
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-body'])
	})

	it('arms Cancel on Close of a dirty draft and restores the compose line on reopen', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		const cancel = requireValue(document.querySelector<HTMLButtonElement>('[data-mail-cancel]'))
		const warning = requireValue(document.querySelector<HTMLElement>('[data-mail-warning]'))
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		await page
			.getByRole('textbox', { name: 'Subject (required)', exact: true })
			.fill('Unsent draft')
		await page.getByRole('button', { name: 'Close compose', exact: true }).click()
		expect(modal.phase).toBe('shown')
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-danger'])
		expect(warning.getAttribute('data-vn-tone')).toBe('warning')
		expect(readPerception('Compose status')).toBe('Press Cancel again to drop this message.')
		await userEvent.click(cancel)
		await waitForCondition('compose closes', () => modal.phase === 'hidden', COMPONENT_WAIT)
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		await waitForCondition('compose reopens', () => modal.phase === 'shown', COMPONENT_WAIT)
		expect([...cancel.classList]).toStrictEqual(['btn', 'btn-body'])
		expect(warning.getAttribute('data-vn-tone')).toBe('secondary')
		expect(readPerception('Compose status')).toBe('Send files this message in Sent on this page.')
	})

	it('sends a free-text address that matches no contact', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const frame = requireValue(
			dialog.querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
		)
		// Control: the start of the address completes a contact, so the popup is able to open here.
		await typeAccessible('To (required)', 'harbor')
		expect(frame.matches(':popover-open')).toBe(true)
		await typeAccessible('To (required)', 'harbor@newclient.test')
		expect(to.value).toBe('harbor@newclient.test')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(readListboxOptions(requireValue(frame.querySelector('[role="listbox"]')))).toStrictEqual(
			[],
		)
		await page
			.getByRole('textbox', { name: 'Subject (required)', exact: true })
			.fill('Welcome to Harborline')
		await page
			.getByRole('textbox', { name: 'Message (required)', exact: true })
			.fill('Your first pickup is booked.')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		await waitForCondition(
			'compose closes after the send',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Sent', exact: true }).click()
		await page
			.getByRole('button', { name: /Welcome to Harborline/u })
			.first()
			.click()
		expect(requireValue(document.querySelector('[data-mail-content]')).textContent).toContain(
			'To harbor@newclient.test',
		)
	})

	it('returns focus from compose to the rebuilt row when the list renders before the return, and to the list heading when none is chosen', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: /Marta Nowak.*Customs documents for Hamburg/u }).click()
		const before = requireValue(
			document.querySelector<HTMLButtonElement>('button[data-mail-message="mail-message-1"]'),
		)
		const compose = requireValue(document.querySelector<HTMLButtonElement>('[data-mail-compose]'))
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const search = requireValue(document.querySelector<HTMLInputElement>('[data-mail-search]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await userEvent.click(compose)
		await waitForCondition(
			'compose opens with a chosen row',
			() => modal.phase === 'shown',
			COMPONENT_WAIT,
		)
		compose.disabled = true
		dialog.addEventListener(
			BOOTSTRAP_MODAL_EVENTS.hidden,
			() => {
				search.value = 'customs'
				search.dispatchEvent(new Event('input', { bubbles: true }))
			},
			{ once: true },
		)
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'compose closes and focuses the rebuilt row',
			() =>
				modal.phase === 'hidden' &&
				document.activeElement ===
					document.querySelector('button[data-mail-message="mail-message-1"]'),
			COMPONENT_WAIT,
		)
		const after = requireValue(
			document.querySelector<HTMLButtonElement>('button[data-mail-message="mail-message-1"]'),
		)
		expect(before.isConnected).toBe(false)
		expect(after).not.toBe(before)
		expect(document.activeElement).toBe(after)
		compose.disabled = false
		await userEvent.click(compose)
		await waitForCondition('compose reopens', () => modal.phase === 'shown', COMPONENT_WAIT)
		compose.disabled = true
		dialog.addEventListener(
			BOOTSTRAP_MODAL_EVENTS.hidden,
			() => {
				search.value = 'absent-mail'
				search.dispatchEvent(new Event('input', { bubbles: true }))
			},
			{ once: true },
		)
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'compose closes and focuses the list heading',
			() =>
				modal.phase === 'hidden' &&
				document.activeElement === document.querySelector('#mail-list-title'),
			COMPONENT_WAIT,
		)
	})
})
