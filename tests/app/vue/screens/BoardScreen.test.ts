import { createRecorder, requireValue } from '@orkestrel/test'
import { pressKeys, readPerception, readRows } from '@orkestrel/test/browser'
import {
	createBootstrapPlugins,
	createVeneerDragPlugin,
	Veneer,
	VENEER_DRAG_EVENTS,
} from '@src/browser'
import { beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { createApp } from 'vue'
import BoardScreen from '../../../../app/vue/screens/BoardScreen.vue'
import '../../../../app/vue/index.css'

const FIRST = [
	'Open the desk',
	'Shelve the drills',
	'Print two cards',
	'Check the long ladder',
	'Count the till',
]
const container = document.createElement('div')

describe('BoardScreen', () => {
	beforeEach(async () => {
		await page.viewport(390, 844)
		document.body.append(container)
		const app = createApp(BoardScreen)
		app.mount(container)
		const scope = new Veneer(container, {
			plugins: [...createBootstrapPlugins(), createVeneerDragPlugin()],
		})
		return () => {
			scope.destroy()
			app.unmount()
			container.remove()
		}
	})

	it('moves a task with its arrow, says where it is, and keeps the focus on the arrow', async () => {
		const up = page.getByRole('button', { name: 'Move Print two cards up' })
		await up.click()
		await expect
			.poll(() => readRows(container, '#tasks > li').slice(0, 3))
			.toStrictEqual(['Open the desk', 'Print two cards', 'Shelve the drills'])
		expect(readPerception('Task status')).toBe('Print two cards is 2 of 5.')
		await expect.element(up).toHaveFocus()
	})

	it('turns off the arrow that has nowhere to go, at each end of the order', async () => {
		const up = page.getByRole('button', { name: 'Move Shelve the drills up' })
		await expect.element(page.getByRole('button', { name: 'Move Open the desk up' })).toBeDisabled()
		await expect.element(up).toBeEnabled()
		await up.click()
		await expect.element(up).toBeDisabled()
		await expect.element(page.getByRole('button', { name: 'Move Open the desk up' })).toBeEnabled()
		await expect.element(page.getByRole('button', { name: 'Drag Shelve the drills' })).toHaveFocus()
	})

	it('moves a task from the keyboard on its grip', async () => {
		const grip = page.getByRole('button', { name: 'Drag Count the till' })
		requireValue(grip.element()).focus()
		await pressKeys('{Alt>}{ArrowUp}{/Alt}')
		await expect.poll(() => readRows(container, '#tasks > li').indexOf('Count the till')).toBe(3)
		await expect.element(grip).toHaveFocus()
		await pressKeys('{Alt>}{ArrowUp}{/Alt}')
		await expect.poll(() => readRows(container, '#tasks > li').indexOf('Count the till')).toBe(2)
		expect(readPerception('Task status')).toBe('Count the till is 3 of 5.')
		await expect.element(grip).toHaveFocus()
	})

	it('takes a dropped task into its own state, and puts the first order back on Reset', async () => {
		const moves = createRecorder<readonly [Event]>()
		container.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler, { once: true })
		await userEvent.dragAndDrop(
			page.getByRole('button', { name: 'Drag Open the desk' }),
			page.getByRole('listitem', { name: 'Check the long ladder' }),
		)
		await expect.poll(() => readRows(container, '#tasks > li')[0]).toBe('Shelve the drills')
		expect(moves.calls.map(([event]) => event.defaultPrevented)).toStrictEqual([true])
		expect(readRows(container, '#tasks > li').toSorted()).toStrictEqual(FIRST.toSorted())
		await page.getByRole('button', { name: 'Reset', exact: true }).click()
		expect(readRows(container, '#tasks > li')).toStrictEqual(FIRST)
		expect(readPerception('Task status')).toBe('The first order is back.')
	})

	it('opens the help and the rules from markup alone', async () => {
		const help = page.getByRole('button', { name: 'Help', exact: true })
		await help.click()
		await expect.element(help).toHaveAttribute('aria-expanded', 'true')
		await expect.element(page.getByText(/On the grip, press/u)).toBeVisible()
		await page.getByRole('tab', { name: 'Rules' }).click()
		await expect.element(page.getByText('A tool goes out for seven days.')).toBeVisible()
		await expect.element(page.getByRole('tabpanel', { name: 'Hours' })).not.toBeInTheDocument()
	})
})
