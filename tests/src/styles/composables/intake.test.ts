import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/composables/_intake.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	matchesColor,
	measureContrast,
	parseColor,
	parseCSSColor,
	readBackdrop,
	readContrast,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	adoptSheet,
	readAtPlacement,
	readControlStyles,
	readPlacement,
} from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('intake composables', () => {
	it('places only attribute-scoped interaction chrome in composables', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toContainEqual({
			keyword: '@layer',
			name: 'composables',
			layer: undefined,
		})
		expect(
			readPlacement(adopted.sheet).every(
				({ layer, selector }) =>
					layer === 'composables' && selector.includes('[data-vn-intake][data-vn-over]'),
			),
		).toBe(true)
	})

	it('marks a projected file hover without moving the host or hiding the native input, in light and dark', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section class="bg-body text-body"><form class="border p-3" data-vn-intake="attachments"><label for="attachments">Attachments</label><input id="attachments" type="file" multiple></form><form data-vn-over><button>Unrelated action</button></form></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const host = requireValue(fixture.querySelector('[data-vn-intake]'))
		const input = requireValue(host.querySelector('input'))
		const outside = requireValue(fixture.querySelector('form[data-vn-over]'))
		for (const mode of ['light', 'dark']) {
			surface.setAttribute('data-bs-theme', mode)
			const bounds = host.getBoundingClientRect().toJSON()
			const native = readControlStyles(input)
			const unrelated = readControlStyles(outside)
			const rest = readStyle(host, 'background-color')
			host.setAttribute('data-vn-over', '')
			expect(
				matchesColor(
					readStyle(host, 'background-color'),
					readToken(host, '--bs-primary-bg-subtle'),
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(host, 'outline-color'),
					readToken(host, '--bs-primary-text-emphasis'),
				),
			).toBe(true)
			expect(readStyle(host, 'outline-style')).toBe('dashed')
			expect(readStyle(host, 'outline-width')).toBe('2px')
			expect(host.getBoundingClientRect().toJSON()).toEqual(bounds)
			expect(readControlStyles(input)).toEqual(native)
			expect(readStyle(input, 'display')).not.toBe('none')
			expect(readContrast(host)).toBeGreaterThanOrEqual(4.5)
			expect(
				measureContrast(
					requireValue(parseColor(readStyle(host, 'outline-color'))),
					requireValue(parseColor(readStyle(host, 'background-color'))),
				),
			).toBeGreaterThanOrEqual(3)
			expect(readControlStyles(outside)).toEqual(unrelated)
			host.removeAttribute('data-vn-over')
			expect(readStyle(host, 'background-color')).toBe(rest)
			expect(readStyle(host, 'outline-style')).toBe('none')
		}
	})

	it('shows the over tint through a translucent card header, where a background utility keeps its own tone, in light and dark', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section class="bg-body text-body"><div class="card" data-vn-intake="header"><div class="card-header">Add files</div><input id="header" type="file"></div><div class="card" data-vn-intake="utility"><div class="card-header bg-body-tertiary">Add files</div><input id="utility" type="file"></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const host = requireValue(fixture.querySelector('[data-vn-intake="header"]'))
		const header = requireValue(host.querySelector('.card-header'))
		const rival = requireValue(fixture.querySelector('[data-vn-intake="utility"]'))
		const kept = requireValue(rival.querySelector('.card-header'))
		for (const mode of ['light', 'dark']) {
			surface.setAttribute('data-bs-theme', mode)
			host.setAttribute('data-vn-over', '')
			rival.setAttribute('data-vn-over', '')
			const tint = readBackdrop(host, CANVAS_COLOR)
			expect(matchesColor(tint, readToken(host, '--bs-primary-bg-subtle'))).toBe(true)
			// A header that paints 3% of the body color over the tint is within a few channel steps of it,
			// and the utility header's own tone, the control, is far from it, in the same mode.
			const through = readBackdrop(header, CANVAS_COLOR)
			const own = readBackdrop(kept, CANVAS_COLOR)
			expect(
				Math.max(
					...tint
						.slice(0, 3)
						.map((channel, index) => Math.abs(channel - requireValue(through[index]))),
				),
			).toBeLessThanOrEqual(8)
			expect(
				Math.max(
					...tint.slice(0, 3).map((channel, index) => Math.abs(channel - requireValue(own[index]))),
				),
			).toBeGreaterThan(8)
		}
	})

	it('keeps the hover outline under forced colors while a box-shadow control disappears', async () => {
		teardown.add(() => releaseMedia())
		const dependency = adoptSheet(bootstrap)
		teardown.add(() => dependency.release())
		const control = partial.replace(
			/outline:([^;]+);/u,
			'box-shadow: 0 0 0 2px var(--bs-primary-text-emphasis);',
		)
		expect(control).not.toBe(partial)
		const changed = adoptSheet(control)
		teardown.add(() => changed.release())
		const fixture = render('<form data-vn-intake data-vn-over><input type="file"></form>')
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.firstElementChild)
		await stageMedia({ forced: true })
		expect(readStyle(host, 'box-shadow')).toBe('none')
		expect(readStyle(host, 'outline-style')).toBe('none')
		changed.release()
		const correct = adoptSheet(styles)
		teardown.add(() => correct.release())
		expect(readStyle(host, 'outline-style')).toBe('dashed')
		expect(readStyle(host, 'outline-width')).toBe('2px')
		expect(parseColor(readStyle(host, 'outline-color'))).toEqual(parseCSSColor('Highlight'))
	})
})
