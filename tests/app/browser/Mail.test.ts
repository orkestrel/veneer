import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, typeAccessible } from '@orkestrel/test/browser'
import { Registry, createAutocompletePlugin, createModalPlugin } from '@src/browser'
import { HIGHLIGHT_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { cdp, page } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	buildShowcase,
	clickContents,
	destroyShowcase,
	isCDPSender,
	readHighlightText,
	readListboxOptions,
	releaseTouch,
	tapTouch,
} from '../../setupBrowser.js'

// The correspondents in `MAIL_MESSAGES` order, written out rather than derived, without the
// account's own `dana@harborline.test`.
const CONTACTS = Object.freeze([
	['Marta Nowak', 'marta@balticbroker.test'],
	['Elias Berg', 'desk@northsea.test'],
	['Gdańsk terminal', 'terminal@gdansk.test'],
	['Leah Chen', 'leah@northwind.test'],
	['Ravi Patel', 'ravi@harborline.test'],
	['Sofia Lind', 'sofia@balticreefer.test'],
	['Harbor Express desk', 'desk@harborexpress.test'],
] as const)
const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

afterEach(async () => {
	destroyShowcase()
	history.replaceState(null, '', `${location.pathname}${location.search}`)
	await page.viewport(VIEWPORT.width, VIEWPORT.height)
})

