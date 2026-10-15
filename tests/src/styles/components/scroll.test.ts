import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_scroll.scss?inline'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import {
	matchesColor,
	parseColor,
	parseCSSColor,
	readStyle,
	releaseMedia,
	releasePane,
	render,
	stageMedia,
	stagePane,
	waitForFrame,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readShotPixel } from '../../../setupBrowser.js'
import { adoptSheet, flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const EDGE = CLASS_NAMES.veneer.components.scroll.edge

// A tall blank block over the body color leaves the cue as the only paint in the band it covers.
const TALL = '<div style="block-size: 600px"></div>'
const SHORT = '<div style="block-size: 100px"></div>'
const FRAME = 'overflow-y-auto bg-body'
const BOX = 'style="block-size: 200px; inline-size: 300px"'

// The cue is 1.5rem, 24px at the root size the runner keeps, so a sample 4px inside the edge reads
// the gradient at about five sixths of its strength.
const INSET = 4 / 200

/** Names how one rendered band differs from the open middle of the same region. */
function classifyBand(band: readonly number[], middle: readonly number[]): string {
	const delta =
		band.slice(0, 3).reduce((sum, channel) => sum + channel, 0) -
		middle.slice(0, 3).reduce((sum, channel) => sum + channel, 0)
	return Math.abs(delta) < 12 ? 'none' : delta < 0 ? 'darker' : 'lighter'
}

describe('scroll components', () => {
	it('writes the scroll component partial in one components block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					contexts: flattenRules(adopted.sheet).map(({ selector, context }) => [selector, context]),
				}
			} finally {
				adopted.release()
			}
		})
		const contexts = [
			['.scroll-edge', ''],
			['.scroll-edge::before, .scroll-edge::after', ''],
			['.scroll-edge::before, .scroll-edge::after', '@media (prefers-reduced-motion: reduce)'],
			['.scroll-edge::before', ''],
			['.scroll-edge::after', ''],
			['.scroll-edge::before', '@container scroll-state(scrollable: block-start)'],
			['.scroll-edge::after', '@container scroll-state(scrollable: block-end)'],
			['.scroll-edge::before, .scroll-edge::after', '@media (forced-colors: active)'],
			['.scroll-edge::before', '@media (forced-colors: active)'],
			['.scroll-edge::after', '@media (forced-colors: active)'],
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'components', layer: undefined }],
				layers: ['components'],
				contexts,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				contexts,
			},
		])
	})

	it('shows the cue on the edge that still hides content and on neither edge of a region that fits, beside an unclassed control', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="${EDGE} ${FRAME}" ${BOX}>${TALL}</div>` +
				`<div class="${EDGE} ${FRAME}" ${BOX}>${SHORT}</div>` +
				`<div class="${FRAME}" ${BOX}>${TALL}</div>`,
		)
		teardown.add(() => fixture.remove())
		const [tall, short, control] = Array.from(
			fixture.querySelectorAll<HTMLElement>('.overflow-y-auto'),
		)
		const read = (region: HTMLElement | undefined): readonly string[] => [
			readStyle(requireValue(region), 'opacity', '::before'),
			readStyle(requireValue(region), 'opacity', '::after'),
		]
		await waitForCondition('end cue shows', () => read(tall)[1] === '1')
		const rest = read(tall)
		requireValue(tall).scrollTop = 50
		await waitForCondition('both cues show', () => read(tall)[0] === '1')
		const middle = read(tall)
		requireValue(tall).scrollTop = requireValue(tall).scrollHeight
		await waitForCondition('end cue hides', () => read(tall)[1] === '0')
		const end = read(tall)
		expect([rest, middle, end, read(short)]).toEqual([
			['0', '1'],
			['1', '1'],
			['1', '0'],
			['0', '0'],
		])
		// The control generates no pseudo-element, where the cue's own are generated boxes.
		expect(
			[tall, short, control].map((region) => readStyle(requireValue(region), 'content', '::after')),
		).toEqual(['""', '""', 'none'])
		requireValue(tall).classList.remove(EDGE)
		expect(readStyle(requireValue(tall), 'content', '::after')).toBe('none')
	})

	it('paints the cue over the hidden edge in light, dark, One Half light, and One Half dark, in a block and a wrapping flex row, beside a region that fits and an unclassed control', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		teardown.add(() => releasePane())
		await stagePane(900, 700)
		// The wrapping row puts a short column over a tall one, so its last line starts well inside the
		// frame and the end cue must still sit at the frame's bottom edge.
		const fixture = render(
			`<section class="d-flex flex-wrap"><div class="${EDGE} ${FRAME}" ${BOX}>${TALL}</div>` +
				`<div class="${EDGE} ${FRAME}" ${BOX}>${SHORT}</div>` +
				`<div class="${FRAME}" ${BOX}>${TALL}</div>` +
				`<div class="${EDGE} ${FRAME} row g-0 align-content-start" ${BOX}><div class="col-12" style="block-size: 40px"></div><div class="col-12" style="block-size: 400px"></div></div></section>`,
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const [tall, short, control, flexed] = Array.from(
			surface.querySelectorAll<HTMLElement>(':scope > div'),
		)
		const readings: unknown[] = []
		for (const pack of ['', 'one-half']) {
			surface.setAttribute('data-vn-theme', pack === '' ? 'default' : pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				requireValue(tall).scrollTop = 0
				await waitForCondition(
					'cue rests at the end edge',
					() =>
						readStyle(requireValue(tall), 'opacity', '::before') === '0' &&
						readStyle(requireValue(tall), 'opacity', '::after') === '1',
				)
				const middle = await readShotPixel(requireValue(tall), 0.5, 0.5)
				const rest = [
					classifyBand(await readShotPixel(requireValue(tall), 0.5, INSET), middle),
					classifyBand(await readShotPixel(requireValue(tall), 0.5, 1 - INSET), middle),
				]
				requireValue(tall).scrollTop = requireValue(tall).scrollHeight
				await waitForCondition(
					'cue moves to the start edge',
					() =>
						readStyle(requireValue(tall), 'opacity', '::before') === '1' &&
						readStyle(requireValue(tall), 'opacity', '::after') === '0',
				)
				const end = [
					classifyBand(await readShotPixel(requireValue(tall), 0.5, INSET), middle),
					classifyBand(await readShotPixel(requireValue(tall), 0.5, 1 - INSET), middle),
				]
				readings.push([
					pack,
					mode,
					rest,
					end,
					classifyBand(await readShotPixel(requireValue(short), 0.5, 1 - INSET), middle),
					classifyBand(await readShotPixel(requireValue(control), 0.5, 1 - INSET), middle),
					classifyBand(await readShotPixel(requireValue(flexed), 0.5, 1 - INSET), middle),
				])
			}
		}
		const cue = (mode: string) => (mode === 'light' ? 'darker' : 'lighter')
		expect(readings).toEqual(
			['', 'one-half'].flatMap((pack) =>
				['light', 'dark'].map((mode) => [
					pack,
					mode,
					['none', cue(mode)],
					[cue(mode), 'none'],
					'none',
					'none',
					cue(mode),
				]),
			),
		)
	})

	it('takes no room in a block, a flex column, and a flex row, beside a planted margin that does', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rows = '<div class="p-2">One</div><div class="p-2">Two</div><div class="p-2">Three</div>'
		const columns =
			'<div class="col-12">One</div><div class="col-12">Two</div><div class="col-12">Three</div>'
		const layouts = [
			['block', '', rows],
			['flex column', 'd-flex flex-column', rows],
			['flex row that wraps', 'row g-0 align-content-start', columns],
			['flex row that holds', 'row g-0 flex-nowrap', columns],
		] as const
		const read = (classes: string, markup: string): readonly unknown[] => {
			const fixture = render(
				`<div class="${classes} overflow-y-auto" ${BOX}>${markup}${TALL}</div>`,
			)
			try {
				const region = requireValue(fixture.firstElementChild)
				return [
					region.scrollHeight,
					region.scrollWidth,
					Array.from(region.children, (child) => {
						const box = child.getBoundingClientRect()
						return [box.top, box.left, box.width, box.height]
					}),
				]
			} finally {
				fixture.remove()
			}
		}
		const readings = layouts.map(([, classes, markup]) => [
			read(`${classes} ${EDGE}`, markup),
			read(classes, markup),
		])
		for (const [edged, bare] of readings) expect(edged).toEqual(bare)
		const author = adoptSheet(
			`.${EDGE}::before, .${EDGE}::after { margin-block: 0; margin-inline: 0 }`,
		)
		teardown.add(() => author.release())
		const planted = layouts.map(([, classes, markup]) => read(`${classes} ${EDGE}`, markup))
		for (const [index, reading] of planted.entries())
			expect(reading).not.toEqual(requireValue(readings[index])[1])
	})

	it('lets the pointer through the cue and stops at it once an author turns the pointer back on', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="${EDGE} ${FRAME} position-relative" ${BOX}>${TALL}<button type="button" class="position-absolute" style="inset-block-start: 180px; inset-inline-start: 8px">Open</button></div>`,
		)
		teardown.add(() => fixture.remove())
		const region = requireValue(fixture.firstElementChild)
		const button = requireValue(region.querySelector('button'))
		await waitForCondition('end cue shows', () => readStyle(region, 'opacity', '::after') === '1')
		const point = button.getBoundingClientRect()
		const [x, y] = [point.left + point.width / 2, point.top + point.height / 2]
		expect(document.elementFromPoint(x, y)).toBe(button)
		const author = adoptSheet(`.${EDGE}::after { pointer-events: auto }`)
		teardown.add(() => author.release())
		await waitForFrame()
		expect(document.elementFromPoint(x, y)).toBe(region)
	})

	it('shows the cue at once under reduced motion, where full motion declares the fade', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(`<div class="${EDGE} ${FRAME}" ${BOX}>${TALL}</div>`)
		teardown.add(() => fixture.remove())
		const region = requireValue(fixture.querySelector<HTMLElement>('.overflow-y-auto'))
		const readings: unknown[] = []
		for (const motion of [true, false]) {
			await stageMedia({ motion })
			region.scrollTop = 0
			await waitForCondition(
				'cue rests at the end edge',
				() =>
					readStyle(region, 'opacity', '::before') === '0' &&
					readStyle(region, 'opacity', '::after') === '1',
			)
			let first = '0'
			region.scrollTop = 50
			await waitForCondition('start cue shows', () => {
				first = readStyle(region, 'opacity', '::before')
				return first !== '0'
			})
			// Full motion fades through fractions, so only the reduced reading is exact.
			readings.push([
				motion,
				readStyle(region, 'transition-duration', '::before'),
				motion ? undefined : first,
			])
		}
		expect(readings).toEqual([
			[true, '0.15s', undefined],
			[false, '0s', '1'],
		])
	})

	it('paints the cue as a line in the text color under forced colors, where the gradient is dropped', async () => {
		teardown.add(() => releaseMedia())
		const dependency = adoptSheet(bootstrap)
		teardown.add(() => dependency.release())
		const control = partial.replace(/@media \(forced-colors: active\) \{[\s\S]*\}\s*\}\s*$/u, '}\n')
		expect(control).not.toBe(partial)
		const fixture = render(`<div class="${EDGE} ${FRAME}" ${BOX}>${TALL}</div>`)
		teardown.add(() => fixture.remove())
		const region = requireValue(fixture.querySelector<HTMLElement>('.overflow-y-auto'))
		const text = requireValue(parseCSSColor('CanvasText'))
		const readings: unknown[] = []
		for (const [forced, source] of [
			[false, partial],
			[true, control],
			[true, partial],
		] as const) {
			const adopted = adoptSheet(source)
			try {
				await stageMedia({ forced })
				await waitForCondition(
					'end cue shows',
					() => readStyle(region, 'opacity', '::after') === '1',
				)
				readings.push([
					matchesColor(
						requireValue(parseColor(readStyle(region, 'background-color', '::after'))),
						text,
					),
					readStyle(region, 'background-image', '::after') === 'none',
					readStyle(region, 'block-size', '::after'),
				])
			} finally {
				adopted.release()
			}
		}
		expect(readings).toEqual([
			[false, false, '24px'],
			[false, true, '24px'],
			[true, true, '2px'],
		])
	})
})
