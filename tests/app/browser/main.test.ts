import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	createButton,
	createCarousel,
	createCollapse,
	createDropdown,
	createEngine,
	createModal,
	createOffcanvas,
	createPopover,
	createScrollspy,
	createTab,
	createToast,
	createTooltip,
} from '@src/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'

describe('application browser demonstration', () => {
	it('boots, drives every plugin, binds typed hooks, and tears down on page departure', async () => {
		await import('../../../app/browser/main.js')
		const root = requireValue(document.getElementById('engine-demo'))
		try {
			expect(page.getByRole('heading', { level: 1 }).element().textContent).toBe(
				'Try the interactions.',
			)
			const spy = createScrollspy(root)
			await page.getByRole('button', { name: 'Dismiss notice', exact: true }).click()
			expect(root.querySelector('#example-alert')).toBeNull()
			await page.getByRole('button', { name: 'Toggle selection', exact: true }).click()
			const button = createButton(requireValue(document.getElementById('example-button')))
			expect(button.active).toBe(true)
			await page.getByRole('button', { name: 'Show notification', exact: true }).click()
			const toast = createToast(requireValue(document.getElementById('example-toast')))
			expect(toast.visible).toBe(true)
			await page.getByRole('button', { name: 'Dismiss notification', exact: true }).click()
			expect(toast.visible).toBe(false)
			await page.getByRole('button', { name: 'Expand details', exact: true }).click()
			const collapse = createCollapse(requireValue(document.getElementById('example-collapse')))
			await waitForCondition('details expanded', () => collapse.phase === 'shown')
			await page.getByRole('tab', { name: 'Notes', exact: true }).click()
			const tab = createTab(requireValue(document.getElementById('notes-tab')))
			expect(tab.active).toBe(true)
			await page.getByRole('button', { name: 'Open dialog', exact: true }).click()
			const modal = createModal(requireValue(document.getElementById('example-modal')))
			await waitForCondition(
				'dialog hook notified',
				() => document.getElementById('dialog-status')?.textContent === 'Dialog is open.',
			)
			await page.getByRole('button', { name: 'Example menu', exact: true }).click()
			const dropdown = createDropdown(requireValue(document.getElementById('example-dropdown')))
			expect(dropdown.visible).toBe(true)
			await page.getByRole('button', { name: 'Close menu', exact: true }).click()
			expect(dropdown.visible).toBe(false)
			await page.getByRole('button', { name: 'Show hint', exact: true }).hover()
			const tooltip = createTooltip(requireValue(document.getElementById('example-tooltip')))
			await waitForCondition('hint shown', () => tooltip.visible)
			await page.getByRole('button', { name: 'Done', exact: true }).click()
			await waitForCondition(
				'dialog hook closed',
				() => document.getElementById('dialog-status')?.textContent === 'Dialog is closed.',
			)
			expect(tooltip.visible).toBe(false)
			await page.getByRole('button', { name: 'Open side panel', exact: true }).click()
			const offcanvas = createOffcanvas(requireValue(document.getElementById('example-offcanvas')))
			await waitForCondition('side panel shown', () => offcanvas.phase === 'shown')
			await page.getByRole('button', { name: 'Close side panel', exact: true }).click()
			await waitForCondition('side panel closed', () => offcanvas.phase === 'hidden')
			await page.getByRole('button', { name: 'More context', exact: true }).click()
			const popover = createPopover(requireValue(document.getElementById('example-popover')))
			await waitForCondition('context shown', () => popover.visible)
			await page.getByRole('button', { name: 'More context', exact: true }).click()
			await waitForCondition('context closed', () => !popover.visible)
			await page.getByRole('button', { name: 'Next slide', exact: true }).click()
			const carousel = createCarousel(requireValue(document.getElementById('example-carousel')))
			expect(carousel.index).toBe(1)
			await page.getByRole('link', { name: 'Feedback', exact: true }).click()
			await waitForCondition('scrollspy feedback selected', () => spy.current?.hash === '#feedback')
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
			for (const component of [
				button,
				toast,
				collapse,
				tab,
				modal,
				dropdown,
				tooltip,
				offcanvas,
				popover,
				carousel,
				spy,
			])
				expect(component.destroyed).toBe(true)
			await page.getByRole('button', { name: 'Toggle selection', exact: true }).click()
			expect(button.active).toBe(true)
			await page.getByRole('button', { name: 'Show notification', exact: true }).click()
			expect(toast.visible).toBe(false)
		} finally {
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
			createEngine(document).destroy()
			root.remove()
		}
	})
})
