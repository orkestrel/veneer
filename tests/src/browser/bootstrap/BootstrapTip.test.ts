import type { OracleStep, TranscriptCheckpoint } from '../../../setupBrowser.js'
import type {
	BootstrapTooltipInterface,
	BootstrapPopoverInterface,
	BootstrapTooltipContent,
	BootstrapPopoverContent,
} from '@src/browser'
import {
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	VeneerRegistry,
	BootstrapTip,
	createVeneer,
	createBootstrapTooltip,
	createBootstrapPopover,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createBootstrapPlugins,
	buildPlugin,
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
	readProtocolPoint,
	waitForFrame,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
	DepartureLedger,
	buildTooltip,
	buildPopover,
	createOracle,
	recordTranscript,
	recordWindowErrors,
	runSteps,
	readTipTranscript,
	normalizeTipTranscript,
	dropTipPlacement,
	matchesTipAnchors,
	reopenPopover,
	replaceTipHtml,
	TIP_CONTENT_CASES,
	TIP_OFFSET_CASES,
} from '../../../setupBrowser.js'
import { attempt, isObject } from '@orkestrel/contract'
import { isVeneerError } from '@src/core'
import { readDepartures } from '../../../setup.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

interface TipAudit {
	readonly host: HTMLElement
	readonly trigger: HTMLElement
	readonly component: { readonly visible: boolean } | undefined
	readonly signal: AbortSignal
	readonly events: { readonly count: number; readonly calls: ReadonlyArray<readonly [Event]> }
	readonly observe: (property: string, value: unknown) => unknown
	readonly show: () => unknown
	readonly update: () => unknown
	readonly write: () => unknown
	readonly disable: () => unknown
	readonly destroy: () => unknown
	readonly find: () => unknown
}

interface TipAuditRow {
	readonly scenario: string
	readonly profile?: 'tooltip' | 'popover'
	readonly animated?: boolean
	readonly delegated?: boolean
	readonly disposed?: boolean
	readonly markup?: string
	readonly attributes?: Readonly<Record<string, string>>
	readonly reached?: readonly string[]
	readonly panels?: number
	readonly expected?: Readonly<Record<string, unknown>>
	/** Carries what the engine reads instead, for a scenario with rows in the guide's Engine departures. */
	readonly departure?: {
		readonly panels: number
		readonly expected: Readonly<Record<string, unknown>>
	}
	start(audit: TipAudit): Promise<void> | void
	act?(audit: TipAudit): Promise<void> | void
}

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

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapTip')

