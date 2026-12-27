import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { isRendered, parkPointer } from '@orkestrel/test/browser'
import {
	createBootstrapPlugins,
	createBootstrapButton,
	createBootstrapCarousel,
	createBootstrapCollapse,
	createBootstrapDropdown,
	createVeneer,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createBootstrapPopover,
	createBootstrapScrollspy,
	createBootstrapTab,
	createBootstrapToast,
	createBootstrapTooltip,
	createVeneerWake,
	createVeneerFullscreen,
	createVeneerFormPlugin,
	VeneerRegistry,
	createVeneerTablePlugin,
	createVeneerTime,
	VENEER_TIME_EVENTS,
	matchesDestroyedComponent,
} from '@src/browser'
import { TOKEN_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { DIALOG_STATUS, TITLE } from '../../../app/browser/constants.js'
import { clickContents, enterPage, readShellSheets } from '../../setupBrowser.js'
import entry from '../../../app/browser/index.html?raw'

describe('application browser entry', () => {
	it('holds the first frame in the head until the entry script paints the color mode', () => {
		const document = new DOMParser().parseFromString(entry, 'text/html')
		expect(
			Array.from(document.querySelectorAll('script'), (script) => [
				script.parentElement?.localName,
				script.type,
				script.getAttribute('blocking'),
				script.getAttribute('src'),
			]),
		).toStrictEqual([['head', 'module', 'render', '/main.ts']])
	})

	it('keeps entry components through a persisted pagehide and destroys them on a later departure', async () => {
		history.replaceState(null, '', location.pathname + location.search)
		await requireValue(
			import.meta.glob('../../../app/browser/main.ts', { query: '?persisted-entry' })[
				'../../../app/browser/main.ts'
			],
		)()
		try {
			expect(document.activeElement).toBe(document.body)
			expect(document.getElementById('overview-title')?.hasAttribute('tabindex')).toBe(false)
			// The sticky engine's banner height is the root's only inline declaration.
			expect(Array.from(document.documentElement.style)).toEqual([TOKEN_NAMES.veneer.sticky.size])
			expect(readShellSheets()).toEqual([
				'veneer-bootstrap',
				'veneer-styles',
				'veneer-themes',
				'veneer-onehalf',
			])
			await enterPage('Launch')
			await page.getByRole('button', { name: 'Next', exact: true }).click()
			const launch = createBootstrapCarousel(requireValue(document.getElementById('launch-quotes')))
			await waitForCondition('the page carousel reaches its second quote', () => launch.index === 1)
			await enterPage('Article')
			const article = createBootstrapScrollspy(
				requireValue(document.querySelector<HTMLElement>('#article [data-bs-spy="scroll"]')),
			)
			for (const title of ['Wake lock', 'Fullscreen', 'Form state', 'Data tables', 'Relative time'])
				await clickContents(title)
			await clickContents('JavaScript')
			const wake = createVeneerWake(requireValue(document.getElementById('dispatch-checklist')))
			const fullscreen = createVeneerFullscreen(
				requireValue(document.getElementById('fullscreen-preview')),
			)
			const registry = new VeneerRegistry(document)
			const sentinel = requireValue(
				registry.component(
					createVeneerFormPlugin(() => {
						throw new Error('Lookup only')
					}),
					requireValue(document.querySelector<HTMLFormElement>('#form-state form[data-vn-form]')),
				),
			)
			const table = requireValue(
				document.querySelector<HTMLTableElement>('#data-tables table[data-vn-table]'),
			)
			const plugin = createVeneerTablePlugin(() => {
				throw new Error('Lookup only')
			})
			const sorter = requireValue(registry.component(plugin, table))
			const section = requireValue(document.getElementById('relative-time'))
			const time = createVeneerTime(requireValue(section.querySelector('time')))
			const output = requireValue(
				section.querySelector<HTMLOutputElement>('output:not(figcaption *)'),
			)
			await page.getByRole('button', { name: 'Toggle', exact: true }).click()
			const button = createBootstrapButton(requireValue(document.getElementById('example-button')))
			await wake.acquire()
			expect(wake.requested).toBe(true)
			const components = [wake, fullscreen, sentinel, sorter, time, button, launch, article]
			window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
			for (const component of components) expect(matchesDestroyedComponent(component)).toBe(false)
			expect(wake.requested).toBe(true)
			expect(button.isActive()).toBe(true)
			window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
			expect(createVeneerWake(wake.element)).toBe(wake)
			expect(registry.component(plugin, table)).toBe(sorter)
			const count = Number.parseInt(output.value, 10)
			time.element.setAttribute('datetime', '2000-01-01T00:00:00Z')
			time.refresh()
			expect(output.value).toBe(`${count + 1} changes`)
			await page.getByRole('button', { name: 'Toggle', exact: true }).click()
			expect(button.isActive()).toBe(false)
			window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
			for (const component of components) expect(matchesDestroyedComponent(component)).toBe(true)
			expect(wake.requested).toBe(false)
			expect(section.isConnected).toBe(false)
			section.dispatchEvent(new CustomEvent(VENEER_TIME_EVENTS.change))
			expect(output.value).toBe(`${count + 1} changes`)
		} finally {
			await parkPointer()
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
		}
	})

	it('boots the showcase and the engine, drives every plugin in the live components, and tears both down on page departure', async () => {
		history.replaceState(null, '', location.pathname + location.search)
		await import('../../../app/browser/main.js')
		const main = requireValue(document.querySelector('main'))
		const guarded = createRecorder<readonly [boolean]>()
		const listening = new AbortController()
		main.addEventListener(
			'click',
			(event) => {
				if (
					event.target instanceof Element &&
					event.target.closest('a')?.getAttribute('href') === '#'
				)
					guarded.handler(event.defaultPrevented)
			},
			{ signal: listening.signal },
		)
		try {
			await clickContents('Alerts')
			const exportLink = page.getByRole('link', { name: 'Open the export', exact: true }).element()
			await page.getByRole('link', { name: 'Open the export', exact: true }).click()
			expect(guarded.calls).toEqual([[true]])
			await clickContents('JavaScript')
			const root = requireValue(document.getElementById('javascript'))
			expect(document.title).toBe(`JavaScript · ${TITLE}`)
			const heading = page.getByRole('heading', { name: 'JavaScript', exact: true, level: 1 })
			expect(isRendered(heading.element())).toBe(true)
			expect(document.getElementById('veneer-bootstrap')?.parentElement).toBe(document.head)
			// A static specimen keeps its backdrop inside its frame; a page-wide backdrop on arrival shows
			// the engine opened a static specimen.
			expect(
				document.querySelectorAll(
					'.modal-backdrop:not(.position-absolute), .offcanvas-backdrop:not(.position-absolute)',
				),
			).toHaveLength(0)
			expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
			await page.getByRole('button', { name: 'Dismiss notice', exact: true }).click()
			expect(root.querySelector('#example-alert')).toBeNull()
			expect(document.activeElement).toBe(root.querySelector('#javascript-feedback'))
			await page.getByRole('button', { name: 'Toggle', exact: true }).click()
			const button = createBootstrapButton(requireValue(document.getElementById('example-button')))
			expect(button.isActive()).toBe(true)
			await page.getByRole('button', { name: 'Notify', exact: true }).click()
			const toast = createBootstrapToast(requireValue(document.getElementById('example-toast')))
			expect(toast.isShown()).toBe(true)
			await page.getByRole('button', { name: 'Dismiss notification', exact: true }).click()
			expect(toast.isShown()).toBe(false)
			await page.getByRole('button', { name: 'Expand', exact: true }).click()
			const collapse = createBootstrapCollapse(
				requireValue(document.getElementById('example-collapse')),
			)
			await waitForCondition('details expanded', () => collapse.phase === 'shown')
			await page.getByRole('tab', { name: 'Notes', exact: true }).click()
			const tab = createBootstrapTab(requireValue(document.getElementById('notes-tab')))
			expect(tab.isActive()).toBe(true)
			await page.getByRole('button', { name: 'Dialog', exact: true }).click()
			const modal = createBootstrapModal(requireValue(document.getElementById('example-modal')))
			await waitForCondition(
				'dialog status reports the open dialog',
				() => document.getElementById('dialog-status')?.textContent === DIALOG_STATUS.open,
			)
			await page.getByRole('button', { name: 'Menu', exact: true }).click()
			const dropdown = createBootstrapDropdown(
				requireValue(document.getElementById('example-dropdown')),
			)
			expect(dropdown.isShown()).toBe(true)
			await page.getByRole('button', { name: 'Close', exact: true }).click()
			expect(dropdown.isShown()).toBe(false)
			await page.getByRole('button', { name: 'Hint', exact: true }).hover()
			const tooltip = createBootstrapTooltip(
				requireValue(document.getElementById('example-tooltip')),
			)
			await waitForCondition('hint shown', () => tooltip.isShown())
			await page.getByRole('button', { name: 'Done', exact: true }).click()
			await waitForCondition(
				'dialog status reports the closed dialog',
				() => document.getElementById('dialog-status')?.textContent === DIALOG_STATUS.close,
			)
			expect(tooltip.isShown()).toBe(false)
			await page.getByRole('button', { name: 'Panel', exact: true }).click()
			const offcanvas = createBootstrapOffcanvas(
				requireValue(document.getElementById('example-offcanvas')),
			)
			await waitForCondition('side panel shown', () => offcanvas.phase === 'shown')
			await page.getByRole('button', { name: 'Close side panel', exact: true }).click()
			await waitForCondition('side panel closed', () => offcanvas.phase === 'hidden')
			await page.getByRole('button', { name: 'Context', exact: true }).click()
			const popover = createBootstrapPopover(
				requireValue(document.getElementById('example-popover')),
			)
			await waitForCondition('context shown', () => popover.isShown())
			await page.getByRole('button', { name: 'Context', exact: true }).click()
			await waitForCondition('context closed', () => !popover.isShown())
			await page.getByRole('button', { name: 'Next', exact: true }).click()
			const carousel = createBootstrapCarousel(
				requireValue(document.getElementById('example-carousel')),
			)
			await waitForCondition('second slide selected', () => carousel.index === 1)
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
			])
				expect(component.isDisposed()).toBe(true)
			expect(root.isConnected).toBe(false)
			expect(document.getElementById('veneer-bootstrap')).toBeNull()
			// The departed showcase removes its page, so the controls are mounted again to prove that
			// neither the engine nor the showcase still answers them.
			document.body.append(main)
			main.append(exportLink)
			await page.getByRole('link', { name: 'Open the export', exact: true }).click()
			expect(guarded.calls).toEqual([[true], [false]])
			await page.getByRole('button', { name: 'Toggle', exact: true }).click()
			expect(button.isActive()).toBe(true)
			await page.getByRole('button', { name: 'Notify', exact: true }).click()
			expect(toast.isShown()).toBe(false)
		} finally {
			listening.abort()
			await parkPointer()
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
			createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
			main.remove()
		}
	}, 60_000)
})
