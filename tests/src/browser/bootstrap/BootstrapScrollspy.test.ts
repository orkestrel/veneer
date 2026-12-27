import type { BootstrapScrollspyInterface } from '@src/browser'
import type { TranscriptCheckpoint } from '../../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createBootstrapScrollspyPlugin,
	VeneerRegistry,
	createVeneer,
	createBootstrapScrollspy,
} from '@src/browser'
import { attempt, isObject } from '@orkestrel/contract'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForEvent,
} from '@orkestrel/test'
import {
	build,
	createPointerEvent,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	DepartureLedger,
	buildEdgeSpy,
	buildScrollspy,
	settleScrollspy,
	createOracle,
	recordTranscript,
	recordWindowErrors,
} from '../../../setupBrowser.js'
import { readDepartures } from '../../../setup.js'
import guide from '../../../../guides/veneer.md?raw'
import 'bootstrap/dist/css/bootstrap.css'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'BootstrapScrollspy')

describe('Scrollspy lifetime', () => {
	afterEach(() => createVeneer(document, { plugins: createBootstrapPlugins() }).destroy())

	it('activates links through a 20000-deep native navigation chain', () => {
		const root = render(
			'<div style="height:100px;overflow:auto"><section id="deep-section" style="height:200px">Section</section></div>',
		)
		const scroller = requireValue(root.querySelector<HTMLElement>('div'))
		const navigation = build('nav')
		const lists = Array.from({ length: 20000 }, () => build('div', { classes: 'nav' }))
		const links = lists.map(() => build('a', { classes: 'nav-link', text: 'Parent' }))
		// Every insertion walks its ancestors, so blocks of 100 build first and then join.
		for (const [index, list] of [...lists.entries()].toSorted(
			([left], [right]) => Number(left % 100 === 0) - Number(right % 100 === 0),
		)) {
			const parent = lists[index - 1] ?? navigation
			parent.append(requireValue(links[index]), list)
		}
		const selected = build('a', { attributes: { href: '#deep-section' }, text: 'Section' })
		requireValue(lists.at(-1)).append(selected)
		const plugin = createBootstrapScrollspyPlugin()
		const registry = new VeneerRegistry(document)
		try {
			const component = createBootstrapScrollspy(scroller, { target: navigation, edges: true })
			expect(component.current).toBe(selected)
			expect(links.every((link) => link.classList.contains('active'))).toBe(true)
		} finally {
			registry.component(plugin, scroller)?.destroy()
			root.remove()
		}
	})

	it('ignores an own parentElement override during ancestor activation', () => {
		const root = render(
			'<nav><a class="nav-link">Parent</a><div class="nav"><a href="#native-section">Section</a></div></nav><div id="native-scroller" style="height:100px;overflow:auto"><section id="native-section" style="height:200px">Section</section></div>',
		)
		const navigation = requireValue(root.querySelector('nav'))
		const nested = requireValue(navigation.querySelector('.nav'))
		const preceding = requireValue(navigation.querySelector('.nav-link'))
		const selected = requireValue(nested.querySelector('a'))
		const scroller = requireValue(root.querySelector<HTMLElement>('#native-scroller'))
		Object.defineProperty(nested, 'parentElement', {
			get() {
				throw new TypeError('own parentElement')
			},
		})
		try {
			const component = createBootstrapScrollspy(scroller, { target: navigation, edges: true })
			expect(component.current).toBe(selected)
			expect(preceding.classList.contains('active')).toBe(true)
		} finally {
			new VeneerRegistry(document).component(createBootstrapScrollspyPlugin(), scroller)?.destroy()
			root.remove()
		}
	})

	it('derives current from active links and preserves hook payload identity after writes', async () => {
		const fixture = buildScrollspy()
		document.body.append(fixture.element)
		const hooks = createRecorder<readonly [string | undefined, boolean, boolean]>()
		const bubbled = createRecorder<readonly [Event]>()
		fixture.element.addEventListener('activate.bs.scrollspy', bubbled.handler)
		const component = createBootstrapScrollspy(fixture.spy, {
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
			await settleScrollspy(fixture.spy)
			await waitForCondition('initial activation hook', () => hooks.count > 0)
			expect(hooks.calls).toEqual([['first-link', true, true]])
			expect(bubbled.calls[0]?.[0].defaultPrevented).toBe(true)
			expect(createBootstrapScrollspy(fixture.spy)).toBe(component)
			requireValue(component.current).classList.remove('active')
			expect(component.current).toBeUndefined()
			fixture.spy.scrollTo({ top: 400, behavior: 'instant' })
			await settleScrollspy(fixture.spy)
			expect(component.current?.id).toBe('second-link')
			expect(hooks.calls.at(-1)).toEqual(['second-link', true, true])
			component.destroy()
			component.destroy()
			component.refresh()
			expect(component.destroyed).toBe(true)
			expect(
				new VeneerRegistry(document).component(createBootstrapScrollspyPlugin(), fixture.spy),
			).toBeUndefined()
			const replacement = createBootstrapScrollspy(fixture.spy)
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
		const component = createBootstrapScrollspy(fixture.spy, options)
		try {
			await settleScrollspy(fixture.spy, undefined, { rootMargin: '0px', threshold: [0] })
			fixture.spy.scrollTo({ top: 250, behavior: 'instant' })
			await settleScrollspy(fixture.spy, undefined, { rootMargin: '0px', threshold: [0] })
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
		const component = createBootstrapScrollspy(fixture.spy, { scroll: { smooth: true } })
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
		const component = createBootstrapScrollspy(fixture.spy, { target: empty })
		try {
			// With no eligible targets, witness a delivery opportunity on the fixture sections.
			await settleScrollspy(fixture.spy)
			expect(component.current).toBeUndefined()
			expect(activations.count).toBe(0)
			component.destroy()
			const pending = createBootstrapScrollspy(fixture.spy)
			pending.destroy()
			// A disconnected spy must remain silent through the next real delivery opportunity.
			await settleScrollspy(fixture.spy)
			expect(activations.count).toBe(0)
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})
})

describe('Scrollspy edges', () => {
	afterEach(() => createVeneer(document, { plugins: createBootstrapPlugins() }).destroy())

	const SECTIONS = ['edge-first', 'edge-second', 'edge-last']
	const BAND = { rootMargin: '0px 0px -75%' }

	it('marks the first link at the start and the last link at the end where the band holds neither, and hands back to the band between them, beside a spy without edges', async () => {
		const control = buildEdgeSpy()
		document.body.append(control.element)
		const plain = createBootstrapScrollspy(control.spy)
		try {
			await settleScrollspy(control.spy, SECTIONS, BAND)
			expect(plain.current).toBeUndefined()
			control.spy.scrollTo({ top: 620, behavior: 'instant' })
			await settleScrollspy(control.spy, SECTIONS, BAND)
			// Without edges only the band marks a link, so the end leaves the section above the last marked.
			expect(plain.current?.id).toBe('edge-second-link')
		} finally {
			plain.destroy()
			control.element.remove()
		}
		const fixture = buildEdgeSpy()
		document.body.append(fixture.element)
		const activations = createRecorder<readonly [string | undefined]>()
		const component = createBootstrapScrollspy(fixture.spy, {
			edges: true,
			on: { activate: (event) => activations.handler(event.detail.related?.id) },
		})
		try {
			await waitForCondition(
				'the first link marks the start',
				() => component.current?.id === 'edge-first-link',
			)
			fixture.spy.scrollTo({ top: 620, behavior: 'instant' })
			await waitForCondition(
				'the last link marks the end',
				() => component.current?.id === 'edge-last-link',
			)
			// The band still holds the second section at the end, and the last link stays marked over it.
			await settleScrollspy(fixture.spy, SECTIONS, BAND)
			expect(component.current?.id).toBe('edge-last-link')
			expect(fixture.navigation.querySelectorAll('.active')).toHaveLength(1)
			fixture.spy.scrollTo({ top: 500, behavior: 'instant' })
			await waitForCondition(
				'the band link returns off the end',
				() => component.current?.id === 'edge-second-link',
			)
			fixture.spy.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition(
				'the first link returns at the start',
				() => component.current?.id === 'edge-first-link',
			)
			expect(activations.calls.flat()).toContain('edge-first-link')
			expect(activations.calls.flat()).toContain('edge-last-link')
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})

	it('marks an edge link only while its section is in view, and stops reading edges after destroy', async () => {
		const fixture = buildEdgeSpy(400)
		document.body.append(fixture.element)
		const component = createBootstrapScrollspy(fixture.spy, { edges: true })
		try {
			await settleScrollspy(fixture.spy, SECTIONS, BAND)
			// The first section starts 400 px down a 200 px scroller, so the start edge marks nothing.
			expect(component.current).toBeUndefined()
		} finally {
			component.destroy()
			fixture.element.remove()
		}
		const near = buildEdgeSpy()
		document.body.append(near.element)
		const activations = createRecorder<readonly [string | undefined]>()
		const watcher = createBootstrapScrollspy(near.spy, {
			edges: true,
			on: { activate: (event) => activations.handler(event.detail.related?.id) },
		})
		try {
			await waitForCondition(
				'the start edge marks the first link',
				() => watcher.current?.id === 'edge-first-link',
			)
			watcher.destroy()
			const count = activations.count
			near.spy.scrollTo({ top: 620, behavior: 'instant' })
			await settleScrollspy(near.spy, SECTIONS, BAND)
			expect(activations.count).toBe(count)
		} finally {
			watcher.destroy()
			near.element.remove()
		}
	})

	it('keeps the first link off the start while its section is in view and the band has chosen no other', async () => {
		const fixture = buildEdgeSpy()
		document.body.append(fixture.element)
		const activations = createRecorder<readonly [string | undefined]>()
		const component = createBootstrapScrollspy(fixture.spy, { edges: true })
		try {
			fixture.spy.scrollTo({ top: 500, behavior: 'instant' })
			await waitForCondition(
				'the band marks the second link',
				() => component.current?.id === 'edge-second-link',
			)
			fixture.spy.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition(
				'the first link marks the start',
				() => component.current?.id === 'edge-first-link',
			)
			fixture.spy.addEventListener('activate.bs.scrollspy', () =>
				activations.handler(component.current?.id),
			)
			for (const top of [10, 100]) {
				fixture.spy.scrollTo({ top, behavior: 'instant' })
				await settleScrollspy(fixture.spy, SECTIONS, BAND)
				expect(component.current?.id).toBe('edge-first-link')
			}
			expect(activations.calls.flat()).not.toContain('edge-second-link')
			fixture.spy.scrollTo({ top: 500, behavior: 'instant' })
			await waitForCondition(
				'the band marks the second link again',
				() => component.current?.id === 'edge-second-link',
			)
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})

	it('drops an edge link that an activate hook removes and refreshes away', async () => {
		const fixture = buildEdgeSpy(400)
		document.body.append(fixture.element)
		const activations = createRecorder<readonly [string | undefined]>()
		const component = createBootstrapScrollspy(fixture.spy, {
			edges: true,
			on: {
				activate: (event) => {
					activations.handler(event.detail.related?.id)
					event.detail.related?.remove()
					component.refresh()
				},
			},
		})
		try {
			await settleScrollspy(fixture.spy, SECTIONS, BAND)
			expect(activations.calls).toEqual([])
			// The section reaches the band with no scroll event, so the observer alone reports it.
			requireValue(fixture.spy.querySelector<HTMLElement>('div')).style.height = '0px'
			await waitForCondition('the band reports the first section', () => activations.count > 0)
			await settleScrollspy(fixture.spy, SECTIONS, BAND)
			expect(activations.calls).toEqual([['edge-first-link']])
			expect(component.current).toBeUndefined()
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})

	it('reads every section position ahead of its first class write', async () => {
		const fixture = buildEdgeSpy(0)
		document.body.append(fixture.element)
		const sections = SECTIONS.map((id) =>
			requireValue(fixture.spy.querySelector<HTMLElement>(`#${id}`)),
		)
		// Both sections of the upper view stand in the band of a spy with no root margin.
		fixture.spy.setAttribute('data-bs-root-margin', '0px')
		fixture.spy.scrollTo({ top: 200, behavior: 'instant' })
		const readings = createRecorder<readonly [string, string | undefined]>()
		const component = createBootstrapScrollspy(fixture.spy, { edges: true })
		try {
			for (const section of sections) {
				const { offsetTop } = section
				Object.defineProperty(section, 'offsetTop', {
					configurable: true,
					get: () => {
						readings.handler(section.id, component.current?.id)
						return offsetTop
					},
				})
			}
			await waitForCondition(
				'the band marks the second link',
				() => component.current?.id === 'edge-second-link',
			)
			expect(readings.calls.map(([id]) => id)).toContain('edge-second')
			expect(readings.calls.filter(([, current]) => current !== undefined)).toEqual([])
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})
})

describe('Scrollspy smooth scroll', () => {
	afterEach(async () => {
		createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
		document.documentElement.style.removeProperty('scroll-padding-top')
		window.scrollTo({ top: 0, behavior: 'instant' })
		await releaseMedia()
	})

	// The region starts 1500 px down the page, so a distance inside it names no position on the page.
	const MARKUP =
		'<div id="smooth-line" style="position:fixed;top:80px"></div><nav id="smooth-nav" style="position:fixed;top:0;left:0"><a href="#smooth-first">First</a><a id="smooth-link" href="#smooth-last">Last</a></nav><div style="height:1500px"></div><div id="smooth-spy" data-bs-target="#smooth-nav" data-bs-smooth-scroll="true"><section id="smooth-first" style="height:900px">First section</section><section id="smooth-last" style="height:300px">Last section</section></div><div style="height:2000px"></div>'

	it('lands a section at the scroll padding of the page where the region has no scroll of its own', async () => {
		document.documentElement.style.scrollPaddingTop = '80px'
		const root = render(MARKUP)
		const spy = requireValue(root.querySelector<HTMLElement>('#smooth-spy'))
		const section = requireValue(root.querySelector('#smooth-last'))
		const component = createBootstrapScrollspy(spy)
		try {
			expect(section.getBoundingClientRect().top).toBeGreaterThan(innerHeight)
			const ended = waitForEvent<readonly [Event]>((listener) => {
				document.addEventListener('scrollend', listener)
				return () => document.removeEventListener('scrollend', listener)
			}, 'smooth scroll completion')
			requireValue(root.querySelector<HTMLElement>('#smooth-link')).click()
			await ended
			expect(section.getBoundingClientRect().top).toBeCloseTo(80, 0)
		} finally {
			component.destroy()
			root.remove()
		}
	})

	it.each([
		['a region with no scroll of its own', '', '#smooth-line'],
		['a region that scrolls itself', 'height:200px;overflow:auto', '#smooth-spy'],
	])(
		'moves to a section of %s with no animation under reduced motion, beside an animated control',
		async (_region, style, origin) => {
			document.documentElement.style.scrollPaddingTop = '80px'
			const root = render(MARKUP)
			const spy = requireValue(root.querySelector<HTMLElement>('#smooth-spy'))
			spy.style.cssText = style
			const section = requireValue(root.querySelector('#smooth-last'))
			const start = requireValue(root.querySelector(origin))
			const link = requireValue(root.querySelector<HTMLElement>('#smooth-link'))
			const component = createBootstrapScrollspy(spy)
			const readings: number[] = []
			try {
				for (const motion of [true, false]) {
					await stageMedia({ motion })
					window.scrollTo({ top: 0, behavior: 'instant' })
					spy.scrollTo({ top: 0, behavior: 'instant' })
					link.click()
					// The reading follows the press in the same task, before a frame can animate.
					readings.push(section.getBoundingClientRect().top - start.getBoundingClientRect().top)
				}
				expect(readings[0]).toBeGreaterThan(800)
				expect(readings[1]).toBeCloseTo(0, 0)
			} finally {
				component.destroy()
				root.remove()
			}
		},
	)
})

describe('Scrollspy oracle', () => {
	afterEach(() => {
		createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
		window.scrollTo({ top: 0, behavior: 'instant' })
	})

	it.each(['hidden', 'disabled'])(
		'skips the %s section until refresh admits it',
		async (scenario) => {
			const scheduler: unknown = Reflect.get(window, 'scheduler')
			if (!isObject(scheduler)) throw new Error('Missing scheduler')
			const post: unknown = Reflect.get(scheduler, 'postTask')
			if (typeof post !== 'function') throw new Error('Missing postTask')
			const fixture = buildScrollspy()
			const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
			oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
			document.body.append(fixture.element)
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const component = createBootstrapScrollspy(fixture.spy)
			oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			// User-blocking work lets rendering advance while observer delivery is queued.
			// Restoring the two-frame boundary must fail the initial-selection reading.
			const pressure = Promise.all(
				Array.from({ length: scenario === 'hidden' ? 20 : 0 }, () =>
					Reflect.apply(post, scheduler, [
						() => {
							const end = performance.now() + 50
							while (performance.now() < end) {
								/* Induce task pressure. */
							}
						},
						{ priority: 'user-blocking' },
					]),
				),
			)
			try {
				for (const root of [expectedRoot, fixture.element])
					await settleScrollspy(requireValue(root.querySelector<HTMLElement>('#spy')))
				expect(expectedRoot.querySelector('#first-link')?.classList.contains('active')).toBe(true)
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
							await settleScrollspy(spy)
							checkpoint('scrollspy:excluded')
							expect(link.classList.contains('active')).toBe(false)
							if (root === expectedRoot) oracle.call(spy, 'refresh')
							else component.refresh()
							await settleScrollspy(spy, [
								'first',
								'second',
								'café',
								scenario === 'hidden' ? 'hidden' : 'unavailable',
							])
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
				await pressure
			}
		},
	)

	it('matches refresh after appending a section and disconnects removed sections', async () => {
		const fixture = buildScrollspy()
		const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const component = createBootstrapScrollspy(fixture.spy)
		oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			for (const root of [expectedRoot, fixture.element])
				await settleScrollspy(requireValue(root.querySelector<HTMLElement>('#spy')))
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
						await settleScrollspy(spy, ['first', 'second', 'café', 'appended'])
						checkpoint('scrollspy:refresh')
						spy.scrollTo({ top: 2200, behavior: 'instant' })
						await settleScrollspy(spy, ['first', 'second', 'café', 'appended'])
						checkpoint('scrollspy:appended')
						expect(link.classList.contains('active')).toBe(true)
						link.remove()
						if (root === expectedRoot) oracle.call(spy, 'refresh')
						else component.refresh()
						await settleScrollspy(spy)
						spy.scrollTo({ top: 0, behavior: 'instant' })
						await settleScrollspy(spy)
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
				await settleScrollspy(expectedSpy)
				checkpoint('scrollspy:load')
			})
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
				await settleScrollspy(fixture.spy)
				checkpoint('scrollspy:load')
			})
			expect(ledger.compare(expected, actual, [])).toEqual({ differences: [], unused: [] })
			expect(createBootstrapScrollspy(fixture.spy).current?.id).toBe('first-link')
			expect(
				new VeneerRegistry(document).component(createBootstrapScrollspyPlugin(), fixture.spy),
			).toBe(createBootstrapScrollspy(fixture.spy))
			createVeneer(fixture.element, { plugins: createBootstrapPlugins() }).destroy()
			expect(
				new VeneerRegistry(document).component(createBootstrapScrollspyPlugin(), fixture.spy),
			).toBeUndefined()
		} finally {
			createVeneer(fixture.element, { plugins: createBootstrapPlugins() }).destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it('records smooth disposal errors without a late activation', async () => {
		const fixture = buildScrollspy()
		fixture.spy.setAttribute('data-bs-smooth-scroll', 'true')
		const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.element.outerHTML })
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const component = createBootstrapScrollspy(fixture.spy)
		oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		const stops: Array<() => void> = []
		try {
			for (const root of [expectedRoot, fixture.element])
				await settleScrollspy(requireValue(root.querySelector<HTMLElement>('#spy')))
			for (const root of [expectedRoot, fixture.element]) {
				const errors = createRecorder<readonly [string]>()
				stops.push(
					recordWindowErrors(requireValue(root.ownerDocument.defaultView), (event) =>
						errors.handler(event.message),
					),
				)
				transcripts.push(
					await recordTranscript(root, async (checkpoint) => {
						const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
						spy.scrollTo({ top: 400, behavior: 'instant' })
						if (root === expectedRoot) oracle.call(spy, 'dispose')
						else component.destroy()
						await settleScrollspy(spy)
						checkpoint('scrollspy:destroy')
						spy.scrollTo({ top: 800, behavior: 'instant' })
						await settleScrollspy(spy)
						const link = requireValue(root.querySelector('#second-link'))
						const cancellations = createRecorder<readonly [boolean]>()
						link.addEventListener(
							'click',
							(event) => {
								cancellations.handler(event.defaultPrevented)
								event.preventDefault()
							},
							{ once: true },
						)
						link.dispatchEvent(createPointerEvent('click'))
						await settleScrollspy(spy)
						expect(cancellations.calls).toEqual([[false]])
						expect(spy.scrollTop).toBe(800)
						checkpoint('scrollspy:destroyed', [
							{ path: '$', property: 'errors', value: String(errors.count) },
						])
					}),
				)
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter((row) => row.scenario === 'scrollspy:destroyed')
			expect(rows).toHaveLength(1)
			expect(ledger.compare(expected, actual, rows)).toEqual({
				differences: [],
				unused: [],
			})
			for (const row of rows) {
				expect(
					ledger.compare(
						expected,
						actual,
						rows.filter((entry) => entry !== row),
					).differences,
				).toHaveLength(1)
				for (const changed of [
					{ ...row, bootstrap: 'wrong' },
					{ ...row, engine: 'wrong' },
				])
					expect(ledger.compare(expected, actual, [changed]).differences.length).toBeGreaterThan(0)
			}
			expect(
				actual.flatMap((entry) =>
					entry.readings.filter((reading) => reading.property.includes('events[')),
				),
			).toEqual([])
			expect(component.destroyed).toBe(true)
			expect(
				new VeneerRegistry(document).component(createBootstrapScrollspyPlugin(), fixture.spy),
			).toBeUndefined()
		} finally {
			for (const stop of stops) stop()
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
		const component = createBootstrapScrollspy(fixture.spy)
		oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		try {
			for (const root of [expectedRoot, fixture.element])
				await settleScrollspy(requireValue(root.querySelector<HTMLElement>('#spy')))
			for (const root of [expectedRoot, fixture.element]) {
				const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
				const events = createRecorder<readonly [Event]>()
				spy.addEventListener('activate.bs.scrollspy', events.handler, { once: true })
				transcripts.push(
					await recordTranscript(root, async (checkpoint) => {
						spy.scrollTo({ top: 400, behavior: 'instant' })
						await settleScrollspy(spy)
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
			const rows = ledger.rows.filter((row) => row.scenario === 'scrollspy:detail')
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
		{ name: 'element' },
		{ name: 'viewport', viewport: true },
		{
			name: 'nested nav',
			prepare(fixture: ReturnType<typeof buildScrollspy>) {
				const nested = build('nav', { classes: 'nav flex-column' })
				nested.append(requireValue(fixture.navigation.querySelector('#second-link')))
				requireValue(fixture.navigation.querySelector('#first-link')).after(nested)
			},
		},
		{
			name: 'list group',
			prepare(fixture: ReturnType<typeof buildScrollspy>) {
				fixture.navigation.className = 'list-group'
				for (const link of fixture.navigation.querySelectorAll('a'))
					link.className = 'list-group-item'
				requireValue(fixture.navigation.querySelector('#disabled')).classList.add('disabled')
			},
		},
		{
			name: 'dropdown',
			prepare(fixture: ReturnType<typeof buildScrollspy>) {
				const dropdown = build('div', { classes: 'dropdown' })
				dropdown.innerHTML =
					'<a id="dropdown-toggle" class="dropdown-toggle" href="#">More</a><div class="dropdown-menu show"></div>'
				const link = requireValue(fixture.navigation.querySelector('#last-link'))
				link.className = 'dropdown-item'
				requireValue(dropdown.querySelector('.dropdown-menu')).append(link)
				fixture.navigation.append(dropdown)
			},
		},
		{ name: 'area', area: true },
		{
			name: 'body fallback',
			prepare(fixture: ReturnType<typeof buildScrollspy>) {
				const wrapper = build('div', { classes: 'active', attributes: { id: 'root' } })
				wrapper.append(fixture.navigation)
				fixture.element.prepend(wrapper)
				fixture.navigation.id = 'ss-target'
				fixture.spy.setAttribute('data-bs-target', 'ss-target')
			},
		},
		{
			name: 'offset truthy',
			attributes: { 'data-bs-offset': '80', 'data-bs-root-margin': '0px 0px -60%' },
			rootMargin: '80px 0px -30%',
		},
		{
			name: 'offset zero',
			attributes: { 'data-bs-offset': '0', 'data-bs-root-margin': '0px 0px -60%' },
			rootMargin: '0px 0px -60%',
		},
		{
			name: 'margin',
			attributes: { 'data-bs-root-margin': '0px 0px -60%' },
			rootMargin: '0px 0px -60%',
		},
		{
			name: 'threshold array',
			attributes: { 'data-bs-threshold': '[0,0.25,0.75]' },
			threshold: [0, 0.25, 0.75],
		},
		{
			name: 'threshold string',
			attributes: { 'data-bs-threshold': '0, 0.25, 0.75' },
			threshold: [0, 0.25, 0.75],
		},
		{ name: 'activate veto', prevented: ['activate.bs.scrollspy'] },
	])('matches real scrolling down and up for $name', async (row) => {
		const { name: scenario, viewport = false, area = false, prevented = [] } = row
		const intersection: IntersectionObserverInit = {
			rootMargin: row.rootMargin ?? '0px 0px -25%',
			threshold: row.threshold ?? [0.1, 0.5, 1],
		}
		const fixture = buildScrollspy(viewport, area)
		row.prepare?.(fixture)
		for (const [name, value] of Object.entries(row.attributes ?? {}))
			fixture.spy.setAttribute(name, value)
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
		const teardown = createTeardown()
		try {
			expect(oracle.window.innerHeight).toBe(innerHeight)
			expect(oracle.window.innerWidth).toBe(innerWidth)
			expect(expectedSpy.getBoundingClientRect().top).toBe(fixture.spy.getBoundingClientRect().top)
			for (const root of [expectedRoot, fixture.element]) {
				const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
				for (const type of prevented) spy.addEventListener(type, (event) => event.preventDefault())
				transcripts.push(
					await recordTranscript(root, async (checkpoint) => {
						if (root === expectedRoot) oracle.call(spy, 'refresh')
						else {
							const component = createBootstrapScrollspy(spy)
							teardown.add(() => component.destroy())
						}
						await settleScrollspy(spy, undefined, intersection)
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
							await settleScrollspy(spy, undefined, intersection)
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
			expect(
				new VeneerRegistry(document).component(createBootstrapScrollspyPlugin(), fixture.spy)
					?.current?.id,
			).toBe('first-link')
			for (const root of [expectedRoot, fixture.element]) {
				expect(root.querySelector('#root')?.classList.contains('active')).toBe(
					scenario === 'body fallback' ? true : undefined,
				)
				expect(root.querySelector('#first-link')?.classList.contains('active')).toBe(true)
			}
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
			await teardown.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

	it.each([
		{ scenario: 'plain' },
		{
			scenario: 'encoded',
			// The encoded target lies two sections away, and a smooth scroll that passes the section
			// between activates it for as many intersection deliveries as the frames allow, in either
			// implementation. Each root starts at that section, so the scroll crosses no other and
			// both write one sequence.
			async approach(root: HTMLElement, spy: HTMLElement) {
				spy.scrollTo({
					top: requireValue(spy.querySelector<HTMLElement>('#second')).offsetTop,
					behavior: 'instant',
				})
				await waitForCondition('the second link is active before the click', () =>
					requireValue(root.querySelector('#second-link')).classList.contains('active'),
				)
			},
		},
		{
			scenario: 'viewport',
			// The engine calls `scrollIntoView` where Bootstrap calls `scrollTo`, and `scrollIntoView` also
			// scrolls the runner page that frames this document, which changes the part of the view an
			// observer reads. Each root aligns that page before the click, so both read one view.
			async approach(root: HTMLElement, spy: HTMLElement) {
				requireValue(root.querySelector('#first')).scrollIntoView({
					behavior: 'instant',
					block: 'start',
				})
				await settleScrollspy(spy)
			},
		},
		{ scenario: 'area' },
		{
			scenario: 'nested',
			prepare(navigation: HTMLElement) {
				requireValue(navigation.querySelector('#second-link')).append(
					build('span', { attributes: { id: 'second-icon' }, text: '>' }),
				)
			},
		},
	])(
		'matches smooth click interception and settled position for $scenario',
		async ({ scenario, approach, prepare }) => {
			const viewport = scenario === 'viewport'
			// A click on an icon inside the link names the icon as its target, so no section is read.
			const nested = scenario === 'nested'
			const fixture = buildScrollspy(viewport, scenario === 'area')
			fixture.spy.setAttribute('data-bs-smooth-scroll', 'true')
			prepare?.(fixture.navigation)
			const oracle = await createOracle({
				plugin: 'ScrollSpy',
				markup: fixture.element.outerHTML,
				frame: {},
			})
			oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
			document.body.append(fixture.element)
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const component = createBootstrapScrollspy(fixture.spy)
			oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			try {
				for (const root of [expectedRoot, fixture.element])
					await settleScrollspy(requireValue(root.querySelector<HTMLElement>('#spy')))
				for (const root of [expectedRoot, fixture.element]) {
					const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
					const link = requireValue(
						root.querySelector<HTMLElement>(scenario === 'encoded' ? '#last-link' : '#second-link'),
					)
					await approach?.(root, spy)
					transcripts.push(
						await recordTranscript(root, async (checkpoint) => {
							// A nested click starts no scroll, so it has no completion to await.
							const ended = nested
								? undefined
								: waitForEvent<readonly [Event]>((listener) => {
										const host = viewport ? root.ownerDocument : spy
										host.addEventListener('scrollend', listener)
										return () => host.removeEventListener('scrollend', listener)
									}, 'smooth scroll completion')
							// An unintercepted click would navigate the page, so read the interception, then cancel it.
							const seen = createRecorder<readonly [boolean]>()
							if (nested)
								root.addEventListener(
									'click',
									(event) => {
										seen.handler(event.defaultPrevented)
										event.preventDefault()
									},
									{ once: true },
								)
							const dispatched = !requireValue(
								nested ? link.querySelector('#second-icon') : link,
							).dispatchEvent(createPointerEvent('click'))
							const prevented = nested ? requireValue(seen.calls[0])[0] : dispatched
							await ended
							await settleScrollspy(spy)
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
				expect(component.current?.id).toBe(
					nested ? 'first-link' : scenario === 'encoded' ? 'last-link' : 'second-link',
				)
				for (const transcript of [expected, actual])
					expect(transcript[0]?.readings).toContainEqual({
						path: '$',
						property: 'prevented',
						value: String(!nested),
					})
				// The transcript records a scroll only where it moved, so a nested click leaves none.
				expect(
					actual[0]?.readings.some(
						(reading) =>
							reading.property === 'scroll' &&
							reading.value === `${viewport ? 1200 : scenario === 'encoded' ? 800 : 400},0`,
					),
				).toBe(!nested)
				expect(
					[expectedRoot, fixture.element]
						.filter(() => nested)
						.map((root) => requireValue(root.querySelector<HTMLElement>('#spy')).scrollTop),
				).toEqual(nested ? [0, 0] : [])
				for (const property of nested ? ['prevented'] : ['prevented', 'scroll']) {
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
	it.each(['disabled', 'hashless'])(
		'matches an unobserved smooth link click for %s',
		async (id) => {
			const fixture = buildScrollspy()
			fixture.spy.setAttribute('data-bs-smooth-scroll', 'true')
			const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.element.outerHTML })
			oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
			document.body.append(fixture.element)
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			const component = createBootstrapScrollspy(fixture.spy)
			oracle.call(requireValue(expectedRoot.querySelector('#spy')), 'refresh')
			const transcripts: Array<readonly TranscriptCheckpoint[]> = []
			const stops: Array<() => void> = []
			try {
				for (const root of [expectedRoot, fixture.element]) {
					const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
					const errors = createRecorder<readonly [string]>()
					stops.push(
						recordWindowErrors(requireValue(root.ownerDocument.defaultView), (event) =>
							errors.handler(event.message),
						),
					)
					await settleScrollspy(spy)
					transcripts.push(
						await recordTranscript(root, async (checkpoint) => {
							const cancellations = createRecorder<readonly [boolean]>()
							const link = requireValue(root.querySelector(`#${id}`))
							// Record interception before cancelling the browser's navigation.
							link.addEventListener(
								'click',
								(event) => {
									cancellations.handler(event.defaultPrevented)
									event.preventDefault()
								},
								{ once: true },
							)
							link.dispatchEvent(createPointerEvent('click'))
							await settleScrollspy(spy)
							expect(cancellations.calls).toEqual([[false]])
							expect(spy.scrollTop).toBe(0)
							expect(errors.count).toBe(0)
							checkpoint(`scrollspy:${id}`, [
								{ path: '$', property: 'prevented', value: String(cancellations.calls[0]?.[0]) },
								{ path: '$', property: 'errors', value: String(errors.count) },
							])
						}),
					)
				}
				expect(
					ledger.compare(requireValue(transcripts[0]), requireValue(transcripts[1]), []),
				).toEqual({ differences: [], unused: [] })
			} finally {
				for (const stop of stops) stop()
				component.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)

	it.each(['#2026', '#/users', '#100%'])(
		'skips a link to %s that is no selector, where Bootstrap throws',
		async (hash) => {
			const fixture = buildScrollspy()
			requireValue(fixture.navigation.querySelector('#hashless')).setAttribute('href', hash)
			requireValue(fixture.spy.querySelector('#hidden')).id = '2026'
			const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const components: BootstrapScrollspyInterface[] = []
			try {
				const outcomes = [
					attempt(() => oracle.call(requireValue(oracle.root.querySelector('#spy')), 'refresh')),
					attempt(() => components.push(createBootstrapScrollspy(fixture.spy))),
				]
				const [expected, actual] = outcomes.map((outcome) => [
					{
						label: 'scrollspy:hash',
						readings: [{ path: '$', property: 'errors', value: String(Number(!outcome.success)) }],
					},
				])
				const rows = ledger.rows.filter((row) => row.scenario === 'scrollspy:hash')
				expect(rows).toHaveLength(1)
				expect(ledger.compare(requireValue(expected), requireValue(actual), rows)).toEqual({
					differences: [],
					unused: [],
				})
				await settleScrollspy(fixture.spy)
				expect(components[0]?.current?.id).toBe('first-link')
			} finally {
				for (const component of components) component.destroy()
				oracle.destroy()
				fixture.element.remove()
			}
		},
	)

	it('marks a link to a section whose ID opens with a digit', async () => {
		const fixture = buildScrollspy()
		requireValue(fixture.navigation.querySelector('#first-link')).setAttribute('href', '#2026')
		requireValue(fixture.spy.querySelector('#first')).id = '2026'
		document.body.append(fixture.element)
		const component = createBootstrapScrollspy(fixture.spy)
		try {
			await settleScrollspy(fixture.spy, ['2026', 'second', 'café'])
			expect(component.current?.id).toBe('first-link')
		} finally {
			component.destroy()
			fixture.element.remove()
		}
	})

	it.each([
		{
			scenario: 'shared-target',
			prepare(fixture: ReturnType<typeof buildScrollspy>) {
				fixture.spy.setAttribute('data-bs-smooth-scroll', 'true')
				const other = build('div', {
					attributes: {
						id: 'other-spy',
						'data-bs-target': '#chapters',
						'data-bs-smooth-scroll': 'true',
					},
				})
				other.style.cssText = 'height:200px;overflow:auto'
				fixture.element.append(other)
			},
		},
		{
			scenario: 'dropup',
			prepare(fixture: ReturnType<typeof buildScrollspy>) {
				const dropdown = build('div', { classes: 'btn-group dropup' })
				dropdown.innerHTML =
					'<a class="dropdown-toggle" href="#">More</a><div class="dropdown-menu show"></div>'
				const link = requireValue(fixture.navigation.querySelector('#last-link'))
				link.className = 'dropdown-item'
				requireValue(dropdown.querySelector('.dropdown-menu')).append(link)
				fixture.navigation.append(dropdown)
			},
		},
	])('records the $scenario departure in both directions', async ({ scenario, prepare }) => {
		const fixture = buildScrollspy()
		prepare(fixture)
		const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.element.outerHTML })
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
		const components: BootstrapScrollspyInterface[] = []
		const transcripts: Array<readonly TranscriptCheckpoint[]> = []
		const stops: Array<() => void> = []
		try {
			for (const root of [expectedRoot, fixture.element]) {
				const spy = requireValue(root.querySelector<HTMLElement>('#spy'))
				const errors = createRecorder<readonly [string]>()
				stops.push(
					recordWindowErrors(requireValue(root.ownerDocument.defaultView), (event) =>
						errors.handler(event.message),
					),
				)
				const hosts = [...root.querySelectorAll<HTMLElement>('[data-bs-target]')]
				const [refreshed, constructed] = root === expectedRoot ? [hosts, []] : [[], hosts]
				for (const host of refreshed) oracle.call(host, 'refresh')
				for (const host of constructed) components.push(createBootstrapScrollspy(host))
				await settleScrollspy(spy)
				transcripts.push(
					await recordTranscript(root, async (checkpoint) => {
						if (scenario === 'shared-target') {
							const cancellations = createRecorder<readonly [boolean]>()
							const link = requireValue(root.querySelector('#first-link'))
							link.addEventListener(
								'click',
								(event) => {
									cancellations.handler(event.defaultPrevented)
									event.preventDefault()
								},
								{ once: true },
							)
							link.dispatchEvent(createPointerEvent('click'))
							await settleScrollspy(spy)
							checkpoint('scrollspy:shared-target', [
								{
									path: '$',
									property: 'prevented',
									value: String(requireValue(cancellations.calls[0])[0]),
								},
								{ path: '$', property: 'errors', value: String(errors.count) },
							])
						} else {
							spy.scrollTo({ top: 800, behavior: 'instant' })
							await settleScrollspy(spy)
							checkpoint('scrollspy:dropup', [
								{ path: '$', property: 'errors', value: String(errors.count) },
							])
						}
						expect(root.querySelector('#last-link')?.classList.contains('active')).toBe(
							scenario === 'dropup',
						)
					}),
				)
			}
			const expected = requireValue(transcripts[0])
			const actual = requireValue(transcripts[1])
			const rows = ledger.rows.filter(
				(row) => row.scenario.startsWith('scrollspy:') && row.scenario === `scrollspy:${scenario}`,
			)
			expect(rows).toHaveLength(scenario === 'shared-target' ? 1 : 9)
			expect(ledger.compare(expected, actual, rows)).toEqual({ differences: [], unused: [] })
			for (const row of rows) {
				expect(
					ledger.compare(
						expected,
						actual,
						rows.filter((entry) => entry !== row),
					).differences,
				).toHaveLength(1)
				for (const changed of [
					{ ...row, bootstrap: 'wrong' },
					{ ...row, engine: 'wrong' },
				])
					expect(
						ledger.compare(
							expected,
							actual,
							rows.map((entry) => (entry === row ? changed : entry)),
						).differences.length,
					).toBeGreaterThan(0)
			}
		} finally {
			for (const stop of stops) stop()
			for (const component of components) component.destroy()
			oracle.destroy()
			fixture.element.remove()
		}
	})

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
			const automatic = createBootstrapScrollspy(host)
			const configured = createBootstrapScrollspy(host, { on: { activate: first.handler } })
			expect(automatic.destroyed).toBe(true)
			expect(configured).not.toBe(automatic)
			expect(createBootstrapScrollspy(host, { on: { activate: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event('activate.bs.scrollspy'))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			new VeneerRegistry(document).component(createBootstrapScrollspyPlugin(), host)?.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
