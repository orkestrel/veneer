import { requireValue } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
import { ICONS, PRICES_TEMPLATE, RECORDS_TEMPLATE } from '../../../app/browser/templates.js'

const PACKAGE = '../../../node_modules/bootstrap-icons/icons/'
const SOURCES = import.meta.glob<string>('../../../node_modules/bootstrap-icons/icons/*.svg', {
	query: '?raw',
	import: 'default',
})
const INSTALLED: ReadonlySet<string> = new Set(
	Object.keys(SOURCES).map((path) => path.slice(PACKAGE.length, -'.svg'.length)),
)

describe('ICONS', () => {
	it('ships the icons the showcase places, in name order', () => {
		expect(Object.keys(ICONS)).toStrictEqual([
			'archive',
			'arrow-clockwise',
			'arrow-down',
			'arrow-down-right',
			'arrow-left',
			'arrow-left-right',
			'arrow-right',
			'arrow-up',
			'arrow-up-right',
			'arrows-fullscreen',
			'arrows-move',
			'aspect-ratio',
			'bell',
			'box-arrow-in-right',
			'box-arrow-right',
			'box-seam',
			'boxes',
			'braces',
			'building',
			'calendar-event',
			'cart3',
			'check-circle-fill',
			'check-lg',
			'chevron-down',
			'chevron-left',
			'chevron-right',
			'chevron-up',
			'circle-half',
			'clock-history',
			'clipboard',
			'code-slash',
			'copy',
			'cpu',
			'dash',
			'dash-lg',
			'device-ssd',
			'diagram-3',
			'download',
			'envelope',
			'envelope-open',
			'exclamation-octagon',
			'exclamation-octagon-fill',
			'exclamation-triangle-fill',
			'eye',
			'eye-slash',
			'file-earmark',
			'file-earmark-image',
			'file-earmark-pdf',
			'file-earmark-plus',
			'file-earmark-text',
			'fingerprint',
			'flag',
			'flag-fill',
			'folder2-open',
			'fullscreen-exit',
			'funnel',
			'gear',
			'grid-1x2',
			'grip-vertical',
			'heart',
			'heart-fill',
			'house',
			'image',
			'inbox',
			'info-circle',
			'info-circle-fill',
			'journal-text',
			'kanban',
			'layers-half',
			'layout-split',
			'lightbulb',
			'lightning-charge',
			'list',
			'list-ul',
			'lock',
			'moon-stars',
			'newspaper',
			'palette',
			'patch-check-fill',
			'pause-fill',
			'pencil',
			'people',
			'person-circle',
			'play-fill',
			'plus-lg',
			'printer',
			'puzzle',
			'reply',
			'rocket-takeoff',
			'search',
			'send',
			'share',
			'signpost-split',
			'sliders',
			'star-fill',
			'sun',
			'table',
			'tags',
			'telephone',
			'three-dots',
			'trash',
			'truck',
			'ui-checks',
			'window-stack',
			'x-lg',
			'zoom-in',
			'zoom-out',
		])
		expect(Object.isFrozen(ICONS)).toBe(true)
	})

	it('maps only names the installed package ships as icons/NAME.svg', () => {
		expect(INSTALLED).toContain('info-circle')
		expect(Object.keys(ICONS).filter((name) => !INSTALLED.has(name))).toStrictEqual([])
		expect(
			['veneer-absent', ...Object.keys(ICONS)].filter((name) => !INSTALLED.has(name)),
		).toStrictEqual(['veneer-absent'])
	})

	it.each(Object.entries(ICONS))(
		'renders %s as one inert svg.bi sized to the text',
		async (name, markup) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			expect(template.content.childNodes).toHaveLength(1)
			const icon = requireValue(template.content.firstElementChild)
			expect(icon).toBeInstanceOf(SVGSVGElement)
			expect([...icon.classList]).toStrictEqual(['bi', `bi-${name}`])
			expect(icon.getAttribute('aria-hidden')).toBe('true')
			expect(icon.getAttribute('focusable')).toBe('false')
			expect(icon.getAttribute('width')).toBe('1em')
			expect(icon.getAttribute('height')).toBe('1em')
			expect(icon.getAttribute('fill')).toBe('currentColor')
			expect(icon.getAttribute('viewBox')).toBe('0 0 16 16')

			const load = requireValue(SOURCES[`${PACKAGE}${name}.svg`])
			const source = document.createElement('template')
			source.innerHTML = await load()
			const original = requireValue(source.content.firstElementChild)
			expect(original.getAttribute('class')).toBe(`bi bi-${name}`)
			expect(original.getAttribute('width')).toBe('16')
			expect(icon.innerHTML).toBe(original.innerHTML)
		},
	)
})

describe('PRICES_TEMPLATE', () => {
	it('places the price filter fieldset between the search row and the help line with two range inputs and updated empty copy', () => {
		const host = document.createElement('div')
		host.innerHTML = PRICES_TEMPLATE
		const body = requireValue(host.querySelector('.card-body'))
		const searchField = requireValue(body.querySelector<HTMLInputElement>('#prices-search'))
		expect(searchField.getAttribute('data-table-filter')).toBe('name')
		const searchRow = requireValue(searchField.closest('.card-body > *'))
		const fieldset = requireValue(body.querySelector('fieldset'))
		const help = requireValue(body.querySelector('#prices-help'))
		expect(searchRow.nextElementSibling).toBe(fieldset)
		expect(fieldset.nextElementSibling).toBe(help)
		expect(fieldset.querySelector('legend')?.textContent).toBe('Price')
		const output = requireValue(fieldset.querySelector('output'))
		expect(output.getAttribute('aria-label')).toBe('Price filter')
		expect(output.getAttribute('for')).toBe('prices-low prices-high')
		expect(output.textContent).toBe('Any price')
		const track = requireValue(fieldset.querySelector('[data-vn-interval]'))
		expect(track.hasAttribute('data-vn-gap')).toBe(false)
		const ranges = Array.from(track.querySelectorAll<HTMLInputElement>('input[type="range"]'))
		expect(ranges).toHaveLength(2)
		expect(
			ranges.map((input) => [
				input.id,
				input.className,
				input.min,
				input.max,
				input.step,
				input.value,
				input.getAttribute('aria-label'),
			]),
		).toStrictEqual([
			['prices-low', 'form-range', '0', '25', '0.5', '0', 'Lowest price'],
			['prices-high', 'form-range', '0', '25', '0.5', '25', 'Highest price'],
		])
		const empty = requireValue(host.querySelector('[data-vn-empty]'))
		expect(empty.querySelector('h2')?.textContent).toBe('No products match')
		expect(empty.querySelector('p')?.textContent).toBe(
			'Clear the search and the price filter to see every product. Unsaved changes stay.',
		)
		expect(empty.querySelector('button[data-price-clear]')?.textContent).toBe('Clear')
	})
})

describe('RECORDS_TEMPLATE', () => {
	it('marks the search field with data-table-filter for title', () => {
		const host = document.createElement('div')
		host.innerHTML = RECORDS_TEMPLATE
		expect(host.querySelector('#records-search')?.getAttribute('data-table-filter')).toBe('title')
	})
})
