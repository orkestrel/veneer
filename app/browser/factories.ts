import type {
	Choice,
	EngineRow,
	ExampleSection,
	PageSection,
	PageInterface,
	FigureInput,
	Group,
	Matrix,
	Owner,
	Pack,
	Section,
	TabInput,
	Template,
	Theme,
} from './types.js'
import { VeneerMarkupPolicy } from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES } from '@src/core'
import {
	BEHAVIORS,
	ENGINE_ROWS,
	EXAMPLE_SECTIONS,
	PAGE_SECTIONS,
	PAGE_FRAGMENTS,
	BREAKPOINTS,
	ENGINE_SECTION,
	FLUID_TEMPLATES,
	FRAGMENTS,
	GROUPS,
	NAMED_TEMPLATES,
	PACK_DEFAULT,
	PACKS,
	SEARCH_ATTRIBUTES,
	SECTIONS,
	SPECIMEN_IMAGE,
	SPECIMEN_THUMBNAIL,
	THEMES,
	VERSIONS,
} from './constants.js'
import {
	buildElement,
	collectFigures,
	collectMatrix,
	collectNames,
	describeState,
	inferModifier,
	renderPattern,
	resolveFigureId,
	selectSurface,
	widenStrayCells,
} from './helpers.js'
import { Dispatch } from './Dispatch.js'
import { Yard } from './Yard.js'
import { Shipment } from './Shipment.js'
import { Mail } from './Mail.js'
import { Accounts } from './Accounts.js'
import { Launch } from './Launch.js'
import { Access } from './Access.js'
import { Article } from './Article.js'
import { ICONS, FALLBACK_TEMPLATE } from './templates.js'

/**
 * Creates one inline Bootstrap Icons glyph from the shipped icon templates.
 *
 * @param document - The document that owns the glyph.
 * @param name - The icon name, a key of `ICONS`.
 * @returns The detached `svg.bi` element, hidden from assistive technology, with no whitespace text
 * between its shapes, so the text of an element that holds it reads only its own words.
 * @throws An `Error` when `ICONS` holds no icon of that name.
 *
 * @example
 * ```ts
 * createIcon(document, 'house').classList.contains('bi-house') // true
 * createIcon(document, 'house').textContent // ''
 * ```
 */
export function createIcon(document: Document, name: string): SVGSVGElement {
	const markup = ICONS[name]
	if (markup === undefined) throw new Error(`The showcase ships no icon named ${name}`)
	const template = document.createElement('template')
	template.innerHTML = new VeneerMarkupPolicy(document.defaultView ?? window).trust(markup)
	const icon = template.content.firstElementChild
	if (!(icon instanceof SVGSVGElement)) throw new Error(`The icon ${name} is not one svg element`)
	for (const node of [...icon.childNodes])
		if (node.nodeType === document.TEXT_NODE && node.textContent?.trim() === '') node.remove()
	return icon
}

/**
 * Creates the specimen one matrix cell shows for one class, on a fixed surface where the class needs
 * one.
 *
 * @param document - The document that owns the specimen.
 * @param template - The specimen shape.
 * @param name - The class the specimen carries.
 * @returns The shape `createShape` draws, or, for a name `selectSurface` puts on a fixed surface and
 * for every `raise` shape, a `div.text-bg-SURFACE.rounded` frame whose `data-bs-theme` is `SURFACE`
 * holding that shape; the frame pads by `p-1`, and by `p-4` around a shadow, which spills past it.
 *
 * @remarks
 * A white or light token shows on a dark frame and a black or dark token on a light frame, so each
 * one stays visible in both color modes. A shadow shows on a light frame in both, because a shadow
 * only darkens and no dark surface shows it.
 *
 * @example
 * ```ts
 * createSpecimen(document, 'padding', 'p-3').classList.contains('p-3') // true
 * createSpecimen(document, 'text', 'text-white').className // 'text-bg-dark rounded p-1'
 * ```
 */
export function createSpecimen(document: Document, template: Template, name: string): HTMLElement {
	const shape = createShape(document, template, name)
	// A shadow darkens whatever lies under it, so it needs a light surface in both color modes.
	const surface = template === 'raise' ? 'light' : selectSurface(name)
	if (surface === undefined) return shape
	const frame = buildElement(
		document,
		'div',
		`text-bg-${surface} rounded ${template === 'raise' ? 'p-4' : 'p-1'}`,
	)
	if (surface === 'light') frame.classList.add('bg-white')
	frame.setAttribute('data-bs-theme', surface)
	frame.append(shape)
	return frame
}

/**
 * Creates the bare shape one matrix cell draws for one class.
 *
 * @param document - The document that owns the shape.
 * @param template - The specimen shape.
 * @param name - The class the shape carries.
 * @returns The detached shape element.
 *
 * @remarks
 * A shape `NAMED_TEMPLATES` lists shows the class name as its text. Every other shape draws a fixed
 * label or none, because the matrix headers name its class: `display` reads `Box`, `align` reads
 * `Text`, `item` numbers its three children, and `float` floats a `Float` label beside a sentence
 * that wraps. Those labels keep a matrix with six infix columns narrow enough to fit a card at
 * 1280 px. The `item`, `float`, `scroll`, `size`, `margin`, `inline`, `column`, `offset`,
 * `gutter`, and `prose` shapes place the class on an element inside the frame they draw; every
 * other shape places it on the returned element. The `edge` shape draws a side class such as
 * `border-top` on its own, and every other border class beside `border`, which supplies the style a
 * width, color, or removal class needs.
 * The `size` track clips its bar to its rounded border, and every shape that stands a demonstration
 * bar fills it with `bg-primary bg-opacity-50` and a `border-primary` edge, which read against a
 * light and a dark surface where the subtle pair vanishes on a dark one. The `margin` shape's bar fills
 * its band inside its margins, and an `auto` margin takes `col-9`, because it shares out spare width.
 * The `scroll` shape draws a `w-50 ratio-4x3` frame around three fixed lines, which `createMatrix`
 * pads below by the room visible overflow spills into, and it hints that the frame scrolls
 * sideways only where its overflow class scrolls that axis, from the breakpoint a responsive class
 * names. The `floor` shape draws a bar as wide as its label or its minimum width, whichever is larger,
 * and a class that lifts a floor stands beside `min-w-12`, the floor it lifts. The `viewport` shape draws one bare bar, which `createViewport` stands
 * beside the other fractions of the viewport height. The `prose` shape sets one sentence with a
 * token longer than its half-width flex frame, so `text-wrap` breaks at the spaces and lets the
 * token run past the frame, `text-nowrap` keeps one line, and `text-break` splits the token.
 *
 * @example
 * ```ts
 * createShape(document, 'text', 'text-white').className // 'text-white'
 * ```
 */
export function createShape(document: Document, template: Template, name: string): HTMLElement {
	switch (template) {
		case 'swatch':
			return buildElement(
				document,
				'div',
				`${name === 'bg-gradient' ? 'bg-primary ' : ''}${name} border rounded p-3`,
			)
		case 'tint':
			return buildElement(document, 'div', `bg-primary ${name} rounded p-3`)
		case 'edge':
			return buildElement(
				document,
				'div',
				/^border-(?:(?:sm|md|lg|xl|xxl)-)?(?:top|end|bottom|start)$/u.test(name)
					? `${name} p-2 small`
					: `border ${name} p-2 small`,
				name,
			)
		case 'stroke':
			return buildElement(document, 'div', `border border-3 border-primary ${name} p-2 small`, name)
		case 'corner':
			return buildElement(document, 'div', `bg-body-secondary border ${name} p-2 small`, name)
		case 'raise':
			return buildElement(document, 'div', `bg-body ${name} rounded p-2 small`, name)
		case 'display':
			return buildElement(
				document,
				'div',
				`${name} border rounded bg-body-tertiary px-2 small`,
				'Box',
			)
		case 'container': {
			const container = buildElement(document, 'div', `d-flex border rounded p-1 ${name}`)
			container.append(
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-1 small', '1'),
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-1 py-2 small', '2'),
			)
			return container
		}
		case 'stack': {
			const stack = buildElement(document, 'div', `d-flex flex-column border rounded p-1 ${name}`)
			stack.append(
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 small', '1'),
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 small', '2'),
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 small', '3'),
			)
			return stack
		}
		case 'wrap': {
			const frame = buildElement(document, 'div', 'ratio ratio-1x1')
			const container = buildElement(
				document,
				'div',
				/^flex-(?:nowrap|wrap|wrap-reverse)$/u.test(name)
					? `d-flex border rounded align-content-start ${name}`
					: `d-flex flex-wrap border rounded ${name.startsWith('flex-') ? 'align-content-start' : ''} ${name}`,
			)
			for (const label of ['1', '2', '3', '4'])
				container.append(
					buildElement(
						document,
						'span',
						'col-6 flex-shrink-1 border bg-body-tertiary small',
						label,
					),
				)
			frame.append(container)
			return frame
		}
		case 'align':
			return buildElement(
				document,
				'div',
				`${name} border rounded bg-body-tertiary px-2 small`,
				'Text',
			)
		case 'item': {
			const container = buildElement(document, 'div', 'd-flex border rounded p-1')
			container.append(
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 py-2 small', '1'),
				buildElement(
					document,
					'span',
					`${name} border border-primary rounded bg-primary bg-opacity-50 px-2 small`,
					'2',
				),
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 small', '3'),
			)
			return container
		}
		case 'float': {
			const frame = buildElement(document, 'div', 'clearfix text-wrap border rounded p-1 small')
			frame.append(
				buildElement(document, 'span', `${name} border rounded bg-body-tertiary px-2`, 'Float'),
				'Text wraps beside the float.',
			)
			return frame
		}
		case 'link': {
			const link = buildElement(
				document,
				'a',
				/^link-underline-(?:primary|secondary|success|danger|warning|info|light|dark)$/u.test(name)
					? name
					: `link-underline ${name}`,
				name,
			)
			link.href = '#'
			return link
		}
		case 'image': {
			const image = buildElement(document, 'img', `${name} border rounded`)
			// An image smaller than its box is what tells scale-down from contain.
			image.src = name.endsWith('scale-down') ? SPECIMEN_THUMBNAIL : SPECIMEN_IMAGE
			image.alt = ''
			image.width = 64
			image.height = 64
			return image
		}
		case 'scroll': {
			const specimen = buildElement(document, 'div', 'text-wrap')
			// A responsive class acts from its breakpoint up, so its hint shows from there up.
			const breakpoint = BREAKPOINTS.find((candidate) => name.includes(`-${candidate}-`))
			const base = breakpoint === undefined ? name : name.replace(`-${breakpoint}-`, '-')
			// A frame scrolls sideways when its horizontal overflow is auto or scroll, and when its
			// vertical overflow is neither visible nor clipped, which makes the horizontal axis auto.
			if (/^overflow-(?:(?:x-)?(?:auto|scroll)|y-(?:auto|hidden|scroll))$/u.test(base))
				specimen.append(
					buildElement(
						document,
						'p',
						breakpoint === undefined
							? 'small text-body-secondary mb-1'
							: `small text-body-secondary mb-1 d-none d-${breakpoint}-block`,
						'Scroll sideways.',
					),
				)
			const scroller = buildElement(document, 'div', `ratio ratio-4x3 w-50 border rounded ${name}`)
			const content = buildElement(document, 'div', 'p-2 small text-nowrap')
			scroller.tabIndex = 0
			scroller.setAttribute('role', 'region')
			scroller.setAttribute('aria-label', `${name} specimen`)
			content.append(
				buildElement(document, 'p', 'mb-1', 'Order 41 due'),
				buildElement(document, 'p', 'mb-1', 'Friday 9:00'),
				buildElement(document, 'p', 'mb-0', 'Dock 4'),
			)
			scroller.append(content)
			specimen.append(scroller)
			return specimen
		}
		case 'size': {
			// The track clips its bar to its rounded border, so a square bar never paints over it.
			const frame = buildElement(document, 'div', 'ratio ratio-21x9 border rounded overflow-hidden')
			const area = buildElement(document, 'div')
			area.append(
				buildElement(
					document,
					'div',
					`${name} bg-primary bg-opacity-50 border border-primary small`,
					name,
				),
			)
			frame.append(area)
			return frame
		}
		case 'floor': {
			// A lift shows only on a box that holds a floor, so a lift stands beside the smallest one.
			const floor = /^min-w-(?:sm|md|lg|xl|xxl)-0$/u.test(name) ? 'min-w-12 ' : ''
			return buildElement(
				document,
				'div',
				`d-inline-block ${floor}${name} bg-primary bg-opacity-50 border border-primary small`,
				name,
			)
		}
		case 'viewport':
			return buildElement(
				document,
				'div',
				`${name} bg-primary bg-opacity-50 border border-primary small`,
				name,
			)
		case 'margin': {
			const band = buildElement(document, 'div', 'bg-primary bg-opacity-50 border border-primary')
			band.append(
				buildElement(
					document,
					'div',
					`bg-body ${name.endsWith('-auto') ? 'col-9 ' : ''}${name} p-2`,
				),
			)
			return band
		}
		case 'padding': {
			const band = buildElement(
				document,
				'div',
				`d-inline-block bg-primary bg-opacity-50 border border-primary ${name}`,
			)
			band.append(buildElement(document, 'div', 'bg-body p-1'))
			return band
		}
		case 'prose': {
			// The sentence is a flex item, whose minimum size is its longest unbreakable run, so only
			// `text-break` lets it shrink to the frame. A card's own `word-wrap` would break the token
			// under every class in a block frame.
			const frame = buildElement(document, 'div', 'd-flex border rounded p-2 small w-50')
			frame.append(
				buildElement(
					document,
					'div',
					name,
					// A line break in the text shows under this class alone.
					name === 'text-pre-wrap' ? 'Dock 4\nHold LF2041' : 'Hold LF2041ROTTERDAMGDANSKLISBON0001',
				),
			)
			return frame
		}
		case 'text':
			return buildElement(document, 'div', name, name)
		case 'tone':
			return buildElement(document, 'div', `text-primary ${name}`, name)
		case 'inline': {
			const line = buildElement(document, 'div', 'fs-4')
			line.append('Ag ', buildElement(document, 'span', `${name} fs-6 border rounded px-1`, name))
			return line
		}
		case 'row': {
			const row = buildElement(document, 'div', `row g-1 ${name}`)
			for (const label of ['1', '2', '3', '4']) {
				const column = buildElement(document, 'div', 'col')
				column.append(
					buildElement(document, 'div', 'border rounded bg-body-tertiary text-center small', label),
				)
				row.append(column)
			}
			return row
		}
		case 'column': {
			const frame = buildElement(document, 'div', 'small')
			frame.append(buildElement(document, 'div', 'mb-1 text-nowrap', name))
			const row = buildElement(document, 'div', 'row g-1')
			const shown = buildElement(document, 'div', name)
			shown.append(
				buildElement(
					document,
					'div',
					'border border-primary rounded bg-primary bg-opacity-50 py-2',
				),
			)
			const rest = buildElement(document, 'div', 'col')
			rest.append(buildElement(document, 'div', 'border rounded bg-body-tertiary py-2'))
			row.append(shown, rest)
			frame.append(row)
			return frame
		}
		case 'offset': {
			const frame = buildElement(document, 'div', 'small')
			frame.append(buildElement(document, 'div', 'mb-1 text-nowrap', name))
			const row = buildElement(document, 'div', 'row g-1')
			const shown = buildElement(document, 'div', `col ${name}`)
			shown.append(
				buildElement(
					document,
					'div',
					'border border-primary rounded bg-primary bg-opacity-50 py-2',
				),
			)
			row.append(shown)
			frame.append(row)
			return frame
		}
		case 'gutter': {
			const frame = buildElement(document, 'div', 'overflow-hidden')
			const row = buildElement(document, 'div', `row ${name}`)
			for (const label of ['1', '2', '3', '4']) {
				const column = buildElement(document, 'div', 'col-6')
				column.append(
					buildElement(document, 'div', 'border rounded bg-body-tertiary px-1 small', label),
				)
				row.append(column)
			}
			frame.append(row)
			return frame
		}
	}
}

