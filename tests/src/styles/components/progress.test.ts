import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_progress.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	paintImage,
	readColorContrast,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
	waitForFrame,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAMES = CLASS_NAMES.veneer.components.progress.ring
const SCROLL = CLASS_NAMES.veneer.components.progress.scroll
// One ring for each value, then the same ring as a half circle: its viewBox ends at the diameter, and a
// quarter turn back starts its bar at the left end.
const RINGS = [0, 25, 62, 100].map(
	(value) =>
		`<svg class="progress-ring text-primary" viewBox="0 0 100 100" width="200" aria-hidden="true"><circle cx="50" cy="50" r="45" pathLength="100"></circle><circle class="progress-ring-bar" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="${value} 100"></circle></svg>`,
)
const GAUGE =
	'<svg class="progress-ring text-primary" viewBox="0 0 100 50" width="200" aria-hidden="true"><circle cx="50" cy="50" r="45" pathLength="100"></circle><g transform="rotate(-90 50 50)"><circle class="progress-ring-bar" cx="50" cy="50" r="45" pathLength="200" stroke-dasharray="75 200"></circle></g></svg>'
const SCROLL_LINE =
	'<div class="progress progress-scroll sticky-below" aria-hidden="true"><div class="progress-bar"></div></div>'

describe('progress components', () => {
	afterEach(async () => {
		await releaseMedia()
		return teardown.destroy()
	})

	it('names the ring, its bar, and the scroll line, and writes the progress component partial in one components block, beside a planted bootstrap control', () => {
		expect(NAMES).toStrictEqual({ bar: 'progress-ring-bar', base: 'progress-ring' })
		expect(SCROLL).toBe('progress-scroll')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const results = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(results).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [
					{ keyword: '@layer', name, layer: undefined },
					{ keyword: '@keyframes', name: 'vn-progress-scroll', layer: name },
				],
				layers: [name],
				selectors: [
					'.progress-ring',
					'.progress-ring-bar',
					':where(:has(> .progress-scroll))',
					'.progress-scroll',
					'.progress-scroll > .progress-bar',
				],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'paints a bar that starts at the top and covers the share its dash holds, and a gauge that starts at its left end, over a secondary track, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body d-inline-block">${RINGS.join('')}${GAUGE}</div>`,
			)
			teardown.add(() => fixture.remove())
			const shares = []
			for (const [index, ring] of [...fixture.querySelectorAll('svg')].entries()) {
				const half = index === RINGS.length
				expect(ring.getBoundingClientRect().height).toBe(half ? 100 : 200)
				const fill = readStyle(requireValue(ring.querySelector('.progress-ring-bar')), 'stroke')
				const track = readStyle(requireValue(ring.querySelector('circle')), 'stroke')
				expect(matchesColor(fill, readStyle(ring, 'color'))).toBe(true)
				expect(matchesColor(track, readToken(ring, '--bs-secondary-bg'))).toBe(true)
				const shot = requireValue(
					await paintImage(await page.screenshot({ element: ring, save: false })),
				)
				const scale = shot.canvas.width / 100
				// One point for each step of the ring from its first end, on the middle of the stroke. The
				// steps beside an end are left out, because the painted edge blends there.
				const steps = half ? 100 : 200
				const points = Array.from({ length: steps }, (_, step) => {
					const angle = ((step + 0.5) / steps) * Math.PI * (half ? 1 : 2) - (half ? Math.PI / 2 : 0)
					const { data } = shot.getImageData(
						Math.floor((50 + 45 * Math.sin(angle)) * scale),
						Math.floor((50 - 45 * Math.cos(angle)) * scale),
						1,
						1,
					)
					return `rgb(${Array.from(data.slice(0, 3)).join(', ')})`
				})
				const filled = points.flatMap((color, step) => (matchesColor(color, fill) ? [step] : []))
				const bare = points.filter((color) => matchesColor(color, track))
				// Each step reads as the bar or as the track, but for the two that hold an end of the bar.
				expect(points.length - filled.length - bare.length).toBeLessThanOrEqual(2)
				expect(filled).toStrictEqual(filled.map((_, step) => step + (filled[0] ?? 0)))
				expect(filled[0] ?? 0).toBeLessThanOrEqual(1)
				shares.push((filled.length / steps) * 100)
			}
			for (const [index, share] of [0, 25, 62, 100, 75].entries())
				expect(Math.abs(requireValue(shares[index]) - share)).toBeLessThanOrEqual(1)
		},
		60_000,
	)

	it('draws the bar at 3:1 or more against the canvas and apart from its track under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-bs-theme="light" class="bg-body text-body">${RINGS[2] ?? ''}</div>`,
		)
		teardown.add(() => fixture.remove())
		const [track, bar] = [...fixture.querySelectorAll('circle')]
		if (!track || !bar) throw new Error('Missing ring')
		const rest = [track, bar].map((circle) => readStyle(circle, 'stroke'))
		await stageMedia({ forced: true })
		const forced = [track, bar].map((circle) => readStyle(circle, 'stroke'))
		expect(forced[0]).not.toBe(rest[0])
		expect(forced[1]).not.toBe(rest[1])
		expect(forced[0]).not.toBe(forced[1])
		const surface = requireValue(fixture.firstElementChild)
		for (const color of forced)
			expect(readColorContrast(surface, requireValue(color))).toBeGreaterThanOrEqual(3)
	})

	it.each([
		{ label: 'full motion', motion: true },
		{ label: 'reduced motion', motion: false },
	] as const)(
		'draws a 3 px square line on the track of a progress bar and grows its bar from 0 to 100% over its parent below the banner under $label',
		async ({ motion }) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			await stageMedia({ motion })
			const fixture = render(
				`<div data-bs-theme="light" class="bg-body text-body" style="--vn-sticky-size: 60px; height: 400px; overflow-y: auto"><div style="height: 200px"></div><article style="height: 1200px">${SCROLL_LINE}</article><div style="height: 400px"></div></div>`,
			)
			teardown.add(() => fixture.remove())
			const scroller = requireValue(fixture.firstElementChild)
			const line = requireValue(scroller.querySelector(`.${SCROLL}`))
			const bar = requireValue(line.querySelector('.progress-bar'))
			expect(readStyle(line, 'height')).toBe('3px')
			expect(readStyle(line, 'border-top-left-radius')).toBe('0px')
			expect(
				matchesColor(readStyle(line, 'background-color'), readToken(line, '--bs-secondary-bg')),
			).toBe(true)
			// Inset 60 px at top leaves a 340 px scrollport; article spans 1200 px, so travel is 860 px
			// from scrollTop 140 (top reaches banner) to scrollTop 1000 (bottom reaches foot).
			const shares = []
			for (const offset of [0, 140, 570, 1000, 1150]) {
				scroller.scrollTop = offset
				await waitForFrame()
				await waitForFrame()
				shares.push((bar.getBoundingClientRect().width / line.getBoundingClientRect().width) * 100)
			}
			expect(requireValue(shares[0])).toBeLessThanOrEqual(1)
			expect(requireValue(shares[1])).toBeLessThanOrEqual(1)
			expect(Math.abs(requireValue(shares[2]) - 50)).toBeLessThanOrEqual(1)
			expect(Math.abs(requireValue(shares[3]) - 100)).toBeLessThanOrEqual(1)
			expect(Math.abs(requireValue(shares[4]) - 100)).toBeLessThanOrEqual(1)
		},
	)

	it('shows a full bar when the article is shorter than the window, with or without scrollable content after it', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div style="--vn-sticky-size: 60px; height: 400px; overflow-y: auto" data-case="still"><article style="height: 200px">${SCROLL_LINE}</article></div>` +
				`<div style="--vn-sticky-size: 60px; height: 400px; overflow-y: auto" data-case="tail"><div style="height: 40px"></div><article style="height: 200px">${SCROLL_LINE}</article><div style="height: 800px"></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const still = requireValue(fixture.querySelector('[data-case="still"]'))
		const stillLine = requireValue(still.querySelector(`.${SCROLL}`))
		const stillBar = requireValue(stillLine.querySelector('.progress-bar'))
		const tail = requireValue(fixture.querySelector('[data-case="tail"]'))
		const tailLine = requireValue(tail.querySelector(`.${SCROLL}`))
		const tailBar = requireValue(tailLine.querySelector('.progress-bar'))
		await waitForFrame()
		await waitForFrame()
		expect(
			Math.abs(
				(stillBar.getBoundingClientRect().width / stillLine.getBoundingClientRect().width) * 100 -
					100,
			),
		).toBeLessThanOrEqual(1)
		for (const offset of [0, 40, 100]) {
			tail.scrollTop = offset
			await waitForFrame()
			await waitForFrame()
			expect(
				Math.abs(
					(tailBar.getBoundingClientRect().width / tailLine.getBoundingClientRect().width) * 100 -
						100,
				),
			).toBeLessThanOrEqual(1)
		}
	})

	it('stops the line when an ancestor clips with overflow hidden, where overflow clip and visible let the scrollport drive it', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const tracks = []
		for (const overflow of ['hidden', 'clip', 'visible']) {
			const fixture = render(
				`<div style="--vn-sticky-size: 0px; height: 400px; overflow-y: auto"><div style="overflow: ${overflow}"><article style="height: 1200px">${SCROLL_LINE}</article></div></div>`,
			)
			const scroller = requireValue(fixture.firstElementChild)
			const line = requireValue(scroller.querySelector(`.${SCROLL}`))
			const bar = requireValue(line.querySelector('.progress-bar'))
			const shares = []
			for (const offset of [0, 400, 800]) {
				scroller.scrollTop = offset
				await waitForFrame()
				await waitForFrame()
				shares.push((bar.getBoundingClientRect().width / line.getBoundingClientRect().width) * 100)
			}
			tracks.push(shares)
			fixture.remove()
		}
		// An overflow: hidden ancestor becomes a zero-travel scroll container, so the line stays stuck at 100%.
		const [hidden, clipped, visible] = tracks
		expect(requireValue(hidden).every((share) => Math.abs(share - 100) <= 1)).toBe(true)
		for (const active of [requireValue(clipped), requireValue(visible)]) {
			expect(requireValue(active[0])).toBeLessThanOrEqual(1)
			expect(Math.abs(requireValue(active[1]) - 50)).toBeLessThanOrEqual(1)
			expect(Math.abs(requireValue(active[2]) - 100)).toBeLessThanOrEqual(1)
		}
	})

	it('hides the scroll line on print and where view timelines are absent, and paints its bar in a system color under forced colors', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-bs-theme="light" class="bg-body text-body" style="height: 400px; overflow-y: auto"><article style="height: 1200px">${SCROLL_LINE}</article></div>`,
		)
		teardown.add(() => fixture.remove())
		const scroller = requireValue(fixture.firstElementChild)
		const line = requireValue(scroller.querySelector(`.${SCROLL}`))
		const bar = requireValue(line.querySelector('.progress-bar'))
		scroller.scrollTop = 400
		await waitForFrame()
		await waitForFrame()
		expect(readStyle(line, 'display')).toBe('flex')
		await stageMedia({ print: true })
		expect(readStyle(line, 'display')).toBe('none')
		await releaseMedia()
		const rest = readStyle(bar, 'background-color')
		await stageMedia({ forced: true })
		const forced = readStyle(bar, 'background-color')
		expect(forced).not.toBe(rest)
		expect(readColorContrast(scroller, forced)).toBeGreaterThanOrEqual(3)
		await releaseMedia()
		const parsed = adoptSheet(styles)
		teardown.add(() => parsed.release())
		const fallback = flattenRules(parsed.sheet).find(
			({ selector, context }) =>
				selector === `.${SCROLL}` && context === '@supports not (animation-timeline: view())',
		)
		expect(fallback?.declarations).toEqual([
			{ property: 'display', value: 'none', important: false },
		])
		// Control: removing `not` from the supports rule hides the line in this browser too.
		const planted = adoptSheet(
			styles.replace(
				'@supports not (animation-timeline: view())',
				'@supports (animation-timeline: view())',
			),
		)
		teardown.add(() => planted.release())
		expect(readStyle(line, 'display')).toBe('none')
	})

	it('resets the sticky size to zero for children of every scroll container so sticky-below and progress-scroll start at its edge while an inner box keeps its own size', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const custom = adoptSheet('.vn-inner-sticky { --vn-sticky-size: 28px; }')
		teardown.add(() => custom.release())
		const root = document.documentElement
		const prior = root.style.getPropertyValue('--vn-sticky-size')
		teardown.add(() => root.style.setProperty('--vn-sticky-size', prior))
		root.style.setProperty('--vn-sticky-size', '60px')

		const scrollers = [
			'overflow-auto',
			'overflow-y-auto',
			'overflow-scroll',
			'overflow-y-scroll',
			'modal-body',
			'offcanvas-body',
		] as const
		for (const name of scrollers) {
			const fixture = render(
				`<div class="${name}" style="height: 200px; overflow-y: auto"><article style="height: 600px">${SCROLL_LINE}</article></div>`,
			)
			teardown.add(() => fixture.remove())
			const scroller = requireValue(fixture.firstElementChild)
			const article = requireValue(scroller.querySelector('article'))
			const line = requireValue(article.querySelector(`.${SCROLL}`))
			const bar = requireValue(line.querySelector('.progress-bar'))
			expect([name, readToken(article, '--vn-sticky-size')]).toStrictEqual([name, '0px'])
			expect([name, readStyle(line, 'top')]).toStrictEqual([name, '0px'])
			scroller.scrollTop = 0
			await waitForFrame()
			await waitForFrame()
			expect(
				(bar.getBoundingClientRect().width / line.getBoundingClientRect().width) * 100,
			).toBeLessThanOrEqual(1)
			scroller.scrollTop = scroller.scrollHeight - scroller.clientHeight
			await waitForFrame()
			await waitForFrame()
			expect(
				Math.abs(
					(bar.getBoundingClientRect().width / line.getBoundingClientRect().width) * 100 - 100,
				),
			).toBeLessThanOrEqual(1)
		}

		// A box inside a scroller that names its own sticky size keeps it.
		const inner = render(
			`<div class="overflow-y-auto" style="height: 200px"><article class="vn-inner-sticky" style="height: 600px">${SCROLL_LINE}</article></div>` +
				`<div class="overflow-y-auto" style="height: 200px"><article style="--vn-sticky-size: 36px; height: 600px">${SCROLL_LINE}</article></div>`,
		)
		teardown.add(() => inner.remove())
		const [classed, styled] = [...inner.querySelectorAll('article')]
		expect(readToken(requireValue(classed), '--vn-sticky-size')).toBe('28px')
		expect(readStyle(requireValue(classed?.querySelector(`.${SCROLL}`)), 'top')).toBe('28px')
		expect(readToken(requireValue(styled), '--vn-sticky-size')).toBe('36px')
		expect(readStyle(requireValue(styled?.querySelector(`.${SCROLL}`)), 'top')).toBe('36px')
	})

	it('keeps the sticky header of a table, a contents rail, and a drawer in their own places under a root sticky size', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await page.viewport(1280, 800)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const root = document.documentElement
		const prior = root.style.getPropertyValue('--vn-sticky-size')
		teardown.add(() => root.style.setProperty('--vn-sticky-size', prior))
		root.style.setProperty('--vn-sticky-size', '60px')

		const fixture = render(
			'<div class="table-responsive overflow-y-auto" style="height: 160px">' +
				'<table class="table table-sticky mb-0"><thead><tr><th>Port</th></tr></thead><tbody><tr><td style="height: 300px">Rotterdam</td></tr></tbody></table>' +
				'</div>' +
				'<div class="offcanvas-xl offcanvas-start sticky-xl-below" data-rail><div class="offcanvas-body"><nav>Sections</nav></div></div>' +
				'<div class="offcanvas offcanvas-start show" data-drawer><div class="offcanvas-body"><div class="sticky-below" data-drawer-bar>Filters</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const head = requireValue(fixture.querySelector('thead'))
		const rail = requireValue(fixture.querySelector('[data-rail]'))
		const nav = requireValue(rail.querySelector('nav'))
		const drawer = requireValue(fixture.querySelector('[data-drawer]'))
		const bar = requireValue(fixture.querySelector('[data-drawer-bar]'))
		expect(readStyle(head, 'top')).toBe('0px')
		expect(readStyle(rail, 'top')).toBe('60px')
		expect(readStyle(rail, 'max-height')).toBe('740px')
		expect(readToken(nav, '--vn-sticky-size')).toBe('0px')
		expect(readStyle(drawer, 'top')).toBe('0px')
		expect(readToken(bar, '--vn-sticky-size')).toBe('0px')
		expect(readStyle(bar, 'top')).toBe('0px')
	})
})