describe('tip engine audit', () => {
	it('allocates a tooltip id past 20000 consecutive flat collisions', () => {
		const root = render('<button title="Help">Help</button>')
		const trigger = requireValue(root.querySelector('button'))
		const tip = createBootstrapTooltip(trigger, {
			animation: false,
			trigger: { click: false, hover: false, focus: false },
		})
		try {
			tip.show()
			const serial = Number(requireValue(tip.panel).id.slice('tooltip'.length))
			tip.hide()
			const collisions = Array.from({ length: 20000 }, (_, index) => {
				const element = document.createElement('span')
				element.id = `tooltip${serial + index + 1}`
				return element
			})
			root.append(...collisions)
			tip.show()
			expect(requireValue(tip.panel).id).toBe(`tooltip${serial + 20001}`)
			expect(tip.visible).toBe(true)
		} finally {
			tip.destroy()
			root.remove()
		}
	})
	it.each(['tooltip', 'popover'] as const)(
		'exposes the %s placement across rendering and teardown',
		(profile) => {
			const root = render('<button title="Help" style="margin:100px">Help</button>')
			document.body.append(root)
			const trigger = requireValue(root.querySelector('button'))
			const tip =
				profile === 'tooltip'
					? createBootstrapTooltip(trigger, { animation: false })
					: createBootstrapPopover(trigger, { animation: false })
			try {
				expect(tip.position).toBeUndefined()
				tip.disable()
				tip.show()
				expect(tip.position).toBeUndefined()
				tip.enable()
				tip.show()
				const first = requireValue(tip.position)
				const panel = requireValue(tip.panel)
				expect(first.placement).toBe(tip.placement)
				expect(panel.getAttribute('data-popper-placement')).toBe(first.placement)
				tip.write({ title: 'Changed help' })
				expect(tip.position).toBe(first)
				expect(first.placement).toBe(tip.placement)
				expect(tip.panel).toBe(panel)
				expect(panel.textContent).toContain('Changed help')
				tip.hide()
				expect(tip.position).toBeUndefined()
				expect(first.placement).toBeUndefined()
				tip.show()
				const last = requireValue(tip.position)
				tip.destroy()
				expect(tip.position).toBeUndefined()
				expect(last.placement).toBeUndefined()
				expect(trigger.style.getPropertyValue('anchor-name')).toBe('')
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
	it('ignores delegated triggers on foreign tooltip peers while opening real Tip peers', async () => {
		const root = render('<button class="child" title="Delegated help">Help</button>')
		document.body.append(root)
		const trigger = requireValue(root.querySelector<HTMLButtonElement>('button'))
		const shows = createRecorder<readonly []>()
		const hides = createRecorder<readonly []>()
		const toggles = createRecorder<readonly []>()
		const unused = createRecorder<readonly []>()
		const foreign = Object.freeze<BootstrapTooltipInterface>({
			element: trigger,
			destroyed: false,
			profile: 'tooltip',
			position: undefined,
			visible: false,
			phase: 'hidden',
			enabled: true,
			panel: undefined,
			placement: undefined,
			show: shows.handler,
			hide: hides.handler,
			toggle: toggles.handler,
			enable: unused.handler,
			disable: unused.handler,
			update: unused.handler,
			write: unused.handler,
			destroy: unused.handler,
		})
		const plugin = buildPlugin<BootstrapTooltipInterface>({
			name: 'tooltip',
			is: (value): value is BootstrapTooltipInterface =>
				value === foreign || createBootstrapTooltipPlugin().is(value),
			create: (element, context) =>
				new BootstrapTip(
					element,
					context,
					{
						selector: '.child',
						animation: false,
						trigger: { click: true, hover: false, focus: false },
					},
					'tooltip',
				),
		})
		const registry = new VeneerRegistry(document)
		const context = registry.context(plugin)
		const parent = plugin.create(root, registry)
		const errors = createRecorder<readonly [ErrorEvent]>()
		const stop = recordWindowErrors(window, errors.handler)
		try {
			context.own(foreign)
			expect(context.component(trigger)).toBe(foreign)
			expect(() => trigger.click()).not.toThrow()
			expect(shows.calls).toEqual([])
			expect(hides.calls).toEqual([])
			expect(toggles.calls).toEqual([])
			expect(errors.calls).toEqual([])
			expect(document.querySelector('.tooltip')).toBeNull()
			context.release(foreign)
			const peer = new BootstrapTip(
				trigger,
				context,
				{ animation: false, trigger: { click: false, hover: false, focus: false } },
				'tooltip',
			)
			expect(context.component(trigger)).toBe(peer)
			expect(() => trigger.click()).not.toThrow()
			await waitForCondition('real delegated Tip peer opens', () => peer.visible)
			expect(peer.visible).toBe(true)
			expect(peer.panel?.classList.contains('show')).toBe(true)
			expect(errors.calls).toEqual([])
		} finally {
			context.component(trigger)?.destroy()
			context.release(foreign)
			parent.destroy()
			stop()
			root.remove()
		}
	})
	it('hides every open persistent tip on one Escape', () => {
		const root = render(
			'<button type="button" title="Opens the order">Order</button><button type="button" title="Opens the invoice">Invoice</button>',
		)
		const tips = Array.from(root.querySelectorAll('button'), (trigger) =>
			createBootstrapTooltip(trigger, { persistent: true, animation: false }),
		)
		try {
			for (const tip of tips) tip.show()
			const event = createKeyboardEvent('keydown', { key: 'Escape' })
			root.dispatchEvent(event)
			expect([tips.map((tip) => tip.visible), event.defaultPrevented]).toEqual([
				[false, false],
				true,
			])
		} finally {
			for (const tip of tips) tip.destroy()
			root.remove()
		}
	})

	it.each([
		{ guard: 'prevented', targets: [window], isComposing: false },
		{ guard: 'composing', targets: [], isComposing: true },
	])(
		'keeps an open persistent tip and the default of an Escape that is $guard',
		({ guard, targets, isComposing }) => {
			const root = render('<button type="button" title="Opens the order">Order</button>')
			const trigger = requireValue(root.querySelector('button'))
			const tip = createBootstrapTooltip(trigger, { persistent: true, animation: false })
			const stop = new AbortController()
			try {
				for (const target of targets)
					target.addEventListener('keydown', (event) => event.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
				tip.show()
				const event = createKeyboardEvent('keydown', { key: 'Escape', isComposing })
				trigger.dispatchEvent(event)
				expect([tip.visible, event.defaultPrevented]).toEqual([true, guard === 'prevented'])
				stop.abort()
				trigger.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
				expect(tip.visible).toBe(false)
			} finally {
				stop.abort()
				tip.destroy()
				root.remove()
			}
		},
	)

	it('inherits persistent dismissal in delegated tips and respects a hide veto', async () => {
		const root = render('<button title="Delegated help">Help</button>')
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createBootstrapTooltipPlugin()] })
		const parent = createBootstrapTooltip(root, {
			selector: 'button',
			persistent: true,
			animation: false,
		})
		const trigger = requireValue(root.querySelector('button'))
		try {
			trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
			await waitForCondition('delegated tip shown', () => trigger.hasAttribute('aria-describedby'))
			const child = createBootstrapTooltip(trigger)
			trigger.addEventListener('hide.bs.tooltip', (event) => event.preventDefault(), { once: true })
			trigger.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
			expect(child.visible).toBe(true)
			trigger.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
			expect(child.visible).toBe(false)
			child.destroy()
			const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })
			trigger.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(false)
		} finally {
			parent.destroy()
			scope.destroy()
			root.remove()
		}
	})
	it.each(['tooltip', 'popover'] as const)(
		'records persistent tip departures for %s',
		async (profile) => {
			const root = render(
				'<button id="trigger" title="Help" data-bs-content="Details" data-bs-trigger="hover" data-bs-animation="false">Help</button>',
			)
			const plugin = profile === 'tooltip' ? 'Tooltip' : 'Popover'
			const oracle = await createOracle({ plugin, markup: root.innerHTML })
			document.body.append(root)
			const trigger = requireValue(root.querySelector('button'))
			const tip =
				profile === 'tooltip'
					? createBootstrapTooltip(trigger, { persistent: true })
					: createBootstrapPopover(trigger, { persistent: true })
			const original = oracle.construct(requireValue(oracle.root.querySelector('button')), plugin)
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			try {
				for (const container of [oracle.root, root]) {
					const button = requireValue(container.querySelector('button'))
					const show =
						container === root ? tip.show.bind(tip) : original.call.bind(original, 'show')
					button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
					await waitForCondition(
						'tip shown',
						() => button.ownerDocument.querySelector(`.${profile}.show`) !== null,
					)
					const panel = requireValue(button.ownerDocument.querySelector(`.${profile}.show`))
					button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: panel }))
					panel.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: button }))
					await waitForDelay(150)
					const hover = panel.classList.contains('show')
					show()
					button.focus()
					button.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
					expect(button.ownerDocument.activeElement).toBe(button)
					transcripts.push([
						{
							label: `tip-persistent:${profile}`,
							readings: [
								{ path: '$', property: 'hover', value: String(hover) },
								{
									path: '$',
									property: 'escape',
									value: String(button.ownerDocument.querySelector(`.${profile}.show`) !== null),
								},
							],
						},
					])
				}
				const expected = requireValue(transcripts[0])
				const actual = requireValue(transcripts[1])
				const rows = ledger.rows.filter((row) => row.scenario === `tip-persistent:${profile}`)
				expect(rows).toHaveLength(2)
				expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
				expect(ledger.compare(expected, actual, []).differences.length).toBeGreaterThan(0)
			} finally {
				tip.destroy()
				original.call('dispose')
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each(['tooltip', 'popover'] as const)(
		'holds an opted-in %s under its panel and dismisses it on Escape',
		async (profile) => {
			const root = render('<button title="Help" data-bs-content="Details">Help</button>')
			document.body.append(root)
			const trigger = requireValue(root.querySelector('button'))
			const tip =
				profile === 'tooltip'
					? createBootstrapTooltip(trigger, { persistent: true, animation: false })
					: createBootstrapPopover(trigger, {
							persistent: true,
							animation: false,
							trigger: { hover: true, click: false },
						})
			try {
				trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
				await waitForCondition('tip shown', () => tip.visible)
				const panel = requireValue(tip.panel)
				trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: panel }))
				panel.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: trigger }))
				await waitForDelay(150)
				expect(tip.visible).toBe(true)
				panel.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: root }))
				await waitForCondition('leaving the panel dismisses the tip', () => !tip.visible)
				trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
				await waitForCondition('tip reopens', () => tip.visible)
				trigger.focus()
				trigger.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
				expect(tip.visible).toBe(false)
				expect(document.activeElement).toBe(trigger)
				await waitForDelay(30)
				expect(tip.visible).toBe(false)
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
	it.each([
		{ target: 'its trigger', persistent: false },
		{ target: 'its panel', persistent: true },
	])(
		'keeps a tip open when the pointer reaches $target during the show fade after a leave armed the hide delay',
		async ({ persistent }) => {
			const root = render('<button type="button" title="Opens the order">Order</button>')
			const trigger = requireValue(root.querySelector('button'))
			const hides = createRecorder<readonly [Event]>()
			const tip = createBootstrapTooltip(trigger, {
				persistent,
				trigger: { hover: true, focus: false, click: false },
				delay: { hide: 300 },
			})
			trigger.addEventListener('hide.bs.tooltip', hides.handler)
			try {
				trigger.dispatchEvent(createPointerEvent('mouseover'))
				await waitForCondition('the tip starts its show fade', () => tip.phase === 'showing')
				trigger.dispatchEvent(createPointerEvent('mouseout'))
				const reached = persistent ? requireValue(tip.panel) : trigger
				reached.dispatchEvent(createPointerEvent('mouseover'))
				expect(tip.phase).toBe('showing')
				await waitForCondition('the tip shows', () => tip.phase === 'shown')
				// The window outlasts the hide delay, so an armed timer runs out inside it.
				await waitForDelay(400)
				expect([tip.visible, hides.count]).toEqual([true, 0])
				reached.dispatchEvent(createPointerEvent('mouseout'))
				await waitForCondition('the tip hides after the leave', () => !tip.visible)
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)

	it('removes a faded panel when the pointer that returned leaves before the show delay', async () => {
		const root = render('<button type="button" title="Opens the order">Order</button>')
		const trigger = requireValue(root.querySelector('button'))
		const closes = createRecorder<readonly [Event]>()
		const tip = createBootstrapTooltip(trigger, {
			trigger: { hover: true, focus: false, click: false },
			delay: { show: 500, hide: 0 },
		})
		trigger.addEventListener('hidden.bs.tooltip', closes.handler)
		try {
			tip.show()
			await waitForCondition('the tip shows', () => tip.phase === 'shown')
			tip.hide()
			trigger.dispatchEvent(createPointerEvent('mouseover'))
			await waitForCondition('the fade completes', () => tip.phase === 'hidden')
			expect(tip.panel?.isConnected).toBe(true)
			trigger.dispatchEvent(createPointerEvent('mouseout'))
			await waitForCondition('the faded panel leaves the page', () => tip.panel === undefined)
			expect(closes.count).toBe(1)
		} finally {
			tip.destroy()
			root.remove()
		}
	})

	it('removes a panel a toggle kept through the fade and closes one time after the pointer leaves', async () => {
		const root = render('<button type="button" title="Opens the order">Order</button>')
		const trigger = requireValue(root.querySelector('button'))
		const closes = createRecorder<readonly [Event]>()
		const tip = createBootstrapTooltip(trigger, {
			trigger: { hover: true, focus: false, click: false },
			delay: { show: 500, hide: 0 },
		})
		trigger.addEventListener('hidden.bs.tooltip', closes.handler)
		try {
			tip.show()
			await waitForCondition('the tip shows', () => tip.phase === 'shown')
			tip.hide()
			tip.toggle()
			await waitForCondition('the fade completes', () => tip.phase === 'hidden')
			expect(tip.panel?.isConnected).toBe(true)
			trigger.dispatchEvent(createPointerEvent('mouseover'))
			trigger.dispatchEvent(createPointerEvent('mouseout'))
			await waitForCondition('the faded panel leaves the page', () => tip.panel === undefined)
			expect(closes.count).toBe(1)
		} finally {
			tip.destroy()
			root.remove()
		}
	})

	it('shows a tip again when the pointer returns in the task that hid it during its show fade', async () => {
		const root = render('<button type="button" title="Opens the order">Order</button>')
		const trigger = requireValue(root.querySelector('button'))
		const tip = createBootstrapTooltip(trigger, {
			trigger: { hover: true, focus: false, click: false },
		})
		try {
			tip.show()
			expect(tip.phase).toBe('showing')
			tip.hide()
			trigger.dispatchEvent(createPointerEvent('mouseover'))
			await waitForCondition('the tip shows again', () => tip.phase === 'shown')
		} finally {
			tip.destroy()
			root.remove()
		}
	})

	it.each<TipAuditRow>([
		{
			scenario: 'hover click popover',
			profile: 'popover',
			panels: 0,
			start({ trigger }: TipAudit) {
				trigger.dispatchEvent(createPointerEvent('click'))
			},
			async act({ host, trigger, events, observe }: TipAudit) {
				const panel = requireValue(host.querySelector<HTMLElement>('.popover'))
				trigger.dispatchEvent(createPointerEvent('mouseout', { relatedTarget: null }))
				await waitForDelay(40)
				observe('retained', panel.classList.contains('show') && panel.isConnected)
				observe(
					'hide events',
					events.calls.filter(([event]) => event.type === 'hide.bs.popover').length,
				)
				trigger.dispatchEvent(createPointerEvent('click'))
				await waitForCondition('audit second click closes', () => !panel.isConnected)
			},
			expected: { retained: true, 'hide events': 0 },
		},
		{
			scenario: 'SVG child hover',
			start({ trigger }: TipAudit) {
				requireValue(trigger.querySelector('rect')).dispatchEvent(createPointerEvent('mouseover'))
			},
		},
		{
			scenario: 'delegated SVG child hover',
			delegated: true,
			start({ trigger }: TipAudit) {
				requireValue(trigger.querySelector('rect')).dispatchEvent(createPointerEvent('mouseover'))
			},
		},
		...[
			{ scenario: 'inside HTML relatedTarget', selector: 'b' },
			{ scenario: 'inside SVG relatedTarget', selector: 'rect' },
		].map(({ scenario, selector }) => ({
			scenario,
			start({ trigger }: TipAudit) {
				trigger.dispatchEvent(createPointerEvent('mouseover'))
			},
			async act({ host, trigger, events, observe }: TipAudit) {
				const panel = requireValue(host.querySelector<HTMLElement>('.tooltip'))
				trigger.dispatchEvent(
					createPointerEvent('mouseout', { relatedTarget: trigger.querySelector(selector) }),
				)
				await waitForDelay(40)
				observe('retained', panel.classList.contains('show') && panel.isConnected)
				observe(
					'hide events',
					events.calls.filter(([event]) => event.type === 'hide.bs.tooltip').length,
				)
			},
			expected: { retained: true, 'hide events': 0 },
		})),
		{
			scenario: 'external panel removal',
			start({ show }: TipAudit) {
				show()
			},
			act({ host, events, observe, show }: TipAudit) {
				const panel = requireValue(host.querySelector<HTMLElement>('.tooltip'))
				panel.remove()
				show()
				observe('fresh panel', host.querySelector('.tooltip') !== panel)
				observe(
					'insertions',
					events.calls.filter(([event]) => event.type === 'inserted.bs.tooltip').length,
				)
			},
			expected: { 'fresh panel': true, insertions: 2 },
		},
		{
			scenario: 'reentry during hide transition',
			animated: true,
			start({ trigger }: TipAudit) {
				trigger.dispatchEvent(createPointerEvent('mouseover'))
			},
			async act({ host, trigger, events, observe }: TipAudit) {
				const panel = requireValue(host.querySelector<HTMLElement>('.tooltip'))
				trigger.dispatchEvent(createPointerEvent('mouseout'))
				await waitForCondition('audit tip starts hiding', () => !panel.classList.contains('show'))
				trigger.dispatchEvent(createPointerEvent('mouseover'))
				await waitForCondition(
					'audit reentry renders a fresh panel',
					() => host.querySelector('.tooltip.show') !== null,
				)
				await waitForDelay(220)
				observe('fresh ID', host.querySelector('.tooltip')?.id !== panel.id)
				observe(
					'hidden events',
					events.calls.filter(([event]) => event.type === 'hidden.bs.tooltip').length,
				)
			},
			expected: { 'fresh ID': true, 'hidden events': 0 },
		},
		{
			scenario: 'update shown placement',
			start({ show }: TipAudit) {
				show()
			},
			async act({ host, trigger, observe, update }: TipAudit) {
				const panel = requireValue(host.querySelector<HTMLElement>('.tooltip'))
				await waitForCondition(
					'audit initial top placement',
					() => panel.getAttribute('data-popper-placement') === 'top',
				)
				await waitForDelay(40)
				trigger.style.top = '0px'
				update()
				await waitForFrame()
				await waitForDelay(40)
				observe('placement', panel.getAttribute('data-popper-placement'))
			},
			// A panel beside a trigger at the top edge stands inside Veneer's default padding.
			attributes: { 'data-bs-padding': '0' },
			expected: { placement: 'right' },
		},
		{
			scenario: 'update never shown',
			reached: [],
			panels: 0,
			async start({ host, trigger, component, events, observe, update }: TipAudit) {
				update()
				await waitForDelay(40)
				observe('hidden panels', host.querySelectorAll('.tooltip').length)
				observe('hidden description', trigger.hasAttribute('aria-describedby'))
				observe('hidden events', events.count)
				observe('hidden visible', component?.visible ?? Boolean(host.querySelector('.show')))
			},
			expected: {
				'hidden panels': 0,
				'hidden description': false,
				'hidden events': 0,
				'hidden visible': false,
			},
		},
		{
			scenario: 'write hidden',
			reached: [],
			async start({ host, trigger, component, events, observe, write }: TipAudit) {
				write()
				await waitForDelay(40)
				observe('hidden panels', host.querySelectorAll('.tooltip').length)
				observe('hidden description', trigger.hasAttribute('aria-describedby'))
				observe('hidden events', events.count)
				observe('hidden visible', component?.visible ?? Boolean(host.querySelector('.show')))
			},
			act({ host, observe, show }: TipAudit) {
				show()
				observe('written content', host.querySelector('.tooltip-inner')?.textContent)
			},
			expected: {
				'hidden panels': 0,
				'hidden description': false,
				'hidden events': 0,
				'hidden visible': false,
				'written content': 'Written',
			},
		},
		{
			scenario: 'whitespace trigger text',
			markup: '<span>   </span>',
			start({ show }: TipAudit) {
				show()
			},
			act({ trigger, observe }: TipAudit) {
				observe('label', trigger.getAttribute('aria-label'))
			},
			expected: { label: 'Hint' },
		},
		{
			scenario: 'author aria-label',
			markup: '',
			attributes: { 'aria-label': 'Author label' },
			start({ show }: TipAudit) {
				show()
			},
			act({ trigger, observe }: TipAudit) {
				observe('label', trigger.getAttribute('aria-label'))
			},
			expected: { label: 'Author label' },
		},
		{
			scenario: 'write disabled',
			panels: 0,
			start({ show }: TipAudit) {
				show()
			},
			act({ host, observe, disable, write }: TipAudit) {
				const panel = requireValue(host.querySelector<HTMLElement>('.tooltip'))
				disable()
				write()
				observe('old panel connected', panel.isConnected)
			},
			expected: { 'old panel connected': false },
			departure: { panels: 1, expected: { 'old panel connected': true } },
		},
		{
			scenario: 'write vetoed',
			panels: 0,
			start({ show }: TipAudit) {
				show()
			},
			act({ host, trigger, signal, observe, write }: TipAudit) {
				const panel = requireValue(host.querySelector<HTMLElement>('.tooltip'))
				trigger.addEventListener('show.bs.tooltip', (event) => event.preventDefault(), { signal })
				write()
				observe('old panel connected', panel.isConnected)
			},
			expected: { 'old panel connected': false },
			departure: { panels: 1, expected: { 'old panel connected': true } },
		},
		{
			scenario: 'leave during show transition',
			animated: true,
			reached: ['inserted'],
			panels: 0,
			start({ trigger }: TipAudit) {
				trigger.dispatchEvent(createPointerEvent('mouseover'))
			},
			async act({ trigger, events, observe }: TipAudit) {
				observe(
					'shown before leave',
					events.calls.some(([event]) => event.type === 'shown.bs.tooltip'),
				)
				trigger.dispatchEvent(createPointerEvent('mouseout'))
				await waitForCondition('audit leave finishes', () =>
					events.calls.some(([event]) => event.type === 'hidden.bs.tooltip'),
				)
				observe(
					'completion order',
					events.calls.map(([event]) => event.type.split('.')[0]),
				)
			},
			expected: {
				'shown before leave': false,
				'completion order': ['show', 'inserted', 'hide', 'shown', 'hidden'],
			},
		},
		...(['tooltip', 'popover'] as const).map((profile) => ({
			scenario: `${profile} panel ID prefix`,
			profile,
			start({ show }: TipAudit) {
				show()
			},
			act({ host, observe }: TipAudit) {
				observe(
					'profile prefix',
					requireValue(host.querySelector(`.${profile}`)).id.startsWith(profile),
				)
			},
			expected: { 'profile prefix': true },
		})),
		{
			scenario: 'destroyed delegator',
			delegated: true,
			disposed: true,
			reached: [],
			panels: 0,
			async start({ trigger, observe, destroy, find }: TipAudit) {
				destroy()
				trigger.dispatchEvent(createPointerEvent('mouseover'))
				await waitForDelay(40)
				observe('registered', Boolean(find()))
			},
			expected: { registered: false },
		},
	])('matches Bootstrap for $scenario', async (row) => {
		const { scenario, profile = 'tooltip', animated = false, delegated = false } = row
		const { reached = ['shown'], disposed = false } = row
		const plugin = profile === 'tooltip' ? 'Tooltip' : 'Popover'
		const markup =
			row.markup ?? '<b>Host</b><svg width="30" height="30"><rect width="30" height="30"/></svg>'
		const root = render(
			`<section id="tip-audit"><a id="trigger" title="Hint" data-bs-content="Body" data-bs-trigger="hover click" data-bs-animation="${animated}" style="position:fixed;left:200px;top:200px">${markup}</a></section>`,
		)
		const element = requireValue(root.querySelector<HTMLElement>('#trigger'))
		for (const [name, value] of Object.entries(row.attributes ?? {}))
			element.setAttribute(name, value)
		const oracle = await createOracle({ plugin, markup: root.innerHTML, frame: {} })
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			const bootstrap: unknown = Reflect.get(oracle.window, 'bootstrap')
			if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
			const constructor: unknown = Reflect.get(bootstrap, plugin)
			if (typeof constructor !== 'function') throw new Error('Missing tip constructor')
			const lookup: unknown = Reflect.get(constructor, 'getInstance')
			if (typeof lookup !== 'function') throw new Error('Missing instance lookup')
			for (const container of [oracle.root, root]) {
				const native = container === root
				const host = requireValue(container.querySelector<HTMLElement>('#tip-audit'))
				const trigger = requireValue(host.querySelector<HTMLElement>('#trigger'))
				const owner = delegated ? host : trigger
				const component = native
					? (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(owner, {
							container: host,
							animation: animated,
							...(delegated ? { selector: '#trigger', trigger: { hover: true } } : {}),
						})
					: undefined
				const reference = native
					? undefined
					: oracle.construct(owner, plugin, {
							container: host,
							animation: animated,
							...(delegated ? { selector: '#trigger', trigger: 'hover' } : {}),
						})
				const events = createRecorder<readonly [Event]>()
				const inputs = createRecorder<readonly [Event]>()
				const errors = createRecorder<readonly [Event]>()
				const controller = new AbortController()
				const realm = requireValue(host.ownerDocument.defaultView)
				const stop = recordWindowErrors(realm, errors.handler)
				for (const name of ['show', 'inserted', 'shown', 'hide', 'hidden'])
					host.addEventListener(`${name}.bs.${profile}`, events.handler, {
						signal: controller.signal,
					})
				for (const name of ['click', 'mouseover', 'mouseout'])
					host.addEventListener(name, inputs.handler, { signal: controller.signal })
				const observations = new Map<string, unknown>()
				const registry = new VeneerRegistry(document)
				const audit: TipAudit = {
					host,
					trigger,
					component,
					signal: controller.signal,
					events,
					observe: observations.set.bind(observations),
					show:
						reference?.call.bind(reference, 'show') ?? requireValue(component).show.bind(component),
					update:
						reference?.call.bind(reference, 'update') ??
						requireValue(component).update.bind(component),
					write:
						reference?.call.bind(reference, 'setContent', [{ '.tooltip-inner': 'Written' }]) ??
						requireValue(component).write.bind(component, { title: 'Written' }),
					disable:
						reference?.call.bind(reference, 'disable') ??
						requireValue(component).disable.bind(component),
					destroy:
						reference?.call.bind(reference, 'dispose') ??
						requireValue(component).destroy.bind(component),
					find: native
						? registry.component.bind(registry, createBootstrapTooltipPlugin(), trigger)
						: Reflect.apply.bind(Reflect, lookup, constructor, [trigger]),
				}
				try {
					await row.start(audit)
					for (const name of reached)
						await waitForCondition(
							`audit tip reaches ${name}`,
							() =>
								host.querySelector(`.${profile}.show`) !== null &&
								events.calls.some(([event]) => event.type === `${name}.bs.${profile}`),
						)
					await row.act?.(audit)
					expect({
						realm: native ? 'Veneer' : 'Bootstrap',
						...Object.fromEntries(observations),
					}).toEqual({
						realm: native ? 'Veneer' : 'Bootstrap',
						...row.expected,
						...(native ? row.departure?.expected : {}),
					})
					observations.set('panels', host.querySelectorAll(`.${profile}`).length)
					observations.set('visible', Boolean(host.querySelector(`.${profile}.show`)))
					observations.set(
						'events',
						events.calls.map(([event]) => [event.type, event.defaultPrevented]),
					)
					observations.set('errors', errors.count + (native ? 0 : oracle.errors.length))
					observations.set(
						'prevented',
						inputs.calls.map(([event]) => event.defaultPrevented),
					)
					expect(observations.get('errors')).toBe(0)
					expect(inputs.calls.every(([event]) => !event.defaultPrevented)).toBe(true)
					expect(observations.get('panels')).toBe(
						(native ? row.departure?.panels : undefined) ?? row.panels ?? 1,
					)
					transcripts.push([
						{
							label: scenario,
							readings: [...observations].map(([property, value]) => ({
								path: '$',
								property,
								value: JSON.stringify(value),
							})),
						},
					])
				} finally {
					controller.abort()
					stop()
					// Bootstrap refuses a second `dispose` on one instance.
					for (const release of disposed ? [] : [audit.destroy]) release()
					new VeneerRegistry(document).component(createBootstrapTooltipPlugin(), trigger)?.destroy()
				}
			}
			expect(
				ledger.compare(
					requireValue(transcripts[0]),
					requireValue(transcripts[1]),
					row.departure ? ledger.rows.filter((entry) => entry.scenario === scenario) : [],
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			oracle.destroy()
			root.remove()
		}
	})
})

describe.each(['tooltip', 'popover'] as const)('tip repairs %s', (profile) => {
	it.each([false, true])(
		'keeps an interactive tip inside an offcanvas trap with a container: %s',
		async (contained) => {
			const root = render(
				'<div class="offcanvas offcanvas-start" tabindex="-1"><button title="Hint" data-bs-content="Body" data-bs-animation="false" data-bs-trigger="manual">Host</button></div>',
			)
			const element = requireValue(root.querySelector<HTMLElement>('.offcanvas'))
			const host = requireValue(element.querySelector<HTMLElement>('button'))
			const offcanvas = createBootstrapOffcanvas(element)
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host, {
				content: { title: '<a href="#read">Read</a>', html: true },
				...(contained ? { container: element } : {}),
			})
			try {
				offcanvas.show()
				await waitForCondition('offcanvas focus trap activates', () => offcanvas.phase === 'shown')
				tip.show()
				const link = requireValue(tip.panel?.querySelector<HTMLElement>('a'))
				link.focus()
				expect(document.activeElement === link).toBe(contained)
				expect(element.contains(document.activeElement)).toBe(true)
			} finally {
				tip.destroy()
				offcanvas.destroy()
				root.remove()
			}
		},
	)
	it.each([false, true])(
		'keeps omitted first-render content from the template: custom=%s',
		async (custom) => {
			const root = render('<button title="Configured" data-bs-content="Body">Host</button>')
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const template =
				profile === 'tooltip'
					? '<div class="tooltip"><div class="tooltip-inner">Template title</div></div>'
					: '<div class="popover"><div class="popover-header">Template title</div><div class="popover-body"></div></div>'
			const oracle = await createOracle({
				plugin: profile === 'tooltip' ? 'Tooltip' : 'Popover',
				markup: root.innerHTML,
			})
			const reference = oracle.construct(
				requireValue(oracle.root.querySelector('button')),
				profile === 'tooltip' ? 'Tooltip' : 'Popover',
				{ animation: false, ...(custom ? { template } : {}) },
			)
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host, {
				animation: false,
				...(custom ? { content: { template } } : {}),
			})
			try {
				tip.write(profile === 'tooltip' ? {} : { body: 'Written body' })
				reference.call('setContent', [
					profile === 'tooltip' ? {} : { '.popover-body': 'Written body' },
				])
				reference.call('show')
				tip.show()
				const selector = profile === 'tooltip' ? '.tooltip-inner' : '.popover-header'
				expect(oracle.root.querySelector(selector)?.textContent).toBe(
					custom ? 'Template title' : '',
				)
				expect(tip.panel?.querySelector(selector)?.textContent).toBe(
					oracle.root.querySelector(selector)?.textContent,
				)
				expect(tip.panel?.querySelector('.popover-body')?.textContent).toBe(
					profile === 'popover' ? 'Written body' : undefined,
				)
			} finally {
				tip.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each([
		{ hovered: false, targets: [] },
		{ hovered: true, targets: ['button'] },
	])(
		'removes a hidden description when hovered re-show is refused: $hovered',
		async ({ hovered, targets }) => {
			const root = render(
				'<button title="Hint" data-bs-content="Body" style="position:fixed;left:200px;top:100px">Host</button>',
			)
			const oracle = await createOracle({
				plugin: profile === 'tooltip' ? 'Tooltip' : 'Popover',
				markup: root.innerHTML,
			})
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host, {
				delay: { show: 1000 },
				trigger: { hover: true, focus: false, click: false },
			})
			const readings: Array<string | undefined> = []
			try {
				for (const container of [oracle.root, root]) {
					root.style.visibility = container === root ? 'visible' : 'hidden'
					oracle.frame.style.visibility = container === oracle.root ? 'visible' : 'hidden'
					await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
					const element = requireValue(container.querySelector<HTMLElement>('button'))
					const reference =
						container === oracle.root
							? oracle.construct(element, profile === 'tooltip' ? 'Tooltip' : 'Popover', {
									delay: { show: 1000, hide: 0 },
									trigger: 'hover',
								})
							: undefined
					const show = reference?.call.bind(reference, 'show') ?? tip.show.bind(tip)
					const hide = reference?.call.bind(reference, 'hide') ?? tip.hide.bind(tip)
					const disable = reference?.call.bind(reference, 'disable') ?? tip.disable.bind(tip)
					const shown = createRecorder<readonly [Event]>()
					const entered = createRecorder<readonly [Event]>()
					element.addEventListener(`shown.bs.${profile}`, shown.handler)
					element.addEventListener('mouseover', entered.handler)
					show()
					await waitForCondition('initial tip shows', () => shown.count === 1)
					const panel = requireValue(
						element.ownerDocument.querySelector<HTMLElement>(`.${profile}`),
					)
					hide()
					for (const selector of targets)
						await sendProtocol('Input.dispatchMouseEvent', {
							type: 'mouseMoved',
							...readProtocolPoint(requireValue(container.querySelector<HTMLElement>(selector))),
						})
					expect(entered.count).toBe(hovered ? 1 : 0)
					disable()
					await waitForDelay(1200)
					expect(panel.classList.contains('show')).toBe(false)
					expect(panel.isConnected).toBe(hovered)
					expect(shown.count).toBe(1)
					readings.push(element.getAttribute('aria-describedby')?.replace(panel.id, '@panel'))
					reference?.call('dispose')
				}
				expect(readings[0]).toBe(hovered ? '@panel' : undefined)
				expect(readings[1]).toBeUndefined()
				const label = `tip-hover-description:${profile}`
				expect(
					ledger.compare(
						[{ label, readings: [{ path: 'host', property: 'hide', value: readings[0] }] }],
						[{ label, readings: [{ path: 'host', property: 'hide', value: readings[1] }] }],
						hovered
							? ledger.rows.filter(
									(row) =>
										row.scenario.startsWith('tip-hover-description:') && row.scenario === label,
								)
							: [],
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				// A resting cursor hovers whatever a later file renders under it, which pauses a carousel.
				await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
				tip.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each([
		{ ordered: false },
		{
			ordered: true,
			release(tip: BootstrapTooltipInterface | BootstrapPopoverInterface) {
				tip.destroy()
			},
		},
	])(
		'pins factory tip teardown before its container scope: $ordered',
		async ({ ordered, release }) => {
			const root = render(
				'<button data-bs-toggle="modal" data-bs-target="#tip-container">Open</button><div id="tip-container" class="modal" tabindex="-1"><div class="modal-dialog"><button title="Hint" data-bs-content="Body" data-bs-animation="false" data-bs-trigger="manual">Host</button></div></div>',
			)
			const scope = createVeneer(root, {
				plugins: [
					...createBootstrapPlugins(),
					createBootstrapTooltipPlugin({ boot: true }),
					createBootstrapPopoverPlugin({ boot: true }),
				],
			})
			const element = requireValue(root.querySelector<HTMLElement>('.modal'))
			requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="modal"]')).click()
			const modal = createBootstrapModal(element)
			const host = requireValue(element.querySelector<HTMLElement>('button'))
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host)
			try {
				await waitForCondition('scope modal opens', () => modal.phase === 'shown')
				tip.show()
				const panel = requireValue(tip.panel)
				expect(panel.parentElement).toBe(document.body)
				release?.(tip)
				scope.destroy()
				expect(modal.destroyed).toBe(true)
				expect(element.style.display).toBe('none')
				expect(tip.destroyed).toBe(ordered)
				expect(tip.visible).toBe(!ordered)
				expect(panel.isConnected).toBe(!ordered)
				expect(host.hasAttribute('aria-describedby')).toBe(!ordered)
			} finally {
				tip.destroy()
				scope.destroy()
				root.remove()
			}
		},
	)
	it('hides with its closest modal only', () => {
		const root = render(
			'<div class="modal show d-block"><div class="modal show d-block"><button title="Hint" data-bs-content="Body" data-bs-animation="false" data-bs-trigger="manual">Host</button></div></div>',
		)
		const outer = requireValue(root.querySelector<HTMLElement>('.modal'))
		const inner = requireValue(outer.querySelector<HTMLElement>('.modal'))
		const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
			requireValue(inner.querySelector<HTMLElement>('button')),
		)
		try {
			tip.show()
			outer.dispatchEvent(new Event('hide.bs.modal', { bubbles: true }))
			expect(tip.visible).toBe(true)
			inner.dispatchEvent(new Event('hide.bs.modal', { bubbles: true }))
			expect(tip.visible).toBe(false)
		} finally {
			tip.destroy()
			root.remove()
		}
	})
	it.each([false, true])(
		'keeps an interactive tip inside its focus trap with a container: %s',
		async (contained) => {
			const root = render(
				'<div class="modal" tabindex="-1"><div class="modal-dialog"><button title="Hint" data-bs-content="Body" data-bs-animation="false" data-bs-trigger="manual">Host</button></div></div>',
			)
			const element = requireValue(root.querySelector<HTMLElement>('.modal'))
			const host = requireValue(element.querySelector<HTMLElement>('button'))
			const modal = createBootstrapModal(element)
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host, {
				content: { title: '<a href="#read">Read</a>', html: true },
				...(contained ? { container: element } : {}),
			})
			try {
				modal.show()
				await waitForCondition('modal focus trap activates', () => modal.phase === 'shown')
				tip.show()
				const link = requireValue(tip.panel?.querySelector<HTMLElement>('a'))
				link.focus()
				expect(document.activeElement === link).toBe(contained)
				expect(element.contains(document.activeElement)).toBe(true)
			} finally {
				tip.destroy()
				modal.destroy()
				root.remove()
			}
		},
	)
	it('reserves a delegated subtree before document boot', async () => {
		const root = render(
			`<section><button data-bs-toggle="${profile}" title="Child" data-bs-content="Body" data-bs-animation="false">Host</button></section>`,
		)
		const section = requireValue(root.querySelector<HTMLElement>('section'))
		const host = requireValue(section.querySelector<HTMLElement>('button'))
		const subtree = createVeneer(section, { plugins: [] })
		const scope = createVeneer(document, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const registry = new VeneerRegistry(document)
		const context =
			profile === 'tooltip'
				? registry.context(createBootstrapTooltipPlugin())
				: registry.context(createBootstrapPopoverPlugin())
		const parent = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
			section,
			{
				selector: 'button',
				content: { title: 'Parent' },
			},
		)
		try {
			const open =
				profile === 'tooltip'
					? host.dispatchEvent.bind(host, createPointerEvent('mouseover'))
					: host.click.bind(host)
			expect(context.component(host)).toBeUndefined()
			open()
			await waitForCondition(
				'delegated child opens after document boot',
				() => context.component(host)?.visible === true,
			)
			expect(context.component(host)?.panel?.textContent).toBe(
				profile === 'tooltip' ? 'Parent' : 'ParentBody',
			)
		} finally {
			context.component(host)?.destroy()
			parent.destroy()
			scope.destroy()
			subtree.destroy()
			root.remove()
		}
	})
	it('merges previously rendered slots on a partial write', async () => {
		const root = render(
			'<button title="Configured" data-bs-content="Body" data-bs-animation="false" data-bs-trigger="manual">Host</button>',
		)
		const oracle = await createOracle({
			plugin: profile === 'tooltip' ? 'Tooltip' : 'Popover',
			markup: root.innerHTML,
		})
		const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
			requireValue(root.querySelector<HTMLElement>('button')),
		)
		const reference = oracle.construct(
			requireValue(oracle.root.querySelector('button')),
			profile === 'tooltip' ? 'Tooltip' : 'Popover',
		)
		try {
			tip.show()
			reference.call('show')
			expect(tip.panel?.textContent).toBe(oracle.root.querySelector(`.${profile}`)?.textContent)
			tip.write({ title: 'Written' })
			reference.call('setContent', [
				{ [profile === 'tooltip' ? '.tooltip-inner' : '.popover-header']: 'Written' },
			])
			const expected = profile === 'tooltip' ? 'Written' : 'WrittenBody'
			expect(oracle.root.querySelector(`.${profile}`)?.textContent).toBe(expected)
			expect(tip.panel?.textContent).toBe(expected)
		} finally {
			tip.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it.each(TIP_OFFSET_CASES)('forwards the supplied offset: %s', async (source) => {
		const distance = profile === 'tooltip' ? 6 : 8
		const value = source === 'nondefault' ? 12 : distance
		const attribute =
			source === 'array' || source === 'nondefault'
				? `data-bs-offset="[0,${value}]"`
				: source === 'string'
					? `data-bs-offset="0,${value}"`
					: ''
		const root = render(
			`<section ${attribute} data-bs-animation="false"><button title="Configured" data-bs-content="Body" data-bs-placement="bottom" data-bs-offset="[0,30]" style="position:fixed;left:300px;top:200px">Host</button></section>`,
		)
		const oracle = await createOracle({
			plugin: profile === 'tooltip' ? 'Tooltip' : 'Popover',
			markup: root.innerHTML,
		})
		const parent = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
			requireValue(root.querySelector<HTMLElement>('section')),
			{
				selector: 'button',
				...(source === 'options' ? { position: { offset: { skid: 0, distance } } } : {}),
			},
		)
		try {
			oracle.construct(
				requireValue(oracle.root.querySelector('section')),
				profile === 'tooltip' ? 'Tooltip' : 'Popover',
				{ selector: 'button', ...(source === 'options' ? { offset: [0, distance] } : {}) },
			)
			const gaps: number[] = []
			for (const container of [oracle.root, root]) {
				const host = requireValue(container.querySelector<HTMLElement>('button'))
				const open =
					profile === 'tooltip'
						? host.dispatchEvent.bind(host, createPointerEvent('mouseover'))
						: host.click.bind(host)
				open()
				await waitForCondition('delegated panel shows', () =>
					Boolean(container.ownerDocument.querySelector(`.${profile}.show`)),
				)
				await waitForFrame()
				await waitForFrame()
				const panel = requireValue(
					container.ownerDocument.querySelector<HTMLElement>(`.${profile}.show`),
				)
				expect(panel.getAttribute('data-popper-placement')).toBe('bottom')
				gaps.push(panel.getBoundingClientRect().top - host.getBoundingClientRect().bottom)
			}
			expect(gaps[0]).toBeCloseTo(source === 'absent' ? 30 : value, 0)
			expect(gaps[1]).toBeCloseTo(requireValue(gaps[0]), 0)
		} finally {
			const child = requireValue(root.querySelector<HTMLElement>('button'))
			new VeneerRegistry(document)
				.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
					profile === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
					child,
				)
				?.destroy()
			parent.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it.each([
		{
			disabled: false,
			async settle(_disable: () => unknown, events: { readonly count: number }) {
				await waitForCondition('delayed show completes', () => events.count === 3)
			},
		},
		{
			disabled: true,
			async settle(disable: () => unknown) {
				disable()
				await waitForDelay(550)
			},
		},
	])(
		'removes the hidden token with a pending re-show, disabled=$disabled',
		async ({ disabled, settle }) => {
			const root = render(
				'<button title="Configured" data-bs-content="Body" data-bs-trigger="manual">Host</button>',
			)
			const oracle = await createOracle({
				plugin: profile === 'tooltip' ? 'Tooltip' : 'Popover',
				markup: root.innerHTML,
			})
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host, {
				delay: { show: 500 },
			})
			try {
				for (const container of [oracle.root, root]) {
					const element = requireValue(container.querySelector<HTMLElement>('button'))
					const reference =
						container === oracle.root
							? oracle.construct(element, profile === 'tooltip' ? 'Tooltip' : 'Popover', {
									delay: { show: 500, hide: 0 },
								})
							: undefined
					const events = createRecorder<readonly [Event]>()
					element.addEventListener(`shown.bs.${profile}`, events.handler)
					element.addEventListener(`hidden.bs.${profile}`, events.handler)
					const show = reference?.call.bind(reference, 'show') ?? tip.show.bind(tip)
					const hide = reference?.call.bind(reference, 'hide') ?? tip.hide.bind(tip)
					const toggle = reference?.call.bind(reference, 'toggle') ?? tip.toggle.bind(tip)
					const disable = reference?.call.bind(reference, 'disable') ?? tip.disable.bind(tip)
					show()
					await waitForCondition('initial show completes', () => events.count === 1)
					const panel = requireValue(
						container.ownerDocument.querySelector<HTMLElement>(`.${profile}`),
					)
					hide()
					toggle()
					await waitForCondition('hide completes before delayed show', () => events.count === 2)
					expect(panel.isConnected).toBe(true)
					expect(element.hasAttribute('aria-describedby')).toBe(false)
					await settle(disable, events)
					expect(element.hasAttribute('aria-describedby')).toBe(!disabled)
					expect(panel.isConnected).toBe(disabled)
					expect(events.count).toBe(disabled ? 2 : 3)
					expect(element.getAttribute('aria-describedby')).not.toBe(panel.id)
					expect(container.ownerDocument.querySelectorAll(`.${profile}.show`)).toHaveLength(
						disabled ? 0 : 1,
					)
					reference?.call('dispose')
				}
			} finally {
				tip.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each(['empty', 'throw'] as const)(
		'removes only the previous token after a %s renderer',
		(failure) => {
			const root = render(
				'<button title="Configured" data-bs-content="Body" aria-describedby="author tooltip-author popover-author" data-bs-animation="false" data-bs-trigger="manual">Host</button>',
			)
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const other = (profile === 'tooltip' ? createBootstrapPopover : createBootstrapTooltip)(host)
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host, {
				sanitize: {
					transform: (html) => {
						if (!host.hasAttribute('data-refuse')) return html
						if (failure === 'throw') throw new Error('render refused')
						return ''
					},
				},
			})
			try {
				other.show()
				tip.show()
				const old = requireValue(tip.panel)
				const retained = requireValue(other.panel)
				host.setAttribute('data-refuse', '')
				const result = attempt(() => tip.show())
				expect(result.success).toBe(failure !== 'throw')
				expect(result.success ? undefined : result.error).toEqual(
					failure === 'throw' ? new Error('render refused') : undefined,
				)
				expect(old.isConnected).toBe(false)
				expect(tip.panel).toBeUndefined()
				expect(host.getAttribute('aria-describedby')).toBe(
					`author tooltip-author popover-author ${retained.id}`,
				)
				tip.destroy()
				expect(retained.isConnected).toBe(true)
				other.destroy()
				expect(host.getAttribute('aria-describedby')).toBe('author tooltip-author popover-author')
			} finally {
				tip.destroy()
				other.destroy()
				root.remove()
			}
		},
	)
	it.each(TIP_CONTENT_CASES)(
		'gates configured content before rendering: $name',
		async ({ attributes, content, shown }) => {
			const root = render(
				`<button ${attributes} data-bs-animation="false" data-bs-trigger="manual">Host</button>`,
			)
			const oracle = await createOracle({
				plugin: profile === 'tooltip' ? 'Tooltip' : 'Popover',
				markup: root.innerHTML,
			})
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host)
			const reference = oracle.construct(
				requireValue(oracle.root.querySelector('button')),
				profile === 'tooltip' ? 'Tooltip' : 'Popover',
			)
			try {
				tip.write(content)
				reference.call('setContent', [
					Object.fromEntries(
						Object.entries(content).map(([key, value]) => [
							key === 'body'
								? '.popover-body'
								: profile === 'tooltip'
									? '.tooltip-inner'
									: '.popover-header',
							value,
						]),
					),
				])
				tip.show()
				reference.call('show')
				const panel = oracle.root.querySelector(`.${profile}`)
				expect(Boolean(panel)).toBe(shown)
				expect(tip.visible).toBe(shown)
				expect(tip.panel?.textContent).toBe(panel?.textContent ?? undefined)
				expect(
					[
						...(tip.panel?.querySelectorAll('.tooltip-inner, .popover-header, .popover-body') ??
							[]),
					].map((slot) => [slot.className, slot.textContent]),
				).toEqual(
					[
						...(panel?.querySelectorAll('.tooltip-inner, .popover-header, .popover-body') ?? []),
					].map((slot) => [slot.className, slot.textContent]),
				)
				tip.hide()
				tip.show()
				expect(tip.panel?.textContent).toBe(panel?.textContent ?? undefined)
			} finally {
				tip.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
})

describe('Tip profile contracts', () => {
	it.each(['tooltip', 'popover'] as const)(
		'measures booted %s children alongside delegation',
		async (profile) => {
			const root = render(
				`<section><button data-bs-toggle="${profile}" title="Hint" data-bs-content="Body" data-bs-animation="false">Child</button></section>`,
			)
			const oracle = await createOracle({ plugin: 'Tooltip', markup: root.innerHTML })
			const scope = createVeneer(root, {
				plugins: [
					...createBootstrapPlugins(),
					createBootstrapTooltipPlugin({ boot: true }),
					createBootstrapPopoverPlugin({ boot: true }),
				],
			})
			const parent = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				requireValue(root.querySelector<HTMLElement>('section')),
				{ selector: 'button', position: { side: 'bottom' } },
			)
			const readings: number[][] = []
			try {
				oracle.construct(
					requireValue(oracle.root.querySelector<HTMLElement>('button')),
					profile === 'tooltip' ? 'Tooltip' : 'Popover',
				)
				oracle.construct(
					requireValue(oracle.root.querySelector<HTMLElement>('section')),
					profile === 'tooltip' ? 'Tooltip' : 'Popover',
					{ selector: 'button', placement: 'bottom' },
				)
				for (const container of [oracle.root, root]) {
					const host = requireValue(container.querySelector<HTMLElement>('button'))
					const [open, close] =
						profile === 'tooltip'
							? [
									host.dispatchEvent.bind(host, createPointerEvent('mouseover')),
									host.dispatchEvent.bind(host, createPointerEvent('mouseout')),
								]
							: [host.click.bind(host), host.click.bind(host)]
					const events = createRecorder<readonly [Event]>()
					host.addEventListener(`show.bs.${profile}`, events.handler)
					host.addEventListener(`hide.bs.${profile}`, events.handler)
					open()
					await waitForDelay(30)
					const shown = container.ownerDocument.querySelectorAll(`.${profile}.show`).length
					close()
					await waitForDelay(30)
					readings.push([
						shown,
						container.ownerDocument.querySelectorAll(`.${profile}.show`).length,
						events.count,
					])
				}
				expect(readings[1]).toEqual(readings[0])
				expect(readings[0]).toEqual([1, 0, 2])
			} finally {
				parent.destroy()
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('measures a click-created consumer popover on its first click', async () => {
		const root = render(
			'<button data-bs-toggle="popover" data-bs-content="Body" data-bs-animation="false">Host</button>',
		)
		const plugin = buildPlugin<BootstrapPopoverInterface>({
			name: 'popover',
			is: createBootstrapPopoverPlugin().is,
			create: (element, context) => new BootstrapTip(element, context, {}, 'popover'),
			routes: [{ event: 'click', selector: '[data-bs-toggle="popover"]', execute: () => {} }],
		})
		const scope = createVeneer(root, { plugins: [plugin] })
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		try {
			host.click()
			await waitForDelay(20)
			expect(new VeneerRegistry(document).component(plugin, host)?.visible).toBe(true)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it.each(['tooltip', 'popover'] as const)(
		'keeps %s events, hooks, enablement, and replacement independent',
		async (profile) => {
			const host = document.createElement('button')
			host.setAttribute('title', 'Hint')
			host.setAttribute('data-bs-content', 'Body')
			host.setAttribute('data-bs-animation', 'false')
			document.body.append(host)
			const first = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host)
			const second = (profile === 'tooltip' ? createBootstrapPopover : createBootstrapTooltip)(host)
			const firstEvents = createRecorder<readonly [Event]>()
			const secondEvents = createRecorder<readonly [Event]>()
			const replacement = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				host,
				{
					on: { open: firstEvents.handler },
				},
			)
			expect(second.destroyed).toBe(false)
			const retained = (profile === 'tooltip' ? createBootstrapPopover : createBootstrapTooltip)(
				host,
				{
					on: { open: secondEvents.handler },
				},
			)
			try {
				expect(first.destroyed).toBe(true)
				expect(second.destroyed).toBe(true)
				replacement.toggle()
				retained.toggle()
				await waitForDelay(20)
				expect(firstEvents.calls.map(([event]) => event.type)).toEqual([`shown.bs.${profile}`])
				expect(secondEvents.calls.map(([event]) => event.type)).toEqual([
					`shown.bs.${retained.profile}`,
				])
				replacement.toggle()
				await waitForDelay(20)
				expect(replacement.visible).toBe(false)
				expect(retained.visible).toBe(true)
				replacement.disable()
				replacement.show()
				retained.hide()
				retained.show()
				expect(replacement.visible).toBe(false)
				expect(retained.visible).toBe(true)
				expect(secondEvents.count).toBe(2)
				replacement.destroy()
				retained.hide()
				retained.show()
				expect(firstEvents.count).toBe(1)
				expect(secondEvents.count).toBe(3)
			} finally {
				replacement.destroy()
				retained.destroy()
				host.remove()
			}
		},
	)
	it.each(['tooltip', 'popover'] as const)('tears down only the scoped %s profile', (profile) => {
		const root = render(
			`<button data-bs-toggle="${profile}" title="Hint" data-bs-content="Body" data-bs-animation="false">Host</button>`,
		)
		const scope = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		const scoped = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(host)
		const retained = (profile === 'tooltip' ? createBootstrapPopover : createBootstrapTooltip)(host)
		try {
			scoped.show()
			retained.show()
			scope.destroy()
			expect(scoped.destroyed).toBe(true)
			expect(retained.destroyed).toBe(false)
			expect(retained.visible).toBe(true)
			expect(host.getAttribute('aria-describedby')?.split(/\s+/u)).toContain(
				requireValue(retained.panel).id,
			)
			expect(host.hasAttribute('title')).toBe(false)
		} finally {
			scope.destroy()
			retained.destroy()
			root.remove()
		}
	})
	it.each(['tooltip', 'popover'] as const)(
		'assigns delegated %s children to their delegator creator',
		async (profile) => {
			const root = render(
				'<section id="scoped"><button class="child" title="Scoped">Host</button></section><section id="factory"><button class="child" title="Factory">Host</button></section>',
			)
			const plugin: ReturnType<
				typeof buildPlugin<BootstrapTooltipInterface | BootstrapPopoverInterface>
			> =
				profile === 'tooltip'
					? buildPlugin<BootstrapTooltipInterface>({
							name: profile,
							is: createBootstrapTooltipPlugin().is,
							create: (element, context) =>
								new BootstrapTip(
									element,
									context,
									{
										selector: '.child',
										animation: false,
										trigger: { hover: true, click: false, focus: false },
									},
									'tooltip',
								),
							boot: { selector: '#scoped' },
						})
					: buildPlugin<BootstrapPopoverInterface>({
							name: profile,
							is: createBootstrapPopoverPlugin().is,
							create: (element, context) =>
								new BootstrapTip(
									element,
									context,
									{
										selector: '.child',
										animation: false,
										trigger: { hover: true, click: false, focus: false },
									},
									'popover',
								),
							boot: { selector: '#scoped' },
						})
			const scope = createVeneer(root, { plugins: [plugin] })
			const parent = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				requireValue(root.querySelector<HTMLElement>('#factory')),
				{
					selector: '.child',
					animation: false,
					trigger: { hover: true, click: false, focus: false },
				},
			)
			const registry = new VeneerRegistry(document)
			const scopedHost = requireValue(root.querySelector<HTMLElement>('#scoped .child'))
			const factoryHost = requireValue(root.querySelector<HTMLElement>('#factory .child'))
			try {
				scopedHost.dispatchEvent(createPointerEvent('mouseover'))
				factoryHost.dispatchEvent(createPointerEvent('mouseover'))
				await waitForDelay(20)
				const scoped = requireValue(registry.component(plugin, scopedHost))
				const owned = requireValue(registry.component(plugin, factoryHost))
				expect(scoped.visible && owned.visible).toBe(true)
				scope.destroy()
				expect(scoped.destroyed).toBe(true)
				expect(owned.destroyed).toBe(false)
				parent.destroy()
				expect(owned.destroyed).toBe(false)
			} finally {
				registry.component(plugin, scopedHost)?.destroy()
				registry.component(plugin, factoryHost)?.destroy()
				parent.destroy()
				scope.destroy()
				root.remove()
			}
		},
	)
	it('pins incompatible profile interfaces', () => {
		expectTypeOf<BootstrapTooltipInterface>().not.toExtend<BootstrapPopoverInterface>()
		expectTypeOf<BootstrapPopoverInterface>().not.toExtend<BootstrapTooltipInterface>()
	})
	it.each(['tooltip', 'popover'] as const)(
		'keeps shared host tokens and title in %s creation order',
		(profile) => {
			const host = document.createElement('button')
			host.setAttribute('title', 'Hint')
			host.setAttribute('aria-describedby', 'author')
			host.style.setProperty('anchor-name', '--author')
			document.body.append(host)
			const first = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				host,
				{
					animation: false,
					content: { title: 'Hint' },
				},
			)
			const second = (profile === 'tooltip' ? createBootstrapPopover : createBootstrapTooltip)(
				host,
				{
					animation: false,
					content: { title: 'Hint' },
				},
			)
			try {
				first.show()
				second.show()
				const firstPanel = requireValue(first.panel)
				const secondPanel = requireValue(second.panel)
				expect(host.getAttribute('aria-describedby')?.split(/\s+/u)).toEqual([
					'author',
					firstPanel.id,
					secondPanel.id,
				])
				expect(host.style.getPropertyValue('anchor-name').split(/,\s*/u)).toEqual([
					'--author',
					firstPanel.style.getPropertyValue('position-anchor'),
					secondPanel.style.getPropertyValue('position-anchor'),
				])
				first.hide()
				expect(host.getAttribute('aria-describedby')?.split(/\s+/u)).toEqual([
					'author',
					secondPanel.id,
				])
				first.destroy()
				expect(host.hasAttribute('title')).toBe(false)
				expect(second.visible).toBe(true)
				expect(host.style.getPropertyValue('anchor-name').split(/,\s*/u)).toEqual([
					'--author',
					secondPanel.style.getPropertyValue('position-anchor'),
				])
				second.destroy()
				expect(host.getAttribute('title')).toBe('Hint')
				expect(host.getAttribute('aria-describedby')).toBe('author')
				expect(host.style.getPropertyValue('anchor-name')).toBe('--author')
			} finally {
				first.destroy()
				second.destroy()
				host.remove()
			}
		},
	)
	it.each(['tooltip', 'popover'] as const)(
		'uses child markup and calls the %s parent hook once',
		async (profile) => {
			const host = render(
				'<section><button class="child" data-bs-title="Child" data-bs-content="Body" data-bs-placement="bottom" data-bs-custom-class="child-panel" data-bs-animation="false">Host</button></section>',
			)
			const parent = requireValue(host.querySelector<HTMLElement>('section'))
			const child = requireValue(host.querySelector<HTMLElement>('button'))
			const hook = createRecorder<readonly [Event]>()
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				parent,
				{
					selector: '.child',
					trigger: { click: true, hover: false, focus: false },
					on: { show: hook.handler },
				},
			)
			const plugin =
				profile === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin()
			const registry = new VeneerRegistry(document)
			try {
				child.click()
				await waitForDelay(20)
				const delegated = requireValue(
					registry.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(plugin, child),
				)
				expect(delegated.visible).toBe(true)
				expect(delegated.panel?.classList.contains('child-panel')).toBe(true)
				expect(delegated.panel?.classList.contains('fade')).toBe(false)
				expect(delegated.panel?.textContent).toBe(profile === 'tooltip' ? 'Child' : 'ChildBody')
				expect(hook.count).toBe(1)
			} finally {
				registry
					.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(plugin, child)
					?.destroy()
				tip.destroy()
				host.remove()
			}
		},
	)
	it('leaves inserted and destroyed popover hosts inert until a factory call', async () => {
		const root = render('<section></section>')
		const engine = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const host = document.createElement('button')
		host.setAttribute('data-bs-toggle', 'popover')
		host.setAttribute('data-bs-content', 'Body')
		root.append(host)
		try {
			host.click()
			await waitForDelay(20)
			expect(
				new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), host),
			).toBeUndefined()
			const popover = createBootstrapPopover(host, { animation: false })
			popover.destroy()
			host.click()
			await waitForDelay(20)
			expect(
				new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), host),
			).toBeUndefined()
		} finally {
			new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), host)?.destroy()
			engine.destroy()
			root.remove()
		}
	})
	it('pins factory profiles, writable content, and plugin construction', () => {
		const host = document.createElement('button')
		const tooltip = createBootstrapTooltip(host)
		const popover = createBootstrapPopover(host)
		try {
			expectTypeOf(tooltip.profile).toEqualTypeOf<'tooltip'>()
			expectTypeOf(popover.profile).toEqualTypeOf<'popover'>()
			expectTypeOf(tooltip.write).parameter(0).toEqualTypeOf<BootstrapTooltipContent>()
			expectTypeOf(popover.write).parameter(0).toEqualTypeOf<BootstrapPopoverContent>()
			expectTypeOf(
				createBootstrapTooltipPlugin().create,
			).returns.toEqualTypeOf<BootstrapTooltipInterface>()
		} finally {
			tooltip.destroy()
			popover.destroy()
		}
	})
	it('refuses the other profile in each plugin guard', () => {
		const tooltipHost = document.createElement('button')
		const popoverHost = document.createElement('button')
		const tooltip = createBootstrapTooltip(tooltipHost)
		const popover = createBootstrapPopover(popoverHost)
		try {
			expect(createBootstrapTooltipPlugin().is(tooltip)).toBe(true)
			expect(createBootstrapPopoverPlugin().is(popover)).toBe(true)
			expect(createBootstrapTooltipPlugin().is(popover)).toBe(false)
			expect(createBootstrapPopoverPlugin().is(tooltip)).toBe(false)
		} finally {
			tooltip.destroy()
			popover.destroy()
		}
	})
	it('finds no tooltip on a host carrying only a popover', () => {
		const host = document.createElement('button')
		const popover = createBootstrapPopover(host)
		try {
			const registry = new VeneerRegistry(document)
			expect(registry.component(createBootstrapPopoverPlugin(), host)).toBe(popover)
			expect(registry.component(createBootstrapTooltipPlugin(), host)).toBeUndefined()
		} finally {
			popover.destroy()
		}
	})
	it.each(['tooltip', 'popover'] as const)(
		'keeps the other profile live after destroying %s on one host',
		(profile) => {
			const host = document.createElement('button')
			document.body.append(host)
			const tooltip = createBootstrapTooltip(host, { animation: false, content: { title: 'Hint' } })
			const popover = createBootstrapPopover(host, {
				animation: false,
				content: { body: 'Details' },
			})
			try {
				expect(tooltip).not.toBe(popover)
				expect(tooltip.profile).toBe('tooltip')
				expect(popover.profile).toBe('popover')
				const destroyed = profile === 'tooltip' ? tooltip : popover
				const retained = profile === 'tooltip' ? popover : tooltip
				destroyed.destroy()
				expect(destroyed.destroyed).toBe(true)
				expect(retained.destroyed).toBe(false)
				const registry = new VeneerRegistry(document)
				expect(
					registry.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
						profile === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
						host,
					),
				).toBeUndefined()
				expect(
					registry.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
						profile === 'tooltip' ? createBootstrapPopoverPlugin() : createBootstrapTooltipPlugin(),
						host,
					),
				).toBe(retained)
				retained.show()
				expect(retained.visible).toBe(true)
				expect(retained.panel?.textContent).toBe(profile === 'tooltip' ? 'Details' : 'Hint')
			} finally {
				tooltip.destroy()
				popover.destroy()
				host.remove()
			}
		},
	)
	it.each(['tooltip', 'popover'] as const)(
		'keeps the delegating parent profile for a %s child',
		async (profile) => {
			const host = document.createElement('section')
			const child = document.createElement('button')
			child.className = 'child'
			host.append(child)
			document.body.append(host)
			const parent = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				host,
				{
					selector: '.child',
					animation: false,
					trigger: { click: true, hover: false, focus: false },
					content: { title: 'Delegated' },
				},
			)
			const registry = new VeneerRegistry(document)
			const plugin =
				profile === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin()
			try {
				child.click()
				const delegated = requireValue(
					registry.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(plugin, child),
				)
				expect(delegated.profile).toBe(parent.profile)
				expect(delegated.profile).toBe(profile)
				await waitForCondition(
					'delegated tip shown after its trigger delay',
					() => delegated.visible,
				)
				expect(delegated.visible).toBe(true)
				expect(
					registry.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
						profile === 'tooltip' ? createBootstrapPopoverPlugin() : createBootstrapTooltipPlugin(),
						child,
					),
				).toBeUndefined()
			} finally {
				registry
					.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(plugin, child)
					?.destroy()
				parent.destroy()
				host.remove()
			}
		},
	)
})