/**
 * Creates the scrollable table that shows one family's matrix.
 *
 * @param document - The document that owns the table.
 * @param template - The specimen shape every cell renders.
 * @param matrix - The family's value rows and infix columns.
 * @param label - The id of the element that names the table's scroll region.
 * @returns A `div.table-responsive` region, focusable so the keyboard can scroll it, holding a
 * `table` whose header row names each column and whose header cells name each value.
 *
 * @remarks
 * Each infix column header sets its infix in `font-monospace`, because it is a class token; the
 * Value and Base headers stay in the body face. The `scroll` shape pads each cell below by `pb-5`
 * where its frame spills, which is the `visible` row and, in a breakpoint column, the widths below
 * that breakpoint, where `pb-BREAKPOINT-2` takes the room back; every other cell takes `py-2`. A matrix
 * with no infix column whose shape `NAMED_TEMPLATES` lists hides its Value column below the `sm`
 * breakpoint with `d-none d-sm-table-cell`, because each specimen reads its whole class there. Every
 * other matrix pins its Value column to the region's start edge with
 * `position-sticky start-0 z-1`, on the Value header and on each row header, so a value stays in view
 * while the region scrolls sideways under it; the cell is already opaque, so nothing shows through.
 * Six infix columns take `col-2`, an equal sixth each, so a breakpoint wider than the window keeps a
 * column as wide as its peers. The `viewport` shape returns `createViewport`'s table, which lists its values across the header,
 * and the `prose` shape returns `createProse`'s stack, which sets each value in a frame of its own.
 *
 * @example
 * ```ts
 * const matrix = { columns: [undefined], rows: [{ value: 'sm', names: ['shadow-sm'] }] }
 * createMatrix(document, 'raise', matrix, 'shadows-shadow-title').querySelector('.shadow-sm') // HTMLDivElement
 * ```
 */
export function createMatrix(
	document: Document,
	template: Template,
	matrix: Matrix,
	label: string,
): HTMLElement {
	if (template === 'viewport') return createViewport(document, matrix, label)
	if (template === 'prose') return createProse(document, matrix)
	const scroller = buildElement(document, 'div', 'table-responsive')
	scroller.setAttribute('role', 'region')
	scroller.setAttribute('aria-labelledby', label)
	scroller.tabIndex = 0
	const table = buildElement(document, 'table', 'table table-sm align-middle text-nowrap mb-0')
	const named =
		NAMED_TEMPLATES.has(template) && matrix.columns.every((column) => column === undefined)
	const value = named ? 'd-none d-sm-table-cell' : 'position-sticky start-0 z-1'
	const heading = buildElement(document, 'tr')
	heading.append(buildElement(document, 'th', `${value} text-start`, 'Value'))
	for (const column of matrix.columns) {
		heading.append(
			buildElement(
				document,
				'th',
				`text-start ${matrix.columns.length === 6 ? 'col-2 ' : ''}${FLUID_TEMPLATES.has(template) || template === 'float' || template === 'wrap' || template === 'scroll' || template === 'container' || template === 'item' ? 'px-5' : ''}`,
				column ?? 'Base',
			),
		)
	}
	for (const cell of heading.children) cell.setAttribute('scope', 'col')
	const head = buildElement(document, 'thead')
	head.append(heading)
	const body = buildElement(document, 'tbody')
	for (const row of matrix.rows) {
		const line = buildElement(document, 'tr')
		const header = buildElement(document, 'th', `fw-normal ${value}`)
		header.setAttribute('scope', 'row')
		header.append(
			buildElement(
				document,
				'code',
				'text-body-secondary',
				row.value === '' ? 'default' : row.value,
			),
		)
		line.append(header)
		for (const [index, name] of row.names.entries()) {
			// A frame whose overflow stays visible spills below it, and a responsive frame spills
			// until its breakpoint, so its cell reserves that room only while it spills.
			const column = matrix.columns[index]
			const reserve =
				row.value === 'visible'
					? 'py-2 pb-5'
					: column === undefined
						? 'py-2'
						: `py-2 pb-5 pb-${column}-2`
			const cell = buildElement(document, 'td', template === 'scroll' ? reserve : '')
			if (name !== undefined) {
				if (template === 'tone' || name.startsWith('link-opacity-')) {
					cell.append(buildElement(document, 'code', 'd-block text-body-secondary mb-1', name))
				}
				cell.append(createSpecimen(document, template, name))
			}
			line.append(cell)
		}
		body.append(line)
	}
	table.append(head, body)
	scroller.append(table)
	return scroller
}

/**
 * Creates the scrollable table that stands every height of a viewport family side by side.
 *
 * @param document - The document that owns the table.
 * @param matrix - The family's value rows and breakpoint columns.
 * @param label - The id of the element that names the table's scroll region.
 * @returns A `div.table-responsive` region, focusable so the keyboard can scroll it, holding a
 * `table` whose header names each value across one row and whose single body row holds one
 * `viewport` bar in each value's column, followed by a responsive table with breakpoint columns
 * over value rows when the family includes responsive names.
 *
 * @remarks
 * A bar's height is a fraction of the viewport, so a bar in a frame shorter than the viewport fills
 * the frame whatever its fraction. The bars sit on the baseline of one body row as tall as the
 * tallest bar, so each shows its own height against the others. The responsive table pins its Value
 * header and each row header to the region's start edge with `position-sticky start-0 z-1`, so a
 * value stays in view while the breakpoint columns scroll sideways under it.
 *
 * @example
 * ```ts
 * const matrix = { columns: [undefined], rows: [{ value: '25', names: ['svh-25'] }] }
 * createViewport(document, matrix, 'sizing-title').querySelector('.svh-25') // HTMLDivElement
 * ```
 */
export function createViewport(document: Document, matrix: Matrix, label: string): HTMLElement {
	const scroller = buildElement(document, 'div', 'table-responsive')
	scroller.setAttribute('role', 'region')
	scroller.setAttribute('aria-labelledby', label)
	scroller.tabIndex = 0
	const table = buildElement(document, 'table', 'table table-sm text-nowrap mb-0')
	const heading = buildElement(document, 'tr')
	const bars = buildElement(document, 'tr')
	const base = matrix.columns.indexOf(undefined)
	for (const row of matrix.rows) {
		const header = buildElement(document, 'th', 'fw-normal')
		header.setAttribute('scope', 'col')
		header.append(
			buildElement(
				document,
				'code',
				'text-body-secondary',
				row.value === '' ? 'default' : row.value,
			),
		)
		heading.append(header)
		const cell = buildElement(document, 'td', 'align-bottom')
		const name = row.names[base]
		if (name !== undefined) cell.append(createSpecimen(document, 'viewport', name))
		bars.append(cell)
	}
	const head = buildElement(document, 'thead')
	head.append(heading)
	const body = buildElement(document, 'tbody')
	body.append(bars)
	table.append(head, body)
	if (base >= 0) scroller.append(table)
	const columns = matrix.columns.flatMap((column, index) =>
		column === undefined ? [] : [{ column, index }],
	)
	if (columns.length > 0) {
		const responsive = buildElement(document, 'table', 'table table-sm text-nowrap mb-0 mt-3')
		const header = buildElement(document, 'tr')
		header.append(buildElement(document, 'th', 'position-sticky start-0 z-1', 'Value'))
		for (const { column } of columns)
			header.append(buildElement(document, 'th', 'font-monospace', column))
		for (const cell of header.children) cell.setAttribute('scope', 'col')
		const responsiveHead = buildElement(document, 'thead')
		responsiveHead.append(header)
		const responsiveBody = buildElement(document, 'tbody')
		for (const row of matrix.rows) {
			const line = buildElement(document, 'tr')
			const value = buildElement(document, 'th', 'fw-normal position-sticky start-0 z-1')
			value.setAttribute('scope', 'row')
			value.append(buildElement(document, 'code', 'text-body-secondary', row.value))
			line.append(value)
			for (const { index } of columns) {
				const cell = buildElement(document, 'td', 'align-bottom')
				const name = row.names[index]
				if (name !== undefined) cell.append(createSpecimen(document, 'viewport', name))
				line.append(cell)
			}
			responsiveBody.append(line)
		}
		responsive.append(responsiveHead, responsiveBody)
		scroller.append(responsive)
	}
	return scroller
}

/**
 * Creates the stack that shows each value of a wrapping family on its own sentence in a narrow frame.
 *
 * @param document - The document that owns the stack.
 * @param matrix - The family's value rows; the stack ignores any infix column.
 * @returns A `div.vstack.row-gap-3.overflow-hidden` holding one `div.vstack.row-gap-1` for each value
 * row: the value in a `code.text-body-secondary`, then the `prose` shape of that row's first class.
 *
 * @remarks
 * A table cell sizes itself to its text, so a class that decides where a line breaks needs a frame
 * of its own width, which a stack gives it and a table cell does not. The stack clips at its own edge,
 * so a `text-nowrap` sentence that outruns the narrow frame at a phone width is cut at the card and
 * never widens the page.
 *
 * @example
 * ```ts
 * const matrix = { columns: [undefined], rows: [{ value: 'wrap', names: ['text-wrap'] }] }
 * createProse(document, matrix).querySelector('.text-wrap') // HTMLDivElement
 * ```
 */
export function createProse(document: Document, matrix: Matrix): HTMLElement {
	const stack = buildElement(document, 'div', 'vstack row-gap-3 overflow-hidden')
	for (const row of matrix.rows) {
		const item = buildElement(document, 'div', 'vstack row-gap-1')
		item.append(buildElement(document, 'code', 'text-body-secondary', row.value))
		for (const name of row.names)
			if (name !== undefined) item.append(createSpecimen(document, 'prose', name))
		stack.append(item)
	}
	return stack
}

/**
 * Creates a class list whose lines break between classes and never inside one.
 *
 * @param document - The document that owns the list.
 * @param classes - The classes, separated by whitespace.
 * @returns A `div.d-flex.flex-wrap.gap-1` holding one chip per class, in order: a
 * `code.d-inline-block.px-1.border.rounded-1.bg-body.text-body.text-nowrap`. An empty or blank
 * string gives an empty list.
 *
 * @remarks
 * Each chip sits as a small raised plate on the tertiary caption that holds the list.
 *
 * @example
 * ```ts
 * createClassList(document, 'btn btn-primary').childElementCount // 2
 * ```
 */
export function createClassList(document: Document, classes: string): HTMLElement {
	const list = buildElement(document, 'div', 'd-flex flex-wrap gap-2')
	list.append(
		...classes
			.split(/\s+/u)
			.filter((name) => name !== '')
			.map((name) =>
				buildElement(
					document,
					'code',
					'd-inline-block px-1 border rounded-1 bg-body text-body text-nowrap',
					name,
				),
			),
	)
	return list
}

/**
 * Creates one specimen figure in the showcase's card convention.
 *
 * @param document - The document that owns the figure.
 * @param input - The figure's id, title, class list, and body.
 * @returns A `figure.card.flex-fill` labelled by its caption title, holding the body in a card body and
 * the title and the `createClassList` list of `input.code` in a `figcaption.card-footer` on the
 * tertiary surface.
 *
 * @remarks
 * `input.id` is the figure id, and the caption's title span, its first child, takes the id
 * `ID-title`. The figure fills its column; the row aligns columns at their content height.
 *
 * @example
 * ```ts
 * const body = document.createElement('div')
 * const figure = createFigure(document, { id: 'spacing-p', title: 'p-*', code: 'p-{value}', body })
 * figure.getAttribute('aria-labelledby') // 'spacing-p-title'
 * ```
 */
