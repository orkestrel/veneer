import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_stuck.scss?inline'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	readShotPixel,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS, waitForPaint } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('stuck components', () => {
	afterEach(() => teardown.destroy())

	it('names the class and writes the stuck component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.sticky.raised).toBe('sticky-raised')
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
				selectors: ['.sticky-raised', '.sticky-raised::before'],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'raises the one heading that is stuck onto the tertiary surface over a bottom border, returns it at rest, and holds its box, beside a heading with no class, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const day = '<p style="block-size: 200px" class="mb-0"></p>'
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body overflow-auto" style="block-size: 150px">${[
					'sticky-raised',
					'sticky-raised',
					'',
				]
					.map(
						(name) =>
							`<section><h3 class="sticky-top bg-body h6 px-3 py-2 mb-0 ${name}">Gate</h3>${day}</section>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const region = requireValue(fixture.firstElementChild)
			const headings = [...fixture.querySelectorAll('h3')]
			const [first, second, plain] = headings
			if (!first || !second || !plain) throw new Error('Missing heading')
			const heights = headings.map((heading) => heading.getBoundingClientRect().height)
			const step = first.getBoundingClientRect().height + 200
			for (const [scroll, stuck] of [
				[0, []],
				[60, [first]],
				[step + 60, [second]],
				[0, []],
			] as const) {
				region.scrollTop = scroll
				await waitForPaint()
				// A heading pushed out over the top edge stays stuck there, where no reader sees it.
				const top = region.getBoundingClientRect().top
				const seen = headings.filter((heading) => heading.getBoundingClientRect().bottom > top)
				await waitForCondition(`the headings in view follow a scroll of ${scroll} px`, () =>
					seen.every(
						(heading) =>
							(readStyle(heading, 'content', '::before') === '""') ===
							stuck.some((entry) => entry === heading),
					),
				)
				for (const heading of stuck) {
					expect(
						matchesColor(
							await readShotPixel(heading, 0.9, 0.5),
							readToken(region, '--bs-tertiary-bg'),
						),
					).toBe(true)
					expect(readStyle(heading, 'border-bottom-width', '::before')).toBe('1px')
					expect(
						matchesColor(
							readStyle(heading, 'border-bottom-color', '::before'),
							readToken(region, '--bs-border-color'),
						),
					).toBe(true)
				}
				expect(headings.map((heading) => heading.getBoundingClientRect().height)).toStrictEqual(
					heights,
				)
			}
			region.scrollTop = 2 * step + 60
			await waitForPaint()
			expect(readStyle(plain, 'content', '::before')).toBe('none')
		},
	)
})
