import sheet from '../../../../dist/src/styles/themes/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import { readToken, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import bootstrap from '../../../fixtures/styles/bootstrap.scss?inline'
import pack from '../../../fixtures/styles/pack.scss?inline'
import other from '../../../fixtures/styles/other.scss?inline'
import early from '../../../fixtures/styles/early.scss?inline'
import { LAYER_ORDER, LAYER_STATEMENT } from '../../../setup.js'
import {
	adoptSheet,
	flattenRules,
	readLayerNames,
	readPlacement,
	scanSheetRules,
} from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('theme packs', () => {
	it('ships the shared order with only theme blocks and no fabricated defaults', () => {
		expect(sheet.trimStart().startsWith(LAYER_STATEMENT)).toBe(true)
		expect(styles.trimStart().startsWith(LAYER_STATEMENT)).toBe(true)
		expect(styles).not.toContain('data-vn-theme')
		const adopted = adoptSheet(sheet)
		teardown.add(() => adopted.release())
		expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
		expect(readLayerNames(adopted.sheet)).toEqual([...LAYER_ORDER, 'theme'])
		expect(
			scanSheetRules(adopted.sheet)
				.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
				.map(({ rule }) => rule.cssText.split('{')[0]?.trim()),
		).toEqual(['@layer theme'])
		expect(flattenRules(adopted.sheet)).toEqual([])
		expect(sheet).toMatch(/data-vn-theme=['"]?default/u)
		expect(sheet).not.toContain(':root')
	})

	it.each([false, true])(
		'resolves light, dark, and nested light islands (pack first: %s)',
		(first) => {
			for (const text of first ? [sheet, pack, bootstrap] : [bootstrap, sheet, pack]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`
			<div data-vn-theme="fixture">
				<div data-bs-theme="dark"><div data-bs-theme="light"></div></div>
			</div>
		`)
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.querySelector('[data-vn-theme]'))
			const dark = requireValue(root.querySelector('[data-bs-theme="dark"]'))
			const light = requireValue(dark.querySelector('[data-bs-theme="light"]'))
			expect(readToken(root, '--bs-body-bg')).toBe('#f0f0f0')
			expect(readToken(root, '--vn-probe')).toBe('light')
			expect(readToken(dark, '--bs-body-bg')).toBe('#101010')
			expect(readToken(dark, '--vn-probe')).toBe('dark')
			expect(readToken(light, '--bs-body-bg')).toBe('#f0f0f0')
			expect(readToken(light, '--vn-probe')).toBe('light')
		},
	)

	it.each([false, true])(
		'beats Bootstrap on a dark pack root by layer (pack first: %s)',
		(first) => {
			for (const text of first ? [sheet, pack, bootstrap] : [bootstrap, sheet, pack]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render('<div data-vn-theme="fixture" data-bs-theme="dark"></div>')
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			expect(readToken(root, '--bs-body-bg')).toBe('#101010')
			expect(readToken(root, '--vn-probe')).toBe('dark')
		},
	)

	it.each([false, true])(
		'requires dark on the pack root inside a dark ancestor (pack first: %s)',
		(first) => {
			for (const text of first ? [sheet, pack, bootstrap] : [bootstrap, sheet, pack]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`
				<div data-bs-theme="dark">
					<div data-vn-theme="fixture"><span></span></div>
					<div data-vn-theme="fixture" data-bs-theme="dark"><span></span></div>
				</div>
			`)
			teardown.add(() => fixture.remove())
			const light = requireValue(fixture.querySelector('[data-vn-theme]:not([data-bs-theme])'))
			const dark = requireValue(fixture.querySelector('[data-vn-theme][data-bs-theme="dark"]'))
			expect(readToken(light, '--vn-probe')).toBe('light')
			expect(readToken(requireValue(light.querySelector('span')), '--vn-probe')).toBe('light')
			expect(readToken(dark, '--vn-probe')).toBe('dark')
			expect(readToken(requireValue(dark.querySelector('span')), '--vn-probe')).toBe('dark')
		},
	)

	it.each([false, true])('requires a pack opt-in (pack first: %s)', (first) => {
		for (const text of first ? [sheet, pack, bootstrap] : [bootstrap, sheet, pack]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render('<div data-bs-theme="dark"></div>')
		teardown.add(() => fixture.remove())
		const outside = requireValue(fixture.firstElementChild)
		expect(readToken(outside, '--bs-body-bg')).toBe('#212529')
		expect(readToken(outside, '--vn-probe')).toBe('')
	})

	it.each([false, true])(
		'stops selectors at a nested pack but keeps inheritance (pack first: %s)',
		(first) => {
			for (const text of first
				? [sheet, pack, other, bootstrap]
				: [bootstrap, sheet, pack, other]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(`
			<div data-vn-theme="fixture" data-bs-theme="dark">
				<div data-vn-theme="other"><div data-bs-theme="dark"></div></div>
			</div>
		`)
			teardown.add(() => fixture.remove())
			const nested = requireValue(fixture.querySelector('[data-vn-theme="other"]'))
			expect(readToken(nested, '--vn-probe')).toBe('other')
			// The lower boundary stops selectors, not inherited values omitted by the inner pack.
			expect(readToken(nested, '--bs-body-bg')).toBe('#101010')
			const dark = requireValue(nested.firstElementChild)
			expect(readToken(dark, '--vn-probe')).toBe('other')
			// Bootstrap declares this token on the child; the outer pack must not reach it.
			expect(readToken(dark, '--bs-body-bg')).toBe('#212529')
		},
	)

	it.each([false, true])(
		'loses to Bootstrap when the pack uses reset (pack first: %s)',
		(first) => {
			for (const text of first ? [sheet, early, bootstrap] : [bootstrap, sheet, early]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render('<div data-vn-theme="fixture" data-bs-theme="dark"></div>')
			teardown.add(() => fixture.remove())
			const root = requireValue(fixture.firstElementChild)
			expect(readToken(root, '--bs-body-bg')).toBe('#212529')
			expect(readToken(root, '--vn-probe')).toBe('dark')
		},
	)

	it('keeps the control declarations equal while changing their layer', () => {
		const adopted = adoptSheet(pack)
		teardown.add(() => adopted.release())
		const control = adoptSheet(early)
		teardown.add(() => control.release())
		expect(flattenRules(adopted.sheet)).toEqual(flattenRules(control.sheet))
		expect(readPlacement(adopted.sheet).map(({ layer }) => layer)).toEqual([
			'theme',
			'theme',
			'theme',
			'theme',
		])
		expect(readPlacement(control.sheet).map(({ layer }) => layer)).toEqual([
			'reset',
			'reset',
			'reset',
			'reset',
		])
	})
})