export function createFigure(document: Document, input: FigureInput): HTMLElement {
	const figure = buildElement(document, 'figure', 'card flex-fill mb-0')
	figure.id = input.id
	figure.setAttribute('aria-labelledby', `${input.id}-title`)
	const body = buildElement(document, 'div', 'card-body')
	body.append(input.body)
	const caption = buildElement(document, 'figcaption', 'card-footer bg-body-tertiary small py-3')
	const title = buildElement(document, 'span', 'd-block fw-semibold', input.title)
	title.id = `${input.id}-title`
	const list = createClassList(document, input.code)
	list.classList.add('mt-2')
	caption.append(title, list)
	figure.append(body, caption)
	return figure
}

/**
 * Creates tabs that stand each entry behind its own tab.
 *
 * @param document - The document that owns the tabs.
 * @param id - The id that prefixes every tab and pane id.
 * @param label - The accessible name of the tablist.
 * @param entries - The tabs in order, each with its title and the node its pane holds.
 * @returns A `div` holding a `ul.nav.nav-tabs` tablist and a `div.tab-content` with one pane for each
 * entry. The first tab is selected and its pane is `active`; each tab is a `button` that names its
 * pane through `data-bs-target` and `aria-controls`, and each pane names its tab through
 * `aria-labelledby`. A tab and its pane take the ids `ID-tab-TITLE` and `ID-pane-TITLE`, where
 * `TITLE` is the title in lowercase with each run of other characters as one hyphen.
 *
 * @example
 * ```ts
 * createTabs(document, 'spacing', 'Spacing groups', [{ title: 'Top', body: document.createElement('div') }])
 * ```
 */
export function createTabs(
	document: Document,
	id: string,
	label: string,
	entries: readonly TabInput[],
): HTMLElement {
	const tabs = buildElement(document, 'div')
	const list = buildElement(document, 'ul', 'nav nav-tabs mb-4')
	list.setAttribute('role', 'tablist')
	list.setAttribute('aria-label', label)
	const content = buildElement(document, 'div', 'tab-content')
	for (const [index, entry] of entries.entries()) {
		const slug = entry.title.toLowerCase().replaceAll(/[^a-z0-9]+/gu, '-')
		const item = buildElement(document, 'li', 'nav-item')
		item.setAttribute('role', 'presentation')
		const button = buildElement(
			document,
			'button',
			index === 0 ? 'nav-link link-body-emphasis active' : 'nav-link link-body-emphasis',
			entry.title,
		)
		button.id = `${id}-tab-${slug}`
		button.type = 'button'
		button.setAttribute('role', 'tab')
		button.setAttribute('data-bs-toggle', 'tab')
		button.setAttribute('data-bs-target', `#${id}-pane-${slug}`)
		button.setAttribute('aria-controls', `${id}-pane-${slug}`)
		button.setAttribute('aria-selected', String(index === 0))
		item.append(button)
		list.append(item)
		const pane = buildElement(document, 'div', index === 0 ? 'tab-pane active' : 'tab-pane')
		pane.id = `${id}-pane-${slug}`
		pane.setAttribute('role', 'tabpanel')
		pane.setAttribute('aria-labelledby', button.id)
		pane.append(entry.body)
		content.append(pane)
	}
	tabs.append(list, content)
	return tabs
}

/**
 * Creates the table that records what each Bootstrap JavaScript module writes.
 *
 * @param document - The document that owns the table.
 * @param rows - The module rows in table order.
 * @returns A focusable `div.table-responsive` region named "Engine modules", holding a table with
 * the columns Module, What it toggles, Shown in, and What the engine adds.
 *
 * @remarks
 * Each "Shown in" cell links to the row's sections, each link named by its title from `SECTIONS`
 * and the links separated by commas. A row with no `classes` shows a dash in "What it toggles",
 * hidden from assistive technology beside the visually hidden word "None". Below `lg` a `min-w-N`
 * floor on each list and prose header holds the column's text to three lines.
 *
 * @example
 * ```ts
 * createEngineTable(document, ENGINE_ROWS).querySelectorAll('tbody tr').length // ENGINE_ROWS.length
 * ```
 */
export function createEngineTable(document: Document, rows: readonly EngineRow[]): HTMLElement {
	const scroller = buildElement(document, 'div', 'table-responsive')
	scroller.setAttribute('role', 'region')
	scroller.setAttribute('aria-label', 'Engine modules')
	scroller.tabIndex = 0
	const table = buildElement(document, 'table', 'table table-sm align-middle mb-0')
	const heading = buildElement(document, 'tr')
	for (const [title, floor] of [
		['Module', ''],
		['What it toggles', 'min-w-24 min-w-lg-0'],
		['Shown in', 'min-w-12 min-w-lg-0'],
		['What the engine adds', 'min-w-36 min-w-lg-0'],
	] as const) {
		const cell = buildElement(document, 'th', floor, title)
		cell.setAttribute('scope', 'col')
		heading.append(cell)
	}
	const head = buildElement(document, 'thead')
	head.append(heading)
	const body = buildElement(document, 'tbody')
	for (const row of rows) {
		const line = buildElement(document, 'tr')
		const subject = buildElement(document, 'th', '', row.module)
		subject.setAttribute('scope', 'row')
		const classes = buildElement(document, 'td')
		// A module that writes no registry class shows a dash, named for a screen reader as none.
		if (row.classes.length === 0) {
			const dash = buildElement(document, 'span', 'text-body-secondary', '—')
			dash.setAttribute('aria-hidden', 'true')
			classes.append(dash, buildElement(document, 'span', 'visually-hidden', 'None'))
		} else classes.append(createClassList(document, row.classes.join(' ')))
		const shown = buildElement(document, 'td')
		for (const [position, id] of row.sections.entries()) {
			if (position > 0) shown.append(', ')
			const link = buildElement(
				document,
				'a',
				'',
				SECTIONS.find((section) => section.id === id)?.title ?? id,
			)
			link.href = `#${id}`
			shown.append(link)
		}
		line.append(subject, classes, shown, buildElement(document, 'td', '', row.adds))
		body.append(line)
	}
	table.append(head, body)
	scroller.append(table)
	return scroller
}

/**
 * Creates one page section: its heading, its lead, and the specimens it owns.
 *
 * @param document - The document that owns the section.
 * @param section - The section to render.
 * @param families - Every ownership row with the registry names it owns, as `collectFamilies`
 * returns them.
 * @returns A `section.mb-5` labelled by its destination heading.
 *
 * @remarks
 * The engine section opens with the engine table. Each templated row the section owns adds one
 * matrix figure titled `owner.title`, with the id `SECTION-TITLE` where `TITLE` is the title in
 * lowercase with each run of other characters as one hyphen. A matrix with an infix column spans
 * the grid and opens with a hint that the table scrolls sideways. The hint shows below the `lg`
 * breakpoint alone, except over an `edge` matrix, where it shows at every width. A
 * matrix that holds a Veneer utility, in a section of the `bootstrap-class` or `veneer-engine`
 * kind, carries a `Veneer` badge after its caption title.
 * Background and viewport matrices also span the grid. Every figure row aligns its
 * columns at their content height; display headings and an unpaired final figure span the grid.
 * A section whose `tabs` name tab titles stands each matrix behind the tab its `Owner` row names,
 * through `createTabs`, so one tab's matrices show at a time, and it carries no `createStrip`
 * navigation, because a link to a figure in a hidden pane lands nowhere.
 * The engine section's table sits in a `div.card` with its sideways hint, which shows only below
 * the `lg` breakpoint where the table scrolls.
 * The section's fragment markup from `FRAGMENTS` follows when it exists; a fragment section whose
 * file is absent renders its heading and lead alone. The caption of each fragment figure outside a
 * card body, a card or a bare `figure.flex-fill`, takes the parts `createFigure` draws: each class
 * list it holds as a direct `code` child rendered through `createClassList`, and `mt-2` on each part
 * after the first. A `figcaption.card-footer` also takes the tertiary surface in place of
 * `bg-transparent`, and a bare caption keeps its own surface. Each top-level figure, as
 * `collectFigures` reads it, that has no id takes its `aria-labelledby` id without the `-title`
 * suffix, with `-figure` appended while another element of the section holds that id. The
 * `createStrip` navigation follows the lead when the section holds two or more top-level figures.
 * Nothing inside a card body changes.
 *
 * @example
 * ```ts
 * const families = collectFamilies(collectNames(CLASS_NAMES.bootstrap), OWNERSHIP)
 * createSection(document, SECTIONS[0], families).id // 'javascript'
 * ```
 */
export function createSection(
	document: Document,
	section: Section,
	families: ReadonlyMap<Owner, readonly string[]>,
): HTMLElement {
	const element = buildElement(document, 'section', 'mb-5')
	element.id = section.id
	element.setAttribute('aria-labelledby', `${section.id}-title`)
	const heading = buildElement(document, 'h1', 'h2 fw-semibold mb-2', section.title)
	heading.id = `${section.id}-title`
	const lead = buildElement(document, 'p', 'text-body-secondary mb-4 mw-measure')
	lead.textContent = section.lead
	const provenance =
		section.kind === 'veneer-engine'
			? 'Bootstrap + engine'
			: section.kind === 'veneer-class'
				? 'Veneer styles'
				: section.kind === 'native'
					? 'Veneer engine'
					: 'Bootstrap'
	const badge = buildElement(document, 'span', 'badge text-bg-secondary mb-2', provenance)
	element.append(heading, badge, lead)
	if (section.id === ENGINE_SECTION) {
		// The table fits its card from the `lg` breakpoint, so only a narrower page needs the hint.
		const hint = buildElement(
			document,
			'p',
			'd-flex d-lg-none align-items-center gap-2 small text-body-secondary mb-2',
		)
		hint.append(
			createIcon(document, 'arrow-left-right'),
			'Scroll sideways to read every engine column.',
		)
		const body = buildElement(document, 'div', 'card-body')
		body.append(hint, createEngineTable(document, ENGINE_ROWS))
		const frame = buildElement(document, 'div', 'card mb-4')
		frame.append(body)
		element.append(frame)
	}
	const columns = 'row row-cols-1 row-cols-lg-2 g-4 align-items-start'
	const grid = buildElement(document, 'div', columns)
	const bootstrap = section.kind === 'bootstrap-class' || section.kind === 'veneer-engine'
	const additions = new Set(collectNames(CLASS_NAMES.veneer.utilities))
	const tabs = section.tabs ?? []
	const panes = new Map(tabs.map((tab) => [tab, buildElement(document, 'div', columns)]))
	for (const [owner, names] of families) {
		const { template, title } = owner
		if (owner.section !== section.id || template === undefined || title === undefined) continue
		if (names.length === 0) continue
		const matrix = collectMatrix(
			owner.prefix === 'shadow' ? ['shadow-none', 'shadow-sm', 'shadow', 'shadow-lg'] : names,
			owner.prefix,
		)
		const id = `${section.id}-${title.toLowerCase().replaceAll(/[^a-z0-9]+/gu, '-')}`
		const responsive = matrix.columns.some((column) => column !== undefined)
		const body = document.createDocumentFragment()
		if (responsive) {
			// An edge specimen prints its whole class name, so its breakpoint columns still run past the
			// card at xl, and the hint stays at every width.
			const hint = buildElement(
				document,
				'p',
				`d-flex ${template === 'edge' ? '' : 'd-lg-none '}align-items-center gap-2 small text-body-secondary mb-2`,
			)
			hint.append(
				createIcon(document, 'arrow-left-right'),
				'Scroll sideways when the table runs past the card.',
			)
			body.append(hint)
		}
		body.append(createMatrix(document, template, matrix, `${id}-title`))
		const cell = buildElement(
			document,
			'div',
			responsive || section.id === 'background' || template === 'viewport'
				? 'col-12 col-lg-12 d-flex'
				: 'col d-flex',
		)
		const figure = createFigure(document, {
			id,
			title,
			code: renderPattern(owner.prefix, matrix),
			body,
		})
		// A matrix of Veneer's own utilities inside a Bootstrap section carries the Veneer badge after
		// its caption title, as an authored Veneer figure there does.
		if (bootstrap && names.some((name) => additions.has(name)))
			figure
				.querySelector(`#${CSS.escape(id)}-title`)
				?.after(buildElement(document, 'span', 'badge text-bg-secondary mt-2', 'Veneer'))
		cell.append(figure)
		// A matrix a tab names stands in that tab's pane, and every other matrix in the grid.
		const target = owner.tab === undefined ? undefined : panes.get(owner.tab)
		const holder = target ?? grid
		holder.append(cell)
	}
	if (tabs.length > 0)
		element.append(
			createTabs(
				document,
				section.id,
				`${section.title} groups`,
				tabs.flatMap((tab) => {
					const body = panes.get(tab)
					return body === undefined ? [] : [{ title: tab, body }]
				}),
			),
		)
	if (grid.childElementCount > 0) element.append(grid)
	const markup = FRAGMENTS[section.id]
	if (markup !== undefined) {
		const template = document.createElement('template')
		template.innerHTML = new VeneerMarkupPolicy(document.defaultView ?? window).trust(markup)
		const captions = template.content.querySelectorAll(
			'figure.card > figcaption.card-footer, figure.flex-fill:not(.card) > figcaption',
		)
		for (const caption of captions) {
			if (caption.closest('.card-body') !== null) continue
			if (caption.classList.contains('card-footer')) {
				caption.classList.remove('bg-transparent')
				caption.classList.add('bg-body-tertiary', 'py-3')
			}
			for (const code of caption.querySelectorAll('code')) {
				if (code.parentElement === caption)
					code.replaceWith(createClassList(document, code.textContent))
				else code.classList.add('text-body-secondary', 'text-nowrap')
			}
			// Each part of a caption stands one step under the part before it.
			for (const part of [...caption.children].slice(1)) part.classList.add('mt-2')
		}
		element.append(template.content)
	}
	// Specimen frames share one content-height policy, including authored fragments.
	for (const row of element.querySelectorAll('.row')) {
		const cells = [...row.children].filter((cell) => cell.querySelector(':scope > figure') !== null)
		if (cells.length === 0 || row.closest('.card-body, figure') !== null) continue
		row.classList.add('align-items-start')
		widenStrayCells(cells)
	}
	for (const figure of collectFigures(element)) {
		if (figure.id !== '') continue
		const label = figure.getAttribute('aria-labelledby')?.split(' ')[0] ?? 'figure'
		figure.id = resolveFigureId(
			element,
			label.endsWith('-title') ? label.slice(0, -'-title'.length) : label,
		)
	}
	// A tabbed section reaches its matrices through its tabs, which a link to a hidden pane could not.
	const strip = tabs.length > 0 ? undefined : createStrip(document, element, section.id)
	if (strip !== undefined) lead.after(strip)
	return element
}

