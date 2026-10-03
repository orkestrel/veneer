import type { ScrollspyInterface } from '@src/browser'
import type { TranscriptCheckpoint } from '../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createScrollspyPlugin,
	Registry,
	createVeneer,
	createScrollspy,
} from '@src/browser'
import { isObject } from '@orkestrel/contract'
import { createRecorder, requireValue, waitForCondition, waitForEvent } from '@orkestrel/test'
import { build, createPointerEvent, waitForFrame, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	DepartureLedger,
	buildScrollspy,
	createOracle,
	recordTranscript,
} from '../../setupBrowser.js'
import { readDepartures } from '../../setup.js'
import guide from '../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

describe('Scrollspy lifetime', () => {
	afterEach(() => createVeneer(document, { plugins: createBootstrapPlugins() }).destroy())

	it('derives current from active links and preserves hook payload identity after writes', async () => {
		const fixture = buildScrollspy()
		document.body.append(fixture.element)
		const hooks = createRecorder<readonly [string | undefined, boolean, boolean]>()
		const bubbled = createRecorder<readonly [Event]>()
		fixture.element.addEventListener('activate.bs.scrollspy', bubbled.handler)
		const component = createScrollspy(fixture.spy, {
			on: {
				activate: (event) => {
					hooks.handler(
						event.detail.related?.id,
						event.detail.related?.classList.contains('active') ?? false,
						Reflect.get(event, 'relatedTarget') === event.detail.related,
					)
					event.preventDefault()
				},
			},
		})
		try {
			expect(component.element).toBe(fixture.spy)
			expect(component.current).toBeUndefined()
			await waitForFrame()
			await waitForFrame()
			await waitForCondition('initial activation hook', () => hooks.count > 0)
			expect(hooks.calls).toEqual([['first-link', true, true]])
			expect(bubbled.calls[0]?.[0].defaultPrevented).toBe(true)
			expect(createScrollspy(fixture.spy)).toBe(component)
			requireValue(component.current).classList.remove('active')
			expect(component.current).toBeUndefined()
			fixture.spy.scrollTo({ top: 400, behavior: 'instant' })
			await waitForFrame()
			await waitForFrame()
			expect(component.current?.id).toBe('second-link')
			expect(hooks.calls.at(-1)).toEqual(['second-link', true, true])
			component.destroy()
			component.destroy()
			component.refresh()
			expect(component.destroyed).toBe(true)
			expect(new Registry(document).component(createScrollspyPlugin(), fixture.spy)).toBeUndefined()
			const replacement = createScrollspy(fixture.spy)
			expect(replacement).not.toBe(component)
			expect(replacement.destroyed).toBe(false)
			replacement.destroy()
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})

	it('applies explicit options over attributes and config without mutating them', async () => {
		const fixture = buildScrollspy()
		fixture.spy.setAttribute(
			'data-bs-config',
			'{"target":"#absent","rootMargin":"0px 0px -90%","smoothScroll":true}',
		)
		fixture.spy.setAttribute('data-bs-root-margin', '0px 0px -80%')
		document.body.append(fixture.element)
		const options = Object.freeze({
			target: fixture.navigation,
			intersection: Object.freeze({ margin: '0px', threshold: Object.freeze([0]), offset: 0 }),
			scroll: Object.freeze({ smooth: false }),
		})
		const component = createScrollspy(fixture.spy, options)
		try {
			await waitForFrame()
			await waitForFrame()
			fixture.spy.scrollTo({ top: 250, behavior: 'instant' })
			await waitForFrame()
			await waitForFrame()
			expect(component.current?.id).toBe('second-link')
			expect(options.intersection).toEqual({ margin: '0px', threshold: [0], offset: 0 })
			const cancellations = createRecorder<readonly [boolean]>()
			fixture.navigation.addEventListener('click', (event) => {
				cancellations.handler(event.defaultPrevented)
				event.preventDefault()
			})
			requireValue(fixture.navigation.querySelector('#second-link')).dispatchEvent(
				createPointerEvent('click'),
			)
			expect(cancellations.calls).toEqual([[false]])
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})

	it('removes smooth listeners on destroy and keeps nested click targets unintercepted', async () => {
		const fixture = buildScrollspy()
		document.body.append(fixture.element)
		const component = createScrollspy(fixture.spy, { scroll: { smooth: true } })
		const link = requireValue(fixture.navigation.querySelector<HTMLAnchorElement>('#second-link'))
		const span = build('span', { text: 'Nested link target' })
		link.append(span)
		const cancellations = createRecorder<readonly [boolean]>()
		fixture.navigation.addEventListener('click', (event) => {
			cancellations.handler(event.defaultPrevented)
			event.preventDefault()
		})
		try {
			component.refresh()
			component.refresh()
			span.dispatchEvent(createPointerEvent('click'))
			link.dispatchEvent(createPointerEvent('click'))
			component.destroy()
			link.dispatchEvent(createPointerEvent('click'))
			expect(cancellations.calls).toEqual([[false], [true], [false]])
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})

	it('leaves an empty target unselected and stops before the first observer callback', async () => {
		const fixture = buildScrollspy()
		document.body.append(fixture.element)
		const activations = createRecorder<readonly [Event]>()
		fixture.spy.addEventListener('activate.bs.scrollspy', activations.handler)
		const empty = build('nav')
		const component = createScrollspy(fixture.spy, { target: empty })
		try {
			await waitForFrame()
			await waitForFrame()
			expect(component.current).toBeUndefined()
			expect(activations.count).toBe(0)
			component.destroy()
			const pending = createScrollspy(fixture.spy)
			pending.destroy()
			await waitForFrame()
			await waitForFrame()
			expect(activations.count).toBe(0)
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})
})

describe('Scrollspy oracle', () => {
	afterEach(() => {
		createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
		window.scrollTo({ top: 0, behavior: 'instant' })
	})

	it.each(['hidden', 'disabled'])(
		'skips the %s section until refresh admits it',
		async (scenario) => {
			const fixture = buildScrollspy()
			const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
			oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
			document.body.append(fixture.element)
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const component = createScrollspy(fixture.spy)
			oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			try {
				await waitForFrame()
				await waitForFrame()
				for (const root of [expectedRoot, fixture.element])
					transcripts.push(
						await recordTranscript(root, async (checkpoint) => {
							const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
							const link = requireValue(
								root.querySelector(scenario === 'hidden' ? '#hidden-link' : '#disabled'),
							)
							if (scenario === 'hidden')
								requireValue(root.querySelector<HTMLElement>('#hidden')).style.display = 'block'
							else link.classList.remove('disabled')
							spy.scrollTo({ top: scenario === 'hidden' ? 1600 : 1200, behavior: 'instant' })
							await waitForFrame()
							await waitForFrame()
							checkpoint('scrollspy:excluded')
							expect(link.classList.contains('active')).toBe(false)
							if (root === expectedRoot) oracle.call(spy, 'refresh')
							else component.refresh()
							await waitForFrame()
							await waitForFrame()
							checkpoint('scrollspy:admitted')
							expect(link.classList.contains('active')).toBe(true)
						}),
					)
				expect(
					ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
				).toEqual({ differences: [], unused: [] })
			} finally {
				component.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)

	it('matches refresh after appending a section and disconnects removed sections', async () => {
		const fixture = buildScrollspy()
		const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const component = createScrollspy(fixture.spy)
		oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			await waitForFrame()
			await waitForFrame()
			for (const root of [expectedRoot, fixture.element]) {
				transcripts.push(
					await recordTranscript(root, async (checkpoint) => {
						const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
						const navigation = requireValue(root.querySelector('#chapters'))
						const section = root.ownerDocument.createElement('section')
						section.id = 'appended'
						section.style.height = '400px'
						section.textContent = 'Appended section'
						spy.append(section)
						const link = root.ownerDocument.createElement('a')
						link.id = 'appended-link'
						link.href = '#appended'
						link.className = 'nav-link'
						link.textContent = 'Appended'
						navigation.append(link)
						if (root === expectedRoot) oracle.call(spy, 'refresh')
						else component.refresh()
						await waitForFrame()
						await waitForFrame()
						checkpoint('scrollspy:refresh')
						spy.scrollTo({ top: 2200, behavior: 'instant' })
						await waitForFrame()
						await waitForFrame()
						checkpoint('scrollspy:appended')
						expect(link.classList.contains('active')).toBe(true)
						link.remove()
						if (root === expectedRoot) oracle.call(spy, 'refresh')
						else component.refresh()
						await waitForFrame()
						await waitForFrame()
						spy.scrollTo({ top: 0, behavior: 'instant' })
						await waitForFrame()
						await waitForFrame()
						checkpoint('scrollspy:removed')
					}),
				)
			}
			expect(
				ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
			).toEqual({ differences: [], unused: [] })
			expect(component.current?.id).toBe('first-link')
		} finally {
			component.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('matches load initialization through the engine scope', async () => {
		const fixture = buildScrollspy()
		const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedSpy = requireValue(expectedRoot.querySelector<HTMLElement>('#spy'))
		for (const spy of [expectedSpy, fixture.spy]) spy.setAttribute('data-bs-spy', 'scroll')
		try {
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				oracle.window.dispatchEvent(new Event('load'))
				await waitForFrame()
				await waitForFrame()
				checkpoint('scrollspy:load')
			})
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
				await waitForFrame()
				await waitForFrame()
				checkpoint('scrollspy:load')
			})
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(createScrollspy(fixture.spy).current?.id).toBe('first-link')
			expect(new Registry(document).component(createScrollspyPlugin(), fixture.spy)).toBe(
				createScrollspy(fixture.spy),
			)
			createVeneer(fixture.element, { plugins: createBootstrapPlugins() }).destroy()
			expect(new Registry(document).component(createScrollspyPlugin(), fixture.spy)).toBeUndefined()
		} finally {
			createVeneer(fixture.element, { plugins: createBootstrapPlugins() }).destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('matches disposal while observing without a late activation', async () => {
		const fixture = buildScrollspy()
		const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const component = createScrollspy(fixture.spy)
		oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			await waitForFrame()
			await waitForFrame()
			for (const root of [expectedRoot, fixture.element])
				transcripts.push(
					await recordTranscript(root, async (checkpoint) => {
						const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
						spy.scrollTo({ top: 400, behavior: 'instant' })
						if (root === expectedRoot) oracle.call(spy, 'dispose')
						else component.destroy()
						await waitForFrame()
						await waitForFrame()
						checkpoint('scrollspy:destroy')
						spy.scrollTo({ top: 800, behavior: 'instant' })
						await waitForFrame()
						await waitForFrame()
						checkpoint('scrollspy:destroyed')
					}),
				)
			const actual = requireValue(transcripts[1])
			expect(ledger.compare(requireValue(transcripts[0]), actual, [])).toEqual({
				differences: [],
				unused: [],
			})
			expect(
				actual.flatMap((entry) =>
					entry.readings.filter((reading) => reading.property.includes('events[')),
				),
			).toEqual([])
			expect(component.destroyed).toBe(true)
			expect(new Registry(document).component(createScrollspyPlugin(), fixture.spy)).toBeUndefined()
		} finally {
			component.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('proves typed detail departures in both directions', async () => {
		const fixture = buildScrollspy()
		const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const component = createScrollspy(fixture.spy)
		oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			await waitForFrame()
			await waitForFrame()
			for (const root of [expectedRoot, fixture.element]) {
				const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
				const events = createRecorder<readonly [Event]>()
				spy.addEventListener('activate.bs.scrollspy', events.handler, { once: true })
				transcripts.push(
					await recordTranscript(root, async (checkpoint) => {
						spy.scrollTo({ top: 400, behavior: 'instant' })
						await waitForFrame()
						await waitForFrame()
						const event = requireValue(events.calls[0]?.[0])
						const detail: unknown = Reflect.get(event, 'detail')
						const related: unknown = isObject(detail) ? Reflect.get(detail, 'related') : undefined
						checkpoint('scrollspy:detail', [
							{
								path: '$',
								property: 'detail.related',
								value: isObject(related) ? String(Reflect.get(related, 'id')) : undefined,
							},
						])
					}),
				)
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario.startsWith('scrollspy'))
			expect(rows).toHaveLength(1)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			expect(ledger.compare(expected, actual, []).differences).toHaveLength(1)
			for (const row of rows)
				for (const changed of [
					{ ...row, bootstrap: 'wrong' },
					{ ...row, engine: 'wrong' },
				])
					expect(ledger.compare(expected, actual, [changed]).differences.length).toBeGreaterThan(0)
			expect(
				ledger.compare(expected, actual, [
					...rows,
					{ ...requireValue(rows[0]), scenario: 'planted' },
				]).unused,
			).toHaveLength(1)
			const extra = actual.map((entry) => ({
				...entry,
				readings: [...entry.readings, { path: '$', property: 'undeclared', value: 'write' }],
			}))
			expect(ledger.compare(expected, extra, rows).differences).toHaveLength(1)
		} finally {
			component.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it.each([
		'element',
		'viewport',
		'nested nav',
		'list group',
		'dropdown',
		'offset truthy',
		'offset zero',
		'margin',
		'threshold array',
		'threshold string',
		'activate veto',
	])('matches real scrolling down and up for %s', async (scenario) => {
		const viewport = scenario === 'viewport'
		const fixture = buildScrollspy(viewport)
		if (scenario === 'nested nav') {
			const nested = build('nav', { classes: 'nav flex-column' })
			nested.append(requireValue(fixture.navigation.querySelector('#second-link')))
			requireValue(fixture.navigation.querySelector('#first-link')).after(nested)
		}
		if (scenario === 'list group') {
			fixture.navigation.className = 'list-group'
			for (const link of fixture.navigation.querySelectorAll('a'))
				link.className = 'list-group-item'
			requireValue(fixture.navigation.querySelector('#disabled')).classList.add('disabled')
		}
		if (scenario === 'dropdown') {
			const dropdown = build('div', { classes: 'dropdown' })
			dropdown.innerHTML =
				'<a id="dropdown-toggle" class="dropdown-toggle" href="#">More</a><div class="dropdown-menu show"></div>'
			const link = requireValue(fixture.navigation.querySelector('#last-link'))
			link.className = 'dropdown-item'
			requireValue(dropdown.querySelector('.dropdown-menu')).append(link)
			fixture.navigation.append(dropdown)
		}
		if (scenario.startsWith('offset')) {
			fixture.spy.setAttribute('data-bs-offset', scenario === 'offset truthy' ? '80' : '0')
			fixture.spy.setAttribute('data-bs-root-margin', '0px 0px -60%')
		}
		if (scenario === 'margin') fixture.spy.setAttribute('data-bs-root-margin', '0px 0px -60%')
		if (scenario === 'threshold array')
			fixture.spy.setAttribute('data-bs-threshold', '[0,0.25,0.75]')
		if (scenario === 'threshold string')
			fixture.spy.setAttribute('data-bs-threshold', '0, 0.25, 0.75')
		const oracle = await createOracle({
			plugin: 'ScrollSpy',
			markup: fixture.element.outerHTML,
			frame: {},
		})
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const expectedSpy = requireValue(expectedRoot.querySelector<HTMLElement>('#spy'))
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		let component: ScrollspyInterface | undefined
		try {
			expect(oracle.window.innerHeight).toBe(innerHeight)
			expect(oracle.window.innerWidth).toBe(innerWidth)
			expect(expectedSpy.getBoundingClientRect().top).toBe(fixture.spy.getBoundingClientRect().top)
			for (const root of [expectedRoot, fixture.element]) {
				const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
				if (scenario === 'activate veto')
					spy.addEventListener('activate.bs.scrollspy', (event) => event.preventDefault())
				transcripts.push(
					await recordTranscript(root, async (checkpoint) => {
						if (root === expectedRoot) oracle.call(spy, 'refresh')
						else component = createScrollspy(spy)
						await waitForFrame()
						await waitForFrame()
						checkpoint('scrollspy:initial')
						const height = viewport ? 1200 : 400
						for (const top of [
							height / 2,
							height,
							height * 1.5,
							height * 2,
							height * 2.5,
							height * 3,
							height * 2.5,
							height * 2,
							height * 1.5,
							height,
							height / 2,
							0,
						]) {
							const scroller = viewport ? requireValue(root.ownerDocument.defaultView) : spy
							scroller.scrollTo({ top, behavior: 'instant' })
							await waitForFrame()
							await waitForFrame()
							checkpoint(
								`scrollspy:${scenario}:${top}`,
								viewport
									? [
											{
												path: '$',
												property: 'scroll',
												value: `${root.ownerDocument.documentElement.scrollTop},0`,
											},
										]
									: [],
							)
						}
					}),
				)
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(actual).toHaveLength(13)
			const related = actual.flatMap((entry) =>
				entry.readings
					.filter((reading) => reading.property.endsWith('.relatedTarget'))
					.map((reading) => reading.value),
			)
			expect(related.length).toBeGreaterThanOrEqual(5)
			expect(component?.current?.id).toBe('first-link')
			for (const id of ['disabled', 'hidden-link', 'hashless'])
				expect(fixture.navigation.querySelector(`#${id}`)?.classList.contains('active')).toBe(false)
			const corrupted = actual.map((entry) => ({
				...entry,
				readings: entry.readings.map((reading) =>
					reading.property.endsWith('.relatedTarget')
						? { ...reading, value: 'wrong-link' }
						: reading,
				),
			}))
			expect(ledger.compare(expected, corrupted, []).differences.length).toBeGreaterThan(0)
		} finally {
			component?.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it.each(['plain', 'encoded', 'viewport'])(
		'matches smooth click interception and settled position for %s',
		async (scenario) => {
			const viewport = scenario === 'viewport'
			const fixture = buildScrollspy(viewport)
			fixture.spy.setAttribute('data-bs-smooth-scroll', 'true')
			const oracle = await createOracle({
				plugin: 'ScrollSpy',
				markup: fixture.element.outerHTML,
				frame: {},
			})
			oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
			document.body.append(fixture.element)
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const component = createScrollspy(fixture.spy)
			oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			try {
				await waitForFrame()
				await waitForFrame()
				for (const root of [expectedRoot, fixture.element]) {
					const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
					const link = requireValue(
						root.querySelector<HTMLElement>(scenario === 'encoded' ? '#last-link' : '#second-link'),
					)
					transcripts.push(
						await recordTranscript(root, async (checkpoint) => {
							const ended = waitForEvent<readonly [Event]>((listener) => {
								const host = viewport ? root.ownerDocument : spy
								host.addEventListener('scrollend', listener)
								return () => host.removeEventListener('scrollend', listener)
							}, 'smooth scroll completion')
							const prevented = !link.dispatchEvent(createPointerEvent('click'))
							await ended
							await waitForFrame()
							await waitForFrame()
							checkpoint('scrollspy:smooth', [
								{ path: '$', property: 'prevented', value: String(prevented) },
								...(viewport
									? [
											{
												path: '$',
												property: 'scroll',
												value: `${root.ownerDocument.documentElement.scrollTop},0`,
											},
										]
									: []),
							])
						}),
					)
				}
				const expected = requireValue(transcripts[0])
				const actual = requireValue(transcripts[1])
				expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(actual[0]?.readings).toContainEqual({
					path: '$',
					property: 'prevented',
					value: 'true',
				})
				expect(
					actual[0]?.readings.some(
						(reading) =>
							reading.property === 'scroll' &&
							reading.value === `${viewport ? 1200 : scenario === 'encoded' ? 800 : 400},0`,
					),
				).toBe(true)
				for (const property of ['prevented', 'scroll']) {
					const corrupted = actual.map((entry) => ({
						...entry,
						readings: entry.readings.filter((reading) => reading.property !== property),
					}))
					expect(ledger.compare(expected, corrupted, []).differences.length).toBeGreaterThan(0)
				}
			} finally {
				component.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)
	it('replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<nav id="configured-nav"><a href="#configured-section">Section</a></nav><div id="configured" data-bs-spy="scroll" data-bs-target="#configured-nav"><section id="configured-section">Section</section></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#configured'))

		const scope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		try {
			const automatic = createScrollspy(host)
			const configured = createScrollspy(host, { on: { activate: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createScrollspy(host, { on: { activate: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('activate.bs.scrollspy'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new Registry(document).component(createScrollspyPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})
})

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'Scrollspy')
it('consumes every selected departure', () => {
	expect(ledger.unused).toEqual([])
	expect(ledger.unproven).toEqual([])
})
