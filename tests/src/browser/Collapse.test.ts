import type { OracleStep } from '../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createCollapsePlugin,
	Registry,
	createCollapse,
	createVeneer,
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
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

describe('Collapse oracle', () => {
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
			const rows = ledger.rows.filter((row) => row.scenario.startsWith('collapse'))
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

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Collapse')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})
