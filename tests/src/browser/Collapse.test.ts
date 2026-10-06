import type { OracleStep } from '../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createCollapsePlugin,
	Registry,
	createCollapse,
	createVeneer,
	COLLAPSE_EVENTS,
} from '@src/browser'
import { render } from '@orkestrel/test/browser'
import {
	createRecorder,
	requireValue,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import { readDepartures } from '../../setup.js'
import {
	DepartureLedger,
	buildAccordion,
	buildCollapse,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'
import { cdp } from 'vitest/browser'
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

describe('Collapse oracle', () => {
	it('records the intrinsic expansion and refuses calls during its transition', async () => {
		const fixture = buildCollapse()
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		requireValue(host.firstElementChild).setAttribute('style', 'height:120px;width:240px')
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedPanel = requireValue(expectedRoot.querySelector<HTMLElement>('#panel'))
		const collapse = createCollapse(host, { toggle: false, intrinsic: true })
		const bootstrap = oracle.construct(expectedPanel, 'Collapse', { toggle: false })
		const transcripts = []
		try {
			for (const panel of [expectedPanel, host]) {
				const opened = waitForEvent<[Event]>(
					(listener) => {
						panel.addEventListener(COLLAPSE_EVENTS.open, listener)
						return () => panel.removeEventListener(COLLAPSE_EVENTS.open, listener)
					},
					'intrinsic panel shown',
					{ budget: 5000 },
				)
				const transcript = await recordTranscript(
					panel === host ? fixture.element : expectedRoot,
					(checkpoint) => {
						if (panel === host) collapse.show()
						else bootstrap.call('show')
						expect(collapse.phase).toBe(panel === host ? 'showing' : 'hidden')
						checkpoint('collapse-intrinsic', [
							{ path: 'panel', property: 'writes[n].height.after', value: panel.style.height },
							...(panel.style.getPropertyValue('interpolate-size')
								? [
										{
											path: 'panel',
											property: 'interpolate-size',
											value: panel.style.getPropertyValue('interpolate-size'),
										},
									]
								: []),
						])
						if (panel === host) {
							collapse.show()
							collapse.hide()
						} else {
							bootstrap.call('show')
							bootstrap.call('hide')
						}
						checkpoint('refused')
					},
				)
				const start = requireValue(transcript[0])
				expect(
					start.readings.some(
						(reading) =>
							reading.property.endsWith('.style.after') &&
							reading.value?.includes('["height","0px",""'),
					),
				).toBe(true)
				expect(
					start.readings.some(
						(reading) =>
							reading.property.endsWith('.style.after') &&
							reading.value?.includes(
								panel === host ? '["height","auto",""' : '["height","120px",""',
							),
					),
				).toBe(true)
				expect(panel.getAnimations().length).toBeGreaterThan(0)
				expect(
					requireValue(transcript[1]).readings.filter((reading) =>
						/^(writes|events)\[/u.test(reading.property),
					),
				).toEqual([])
				transcripts.push([
					{
						label: start.label,
						readings: start.readings.filter((reading) => reading.path === 'panel'),
					},
				])
				await opened
				await new Promise(requestAnimationFrame)
				expect(panel.style.height).toBe('')
				expect(panel.style.getPropertyValue('interpolate-size')).toBe('')
				expect(Math.abs(panel.getBoundingClientRect().height - 120)).toBeLessThan(
					1 / devicePixelRatio,
				)
			}
			const rows = ledger.rows.filter((row) => row.scenario === 'collapse-intrinsic')
			expect(rows).toHaveLength(2)
			expect(
				ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), rows),
			).toEqual({ differences: [], unused: [] })
			for (const row of rows)
				expect(
					ledger.compare(
						requireValue(transcripts[0]),
						requireValue(transcripts[1]),
						rows.filter((candidate) => candidate !== row),
					).differences.length,
				).toBeGreaterThan(0)
		} finally {
			collapse.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each([false, true])(
		'restores the intrinsic transition hold on destroy with prior inline value %s',
		async (prior) => {
			const fixture = buildCollapse()
			const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
			if (prior) host.style.setProperty('interpolate-size', 'numeric-only', 'important')
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const expected = requireValue(oracle.root.querySelector<HTMLElement>('#panel'))
			const collapse = createCollapse(host, { toggle: false, intrinsic: true })
			const opened = createRecorder<readonly [Event]>()
			host.addEventListener(COLLAPSE_EVENTS.open, opened.handler)
			try {
				oracle.construct(expected, 'Collapse', { toggle: false }).call('show')
				collapse.show()
				expect(host.style.getPropertyValue('interpolate-size')).toBe('allow-keywords')
				collapse.destroy()
				expect(host.style.height).toBe('')
				expect(host.style.getPropertyValue('interpolate-size')).toBe(
					expected.style.getPropertyValue('interpolate-size'),
				)
				expect(host.style.getPropertyPriority('interpolate-size')).toBe(prior ? 'important' : '')
				await waitForCondition(
					'oracle expansion completes after engine destruction',
					() => expected.classList.contains('show'),
					{ budget: 5000 },
				)
				expect(opened.count).toBe(0)
				expect(host.className).toBe('collapse')
				expect(host.style.getPropertyValue('interpolate-size')).toBe(prior ? 'numeric-only' : '')
			} finally {
				collapse.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)
	it.each([false, true])(
		'lands an intrinsic padded and bordered panel with reduced motion %s',
		async (reduced) => {
			const fixture = buildCollapse()
			const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
			host.style.cssText = 'padding:8px;border:2px solid'
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const expected = requireValue(oracle.root.querySelector<HTMLElement>('#panel'))
			const collapse = createCollapse(host, { toggle: false, intrinsic: true })
			try {
				await cdp().send('Emulation.setEmulatedMedia', {
					features: [
						{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' },
					],
				})
				oracle.construct(expected, 'Collapse', { toggle: false }).call('show')
				collapse.show()
				expect(host.style.height).toBe('auto')
				expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(reduced)
				expect(host.getAnimations().length > 0).toBe(!reduced)
				await waitForCondition(
					'padded panels shown',
					() => collapse.phase === 'shown' && expected.classList.contains('show'),
					{ budget: 5000 },
				)
				await new Promise(requestAnimationFrame)
				expect(host.style.height).toBe('')
				expect(host.style.getPropertyValue('interpolate-size')).toBe('')
				expect(Math.abs(host.getBoundingClientRect().height - 68)).toBeLessThan(
					1 / devicePixelRatio,
				)
				expect(
					Math.abs(host.getBoundingClientRect().height - expected.getBoundingClientRect().height),
				).toBeLessThan(1 / devicePixelRatio)
				collapse.hide()
				oracle.call(expected, 'hide')
				expect(collapse.phase).toBe('hiding')
				expect(host.style.height).toBe(expected.style.height)
				expect(host.style.getPropertyValue('interpolate-size')).toBe('')
				await waitForCondition(
					'padded panels hidden',
					() => collapse.phase === 'hidden' && !expected.classList.contains('collapsing'),
					{ budget: 5000 },
				)
			} finally {
				await cdp().send('Emulation.setEmulatedMedia', { features: [] })
				collapse.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)
	it('propagates intrinsic to an accordion sibling it creates', async () => {
		const fixture = buildAccordion()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const first = requireValue(fixture.element.querySelector<HTMLElement>('#first'))
		const second = requireValue(fixture.element.querySelector<HTMLElement>('#second'))
		const expectedFirst = requireValue(oracle.root.querySelector<HTMLElement>('#first'))
		const expectedSecond = requireValue(oracle.root.querySelector<HTMLElement>('#second'))
		const collapse = createCollapse(second, { toggle: false, intrinsic: true })
		const registry = new Registry(document)
		try {
			collapse.show()
			oracle.construct(expectedSecond, 'Collapse', { toggle: false }).call('show')
			const sibling = requireValue(registry.component(createCollapsePlugin(), first))
			await waitForCondition(
				'accordion siblings settle',
				() =>
					sibling.phase === 'hidden' &&
					collapse.phase === 'shown' &&
					expectedSecond.classList.contains('show') &&
					!expectedFirst.classList.contains('collapsing'),
				{ budget: 5000 },
			)
			sibling.show()
			oracle.call(expectedFirst, 'show')
			expect(first.style.height).toBe('auto')
			expect(first.style.getPropertyValue('interpolate-size')).toBe('allow-keywords')
			expect(expectedFirst.style.height).toBe('72px')
			await waitForCondition(
				'inherited intrinsic sibling shown',
				() => sibling.phase === 'shown' && expectedFirst.classList.contains('show'),
				{ budget: 5000 },
			)
			await new Promise(requestAnimationFrame)
			expect(first.style.height).toBe('')
			expect(first.style.getPropertyValue('interpolate-size')).toBe('')
			expect(
				Math.abs(
					first.getBoundingClientRect().height - expectedFirst.getBoundingClientRect().height,
				),
			).toBeLessThan(1 / devicePixelRatio)
		} finally {
			registry.component(createCollapsePlugin(), first)?.destroy()
			collapse.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each([false, true])(
		'keeps measured expansion without intrinsic on a vertical panel or with intrinsic horizontally %s',
		async (horizontal) => {
			const fixture = buildCollapse(horizontal)
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
			document.body.append(fixture.element)
			const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const expectedPanel = requireValue(expectedRoot.querySelector<HTMLElement>('#panel'))
			const collapse = createCollapse(host, { toggle: false, intrinsic: horizontal })
			const bootstrap = oracle.construct(expectedPanel, 'Collapse', { toggle: false })
			try {
				const expected = await recordTranscript(expectedRoot, (checkpoint) => {
					bootstrap.call('show')
					checkpoint('measured')
				})
				const actual = await recordTranscript(fixture.element, (checkpoint) => {
					collapse.show()
					checkpoint('measured')
				})
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(host.style[horizontal ? 'width' : 'height']).toBe(horizontal ? '240px' : '48px')
				expect(JSON.stringify(actual)).not.toContain('interpolate-size')
				await waitForCondition(
					'measured controls shown',
					() => collapse.phase === 'shown' && expectedPanel.classList.contains('show'),
					{ budget: 5000 },
				)
			} finally {
				collapse.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)
	it('serves a disabled collapse toggle as Bootstrap does', async () => {
		const fixture = buildCollapse()
		const trigger = requireValue(fixture.element.querySelector<HTMLElement>('a'))
		trigger.classList.add('disabled')
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const scope = createVeneer(fixture.element, { plugins: [createCollapsePlugin()] })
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
		const collapse = createCollapse(host, { toggle: false })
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
			collapse.destroy()
			expect(host.style.width).toBe('')
			expect(expected.style.width).toBe('240px')
			expect(
				ledger.compare(
					[
						{
							label: 'horizontal-collapse-destroy',
							readings: [{ path: 'panel', property: 'width', value: expected.style.width }],
						},
					],
					[
						{
							label: 'horizontal-collapse-destroy',
							readings: [
								{ path: 'panel', property: 'width', value: host.style.width || undefined },
							],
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
			collapse.destroy()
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
			const first = createCollapse(requireValue(root.querySelector<HTMLElement>('#one')), {
				toggle: false,
			})
			const second = createCollapse(requireValue(root.querySelector<HTMLElement>('#two')), {
				toggle: false,
			})
			try {
				const owners = reverse ? [second, first] : [first, second]
				owners[0]?.destroy()
				expect(trigger.getAttribute('aria-expanded')).toBe('false')
				expect(trigger.classList.contains('collapsed')).toBe(true)
				owners[1]?.destroy()
				expect(trigger.hasAttribute('aria-expanded')).toBe(false)
				expect(trigger.classList.contains('collapsed')).toBe(false)
			} finally {
				first.destroy()
				second.destroy()
				root.remove()
			}
		},
	)
	it.each(['anchor-child', 'area', 'span-child', 'empty-anchor'] as const)(
		'pins collapse prevention for %s',
		async (shape) => {
			const root = render(
				'<div id="toggle" data-bs-toggle="collapse" data-bs-target="#prevent-panel"><a href="#"><span>Open</span></a></div><area href="#" data-bs-toggle="collapse" data-bs-target="#prevent-panel"><a id="empty" href="#missing" data-bs-toggle="collapse">Missing</a><div id="prevent-panel" class="collapse"></div>',
			)
			const oracle = await createOracle({ plugin: 'Collapse', markup: root.innerHTML })
			const scope = createVeneer(root, { plugins: [createCollapsePlugin()] })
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
										: '#empty',
						),
					)
					const event = new MouseEvent('click', { bubbles: true, cancelable: true })
					target.dispatchEvent(event)
					readings.push(event.defaultPrevented)
				}
				expect(readings[1]).toBe(readings[0])
				expect(readings[0]).toBe(shape === 'anchor-child' || shape === 'empty-anchor')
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
			createCollapse(requireValue(fixture.element.querySelector<HTMLElement>(selector)), {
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
			owners[1]?.destroy()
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
			for (const owner of owners) owner.destroy()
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
			const sibling = createCollapse(first, { toggle: false })
			const opener = createCollapse(second, { toggle: false })
			const observer = new MutationObserver(() => undefined)
			observer.observe(second, { attributes: true })
			first.addEventListener('hide.bs.collapse', () => {
				if (siblingOnly) sibling.destroy()
				else opener.destroy()
				observer.takeRecords()
			})
			try {
				opener.show()
				expect(opener.destroyed).toBe(!siblingOnly)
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
				opener.destroy()
				sibling.destroy()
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
				createCollapse(host, { toggle: false })
				checkpoint('collapse-create')
			})
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(host.className).toBe('collapse')
		} finally {
			createCollapse(host, { toggle: false }).destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('compares destruction during a pending expansion with a bounded no-write window', async () => {
		const fixture = buildCollapse()
		const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.markup })
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const collapse = createCollapse(host, { toggle: false })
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
				collapse.destroy()
				checkpoint('collapse-destroy')
				await waitForDelay(400)
				checkpoint('collapse-destroyed')
			})
			const rows = ledger.rows.filter(
				(row) =>
					row.scenario.startsWith('collapse') && !row.scenario.startsWith('collapse-intrinsic'),
			)
			expect(rows).toHaveLength(14)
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
			collapse.destroy()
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
				if (veto)
					for (const root of [expectedRoot, fixture.element])
						requireValue(root.querySelector('#first')).addEventListener(
							'hide.bs.collapse',
							(event) => event.preventDefault(),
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

	it.each([false, true])(
		'matches a prevented show through the data API with default toggle %s',
		async (defaultToggle) => {
			const fixture = buildCollapse()
			if (defaultToggle)
				requireValue(fixture.element.querySelector('#panel')).removeAttribute('data-bs-toggle')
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
				expect(actual[0]?.readings).toContainEqual({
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
							const collapse = createCollapse(element, { toggle: false })
							if (method === 'show') collapse.show()
							else collapse.hide()
						},
					},
					steps,
				)
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(
					expected[0]?.readings.some(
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

	it('keeps toggle false, projects options, binds hooks, and releases a destroyed lifetime', async () => {
		const fixture = buildCollapse()
		document.body.append(fixture.element)
		const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
		const hooks = createRecorder<readonly [Event]>()
		const collapse = createCollapse(host, { toggle: false, on: { show: hooks.handler } })
		try {
			expect(collapse.visible).toBe(false)
			expect(collapse.phase).toBe('hidden')
			expect(createCollapse(host)).toBe(collapse)
			const complete = waitForEvent<readonly [Event]>((listener) => {
				host.addEventListener('shown.bs.collapse', listener)
				return () => host.removeEventListener('shown.bs.collapse', listener)
			}, 'expanded panel')
			collapse.show()
			expect(collapse.phase).toBe('showing')
			expect(collapse.visible).toBe(true)
			await complete
			expect(collapse.phase).toBe('shown')
			expect(hooks.count).toBe(1)
			collapse.destroy()
			expect(collapse.destroyed).toBe(true)
			host.dispatchEvent(new Event('show.bs.collapse'))
			expect(hooks.count).toBe(1)
			collapse.show()
			collapse.hide()
			collapse.toggle()
			collapse.destroy()
			expect(host.className).toBe('collapse')
			const replacement = createCollapse(host, { toggle: false })
			expect(replacement).not.toBe(collapse)
			replacement.destroy()
		} finally {
			collapse.destroy()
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
		const collapse = createCollapse(host, { toggle: false })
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
			collapse.destroy()
			expect(host.style.height).toBe('')
			await waitForDelay(400)
			expect(host.className).toBe('collapse')
			expect(host.style.height).toBe('')
		} finally {
			veto.abort()
			collapse.destroy()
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
			const automatic = createCollapse(host)
			const configured = createCollapse(host, { toggle: false, on: { show: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createCollapse(host, { on: { show: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('show.bs.collapse'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new Registry(document).component(createCollapsePlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

it('follows growing content with intrinsic while measured paths keep their endpoint', async () => {
	const readings = []
	for (const growth of [true, false]) {
		for (const backend of ['on', 'off', 'bootstrap']) {
			const fixture = buildCollapse()
			const host = requireValue(fixture.element.querySelector<HTMLElement>('#panel'))
			host.style.transition = 'height 1s linear'
			requireValue(host.firstElementChild).setAttribute('style', 'height:120px;width:240px')
			const oracle = await createOracle({ plugin: 'Collapse', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const panel =
				backend === 'bootstrap'
					? requireValue(oracle.root.querySelector<HTMLElement>('#panel'))
					: host
			const collapse = createCollapse(host, { toggle: false, intrinsic: backend === 'on' })
			try {
				const opened = waitForEvent<[Event]>(
					(listener) => {
						panel.addEventListener(COLLAPSE_EVENTS.open, listener)
						return () => panel.removeEventListener(COLLAPSE_EVENTS.open, listener)
					},
					'collapse completion',
					{ budget: 5000 },
				)
				const running = waitForEvent<[Event]>(
					(listener) => {
						panel.addEventListener('transitionrun', listener)
						return () => panel.removeEventListener('transitionrun', listener)
					},
					'collapse transition',
					{ budget: 5000 },
				)
				if (backend === 'bootstrap')
					oracle.construct(panel, 'Collapse', { toggle: false }).call('show')
				else collapse.show()
				await running
				if (growth)
					panel.insertAdjacentHTML(
						'beforeend',
						'<div style="height:120px;width:240px">Growth</div>',
					)
				await waitForDelay(800)
				const late = panel.getBoundingClientRect().height
				await opened
				await new Promise(requestAnimationFrame)
				expect(panel.style.height).toBe('')
				expect(panel.style.getPropertyValue('interpolate-size')).toBe('')
				const completed = panel.getBoundingClientRect().height
				expect(Math.abs(completed - (growth ? 240 : 120))).toBeLessThan(1 / devicePixelRatio)
				const reading = {
					version: navigator.userAgent,
					growth,
					backend,
					late,
					completed,
					dpr: devicePixelRatio,
				}
				readings.push(reading)
			} finally {
				collapse.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		}
	}
	const on = requireValue(readings.find((reading) => reading.growth && reading.backend === 'on'))
	const off = requireValue(readings.find((reading) => reading.growth && reading.backend === 'off'))
	const bootstrap = requireValue(
		readings.find((reading) => reading.growth && reading.backend === 'bootstrap'),
	)
	const controls = readings.filter((reading) => !reading.growth)
	expect(off.late).toBeLessThanOrEqual(120)
	expect(bootstrap.late).toBeLessThanOrEqual(120)
	expect(on.late).toBeLessThan(240)
	expect({
		growth: on.late > off.late && on.late > bootstrap.late && on.late > 120,
		control:
			Math.max(...controls.map((reading) => reading.completed)) -
				Math.min(...controls.map((reading) => reading.completed)) <
			1 / devicePixelRatio,
	}).toEqual({ growth: true, control: true })
}, 20000)

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Collapse')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})
