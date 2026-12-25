import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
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
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAMES = CLASS_NAMES.veneer.components.progress.ring
// One ring for each value, then the same ring as a half circle: its viewBox ends at the diameter, and a
// quarter turn back starts its bar at the left end.
const RINGS = [0, 25, 62, 100].map(
	(value) =>
		`<svg class="progress-ring text-primary" viewBox="0 0 100 100" width="200" aria-hidden="true"><circle cx="50" cy="50" r="45" pathLength="100"></circle><circle class="progress-ring-bar" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="${value} 100"></circle></svg>`,
)
const GAUGE =
	'<svg class="progress-ring text-primary" viewBox="0 0 100 50" width="200" aria-hidden="true"><circle cx="50" cy="50" r="45" pathLength="100"></circle><g transform="rotate(-90 50 50)"><circle class="progress-ring-bar" cx="50" cy="50" r="45" pathLength="200" stroke-dasharray="75 200"></circle></g></svg>'

describe('progress components', () => {
	afterEach(() => teardown.destroy())

	it('names the ring and its bar and writes the progress component partial in one components block, beside a planted bootstrap control', () => {
		expect(NAMES).toStrictEqual({ bar: 'progress-ring-bar', base: 'progress-ring' })
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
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
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				selectors: ['.progress-ring', '.progress-ring-bar'],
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
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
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
})
