import type { Template } from '../../../app/browser/types.js'
import sheet from '../../../dist/src/bootstrap/index.css?raw'
import appSheet from '../../../dist/src/styles/index.css?raw'
import { requireValue } from '@orkestrel/test'
import {
	describeTree,
	mount,
	readClasses,
	readContrast,
	readName,
	readRole,
	readStates,
	readStyle,
	stageMedia,
} from '@orkestrel/test/browser'
import { UNDECLARED_CLASS_NAMES, createVeneer, createBootstrapPlugins } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { page as browserPage } from 'vitest/browser'
import {
	ENGINE_ROWS,
	EXAMPLE_SECTIONS,
	ENGINE_SECTION,
	FLUID_TEMPLATES,
	GROUPS,
	NAMED_TEMPLATES,
	OWNERSHIP,
	PACKS,
	PAGE_SECTIONS,
	SECTIONS,
	SPECIMEN_IMAGE,
	THEMES,
} from '../../../app/browser/constants.js'
import {
	createChoices,
	createClassList,
	createContents,
	createEngineTable,
	createFigure,
	createGoTo,
	createOverview,
	createPage,
	createIcon,
	createMatrix,
	createSection,
	createShape,
	createShell,
	createSpecimen,
} from '../../../app/browser/factories.js'
import {
	collectFamilies,
	collectMatrix,
	collectNames,
	describeState,
} from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import { adoptSheet } from '../../setupStyles.js'
import { readClippedBlock, readStageOverflow } from '../../setupBrowser.js'

const REGISTRY: readonly string[] = collectNames(CLASS_NAMES)
const FAMILIES = collectFamilies(REGISTRY, OWNERSHIP)
const TEMPLATES: readonly Template[] = Object.freeze([
	'swatch',
	'tint',
	'edge',
	'stroke',
	'corner',
	'raise',
	'display',
	'container',
	'wrap',
	'item',
	'float',
	'link',
	'image',
	'scroll',
	'size',
	'margin',
	'padding',
	'text',
	'tone',
	'inline',
	'row',
	'column',
	'offset',
	'gutter',
	'stack',
	'align',
	'viewport',
])
const INNER: readonly Template[] = Object.freeze([
	'wrap',
	'item',
	'float',
	'scroll',
	'size',
	'margin',
	'inline',
	'column',
	'offset',
	'gutter',
])
const TEXTLESS: readonly Template[] = Object.freeze([
	'wrap',
	'swatch',
	'tint',
	'image',
	'container',
	'row',
	'gutter',
	'stack',
	'align',
	'display',
	'item',
	'float',
	'margin',
	'padding',
])
const ICON_TOKENS: ReadonlySet<string> = new Set(
	Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
)

describe('createIcon', () => {
	it.each(Object.keys(ICONS))(
		'creates the inline %s glyph hidden from assistive technology',
		(name) => {
			const icon = createIcon(document, name)
			expect(icon).toBeInstanceOf(SVGSVGElement)
			expect([...icon.classList]).toStrictEqual(['bi', `bi-${name}`])
			expect(icon.getAttribute('aria-hidden')).toBe('true')
			expect(icon.isConnected).toBe(false)
		},
	)

	it('refuses a name the icon templates do not ship', () => {
		expect(() => createIcon(document, 'veneer-absent')).toThrow(
			'The showcase ships no icon named veneer-absent',
		)
	})
})

describe('createSpecimen', () => {
	const cases = TEMPLATES.map((template) => {
		const owner = requireValue(OWNERSHIP.find((row) => row.template === template))
		return [template, requireValue(FAMILIES.get(owner)?.[0])] as const
	})

	it('declares a template set that the ownership table uses in full', () => {
		expect([...new Set(OWNERSHIP.flatMap((owner) => owner.template ?? []))].sort()).toStrictEqual(
			[...TEMPLATES].sort(),
		)
	})

	it.each(cases)('renders a %s specimen carrying %s exactly once', (template, name) => {
		const specimen = createSpecimen(document, template, name)
		expect(specimen.isConnected).toBe(false)
		const carriers = [specimen, ...specimen.querySelectorAll('*')].filter((element) =>
			element.classList.contains(name),
		)
		expect(carriers).toHaveLength(1)
		expect(carriers[0] === specimen).toBe(!INNER.includes(template))
		expect(specimen.textContent.includes(name)).toBe(!TEXTLESS.includes(template))
		expect([...readClasses(specimen)].filter((token) => !REGISTRY.includes(token))).toStrictEqual(
			[],
		)
	})

	it('names exactly the shapes that show their class as text', () => {
		expect([...NAMED_TEMPLATES].sort()).toStrictEqual(
			TEMPLATES.filter((template) => !TEXTLESS.includes(template)).sort(),
		)
		expect([...FLUID_TEMPLATES].sort()).toStrictEqual(['gutter', 'row'])
	})

	it('draws textless fills and labels a box with its class', () => {
		expect(createSpecimen(document, 'swatch', 'bg-primary').textContent).toBe('')
		expect(createSpecimen(document, 'tint', 'opacity-50').textContent).toBe('')
		expect(createSpecimen(document, 'edge', 'border-0').textContent).toBe('border-0')
		expect(createSpecimen(document, 'row', 'row-cols-2').textContent).toBe('1234')
	})

	it.each(['grid', 'gutters'])('keeps the %s chips legible at 390 px', async (section) => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet)
		await browserPage.viewport(390, 844)
		const host = mount(createShell(document, 'light'))
		try {
			requireValue(host.querySelector<HTMLElement>(`[data-workbench-screen="${section}"]`)).hidden =
				false
			const chips = [...host.querySelectorAll(`#${section} td .row > div > div`)]
			expect(chips.length).toBeGreaterThan(100)
			const crowded = chips.filter((chip) => {
				const range = document.createRange()
				range.selectNodeContents(chip)
				const text = range.getBoundingClientRect()
				const box = chip.getBoundingClientRect()
				return text.left < box.left + 1 || text.right > box.right - 1
			})
			expect(crowded.map((chip) => chip.parentElement?.parentElement?.className)).toEqual([])
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390)
		} finally {
			host.remove()
			adopted.release()
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('places the shown class on the element the shape names', () => {
		const link = createSpecimen(document, 'link', 'link-offset-2')
		expect(link).toBeInstanceOf(HTMLAnchorElement)
		expect(link.getAttribute('href')).toBe('#')
		const image = createSpecimen(document, 'image', 'object-fit-cover')
		expect(image).toBeInstanceOf(HTMLImageElement)
		expect(image.getAttribute('src')).toBe(SPECIMEN_IMAGE)
		expect(image.getAttribute('alt')).toBe('')
		expect([image.getAttribute('width'), image.getAttribute('height')]).toStrictEqual(['64', '64'])
		const item = createSpecimen(document, 'item', 'order-last')
		expect([...item.children].map((child) => child.classList.contains('order-last'))).toStrictEqual(
			[false, true, false],
		)
		const container = createSpecimen(document, 'container', 'justify-content-end')
		expect(container.classList.contains('d-flex')).toBe(true)
		expect(container.children).toHaveLength(2)
		expect(createSpecimen(document, 'row', 'row').outerHTML.match(/\brow\b/gu)).toHaveLength(1)
		const stack = createSpecimen(document, 'stack', 'row-gap-3')
		expect([...stack.classList]).toContain('flex-column')
		expect(stack.children).toHaveLength(3)
		const align = createSpecimen(document, 'align', 'text-md-end')
		expect(align.classList.contains('text-md-end')).toBe(true)
		expect(align.textContent).toBe('Text')
	})

	it('draws a side on its own and a width, color, or removal beside the full border', () => {
		expect(
			['border-top', 'border-top-0', 'border-3', 'border-primary', 'border'].map((name) =>
				createSpecimen(document, 'edge', name).classList.contains('border'),
			),
		).toStrictEqual([false, true, true, true, true])
	})

	it('frames a fixed white, light, black, or dark token on the opposite fixed surface', () => {
		const framed = [
			['text', 'text-white', 'dark'],
			['text', 'text-black-50', 'light'],
			['edge', 'border-light', 'dark'],
			['edge', 'border-dark', 'light'],
			['link', 'link-underline-light', 'dark'],
		] as const
		expect(
			framed.map(([template, name]) => {
				const frame = createSpecimen(document, template, name)
				return [
					frame.className,
					frame.getAttribute('data-bs-theme'),
					frame.firstElementChild?.classList.contains(name),
				]
			}),
		).toStrictEqual(
			framed.map(([, , surface]) => [
				`text-bg-${surface} rounded p-1${surface === 'light' ? ' bg-white' : ''}`,
				surface,
				true,
			]),
		)
		expect(createSpecimen(document, 'text', 'text-primary').className).toBe('text-primary')
		expect(
			createSpecimen(document, 'edge', 'border-light-subtle').hasAttribute('data-bs-theme'),
		).toBe(false)
	})

	it.each(['light', 'dark'] as const)(
		'keeps the licensed light, white, dark, and black text frames readable in the %s color mode',
		(theme) => {
			const before = document.documentElement.getAttribute('data-bs-theme')
			const adopted = adoptSheet(sheet)
			document.documentElement.setAttribute('data-bs-theme', theme)
			const text = requireValue(SECTIONS.find((section) => section.id === 'text'))
			const host = mount(createSection(document, text, FAMILIES))
			try {
				const names = [
					'text-white',
					'text-white-50',
					'text-light',
					'text-black',
					'text-black-50',
					'text-dark',
				]
				const ratios = names.map((name) =>
					readContrast(requireValue(host.querySelector(`#text-fixed-text-colors div.${name}`))),
				)
				expect(names.filter((_name, index) => (ratios[index] ?? 0) < 3)).toStrictEqual([])
			} finally {
				host.remove()
				adopted.release()
				if (before === null) document.documentElement.removeAttribute('data-bs-theme')
				else document.documentElement.setAttribute('data-bs-theme', before)
			}
		},
	)
})

