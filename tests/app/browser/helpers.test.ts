import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { BREAKPOINTS } from '../../../app/browser/constants.js'
import {
	buildElement,
	collectFamilies,
	collectMatrix,
	collectNames,
	describeState,
	matchOwner,
	parseUtility,
	renderPattern,
	selectSurface,
} from '../../../app/browser/helpers.js'
import { collectLeaves } from '../../setup.js'

describe('collectNames', () => {
	it('reads every registry leaf in the order a second walk reads them', () => {
		const names = collectNames(CLASS_NAMES.bootstrap)
		expect(names).toHaveLength(2025)
		expect(names).toStrictEqual(collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name))
		expect(
			collectNames({ ...CLASS_NAMES.bootstrap, planted: { base: 'veneer-extra' } }),
		).toHaveLength(2026)
	})

	it('reads a lone name, an empty group, and nested groups in key order', () => {
		expect(collectNames('btn')).toStrictEqual(['btn'])
		expect(collectNames({})).toStrictEqual([])
		expect(collectNames({ b: { base: 'b', x: 'b-x' }, a: 'a' })).toStrictEqual(['b', 'b-x', 'a'])
	})

	it('refuses a node that is neither a name nor a group', () => {
		expect(() => collectNames({ count: 3 })).toThrow(
			'A registry node is neither a class name nor a group',
		)
		expect(() => collectNames(null)).toThrow('A registry node is neither a class name nor a group')
	})
})

describe('matchOwner', () => {
	const owners = [
		{ prefix: 'btn-check', section: 'checks-radios' },
		{ prefix: 'btn', section: 'buttons' },
		{ prefix: 'nav', section: 'navs-tabs' },
	]

	it('lets a narrower prefix listed first win over the broader one', () => {
		expect(matchOwner('btn-check', owners)?.section).toBe('checks-radios')
		expect(matchOwner('btn', owners)?.section).toBe('buttons')
		expect(matchOwner('btn-primary', owners)?.section).toBe('buttons')
		expect(matchOwner('btn-check', [...owners].reverse())?.section).toBe('buttons')
	})

	it('matches the prefix itself or the prefix before a hyphen, and nothing else', () => {
		expect(matchOwner('nav-link', owners)?.section).toBe('navs-tabs')
		expect(matchOwner('navbar', owners)).toBeUndefined()
		expect(matchOwner('btnx', owners)).toBeUndefined()
		expect(matchOwner('', owners)).toBeUndefined()
		expect(matchOwner('btn', [])).toBeUndefined()
	})

	it('lets a row with values own only those values, at any infix', () => {
		const widths = { prefix: 'border', section: 'borders', values: ['1', '2'] }
		const sides = { prefix: 'border', section: 'borders', values: ['', 'top', 'top-0'] }
		const colors = { prefix: 'border', section: 'utilities' }
		const rows = [widths, sides, colors]
		expect(
			['border-1', 'border-2', 'border', 'border-top', 'border-top-0', 'border-primary'].map(
				(name) => matchOwner(name, rows),
			),
		).toStrictEqual([widths, widths, sides, sides, sides, colors])
		const alignment = { prefix: 'text', section: 'text', values: ['center'] }
		expect(matchOwner('text-md-center', [alignment])).toBe(alignment)
		expect(matchOwner('text-center', [alignment])).toBe(alignment)
		expect(matchOwner('text-centered', [alignment])).toBeUndefined()
		expect(matchOwner('text-md-end', [alignment])).toBeUndefined()
		expect(matchOwner('border-3', [widths])).toBeUndefined()
	})
})

describe('selectSurface', () => {
	it('puts a fixed white or light token on a dark surface and a black or dark one on a light surface', () => {
		expect(
			['text-white', 'text-white-50', 'text-light', 'border-white', 'link-underline-light'].map(
				selectSurface,
			),
		).toStrictEqual(['dark', 'dark', 'dark', 'dark', 'dark'])
		expect(
			['text-black', 'text-black-50', 'text-dark', 'border-black', 'link-underline-dark'].map(
				selectSurface,
			),
		).toStrictEqual(['light', 'light', 'light', 'light', 'light'])
	})

	it('leaves adaptive and colored tokens on the page surface', () => {
		expect(
			[
				'text-light-emphasis',
				'border-dark-subtle',
				'text-primary',
				'text-body',
				'border',
				'text-bg-dark',
				'lightbox',
			].map(selectSurface),
		).toStrictEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined])
	})
})

describe('parseUtility', () => {
	it('reads an infix that another segment follows as the column', () => {
		expect(parseUtility('d-md-none', 'd', [])).toStrictEqual({ breakpoint: 'md', value: 'none' })
		expect(parseUtility('d-print-none', 'd', [])).toStrictEqual({
			breakpoint: 'print',
			value: 'none',
		})
		expect(parseUtility('flex-lg-wrap-reverse', 'flex', [])).toStrictEqual({
			breakpoint: 'lg',
			value: 'wrap-reverse',
		})
	})

	it('reads a trailing infix as a value unless the family names that infix with a value', () => {
		expect(parseUtility('shadow-sm', 'shadow', ['shadow', 'shadow-sm', 'shadow-lg'])).toStrictEqual(
			{ breakpoint: undefined, value: 'sm' },
		)
		expect(parseUtility('col-sm', 'col', ['col', 'col-sm', 'col-sm-6'])).toStrictEqual({
			breakpoint: 'sm',
			value: '',
		})
		expect(parseUtility('col-sm', 'col', ['col', 'col-sm', 'col-md-6'])).toStrictEqual({
			breakpoint: undefined,
			value: 'sm',
		})
	})

	it('reads the prefix itself as the empty base value and refuses a name outside the family', () => {
		expect(parseUtility('row', 'row', [])).toStrictEqual({ breakpoint: undefined, value: '' })
		expect(parseUtility('bg-body-tertiary', 'bg', [])).toStrictEqual({
			breakpoint: undefined,
			value: 'body-tertiary',
		})
		expect(parseUtility('btn-check', 'btn-close', [])).toBeUndefined()
		expect(parseUtility('dropdown', 'd', [])).toBeUndefined()
	})
})

