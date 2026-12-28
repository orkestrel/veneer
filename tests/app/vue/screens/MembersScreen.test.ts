import type { Member } from '@app/vue'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, readPerception, readRows } from '@orkestrel/test/browser'
import { createBootstrapPlugins, Veneer, VENEER_FORM_EVENTS } from '@src/browser'
import { beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { createApp, nextTick } from 'vue'
import { MEMBERS } from '../../../../app/vue/constants.js'
import MembersScreen from '../../../../app/vue/screens/MembersScreen.vue'
import '../../../../app/vue/index.css'

const NAMES = 'tbody tr:not([hidden]) [data-table-column="name"]'
const WAIT = Object.freeze({ budget: 5000 })
const container = document.createElement('div')

describe('MembersScreen', () => {
	beforeEach(async () => {
		await page.viewport(390, 844)
		document.body.append(container)
		const scope = new Veneer(container, { plugins: createBootstrapPlugins() })
		return () => {
			scope.destroy()
			container.remove()
		}
	})

	it('sorts the rows from the header a person presses', async () => {
		const ignore = createRecorder()
		const app = createApp(MembersScreen, {
			members: MEMBERS.toReversed(),
			next: '1061',
			save: ignore.handler,
			remove: ignore.handler,
			write: ignore.handler,
			report: ignore.handler,
		})
		app.mount(container)
		try {
			const names = MEMBERS.map(({ name }) => name)
			await expect.poll(() => readRows(container, NAMES)).toStrictEqual(names)
			await page.getByRole('button', { name: 'Name', exact: true }).click()
			expect(readRows(container, NAMES)).toStrictEqual(names.toReversed())
			await page.getByRole('button', { name: 'Plan', exact: true }).click()
			expect(
				readRows(container, 'tbody tr:not([hidden]) [data-table-column="plan"]'),
			).toStrictEqual(['Basic', 'Basic', 'Basic', 'Family', 'Family', 'Patron', 'Patron'])
		} finally {
			app.unmount()
		}
	})

	it('counts the rows a search leaves, says when none is left, and brings them back on Clear', async () => {
		const ignore = createRecorder()
		const app = createApp(MembersScreen, {
			members: MEMBERS,
			next: '1061',
			save: ignore.handler,
			remove: ignore.handler,
			write: ignore.handler,
			report: ignore.handler,
		})
		app.mount(container)
		try {
			expect(readPerception('Members in view')).toBe('7 members')
			await page.getByRole('searchbox', { name: 'Find a member' }).click()
			await pressKeys('MOYO')
			expect(readRows(container, NAMES)).toStrictEqual(['Grace Moyo'])
			expect(readPerception('Members in view')).toBe('1 member')
			await pressKeys('zz')
			expect(readRows(container, NAMES)).toStrictEqual([])
			await expect
				.element(page.getByRole('heading', { name: 'No member has this name' }))
				.toBeVisible()
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(readPerception('Members in view')).toBe('7 members')
			await expect.element(page.getByRole('searchbox', { name: 'Find a member' })).toHaveFocus()
			expect(page.getByRole('heading', { name: 'No member has this name' }).query()).toBeNull()
		} finally {
			app.unmount()
		}
	})

	it('holds a changed form open, says why, and lets it go on Discard with nothing saved', async () => {
		const save = createRecorder<readonly [Member]>()
		const ignore = createRecorder()
		const app = createApp(MembersScreen, {
			members: MEMBERS,
			next: '1061',
			save: save.handler,
			remove: ignore.handler,
			write: ignore.handler,
			report: ignore.handler,
		})
		app.mount(container)
		try {
			await page.getByRole('button', { name: 'Actions for Bruno Silva' }).click()
			await page.getByRole('button', { name: 'Edit', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Edit a member' })
			await expect.element(dialog).toHaveClass('show')
			await expect.element(dialog).toHaveFocus()
			await expect.element(dialog.getByLabelText('Name (required)')).toHaveValue('Bruno Silva')
			await expect.element(dialog.getByText('No changes.')).toBeVisible()
			await dialog.getByLabelText('Name (required)').fill('Bruno Costa')
			await expect.element(dialog.getByText('Not saved yet.')).toBeVisible()
			await pressKeys('{Escape}')
			await expect.element(dialog.getByText('Save or discard.')).toBeVisible()
			await dialog.getByRole('button', { name: 'Close', exact: true }).click()
			await expect.element(dialog).toHaveClass('show')
			await dialog.getByRole('button', { name: 'Discard', exact: true }).click()
			await waitForCondition('the dialog leaves', () => dialog.query() === null, WAIT)
			await expect
				.element(page.getByRole('button', { name: 'Actions for Bruno Silva' }))
				.toHaveFocus()
			expect(save.count).toBe(0)
		} finally {
			app.unmount()
		}
	})

	it('keeps an open dialog and the typed text through the render of its status', async () => {
		const ignore = createRecorder()
		const app = createApp(MembersScreen, {
			members: MEMBERS,
			next: '1061',
			save: ignore.handler,
			remove: ignore.handler,
			write: ignore.handler,
			report: ignore.handler,
		})
		app.mount(container)
		try {
			await page.getByRole('button', { name: 'Invite', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Invite a member' })
			await expect.element(dialog).toHaveFocus()
			await expect.element(dialog.getByText('No changes.')).toBeVisible()
			await dialog.getByLabelText('Name (required)').fill('Hana')
			await expect.element(dialog.getByText('Not saved yet.')).toBeVisible()
			await expect.element(dialog).toHaveClass('show')
			await expect.element(dialog).toHaveAttribute('aria-modal', 'true')
			await expect.element(dialog.getByLabelText('Name (required)')).toHaveValue('Hana')
			expect(document.querySelectorAll('.modal-backdrop')).toHaveLength(1)
		} finally {
			app.unmount()
		}
		expect(document.querySelectorAll('.modal-backdrop')).toHaveLength(0)
	})

	it('refuses an empty invite under each field, then saves it under the next card', async () => {
		const save = createRecorder<readonly [Member]>()
		const report = createRecorder<readonly [string]>()
		const ignore = createRecorder()
		const app = createApp(MembersScreen, {
			members: MEMBERS,
			next: '1061',
			save: save.handler,
			remove: ignore.handler,
			write: ignore.handler,
			report: report.handler,
		})
		app.mount(container)
		try {
			await page.getByRole('button', { name: 'Invite', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Invite a member' })
			await expect.element(dialog).toHaveClass('show')
			await dialog.getByRole('button', { name: 'Save', exact: true }).click()
			await expect.poll(() => dialog.getByText('Fill in this field.').elements().length).toBe(2)
			await dialog.getByLabelText('Name (required)').fill('Hana Mori')
			await dialog.getByLabelText('Email (required)').fill('hana')
			await dialog.getByRole('button', { name: 'Save', exact: true }).click()
			await expect.element(dialog.getByText('Enter a full email address.')).toBeVisible()
			expect(save.count).toBe(0)
			await dialog.getByLabelText('Email (required)').fill('hana@fernhall.example')
			await dialog.getByLabelText('Plan').selectOptions('patron')
			await dialog.getByRole('button', { name: 'Save', exact: true }).click()
			await waitForCondition('the dialog leaves', () => dialog.query() === null, WAIT)
			expect(save.calls).toStrictEqual([
				[{ card: '1061', name: 'Hana Mori', email: 'hana@fernhall.example', plan: 'patron' }],
			])
			expect(requireValue(report.calls[0])[0]).toBe('Hana Mori has a card.')
			await expect.element(page.getByRole('button', { name: 'Invite', exact: true })).toHaveFocus()
		} finally {
			app.unmount()
		}
	})

	it('saves and reports one invite where the form is sent again while the dialog fades', async () => {
		const save = createRecorder<readonly [Member]>()
		const report = createRecorder<readonly [string]>()
		const faults = createRecorder<readonly [Event]>()
		const ignore = createRecorder()
		const app = createApp(MembersScreen, {
			members: MEMBERS,
			next: '1061',
			save: save.handler,
			remove: ignore.handler,
			write: ignore.handler,
			report: report.handler,
		})
		app.mount(container)
		try {
			await page.getByRole('button', { name: 'Invite', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Invite a member' })
			await expect.element(dialog).toHaveClass('show')
			await expect.element(dialog).toHaveFocus()
			await dialog.getByLabelText('Name (required)').fill('Hana Mori')
			await dialog.getByLabelText('Email (required)').fill('hana@fernhall.example')
			const fields = requireValue(dialog.element().querySelector('form'))
			fields.addEventListener(VENEER_FORM_EVENTS.error, faults.handler)
			// A form that stays in its sent state answers the third submit with an error.
			for (const _ of ['first', 'second', 'third']) {
				fields.requestSubmit()
				await nextTick()
			}
			expect(fields.isConnected).toBe(true)
			await waitForCondition('the dialog leaves', () => dialog.query() === null, WAIT)
			expect([save.count, report.count, faults.count]).toStrictEqual([1, 1, 0])
		} finally {
			app.unmount()
		}
	})

	it('filters members through data-table-filter and clears the search field on the binding paint', async () => {
		const ignore = createRecorder()
		const app = createApp(MembersScreen, {
			members: MEMBERS,
			next: '1061',
			save: ignore.handler,
			remove: ignore.handler,
			write: ignore.handler,
			report: ignore.handler,
		})
		app.mount(container)
		try {
			const searchInput = requireValue(container.querySelector<HTMLInputElement>('#members-search'))
			const clearButton = requireValue(
				container.querySelector<HTMLButtonElement>(
					'button[command="--clear"][commandfor="members-search"]',
				),
			)
			expect(searchInput.getAttribute('data-table-filter')).toBe('name')
			await expect
				.poll(() => readRows(container, NAMES))
				.toStrictEqual(MEMBERS.map(({ name }) => name))
			await page.getByRole('searchbox', { name: 'Find a member' }).fill('moyo')
			await waitForCondition(
				'search narrows members to Grace Moyo',
				() => readRows(container, NAMES).join() === 'Grace Moyo',
				WAIT,
			)
			expect([searchInput.value, readPerception('Members in view')]).toStrictEqual([
				'moyo',
				'1 member',
			])
			clearButton.click()
			expect(searchInput.value).toBe('moyo')
			await waitForCondition(
				'binding clears search field and restores every member',
				() => searchInput.value === '' && readRows(container, NAMES).length === MEMBERS.length,
				WAIT,
			)
			expect(readRows(container, NAMES)).toStrictEqual(MEMBERS.map(({ name }) => name))
			expect(readPerception('Members in view')).toBe('7 members')
			expect(document.activeElement).toBe(searchInput)
		} finally {
			app.unmount()
		}
	})
})
