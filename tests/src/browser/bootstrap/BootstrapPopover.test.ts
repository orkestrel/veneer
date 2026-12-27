import type { OracleStep, TranscriptCheckpoint } from '../../../setupBrowser.js'
import type { BootstrapPopoverInterface } from '@src/browser'
import {
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	VeneerRegistry,
	createVeneer,
	createBootstrapTooltip,
	createBootstrapPopover,
	createBootstrapPlugins,
} from '@src/browser'
import {
	captureError,
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	build,
	createKeyboardEvent,
	createPointerEvent,
	waitForFrame,
	render,
} from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
	DepartureLedger,
	buildPopover,
	createOracle,
	recordTranscript,
	runSteps,
	readTipTranscript,
	dropTipPlacement,
} from '../../../setupBrowser.js'
import { isVeneerError } from '@src/core'
import { readDepartures } from '../../../setup.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

interface TipDeparture {
	readonly host: HTMLElement
	readonly panel: () => HTMLElement
	readonly visible: () => boolean
	readonly show: () => unknown
	readonly hide: () => unknown
	readonly write: () => unknown
}

interface TipDepartureRow {
	readonly scenario: string
	readonly markup: string
	read(realm: TipDeparture): Promise<ReadonlyArray<readonly [string, string | undefined]>>
}

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapPopover')