describe('describeState', () => {
	it('names the face by its button label and the color mode by its value', () => {
		expect(describeState('bootstrap', 'light')).toBe('Bootstrap only, light color mode')
		expect(describeState('bootstrap', 'dark')).toBe('Bootstrap only, dark color mode')
		expect(describeState('unexcluded', 'light')).toBe(
			'Tailwind without the layer, light color mode',
		)
		expect(describeState('unexcluded', 'dark')).toBe('Tailwind without the layer, dark color mode')
		expect(describeState('tailwindcss', 'light')).toBe('Tailwind with the layer, light color mode')
		expect(describeState('tailwindcss', 'dark')).toBe('Tailwind with the layer, dark color mode')
	})
})

describe('collectFamilies', () => {
	it('keeps every row in order, gives each name to its first match, and drops unmatched names', () => {
		const broad = { prefix: 'btn', section: 'buttons' }
		const narrow = { prefix: 'btn-check', section: 'checks-radios' }
		const dead = { prefix: 'card', section: 'card' }
		const families = collectFamilies(
			['btn', 'btn-check', 'btn-sm', 'veneer'],
			[narrow, broad, dead],
		)
		expect([...families.keys()]).toStrictEqual([narrow, broad, dead])
		expect([...families.values()]).toStrictEqual([['btn-check'], ['btn', 'btn-sm'], []])
		expect(collectFamilies([], [broad]).get(broad)).toStrictEqual([])
		expect(collectFamilies(['btn'], []).size).toBe(0)
	})
})

describe('collectMatrix', () => {
	it('lays the display family out as value rows against the base, breakpoint, and print columns', () => {
		const names = collectNames(CLASS_NAMES.bootstrap.utilities.d)
		const matrix = collectMatrix(names, 'd')
		expect(matrix.columns).toStrictEqual([undefined, ...BREAKPOINTS])
		expect(matrix.rows.map((row) => row.value)).toStrictEqual([
			'block',
			'flex',
			'grid',
			'inline',
			'inline-block',
			'inline-flex',
			'inline-grid',
			'none',
			'table',
			'table-cell',
			'table-row',
		])
		expect(matrix.rows.find((row) => row.value === 'none')?.names).toStrictEqual([
			'd-none',
			'd-sm-none',
			'd-md-none',
			'd-lg-none',
			'd-xl-none',
			'd-xxl-none',
			'd-print-none',
		])
		expect(
			matrix.rows.flatMap((row) => row.names).filter((name) => name !== undefined),
		).toHaveLength(names.length)
	})

	it('places bare infix columns of the grid and leaves absent cells empty', () => {
		const matrix = collectMatrix(['col', 'col-6', 'col-md', 'col-md-6', 'offset-1'], 'col')
		expect(matrix.columns).toStrictEqual([undefined, 'md'])
		expect(matrix.rows).toStrictEqual([
			{ value: '', names: ['col', 'col-md'] },
			{ value: '6', names: ['col-6', 'col-md-6'] },
		])
		expect(collectMatrix(['text-md-center'], 'text')).toStrictEqual({
			columns: ['md'],
			rows: [{ value: 'center', names: ['text-md-center'] }],
		})
		expect(collectMatrix([], 'text')).toStrictEqual({ columns: [], rows: [] })
	})
})

describe('renderPattern', () => {
	it('names the prefix, its values, and its infixes as the family uses them', () => {
		expect(renderPattern('d', collectMatrix(['d-none', 'd-md-none'], 'd'))).toBe(
			'd-{breakpoint}-{value}',
		)
		expect(renderPattern('shadow', collectMatrix(['shadow', 'shadow-sm'], 'shadow'))).toBe(
			'shadow-{value}',
		)
		expect(renderPattern('row', collectMatrix(['row'], 'row'))).toBe('row')
		expect(renderPattern('col', collectMatrix(['col', 'col-md', 'col-md-6'], 'col'))).toBe(
			'col-{breakpoint}-{value}',
		)
		expect(renderPattern('lh', collectMatrix(['lh-1', 'lh-sm', 'lh-lg'], 'lh'))).toBe('lh-{value}')
		expect(renderPattern('col', collectMatrix(['col-md', 'col-md-6'], 'col'))).toBe(
			'col-{breakpoint}-{value}',
		)
		expect(renderPattern('col', collectMatrix(['col', 'col-md'], 'col'))).toBe('col-{value}')
	})
})

describe('buildElement', () => {
	it('creates a detached element with its classes added once and its text', () => {
		const element = buildElement(document, 'p', 'small  mb-0 small', 'Ready')
		expect(element).toBeInstanceOf(HTMLParagraphElement)
		expect(element.isConnected).toBe(false)
		expect([...element.classList]).toStrictEqual(['small', 'mb-0'])
		expect(element.textContent).toBe('Ready')
		expect(buildElement(document, 'div').outerHTML).toBe('<div></div>')
		expect(buildElement(document, 'span', '', '').outerHTML).toBe('<span></span>')
	})
})
