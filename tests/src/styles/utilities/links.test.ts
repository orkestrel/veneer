import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/utilities/_links.scss?inline'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import {
	adoptSheet,
	blendColor,
	measureContrast,
	paintImage,
	parseCSSColor,
	readAccessibilityNode,
	readProtocolNode,
	readStyle,
	readToken,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('link utilities', () => {
	afterEach(() => teardown.destroy())

	it('names the four classes and the spoken text and writes the links utility partial in one utilities block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.utilities.link).toStrictEqual({
			underline: { dotted: 'link-underline-dotted', thick: 'link-underline-thick' },
			external: 'link-external',
			visited: 'link-visited',
		})
		expect(TOKEN_NAMES.veneer.link.external.text).toBe('--vn-link-external-text')
		const helpers = [
			'body-emphasis',
			'primary',
			'secondary',
			'success',
			'info',
			'warning',
			'danger',
			'light',
			'dark',
		]
			.map((key) => `[class~="link-${key}"]`)
			.join(', ')
		const control = partial.replace('@layer utilities', '@layer bootstrap')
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
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				selectors: [
					'.link-underline-dotted',
					'.link-underline-thick',
					'.link-external',
					'.link-external[target="_blank"]::after, .link-external [target="_blank"]::after',
					'.link-visited :visited',
					`.btn-link:is(${helpers}):where(:disabled, .disabled, [aria-disabled="true"], [aria-busy="true"]), :where(fieldset:disabled) .btn-link:is(${helpers}), .btn-check:disabled:not(:checked) + .btn-link:is(${helpers})`,
					`.btn-check:checked:disabled + .btn-link:is(${helpers})`,
					`:is(.btn-link:is(${helpers}):where(:disabled, .disabled, [aria-disabled="true"], [aria-busy="true"]), :where(fieldset:disabled) .btn-link:is(${helpers}), .btn-check:disabled + .btn-link:is(${helpers}))[class*="link-underline-opacity-"]`,
				],
			})),
		)
	})

	it('dots an underline and thickens one by the size of its text, together and beside the Bootstrap underline color, offset, and opacity, where a plain link keeps the line of the browser', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			[
				'',
				'link-underline-dotted',
				'link-underline-thick',
				'link-underline-dotted link-underline-thick',
				'link-underline-thick link-underline-warning link-underline-opacity-50 link-offset-3 fs-1',
			]
				.map((name) => `<a href="#gate" class="${name}">Gate 3</a>`)
				.join(' '),
		)
		teardown.add(() => fixture.remove())
		const links = [...fixture.querySelectorAll('a')]
		expect(
			links.map((link) =>
				['text-decoration-line', 'text-decoration-style'].map((name) => readStyle(link, name)),
			),
		).toStrictEqual([
			['underline', 'solid'],
			['underline', 'dotted'],
			['underline', 'solid'],
			['underline', 'dotted'],
			['underline', 'solid'],
		])
		const size = links.map((link) => Number.parseFloat(readStyle(link, 'font-size')))
		const thickness = links.map((link) => readStyle(link, 'text-decoration-thickness'))
		expect(thickness[0]).toBe('auto')
		expect(
			thickness
				.slice(1)
				.map((length, index) =>
					(Number.parseFloat(length) / requireValue(size[index + 1])).toFixed(4),
				),
		).toStrictEqual(['0.1250', '0.1875', '0.1875', '0.1875'])
		const colored = requireValue(links.at(-1))
		expect(readStyle(colored, 'text-decoration-color')).toBe('rgba(255, 193, 7, 0.5)')
		expect(readStyle(colored, 'text-underline-offset')).not.toBe('auto')
	})

	it('marks a link that opens a new tab with an arrow and says so, on one link and through the text around many, takes another text from its Veneer property, and marks no link that stays, beside a link with no class', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const token = TOKEN_NAMES.veneer.link.external.text
		const fixture = render(
			`<p><a class="link-external" href="https://customs.example/" target="_blank">Customs</a> <a class="link-external" href="#gate">Gate</a> <a href="https://port.example/" target="_blank">Port</a></p>` +
				`<p class="link-external"><a href="https://rail.example/" target="_blank">Rail</a> <a href="#dock">Dock</a></p>` +
				`<p class="link-external" lang="de"><a href="https://zoll.example/" target="_blank">Zoll</a></p>`,
		)
		teardown.add(() => fixture.remove())
		const german = requireValue(fixture.querySelector<HTMLElement>('[lang="de"]'))
		german.style.setProperty(token, "' (neuer Tab)'")
		const links = [...fixture.querySelectorAll('a')]
		const names = []
		for (const link of links) names.push((await readAccessibilityNode(link)).name)
		// The arrow stands in the box of the link and never in its name.
		expect(names.map((name) => name?.replaceAll('\u00a0', ' '))).toStrictEqual([
			'Customs (opens in a new tab)',
			'Gate',
			'Port',
			'Rail (opens in a new tab)',
			'Dock',
			'Zoll (neuer Tab)',
		])
		expect(
			links.map((link) => readStyle(link, 'content', '::after').includes('\u2197')),
		).toStrictEqual([true, false, false, true, false, true])
	})

	it.each(CONTRAST_LOOKS)(
		'dims an opened link of link-visited to the secondary color over the body surface at 4.5:1 or more while a script still reads the color of a fresh link, and leaves a fresh link and a list with no class alone, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			// A full block stands in for a letter, so the middle of the link is one flat color.
			const markup = '<a class="text-decoration-none" href="#manifest">\u2588\u2588\u2588</a>'
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3 fs-1"><p class="link-visited">${markup} ${markup}</p><p>${markup}</p></div>`,
			)
			teardown.add(() => fixture.remove())
			const surface = requireValue(fixture.firstElementChild)
			const links = [...fixture.querySelectorAll('a')]
			const [opened, fresh, outside] = links
			if (!opened || !fresh || !outside) throw new Error('Missing link')
			// The browser under test keeps no history, so the protocol marks a link as opened.
			teardown.add(async () => {
				await sendProtocol('CSS.disable')
			})
			await sendProtocol('DOM.enable')
			await sendProtocol('CSS.enable')
			for (const target of [outside, opened])
				await sendProtocol('CSS.forcePseudoState', {
					nodeId: await readProtocolNode(target),
					forcedPseudoClasses: ['visited'],
				})
			const body = requireValue(parseCSSColor(readToken(surface, '--bs-body-bg')))
			const ink = requireValue(parseCSSColor(readToken(surface, '--bs-body-color')))
			const dim = blendColor([ink[0], ink[1], ink[2], 0.75], body)
			const paints: string[] = []
			await waitForCondition(
				'the browser paints the opened link',
				async () => {
					paints.length = 0
					for (const link of links) {
						const shot = requireValue(
							await paintImage(await page.screenshot({ element: link, save: false })),
						)
						const { width, height } = shot.canvas
						paints.push(
							[
								...shot
									.getImageData(Math.round(width / 2), Math.round(height / 2), 1, 1)
									.data.slice(0, 3),
							].join(' '),
						)
					}
					return paints[0] !== paints[1]
				},
				{ budget: 5000 },
			)
			const painted = requireValue(paints[0]).split(' ').map(Number)
			for (const [index, channel] of painted.entries())
				expect(Math.abs(channel - requireValue(dim[index]))).toBeLessThanOrEqual(2)
			expect(measureContrast(dim, body)).toBeGreaterThanOrEqual(4.5)
			// Both the fresh link and the opened link outside the class keep the link color.
			expect(paints[2]).toBe(paints[1])
			expect(readStyle(opened, 'color')).toBe(readStyle(fresh, 'color'))
		},
	)
})
