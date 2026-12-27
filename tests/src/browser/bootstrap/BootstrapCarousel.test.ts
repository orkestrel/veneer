import type { TranscriptCheckpoint } from '../../../setupBrowser.js'
import { compareCarousel } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapCarouselPlugin,
	VeneerRegistry,
	createBootstrapCarousel,
	createVeneer,
} from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	build,
	createPointerEvent,
	releasePointer,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { readDepartures } from '../../../setup.js'
import {
	readTargetEvents,
	DepartureLedger,
	buildCarousel,
	createCarouselTargets,
	createOracle,
	recordTranscript,
	recordWindowErrors,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapCarousel')

describe('Carousel oracle', () => {
	beforeEach(releasePointer)

	it.each([
		{ touch: false, methods: ['next'] as const },
		{ touch: true, methods: [] },
	])(
		'exposes carousel holds and optional gestures with touch=$touch',
		async ({ touch, methods }) => {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			const fixture = buildCarousel(false)
			document.body.append(fixture.element)
			const carousel = createBootstrapCarousel(fixture.host, { touch })
			try {
				const hold = requireValue(carousel.hold)
				const swipe = carousel.swipe
				hold.attributes.acquire(fixture.host, 'data-export-proof')
				fixture.host.setAttribute('data-export-proof', 'held')
				expect(swipe?.element).toBe(touch ? fixture.host : undefined)
				fixture.host.dispatchEvent(
					createPointerEvent('pointerdown', { pointerType: 'touch', clientX: 100 }),
				)
				fixture.host.dispatchEvent(
					createPointerEvent('pointerup', { pointerType: 'touch', clientX: 10 }),
				)
				expect(carousel.index).toBe(touch ? 1 : 0)
				for (const method of methods) carousel[method]()
				expect(carousel.index).toBe(1)
				carousel.dispose()
				expect(carousel.hold).toBe(hold)
				expect(carousel.swipe).toBe(swipe)
				expect(swipe?.isDisposed()).toBe(touch ? true : undefined)
				expect(fixture.host.hasAttribute('data-export-proof')).toBe(false)
				expect(fixture.host.classList.contains('pointer-event')).toBe(false)
				expect(carousel.index).toBe(0)
				fixture.host.dispatchEvent(
					createPointerEvent('pointerup', { pointerType: 'touch', clientX: 10 }),
				)
				expect(carousel.index).toBe(0)
			} finally {
				carousel.dispose()
				fixture.element.remove()
				await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
			}
		},
	)

	it('exposes a carousel hold without allocating unsupported gestures', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		const fixture = buildCarousel(false)
		const carousel = createBootstrapCarousel(fixture.host)
		try {
			expect(navigator.maxTouchPoints).toBe(0)
			expect('ontouchstart' in document.documentElement).toBe(false)
			const hold = requireValue(carousel.hold)
			expect(carousel.swipe).toBeUndefined()
			carousel.next()
			expect(carousel.index).toBe(1)
			hold.release()
			expect(carousel.index).toBe(0)
			carousel.dispose()
			expect(carousel.hold).toBe(hold)
			expect(carousel.swipe).toBeUndefined()
		} finally {
			carousel.dispose()
			fixture.element.remove()
		}
	})

	it('restores counted carousel tokens while preserving author changes', () => {
		const fixture = buildCarousel(false)
		document.body.append(fixture.element)
		const carousel = createBootstrapCarousel(fixture.host)
		try {
			carousel.next()
			const slide = requireValue(fixture.host.querySelector('.carousel-item'))
			slide.classList.add('author')
			carousel.dispose()
			expect(slide.classList.contains('active')).toBe(true)
			expect(slide.classList.contains('author')).toBe(true)
		} finally {
			carousel.dispose()
			fixture.element.remove()
		}
	})
	it('matches load-time ride initialization through createVeneer', async () => {
		const fixture = buildCarousel()
		fixture.element.append(build('style', { text: '.carousel-item{transition:none!important}' }))
		fixture.host.setAttribute('data-bs-interval', '30')
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
		expectedHost.setAttribute('data-bs-ride', 'carousel')
		fixture.host.setAttribute('data-bs-ride', 'carousel')
		document.body.append(fixture.element)
		try {
			const changes = createRecorder<readonly [Event]>()
			expectedHost.addEventListener('slid.bs.carousel', changes.handler)
			expectedHost.addEventListener('slid.bs.carousel', () => oracle.call(expectedHost, 'pause'), {
				once: true,
			})
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				oracle.window.dispatchEvent(new Event('load'))
				await waitForCondition('oracle load cycling', () => changes.count === 1)
				checkpoint('carousel-load')
			})
			changes.clear()
			fixture.host.addEventListener('slid.bs.carousel', changes.handler)
			fixture.host.addEventListener(
				'slid.bs.carousel',
				() => createBootstrapCarousel(fixture.host).pause(),
				{ once: true },
			)
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
				await waitForCondition('engine load cycling', () => changes.count === 1)
				checkpoint('carousel-load')
			})
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(createBootstrapCarousel(fixture.host).index).toBe(1)
		} finally {
			createVeneer(fixture.element, { plugins: createBootstrapPlugins() }).destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('derives state, binds typed hooks, lets a paused slide finish, and observes bounded no-event windows', async () => {
		const fixture = buildCarousel()
		document.body.append(fixture.element)
		const details: unknown[] = []
		const carousel = createBootstrapCarousel(fixture.host, {
			on: {
				slide: ({ relatedTarget, direction, from, to }) =>
					details.push({ relatedTarget, direction, from, to }),
				slid: ({ relatedTarget, direction, from, to }) =>
					details.push({ relatedTarget, direction, from, to }),
			},
		})
		try {
			expect(createBootstrapCarousel(fixture.host)).toBe(carousel)
			expect(carousel.element).toBe(fixture.host)
			expect(carousel.index).toBe(0)
			carousel.next()
			expect(carousel.isSliding()).toBe(true)
			expect(carousel.index).toBe(0)
			await waitForDelay(20)
			expect(carousel.isSliding()).toBe(true)
			expect(carousel.index).toBe(0)
			carousel.pause()
			expect(carousel.isSliding()).toBe(true)
			expect(carousel.index).toBe(0)
			expect(details).toHaveLength(1)
			await waitForCondition('paused slide finished', () => !carousel.isSliding())
			expect(carousel.index).toBe(1)
			expect(details).toEqual([
				{
					relatedTarget: fixture.host.querySelectorAll('.carousel-item')[1],
					direction: 'left',
					from: 0,
					to: 1,
				},
				{
					relatedTarget: fixture.host.querySelectorAll('.carousel-item')[1],
					direction: 'left',
					from: 0,
					to: 1,
				},
			])
			await waitForDelay(20)
			expect(details).toHaveLength(2)
			carousel.resume()
			expect(carousel.isCycling()).toBe(false)
			carousel.cycle()
			expect(carousel.isCycling()).toBe(true)
			carousel.pause()
			expect(carousel.isCycling()).toBe(false)
			carousel.dispose()
			expect(carousel.isDisposed()).toBe(true)
			expect(carousel.index).toBe(0)
			const replacement = createBootstrapCarousel(fixture.host)
			expect(replacement).not.toBe(carousel)
			replacement.dispose()
		} finally {
			carousel.dispose()
			fixture.element.remove()
		}
	})
	it('aborts pending selection, ride callbacks, intervals, touch timeout, drag handlers, and hooks within a bounded no-event window after destroy', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const fixture = buildCarousel()
		const image = build('img')
		requireValue(fixture.host.querySelector('.carousel-item')).append(image)
		document.body.append(fixture.element)
		const hooks = createRecorder<readonly [Event]>()
		const carousel = createBootstrapCarousel(fixture.host, {
			interval: 20,
			ride: true,
			on: { slid: hooks.handler },
		})
		try {
			expect(image.dispatchEvent(new Event('dragstart', { cancelable: true }))).toBe(false)
			carousel.cycle()
			fixture.host.dispatchEvent(
				createPointerEvent('pointerdown', { pointerType: 'touch', clientX: 100 }),
			)
			fixture.host.dispatchEvent(
				createPointerEvent('pointerup', { pointerType: 'touch', clientX: 100 }),
			)
			carousel.next()
			carousel.to(2)
			carousel.resume()
			expect(carousel.isSliding()).toBe(true)
			carousel.dispose()
			carousel.dispose()
			carousel.next()
			carousel.prev()
			carousel.to(1)
			carousel.cycle()
			carousel.pause()
			carousel.resume()
			fixture.host.dispatchEvent(new Event('slid.bs.carousel'))
			await waitForDelay(650)
			expect(hooks.count).toBe(0)
			expect(carousel.index).toBe(0)
			expect(carousel.isSliding()).toBe(false)
			expect(carousel.isCycling()).toBe(false)
			expect(fixture.host.classList.contains('pointer-event')).toBe(false)
			expect(image.dispatchEvent(new Event('dragstart', { cancelable: true }))).toBe(true)
		} finally {
			carousel.dispose()
			fixture.element.remove()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('records pause and destruction departures with a bounded no-event window', async () => {
		const fixture = buildCarousel()
		fixture.element.append(
			build('style', { text: '.carousel-item{transition-duration:.2s!important}' }),
		)
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
		document.body.append(fixture.element)
		const carousel = createBootstrapCarousel(fixture.host)
		const errors = createRecorder<readonly [string]>()
		const engineErrors = createRecorder<readonly [string]>()
		const stop = recordWindowErrors(window, (event) => engineErrors.handler(event.message))
		oracle.window.addEventListener('error', (event) => {
			errors.handler(event.message)
			event.preventDefault()
		})
		const transcripts = []
		try {
			for (const target of createCarouselTargets(
				oracle,
				{ root: expectedRoot, host: expectedHost },
				fixture,
				carousel,
			)) {
				const synthetic = createRecorder<readonly [Event]>()
				const changes = createRecorder<readonly [Event]>()
				target.host.addEventListener('transitionend', (event) => {
					if (!event.isTrusted && event.target === target.host) synthetic.handler(event)
				})
				target.host.addEventListener('slid.bs.carousel', changes.handler)
				transcripts.push(
					await recordTranscript(target.root, async (checkpoint) => {
						target.call('next')
						checkpoint('carousel-pending')
						target.call('pause')
						checkpoint('carousel-paused')
						await waitForCondition('paused slide finished', () => changes.count === 1)
						checkpoint('carousel-pause', [
							{ path: '$', property: 'synthetic-transitionend', value: String(synthetic.count) },
						])
						target.call('next')
						checkpoint('carousel-destroy-pending')
						target.call('dispose')
						checkpoint('carousel-destroy')
						// The destroyed slide's callback is due 205 ms after its start.
						await waitForDelay(260)
						checkpoint('carousel-destroyed', [
							{
								path: '$',
								property: 'errors',
								value: String(target.root === expectedRoot ? errors.count : engineErrors.count),
							},
						])
					}),
				)
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter(
				(row) => row.scenario.startsWith('carousel-') && row.scenario !== 'carousel-destroy-touch',
			)
			expect(rows).toHaveLength(43)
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
							candidate === row ? { ...row, engine: 'incorrect' } : candidate,
						),
					).differences.length,
				).toBeGreaterThan(0)
			}
			expect(ledger.compare(actual, actual, rows).unused).toHaveLength(rows.length)
			expect(
				ledger.compare(expected, actual, [
					...rows,
					{ ...requireValue(rows[0]), scenario: 'planted' },
				]).unused,
			).toHaveLength(1)
			expect(errors.count).toBe(1)
			expect(engineErrors.count).toBe(0)
			expect(carousel.isSliding()).toBe(false)
		} finally {
			stop()
			carousel.dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('records touch disposal classes and timeout errors', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const fixture = buildCarousel()
		fixture.host.querySelector('.carousel-indicators')?.remove()
		fixture.host.setAttribute('data-bs-interval', '30')
		requireValue(fixture.host.querySelector('.carousel-item')).append(
			build('img', { attributes: { alt: '' } }),
		)
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
		document.body.append(fixture.element)
		const carousel = createBootstrapCarousel(fixture.host)
		const stops: Array<() => void> = []
		const transcripts = []
		try {
			oracle.call(expectedHost, 'pause')
			for (const target of createCarouselTargets(
				oracle,
				{ root: expectedRoot, host: expectedHost },
				fixture,
				carousel,
			)) {
				const errors = createRecorder<readonly [string]>()
				stops.push(recordWindowErrors(target.realm, (event) => errors.handler(event.message)))
				const image = requireValue(target.host.querySelector('img'))
				expect(target.host.classList.contains('pointer-event')).toBe(true)
				transcripts.push(
					await recordTranscript(target.root, async (checkpoint) => {
						target.host.dispatchEvent(
							createPointerEvent('pointerdown', { pointerType: 'touch', clientX: 100 }),
						)
						target.host.dispatchEvent(
							createPointerEvent('pointerup', { pointerType: 'touch', clientX: 100 }),
						)
						target.call('dispose')
						// The touch callback is due after 500 ms plus the configured 30 ms interval.
						await waitForDelay(650)
						checkpoint('carousel-destroy-touch', [
							{ path: '$', property: 'errors', value: String(errors.count) },
							{
								path: '$',
								property: 'dragstart-prevented',
								value: String(!image.dispatchEvent(new Event('dragstart', { cancelable: true }))),
							},
						])
					}),
				)
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'carousel-destroy-touch')
			expect(rows).toHaveLength(4)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(expected[0]?.readings).toContainEqual({
				path: '$',
				property: 'dragstart-prevented',
				value: 'false',
			})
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
							candidate === row ? { ...row, engine: 'incorrect' } : candidate,
						),
					).differences.length,
				).toBeGreaterThan(0)
			}
			expect(ledger.compare(actual, actual, rows).unused).toHaveLength(rows.length)
		} finally {
			for (const stop of stops) stop()
			carousel.dispose()
			oracle.destroy()
			fixture.element.remove()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('keeps a slide in flight through the swipe and hover pauses, as Bootstrap does', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const fixture = buildCarousel()
		fixture.element.append(
			build('style', { text: '.carousel-item{transition-duration:.2s!important}' }),
		)
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
		document.body.append(fixture.element)
		const carousel = createBootstrapCarousel(fixture.host)
		const transcripts = []
		try {
			oracle.call(expectedHost, 'pause')
			for (const target of createCarouselTargets(
				oracle,
				{ root: expectedRoot, host: expectedHost },
				fixture,
				carousel,
			)) {
				const changes = createRecorder<readonly [Event]>()
				target.host.addEventListener('slid.bs.carousel', changes.handler)
				transcripts.push(
					await recordTranscript(target.root, async (checkpoint) => {
						// The swipe's end callback pauses right after its slide starts.
						target.host.dispatchEvent(
							createPointerEvent('pointerdown', { pointerType: 'touch', clientX: 100 }),
						)
						target.host.dispatchEvent(
							createPointerEvent('pointerup', { pointerType: 'touch', clientX: 20 }),
						)
						checkpoint('carousel-swiped')
						await waitForCondition('swiped slide finished', () => changes.count === 1)
						target.call('next')
						target.host.dispatchEvent(createPointerEvent('mouseenter', { bubbles: false }))
						target.host.dispatchEvent(createPointerEvent('mouseover'))
						checkpoint('carousel-hovered')
						await waitForCondition('hovered slide finished', () => changes.count === 2)
						checkpoint('carousel-settled')
					}),
				)
			}
			expect(
				ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
			).toEqual({ differences: [], unused: [] })
			expect(carousel.index).toBe(2)
		} finally {
			carousel.dispose()
			oracle.destroy()
			fixture.element.remove()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	describe('completed slides', () => {
		// Every slide here runs to its end, so both realms take a shorter transition than Bootstrap's.
		const sheet =
			'@media (prefers-reduced-motion:no-preference){.carousel-item{transition-duration:.15s}}'
		const style = build('style', { text: sheet })
		const lifetime = new AbortController()
		beforeAll(() => {
			document.head.append(style)
			document.addEventListener(
				'load',
				({ target }) => {
					if (target instanceof HTMLIFrameElement)
						target.contentDocument?.head.append(build('style', { text: sheet }))
				},
				{ capture: true, signal: lifetime.signal },
			)
		})
		afterAll(() => {
			lifetime.abort()
			style.remove()
		})

		it.each(['animated', 'synchronous', 'reduced', 'disabled', 'encoded'])(
			'matches next, previous, and indicators through controls: %s',
			async (scenario) => {
				const result = await compareCarousel(ledger, scenario, [
					{ action: 'click', selector: '#next', until: 'slid.bs.carousel' },
					{ action: 'click', selector: '#previous', until: 'slid.bs.carousel' },
					{ action: 'click', selector: '[data-bs-slide-to="2"]', until: 'slid.bs.carousel' },
				])
				expect(result.comparison).toEqual({ differences: [], unused: [] })
				expect(result.index).toBe(2)
				for (const instrument of [
					'class',
					'aria-current',
					'focus',
					'prevented',
					'events[0].name',
					'events[0].relatedTarget',
					'events[0].direction',
					'events[0].from',
					'events[0].to',
					'writes[0].class.after',
				]) {
					const checkpoint = requireValue(result.actual[0])
					const reading = requireValue(
						checkpoint.readings.find((candidate) => candidate.property === instrument),
					)
					const control = [
						{
							...checkpoint,
							readings: checkpoint.readings.map((candidate) =>
								candidate === reading ? { ...candidate, value: 'incorrect' } : candidate,
							),
						},
						...result.actual.slice(1),
					]
					expect(ledger.compare(result.expected, control, []).differences.length).toBeGreaterThan(0)
				}
			},
		)
		it('matches method movement, selection, bounds, and same-index refusal', async () => {
			const result = await compareCarousel(ledger, 'animated', [
				{ action: 'call', selector: '#carousel', method: 'next', until: 'slid.bs.carousel' },
				{ action: 'call', selector: '#carousel', method: 'prev', until: 'slid.bs.carousel' },
				{
					action: 'call',
					selector: '#carousel',
					method: 'to',
					arguments: [2],
					until: 'slid.bs.carousel',
				},
				{ action: 'call', selector: '#carousel', method: 'to', arguments: [2] },
				{ action: 'call', selector: '#carousel', method: 'to', arguments: [-1] },
				{ action: 'call', selector: '#carousel', method: 'to', arguments: [3] },
			])
			expect(result.comparison).toEqual({ differences: [], unused: [] })
			expect(result.events).toHaveLength(3)
		})
		it.each(['ltr', 'rtl'])(
			'matches physical keyboard arrows and editable exemptions: %s',
			async (scenario) => {
				const result = await compareCarousel(ledger, scenario, [
					{ action: 'key', selector: '#carousel', key: 'ArrowDown' },
					{ action: 'key', selector: '#carousel', key: 'ArrowRight', until: 'slid.bs.carousel' },
					{ action: 'key', selector: '#carousel', key: 'ArrowLeft', until: 'slid.bs.carousel' },
					{ action: 'key', selector: 'input', key: 'ArrowRight' },
					{ action: 'key', selector: 'textarea', key: 'ArrowLeft' },
				])
				expect(result.comparison).toEqual({ differences: [], unused: [] })
				expect(result.events).toHaveLength(2)
			},
		)
	})
	it.each(['next', 'prev'])('refuses %s during a pending slide', async (method) => {
		const result = await compareCarousel(ledger, 'animated', [
			{ action: 'call', selector: '#carousel', method: 'next' },
			{ action: 'call', selector: '#carousel', method, until: 'slid.bs.carousel' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(1)
		expect(result.index).toBe(1)
	})
	it.each([
		{ scenario: 'animated', until: { until: 'slid.bs.carousel' }, index: 1 },
		{ scenario: 'hidden', until: {}, index: 0 },
	])('matches nextWhenVisible on a carousel that is $scenario', async (row) => {
		const result = await compareCarousel(ledger, row.scenario, [
			{ action: 'call', selector: '#carousel', method: 'nextWhenVisible', ...row.until },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.index).toBe(row.index)
	})
	it('keeps the default interval for `true`, where Bootstrap slides each millisecond', async () => {
		const fixture = buildCarousel(false)
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const expectedHost = requireValue(oracle.root.querySelector('#carousel'))
		const slides = [expectedHost, fixture.host].map((host) => {
			const recorder = createRecorder<readonly [Event]>()
			host.addEventListener('slid.bs.carousel', recorder.handler)
			return recorder
		})
		const bootstrap = oracle.construct(expectedHost, 'Carousel', { interval: true })
		const carousel = createBootstrapCarousel(fixture.host, { interval: true })
		try {
			bootstrap.call('cycle')
			carousel.cycle()
			// A cycle of one millisecond slides many times within this window.
			await waitForDelay(120)
			const [expected, actual] = slides.map(({ count }) => [
				{
					label: 'carousel:interval',
					readings: [{ path: '$', property: 'slid', value: String(count > 1) }],
				},
			])
			const rows = ledger.rows.filter((row) => row.scenario === 'carousel:interval')
			expect(rows).toHaveLength(1)
			expect(ledger.compare(requireValue(expected), requireValue(actual), rows)).toEqual({
				differences: [],
				unused: [],
			})
			expect(carousel.isCycling()).toBe(true)
		} finally {
			carousel.dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('refuses an arrow during a pending slide', async () => {
		const result = await compareCarousel(ledger, 'animated', [
			{ action: 'key', selector: '#carousel', key: 'ArrowRight' },
			{ action: 'key', selector: '#carousel', key: 'ArrowLeft', until: 'slid.bs.carousel' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(1)
		expect(result.index).toBe(1)
	})
	it('ignores arrows with keyboard off', async () => {
		const result = await compareCarousel(ledger, 'keyboard off', [
			{ action: 'key', selector: '#carousel', key: 'ArrowRight' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(0)
		expect(result.actual[0]?.readings).toContainEqual({
			path: '$',
			property: 'prevented',
			value: 'false',
		})
	})
	it('matches wrap refusal at both ends', async () => {
		const result = await compareCarousel(ledger, 'wrap', [
			{ action: 'click', selector: '#previous' },
			{ action: 'click', selector: '[data-bs-slide-to="2"]', until: 'slid.bs.carousel' },
			{ action: 'click', selector: '#next' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(1)
	})
	it.each(['gate', 'veto', 'empty'])('matches an unchanged carousel for %s', async (scenario) => {
		const result = await compareCarousel(ledger, scenario, [{ action: 'click', selector: '#next' }])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(scenario === 'gate' ? 0 : 1)
	})
	it.each([
		{ name: 'queue' },
		{ name: 'hover' },
		{ name: 'hover disabled', pause: 'false' },
		{ name: 'interaction' },
		{ name: 'interval', interval: '1000', slides: [{ index: 0, interval: '20' }] },
		{ name: 'interval false', interval: 'false' },
		{
			name: 'hidden',
			before: [
				"for (const frame of document.querySelectorAll('iframe')) { const root = frame.contentDocument; if (!root) continue; for (const target of [root, ...Array.from(root.querySelectorAll('iframe'), child => child.contentDocument)]) if (target) Object.defineProperty(target, 'hidden', { configurable: true, value: true }); }",
			],
			after: [
				"for (const frame of document.querySelectorAll('iframe')) if (frame.contentDocument) delete frame.contentDocument.hidden",
			],
		},
		{ name: 'hidden ancestor', display: 'none' },
		{ name: 'double start' },
		{ name: 'keep cycling', interval: '80' },
		{
			name: 'incoming interval',
			interval: '80',
			transition: 'transform .02s linear',
			slides: [{ index: 1, interval: '400' }],
		},
		{ name: 'swipe short', touch: true, pause: 'false' },
		{ name: 'swipe left', touch: true, pause: 'false' },
		{ name: 'swipe right', touch: true, pause: 'false' },
		{ name: 'swipe pending', touch: true, pause: 'false' },
		{ name: 'swipe cycling', touch: true, interval: '80', pause: 'false' },
		{ name: 'swipe rtl', touch: true, pause: 'false', direction: 'rtl' as const },
		{ name: 'touch off', touch: true, gesture: 'false', content: '<img alt="">' },
		{ name: 'touch hold', touch: true },
	])('matches controlled motion and bounded absence windows for $name', async (row) => {
		const { name: scenario, touch = false, direction = 'ltr' } = row
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 1 })
		const fixture = buildCarousel()
		fixture.element.append(
			build('style', { text: `.carousel-item{transition:${row.transition ?? 'none'}!important}` }),
		)
		fixture.element.style.display = row.display ?? ''
		for (const [name, value] of Object.entries({
			'data-bs-interval': row.interval ?? '30',
			'data-bs-ride': 'true',
			...(row.pause === undefined ? {} : { 'data-bs-pause': row.pause }),
			...(row.gesture === undefined ? {} : { 'data-bs-touch': row.gesture }),
		}))
			fixture.host.setAttribute(name, value)
		const items = fixture.host.querySelectorAll('.carousel-item')
		requireValue(items[0]).insertAdjacentHTML('beforeend', row.content ?? '')
		for (const slide of row.slides ?? [])
			requireValue(items[slide.index]).setAttribute('data-bs-interval', slide.interval)
		const oracle = await createOracle({
			plugin: 'Carousel',
			markup: fixture.element.outerHTML,
			frame: { direction },
		})
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
		const previousDirection = document.documentElement.dir
		document.documentElement.dir = direction
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const carousel = createBootstrapCarousel(fixture.host)
		const transcripts = []
		const holds: number[] = []
		try {
			oracle.call(expectedHost, 'pause')
			for (const expression of row.before ?? [])
				await sendProtocol('Runtime.evaluate', { expression })
			expect([document.hidden, oracle.document.hidden]).toEqual([
				scenario === 'hidden',
				scenario === 'hidden',
			])
			for (const target of createCarouselTargets(
				oracle,
				{ root: expectedRoot, host: expectedHost },
				fixture,
				carousel,
			)) {
				const changed = createRecorder<readonly [Event]>()
				target.host.addEventListener('slid.bs.carousel', changed.handler)
				transcripts.push(
					await recordTranscript(target.root, async (checkpoint) => {
						if (scenario === 'queue') {
							target.call('next')
							target.call('to', [2])
							await waitForCondition('queued selection', () => changed.count === 2)
						} else if (scenario === 'keep cycling' || scenario === 'incoming interval') {
							target.host.addEventListener('slid.bs.carousel', () => {
								if (changed.count === 2) target.call('pause')
							})
							target.call('cycle')
							await waitForCondition('first timer slide', () => changed.count >= 1, { budget: 500 })
							if (scenario === 'incoming interval') {
								// The incoming interval exceeds the default interval and this absence window.
								await waitForDelay(180)
								holds.push(changed.count)
								checkpoint('incoming interval:held')
							}
							await waitForCondition('second timer slide', () => changed.count === 2, {
								budget: 700,
							})
						} else if (touch) {
							const displacement =
								scenario === 'swipe short' ? 40 : scenario === 'swipe right' ? 80 : -80
							if (scenario === 'touch hold' || scenario === 'swipe cycling') target.call('cycle')
							if (scenario === 'swipe cycling')
								target.host.addEventListener('slid.bs.carousel', () => {
									if (changed.count === 2) target.call('pause')
								})
							target.host.dispatchEvent(
								createPointerEvent('pointerdown', { pointerType: 'touch', clientX: 100 }),
							)
							target.host.dispatchEvent(
								createPointerEvent('pointerup', {
									pointerType: 'touch',
									clientX: 100 + displacement,
								}),
							)
							if (scenario === 'swipe pending') {
								target.host.dispatchEvent(
									createPointerEvent('pointerdown', { pointerType: 'touch', clientX: 100 }),
								)
								target.host.dispatchEvent(
									createPointerEvent('pointerup', { pointerType: 'touch', clientX: 20 }),
								)
							}
							if (scenario === 'swipe short' || scenario === 'touch off') {
								await waitForDelay(80)
								holds.push(changed.count)
							} else await waitForCondition('swipe completed', () => changed.count === 1)
							if (scenario === 'touch off') {
								const prevented = !requireValue(target.host.querySelector('img')).dispatchEvent(
									new Event('dragstart', { cancelable: true }),
								)
								checkpoint('touch off:drag', [
									{ path: '$', property: 'dragstart-prevented', value: String(prevented) },
								])
							}
							if (scenario === 'swipe cycling')
								await waitForCondition('unheld touch timer slide', () => changed.count === 2, {
									budget: 300,
								})
							if (scenario === 'touch hold') {
								checkpoint(scenario + ':held')
								await waitForDelay(60)
								holds.push(changed.count)
								target.host.addEventListener('slid.bs.carousel', () => target.call('pause'), {
									once: true,
								})
								await waitForCondition('touch hold expiry', () => changed.count === 2, {
									budget: 1500,
								})
							}
						} else if (['hidden', 'hidden ancestor', 'double start'].includes(scenario)) {
							target.call('cycle')
							if (scenario === 'double start') {
								target.call('cycle')
								target.call('pause')
							}
							await waitForDelay(80)
							holds.push(changed.count)
							target.call('pause')
						} else {
							const last = scenario === 'interaction' ? 2 : 1
							target.host.addEventListener('slid.bs.carousel', () =>
								changed.count === last ? target.call('pause') : undefined,
							)
							if (scenario === 'interaction')
								requireValue(target.root.querySelector('#next')).dispatchEvent(
									createPointerEvent('click'),
								)
							else target.call('cycle')
							if (scenario === 'hover' || scenario === 'hover disabled') {
								target.host.dispatchEvent(createPointerEvent('mouseenter', { bubbles: false }))
								target.host.dispatchEvent(createPointerEvent('mouseover'))
								if (scenario === 'hover') await waitForDelay(80)
								else
									await waitForCondition('unheld hover slide completed', () => changed.count === 1)
								holds.push(changed.count)
								checkpoint(scenario + ':held')
								target.host.dispatchEvent(createPointerEvent('mouseleave', { bubbles: false }))
								target.host.dispatchEvent(createPointerEvent('mouseout'))
							}
							await waitForCondition('timer slide', () => changed.count === last, { budget: 250 })
						}
						checkpoint(
							scenario,
							scenario === 'hidden'
								? [
										{
											path: '$',
											property: 'hidden',
											value: String(target.host.ownerDocument.hidden),
										},
									]
								: [],
						)
					}),
				)
				target.call('pause')
			}
			expect(
				ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
			).toEqual({ differences: [], unused: [] })
			expect(holds).toEqual(
				['hidden', 'hidden ancestor', 'double start', 'hover', 'swipe short', 'touch off'].includes(
					scenario,
				)
					? [0, 0]
					: ['touch hold', 'hover disabled', 'incoming interval'].includes(scenario)
						? [1, 1]
						: [],
			)
		} finally {
			carousel.dispose()
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
			document.documentElement.dir = previousDirection
			for (const expression of row.after ?? [])
				await sendProtocol('Runtime.evaluate', { expression })
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('stays paused when the pointer returns before the slide in flight ends', async () => {
		const fixture = buildCarousel()
		fixture.element.append(
			build('style', { text: '.carousel-item{transition-duration:.2s!important}' }),
		)
		document.body.append(fixture.element)
		const slides = createRecorder<readonly [Event]>()
		const carousel = createBootstrapCarousel(fixture.host, {
			interval: 50,
			ride: true,
			on: { slide: slides.handler },
		})
		try {
			carousel.next()
			for (const name of ['mouseenter', 'mouseleave', 'mouseenter'])
				fixture.host.dispatchEvent(createPointerEvent(name, { bubbles: false }))
			await waitForCondition('slide finished', () => !carousel.isSliding())
			expect(carousel.isCycling()).toBe(false)
			// A resumed cycle's 50 ms interval fires within this window.
			await waitForDelay(120)
			expect(slides.count).toBe(1)
			for (const name of ['mouseleave', 'mouseenter', 'mouseleave'])
				fixture.host.dispatchEvent(createPointerEvent(name, { bubbles: false }))
			expect(carousel.isCycling()).toBe(true)
		} finally {
			carousel.dispose()
			fixture.element.remove()
		}
	})
	it('stays paused when a slid listener pauses ahead of the resume that waits for the slide', async () => {
		const fixture = buildCarousel()
		fixture.element.append(
			build('style', { text: '.carousel-item{transition-duration:.05s!important}' }),
		)
		document.body.append(fixture.element)
		const changes = createRecorder<readonly [Event]>()
		const carousel = createBootstrapCarousel(fixture.host, {
			interval: 50,
			ride: true,
		})
		try {
			fixture.host.addEventListener('slid.bs.carousel', () => carousel.pause(), { once: true })
			fixture.host.addEventListener('slid.bs.carousel', changes.handler)
			carousel.next()
			fixture.host.dispatchEvent(createPointerEvent('mouseleave', { bubbles: false }))
			await waitForCondition('slide finished', () => changes.count === 1)
			expect(carousel.isCycling()).toBe(false)
		} finally {
			carousel.dispose()
			fixture.element.remove()
		}
	})
	it('keeps a waiting resume when a queued selection slides ahead of it', async () => {
		const fixture = buildCarousel()
		fixture.element.append(
			build('style', { text: '.carousel-item{transition-duration:.05s!important}' }),
		)
		document.body.append(fixture.element)
		const changes = createRecorder<readonly [Event]>()
		const carousel = createBootstrapCarousel(fixture.host, {
			interval: 5000,
			ride: true,
		})
		try {
			fixture.host.addEventListener('slid.bs.carousel', changes.handler)
			carousel.next()
			carousel.to(2)
			carousel.resume()
			await waitForCondition('queued slide finished', () => changes.count === 2)
			expect(carousel.index).toBe(2)
			expect(carousel.isCycling()).toBe(true)
		} finally {
			carousel.dispose()
			fixture.element.remove()
		}
	})
	it('stays paused when a slid listener pauses an unanimated timer slide, where Bootstrap cycles on', async () => {
		const fixture = buildCarousel(false)
		fixture.host.setAttribute('data-bs-interval', '30')
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
		document.body.append(fixture.element)
		const carousel = createBootstrapCarousel(fixture.host)
		const counts: number[] = []
		try {
			for (const target of createCarouselTargets(
				oracle,
				{ root: expectedRoot, host: expectedHost },
				fixture,
				carousel,
			)) {
				const changes = createRecorder<readonly [Event]>()
				target.host.addEventListener('slid.bs.carousel', changes.handler)
				target.host.addEventListener('slid.bs.carousel', () => target.call('pause'), {
					once: true,
				})
				target.call('cycle')
				await waitForCondition('first timer slide', () => changes.count > 0)
				// A second slide of the 30 ms interval lands within this window.
				await waitForDelay(120)
				counts.push(changes.count)
				target.call('pause')
			}
			expect(counts[0]).toBeGreaterThan(1)
			expect(counts[1]).toBe(1)
			expect(carousel.isCycling()).toBe(false)
		} finally {
			carousel.dispose()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it.each(['animated', 'synchronous'])(
		'keeps only the item a slide listener selects, in a slide that is %s, where Bootstrap activates two',
		async (scenario) => {
			const fixture = buildCarousel(scenario === 'animated', 4)
			fixture.element.append(
				build('style', { text: '.carousel-item{transition-duration:.05s!important}' }),
			)
			const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
			document.body.append(fixture.element)
			const carousel = createBootstrapCarousel(fixture.host)
			const names: string[][] = []
			const counts: number[] = []
			try {
				for (const target of createCarouselTargets(
					oracle,
					{ root: expectedRoot, host: expectedHost },
					fixture,
					carousel,
				)) {
					const changes = createRecorder<readonly [Event]>()
					target.host.addEventListener('slid.bs.carousel', changes.handler)
					target.host.addEventListener('slide.bs.carousel', () => target.call('to', [3]), {
						once: true,
					})
					target.call('next')
					// The waits of both 50 ms slides end within this window.
					await waitForDelay(200)
					names.push(
						Array.from(target.host.querySelectorAll('.carousel-item'), (item) => item.className),
					)
					counts.push(changes.count)
				}
				expect(names).toEqual([
					['carousel-item', 'carousel-item active', 'carousel-item', 'carousel-item active'],
					['carousel-item', 'carousel-item', 'carousel-item', 'carousel-item active'],
				])
				expect(counts).toEqual([2, 1])
				expect(carousel.isSliding()).toBe(false)
			} finally {
				carousel.dispose()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)
	it('ignores an indicator whose index is no number, where Bootstrap slides to a neighbor', async () => {
		const fixture = buildCarousel(false)
		requireValue(fixture.host.querySelector('[data-bs-slide-to="1"]')).setAttribute(
			'data-bs-slide-to',
			'abc',
		)
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const carousel = createBootstrapCarousel(fixture.host)
		const transcripts: TranscriptCheckpoint[][] = []
		try {
			for (const root of [oracle.root, fixture.element]) {
				requireValue(root.querySelector('[data-bs-slide-to="abc"]')).dispatchEvent(
					createPointerEvent('click'),
				)
				const items = Array.from(root.querySelectorAll('.carousel-item'))
				const value = String(items.findIndex((item) => item.classList.contains('active')))
				transcripts.push([
					{ label: 'carousel:index', readings: [{ path: '$', property: 'index', value }] },
				])
			}
			const rows = ledger.rows.filter((row) => row.scenario === 'carousel:index')
			expect(rows).toHaveLength(1)
			expect(
				ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), rows),
			).toEqual({ differences: [], unused: [] })
			for (const index of [Number.NaN, 1.5, -1, 3]) carousel.to(index)
			expect(carousel.index).toBe(0)
		} finally {
			carousel.dispose()
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<div id="configured" class="carousel" data-bs-ride="carousel" data-bs-interval="false"><div class="carousel-inner"><div class="carousel-item active">First</div><div class="carousel-item">Second</div></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			const automatic = createBootstrapCarousel(host)
			const configured = createBootstrapCarousel(host, { on: { slide: first.handler } })
			expect(automatic.isDisposed()).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapCarousel(host, { on: { slide: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('slide.bs.carousel'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapCarouselPlugin(), host)?.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})

	it('routes a class-selector target to only the first host', async () => {
		expect(await readTargetEvents('carousel')).toEqual({ bootstrap: 1, engine: 1 })
	})
})