/**
 * Creates the "On this page" navigation that links to each top-level figure of a section.
 *
 * @param document - The document that owns the navigation.
 * @param section - The rendered section whose figures the navigation lists.
 * @param id - The section id, which prefixes the id of the navigation's label.
 * @returns A `nav` labelled by its `span#ID-contents-title` "On this page", holding a
 * `ul.list-inline` with one link per top-level figure in document order, each named by the
 * figure's caption title and pointing at the figure's id; `undefined` when fewer than two
 * top-level figures carry an id and a resolvable title.
 *
 * @remarks
 * A top-level figure is one `collectFigures` returns, so a figure inside a specimen, a card body,
 * or a scrolling region, such as the JavaScript demo, is never listed. The navigation holds no
 * `p`, so the section lead stays its first `p` child.
 *
 * @example
 * ```ts
 * const section = document.createElement('section')
 * section.innerHTML =
 * 	'<figure id="a" aria-labelledby="a-title"><figcaption><span id="a-title">A</span></figcaption></figure>' +
 * 	'<figure id="b" aria-labelledby="b-title"><figcaption><span id="b-title">B</span></figcaption></figure>'
 * createStrip(document, section, 'demo')?.querySelectorAll('a').length // 2
 * ```
 */
export function createStrip(
	document: Document,
	section: HTMLElement,
	id: string,
): HTMLElement | undefined {
	const entries = collectFigures(section).flatMap((figure) => {
		const label = figure.getAttribute('aria-labelledby')?.split(' ')[0]
		const title =
			label === undefined || label === ''
				? ''
				: (section.querySelector(`#${CSS.escape(label)}`)?.textContent ?? '')
						.replaceAll(/\s+/gu, ' ')
						.trim()
		return figure.id === '' || title === '' ? [] : [{ id: figure.id, title }]
	})
	if (entries.length < 2) return undefined
	const navigation = buildElement(
		document,
		'nav',
		'd-flex flex-wrap align-items-baseline column-gap-3 row-gap-1 small pb-3 mb-4 border-bottom',
	)
	navigation.setAttribute('aria-labelledby', `${id}-contents-title`)
	const label = buildElement(document, 'span', 'fw-semibold text-body-secondary', 'On this page')
	label.id = `${id}-contents-title`
	const list = buildElement(document, 'ul', 'list-inline d-flex flex-wrap column-gap-3 mb-0')
	for (const entry of entries) {
		const link = buildElement(
			document,
			'a',
			'd-inline-block py-1 link-body-emphasis link-underline-opacity-25 link-underline-opacity-100-hover',
			entry.title,
		)
		link.href = `#${entry.id}`
		const item = buildElement(document, 'li', 'd-block')
		item.append(link)
		list.append(item)
	}
	navigation.append(label, list)
	return navigation
}

/**
 * Creates the contents navigation: one labelled list of section links per group.
 *
 * @param document - The document that owns the navigation.
 * @param groups - The groups in page order.
 * @param sections - The sections in page order.
 * @returns A `nav` named "Sections" containing a flat navigation Tree; empty groups are omitted.
 * Every leaf row starts `hidden` under its collapsed group.
 *
 * @remarks
 * Each group is a collapsed parent row, so the Tree hides its leaf rows until the reader or the
 * shell opens it. Each leaf row is one `a.nav-link[role="treeitem"][aria-level="2"]` destination
 * link. The tree is a `nav-pills nav-body` scope, so each row takes a pill under the pointer, the
 * current section reads as a filled pill, and the Tree's own rule spaces both levels. A
 * Veneer addition closes its row with the `bi-layers-half` glyph, which its description spells out.
 *
 * @example
 * ```ts
 * createContents(document, GROUPS, SECTIONS).querySelector('a')?.getAttribute('href') // '#javascript'
 * ```
 */
export function createContents(
	document: Document,
	groups: ReadonlyArray<Pick<Group, 'id' | 'title'>>,
	sections: readonly Section[],
): HTMLElement {
	const navigation = buildElement(document, 'nav')
	const provenance = buildElement(document, 'span', 'visually-hidden', 'Veneer addition')
	provenance.id = 'contents-provenance'
	navigation.append(provenance)
	// The Contents region names the drawer, so the navigation inside it names what it lists.
	navigation.setAttribute('aria-label', 'Sections')
	// The current section's link is a filled pill, and every other row wears the page's own ink.
	const tree = buildElement(document, 'div', 'nav nav-pills nav-body flex-column small')
	tree.setAttribute('role', 'tree')
	tree.setAttribute('aria-label', 'Sections')
	tree.setAttribute('data-vn-tree', '')
	for (const group of groups) {
		const members = sections.filter((section) => section.group === group.id)
		if (members.length === 0) continue
		// The group row is a pill too, so it answers the pointer as its links do. The Tree spaces its
		// chevron and indent, and its height is all padding and line, so no strip between two rows
		// misses a press.
		const label = buildElement(
			document,
			'p',
			'nav-link fw-semibold text-body-emphasis lh-lg py-2 py-xl-1 mx-2 mb-0',
			group.title,
		)
		label.setAttribute('role', 'treeitem')
		label.setAttribute('aria-level', '1')
		label.setAttribute('aria-expanded', 'false')
		label.dataset.contentsGroup = group.id
		tree.append(label)
		for (const section of members) {
			const link = buildElement(
				document,
				'a',
				'nav-link d-flex align-items-center lh-lg py-2 py-xl-1 mx-2',
				section.title,
			)
			link.href = `#${section.id}`
			link.setAttribute('role', 'treeitem')
			link.setAttribute('aria-level', '2')
			link.dataset.contentsGroup = group.id
			// The row starts under its collapsed group, so it is hidden before the Tree boots as after.
			link.hidden = true
			if (
				['layout', 'content', 'forms', 'components', 'blocks', 'helpers', 'utilities'].includes(
					group.id,
				) &&
				(section.kind === 'veneer-class' || section.kind === 'native')
			) {
				const mark = createIcon(document, 'layers-half')
				mark.classList.add('ms-auto', 'flex-shrink-0', 'opacity-75')
				link.setAttribute('aria-describedby', provenance.id)
				link.append(mark)
			}
			tree.append(link)
		}
	}
	navigation.append(tree)
	return navigation
}

/**
 * Creates the Go to command palette over the contents destinations.
 *
 * @param document - The document that owns the palette.
 * @param groups - The groups in page order, as `createContents` takes them.
 * @param sections - The sections in page order, as `createContents` takes them.
 * @returns A detached `div#go-to.modal[data-vn-palette]` without `fade`, labelled by its visually
 * hidden `h2#go-to-title`, that holds the text field, named "Find a section" like the words it
 * shows, beside the close button and one static `dropdown-menu` list. The dialog fills a screen
 * narrower than `sm`.
 *
 * @remarks
 * The listbox opens with an empty `[data-vn-recent]` Recent group, then one group per contents group
 * that holds a section. Each group's label is text only, drawn with the classes of every palette's
 * group label, and each option is an `a.dropdown-item.text-wrap.ps-4[role="option"]` linking to its
 * section, so its text starts 0.5rem in from its label's text. Its text is the section title, with
 * provenance supplied through its description, so its text equals the matching contents link. The
 * empty row `No matching sections` sits beside the listbox. The footer's key hints read `↑ ↓ move`,
 * `Enter go`, and `Esc back`, because Escape goes back one step, and show from `sm`. The field
 * carries every `SEARCH_ATTRIBUTES` entry, `autocapitalize="none"`, `spellcheck="false"`, and
 * `enterkeyhint="go"`.
 *
 * @example
 * ```ts
 * createGoTo(document, GROUPS, SECTIONS).querySelector('[role="option"]')?.getAttribute('href') // '#javascript'
 * ```
 */
export function createGoTo(
	document: Document,
	groups: ReadonlyArray<Pick<Group, 'id' | 'title'>>,
	sections: readonly Section[],
): HTMLElement {
	const modal = buildElement(document, 'div', 'modal')
	modal.id = 'go-to'
	modal.tabIndex = -1
	modal.setAttribute('aria-labelledby', 'go-to-title')
	modal.setAttribute('data-vn-palette', '')
	const provenance = buildElement(document, 'span', 'visually-hidden', 'Veneer addition')
	provenance.id = 'go-to-provenance'
	modal.append(provenance)
	const dialog = buildElement(
		document,
		'div',
		'modal-dialog modal-dialog-scrollable modal-fullscreen-sm-down',
	)
	const content = buildElement(document, 'div', 'modal-content')
	const header = buildElement(document, 'div', 'modal-header gap-2')
	const title = buildElement(document, 'h2', 'visually-hidden', 'Go to')
	title.id = 'go-to-title'
	const icon = createIcon(document, 'search')
	icon.classList.add('flex-shrink-0', 'text-body-secondary')
	const spinner = buildElement(document, 'span', 'spinner-border spinner-border-sm flex-shrink-0')
	spinner.setAttribute('aria-hidden', 'true')
	const input = buildElement(
		document,
		'input',
		'form-control form-control-lg border-0 bg-transparent shadow-none ps-1 pe-0',
	)
	input.id = 'go-to-input'
	input.type = 'text'
	for (const [name, value] of Object.entries(SEARCH_ATTRIBUTES)) input.setAttribute(name, value)
	input.placeholder = 'Find a section'
	input.spellcheck = false
	input.setAttribute('autocapitalize', 'none')
	input.setAttribute('autocorrect', 'off')
	input.setAttribute('enterkeyhint', 'go')
	// The field shows its placeholder and no label, so its name is the placeholder's words; the
	// dialog keeps the name Go to.
	input.setAttribute('aria-label', 'Find a section')
	const close = buildElement(document, 'button', 'btn-close flex-shrink-0 p-3')
	close.type = 'button'
	close.setAttribute('data-bs-dismiss', 'modal')
	close.setAttribute('aria-label', 'Close')
	header.append(title, icon, spinner, input, close)
	const body = buildElement(document, 'div', 'modal-body p-0')
	const frame = buildElement(
		document,
		'div',
		'dropdown-menu position-static d-block w-100 border-0 rounded-0',
	)
	const listbox = buildElement(document, 'div')
	listbox.id = 'go-to-list'
	listbox.setAttribute('role', 'listbox')
	listbox.setAttribute('aria-labelledby', 'go-to-title')
	// The label's secondary text color reads over 4.5:1 on the dark menu, where a dropdown header's own
	// gray does not.
	const labels =
		'small text-uppercase fw-semibold font-monospace text-body-secondary mb-0 px-3 pt-2 pb-1'
	const recent = buildElement(document, 'div')
	recent.setAttribute('role', 'group')
	recent.setAttribute('aria-labelledby', 'go-to-recent')
	recent.setAttribute('data-vn-recent', '')
	const recentLabel = buildElement(document, 'p', labels, 'Recent')
	recentLabel.id = 'go-to-recent'
	recentLabel.setAttribute('role', 'presentation')
	recent.append(recentLabel)
	listbox.append(recent)
	for (const group of groups) {
		const members = sections.filter((section) => section.group === group.id)
		if (members.length === 0) continue
		const entry = buildElement(document, 'div')
		entry.setAttribute('role', 'group')
		entry.setAttribute('aria-labelledby', `go-to-group-${group.id}`)
		const label = buildElement(document, 'p', labels, group.title)
		label.id = `go-to-group-${group.id}`
		label.setAttribute('role', 'presentation')
		entry.append(label)
		for (const section of members) {
			// The start padding sets the text 0.5rem in from its label's text, and a long title wraps at
			// a narrow width.
			const option = buildElement(document, 'a', 'dropdown-item text-wrap ps-4', section.title)
			option.href = `#${section.id}`
			option.setAttribute('role', 'option')
			if (
				['layout', 'content', 'forms', 'components', 'blocks', 'helpers', 'utilities'].includes(
					group.id,
				) &&
				(section.kind === 'veneer-class' || section.kind === 'native')
			) {
				const mark = buildElement(document, 'span', 'badge text-bg-secondary ms-2', 'Veneer')
				mark.setAttribute('aria-hidden', 'true')
				option.setAttribute('aria-describedby', provenance.id)
				option.append(mark)
			}
			entry.append(option)
		}
		listbox.append(entry)
	}
	const empty = buildElement(document, 'p', 'dropdown-item-text mb-0', 'No matching sections')
	empty.setAttribute('data-vn-empty', '')
	frame.append(listbox, empty)
	body.append(frame)
	const footer = buildElement(
		document,
		'div',
		'modal-footer d-none d-sm-flex justify-content-start gap-3 small text-body-secondary',
	)
	footer.setAttribute('aria-hidden', 'true')
	for (const [keys, label] of [
		[['↑', '↓'], 'move'],
		[['Enter'], 'go'],
		[['Esc'], 'back'],
	] as const) {
		const hint = buildElement(document, 'span')
		for (const key of keys) hint.append(buildElement(document, 'kbd', 'keycap', key), ' ')
		hint.append(label)
		footer.append(hint)
	}
	content.append(header, body, footer)
	dialog.append(content)
	modal.append(dialog)
	return modal
}