describe('createShape', () => {
	it('draws the bare shape that a framed specimen holds', () => {
		const shape = createShape(document, 'text', 'text-white')
		expect([shape.className, shape.textContent]).toStrictEqual(['text-white', 'text-white'])
		expect(shape.hasAttribute('data-bs-theme')).toBe(false)
		expect(createSpecimen(document, 'text', 'text-white').firstElementChild?.outerHTML).toBe(
			shape.outerHTML,
		)
		expect(createShape(document, 'swatch', 'bg-primary').outerHTML).toBe(
			createSpecimen(document, 'swatch', 'bg-primary').outerHTML,
		)
	})
})

describe('createMatrix', () => {
	const owner = requireValue(OWNERSHIP.find((row) => row.prefix === 'd'))
	const names = requireValue(FAMILIES.get(owner))
	const scroller = createMatrix(document, 'display', collectMatrix(names, 'd'), 'display-d-title')
	const table = requireValue(scroller.querySelector('table'))

	it('wraps the table in a named, keyboard-scrollable region', () => {
		expect(scroller.classList.contains('table-responsive')).toBe(true)
		expect(scroller.getAttribute('role')).toBe('region')
		expect(scroller.getAttribute('aria-labelledby')).toBe('display-d-title')
		expect(scroller.tabIndex).toBe(0)
		expect([...table.classList]).toStrictEqual([
			'table',
			'table-sm',
			'align-middle',
			'text-nowrap',
			'mb-0',
		])
	})

	it('heads the value column and every infix column, and heads each row with its value', () => {
		const headings = [...table.querySelectorAll('thead th')]
		expect(headings.map((cell) => cell.textContent)).toStrictEqual([
			'Value',
			'Base',
			'sm',
			'md',
			'lg',
			'xl',
			'xxl',
			'print',
		])
		expect(headings.every((cell) => cell.getAttribute('scope') === 'col')).toBe(true)
		const rows = [...table.querySelectorAll('tbody th')]
		expect(rows.every((cell) => cell.getAttribute('scope') === 'row')).toBe(true)
		expect(rows.map((cell) => cell.textContent)).toContain('inline-flex')
		expect(
			[...table.querySelectorAll('tbody th code')].filter(
				(code) => code.className !== 'text-body-secondary',
			),
		).toStrictEqual([])
	})

	it('renders every family name once, in the cell of its value and infix', () => {
		const shown = [...table.querySelectorAll('td > *')].flatMap((cell) =>
			[...cell.classList].filter((token) => names.includes(token)),
		)
		expect([...shown].sort()).toStrictEqual([...names].sort())
		const none = [...table.querySelectorAll('tbody tr')].find(
			(row) => row.querySelector('th')?.textContent === 'none',
		)
		expect(
			[...requireValue(none).querySelectorAll('td > *')].map((cell) =>
				[...cell.classList].find((token) => names.includes(token)),
			),
		).toStrictEqual([
			'd-none',
			'd-sm-none',
			'd-md-none',
			'd-lg-none',
			'd-xl-none',
			'd-xxl-none',
			'd-print-none',
		])
	})

	it('hides the Value column below sm only where a base-only specimen reads its whole class', () => {
		const shown = (
			template: Template,
			family: readonly string[],
			prefix: string,
		): readonly string[] =>
			[
				...createMatrix(
					document,
					template,
					collectMatrix(family, prefix),
					'veneer-title',
				).querySelectorAll('th:first-child'),
			].map((cell) => cell.className)
		expect(shown('text', ['text-body', 'text-reset'], 'text')).toStrictEqual([
			'd-none d-sm-table-cell',
			'fw-normal d-none d-sm-table-cell',
			'fw-normal d-none d-sm-table-cell',
		])
		expect(shown('swatch', ['bg-body'], 'bg')).toStrictEqual(['', 'fw-normal'])
		expect(shown('column', ['col-6', 'col-md-6'], 'col')).toStrictEqual(['', 'fw-normal'])
	})

	it('stands a viewport family across one body row under its values, where a sized family takes a row each', () => {
		const heights = Object.values(CLASS_NAMES.veneer.utilities.svh)
		const standing = createMatrix(
			document,
			'viewport',
			collectMatrix(heights, 'svh'),
			'sizing-small-viewport-height-title',
		)
		expect(standing.classList.contains('table-responsive')).toBe(true)
		expect(standing.getAttribute('role')).toBe('region')
		expect(standing.getAttribute('aria-labelledby')).toBe('sizing-small-viewport-height-title')
		expect(standing.tabIndex).toBe(0)
		expect(
			[...standing.querySelectorAll('thead th')].map((cell) => [
				cell.textContent,
				cell.getAttribute('scope'),
			]),
		).toStrictEqual(['25', '50', '75', '100'].map((value) => [value, 'col']))
		const cells = [...standing.querySelectorAll('tbody tr td')]
		expect(standing.querySelectorAll('tbody tr')).toHaveLength(1)
		expect(cells.map((cell) => cell.firstElementChild?.className)).toStrictEqual(
			heights.map((name) => `${name} bg-primary-subtle border border-primary-subtle small`),
		)
		expect(cells.map((cell) => cell.firstElementChild?.textContent)).toStrictEqual(heights)
		expect(cells.every((cell) => cell.classList.contains('align-bottom'))).toBe(true)
		// Control: the sized shape lists the same names one row each under a Value column.
		const sized = createMatrix(
			document,
			'size',
			collectMatrix(heights, 'svh'),
			'sizing-small-viewport-height-title',
		)
		expect(sized.querySelectorAll('tbody tr')).toHaveLength(heights.length)
		expect(sized.querySelector('thead th')?.textContent).toBe('Value')
	})

	it('labels the empty value and leaves an absent cell empty', () => {
		const grid = createMatrix(
			document,
			'column',
			collectMatrix(['col', 'col-md', 'col-md-6'], 'col'),
			'veneer-title',
		)
		const rows = [...grid.querySelectorAll('tbody tr')]
		expect(rows.map((row) => row.querySelector('th code')?.textContent)).toStrictEqual([
			'default',
			'6',
		])
		expect(
			[...requireValue(rows[1]).querySelectorAll('td')].map((cell) => cell.childElementCount),
		).toStrictEqual([0, 1])
	})
})

