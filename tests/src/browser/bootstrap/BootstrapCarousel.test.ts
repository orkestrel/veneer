import type { OracleStep } from '../../../setupBrowser.js'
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
import { beforeEach, describe, expect, it } from 'vitest'
import { readDepartures } from '../../../setup.js'
import {
	readTargetEvents,
	DepartureLedger,
	buildCarousel,
	createOracle,
	recordTranscript,
	recordWindowErrors,
	runSteps,
} from '../../../setupBrowser.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

it.each([false, true])(
	'exposes carousel holds and optional gestures with touch=%s',
	async (touch) => {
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
			if (!touch) carousel.next()
			expect(carousel.index).toBe(1)
			carousel.destroy()
			expect(carousel.hold).toBe(hold)
			expect(carousel.swipe).toBe(swipe)
			expect(swipe?.destroyed).toBe(touch ? true : undefined)
			expect(fixture.host.hasAttribute('data-export-proof')).toBe(false)
			expect(fixture.host.classList.contains('pointer-event')).toBe(false)
			expect(carousel.index).toBe(0)
			fixture.host.dispatchEvent(
				createPointerEvent('pointerup', { pointerType: 'touch', clientX: 10 }),
			)
			expect(carousel.index).toBe(0)
		} finally {
			carousel.destroy()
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
		carousel.destroy()
		expect(carousel.hold).toBe(hold)
		expect(carousel.swipe).toBeUndefined()
	} finally {
		carousel.destroy()
		fixture.element.remove()
	}
})

/** Compares matching carousel actions against the Bootstrap realm. */
export async function compareCarousel(scenario: string, steps: readonly OracleStep[]) {
	const fixture = buildCarousel(scenario !== 'synchronous', scenario === 'empty' ? 0 : 3)
	if (scenario === 'wrap') fixture.host.setAttribute('data-bs-wrap', 'false')
	if (scenario === 'keyboard off') fixture.host.setAttribute('data-bs-keyboard', 'false')
	if (scenario === 'gate') {
		fixture.host.classList.remove('carousel')
		requireValue(fixture.element.querySelector('#next')).replaceWith(
			build('button', {
				attributes: { id: 'next', 'data-bs-target': '#carousel', 'data-bs-slide': 'next' },
				text: 'Next',
			}),
		)
	}
	if (scenario === 'disabled')
		requireValue(fixture.element.querySelector('#next')).classList.add('disabled')
	if (scenario === 'encoded')
		requireValue(fixture.element.querySelector('#next')).setAttribute('data-bs-slide', '%22next%22')
	if (scenario === 'reduced')
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
		})
	const oracle = await createOracle({
		plugin: 'Carousel',
		markup: fixture.element.outerHTML,
		frame: { direction: scenario === 'rtl' ? 'rtl' : 'ltr' },
	})
	const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
	const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
	const previousDirection = document.documentElement.dir
	if (scenario === 'rtl') document.documentElement.dir = 'rtl'
	document.body.append(fixture.element)
	const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
	const carousel = createBootstrapCarousel(fixture.host)
	const events = createRecorder<readonly [Event]>()
	fixture.host.addEventListener('slide.bs.carousel', events.handler)
	if (scenario === 'veto')
		for (const host of [expectedHost, fixture.host])
			host.addEventListener('slide.bs.carousel', (event) => event.preventDefault())
	try {
		oracle.call(expectedHost, 'pause')
		const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
		const actual = await runSteps(
			{
				root: fixture.element,
				call(_element, method, args) {
					if (method === 'next') carousel.next()
					else if (method === 'prev') carousel.previous()
					else if (method === 'to' && typeof args[0] === 'number') carousel.select(args[0])
					else if (method === 'pause') carousel.pause()
					else if (method === 'cycle') carousel.start()
					else throw new Error(`Unknown carousel operation ${method}`)
				},
			},
			steps,
		)
		return {
			expected,
			actual,
			index: carousel.index,
			events: events.calls,
			comparison: ledger.compare(expected, actual, []),
		}
	} finally {
		carousel.destroy()
		engine.destroy()
		oracle.destroy()
		fixture.element.remove()
		document.documentElement.dir = previousDirection
		if (scenario === 'reduced') await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
	}
}

