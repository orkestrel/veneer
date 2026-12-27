import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/elements/_target.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	readContrast,
	readStyle,
	readToken,
	render,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readDeclarations, scanSheetRules } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('element-local landing marks', () => {
	afterEach(() => {
		history.replaceState(null, '', location.pathname + location.search)
		return teardown.destroy()
	})

	it('writes the target partial in one elements block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer elements', '@layer bootstrap')
		expect(control).not.toBe(partial)
		for (const [text, layer] of [
			[partial, 'elements'],
			[control, 'bootstrap'],
		] as const) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
			expect(readAtPlacement(adopted.sheet)).toEqual([
				{ keyword: '@layer', name: layer, layer: undefined },
			])
			expect(
				scanSheetRules(adopted.sheet).flatMap(({ rule }) =>
					rule instanceof CSSStyleRule ? [[rule.selectorText, readDeclarations(rule.style)]] : [],
				),
			).toEqual([
				[
					':where(p, li, dt, dd, blockquote):where(:target)',
					[{ property: 'background-color', value: 'var(--bs-secondary-bg)', important: false }],
				],
				[
					'::target-text',
					[
						{ property: 'color', value: 'var(--bs-highlight-color)', important: false },
						{ property: 'background-color', value: 'var(--bs-highlight-bg)', important: false },
					],
				],
			])
			adopted.release()
		}
	})

	it.each([
		['default', 'light'],
		['default', 'dark'],
		['onehalf', 'light'],
		['onehalf', 'dark'],
	] as const)(
		'tints the passage an address lands on, keeps its text and a landed phrase over 4.5:1, and leaves a heading and a section bare, in the %s pack in %s',
		(pack, mode) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div class="bg-body text-body" data-vn-theme="${pack}" data-bs-theme="${mode}"><section id="land-section"><h2 id="land-heading">Seals</h2><p id="land-passage">The seal is broken.</p><ul><li id="land-item">Bay seven</li></ul></section></div>`,
			)
			teardown.add(() => fixture.remove())
			const scope = requireValue(fixture.firstElementChild)
			const readings = ['land-passage', 'land-item', 'land-heading', 'land-section'].map((id) => {
				const element = requireValue(document.getElementById(id))
				const rest = readStyle(element, 'background-color')
				location.hash = `#${id}`
				expect(document.querySelector(':target')).toBe(element)
				const landed = readStyle(element, 'background-color')
				return [
					matchesColor(landed, readToken(scope, '--bs-secondary-bg')),
					landed === rest,
					readContrast(element) >= 4.5,
				]
			})
			expect(readings).toEqual([
				[true, false, true],
				[true, false, true],
				[false, true, true],
				[false, true, true],
			])
			const phrase = render(
				'<span style="color: var(--bs-highlight-color); background-color: var(--bs-highlight-bg)">seal</span>',
			)
			scope.append(phrase)
			expect(readContrast(requireValue(phrase.firstElementChild))).toBeGreaterThanOrEqual(4.5)
		},
	)
})