describe('Mail compose recipient', () => {
	it('renders one option per distinct correspondent in message order and leaves out the account', async () => {
		await buildShowcase()
		const listbox = requireValue(document.querySelector<HTMLElement>('[data-mail-contacts]'))
		const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]')]
		expect(options.map((option) => option.dataset.vnValue)).toStrictEqual(
			CONTACTS.map(([, email]) => email),
		)
		expect(options.map((option) => option.dataset.vnLabel)).toStrictEqual(
			CONTACTS.map(([name]) => name),
		)
		expect(options.map((option) => option.querySelector('span')?.textContent)).toStrictEqual(
			CONTACTS.map(([, email]) => email),
		)
		expect(options.map((option) => option.className)).toStrictEqual(
			CONTACTS.map(() => 'dropdown-item'),
		)
		expect(options.map((option) => option.querySelector('span')?.className)).toStrictEqual(
			CONTACTS.map(() => 'd-block small'),
		)
		expect(listbox.textContent).not.toContain('dana@harborline.test')
		expect(listbox.querySelector('[data-vn-empty]')).toBeNull()
		const host = requireValue(listbox.closest<HTMLElement>('[data-vn-autocomplete]'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		expect(
			['autocomplete', 'autocapitalize', 'spellcheck', 'enterkeyhint', 'inputmode'].map((name) =>
				input.getAttribute(name),
			),
		).toStrictEqual(['off', 'none', 'false', 'next', 'email'])
		expect(input.getAttribute('role')).toBe('combobox')
		expect(host.parentElement?.querySelector('[data-mail-feedback="to"]')).not.toBeNull()
		expect(
			host.contains(host.parentElement?.querySelector('[data-mail-feedback="to"]') ?? null),
		).toBe(false)
	})

	it('suggests contacts as you type, folds Gdańsk, and counts what matches', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(new Registry(document).component(createModalPlugin(), dialog))
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const host = requireValue(dialog.querySelector<HTMLElement>('[data-mail-recipient]'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const status = requireValue(host.querySelector('output'))
		expect(frame.matches(':popover-open')).toBe(false)
		expect(status.value).toBe('')
		await typeAccessible('To (required)', 'ma')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toStrictEqual(['Marta Nowak marta@balticbroker.test'])
		await waitForCondition(
			'one contact is counted',
			() => status.value === '1 contact',
			COMPONENT_WAIT,
		)
		await typeAccessible('To (required)', 'gdansk')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk terminal terminal@gdansk.test'])
		// The painted range is the accented spelling, so the plain query reached it through folding.
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Gdańsk'])
		await typeAccessible('To (required)', 'desk')
		expect(readListboxOptions(listbox)).toStrictEqual([
			'Elias Berg desk@northsea.test',
			'Harbor Express desk desk@harborexpress.test',
		])
		await waitForCondition(
			'two contacts are counted',
			() => status.value === '2 contacts',
			COMPONENT_WAIT,
		)
		// Both Ravi's and the account's address hold the domain, and only Ravi's is a contact.
		await typeAccessible('To (required)', 'harborline')
		expect(readListboxOptions(listbox)).toStrictEqual(['Ravi Patel ravi@harborline.test'])
		await typeAccessible('To (required)', 'zzz')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(readListboxOptions(listbox)).toStrictEqual([])
		await waitForCondition(
			'no contact is counted',
			() => status.value === 'No matching contacts',
			COMPONENT_WAIT,
		)
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual([])
	})

	it('commits the picked address into the draft the form validates and sends it', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(new Registry(document).component(createModalPlugin(), dialog))
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const frame = requireValue(
			dialog.querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
		)
		const feedback = requireValue(dialog.querySelector<HTMLElement>('[data-mail-feedback="to"]'))
		// Control: text no contact completes is not an address, and the draft refuses it.
		await typeAccessible('To (required)', 'marta')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		expect(feedback.textContent).toContain('Enter an email address such as name@example.com.')
		expect(modal.phase).toBe('shown')
		await typeAccessible('To (required)', 'ma')
		expect(frame.matches(':popover-open')).toBe(true)
		await pressKeys('{ArrowDown}{Enter}')
		expect(to.value).toBe('marta@balticbroker.test')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(to.getAttribute('aria-expanded')).toBe('false')
		expect(document.activeElement).toBe(to)
		expect(modal.phase).toBe('shown')
		await typeAccessible('Subject (required)', 'Packing list for Hamburg')
		await typeAccessible('Message (required)', 'The signed list is attached.')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		await waitForCondition(
			'compose closes after the send',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		expect(feedback.textContent).toBe('')
		expect(requireValue(document.querySelector('[data-mail-receipt]')).textContent).toBe(
			'Saved to Sent. Nothing left this page.',
		)
		await page.getByRole('button', { name: 'Sent', exact: true }).click()
		await page.getByRole('button', { name: /Packing list for Hamburg/u }).click()
		expect(requireValue(document.querySelector('[data-mail-content]')).textContent).toContain(
			'To marta@balticbroker.test',
		)
	})

	it('sends a free-text address that matches no contact', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(new Registry(document).component(createModalPlugin(), dialog))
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
		await typeAccessible('Subject (required)', 'Welcome to Harborline')
		await typeAccessible('Message (required)', 'Your first pickup is booked.')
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

	it('keeps compose open on Escape from the suggestions and closes it on the next Escape', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(new Registry(document).component(createModalPlugin(), dialog))
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const frame = requireValue(
			dialog.querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
		)
		await typeAccessible('To (required)', 'ma')
		expect(frame.matches(':popover-open')).toBe(true)
		await pressKeys('{Escape}')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(modal.phase).toBe('shown')
		expect(document.activeElement).toBe(to)
		expect(to.value).toBe('ma')
		await pressKeys('{Escape}')
		await waitForCondition(
			'the second Escape closes compose',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
	})

	it('closes the suggestions on the form reset and on Cancel', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(new Registry(document).component(createModalPlugin(), dialog))
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const form = requireValue(dialog.querySelector<HTMLFormElement>('form'))
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const frame = requireValue(
			dialog.querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
		)
		await typeAccessible('To (required)', 'ma')
		expect(frame.matches(':popover-open')).toBe(true)
		// A reset with focus still in the field is the engine's own listener, not a focus change.
		form.reset()
		expect(frame.matches(':popover-open')).toBe(false)
		expect(to.value).toBe('')
		expect(document.activeElement).toBe(to)
		await typeAccessible('To (required)', 'ravi')
		expect(frame.matches(':popover-open')).toBe(true)
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'compose closes on Cancel',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		expect(frame.matches(':popover-open')).toBe(false)
		expect(to.getAttribute('aria-expanded')).toBe('false')
		expect(to.value).toBe('')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		await waitForCondition('compose shows again', () => modal.phase === 'shown', COMPONENT_WAIT)
		expect(to.value).toBe('')
		expect(frame.matches(':popover-open')).toBe(false)
	})

	it('picks with one touch tap at 390 while the field keeps focus', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(new Registry(document).component(createModalPlugin(), dialog))
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const host = requireValue(dialog.querySelector<HTMLElement>('[data-mail-recipient]'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const blurs = createRecorder<readonly [FocusEvent]>()
		to.addEventListener('blur', blurs.handler)
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Missing CDP sender')
		try {
			await typeAccessible('To (required)', 'desk')
			expect(readListboxOptions(listbox)).toHaveLength(2)
			// The second option, so a tap that fell back to the first visible option fails.
			const visible = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
			const target = requireValue(visible[1])
			await tapTouch(session, target)
			await waitForCondition(
				'the first tap writes the address',
				() => to.value === 'desk@harborexpress.test',
				COMPONENT_WAIT,
			)
			expect(frame.matches(':popover-open')).toBe(false)
			expect(document.activeElement).toBe(to)
			expect(blurs.count).toBe(0)
			expect(modal.phase).toBe('shown')
		} finally {
			await releaseTouch(session)
		}
	})

	it.each([1280, 390])(
		'opens the suggestions under the To field at its width at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await clickContents('Mail')
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
			const modal = requireValue(new Registry(document).component(createModalPlugin(), dialog))
			await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
			const host = requireValue(dialog.querySelector<HTMLElement>('[data-mail-recipient]'))
			const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
			const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
			await typeAccessible('To (required)', 'a')
			await waitForCondition(
				'the suggestions open',
				() => frame.matches(':popover-open'),
				COMPONENT_WAIT,
			)
			const field = host.getBoundingClientRect()
			const box = frame.getBoundingClientRect()
			const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
			const first = requireValue(options[0]).getBoundingClientRect()
			console.info(
				'Mail suggestions geometry',
				JSON.stringify({
					width,
					field: field.toJSON(),
					frame: box.toJSON(),
					count: options.length,
					first: first.toJSON(),
					scrolls: frame.scrollHeight > frame.clientHeight,
				}),
			)
			expect(box.width).toBe(field.width)
			expect(box.left).toBe(field.left)
			expect(box.top).toBeGreaterThan(field.bottom)
			expect(box.top - field.bottom).toBeLessThanOrEqual(4)
			expect(box.height).toBeLessThanOrEqual(256)
			expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
			expect(first.height).toBeGreaterThanOrEqual(width === 390 ? 44 : 32)
			expect(box.bottom).toBeLessThanOrEqual(innerHeight)
			// The popup rides the top layer above the dialog's scrolling body instead of clipping in it.
			expect(document.elementFromPoint(first.x + first.width / 2, first.y + first.height / 2)).toBe(
				options[0],
			)
		},
	)

	it('releases the field with the page', async () => {
		await buildShowcase()
		const host = requireValue(document.querySelector<HTMLElement>('[data-mail-recipient]'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const field = requireValue(new Registry(document).component(createAutocompletePlugin(), host))
		expect(field.destroyed).toBe(false)
		expect(input.getAttribute('role')).toBe('combobox')
		destroyShowcase()
		expect(field.destroyed).toBe(true)
		expect(input.hasAttribute('role')).toBe(false)
	})
})