describe('Carousel oracle', () => {
	beforeEach(releasePointer)

	it('restores counted carousel tokens while preserving author changes', () => {
		const fixture = buildCarousel(false)
		document.body.append(fixture.element)
		const carousel = createBootstrapCarousel(fixture.host)
		try {
			carousel.next()
			const slide = requireValue(fixture.host.querySelector('.carousel-item'))
			slide.classList.add('author')
			carousel.destroy()
			expect(slide.classList.contains('active')).toBe(true)
			expect(slide.classList.contains('author')).toBe(true)
		} finally {
			carousel.destroy()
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
	it('derives state, binds typed detail, lets a paused slide finish, and observes bounded no-event windows', async () => {
		const fixture = buildCarousel()
		document.body.append(fixture.element)
		const details: unknown[] = []
		const carousel = createBootstrapCarousel(fixture.host, {
			on: {
				slide: (event) => details.push(event.detail),
				change: (event) => details.push(event.detail),
			},
		})
		try {
			expect(createBootstrapCarousel(fixture.host)).toBe(carousel)
			expect(carousel.element).toBe(fixture.host)
			expect(carousel.index).toBe(0)
			carousel.next()
			expect(carousel.sliding).toBe(true)
			expect(carousel.index).toBe(0)
			await waitForDelay(20)
			expect(carousel.sliding).toBe(true)
			expect(carousel.index).toBe(0)
			carousel.pause()
			expect(carousel.sliding).toBe(true)
			expect(carousel.index).toBe(0)
			expect(details).toHaveLength(1)
			await waitForCondition('paused slide finished', () => !carousel.sliding)
			expect(carousel.index).toBe(1)
			expect(details).toEqual([
				{
					related: fixture.host.querySelectorAll('.carousel-item')[1],
					direction: 'left',
					from: 0,
					to: 1,
				},
				{
					related: fixture.host.querySelectorAll('.carousel-item')[1],
					direction: 'left',
					from: 0,
					to: 1,
				},
			])
			await waitForDelay(20)
			expect(details).toHaveLength(2)
			carousel.resume()
			expect(carousel.cycling).toBe(false)
			carousel.start()
			expect(carousel.cycling).toBe(true)
			carousel.pause()
			expect(carousel.cycling).toBe(false)
			carousel.destroy()
			expect(carousel.destroyed).toBe(true)
			expect(carousel.index).toBe(0)
			const replacement = createBootstrapCarousel(fixture.host)
			expect(replacement).not.toBe(carousel)
			replacement.destroy()
		} finally {
			carousel.destroy()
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
			autoplay: { interval: 20, ride: 'interaction' },
			on: { change: hooks.handler },
		})
		try {
			expect(image.dispatchEvent(new Event('dragstart', { cancelable: true }))).toBe(false)
			carousel.start()
			fixture.host.dispatchEvent(
				createPointerEvent('pointerdown', { pointerType: 'touch', clientX: 100 }),
			)
			fixture.host.dispatchEvent(
				createPointerEvent('pointerup', { pointerType: 'touch', clientX: 100 }),
			)
			carousel.next()
			carousel.select(2)
			carousel.resume()
			expect(carousel.sliding).toBe(true)
			carousel.destroy()
			carousel.destroy()
			carousel.next()
			carousel.previous()
			carousel.select(1)
			carousel.start()
			carousel.pause()
			carousel.resume()
			fixture.host.dispatchEvent(new Event('slid.bs.carousel'))
			await waitForDelay(650)
			expect(hooks.count).toBe(0)
			expect(carousel.index).toBe(0)
			expect(carousel.sliding).toBe(false)
			expect(carousel.cycling).toBe(false)
			expect(fixture.host.classList.contains('pointer-event')).toBe(false)
			expect(image.dispatchEvent(new Event('dragstart', { cancelable: true }))).toBe(true)
		} finally {
			carousel.destroy()
			fixture.element.remove()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('records pause, typed detail, and destruction departures with a bounded no-event window', async () => {
		const fixture = buildCarousel()
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.markup })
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
			for (const target of [
				{
					root: expectedRoot,
					host: expectedHost,
					call: (method: string) => oracle.call(expectedHost, method),
				},
				{
					root: fixture.element,
					host: fixture.host,
					call(method: string) {
						if (method === 'next') carousel.next()
						else if (method === 'pause') carousel.pause()
						else if (method === 'dispose') carousel.destroy()
					},
				},
			]) {
				const synthetic = createRecorder<readonly [Event]>()
				const changes = createRecorder<readonly [Event]>()
				const slides = createRecorder<readonly [Event]>()
				target.host.addEventListener('transitionend', (event) => {
					if (!event.isTrusted && event.target === target.host) synthetic.handler(event)
				})
				target.host.addEventListener('slid.bs.carousel', changes.handler)
				target.host.addEventListener('slide.bs.carousel', slides.handler)
				transcripts.push(
					await recordTranscript(target.root, async (checkpoint) => {
						target.call('next')
						checkpoint('carousel-pending')
						target.call('pause')
						checkpoint('carousel-paused')
						await waitForCondition('paused slide finished', () => changes.count === 1)
						const slide = requireValue(slides.calls[0]?.[0])
						checkpoint('carousel-pause', [
							{ path: '$', property: 'synthetic-transitionend', value: String(synthetic.count) },
							{ path: '$', property: 'typed-detail', value: String('detail' in slide) },
						])
						target.call('next')
						checkpoint('carousel-destroy-pending')
						target.call('dispose')
						checkpoint('carousel-destroy')
						await waitForDelay(660)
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
				(row) => row.scenario.startsWith('carousel') && row.scenario !== 'carousel-destroy-touch',
			)
			expect(rows).toHaveLength(40)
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
			expect(carousel.sliding).toBe(false)
		} finally {
			stop()
			carousel.destroy()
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
			for (const target of [
				{
					root: expectedRoot,
					host: expectedHost,
					realm: oracle.window,
					destroy: () => oracle.call(expectedHost, 'dispose'),
				},
				{
					root: fixture.element,
					host: fixture.host,
					realm: window,
					destroy: () => carousel.destroy(),
				},
			]) {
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
						target.destroy()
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
			carousel.destroy()
			oracle.destroy()
			fixture.element.remove()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('keeps a slide in flight through the swipe and hover pauses, as Bootstrap does', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const fixture = buildCarousel()
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
		document.body.append(fixture.element)
		const carousel = createBootstrapCarousel(fixture.host)
		const transcripts = []
		try {
			oracle.call(expectedHost, 'pause')
			for (const target of [
				{
					root: expectedRoot,
					host: expectedHost,
					next: () => oracle.call(expectedHost, 'next'),
				},
				{ root: fixture.element, host: fixture.host, next: () => carousel.next() },
			]) {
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
						target.next()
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
			carousel.destroy()
			oracle.destroy()
			fixture.element.remove()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it.each(['animated', 'synchronous', 'reduced', 'disabled', 'encoded'])(
		'matches next, previous, and indicators through controls: %s',
		async (scenario) => {
			const result = await compareCarousel(scenario, [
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
		const result = await compareCarousel('animated', [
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
	it.each(['next', 'prev'])('refuses %s during a pending slide', async (method) => {
		const result = await compareCarousel('animated', [
			{ action: 'call', selector: '#carousel', method: 'next' },
			{ action: 'call', selector: '#carousel', method, until: 'slid.bs.carousel' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(1)
		expect(result.index).toBe(1)
	})
	it('refuses an arrow during a pending slide', async () => {
		const result = await compareCarousel('animated', [
			{ action: 'key', selector: '#carousel', key: 'ArrowRight' },
			{ action: 'key', selector: '#carousel', key: 'ArrowLeft', until: 'slid.bs.carousel' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(1)
		expect(result.index).toBe(1)
	})
	it('ignores arrows with keyboard off', async () => {
		const result = await compareCarousel('keyboard off', [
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
		const result = await compareCarousel('wrap', [
			{ action: 'click', selector: '#previous' },
			{ action: 'click', selector: '[data-bs-slide-to="2"]', until: 'slid.bs.carousel' },
			{ action: 'click', selector: '#next' },
		])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(1)
	})
	it.each(['ltr', 'rtl'])(
		'matches physical keyboard arrows and editable exemptions: %s',
		async (scenario) => {
			const result = await compareCarousel(scenario, [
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
	it.each(['gate', 'veto', 'empty'])('matches an unchanged carousel for %s', async (scenario) => {
		const result = await compareCarousel(scenario, [{ action: 'click', selector: '#next' }])
		expect(result.comparison).toEqual({ differences: [], unused: [] })
		expect(result.events).toHaveLength(scenario === 'gate' ? 0 : 1)
	})
	it.each([
		'queue',
		'hover',
		'hover disabled',
		'interaction',
		'interval',
		'hidden',
		'hidden ancestor',
		'double start',
		'keep cycling',
		'incoming interval',
		'swipe short',
		'swipe left',
		'swipe right',
		'swipe pending',
		'swipe cycling',
		'touch off',
		'touch hold',
	])('matches controlled motion and bounded absence windows for %s', async (scenario) => {
		const touch = scenario.startsWith('swipe') || scenario.startsWith('touch')
		if (touch)
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const fixture = buildCarousel()
		fixture.element.append(build('style', { text: '.carousel-item{transition:none!important}' }))
		fixture.host.setAttribute('data-bs-interval', '30')
		fixture.host.setAttribute('data-bs-ride', 'true')
		if (scenario === 'hidden ancestor') fixture.element.style.display = 'none'
		if (scenario === 'touch off') {
			fixture.host.setAttribute('data-bs-touch', 'false')
			requireValue(fixture.host.querySelector('.carousel-item')).append(
				build('img', { attributes: { alt: '' } }),
			)
		}
		if (['incoming interval', 'keep cycling', 'swipe cycling'].includes(scenario)) {
			fixture.host.setAttribute('data-bs-interval', '80')
			if (scenario === 'incoming interval') {
				fixture.element.querySelector('style')?.remove()
				fixture.element.append(
					build('style', { text: '.carousel-item{transition:transform .02s linear!important}' }),
				)
				requireValue(fixture.host.querySelectorAll('.carousel-item')[1]).setAttribute(
					'data-bs-interval',
					'400',
				)
			}
		}
		if (scenario === 'hover disabled' || scenario.startsWith('swipe'))
			fixture.host.setAttribute('data-bs-pause', 'false')
		if (scenario === 'interval') {
			fixture.host.setAttribute('data-bs-interval', '1000')
			requireValue(fixture.host.querySelector('.active.carousel-item')).setAttribute(
				'data-bs-interval',
				'20',
			)
		}
		const oracle = await createOracle({ plugin: 'Carousel', markup: fixture.element.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedHost = requireValue(expectedRoot.querySelector<HTMLElement>('#carousel'))
		document.body.append(fixture.element)
		const engine = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
		const carousel = createBootstrapCarousel(fixture.host)
		const transcripts = []
		const holds: number[] = []
		try {
			oracle.call(expectedHost, 'pause')
			if (scenario === 'hidden') {
				await sendProtocol('Runtime.evaluate', {
					expression:
						"for (const frame of document.querySelectorAll('iframe')) { const root = frame.contentDocument; if (!root) continue; for (const target of [root, ...Array.from(root.querySelectorAll('iframe'), child => child.contentDocument)]) if (target) Object.defineProperty(target, 'hidden', { configurable: true, value: true }); }",
				})
			}
			expect([document.hidden, oracle.document.hidden]).toEqual([
				scenario === 'hidden',
				scenario === 'hidden',
			])
			for (const target of [
				{
					root: expectedRoot,
					host: expectedHost,
					call: (method: string, args: readonly unknown[] = []) =>
						oracle.call(expectedHost, method, args),
				},
				{
					root: fixture.element,
					host: fixture.host,
					call(method: string, args: readonly unknown[] = []) {
						if (method === 'next') carousel.next()
						else if (method === 'cycle') carousel.start()
						else if (method === 'pause') carousel.pause()
						else if (method === 'to' && typeof args[0] === 'number') carousel.select(args[0])
					},
				},
			]) {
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
							target.host.addEventListener('slid.bs.carousel', () => target.call('pause'), {
								once: scenario !== 'interaction',
							})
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
							await waitForCondition(
								'timer slide',
								() => changed.count === (scenario === 'interaction' ? 2 : 1),
								{ budget: 250 },
							)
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
			carousel.destroy()
			engine.destroy()
			oracle.destroy()
			fixture.element.remove()
			if (scenario === 'hidden')
				await sendProtocol('Runtime.evaluate', {
					expression:
						"for (const frame of document.querySelectorAll('iframe')) if (frame.contentDocument) delete frame.contentDocument.hidden",
				})
			if (touch) await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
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
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapCarousel(host, { on: { slide: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('slide.bs.carousel'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapCarouselPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapCarousel')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})

it('routes a class-selector target to only the first host', async () => {
	expect(await readTargetEvents('carousel')).toEqual({ bootstrap: 1, engine: 1 })
})