describe('Popover oracle', () => {
	it('settles a delegated child and replaces its markup lifetime with options', () => {
		const root = render(
			'<section><button class="child" title="Child title" data-bs-content="Child body">Child</button></section>',
		)
		document.body.append(root)
		const child = requireValue(root.querySelector<HTMLElement>('.child'))
		const parent = createBootstrapPopover(root, {
			selector: '.child',
			animation: false,
			trigger: 'hover',
		})
		try {
			child.dispatchEvent(createPointerEvent('mouseover'))
			const registered = requireValue(
				new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), child),
			)
			expect(createBootstrapPopover(child)).toBe(registered)
			expect(createBootstrapPopover(child)).toBe(registered)
			const replacement = createBootstrapPopover(child, {
				animation: false,
				title: 'Replacement',
			})
			expect(registered.isDisposed()).toBe(true)
			expect(replacement).not.toBe(registered)
			expect(createBootstrapPopover(child)).toBe(replacement)
			expect(new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), child)).toBe(
				replacement,
			)
		} finally {
			new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), child)?.dispose()
			parent.dispose()
			root.remove()
		}
	})
	it.each([
		{ scenario: 'absent header', removed: ['data-bs-title'] },
		{ scenario: 'absent body', removed: ['data-bs-content'] },
		{ scenario: 'both' },
		{ scenario: 'empty', removed: ['data-bs-title', 'data-bs-content'] },
		{
			scenario: 'text',
			attributes: {
				'data-bs-title': '<b>Title</b>',
				'data-bs-content': '<em>Body</em><img onerror="unsafe()">',
				'data-bs-html': 'false',
				// Bootstrap leaves this panel nearer the frame's edge than Veneer's default padding does.
				'data-bs-padding': '0',
			},
		},
		{
			scenario: 'HTML',
			attributes: {
				'data-bs-title': '<b>Title</b>',
				'data-bs-content': '<em>Body</em><img onerror="unsafe()">',
				'data-bs-html': 'true',
			},
		},
		{ scenario: 'default click', removed: ['data-bs-trigger'] },
		{ scenario: 'custom triggers', attributes: { 'data-bs-trigger': 'hover focus' } },
		{ scenario: 'flip', region: 'position:fixed;right:0;top:150px' },
		{ scenario: 'destroy' },
		{ scenario: 'show veto', prevented: ['show.bs.popover'] },
		{ scenario: 'hide veto', prevented: ['hide.bs.popover'] },
	])(
		'matches slots, triggers, placement, and disposal with bounded absence windows: $scenario',
		async (variant) => {
			const { scenario, prevented = [] } = variant
			const fixture = buildPopover()
			const root = document.createElement('section')
			root.id = 'fixture'
			root.style.cssText = variant.region ?? 'position:fixed;left:150px;top:150px'
			fixture.element.setAttribute('data-bs-container', '#fixture')
			for (const name of variant.removed ?? []) fixture.element.removeAttribute(name)
			for (const [name, value] of Object.entries(variant.attributes ?? {}))
				fixture.element.setAttribute(name, value)
			root.append(fixture.element)
			const oracle = await createOracle({ plugin: 'Popover', markup: root.outerHTML, frame: {} })
			document.body.append(root)
			const teardown = createTeardown()
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			try {
				for (const host of [requireValue(oracle.document.getElementById('fixture')), root]) {
					const trigger = requireValue(host.querySelector<HTMLElement>('#popover'))
					const native = host === root
					// Bootstrap adds `show` before its completion timer fires `shown`, so the wait reads the event.
					const shown = createRecorder<readonly [Event]>()
					host.addEventListener('shown.bs.popover', shown.handler)
					const component = native ? createBootstrapPopover(trigger) : undefined
					const enable =
						component?.enable.bind(component) ?? oracle.call.bind(oracle, trigger, 'enable')
					teardown.add(() => component?.dispose())
					// The first Bootstrap call constructs its instance.
					enable()
					for (const type of prevented)
						trigger.addEventListener(type, (event) => event.preventDefault())
					transcripts.push(
						await recordTranscript(host, async (checkpoint) => {
							const observations = new Map<string, unknown>()
							if (scenario === 'default click') trigger.dispatchEvent(createPointerEvent('click'))
							else if (scenario === 'custom triggers') {
								trigger.dispatchEvent(createPointerEvent('mouseover'))
								trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
							} else if (native) component?.show()
							else oracle.call(trigger, 'show')
							if (['empty', 'show veto'].includes(scenario)) await waitForDelay(10)
							else await waitForCondition('popover shown', () => shown.count > 0)
							await waitForFrame()
							const panel = host.querySelector('.popover')
							expect(Boolean(panel)).toBe(!['empty', 'show veto'].includes(scenario))
							expect(Boolean(panel?.querySelector('.popover-header'))).toBe(
								!['absent header', 'empty', 'show veto'].includes(scenario),
							)
							expect(Boolean(panel?.querySelector('.popover-body'))).toBe(
								!['absent body', 'empty', 'show veto'].includes(scenario),
							)
							expect(Boolean(panel?.querySelector('.popover-arrow'))).toBe(
								!['empty', 'show veto'].includes(scenario),
							)
							expect(panel?.querySelector('b')?.textContent).toBe(
								scenario === 'HTML' ? 'Title' : undefined,
							)
							expect(panel?.querySelector('em')?.textContent).toBe(
								scenario === 'HTML' ? 'Body' : undefined,
							)
							expect(Boolean(panel?.querySelector('[onerror]'))).toBe(false)
							if (scenario === 'flip')
								observations.set('side', panel?.getAttribute('data-popper-placement'))
							checkpoint('opened', [
								{ path: 'panel', property: 'content', value: panel?.textContent ?? undefined },
							])
							if (scenario === 'default click') trigger.dispatchEvent(createPointerEvent('click'))
							else if (scenario === 'custom triggers') {
								trigger.dispatchEvent(createPointerEvent('mouseout'))
								await waitForDelay(10)
								observations.set('retained', host.querySelector('.popover.show') !== null)
								checkpoint('retained')
								trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
							} else if (scenario !== 'destroy') {
								if (native) component?.hide()
								else oracle.call(trigger, 'hide')
							}
							if (['destroy', 'hide veto', 'empty', 'show veto'].includes(scenario))
								await waitForDelay(10)
							else
								await waitForCondition(
									'popover removed',
									() => host.querySelector('.popover') === null,
								)
							expect(Boolean(host.querySelector('.popover.show'))).toBe(
								['destroy', 'hide veto'].includes(scenario),
							)
							checkpoint('closed')
							if (native) component?.dispose()
							else oracle.call(trigger, 'dispose')
							expect(host.querySelector('.popover')).toBeNull()
							checkpoint(`tip-disposal:popover:${scenario}`)
							expect(Object.fromEntries(observations)).toEqual({
								...(scenario === 'flip' ? { side: 'left' } : {}),
								...(scenario === 'custom triggers' ? { retained: true } : {}),
							})
						}),
					)
				}
				const [before, after] = transcripts.map((transcript) =>
					dropTipPlacement(readTipTranscript(transcript)),
				)
				const disposalRows = ledger.rows.filter(
					(row) =>
						row.scenario.startsWith('tip-disposal:popover:') &&
						row.scenario === `tip-disposal:popover:${scenario}`,
				)
				expect(ledger.compare(requireValue(before), requireValue(after), disposalRows)).toEqual({
					differences: [],
					unused: [],
				})
				expect(
					ledger.compare(
						requireValue(before),
						requireValue(after).map((checkpoint) => ({
							...checkpoint,
							readings: [
								...checkpoint.readings,
								{ path: '$', property: 'undeclared', value: 'mutation' },
							],
						})),
						disposalRows,
					).differences,
				).toHaveLength(requireValue(before).length)
			} finally {
				await teardown.destroy()
				createVeneer(document, {
					plugins: [
						...createBootstrapPlugins(),
						createBootstrapTooltipPlugin({ boot: true }),
						createBootstrapPopoverPlugin({ boot: true }),
					],
				}).destroy()
				root.remove()
				oracle.destroy()
			}
		},
	)
	it('boots the click trigger, replaces markup configuration, and releases hooks and registry', async () => {
		const fixture = buildPopover()
		fixture.element.removeAttribute('data-bs-trigger')
		document.body.append(fixture.element)
		const engine = createVeneer(document, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const owner = new VeneerRegistry(document)
		const boot = requireValue(owner.component(createBootstrapPopoverPlugin(), fixture.element))
		const opened = createRecorder<readonly [Event]>()
		try {
			expect(createBootstrapPopover(fixture.element)).toBe(boot)
			const component = createBootstrapPopover(fixture.element, {
				content: 'Configured body',
				on: { shown: opened.handler },
			})
			expect(boot.isDisposed()).toBe(true)
			expect(createBootstrapPopover(fixture.element, { content: 'Ignored' })).toBe(component)
			fixture.element.dispatchEvent(createPointerEvent('click'))
			await waitForCondition('configured popover shown', () => opened.count === 1)
			expect(component.tip?.textContent).toBe('PlacementConfigured body')
			expect(opened.count).toBe(1)
			component.dispose()
			expect(component.isDisposed()).toBe(true)
			expect(component.tip).toBeUndefined()
			expect(owner.component(createBootstrapPopoverPlugin(), fixture.element)).toBeUndefined()
			fixture.element.dispatchEvent(new Event('shown.bs.popover'))
			expect(opened.count).toBe(1)
		} finally {
			engine.destroy()
			fixture.element.remove()
		}
	})
	it('matches manual insertion, generated relationships, and removal', async () => {
		const fixture = buildPopover()
		const root = document.createElement('section')
		root.id = 'fixture'
		root.style.cssText = 'position:fixed;left:100px;top:100px'
		fixture.element.setAttribute('data-bs-container', '#fixture')
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Popover', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const engine = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const component = createBootstrapPopover(fixture.element)
		const steps: readonly OracleStep[] = [
			{ action: 'call', selector: '#popover', method: 'show' },
			{ action: 'call', selector: '#popover', method: 'hide' },
		]
		try {
			const expectedRoot = requireValue(oracle.document.getElementById('fixture'))
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps(
				{
					root,
					call(_element, method) {
						if (method === 'show') component.show()
						else component.hide()
					},
				},
				steps,
			)
			const [before, after] = [expected, actual].map((transcript) =>
				readTipTranscript(transcript).map((checkpoint) => ({
					...checkpoint,
					label: checkpoint.label === '1:call' ? 'popover:show' : 'popover:hide',
				})),
			)
			const rows = ledger.rows.filter((row) => row.scenario.startsWith('popover'))
			expect(rows).toHaveLength(10)
			expect(ledger.compare(requireValue(before), requireValue(after), rows)).toEqual({
				differences: [],
				unused: [],
			})
			for (const row of rows) {
				expect(
					ledger.compare(
						requireValue(before),
						requireValue(after),
						rows.filter((candidate) => candidate !== row),
					).differences,
				).toHaveLength(1)
				for (const property of ['bootstrap', 'engine'] as const)
					expect(
						ledger.compare(
							requireValue(before),
							requireValue(after),
							rows.map((candidate) =>
								candidate === row ? { ...row, [property]: 'wrong' } : candidate,
							),
						).differences.length,
					).toBeGreaterThan(0)
			}
			expect(
				ledger.compare(requireValue(before), requireValue(after), [
					...rows,
					{ ...requireValue(rows[0]), scenario: 'planted' },
				]).unused,
			).toHaveLength(1)
		} finally {
			component.dispose()
			engine.destroy()
			createVeneer(document, {
				plugins: [
					...createBootstrapPlugins(),
					createBootstrapTooltipPlugin({ boot: true }),
					createBootstrapPopoverPlugin({ boot: true }),
				],
			}).destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<button id="configured" data-bs-toggle="popover" data-bs-content="Context" data-bs-animation="false">Context</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			const automatic = createBootstrapPopover(host)
			const configured = createBootstrapPopover(host, { on: { shown: first.handler } })
			expect(automatic.isDisposed()).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapPopover(host, { on: { shown: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.popover'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), host)?.dispose()
			scope.destroy()
			root.remove()
		}
	})
})

describe('Popover focus and role', () => {
	it.each([
		{
			returned: true,
			by: 'its close control',
			close: (control: HTMLElement) => control.click(),
		},
		{
			returned: false,
			by: 'its close control',
			close: (control: HTMLElement) => control.click(),
		},
		{
			returned: true,
			by: 'Escape',
			close: (control: HTMLElement) =>
				control.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
		},
	])(
		'returns the focus to the trigger when a popover that holds it closes by $by, returnFocus=$returned',
		async ({ returned, close }) => {
			const root = render(
				`<button type="button" data-bs-title="Hold" data-bs-persistent="true" data-bs-animation="false" data-bs-return-focus="${String(returned)}" data-bs-trigger="click focus">Hold</button><button type="button">Next</button>`,
			)
			const trigger = requireValue(root.querySelector('button'))
			const tip = createBootstrapPopover(trigger, {
				html: true,
				content: build('button', {
					attributes: { type: 'button', 'data-bs-dismiss': 'popover' },
					text: 'Cancel',
				}),
			})
			try {
				tip.show()
				const control = requireValue(tip.tip?.querySelector('button'))
				control.focus()
				close(control)
				expect(tip.isShown()).toBe(false)
				expect(document.activeElement).toBe(returned ? trigger : document.body)
				// The returned focus opens no tip, although the trigger opens one on focus.
				await waitForDelay(150)
				expect(tip.isShown()).toBe(false)
			} finally {
				tip.dispose()
				root.remove()
			}
		},
	)
	it('leaves the focus where it is when a popover that does not hold it closes', () => {
		const root = render(
			'<button type="button" data-bs-content="At 06:00." data-bs-animation="false" data-bs-return-focus="true">Rates</button><button type="button">Next</button>',
		)
		const [trigger, next] = root.querySelectorAll('button')
		const tip = createBootstrapPopover(requireValue(trigger))
		try {
			tip.show()
			requireValue(next).focus()
			tip.hide()
			expect(document.activeElement).toBe(next)
		} finally {
			tip.dispose()
			root.remove()
		}
	})
	it('returns the focus to the fallback when the trigger is gone', () => {
		const root = render(
			'<button type="button" data-bs-animation="false">Rates</button><button type="button" id="rates-next">Next</button>',
		)
		const [trigger, next] = root.querySelectorAll('button')
		const host = requireValue(trigger)
		host.setAttribute('data-bs-return-focus', '{"fallback":["#rates-next"]}')
		const tip = createBootstrapPopover(host, {
			html: true,
			content: build('a', { attributes: { href: '#all' }, text: 'All' }),
		})
		try {
			tip.show()
			requireValue(tip.tip?.querySelector('a')).focus()
			host.disabled = true
			tip.hide()
			expect(document.activeElement).toBe(next)
		} finally {
			tip.dispose()
			root.remove()
		}
	})
	it('opens a dialog that its header labels, that its trigger controls, and that takes the focus', async () => {
		const root = render(
			'<button type="button" data-bs-role="dialog" data-bs-title="Rename" data-bs-content="A name for the berth" data-bs-animation="false" aria-expanded="mixed">Rename</button>',
		)
		const trigger = requireValue(root.querySelector('button'))
		const tip = createBootstrapPopover(trigger)
		try {
			expect([
				trigger.getAttribute('aria-haspopup'),
				trigger.getAttribute('aria-expanded'),
				trigger.getAttribute('aria-controls'),
			]).toEqual(['dialog', 'false', null])
			trigger.focus()
			await userEvent.keyboard('{Enter}')
			await waitForCondition('the dialog shows', () => tip.isShown())
			const panel = requireValue(tip.tip)
			const header = requireValue(panel.querySelector('.popover-header'))
			expect([
				panel.getAttribute('role'),
				panel.getAttribute('aria-labelledby'),
				trigger.getAttribute('aria-expanded'),
				trigger.getAttribute('aria-controls'),
				trigger.getAttribute('aria-describedby'),
			]).toEqual(['dialog', header.id, 'true', panel.id, null])
			expect(header.id).not.toBe('')
			expect(document.activeElement).toBe(panel)
			await userEvent.keyboard('{Tab}')
			tip.hide()
			expect([
				trigger.getAttribute('aria-expanded'),
				trigger.getAttribute('aria-controls'),
			]).toEqual(['false', null])
		} finally {
			tip.dispose()
			expect([
				trigger.getAttribute('aria-haspopup'),
				trigger.getAttribute('aria-expanded'),
				trigger.getAttribute('aria-controls'),
			]).toEqual([null, 'mixed', null])
			root.remove()
		}
	})
	it.each([
		{
			kind: 'focus',
			open: (_tip: BootstrapPopoverInterface, trigger: HTMLElement) => trigger.focus(),
		},
		{ kind: 'manual', open: (tip: BootstrapPopoverInterface) => tip.show() },
	])(
		'gives the first focus of a dialog to its autofocus control and stays open with a $kind trigger',
		async ({ kind, open }) => {
			const root = render(
				`<button type="button" data-bs-role="dialog" data-bs-title="Rename" data-bs-trigger="${kind}">Rename</button>`,
			)
			const trigger = requireValue(root.querySelector('button'))
			const body = build('div')
			body.append(
				build('button', { attributes: { type: 'button' }, text: 'Keep' }),
				build('input', { attributes: { autofocus: '', 'aria-label': 'Name' } }),
			)
			const tip = createBootstrapPopover(trigger, { html: true, content: body })
			try {
				open(tip, trigger)
				await waitForCondition('the dialog shows', () => tip.phase === 'shown')
				await waitForDelay(100)
				expect(tip.isShown()).toBe(true)
				expect(document.activeElement).toBe(tip.tip?.querySelector('input'))
			} finally {
				tip.dispose()
				root.remove()
			}
		},
	)
})

describe('Popover templates', () => {
	it('shows a fresh clone of the named template on each show, with controls that work', () => {
		const root = render(
			'<button type="button" data-vn-popover="customs" data-bs-title="Ignored" data-bs-custom-class="shadow" data-bs-animation="false">Customs</button><template data-vn-popover="other"><div class="popover">Other</div></template><template data-vn-popover="customs"><div class="popover popover-lg"><div class="popover-arrow"></div><h3 class="popover-header">Held at customs</h3><div class="popover-body"><button type="button" onclick="this.textContent = &quot;Sent&quot;">Send</button></div><button type="button" class="btn-close" data-bs-dismiss="popover" aria-label="Close"></button></div></template>',
		)
		const trigger = requireValue(root.querySelector('button'))
		const tip = createBootstrapPopover(trigger)
		try {
			tip.show()
			const panel = requireValue(tip.tip)
			expect(
				['popover', 'popover-lg', 'shadow'].every((name) => panel.classList.contains(name)),
			).toBe(true)
			expect(panel.querySelector('.popover-header')?.textContent).toBe('Held at customs')
			expect(panel.getAttribute('role')).toBe('tooltip')
			expect(trigger.getAttribute('aria-describedby')).toBe(panel.id)
			const control = requireValue(panel.querySelector('button'))
			control.click()
			expect(control.textContent).toBe('Sent')
			requireValue(panel.querySelector<HTMLElement>('.btn-close')).click()
			expect(tip.isShown()).toBe(false)
			tip.show()
			expect(tip.tip).not.toBe(panel)
			expect(tip.tip?.querySelector('button')?.textContent).toBe('Send')
			tip.setContent({ '.popover-header': 'Released' })
			tip.hide()
			tip.show()
			expect(tip.tip?.querySelector('.popover-header')?.textContent).toBe('Released')
			expect(tip.tip?.querySelector('button')?.textContent).toBe('Send')
		} finally {
			tip.dispose()
			root.remove()
		}
	})
	it('keeps the role the template carries and gives a dialog its own', () => {
		const root = render(
			'<button type="button" data-vn-popover="berth" data-bs-animation="false">Berth</button><template data-vn-popover="berth"><div class="popover" role="group" aria-label="Berth 4"><div class="popover-body">Berth 4</div></div></template>',
		)
		const trigger = requireValue(root.querySelector('button'))
		try {
			for (const [role, expected] of [
				['tooltip', 'group'],
				['dialog', 'dialog'],
			] as const) {
				const tip = createBootstrapPopover(trigger, { role })
				tip.show()
				expect([
					tip.tip?.getAttribute('role'),
					tip.tip?.getAttribute('aria-label'),
					tip.tip?.hasAttribute('aria-labelledby'),
				]).toEqual([expected, 'Berth 4', false])
				tip.dispose()
			}
		} finally {
			root.remove()
		}
	})
	it.each([
		{ kind: 'no template carries', markup: '<template data-vn-popover="berth"></template>' },
		{
			kind: 'an empty template carries',
			markup: '<template data-vn-popover="customs">Held</template>',
		},
	])('throws TIP_OPTIONS at show for a name that $kind, and shows nothing', ({ markup }) => {
		const root = render(
			`<button type="button" data-vn-popover="customs" data-bs-title="Held at customs" data-bs-animation="false">Customs</button>${markup}`,
		)
		const trigger = requireValue(root.querySelector('button'))
		const events = createRecorder<readonly [Event]>()
		const tip = createBootstrapPopover(trigger, { on: { show: events.handler } })
		try {
			const failure = captureError(() => tip.show())
			expect(isVeneerError(failure) && [failure.code, failure.context]).toEqual([
				'TIP_OPTIONS',
				{ template: 'customs' },
			])
			expect([tip.tip, tip.isShown(), events.count]).toEqual([undefined, false, 0])
			expect(trigger.hasAttribute('aria-describedby')).toBe(false)
			trigger.removeAttribute('data-vn-popover')
			tip.show()
			expect(tip.tip?.textContent).toBe('Held at customs')
		} finally {
			tip.dispose()
			root.remove()
		}
	})
	it('keeps a shown clone whose template leaves the page, through a setContent call', () => {
		const root = render(
			'<button type="button" data-vn-popover="customs" data-bs-animation="false">Customs</button><template data-vn-popover="customs"><div class="popover"><h3 class="popover-header">Held</h3><div class="popover-body">Rotterdam</div></div></template>',
		)
		const tip = createBootstrapPopover(requireValue(root.querySelector('button')))
		try {
			tip.show()
			requireValue(root.querySelector('template')).remove()
			tip.setContent({ '.popover-header': '' })
			tip.setContent({ '.popover-header': 'Released' })
			expect(tip.tip?.textContent).toBe('ReleasedRotterdam')
		} finally {
			tip.dispose()
			root.remove()
		}
	})
	it('gives the attribute no meaning on a tooltip', () => {
		const root = render(
			'<button type="button" data-vn-popover="berth" data-bs-title="Berth 4" data-bs-animation="false">Berth</button><template data-vn-popover="berth"><div class="popover">Pier</div></template>',
		)
		const tip = createBootstrapTooltip(requireValue(root.querySelector('button')))
		try {
			tip.show()
			expect(tip.tip?.textContent).toBe('Berth 4')
		} finally {
			tip.dispose()
			root.remove()
		}
	})
})

describe('Tip departures', () => {
	it.each<TipDepartureRow>([
		{
			scenario: 'tip-write',
			markup:
				'<button data-bs-title="Rates" data-bs-content="Loading" data-bs-placement="bottom" data-bs-animation="false">Rates</button>',
			async read({ host, panel, write }: TipDeparture) {
				const events = createRecorder<readonly [Event]>()
				for (const name of ['show', 'inserted', 'shown'])
					host.addEventListener(`${name}.bs.popover`, events.handler)
				const first = panel()
				write()
				await waitForDelay(20)
				return [
					['events', String(events.count)],
					['panel', first.isConnected ? 'kept' : 'replaced'],
				]
			},
		},
		{
			scenario: 'tip-trigger-box',
			markup:
				'<p><button data-bs-content="At 06:00." data-bs-placement="bottom" data-bs-animation="false">Rates</button></p>',
			async read({ host, visible }: TipDeparture) {
				requireValue(host.parentElement).style.display = 'none'
				await waitForDelay(100)
				return [['open', String(visible())]]
			},
		},
		{
			scenario: 'tip-padding',
			markup:
				'<button style="position: fixed; inset-inline-start: 0; inset-block-start: 40px; inline-size: 80px" data-bs-content="Rates change at 06:00 in every port on the route." data-bs-placement="bottom" data-bs-fallback-placements="[&quot;bottom&quot;]" data-bs-animation="false">Rates</button>',
			async read({ panel }: TipDeparture) {
				await waitForDelay(60)
				return [['gap', String(Math.round(panel().getBoundingClientRect().left))]]
			},
		},
		{
			scenario: 'tip-placement',
			markup:
				'<button data-bs-content="At 06:00." data-bs-placement="bottom-start" data-bs-animation="false" style="margin: 0 0 200px 200px">Rates</button>',
			async read({ panel }: TipDeparture) {
				await waitForFrame()
				return [['placement', panel().getAttribute('data-popper-placement') ?? undefined]]
			},
		},
		{
			scenario: 'tip-label',
			markup:
				'<button data-bs-title="Delete" data-bs-animation="false" data-bs-placement="bottom"></button>',
			async read({ host }: TipDeparture) {
				await waitForFrame()
				return [['label', host.getAttribute('aria-label') ?? undefined]]
			},
		},
		{
			scenario: 'tip-hold',
			markup:
				'<button data-bs-persistent="true" data-bs-trigger="focus" data-bs-title="Rates" data-bs-placement="bottom" data-bs-animation="false">Rates</button>',
			async read({ host, panel, visible }: TipDeparture) {
				const inside = panel()
				host.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inside }))
				inside.dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: host }))
				await waitForDelay(150)
				return [['focus', String(visible())]]
			},
		},
		{
			scenario: 'tip-dismiss',
			markup:
				'<button data-bs-auto-close="outside" data-bs-title="Rates" data-bs-placement="bottom" data-bs-animation="false">Rates</button>',
			async read({ host, panel, visible, show }: TipDeparture) {
				host.ownerDocument.body.click()
				const outside = String(visible())
				if (!visible()) show()
				const control = host.ownerDocument.createElement('button')
				control.setAttribute('data-bs-dismiss', 'popover')
				panel().append(control)
				control.click()
				await waitForDelay(20)
				return [
					['outside', outside],
					['control', String(visible())],
				]
			},
		},
		{
			scenario: 'tip-return',
			markup:
				'<button data-bs-return-focus="true" data-bs-title="Rates" data-bs-placement="bottom" data-bs-animation="false">Rates</button>',
			async read({ host, panel, hide }: TipDeparture) {
				const inside = panel()
				inside.tabIndex = -1
				inside.focus()
				expect(host.ownerDocument.activeElement).toBe(inside)
				hide()
				await waitForDelay(20)
				return [['returned', String(host.ownerDocument.activeElement === host)]]
			},
		},
		{
			scenario: 'tip-role',
			markup:
				'<button data-bs-role="dialog" data-bs-title="Rates" data-bs-placement="bottom" data-bs-animation="false">Rates</button>',
			async read({ host, panel }: TipDeparture) {
				await waitForFrame()
				return [
					['role', panel().getAttribute('role') ?? undefined],
					['popup', host.getAttribute('aria-haspopup') ?? undefined],
					['described', String(host.hasAttribute('aria-describedby'))],
				]
			},
		},
		{
			scenario: 'tip-template',
			markup:
				'<button data-vn-popover="rates" data-bs-title="Rates" data-bs-placement="bottom" data-bs-animation="false">Rates</button><template data-vn-popover="rates"><div class="popover">Every rate</div></template>',
			async read({ panel }: TipDeparture) {
				await waitForFrame()
				return [['text', panel().textContent ?? undefined]]
			},
		},
	])('records the $scenario departures from Bootstrap', async ({ scenario, markup, read }) => {
		const root = render(markup)
		const oracle = await createOracle({ plugin: 'Popover', markup: root.innerHTML })
		const trigger = requireValue(root.querySelector<HTMLElement>('button'))
		const expected = requireValue(oracle.root.querySelector<HTMLElement>('button'))
		const reference = oracle.construct(expected, 'Popover')
		const tip = createBootstrapPopover(trigger)
		try {
			const transcripts: TranscriptCheckpoint[] = []
			for (const native of [false, true]) {
				const host = native ? trigger : expected
				const show = native ? tip.show.bind(tip) : reference.call.bind(reference, 'show')
				show()
				const readings = await read({
					host,
					show,
					panel: () => requireValue(host.ownerDocument.querySelector<HTMLElement>('.popover')),
					visible: () => host.ownerDocument.querySelector('.popover.show') !== null,
					hide: native ? tip.hide.bind(tip) : reference.call.bind(reference, 'hide'),
					write: native
						? tip.setContent.bind(tip, { '.popover-body': 'Ready' })
						: reference.call.bind(reference, 'setContent', [{ '.popover-body': 'Ready' }]),
				})
				transcripts.push({
					label: scenario,
					readings: readings.map(([property, value]) => ({
						path: '$',
						property: requireValue(property),
						value,
					})),
				})
			}
			const rows = ledger.rows.filter((row) => row.scenario === scenario)
			const [before, after] = transcripts.map((transcript) => [transcript])
			expect(ledger.compare(requireValue(before), requireValue(after), rows)).toEqual({
				differences: [],
				unused: [],
			})
			expect(
				ledger.compare(requireValue(before), requireValue(after), []).differences.length,
			).toBeGreaterThan(0)
		} finally {
			tip.dispose()
			reference.call('dispose')
			oracle.destroy()
			root.remove()
		}
	})
})

describe('departure consumption', () => {
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