describe('createFigure', () => {
	it('labels a card figure by its caption title and lists the classes in its caption', () => {
		const body = document.createElement('div')
		const figure = createFigure(document, {
			id: 'veneer-figure',
			title: 'p-*',
			code: 'p-{value}',
			body,
		})
		const host = mount(document.createElement('div'))
		try {
			host.append(figure)
			expect(figure.id).toBe('veneer-figure')
			expect([...figure.classList]).toStrictEqual(['card', 'flex-fill', 'mb-0'])
			expect(figure.tagName).toBe('FIGURE')
			expect(readName(figure)).toBe('p-*')
			expect(body.parentElement?.classList.contains('card-body')).toBe(true)
			const caption = requireValue(figure.querySelector('figcaption'))
			expect(requireValue(caption.querySelector('#veneer-figure-title')).textContent).toBe('p-*')
			expect([...caption.querySelectorAll('code')].map((code) => code.textContent)).toStrictEqual([
				'p-{value}',
			])
			expect(figure.lastElementChild).toBe(caption)
		} finally {
			host.remove()
		}
	})
})

describe('createEngineTable', () => {
	it('lists each module with the classes it writes, where they show, and what the engine adds', () => {
		const host = mount(createEngineTable(document, ENGINE_ROWS))
		try {
			expect(readRole(host)).toBe('region')
			expect(readName(host)).toBe('Engine modules')
			expect(host.tabIndex).toBe(0)
			expect([...host.querySelectorAll('thead th')].map((cell) => cell.textContent)).toStrictEqual([
				'Module',
				'What it toggles',
				'Shown in',
				'What the engine adds',
			])
			const rows = [...host.querySelectorAll('tbody tr')]
			expect(rows.map((row) => row.querySelector('th')?.textContent)).toStrictEqual(
				ENGINE_ROWS.map((row) => row.module),
			)
			expect(
				rows.map((row) => [...row.querySelectorAll('td code')].map((code) => code.textContent)),
			).toStrictEqual(ENGINE_ROWS.map((row) => row.classes))
			expect(
				[...host.querySelectorAll('td code')].filter(
					(code) =>
						code.className !== 'd-inline-block px-1 border rounded-1 bg-body text-body text-nowrap',
				),
			).toStrictEqual([])
			const collapse = rows[ENGINE_ROWS.findIndex((row) => row.module === 'Collapse')]
			expect(requireValue(collapse).querySelectorAll('td')[1]?.textContent).toBe(
				'Collapse, Accordion',
			)
			expect(host.querySelector('[inert]')).toBeNull()
		} finally {
			host.remove()
		}
	})
})

