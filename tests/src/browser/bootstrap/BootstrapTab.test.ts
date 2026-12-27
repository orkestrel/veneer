import type { OracleStep } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapTabPlugin,
	VeneerRegistry,
	createVeneer,
	createBootstrapTab,
	createBootstrapCollapse,
} from '@src/browser'
import { createKeyboardEvent, render } from '@orkestrel/test/browser'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { readDepartures } from '../../../setup.js'
import {
	DepartureLedger,
	buildTabs,
	buildTabAudit,
	createOracle,
	recordTranscript,
	recordWindowErrors,
	runSteps,
} from '../../../setupBrowser.js'
import { afterEach, describe, expect, it } from 'vitest'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapTab')

describe('Tab oracle', () => {
	it('exposes the tab hold used by parent cleanup', () => {
		const root = render(
			'<div class="nav"><button class="nav-link" data-bs-toggle="tab">Tab</button></div>',
		)
		const host = requireValue(root.querySelector('button'))
		const tab = createBootstrapTab(host)
		try {
			const hold = requireValue(tab.hold)
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			tab.show()
			expect(host.getAttribute('aria-selected')).toBe('true')
			expect(host.classList.contains('active')).toBe(true)
			tab.destroy()
			expect(tab.hold).toBe(hold)
			expect(host.hasAttribute('role')).toBe(false)
			expect(host.hasAttribute('aria-selected')).toBe(false)
			expect(host.className).toBe('nav-link')
			expect(host.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			tab.destroy()
			root.remove()
		}
	})
	it.each(['Home', 'End'])('skips the disabled boundary toggle for %s', async (key) => {
		const fixture = buildTabAudit(key)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const steps: readonly OracleStep[] = [
				{
					action: 'key',
					selector: key === 'Home' ? '#last' : '#first',
					key,
					until: 'shown.bs.tab',
				},
			]
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps({ ...oracle, root: fixture.element }, steps)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const root of [expectedRoot, fixture.element]) {
				expect(root.querySelector('.active')?.id).toBe('middle')
			}
			expect(document.activeElement?.id).toBe('middle')
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each(['two navs', 'nested'])('keeps unrelated tab selection in %s', async (scenario) => {
		const fixture = buildTabAudit(scenario)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const steps: readonly OracleStep[] =
				scenario === 'nested'
					? [
							{ action: 'click', selector: '#tab1', until: 'shown.bs.tab' },
							{ action: 'click', selector: '#tabNested2', until: 'shown.bs.tab' },
						]
					: [{ action: 'click', selector: '#nav1 .dropdown-item', until: 'shown.bs.tab' }]
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps({ ...oracle, root: fixture.element }, steps)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const root of [expectedRoot, fixture.element]) {
				const selectors =
					scenario === 'nested'
						? ['#x-tab1', '#nested-tab2']
						: ['#nav1 .dropdown-toggle', '#nav2 .dropdown-toggle', '#nav2 .dropdown-item']
				expect(
					selectors.map((selector) =>
						requireValue(root.querySelector(selector)).classList.contains('active'),
					),
				).toEqual(scenario === 'nested' ? [true, true] : [true, false, false])
			}
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('leaves the pane unlabelled when the booted toggle has no ID', async () => {
		const fixture = buildTabAudit('idless')
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const expected = await recordTranscript(expectedRoot, (checkpoint) => checkpoint('boot'))
			const actual = await recordTranscript(fixture.element, (checkpoint) => checkpoint('boot'))
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const root of [expectedRoot, fixture.element]) {
				const pane = requireValue(root.querySelector('#panel'))
				expect(pane.getAttribute('role')).toBe('tabpanel')
				expect(pane.hasAttribute('aria-labelledby')).toBe(false)
			}
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('blurs the outgoing toggle without focusing its replacement', async () => {
		const fixture = buildTabAudit('blur')
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const steps: readonly OracleStep[] = [
				{ action: 'focus', selector: '#first' },
				{ action: 'call', selector: '#last', method: 'show', until: 'shown.bs.tab' },
			]
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps(
				{
					root: fixture.element,
					call(element) {
						if (!(element instanceof HTMLElement)) throw new Error('Missing tab')
						createBootstrapTab(element).show()
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const root of [expectedRoot, fixture.element])
				expect(root.ownerDocument.activeElement).toBe(root.ownerDocument.body)
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('shows a surviving tab after a close button removes its item and pane', async () => {
		const fixture = buildTabAudit('removed')
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const tab = createBootstrapTab(
			requireValue(fixture.element.querySelector<HTMLElement>('#secondNav')),
		)
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const instance = oracle.construct(
				requireValue(expectedRoot.querySelector('#secondNav')),
				'Tab',
			)
			for (const root of [expectedRoot, fixture.element]) {
				requireValue(root.querySelector('#btnClose')).addEventListener('click', (event) => {
					event.stopPropagation()
					requireValue(root.querySelector('#btnClose')?.closest('li')).remove()
					requireValue(root.querySelector('#references')).remove()
					if (root === expectedRoot) instance.call('show')
					else tab.show()
				})
			}
			const steps: readonly OracleStep[] = [
				{ action: 'click', selector: '#btnClose', until: 'shown.bs.tab', host: '#secondNav' },
			]
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps({ ...oracle, root: fixture.element }, steps)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const root of [expectedRoot, fixture.element]) {
				expect(root.querySelectorAll('.nav-tab')).toHaveLength(2)
				expect(root.querySelector('#secondNav')?.classList.contains('active')).toBe(true)
				expect(root.querySelector('#references')).toBeNull()
			}
		} finally {
			tab.destroy()
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each(['orphan', 'selector'])('refuses activation for the %s toggle', async (scenario) => {
		const fixture = buildTabAudit(scenario)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const expectedErrors = createRecorder<readonly [string]>()
		const actualErrors = createRecorder<readonly [string]>()
		const stopExpected = recordWindowErrors(oracle.window, (event) =>
			expectedErrors.handler(event.message),
		)
		const stopActual = recordWindowErrors(window, (event) => actualErrors.handler(event.message))
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const readings = []
			for (const root of [expectedRoot, fixture.element]) {
				readings.push(
					await recordTranscript(root, (checkpoint) => {
						const event = new MouseEvent('click', { bubbles: true, cancelable: true })
						requireValue(root.querySelector('a')).dispatchEvent(event)
						checkpoint(`tab:${scenario}`, [
							{ path: '$', property: 'prevented', value: String(event.defaultPrevented) },
							{
								path: '$',
								property: 'errors',
								value: String(root === expectedRoot ? expectedErrors.count : actualErrors.count),
							},
						])
					}),
				)
			}
			const expected = requireValue(readings[0])
			const actual = requireValue(readings[1])
			const rows = ledger.rows.filter(
				(row) => row.scenario.startsWith('tab:') && row.scenario === `tab:${scenario}`,
			)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(expectedErrors.count).toBe(1)
			expect(actualErrors.count).toBe(0)
			expect(actual[0]?.readings.filter((reading) => reading.property.endsWith('.name'))).toEqual(
				[],
			)
			for (const root of [expectedRoot, fixture.element]) {
				const toggle = requireValue(root.querySelector('a'))
				expect(toggle.className).toBe('nav-link')
				expect(toggle.getAttribute('aria-selected')).toBe(scenario === 'selector' ? 'false' : null)
				expect(toggle.getAttribute('tabindex')).toBe(scenario === 'selector' ? '-1' : null)
			}
			for (const row of rows) {
				expect(
					ledger.compare(
						expected,
						actual,
						rows.filter((candidate) => candidate !== row),
					).differences,
				).not.toEqual([])
				expect(
					ledger.compare(
						expected,
						actual,
						rows.map((candidate) => (candidate === row ? { ...row, engine: 'wrong' } : candidate)),
					).differences,
				).not.toEqual([])
			}
		} finally {
			stopExpected()
			stopActual()
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each([false, true])(
		'keeps counted sibling roles and selection until the last destroy, reverse %s',
		(reverse) => {
			const fixture = buildTabs()
			document.body.append(fixture.element)
			const first = createBootstrapTab(
				requireValue(fixture.element.querySelector<HTMLElement>('#first')),
			)
			const last = createBootstrapTab(
				requireValue(fixture.element.querySelector<HTMLElement>('#last')),
			)
			try {
				last.show()
				const owners = reverse ? [last, first] : [first, last]
				owners[0]?.destroy()
				expect(fixture.element.querySelector('ul')?.getAttribute('role')).toBe('tablist')
				expect(fixture.element.querySelector('#last')?.getAttribute('aria-selected')).toBe('true')
				expect(fixture.element.querySelector('#last-pane')?.classList.contains('show')).toBe(true)
				owners[1]?.destroy()
				expect(fixture.element.querySelector('ul')?.hasAttribute('role')).toBe(false)
				expect(fixture.element.querySelector('#last')?.hasAttribute('aria-selected')).toBe(false)
				expect(fixture.element.querySelector('#last-pane')?.classList.contains('show')).toBe(false)
			} finally {
				first.destroy()
				last.destroy()
				fixture.element.remove()
			}
		},
	)
	it.each([false, true])(
		'shares a counted panel show token with collapse, collapse first %s',
		(collapseFirst) => {
			const fixture = buildTabs()
			document.body.append(fixture.element)
			const panel = requireValue(fixture.element.querySelector<HTMLElement>('#first-pane'))
			panel.classList.add('collapse')
			const tab = createBootstrapTab(
				requireValue(fixture.element.querySelector<HTMLElement>('#first')),
			)
			const collapse = createBootstrapCollapse(panel, { toggle: false })
			try {
				tab.show()
				panel.classList.add('author')
				const owners = collapseFirst ? [collapse, tab] : [tab, collapse]
				owners[0]?.destroy()
				expect(panel.classList.contains('show')).toBe(true)
				owners[1]?.destroy()
				expect(panel.classList.contains('show')).toBe(false)
				expect(panel.classList.contains('author')).toBe(true)
			} finally {
				tab.destroy()
				collapse.destroy()
				fixture.element.remove()
			}
		},
	)
	it('leaves counted tab dropdown coupling equal to Bootstrap after destroy', async () => {
		const fixture = buildTabs(false, false, true)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const tab = createBootstrapTab(
			requireValue(fixture.element.querySelector<HTMLElement>('#last')),
		)
		try {
			const host = requireValue(oracle.root.querySelector('#last'))
			oracle.call(host, 'show')
			tab.show()
			oracle.call(host, 'dispose')
			tab.destroy()
			for (const selector of ['.dropdown', '.dropdown-toggle', '.dropdown-menu']) {
				const actual = requireValue(fixture.element.querySelector(selector))
				const expected = requireValue(oracle.root.querySelector(selector))
				expect(actual.className).toBe(expected.className)
				expect(actual.getAttribute('aria-expanded')).toBe(expected.getAttribute('aria-expanded'))
			}
		} finally {
			tab.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	afterEach(() => createVeneer(document, { plugins: createBootstrapPlugins() }).destroy())
	it.each(['tab', 'pill', 'list'])(
		'matches disabled anchors and AREA default prevention for %s',
		async (toggle) => {
			const fixture = buildTabs()
			fixture.element.innerHTML = `<div class="nav"><a id="disabled" class="nav-link disabled" href="#panel" data-bs-toggle="${toggle}">Disabled</a><area id="first" href="#panel" data-bs-toggle="${toggle}"></div><div id="panel" class="tab-pane">Pane</div>`
			const oracle = await createOracle({ plugin: 'Tab', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
			try {
				const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
				const cancellations: boolean[] = []
				const expected = await recordTranscript(expectedRoot, (checkpoint) => {
					for (const selector of ['#disabled', '#first']) {
						const event = new MouseEvent('click', { bubbles: true, cancelable: true })
						requireValue(expectedRoot.querySelector(selector)).dispatchEvent(event)
						cancellations.push(event.defaultPrevented)
						checkpoint(selector)
					}
				})
				const actual = await recordTranscript(fixture.element, (checkpoint) => {
					for (const selector of ['#disabled', '#first']) {
						const event = new MouseEvent('click', { bubbles: true, cancelable: true })
						requireValue(fixture.element.querySelector(selector)).dispatchEvent(event)
						cancellations.push(event.defaultPrevented)
						checkpoint(selector)
					}
				})
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(cancellations).toEqual([true, true, true, true])
				expect(fixture.element.querySelector('#disabled')?.classList.contains('active')).toBe(false)
			} finally {
				engine.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)
	it('compares destruction before a fading pane completes with a bounded no-write window', async () => {
		const fixture = buildTabs(false, true)
		fixture.element.innerHTML =
			'<div class="nav" role="tablist"><button id="first" class="nav-link" role="tab" aria-selected="false" tabindex="-1" data-bs-toggle="tab" data-bs-target="#first-pane">First</button></div><div id="first-pane" class="tab-pane fade" role="tabpanel" aria-labelledby="first">First pane</div>'
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#first'))
		const teardown = createTeardown()
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				const element = requireValue(expectedRoot.querySelector('#first'))
				oracle.call(element, 'show')
				checkpoint('tab-destroy-pending')
				oracle.call(element, 'dispose')
				checkpoint('tab-destroy')
				await waitForDelay(200)
				checkpoint('tab-destroyed')
			})
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				const tab = createBootstrapTab(host)
				teardown.add(() => tab.destroy())
				tab.show()
				checkpoint('tab-destroy-pending')
				tab.destroy()
				checkpoint('tab-destroy')
				await waitForDelay(200)
				checkpoint('tab-destroyed')
			})
			const rows = ledger.rows.filter((row) => row.scenario.startsWith('tab-'))
			expect(rows).toHaveLength(26)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			for (const row of rows) {
				expect(
					ledger.compare(
						expected,
						actual,
						rows.filter((candidate) => candidate !== row),
					).differences.length,
				).toBeGreaterThan(0)
				expect(
					ledger.compare(
						expected,
						actual,
						rows.map((candidate) =>
							candidate === row ? { ...row, bootstrap: 'wrong' } : candidate,
						),
					).differences.length,
				).toBeGreaterThan(0)
			}
			expect(
				ledger.compare(expected, actual, [
					...rows,
					{ ...requireValue(rows[0]), scenario: 'planted' },
				]).unused,
			).toHaveLength(1)
		} finally {
			await teardown.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('matches click construction with absent roles and no active sibling', async () => {
		const fixture = buildTabs()
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const expected = await runSteps({ ...oracle, root: expectedRoot }, [
				{ action: 'click', selector: '#first' },
			])
			const actual = await runSteps({ ...oracle, root: fixture.element }, [
				{ action: 'click', selector: '#first' },
			])
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(fixture.element.querySelector('ul')?.getAttribute('role')).toBe('tablist')
			expect(actual[0]?.readings).toContainEqual({
				path: '$/ul[1]/li[1]/a[1]',
				property: 'events[0].relatedTarget',
				value: '<none>',
			})
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('matches disabled neighbours and wrapped arrow Home and End keys', async () => {
		const fixture = buildTabs(true)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const controller = new AbortController()
		try {
			const steps: readonly OracleStep[] = [
				// An unrelated key is left alone: it is neither prevented nor stopped.
				{ action: 'key', selector: '#first', key: 'Escape' },
				{ action: 'key', selector: '#first', key: 'ArrowRight' },
				{ action: 'key', selector: '#last', key: 'ArrowRight' },
				{ action: 'key', selector: '#first', key: 'ArrowLeft' },
				{ action: 'key', selector: '#last', key: 'Home' },
				{ action: 'key', selector: '#first', key: 'End' },
				{ action: 'key', selector: '#last', key: 'ArrowDown' },
				{ action: 'key', selector: '#first', key: 'ArrowUp' },
			]
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const propagation = createRecorder<readonly [string]>()
			for (const root of [expectedRoot, fixture.element]) {
				root.addEventListener('keydown', () => propagation.handler('parent'), {
					signal: controller.signal,
				})
				root.ownerDocument.body.addEventListener('keydown', () => propagation.handler('outer'), {
					signal: controller.signal,
				})
			}
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const expectedPropagation = [...propagation.calls]
			propagation.clear()
			const actual = await runSteps({ ...oracle, root: fixture.element }, steps)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(propagation.calls).toEqual(expectedPropagation)
			// Control: only the unrelated key reaches the ancestors, and only the handled keys are prevented.
			expect(expectedPropagation).toEqual([['parent'], ['outer']])
			for (const transcript of [expected, actual]) {
				expect(transcript[0]?.readings).toContainEqual({
					path: '$',
					property: 'prevented',
					value: 'false',
				})
				expect(transcript[1]?.readings).toContainEqual({
					path: '$',
					property: 'prevented',
					value: 'true',
				})
			}
			expect(document.activeElement?.id).toBe('last')
			expect(fixture.element.querySelector('#disabled')?.classList.contains('active')).toBe(false)
		} finally {
			controller.abort()
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('matches dropdown tab coupling in both directions', async () => {
		const fixture = buildTabs(true, false, true)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const steps: readonly OracleStep[] = [
				{ action: 'call', selector: '#last', method: 'show' },
				{ action: 'call', selector: '#first', method: 'show' },
			]
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps(
				{
					root: fixture.element,
					call(element) {
						if (!(element instanceof HTMLElement)) throw new Error('Missing tab')
						createBootstrapTab(element).show()
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(
				actual[0]?.readings.some(
					(reading) =>
						reading.property === 'class' &&
						reading.value === '["active","dropdown-toggle","nav-link"]',
				),
			).toBe(true)
			expect(fixture.element.querySelector('.dropdown-menu')?.classList.contains('show')).toBe(
				false,
			)
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it.each(['show', 'hide'])('matches the %s veto on its dispatch host', async (name) => {
		const fixture = buildTabs(true)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			for (const root of [expectedRoot, fixture.element])
				requireValue(root.querySelector(name === 'show' ? '#last' : '#first')).addEventListener(
					`${name}.bs.tab`,
					(event) => event.preventDefault(),
				)
			const expected = await runSteps({ ...oracle, root: expectedRoot }, [
				{ action: 'click', selector: '#last' },
			])
			const actual = await runSteps({ ...oracle, root: fixture.element }, [
				{ action: 'click', selector: '#last' },
			])
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(fixture.element.querySelector('#first')?.classList.contains('active')).toBe(true)
			expect(
				actual[0]?.readings
					.filter((reading) => reading.property.endsWith('.name'))
					.map((reading) => reading.value),
			).toEqual(['hide.bs.tab', 'show.bs.tab'])
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('matches active-toggle boot initialization without selection events', async () => {
		const fixture = buildTabs(true)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const expected = await recordTranscript(expectedRoot, (checkpoint) => checkpoint('boot'))
			const actual = await recordTranscript(fixture.element, (checkpoint) => checkpoint('boot'))
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			const host = requireValue(fixture.element.querySelector<HTMLElement>('#first'))
			expect(
				new VeneerRegistry(document).component(createBootstrapTabPlugin(), host)?.element,
			).toBe(host)
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('matches fade panes independently of synchronous trigger events', async () => {
		const fixture = buildTabs(true, true)
		const oracle = await createOracle({ plugin: 'Tab', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				oracle.call(requireValue(expectedRoot.querySelector('#last')), 'show')
				checkpoint('tab-fade-pending')
				await waitForCondition('Bootstrap fading panes settled', () =>
					Array.from(expectedRoot.querySelectorAll('.tab-pane')).every(
						(pane) => pane.classList.contains('active') === pane.classList.contains('show'),
					),
				)
				checkpoint('tab-fade-settled')
			})
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				createBootstrapTab(requireValue(fixture.element.querySelector<HTMLElement>('#last'))).show()
				checkpoint('tab-fade-pending')
				await waitForCondition('engine fading panes settled', () =>
					Array.from(fixture.element.querySelectorAll('.tab-pane')).every(
						(pane) => pane.classList.contains('active') === pane.classList.contains('show'),
					),
				)
				checkpoint('tab-fade-settled')
			})
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(
				actual[0]?.readings
					.filter((reading) => reading.property.endsWith('.name'))
					.map((reading) => reading.value),
			).toEqual(['hide.bs.tab', 'show.bs.tab', 'hidden.bs.tab', 'shown.bs.tab'])
			expect(actual[0]?.readings).toContainEqual({
				path: '$/div[1]/div[3]',
				property: 'class',
				value: '["active","fade","tab-pane"]',
			})
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('keeps a reselected fading pane shown while the selection it superseded completes', async () => {
		const fixture = buildTabs(true, true)
		document.body.append(fixture.element)
		const first = createBootstrapTab(
			requireValue(fixture.element.querySelector<HTMLElement>('#first')),
		)
		const last = createBootstrapTab(
			requireValue(fixture.element.querySelector<HTMLElement>('#last')),
		)
		const panes = ['#first-pane', '#last-pane'].map((selector) =>
			requireValue(fixture.element.querySelector<HTMLElement>(selector)),
		)
		const readings = createRecorder<readonly [string]>()
		const observer = new MutationObserver(() =>
			readings.handler(panes.map((pane) => pane.classList.contains('show')).join(' ')),
		)
		try {
			last.show()
			await waitForDelay(60)
			first.show()
			for (const pane of panes) observer.observe(pane, { attributeFilter: ['class'] })
			// Both selections' 150 ms waits end within this window.
			await waitForDelay(300)
			expect(new Set(readings.calls.map(([shown]) => shown))).toEqual(new Set(['true false']))
			expect(panes.map((pane) => pane.className)).toEqual([
				'tab-pane fade show active',
				'tab-pane fade',
			])
		} finally {
			observer.disconnect()
			first.destroy()
			last.destroy()
			fixture.element.remove()
		}
	})

	it('settles its fading panes when a live sibling outlasts its destroy', async () => {
		const fixture = buildTabs(true, true)
		document.body.append(fixture.element)
		const first = createBootstrapTab(
			requireValue(fixture.element.querySelector<HTMLElement>('#first')),
		)
		const last = createBootstrapTab(
			requireValue(fixture.element.querySelector<HTMLElement>('#last')),
		)
		const panes = ['#first-pane', '#last-pane'].map((selector) =>
			requireValue(fixture.element.querySelector<HTMLElement>(selector)),
		)
		try {
			last.show()
			last.destroy()
			// The destroyed tab's 150 ms waits would end within this window.
			await waitForDelay(200)
			expect(panes.map((pane) => pane.className)).toEqual([
				'tab-pane fade',
				'tab-pane fade active show',
			])
			first.destroy()
			expect(fixture.element.outerHTML).toBe(fixture.markup)
		} finally {
			first.destroy()
			last.destroy()
			fixture.element.remove()
		}
	})

	it.each([false, true])(
		'keeps only the tab a show listener selects with fading panes=%s, where Bootstrap activates two',
		async (fade) => {
			const markup = `<nav class="nav">${['first', 'second', 'last'].map((name, index) => `<button id="${name}" class="nav-link${index === 0 ? ' active' : ''}" data-bs-toggle="tab" data-bs-target="#${name}-pane">Tab</button>`).join('')}</nav>${['first', 'second', 'last'].map((name, index) => `<div id="${name}-pane" class="tab-pane${fade ? ' fade' : ''}${index === 0 ? ' active show' : ''}">Pane</div>`).join('')}`
			const oracle = await createOracle({ plugin: 'Tab', markup })
			const root = render(markup)
			document.body.append(root)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const readings: string[][] = []
			try {
				for (const surface of [oracle.root, root]) {
					const [, second, last] = Array.from(surface.querySelectorAll('button'))
					requireValue(second).addEventListener('show.bs.tab', () => requireValue(last).click(), {
						once: true,
					})
					requireValue(second).click()
					readings.push(Array.from(surface.querySelectorAll('.active'), (element) => element.id))
				}
				expect(readings).toEqual([
					['second', 'last', 'second-pane', 'last-pane'],
					['last', 'last-pane'],
				])
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)

	it('reads no pane for a target that is no selector', () => {
		const root = render(
			'<nav class="nav"><button class="nav-link" data-bs-toggle="tab" data-bs-target="[[">Tab</button></nav>',
		)
		const tab = createBootstrapTab(requireValue(root.querySelector('button')))
		try {
			expect(tab.panel).toBeUndefined()
		} finally {
			tab.destroy()
			root.remove()
		}
	})

	it('binds typed hooks, retains nullable legacy payloads, and releases a destroyed lifetime', () => {
		const fixture = buildTabs()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#first'))
		const hooks = createRecorder<readonly [Event]>()
		const tab = createBootstrapTab(host, { on: { show: hooks.handler, open: hooks.handler } })
		try {
			expect(createBootstrapTab(host)).toBe(tab)
			expect(tab.panel?.id).toBe('first-pane')
			tab.show()
			expect(tab.active).toBe(true)
			expect(hooks.count).toBe(2)
			for (const [event] of hooks.calls) {
				expect(Object.hasOwn(event, 'relatedTarget')).toBe(true)
				expect(Reflect.get(event, 'relatedTarget')).toBeNull()
				expect(Reflect.get(event, 'detail')).toEqual({})
			}
			tab.destroy()
			expect(tab.destroyed).toBe(true)
			expect(tab.element).toBe(host)
			expect(tab.active).toBe(false)
			host.dispatchEvent(new Event('show.bs.tab'))
			const key = createKeyboardEvent('keydown', { key: 'ArrowRight' })
			host.dispatchEvent(key)
			expect(key.defaultPrevented).toBe(false)
			tab.show()
			tab.destroy()
			expect(hooks.count).toBe(2)
			expect(fixture.element.outerHTML).toBe(fixture.markup)
			const replacement = createBootstrapTab(host)
			expect(replacement).not.toBe(tab)
			replacement.destroy()
		} finally {
			tab.destroy()
			fixture.element.remove()
		}
	})

	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<nav class="nav"><button id="configured" class="nav-link active" data-bs-toggle="tab" data-bs-target="#configured-pane">Tab</button></nav><div id="configured-pane" class="tab-pane active">Panel</div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			const automatic = createBootstrapTab(host)
			const configured = createBootstrapTab(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapTab(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.tab'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapTabPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
