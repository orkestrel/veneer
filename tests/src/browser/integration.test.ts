import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { build, render, sendProtocol } from '@orkestrel/test/browser'
import {
	createBootstrapAlert,
	createBootstrapPlugins,
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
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
} from '@src/browser'
import { describe, expect, it } from 'vitest'
import {
	BROWSER_PROOFS,
	buildButton,
	buildDropdown,
	buildModal,
	createOracle,
	readTouchListeners,
	DepartureLedger,
} from '../../setupBrowser.js'
import { readDepartures } from '../../setup.js'
import 'bootstrap/dist/css/bootstrap.css'
import guide from '../../../guides/veneer.md?raw'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'integration')

// The two ways a person dismisses the tooltip and the dropdown.
const DISMISSALS: Readonly<
	Record<'outside' | 'leave', (toggle: HTMLElement, outside: HTMLElement) => void>
> = {
	outside: (_toggle, outside) => {
		outside.focus()
		outside.click()
	},
	leave: (toggle, outside) => {
		toggle.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: outside }))
	},
}

describe('browser composition', () => {
	it('retains each touch workaround owner through overlap and first release', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const markup =
			'<section><button title="Hint" data-bs-animation="false">Hint</button><div class="dropdown"><button data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu">Menu</div></div></section>'
		const native = await createOracle({ plugin: 'Tooltip', markup })
		const oracle = await createOracle({ plugin: 'Tooltip', markup })
		const tip = createBootstrapTooltip(
			requireValue(native.root.querySelector<HTMLElement>('[title]')),
		)
		const dropdown = createBootstrapDropdown(
			requireValue(native.root.querySelector<HTMLElement>('[data-bs-toggle]')),
		)
		const expectedTip = oracle.construct(
			requireValue(oracle.root.querySelector('[title]')),
			'Tooltip',
		)
		const expectedDropdown = oracle.construct(
			requireValue(oracle.root.querySelector('[data-bs-toggle]')),
			'Dropdown',
		)
		const actual: string[] = []
		const expected: string[] = []
		try {
			expect('ontouchstart' in native.document.documentElement).toBe(true)
			for (const { component, peer, method } of [
				{ component: tip, peer: expectedTip, method: 'show' },
				{ component: dropdown, peer: expectedDropdown, method: 'show' },
				{ component: tip, peer: expectedTip, method: 'hide' },
				{ component: dropdown, peer: expectedDropdown, method: 'hide' },
			] as const) {
				component[method]()
				peer.call(method)
				actual.push(
					String(await readTouchListeners(requireValue(native.root.querySelector('section')))),
				)
				expected.push(
					String(await readTouchListeners(requireValue(oracle.root.querySelector('section')))),
				)
			}
			expect(actual).toEqual(['1', '2', '1', '0'])
			expect(expected).toEqual(['1', '1', '0', '0'])
			expect(
				ledger.compare(
					[
						{
							label: 'touch-ownership',
							readings: expected.map((value, index) => ({
								path: 'host',
								property: String(index),
								value,
							})),
						},
					],
					[
						{
							label: 'touch-ownership',
							readings: actual.map((value, index) => ({
								path: 'host',
								property: String(index),
								value,
							})),
						},
					],
					ledger.rows.filter((row) => row.scenario === 'touch-ownership'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			tip.destroy()
			dropdown.destroy()
			native.destroy()
			oracle.destroy()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('restores and migrates a single replacement tip title with Bootstrap final state', async () => {
		const host = build('button', { text: 'Help', attributes: { title: 'Helpful title' } })
		document.body.append(host)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: host.outerHTML })
		const expectedHost = requireValue(oracle.root.querySelector('button'))
		const expected = oracle.construct(expectedHost, 'Tooltip')
		const initial = createBootstrapTooltip(host)
		const recorder = new MutationObserver(() => undefined)
		recorder.observe(host, {
			attributes: true,
			attributeOldValue: true,
			attributeFilter: ['title'],
		})
		const replacement = createBootstrapTooltip(host, { animation: false })
		try {
			expect(initial.destroyed).toBe(true)
			expect(recorder.takeRecords().map((record) => record.oldValue)).toEqual([
				null,
				'Helpful title',
			])
			expected.call('dispose')
			const rebuilt = oracle.construct(expectedHost, 'Tooltip', { animation: false })
			expect(host.getAttribute('title')).toBe(expectedHost.getAttribute('title'))
			expect(host.getAttribute('data-bs-original-title')).toBe(
				expectedHost.getAttribute('data-bs-original-title'),
			)
			expect(host.hasAttribute('title')).toBe(false)
			rebuilt.call('dispose')
		} finally {
			recorder.disconnect()
			replacement.destroy()
			initial.destroy()
			oracle.destroy()
			host.remove()
		}
	})
	it.each([false, true])(
		'keeps a factory tooltip and dropdown independent across hover and click, open first %s',
		async (openFirst) => {
			for (const closeFirst of [false, true]) {
				const fixture = buildDropdown()
				fixture.toggle.setAttribute('title', 'Menu help')
				fixture.toggle.setAttribute('aria-describedby', 'author-help')
				fixture.toggle.style.setProperty('anchor-name', '--author-menu')
				const outside = build('button', { text: 'Outside' })
				fixture.element.append(outside)
				document.body.append(fixture.element)
				const scope = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
				const dropdown = createBootstrapDropdown(fixture.toggle)
				const tooltip = createBootstrapTooltip(fixture.toggle, { animation: false })
				try {
					for (const toggle of openFirst ? [fixture.toggle] : []) toggle.click()
					fixture.toggle.dispatchEvent(
						new MouseEvent('mouseover', { bubbles: true, relatedTarget: outside }),
					)
					for (const toggle of openFirst ? [] : [fixture.toggle]) toggle.click()
					await waitForCondition(
						'tooltip and dropdown open',
						() => tooltip.phase === 'shown' && dropdown.visible,
					)
					const panel = requireValue(tooltip.panel)
					const tipAnchor = panel.style.getPropertyValue('position-anchor')
					const menuAnchor = fixture.menu.style.getPropertyValue('position-anchor')
					expect(
						fixture.toggle.style.getPropertyValue('anchor-name').split(/,\s*/u).sort(),
					).toEqual(['--author-menu', tipAnchor, menuAnchor].sort())
					expect(fixture.toggle.getAttribute('aria-describedby')?.split(/\s+/u)).toEqual([
						'author-help',
						panel.id,
					])
					expect(document.activeElement).toBe(fixture.toggle)
					const [first, second] = closeFirst
						? [DISMISSALS.outside, DISMISSALS.leave]
						: [DISMISSALS.leave, DISMISSALS.outside]
					first(fixture.toggle, outside)
					expect(tooltip.visible).toBe(true)
					expect(dropdown.visible).toBe(!closeFirst)
					expect(
						fixture.toggle.style.getPropertyValue('anchor-name').split(/,\s*/u).sort(),
					).toEqual(
						(closeFirst
							? ['--author-menu', tipAnchor]
							: ['--author-menu', tipAnchor, menuAnchor]
						).sort(),
					)
					second(fixture.toggle, outside)
					await waitForCondition(
						'tooltip and dropdown closed',
						() => tooltip.phase === 'hidden' && !dropdown.visible,
					)
					expect(fixture.toggle.style.getPropertyValue('anchor-name')).toBe('--author-menu')
					expect(fixture.toggle.getAttribute('aria-describedby')).toBe('author-help')
					expect(document.activeElement).toBe(outside)
				} finally {
					tooltip.destroy()
					dropdown.destroy()
					scope.destroy()
					fixture.element.remove()
				}
			}
		},
	)
	it('requires every departure scenario to be claimed by its named proof filter', () => {
		const rows = readDepartures(guide, 'Engine departures')
		const control = {
			...requireValue(rows[0]),
			scenario: 'unclaimed-mechanic',
			proof: 'bootstrap/BootstrapButton.test.ts: planted control',
		}
		const unclaimed = [...rows, control].filter((row) => {
			const source = BROWSER_PROOFS[`./src/browser/${row.proof.split(':')[0]}`]
			if (typeof source !== 'string') return true
			return (
				!source.includes(`row.scenario === '${row.scenario}'`) &&
				!source.includes('ledger.rows.filter((row) => row.scenario === label)') &&
				!Array.from({ length: row.scenario.length }, (_, index) =>
					row.scenario.slice(0, index + 1),
				).some((prefix) => source.includes(`row.scenario.startsWith('${prefix}')`))
			)
		})
		expect(unclaimed.map((row) => row.scenario)).toEqual(['unclaimed-mechanic'])
	})
	it('drives every plugin on one page through the document scope and releases the page', async () => {
		const root = render(`
			<div class="alert show" id="notice"><button data-bs-dismiss="alert">Dismiss alert</button></div>
			<button id="pressed" data-bs-toggle="button">Toggle</button>
			<button id="open-modal" data-bs-toggle="modal" data-bs-target="#dialog">Open modal</button>
			<div id="dialog" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
				<div class="dropdown"><button id="menu" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"><button class="dropdown-item">Action</button></div></div>
				<button id="hint" data-bs-toggle="tooltip" data-bs-trigger="click" data-bs-animation="false" title="Helpful hint">Hint</button>
				<button data-bs-dismiss="modal">Close modal</button>
			</div></div></div>
			<nav class="nav"><button id="disclosure-tab" class="nav-link active" data-bs-toggle="tab" data-bs-target="#disclosure-pane">Disclosure</button><button id="message-tab" class="nav-link" data-bs-toggle="tab" data-bs-target="#message-pane">Message</button></nav>
			<div class="tab-content"><div class="tab-pane active show" id="disclosure-pane"><button id="expand" data-bs-toggle="collapse" data-bs-target="#details">Expand</button><div id="details" class="collapse"><p>Details</p></div></div>
			<div class="tab-pane" id="message-pane"><div id="message" class="toast show" data-bs-animation="false" data-bs-autohide="false"><button data-bs-dismiss="toast">Dismiss toast</button></div></div></div>
			<div id="slides" class="carousel"><div class="carousel-inner"><div class="carousel-item active">First slide</div><div class="carousel-item">Second slide</div></div><button id="next" data-bs-target="#slides" data-bs-slide="next">Next</button></div>
			<button id="open-panel" data-bs-toggle="offcanvas" data-bs-target="#panel">Open panel</button><div id="panel" class="offcanvas offcanvas-start" tabindex="-1"><button data-bs-dismiss="offcanvas">Close panel</button></div>
			<button id="help" data-bs-toggle="popover" data-bs-animation="false" data-bs-content="More information">Help</button>
			<nav id="chapters"><a href="#chapter-one">One</a><a id="chapter-link" href="#chapter-two">Two</a></nav>
			<div id="reader" data-bs-spy="scroll" data-bs-target="#chapters" data-bs-smooth-scroll="true" style="height:100px;overflow:auto"><section id="chapter-one" style="height:250px">One</section><section id="chapter-two" style="height:250px">Two</section></div>
		`)
		document.body.append(root)
		const engine = createVeneer(document, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		try {
			const alert = createBootstrapAlert(requireValue(root.querySelector<HTMLElement>('#notice')))
			const tooltip = createBootstrapTooltip(requireValue(root.querySelector<HTMLElement>('#hint')))
			const popover = createBootstrapPopover(requireValue(root.querySelector<HTMLElement>('#help')))
			const spy = createBootstrapScrollspy(requireValue(root.querySelector<HTMLElement>('#reader')))
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="alert"]')).click()
			expect(alert.destroyed).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#pressed')).click()
			const button = createBootstrapButton(
				requireValue(root.querySelector<HTMLElement>('#pressed')),
			)
			expect(button.active).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#open-modal')).click()
			const modal = createBootstrapModal(requireValue(root.querySelector<HTMLElement>('#dialog')))
			await waitForCondition('modal opened', () => modal.phase === 'shown')
			requireValue(root.querySelector<HTMLElement>('#menu')).click()
			const dropdown = createBootstrapDropdown(
				requireValue(root.querySelector<HTMLElement>('#menu')),
			)
			expect(dropdown.visible).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#hint')).click()
			await waitForCondition('tooltip opened', () => tooltip.visible)
			expect(tooltip.visible).toBe(true)
			expect(dropdown.visible).toBe(false)
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="modal"]')).click()
			await waitForCondition(
				'modal and tooltip closed',
				() => modal.phase === 'hidden' && !tooltip.visible,
			)
			requireValue(root.querySelector<HTMLElement>('#expand')).click()
			const collapse = createBootstrapCollapse(
				requireValue(root.querySelector<HTMLElement>('#details')),
			)
			await waitForCondition('collapse opened', () => collapse.phase === 'shown')
			requireValue(root.querySelector<HTMLElement>('#message-tab')).click()
			const tab = createBootstrapTab(requireValue(root.querySelector<HTMLElement>('#message-tab')))
			expect(tab.active).toBe(true)
			expect(tab.panel?.id).toBe('message-pane')
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="toast"]')).click()
			const toast = createBootstrapToast(requireValue(root.querySelector<HTMLElement>('#message')))
			expect(toast.visible).toBe(false)
			requireValue(root.querySelector<HTMLElement>('#next')).click()
			const carousel = createBootstrapCarousel(
				requireValue(root.querySelector<HTMLElement>('#slides')),
			)
			expect(carousel.index).toBe(1)
			requireValue(root.querySelector<HTMLElement>('#open-panel')).click()
			const offcanvas = createBootstrapOffcanvas(
				requireValue(root.querySelector<HTMLElement>('#panel')),
			)
			await waitForCondition('offcanvas opened', () => offcanvas.phase === 'shown')
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="offcanvas"]')).click()
			await waitForCondition('offcanvas closed', () => offcanvas.phase === 'hidden')
			requireValue(root.querySelector<HTMLElement>('#help')).click()
			await waitForCondition('popover opened', () => popover.visible)
			expect(popover.visible).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#chapter-link')).click()
			await waitForCondition(
				'scrollspy selected second chapter',
				() => spy.current?.id === 'chapter-link',
			)
			engine.destroy()
			for (const component of [
				alert,
				button,
				carousel,
				collapse,
				dropdown,
				modal,
				offcanvas,
				popover,
				spy,
				tab,
				toast,
				tooltip,
			])
				expect(component.destroyed).toBe(true)
			expect(
				document.querySelector('.tooltip, .popover, .modal-backdrop, .offcanvas-backdrop'),
			).toBeNull()
		} finally {
			engine.destroy()
			root.remove()
		}
	})

	it('closes a modal dropdown from outside its scope and destroys only the nested components', async () => {
		const root = build('section')
		const modal = buildModal()
		const dropdown = buildDropdown()
		const nestedButton = buildButton({ id: 'nested-button' })
		const outerButton = buildButton({ id: 'outer-button' })
		requireValue(modal.element.querySelector('.modal-content')).append(
			dropdown.element,
			nestedButton.element,
		)
		root.append(modal.element, outerButton.element)
		document.body.append(root)
		const documentScope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const nestedScope = createVeneer(modal.element, { plugins: createBootstrapPlugins() })
		const notifications = createRecorder<readonly [Event]>()
		nestedButton.element.addEventListener('toggle.vn.button', notifications.handler)
		try {
			expect(createVeneer(document, { plugins: createBootstrapPlugins() })).toBe(documentScope)
			expect(createVeneer(modal.element, { plugins: createBootstrapPlugins() })).toBe(nestedScope)
			createBootstrapModal(modal.element).show()
			await waitForCondition('modal opened', () => modal.element.classList.contains('show'))
			nestedButton.element.click()
			expect(notifications.count).toBe(1)
			const inner = createBootstrapButton(nestedButton.element)
			expect(inner.active).toBe(true)
			dropdown.toggle.click()
			const menu = createBootstrapDropdown(dropdown.toggle)
			expect(menu.visible).toBe(true)
			outerButton.element.click()
			expect(menu.visible).toBe(false)
			const outer = createBootstrapButton(outerButton.element)
			expect(outer.active).toBe(true)
			nestedScope.destroy()
			expect(inner.destroyed).toBe(true)
			expect(menu.destroyed).toBe(true)
			expect(outer.destroyed).toBe(false)
			outerButton.element.click()
			expect(outer.active).toBe(false)
			nestedButton.element.click()
			expect(notifications.count).toBe(2)
			const replacement = createBootstrapButton(nestedButton.element)
			expect(replacement).not.toBe(inner)
			documentScope.destroy()
			expect(outer.destroyed).toBe(true)
			expect(replacement.destroyed).toBe(true)
		} finally {
			createBootstrapModal(modal.element).destroy()
			nestedScope.destroy()
			documentScope.destroy()
			root.remove()
		}
	})
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
