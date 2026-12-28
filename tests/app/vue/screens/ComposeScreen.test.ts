import type { Member } from '@app/vue'
import { createRecorder, requireValue } from '@orkestrel/test'
import { pressKeys, readPerception, readRows } from '@orkestrel/test/browser'
import {
	createBootstrapPlugins,
	createVeneerOverflowPlugin,
	createVeneerRovePlugin,
	Veneer,
} from '@src/browser'
import { beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { createApp, h, nextTick, shallowRef } from 'vue'
import { MEMBERS } from '../../../../app/vue/constants.js'
import ComposeScreen from '../../../../app/vue/screens/ComposeScreen.vue'
import '../../../../app/vue/index.css'

const container = document.createElement('div')
const recipient = shallowRef('')
const members = shallowRef<readonly Member[]>(MEMBERS)
const receipts = createRecorder<readonly [string]>()

describe('ComposeScreen', () => {
	beforeEach(async () => {
		await page.viewport(390, 844)
		recipient.value = ''
		members.value = MEMBERS
		receipts.clear()
		document.body.append(container)
		const app = createApp(() =>
			h(ComposeScreen, {
				members: members.value,
				recipient: recipient.value,
				choose: (card: string) => {
					recipient.value = card
				},
				report: receipts.handler,
			}),
		)
		app.mount(container)
		const scope = new Veneer(container, {
			plugins: [
				...createBootstrapPlugins(),
				createVeneerOverflowPlugin(),
				createVeneerRovePlugin(),
			],
		})
		return () => {
			scope.destroy()
			app.unmount()
			container.remove()
		}
	})

	it('chooses the member a person types and names them in the preview', async () => {
		await page.getByRole('combobox', { name: 'To' }).click()
		await pressKeys('conti')
		expect(
			page
				.getByRole('option')
				.elements()
				.map((option) => option.textContent.trim()),
		).toStrictEqual(['Chiara Conti'])
		await pressKeys('{ArrowDown}{Enter}')
		expect(recipient.value).toBe('1047')
		await expect.element(page.getByText('To Chiara Conti')).toBeVisible()
	})

	it('shows a member that the application chooses, and one that joins the list later', async () => {
		const input = page.getByRole('combobox', { name: 'To' })
		await expect.element(page.getByPlaceholder('Choose a member')).toBeVisible()
		recipient.value = '1060'
		await expect.element(input).toHaveValue('Grace Moyo')
		members.value = [
			...MEMBERS,
			{ card: '1061', name: 'Hana Mori', email: 'hana@fernhall.example', plan: 'basic' },
		]
		await nextTick()
		recipient.value = '1061'
		await expect.element(input).toHaveValue('Hana Mori')
	})

	it('refuses a name that is not on the list, and drops the refusal for a member the application chooses', async () => {
		const input = page.getByPlaceholder('Choose a member')
		const refusal = page.getByText('Choose a member from the list.')
		await input.click()
		await pressKeys('zz{Tab}')
		await expect.element(input).toHaveAttribute('aria-invalid', 'true')
		await expect.element(refusal).toBeVisible()
		recipient.value = '1060'
		await expect.element(input).toHaveValue('Grace Moyo')
		await expect.element(input).not.toHaveAttribute('aria-invalid', 'true')
		await expect.element(refusal).not.toBeVisible()
	})

	it('draws each typed letter and format in the preview', async () => {
		const preview = requireValue(document.getElementById('preview-text'))
		await page.getByRole('textbox', { name: 'Note' }).click()
		await pressKeys('Your saw')
		await expect.poll(() => preview.textContent).toBe('Your saw')
		await page.getByRole('button', { name: 'Bold', exact: true }).click()
		await pressKeys(' waits')
		await expect.poll(() => preview.querySelector('strong')?.textContent.trim()).toBe('waits')
	})

	it('writes the sample into the editor and the preview', async () => {
		await page.getByRole('button', { name: 'Sample', exact: true }).click()
		await nextTick()
		expect(readRows(container, '#compose-region li')).toStrictEqual([
			'Bring your card.',
			'Come before 18:00.',
		])
		expect(readRows(container, '#preview-text li')).toStrictEqual([
			'Bring your card.',
			'Come before 18:00.',
		])
	})

	it('refuses to send without a member or a note, and takes the person to the field', async () => {
		const send = page.getByRole('button', { name: 'Send', exact: true })
		await send.click()
		expect(readPerception('Note status')).toBe('Choose a member.')
		await expect.element(page.getByRole('combobox', { name: 'To' })).toHaveFocus()
		recipient.value = '1042'
		await nextTick()
		expect(page.getByText('Choose a member.').query()).toBeNull()
		await send.click()
		expect(readPerception('Note status')).toBe('Write a note.')
		await expect.element(page.getByRole('textbox', { name: 'Note' })).toHaveFocus()
		expect(receipts.count).toBe(0)
	})

	it('sends the note, says to whom, and empties both fields', async () => {
		recipient.value = '1042'
		await page.getByRole('button', { name: 'Sample', exact: true }).click()
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		expect(receipts.calls).toStrictEqual([['Your note is on its way to Amara Okafor.']])
		await expect.element(page.getByRole('combobox', { name: 'To' })).toHaveValue('')
		expect(requireValue(document.getElementById('compose-region')).textContent.trim()).toBe('')
		await expect.element(page.getByText('Your note shows here.')).toBeVisible()
	})

	it('folds the formats a phone has no room for behind More, and runs one from there', async () => {
		await page.getByRole('textbox', { name: 'Note' }).click()
		await pressKeys('Your saw')
		await page.getByRole('button', { name: 'More', exact: true }).click()
		await page
			.getByRole('menuitem', { name: 'Undo' })
			.or(page.getByRole('button', { name: 'Undo' }))
			.click()
		await expect
			.poll(() => requireValue(document.getElementById('compose-region')).textContent.trim())
			.not.toBe('Your saw')
	})
})