/**
 * Creates one labelled group of toggle buttons, one per choice, with the selected one pressed.
 *
 * @typeParam TValue - The value each button selects.
 * @param document - The document that owns the group.
 * @param label - The group's accessible name.
 * @param choices - The choices in button order.
 * @param selected - The value whose button is pressed, or `undefined` when none is pressed.
 * @param theme - The color mode that selects the outline variant. Default: `light`.
 * @returns A `div.btn-group.btn-group-sm` with `role="group"`. Each button is a
 * `button.btn.btn-sm` with `btn-outline-dark` in light mode and `btn-outline-light` in dark mode.
 * Its `value` is its choice; the selected one carries `aria-pressed="true"` and `active`,
 * and every other one carries `aria-pressed="false"`. Bootstrap owns each state's foreground.
 *
 * @example
 * ```ts
 * createChoices(document, 'Color mode', THEMES, 'dark').querySelector('.active')?.textContent // 'Dark'
 * ```
 */
export function createChoices<TValue extends string>(
	document: Document,
	label: string,
	choices: ReadonlyArray<Choice<TValue>>,
	selected: TValue | undefined,
	theme: Theme = 'light',
): HTMLElement {
	const group = buildElement(document, 'div', 'btn-group btn-group-sm')
	group.setAttribute('role', 'group')
	group.setAttribute('aria-label', label)
	for (const choice of choices) {
		const button = buildElement(
			document,
			'button',
			`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'}${choice.value === selected ? ' active' : ''}`,
			choice.label,
		)
		button.type = 'button'
		button.value = choice.value
		button.setAttribute('aria-pressed', String(choice.value === selected))
		group.append(button)
	}
	return group
}

/**
 * Creates the Overview opening: the thesis, its actions, and the three plates that show how the
 * page is built.
 *
 * @param document - The document that owns the opening.
 * @returns A `section#overview[data-workbench-overview]` labelled by `h1#overview-title`, whose
 * accessible name is "Bootstrap. Put to work.".
 *
 * @remarks
 * The thesis column holds the eyebrow, the display headline, the lead, the primary "Board"
 * link to `#board`, and the secondary "Pages" link to `#dispatch`. The plates column
 * holds `ol` labelled "How this page is built", with one plate per layer: the
 * class count `collectNames(CLASS_NAMES.bootstrap)` derives with "Browse classes", the
 * `BEHAVIORS` count with "Run components", and `VERSIONS.bootstrap` with "Try additions".
 * The plates stack on one left edge and one right edge at every width. A sample dispatch built
 * from cards and list groups illustrates the hero; a gallery links each page through a component preview.
 *
 * @example
 * ```ts
 * createOverview(document).querySelector('h1')?.id // 'overview-title'
 * ```
 */
export function createOverview(document: Document): HTMLElement {
	const intro = buildElement(
		document,
		'section',
		'border-bottom pt-2 pt-lg-4 pb-4 pb-lg-5 mb-4 sticky-target',
	)
	intro.id = 'overview'
	intro.setAttribute('data-workbench-overview', '')
	intro.setAttribute('aria-labelledby', 'overview-title')
	const row = buildElement(document, 'div', 'row g-4 g-lg-5 align-items-start')
	const thesis = buildElement(document, 'div', 'col-12 col-lg-7')
	const eyebrow = buildElement(
		document,
		'p',
		'd-flex align-items-center gap-2 small text-uppercase fw-semibold font-monospace text-body-secondary mb-3',
	)
	eyebrow.append(createIcon(document, 'layers-half'), `Veneer for Bootstrap ${VERSIONS.bootstrap}`)
	const headline = buildElement(document, 'h1', 'display-3 fw-bold lh-1 mb-4')
	headline.id = 'overview-title'
	headline.append(
		'Bootstrap.',
		document.createElement('br'),
		buildElement(document, 'span', 'text-primary-emphasis', 'Put to work.'),
	)
	const lead = buildElement(
		document,
		'p',
		'fs-5 mb-4 mw-measure',
		GROUPS.flatMap((group) => group.sections).find((section) => section.id === 'overview')?.lead,
	)
	const actions = buildElement(document, 'div', 'd-grid d-sm-flex gap-2')
	const primary = buildElement(
		document,
		'a',
		'btn btn-primary btn-lg d-inline-flex align-items-center justify-content-center gap-2',
		'Board',
	)
	primary.href = '#board'
	primary.append(createIcon(document, 'arrow-right'))
	const secondary = buildElement(document, 'a', 'btn btn-body btn-lg', 'Pages')
	secondary.href = '#dispatch'
	actions.append(primary, secondary)
	thesis.append(eyebrow, headline, lead, actions)
	const preview = buildElement(document, 'div', 'card mt-4')
	preview.setAttribute('aria-label', 'Sample dispatch')
	const previewHeader = buildElement(document, 'div', 'card-header d-flex align-items-center gap-2')
	previewHeader.append(
		createIcon(document, 'truck'),
		buildElement(document, 'span', 'fw-semibold', 'Harborline dispatch'),
		buildElement(document, 'span', 'badge rounded-pill text-bg-secondary ms-auto', 'Sample'),
	)
	const shipments = buildElement(document, 'ul', 'list-group list-group-flush')
	for (const [route, status] of [
		['Rotterdam → Hamburg', 'In transit'],
		['Antwerp → Dover', 'Delivered'],
	]) {
		const shipment = buildElement(
			document,
			'li',
			'list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2 small',
		)
		shipment.append(
			buildElement(document, 'span', '', route),
			buildElement(document, 'span', 'badge rounded-pill text-bg-secondary', status),
		)
		shipments.append(shipment)
	}
	preview.append(previewHeader, shipments)
	thesis.append(preview)
	const stack = buildElement(document, 'div', 'col-12 col-lg-5')
	const heading = buildElement(
		document,
		'h2',
		'small text-uppercase fw-semibold font-monospace text-body-secondary mb-3',
		'How this page is built',
	)
	heading.id = 'overview-stack-title'
	const plates = buildElement(document, 'ol', 'list-unstyled vstack gap-3 mb-0')
	plates.setAttribute('aria-labelledby', 'overview-stack-title')
	for (const plate of [
		{
			classes: 'text-bg-primary rounded-3 p-3',
			title: "Bootstrap's surface",
			fact: collectNames(CLASS_NAMES.bootstrap).length.toLocaleString('en'),
			after: " classes, each shown on Bootstrap's own markup.",
			link: 'Browse classes',
			target: 'reference',
			tone: 'text-white fw-semibold',
		},
		{
			classes: 'bg-body-tertiary border rounded-3 p-3',
			title: 'Veneer engine',
			fact: BEHAVIORS.length.toLocaleString('en'),
			after: ' Bootstrap behaviors, run without Bootstrap JavaScript.',
			link: 'Run components',
			target: 'javascript',
			tone: 'link-body-emphasis fw-semibold',
		},
		{
			classes: 'bg-body-tertiary border rounded-3 p-3',
			title: 'Veneer sheets',
			fact: SECTIONS.filter(
				(section) => section.kind === 'veneer-class' || section.kind === 'native',
			).length.toLocaleString('en'),
			after: ' Veneer additions beside their Bootstrap counterparts.',
			link: 'Try additions',
			target: 'reference',
			tone: 'link-body-emphasis fw-semibold',
		},
	]) {
		const item = buildElement(document, 'li', plate.classes)
		const fact = buildElement(document, 'p', 'mb-2')
		fact.append(buildElement(document, 'strong', 'fs-4 fw-bold', plate.fact), plate.after)
		const link = buildElement(document, 'a', plate.tone, plate.link)
		link.href = `#${plate.target}`
		item.append(buildElement(document, 'h3', 'h6 mb-2', plate.title), fact, link)
		plates.append(item)
	}
	stack.append(heading, plates)
	row.append(thesis, stack)
	intro.append(row)
	const gallery = buildElement(document, 'section', 'mt-4 mt-lg-5')
	gallery.setAttribute('data-workbench-gallery', '')
	gallery.setAttribute('aria-labelledby', 'overview-gallery-title')
	const galleryTitle = buildElement(document, 'h2', 'h5 mb-3', 'Explore the pages')
	galleryTitle.id = 'overview-gallery-title'
	const cards = buildElement(document, 'div', 'row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3')
	for (const section of PAGE_SECTIONS) {
		const column = buildElement(document, 'div', 'col')
		const card = buildElement(document, 'a', 'card h-100 text-decoration-none link-body-emphasis')
		card.href = `#${section.id}`
		card.setAttribute('aria-labelledby', `overview-preview-${section.id}`)
		const body = buildElement(document, 'div', 'card-body')
		const title = buildElement(
			document,
			'h3',
			'h6 d-flex align-items-center gap-2 mb-3',
			section.title,
		)
		title.id = `overview-preview-${section.id}`
		title.prepend(createIcon(document, section.icon))
		const sample = buildElement(document, 'div', 'bg-body-tertiary rounded p-3 small')
		sample.setAttribute('aria-hidden', 'true')
		switch (section.id) {
			case 'dispatch': {
				const list = buildElement(document, 'div', 'list-group')
				for (const [port, status, tone] of [
					['Hamburg', 'On time', 'success'],
					['Rotterdam', 'Delayed', 'warning'],
				]) {
					const item = buildElement(
						document,
						'div',
						'list-group-item d-flex justify-content-between gap-2',
					)
					item.append(
						buildElement(document, 'span', '', port),
						buildElement(document, 'span', `text-${tone}-emphasis`, status),
					)
					list.append(item)
				}
				sample.append(buildElement(document, 'p', 'fw-semibold mb-2', 'Today’s dispatch'), list)
				break
			}
			case 'yard': {
				const list = buildElement(document, 'div', 'list-group')
				for (const [dock, detail, tone] of [
					['Dock 3 · KLM-418', 'Slot 16:30', 'body-secondary'],
					['Dock 4', 'Free', 'success-emphasis'],
				]) {
					const item = buildElement(
						document,
						'div',
						'list-group-item d-flex justify-content-between gap-2',
					)
					item.append(
						buildElement(document, 'span', '', dock),
						buildElement(document, 'span', `text-${tone}`, detail),
					)
					list.append(item)
				}
				sample.append(buildElement(document, 'p', 'fw-semibold mb-2', 'Helsinki depot'), list)
				break
			}
			case 'shipment': {
				const list = buildElement(document, 'div', 'list-group')
				for (const [step, state] of [
					['1. Route', 'Northwind Ceramics'],
					['2. Collection', '23 to 25 March'],
				]) {
					const item = buildElement(
						document,
						'div',
						'list-group-item d-flex justify-content-between gap-2',
					)
					item.append(
						buildElement(document, 'span', '', step),
						buildElement(document, 'span', 'text-body-secondary', state),
					)
					list.append(item)
				}
				sample.append(buildElement(document, 'p', 'fw-semibold mb-2', 'Book a shipment'), list)
				break
			}
			case 'mail': {
				const list = buildElement(document, 'div', 'list-group')
				for (const [sender, subject] of [
					['Port operations', 'Customs documents for Hamburg'],
					['Harborline team', 'Your morning handoff'],
				]) {
					const item = buildElement(document, 'div', 'list-group-item')
					item.append(
						buildElement(document, 'strong', '', sender),
						buildElement(document, 'div', 'text-body-secondary', subject),
					)
					list.append(item)
				}
				sample.append(list)
				break
			}
			case 'accounts': {
				const table = buildElement(document, 'table', 'table table-sm mb-0')
				const head = buildElement(document, 'thead')
				const labels = buildElement(document, 'tr')
				for (const label of ['Account', 'Stage']) {
					const cell = buildElement(document, 'th', '', label)
					cell.scope = 'col'
					labels.append(cell)
				}
				head.append(labels)
				const rows = buildElement(document, 'tbody')
				for (const [name, status] of [
					['Northline Freight', 'Active'],
					['Baltic Reefer', 'Review'],
				]) {
					const entry = buildElement(document, 'tr')
					const cell = buildElement(document, 'td')
					cell.append(buildElement(document, 'span', 'badge text-bg-secondary', status))
					entry.append(buildElement(document, 'td', '', name), cell)
					rows.append(entry)
				}
				table.append(head, rows)
				sample.append(table)
				break
			}
			case 'launch':
				sample.append(
					buildElement(document, 'p', 'fw-semibold mb-2', 'Harborline Track'),
					buildElement(document, 'p', 'mb-3', 'Every shipment, one clear view.'),
					buildElement(document, 'span', 'badge border text-body me-2', 'Starter'),
					buildElement(document, 'span', 'badge text-bg-primary me-2', 'Team'),
					buildElement(document, 'span', 'badge border text-body', 'Custom'),
				)
				break
			case 'sign-in':
				sample.append(
					buildElement(document, 'p', 'fw-semibold mb-2', 'Welcome to Harborline'),
					buildElement(
						document,
						'div',
						'border rounded bg-body px-2 py-1 mb-2',
						'alex@harborline.example',
					),
					buildElement(document, 'div', 'alert alert-success py-2 mb-0', 'Your workspace is ready'),
				)
				break
			case 'article':
				sample.append(
					buildElement(document, 'span', 'badge text-bg-secondary mb-2', 'Field notes'),
					buildElement(document, 'p', 'fw-semibold mb-2', 'A calmer morning dispatch'),
					buildElement(
						document,
						'blockquote',
						'border-start border-3 ps-3 mb-0 text-body-secondary',
						'Keep the next handoff in view.',
					),
				)
				break
		}
		body.append(title, sample)
		card.append(body)
		column.append(card)
		cards.append(column)
	}
	gallery.append(galleryTitle, cards)
	intro.append(gallery)
	return intro
}

