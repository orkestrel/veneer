import type { Template } from '../../../app/browser/types.js'
import sheet from '../../../dist/src/bootstrap/index.css?raw'
import appSheet from '../../../dist/src/styles/index.css?raw'
import onehalf from '../../../dist/src/onehalf/index.css?raw'
import guide from '../../../guides/veneer.md?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	describeTree,
	mount,
	readAccessibilityNode,
	readClasses,
	readClippedBlock,
	readName,
	readRole,
	readShotPixel,
	readStates,
	readStyle,
	readText,
	stageMedia,
} from '@orkestrel/test/browser'
import { UNDECLARED_CLASS_NAMES, createVeneer, createBootstrapPlugins } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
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
	createExample,
	createFigure,
	createGoTo,
	createOverview,
	createPage,
	createIcon,
	createMatrix,
	createSection,
	createShape,
	createScreen,
	createShell,
	createSpecimen,
	createTabs,
} from '../../../app/browser/factories.js'
import {
	collectFamilies,
	collectMatrix,
	collectNames,
	describeState,
	inferModifier,
} from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import { buildSpacingSlug } from '../../setup.js'
import {
	readPaintedContrast,
	CONTRAST_LOOKS,
	DARK_SPECIMENS,
	DEMONSTRATION_FILLS,
	appendImageSpecimen,
	collectVisibleFigureIds,
	fillScreens,
	readAccessibleDescription,
	readCardReach,
	readCornerElement,
	readFrameLabels,
	readHintedLabels,
	readImageLuminance,
	readLabelFindings,
	readLineBoxes,
	readPaintContrast,
	readShadowContrast,
	readStageOverflow,
	readWrapResult,
	renderContrastLook,
} from '../../setupBrowser.js'

const teardown = createTeardown()