describe('createSection', () => {
	const display = requireValue(SECTIONS.find((section) => section.id === 'display'))
	it('keeps disabled engine triggers in their Bootstrap focus order after boot and the frozen alert off the dismiss route', () => {
		const host = mount(createShell(document, 'light'))
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		try {
			const ids = [
				'alerts-disabled-dismiss',
				'toasts-disabled-dismiss',
				'modal-disabled-dismiss',
				'offcanvas-disabled-dismiss',
				'offcanvas-disabled-toggle',
				'navs-tabs-disabled-tab',
				'navs-tabs-disabled-pill',
				'list-group-disabled-list',
				'dropdowns-disabled-toggle',
			]
			for (const id of ids) {
				const trigger = requireValue(host.querySelector(`#${id}`))
				expect(trigger.classList.contains('disabled')).toBe(true)
				expect(trigger.hasAttribute('disabled')).toBe(false)
				expect(trigger.matches('[data-bs-toggle], [data-bs-dismiss]')).toBe(true)
				expect(trigger.getAttribute('aria-disabled')).toBe('true')
				expect(trigger).toBeInstanceOf(HTMLButtonElement)
				if (!(trigger instanceof HTMLButtonElement)) throw new Error('The trigger is not a button')
				expect(trigger.tabIndex).toBe(
					trigger.matches(
						'[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]',
					)
						? -1
						: 0,
				)
			}
			const alert = requireValue(host.querySelector('#alerts-frozen-dismissible'))
			expect(alert.matches('.alert.alert-dismissible')).toBe(true)
			expect(alert.querySelector('button')?.hasAttribute('data-bs-dismiss')).toBe(false)
		} finally {
			engine.destroy()
			host.remove()
		}
	})

	it('keeps sizing percentage bars in unclipped ratio frames', () => {
		const adopted = adoptSheet(sheet)
		const host = mount(document.createElement('div'))
		host.style.width = '640px'
		try {
			for (const axis of ['w', 'h']) {
				for (const percentage of [25, 50, 75, 100]) {
					const name = `${axis}-${percentage}`
					const frame = createShape(document, 'size', name)
					host.append(frame)
					const area = requireValue(frame.firstElementChild)
					const bar = requireValue(area.firstElementChild)
					const property = axis === 'w' ? 'width' : 'height'
					expect(
						Math.abs(
							bar.getBoundingClientRect()[property] -
								(area.getBoundingClientRect()[property] * percentage) / 100,
						),
					).toBeLessThan(1)
					expect(getComputedStyle(frame).overflow).toBe('visible')
					expect(bar.getBoundingClientRect().right).toBeLessThanOrEqual(
						frame.getBoundingClientRect().right + 1,
					)
					expect(bar.getBoundingClientRect().bottom).toBeLessThanOrEqual(
						frame.getBoundingClientRect().bottom + 1,
					)
					frame.remove()
				}
			}
		} finally {
			host.remove()
			adopted.release()
		}
	})
	it('renders every Veneer viewport height in the Sizing matrix of the shell, side by side in one row', () => {
		const host = mount(createShell(document, 'light'))
		try {
			const names = Object.values(CLASS_NAMES.veneer.utilities.svh)
			const sizing = requireValue(host.querySelector('#sizing'))
			const matrix = requireValue(sizing.querySelector('#sizing-small-viewport-height'))
			expect(matrix.querySelector('#sizing-small-viewport-height-title')?.textContent).toBe(
				'Small viewport height',
			)
			expect(names.map((name) => sizing.querySelectorAll(`.${name}`).length)).toStrictEqual(
				names.map(() => 1),
			)
			// One body row holds the four bars in their value's column, and no frame clips them.
			expect(matrix.querySelectorAll('tbody tr')).toHaveLength(1)
			expect(
				names.map(
					(name) => requireValue(matrix.querySelector(`.${name}`)).closest('td')?.cellIndex,
				),
			).toStrictEqual([0, 1, 2, 3])
			expect(
				[...matrix.querySelectorAll('thead th')].map((header) => header.textContent),
			).toStrictEqual(['25', '50', '75', '100'])
			expect(matrix.querySelector('.ratio, .overflow-hidden')).toBeNull()
			// Control: Sizing over the Bootstrap registry alone routes no Veneer utility.
			const bootstrap = collectFamilies(collectNames(CLASS_NAMES.bootstrap), OWNERSHIP)
			const section = requireValue(SECTIONS.find((entry) => entry.id === 'sizing'))
			const bare = createSection(document, section, bootstrap)
			expect(names.map((name) => bare.querySelectorAll(`.${name}`).length)).toStrictEqual(
				names.map(() => 0),
			)
			expect(bare.querySelector('#sizing-small-viewport-height')).toBeNull()
		} finally {
			host.remove()
		}
	})

	it.each([
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 },
	])(
		'stands each Veneer viewport height at its own fraction of the viewport and leaves the card beside it at the height of its rows at $width × $height',
		async ({ width, height }) => {
			const original = { width: innerWidth, height: innerHeight }
			const adopted = adoptSheet(sheet + appSheet)
			const section = requireValue(SECTIONS.find((entry) => entry.id === 'sizing'))
			const host = mount(createSection(document, section, FAMILIES))
			try {
				await browserPage.viewport(width, height)
				const entries = Object.entries(CLASS_NAMES.veneer.utilities.svh)
				const bars = entries.map(([, name]) =>
					requireValue(host.querySelector<HTMLElement>(`.${name}`)),
				)
				// A person sees each bar at its fraction of the viewport, and the four stand on one baseline.
				for (const [index, [key]] of entries.entries())
					expect(readClippedBlock(requireValue(bars[index]))).toBeCloseTo(
						(innerHeight * Number(key)) / 100,
						0,
					)
				expect(
					new Set(bars.map((bar) => Math.round(bar.getBoundingClientRect().bottom))).size,
				).toBe(1)
				// Control: a bar in a frame as wide as a matrix cell shows the frame's height whatever its
				// fraction.
				const cell = host.appendChild(document.createElement('div'))
				cell.className = 'w-25'
				const framed = entries.map(([, name]) => {
					const frame = createShape(document, 'size', name)
					cell.append(frame)
					return requireValue(frame.querySelector<HTMLElement>(`.${name}`))
				})
				expect(new Set(framed.map((bar) => Math.round(readClippedBlock(bar)))).size).toBe(1)
				expect(readClippedBlock(requireValue(framed[0]))).toBeLessThan(innerHeight / 4)
				cell.remove()
				// The Minimum viewport size card ends where its table ends, wherever its neighbor reaches.
				const small = requireValue(host.querySelector('#sizing-minimum-viewport-size'))
				const reach = (): number => {
					const body = requireValue(small.querySelector('.card-body'))
					return (
						body.getBoundingClientRect().bottom -
						requireValue(body.querySelector('.table-responsive')).getBoundingClientRect().bottom -
						Number.parseFloat(readStyle(body, 'padding-bottom'))
					)
				}
				expect(reach()).toBeCloseTo(0, 0)
				// Control: a grid that stretches its cards leaves the blank band where the viewport card is
				// taller, and never where one card fills its row.
				const grid = requireValue(small.closest('.row'))
				grid.classList.remove('align-items-start')
				expect(reach() > 50).toBe(width === 1280)
			} finally {
				host.remove()
				adopted.release()
				await browserPage.viewport(original.width, original.height)
			}
		},
	)

	it('orders shadows by size and leaves contextual colors and shadows on the page surface', () => {
		const host = createShell(document, 'light')
		expect(
			[...host.querySelectorAll('#shadows tbody th')].map((row) => row.textContent),
		).toStrictEqual(['none', 'sm', 'default', 'lg'])
		for (const name of ['primary', 'secondary', 'success', 'danger', 'warning', 'info'])
			expect(createSpecimen(document, 'text', `text-${name}`).hasAttribute('data-bs-theme')).toBe(
				false,
			)
		expect(createSpecimen(document, 'raise', 'shadow').hasAttribute('data-bs-theme')).toBe(false)
	})

	it('gives wrapping flex specimens separate lines and free cross-axis space', () => {
		const adopted = adoptSheet(sheet)
		const host = mount(document.createElement('div'))
		host.className = 'w-25'
		host.append(
			createShape(document, 'wrap', 'flex-wrap'),
			createShape(document, 'wrap', 'flex-nowrap'),
			createShape(document, 'wrap', 'align-content-start'),
			createShape(document, 'wrap', 'align-content-end'),
		)
		try {
			const wrap = requireValue(host.querySelector('.flex-wrap'))
			const lines = [...wrap.children].map((child) => child.getBoundingClientRect().top)
			expect(new Set(lines).size).toBe(2)
			expect(wrap.getBoundingClientRect().height).toBeGreaterThan(
				[...wrap.children].reduce(
					(height, child) => height + child.getBoundingClientRect().height,
					0,
				),
			)
			const start = requireValue(host.querySelector('[class$="align-content-start"]'))
			const end = requireValue(host.querySelector('.align-content-end'))
			const nowrap = requireValue(host.querySelector('.flex-nowrap'))
			expect(
				new Set([...nowrap.children].map((child) => child.getBoundingClientRect().top)).size,
			).toBe(1)
			const bounds = nowrap.getBoundingClientRect()
			expect(
				[...nowrap.children].map((child) => {
					const box = child.getBoundingClientRect()
					return (
						box.left >= bounds.left &&
						box.right <= bounds.right &&
						box.top >= bounds.top &&
						box.bottom <= bounds.bottom
					)
				}),
			).toStrictEqual([true, true, true, true])
			expect(
				requireValue(end.firstElementChild).getBoundingClientRect().top -
					end.getBoundingClientRect().top,
			).toBeGreaterThan(
				requireValue(start.firstElementChild).getBoundingClientRect().top -
					start.getBoundingClientRect().top,
			)
		} finally {
			host.remove()
			adopted.release()
		}
	})

	it('keeps overflow visible outside its frame and hints before the specimen scrollers that scroll sideways, and before no other', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			const adopted = adoptSheet(sheet + appSheet)
			const host = mount(createShell(document, 'light'))
			host.setAttribute('data-workbench-area', 'reference')
			requireValue(host.querySelector('#contents')).classList.remove('d-lg-none')
			requireValue(host.querySelector('main')).classList.add('col-lg-9')
			try {
				requireValue(host.querySelector<HTMLElement>('[data-workbench-screen="overflow"]')).hidden =
					false
				for (const width of [390, 1280]) {
					await browserPage.viewport(width, 844)
					const visible = requireValue(host.querySelector('#overflow .overflow-visible'))
					expect(getComputedStyle(visible).overflow).toBe('visible')
					expect(getComputedStyle(requireValue(visible.parentElement)).overflow).toBe('visible')
					const scrollers = [...host.querySelectorAll('#overflow td [role="region"]')]
					expect(scrollers.length).toBeGreaterThan(0)
					// A person scrolls sideways where the resolved horizontal overflow scrolls.
					const sideways = scrollers.filter((scroller) =>
						['auto', 'scroll'].includes(getComputedStyle(scroller).overflowX),
					)
					const still = scrollers.filter((scroller) => !sideways.includes(scroller))
					expect(sideways.length).toBeGreaterThan(0)
					expect(still.length).toBeGreaterThan(0)
					const hintText = 'Scroll sideways where the content exceeds the frame.'
					const readReservation = (scroller: Element): Element =>
						requireValue(scroller.closest('.ratio.ratio-1x1'))
					const readLabels = (frames: readonly Element[]): ReadonlyArray<string | null> =>
						frames.map((frame) => frame.getAttribute('aria-label'))
					const readHinted = (): ReadonlyArray<string | null> =>
						readLabels(
							scrollers.filter(
								(scroller) =>
									readReservation(scroller).previousElementSibling?.textContent === hintText,
							),
						)
					for (const scroller of scrollers) {
						expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
						expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth)
						expect(getComputedStyle(requireValue(scroller.closest('td'))).paddingTop).toBe('48px')
					}
					expect(readHinted()).toStrictEqual(readLabels(sideways))
					// Control: a hint planted before a row that does not scroll sideways breaks the reading.
					const planted = document.createElement('p')
					planted.textContent = hintText
					readReservation(requireValue(still[0])).before(planted)
					try {
						expect(readHinted()).not.toStrictEqual(readLabels(sideways))
					} finally {
						planted.remove()
					}
					const clearances = scrollers
						.filter((frame) => [...frame.classList].some((name) => name.endsWith('-visible')))
						.map(
							(frame) =>
								requireValue(frame.closest('td')).getBoundingClientRect().bottom -
								requireValue(frame.querySelector('p:last-child')).getBoundingClientRect().bottom,
						)
					expect(clearances).toHaveLength(3)
					for (const clearance of clearances) expect(clearance).toBeGreaterThan(0)
					for (const table of host.querySelectorAll('#overflow .table-responsive'))
						expect(table.scrollHeight).toBe(table.clientHeight)
				}
			} finally {
				host.remove()
				adopted.release()
			}
		} finally {
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('labels a matrix section by its heading and holds one figure per family', () => {
		const host = mount(createSection(document, display, FAMILIES))
		try {
			expect(host.id).toBe('display')
			expect(readRole(host)).toBe('region')
			expect(readName(host)).toBe('Display')
			expect(host.querySelector('h1')?.textContent).toBe('Display')
			expect(host.querySelector('h1 + p')?.textContent).toBe(display.lead)
			expect([...host.querySelectorAll('figure')].map((figure) => figure.id)).toStrictEqual([
				'display-display-values',
			])
			expect(host.querySelector('figure')?.parentElement?.className).toBe('col-xl-12 d-flex')
			expect(readName(requireValue(host.querySelector('figure')))).toBe('Display values')
		} finally {
			host.remove()
		}
	})

	it('gives each templated row its figure and a base-only family a half-width column', () => {
		const spacing = requireValue(SECTIONS.find((section) => section.id === 'spacing'))
		const rows = OWNERSHIP.filter((owner) => owner.section === 'spacing')
		const element = createSection(document, spacing, FAMILIES)
		expect([...element.querySelectorAll('figure')].map((figure) => figure.id)).toStrictEqual(
			rows.map(
				(owner) => `spacing-${requireValue(owner.title).toLowerCase().replaceAll(' ', '-')}`,
			),
		)
		const shadows = requireValue(SECTIONS.find((section) => section.id === 'shadows'))
		expect(
			createSection(document, shadows, FAMILIES).querySelector('figure')?.parentElement?.className,
		).toBe('col d-flex')
	})

	it('hints that a matrix with infix columns scrolls below the xl breakpoint, and no other', () => {
		const host = mount(createSection(document, display, FAMILIES))
		try {
			const hints = [...host.querySelectorAll('figure p')]
			expect(hints.map((hint) => [hint.className, hint.textContent.trim()])).toStrictEqual([
				[
					'd-flex d-xl-none align-items-center gap-2 small text-body-secondary mb-2',
					'Scroll sideways when the table runs past the card.',
				],
			])
			expect(requireValue(hints[0]).querySelector('svg.bi-arrow-left-right')).not.toBeNull()
			expect(
				requireValue(hints[0]).nextElementSibling?.classList.contains('table-responsive'),
			).toBe(true)
		} finally {
			host.remove()
		}
		const shadows = requireValue(SECTIONS.find((section) => section.id === 'shadows'))
		expect(createSection(document, shadows, FAMILIES).querySelectorAll('figure p')).toHaveLength(0)
		const gutters = requireValue(SECTIONS.find((section) => section.id === 'gutters'))
		const fluid = createSection(document, gutters, FAMILIES)
		expect(fluid.querySelectorAll('figure .table-responsive')).toHaveLength(3)
		expect(fluid.querySelectorAll('figure p')).toHaveLength(3)
	})

	it('draws a different row gap in every row of the row-gap matrix', () => {
		const adopted = adoptSheet(sheet)
		const spacing = requireValue(SECTIONS.find((section) => section.id === 'spacing'))
		const host = mount(createSection(document, spacing, FAMILIES))
		try {
			const figure = requireValue(host.querySelector('#spacing-row-gap'))
			const heights = [...figure.querySelectorAll('tbody tr')].map(
				(row) => requireValue(row.querySelector('td > *')).getBoundingClientRect().height,
			)
			expect(heights).toHaveLength(6)
			expect(new Set(heights).size).toBe(heights.length)
		} finally {
			host.remove()
			adopted.release()
		}
	})

	it('lists each caption class as its own unbreakable token in every figure', () => {
		const captions = SECTIONS.flatMap((section) => [
			...createSection(document, section, FAMILIES).querySelectorAll('figure.card > figcaption'),
		])
		expect(captions.length).toBeGreaterThan(SECTIONS.length)
		expect(
			captions.filter((caption) => caption.querySelector(':scope > code') !== null),
		).toStrictEqual([])
		const codes = captions.flatMap((caption) => [...caption.querySelectorAll('code')])
		expect(codes.length).toBeGreaterThan(captions.length)
		expect(
			codes.filter(
				(code) =>
					code.className !==
						(code.parentElement?.classList.contains('gap-1')
							? 'd-inline-block px-1 border rounded-1 bg-body text-body text-nowrap'
							: 'text-body-secondary text-nowrap') || /\s/u.test(code.textContent),
			),
		).toStrictEqual([])
		const alerts = requireValue(SECTIONS.find((section) => section.id === 'alerts'))
		const dismissible = requireValue(
			createSection(document, alerts, FAMILIES).querySelector('#alerts-dismissible-title')
				?.parentElement,
		)
		expect([...dismissible.querySelectorAll('code')].map((code) => code.textContent)).toStrictEqual(
			['alert', 'alert-warning', 'alert-dismissible', 'fade', 'show', 'btn-close'],
		)
	})

	it('opens the engine section with the engine table', () => {
		const engine = requireValue(SECTIONS.find((section) => section.id === ENGINE_SECTION))
		const element = createSection(document, engine, FAMILIES)
		const table = requireValue(element.querySelector('[aria-label="Engine modules"]'))
		expect(table.previousElementSibling?.textContent).toBe(
			'Scroll sideways to read every engine column.',
		)
		expect(element.querySelectorAll('figure .table-responsive')).toHaveLength(0)
	})

	it('renders the heading and lead alone for a section with no specimen source', () => {
		const element = createSection(
			document,
			{ id: 'veneer-absent', title: 'Absent', group: 'helpers', lead: 'Nothing renders here.' },
			FAMILIES,
		)
		expect([...element.children].map((child) => child.tagName)).toStrictEqual(['H1', 'P'])
	})
})