/**
 * Creates one working example's stage: its header row, ready for the controller that renders the
 * task inside it.
 *
 * @param document - The document that owns the stage.
 * @param example - The example to render.
 * @returns A `section[data-workbench-stage]` with the example id, labelled by `h1#ID-title`, holding one
 * header row: the eyebrow, the task heading, the lead, and the scope line beside a closed "About"
 * disclosure.
 *
 * @remarks
 * The compact row pairs the lead and a pill naming the storage boundary ("Page session" or "This device")
 * with the About button. From `lg` the pair stands at the end of the row; below it the lead takes its
 * own line, the pair the next, and the task follows. The full-width Collapse holds `example.note` and names each
 * run's export and package entry with its role, a Veneer export followed by the `Veneer` badge, then
 * links to each section in
 * `example.links`. The stage holds no `output`, so a controller's first `output` stays its own
 * status. The heading is an `h1`; `Showcase` makes the Board's an `h2` while the Overview opening,
 * whose headline is the `h1`, shows beside it.
 *
 * @example
 * ```ts
 * createExample(document, EXAMPLE_SECTIONS[0]).querySelector('h1')?.textContent // 'Plan a release'
 * ```
 */
export function createExample(document: Document, example: ExampleSection): HTMLElement {
	const stage = buildElement(document, 'section')
	stage.setAttribute('data-workbench-stage', '')
	stage.id = example.id
	stage.setAttribute('aria-labelledby', `${example.id}-title`)
	const row = buildElement(document, 'div', 'mb-4 mb-lg-3')
	// Below md the pill switcher already names the example with its icon, so the eyebrow waits for
	// md and the first task row stays inside the first narrow viewport.
	const eyebrow = buildElement(
		document,
		'p',
		'd-none d-md-flex align-items-center gap-2 small text-uppercase fw-semibold font-monospace text-body-secondary mb-1',
	)
	eyebrow.append(createIcon(document, example.icon), example.group === 'pages' ? 'Page' : 'Example')
	const heading = buildElement(document, 'h1', 'fs-3 fw-semibold mb-1', example.heading)
	heading.id = `${example.id}-title`
	const scope = buildElement(
		document,
		'div',
		'd-flex flex-wrap flex-lg-nowrap justify-content-lg-between column-gap-4 row-gap-1 small align-items-center',
	)
	const badge = buildElement(
		document,
		'span',
		'd-inline-flex align-items-center gap-1 fw-semibold text-body-secondary',
	)
	badge.append(
		createIcon(document, example.scope === 'device' ? 'device-ssd' : 'clock-history'),
		example.scope === 'device' ? 'This device' : 'Page session',
	)
	badge.title = example.note
	const summary = buildElement(
		document,
		'button',
		'btn btn-sm btn-body d-inline-flex align-items-center gap-1',
	)
	summary.append(createIcon(document, 'info-circle'), 'About')
	summary.type = 'button'
	summary.setAttribute('data-bs-toggle', 'collapse')
	summary.setAttribute('data-bs-target', `#${example.id}-runs`)
	summary.setAttribute('aria-controls', `${example.id}-runs`)
	summary.setAttribute('aria-expanded', 'false')
	const pair = buildElement(document, 'div', 'd-flex flex-shrink-0 align-items-center gap-2')
	pair.append(badge, summary)
	scope.append(
		buildElement(
			document,
			'p',
			'text-body-secondary mb-2 mb-lg-0 mw-measure col-12 col-lg-auto',
			example.lead,
		),
		pair,
	)
	const runs = buildElement(document, 'div', 'collapse')
	// The space over the body lies inside the panel, so it folds with it.
	const space = buildElement(document, 'div', 'pt-2')
	runs.id = `${example.id}-runs`
	const body = buildElement(document, 'div', 'border rounded-3 bg-body-tertiary p-3')
	body.append(
		buildElement(document, 'p', 'small text-body-secondary mb-2 mw-measure', example.note),
	)
	const list = buildElement(document, 'dl', 'small mb-3')
	for (const run of example.runs) {
		const term = buildElement(document, 'dt')
		term.append(
			buildElement(document, 'code', 'text-body', run.name),
			' ',
			buildElement(
				document,
				'span',
				'fw-normal text-body-secondary',
				run.source === 'veneer' ? '@orkestrel/veneer/browser' : `@orkestrel/${run.source}`,
			),
		)
		// A Veneer export carries the reference's provenance badge; a sibling package's does not.
		if (run.source === 'veneer')
			term.append(' ', buildElement(document, 'span', 'badge text-bg-secondary', 'Veneer'))
		list.append(term, buildElement(document, 'dd', '', run.role))
	}
	const links = buildElement(document, 'ul', 'list-inline small mb-0')
	for (const id of example.links) {
		const link = buildElement(
			document,
			'a',
			'',
			SECTIONS.find((section) => section.id === id)?.title ?? id,
		)
		link.href = `#${id}`
		const item = buildElement(document, 'li', 'list-inline-item')
		item.append(link)
		links.append(item)
	}
	body.append(
		list,
		buildElement(
			document,
			'p',
			'small text-uppercase fw-semibold font-monospace text-body-secondary mb-1',
			'In the reference',
		),
		links,
	)
	space.append(body)
	runs.append(space)
	row.append(eyebrow, heading, scope, runs)
	stage.append(row)
	return stage
}

/**
 * Creates the reference index: its heading and grouped cards listing the reference pages.
 *
 * @param document - The document that owns the index.
 * @returns A `section#reference` labelled by `h1#reference-title`, holding one
 * `section#reference-GROUP` per rail `GROUPS` entry, focusable with `tabindex="-1"` and labelled by its
 * `h2#reference-GROUP-title`.
 *
 * @remarks
 * The lead defines the reference. Each rail group derives page and Veneer addition counts and prints
 * its icon, title, derived counts ("1 page" or "N pages", then "1 Veneer addition" or "N Veneer
 * additions"), and `group.lead`, followed by
 * list-group links in page order. Each rail group has its own card, and from `md` the cards run
 * down two columns, so a short card leaves no hole beside a long one. The group titles are the
 * index's only `h2` headings.
 *
 * @example
 * ```ts
 * createReferenceIndex(document).querySelector('h2')?.textContent // 'Layout'
 * ```
 */
export function createReferenceIndex(document: Document): HTMLElement {
	const index = buildElement(document, 'section')
	index.id = 'reference'
	index.setAttribute('aria-labelledby', 'reference-title')
	const eyebrow = buildElement(
		document,
		'p',
		'd-flex align-items-center gap-2 small text-uppercase fw-semibold font-monospace text-body-secondary mb-2',
	)
	eyebrow.append(createIcon(document, 'layers-half'), 'Reference')
	const heading = buildElement(document, 'h1', 'h2 fw-semibold mb-2', 'Find the part you need')
	heading.id = 'reference-title'
	const lead = buildElement(
		document,
		'p',
		'text-body-secondary mb-4 mw-measure',
		GROUPS.flatMap((group) => group.sections).find((section) => section.id === 'reference')?.lead,
	)
	index.append(eyebrow, heading, lead)
	const grid = buildElement(document, 'div', 'columns-md-2')
	for (const group of GROUPS.filter((entry) => !entry.area)) {
		const members = group.sections
		const additions = members.filter(
			(section) => section.kind === 'veneer-class' || section.kind === 'native',
		).length
		const row = buildElement(document, 'section', 'card')
		row.id = `reference-${group.id}`
		row.tabIndex = -1
		row.setAttribute('aria-labelledby', `reference-${group.id}-title`)
		const header = buildElement(document, 'div', 'card-body')
		const tile = buildElement(
			document,
			'span',
			'd-inline-flex bg-body-tertiary border rounded-2 p-2 mb-2',
		)
		tile.append(createIcon(document, group.icon))
		const title = buildElement(document, 'h2', 'h5 fw-semibold mb-1', group.title)
		title.id = `reference-${group.id}-title`
		header.append(
			tile,
			title,
			buildElement(
				document,
				'p',
				'small text-body-secondary mb-1',
				`${members.length} ${members.length === 1 ? 'page' : 'pages'} · ${additions} Veneer ${additions === 1 ? 'addition' : 'additions'}`,
			),
			buildElement(document, 'p', 'small mb-0', group.lead),
		)
		const column = buildElement(document, 'div')
		const list = buildElement(document, 'ul', 'list-group list-group-flush')
		for (const section of members) {
			const link = buildElement(
				document,
				'a',
				'list-group-item list-group-item-action',
				section.title,
			)
			link.href = `#${section.id}`
			const item = buildElement(document, 'li', 'list-unstyled')
			item.append(link)
			list.append(item)
		}
		column.append(list)
		row.append(header, column)
		const cell = buildElement(document, 'div', 'break-inside-avoid pb-4')
		cell.append(row)
		grid.append(cell)
	}
	index.append(grid)
	return index
}

/**
 * Creates the previous and next links that close one reference section.
 *
 * @param document - The document that owns the navigation.
 * @param section - The section whose neighbors in `SECTIONS` the navigation links.
 * @returns A `nav` named "TITLE reference navigation" holding one card link per neighbor, named
 * "Previous NEIGHBOR" and "Next NEIGHBOR"; the first section links back to Reference and the last
 * has no Next link. Area destinations have neither.
 *
 * @remarks
 * The two links sit side by side from the `sm` breakpoint and stack below it. A Next link that
 * stands alone keeps the end column.
 *
 * @example
 * ```ts
 * createNeighbors(document, SECTIONS[1]).querySelectorAll('a').length // 2
 * ```
 */
export function createNeighbors(document: Document, section: Section): HTMLElement {
	const navigation = buildElement(document, 'nav', 'row g-3 mt-4 pt-4 border-top')
	navigation.setAttribute('aria-label', `${section.title} reference navigation`)
	const position = SECTIONS.findIndex((candidate) => candidate.id === section.id)
	const previous =
		position > 0
			? SECTIONS[position - 1]
			: position === 0
				? GROUPS.flatMap((group) => group.sections).find((entry) => entry.id === 'reference')
				: undefined
	const next = position < 0 ? undefined : SECTIONS[position + 1]
	const entries: ReadonlyArray<readonly [Section | undefined, string, string]> = [
		[previous, 'Previous', 'col-12 col-sm-6'],
		[next, 'Next', `col-12 col-sm-6 text-sm-end${previous === undefined ? ' offset-sm-6' : ''}`],
	]
	for (const [neighbor, word, classes] of entries) {
		if (neighbor === undefined) continue
		const cell = buildElement(document, 'div', classes)
		const link = buildElement(
			document,
			'a',
			'd-block h-100 border rounded-3 p-3 link-body-emphasis link-underline-opacity-0 link-underline-opacity-75-hover',
		)
		link.href = `#${neighbor.id}`
		link.append(
			buildElement(document, 'span', 'd-block small text-body-secondary', word),
			' ',
			buildElement(document, 'span', 'fw-semibold', neighbor.title),
		)
		cell.append(link)
		navigation.append(cell)
	}
	return navigation
}

/**
 * Creates the content of one reference screen: the section under its breadcrumb, then its neighbors.
 *
 * @param document - The document that owns the content.
 * @param section - The section the screen shows.
 * @param families - Every ownership row with the registry names it owns, as `collectFamilies`
 * returns them.
 * @returns A fragment holding the `createSection` section and its `createNeighbors` navigation. The
 * section opens with a `nav` named "Breadcrumb", whose links lead to the reference index and to the
 * section's group there.
 *
 * @example
 * ```ts
 * const families = collectFamilies(collectNames(CLASS_NAMES.bootstrap), OWNERSHIP)
 * createScreen(document, SECTIONS[0], families).childElementCount // 2
 * ```
 */
export function createScreen(
	document: Document,
	section: Section,
	families: ReadonlyMap<Owner, readonly string[]>,
): DocumentFragment {
	const breadcrumb = buildElement(document, 'nav')
	breadcrumb.setAttribute('aria-label', 'Breadcrumb')
	const trail = buildElement(document, 'ol', 'breadcrumb small mb-2')
	const group = GROUPS.find(({ id }) => id === section.group)
	for (const [target, label] of [
		['reference', 'Reference'],
		[`reference-${section.group}`, group?.title ?? section.group],
	]) {
		const link = buildElement(document, 'a', 'link-body-emphasis', label)
		link.href = `#${target}`
		const crumb = buildElement(document, 'li', 'breadcrumb-item')
		crumb.append(link)
		trail.append(crumb)
	}
	breadcrumb.append(trail)
	// The breadcrumb opens the section itself, so a direct load of the section's hash, which
	// scrolls the section and not its screen into view, still shows where the page sits.
	const article = createSection(document, section, families)
	article.prepend(breadcrumb)
	const screen = document.createDocumentFragment()
	screen.append(article, createNeighbors(document, section))
	return screen
}

/**
 * Creates the page footer: the mark, the identity sentence, and the version and build pins.
 *
 * @param document - The document that owns the footer and whose `meta[name="build-id"]` it reads.
 * @returns A `footer`, the page's `contentinfo` landmark, holding no link.
 *
 * @remarks
 * The pins read `VERSIONS`. With a nonblank `build-id` meta, the build pin shows the first 12
 * characters of its digest in `code` with the full digest in `title`; without one it reads
 * "Development build". Reading the meta changes no page bytes.
 *
 * @example
 * ```ts
 * createFooter(document).textContent?.includes('Bootstrap Icons 1.13.2') // true
 * ```
 */