const REGISTRY: readonly string[] = collectNames(CLASS_NAMES)
const FAMILIES = collectFamilies(REGISTRY, OWNERSHIP)
// The families that `Reference.mount` hands to each screen.
const SCREEN_FAMILIES = collectFamilies(
	[...collectNames(CLASS_NAMES.bootstrap), ...collectNames(CLASS_NAMES.veneer.utilities)],
	OWNERSHIP,
)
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
	'floor',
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
	'prose',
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
	'prose',
	'raise',
])
const TEXTLESS: readonly Template[] = Object.freeze([
	'prose',
	'scroll',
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
	// AF
	it.each(['light', 'dark'])('stages the gradient on a colored base in %s mode', (mode) => {
		const adopted = adoptSheet(sheet)
		const root = mount(document.createElement('div'))
		root.setAttribute('data-bs-theme', mode)
		const gradient = createShape(document, 'swatch', 'bg-gradient')
		const control = createShape(document, 'swatch', 'bg-primary')
		root.append(gradient, control)
		try {
			expect(readStyle(gradient, 'background-image')).toContain('linear-gradient')
			expect(readStyle(gradient, 'background-color')).toBe(readStyle(control, 'background-color'))
			expect(readStyle(control, 'background-image')).toBe('none')
		} finally {
			root.remove()
			adopted.release()
		}
	})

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
		const host = mount(
			fillScreens(
				createShell(document, 'light'),
				createScreen,
				SECTIONS.filter(({ id }) => id === section),
				SCREEN_FAMILIES,
			),
		)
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

	it('draws a responsive side on its own, with no base border', () => {
		const sides = ['sm', 'md', 'lg', 'xl', 'xxl'].flatMap((breakpoint) =>
			['top', 'end', 'bottom', 'start'].map((side) => `border-${breakpoint}-${side}`),
		)
		expect(sides).toHaveLength(20)
		expect(
			sides.map((name) => createSpecimen(document, 'edge', name).classList.contains('border')),
		).toStrictEqual(sides.map(() => false))
		expect(createSpecimen(document, 'edge', 'border-lg-end').className).toBe(
			'border-lg-end p-2 small',
		)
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
			const colors = requireValue(SECTIONS.find((section) => section.id === 'colors'))
			const host = mount(createSection(document, colors, FAMILIES))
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
					readPaintedContrast(
						requireValue(host.querySelector(`#colors-fixed-text-colors div.${name}`)),
					),
				)
				expect(names.filter((_name, index) => (ratios[index] ?? 0) < 3)).toStrictEqual([])
			} finally {
				host.remove()
				adopted.release()
				document.documentElement.removeAttribute('data-bs-theme')
				for (const prior of before === null ? [] : [before])
					document.documentElement.setAttribute('data-bs-theme', prior)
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
		for (const [template, family, prefix, expected] of [
			[
				'text',
				['text-body', 'text-reset'],
				'text',
				[
					'd-none d-sm-table-cell text-start',
					'fw-normal d-none d-sm-table-cell',
					'fw-normal d-none d-sm-table-cell',
				],
			],
			[
				'swatch',
				['bg-body'],
				'bg',
				['position-sticky start-0 z-1 text-start', 'fw-normal position-sticky start-0 z-1'],
			],
			[
				'column',
				['col-6', 'col-md-6'],
				'col',
				['position-sticky start-0 z-1 text-start', 'fw-normal position-sticky start-0 z-1'],
			],
		] as const)
			expect(
				[
					...createMatrix(
						document,
						template,
						collectMatrix(family, prefix),
						'veneer-title',
					).querySelectorAll('th:first-child'),
				].map((cell) => cell.className),
			).toStrictEqual(expected)
	})

	it('pins the Value header and every row header of an unnamed matrix, and no header of a named one', () => {
		const pin = ['position-sticky', 'start-0', 'z-1']
		const pinned = [...table.querySelectorAll('thead th:first-child, tbody th')].map((cell) =>
			pin.every((token) => cell.classList.contains(token)),
		)
		expect(pinned).toHaveLength(1 + table.querySelectorAll('tbody tr').length)
		expect(pinned.every(Boolean)).toBe(true)
		// Only the first column pins: the column headers and the cells stay in the flow.
		expect(
			table.querySelectorAll('thead th:not(:first-child).position-sticky, td.position-sticky'),
		).toHaveLength(0)
		// Control: a named matrix hides its Value column below sm instead, and pins no header.
		const named = createMatrix(
			document,
			'text',
			collectMatrix(['text-body', 'text-reset'], 'text'),
			'veneer-title',
		)
		const unpinned = [...named.querySelectorAll('th')].filter((cell) =>
			cell.classList.contains('position-sticky'),
		)
		expect(unpinned).toStrictEqual([])
		expect(named.querySelectorAll('th.d-none.d-sm-table-cell').length).toBeGreaterThan(0)
	})

	it('pins the Value header and every row header of the responsive table of the viewport shape only', () => {
		const heights = collectNames(CLASS_NAMES.veneer.utilities.svh)
		const standing = createMatrix(
			document,
			'viewport',
			collectMatrix(heights, 'svh'),
			'sizing-small-viewport-height-title',
		)
		const [base, responsive] = standing.querySelectorAll('table')
		expect(base?.querySelectorAll('.position-sticky')).toHaveLength(0)
		const pinned = [...requireValue(responsive).querySelectorAll('thead th:first-child, tbody th')]
		expect(pinned).toHaveLength(1 + 4)
		expect(
			pinned.filter((cell) =>
				['position-sticky', 'start-0', 'z-1'].some((token) => !cell.classList.contains(token)),
			),
		).toStrictEqual([])
		expect(responsive?.querySelectorAll('.position-sticky')).toHaveLength(pinned.length)
	})

	it('clips the prose stack at its own edge, so a nowrap token never widens the page', () => {
		const stack = createMatrix(
			document,
			'prose',
			collectMatrix(['text-wrap', 'text-nowrap'], 'text'),
			'text-wrapping-title',
		)
		expect(stack.classList.contains('vstack')).toBe(true)
		expect(stack.classList.contains('overflow-hidden')).toBe(true)
	})

	it('stands a viewport family across one body row under its values, where a sized family takes a row each', () => {
		const heights = Object.values(CLASS_NAMES.veneer.utilities.svh).filter(
			(name) => typeof name === 'string',
		)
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
			heights.map((name) => `${name} bg-primary bg-opacity-50 border border-primary small`),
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

	it('shows responsive viewport heights in breakpoint columns over value rows beside the base baseline', () => {
		const heights = collectNames(CLASS_NAMES.veneer.utilities.svh)
		const standing = createMatrix(
			document,
			'viewport',
			collectMatrix(heights, 'svh'),
			'sizing-small-viewport-height-title',
		)
		const tables = standing.querySelectorAll('table')
		expect(tables).toHaveLength(2)
		const base = requireValue(tables[0])
		expect(base.querySelectorAll('tbody tr')).toHaveLength(1)
		expect([...base.querySelectorAll('td')].map((cell) => cell.children.length)).toEqual([
			1, 1, 1, 1,
		])
		const responsive = requireValue(tables[1])
		expect([...responsive.querySelectorAll('thead th')].map((cell) => cell.textContent)).toEqual([
			'Value',
			'sm',
			'md',
			'lg',
			'xl',
			'xxl',
		])
		for (const row of responsive.querySelectorAll('tbody tr')) {
			const value = requireValue(row.querySelector('th')).textContent
			expect(
				[...row.querySelectorAll('td')].map((cell) => cell.firstElementChild?.textContent),
			).toEqual(['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => `svh-${breakpoint}-${value}`))
		}
		expect(responsive.querySelectorAll('tbody tr')).toHaveLength(4)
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
			expect([...host.querySelectorAll('thead th')].map((cell) => cell.className)).toStrictEqual([
				'',
				'min-w-24 min-w-lg-0',
				'min-w-12 min-w-lg-0',
				'min-w-36 min-w-lg-0',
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

	it('shows a dash named None for a module that writes no class', () => {
		const empty = ENGINE_ROWS.filter((row) => row.classes.length === 0)
		expect(empty.map((row) => row.module)).toEqual(
			expect.arrayContaining(['Lock', 'Placement', 'Hold']),
		)
		const host = mount(createEngineTable(document, ENGINE_ROWS))
		try {
			const cells = [...host.querySelectorAll('tbody tr')].map((row) =>
				requireValue(row.querySelector('td')),
			)
			expect(cells).toHaveLength(ENGINE_ROWS.length)
			const dashed = cells.filter((_, index) => ENGINE_ROWS[index]?.classes.length === 0)
			const listed = cells.filter((_, index) => (ENGINE_ROWS[index]?.classes.length ?? 0) > 0)
			expect(dashed).toHaveLength(empty.length)
			// A module with classes lists them and draws no dash.
			expect(listed.filter((cell) => cell.querySelector('[aria-hidden="true"]') !== null)).toEqual(
				[],
			)
			expect(
				dashed.map((cell) => [
					cell.textContent,
					readName(cell),
					cell.querySelector('[aria-hidden="true"]')?.textContent,
					cell.querySelector('.visually-hidden')?.textContent,
				]),
			).toStrictEqual(dashed.map(() => ['—None', 'None', '—', 'None']))
		} finally {
			host.remove()
		}
	})
})

describe('createSection', () => {
	afterEach(() => teardown.destroy())
	const display = requireValue(SECTIONS.find((section) => section.id === 'display'))
	it('keeps disabled engine triggers in their Bootstrap focus order after boot and the frozen alert off the dismiss route', () => {
		const host = mount(
			fillScreens(createShell(document, 'light'), createScreen, SECTIONS, SCREEN_FAMILIES),
		)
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

	it('stands each minimum width at its own length, and holds a lifted floor until its breakpoint', () => {
		const adopted = adoptSheet(`${sheet}\n${appSheet}`)
		const host = mount(document.createElement('div'))
		try {
			const floors = [12, 18, 24, 30, 36]
			const bars = floors.map((floor) => createShape(document, 'floor', `min-w-${floor}`))
			const bare = createShape(document, 'floor', 'min-w-0')
			const lifts = ['sm', 'xxl'].map((breakpoint) =>
				createShape(document, 'floor', `min-w-${breakpoint}-0`),
			)
			host.append(...bars, bare, ...lifts)
			const root = Number.parseFloat(readStyle(document.documentElement, 'font-size'))
			expect(bars.map((bar) => bar.getBoundingClientRect().width / root)).toStrictEqual(floors)
			expect(bare.getBoundingClientRect().width / root).toBeLessThan(12)
			expect(lifts.map((lift) => lift.getBoundingClientRect().width / root === 12)).toStrictEqual(
				['(min-width: 576px)', '(min-width: 1400px)'].map((query) => !matchMedia(query).matches),
			)
		} finally {
			host.remove()
			adopted.release()
		}
	})

	it('clips each sizing bar to its rounded track and keeps each percentage bar at its parent percentage, where an unclipped track lets the bar paint over its border', () => {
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
					expect(bar.getBoundingClientRect().right).toBeLessThanOrEqual(
						frame.getBoundingClientRect().right + 1,
					)
					expect(bar.getBoundingClientRect().bottom).toBeLessThanOrEqual(
						frame.getBoundingClientRect().bottom + 1,
					)
					// The bar's square corner sits on the track's padding corner, which the rounded clip cuts.
					const box = frame.getBoundingClientRect()
					const inset = Number.parseFloat(readStyle(frame, 'border-top-width'))
					expect(getComputedStyle(frame).overflow, `${name}`).toBe('hidden')
					expect(readCornerElement(box, inset), `${name}`).toBe(frame)
					// Control: without the clip the same bar paints that corner over the border.
					frame.classList.remove('overflow-hidden')
					expect(readCornerElement(box, inset), `${name}`).toBe(bar)
					frame.remove()
				}
			}
		} finally {
			host.remove()
			adopted.release()
		}
	})

	it.each(CONTRAST_LOOKS)(
		'fills every demonstration bar so its edge reads 3:1 and its body 1.5:1 against its track in the $name look, beside the stock subtle pair',
		(look) => {
			for (const text of [sheet, appSheet, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			for (const [template, name, select] of DEMONSTRATION_FILLS) {
				const stock =
					'<div data-stock class="bg-primary-subtle border border-primary-subtle p-3">Stock</div>'
				const fixture = renderContrastLook(
					look,
					'',
					`${stock}${createShape(document, template, name).outerHTML}`,
				)
				teardown.add(() => fixture.remove())
				const surface = requireValue(fixture.querySelector('[data-surface="body"]'))
				const bar = select(requireValue(surface.children[1]))
				const track = requireValue(bar.parentElement)
				expect(
					readPaintContrast(bar, track, 'border-top-color'),
					`${look.name} ${name} edge`,
				).toBeGreaterThanOrEqual(3)
				expect(
					readPaintContrast(bar, track, 'background-color'),
					`${look.name} ${name} body`,
				).toBeGreaterThanOrEqual(1.5)
				// Control: the stock subtle pair on the same surface reads under both bars.
				const control = requireValue(surface.querySelector('[data-stock]'))
				expect(readPaintContrast(control, surface, 'border-top-color')).toBeLessThan(3)
				expect(readPaintContrast(control, surface, 'background-color')).toBeLessThan(1.5)
			}
		},
	)
	it('renders every Veneer viewport height in the Sizing matrix of the shell, side by side in one row', () => {
		const host = mount(
			fillScreens(createShell(document, 'light'), createScreen, SECTIONS, SCREEN_FAMILIES),
		)
		try {
			const names = Object.values(CLASS_NAMES.veneer.utilities.svh).filter(
				(name) => typeof name === 'string',
			)
			const sizing = requireValue(host.querySelector('#sizing'))
			const figure = requireValue(sizing.querySelector('#sizing-small-viewport-height'))
			const matrix = requireValue(figure.querySelector('table'))
			expect(figure.querySelector('#sizing-small-viewport-height-title')?.textContent).toBe(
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
			expect(figure.querySelector('.ratio, .overflow-hidden')).toBeNull()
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
				const entries = Object.entries(CLASS_NAMES.veneer.utilities.svh).flatMap(([key, name]) =>
					typeof name === 'string' ? [[key, name] as const] : [],
				)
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
				expect(readCardReach(small)).toBeCloseTo(0, 0)
				// Control: put the responsive card beside the minimum card, then stretch the row.
				// The shipped responsive card occupies its own row.
				const grid = requireValue(small.closest('.row'))
				for (const column of grid.children) column.classList.remove('col-12', 'col-lg-12')
				grid.classList.remove('align-items-start')
				expect(readCardReach(small) > 50).toBe(width === 1280)
			} finally {
				host.remove()
				adopted.release()
				await browserPage.viewport(original.width, original.height)
			}
		},
	)

	it('orders shadows by size, leaves contextual colors on the page surface, and stands each shadow on a light stage', () => {
		const host = createScreen(
			document,
			requireValue(SECTIONS.find(({ id }) => id === 'shadows')),
			SCREEN_FAMILIES,
		)
		expect(
			[...host.querySelectorAll('#shadows tbody th')].map((row) => row.textContent),
		).toStrictEqual(['none', 'sm', 'default', 'lg'])
		for (const name of ['primary', 'secondary', 'success', 'danger', 'warning', 'info'])
			expect(createSpecimen(document, 'text', `text-${name}`).hasAttribute('data-bs-theme')).toBe(
				false,
			)
		// A shadow stands on a fixed light stage, because a dark shadow vanishes on a dark surface.
		expect(createSpecimen(document, 'raise', 'shadow').getAttribute('data-bs-theme')).toBe('light')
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
			const host = mount(
				fillScreens(
					createShell(document, 'light'),
					createScreen,
					SECTIONS.filter(({ id }) => id === 'overflow'),
					SCREEN_FAMILIES,
				),
			)
			host.setAttribute('data-workbench-area', 'reference')
			requireValue(host.querySelector('#contents')).classList.remove('d-xl-none')
			requireValue(host.querySelector('main')).classList.add('col-xl-9')
			try {
				requireValue(host.querySelector<HTMLElement>('[data-workbench-screen="overflow"]')).hidden =
					false
				for (const width of [390, 1280]) {
					await browserPage.viewport(width, 844)
					expect(
						[...host.querySelectorAll('#overflow figure')].map((figure) => figure.id),
					).toStrictEqual([
						'overflow-both-axes',
						'overflow-horizontal-axis',
						'overflow-vertical-axis',
					])
					const scrollers = [...host.querySelectorAll('#overflow td [role="region"]')]
					expect(scrollers).toHaveLength(72)
					// A person scrolls sideways where the resolved horizontal overflow scrolls.
					const sideways = scrollers.filter((scroller) =>
						['auto', 'scroll'].includes(getComputedStyle(scroller).overflowX),
					)
					const still = scrollers.filter((scroller) => !sideways.includes(scroller))
					// A frame spills where both axes resolve to visible, as an inactive responsive class does.
					const spills = scrollers.filter((scroller) => {
						const style = getComputedStyle(scroller)
						return style.overflowX === 'visible' && style.overflowY === 'visible'
					})
					expect(sideways.length).toBeGreaterThan(0)
					expect(still.length).toBeGreaterThan(0)
					expect(spills).toHaveLength(width === 390 ? 63 : 27)
					const hintText = 'Scroll sideways.'
					for (const scroller of scrollers) {
						// The frame scrolls only because its first line exceeds its inner width.
						expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
						expect(scroller.scrollWidth - scroller.clientWidth).toBeGreaterThanOrEqual(10)
						// Only a cell whose frame spills below it reserves room under it.
						const cell = getComputedStyle(requireValue(scroller.closest('td')))
						expect([cell.paddingTop, cell.paddingBottom]).toStrictEqual([
							'8px',
							spills.includes(scroller) ? '48px' : '8px',
						])
					}
					expect(readHintedLabels(scrollers, hintText)).toStrictEqual(readFrameLabels(sideways))
					// Control: a hint planted before a row that does not scroll sideways breaks the reading.
					const planted = document.createElement('p')
					planted.textContent = hintText
					requireValue(still[0]).before(planted)
					try {
						expect(readHintedLabels(scrollers, hintText)).not.toStrictEqual(
							readFrameLabels(sideways),
						)
					} finally {
						planted.remove()
					}
					for (const frame of spills) {
						const cell = requireValue(frame.closest('td')).getBoundingClientRect()
						const last = requireValue(frame.querySelector('p:last-child'))
						expect(cell.bottom - last.getBoundingClientRect().bottom).toBeGreaterThan(0)
						// The first line spills past its frame and stops short of the next cell's content box,
						// or of the table's right edge in the last column, with room to spare.
						const line = document.createRange()
						line.selectNodeContents(requireValue(frame.querySelector('p')))
						const next = frame.closest('td')?.nextElementSibling
						const limit =
							next === null || next === undefined
								? requireValue(frame.closest('table')).getBoundingClientRect().right
								: next.getBoundingClientRect().left +
									Number.parseFloat(getComputedStyle(next).paddingLeft)
						expect(limit - line.getBoundingClientRect().right).toBeGreaterThanOrEqual(10)
					}
					for (const table of host.querySelectorAll('#overflow .table-responsive')) {
						expect(table.scrollHeight).toBe(table.clientHeight)
						// The table scrolls sideways at 390 and fits its card at 1280.
						expect(table.scrollWidth > table.clientWidth).toBe(width === 390)
					}
					// The reservation below a frame holds the spill and no more, so the section stays a
					// readable length; the square the specimens stood in made it a wall.
					expect(
						requireValue(host.querySelector('#overflow')).getBoundingClientRect().height,
						`${width}`,
					).toBeLessThanOrEqual(2500)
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
			expect(host.querySelector(':scope > p')?.textContent).toBe(display.lead)
			expect([...host.querySelectorAll('figure')].map((figure) => figure.id)).toStrictEqual([
				'display-display-values',
			])
			expect(host.querySelector('figure')?.parentElement?.className).toBe('col-12 col-lg-12 d-flex')
			expect(readName(requireValue(host.querySelector('figure')))).toBe('Display values')
		} finally {
			host.remove()
		}
	})

	it('gives each templated row its figure and an unpaired family a full-width column', () => {
		const spacing = requireValue(SECTIONS.find((section) => section.id === 'spacing'))
		const rows = OWNERSHIP.filter((owner) => owner.section === 'spacing')
		const element = createSection(document, spacing, FAMILIES)
		// The tabs group the figures by edge, so the figures keep one place each and no fixed order.
		expect([...element.querySelectorAll('figure')].map((figure) => figure.id).sort()).toStrictEqual(
			rows
				.map((owner) => `spacing-${requireValue(owner.title).toLowerCase().replaceAll(' ', '-')}`)
				.sort(),
		)
		const shadows = requireValue(SECTIONS.find((section) => section.id === 'shadows'))
		expect(
			createSection(document, shadows, FAMILIES).querySelector('figure')?.parentElement?.className,
		).toBe('col d-flex col-12 col-lg-12')
	})

	it('hints that a matrix with infix columns scrolls below the xl breakpoint, and no other', () => {
		const host = mount(createSection(document, display, FAMILIES))
		try {
			const hints = [...host.querySelectorAll('figure p')]
			expect(hints.map((hint) => [hint.className, hint.textContent.trim()])).toStrictEqual([
				[
					'd-flex d-lg-none align-items-center gap-2 small text-body-secondary mb-2',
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
			// The matrix stands in the Gap tab's pane, which shows only once its tab is selected.
			requireValue(figure.closest('.tab-pane')).classList.add('active')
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

	it('gives the caption of a bare figure the chips and the gaps of a card caption at 390 and 1280 px, on no surface of its own', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'stretched-link'))
		const host = mount(createSection(document, section, FAMILIES))
		try {
			const [bare, card] = ['stretched-link-card', 'stretched-link-media'].map((id) =>
				requireValue(host.querySelector(`#${id} > figcaption`)),
			)
			const captions = [requireValue(bare), requireValue(card)]
			for (const width of [390, 1280]) {
				await browserPage.viewport(width, 844)
				const readings = captions.map((caption) => {
					const parts = [...caption.children]
					const boxes = parts.map((part) => part.getBoundingClientRect())
					const chips = [...requireValue(parts[1]).children]
					return {
						parts: parts.map((part) => part.localName),
						gaps: boxes
							.slice(1)
							.map((box, index) => Math.round(box.top - requireValue(boxes[index]).bottom)),
						chips: [
							...new Set(
								chips.map((chip) =>
									[
										chip.localName,
										chip.className,
										chip.getBoundingClientRect().height,
										readStyle(chip, 'background-color'),
										readStyle(chip, 'border-top-width'),
									].join(' '),
								),
							),
						],
					}
				})
				expect(readings[0], `${width}`).toStrictEqual(readings[1])
				expect(readings[0]?.parts).toStrictEqual(['span', 'div', 'span'])
				expect(readings[0]?.gaps).toStrictEqual([8, 8])
				expect(readings[0]?.chips).toHaveLength(1)
			}
			expect(captions.map((caption) => caption.className)).toStrictEqual([
				'small mt-3 px-1',
				'card-footer small bg-body-tertiary py-3',
			])
			expect(
				[...requireValue(bare).querySelectorAll('code')].map((code) => code.textContent),
			).toEqual(['card', 'stretched-link'])
		} finally {
			host.remove()
			adopted.release()
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('pairs a bare figure with the card before it, and gives the grid to the one that an odd run leaves over', () => {
		const strays = SECTIONS.flatMap((section) => {
			const element = createSection(document, section, FAMILIES)
			return [...element.querySelectorAll('.row')]
				.filter((row) => row.closest('figure') === null)
				.flatMap((row) => {
					const wide = [...row.children].map((cell) => cell.classList.contains('col-lg-12'))
					return [...row.children].filter(
						(_cell, index) =>
							wide[index] === false &&
							wide[index + 1] !== false &&
							(index - wide.lastIndexOf(true, index)) % 2 === 1,
					)
				})
				.map((cell) => cell.querySelector('figure')?.id ?? section.id)
		})
		expect(strays).toStrictEqual([])
		// Control: the compound field, a bare figure after an even run of cards, is authored with no span.
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'input-group'))
		const compound = createSection(document, section, FAMILIES).querySelector(
			'figure[aria-labelledby="input-group-compound-field-title"]',
		)
		expect(compound?.classList.contains('card')).toBe(false)
		expect(compound?.parentElement?.className).toBe('col d-flex col-12 col-lg-12')
	})

	it('lists each caption class as its own unbreakable token in every figure', () => {
		const captions = SECTIONS.flatMap((section) => [
			...createSection(document, section, FAMILIES).querySelectorAll(
				'figure.card > figcaption, figure > figcaption.mt-3',
			),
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
						(code.parentElement?.classList.contains('gap-2')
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
		expect([...element.children].map((child) => child.tagName)).toStrictEqual(['H1', 'SPAN', 'P'])
	})
})

describe('page and overview composition', () => {
	it('hides empty shell guidance while either navigation has matches', () => {
		const adopted = adoptSheet(sheet + appSheet)
		const shell = mount(createShell(document, 'light'))
		try {
			for (const selector of ['#go-to [data-vn-empty]', '#contents-empty']) {
				const empty = requireValue(shell.querySelector<HTMLElement>(selector))
				empty.hidden = true
				expect(getComputedStyle(empty).display).toBe('none')
				empty.hidden = false
				expect(getComputedStyle(empty).display).not.toBe('none')
			}
		} finally {
			shell.remove()
			adopted.release()
		}
	})

	it('marks the inline shell Board current on Overview', () => {
		const shell = createShell(document, 'light')
		const current = shell.querySelectorAll('[data-workbench-examples] [aria-current]')
		expect(current).toHaveLength(1)
		expect(current[0]?.getAttribute('href')).toBe('#board')
	})

	it.each(['Light', 'Dark', 'System', 'Theme: Default', 'Go to'])(
		'gives the %s shell header button an icon',
		(label) => {
			const shell = createShell(document, 'light')
			const button = requireValue(
				[...shell.querySelectorAll('header button')].find((entry) => readName(entry) === label),
			)
			expect(button.querySelector('svg')).not.toBeNull()
		},
	)

	it('scopes shell selection and supplies palette key hints and empty guidance', () => {
		const shell = createShell(document, 'light')
		const shortcut = requireValue(shell.querySelector('header kbd'))
		expect(shortcut.classList.contains('keycap')).toBe(true)
		expect([...shortcut.querySelectorAll('kbd')].map((key) => key.textContent)).toEqual([
			inferModifier(navigator.userAgent),
			'K',
		])
		expect(shell.querySelectorAll('#go-to .modal-footer kbd.keycap')).toHaveLength(4)
		// A phone has no such keys, so the row of them shows from sm.
		const footer = requireValue(shell.querySelector('#go-to .modal-footer'))
		expect(footer.className).toBe(
			'modal-footer d-none d-sm-flex justify-content-start gap-3 small text-body-secondary',
		)
		expect(footer.getAttribute('aria-hidden')).toBe('true')
		expect([...footer.children].map((hint) => hint.textContent)).toEqual([
			'↑ ↓ move',
			'Enter go',
			'Esc back',
		])
		// The shell opts in to the check, disabled, field, outline, and progress scopes.
		expect(
			Object.values(CLASS_NAMES.veneer.modifiers.contrast)
				.filter((name) => name !== CLASS_NAMES.veneer.modifiers.contrast.none)
				.map((name) => shell.classList.contains(name)),
		).toEqual([true, true, true, true, true])
		expect(shell.classList.contains(CLASS_NAMES.veneer.modifiers.contrast.none)).toBe(false)
		// Go to and Contents carry no selection scope, so each active item takes Bootstrap's solid fill.
		expect(shell.querySelector('#go-to-list')?.classList).toHaveLength(0)
		expect(shell.querySelector('#contents-panel nav')?.classList).toHaveLength(0)
		expect(
			[...shell.querySelectorAll('#go-to .modal-footer kbd')].map((key) => key.textContent),
		).toEqual(['↑', '↓', 'Enter', 'Esc'])
		const empty = requireValue(shell.querySelector('#contents-empty'))
		expect(empty.querySelector('svg')).toBeNull()
		expect(empty.querySelector('p')?.textContent).toBe('Check the spelling, or clear the search.')
		const restore = requireValue(empty.querySelector('button'))
		expect(readName(restore)).toBe('Clear search')
		expect(restore.className).toBe('btn btn-body btn-sm')
		expect(restore.getAttribute('command')).toBe('--clear')
		expect(restore.getAttribute('commandfor')).toBe('contents-search')
	})

	it('joins one Contents clear to the shell field and indents its links', () => {
		const shell = createShell(document, 'light')
		const field = requireValue(shell.querySelector('#contents-search'))
		// A search field's implicit role is searchbox, and its Clear follows it in its group, so the
		// library hides the field's native cancel control beside it.
		expect(field.getAttribute('type')).toBe('search')
		expect(field.hasAttribute('role')).toBe(false)
		expect(field.parentElement?.querySelectorAll('#contents-clear')).toHaveLength(1)
		expect(field.matches(':has(~ button[command="--clear"])')).toBe(true)
		for (const link of shell.querySelectorAll('#contents-panel nav a'))
			expect(link.getAttribute('aria-level')).toBe('2')
	})

	it('keeps compact shell intros and opens their details at full width', () => {
		const shell = createShell(document, 'light')
		for (const stage of shell.querySelectorAll('[data-workbench-stage]')) {
			expect(stage.querySelector('h1')?.classList.contains('fs-3')).toBe(true)
			const toggle = requireValue(stage.querySelector('button[data-bs-toggle="collapse"]'))
			const target = requireValue(toggle.getAttribute('aria-controls'))
			expect(stage.querySelector(`#${target}`)?.classList.contains('collapse')).toBe(true)
			expect(readName(toggle)).toBe('About')
			expect(toggle.firstElementChild?.classList.contains('bi-info-circle')).toBe(true)
			expect(toggle.parentElement?.className).toBe(
				PAGE_SECTIONS.some((entry) => entry.id === stage.id)
					? 'd-flex align-items-center gap-2 flex-wrap flex-md-nowrap flex-md-shrink-0'
					: 'd-flex flex-shrink-0 align-items-center gap-2',
			)
			expect(toggle.parentElement?.parentElement?.className).toContain(
				'flex-lg-nowrap justify-content-lg-between',
			)
		}
	})

	it('steps each page head 4, 12, and 24 px from its title to its first card at 390 px', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		await browserPage.viewport(390, 844)
		const host = mount(document.createElement('div'))
		host.className = 'px-3'
		try {
			for (const section of [...EXAMPLE_SECTIONS, ...PAGE_SECTIONS]) {
				const stage = createExample(document, section)
				const card = stage.appendChild(document.createElement('div'))
				card.className = 'card'
				host.replaceChildren(stage)
				const title = requireValue(stage.querySelector('h1')).getBoundingClientRect()
				const button = requireValue(stage.querySelector('button'))
				const lead = requireValue(
					button.parentElement?.previousElementSibling,
				).getBoundingClientRect()
				const badge = requireValue(button.previousElementSibling).getBoundingClientRect()
				const about = button.getBoundingClientRect()
				const gaps = [
					lead.top - title.bottom,
					about.top - lead.bottom,
					card.getBoundingClientRect().top - about.bottom,
				].map((gap) => Math.round(gap * 10) / 10)
				expect([section.id, ...gaps]).toStrictEqual([section.id, 4, 12, 24])
				expect(badge.top).toBeGreaterThan(about.top)
				expect(badge.bottom).toBeLessThan(about.bottom)
			}
		} finally {
			host.remove()
			adopted.release()
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('shows shell component previews for every page and leads each plate with its figure', () => {
		const overview = createOverview(document)
		const gallery = requireValue(overview.querySelector('[data-workbench-gallery]'))
		expect([...gallery.querySelectorAll('a')].map((link) => link.hash)).toEqual(
			PAGE_SECTIONS.map((section) => `#${section.id}`),
		)
		expect(gallery.querySelectorAll('img, iframe, button, input')).toHaveLength(0)
		for (const plate of overview.querySelectorAll('ol > li')) {
			expect(plate.querySelector('a')?.textContent?.split(' ')).toHaveLength(2)
			expect(plate.querySelector('p')?.firstElementChild?.tagName).toBe('STRONG')
		}
		expect(overview.querySelector('ol')?.classList.contains('gap-3')).toBe(true)
	})

	it('separates shell footer facts with vertical rules', () => {
		const shell = createShell(document, 'light')
		expect(shell.querySelectorAll('footer .list-inline-item')).toHaveLength(3)
		expect(shell.querySelectorAll('footer .vr[aria-hidden="true"]')).toHaveLength(2)
	})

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
					for (const target of value === null ? [] : value.replace(/^#/u, '').split(' '))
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
				const action = requireValue(overview.querySelector('a.btn-body'))
				expect(readName(action)).toBe('Pages')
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
		expect(list.className).toBe('d-flex flex-wrap gap-2')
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
	it('keeps provenance in descriptions and navigation continuous across the rail', () => {
		const shell = mount(
			fillScreens(createShell(document, 'light'), createScreen, SECTIONS, SCREEN_FAMILIES),
		)
		try {
			for (const [index, section] of SECTIONS.entries()) {
				const link = requireValue(
					shell.querySelector<HTMLElement>(`#contents-panel a[href="#${section.id}"]`),
				)
				const option = requireValue(shell.querySelector(`#go-to a[href="#${section.id}"]`))
				link.hidden = false
				expect(readText(link)).toBe(section.title)
				expect(readName(option)).toBe(section.title)
				const marked =
					['layout', 'content', 'forms', 'components', 'blocks', 'helpers', 'utilities'].includes(
						section.group,
					) &&
					(section.kind === 'native' || section.kind === 'veneer-class')
				for (const row of [link, option]) {
					expect(row.hasAttribute('aria-describedby')).toBe(marked)
					expect(
						document.getElementById(row.getAttribute('aria-describedby') ?? '')?.textContent,
					).toBe(marked ? 'Veneer addition' : undefined)
				}
				// The mark of a Veneer addition is one glyph at the end of the row, with no badge.
				expect(link.querySelectorAll('svg.bi-layers-half')).toHaveLength(marked ? 1 : 0)
				expect(link.querySelector('.badge')).toBeNull()
				const screen = requireValue(shell.querySelector(`[data-workbench-screen="${section.id}"]`))
				const navigation = requireValue(
					screen.querySelector(`nav[aria-label="${section.title} reference navigation"]`),
				)
				expect(
					[...navigation.querySelectorAll('a')].map((anchor) => anchor.getAttribute('href')),
				).toEqual([
					`#${SECTIONS[index - 1]?.id ?? 'reference'}`,
					...(SECTIONS[index + 1] === undefined ? [] : [`#${SECTIONS[index + 1]?.id}`]),
				])
				const badge = requireValue(screen.querySelector('h1 + .badge'))
				expect(badge.textContent).toBe(
					section.kind === 'native'
						? 'Veneer engine'
						: section.kind === 'veneer-class'
							? 'Veneer styles'
							: section.kind === 'veneer-engine'
								? 'Bootstrap + engine'
								: 'Bootstrap',
				)
			}
			for (const section of [...EXAMPLE_SECTIONS, ...PAGE_SECTIONS]) {
				expect(shell.querySelector(`#contents-panel a[href="#${section.id}"]`)).toBeNull()
				expect(
					shell.querySelector(`nav[aria-label="${section.title} reference navigation"]`),
				).toBeNull()
			}
		} finally {
			shell.remove()
		}
	})

	it('authors flat parent rows and single-element link rows for the Contents Tree and targets its clear command', () => {
		const shell = createShell(document, 'light')
		const tree = requireValue(shell.querySelector('#contents-panel [data-vn-tree]'))
		expect(tree.getAttribute('role')).toBe('tree')
		expect(readName(tree)).toBe('Sections')
		const parents = [...tree.querySelectorAll(':scope > [aria-level="1"]')]
		expect(parents.length).toBeGreaterThan(0)
		// Every group starts collapsed, with its rows hidden before the Tree boots.
		expect(parents.every((parent) => parent.getAttribute('aria-expanded') === 'false')).toBe(true)
		const leaves = [...tree.querySelectorAll(':scope > [aria-level="2"]')]
		expect(leaves.length).toBeGreaterThan(90)
		expect(leaves.filter((leaf) => !(leaf instanceof HTMLElement) || !leaf.hidden)).toStrictEqual(
			[],
		)
		expect(
			leaves.every(
				(leaf) =>
					leaf.localName === 'a' &&
					leaf.getAttribute('role') === 'treeitem' &&
					leaf.hasAttribute('href') &&
					leaf.querySelector('a') === null,
			),
		).toBe(true)
		const clear = requireValue(shell.querySelector('#contents-clear'))
		expect(clear.getAttribute('command')).toBe('--clear')
		expect(clear.getAttribute('commandfor')).toBe('contents-search')
		// The tree is a neutral pills scope: each group row and each leaf is one nav-link pill, and no
		// row wears an inline-axis padding utility because the Tree's own rule spaces both levels.
		expect(tree.classList.contains('nav-pills')).toBe(true)
		expect(tree.classList.contains('nav-body')).toBe(true)
		for (const parent of parents) {
			expect(
				['nav-link', 'fw-semibold', 'py-2', 'py-xl-1', 'mx-2'].every((name) =>
					parent.classList.contains(name),
				),
			).toBe(true)
			expect(parent.classList.contains('text-uppercase')).toBe(false)
			expect(parent.querySelector('svg')).toBeNull()
		}
		for (const row of [...parents, ...leaves]) {
			expect(row.classList.contains('list-group-item')).toBe(false)
			expect(/\bp[sex]-/u.test(row.className)).toBe(false)
		}
		for (const leaf of leaves) {
			expect(
				['nav-link', 'd-flex', 'align-items-center', 'lh-lg', 'py-2', 'py-xl-1', 'mx-2'].every(
					(name) => leaf.classList.contains(name),
				),
			).toBe(true)
			expect(leaf.classList.contains('link-body-emphasis')).toBe(false)
		}
		// The count stands in the row of the title and holds its line while it is empty, so a query
		// moves no row.
		const results = requireValue(shell.querySelector('#contents-results'))
		expect(results.className).toBe(
			'flex-grow-1 text-end small text-body-secondary min-lh-1 ms-2 me-2 me-xl-0',
		)
		expect(results.previousElementSibling?.id).toBe('contents-title')
	})

	it('speaks the Veneer addition description on a marked link row and leaves an unmarked row undescribed', async () => {
		const shell = mount(createShell(document, 'light'))
		try {
			const marked = requireValue(
				shell.querySelector<HTMLElement>('#contents-panel a[href="#image-compare"]'),
			)
			const plain = requireValue(
				shell.querySelector<HTMLElement>('#contents-panel a[href="#typography"]'),
			)
			marked.hidden = false
			plain.hidden = false
			const markedNode = await readAccessibilityNode(marked)
			const plainNode = await readAccessibilityNode(plain)
			expect([
				markedNode.role,
				markedNode.name,
				await readAccessibleDescription(marked),
			]).toStrictEqual(['treeitem', 'Image compare', 'Veneer addition'])
			expect([
				plainNode.role,
				plainNode.name,
				await readAccessibleDescription(plain),
			]).toStrictEqual(['treeitem', 'Typography', undefined])
		} finally {
			shell.remove()
		}
	})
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

	it('includes visible Files pane discovery inside its accessible Contents name', async () => {
		const navigation = mount(
			createContents(document, [{ id: 'examples', title: 'Examples' }], EXAMPLE_SECTIONS),
		)
		try {
			const files = requireValue(navigation.querySelector<HTMLElement>('a[href="#files"]'))
			files.hidden = false
			expect((await readAccessibilityNode(files)).name).toBe('Files')
			expect(files.querySelector('span')).toBeNull()
			expect(navigation.querySelector('a[href="#workspace"]')?.textContent).toBe('Workspace')
		} finally {
			navigation.remove()
		}
	})
	it('links every section by title under its group label, in page order', () => {
		const navigation = createContents(document, GROUPS, SECTIONS)
		const grouped = GROUPS.flatMap((group) =>
			SECTIONS.filter((section) => section.group === group.id),
		)
		expect(navigation.tagName).toBe('NAV')
		const links = [...navigation.querySelectorAll<HTMLElement>('a')]
		for (const link of links) link.hidden = false
		expect(links.map((link) => link.getAttribute('href'))).toStrictEqual(
			grouped.map((section) => `#${section.id}`),
		)
		expect(links.map((link) => readText(link))).toStrictEqual(
			grouped.map((section) => section.title),
		)
		expect([...navigation.querySelectorAll('p')].map((label) => label.textContent)).toStrictEqual(
			GROUPS.filter((group) => !group.area && group.sections.length > 0).map(
				(group) => group.title,
			),
		)
	})

	it('leaves out a group with no section', () => {
		const navigation = createContents(
			document,
			[...GROUPS, { id: 'veneer-empty', title: 'Empty' }],
			SECTIONS,
		)
		expect(navigation.querySelectorAll('p')).toHaveLength(
			GROUPS.filter((group) => !group.area && group.sections.length > 0).length,
		)
	})
})

describe('capture portfolio of the guide', () => {
	// `npm run parity` compares every state, and it reads a full journey run; this reads the registry.
	it('names the capture of every reference section, and of no other', () => {
		const ids = new Set(SECTIONS.map(({ id }) => id))
		const expected = GROUPS.flatMap((group) =>
			group.sections
				.filter(({ id }) => ids.has(id))
				.map(
					({ id }) => `states::reference:${group.id}:${id}::tmp/captures/states/reference::${id}`,
				),
		)
		const row = requireValue(
			guide.split('\n').find((line) => line.startsWith('| Each section id, such as')),
		)
		expect(Array.from(row.matchAll(/`(states::[^`]+)`/gu), ([, cell]) => cell)).toEqual(expected)
	})
})

describe('createScreen', () => {
	it('opens the section with the way back to its group and closes the screen with its neighbors', () => {
		const section = requireValue(SECTIONS.find(({ id }) => id === 'badge'))
		const screen = createScreen(document, section, SCREEN_FAMILIES)
		expect(Array.from(screen.children, (child) => child.localName)).toStrictEqual([
			'section',
			'nav',
		])
		const trail = requireValue(screen.querySelector('section > nav:first-child'))
		expect(trail.getAttribute('aria-label')).toBe('Breadcrumb')
		expect(
			Array.from(trail.querySelectorAll('a'), (link) => [
				link.getAttribute('href'),
				link.textContent,
			]),
		).toStrictEqual([
			['#reference', 'Reference'],
			[
				`#reference-${section.group}`,
				requireValue(GROUPS.find(({ id }) => id === section.group)).title,
			],
		])
		expect(screen.lastElementChild?.getAttribute('aria-label')).toBe('Badge reference navigation')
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
			'modal-dialog modal-dialog-scrollable modal-fullscreen-sm-down',
		)
		const title = requireValue(palette.querySelector('h2'))
		expect([title.id, title.className, title.textContent]).toStrictEqual([
			'go-to-title',
			'visually-hidden',
			'Go to',
		])
		const field = requireValue(palette.querySelector('input'))
		expect(
			[
				'type',
				'autocomplete',
				'data-1p-ignore',
				'data-lpignore',
				'data-bwignore',
				'data-form-type',
				'autocapitalize',
				'autocorrect',
				'spellcheck',
				'enterkeyhint',
				'aria-label',
			].map((name) => field.getAttribute(name)),
		).toStrictEqual([
			'text',
			'off',
			'',
			'true',
			'',
			'other',
			'none',
			'off',
			'false',
			'go',
			'Find a section',
		])
		// The field is named by the words it shows, and the dialog keeps its own name.
		expect(readName(field)).toBe(field.placeholder)
		expect(readName(field)).toBe('Find a section')
		expect(field.hasAttribute('aria-labelledby')).toBe(false)
		expect(palette.getAttribute('aria-labelledby')).toBe('go-to-title')
		// The header is the one of every palette: the spinner stands right after the glyph it replaces.
		const header = requireValue(field.parentElement)
		expect(header.className).toBe('modal-header gap-2')
		expect([...header.children].map((part) => part.getAttribute('class'))).toStrictEqual([
			'visually-hidden',
			'bi bi-search flex-shrink-0 text-body-secondary',
			'spinner-border spinner-border-sm flex-shrink-0',
			'form-control form-control-lg border-0 bg-transparent shadow-none ps-1 pe-0',
			'btn-close flex-shrink-0 p-3',
		])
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
		// The label takes the classes of every palette's group label; the secondary text color keeps
		// 4.5:1 on the dark menu, where a dropdown header's own gray does not.
		const labelClasses =
			'small text-uppercase fw-semibold font-monospace text-body-secondary mb-0 px-3 pt-2 pb-1'
		const recentLabel = requireValue(recent.querySelector('[role="presentation"]'))
		expect(recentLabel.textContent).toBe('Recent')
		expect(recentLabel.className).toBe(labelClasses)
		expect(recentLabel.querySelector('svg')).toBeNull()
		expect(recent.getAttribute('aria-labelledby')).toBe(recentLabel.id)
		const destinations = GROUPS.flatMap((group) => group.sections)
		const links = [...contents.querySelectorAll<HTMLElement>('a')]
		for (const link of links) link.hidden = false
		const options = [...listbox.querySelectorAll('[role="option"]')]
		expect(options.map((option) => option.getAttribute('href'))).toEqual(
			destinations.map((section) => `#${section.id}`),
		)
		expect(options.map((option) => readName(option))).toEqual(
			destinations.map((section) => section.title),
		)
		// Each option takes the grouped Combobox's option classes and carries no glyph.
		expect(options.every((option) => option.className === 'dropdown-item text-wrap ps-4')).toBe(
			true,
		)
		expect(listbox.querySelector('svg')).toBeNull()
		for (const badge of listbox.querySelectorAll('.badge')) {
			expect(badge.className).toBe('badge text-bg-secondary ms-2')
		}
		expect(links.map((link) => readText(link))).toEqual(SECTIONS.map((section) => section.title))
		const named = groups.slice(1)
		const populated = GROUPS.filter((group) => group.sections.length > 0)
		expect(named.map((group) => group.querySelector('[role="presentation"]')?.textContent)).toEqual(
			populated.map((group) => group.title),
		)
		for (const group of named) {
			const label = requireValue(group.querySelector('[role="presentation"]'))
			expect(group.getAttribute('aria-labelledby')).toBe(label.id)
			expect(label.className).toBe(labelClasses)
			expect(label.querySelector('svg')).toBeNull()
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
			GROUPS.filter((group) => !group.area && group.sections.length > 0).length + 1,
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
					['System', 'system', 'button'],
				])
				expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toStrictEqual([
					'false',
					'true',
					'false',
				])
				expect(buttons.map((button) => button.className)).toStrictEqual([
					`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'}`,
					`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'} active`,
					`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'}`,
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
			const pressed = [
				...page.querySelectorAll('header [role="group"] button[aria-pressed="true"]'),
			]
			expect(pressed.map((button) => button.getAttribute('value'))).toStrictEqual([theme])
			const controls = [...page.querySelectorAll('header .btn')]
			expect(controls.map((control) => readName(control))).toStrictEqual([
				'Light',
				'Dark',
				'System',
				'Theme: Default',
				'Go to',
				'Contents',
			])
			const toggles = [...page.querySelectorAll('header .btn[aria-pressed]')]
			expect(toggles.map((control) => control.className)).toStrictEqual(
				toggles.map(
					(control) =>
						`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'}${pressed.includes(control) ? ' active' : ''}`,
				),
			)
			expect(
				controls
					.filter((control) => !toggles.includes(control))
					.map((control) => control.className),
			).toStrictEqual([
				'btn btn-sm btn-body dropdown-toggle',
				'btn btn-sm btn-body d-none d-md-inline-block',
				'btn btn-sm btn-body',
			])
			// Go to opens the palette through the modal data API from md; Contents stays below lg.
			const jump = requireValue(controls.find((control) => readName(control) === 'Go to'))
			expect(
				['type', 'data-bs-toggle', 'data-bs-target', 'aria-keyshortcuts'].map((name) =>
					jump.getAttribute(name),
				),
			).toStrictEqual(['button', 'modal', '#go-to', 'Control+K Meta+K'])
			expect(jump.nextElementSibling?.className).toBe('d-xl-none')
			const status = requireValue(page.querySelector('[role="status"]'))
			expect(readName(status)).toBe('Showcase state')
			expect(status.textContent).toBe(describeState(theme))
		} finally {
			page.remove()
		}
	})

	it('marks the applied theme item active and pressed in the Theme menu and names it on the toggle', () => {
		const packed = mount(createShell(document, 'dark', 'onehalf'))
		const contrasted = mount(createShell(document, 'dark', 'highcontrast'))
		// Control: the same shell without a pack selects Default.
		const plain = mount(createShell(document, 'dark'))
		try {
			for (const [host, expectedValue, expectedLabel, expectedStatus] of [
				[packed, 'onehalf', 'One Half', 'Dark color mode with the One Half theme'],
				[
					contrasted,
					'highcontrast',
					'High contrast',
					'Dark color mode with the High contrast theme',
				],
				[plain, '', 'Default', 'Dark color mode'],
			] as const) {
				const toggle = requireValue(host.querySelector('header button.dropdown-toggle'))
				expect(toggle.getAttribute('data-bs-toggle')).toBe('dropdown')
				expect(toggle.getAttribute('aria-expanded')).toBe('false')
				expect(readName(toggle)).toBe(`Theme: ${expectedLabel}`)
				expect(toggle.querySelector('svg.bi-palette')).not.toBeNull()
				expect(toggle.querySelector('span.d-none.d-sm-inline')?.textContent).toBe(expectedLabel)
				const menu = requireValue(toggle.nextElementSibling)
				expect(menu.className).toBe('dropdown-menu dropdown-menu-end')
				expect(
					[...menu.querySelectorAll<HTMLButtonElement>('button.dropdown-item')].map((item) => [
						item.value,
						item.textContent,
						item.classList.contains('active'),
						item.getAttribute('aria-pressed'),
					]),
				).toStrictEqual([
					['', 'Default', expectedValue === '', String(expectedValue === '')],
					['onehalf', 'One Half', expectedValue === 'onehalf', String(expectedValue === 'onehalf')],
					[
						'highcontrast',
						'High contrast',
						expectedValue === 'highcontrast',
						String(expectedValue === 'highcontrast'),
					],
				])
				expect(
					[...host.querySelectorAll('header [role="group"]')].map((group) =>
						group.getAttribute('aria-label'),
					),
				).toStrictEqual(['Color mode'])
				expect(host.querySelector('[role="status"]')?.textContent).toBe(expectedStatus)
			}
			for (const control of packed.querySelectorAll('header .btn[aria-pressed]')) {
				expect(control.classList.contains('btn-outline-light')).toBe(true)
				expect(control.classList.contains('btn-outline-dark')).toBe(false)
			}
			const controls = requireValue(
				packed.querySelector('header [aria-label="Color mode"]')?.parentElement,
			)
			expect(controls.className).toBe(
				'd-flex flex-shrink-0 align-items-center gap-1 gap-sm-2 ms-auto btn-group-sm text-nowrap',
			)
		} finally {
			packed.remove()
			contrasted.remove()
			plain.remove()
		}
	})

	it('explains the One Half pack to a reader who does not know the name, beside the button that selects it', () => {
		const host = mount(createShell(document, 'light'))
		try {
			const items = [
				...host.querySelectorAll<HTMLButtonElement>('header .dropdown-menu button.dropdown-item'),
			]
			const expected = [
				['Default', 'The colors of Bootstrap.'],
				...PACKS.map((pack) => [pack.label, requireValue(pack.description)] as const),
			]
			expect(items).toHaveLength(expected.length)
			for (const [index, [label, explanation]] of expected.entries()) {
				const item = requireValue(items[index])
				expect(item.textContent.trim()).toBe(label)
				expect(item.getAttribute('title')).toBe(explanation)
				const note = requireValue(
					document.getElementById(requireValue(item.getAttribute('aria-describedby'))),
				)
				expect(note.textContent).toBe(explanation)
				expect(note.classList.contains('visually-hidden')).toBe(true)
				expect(note.closest('header')).not.toBeNull()
			}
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

	it('separates area groups from the reference rail in Contents and Go to', () => {
		const host = mount(createShell(document, 'light'))
		try {
			const labels = [...host.querySelectorAll('#contents-panel nav p')].map(
				(label) => label.textContent,
			)
			expect(labels.slice(0, 3)).toStrictEqual(['Getting started', 'Customize', 'Layout'])
			expect(labels).not.toContain('Examples')
			const first = requireValue(host.querySelector('#contents-panel nav p'))
			expect(
				[...host.querySelectorAll('#contents-panel nav a')]
					.filter(
						(link) =>
							link.getAttribute('data-contents-group') ===
							first.getAttribute('data-contents-group'),
					)
					.map((link) => link.getAttribute('href')),
			).toStrictEqual([
				'#stylesheets',
				'#environments',
				'#javascript',
				'#options',
				'#events',
				'#commands',
				'#state-classes',
				'#focus-management',
			])
			expect(
				[...host.querySelectorAll('#go-to [role="presentation"]')]
					.map((label) => label.textContent)
					.slice(0, 3),
			).toStrictEqual(['Recent', 'Showcase', 'Examples'])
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
			).toStrictEqual(['Light', 'Dark', 'System'])
			expect(readName(requireValue(header.querySelector('button.dropdown-toggle')))).toBe(
				'Theme: Default',
			)
			expect(
				[...header.querySelectorAll('.dropdown-menu button.dropdown-item')].map(
					(button) => button.textContent,
				),
			).toStrictEqual(['Default', 'One Half', 'High contrast'])
			expect(header.querySelector('[role=status]')?.textContent).toBe('Light color mode')
			const trigger = requireValue(header.querySelector('[data-bs-toggle=offcanvas]'))
			expect(readName(trigger)).toBe('Contents')
			expect(trigger.getAttribute('data-bs-target')).toBe('#contents-panel')
			expect(trigger.hasAttribute('aria-expanded')).toBe(false)
			const panel = requireValue(host.querySelector('#contents-panel'))
			expect(panel.classList.contains('offcanvas-xl')).toBe(true)
			expect(
				[...panel.querySelectorAll('nav a')].map((link) => link.getAttribute('href')),
			).toStrictEqual(SECTIONS.map((section) => '#' + section.id))
			const main = requireValue(host.querySelector('main'))
			expect(main.id).toBe('content')
			expect(main.tabIndex).toBe(-1)
			expect(host.querySelectorAll('#board')).toHaveLength(1)
			expect(host.querySelector('[data-workbench-overview] h1')?.id).toBe('overview-title')
		} finally {
			host.remove()
		}
	})

	it('keeps the sticky contents inside its scrolling box from the xl breakpoint', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		await browserPage.viewport(1280, 800)
		const host = mount(createShell(document, 'light'))
		host.setAttribute('data-workbench-area', 'reference')
		try {
			const sticky = requireValue(
				host.querySelector('section[aria-label="Contents"] > .sticky-xl-below'),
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
			...GROUPS.flatMap((group) => SECTIONS.filter((section) => section.group === group.id)).map(
				(section) => section.id,
			),
			'missing',
		])
		expect(
			screens.filter((screen) => !screen.hidden).map((screen) => screen.dataset.workbenchScreen),
		).toStrictEqual(['board'])
		expect(
			screens
				.filter((screen) => !screen.hasChildNodes())
				.map((screen) => screen.dataset.workbenchScreen),
		).toStrictEqual(SECTIONS.map((section) => section.id))
		fillScreens(host, createScreen, SECTIONS, SCREEN_FAMILIES)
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
		).toStrictEqual(GROUPS.filter((group) => !group.area).map((group) => group.title))
		expect(host.querySelector('[data-workbench-examples]')?.classList.contains('d-flex')).toBe(
			false,
		)
	})

	it('counts one Veneer addition in the singular on the reference index and every other count in the plural', () => {
		const counts = [
			...createShell(document, 'light').querySelectorAll('#reference section.card .card-body > p'),
		]
			.map((line) => line.textContent)
			.filter((text) => text.includes(' · '))
		expect(counts).toHaveLength(GROUPS.filter((group) => !group.area).length)
		expect(counts.filter((text) => text.endsWith(' · 1 Veneer addition')).length).toBeGreaterThan(0)
		expect(
			counts.filter(
				(text) => !/ · (?:1 Veneer addition|(?:0|[2-9]|\d{2,}) Veneer additions)$/u.test(text),
			),
		).toStrictEqual([])
	})

	it('labels every command with one word, an icon, or a two-word label the rule lists', () => {
		for (const pack of [undefined, 'onehalf', 'highcontrast'] as const)
			expect(
				readLabelFindings(
					fillScreens(
						createShell(document, 'light', pack),
						createScreen,
						SECTIONS,
						SCREEN_FAMILIES,
					),
				),
			).toStrictEqual([])
	})

	it('carries only registry, engine marker, and icon class tokens, no style attribute, and unique ids', () => {
		const page = fillScreens(createShell(document, 'dark'), createScreen, SECTIONS, SCREEN_FAMILIES)
		// The app authors no class of its own: every token is a registry class, a marker the engine
		// writes that no sheet rule declares, or an icon token.
		const admitted = new Set([
			...REGISTRY,
			UNDECLARED_CLASS_NAMES.slide,
			UNDECLARED_CLASS_NAMES.modal.open,
			UNDECLARED_CLASS_NAMES.hide,
			// Markdown names the language of a code block in this class, and no sheet reads it.
			'language-ts',
			...ICON_TOKENS,
		])
		expect(
			[
				...readClasses(
					fillScreens(createShell(document, 'light'), createScreen, SECTIONS, SCREEN_FAMILIES),
				),
			].filter((token) => !admitted.has(token)),
		).toStrictEqual([])
		expect(ICON_TOKENS).toContain('bi-box-seam')
		expect([...readClasses(page)].filter((token) => !admitted.has(token))).toStrictEqual([])
		expect(page.querySelectorAll('[style]')).toHaveLength(0)
		// The block under a code field repeats the text of the field, so it alone is inert.
		expect(page.querySelectorAll('[inert]:not(.syntax-field pre)')).toHaveLength(0)
		const ids = [...page.querySelectorAll('[id]')].map((element) => element.id)
		expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toStrictEqual([])
		const references = [...page.querySelectorAll('[aria-labelledby]')].flatMap((element) =>
			(element.getAttribute('aria-labelledby') ?? '').split(' '),
		)
		expect(references.length).toBeGreaterThan(0)
		expect(references.filter((id) => !ids.includes(id))).toStrictEqual([])
		// The Commands section's refused figure names a missing target on purpose, and the banner's
		// --mode buttons target the root element outside the shell.
		const refused = [...page.querySelectorAll('#commands-refused [commandfor]')]
		expect(refused.map((element) => element.getAttribute('commandfor'))).toStrictEqual([
			'commands-archived-reference',
		])
		expect(ids).not.toContain('commands-archived-reference')
		const rootModes = [...page.querySelectorAll('[data-workbench-banner] button[command="--mode"]')]
		expect(rootModes.map((element) => element.getAttribute('commandfor'))).toStrictEqual([
			'veneer-root',
			'veneer-root',
			'veneer-root',
		])
		const targets = [
			...page.querySelectorAll('[aria-controls], [data-bs-target], [data-bs-parent], [commandfor]'),
		]
			.filter((element) => !refused.includes(element) && !rootModes.includes(element))
			.flatMap((element) => [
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
				.map((link) => link.getAttribute('href')?.slice(1).split(':~:')[0] ?? '')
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

describe('createTabs', () => {
	it('stands each entry behind a tab that names its pane, with the first tab selected and its pane shown', () => {
		const first = document.createElement('p')
		const second = document.createElement('p')
		const tabs = createTabs(document, 'veneer', 'Veneer groups', [
			{ title: 'Top', body: first },
			{ title: 'End and more', body: second },
		])
		const list = requireValue(tabs.querySelector('ul'))
		expect([readRole(list), readName(list)]).toStrictEqual(['tablist', 'Veneer groups'])
		expect(list.className).toBe('nav nav-tabs mb-4')
		const buttons = [...list.querySelectorAll('button')]
		expect(
			buttons.map((button) => [button.id, button.textContent, button.getAttribute('role')]),
		).toStrictEqual([
			['veneer-tab-top', 'Top', 'tab'],
			['veneer-tab-end-and-more', 'End and more', 'tab'],
		])
		expect(buttons.map((button) => button.getAttribute('aria-selected'))).toStrictEqual([
			'true',
			'false',
		])
		expect(buttons.map((button) => button.getAttribute('data-bs-toggle'))).toStrictEqual([
			'tab',
			'tab',
		])
		const panes = [...tabs.querySelectorAll('[role="tabpanel"]')]
		expect(panes.map((pane) => pane.id)).toStrictEqual([
			'veneer-pane-top',
			'veneer-pane-end-and-more',
		])
		expect(buttons.map((button) => button.getAttribute('aria-controls'))).toStrictEqual(
			panes.map((pane) => pane.id),
		)
		expect(buttons.map((button) => button.getAttribute('data-bs-target'))).toStrictEqual(
			panes.map((pane) => `#${pane.id}`),
		)
		expect(panes.map((pane) => pane.getAttribute('aria-labelledby'))).toStrictEqual(
			buttons.map((button) => button.id),
		)
		expect(panes.map((pane) => pane.classList.contains('active'))).toStrictEqual([true, false])
		expect(panes.map((pane) => pane.firstElementChild)).toStrictEqual([first, second])
		expect(requireValue(tabs.querySelector('.tab-content')).children).toHaveLength(2)
	})
})

describe('reference specimens', () => {
	afterEach(() => teardown.destroy())

	it('stretches the fill specimen where contain letterboxes it, and draws scale-down at the image own smaller size', async () => {
		const adopted = adoptSheet(sheet)
		teardown.add(() => adopted.release())
		const host = mount(document.createElement('div'))
		teardown.add(() => host.remove())
		const contain = appendImageSpecimen(
			host,
			createSpecimen(document, 'image', 'object-fit-contain'),
		)
		const fill = appendImageSpecimen(host, createSpecimen(document, 'image', 'object-fit-fill'))
		const down = appendImageSpecimen(
			host,
			createSpecimen(document, 'image', 'object-fit-scale-down'),
		)
		// Control: the same image without the stretch the fill specimen needs.
		const letterboxed = SPECIMEN_IMAGE.replace(" preserveAspectRatio='none'", '')
		expect(letterboxed).not.toBe(SPECIMEN_IMAGE)
		const plain = appendImageSpecimen(
			host,
			createSpecimen(document, 'image', 'object-fit-fill'),
			letterboxed,
		)
		await Promise.all([contain, fill, down, plain].map((image) => image.decode()))
		// The top band of a square box holds no 2:1 image under contain, and holds the stretched one
		// under fill.
		expect(await readShotPixel(fill, 0.5, 0.12)).not.toStrictEqual(
			await readShotPixel(contain, 0.5, 0.12),
		)
		expect(await readShotPixel(plain, 0.5, 0.12)).toStrictEqual(
			await readShotPixel(contain, 0.5, 0.12),
		)
		// Scale-down keeps an image smaller than its box at its own size, where contain scales it up.
		expect(down.naturalWidth).toBeLessThan(down.width)
		expect(down.naturalHeight).toBeLessThan(down.height)
		expect(contain.naturalWidth).toBeGreaterThan(contain.width)
		expect(await readShotPixel(down, 0.5, 0.28)).not.toStrictEqual(
			await readShotPixel(contain, 0.5, 0.28),
		)
	})

	it('stands the Spacing matrices behind one tab for each edge and the gaps, so one pair of matrices shows at a time in a section of a readable length', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		teardown.add(() => adopted.release())
		await browserPage.viewport(1280, 800)
		try {
			const spacing = requireValue(SECTIONS.find((section) => section.id === 'spacing'))
			const host = mount(createSection(document, spacing, FAMILIES))
			teardown.add(() => host.remove())
			host.style.width = '912px'
			const list = requireValue(host.querySelector('[role="tablist"]'))
			expect(readName(list)).toBe('Spacing groups')
			const tabs = [...list.querySelectorAll<HTMLElement>('[role="tab"]')]
			expect(tabs.map((tab) => tab.textContent)).toStrictEqual(requireValue(spacing.tabs))
			expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toStrictEqual(
				tabs.map((_tab, index) => String(index === 0)),
			)
			const owners = OWNERSHIP.filter((owner) => owner.section === 'spacing')
			expect(
				owners.filter((owner) => !requireValue(spacing.tabs).includes(requireValue(owner.tab))),
			).toStrictEqual([])
			const panes = tabs.map((tab) =>
				requireValue(document.getElementById(requireValue(tab.getAttribute('aria-controls')))),
			)
			for (const [index, pane] of panes.entries()) {
				const tab = requireValue(tabs[index])
				// Each pane holds the matrices of the owners its tab names, and no other.
				expect(
					[...pane.querySelectorAll('figure')].map((figure) => figure.id),
					`${tab.textContent}`,
				).toStrictEqual(
					owners
						.filter((owner) => owner.tab === tab.textContent)
						.map((owner) => buildSpacingSlug(requireValue(owner.title))),
				)
			}
			expect(host.querySelectorAll('figure')).toHaveLength(owners.length)
			// One pane shows at a time, and the section stays under the length of a wall.
			expect(collectVisibleFigureIds(host)).toStrictEqual(
				[...requireValue(panes[0]).querySelectorAll('figure')].map((figure) => figure.id),
			)
			for (const pane of panes) {
				for (const other of panes) other.classList.toggle('active', other === pane)
				expect(collectVisibleFigureIds(host)).toStrictEqual(
					[...pane.querySelectorAll('figure')].map((figure) => figure.id),
				)
				expect(host.getBoundingClientRect().height, `${pane.id}`).toBeLessThanOrEqual(2500)
			}
			// Control: with every pane shown at once, the section is the wall it was.
			for (const pane of panes) pane.classList.add('active')
			expect(host.getBoundingClientRect().height).toBeGreaterThan(2500)
		} finally {
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('draws each wrapping class in a narrow frame, where wrap breaks at the spaces, nowrap keeps one line, and break splits the long token inside the frame', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		teardown.add(() => adopted.release())
		try {
			for (const width of [1280, 390]) {
				await browserPage.viewport(width, 844)
				const text = requireValue(SECTIONS.find((section) => section.id === 'text'))
				const host = mount(createSection(document, text, FAMILIES))
				host.style.width = width === 1280 ? '912px' : '358px'
				try {
					const figure = requireValue(host.querySelector('#text-wrapping-and-breaking'))
					const wrap = readWrapResult(figure, 'wrap')
					const nowrap = readWrapResult(figure, 'nowrap')
					const split = readWrapResult(figure, 'break')
					expect(wrap.lines, `${width} wrap`).toBeGreaterThan(1)
					expect(nowrap.lines, `${width} nowrap`).toBe(1)
					expect(split.lines, `${width} break`).toBeGreaterThan(1)
					// The long token runs past the frame under wrap and nowrap, and stays inside under break.
					expect(wrap.over, `${width} wrap`).toBeGreaterThan(0)
					expect(nowrap.over, `${width} nowrap`).toBeGreaterThan(0)
					expect(split.over, `${width} break`).toBeLessThanOrEqual(0.5)
					// The overspill stays inside the card that holds the frame.
					const card = requireValue(figure.closest('figure')).getBoundingClientRect()
					for (const value of ['wrap', 'nowrap', 'break'])
						for (const line of readLineBoxes(requireValue(figure.querySelector(`.text-${value}`))))
							expect(line.right, `${width} ${value}`).toBeLessThanOrEqual(card.right)
				} finally {
					host.remove()
				}
			}
		} finally {
			await browserPage.viewport(original.width, original.height)
		}
	})

	it.each(CONTRAST_LOOKS)(
		'stands each shadow on a light stage that reads its edge in the $name look, beside a shadow on the card',
		(look) => {
			for (const text of [sheet, appSheet, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const names = ['shadow-sm', 'shadow', 'shadow-lg']
			const markup = names.map((name) => createSpecimen(document, 'raise', name).outerHTML).join('')
			const fixture = renderContrastLook(
				look,
				'',
				`${markup}${names.map((name) => `<div data-control class="${name} rounded p-2">${name}</div>`).join('')}`,
			)
			teardown.add(() => fixture.remove())
			const surface = requireValue(fixture.querySelector('[data-surface="body"]'))
			// A shadow reads as far as black at its alpha darkens the stage behind it.
			for (const name of names) {
				const shadow = requireValue(surface.querySelector(`.bg-body.${name}`))
				expect(readShadowContrast(shadow), `${look.name} ${name}`).toBeGreaterThanOrEqual(1.15)
			}
			// Control: the same shadows on the card read under the bar in the dark looks.
			const unstaged = [...surface.querySelectorAll('[data-control]')].map((control) =>
				readShadowContrast(control),
			)
			expect(unstaged.filter((ratio) => ratio < 1.15)).toHaveLength(
				look.mode === 'dark' ? names.length : 0,
			)
		},
	)

	it.each(CONTRAST_LOOKS)(
		'stages each fixed dark specimen on a lighter stage so it reads apart from it in the $name look, beside the card it vanished into',
		(look) => {
			for (const text of [sheet, appSheet, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			for (const [id, selector] of DARK_SPECIMENS) {
				const section = requireValue(SECTIONS.find((entry) => entry.id === id))
				const planted =
					'<div class="card"><div class="card-body"><div data-control class="bg-dark p-2">Dark</div></div></div>'
				const fixture = renderContrastLook(
					look,
					'',
					`${createSection(document, section, FAMILIES).outerHTML}${planted}`,
				)
				teardown.add(() => fixture.remove())
				const surface = requireValue(fixture.querySelector('[data-surface="body"]'))
				const specimens = [...surface.querySelectorAll(`:scope > section ${selector}`)]
				expect(specimens.length, `${look.name} ${id}`).toBeGreaterThan(0)
				for (const specimen of specimens) {
					const stage = requireValue(
						specimen.closest('.bg-body-secondary') ?? specimen.closest('.card-body'),
					)
					expect(
						readPaintContrast(specimen, stage, 'background-color'),
						`${look.name} ${id}`,
					).toBeGreaterThanOrEqual(1.15)
				}
				// Control: a dark fill on the card itself reads as no fill in the dark looks.
				const control = requireValue(surface.querySelector('[data-control]'))
				const unstaged = readPaintContrast(
					control,
					requireValue(control.closest('.card-body')),
					'background-color',
				)
				expect(unstaged < 1.15, `${look.name} control`).toBe(look.mode === 'dark')
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		"reads every floating label of the Floating labels section at 4.5:1 in the $name look, beside labels held at Bootstrap's stock opacity that fall under it in One Half light alone",
		(look) => {
			for (const text of [sheet, appSheet, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const section = requireValue(SECTIONS.find((entry) => entry.id === 'floating-labels'))
			const fixture = renderContrastLook(
				look,
				'',
				createSection(document, section, FAMILIES).outerHTML,
			)
			teardown.add(() => fixture.remove())
			const surface = requireValue(fixture.querySelector('[data-surface="body"]'))
			const labels = [...surface.querySelectorAll('.form-floating > label')]
			// Two empty inputs, a filled input and a plaintext field, a text area, and a select.
			expect(labels.map((label) => label.textContent)).toEqual([
				'Work email',
				'Password',
				'Consignee',
				'Shipment',
				'Handling notes',
				'Dock door',
			])
			for (const label of labels)
				expect(
					readPaintedContrast(label),
					`${look.name} ${label.textContent}`,
				).toBeGreaterThanOrEqual(4.5)
			// Control: an unlayered scope at Bootstrap's stock opacity leaves the labels under the bar in One Half light.
			const stock = adoptSheet('[data-surface] { --vn-form-floating-label-opacity: 0.65; }')
			teardown.add(() => stock.release())
			expect(labels.filter((label) => readPaintedContrast(label) < 4.5)).toHaveLength(
				look.name === 'One Half light' ? labels.length : 0,
			)
		},
	)

	it('frames the engine table in a card and lets its prose wrap, with the sideways hint only where the table scrolls', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		teardown.add(() => adopted.release())
		try {
			const engine = requireValue(SECTIONS.find((section) => section.id === ENGINE_SECTION))
			for (const [width, scrolls] of [
				[1280, false],
				[390, true],
			] as const) {
				await browserPage.viewport(width, 844)
				const host = mount(createSection(document, engine, FAMILIES))
				host.style.width = width === 1280 ? '912px' : '358px'
				try {
					const region = requireValue(
						host.querySelector<HTMLElement>('[aria-label="Engine modules"]'),
					)
					const card = requireValue(region.closest('.card'))
					expect(card.parentElement).toBe(host)
					expect(requireValue(region.parentElement).className).toBe('card-body')
					expect(region.scrollWidth > region.clientWidth, `${width}`).toBe(scrolls)
					const hint = requireValue(region.previousElementSibling)
					expect(hint.textContent).toBe('Scroll sideways to read every engine column.')
					expect(hint.querySelector('svg.bi-arrow-left-right'), `${width}`).not.toBeNull()
					expect(hint.checkVisibility(), `${width}`).toBe(scrolls)
					// The prose cell wraps, so no word of it is cut at the card edge at a desktop width.
					expect(region.querySelector('td.text-nowrap')).toBeNull()
				} finally {
					host.remove()
				}
			}
		} finally {
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('draws the Images and Figures illustrations in the dark scene palette that the Card section uses, beside the pale scene they drew before', async () => {
		for (const id of ['card', 'images', 'figures']) {
			const section = requireValue(SECTIONS.find((entry) => entry.id === id))
			// A product picture stands on a pale ground of its own, inside a ratio.
			const sources = [
				...createSection(document, section, FAMILIES).querySelectorAll<HTMLImageElement>(
					':not(.ratio) > img',
				),
			].map((image) => image.src)
			expect(sources.length, ``).toBeGreaterThan(0)
			for (const luminance of await Promise.all(
				sources.map((source) => readImageLuminance(source)),
			))
				expect(luminance, ``).toBeLessThan(0.25)
		}
		// Control: the pale scene the sections drew before reads well above the bar.
		const pale =
			"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%23e9ecef'/%3E%3Ccircle cx='100' cy='82' r='38' fill='%236c757d'/%3E%3C/svg%3E"
		expect(await readImageLuminance(pale)).toBeGreaterThan(0.5)
	})

	it('keeps the readonly share link inside its field and each breadcrumb on one line at 390', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		teardown.add(() => adopted.release())
		await browserPage.viewport(390, 844)
		try {
			const group = requireValue(SECTIONS.find((section) => section.id === 'input-group'))
			const inputs = mount(createSection(document, group, FAMILIES))
			inputs.style.width = '358px'
			const crumbs = mount(
				createSection(
					document,
					requireValue(SECTIONS.find((section) => section.id === 'breadcrumb')),
					FAMILIES,
				),
			)
			crumbs.style.width = '358px'
			try {
				const link = requireValue(inputs.querySelector<HTMLInputElement>('input[readonly]'))
				expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth)
				// Control: the longer address the figure held before overflows the same field.
				const before = link.value
				link.value = 'https://larkspur.example/t/LF-2041'
				expect(link.scrollWidth).toBeGreaterThan(link.clientWidth)
				link.value = before
				for (const list of crumbs.querySelectorAll('.breadcrumb'))
					expect(
						new Set(
							[...list.children]
								.map((item) => item.getBoundingClientRect())
								.map((box) => Math.round((box.top + box.bottom) / 2)),
						).size,
						`${list.closest('nav')?.getAttribute('aria-label')}`,
					).toBe(1)
			} finally {
				inputs.remove()
				crumbs.remove()
			}
		} finally {
			await browserPage.viewport(original.width, original.height)
		}
	})

	it('gives every Justify content row its own placement at 390 px', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const adopted = adoptSheet(sheet + appSheet)
		teardown.add(() => adopted.release())
		await browserPage.viewport(390, 844)
		try {
			const flex = requireValue(SECTIONS.find((section) => section.id === 'flex'))
			const host = mount(createSection(document, flex, FAMILIES))
			host.style.width = '358px'
			try {
				const figure = requireValue(host.querySelector('#flex-justify-content'))
				const values = ['around', 'between', 'center', 'end', 'evenly', 'start'] as const
				const placements = values.map((value) => {
					const box = requireValue(figure.querySelector<HTMLElement>(`.justify-content-${value}`))
					const origin = box.getBoundingClientRect().left
					const [first, second] = [...box.children].map((child) =>
						Math.round(child.getBoundingClientRect().left - origin),
					)
					return [value, requireValue(first), requireValue(second)] as const
				})
				expect(new Set(placements.map(([, first, second]) => `${first}:${second}`)).size).toBe(6)
				expect(
					new Set(placements.filter(([value]) => value !== 'between').map(([, first]) => first))
						.size,
				).toBe(5)
			} finally {
				host.remove()
			}
		} finally {
			await browserPage.viewport(original.width, original.height)
		}
	})
})
