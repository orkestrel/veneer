import { requireValue, waitForCondition } from '@orkestrel/test'
import { readPerception, readStyle, readText, typeAccessible } from '@orkestrel/test/browser'
import { VeneerRegistry, createBootstrapModalPlugin, createVeneerToaster } from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	LONG_RECEIPT,
	buildShowcase,
	clickContents,
	collectShownToasts,
	enterPage,
	readListboxOptions,
	readToastFit,
	resetShowcase,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Mail', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it('hides reader actions until selection and filters the named query within each folder', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Mail')
		const screen = page
			.getByRole('region', { name: 'Work through the dispatch inbox', exact: true })
			.element()
		expect(readPerception('Search results')).toBe('6 messages in Inbox, 4 unread.')
		expect(page.getByRole('button', { name: 'Reply', exact: true }).elements()).toHaveLength(0)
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
		await page.getByRole('region', { name: 'Inbox', exact: true }).getByRole('button').click()
		await expect.element(page.getByRole('button', { name: 'Reply', exact: true })).toBeVisible()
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
		expect(page.getByRole('button', { name: 'Reply', exact: true }).elements()).toHaveLength(0)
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
		await page.getByRole('button', { name: /Welcome to Harborline/u }).click()
		expect(requireValue(document.querySelector('[data-mail-content]')).textContent).toContain(
			'To harbor@newclient.test',
		)
	})
})
