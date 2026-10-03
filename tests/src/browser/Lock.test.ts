import { Hold, Lock } from '@src/browser'
import { build } from '@orkestrel/test/browser'
import { requireValue } from '@orkestrel/test'
import { DepartureLedger, buildModal, createOracle } from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'
import { readDepartures } from '../../setup.js'
import guide from '../../../guides/veneer.md?raw'

describe('body scrollbar lock', () => {
	it('shares restoration with a generic style hold', () => {
		const root = document.implementation.createHTMLDocument()
		root.body.style.overflow = 'auto'
		const hold = new Hold()
		const lock = new Lock(root)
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
			lock.destroy()
		}
	})
	it('preserves inline priority that Bootstrap drops on release', async () => {
		const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
		const original = document.body.getAttribute('style')
		const lock = new Lock()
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
			lock.destroy()
			oracle.destroy()
			if (original === null) document.body.removeAttribute('style')
			else document.body.setAttribute('style', original)
		}
	})
	it('matches the Bootstrap modal body compensation and saved inline values', async () => {
		const { markup } = buildModal()
		const oracle = await createOracle({ plugin: 'Modal', markup })
		const lock = new Lock(oracle.document)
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
			lock.destroy()
			oracle.destroy()
		}
	})
	it('restores a saved inline overflow in the order Bootstrap writes it', async () => {
		const { markup } = buildModal()
		const oracle = await createOracle({ plugin: 'Modal', markup })
		const lock = new Lock(oracle.document)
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
			lock.destroy()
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
		const first = new Lock()
		const second = new Lock()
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
			first.destroy()
			first.acquire()
			expect(first.active).toBe(false)
		} finally {
			first.destroy()
			second.destroy()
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
		const lock = new Lock(root)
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
			lock.destroy()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Lock')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})