describe('page and overview composition', () => {
	it('frames every page with a Page heading row and prefixed, resolving fragment ids', () => {
		const shell = createShell(document, 'light')
		const ids = [...shell.querySelectorAll('[id]')].map((element) => element.id)
		for (const metadata of PAGE_SECTIONS) {
			const stage = createPage(document, metadata)
			const frame = requireValue(stage.querySelector('[data-workbench-frame]'))
			expect(frame.className).toBe('border rounded-3 shadow-sm bg-body')
			expect(stage.querySelector('h1')?.textContent).toBe(metadata.heading)
			expect(stage.firstElementChild?.querySelector('p')?.textContent).toBe('Page')
			expect(stage.querySelector('[data-workbench-icon]')).toBeNull()
			const local = [...frame.querySelectorAll('[id]')].map((element) => element.id)
			expect(local.length).toBeGreaterThan(0)
			expect(new Set(local).size).toBe(local.length)
			expect(local.filter((id) => !id.startsWith(`${metadata.id}-`))).toEqual([])
			for (const element of frame.querySelectorAll(
				'[data-bs-target], [aria-controls], [commandfor], [href^="#"]',
			)) {
				for (const attribute of ['data-bs-target', 'aria-controls', 'commandfor', 'href']) {
					const value = element.getAttribute(attribute)
					if (value === null) continue
					for (const target of value.replace(/^#/u, '').split(' '))
						expect(ids, `${metadata.id} ${attribute}`).toContain(target)
				}
			}
		}
		const absent = createPage(document, { ...requireValue(PAGE_SECTIONS[0]), id: 't1-absent' })
		expect(absent.querySelector('[data-workbench-frame]')?.childElementCount).toBe(0)
		expect(ids).not.toContain('t1-absent')
	})

	it('keeps Overview plates still under either motion preference and points the secondary action to pages', async () => {
		const adopted = adoptSheet(sheet + appSheet)
		const overview = mount(createOverview(document))
		try {
			for (const motion of [true, false]) {
				await stageMedia({ motion })
				const plates = [...overview.querySelectorAll('ol > li')]
				expect(plates).toHaveLength(3)
				for (const plate of plates) expect(getComputedStyle(plate).animationName).toBe('none')
				expect(overview.querySelector('h1')?.className).toBe('display-3 fw-bold lh-1 mb-4')
				const action = requireValue(overview.querySelector('a.btn-secondary'))
				expect(readName(action)).toBe('Open the pages')
				expect(action.getAttribute('href')).toBe('#dispatch')
				const primary = requireValue(overview.querySelector('a.btn-primary'))
				expect(primary.getAttribute('href')).toBe('#board')
				expect(primary.classList.contains('btn-secondary')).toBe(false)
			}
		} finally {
			await stageMedia({ motion: true })
			overview.remove()
			adopted.release()
		}
	})

	it('stacks the Overview plates on one left edge and one right edge at narrow and wide widths, beside a planted indent', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		const overview = mount(createOverview(document))
		try {
			for (const width of [390, 1280]) {
				await browserPage.viewport(width, 844)
				const plates = [...overview.querySelectorAll('ol > li')]
				expect(plates).toHaveLength(3)
				const [first, ...rest] = plates.map((plate) => plate.getBoundingClientRect())
				for (const box of rest) {
					expect(box.left).toBeCloseTo(requireValue(first).left, 1)
					expect(box.right).toBeCloseTo(requireValue(first).right, 1)
				}
				// Control: a planted indent moves its plate's left edge, so the readings can fail.
				const second = requireValue(plates[1])
				second.classList.add('ms-3')
				expect(second.getBoundingClientRect().left).toBeGreaterThan(requireValue(first).left + 1)
				second.classList.remove('ms-3')
			}
		} finally {
			overview.remove()
			adopted.release()
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('reads example gutter overflow on the main column at narrow and wide widths', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		const shell = mount(createShell(document, 'light'))
		try {
			const main = requireValue(shell.querySelector('main'))
			for (const width of [390, 1280]) {
				await browserPage.viewport(width, 844)
				expect(readStageOverflow(main)).toBe(0)
				const control = main.appendChild(document.createElement('div'))
				control.style.width = `${width * 2}px`
				control.style.height = '1px'
				try {
					expect(readStageOverflow(main)).toBeGreaterThan(0)
				} finally {
					control.remove()
				}
			}
		} finally {
			shell.remove()
			adopted.release()
			await browserPage.viewport(original.width, original.height)
		}
	})
})

describe('createClassList', () => {
	it('renders each class as its own unbreakable code token in a wrapping row', () => {
		const list = createClassList(document, ' alert  alert-warning\n\tbtn-close ')
		expect(list.className).toBe('d-flex flex-wrap gap-1')
		expect(
			[...list.children].map((child) => [child.tagName, child.className, child.textContent]),
		).toStrictEqual([
			['CODE', 'd-inline-block px-1 border rounded-1 bg-body text-body text-nowrap', 'alert'],
			[
				'CODE',
				'd-inline-block px-1 border rounded-1 bg-body text-body text-nowrap',
				'alert-warning',
			],
			['CODE', 'd-inline-block px-1 border rounded-1 bg-body text-body text-nowrap', 'btn-close'],
		])
		expect(createClassList(document, ' ').childElementCount).toBe(0)
	})
})

describe('createContents', () => {
	it('names its navigation Sections, apart from the Contents region that holds it', () => {
		const navigation = createContents(document, GROUPS, SECTIONS)
		expect(readRole(navigation)).toBe('navigation')
		expect(readName(navigation)).toBe('Sections')
		const page = mount(createShell(document, 'light'))
		try {
			const tree = describeTree(requireValue(page.querySelector('section#contents')))
				.split('\n')
				.map((line) => line.trim())
			expect(tree.filter((line) => line.startsWith('navigation'))).toStrictEqual([
				'navigation "Sections"',
			])
			expect(tree).toContain('region "Contents"')
		} finally {
			page.remove()
		}
		// Control: a navigation with no label reads with no name.
		expect(readName(document.createElement('nav'))).toBe('')
	})

	it('includes visible Files pane discovery inside its accessible Contents name', () => {
		const navigation = createContents(
			document,
			[{ id: 'examples', title: 'Examples' }],
			EXAMPLE_SECTIONS,
		)
		const files = requireValue(navigation.querySelector('a[href="#files"]'))
		expect(readName(files)).toBe('Files Resizable and collapsible panes')
		expect(files.querySelector('span')?.textContent).toBe('Resizable and collapsible panes')
		expect(navigation.querySelector('a[href="#workspace"]')?.textContent).toBe('Workspace')
	})
	it('links every section by title under its group label, in page order', () => {
		const navigation = createContents(document, GROUPS, SECTIONS)
		expect(navigation.tagName).toBe('NAV')
		expect(
			[...navigation.querySelectorAll('a')].map((link) => link.getAttribute('href')),
		).toStrictEqual(SECTIONS.map((section) => `#${section.id}`))
		expect([...navigation.querySelectorAll('a')].map((link) => link.textContent)).toStrictEqual(
			SECTIONS.map((section) =>
				section.hint === undefined ? section.title : `${section.title} ${section.hint}`,
			),
		)
		expect([...navigation.querySelectorAll('p')].map((label) => label.textContent)).toStrictEqual(
			GROUPS.map((group) => group.title),
		)
	})

	it('leaves out a group with no section', () => {
		const navigation = createContents(
			document,
			[...GROUPS, { id: 'veneer-empty', title: 'Empty' }],
			SECTIONS,
		)
		expect(navigation.querySelectorAll('p')).toHaveLength(GROUPS.length)
	})
})

describe('createGoTo', () => {
	it('renders one Go to option per Contents destination in Contents order under the Contents group labels', () => {
		const page = createShell(document, 'light')
		const contents = requireValue(page.querySelector('#contents-panel nav'))
		const palette = requireValue(page.querySelector<HTMLElement>('#go-to'))
		expect(palette.className).toBe('modal')
		expect(palette.parentElement).toBe(page)
		expect(
			['tabindex', 'aria-labelledby', 'data-vn-palette'].map((name) => palette.getAttribute(name)),
		).toStrictEqual(['-1', 'go-to-title', ''])
		expect(palette.querySelector('.modal-dialog')?.className).toBe(
			'modal-dialog modal-dialog-scrollable',
		)
		const title = requireValue(palette.querySelector('h2'))
		expect([title.id, title.className, title.textContent]).toStrictEqual([
			'go-to-title',
			'visually-hidden',
			'Go to',
		])
		const field = requireValue(palette.querySelector('input'))
		expect(
			['type', 'autocomplete', 'autocapitalize', 'spellcheck', 'enterkeyhint', 'aria-label'].map(
				(name) => field.getAttribute(name),
			),
		).toStrictEqual(['search', 'off', 'none', 'false', 'go', 'Find a section'])
		// The field is named by the words it shows, and the dialog keeps its own name.
		expect(readName(field)).toBe(field.placeholder)
		expect(readName(field)).toBe('Find a section')
		expect(field.hasAttribute('aria-labelledby')).toBe(false)
		expect(palette.getAttribute('aria-labelledby')).toBe('go-to-title')
		expect(field.parentElement?.className).toBe('modal-header gap-2')
		expect(readName(requireValue(palette.querySelector('.btn-close')))).toBe('Close')
		const frame = requireValue(palette.querySelector('.dropdown-menu'))
		expect(frame.className).toBe('dropdown-menu position-static d-block w-100 border-0 rounded-0')
		expect(frame.parentElement?.className).toBe('modal-body p-0')
		const listbox = requireValue(frame.querySelector('[role="listbox"]'))
		expect(listbox.getAttribute('aria-labelledby')).toBe('go-to-title')
		const groups = [...listbox.querySelectorAll(':scope > [role="group"]')]
		const recent = requireValue(groups[0])
		expect(recent.hasAttribute('data-vn-recent')).toBe(true)
		expect(recent.querySelectorAll('[role="option"]')).toHaveLength(0)
		const labelClasses =
			'small fw-semibold text-uppercase text-body-secondary d-flex align-items-center gap-3 px-3 pt-2 pb-1'
		const recentLabel = requireValue(recent.querySelector('[role="presentation"]'))
		expect(recentLabel.textContent).toBe('Recent')
		expect(recentLabel.className).toBe(labelClasses)
		expect(recentLabel.querySelector('svg.bi-clock-history')).not.toBeNull()
		expect(recent.getAttribute('aria-labelledby')).toBe(recentLabel.id)
		// One option per contents link, in its order, with its text and destination.
		const links = [...contents.querySelectorAll('a')]
		const options = [...listbox.querySelectorAll('[role="option"]')]
		expect(links.length).toBeGreaterThan(90)
		expect(options.map((option) => option.getAttribute('href'))).toStrictEqual(
			links.map((link) => link.getAttribute('href')),
		)
		expect(options.map((option) => option.textContent)).toStrictEqual(
			links.map((link) => link.textContent),
		)
		expect(new Set(options.map((option) => option.className))).toStrictEqual(
			new Set(['dropdown-item text-wrap ps-5']),
		)
		expect(
			options.flatMap((option) =>
				[...option.querySelectorAll('span')].map((span) => span.className),
			),
		).toStrictEqual(
			links.flatMap((link) => [...link.querySelectorAll('span')].map(() => 'd-block small')),
		)
		// Each group carries its contents label, its classes, and its icon.
		const labels = [...contents.querySelectorAll('p')]
		const named = groups.slice(1)
		expect(
			named.map((group) => group.querySelector('[role="presentation"]')?.textContent),
		).toStrictEqual(labels.map((label) => label.textContent))
		for (const [index, group] of named.entries()) {
			const label = requireValue(group.querySelector('[role="presentation"]'))
			expect(group.getAttribute('aria-labelledby')).toBe(label.id)
			expect(label.className).toBe(labelClasses)
			expect(label.querySelector('svg')?.getAttribute('class')).toBe(
				labels[index]?.querySelector('svg')?.getAttribute('class'),
			)
			expect(
				[...group.querySelectorAll('[role="option"]')].map((option) => option.getAttribute('href')),
			).toStrictEqual(
				[...requireValue(labels[index]?.nextElementSibling).querySelectorAll('a')].map((link) =>
					link.getAttribute('href'),
				),
			)
		}
		const empty = requireValue(frame.querySelector('[data-vn-empty]'))
		expect([empty.tagName, empty.className, empty.textContent]).toStrictEqual([
			'P',
			'dropdown-item-text mb-0',
			'No matching sections',
		])
		expect(listbox.contains(empty)).toBe(false)
		// Control: a group with no section is left out, as the contents leave it out.
		const sparse = createGoTo(
			document,
			[...GROUPS, { id: 'veneer-empty', title: 'Empty' }],
			SECTIONS,
		)
		expect(sparse.querySelectorAll('[role="listbox"] > [role="group"]')).toHaveLength(
			GROUPS.length + 1,
		)
	})
})

describe('createChoices', () => {
	it.each(['light', 'dark'] as const)(
		'presses only the selected choice and names the group in %s mode',
		(theme) => {
			const host = mount(createChoices(document, 'Color mode', THEMES, 'dark', theme))
			try {
				expect(readRole(host)).toBe('group')
				expect(readName(host)).toBe('Color mode')
				const buttons = [...host.querySelectorAll('button')]
				expect(
					buttons.map((button) => [button.textContent, button.value, button.type]),
				).toStrictEqual([
					['Light', 'light', 'button'],
					['Dark', 'dark', 'button'],
				])
				expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toStrictEqual([
					'false',
					'true',
				])
				expect(buttons.map((button) => button.className)).toStrictEqual([
					`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'}`,
					`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'} active`,
				])
			} finally {
				host.remove()
			}
		},
	)
})

describe('createShell', () => {
	it.each(['light', 'dark'] as const)('presses %s and reads it in the status line', (theme) => {
		const page = mount(createShell(document, theme))
		try {
			const pressed = [...page.querySelectorAll('header button[aria-pressed="true"]')]
			expect(pressed.map((button) => button.getAttribute('value'))).toStrictEqual([theme])
			const controls = [...page.querySelectorAll('header .btn')]
			expect(controls.map((control) => control.textContent)).toStrictEqual([
				'Light',
				'Dark',
				'One Half',
				'Go to',
				'Contents',
			])
			for (const control of controls) {
				expect(control.className).toBe(
					`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'}${pressed.includes(control) ? ' active' : ''}${control.textContent === 'Go to' ? ' d-none d-md-inline-block' : ''}`,
				)
			}
			// Go to opens the palette through the modal data API from md; Contents stays below lg.
			const jump = requireValue(controls.find((control) => control.textContent === 'Go to'))
			expect(
				['type', 'data-bs-toggle', 'data-bs-target', 'aria-keyshortcuts'].map((name) =>
					jump.getAttribute(name),
				),
			).toStrictEqual(['button', 'modal', '#go-to', 'Control+K Meta+K'])
			expect(jump.nextElementSibling?.className).toBe('d-lg-none')
			const status = requireValue(page.querySelector('[role="status"]'))
			expect(readName(status)).toBe('Showcase state')
			expect(status.textContent).toBe(describeState(theme))
		} finally {
			page.remove()
		}
	})

	it('presses One Half when the pack is selected', () => {
		const page = mount(createShell(document, 'dark', 'one-half'))
		// Control: the same shell without the pack presses the color mode alone.
		const plain = mount(createShell(document, 'dark'))
		try {
			expect(
				[...page.querySelectorAll('header button[aria-pressed="true"]')].map((button) =>
					button.getAttribute('value'),
				),
			).toStrictEqual(['dark', 'one-half'])
			expect(
				[...plain.querySelectorAll('header button[aria-pressed="true"]')].map((button) =>
					button.getAttribute('value'),
				),
			).toStrictEqual(['dark'])
			expect(
				[...page.querySelectorAll('header [role="group"]')].map((group) =>
					group.getAttribute('aria-label'),
				),
			).toStrictEqual(['Color mode', 'Theme'])
			expect(page.querySelector('[role="status"]')?.textContent).toBe(
				'Dark color mode with the One Half theme',
			)
			expect(plain.querySelector('[role="status"]')?.textContent).toBe('Dark color mode')
			for (const control of page.querySelectorAll('header .btn')) {
				expect(control.classList.contains('btn-outline-light')).toBe(true)
				expect(control.classList.contains('btn-outline-dark')).toBe(false)
			}
			const controls = requireValue(
				page.querySelector('header [aria-label="Color mode"]')?.parentElement,
			)
			expect(controls.className).toBe('d-flex align-items-center gap-1 ms-auto ms-md-0')
		} finally {
			page.remove()
			plain.remove()
		}
	})

	it('explains the One Half pack to a reader who does not know the name, beside the button that selects it', () => {
		const host = mount(createShell(document, 'light'))
		try {
			const button = requireValue(host.querySelector('header [aria-label="Theme"] button'))
			const explanation = requireValue(PACKS[0]?.description)
			expect(button.textContent).toBe('One Half')
			expect(readName(button)).toBe('One Half')
			expect(readStates(button)).toContain('described')
			const note = requireValue(
				document.getElementById(requireValue(button.getAttribute('aria-describedby'))),
			)
			expect(note.textContent).toBe(explanation)
			expect(note.classList.contains('visually-hidden')).toBe(true)
			expect(note.closest('header')).not.toBeNull()
			expect(button.getAttribute('title')).toBe(explanation)
			expect(explanation).toMatch(/palette/u)
			// Control: the color mode buttons name themselves and carry no description.
			expect(
				host.querySelectorAll('header [aria-label="Color mode"] [aria-describedby]'),
			).toHaveLength(0)
			expect(
				readStates(requireValue(host.querySelector('header [aria-label="Color mode"] button'))),
			).not.toContain('described')
		} finally {
			host.remove()
		}
	})

	it('heads the opening group of Contents and Go to Start here, because it holds Overview, the examples, and Reference', () => {
		const host = mount(createShell(document, 'light'))
		try {
			const labels = [...host.querySelectorAll('#contents-panel nav p')].map(
				(label) => label.textContent,
			)
			expect(labels.slice(0, 3)).toStrictEqual(['Start here', 'Pages', 'Layout'])
			expect(labels).not.toContain('Examples')
			const first = requireValue(host.querySelector('#contents-panel nav p'))
			expect(
				[...requireValue(first.nextElementSibling).querySelectorAll('a')].map((link) =>
					link.getAttribute('href'),
				),
			).toStrictEqual([
				'#overview',
				...EXAMPLE_SECTIONS.map((section) => '#' + section.id),
				'#reference',
			])
			expect(
				[...host.querySelectorAll('#go-to [role="presentation"]')]
					.map((label) => label.textContent)
					.slice(0, 3),
			).toStrictEqual(['Recent', 'Start here', 'Pages'])
		} finally {
			host.remove()
		}
	})

	it('builds native navigation, theme controls, skip, and destination carriers', () => {
		const host = mount(createShell(document, 'light'))
		try {
			const skip = requireValue(host.querySelector('a'))
			expect(readName(skip)).toBe('Skip to content')
			expect(skip.getAttribute('href')).toBe('#content')
			expect(skip.classList.contains('visually-hidden-focusable')).toBe(true)
			const header = requireValue(host.querySelector('header'))
			expect(readRole(header)).toBe('banner')
			expect(readName(requireValue(header.querySelector('a[href="#overview"]')))).toBe('Veneer')
			expect(header.querySelector('svg.bi-layers-half')).not.toBeNull()
			expect(
				[...header.querySelectorAll('[aria-label="Color mode"] button')].map((button) =>
					readName(button),
				),
			).toStrictEqual(['Light', 'Dark'])
			expect(
				[...header.querySelectorAll('[aria-label="Theme"] button')].map((button) =>
					readName(button),
				),
			).toStrictEqual(['One Half'])
			expect(header.querySelector('[role=status]')?.textContent).toBe('Light color mode')
			const trigger = requireValue(header.querySelector('[data-bs-toggle=offcanvas]'))
			expect(readName(trigger)).toBe('Contents')
			expect(trigger.getAttribute('data-bs-target')).toBe('#contents-panel')
			expect(readStates(trigger)).toContain('collapsed')
			const panel = requireValue(host.querySelector('#contents-panel'))
			expect(panel.classList.contains('offcanvas-lg')).toBe(true)
			expect(
				[...panel.querySelectorAll('nav a')].map((link) => link.getAttribute('href')),
			).toStrictEqual([
				'#overview',
				...EXAMPLE_SECTIONS.map((section) => '#' + section.id),
				'#reference',
				...PAGE_SECTIONS.map((section) => '#' + section.id),
				...SECTIONS.map((section) => '#' + section.id),
			])
			const main = requireValue(host.querySelector('main'))
			expect(main.id).toBe('content')
			expect(main.tabIndex).toBe(-1)
			expect(host.querySelectorAll('#board')).toHaveLength(1)
			expect(host.querySelector('[data-workbench-overview] h1')?.id).toBe('overview-title')
		} finally {
			host.remove()
		}
	})

	it('keeps the sticky contents inside its scrolling box from the lg breakpoint', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		await browserPage.viewport(1280, 800)
		const host = mount(createShell(document, 'light'))
		host.setAttribute('data-workbench-area', 'reference')
		try {
			const sticky = requireValue(
				host.querySelector('section[aria-label="Contents"] > .sticky-lg-top'),
			)
			expect(sticky.clientWidth).toBeGreaterThan(0)
			expect(
				[...sticky.querySelectorAll('*')]
					.filter(
						(element) =>
							element.getBoundingClientRect().right > sticky.getBoundingClientRect().right + 1,
					)
					.map((element) => element.outerHTML.slice(0, 100)),
			).toEqual([])
			expect(sticky.scrollWidth).toBeLessThanOrEqual(sticky.clientWidth)
		} finally {
			host.remove()
			adopted.release()
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('mounts the complete destination population with hidden carriers outside specimens', () => {
		const host = createShell(document, 'light')
		const screens = [...host.querySelectorAll<HTMLElement>('[data-workbench-screen]')]
		expect(screens.map((screen) => screen.dataset.workbenchScreen)).toStrictEqual([
			...EXAMPLE_SECTIONS.map((section) => section.id),
			...PAGE_SECTIONS.map((section) => section.id),
			'reference',
			...SECTIONS.map((section) => section.id),
			'missing',
		])
		expect(
			screens.filter((screen) => !screen.hidden).map((screen) => screen.dataset.workbenchScreen),
		).toStrictEqual(['board'])
		for (const section of SECTIONS) {
			const screen = requireValue(
				screens.find((candidate) => candidate.dataset.workbenchScreen === section.id),
			)
			expect(screen.dataset.workbenchTitle).toBe(section.title)
			expect(screen.querySelector('section')?.id).toBe(section.id)
			expect(screen.querySelector('section')?.firstElementChild?.getAttribute('aria-label')).toBe(
				'Breadcrumb',
			)
			expect(screen.querySelector('h1')?.textContent).toBe(section.title)
			expect(screen.querySelector('section')?.hasAttribute('hidden')).toBe(false)
		}
		expect(
			[...host.querySelectorAll('#reference h2')].map((heading) => heading.textContent),
		).toStrictEqual(GROUPS.map((group) => group.title))
		expect(host.querySelector('[data-workbench-examples]')?.classList.contains('d-flex')).toBe(
			false,
		)
	})

	it('carries only registry, engine marker, and icon class tokens, no style attribute, and unique ids', () => {
		const page = createShell(document, 'dark')
		// The app authors no class of its own: every token is a registry class, the slide marker, or an
		// icon token.
		const admitted = new Set([...REGISTRY, UNDECLARED_CLASS_NAMES.slide, ...ICON_TOKENS])
		expect(
			[...readClasses(createShell(document, 'light'))].filter((token) => !admitted.has(token)),
		).toStrictEqual([])
		expect(ICON_TOKENS).toContain('bi-box-seam')
		expect([...readClasses(page)].filter((token) => !admitted.has(token))).toStrictEqual([])
		expect(page.querySelectorAll('[style]')).toHaveLength(0)
		expect(page.querySelectorAll('[inert]')).toHaveLength(0)
		const ids = [...page.querySelectorAll('[id]')].map((element) => element.id)
		expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toStrictEqual([])
		const references = [...page.querySelectorAll('[aria-labelledby]')].flatMap((element) =>
			(element.getAttribute('aria-labelledby') ?? '').split(' '),
		)
		expect(references.length).toBeGreaterThan(0)
		expect(references.filter((id) => !ids.includes(id))).toStrictEqual([])
		const targets = [
			...page.querySelectorAll('[aria-controls], [data-bs-target], [data-bs-parent], [commandfor]'),
		].flatMap((element) => [
			...(element.getAttribute('aria-controls') ?? '').split(' ').filter(Boolean),
			...(element.getAttribute('commandfor') ?? '').split(' ').filter(Boolean),
			...[element.getAttribute('data-bs-target'), element.getAttribute('data-bs-parent')].flatMap(
				(selector) => (selector === null ? [] : [selector.slice(1)]),
			),
		])
		expect(targets.length).toBeGreaterThan(0)
		expect(targets.filter((id) => !ids.includes(id))).toStrictEqual([])
		expect(
			[...page.querySelectorAll('a[href^="#"]')]
				.map((link) => link.getAttribute('href')?.slice(1) ?? '')
				.filter((id) => id !== '' && !ids.includes(id)),
		).toStrictEqual([])

		const planted = page.appendChild(document.createElement('span'))
		planted.className = 'veneer-planted'
		planted.setAttribute('style', 'color: red')
		planted.id = 'content'
		expect([...readClasses(page)].filter((token) => !admitted.has(token))).toStrictEqual([
			'veneer-planted',
		])
		expect(page.querySelectorAll('[style]')).toHaveLength(1)
		const doubled = [...page.querySelectorAll('[id]')].map((element) => element.id)
		expect(doubled.filter((id, index) => doubled.indexOf(id) !== index)).toStrictEqual(['content'])
	})
})
