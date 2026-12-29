import type { OracleStep, TranscriptCheckpoint } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapCollapsePlugin,
	VeneerRegistry,
	createBootstrapCollapse,
	createVeneer,
} from '@src/browser'
import { render, sendProtocol } from '@orkestrel/test/browser'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import { readDepartures } from '../../../setup.js'
import {
	DepartureLedger,
	COLLAPSE_ORACLE_SCENARIOS,
	buildAccordion,
	buildCollapse,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../../setupBrowser.js'
import { describe, expect, it } from 'vitest'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapCollapse')

describe('Collapse oracle', () => {
	it('exposes the collapse hold used by parent cleanup', async () => {
		const fixture = buildCollapse()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('.collapse'))
		const collapse = createBootstrapCollapse(host, { toggle: false })
		try {
			const hold = requireValue(collapse.hold)
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			collapse.show()
			await waitForCondition('exported hold panel opens', () => collapse.phase === 'shown')
			expect(host.classList.contains('show')).toBe(true)
			collapse.dispose()
			expect(collapse.hold).toBe(hold)
			expect(host.className).toBe('collapse')
			expect(host.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			collapse.dispose()
			fixture.element.remove()
		}
	})

	it.each(COLLAPSE_ORACLE_SCENARIOS)(
		'matches $name through the collapse data API',
		async (scenario) => {
			const root = render(scenario.markup)
			root.id = 'fixture'
			root.style.width = '600px'
			const oracle = await createOracle({ plugin: 'Collapse', markup: root.outerHTML })
			document.body.append(root)
			const scope = createVeneer(root, { plugins: [createBootstrapCollapsePlugin()] })
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			try {
				for (const container of [
					requireValue(oracle.root.querySelector<HTMLElement>('#fixture')),
					root,
				]) {
					const realm = requireValue(container.ownerDocument.defaultView)
					const errors = createRecorder<readonly [ErrorEvent]>()
					realm.addEventListener('error', errors.handler)
					try {
						transcripts.push(
							await recordTranscript(container, async (checkpoint) => {
								for (const [index, step] of scenario.steps.entries()) {
									const prevented: boolean[] = []
									for (const selector of step.clicks) {
										const trigger = requireValue(container.querySelector(selector))
										const click = new realm.MouseEvent('click', { bubbles: true, cancelable: true })
										trigger.dispatchEvent(click)
										prevented.push(click.defaultPrevented)
									}
									checkpoint(`${index}:pending`, [
										{ path: '$', property: 'prevented', value: JSON.stringify(prevented) },
									])
									await waitForCondition(
										'all collapse targets settle',
										() => !container.querySelector('.collapsing'),
									)
									checkpoint(`${index}:settled`, [
										{ path: '$', property: 'errors', value: String(errors.count) },
									])
									expect(
										Array.from(container.querySelectorAll('.show'), (panel) => panel.id),
									).toEqual(step.shown)
								}
							}),
						)
						expect(errors.count).toBe(0)
					} finally {
						realm.removeEventListener('error', errors.handler)
					}
				}
				expect(
					ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
				).toEqual({ differences: [], unused: [] })
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('matches typed parent selection without sibling parent attributes', async () => {
		const root = render(
			'<div class="my-collapse"><div class="item"><a data-bs-toggle="collapse" href="#">Toggle item 1</a><div id="collapse1" class="collapse show">Lorem ipsum 1</div></div><div class="item"><a id="triggerCollapse2" data-bs-toggle="collapse" href="#">Toggle item 2</a><div id="collapse2" class="collapse">Lorem ipsum 2</div></div></div>',
		)
		root.id = 'fixture'
		root.style.width = '600px'
		const oracle = await createOracle({ plugin: 'Collapse', markup: root.outerHTML })
		document.body.append(root)
		const parent = requireValue(root.querySelector<HTMLElement>('.my-collapse'))
		const owners = Array.from(root.querySelectorAll<HTMLElement>('.collapse'), (panel) =>
			createBootstrapCollapse(panel, { parent, toggle: false }),
		)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		try {
			for (const panel of expectedRoot.querySelectorAll('.collapse'))
				oracle.construct(panel, 'Collapse', {
					parent: requireValue(expectedRoot.querySelector('.my-collapse')),
					toggle: false,
				})
			const expected = await runSteps({ ...oracle, root: expectedRoot }, [
				{ action: 'call', selector: '#collapse2', method: 'show', until: 'shown.bs.collapse' },
			])
			const actual = await runSteps(
				{
					root,
					call() {
						requireValue(owners[1]).show()
					},
				},
				[{ action: 'call', selector: '#collapse2', method: 'show', until: 'shown.bs.collapse' }],
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const container of [expectedRoot, root]) {
				expect(requireValue(container.querySelector('#collapse1')).className).toBe('collapse')
				expect(requireValue(container.querySelector('#collapse2')).className).toBe('collapse show')
			}
		} finally {
			for (const owner of owners) owner.dispose()
			oracle.destroy()
			root.remove()
		}
	})
	it('matches settled show and hide guards without events or writes', async () => {
		const fixture = buildCollapse()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const collapse = createBootstrapCollapse(
			requireValue(fixture.element.querySelector<HTMLElement>('#panel')),
			{ toggle: false },
		)
		try {
			oracle.construct(requireValue(expectedRoot.querySelector('#panel')), 'Collapse', {
				toggle: false,
			})
			const steps: readonly OracleStep[] = [
				{ action: 'call', selector: '#panel', method: 'hide' },
				{ action: 'call', selector: '#panel', method: 'show', until: 'shown.bs.collapse' },
				{ action: 'call', selector: '#panel', method: 'show' },
				{ action: 'call', selector: '#panel', method: 'hide', until: 'hidden.bs.collapse' },
				{ action: 'call', selector: '#panel', method: 'hide' },
			]
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps(
				{
					root: fixture.element,
					call(_element, method) {
						if (method === 'show') collapse.show()
						else collapse.hide()
					},
				},
				steps,
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const transcript of [expected, actual])
				for (const index of [0, 2, 4])
					expect(
						requireValue(transcript[index]).results.filter((reading) =>
							/^(events|writes)\[/u.test(reading.property),
						),
					).toEqual([])
		} finally {
			collapse.dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('matches a parentless show beside a settled open panel', async () => {
		const root = render(
			'<div class="card" id="accordion1"><div id="collapse1" class="collapse"></div></div><div class="card" id="accordion2"><div id="collapse2" class="collapse show"></div></div>',
		)
		root.id = 'fixture'
		root.style.width = '600px'
		const oracle = await createOracle({ plugin: 'Collapse', markup: root.outerHTML })
		document.body.append(root)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const collapse = createBootstrapCollapse(
			requireValue(root.querySelector<HTMLElement>('#collapse1')),
			{
				toggle: false,
			},
		)
		try {
			oracle.construct(requireValue(expectedRoot.querySelector('#collapse1')), 'Collapse', {
				toggle: false,
			})
			const expected = await runSteps({ ...oracle, root: expectedRoot }, [
				{ action: 'call', selector: '#collapse1', method: 'show', until: 'shown.bs.collapse' },
			])
			const actual = await runSteps(
				{
					root,
					call() {
						collapse.show()
					},
				},
				[{ action: 'call', selector: '#collapse1', method: 'show', until: 'shown.bs.collapse' }],
			)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const container of [expectedRoot, root])
				expect(Array.from(container.querySelectorAll('.show'), (panel) => panel.id)).toEqual([
					'collapse1',
					'collapse2',
				])
		} finally {
			collapse.dispose()
			oracle.destroy()
			root.remove()
		}
	})
	it('serves a disabled collapse toggle as Bootstrap does', async () => {
		const fixture = buildCollapse()
		const trigger = requireValue(fixture.element.querySelector<HTMLElement>('a'))
		trigger.classList.add('disabled')
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const scope = createVeneer(fixture.element, { plugins: [createBootstrapCollapsePlugin()] })
		try {
			for (const container of [oracle.root, fixture.element]) {
				const toggle = requireValue(container.querySelector<HTMLElement>('a'))
				const click = new MouseEvent('click', { bubbles: true, cancelable: true })
				toggle.dispatchEvent(click)
				expect(click.defaultPrevented).toBe(true)
			}
			await waitForCondition('both disabled collapse toggles expand', () =>
				Boolean(
					fixture.element.querySelector('#panel.show') && oracle.root.querySelector('#panel.show'),
				),
			)
			expect(fixture.element.querySelector('#panel')?.classList.contains('show')).toBe(true)
			expect(oracle.root.querySelector('#panel')?.classList.contains('show')).toBe(true)
		} finally {
			scope.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('restores horizontal width when destroyed during expansion', async () => {
		const fixture = buildCollapse(true)
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const expected = requireValue(oracle.root.querySelector<HTMLElement>('#panel'))
		const collapse = createBootstrapCollapse(host, { toggle: false })
		const errors = createRecorder<readonly [string]>()
		oracle.window.addEventListener('error', (event) => {
			errors.handler(event.message)
			event.preventDefault()
		})
		try {
			oracle.construct(expected, 'Collapse', { toggle: false }).call('show')
			collapse.show()
			expect(expected.style.width).toBe('240px')
			expect(host.style.width).toBe(expected.style.width)
			oracle.call(expected, 'dispose')
			collapse.dispose()
			expect(host.style.width).toBe('')
			expect(expected.style.width).toBe('240px')
			expect(
				ledger.compare(
					[
						{
							label: 'horizontal-collapse-destroy',
							results: [{ path: 'panel', property: 'width', value: expected.style.width }],
						},
					],
					[
						{
							label: 'horizontal-collapse-destroy',
							results: [{ path: 'panel', property: 'width', value: host.style.width || undefined }],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'horizontal-collapse-destroy'),
				),
			).toEqual({ differences: [], unused: [] })
			await waitForDelay(400)
			expect(host.style.width).toBe('')
			expect(expected.style.width).toBe('240px')
			expect(errors.count).toBe(1)
		} finally {
			collapse.dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each([false, true])(
		'keeps a counted shared trigger until the last destroy, reverse %s',
		(reverse) => {
			const root = render(
				'<button data-bs-toggle="collapse" data-bs-target=".shared">Both</button><div id="one" class="collapse shared"></div><div id="two" class="collapse shared"></div>',
			)
			document.body.append(root)
			const trigger = requireValue(root.querySelector('button'))
			const first = createBootstrapCollapse(requireValue(root.querySelector<HTMLElement>('#one')), {
				toggle: false,
			})
			const second = createBootstrapCollapse(
				requireValue(root.querySelector<HTMLElement>('#two')),
				{
					toggle: false,
				},
			)
			try {
				const owners = reverse ? [second, first] : [first, second]
				owners[0]?.dispose()
				expect(trigger.getAttribute('aria-expanded')).toBe('false')
				expect(trigger.classList.contains('collapsed')).toBe(true)
				owners[1]?.dispose()
				expect(trigger.hasAttribute('aria-expanded')).toBe(false)
				expect(trigger.classList.contains('collapsed')).toBe(false)
			} finally {
				first.dispose()
				second.dispose()
				root.remove()
			}
		},
	)
	it.each(['anchor-child', 'area', 'span-child', 'empty-anchor', 'anchor-span'] as const)(
		'pins collapse prevention for %s',
		async (shape) => {
			const root = render(
				'<div id="toggle" data-bs-toggle="collapse" data-bs-target="#prevent-panel"><a href="#"><span>Open</span></a></div><area href="#" data-bs-toggle="collapse" data-bs-target="#prevent-panel"><a id="empty" href="#missing" data-bs-toggle="collapse">Missing</a><a data-bs-toggle="collapse" href="#prevent-panel"><span id="anchor-span">Open panel</span></a><div id="prevent-panel" class="collapse"></div>',
			)
			const oracle = await createOracle({ plugin: 'Collapse', markup: root.innerHTML })
			const scope = createVeneer(root, { plugins: [createBootstrapCollapsePlugin()] })
			const readings: boolean[] = []
			try {
				for (const container of [oracle.root, root]) {
					const target = requireValue(
						container.querySelector<HTMLElement>(
							shape === 'anchor-child'
								? '#toggle a'
								: shape === 'area'
									? 'area'
									: shape === 'span-child'
										? 'span'
										: shape === 'anchor-span'
											? '#anchor-span'
											: '#empty',
						),
					)
					const event = new MouseEvent('click', { bubbles: true, cancelable: true })
					target.dispatchEvent(event)
					readings.push(event.defaultPrevented)
				}
				expect(readings[1]).toBe(readings[0])
				expect(readings[0]).toBe(
					shape === 'anchor-child' || shape === 'empty-anchor' || shape === 'anchor-span',
				)
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('keeps counted accordion sibling triggers equal to Bootstrap when the middle owner is destroyed', async () => {
		const fixture = buildAccordion()
		const parent = requireValue(fixture.element.querySelector('#accordion'))
		parent.insertAdjacentHTML(
			'beforeend',
			'<button data-bs-toggle="collapse" data-bs-target="#third">Third</button><div id="third" class="collapse" data-bs-parent="#accordion" data-bs-toggle="false"></div>',
		)
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const owners = ['#first', '#second', '#third'].map((selector) =>
			createBootstrapCollapse(requireValue(fixture.element.querySelector<HTMLElement>(selector)), {
				toggle: false,
			}),
		)
		try {
			for (const selector of ['#first', '#second', '#third'])
				oracle.construct(requireValue(oracle.root.querySelector(selector)), 'Collapse', {
					toggle: false,
				})
			oracle.call(requireValue(oracle.root.querySelector('#third')), 'show')
			owners[2]?.show()
			await waitForCondition(
				'third accordion panel shown in both realms',
				() =>
					requireValue(owners[2]).phase === 'shown' &&
					requireValue(oracle.root.querySelector('#third')).classList.contains('show'),
			)
			owners[1]?.dispose()
			oracle.call(requireValue(oracle.root.querySelector('#second')), 'dispose')
			expect(
				Array.from(fixture.element.querySelectorAll('button'), (element) => [
					element.className,
					element.getAttribute('aria-expanded'),
				]),
			).toEqual(
				Array.from(oracle.root.querySelectorAll('button'), (element) => [
					element.className,
					element.getAttribute('aria-expanded'),
				]),
			)
		} finally {
			for (const owner of owners) owner.dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each([false, true])(
		'stops writes after a sibling callback destroys the opener, sibling only %s',
		(siblingOnly) => {
			const fixture = buildAccordion()
			document.body.append(fixture.element)
			const first = requireValue(fixture.element.querySelector<HTMLElement>('#first'))
			const second = requireValue(fixture.element.querySelector<HTMLElement>('#second'))
			const sibling = createBootstrapCollapse(first, { toggle: false })
			const opener = createBootstrapCollapse(second, { toggle: false })
			const observer = new MutationObserver(() => undefined)
			observer.observe(second, { attributes: true })
			first.addEventListener('hide.bs.collapse', () => {
				if (siblingOnly) sibling.dispose()
				else opener.dispose()
				observer.takeRecords()
			})
			try {
				opener.show()
				expect(opener.isDisposed()).toBe(!siblingOnly)
				expect(observer.takeRecords().length > 0).toBe(siblingOnly)
				expect(second.className).toBe(siblingOnly ? 'collapsing' : 'collapse')
				expect(second.style.height).toBe(siblingOnly ? `${second.scrollHeight}px` : '')
				expect(
					fixture.element
						.querySelector('[data-bs-target="#second"]')
						?.getAttribute('aria-expanded'),
				).toBe(String(siblingOnly))
			} finally {
				observer.disconnect()
				opener.dispose()
				sibling.dispose()
				fixture.element.remove()
			}
		},
	)
	it('matches creation with toggle false before any method changes the panel', async () => {
		const fixture = buildCollapse()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		try {
			const expected = await recordTranscript(expectedRoot, (checkpoint) => {
				oracle.call(requireValue(expectedRoot.querySelector('#panel')), 'hide')
				checkpoint('collapse-create')
			})
			const actual = await recordTranscript(fixture.element, (checkpoint) => {
				createBootstrapCollapse(host, { toggle: false })
				checkpoint('collapse-create')
			})
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(host.className).toBe('collapse')
		} finally {
			createBootstrapCollapse(host, { toggle: false }).dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each(['0', '', 'null', 'false', 'true'])(
		'matches the markup toggle %s as a creation transcript, opening only for true',
		async (value) => {
			const fixture = buildCollapse()
			requireValue(fixture.element.querySelector('#panel')).setAttribute('data-bs-toggle', value)
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
			const teardown = createTeardown()
			try {
				const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
					oracle.construct(requireValue(expectedRoot.querySelector('#panel')), 'Collapse')
					checkpoint(`collapse-toggle:${value}:created`)
					await waitForDelay(400)
					checkpoint(`collapse-toggle:${value}:settled`)
				})
				const actual = await recordTranscript(fixture.element, async (checkpoint) => {
					const collapse = createBootstrapCollapse(host)
					teardown.add(() => collapse.dispose())
					checkpoint(`collapse-toggle:${value}:created`)
					await waitForDelay(400)
					checkpoint(`collapse-toggle:${value}:settled`)
				})
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				// Control: the markup alone decides whether the panel opens, in Bootstrap and in Veneer.
				expect(host.classList.contains('show')).toBe(value === 'true')
				expect(requireValue(expectedRoot.querySelector('#panel')).classList.contains('show')).toBe(
					value === 'true',
				)
			} finally {
				await teardown.destroy()
				fixture.element.remove()
				oracle.destroy()
			}
		},
	)
	it('compares destruction during a pending expansion with a bounded no-write window', async () => {
		const fixture = buildCollapse()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const collapse = createBootstrapCollapse(host, { toggle: false })
		const errors = createRecorder<readonly [string]>()
		oracle.window.addEventListener('error', (event) => {
			errors.handler(event.message)
			event.preventDefault()
		})
		try {
			oracle.call(requireValue(expectedRoot.querySelector('#panel')), 'hide')
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				const panel = requireValue(expectedRoot.querySelector('#panel'))
				oracle.call(panel, 'show')
				checkpoint('collapse-pending')
				oracle.call(panel, 'dispose')
				checkpoint('collapse-destroy')
				await waitForDelay(400)
				checkpoint('collapse-destroyed')
			})
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				collapse.show()
				checkpoint('collapse-pending')
				collapse.dispose()
				checkpoint('collapse-destroy')
				await waitForDelay(400)
				checkpoint('collapse-destroyed')
			})
			const rows = ledger.rows.filter((row) => row.scenario.startsWith('collapse'))
			expect(rows).toHaveLength(18)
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
						rows.map((candidate) => (candidate === row ? { ...row, engine: 'wrong' } : candidate)),
					).differences.length,
				).toBeGreaterThan(0)
			}
			expect(
				ledger.compare(expected, actual, [
					...rows,
					{ ...requireValue(rows[0]), scenario: 'planted' },
				]).unused,
			).toHaveLength(1)
			expect(errors.count).toBe(1)
		} finally {
			collapse.dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each([false, true])(
		'matches nested accordion selection with sibling hide veto %s',
		async (veto) => {
			const fixture = buildAccordion()
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
			document.body.append(fixture.element)
			const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			try {
				const vetoed = veto ? [expectedRoot, fixture.element] : []
				for (const root of vetoed)
					requireValue(root.querySelector('#first')).addEventListener('hide.bs.collapse', (event) =>
						event.preventDefault(),
					)
				const expected = await runSteps({ ...oracle, root: expectedRoot }, [
					{ action: 'click', selector: '[data-bs-target="#second"]', until: 'shown.bs.collapse' },
				])
				const actual = await runSteps({ ...oracle, root: fixture.element }, [
					{ action: 'click', selector: '[data-bs-target="#second"]', until: 'shown.bs.collapse' },
				])
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(fixture.element.querySelector('#nested')?.className).toBe('collapse show')
				expect(fixture.element.querySelector('#first')?.classList.contains('show')).toBe(veto)
			} finally {
				engine.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)

	it.each([
		['closing', 'collapse show'],
		['opening', 'collapse'],
	])(
		'keeps a nested panel open when a sibling opens while its container is %s',
		async (_motion, classes) => {
			const fixture = buildAccordion()
			requireValue(fixture.element.querySelector('#first')).className = classes
			document.body.append(fixture.element)
			const [container, sibling] = ['#first', '#second'].map((selector) =>
				createBootstrapCollapse(
					requireValue(fixture.element.querySelector<HTMLElement>(selector)),
					{ toggle: false },
				),
			)
			const nested = requireValue(fixture.element.querySelector<HTMLElement>('#nested'))
			try {
				container?.toggle()
				sibling?.show()
				await waitForCondition('sibling opened', () => sibling?.phase === 'shown')
				expect(nested.className).toBe('collapse show')
			} finally {
				container?.dispose()
				sibling?.dispose()
				fixture.element.remove()
			}
		},
	)

	it.each([false, true])(
		'matches a prevented show through the data API with default toggle %s',
		async (defaultToggle) => {
			const fixture = buildCollapse()
			requireValue(fixture.element.querySelector('#panel')).toggleAttribute(
				'data-bs-toggle',
				!defaultToggle,
			)
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			try {
				for (const root of [expectedRoot, fixture.element])
					root.addEventListener('show.bs.collapse', (event) => event.preventDefault())
				const expected = await runSteps({ ...oracle, root: expectedRoot }, [
					{ action: 'click', selector: 'a' },
				])
				const actual = await runSteps({ ...oracle, root: fixture.element }, [
					{ action: 'click', selector: 'a' },
				])
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(actual[0]?.results).toContainEqual({
					path: '$/div[1]/div[1]',
					property: 'events[0].defaultPrevented',
					value: 'true',
				})
			} finally {
				engine.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)

	it('matches two clicks before transition completion', async () => {
		const fixture = buildCollapse()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		try {
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				const trigger = requireValue(expectedRoot.querySelector<HTMLElement>('a'))
				trigger.focus()
				trigger.click()
				trigger.click()
				checkpoint('pending')
				await waitForCondition(
					'collapse expansion completed',
					() =>
						!requireValue(trigger.parentElement?.querySelector('#panel')).classList.contains(
							'collapsing',
						),
				)
				checkpoint('settled')
			})
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				const trigger = requireValue(fixture.element.querySelector<HTMLElement>('a'))
				trigger.focus()
				trigger.click()
				trigger.click()
				checkpoint('pending')
				await waitForCondition(
					'collapse expansion completed',
					() =>
						!requireValue(trigger.parentElement?.querySelector('#panel')).classList.contains(
							'collapsing',
						),
				)
				checkpoint('settled')
			})
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each([
		['vertical data API', false, '', 'click'],
		['vertical methods', false, '', 'call'],
		['horizontal', true, '', 'click'],
		['padded parent', false, 'padding:13px', 'click'],
		['flex parent', false, 'display:flex;width:350px', 'click'],
	] as const)(
		'matches %s including measured inline writes',
		async (_name, horizontal, parent, action) => {
			const fixture = buildCollapse(horizontal, parent)
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
			document.body.append(fixture.element)
			const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
			try {
				const steps: readonly OracleStep[] =
					action === 'click'
						? [
								{ action, selector: 'a', until: 'shown.bs.collapse' },
								{ action, selector: 'a', until: 'hidden.bs.collapse' },
							]
						: [
								{ action, selector: '#panel', method: 'show', until: 'shown.bs.collapse' },
								{ action, selector: '#panel', method: 'hide', until: 'hidden.bs.collapse' },
							]
				const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
				expectedRoot.focus()
				const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
				fixture.element.focus()
				const actual = await runSteps(
					{
						root: fixture.element,
						call(element, method) {
							if (!(element instanceof HTMLElement)) throw new Error('Missing panel')
							const collapse = createBootstrapCollapse(element, { toggle: false })
							if (method === 'show') collapse.show()
							else collapse.hide()
						},
					},
					steps,
				)
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(
					expected[0]?.results.some(
						(reading) =>
							reading.property.endsWith('.style.after') &&
							reading.value?.includes(horizontal ? '240px' : '48px'),
					),
				).toBe(true)
			} finally {
				engine.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)

	it('matches show and hide inside a bounded window under emulated reduced motion', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
		})
		const fixture = buildCollapse()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		try {
			// Control: the emulation reached both realms, so a collapsing panel computes no transition in each.
			for (const realm of [document, oracle.document]) {
				const probe = realm.createElement('div')
				probe.className = 'collapsing'
				realm.body.append(probe)
				expect(requireValue(realm.defaultView).getComputedStyle(probe).transitionDuration).toBe(
					'0s',
				)
				probe.remove()
			}
			// The animated transition lasts 350 ms, so a settled panel inside 120 ms is the reduced reading.
			const steps: readonly OracleStep[] = [
				{ action: 'click', selector: 'a' },
				{ action: 'call', selector: '#panel', method: 'bound' },
				{ action: 'click', selector: 'a' },
				{ action: 'call', selector: '#panel', method: 'bound' },
			]
			const expected = await runSteps({ root: expectedRoot, call: () => waitForDelay(120) }, steps)
			const actual = await runSteps({ root: fixture.element, call: () => waitForDelay(120) }, steps)
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const transcript of [expected, actual])
				for (const [index, classes] of [
					[0, '["collapsing"]'],
					[1, '["collapse","show"]'],
					[3, '["collapse"]'],
				] as const)
					expect(transcript[index]?.results).toContainEqual({
						path: '$/div[1]/div[1]',
						property: 'class',
						value: classes,
					})
		} finally {
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		}
	})

	it('keeps toggle false, projects options, binds hooks, and releases a destroyed lifetime', async () => {
		const fixture = buildCollapse()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const hooks = createRecorder<readonly [Event]>()
		const collapse = createBootstrapCollapse(host, { toggle: false, on: { show: hooks.handler } })
		try {
			expect(collapse.isShown()).toBe(false)
			expect(collapse.phase).toBe('hidden')
			expect(createBootstrapCollapse(host)).toBe(collapse)
			const complete = waitForEvent<readonly [Event]>((listener) => {
				host.addEventListener('shown.bs.collapse', listener)
				return () => host.removeEventListener('shown.bs.collapse', listener)
			}, 'expanded panel')
			collapse.show()
			expect(collapse.phase).toBe('showing')
			expect(collapse.isShown()).toBe(true)
			await complete
			expect(collapse.phase).toBe('shown')
			expect(hooks.count).toBe(1)
			collapse.dispose()
			expect(collapse.isDisposed()).toBe(true)
			host.dispatchEvent(new Event('show.bs.collapse'))
			expect(hooks.count).toBe(1)
			collapse.show()
			collapse.hide()
			collapse.toggle()
			collapse.dispose()
			expect(host.className).toBe('collapse')
			const replacement = createBootstrapCollapse(host, { toggle: false })
			expect(replacement).not.toBe(collapse)
			replacement.dispose()
		} finally {
			collapse.dispose()
			fixture.element.remove()
		}
	})

	it('prevents show, ignores a second request, and observes a bounded no-write window after destroy', async () => {
		const fixture = buildCollapse()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const veto = new AbortController()
		host.addEventListener('show.bs.collapse', (event) => event.preventDefault(), {
			signal: veto.signal,
		})
		const collapse = createBootstrapCollapse(host, { toggle: false })
		try {
			expect(host.getAttribute('style')).toBeNull()
			collapse.show()
			expect(collapse.phase).toBe('hidden')
			veto.abort()
			const events = createRecorder<readonly [Event]>()
			host.addEventListener('show.bs.collapse', events.handler)
			collapse.show()
			collapse.toggle()
			expect(events.count).toBe(1)
			expect(collapse.phase).toBe('showing')
			collapse.dispose()
			expect(host.style.height).toBe('')
			await waitForDelay(400)
			expect(host.className).toBe('collapse')
			expect(host.style.height).toBe('')
		} finally {
			veto.abort()
			collapse.dispose()
			fixture.element.remove()
		}
	})

	it('opens a searchable panel at once on its own match, with its events and its trigger, and seals it after a close', async () => {
		const fixture = buildCollapse()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const trigger = requireValue(fixture.element.querySelector('a'))
		const collapse = createBootstrapCollapse(host, { toggle: false, searchable: true })
		const heard = createRecorder<readonly [Event]>()
		for (const name of ['show', 'shown', 'hide', 'hidden'])
			host.addEventListener(`${name}.bs.collapse`, heard.handler)
		try {
			expect(host.getAttribute('hidden')).toBe('until-found')
			// A match of a panel inside this one bubbles through it.
			requireValue(host.firstElementChild).dispatchEvent(
				new Event('beforematch', { bubbles: true }),
			)
			expect([collapse.phase, heard.count]).toEqual(['hidden', 0])
			host.dispatchEvent(new Event('beforematch', { bubbles: true }))
			expect([collapse.phase, host.className, host.style.height]).toEqual([
				'shown',
				'collapse show',
				'',
			])
			// The browser drops the attribute after the event, so the panel reports its opening later.
			expect(host.getAttribute('hidden')).toBe('until-found')
			await waitForCondition('the panel reports its opening', () => heard.count === 2)
			expect(heard.calls.map(([event]) => event.type)).toEqual([
				'show.bs.collapse',
				'shown.bs.collapse',
			])
			expect(host.hasAttribute('hidden')).toBe(false)
			expect(host.getBoundingClientRect().height).toBe(48)
			expect(trigger.getAttribute('aria-expanded')).toBe('true')
			collapse.hide()
			expect(host.hasAttribute('hidden')).toBe(false)
			await waitForCondition('the panel closes', () => heard.count === 4)
			expect(host.getAttribute('hidden')).toBe('until-found')
			expect(trigger.getAttribute('aria-expanded')).toBe('false')
			// The transition measures the panel, so it opens from a press at its full height.
			collapse.show()
			expect(host.style.height).toBe('48px')
			await waitForCondition('the panel opens', () => heard.count === 6)
			collapse.dispose()
			expect(host.hasAttribute('hidden')).toBe(false)
			host.dispatchEvent(new Event('beforematch', { bubbles: true }))
			expect([host.className, heard.count]).toEqual(['collapse', 6])
		} finally {
			collapse.dispose()
			fixture.element.remove()
		}
	})

	it('leaves the hidden attribute and a match alone without the searchable option', () => {
		const fixture = buildCollapse()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const collapse = createBootstrapCollapse(host, { toggle: false })
		try {
			expect(host.hasAttribute('hidden')).toBe(false)
			host.dispatchEvent(new Event('beforematch', { bubbles: true }))
			expect(collapse.phase).toBe('hidden')
		} finally {
			collapse.dispose()
			fixture.element.remove()
		}
	})

	it('rejects a transient dimension mutation even when the final state agrees', async () => {
		const fixture = buildCollapse()
		const expected = await recordTranscript(fixture.element, (checkpoint) => checkpoint('control'))
		const actual = await recordTranscript(fixture.element, (checkpoint) => {
			const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
			host.style.height = '1px'
			host.removeAttribute('style')
			checkpoint('control')
		})
		expect(ledger.compare(expected, actual, []).differences.length).toBeGreaterThan(0)
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<button data-bs-toggle="collapse" data-bs-target="#configured">Expand</button><div id="configured" class="collapse">Details</div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			requireValue(root.querySelector<HTMLElement>('button')).click()
			const automatic = createBootstrapCollapse(host)
			const configured = createBootstrapCollapse(host, {
				toggle: false,
				on: { show: first.handler },
			})
			expect(automatic.isDisposed()).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapCollapse(host, { on: { show: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('show.bs.collapse'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapCollapsePlugin(), host)?.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('opens a closed panel and closes an open one at a factory call without the toggle option', () => {
		const fixture = buildCollapse()
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		host.removeAttribute('data-bs-toggle')
		document.body.append(fixture.element)
		try {
			for (const [name, options, phase] of [
				['collapse', {}, 'showing'],
				['collapse show', {}, 'hiding'],
				['collapse', { toggle: false }, 'hidden'],
				['collapse show', { toggle: false }, 'shown'],
			] as const) {
				host.className = name
				const collapse = createBootstrapCollapse(host, options)
				expect(collapse.phase).toBe(phase)
				collapse.dispose()
			}
		} finally {
			fixture.element.remove()
		}
	})

	it.each([
		{ shape: 'padding of one child', parent: '', panel: '', content: 'pt-3', jumps: false },
		{
			shape: 'a gap of the parent',
			parent: 'd-flex flex-column gap-3',
			panel: '',
			content: '',
			jumps: true,
		},
		{ shape: 'a margin on the content', parent: '', panel: '', content: 'mt-3', jumps: true },
		{ shape: 'a border on the panel', parent: '', panel: 'border', content: '', jumps: true },
		{ shape: 'a padding on the panel', parent: '', panel: 'p-3', content: '', jumps: true },
		{ shape: 'card on the panel', parent: '', panel: 'card', content: '', jumps: true },
	])(
		'moves the content after a panel at an end of its motion with $shape: $jumps',
		async ({ parent, panel, content, jumps }) => {
			const root = render(
				`<div class="${parent}"><button type="button">Rates</button><div id="motion" class="collapse ${panel}"><div class="${content}"><div style="height: 48px">Kiel</div></div></div><div id="after">After</div></div>`,
			)
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('#motion'))
			const after = requireValue(root.querySelector('#after'))
			const collapse = createBootstrapCollapse(host, { toggle: false })
			const gaps: number[] = []
			try {
				for (const [start, ends] of [
					['show', 'shown'],
					['hide', 'hidden'],
				] as const) {
					const before = after.getBoundingClientRect().top
					collapse[start]()
					// The height of a card replaces the start height of the motion, so its opening holds no animation.
					const motions = host.getAnimations()
					for (const motion of motions) {
						motion.pause()
						motion.currentTime = 0
					}
					gaps.push(after.getBoundingClientRect().top - before)
					for (const motion of motions)
						motion.currentTime = Number(motion.effect?.getTiming().duration) - 0.001
					const last = after.getBoundingClientRect().top
					for (const motion of motions) motion.finish()
					await waitForCondition('the motion ends', () => collapse.phase === ends)
					gaps.push(after.getBoundingClientRect().top - last)
				}
				expect(gaps.some((gap) => Math.abs(gap) > 1)).toBe(jumps)
			} finally {
				collapse.dispose()
				root.remove()
			}
		},
	)

	it.each([
		{ row: 'd-flex', drops: false },
		{ row: 'd-flex flex-wrap', drops: true },
	])(
		'drops a collapse-horizontal panel under its button as it grows in a "$row" row: $drops',
		({ row, drops }) => {
			const root = render(
				`<div class="${row}" style="width: 300px"><button type="button" style="width: 120px">Rates</button><div class="collapse collapse-horizontal"><div class="text-nowrap" style="width: 240px">Kiel to Oslo</div></div></div>`,
			)
			document.body.append(root)
			const button = requireValue(root.querySelector('button'))
			const host = requireValue(root.querySelector<HTMLElement>('.collapse'))
			const collapse = createBootstrapCollapse(host, { toggle: false })
			try {
				collapse.show()
				const motion = requireValue(host.getAnimations()[0])
				motion.pause()
				const readings = [0, Number(motion.effect?.getTiming().duration) - 0.001].map((time) => {
					motion.currentTime = time
					return host.getBoundingClientRect().top >= button.getBoundingClientRect().bottom
				})
				expect(readings).toEqual([false, drops])
			} finally {
				collapse.dispose()
				root.remove()
			}
		},
	)

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