describe.each(['tooltip', 'popover'] as const)('Tip initialization: %s', (plugin) => {
	it('holds show and hide during bounded delay windows and then completes', async () => {
		const fixture = plugin === 'tooltip' ? buildTooltip() : buildPopover()
		document.body.append(fixture.element)
		const tip = (plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
			fixture.element,
			{
				trigger: { hover: true, focus: false, click: false },
				delay: { show: 50, hide: 50 },
			},
		)
		try {
			fixture.element.dispatchEvent(createPointerEvent('mouseover'))
			await waitForDelay(10)
			expect(tip.visible).toBe(false)
			await waitForCondition('tip shown after delay', () => tip.visible)
			expect(tip.visible).toBe(true)
			fixture.element.dispatchEvent(createPointerEvent('mouseout'))
			await waitForDelay(10)
			expect(tip.visible).toBe(true)
			await waitForCondition('tip hidden after delay', () => !tip.visible)
			expect(tip.visible).toBe(false)
		} finally {
			new VeneerRegistry(document)
				.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
					plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
					fixture.element,
				)
				?.destroy()
			fixture.element.remove()
		}
	})
	it('replaces a markup lifetime at boot and keeps a configured factory lifetime', () => {
		const fixture = plugin === 'tooltip' ? buildTooltip() : buildPopover()
		document.body.append(fixture.element)
		const engine = createVeneer(document, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const owner = new VeneerRegistry(document)
		const boot = requireValue(
			owner.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
				plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
				fixture.element,
			),
		)
		try {
			expect(
				(plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(fixture.element),
			).toBe(boot)
			const tip = (plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				fixture.element,
				{
					content: { title: 'Configured' },
				},
			)
			expect(boot.destroyed).toBe(true)
			expect(tip).not.toBe(boot)
			expect(
				(plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(fixture.element),
			).toBe(tip)
			expect(
				(plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(fixture.element, {
					animation: true,
				}),
			).toBe(tip)
			tip.show()
			expect(tip.panel?.textContent).toBe(
				plugin === 'tooltip' ? 'Configured' : 'ConfiguredPlacement message',
			)
		} finally {
			new VeneerRegistry(document)
				.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
					plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
					fixture.element,
				)
				?.destroy()
			engine.destroy()
			fixture.element.remove()
		}
	})
	it('projects markup leaves and refuses the tooltip config and sanitizer attributes', () => {
		const fixture = plugin === 'tooltip' ? buildTooltip() : buildPopover()
		fixture.element.setAttribute('data-bs-config', '{"title":"Wrong","html":false}')
		fixture.element.setAttribute('data-bs-title', '<b>Safe</b><img onerror="unsafe()">')
		fixture.element.setAttribute('data-bs-html', 'true')
		fixture.element.setAttribute('data-bs-sanitize', 'false')
		fixture.element.setAttribute('data-bs-allow-list', '{"img":["onerror"]}')
		fixture.element.setAttribute('data-bs-placement', 'bottom')
		fixture.element.setAttribute('data-bs-custom-class', 'message')
		fixture.element.style.cssText = 'position:fixed;left:20px;top:150px'
		document.body.append(fixture.element)
		const tip = (plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
			fixture.element,
			{
				position: { side: 'right' },
			},
		)
		try {
			tip.show()
			expect(tip.panel?.querySelector('b')?.textContent).toBe('Safe')
			expect(tip.panel?.querySelector('[onerror]')).toBeNull()
			expect(tip.panel?.classList.contains('message')).toBe(true)
			expect(tip.placement).toBe('right')
			expect(tip.phase).toBe('shown')
		} finally {
			new VeneerRegistry(document)
				.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
					plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
					fixture.element,
				)
				?.destroy()
			fixture.element.remove()
		}
	})
	it('binds veto and lifecycle hooks, supports enable and write, and tears listeners down', async () => {
		const fixture = plugin === 'tooltip' ? buildTooltip() : buildPopover()
		document.body.append(fixture.element)
		const events = createRecorder<readonly [string]>()
		const tip = (plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
			fixture.element,
			{
				on: {
					show: (event) => {
						events.handler(event.type)
						if (fixture.element.hasAttribute('data-veto')) event.preventDefault()
					},
					insert: (event) => events.handler(event.type),
					open: (event) => events.handler(event.type),
					hide: (event) => events.handler(event.type),
					close: (event) => events.handler(event.type),
				},
			},
		)
		try {
			tip.disable()
			tip.show()
			tip.toggle()
			expect(tip.enabled).toBe(false)
			expect(events.count).toBe(0)
			tip.enable()
			fixture.element.setAttribute('data-veto', '')
			tip.show()
			expect(tip.panel).toBeUndefined()
			fixture.element.removeAttribute('data-veto')
			tip.show()
			const previous = requireValue(tip.panel)
			tip.write({ title: 'Updated' })
			expect(tip.panel).toBe(previous)
			expect(previous.textContent).toBe(
				plugin === 'tooltip' ? 'Updated' : 'UpdatedPlacement message',
			)
			tip.update()
			await waitForFrame()
			tip.hide()
			expect(tip.phase).toBe('hidden')
			expect(fixture.element.hasAttribute('aria-describedby')).toBe(false)
			expect(events.calls.flat()).toEqual([
				`show.bs.${plugin}`,
				`show.bs.${plugin}`,
				`inserted.bs.${plugin}`,
				`shown.bs.${plugin}`,
				`hide.bs.${plugin}`,
				`hidden.bs.${plugin}`,
			])
			events.clear()
			tip.destroy()
			tip.enable()
			tip.disable()
			tip.toggle()
			tip.show()
			tip.hide()
			tip.update()
			tip.write({ title: 'After destruction' })
			fixture.element.dispatchEvent(new Event(`show.bs.${plugin}`))
			expect(events.count).toBe(0)
			expect(tip.destroyed).toBe(true)
			expect(tip.panel).toBeUndefined()
			expect(tip.placement).toBeUndefined()
		} finally {
			new VeneerRegistry(document)
				.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
					plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
					fixture.element,
				)
				?.destroy()
			fixture.element.remove()
		}
	})
	it.each([
		{
			pending: 'delay',
			begin(element: HTMLElement) {
				element.dispatchEvent(createPointerEvent('mouseover'))
			},
		},
		{
			pending: 'transition',
			begin(_element: HTMLElement, tip: BootstrapTooltipInterface | BootstrapPopoverInterface) {
				tip.show()
			},
		},
	])(
		'aborts pending $pending and releases its generated panel within a bounded no-event window',
		async ({ pending, begin }) => {
			const fixture = plugin === 'tooltip' ? buildTooltip() : buildPopover()
			document.body.append(fixture.element)
			const opened = createRecorder<readonly [Event]>()
			const tip = (plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				fixture.element,
				{
					animation: pending === 'transition',
					trigger: { hover: true },
					delay: { show: 30 },
					on: { open: opened.handler },
				},
			)
			try {
				begin(fixture.element, tip)
				expect(tip.phase).toBe(pending === 'transition' ? 'showing' : 'hidden')
				expect(tip.panel?.isConnected).toBe(pending === 'transition' ? true : undefined)
				tip.destroy()
				fixture.element.dispatchEvent(createPointerEvent('mouseover'))
				await waitForDelay(200)
				expect(opened.count).toBe(0)
				expect(tip.panel).toBeUndefined()
				expect(
					new VeneerRegistry(document).component<
						BootstrapTooltipInterface | BootstrapPopoverInterface
					>(
						plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
						fixture.element,
					),
				).toBeUndefined()
			} finally {
				new VeneerRegistry(document)
					.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
						plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
						fixture.element,
					)
					?.destroy()
				fixture.element.remove()
			}
		},
	)
	it('preserves a sanitizer replacement when the owner exists before construction', () => {
		const owner = new VeneerRegistry(document)
		const fixture = plugin === 'tooltip' ? buildTooltip() : buildPopover()
		document.body.append(fixture.element)
		const component =
			plugin === 'tooltip'
				? new BootstrapTip(
						fixture.element,
						owner.context(createBootstrapTooltipPlugin()),
						{
							content: { html: true },
							sanitize: {
								transform: (html) =>
									html.includes(`${plugin}-arrow`) ? html : '<em>Replacement</em>',
							},
						},
						'tooltip',
					)
				: new BootstrapTip(
						fixture.element,
						owner.context(createBootstrapPopoverPlugin()),
						{
							content: { html: true },
							sanitize: {
								transform: (html) =>
									html.includes(`${plugin}-arrow`) ? html : '<em>Replacement</em>',
							},
						},
						'popover',
					)
		try {
			component.show()
			expect(requireValue(component.panel).querySelector('em')?.textContent).toBe('Replacement')
			expect(component.enabled).toBe(true)
			expect(component.visible).toBe(true)
			component.destroy()
			expect(component.destroyed).toBe(true)
			expect(component.panel).toBeUndefined()
			expect(
				owner.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
					plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
					fixture.element,
				),
			).toBeUndefined()
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})
	it.each([false, true])('applies factory options with an already booted owner: %s', (booted) => {
		const scope = booted
			? createVeneer(document, {
					plugins: [
						...createBootstrapPlugins(),
						createBootstrapTooltipPlugin({ boot: true }),
						createBootstrapPopoverPlugin({ boot: true }),
					],
				})
			: undefined
		const fixture = plugin === 'tooltip' ? buildTooltip() : buildPopover()
		document.body.append(fixture.element)
		const component = (plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
			fixture.element,
			{
				content: { title: 'Explicit title' },
			},
		)
		try {
			component.show()
			expect(
				requireValue(component.panel).querySelector(
					plugin === 'tooltip' ? '.tooltip-inner' : '.popover-header',
				)?.textContent,
			).toBe('Explicit title')
			expect(
				(plugin === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(fixture.element, {
					content: { title: 'Ignored after creation' },
				}),
			).toBe(component)
			expect(requireValue(component.panel).textContent).toBe(
				plugin === 'tooltip' ? 'Explicit title' : 'Explicit titlePlacement message',
			)
		} finally {
			component.destroy()
			scope?.destroy()
			new VeneerRegistry(document)
				.component<BootstrapTooltipInterface | BootstrapPopoverInterface>(
					plugin === 'tooltip' ? createBootstrapTooltipPlugin() : createBootstrapPopoverPlugin(),
					fixture.element,
				)
				?.destroy()
			fixture.element.remove()
		}
	})
})