export function createFooter(document: Document): HTMLElement {
	const footer = buildElement(document, 'footer', 'border-top mt-5')
	const bar = buildElement(
		document,
		'div',
		'container-xxl px-3 px-lg-4 py-4 d-flex flex-column flex-md-row gap-3 justify-content-between align-items-md-center small',
	)
	const identity = buildElement(document, 'div', 'd-flex flex-wrap align-items-center gap-2')
	const mark = buildElement(document, 'span', 'd-inline-flex rounded-2 text-bg-primary p-1')
	mark.append(createIcon(document, 'layers-half'))
	identity.append(
		mark,
		buildElement(document, 'span', 'fw-semibold', 'Veneer'),
		buildElement(
			document,
			'span',
			'text-body-secondary',
			"Bootstrap's markup and classes, run by Veneer's own CSS and JavaScript.",
		),
	)
	const pins = buildElement(
		document,
		'ul',
		'list-inline d-flex flex-wrap flex-shrink-0 column-gap-2 row-gap-1 mb-0 text-body-secondary',
	)
	const digest = (
		document.querySelector('meta[name="build-id"]')?.getAttribute('content') ?? ''
	).trim()
	const build = buildElement(document, 'span')
	if (digest === '') build.textContent = 'Development build'
	else {
		const stamp = buildElement(document, 'code', 'text-body-secondary', digest.slice(0, 12))
		stamp.title = digest
		build.append('Build ', stamp)
	}
	// Below sm the facts can wrap, so the rules between them show only from sm, where they share a line.
	for (const fact of [
		buildElement(document, 'span', '', `Bootstrap ${VERSIONS.bootstrap}`),
		buildElement(document, 'span', '', `Bootstrap Icons ${VERSIONS.icons}`),
		build,
	]) {
		const item = buildElement(
			document,
			'li',
			'list-inline-item d-inline-flex align-items-center text-nowrap',
		)
		if (pins.childElementCount > 0) {
			const divider = buildElement(document, 'span', 'vr me-3 d-none d-sm-inline-block')
			divider.setAttribute('aria-hidden', 'true')
			item.append(divider)
		}
		item.append(fact)
		pins.append(item)
	}
	bar.append(identity, pins)
	footer.append(bar)
	return footer
}

/**
 * Creates the showcase shell, shared Board opening, mounted destination carriers, and footer.
 *
 * @param document - The document that owns the page.
 * @param theme - The selected color mode, pressed in the Color mode group.
 * @param pack - The selected theme pack, pressed in the Theme menu. Omit it when Bootstrap's own
 * look applies.
 * @returns A detached `div` holding the page.
 *
 * @remarks
 * The header holds the brand link with its `bi-layers-half` mark, the Bootstrap pin from `xl`, the
 * Primary navigation, which takes a second row below `lg`, the Color mode group from `createChoices`,
 * the Theme dropdown menu, the Go to button from `md`, the Contents button below `xl`, and the status
 * line that reads `describeState(theme, pack)`. Its only `.btn` elements are the Light, Dark, and
 * System buttons, the Theme menu toggle, Go to, and Contents. Each theme menu item points at a
 * visually hidden `span` that follows the status line, and carries that sentence as its `title`. The first contents group is Getting started. The contents region
 * `section#contents` renders search, a `type="search"` field with every `SEARCH_ATTRIBUTES` entry,
 * its search glyph, and its Clear button in one box, and one navigation inside
 * `div#contents-panel`, an
 * `offcanvas-xl offcanvas-start offcanvas-titled` panel on the page's own surface: below the `xl`
 * breakpoint it is a hidden fixed drawer that the header's `Contents` button controls. From `xl` it
 * is a sticky rail on reference destinations. At every width the same element holds the title and
 * the search in place while its list scrolls. The main region holds the
 * `createOverview` opening, the Examples switcher, one `createExample` stage per example, the
 * `createReferenceIndex` index, one empty carrier for each section of `SECTIONS`, which
 * `Reference.mount` fills with `createScreen`, and the missing page; `createFooter` closes the page,
 * and the `createGoTo` palette over area and reference destinations follows it. Native hidden
 * wrappers keep inactive destinations mounted while withholding their controls.
 *
 * @example
 * ```ts
 * const page = createShell(document, 'light')
 * page.querySelector('[role="status"]')?.textContent // 'Light color mode'
 * ```
 */
