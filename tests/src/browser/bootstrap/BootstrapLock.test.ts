import { VeneerHold, BootstrapLock, reflow } from '@src/browser'
import { build, render } from '@orkestrel/test/browser'
import { requireValue } from '@orkestrel/test'
import {
	DepartureLedger,
	buildModal,
	createOracle,
	createHelperOracle,
	compareTranscripts,
	readLayoutCount,
	readLockStyles,
} from '../../../setupBrowser.js'
import { describe, expect, it } from 'vitest'
import { readDepartures } from '../../../setup.js'
import guide from '../../../../guides/veneer.md?raw'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapLock')

describe('body scrollbar lock', () => {
	it('exposes the lock hold before acquisition and after release and destruction', () => {
		const lock = new BootstrapLock(document)
		const host = build('div')
		const overflow = document.body.style.overflow
		try {
			const hold = requireValue(lock.hold)
			lock.acquire()
			expect(document.body.style.overflow).toBe('hidden')
			lock.release()
			expect(lock.hold).toBe(hold)
			expect(document.body.style.overflow).toBe(overflow)
			lock.acquire()
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			lock.dispose()
			expect(lock.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			expect(document.body.style.overflow).toBe(overflow)
		} finally {
			lock.dispose()
		}
	})

	it('matches Bootstrap full-width checks after hiding overflow', async () => {
		const markup = `<style>
body { min-height: 2600px; padding-right: 3px }
.fixed-top, .fixed-bottom, .is-fixed, .sticky-top { padding-right: 7px; margin-right: 9px }
</style>
<div id="fixed" class="fixed-top" style="width:calc(100vw - 5px)">Fixed</div>
<div id="sticky" class="sticky-top" style="width:calc(100vw - 5px)">Sticky</div>
<div id="full-fixed" class="fixed-top" style="width:100vw">Full fixed</div>
<div id="full-sticky" class="sticky-top" style="width:100vw">Full sticky</div>
<div id="full-bottom" class="fixed-bottom" style="width:100vw">Full bottom</div>
<div id="full-flagged" class="is-fixed" style="width:100vw">Full flagged</div>`
		const oracle = await createHelperOracle(markup)
		const engine = await createOracle({ plugin: 'Modal', markup })
		const lock = new BootstrapLock(engine.document)
		const scrollbar = oracle.utility('ScrollBarHelper')
		try {
			const width = lock.width
			expect(width).toBe(scrollbar.call('getWidth'))
			expect(width).toBeGreaterThan(import.meta.env.MODE === 'classic' ? 5 : -1)
			scrollbar.call('hide')
			lock.acquire()
			expect(scrollbar.call('getWidth')).toBe(0)
			// `readLockStyles` reads `.fixed-top` and `.sticky-top` only, so the other two fixed-content selectors are read here.
			const [expectedExtras, actualExtras] = [oracle.document, engine.document].map((document) =>
				['full-bottom', 'full-flagged'].flatMap((id) => {
					const element = requireValue(document.getElementById(id))
					return [
						{ path: id, property: 'padding-right.inline', value: element.style.paddingRight },
						{
							path: id,
							property: 'padding-right.computed',
							value: requireValue(document.defaultView)
								.getComputedStyle(element)
								.getPropertyValue('padding-right'),
						},
						{
							path: id,
							property: 'data-bs-padding-right',
							value: element.getAttribute('data-bs-padding-right') ?? undefined,
						},
					]
				}),
			)
			expect(
				compareTranscripts(
					[
						{
							label: 'locked',
							readings: [...readLockStyles(oracle.document), ...requireValue(expectedExtras)],
						},
					],
					[
						{
							label: 'locked',
							readings: [...readLockStyles(engine.document), ...requireValue(actualExtras)],
						},
					],
					[],
				),
			).toEqual({ differences: [], unused: [] })
			for (const id of ['full-bottom', 'full-flagged'])
				expect(requireValue(engine.document.getElementById(id)).style.paddingRight).toBe(
					`${7 + width}px`,
				)
			for (const id of ['fixed', 'sticky']) {
				const element = requireValue(engine.document.getElementById(id))
				expect(element.style.paddingRight).toBe('')
				expect(element.style.marginRight).toBe('')
				expect(element.hasAttribute('data-bs-padding-right')).toBe(false)
				expect(element.hasAttribute('data-bs-margin-right')).toBe(false)
			}
			expect(engine.root.style.paddingRight).toBe(`${3 + width}px`)
			expect(requireValue(engine.document.getElementById('full-fixed')).style.paddingRight).toBe(
				`${7 + width}px`,
			)
			expect(requireValue(engine.document.getElementById('full-sticky')).style.marginRight).toBe(
				`${9 - width}px`,
			)
		} finally {
			lock.dispose()
			scrollbar.call('reset')
			engine.destroy()
			oracle.destroy()
		}
	})
	it('lays the page out as often for many fixed and sticky elements as for few', async () => {
		const costs: number[] = []
		for (const count of [2, 22]) {
			const root = render(
				`<style>.fixed-top, .sticky-top { padding-right: 1% }</style>${Array.from({ length: count }, (_, index) => `<div class="${index % 2 ? 'sticky-top' : 'fixed-top'}" style="width:100vw">Bar</div>`).join('')}`,
			)
			document.body.append(root)
			const lock = new BootstrapLock(document)
			try {
				reflow(root)
				const before = await readLayoutCount()
				lock.acquire()
				costs.push((await readLayoutCount()) - before)
				expect(root.querySelectorAll('[style*="padding-right"]')).toHaveLength(count)
			} finally {
				lock.dispose()
				root.remove()
			}
		}
		expect(costs[0]).toBeGreaterThan(0)
		// The runner's own page can lay out between the two readings, so a few layouts are free.
		expect(requireValue(costs[1]) - requireValue(costs[0])).toBeLessThan(10)
	})
	it('matches Bootstrap on a full-width element inside another one', async () => {
		const markup = `<style>
body { min-height: 2600px; margin: 0 }
.fixed-top, .sticky-top { box-sizing: border-box; padding-right: 7px }
</style>
<div id="outer" class="fixed-top" style="left:0;right:0"><div id="inner" class="sticky-top" style="margin-right:-7px">Inner</div></div>
<div id="wrapper" class="sticky-top"><div id="nested" class="sticky-top" style="margin-right:-7px">Nested</div></div>`
		const oracle = await createHelperOracle(markup)
		const engine = await createOracle({ plugin: 'Modal', markup })
		const lock = new BootstrapLock(engine.document)
		const scrollbar = oracle.utility('ScrollBarHelper')
		try {
			const width = lock.width
			expect(width).toBeGreaterThan(import.meta.env.MODE === 'classic' ? 0 : -1)
			expect(width).toBe(scrollbar.call('getWidth'))
			scrollbar.call('hide')
			lock.acquire()
			const [expected, actual] = [oracle.document, engine.document].map((document) =>
				['outer', 'inner', 'wrapper', 'nested'].map((id) => {
					const element = requireValue(document.getElementById(id))
					return [id, element.getAttribute('style'), element.clientWidth]
				}),
			)
			expect(actual).toEqual(expected)
			expect(requireValue(engine.document.getElementById('outer')).style.paddingRight).toBe(
				`${7 + width}px`,
			)
			expect(requireValue(engine.document.getElementById('inner')).style.paddingRight).toBe(
				width > 0 ? '' : '7px',
			)
		} finally {
			lock.dispose()
			scrollbar.call('reset')
			engine.destroy()
			oracle.destroy()
		}
	})
	it('matches Bootstrap stylesheet body padding and clears inline compensation on release', async () => {
		const markup = '<style>body { padding-right: 7px; overflow: scroll }</style>'
		const oracle = await createHelperOracle(markup)
		const engine = await createOracle({ plugin: 'Modal', markup })
		const lock = new BootstrapLock(engine.document)
		const scrollbar = oracle.utility('ScrollBarHelper')
		try {
			const width = lock.width
			expect(width).toBe(scrollbar.call('getWidth'))
			scrollbar.call('hide')
			lock.acquire()
			const expected = [{ label: 'locked', readings: readLockStyles(oracle.document) }]
			const actual = [{ label: 'locked', readings: readLockStyles(engine.document) }]
			expect(engine.root.style.paddingRight).toBe(`${7 + width}px`)
			expect(engine.root.hasAttribute('data-bs-padding-right')).toBe(false)
			scrollbar.call('reset')
			lock.release()
			expected.push({ label: 'released', readings: readLockStyles(oracle.document) })
			actual.push({ label: 'released', readings: readLockStyles(engine.document) })
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(engine.root.style.paddingRight).toBe('')
			expect(engine.window.getComputedStyle(engine.root).paddingRight).toBe('7px')
			expect(engine.root.hasAttribute('data-bs-padding-right')).toBe(false)
		} finally {
			lock.dispose()
			scrollbar.call('reset')
			engine.destroy()
			oracle.destroy()
		}
	})
	it('matches Bootstrap unchanged body padding with fractional root padding', async () => {
		const markup =
			'<style>html { overflow-y: hidden; padding-right: .48px } body { margin: 0; padding-right: 7px }</style>'
		const oracle = await createHelperOracle(markup)
		const engine = await createOracle({ plugin: 'Modal', markup })
		const lock = new BootstrapLock(engine.document)
		const scrollbar = oracle.utility('ScrollBarHelper')
		try {
			expect(lock.width).toBe(0)
			expect(scrollbar.call('getWidth')).toBe(0)
			expect(engine.window.getComputedStyle(engine.document.documentElement).paddingRight).toBe(
				'0.48px',
			)
			scrollbar.call('hide')
			lock.acquire()
			expect(
				compareTranscripts(
					[{ label: 'locked', readings: readLockStyles(oracle.document) }],
					[{ label: 'locked', readings: readLockStyles(engine.document) }],
					[],
				),
			).toEqual({ differences: [], unused: [] })
			expect(engine.window.getComputedStyle(engine.root).paddingRight).toBe('7px')
		} finally {
			lock.dispose()
			scrollbar.call('reset')
			engine.destroy()
			oracle.destroy()
		}
	})
	it('shares restoration with a generic style hold', () => {
		const root = document.implementation.createHTMLDocument()
		root.body.style.overflow = 'auto'
		const hold = new VeneerHold()
		const lock = new BootstrapLock(root)
		try {
			hold.styles.acquire(root.body, 'overflow')
			root.body.style.overflow = 'scroll'
			lock.acquire()
			hold.release()
			expect(root.body.style.overflow).toBe('hidden')
			lock.release()
			expect(root.body.style.overflow).toBe('auto')
			lock.acquire()
			hold.styles.acquire(root.body, 'overflow')
			lock.release()
			expect(root.body.style.overflow).toBe('hidden')
			hold.release()
			expect(root.body.style.overflow).toBe('auto')
		} finally {
			hold.release()
			lock.dispose()
		}
	})
	it('preserves inline priority that Bootstrap drops on release', async () => {
		const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
		const original = document.body.getAttribute('style')
		const lock = new BootstrapLock()
		try {
			oracle.root.style.setProperty('padding-right', '3px', 'important')
			document.body.style.setProperty('padding-right', '3px', 'important')
			const host = requireValue(oracle.root.querySelector('.modal'))
			oracle.call(host, 'show')
			oracle.call(host, 'hide')
			lock.acquire()
			lock.release()
			expect(
				ledger.compare(
					[
						{
							label: 'lock-priority',
							readings: [
								{
									path: 'body',
									property: 'padding-right.priority',
									value: oracle.root.style.getPropertyPriority('padding-right') || 'normal',
								},
							],
						},
					],
					[
						{
							label: 'lock-priority',
							readings: [
								{
									path: 'body',
									property: 'padding-right.priority',
									value: document.body.style.getPropertyPriority('padding-right') || 'normal',
								},
							],
						},
					],
					ledger.rows.filter((row) => row.scenario === 'lock-priority'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			lock.dispose()
			oracle.destroy()
			document.body.setAttribute('style', original ?? '')
			document.body.toggleAttribute('style', original !== null)
		}
	})
	it('matches the Bootstrap modal body compensation and saved inline values', async () => {
		const { markup } = buildModal()
		const oracle = await createOracle({ plugin: 'Modal', markup })
		const lock = new BootstrapLock(oracle.document)
		try {
			oracle.root.style.paddingRight = '3px'
			const width = lock.width
			lock.acquire()
			const actual = {
				padding: oracle.root.style.paddingRight,
				overflow: oracle.root.style.overflow,
				saved: oracle.root.getAttribute('data-bs-padding-right'),
			}
			lock.release()
			oracle.call(requireValue(oracle.root.querySelector('.modal')), 'show')
			expect(actual).toEqual({
				padding: oracle.root.style.paddingRight,
				overflow: oracle.root.style.overflow,
				saved: oracle.root.getAttribute('data-bs-padding-right'),
			})
			expect(actual.padding).toBe(`${3 + width}px`)
		} finally {
			lock.dispose()
			oracle.destroy()
		}
	})
	it('restores a saved inline overflow in the order Bootstrap writes it', async () => {
		const { markup } = buildModal()
		const oracle = await createOracle({ plugin: 'Modal', markup })
		const lock = new BootstrapLock(oracle.document)
		const observer = new MutationObserver(() => undefined)
		observer.observe(oracle.root, {
			attributes: true,
			attributeFilter: ['style', 'data-bs-overflow', 'data-bs-padding-right'],
		})
		try {
			oracle.root.style.overflow = 'auto'
			observer.takeRecords()
			lock.acquire()
			observer.takeRecords()
			lock.release()
			const engine = observer.takeRecords().map((record) => record.attributeName)
			const modal = requireValue(oracle.root.querySelector('.modal'))
			oracle.call(modal, 'show')
			observer.takeRecords()
			oracle.call(modal, 'hide')
			const bootstrap = observer.takeRecords().map((record) => record.attributeName)
			expect(engine).toEqual(bootstrap)
			expect(engine.indexOf('data-bs-overflow')).toBeLessThan(engine.indexOf('style'))
			expect(oracle.root.style.overflow).toBe('auto')
		} finally {
			observer.disconnect()
			lock.dispose()
			oracle.destroy()
		}
	})
	it('shares measurement across owners and restores only on final release', async () => {
		const before = document.body.style.cssText
		const fixed = build('div', { classes: 'fixed-top' })
		const sticky = build('div', { classes: 'sticky-top' })
		const narrow = build('div', { classes: 'fixed-top' })
		fixed.style.cssText = 'width:100vw;padding-right:7px'
		sticky.style.cssText = 'width:100vw;margin-right:9px'
		narrow.style.cssText = 'width:1px;padding-right:4px'
		document.body.append(fixed, sticky, narrow)
		document.body.style.setProperty('padding-right', '3px', 'important')
		document.body.style.minHeight = '2600px'
		const first = new BootstrapLock()
		const second = new BootstrapLock()
		const width = first.width
		try {
			expect(width).toBeGreaterThan(import.meta.env.MODE === 'classic' ? 0 : -1)
			console.log(
				JSON.stringify({
					measurement: 'scrollbar-compensation',
					mode: import.meta.env.MODE,
					width,
				}),
			)
			first.acquire()
			const padding = document.body.style.paddingRight
			expect(padding).toBe(`${width + 3}px`)
			expect(fixed.style.paddingRight).toBe(`${width + 7}px`)
			expect(sticky.style.marginRight).toBe(`${9 - width}px`)
			expect(narrow.style.paddingRight).toBe('4px')
			second.acquire()
			expect(second.width).toBe(width)
			expect(document.body.style.paddingRight).toBe(padding)
			first.release()
			expect(document.body.style.overflow).toBe('hidden')
			const oracle = await createOracle({
				plugin: 'Modal',
				markup: buildModal({ id: 'first' }).markup + buildModal({ id: 'second' }).markup,
			})
			try {
				const host = requireValue(oracle.document.getElementById('first'))
				oracle.root.style.overflow = 'auto'
				oracle.call(host, 'show')
				oracle.call(requireValue(oracle.document.getElementById('second')), 'show')
				expect(
					ledger.compare(
						[
							{
								label: 'overlapping-locks',
								readings: [
									{
										path: 'body',
										property: 'compensation',
										value:
											oracle.root.getAttribute('data-bs-overflow') === 'hidden'
												? 'Independent helpers'
												: 'Shared acquisition',
									},
								],
							},
						],
						[
							{
								label: 'overlapping-locks',
								readings: [
									{
										path: 'body',
										property: 'compensation',
										value:
											document.body.style.overflow === 'hidden'
												? 'Shared acquisition'
												: 'Independent helpers',
									},
								],
							},
						],
						ledger.rows.filter((row) => row.scenario === 'overlapping-locks'),
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				oracle.destroy()
			}
			second.release()
			expect(document.body.style.paddingRight).toBe('3px')
			expect(document.body.style.getPropertyPriority('padding-right')).toBe('important')
			expect(document.body.hasAttribute('data-bs-padding-right')).toBe(false)
			expect(fixed.style.paddingRight).toBe('7px')
			expect(sticky.style.marginRight).toBe('9px')
			first.dispose()
			first.acquire()
			expect(first.isActive()).toBe(false)
		} finally {
			first.dispose()
			second.dispose()
			fixed.remove()
			sticky.remove()
			narrow.remove()
			document.body.style.cssText = before
		}
	})
	it('keeps an unrelated document unlocked and preserves existing save attributes', async () => {
		const root = document.implementation.createHTMLDocument('lock control')
		root.body.style.overflow = 'auto'
		root.body.setAttribute('data-bs-overflow', 'prior')
		const lock = new BootstrapLock(root)
		const before = document.body.style.cssText
		try {
			lock.acquire()
			expect(root.body.style.overflow).toBe('hidden')
			expect(document.body.style.cssText).toBe(before)
			lock.release()
			expect(root.body.style.overflow).toBe('auto')
			expect(root.body.getAttribute('data-bs-overflow')).toBe('prior')
			const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
			try {
				oracle.root.style.overflow = 'auto'
				oracle.root.setAttribute('data-bs-overflow', 'prior')
				const host = requireValue(oracle.root.querySelector('.modal'))
				oracle.call(host, 'show')
				oracle.call(host, 'hide')
				expect(
					ledger.compare(
						[
							{
								label: 'saved-attributes',
								readings: [
									{
										path: 'body',
										property: 'data-bs-overflow',
										value: oracle.root.hasAttribute('data-bs-overflow')
											? 'Attribute retained'
											: 'Saved attribute removed',
									},
								],
							},
						],
						[
							{
								label: 'saved-attributes',
								readings: [
									{
										path: 'body',
										property: 'data-bs-overflow',
										value:
											root.body.getAttribute('data-bs-overflow') === 'prior'
												? 'Original attribute restored'
												: 'Missing original',
									},
								],
							},
						],
						ledger.rows.filter((row) => row.scenario === 'saved-attributes'),
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				oracle.destroy()
			}
		} finally {
			lock.dispose()
		}
	})
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