describe('Tip coexistence oracle', () => {
	it.each([
		{
			scenario: 'late',
			arrive(root: HTMLElement, host: HTMLElement) {
				root.append(host)
			},
		},
		{
			scenario: 'destroyed',
			arrive(
				_root: HTMLElement,
				host: HTMLElement,
				oracle: Awaited<ReturnType<typeof createOracle>>,
				expectedHost: HTMLElement,
			) {
				createBootstrapPopover(host).destroy()
				oracle.construct(expectedHost, 'Popover').call('dispose')
			},
		},
		{
			scenario: 'switched',
			arrive(
				_root: HTMLElement,
				host: HTMLElement,
				oracle: Awaited<ReturnType<typeof createOracle>>,
				expectedHost: HTMLElement,
			) {
				oracle.construct(expectedHost, 'Tooltip')
				host.setAttribute('data-bs-toggle', 'popover')
				expectedHost.setAttribute('data-bs-toggle', 'popover')
			},
		},
	])('keeps the $scenario popover inert until construction', async ({ scenario, arrive }) => {
		const root = render('<section></section>')
		const host = document.createElement('button')
		host.setAttribute('data-bs-toggle', scenario === 'switched' ? 'tooltip' : 'popover')
		host.setAttribute('data-bs-content', 'Body')
		host.setAttribute('data-bs-animation', 'false')
		root.append(...(scenario === 'late' ? [] : [host]))
		const oracle = await createOracle({ plugin: 'Popover', markup: host.outerHTML })
		const expectedHost = requireValue(oracle.root.querySelector<HTMLElement>('button'))
		const scope = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		arrive(root, host, oracle, expectedHost)
		try {
			expectedHost.click()
			host.click()
			await waitForDelay(20)
			expect(oracle.root.querySelectorAll('.popover')).toHaveLength(0)
			expect(
				new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), host),
			).toBeUndefined()
			const reopened =
				scenario === 'switched'
					? { visible: false, panels: 0 }
					: await reopenPopover(oracle, expectedHost, host)
			expect(reopened.visible).toBe(scenario !== 'switched')
			expect(reopened.panels).toBe(scenario === 'switched' ? 0 : 1)
		} finally {
			new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), host)?.destroy()
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('preserves the anchor default action when opening a popover', async () => {
		const root = render(
			'<a href="#tips-destination" data-bs-toggle="popover" data-bs-content="Body" data-bs-animation="false">More</a>',
		)
		const oracle = await createOracle({ plugin: 'Popover', markup: root.innerHTML })
		const original = location.href
		const scope = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const host = requireValue(root.querySelector<HTMLElement>('a'))
		const expected = requireValue(oracle.root.querySelector<HTMLElement>('a'))
		// A srcdoc fragment otherwise resolves against the embedding tester's URL.
		expected.setAttribute('href', `${oracle.document.URL}#tips-destination`)
		oracle.construct(expected, 'Popover')
		try {
			expect(expected.dispatchEvent(createPointerEvent('click'))).toBe(true)
			expect(host.dispatchEvent(createPointerEvent('click'))).toBe(true)
			await waitForCondition(
				'Popover anchors reach their document fragments',
				() =>
					oracle.window.location.hash === '#tips-destination' &&
					location.hash === '#tips-destination',
			)
			expect(oracle.window.location.hash).toBe('#tips-destination')
			expect(location.hash).toBe(oracle.window.location.hash)
			expect(oracle.window.document).toBe(oracle.document)
			await waitForCondition(
				'Opened popover becomes visible',
				() => createBootstrapPopover(host).visible,
			)
			expect(createBootstrapPopover(host).visible).toBe(true)
		} finally {
			history.replaceState(null, '', original)
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('leaves a popover trigger inside a generated panel inert', async () => {
		const root = render('<button>Outer</button>')
		const oracle = await createOracle({ plugin: 'Popover', markup: root.innerHTML })
		const body = '<button data-bs-toggle="popover" data-bs-content="Inner">Inner</button>'
		const scope = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const tip = createBootstrapPopover(requireValue(root.querySelector<HTMLElement>('button')), {
			animation: false,
			container: root,
			content: { html: true, body },
			sanitize: { enabled: false },
		})
		const handle = oracle.construct(requireValue(oracle.root.querySelector('button')), 'Popover', {
			animation: false,
			html: true,
			content: body,
			sanitize: false,
		})
		try {
			tip.show()
			handle.call('show')
			const child = requireValue(root.querySelector<HTMLElement>('.popover button'))
			const expected = requireValue(oracle.root.querySelector<HTMLElement>('.popover button'))
			child.click()
			expected.click()
			await waitForDelay(20)
			expect(oracle.root.querySelectorAll('.popover')).toHaveLength(1)
			expect(root.querySelectorAll('.popover')).toHaveLength(1)
			expect(
				new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), child),
			).toBeUndefined()
		} finally {
			tip.destroy()
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it.each(['tooltip', 'popover'] as const)(
		'preserves live page description edits through hide and destroy: %s',
		async (profile) => {
			for (const shared of [false, true])
				for (const removed of [false, true])
					for (const { terminal, method } of [
						{ terminal: 'hide', method: 'hide' },
						{ terminal: 'destroy', method: 'dispose' },
					] as const) {
						const root = render(
							'<button title="Hint" data-bs-content="Body" aria-describedby="author" data-bs-animation="false">Host</button>',
						)
						const oracle = await createOracle({ plugin: 'Tooltip', markup: root.innerHTML })
						const host = requireValue(root.querySelector('button'))
						const expectedHost = requireValue(oracle.root.querySelector('button'))
						const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
							host,
						)
						const other = shared
							? (profile === 'tooltip' ? createBootstrapPopover : createBootstrapTooltip)(host)
							: undefined
						const expected = oracle.construct(
							expectedHost,
							profile === 'tooltip' ? 'Tooltip' : 'Popover',
						)
						const expectedOther = shared
							? oracle.construct(expectedHost, profile === 'tooltip' ? 'Popover' : 'Tooltip')
							: undefined
						try {
							tip.show()
							other?.show()
							expected.call('show')
							expectedOther?.call('show')
							const expectedId = expectedHost.getAttribute('aria-describedby')
							for (const element of [host, expectedHost]) {
								const tokens = (element.getAttribute('aria-describedby') ?? '')
									.split(/\s+/u)
									.filter((token) => token !== 'author' && !removed)
								element.setAttribute('aria-describedby', [...tokens, 'page'].join(' '))
							}
							tip[terminal]()
							other?.[terminal]()
							expected.call(method)
							expectedOther?.call(method)
							expect(host.getAttribute('aria-describedby')).toBe('page')
							const label = `tip-description:live:${terminal}`
							const reference = expectedHost
								.getAttribute('aria-describedby')
								?.replace(expectedId ?? '', '@panel')
							expect(
								ledger.compare(
									[
										{
											label,
											readings: [{ path: 'host', property: 'description', value: reference }],
										},
									],
									[
										{
											label,
											readings: [
												{
													path: 'host',
													property: 'description',
													value: host.getAttribute('aria-describedby') ?? undefined,
												},
											],
										},
									],
									terminal === 'destroy' && removed
										? []
										: ledger.rows.filter((row) => row.scenario === label),
								),
							).toEqual({ differences: [], unused: [] })
						} finally {
							tip.destroy()
							other?.destroy()
							oracle.destroy()
							root.remove()
						}
					}
		},
	)
	it('records author description preservation against Bootstrap overwrite', async () => {
		const root = render(
			'<button title="Hint" aria-describedby="author" data-bs-animation="false">Host</button>',
		)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: root.innerHTML })
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		const expectedHost = requireValue(oracle.root.querySelector<HTMLElement>('button'))
		const handle = oracle.construct(expectedHost, 'Tooltip')
		const tip = createBootstrapTooltip(host)
		try {
			handle.call('show')
			tip.show()
			const expected = expectedHost
				.getAttribute('aria-describedby')
				?.replace(requireValue(oracle.root.querySelector('.tooltip')).id, '@panel')
			const actual = host
				.getAttribute('aria-describedby')
				?.replace(requireValue(tip.panel).id, '@panel')
			handle.call('hide')
			tip.hide()
			expect(
				ledger.compare(
					[
						{
							label: 'tip-description',
							readings: [
								{ path: 'host', property: 'show', value: expected },
								{
									path: 'host',
									property: 'hide',
									value: expectedHost.getAttribute('aria-describedby') ?? undefined,
								},
							],
						},
					],
					[
						{
							label: 'tip-description',
							readings: [
								{ path: 'host', property: 'show', value: actual },
								{
									path: 'host',
									property: 'hide',
									value: host.getAttribute('aria-describedby') ?? undefined,
								},
							],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'tip-description'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			tip.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('reads Popper styles only on the panels and their arrows', async () => {
		const oracle = await createOracle({
			plugin: 'Tooltip',
			markup:
				'<button title="Hint" data-bs-content="Body" style="position:fixed;left:200px;top:200px">Host</button>',
		})
		try {
			const host = requireValue(oracle.root.querySelector<HTMLElement>('button'))
			const style = host.getAttribute('style')
			const tooltip = oracle.construct(host, 'Tooltip', { animation: false })
			const popover = oracle.construct(host, 'Popover', { animation: false })
			tooltip.call('show')
			popover.call('show')
			await waitForDelay(20)
			expect(host.getAttribute('style')).toBe(style)
			for (const panel of oracle.root.querySelectorAll<HTMLElement>('.tooltip, .popover')) {
				expect(panel.style.position).toBe('absolute')
				expect(
					requireValue(panel.querySelector<HTMLElement>('.tooltip-arrow, .popover-arrow')).style
						.position,
				).toBe('absolute')
			}
			expect(host.style.getPropertyValue('anchor-name')).toBe('')
		} finally {
			oracle.destroy()
		}
	})
	it('records direction changes after module evaluation for tooltip placement', async () => {
		const root = render(
			'<button title="Hint" data-bs-placement="left" data-bs-animation="false" style="position:fixed;left:300px;top:300px">Host</button>',
		)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: root.innerHTML, frame: {} })
		const direction = document.documentElement.getAttribute('dir')
		document.documentElement.dir = 'ltr'
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		const handle = oracle.construct(requireValue(oracle.root.querySelector('button')), 'Tooltip')
		const tip = createBootstrapTooltip(host)
		try {
			handle.call('show')
			tip.show()
			await waitForDelay(20)
			expect(oracle.root.querySelector('.tooltip')?.getAttribute('data-popper-placement')).toBe(
				'left',
			)
			expect(tip.placement).toBe('left')
			handle.call('hide')
			tip.hide()
			oracle.document.documentElement.dir = 'rtl'
			document.documentElement.dir = 'rtl'
			handle.call('show')
			tip.show()
			await waitForDelay(20)
			expect(
				ledger.compare(
					[
						{
							label: 'floating-direction:tooltip',
							readings: [
								{
									path: 'panel',
									property: 'placement',
									value:
										oracle.root.querySelector('.tooltip')?.getAttribute('data-popper-placement') ??
										undefined,
								},
							],
						},
					],
					[
						{
							label: 'floating-direction:tooltip',
							readings: [{ path: 'panel', property: 'placement', value: tip.placement }],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'floating-direction:tooltip'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			tip.destroy()
			oracle.destroy()
			root.remove()
			document.documentElement.setAttribute('dir', direction ?? '')
			document.documentElement.toggleAttribute('dir', direction !== null)
		}
	})
	it.each(['page', 'modal', 'veto', 'nest-tooltip', 'nest-popover'] as const)(
		'interleaves both profiles in %s',
		async (scenario) => {
			const root = document.createElement('section')
			root.id = 'coexist-zone'
			root.style.cssText =
				'position:fixed;left:200px;top:200px;width:500px;height:300px;overflow:visible'
			const framed = scenario === 'modal' || scenario === 'veto'
			root.classList.add(...(framed ? ['modal', 'show', 'd-block'] : []))
			root.innerHTML =
				scenario === 'nest-tooltip'
					? '<span id="hint" title="Hint"><button id="more" data-bs-content="Body">More</button></span>'
					: scenario === 'nest-popover'
						? '<span id="more" data-bs-content="Body"><button id="hint" title="Hint">Hint</button></span>'
						: '<button id="hint" title="Hint">Hint</button><button id="more" data-bs-content="Body">More</button>'
			for (const host of root.querySelectorAll('#hint, #more')) {
				host.setAttribute('data-bs-toggle', host.id === 'hint' ? 'tooltip' : 'popover')
				host.setAttribute('data-bs-animation', 'false')
				host.setAttribute('data-bs-container', '#coexist-zone')
			}
			const oracle = await createOracle({ plugin: 'Tooltip', markup: root.outerHTML, frame: {} })
			document.body.append(root)
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			const components: Array<BootstrapTooltipInterface | BootstrapPopoverInterface> = []
			const anchors: boolean[] = []
			const scope = createVeneer(root, {
				plugins: [
					...createBootstrapPlugins(),
					createBootstrapTooltipPlugin({ boot: true }),
					createBootstrapPopoverPlugin({ boot: true }),
				],
			})
			try {
				for (const container of [requireValue(oracle.document.getElementById(root.id)), root]) {
					const native = container === root
					const hint = requireValue(container.querySelector<HTMLElement>('#hint'))
					const more = requireValue(container.querySelector<HTMLElement>('#more'))
					const expectedPopover = native ? undefined : oracle.construct(more, 'Popover')
					const expectedTooltip = native ? undefined : oracle.construct(hint, 'Tooltip')
					const popover = native ? createBootstrapPopover(more) : undefined
					const tooltip = native ? createBootstrapTooltip(hint) : undefined
					components.push(...[popover, tooltip].filter((component) => component !== undefined))
					transcripts.push(
						normalizeTipTranscript(
							readTipTranscript(
								await recordTranscript(container, async (checkpoint) => {
									hint.dispatchEvent(createPointerEvent('mouseover'))
									await waitForDelay(20)
									checkpoint(`coexist:${scenario}:hint`)
									more.click()
									await waitForDelay(20)
									checkpoint(`coexist:${scenario}:both`)
									if (native) anchors.push(matchesTipAnchors(container))
									const panels = [...container.querySelectorAll<HTMLElement>('.tooltip, .popover')]
									expect(
										panels.map((panel) =>
											panel.classList.contains('tooltip') ? 'tooltip' : 'popover',
										),
									).toEqual(['tooltip', 'popover'])
									expect(new Set(panels.map((panel) => panel.id)).size).toBe(2)
									expect(Number(getComputedStyle(requireValue(panels[0])).zIndex)).toBeGreaterThan(
										Number(getComputedStyle(requireValue(panels[1])).zIndex),
									)
									const ids = panels.map((panel) => panel.id)
									if (native) popover?.toggle()
									else expectedPopover?.call('toggle')
									await waitForDelay(20)
									expect(container.querySelectorAll('.show')).toHaveLength(2)
									checkpoint(`coexist:${scenario}:toggle`)
									if (scenario === 'modal' || scenario === 'veto') {
										const hide = new Event('hide.bs.modal', { bubbles: true, cancelable: true })
										if (scenario === 'veto') hide.preventDefault()
										container.dispatchEvent(hide)
									} else {
										if (native) {
											tooltip?.hide()
											popover?.hide()
										} else {
											expectedTooltip?.call('hide')
											expectedPopover?.call('hide')
										}
									}
									checkpoint(`coexist:${scenario}:hidden`)
									expect(container.querySelectorAll('.tooltip, .popover')).toHaveLength(0)
									if (native) {
										tooltip?.show()
										popover?.show()
									} else {
										expectedTooltip?.call('show')
										expectedPopover?.call('show')
									}
									await waitForDelay(20)
									expect(
										[...container.querySelectorAll('.tooltip, .popover')].every(
											(panel) => !ids.includes(panel.id),
										),
									).toBe(true)
									checkpoint(`coexist:${scenario}:fresh`)
									if (native) anchors.push(matchesTipAnchors(container))
								}),
							),
						),
					)
				}
				expect(anchors).toEqual([true, true])
				const comparison = ledger.compare(
					requireValue(transcripts[0]),
					requireValue(transcripts[1]),
					ledger.rows.filter(
						(row) =>
							row.scenario.startsWith('coexist:') &&
							row.scenario.startsWith(`coexist:${scenario}:`),
					),
				)
				expect(comparison).toEqual({ differences: [], unused: [] })
			} finally {
				scope.destroy()
				for (const component of components) component.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('records the refused profile and the unreachable accumulating panels', async () => {
		const root = render(
			'<button title="Hint" data-bs-content="Body" data-bs-animation="false">Host</button>',
		)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: root.innerHTML })
		const host = requireValue(root.querySelector<HTMLElement>('button'))
		const expectedHost = requireValue(oracle.root.querySelector<HTMLElement>('button'))
		const first = oracle.construct(expectedHost, 'Tooltip')
		const refused = oracle.construct(expectedHost, 'Popover')
		const tooltip = createBootstrapTooltip(host)
		const popover = createBootstrapPopover(host)
		try {
			const expected: number[] = []
			const actual: number[] = []
			for (const _ of Array.from({ length: 3 })) {
				expectedHost.click()
				host.click()
				await waitForDelay(20)
				expected.push(oracle.root.querySelectorAll('.popover').length)
				actual.push(Number(popover.visible))
			}
			refused.call('hide')
			refused.call('setContent', [{ '.popover-body': 'Changed' }])
			refused.call('update')
			refused.call('dispose')
			popover.hide()
			expected.push(oracle.root.querySelectorAll('.popover').length)
			actual.push(Number(popover.visible))
			expect(expected).toEqual([1, 2, 3, 3])
			expect(actual).toEqual([1, 0, 1, 0])
			expect(oracle.errors).toHaveLength(4)
			expect(
				[...oracle.root.querySelectorAll('.popover-body')].map((panel) => panel.textContent),
			).toEqual(['Body', 'Body', 'Body'])
			expect(
				ledger.compare(
					[
						{
							label: 'registry-plugins:tips',
							readings: [
								{ path: 'host', property: 'panels', value: JSON.stringify(expected) },
								{
									path: 'host',
									property: 'errors',
									value: JSON.stringify(oracle.errors.map((reading) => reading.value)),
								},
							],
						},
					],
					[
						{
							label: 'registry-plugins:tips',
							readings: [
								{ path: 'host', property: 'panels', value: JSON.stringify(actual) },
								{ path: 'host', property: 'errors', value: '[]' },
							],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'registry-plugins:tips'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			first.call('dispose')
			tooltip.destroy()
			popover.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it.each([false, true])(
		'delegates disjoint children without boot, parent overrides %s',
		async (overrides) => {
			const root = render(
				`<section id="delegator" style="position:fixed;left:200px;top:200px;width:500px"${overrides ? ' data-bs-placement="bottom" data-bs-delay="10"' : ''}><span class="hint" data-bs-title="Child" data-bs-placement="bottom" data-bs-custom-class="mine">Hint</span><span class="more" data-bs-placement="left" data-bs-content="Body" data-bs-animation="false">More</span></section>`,
			)
			const oracle = await createOracle({ plugin: 'Tooltip', markup: root.innerHTML, frame: {} })
			const engine = createVeneer(root, {
				plugins: createBootstrapPlugins(),
			})
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			const parents: Array<BootstrapTooltipInterface | BootstrapPopoverInterface> = []
			const anchors: boolean[] = []
			try {
				const delegator = requireValue(root.querySelector<HTMLElement>('section'))
				const expectedDelegator = requireValue(oracle.root.querySelector<HTMLElement>('section'))
				for (const [plugin, selector] of [
					['Tooltip', '.hint'],
					['Popover', '.more'],
				] as const)
					oracle.construct(expectedDelegator, plugin, { selector, container: expectedDelegator })
				parents.push(
					createBootstrapTooltip(delegator, { selector: '.hint', container: delegator }),
					createBootstrapPopover(delegator, { selector: '.more', container: delegator }),
				)
				for (const container of [expectedDelegator, delegator]) {
					const native = container === delegator
					const hint = requireValue(container.querySelector<HTMLElement>('.hint'))
					const more = requireValue(container.querySelector<HTMLElement>('.more'))
					transcripts.push(
						normalizeTipTranscript(
							readTipTranscript(
								await recordTranscript(container, async (checkpoint) => {
									hint.dispatchEvent(createPointerEvent('mouseover'))
									await waitForCondition(
										'delegated hint',
										() => container.querySelector('.tooltip.show') !== null,
									)
									await waitForDelay(180)
									checkpoint(`coexist:delegate-${overrides}:hint`)
									more.click()
									await waitForCondition(
										'delegated details',
										() => container.querySelector('.popover.show') !== null,
									)
									await waitForDelay(20)
									checkpoint(`coexist:delegate-${overrides}:both`)
									if (native) anchors.push(matchesTipAnchors(container))
									expect(container.querySelector('.tooltip-inner')?.textContent).toBe('Child')
									expect(container.querySelector('.popover-body')?.textContent).toBe('Body')
								}),
							),
						),
					)
				}
				expect(anchors).toEqual([true])
				const comparison = ledger.compare(
					requireValue(transcripts[0]),
					requireValue(transcripts[1]),
					ledger.rows.filter(
						(row) =>
							row.scenario.startsWith('coexist:delegate-') &&
							row.scenario.startsWith(`coexist:delegate-${overrides}:`),
					),
				)
				expect(comparison).toEqual({ differences: [], unused: [] })
			} finally {
				for (const child of root.querySelectorAll<HTMLElement>('.hint, .more')) {
					new VeneerRegistry(document).component(createBootstrapTooltipPlugin(), child)?.destroy()
					new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), child)?.destroy()
				}
				for (const parent of parents) parent.destroy()
				engine.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
})

describe('Tooltip oracle', () => {
	it('settles a delegated child and replaces its markup lifetime with options', () => {
		const root = render(
			'<section><button class="child" title="Child title" data-bs-content="Child body">Child</button></section>',
		)
		document.body.append(root)
		const child = requireValue(root.querySelector<HTMLElement>('.child'))
		const parent = createBootstrapTooltip(root, {
			selector: '.child',
			animation: false,
			trigger: { hover: true, focus: false, click: false },
		})
		try {
			child.dispatchEvent(createPointerEvent('mouseover'))
			const registered = requireValue(
				new VeneerRegistry(document).component(createBootstrapTooltipPlugin(), child),
			)
			expect(createBootstrapTooltip(child)).toBe(registered)
			expect(createBootstrapTooltip(child)).toBe(registered)
			const replacement = createBootstrapTooltip(child, {
				animation: false,
				content: { title: 'Replacement' },
			})
			expect(registered.destroyed).toBe(true)
			expect(replacement).not.toBe(registered)
			expect(createBootstrapTooltip(child)).toBe(replacement)
			expect(new VeneerRegistry(document).component(createBootstrapTooltipPlugin(), child)).toBe(
				replacement,
			)
		} finally {
			new VeneerRegistry(document).component(createBootstrapTooltipPlugin(), child)?.destroy()
			parent.destroy()
			root.remove()
		}
	})
	it.each(['tooltip', 'popover'] as const)(
		'throws TIP_OPTIONS for a function a script passes to a %s, and leaves its trigger alone',
		(profile) => {
			const factory = profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover
			const calls = createRecorder<readonly []>()
			const root = render('<button type="button" title="Rates">Rates</button>')
			const trigger = requireValue(root.querySelector('button'))
			const markup = root.innerHTML
			try {
				for (const options of [
					{ position: { side: calls.handler } },
					{ content: { class: calls.handler } },
					{ content: { title: calls.handler } },
					{ content: { body: calls.handler } },
				]) {
					const failure = captureError(() => Reflect.apply(factory, undefined, [trigger, options]))
					expect(isVeneerError(failure) && failure.code).toBe('TIP_OPTIONS')
				}
				expect([calls.count, root.innerHTML]).toEqual([0, markup])
				const tip = factory(trigger)
				tip.show()
				expect(tip.visible).toBe(true)
				tip.destroy()
			} finally {
				root.remove()
			}
		},
	)
	it.each(['tooltip', 'popover'] as const)(
		'stands a %s on its final side in the task that shows it',
		async (profile) => {
			const root = render(
				'<button type="button" style="position: fixed; inset-inline: 40px; block-size: 30px" data-bs-title="Rates" data-bs-content="Rates change at 06:00." data-bs-placement="top" data-bs-trigger="manual" data-bs-animation="false">Rates</button>',
			)
			const trigger = requireValue(root.querySelector('button'))
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(trigger)
			try {
				trigger.style.insetBlockStart = '200px'
				tip.show()
				const height = requireValue(tip.panel).offsetHeight
				tip.hide()
				// The rooms around the least one that the panel, its gap, and its padding fit in.
				for (const spare of [-20, -12, -4, 0, 4, 12, 20]) {
					trigger.style.insetBlockStart = `${height + 16 + spare}px`
					tip.show()
					const panel = requireValue(tip.panel)
					const first = [tip.placement, panel.getBoundingClientRect().toJSON()]
					await waitForDelay(60)
					expect([tip.placement, panel.getBoundingClientRect().toJSON()], `${spare}`).toEqual(first)
					tip.hide()
				}
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
	it('reports TIP_HIDDEN through the browser error contract', () => {
		const trigger = document.createElement('button')
		trigger.style.display = 'none'
		const component = createBootstrapTooltip(trigger)
		try {
			const failure = captureError(() => component.show())
			expect(failure).toMatchObject({ name: 'VeneerError', code: 'TIP_HIDDEN' })
			expect(isVeneerError(failure) && failure.code).toBe('TIP_HIDDEN')
		} finally {
			component.destroy()
		}
	})
	it.each([
		{ scenario: 'hover', attributes: { 'data-bs-trigger': 'hover focus' } },
		{ scenario: 'focus', attributes: { 'data-bs-trigger': 'hover focus' } },
		{ scenario: 'simultaneous', attributes: { 'data-bs-trigger': 'hover focus' } },
		{ scenario: 'click', attributes: { 'data-bs-trigger': 'click' } },
		{ scenario: 'manual' },
		{
			scenario: 'delegated',
			attributes: { 'data-bs-selector': '.child', 'data-bs-trigger': 'hover focus' },
			prepare(element: HTMLElement) {
				element.innerHTML = '<span class="child" title="Child title">Child</span>'
			},
		},
		{
			scenario: 'cancelled delay',
			attributes: {
				'data-bs-trigger': 'hover focus',
				'data-bs-delay': '{"show":30,"hide":30}',
			},
		},
		{
			scenario: 'reentry',
			attributes: {
				'data-bs-trigger': 'hover focus',
				'data-bs-delay': '{"show":30,"hide":30}',
			},
		},
		{
			scenario: 'title restoration',
			attributes: { title: 'Original title' },
			removed: ['data-bs-title'],
		},
		{
			scenario: 'empty trigger',
			attributes: { title: 'Original title' },
			removed: ['data-bs-title'],
			prepare(element: HTMLElement) {
				element.textContent = ''
			},
		},
		{
			scenario: 'HTML',
			attributes: {
				'data-bs-html': 'true',
				'data-bs-title':
					'<b>Safe</b><img src="x" onerror="evil()"><a href="javascript:evil()">Link</a>',
			},
		},
		{
			scenario: 'transform',
			attributes: {
				'data-bs-html': 'true',
				'data-bs-title':
					'<b>Safe</b><img src="x" onerror="evil()"><a href="javascript:evil()">Link</a>',
			},
		},
		{ scenario: 'container' },
		{
			scenario: 'modal',
			prepare(_element: HTMLElement, root: HTMLElement) {
				root.className = 'modal show d-block'
			},
		},
		{ scenario: 'detached' },
		{ scenario: 'show veto', prevented: ['show.bs.tooltip'] },
		{ scenario: 'hide veto', prevented: ['hide.bs.tooltip'] },
		{ scenario: 'insert veto', prevented: ['inserted.bs.tooltip'] },
		{
			scenario: 'reduced motion',
			attributes: { 'data-bs-animation': 'true' },
			prepare(_element: HTMLElement, root: HTMLElement) {
				// Both realms emulate reduced motion without changing the host preference.
				const style = document.createElement('style')
				style.textContent = '.tooltip { transition: none !important; }'
				root.append(style)
			},
		},
		{ scenario: 'no title', removed: ['data-bs-title'] },
		{
			scenario: 'display none',
			prepare(element: HTMLElement) {
				element.style.display = 'none'
			},
		},
		{ scenario: 'disable gate' },
	])('matches lifecycle and content with bounded absence windows: $scenario', async (variant) => {
		const { scenario, prevented = [] } = variant
		const fixture = buildTooltip()
		const root = document.createElement('section')
		root.id = 'fixture'
		root.style.cssText = 'position:fixed;left:150px;top:150px'
		fixture.element.setAttribute('data-bs-container', '#fixture')
		fixture.element.setAttribute('data-bs-custom-class', 'message')
		for (const name of variant.removed ?? []) fixture.element.removeAttribute(name)
		for (const [name, value] of Object.entries(variant.attributes ?? {}))
			fixture.element.setAttribute(name, value)
		variant.prepare?.(fixture.element, root)
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		const teardown = createTeardown()
		try {
			for (const host of [requireValue(oracle.document.getElementById('fixture')), root]) {
				const trigger = requireValue(host.querySelector<HTMLElement>('#tooltip'))
				const target =
					scenario === 'delegated'
						? requireValue(trigger.querySelector<HTMLElement>('.child'))
						: trigger
				const native = host === root
				const controller = new AbortController()
				// Bootstrap adds `show` before its completion timer fires `shown`, so the wait reads the event.
				const shown = createRecorder<readonly [Event]>()
				host.addEventListener('shown.bs.tooltip', shown.handler, { signal: controller.signal })
				for (const type of prevented)
					trigger.addEventListener(type, (event) => event.preventDefault(), {
						signal: controller.signal,
					})
				try {
					transcripts.push(
						await recordTranscript(host, async (checkpoint) => {
							const observations = new Map<string, unknown>()
							const component = native
								? createBootstrapTooltip(trigger, {
										...(scenario === 'container' ? { container: host } : {}),
										...(scenario === 'transform'
											? { sanitize: { transform: replaceTipHtml } }
											: {}),
									})
								: undefined
							if (component) teardown.add(() => component.destroy())
							else {
								const bootstrap: unknown = Reflect.get(oracle.window, 'bootstrap')
								if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
								const constructor: unknown = Reflect.get(bootstrap, 'Tooltip')
								if (typeof constructor !== 'function')
									throw new Error('Missing Tooltip constructor')
								Reflect.construct(constructor, [
									trigger,
									{
										...(scenario === 'container' ? { container: host } : {}),
										...(scenario === 'transform' ? { sanitizeFn: replaceTipHtml } : {}),
									},
								])
							}
							checkpoint('initialize')
							if (scenario === 'disable gate') {
								// Bootstrap 5.3.8 gates `show` and `toggle` on the enabled switch.
								if (native) {
									component?.disable()
									component?.show()
									component?.toggle()
								} else {
									oracle.call(trigger, 'disable')
									oracle.call(trigger, 'show')
									oracle.call(trigger, 'toggle')
								}
								await waitForDelay(40)
								observations.set('open while disabled', host.querySelector('.tooltip') !== null)
								checkpoint('gated')
								if (native) component?.enable()
								else oracle.call(trigger, 'enable')
							}
							if (scenario === 'detached') trigger.remove()
							if (scenario === 'display none') {
								try {
									if (native) component?.show()
									else oracle.call(trigger, 'show')
								} catch (error) {
									observations.set(
										'refusal',
										native
											? isVeneerError(error) && error.code === 'TIP_HIDDEN'
											: isObject(error) &&
													'message' in error &&
													typeof error.message === 'string' &&
													error.message.includes('show on visible elements'),
									)
								}
							} else if (
								['hover', 'simultaneous', 'delegated', 'cancelled delay', 'reentry'].includes(
									scenario,
								)
							) {
								target.dispatchEvent(createPointerEvent('mouseover'))
								target.dispatchEvent(createPointerEvent('mouseenter', { bubbles: false }))
								if (scenario === 'simultaneous')
									target.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
								if (scenario === 'cancelled delay')
									target.dispatchEvent(createPointerEvent('mouseout'))
							} else if (scenario === 'focus')
								target.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
							else if (scenario === 'click') target.dispatchEvent(createPointerEvent('click'))
							else if (scenario === 'manual') {
								target.dispatchEvent(createPointerEvent('mouseover'))
								target.dispatchEvent(createPointerEvent('click'))
								await waitForDelay(40)
								observations.set('manual', host.querySelector('.tooltip') === null)
								if (native) component?.show()
								else oracle.call(trigger, 'show')
							} else if (native) component?.show()
							else oracle.call(trigger, 'show')
							const refused = [
								'cancelled delay',
								'show veto',
								'detached',
								'no title',
								'display none',
							].includes(scenario)
							if (refused) await waitForDelay(40)
							else await waitForCondition('tooltip shown', () => shown.count > 0)
							await waitForFrame()
							const panel = host.querySelector('.tooltip')
							expect(Boolean(panel)).toBe(!refused)
							if (scenario === 'HTML') {
								observations.set('html', panel?.querySelector('b')?.textContent)
								observations.set('unsafe', panel?.querySelector('[onerror], [href]') === null)
							}
							if (scenario === 'transform')
								observations.set('transform', panel?.querySelector('em')?.textContent)
							checkpoint('opened', [
								{ path: 'panel', property: 'content', value: panel?.textContent ?? undefined },
							])
							if (scenario === 'disable gate') {
								// The gate leaves `hide` alone: a disabled tip ignores `toggle` and still closes by `hide`.
								if (native) {
									component?.disable()
									component?.toggle()
								} else {
									oracle.call(trigger, 'disable')
									oracle.call(trigger, 'toggle')
								}
								await waitForDelay(40)
								observations.set(
									'open after disabled toggle',
									host.querySelector('.tooltip.show') !== null,
								)
								checkpoint('toggle ignored')
							}
							if (['hover', 'simultaneous', 'delegated', 'reentry'].includes(scenario)) {
								target.dispatchEvent(createPointerEvent('mouseout'))
								target.dispatchEvent(createPointerEvent('mouseleave', { bubbles: false }))
								if (scenario === 'reentry') target.dispatchEvent(createPointerEvent('mouseover'))
								if (scenario === 'simultaneous' || scenario === 'reentry') {
									await waitForDelay(40)
									observations.set('retained', host.querySelector('.tooltip.show') !== null)
									checkpoint('retained')
									if (scenario === 'simultaneous')
										target.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
									else target.dispatchEvent(createPointerEvent('mouseout'))
								}
							} else if (scenario === 'focus')
								target.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
							else if (scenario === 'click') target.dispatchEvent(createPointerEvent('click'))
							else if (scenario === 'modal')
								host.dispatchEvent(new Event('hide.bs.modal', { bubbles: true, cancelable: true }))
							else if (native) component?.hide()
							else oracle.call(trigger, 'hide')
							if (scenario === 'hide veto' || refused) await waitForDelay(40)
							else
								await waitForCondition(
									'tooltip removed',
									() => host.querySelector('.tooltip') === null,
								)
							expect(Boolean(host.querySelector('.tooltip.show'))).toBe(scenario === 'hide veto')
							checkpoint('closed')
							if (native) component?.destroy()
							else oracle.call(trigger, 'dispose')
							if (scenario === 'delegated') {
								if (native) createBootstrapTooltip(target).destroy()
								else oracle.call(target, 'dispose')
							}
							if (['title restoration', 'empty trigger'].includes(scenario))
								observations.set('title', trigger.getAttribute('title'))
							checkpoint(`tip-disposal:tooltip:${scenario}`)
							expect(Object.fromEntries(observations)).toEqual({
								...(scenario === 'display none' ? { refusal: true } : {}),
								...(scenario === 'disable gate'
									? { 'open while disabled': false, 'open after disabled toggle': true }
									: {}),
								...(scenario === 'manual' ? { manual: true } : {}),
								...(scenario === 'HTML' ? { html: 'Safe', unsafe: true } : {}),
								...(scenario === 'transform' ? { transform: 'Replacement' } : {}),
								...(['simultaneous', 'reentry'].includes(scenario) ? { retained: true } : {}),
								...(['title restoration', 'empty trigger'].includes(scenario)
									? { title: 'Original title' }
									: {}),
							})
						}),
					)
				} finally {
					controller.abort()
				}
			}
			// Placement styles and its ordered attribute writes have their own departure proof.
			const [before, after] = transcripts.map((transcript) =>
				dropTipPlacement(readTipTranscript(transcript)),
			)
			const disposalRows = ledger.rows.filter(
				(row) =>
					row.scenario.startsWith('tip-disposal:tooltip:') &&
					row.scenario === `tip-disposal:tooltip:${scenario}`,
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
	})
	it('matches manual insertion, generated relationships, and removal', async () => {
		const fixture = buildTooltip()
		const root = document.createElement('section')
		root.id = 'fixture'
		root.style.cssText = 'position:fixed;left:100px;top:100px'
		fixture.element.setAttribute('data-bs-container', '#fixture')
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const engine = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		const component = createBootstrapTooltip(fixture.element)
		const steps: readonly OracleStep[] = [
			{ action: 'call', selector: '#tooltip', method: 'show' },
			{ action: 'call', selector: '#tooltip', method: 'hide' },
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
					label: checkpoint.label === '1:call' ? 'tooltip:show' : 'tooltip:hide',
				})),
			)
			const rows = ledger.rows.filter((row) => row.scenario.startsWith('tooltip'))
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
			component.destroy()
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
			'<button id="configured" data-bs-toggle="tooltip" title="Hint" data-bs-animation="false">Hint</button>',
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
			const automatic = createBootstrapTooltip(host)
			const configured = createBootstrapTooltip(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapTooltip(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.tooltip'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapTooltipPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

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
			trigger: { hover: true, focus: false, click: false },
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
				content: { title: 'Replacement' },
			})
			expect(registered.destroyed).toBe(true)
			expect(replacement).not.toBe(registered)
			expect(createBootstrapPopover(child)).toBe(replacement)
			expect(new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), child)).toBe(
				replacement,
			)
		} finally {
			new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), child)?.destroy()
			parent.destroy()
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
					teardown.add(() => component?.destroy())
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
							if (native) component?.destroy()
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
	it('boots the click profile, replaces markup configuration, and releases hooks and registry', async () => {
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
				content: { body: 'Configured body' },
				on: { open: opened.handler },
			})
			expect(boot.destroyed).toBe(true)
			expect(createBootstrapPopover(fixture.element, { content: { body: 'Ignored' } })).toBe(
				component,
			)
			fixture.element.dispatchEvent(createPointerEvent('click'))
			await waitForCondition('configured popover shown', () => opened.count === 1)
			expect(component.panel?.textContent).toBe('PlacementConfigured body')
			expect(opened.count).toBe(1)
			component.destroy()
			expect(component.destroyed).toBe(true)
			expect(component.panel).toBeUndefined()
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
			component.destroy()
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
			const configured = createBootstrapPopover(host, { on: { open: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapPopover(host, { on: { open: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('shown.bs.popover'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapPopoverPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

describe('Tip holds', () => {
	it('drops the hold of a pointer that returns to a trigger with no hover trigger', async () => {
		const root = render(
			'<button type="button" data-bs-persistent="true" data-bs-animation="false" data-bs-content="Rates change at 06:00.">Rates</button>',
		)
		const trigger = requireValue(root.querySelector('button'))
		const tip = createBootstrapPopover(trigger)
		try {
			trigger.click()
			await waitForCondition('the popover shows', () => tip.visible)
			const panel = requireValue(tip.panel)
			panel.dispatchEvent(createPointerEvent('mouseover', { relatedTarget: trigger }))
			panel.dispatchEvent(createPointerEvent('mouseout', { relatedTarget: trigger }))
			trigger.click()
			await waitForDelay(200)
			expect(tip.visible).toBe(false)
		} finally {
			tip.destroy()
			root.remove()
		}
	})
	it.each([
		{ persistent: true, open: true },
		{ persistent: false, open: false },
	])(
		'holds a tip while the focus is inside its panel, persistent=$persistent',
		async ({ persistent, open }) => {
			const root = render(
				'<button type="button">Astrid</button><button type="button">Next</button>',
			)
			const [trigger, next] = root.querySelectorAll('button')
			const host = requireValue(trigger)
			const tip = createBootstrapPopover(host, {
				persistent,
				animation: false,
				trigger: { click: false, hover: false, focus: true },
				content: { body: build('a', { attributes: { href: '#call' }, text: 'Call' }), html: true },
			})
			try {
				host.focus()
				await waitForCondition('the popover shows', () => tip.visible)
				requireValue(tip.panel?.querySelector('a')).focus()
				await waitForDelay(200)
				expect(tip.visible).toBe(open)
				requireValue(next).focus()
				await waitForDelay(200)
				expect(tip.visible).toBe(false)
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
	it.each([
		{ change: 'hides', open: false, act: (row: HTMLElement) => row.classList.add('d-none') },
		{ change: 'leaves the page', open: false, act: (row: HTMLElement) => row.remove() },
		{
			change: 'is inert',
			open: true,
			act: (row: HTMLElement) => row.toggleAttribute('inert', true),
		},
	])('keeps a tip only while its trigger has a box: the row $change', async ({ open, act }) => {
		const root = render(
			'<p><a href="#rates" data-bs-content="Rates change at 06:00." data-bs-animation="false">Rates</a></p>',
		)
		const trigger = requireValue(root.querySelector('a'))
		const closes = createRecorder<readonly [Event]>()
		const tip = createBootstrapPopover(trigger, { on: { close: closes.handler } })
		try {
			tip.show()
			await waitForDelay(50)
			expect(tip.visible).toBe(true)
			act(requireValue(root.querySelector('p')))
			await waitForDelay(100)
			expect([tip.visible, tip.panel === undefined, closes.count]).toEqual([
				open,
				!open,
				open ? 0 : 1,
			])
		} finally {
			tip.destroy()
			root.remove()
		}
	})
	it.each([
		{ change: 'is hidden', act: (link: HTMLElement) => (link.hidden = true) },
		{
			change: 'loses its row',
			act: (link: HTMLElement) => requireValue(link.parentElement).classList.add('d-none'),
		},
		{ change: 'leaves the page', act: (link: HTMLElement) => link.remove() },
	])('hides the tip of an inline trigger that $change out of view', async ({ act }) => {
		const root = render(
			'<div style="block-size: 80px; overflow: auto"><p><a href="#rates" data-bs-content="Rates change at 06:00." data-bs-animation="false">Rates</a></p><div style="block-size: 600px"></div></div>',
		)
		const region = requireValue(root.querySelector('div'))
		const link = requireValue(root.querySelector('a'))
		const tip = createBootstrapPopover(link)
		try {
			tip.show()
			region.scrollTop = 400
			await waitForDelay(100)
			expect([region.scrollTop, tip.visible]).toEqual([400, true])
			act(link)
			await waitForDelay(100)
			expect(tip.visible).toBe(false)
		} finally {
			tip.destroy()
			root.remove()
		}
	})
	it('keeps the tip of a trigger that scrolls out of its region and returns', async () => {
		const root = render(
			'<div style="block-size: 80px; overflow: auto"><button type="button" data-bs-content="Rates change at 06:00." data-bs-animation="false">Rates</button><div style="block-size: 600px"></div></div>',
		)
		const region = requireValue(root.querySelector('div'))
		const tip = createBootstrapPopover(requireValue(root.querySelector('button')))
		try {
			tip.show()
			const panel = requireValue(tip.panel)
			region.scrollTop = 400
			await waitForDelay(100)
			expect([region.scrollTop, tip.visible]).toEqual([400, true])
			region.scrollTop = 0
			await waitForDelay(100)
			expect([tip.panel === panel, tip.visible]).toEqual([true, true])
		} finally {
			tip.destroy()
			root.remove()
		}
	})
})

describe('Tip writes', () => {
	it.each(['tooltip', 'popover'] as const)(
		'fills a shown %s in place and leaves its events, its focus, and its panel alone',
		async (profile) => {
			const root = render(
				'<button type="button" data-bs-title="Loading the rates of every port on the route" data-bs-content="Loading the rates of every port on the route" data-bs-animation="false" data-bs-trigger="manual">Rates</button>',
			)
			const trigger = requireValue(root.querySelector('button'))
			const events = createRecorder<readonly [Event]>()
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(trigger)
			try {
				tip.show()
				const panel = requireValue(tip.panel)
				panel.append(build('a', { attributes: { href: '#all' }, text: 'All rates' }))
				const link = requireValue(panel.querySelector('a'))
				link.focus()
				await waitForFrame()
				await waitForFrame()
				const width = panel.getBoundingClientRect().width
				for (const name of ['show', 'inserted', 'shown', 'hide', 'hidden'])
					trigger.addEventListener(`${name}.bs.${profile}`, events.handler)
				link.remove()
				panel.append(link)
				link.focus()
				tip.write({ title: 'Kiel', ...(profile === 'popover' ? { body: 'Ready' } : {}) })
				expect(tip.panel).toBe(panel)
				expect(events.count).toBe(0)
				expect(document.activeElement).toBe(link)
				expect(
					[...panel.querySelectorAll('.tooltip-inner, .popover-header, .popover-body')].map(
						(slot) => slot.textContent,
					),
				).toEqual(profile === 'tooltip' ? ['Kiel'] : ['Kiel', 'Ready'])
				await waitForFrame()
				await waitForFrame()
				expect(panel.getBoundingClientRect().width).toBeLessThan(width)
				await waitForDelay(200)
				expect(tip.visible).toBe(true)
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
	it('puts back a slot that an earlier write emptied, in the order of the template', () => {
		const root = render(
			'<button type="button" data-bs-title="Rates" data-bs-content="At 06:00." data-bs-animation="false">Rates</button>',
		)
		const tip = createBootstrapPopover(requireValue(root.querySelector('button')))
		try {
			tip.show()
			const panel = requireValue(tip.panel)
			tip.write({ title: '', body: '' })
			expect(panel.querySelector('.popover-header, .popover-body')).toBeNull()
			tip.write({ body: 'At 07:00.' })
			tip.write({ title: 'Kiel' })
			expect([...panel.children].map((child) => [child.className, child.textContent])).toEqual([
				['popover-arrow', ''],
				['popover-header', 'Kiel'],
				['popover-body', 'At 07:00.'],
			])
			expect(tip.panel).toBe(panel)
		} finally {
			tip.destroy()
			root.remove()
		}
	})
	it('sanitizes a written string of HTML in a shown panel', () => {
		const root = render(
			'<button type="button" data-bs-title="Rates" data-bs-content="At 06:00." data-bs-html="true" data-bs-animation="false">Rates</button>',
		)
		const tip = createBootstrapPopover(requireValue(root.querySelector('button')))
		try {
			tip.show()
			const panel = requireValue(tip.panel)
			tip.write({ body: '<b>Ready</b><script>late()</script>' })
			expect(tip.panel).toBe(panel)
			expect(panel.querySelector('.popover-body')?.innerHTML).toBe('<b>Ready</b>')
		} finally {
			tip.destroy()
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
				content: {
					html: true,
					body: build('button', {
						attributes: { type: 'button', 'data-bs-dismiss': 'popover' },
						text: 'Cancel',
					}),
				},
			})
			try {
				tip.show()
				const control = requireValue(tip.panel?.querySelector('button'))
				control.focus()
				close(control)
				expect(tip.visible).toBe(false)
				expect(document.activeElement).toBe(returned ? trigger : document.body)
				// The returned focus opens no tip, although the trigger opens one on focus.
				await waitForDelay(150)
				expect(tip.visible).toBe(false)
			} finally {
				tip.destroy()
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
			tip.destroy()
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
			content: { html: true, body: build('a', { attributes: { href: '#all' }, text: 'All' }) },
		})
		try {
			tip.show()
			requireValue(tip.panel?.querySelector('a')).focus()
			host.disabled = true
			tip.hide()
			expect(document.activeElement).toBe(next)
		} finally {
			tip.destroy()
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
			await waitForCondition('the dialog shows', () => tip.visible)
			const panel = requireValue(tip.panel)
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
			tip.destroy()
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
			const tip = createBootstrapPopover(trigger, { content: { html: true, body } })
			try {
				open(tip, trigger)
				await waitForCondition('the dialog shows', () => tip.phase === 'shown')
				await waitForDelay(100)
				expect(tip.visible).toBe(true)
				expect(document.activeElement).toBe(tip.panel?.querySelector('input'))
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
})

describe('Tip dismissal', () => {
	it.each(['tooltip', 'popover'] as const)(
		'closes an opted-in %s on a press outside and keeps it on a press inside',
		async (profile) => {
			const root = render(
				'<div style="padding: 120px"><button type="button" data-bs-auto-close="outside" data-bs-title="Rates" data-bs-content="At 06:00." data-bs-placement="bottom" data-bs-trigger="manual" data-bs-animation="false">Rates</button> <button type="button">Next</button></div>',
			)
			const [trigger, next] = root.querySelectorAll('button')
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				requireValue(trigger),
			)
			try {
				tip.show()
				await waitForFrame()
				requireValue(tip.panel?.querySelector<HTMLElement>('.tooltip-inner, .popover-body')).click()
				requireValue(trigger).click()
				expect(tip.visible).toBe(true)
				// A press that starts inside and ends outside, as a selection of the text does.
				const clicks = createRecorder<readonly [Event]>()
				document.addEventListener('click', clicks.handler, { once: true })
				const inside = readProtocolPoint(
					requireValue(tip.panel?.querySelector<HTMLElement>('.tooltip-inner, .popover-body')),
				)
				const outside = readProtocolPoint(root, { x: 10, y: 10 })
				for (const [type, point] of [
					['mouseMoved', inside],
					['mousePressed', inside],
					['mouseMoved', outside],
					['mouseReleased', outside],
				] as const)
					await sendProtocol('Input.dispatchMouseEvent', {
						type,
						...point,
						button: 'left',
						buttons: type === 'mouseReleased' ? 0 : 1,
						clickCount: 1,
					})
				await waitForCondition('the drag ends in a click', () => clicks.count === 1)
				expect(tip.visible).toBe(true)
				await userEvent.click(requireValue(next))
				expect(tip.visible).toBe(false)
				tip.show()
				requireValue(next).focus()
				await userEvent.keyboard('{Enter}')
				expect(tip.visible).toBe(false)
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
	it.each(['tooltip', 'popover'] as const)(
		'closes an opted-in %s on a keyboard click outside after a press inside that ended in no click',
		async (profile) => {
			const root = render(
				'<div style="padding: 120px"><button type="button" data-bs-auto-close="outside" data-bs-title="Rates" data-bs-content="At 06:00." data-bs-placement="bottom" data-bs-trigger="manual" data-bs-animation="false">Rates</button> <button type="button">Next</button></div>',
			)
			const [trigger, next] = root.querySelectorAll('button')
			const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
				requireValue(trigger),
			)
			try {
				tip.show()
				await waitForFrame()
				const panel = requireValue(tip.panel)
				panel.dispatchEvent(createPointerEvent('pointerdown', { pointerType: 'touch' }))
				panel.dispatchEvent(createPointerEvent('pointercancel', { pointerType: 'touch' }))
				requireValue(next).focus()
				expect(tip.visible).toBe(true)
				await userEvent.keyboard('{Enter}')
				expect(tip.visible).toBe(false)
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
	it('closes an opted-in tooltip as another tooltip of its scope opens, and keeps it as a popover opens', () => {
		const root = render(
			'<button type="button" data-bs-auto-close="outside" data-bs-title="Crane 7" data-bs-animation="false">Crane</button><button type="button" data-bs-content="Pier 2" data-bs-animation="false">Pier</button><button type="button" data-bs-title="Berth 4" data-bs-animation="false">Berth</button>',
		)
		const [crane, pier, berth] = root.querySelectorAll('button')
		const tip = createBootstrapTooltip(requireValue(crane))
		const popover = createBootstrapPopover(requireValue(pier))
		const other = createBootstrapTooltip(requireValue(berth))
		try {
			tip.show()
			popover.show()
			expect([tip.visible, popover.visible]).toEqual([true, true])
			other.show()
			expect([tip.visible, popover.visible, other.visible]).toEqual([false, true, true])
		} finally {
			for (const component of [tip, popover, other]) component.destroy()
			root.remove()
		}
	})
	it.each([
		{
			by: 'a call',
			shown: ['Pier'],
			open: ([, pier]: readonly HTMLElement[]) => createBootstrapPopover(requireValue(pier)).show(),
		},
		{
			by: 'the keyboard',
			shown: ['Pier'],
			open: async ([, pier]: readonly HTMLElement[]) => {
				requireValue(pier).focus()
				await userEvent.keyboard('{Enter}')
			},
		},
		{
			by: 'the focus of a tooltip',
			shown: ['Berth', 'Crane'],
			open: ([, , crane]: readonly HTMLElement[]) => requireValue(crane).focus(),
		},
		{
			by: 'a call in another scope',
			shown: ['Berth', 'Port'],
			open: ([, , , port]: readonly HTMLElement[]) =>
				createBootstrapPopover(requireValue(port)).show(),
		},
	])(
		'closes an opted-in popover only as another popover of its scope opens: $by',
		async ({ shown, open }) => {
			const root = render(
				'<section id="berths"><button type="button" data-bs-toggle="popover" data-bs-auto-close="outside" data-bs-content="Berth 4">Berth</button><button type="button" data-bs-toggle="popover" data-bs-content="Pier 2">Pier</button><button type="button" data-bs-toggle="tooltip" title="Crane 7">Crane</button></section><section id="ports"><button type="button" data-bs-toggle="popover" data-bs-content="Kiel">Port</button></section>',
			)
			const triggers = [...root.querySelectorAll('button')]
			const scopes = ['#berths', '#ports'].map((selector) =>
				createVeneer(requireValue(root.querySelector<HTMLElement>(selector)), {
					plugins: [
						createBootstrapPopoverPlugin({ boot: true }),
						createBootstrapTooltipPlugin({ boot: true }),
					],
				}),
			)
			const first = createBootstrapPopover(requireValue(triggers[0]))
			try {
				first.show()
				await waitForCondition('the first popover shows', () => first.phase === 'shown')
				await open(triggers)
				await waitForDelay(300)
				expect(
					triggers
						.filter((trigger) => trigger.hasAttribute('aria-describedby'))
						.map((trigger) => trigger.textContent),
				).toEqual(shown)
			} finally {
				for (const scope of scopes) scope.destroy()
				root.remove()
			}
		},
	)
	it('keeps an opted-in popover while a tip inside its panel opens and is pressed', async () => {
		const root = render(
			'<button type="button" data-bs-auto-close="outside" data-bs-title="Rates" data-bs-animation="false">Rates</button>',
		)
		const inner = build('button', { attributes: { type: 'button' }, text: 'Why' })
		const tip = createBootstrapPopover(requireValue(root.querySelector('button')), {
			content: { html: true, body: inner },
		})
		const nested = createBootstrapPopover(inner, {
			animation: false,
			dismiss: { outside: true },
			content: { body: 'The port sets the rate.' },
		})
		try {
			tip.show()
			nested.show()
			expect([tip.visible, nested.visible]).toEqual([true, true])
			requireValue(nested.panel?.querySelector<HTMLElement>('.popover-body')).click()
			expect([tip.visible, nested.visible]).toEqual([true, true])
			requireValue(tip.panel?.querySelector<HTMLElement>('.popover-header')).click()
			expect([tip.visible, nested.visible]).toEqual([true, false])
			document.body.click()
			expect(tip.visible).toBe(false)
		} finally {
			nested.destroy()
			tip.destroy()
			root.remove()
		}
	})
	it('closes a popover by a dismiss control in its panel, except a disabled one', () => {
		const root = render(
			'<button type="button" data-bs-title="Discard" data-bs-animation="false">Discard</button>',
		)
		const body = build('div')
		body.append(
			build('button', {
				attributes: { type: 'button', 'data-bs-dismiss': 'popover', disabled: '' },
				text: 'Wait',
			}),
			build('a', {
				classes: 'disabled',
				attributes: { href: '#wait', 'data-bs-dismiss': 'popover' },
				text: 'Wait',
			}),
			build('a', { attributes: { href: '#keep', 'data-bs-dismiss': 'popover' }, text: 'Cancel' }),
		)
		const tip = createBootstrapPopover(requireValue(root.querySelector('button')), {
			content: { html: true, body },
		})
		try {
			tip.show()
			const [wait, cancel] = requireValue(tip.panel).querySelectorAll('a')
			requireValue(tip.panel?.querySelector('button')).click()
			requireValue(wait).click()
			expect(tip.visible).toBe(true)
			const press = createPointerEvent('click', { cancelable: true })
			requireValue(cancel).dispatchEvent(press)
			expect([tip.visible, press.defaultPrevented]).toEqual([false, true])
		} finally {
			tip.destroy()
			root.remove()
		}
	})
})

describe('Tip markup options', () => {
	it.each(['tooltip', 'popover'] as const)(
		'mirrors the aligned sides a %s takes from its markup in a right-to-left document',
		async (profile) => {
			const root = render(
				'<div style="padding: 200px"><button type="button" data-bs-title="Rates" data-bs-content="At 06:00." data-bs-animation="false" data-bs-trigger="manual">Rates</button></div>',
			)
			const trigger = requireValue(root.querySelector('button'))
			const readings: string[] = []
			try {
				for (const direction of ['ltr', 'rtl'])
					for (const placement of [
						'bottom-start',
						'top-end',
						'right-start',
						'left-end',
						'middle',
					]) {
						document.documentElement.dir = direction
						trigger.setAttribute('data-bs-placement', placement)
						const tip = (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
							trigger,
							{ position: { fallback: [] } },
						)
						tip.show()
						await waitForFrame()
						readings.push(`${direction} ${placement} ${tip.placement ?? ''}`)
						tip.destroy()
					}
			} finally {
				document.documentElement.removeAttribute('dir')
				root.remove()
			}
			const side = profile === 'tooltip' ? 'top' : 'right'
			expect(readings).toEqual([
				'ltr bottom-start bottom-start',
				'ltr top-end top-end',
				'ltr right-start right-start',
				'ltr left-end left-end',
				`ltr middle ${side}`,
				'rtl bottom-start bottom-end',
				'rtl top-end top-start',
				'rtl right-start left-start',
				'rtl left-end right-end',
				`rtl middle ${side === 'right' ? 'left' : side}`,
			])
		},
	)
	it.each([
		{ attributes: '', gap: 8 },
		{ attributes: 'data-bs-padding="20"', gap: 20 },
		{ attributes: 'data-bs-padding="0"', gap: 0 },
		{ attributes: 'data-bs-padding="-4"', gap: 8 },
		{ attributes: 'data-bs-padding="wide"', gap: 8 },
	])(
		'keeps the panel $gap px from the edge of the view with the markup: $attributes',
		async ({ attributes, gap }) => {
			const root = render(
				`<button type="button" class="position-fixed top-50 start-0" style="inline-size: 80px" ${attributes} data-bs-placement="top" data-bs-fallback-placements='["top"]'data-bs-title="Rates" data-bs-content="Rates change at 06:00 in every port on the route." data-bs-animation="false">R</button>`,
			)
			const tip = createBootstrapPopover(requireValue(root.querySelector('button')))
			try {
				tip.show()
				await waitForFrame()
				await waitForFrame()
				await waitForFrame()
				expect(tip.placement).toBe('top')
				expect(Math.round(requireValue(tip.panel).getBoundingClientRect().left)).toBe(gap)
			} finally {
				tip.destroy()
				root.remove()
			}
		},
	)
	it('forwards the added options of a delegator to its children', async () => {
		const root = render(
			'<section data-bs-auto-close="outside" data-bs-padding="24" data-bs-role="dialog" data-bs-return-focus="true" data-bs-animation="false" data-bs-placement="bottom-start"><button type="button" data-bs-title="Rates">Rates</button></section>',
		)
		const host = requireValue(root.querySelector('section'))
		const trigger = requireValue(root.querySelector('button'))
		const parent = createBootstrapPopover(host, { selector: 'button' })
		try {
			trigger.click()
			await waitForCondition(
				'the delegated popover shows',
				() => document.querySelector('.popover.show') !== null,
			)
			const child = createBootstrapPopover(trigger)
			expect(host.hasAttribute('aria-haspopup')).toBe(false)
			expect([child.panel?.getAttribute('role'), child.placement]).toEqual([
				'dialog',
				'bottom-start',
			])
			await waitForFrame()
			await waitForFrame()
			expect(requireValue(child.panel).getBoundingClientRect().left).toBeGreaterThanOrEqual(23.5)
			document.body.click()
			expect([child.visible, document.activeElement === trigger]).toEqual([false, true])
			child.destroy()
		} finally {
			parent.destroy()
			root.remove()
		}
	})
	it.each([
		{ markup: '<button data-bs-title="Delete"><i></i></button>', label: 'Delete' },
		{ markup: '<button data-bs-title="42"><i></i></button>', label: '42' },
		{ markup: '<button data-bs-title="Erase it">Delete</button>', label: null },
		{ markup: '<button data-bs-title="Erase it" aria-label="Delete"></button>', label: 'Delete' },
		{ markup: '<button data-bs-title="Erase it" aria-labelledby="name"></button>', label: null },
		{ markup: '<button data-bs-title="Erase it"><img alt="Delete"></button>', label: null },
		{ markup: '<button data-bs-title="<b>Erase</b>" data-bs-html="true"></button>', label: null },
		{ markup: '<input data-bs-title="Erase it">', label: null },
	])('labels a trigger with no name of its own by its text title: $markup', ({ markup, label }) => {
		const root = render(markup)
		const trigger = requireValue(root.querySelector<HTMLElement>('[data-bs-title]'))
		const tip = createBootstrapTooltip(trigger)
		try {
			expect(trigger.getAttribute('aria-label')).toBe(label)
		} finally {
			tip.destroy()
			root.remove()
		}
	})
	it('takes back the name it gave a trigger at its teardown, so the next tip names the trigger again', () => {
		const root = render('<button data-bs-title="Mute"><i></i></button>')
		const trigger = requireValue(root.querySelector('button'))
		const first = createBootstrapTooltip(trigger)
		try {
			expect(trigger.ariaLabel).toBe('Mute')
			first.destroy()
			expect(trigger.hasAttribute('aria-label')).toBe(false)
			trigger.setAttribute('data-bs-title', 'Unmute')
			const second = createBootstrapTooltip(trigger)
			expect(trigger.ariaLabel).toBe('Unmute')
			second.destroy()
		} finally {
			first.destroy()
			root.remove()
		}
	})
	it('keeps the trigger named while a second tip of the trigger lives', () => {
		const root = render('<button data-bs-title="Mute"><i></i></button>')
		const trigger = requireValue(root.querySelector('button'))
		const tooltip = createBootstrapTooltip(trigger)
		const popover = createBootstrapPopover(trigger)
		try {
			tooltip.destroy()
			expect(trigger.ariaLabel).toBe('Mute')
			popover.destroy()
			expect(trigger.hasAttribute('aria-label')).toBe(false)
		} finally {
			tooltip.destroy()
			popover.destroy()
			root.remove()
		}
	})
	it('keeps stock markup as Bootstrap leaves it with every added option off', async () => {
		const root = render(
			'<button type="button" data-bs-title="Rates" data-bs-content="At 06:00." data-bs-animation="false">Rates</button><button type="button" title="Next">Next</button>',
		)
		const [trigger, next] = root.querySelectorAll('button')
		const host = requireValue(trigger)
		const tip = createBootstrapPopover(host)
		const tooltip = createBootstrapTooltip(requireValue(next), { animation: false })
		try {
			tip.show()
			const panel = requireValue(tip.panel)
			tooltip.show()
			document.body.click()
			panel.dispatchEvent(createPointerEvent('mouseover'))
			panel.dispatchEvent(createPointerEvent('mouseout', { relatedTarget: document.body }))
			host.dispatchEvent(
				createKeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
			)
			await waitForDelay(150)
			expect([tip.visible, tooltip.visible]).toEqual([true, true])
			expect([panel.getAttribute('role'), panel.hasAttribute('tabindex')]).toEqual([
				'tooltip',
				false,
			])
			expect(host.getAttribute('aria-describedby')).toBe(panel.id)
			expect(
				['aria-haspopup', 'aria-expanded', 'aria-controls'].filter((name) =>
					host.hasAttribute(name),
				),
			).toEqual([])
			expect(document.activeElement).toBe(document.body)
		} finally {
			tooltip.destroy()
			tip.destroy()
			root.remove()
		}
	})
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
			const panel = requireValue(tip.panel)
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
			expect(tip.visible).toBe(false)
			tip.show()
			expect(tip.panel).not.toBe(panel)
			expect(tip.panel?.querySelector('button')?.textContent).toBe('Send')
			tip.write({ title: 'Released' })
			tip.hide()
			tip.show()
			expect(tip.panel?.querySelector('.popover-header')?.textContent).toBe('Released')
			expect(tip.panel?.querySelector('button')?.textContent).toBe('Send')
		} finally {
			tip.destroy()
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
					tip.panel?.getAttribute('role'),
					tip.panel?.getAttribute('aria-label'),
					tip.panel?.hasAttribute('aria-labelledby'),
				]).toEqual([expected, 'Berth 4', false])
				tip.destroy()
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
			expect([tip.panel, tip.visible, events.count]).toEqual([undefined, false, 0])
			expect(trigger.hasAttribute('aria-describedby')).toBe(false)
			trigger.removeAttribute('data-vn-popover')
			tip.show()
			expect(tip.panel?.textContent).toBe('Held at customs')
		} finally {
			tip.destroy()
			root.remove()
		}
	})
	it('keeps a shown clone whose template leaves the page, through a write', () => {
		const root = render(
			'<button type="button" data-vn-popover="customs" data-bs-animation="false">Customs</button><template data-vn-popover="customs"><div class="popover"><h3 class="popover-header">Held</h3><div class="popover-body">Rotterdam</div></div></template>',
		)
		const tip = createBootstrapPopover(requireValue(root.querySelector('button')))
		try {
			tip.show()
			requireValue(root.querySelector('template')).remove()
			tip.write({ title: '' })
			tip.write({ title: 'Released' })
			expect(tip.panel?.textContent).toBe('ReleasedRotterdam')
		} finally {
			tip.destroy()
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
			expect(tip.panel?.textContent).toBe('Berth 4')
		} finally {
			tip.destroy()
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
						? tip.write.bind(tip, { body: 'Ready' })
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
			tip.destroy()
			reference.call('dispose')
			oracle.destroy()
			root.remove()
		}
	})
})

describe('Tip option and trigger oracle', () => {
	const WRAPPERS = [
		{
			shape: 'wrapper',
			tag: 'span',
			classes: 'd-inline-block',
			markup: '<button type="button" class="btn btn-primary" disabled>Disabled button</button>',
		},
		{ shape: 'link', tag: 'a', classes: 'btn btn-danger', markup: 'Dismissible' },
	] as const
	it.each([
		{
			name: 'tooltip delay as a number applies to show and hide',
			profile: 'tooltip',
			shape: 'button',
			gesture: 'hover',
			opens: true,
			delayed: true,
			attributes: { 'data-bs-trigger': 'hover focus', 'data-bs-delay': '30' },
		},
		{
			name: 'tooltip sanitize false leaves the markup untouched',
			profile: 'tooltip',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: {
				'data-bs-html': 'true',
				'data-bs-title':
					'<b>Safe</b><img src="x" onerror="void 0"><a href="javascript:void 0">Link</a>',
			},
			config: () => ({ sanitize: false }),
			options: () => ({ sanitize: { enabled: false } }),
		},
		{
			name: 'tooltip sanitizer attributes are not read',
			profile: 'tooltip',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: {
				'data-bs-sanitize': 'false',
				'data-bs-allow-list': '{"img":["onerror"]}',
				'data-bs-sanitize-fn': 'unsafe',
				'data-bs-html': 'true',
				'data-bs-title':
					'<b>Safe</b><img src="x" onerror="void 0"><a href="javascript:void 0">Link</a>',
			},
		},
		{
			name: 'tooltip data-bs-config is not read',
			profile: 'tooltip',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-config': '{"customClass":"from-config","html":true}' },
		},
		{
			name: 'tooltip title as an element is read as text',
			profile: 'tooltip',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: {},
			config: (document: Document) => ({
				title: Object.assign(document.createElement('b'), { textContent: 'Element' }),
			}),
			options: (document: Document) => ({
				content: { title: Object.assign(document.createElement('b'), { textContent: 'Element' }) },
			}),
		},
		{
			name: 'tooltip title as an element moves into the tip in HTML mode',
			profile: 'tooltip',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-html': 'true' },
			config: (document: Document) => ({
				title: Object.assign(document.createElement('b'), { textContent: 'Element' }),
			}),
			options: (document: Document) => ({
				content: { title: Object.assign(document.createElement('b'), { textContent: 'Element' }) },
			}),
		},
		{
			name: 'tooltip title as data-bs-title 7 is coerced to a string',
			profile: 'tooltip',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-title': '7' },
		},
		{
			name: 'popover content as an element is read as text',
			profile: 'popover',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: {},
			config: (document: Document) => ({
				content: Object.assign(document.createElement('i'), { textContent: 'Element' }),
			}),
			options: (document: Document) => ({
				content: { body: Object.assign(document.createElement('i'), { textContent: 'Element' }) },
			}),
		},
		{
			name: 'popover content as an element moves into the tip in HTML mode',
			profile: 'popover',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-html': 'true' },
			config: (document: Document) => ({
				content: Object.assign(document.createElement('i'), { textContent: 'Element' }),
			}),
			options: (document: Document) => ({
				content: { body: Object.assign(document.createElement('i'), { textContent: 'Element' }) },
			}),
		},
		{
			name: 'popover content as data-bs-content 9 is coerced to a string',
			profile: 'popover',
			shape: 'button',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-content': '9' },
		},
		{
			name: 'tooltip over a focusable wrapper around a disabled button opens on hover',
			profile: 'tooltip',
			shape: 'wrapper',
			gesture: 'hover',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-trigger': 'hover focus' },
		},
		{
			name: 'tooltip over a focusable wrapper around a disabled button opens on focus',
			profile: 'tooltip',
			shape: 'wrapper',
			gesture: 'focus',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-trigger': 'hover focus' },
		},
		{
			name: 'tooltip on a disabled button itself stays closed under the real mouse',
			profile: 'tooltip',
			shape: 'disabled',
			gesture: 'hover',
			opens: false,
			delayed: false,
			attributes: { 'data-bs-trigger': 'hover focus' },
		},
		{
			name: 'popover over a focusable wrapper around a disabled button opens on click',
			profile: 'popover',
			shape: 'wrapper',
			gesture: 'click',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-trigger': 'click' },
		},
		{
			name: 'popover on a disabled button itself stays closed under the real mouse',
			profile: 'popover',
			shape: 'disabled',
			gesture: 'click',
			opens: false,
			delayed: false,
			attributes: { 'data-bs-trigger': 'click' },
		},
		{
			name: 'tooltip trigger inside a shadow root',
			profile: 'tooltip',
			shape: 'shadow',
			gesture: 'show',
			opens: true,
			delayed: false,
			attributes: {},
		},
		{
			name: 'popover on a focusable link dismisses on the next click',
			profile: 'popover',
			shape: 'link',
			gesture: 'focus',
			opens: true,
			delayed: false,
			attributes: { 'data-bs-trigger': 'focus' },
		},
	])('compares the transcript with Bootstrap: $name', async (row) => {
		const profile = row.profile
		const fixture = profile === 'tooltip' ? buildTooltip() : buildPopover()
		const root = document.createElement('section')
		root.id = 'fixture'
		root.style.cssText = 'position:fixed;left:150px;top:150px'
		fixture.element.setAttribute('data-bs-container', '#fixture')
		for (const [name, value] of Object.entries(row.attributes))
			fixture.element.setAttribute(name, value)
		const wrapper = WRAPPERS.find((candidate) => candidate.shape === row.shape)
		const trigger =
			wrapper === undefined
				? fixture.element
				: build(wrapper.tag, {
						classes: wrapper.classes,
						attributes: {
							...Object.fromEntries(
								Array.from(fixture.element.attributes, ({ name, value }) => [name, value]).filter(
									([name]) => name !== 'type' && name !== 'class',
								),
							),
							tabindex: '0',
						},
					})
		trigger.insertAdjacentHTML('beforeend', wrapper?.markup ?? '')
		trigger.toggleAttribute('disabled', row.shape === 'disabled')
		root.append(
			row.shape === 'shadow' ? build('div', { attributes: { id: 'shadow-host' } }) : trigger,
		)
		root.insertAdjacentHTML('beforeend', '<button id="elsewhere" type="button">Elsewhere</button>')
		const triggerMarkup = trigger.outerHTML
		const oracle = await createOracle({
			plugin: profile === 'tooltip' ? 'Tooltip' : 'Popover',
			markup: root.outerHTML,
			frame: {},
		})
		document.body.append(root)
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		const teardown = createTeardown()
		try {
			for (const host of [requireValue(oracle.document.getElementById('fixture')), root]) {
				const native = host === root
				root.style.visibility = native ? 'visible' : 'hidden'
				// The recorder reads no shadow tree, so a shadowed trigger is read through the checkpoint's own readings.
				const shadows =
					row.shape === 'shadow'
						? [requireValue(host.querySelector('#shadow-host')).attachShadow({ mode: 'open' })]
						: []
				for (const shadow of shadows) shadow.innerHTML = triggerMarkup
				const scope = shadows[0] ?? host
				const target = requireValue(scope.querySelector<HTMLElement>(`#${fixture.element.id}`))
				const controller = new AbortController()
				const shown = createRecorder<readonly [Event]>()
				scope.addEventListener(`shown.bs.${profile}`, shown.handler, { signal: controller.signal })
				try {
					transcripts.push(
						await recordTranscript(host, async (checkpoint) => {
							const component = native
								? (profile === 'tooltip' ? createBootstrapTooltip : createBootstrapPopover)(
										target,
										row.options?.(document) ?? {},
									)
								: undefined
							if (component) teardown.add(() => component.destroy())
							else {
								const bootstrap: unknown = Reflect.get(oracle.window, 'bootstrap')
								if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
								const constructor: unknown = Reflect.get(
									bootstrap,
									profile === 'tooltip' ? 'Tooltip' : 'Popover',
								)
								if (typeof constructor !== 'function') throw new Error('Missing tip constructor')
								Reflect.construct(constructor, [target, row.config?.(oracle.document) ?? {}])
							}
							checkpoint('initialize')
							if (row.shape === 'disabled') {
								// A disabled control gets no pointer input from the real mouse, so only the real mouse reads that.
								// The enabled neighbor proves the real mouse reaches this realm before the disabled control is read.
								const hovers = createRecorder<readonly [Event]>()
								host.addEventListener('mouseover', hovers.handler, { signal: controller.signal })
								await sendProtocol('Input.dispatchMouseEvent', {
									type: 'mouseMoved',
									...readProtocolPoint(requireValue(host.querySelector<HTMLElement>('#elsewhere'))),
								})
								await waitForCondition('real mouse reaches the realm', () => hovers.count > 0)
								const point = readProtocolPoint(target)
								await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
								if (row.gesture === 'click')
									for (const type of ['mousePressed', 'mouseReleased'])
										await sendProtocol('Input.dispatchMouseEvent', {
											type,
											...point,
											button: 'left',
											clickCount: 1,
										})
							} else if (row.gesture === 'hover') {
								target.dispatchEvent(createPointerEvent('mouseover'))
								target.dispatchEvent(createPointerEvent('mouseenter', { bubbles: false }))
							} else if (row.gesture === 'focus') target.focus()
							else if (row.gesture === 'click') target.dispatchEvent(createPointerEvent('click'))
							else if (native) component?.show()
							else oracle.call(target, 'show')
							if (row.delayed) checkpoint('pending')
							if (row.opens) await waitForCondition('tip shown', () => shown.count > 0)
							else await waitForDelay(100)
							await waitForFrame()
							expect(host.querySelector(`.${profile}`) !== null).toBe(row.opens)
							const opened = host.querySelector(`.${profile}`)
							checkpoint('opened', [
								...(profile === 'tooltip'
									? ['.tooltip-inner']
									: ['.popover-header', '.popover-body']
								).map((selector) => ({
									path: 'panel',
									property: `html ${selector}`,
									value: opened?.querySelector(selector)?.innerHTML,
								})),
								{
									path: 'trigger',
									property: 'described',
									value: String(
										opened !== null && target.getAttribute('aria-describedby') === opened.id,
									),
								},
								{
									path: 'trigger',
									property: 'title',
									value: target.getAttribute('title') ?? undefined,
								},
							])
							if (row.shape === 'disabled')
								await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
							else if (row.gesture === 'hover') {
								target.dispatchEvent(createPointerEvent('mouseout'))
								target.dispatchEvent(createPointerEvent('mouseleave', { bubbles: false }))
							} else if (row.gesture === 'focus') {
								const elsewhere = requireValue(host.querySelector<HTMLElement>('#elsewhere'))
								elsewhere.focus()
								elsewhere.dispatchEvent(createPointerEvent('click'))
							} else if (row.gesture === 'click') target.dispatchEvent(createPointerEvent('click'))
							else if (native) component?.hide()
							else oracle.call(target, 'hide')
							// The shared hide delay of 30 ms outlasts this window, so the tip is still shown at it.
							if (row.delayed) {
								await waitForDelay(10)
								checkpoint('leaving')
							}
							if (row.opens)
								await waitForCondition(
									'tip removed',
									() => host.querySelector(`.${profile}`) === null,
								)
							else await waitForDelay(100)
							checkpoint('closed', [
								{
									path: 'trigger',
									property: 'described',
									value: String(target.hasAttribute('aria-describedby')),
								},
								{
									path: 'trigger',
									property: 'title',
									value: target.getAttribute('title') ?? undefined,
								},
							])
						}),
					)
				} finally {
					controller.abort()
					for (const point of row.shape === 'disabled' ? [{ x: -1, y: -1 }] : [])
						await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
				}
				// The oracle frame leaves the page so its focus does not read as the native realm's initial focus.
				oracle.destroy()
			}
			const [before, after] = transcripts.map((transcript) =>
				dropTipPlacement(readTipTranscript(transcript)),
			)
			expect(
				ledger
					.compare(requireValue(before), requireValue(after), [])
					.differences.map(
						(difference) =>
							`${difference.checkpoint} ${difference.path} ${difference.property}: ${difference.expected} / ${difference.actual}`,
					),
			).toEqual([])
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
					[],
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
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
