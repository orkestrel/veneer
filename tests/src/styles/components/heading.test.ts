import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_heading.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	extractSelectors,
	readAtPlacement,
	readDeclarations,
	readPlacement,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()
const LEVELS = [1, 2, 3, 4, 5, 6] as const
const NAMES = LEVELS.map((level) => TOKEN_NAMES.veneer.heading[level].size)

describe('heading components', () => {
	afterEach(() => teardown.destroy())

	it('names the six sizes and writes the heading partial in one theme block and one components block, beside a planted bootstrap control', () => {
		expect(NAMES).toStrictEqual(LEVELS.map((level) => `--vn-heading-${level}-size`))
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: ['theme', name].map((layer) => ({
					keyword: '@layer',
					name: layer,
					layer: undefined,
				})),
				layers: ['theme', name],
			})),
		)
	})

	it('leaves every heading at the size of Bootstrap at every width under the default pack, with each class of Bootstrap that sizes a heading', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		const base = adoptSheet(bootstrap)
		teardown.add(() => base.release())
		// Every class that gives an element a font size of its own in Bootstrap, alone and not as important.
		const sized = [
			...new Set(
				scanSheetRules(base.sheet).flatMap(({ rule }) =>
					rule instanceof CSSStyleRule &&
					readDeclarations(rule.style).some(
						({ property, important }) => property === 'font-size' && !important,
					)
						? extractSelectors(rule.selectorText)
								.filter((complex) => /^\.[\w-]+$/u.test(complex) && !/^\.h[1-6]$/u.test(complex))
								.map((complex) => complex.slice(1))
						: [],
				),
			),
		]
		expect(sized).toEqual(
			expect.arrayContaining(['lead', 'small', 'display-6', 'popover-header', 'navbar-brand']),
		)
		const classes = ['', ...LEVELS.map((level) => `h${level}`), ...sized]
		const fixture = render(
			LEVELS.flatMap((level) =>
				[...classes, ...sized.map((name) => `h${level} ${name}`)].map(
					(name) =>
						`<h${level} class="${name}">Berth</h${level}><p class="h${level} ${name}">Berth</p>`,
				),
			).join(''),
		)
		teardown.add(() => fixture.remove())
		for (const width of [390, 1199, 1200, 1600]) {
			await page.viewport(width, 800)
			const [stock, added] = ['', styles + themes].map((text) => {
				const adopted = adoptSheet(text)
				try {
					return [...fixture.children].map(
						(heading) =>
							`${width} ${heading.localName} ${heading.className}: ${readStyle(heading, 'font-size')}`,
					)
				} finally {
					adopted.release()
				}
			})
			expect(added).toStrictEqual(stock)
		}
	})

	it('reads each size from its token, so a pack moves a heading and its class, and leaves the others and a sized heading alone', () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const pack = adoptSheet(
			`@layer theme { @scope ([data-vn-theme='planted']) { :scope { ${LEVELS.map((level) => `--vn-heading-${level}-size: ${20 + level}px`).join('; ')} } } }`,
		)
		teardown.add(() => pack.release())
		const markup = LEVELS.map(
			(level) =>
				`<h${level}>Berth</h${level}><p class="h${level}">Berth</p><h${level} class="lead">Berth</h${level}>`,
		).join('')
		const fixture = render(`<div>${markup}</div><div data-vn-theme="planted">${markup}</div>`)
		teardown.add(() => fixture.remove())
		const [stock, moved] = [...fixture.children].map((region) =>
			[...region.children].map((heading) => readStyle(heading, 'font-size')),
		)
		expect(requireValue(moved)).toStrictEqual(
			LEVELS.flatMap((level) => [`${20 + level}px`, `${20 + level}px`, '20px']),
		)
		expect(requireValue(stock).slice(-6)).toStrictEqual([
			'20px',
			'20px',
			'20px',
			'16px',
			'16px',
			'20px',
		])
	})
})
