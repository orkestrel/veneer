import sheet from '../../../../dist/src/styles/themes/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import bootstrapSheet from '../../../../dist/src/bootstrap/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import { readStyle, readToken, render, matchesColor } from '@orkestrel/test/browser'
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
		expect(readLayerNames(adopted.sheet)).toEqual([...LAYER_ORDER, 'theme', 'theme', 'theme'])
		expect(
			scanSheetRules(adopted.sheet)
				.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
				.map(({ rule }) => rule.cssText.split('{')[0]?.trim()),
		).toEqual(['@layer theme', '@layer theme', '@layer theme'])
		const painted = new Set([
			'color',
			'background-color',
			'border-color',
			'border-top-color',
			'border-right-color',
			'border-bottom-color',
			'border-left-color',
			'box-shadow',
		])
		for (const rule of flattenRules(adopted.sheet)) {
			for (const declaration of rule.declarations) {
				if (painted.has(declaration.property) && declaration.value !== '') {
					const ink =
						declaration.value === '#000' ||
						declaration.value === '#fff' ||
						declaration.value === 'black' ||
						declaration.value === 'white' ||
						declaration.value === 'rgb(0, 0, 0)' ||
						declaration.value === 'rgb(255, 255, 255)'
					expect(
						declaration.value.includes('var(--bs-') || declaration.value === 'transparent' || ink,
						`${declaration.property}: ${declaration.value}`,
					).toBe(true)
				} else if (!painted.has(declaration.property)) {
					expect(
						declaration.property === 'color-scheme' || declaration.property.startsWith('--bs-'),
						declaration.property,
					).toBe(true)
				}
			}
		}
		expect(sheet).toMatch(/data-vn-theme=['"]?default/u)
		expect(sheet).toMatch(/data-vn-theme=['"]?one-half-light/u)
		expect(sheet).toMatch(/data-vn-theme=['"]?one-half-dark/u)
		expect(sheet).not.toContain(':root')
	})

	it('applies One Half Light and One Half Dark from the published palette', () => {
		const veneer = adoptSheet(styles)
		teardown.add(() => veneer.release())
		const adopted = adoptSheet(sheet)
		teardown.add(() => adopted.release())
		const fixture = render(`
			<div data-vn-theme="default">
				<button class="btn btn-primary" type="button">Primary</button>
			</div>
			<div data-vn-theme="one-half-light">
				<button class="btn btn-primary" type="button">Primary</button>
				<button class="btn btn-success" type="button">Success</button>
				<button class="btn btn-danger" type="button">Danger</button>
				<div class="alert alert-danger">Declined</div>
			</div>
			<div data-vn-theme="one-half-light" data-bs-theme="dark"></div>
			<div data-vn-theme="one-half-dark">
				<button class="btn btn-primary" type="button">Primary</button>
				<button class="btn btn-success" type="button">Success</button>
				<button class="btn btn-danger" type="button">Danger</button>
				<div class="alert alert-danger">Declined</div>
			</div>
			<div data-vn-theme="one-half-dark" data-bs-theme="light"></div>
		`)
		teardown.add(() => fixture.remove())
		const plain = requireValue(fixture.querySelector('[data-vn-theme="default"]'))
		const light = requireValue(
			fixture.querySelector('[data-vn-theme="one-half-light"]:not([data-bs-theme])'),
		)
		const lightOnDark = requireValue(
			fixture.querySelector('[data-vn-theme="one-half-light"][data-bs-theme="dark"]'),
		)
		const dark = requireValue(
			fixture.querySelector('[data-vn-theme="one-half-dark"]:not([data-bs-theme])'),
		)
		const darkOnLight = requireValue(
			fixture.querySelector('[data-vn-theme="one-half-dark"][data-bs-theme="light"]'),
		)
		expect(readToken(plain, '--bs-body-bg')).toBe('')
		expect(readToken(light, '--bs-body-bg')).toBe('#fafafa')
		expect(readToken(light, '--bs-body-color')).toBe('#383a42')
		expect(readToken(light, '--bs-primary')).toBe('#0184bc')
		expect(readToken(light, '--bs-success')).toBe('#50a14f')
		expect(readToken(light, '--bs-info')).toBe('#0997b3')
		expect(readToken(light, '--bs-warning')).toBe('#c18401')
		expect(readToken(light, '--bs-danger')).toBe('#e45649')
		expect(readToken(light, '--bs-code-color')).toBe('#a626a4')
		expect(readToken(light, '--bs-secondary')).toBe('#a0a1a7')
		expect(readToken(light, '--bs-primary-rgb')).toBe('1, 132, 188')
		expect(readToken(lightOnDark, '--bs-body-bg')).toBe('#fafafa')
		expect(readStyle(light, 'color-scheme')).toBe('light')
		expect(readToken(dark, '--bs-body-bg')).toBe('#282c34')
		expect(readToken(dark, '--bs-body-color')).toBe('#dcdfe4')
		expect(readToken(dark, '--bs-primary')).toBe('#61afef')
		expect(readToken(dark, '--bs-success')).toBe('#98c379')
		expect(readToken(dark, '--bs-info')).toBe('#56b6c2')
		expect(readToken(dark, '--bs-warning')).toBe('#e5c07b')
		expect(readToken(dark, '--bs-danger')).toBe('#e06c75')
		expect(readToken(dark, '--bs-code-color')).toBe('#c678dd')
		expect(readToken(dark, '--bs-border-color')).toBe('#474e5d')
		expect(readToken(dark, '--bs-primary-rgb')).toBe('97, 175, 239')
		expect(readToken(darkOnLight, '--bs-body-bg')).toBe('#282c34')
		expect(readStyle(dark, 'color-scheme')).toBe('dark')
		const compiled = adoptSheet(bootstrapSheet)
		teardown.add(() => compiled.release())
		const control = requireValue(plain.querySelector('.btn-primary'))
		const lightPrimary = requireValue(light.querySelector('.btn-primary'))
		const lightSuccess = requireValue(light.querySelector('.btn-success'))
		const lightDanger = requireValue(light.querySelector('.btn-danger'))
		const lightAlert = requireValue(light.querySelector('.alert-danger'))
		const darkPrimary = requireValue(dark.querySelector('.btn-primary'))
		const darkSuccess = requireValue(dark.querySelector('.btn-success'))
		const darkDanger = requireValue(dark.querySelector('.btn-danger'))
		const darkAlert = requireValue(dark.querySelector('.alert-danger'))
		expect(readToken(control, '--bs-btn-bg')).toBe('#0d6efd')
		expect(matchesColor(readStyle(lightPrimary, 'background-color'), '#0184bc')).toBe(true)
		expect(matchesColor(readStyle(lightSuccess, 'background-color'), '#50a14f')).toBe(true)
		expect(matchesColor(readStyle(lightDanger, 'background-color'), '#e45649')).toBe(true)
		expect(matchesColor(readStyle(lightAlert, 'background-color'), '#f6d9d7')).toBe(true)
		expect(matchesColor(readStyle(darkPrimary, 'background-color'), '#61afef')).toBe(true)
		expect(matchesColor(readStyle(darkSuccess, 'background-color'), '#98c379')).toBe(true)
		expect(matchesColor(readStyle(darkDanger, 'background-color'), '#e06c75')).toBe(true)
		expect(matchesColor(readStyle(darkAlert, 'background-color'), '#4d3941')).toBe(true)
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