export function createShell(document: Document, theme: Theme, pack?: Pack): HTMLElement {
	// The root opts in to Veneer's boundary, outline, field, disabled, and progress contrast scopes, so
	// every check box, radio, switch, text control, and select draws a 3:1 rest boundary, every disabled
	// button, label, and menu item reads 4.5:1, and every dark progress bar reads 3:1 on its track, and
	// leaves focus to Bootstrap's own treatment.
	const page = buildElement(
		document,
		'div',
		'contrast-check contrast-outline contrast-field contrast-disabled contrast-progress',
	)
	page.setAttribute('data-workbench', '')
	page.setAttribute('data-workbench-area', 'examples')
	const skip = buildElement(
		document,
		'a',
		'visually-hidden-focusable position-absolute top-0 start-0 z-3 d-inline-block bg-body p-2 focus-ring',
		'Skip to content',
	)
	skip.href = '#content'

	// The banner is fixed through the stock helper, whose z-index sits above every sticky element,
	// so the rail and any sticky part of a page pass under its opaque surface instead of painting
	// over it. Its marker hands its rendered height to the root's sticky size, which the body's top
	// margin, the rail's sticky offset, and the root's scroll padding read. Below lg the Primary nav
	// takes a second row under the brand and the controls, and from lg it stands between them.
	const header = buildElement(document, 'header', 'fixed-top bg-body border-bottom')
	header.setAttribute('data-workbench-banner', '')
	header.setAttribute(ATTRIBUTE_NAMES.veneer.sticky.host, '')
	const bar = buildElement(
		document,
		'div',
		'container-xxl d-flex flex-wrap flex-lg-nowrap align-items-center column-gap-1 column-gap-lg-3 px-2 px-sm-3 pt-1 pt-lg-0',
	)
	const brand = buildElement(document, 'div', 'd-flex align-items-center column-gap-2 text-nowrap')
	const title = buildElement(
		document,
		'a',
		'd-flex align-items-center gap-2 fs-5 fw-semibold link-body-emphasis text-decoration-none',
	)
	title.href = '#overview'
	const mark = buildElement(document, 'span', 'd-inline-flex rounded-2 text-bg-primary p-1')
	mark.append(createIcon(document, 'layers-half'))
	// Below sm the mark stands for the name, which the link's label keeps at every width, so the
	// brand row holds from 320 beside the choices and the Contents glyph.
	title.setAttribute('aria-label', 'Veneer')
	title.append(mark, buildElement(document, 'span', 'd-none d-sm-inline', 'Veneer'))
	brand.append(
		title,
		buildElement(
			document,
			'span',
			'd-none d-xl-inline-block rounded-pill border px-2 small font-monospace text-body-secondary',
			`Bootstrap ${VERSIONS.bootstrap}`,
		),
	)
	// gap-1 keeps the brand, the Light, Dark, and One Half choices, and Contents on one 390px row.
	const controls = buildElement(
		document,
		'div',
		'd-flex flex-shrink-0 align-items-center gap-1 gap-sm-2 ms-auto btn-group-sm text-nowrap',
	)
	const disclosure = buildElement(document, 'div', 'd-xl-none')
	// The row has no room for the word at 320, so the button shows the list glyph alone wherever it
	// renders.
	const summary = buildElement(document, 'button', 'btn btn-sm btn-body')
	summary.append(createIcon(document, 'list'))
	summary.setAttribute('aria-label', 'Contents')
	summary.title = 'Contents'
	summary.setAttribute('aria-controls', 'contents-panel')
	summary.setAttribute('type', 'button')
	summary.setAttribute('data-bs-toggle', 'offcanvas')
	summary.setAttribute('data-bs-target', '#contents-panel')
	disclosure.append(summary)
	// Below md the Primary row and the Contents drawer reach every destination, and the brand row has
	// no room for the button.
	const jump = buildElement(
		document,
		'button',
		'btn btn-sm btn-body d-none d-md-inline-block',
		'Go to',
	)
	const jumpIcon = createIcon(document, 'search')
	jumpIcon.classList.add('me-1')
	jump.prepend(jumpIcon)
	// From lg to xl one row holds the areas and the Contents button, with no room for the keys.
	const shortcut = buildElement(document, 'kbd', 'keycap ms-2 lh-1 d-lg-none d-xl-inline')
	shortcut.append(
		buildElement(document, 'kbd', '', inferModifier(navigator.userAgent)),
		' ',
		buildElement(document, 'kbd', '', 'K'),
	)
	shortcut.setAttribute('aria-hidden', 'true')
	jump.append(shortcut)
	jump.setAttribute('type', 'button')
	jump.setAttribute('data-bs-toggle', 'modal')
	jump.setAttribute('data-bs-target', '#go-to')
	jump.setAttribute('aria-keyshortcuts', 'Control+K Meta+K')
	const status = buildElement(document, 'p', 'visually-hidden', describeState(theme, pack))
	status.setAttribute('role', 'status')
	status.setAttribute('aria-label', 'Showcase state')
	// Each theme item points at a hidden sentence that a screen reader announces after its name, and
	// carries that sentence as the title a pointer shows. Below sm the toggle shows its palette glyph
	// and caret alone and keeps an accessible name that opens with Theme.
	const applied = PACKS.find((choice) => choice.value === pack) ?? PACK_DEFAULT
	const themes = buildElement(document, 'div', 'dropdown')
	const toggle = buildElement(document, 'button', 'btn btn-sm btn-body dropdown-toggle')
	toggle.type = 'button'
	toggle.setAttribute('data-bs-toggle', 'dropdown')
	toggle.setAttribute('aria-expanded', 'false')
	toggle.setAttribute('aria-label', `Theme: ${applied.label}`)
	toggle.title = `Theme: ${applied.label}`
	const paletteIcon = createIcon(document, 'palette')
	paletteIcon.classList.add('me-sm-1')
	toggle.append(paletteIcon, buildElement(document, 'span', 'd-none d-sm-inline', applied.label))
	const menu = buildElement(document, 'div', 'dropdown-menu dropdown-menu-end')
	const notes: HTMLElement[] = []
	for (const choice of [PACK_DEFAULT, ...PACKS]) {
		const selected = choice.value === (pack ?? '')
		const item = buildElement(
			document,
			'button',
			selected ? 'dropdown-item active' : 'dropdown-item',
			choice.label,
		)
		item.type = 'button'
		item.value = choice.value
		item.setAttribute('aria-pressed', String(selected))
		if (choice.description !== undefined) {
			const note = buildElement(document, 'span', 'visually-hidden', choice.description)
			note.id = `theme-${choice.value || 'default'}-description`
			item.setAttribute('aria-describedby', note.id)
			item.title = choice.description
			notes.push(note)
		}
		menu.append(item)
	}
	themes.append(toggle, menu)
	const modes = createChoices(document, 'Color mode', THEMES, theme, theme)
	const rootId = document.documentElement.id || 'veneer-root'
	for (const button of modes.querySelectorAll('button')) {
		button.setAttribute('command', '--mode')
		button.setAttribute('commandfor', rootId)
		const icon = createIcon(
			document,
			button.value === 'light' ? 'sun' : button.value === 'dark' ? 'moon-stars' : 'circle-half',
		)
		icon.classList.add('me-sm-1')
		const label = button.textContent
		button.setAttribute('aria-label', label)
		button.title = label
		button.replaceChildren(icon, buildElement(document, 'span', 'd-none d-sm-inline', label))
	}
	controls.append(modes, themes, jump, disclosure, status, ...notes)
	const primary = buildElement(
		document,
		'nav',
		'order-last order-lg-0 col-12 col-lg-auto mx-lg-auto',
	)
	primary.setAttribute('aria-label', 'Primary')
	primary.setAttribute('data-workbench-primary', '')
	const areas = buildElement(
		document,
		'ul',
		'nav nav-underline nav-fill flex-nowrap gap-1 gap-lg-3',
	)
	for (const [id, label] of [
		['overview', 'Overview'],
		['board', 'Examples'],
		['dispatch', 'Pages'],
		['reference', 'Reference'],
	]) {
		const link = buildElement(document, 'a', 'nav-link', label)
		link.href = `#${id}`
		const entry = buildElement(document, 'li', 'nav-item')
		entry.append(link)
		areas.append(entry)
	}
	primary.append(areas)
	// The focused skip link overlays the fixed banner without reflowing its contents.
	bar.append(skip, ...brand.childNodes, primary, controls)
	header.append(bar)

	// One floater serves full view at every width, first after the banner and hidden in framed view.
	const floater = buildElement(
		document,
		'div',
		'position-fixed d-flex gap-1 p-1 bg-body border rounded-3 shadow-sm',
	)
	floater.setAttribute('data-workbench-floater', '')
	floater.setAttribute(ATTRIBUTE_NAMES.veneer.floater.host, '')
	floater.setAttribute(ATTRIBUTE_NAMES.veneer.floater.place, 'bottom')
	floater.setAttribute(
		ATTRIBUTE_NAMES.veneer.floater.places,
		'top-start top top-end bottom-start bottom bottom-end',
	)
	floater.hidden = true
	const toolbar = buildElement(document, 'div', 'btn-toolbar gap-1 flex-nowrap')
	toolbar.setAttribute('role', 'toolbar')
	toolbar.setAttribute('aria-label', 'Full view')
	toolbar.setAttribute(ATTRIBUTE_NAMES.veneer.rove.host, '')
	const previous = buildElement(
		document,
		'a',
		'btn btn-sm btn-body d-inline-flex align-items-center disabled',
	)
	previous.setAttribute('data-workbench-previous', '')
	previous.setAttribute('aria-disabled', 'true')
	previous.setAttribute('tabindex', '-1')
	previous.setAttribute('aria-label', 'Previous page')
	previous.title = 'Previous page'
	previous.append(createIcon(document, 'chevron-left'))
	// A finger gets a taller grip, and every tool of the row stretches to it.
	const picker = buildElement(document, 'div', 'dropup d-flex')
	const pickerToggle = buildElement(
		document,
		'button',
		'btn btn-sm btn-body dropdown-toggle d-inline-flex align-items-center gap-1',
	)
	pickerToggle.type = 'button'
	pickerToggle.setAttribute('data-bs-toggle', 'dropdown')
	pickerToggle.setAttribute('aria-expanded', 'false')
	pickerToggle.append(createIcon(document, 'list'), 'Pages')
	const pickerMenu = buildElement(document, 'ul', 'dropdown-menu')
	for (const section of PAGE_SECTIONS) {
		const item = buildElement(document, 'li')
		const link = buildElement(document, 'a', 'dropdown-item', section.title)
		link.href = `#${section.id}`
		item.append(link)
		pickerMenu.append(item)
	}
	picker.append(pickerToggle, pickerMenu)
	const next = buildElement(
		document,
		'a',
		'btn btn-sm btn-body d-inline-flex align-items-center disabled',
	)
	next.setAttribute('data-workbench-next', '')
	next.setAttribute('aria-disabled', 'true')
	next.setAttribute('tabindex', '-1')
	next.setAttribute('aria-label', 'Next page')
	next.title = 'Next page'
	next.append(createIcon(document, 'chevron-right'))
	const exit = buildElement(document, 'button', 'btn btn-sm btn-body')
	exit.type = 'button'
	exit.setAttribute('data-workbench-close', '')
	exit.setAttribute('aria-label', 'Close full view')
	exit.title = 'Close full view'
	exit.append(createIcon(document, 'fullscreen-exit'))
	toolbar.append(previous, picker, next, exit)
	const grip = buildElement(document, 'button', 'btn btn-sm btn-body')
	grip.type = 'button'
	grip.setAttribute(ATTRIBUTE_NAMES.veneer.floater.grip, '')
	grip.setAttribute('aria-label', 'Move')
	grip.title = 'Move'
	grip.append(createIcon(document, 'arrows-move'))
	floater.append(toolbar, grip)

	// The body's top margin is the banner's rendered height, so the content starts at the banner's
	// bottom edge at every width and its top padding is the gap an arrival keeps under the banner.
	const body = buildElement(document, 'div', 'container-xxl px-3 px-lg-4 py-4 sticky-offset')
	body.setAttribute('data-workbench-body', '')
	const row = buildElement(document, 'div', 'row gx-4 gx-xl-5')
	const contents = buildElement(document, 'section', 'col-xl-3 pe-xl-0 pe-xxl-4')
	contents.id = 'contents'
	contents.setAttribute('aria-label', 'Contents')
	// One panel is the drawer below xl and the sticky rail from xl, on the page's own surface at both.
	// A rail in the lg container is too narrow for the longest names of the sections.
	// The rail sticks flush under the banner and stops at the viewport's bottom. The head and the
	// search hold their place, and the list alone scrolls.
	const panel = buildElement(
		document,
		'div',
		'offcanvas-xl offcanvas-start offcanvas-titled bg-page sticky-xl-below svh-xl-100 d-flex flex-column',
	)
	panel.id = 'contents-panel'
	panel.tabIndex = -1
	panel.setAttribute('aria-labelledby', 'contents-title')
	const panelHeader = buildElement(document, 'div', 'offcanvas-header px-xl-3')
	const panelTitle = buildElement(document, 'h2', 'offcanvas-title h6', 'Contents')
	panelTitle.id = 'contents-title'
	const close = buildElement(document, 'button', 'btn-close')
	close.type = 'button'
	close.setAttribute('data-bs-dismiss', 'offcanvas')
	close.setAttribute('data-bs-target', '#contents-panel')
	close.setAttribute('aria-label', 'Close contents')
	close.title = 'Close contents'
	// The count stands at the end of the title's row and holds its line while it is empty, so a query
	// moves no row and an idle field keeps no empty band under it.
	const results = buildElement(
		document,
		'output',
		'flex-grow-1 text-end small text-body-secondary min-lh-1 ms-2 me-2 me-xl-0',
	)
	results.id = 'contents-results'
	results.setAttribute('aria-live', 'polite')
	panelHeader.append(panelTitle, results, close)
	const finder = buildElement(document, 'div', 'px-3 pb-2')
	const searchLabel = buildElement(document, 'label', 'visually-hidden', 'Find a section')
	searchLabel.htmlFor = 'contents-search'
	const searchGroup = buildElement(document, 'div', 'form-control tags flex-nowrap')
	const searchIcon = buildElement(document, 'span', 'd-inline-flex text-body-secondary')
	searchIcon.setAttribute('aria-hidden', 'true')
	searchIcon.append(createIcon(document, 'search'))
	const search = buildElement(document, 'input', 'tags-input min-h-0')
	search.id = 'contents-search'
	search.type = 'search'
	search.name = 'query'
	search.placeholder = 'Find a section'
	for (const [name, value] of Object.entries(SEARCH_ATTRIBUTES)) search.setAttribute(name, value)
	search.spellcheck = false
	search.setAttribute('autocapitalize', 'none')
	search.setAttribute('enterkeyhint', 'next')
	searchGroup.append(searchIcon, search)
	// Clear keeps its place in the field at rest, so the field's words never move.
	const clear = buildElement(document, 'button', 'btn-close')
	clear.type = 'button'
	clear.id = 'contents-clear'
	clear.setAttribute('command', '--clear')
	clear.setAttribute('commandfor', 'contents-search')
	clear.setAttribute('aria-label', 'Clear')
	clear.title = 'Clear'
	searchGroup.append(clear)
	finder.append(searchLabel, searchGroup)
	// The count over the field reads that nothing matched, so the block holds the way back alone.
	const empty = buildElement(document, 'div', 'px-2 pt-1')
	empty.id = 'contents-empty'
	empty.hidden = true
	const restore = buildElement(document, 'button', 'btn btn-body btn-sm', 'Clear')
	restore.type = 'button'
	restore.setAttribute('command', '--clear')
	restore.setAttribute('commandfor', 'contents-search')
	restore.append(buildElement(document, 'span', 'visually-hidden', ' search'))
	empty.append(
		buildElement(
			document,
			'p',
			'small text-body-secondary mb-2',
			'Check the spelling, or clear the search.',
		),
		restore,
	)
	const panelBody = buildElement(
		document,
		'div',
		'offcanvas-body d-block flex-grow-1 overflow-y-xl-auto position-relative px-2 pt-0 pb-3',
	)
	const destinations = GROUPS.flatMap((group) => group.sections)
	panelBody.append(
		createContents(
			document,
			GROUPS.filter((group) => !group.area),
			SECTIONS,
		),
		empty,
	)
	panel.append(panelHeader, finder, panelBody)
	contents.append(panel)

	// Each arrival carrier lands one spacer below the banner, the gap the body's top padding keeps
	// at rest, so an arrival places its carrier where the content starts before any scroll.
	const main = buildElement(document, 'main', 'col-12 sticky-target')
	main.id = 'content'
	main.tabIndex = -1
	const examples = buildElement(document, 'nav', 'mb-3 sticky-target')
	examples.setAttribute('data-workbench-examples', '')
	examples.setAttribute('aria-label', 'Examples')
	const switcher = buildElement(
		document,
		'ul',
		'nav nav-pills nav-body row row-cols-2 row-cols-sm-3 row-cols-lg-auto g-1',
	)
	for (const example of EXAMPLE_SECTIONS) {
		const link = buildElement(
			document,
			'a',
			'nav-link d-flex align-items-center gap-2 py-2 py-lg-1 small',
		)
		link.href = `#${example.id}`
		if (example.id === 'board') link.setAttribute('aria-current', 'true')
		link.append(createIcon(document, example.icon), example.title)
		const item = buildElement(document, 'li', 'nav-item')
		item.append(link)
		switcher.append(item)
	}
	examples.append(switcher)
	const pages = buildElement(document, 'nav', 'mb-3 sticky-target')
	pages.setAttribute('data-workbench-pages', '')
	pages.setAttribute('aria-label', 'Pages')
	pages.hidden = true
	const pageLinks = buildElement(
		document,
		'ul',
		'nav nav-pills nav-body row row-cols-2 row-cols-sm-3 row-cols-lg-auto g-1',
	)
	for (const section of PAGE_SECTIONS) {
		const link = buildElement(
			document,
			'a',
			'nav-link d-flex align-items-center gap-2 py-2 py-lg-1 small',
		)
		link.href = `#${section.id}`
		link.append(createIcon(document, section.icon), section.title)
		const entry = buildElement(document, 'li', 'nav-item')
		entry.append(link)
		pageLinks.append(entry)
	}
	pages.append(pageLinks)
	main.append(createOverview(document), examples, pages)
	for (const example of EXAMPLE_SECTIONS) {
		const screen = buildElement(document, 'div')
		screen.setAttribute('data-workbench-screen', example.id)
		screen.setAttribute('data-workbench-title', example.title)
		screen.hidden = example.id !== 'board'
		screen.append(createExample(document, example))
		main.append(screen)
	}
	for (const section of PAGE_SECTIONS) {
		const screen = buildElement(document, 'div')
		screen.setAttribute('data-workbench-screen', section.id)
		screen.setAttribute('data-workbench-title', section.title)
		screen.hidden = true
		screen.append(createPage(document, section))
		main.append(screen)
	}
	// A reference screen, unlike an example or a page under its switcher, carries its own arrival.
	const reference = buildElement(document, 'div', 'sticky-target')
	reference.setAttribute('data-workbench-screen', 'reference')
	reference.setAttribute('data-workbench-title', 'Reference')
	reference.hidden = true
	reference.append(createReferenceIndex(document))
	main.append(reference)
	// Each reference carrier stands empty until its first arrival, when `Reference.mount` fills it.
	for (const section of SECTIONS) {
		const screen = buildElement(document, 'div', 'sticky-target')
		screen.setAttribute('data-workbench-screen', section.id)
		screen.setAttribute('data-workbench-title', section.title)
		screen.hidden = true
		main.append(screen)
	}
	const absent = buildElement(document, 'div', 'sticky-target')
	absent.setAttribute('data-workbench-screen', 'missing')
	absent.setAttribute('data-workbench-title', 'Destination not found')
	absent.hidden = true
	absent.innerHTML = new VeneerMarkupPolicy(document.defaultView ?? window).trust(FALLBACK_TEMPLATE)
	main.append(absent)
	row.append(contents, main)
	body.append(row)
	page.append(
		header,
		floater,
		body,
		createFooter(document),
		createGoTo(document, GROUPS, destinations),
	)
	return page
}

/**
 * Creates a page stage with the shared task heading and its stock frame.
 * @param document - The document that owns the stage.
 * @param page - The page destination and engine disclosure.
 * @returns The detached page stage with its bundled fragment and inline icons.
 * @example
 * createPage(document, PAGE_SECTIONS[0]).querySelector('[data-workbench-frame]')
 */
export function createPage(document: Document, page: PageSection): HTMLElement {
	const stage = createExample(document, page)
	const about = stage.querySelector<HTMLButtonElement>('button[data-bs-toggle="collapse"]')
	const pair = about?.parentElement
	if (pair !== null && pair !== undefined) {
		pair.classList.remove('flex-shrink-0')
		pair.classList.add('flex-wrap', 'flex-md-nowrap', 'flex-md-shrink-0')
		const full = buildElement(
			document,
			'button',
			'btn btn-sm btn-body d-inline-flex align-items-center gap-1',
		)
		full.type = 'button'
		full.setAttribute('data-workbench-full', '')
		full.append(createIcon(document, 'arrows-fullscreen'), 'Full view')
		pair.append(full)
	}
	const frame = buildElement(document, 'div', 'border rounded-3 shadow-sm bg-body')
	frame.setAttribute('data-workbench-frame', '')
	frame.innerHTML = new VeneerMarkupPolicy(document.defaultView ?? window).trust(
		PAGE_FRAGMENTS[page.id] ?? '',
	)
	for (const slot of frame.querySelectorAll<HTMLElement>('[data-workbench-icon]'))
		slot.replaceWith(createIcon(document, slot.dataset.workbenchIcon ?? ''))
	stage.append(frame)
	return stage
}

/**
 * Constructs the page controllers before the shared Veneer scope discovers their hosts.
 * @param document - The document that owns the mounted showcase.
 * @param root - The showcase root containing the page stages.
 * @returns Controllers keyed by their route ids for reveal and teardown.
 * @example
 * const pages = createPages(document, root)
 * pages.get('dispatch')?.reveal()
 */
export function createPages(
	document: Document,
	root: HTMLElement,
): ReadonlyMap<string, PageInterface> {
	const pages = new Map<string, PageInterface>()
	for (const [id, Controller] of [
		['dispatch', Dispatch],
		['yard', Yard],
		['shipment', Shipment],
		['mail', Mail],
		['accounts', Accounts],
		['launch', Launch],
		['sign-in', Access],
		['article', Article],
	] as const) {
		const stage = root.querySelector<HTMLElement>(`#${id}`)
		if (stage !== null) pages.set(id, new Controller(document, stage))
	}
	return pages
}
