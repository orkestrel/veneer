import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	isRendered,
	parkPointer,
	pressKeys,
	readPerception,
	readRows,
	traverseAccessible,
} from '@orkestrel/test/browser'
import { beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { createApp, nextTick } from 'vue'
import App from '../../../app/vue/App.vue'
import '../../../app/vue/index.css'

const NAMES = 'tbody tr:not([hidden]) [data-table-column="name"]'
const WAIT = Object.freeze({ budget: 5000 })
const container = document.createElement('div')

describe('App', () => {
	beforeEach(async () => {
		await page.viewport(390, 844)
		document.body.append(container)
		const app = createApp(App)
		app.mount(container)
		return () => {
			app.unmount()
			container.remove()
		}
	})

	it('opens on the members and marks the button of the screen in view', async () => {
		const screens = page.getByRole('navigation', { name: 'Screens' })
		expect(
			page
				.getByRole('heading', { level: 1 })
				.elements()
				.map(({ textContent }) => textContent),
		).toStrictEqual(['Members'])
		await expect
			.element(screens.getByRole('button', { name: 'Members' }))
			.toHaveAttribute('aria-current', 'page')
		await screens.getByRole('button', { name: 'Board' }).click()
		expect(
			page
				.getByRole('heading', { level: 1 })
				.elements()
				.map(({ textContent }) => textContent),
		).toStrictEqual(['Board'])
		await expect
			.element(screens.getByRole('button', { name: 'Members' }))
			.not.toHaveAttribute('aria-current')
	})

	it('keeps the search, the note, and the order of each screen while another is in view', async () => {
		const screens = page.getByRole('navigation', { name: 'Screens' })
		await page.getByRole('searchbox', { name: 'Find a member' }).fill('moyo')
		await screens.getByRole('button', { name: 'Compose' }).click()
		await page.getByRole('button', { name: 'Sample', exact: true }).click()
		await screens.getByRole('button', { name: 'Board' }).click()
		await page.getByRole('button', { name: 'Move Open the desk down' }).click()
		await screens.getByRole('button', { name: 'Members' }).click()
		await expect.element(page.getByRole('searchbox', { name: 'Find a member' })).toHaveValue('moyo')
		expect(readRows(container, NAMES)).toStrictEqual(['Grace Moyo'])
		await page.getByRole('button', { name: 'Clear', exact: true }).click()
		expect(readRows(container, NAMES)).toHaveLength(7)
		await screens.getByRole('button', { name: 'Compose' }).click()
		await expect.poll(() => readRows(container, '#compose-region li')).toHaveLength(2)
		await expect.element(page.getByRole('button', { name: 'More', exact: true })).toBeVisible()
		await screens.getByRole('button', { name: 'Board' }).click()
		expect(readRows(container, '#tasks > li')[1]).toBe('Open the desk')
		await page.getByRole('button', { name: 'Move Open the desk down' }).click()
		await expect.poll(() => readRows(container, '#tasks > li')[2]).toBe('Open the desk')
	})

	it('saves an edit to the row it came from and shows a receipt', async () => {
		await page.getByRole('button', { name: 'Actions for Bruno Silva' }).click()
		await page.getByRole('button', { name: 'Edit', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Edit a member' })
		await expect.element(dialog).toHaveClass('show')
		await dialog.getByLabelText('Name (required)').fill('Zeno Silva')
		await pressKeys('{Enter}')
		await waitForCondition('the dialog leaves', () => dialog.query() === null, WAIT)
		await expect.poll(() => readRows(container, NAMES).at(-1)).toBe('Zeno Silva')
		expect(readRows(container, NAMES)).toHaveLength(7)
		await expect.element(page.getByText('Zeno Silva is up to date.')).toBeVisible()
		await expect.element(page.getByRole('button', { name: 'Actions for Zeno Silva' })).toHaveFocus()
	})

	it('adds an invited member to the table and to the list on Compose', async () => {
		await page.getByRole('button', { name: 'Invite', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Invite a member' })
		await expect.element(dialog).toHaveClass('show')
		await dialog.getByLabelText('Name (required)').fill('Hana Mori')
		await dialog.getByLabelText('Email (required)').fill('hana@fernhall.example')
		await dialog.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the dialog leaves', () => dialog.query() === null, WAIT)
		await expect.poll(() => readRows(container, NAMES).at(-1)).toBe('Hana Mori')
		await expect.poll(() => readPerception('Members in view')).toBe('8 members')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		await page.getByRole('combobox', { name: 'To' }).click()
		await pressKeys('hana')
		await expect.element(page.getByRole('option', { name: 'Hana Mori' })).toBeVisible()
	})

	it('adds an invited member one time where a person presses Enter twice', async () => {
		await page.getByRole('button', { name: 'Invite', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Invite a member' })
		await expect.element(dialog).toHaveClass('show')
		await expect.element(dialog).toHaveFocus()
		await dialog.getByLabelText('Name (required)').fill('Hana Mori')
		await dialog.getByLabelText('Email (required)').fill('hana@fernhall.example')
		await pressKeys('{Enter}{Enter}')
		await expect.poll(() => readRows(container, NAMES)).toContain('Hana Mori')
		await waitForCondition(
			'one card stands in the table',
			() => readPerception('Members in view') === '8 members',
			WAIT,
		)
		expect(readRows(container, NAMES).filter((name) => name === 'Hana Mori')).toHaveLength(1)
	})

	it('keeps an invite open where a person edits it after an early save, and saves the edit to the same card', async () => {
		requireValue(
			[...container.querySelectorAll('button')].find(
				({ textContent }) => textContent.trim() === 'Invite',
			),
		).click()
		await nextTick()
		await nextTick()
		const dialog = page.getByRole('dialog', { name: 'Invite a member' })
		const fields = requireValue(document.querySelector<HTMLFormElement>('form[data-vn-form]'))
		const name = requireValue(fields.querySelector<HTMLInputElement>('[name="name"]'))
		const email = requireValue(fields.querySelector<HTMLInputElement>('[name="email"]'))
		name.value = 'Hana Mori'
		email.value = 'hana@fernhall.example'
		fields.requestSubmit()
		await nextTick()
		name.value = 'Hana Costa'
		name.dispatchEvent(new InputEvent('input', { bubbles: true }))
		await expect.element(dialog.getByText('Save or discard.')).toBeVisible()
		expect(readRows(container, NAMES)).toContain('Hana Mori')
		await dialog.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the dialog leaves', () => dialog.query() === null, WAIT)
		await expect.poll(() => readRows(container, NAMES)).toContain('Hana Costa')
		expect(readRows(container, NAMES)).toHaveLength(8)
		expect(readRows(container, NAMES)).not.toContain('Hana Mori')
	})

	it('removes a member, moves the focus to the next row, and brings the member back on Undo', async () => {
		await page.getByRole('button', { name: 'Actions for Dev Sharma' }).click()
		await page.getByRole('button', { name: 'Remove', exact: true }).click()
		await expect.poll(() => readPerception('Members in view')).toBe('6 members')
		expect(readRows(container, NAMES)).not.toContain('Dev Sharma')
		await expect.element(page.getByRole('button', { name: 'Actions for Elin Berg' })).toHaveFocus()
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		await expect.poll(() => readRows(container, NAMES)[3]).toBe('Dev Sharma')
		expect(readPerception('Members in view')).toBe('7 members')
	})

	it.each([
		{ words: 'ha', name: 'Dev Sharma', left: '1 member', heir: 'Actions for Farid Haddad' },
		{ words: 'ha', name: 'Farid Haddad', left: '1 member', heir: 'Actions for Dev Sharma' },
		{ words: 'silva', name: 'Bruno Silva', left: '0 members', heir: 'Find a member' },
	])(
		'moves the focus to $heir where a person removes $name by keyboard from the search $words',
		async ({ words, name, left, heir }) => {
			await traverseAccessible('Find a member')
			await pressKeys(words)
			await expect.poll(() => readRows(container, NAMES)).toContain(name)
			await traverseAccessible(`Actions for ${name}`)
			await pressKeys('{ArrowDown}{ArrowDown}{ArrowDown}')
			await expect.element(page.getByRole('button', { name: 'Remove', exact: true })).toHaveFocus()
			await pressKeys('{Enter}')
			await expect.poll(() => readPerception('Members in view')).toBe(left)
			await expect
				.poll(() => document.activeElement)
				.toBe(container.querySelector(`[aria-label="${heir}"]`))
			expect(isRendered(requireValue(document.activeElement))).toBe(true)
		},
	)

	it('returns the focus to the search field where a rename by keyboard leaves the search', async () => {
		await traverseAccessible('Find a member')
		await pressKeys('silva')
		await expect.poll(() => readRows(container, NAMES)).toStrictEqual(['Bruno Silva'])
		await traverseAccessible('Actions for Bruno Silva')
		await pressKeys('{ArrowDown}{Enter}')
		const dialog = page.getByRole('dialog', { name: 'Edit a member' })
		await expect.element(dialog).toHaveFocus()
		await traverseAccessible('Name (required)')
		await pressKeys('{Control>}a{/Control}Bruno Costa{Enter}')
		await waitForCondition('the dialog leaves', () => dialog.query() === null, WAIT)
		expect(readPerception('Members in view')).toBe('0 members')
		await expect
			.poll(() => document.activeElement)
			.toBe(page.getByRole('searchbox', { name: 'Find a member' }).element())
	})

	it('brings a removed member back to the table from an Undo pressed on another screen', async () => {
		await page.getByRole('button', { name: 'Actions for Amara Okafor' }).click()
		await page.getByRole('button', { name: 'Remove', exact: true }).click()
		await expect.poll(() => readPerception('Members in view')).toBe('6 members')
		await page.getByRole('button', { name: 'Board', exact: true }).click()
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		await page.getByRole('button', { name: 'Members', exact: true }).click()
		await expect.poll(() => readRows(container, NAMES)[0]).toBe('Amara Okafor')
		await expect.poll(() => readPerception('Members in view')).toBe('7 members')
		await page.getByRole('searchbox', { name: 'Find a member' }).fill('amara')
		await expect.poll(() => readRows(container, NAMES)).toStrictEqual(['Amara Okafor'])
	})

	it('keeps both members with distinct cards after invite, remove, invite, and Undo', async () => {
		await page.getByRole('button', { name: 'Invite', exact: true }).click()
		const first = page.getByRole('dialog', { name: 'Invite a member' })
		await expect.element(first).toHaveClass('show')
		await first.getByLabelText('Name (required)').fill('Hana Mori')
		await first.getByLabelText('Email (required)').fill('hana@fernhall.example')
		await first.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the first invite leaves', () => first.query() === null, WAIT)
		await expect.poll(() => readRows(container, NAMES)).toContain('Hana Mori')

		await page.getByRole('button', { name: 'Actions for Hana Mori' }).click()
		await page.getByRole('button', { name: 'Remove', exact: true }).click()
		await expect.poll(() => readRows(container, NAMES)).not.toContain('Hana Mori')

		await page.getByRole('button', { name: 'Invite', exact: true }).click()
		const second = page.getByRole('dialog', { name: 'Invite a member' })
		await expect.element(second).toHaveClass('show')
		await second.getByLabelText('Name (required)').fill('Ivo Novak')
		await second.getByLabelText('Email (required)').fill('ivo@fernhall.example')
		await second.getByRole('button', { name: 'Save', exact: true }).click()
		await waitForCondition('the second invite leaves', () => second.query() === null, WAIT)
		await expect.poll(() => readRows(container, NAMES)).toContain('Ivo Novak')

		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		await expect.poll(() => readRows(container, NAMES)).toContain('Hana Mori')
		expect(readRows(container, NAMES)).toContain('Ivo Novak')
		expect(
			[...container.querySelectorAll('tbody tr:not([hidden])')]
				.map((row) => [
					row.querySelector('[data-table-column="name"]')?.textContent?.trim(),
					row.querySelector('[data-table-column="card"]')?.textContent?.trim(),
				])
				.filter(([name]) => name === 'Hana Mori' || name === 'Ivo Novak'),
		).toStrictEqual([
			['Hana Mori', '1061'],
			['Ivo Novak', '1062'],
		])
	})

	it('takes a member from the row to Compose', async () => {
		await page.getByRole('button', { name: 'Actions for Chiara Conti' }).click()
		await page.getByRole('button', { name: 'Write', exact: true }).click()
		await expect.element(page.getByRole('heading', { name: 'Compose', level: 1 })).toBeVisible()
		await expect.element(page.getByRole('combobox', { name: 'To' })).toHaveValue('Chiara Conti')
	})

	it('hands the focus to the note each time a person presses Write by keyboard, and leaves it on a header button', async () => {
		const screens = page.getByRole('navigation', { name: 'Screens' })
		for (const name of ['Chiara Conti', 'Elin Berg']) {
			await traverseAccessible(`Actions for ${name}`)
			await pressKeys('{ArrowDown}{ArrowDown}{Enter}')
			await expect.element(page.getByRole('combobox', { name: 'To' })).toHaveValue(name)
			await expect
				.poll(() => document.activeElement)
				.toBe(page.getByRole('textbox', { name: 'Note' }).element())
			await screens.getByRole('button', { name: 'Members' }).click()
			await expect.element(screens.getByRole('button', { name: 'Members' })).toHaveFocus()
		}
		await traverseAccessible('Compose')
		await pressKeys('{Enter}')
		await expect.element(page.getByRole('heading', { name: 'Compose', level: 1 })).toBeVisible()
		expect(document.activeElement).toBe(screens.getByRole('button', { name: 'Compose' }).element())
	})

	it('shows a tooltip on a screen that arrives later, and leaves none behind on the next screen', async () => {
		await page.getByRole('button', { name: 'Board', exact: true }).click()
		await page.getByRole('button', { name: 'Reset', exact: true }).hover()
		await expect.element(page.getByRole('tooltip')).toHaveTextContent('Reset')
		await parkPointer()
		await waitForCondition(
			'the tooltip leaves',
			() => page.getByRole('tooltip').query() === null,
			WAIT,
		)
		await page.getByRole('button', { name: 'Reset', exact: true }).hover()
		await expect.element(page.getByRole('tooltip')).toBeVisible()
		await page.getByRole('button', { name: 'Members', exact: true }).click()
		await waitForCondition(
			'no tooltip is left',
			() => page.getByRole('tooltip').query() === null,
			WAIT,
		)
	})

	it('turns the page dark and light again from one button', async () => {
		const dark = page.getByRole('button', { name: 'Dark', exact: true })
		await expect.element(dark).toHaveAttribute('aria-pressed', 'false')
		await dark.click()
		expect(document.documentElement.dataset.bsTheme).toBe('dark')
		await expect.element(dark).toHaveAttribute('aria-pressed', 'true')
		await dark.click()
		expect(document.documentElement.dataset.bsTheme).toBe('light')
		await expect.element(dark).toHaveAttribute('aria-pressed', 'false')
	})
})
