import type {
	Choice,
	EngineRow,
	FigureInput,
	Group,
	Matrix,
	Owner,
	Section,
	Template,
	Theme,
} from './types.js'
import { CLASS_NAMES } from '@src/core'
import {
	ENGINE_ROWS,
	EXAMPLE_SECTIONS,
	ENGINE_SECTION,
	FLUID_TEMPLATES,
	FRAGMENTS,
	GROUPS,
	NAMED_TEMPLATES,
	OWNERSHIP,
	SECTIONS,
	SPECIMEN_IMAGE,
	THEMES,
} from './constants.js'
import {
	buildElement,
	collectFamilies,
	collectMatrix,
	collectNames,
	describeState,
	renderPattern,
	selectSurface,
} from './helpers.js'
import { ICONS, OVERVIEW_TEMPLATE, REFERENCE_TEMPLATE, MISSING_TEMPLATE } from './templates.js'

/**
 * Creates one inline Bootstrap Icons glyph from the shipped icon templates.
 *
 * @param document - The document that owns the glyph.
 * @param name - The icon name, a key of `ICONS`.
 * @returns The detached `svg.bi` element, hidden from assistive technology.
 * @throws An `Error` when `ICONS` holds no icon of that name.
 *
 * @example
 * ```ts
 * createIcon(document, 'house').classList.contains('bi-house') // true
 * ```
 */
export function createIcon(document: Document, name: string): SVGSVGElement {
	const markup = ICONS[name]
	if (markup === undefined) throw new Error(`The showcase ships no icon named ${name}`)
	const template = document.createElement('template')
	template.innerHTML = markup
	const icon = template.content.firstElementChild
	if (!(icon instanceof SVGSVGElement)) throw new Error(`The icon ${name} is not one svg element`)
	return icon
}

/**
 * Creates the specimen one matrix cell shows for one class, on a fixed surface where the class needs
 * one.
 *
 * @param document - The document that owns the specimen.
 * @param template - The specimen shape.
 * @param name - The class the specimen carries.
 * @returns The shape `createShape` draws, or, for a name `selectSurface` puts on a fixed surface, a
 * `div.text-bg-SURFACE.rounded.p-1` frame whose `data-bs-theme` is `SURFACE` holding that shape.
 *
 * @remarks
 * A white or light token shows on a dark frame and a black or dark token on a light frame, so each
 * one stays visible in both color modes.
 *
 * @example
 * ```ts
 * createSpecimen(document, 'padding', 'p-3').classList.contains('p-3') // true
 * createSpecimen(document, 'text', 'text-white').className // 'text-bg-dark rounded p-1'
 * ```
 */
export function createSpecimen(document: Document, template: Template, name: string): HTMLElement {
	const shape = createShape(document, template, name)
	const surface = selectSurface(name)
	if (surface === undefined) return shape
	const frame = buildElement(document, 'div', `text-bg-${surface} rounded p-1`)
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
 * 1280 px. The `item`, `float`, `scroll`, `size`, `margin`, `inline`, `column`, `offset`, and
 * `gutter` shapes place the class on an element inside the frame they draw; every other shape
 * places it on the returned element. The `edge` shape draws a side class such as `border-top` on
 * its own, and every other border class beside `border`, which supplies the style a width, color,
 * or removal class needs.
 * The `scroll` shape reserves a square around its wide frame so visible vertical overflow clears
 * the next matrix row.
 *
 * @example
 * ```ts
 * createShape(document, 'text', 'text-white').className // 'text-white'
 * ```
 */
export function createShape(document: Document, template: Template, name: string): HTMLElement {
	switch (template) {
		case 'swatch':
			return buildElement(document, 'div', `${name} border rounded p-3`)
		case 'tint':
			return buildElement(document, 'div', `bg-primary ${name} rounded p-3`)
		case 'edge':
			return buildElement(
				document,
				'div',
				/^border-(?:top|end|bottom|start)$/u.test(name)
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
				buildElement(document, 'span', `${name} border rounded bg-primary-subtle px-2 small`, '2'),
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
			image.src = SPECIMEN_IMAGE
			image.alt = ''
			image.width = 64
			image.height = 64
			return image
		}
		case 'scroll': {
			const specimen = buildElement(document, 'div', 'col-12 col-sm-6 text-wrap')
			const reservation = buildElement(document, 'div', 'ratio ratio-1x1')
			const area = buildElement(document, 'div')
			specimen.append(
				buildElement(
					document,
					'p',
					'small text-body-secondary mb-2',
					'Scroll sideways where the content exceeds the frame.',
				),
			)
			const scroller = buildElement(document, 'div', `ratio ratio-21x9 border rounded ${name}`)
			const content = buildElement(document, 'div', 'p-2 small text-nowrap')
			scroller.tabIndex = 0
			scroller.setAttribute('role', 'region')
			scroller.setAttribute('aria-label', `${name} specimen`)
			content.append(
				buildElement(document, 'p', 'fw-semibold mb-1', name),
				buildElement(
					document,
					'p',
					'text-nowrap mb-1',
					'This line runs past the right edge of the frame to show horizontal overflow.',
				),
				buildElement(document, 'p', 'mb-1', 'The quarterly report lists every open order.'),
				buildElement(document, 'p', 'mb-1', 'Each order carries a customer and a due date.'),
				buildElement(document, 'p', 'mb-1', 'Late orders sort to the top of the list.'),
				buildElement(document, 'p', 'mb-1', 'Completed orders remain in the archive.'),
				buildElement(document, 'p', 'mb-0', 'The last line sits below the bottom edge.'),
			)
			scroller.append(content)
			area.append(scroller)
			reservation.append(area)
			specimen.append(reservation)
			return specimen
		}
		case 'size': {
			const frame = buildElement(
				document,
				'div',
				`ratio ratio-21x9 border rounded${/^(?:[wh]-|m[wh]-)/u.test(name) ? '' : ' overflow-hidden'}`,
			)
			const area = buildElement(document, 'div')
			area.append(
				buildElement(
					document,
					'div',
					`${name} bg-primary-subtle border border-primary-subtle small`,
					name,
				),
			)
			frame.append(area)
			return frame
		}
		case 'margin': {
			const band = buildElement(document, 'div', 'bg-primary-subtle border border-primary-subtle')
			band.append(buildElement(document, 'div', `bg-body col-9 ${name} p-2`))
			return band
		}
		case 'padding': {
			const band = buildElement(
				document,
				'div',
				`d-inline-block bg-primary-subtle border border-primary-subtle ${name}`,
			)
			band.append(buildElement(document, 'div', 'bg-body p-1'))
			return band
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
			shown.append(buildElement(document, 'div', 'border rounded bg-primary-subtle py-2'))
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
			shown.append(buildElement(document, 'div', 'border rounded bg-primary-subtle py-2'))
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
 * A matrix with no infix column whose shape `NAMED_TEMPLATES` lists hides its Value column below the
 * `sm` breakpoint with `d-none d-sm-table-cell`, because each specimen reads its whole class there.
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
	const scroller = buildElement(document, 'div', 'table-responsive')
	scroller.setAttribute('role', 'region')
	scroller.setAttribute('aria-labelledby', label)
	scroller.tabIndex = 0
	const table = buildElement(document, 'table', 'table table-sm align-middle text-nowrap mb-0')
	const named =
		NAMED_TEMPLATES.has(template) && matrix.columns.every((column) => column === undefined)
	const value = named ? 'd-none d-sm-table-cell' : ''
	const heading = buildElement(document, 'tr')
	heading.append(buildElement(document, 'th', value, 'Value'))
	for (const column of matrix.columns) {
		heading.append(
			buildElement(
				document,
				'th',
				FLUID_TEMPLATES.has(template) || template === 'float' || template === 'wrap' ? 'px-5' : '',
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
		for (const name of row.names) {
			const cell = buildElement(
				document,
				'td',
				template === 'scroll' ? 'p-5' : template === 'raise' ? 'p-4' : '',
			)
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
 * Creates a class list whose lines break between classes and never inside one.
 *
 * @param document - The document that owns the list.
 * @param classes - The classes, separated by whitespace.
 * @returns A `div.d-flex.flex-wrap.column-gap-2` holding one `code.text-body-secondary.text-nowrap`
 * per class, in order; an empty or blank string gives an empty list.
 *
 * @example
 * ```ts
 * createClassList(document, 'btn btn-primary').childElementCount // 2
 * ```
 */
export function createClassList(document: Document, classes: string): HTMLElement {
	const list = buildElement(document, 'div', 'd-flex flex-wrap column-gap-2')
	list.append(
		...classes
			.split(/\s+/u)
			.filter((name) => name !== '')
			.map((name) => buildElement(document, 'code', 'text-body-secondary text-nowrap', name)),
	)
	return list
}

/**
 * Creates one specimen figure in the showcase's card convention.
 *
 * @param document - The document that owns the figure.
 * @param input - The figure's id, title, class list, and body.
 * @returns A `figure.card.flex-fill` labelled by its caption title, holding the body in a card body and
 * the title and the `createClassList` list of `input.code` in a footer caption.
 *
 * @remarks
 * `input.id` is the figure id, and the caption's title span takes the id `ID-title`. The figure
 * fills its grid column, so two figures in one grid row share one height.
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
	const caption = buildElement(document, 'figcaption', 'card-footer bg-transparent small')
	const title = buildElement(document, 'span', 'd-block fw-semibold', input.title)
	title.id = `${input.id}-title`
	caption.append(title, createClassList(document, input.code))
	figure.append(body, caption)
	return figure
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
 * Each "Shown in" cell lists the titles of the row's sections, read from `SECTIONS`.
 *
 * @example
 * ```ts
 * createEngineTable(document, ENGINE_ROWS).querySelectorAll('tbody tr').length // ENGINE_ROWS.length
 * ```
 */
export function createEngineTable(document: Document, rows: readonly EngineRow[]): HTMLElement {
	const scroller = buildElement(document, 'div', 'table-responsive mb-4')
	scroller.setAttribute('role', 'region')
	scroller.setAttribute('aria-label', 'Engine modules')
	scroller.tabIndex = 0
	const table = buildElement(document, 'table', 'table table-sm align-middle mb-0')
	const heading = buildElement(document, 'tr')
	for (const title of ['Module', 'What it toggles', 'Shown in', 'What the engine adds']) {
		const cell = buildElement(document, 'th', '', title)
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
		classes.append(createClassList(document, row.classes.join(' ')))
		const shown = row.sections.map(
			(id) => SECTIONS.find((section) => section.id === id)?.title ?? id,
		)
		line.append(
			subject,
			classes,
			buildElement(document, 'td', '', shown.join(', ')),
			buildElement(document, 'td', '', row.adds),
		)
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
 * the grid and opens with a hint below the `xl` breakpoint that the table scrolls sideways.
 * Background and overflow matrices also span the grid to keep swatches and labels clear.
 * The section's fragment markup from `FRAGMENTS` follows when it exists, each class list a figure
 * caption holds rendered through `createClassList`; a fragment section whose file is absent renders
 * its heading and lead alone.
 *
 * @example
 * ```ts
 * const families = collectFamilies(collectNames(CLASS_NAMES.bootstrap), OWNERSHIP)
 * createSection(document, SECTIONS[0], families).id // 'containers'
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
	const lead = buildElement(document, 'p', 'text-body-secondary mb-4')
	if (section.id === ENGINE_SECTION) {
		for (const part of section.lead.split(/(modal-open|hide)/u))
			lead.append(
				part === 'modal-open' || part === 'hide'
					? buildElement(document, 'code', 'text-body-secondary text-nowrap', part)
					: part,
			)
	} else lead.textContent = section.lead
	element.append(heading, lead)
	if (section.id === ENGINE_SECTION)
		element.append(
			buildElement(
				document,
				'p',
				'small text-body-secondary mb-2',
				'Scroll sideways to read every engine column.',
			),
			createEngineTable(document, ENGINE_ROWS),
		)
	const grid = buildElement(document, 'div', 'row row-cols-1 row-cols-xl-2 g-4')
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
		if (responsive || template === 'scroll') {
			const hint = buildElement(
				document,
				'p',
				`d-flex ${template === 'scroll' ? '' : 'd-xl-none '}align-items-center gap-2 small text-body-secondary mb-2`,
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
			responsive || section.id === 'background' || template === 'scroll'
				? 'col-xl-12 d-flex'
				: 'col d-flex',
		)
		cell.append(
			createFigure(document, {
				id,
				title,
				code: renderPattern(owner.prefix, matrix),
				body,
			}),
		)
		grid.append(cell)
	}
	if (grid.childElementCount > 0) element.append(grid)
	const markup = FRAGMENTS[section.id]
	if (markup !== undefined) {
		const template = document.createElement('template')
		template.innerHTML = markup
		for (const code of template.content.querySelectorAll('figcaption.card-footer > code')) {
			code.replaceWith(createClassList(document, code.textContent))
		}
		for (const code of template.content.querySelectorAll('figcaption code'))
			code.classList.add('text-body-secondary', 'text-nowrap')
		element.append(template.content)
	}
	return element
}

/**
 * Creates the contents navigation: one labelled list of section links per group.
 *
 * @param document - The document that owns the navigation.
 * @param groups - The groups in page order.
 * @param sections - The sections in page order.
 * @returns A `nav` whose groups sit in two columns below the `lg` breakpoint and in one column with
 * no horizontal gutter from it, so the row's margins never overflow an unpadded scrolling parent; a
 * group with no section is left out.
 *
 * @example
 * ```ts
 * createContents(document, GROUPS, SECTIONS).querySelector('a')?.getAttribute('href') // '#containers'
 * ```
 */
export function createContents(
	document: Document,
	groups: readonly Group[],
	sections: readonly Section[],
): HTMLElement {
	const navigation = buildElement(document, 'nav')
	const columns = buildElement(document, 'div', 'row row-cols-1 gy-3 gx-0')
	for (const group of groups) {
		const members = sections.filter((section) => section.group === group.id)
		if (members.length === 0) continue
		const column = buildElement(document, 'div', 'col')
		const list = buildElement(document, 'ul', 'list-unstyled small mb-0')
		for (const section of members) {
			const link = buildElement(
				document,
				'a',
				'd-block rounded px-2 py-1 link-body-emphasis link-underline-opacity-0 link-underline-opacity-75-hover',
				section.title,
			)
			link.href = `#${section.id}`
			if (section.hint !== undefined) {
				link.append(
					document.createTextNode(' '),
					buildElement(document, 'span', 'd-block text-body-secondary', section.hint),
				)
			}
			const item = buildElement(document, 'li')
			item.append(link)
			list.append(item)
		}
		column.append(
			buildElement(
				document,
				'p',
				'small fw-semibold text-uppercase text-body-secondary mb-2',
				group.title,
			),
			list,
		)
		columns.append(column)
	}
	navigation.append(columns)
	return navigation
}

/**
 * Creates one labelled group of toggle buttons, one per choice, with the selected one pressed.
 *
 * @typeParam TValue - The value each button selects.
 * @param document - The document that owns the group.
 * @param label - The group's accessible name.
 * @param choices - The choices in button order.
 * @param selected - The value whose button is pressed.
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
	selected: TValue,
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
 * Creates the showcase shell, shared Board opening, and mounted destination carriers.
 *
 * @param document - The document that owns the page.
 * @param theme - The selected color mode, pressed in the Color mode group.
 * @returns A detached `div` holding the page.
 *
 * @remarks
 * The Color mode group comes from `createChoices`, and the status line reads
 * `describeState(theme)`. The contents region `section#contents` renders one navigation inside
 * `div#contents-panel`, an `offcanvas-lg offcanvas-start` panel: below the `lg` breakpoint it is a
 * hidden fixed drawer that the header's `Contents` button controls. From `lg` it is a sticky
 * sidebar on reference destinations. Example destinations use the complete container width.
 * Native hidden wrappers keep inactive destinations mounted while withholding their controls.
 *
 * @example
 * ```ts
 * const page = createShell(document, 'light')
 * page.querySelector('[role="status"]')?.textContent // 'Light color mode'
 * ```
 */
export function createShell(document: Document, theme: Theme): HTMLElement {
	const page = buildElement(document, 'div', 'workbench')
	page.setAttribute('data-workbench-area', 'examples')
	const skip = buildElement(
		document,
		'a',
		'visually-hidden-focusable d-inline-block p-2',
		'Skip to content',
	)
	skip.href = '#content'

	const header = buildElement(document, 'header', 'position-sticky top-0 z-3 bg-body border-bottom')
	const bar = buildElement(
		document,
		'div',
		'container-xxl d-flex flex-wrap flex-md-nowrap align-items-center justify-content-md-between row-gap-2 column-gap-2 py-2',
	)
	const brand = buildElement(document, 'div', 'd-flex align-items-center column-gap-2 text-nowrap')
	const title = buildElement(
		document,
		'a',
		'h5 mb-0 d-flex align-items-center column-gap-2 link-body-emphasis text-decoration-none',
	)
	title.href = '#overview'
	title.append(createIcon(document, 'box-seam'), 'Veneer')
	brand.append(
		title,
		buildElement(
			document,
			'span',
			'small text-body-secondary d-none d-lg-inline',
			'Bootstrap 5.3.8',
		),
	)
	const controls = buildElement(
		document,
		'div',
		'd-flex flex-wrap align-items-center column-gap-2 row-gap-2',
	)
	const disclosure = buildElement(document, 'div', 'workbench-menu ms-auto')
	const summary = buildElement(
		document,
		'button',
		`btn btn-sm btn-outline-${theme === 'light' ? 'dark' : 'light'}`,
		'Contents',
	)
	summary.setAttribute('aria-controls', 'contents-panel')
	summary.setAttribute('aria-expanded', 'false')
	summary.setAttribute('type', 'button')
	summary.setAttribute('data-bs-toggle', 'offcanvas')
	summary.setAttribute('data-bs-target', '#contents-panel')
	disclosure.append(summary)
	const status = buildElement(document, 'p', 'visually-hidden', describeState(theme))
	status.setAttribute('role', 'status')
	status.setAttribute('aria-label', 'Showcase state')
	controls.append(createChoices(document, 'Color mode', THEMES, theme, theme), disclosure, status)
	const primary = buildElement(
		document,
		'nav',
		'workbench-primary d-none d-md-flex flex-wrap gap-3 mx-md-auto',
	)
	primary.setAttribute('aria-label', 'Primary')
	for (const [id, label] of [
		['overview', 'Overview'],
		['board', 'Examples'],
		['reference', 'Reference'],
	]) {
		const link = buildElement(document, 'a', 'link-body-emphasis py-2', label)
		link.href = `#${id}`
		primary.append(link)
	}
	bar.append(brand, primary, controls)
	header.append(bar)

	const body = buildElement(document, 'div', 'container-xxl px-3 px-lg-4 py-4')
	const row = buildElement(document, 'div', 'row gx-4 gx-xl-5')
	const contents = buildElement(document, 'section', 'workbench-sidebar col-lg-3')
	contents.id = 'contents'
	contents.setAttribute('aria-label', 'Contents')
	const panel = buildElement(
		document,
		'div',
		'workbench-navigation offcanvas-lg offcanvas-start sticky-lg-top overflow-y-auto p-3 p-lg-0',
	)
	panel.id = 'contents-panel'
	panel.tabIndex = -1
	panel.setAttribute('aria-labelledby', 'contents-title')
	const panelHeader = buildElement(document, 'div', 'offcanvas-header px-0 pt-0')
	const panelTitle = buildElement(document, 'h2', 'offcanvas-title h5', 'Contents')
	panelTitle.id = 'contents-title'
	const close = buildElement(document, 'button', 'btn-close')
	close.type = 'button'
	close.setAttribute('data-bs-dismiss', 'offcanvas')
	close.setAttribute('data-bs-target', '#contents-panel')
	close.setAttribute('aria-label', 'Close contents')
	panelHeader.append(panelTitle, close)
	const searchLabel = buildElement(document, 'label', 'form-label small', 'Find a section')
	searchLabel.htmlFor = 'contents-search'
	const search = buildElement(document, 'input', 'form-control form-control-sm')
	search.id = 'contents-search'
	search.type = 'search'
	const clear = buildElement(
		document,
		'button',
		'btn btn-sm btn-outline-secondary mt-2',
		'Clear search',
	)
	clear.type = 'button'
	clear.id = 'contents-clear'
	clear.hidden = true
	const results = buildElement(document, 'output', 'd-block small my-3')
	results.id = 'contents-results'
	results.setAttribute('aria-live', 'polite')
	panel.append(
		panelHeader,
		searchLabel,
		search,
		clear,
		results,
		createContents(
			document,
			[{ id: 'examples', title: 'Examples' }, ...GROUPS],
			[
				{ id: 'overview', title: 'Overview', group: 'examples', lead: '' },
				...EXAMPLE_SECTIONS,
				{ id: 'reference', title: 'Reference', group: 'examples', lead: '' },
				...SECTIONS,
			],
		),
	)
	contents.append(panel)

	const main = buildElement(document, 'main', 'workbench-main col-12')
	main.id = 'content'
	main.tabIndex = -1
	const introduction = buildElement(
		document,
		'section',
		'text-bg-primary rounded-3 p-4 p-lg-5 mb-4',
	)
	introduction.id = 'overview'
	introduction.setAttribute('data-workbench-overview', '')
	introduction.setAttribute('aria-labelledby', 'overview-title')
	introduction.innerHTML = OVERVIEW_TEMPLATE
	const examples = buildElement(document, 'nav', 'workbench-examples mb-3')
	const exampleLinks = buildElement(document, 'div', 'd-flex flex-wrap gap-2')
	examples.setAttribute('data-workbench-examples', '')
	examples.setAttribute('aria-label', 'Examples')
	for (const example of EXAMPLE_SECTIONS) {
		const link = buildElement(document, 'a', 'btn btn-outline-secondary', example.title)
		link.href = `#${example.id}`
		exampleLinks.append(link)
	}
	examples.append(exampleLinks)
	main.append(introduction, examples)
	for (const example of EXAMPLE_SECTIONS) {
		const screen = buildElement(document, 'div')
		screen.setAttribute('data-workbench-screen', example.id)
		screen.setAttribute('data-workbench-title', example.title)
		screen.hidden = example.id !== 'board'
		const section = buildElement(
			document,
			'section',
			'workbench-stage border rounded-3 p-3 p-lg-4 mb-4',
		)
		section.id = example.id
		section.setAttribute('aria-labelledby', `${example.id}-title`)
		const heading = buildElement(
			document,
			'h1',
			'h2 fw-semibold mb-2',
			example.id === 'board'
				? 'Plan a release'
				: example.id === 'settings'
					? 'Workspace preferences'
					: example.id === 'records'
						? 'Review the work'
						: example.id === 'workspace'
							? 'Write session documents'
							: example.title,
		)
		heading.id = `${example.id}-title`
		section.append(heading, buildElement(document, 'p', 'text-body-secondary mb-4', example.lead))
		screen.append(section)
		main.append(screen)
	}
	const reference = buildElement(document, 'div')
	reference.setAttribute('data-workbench-screen', 'reference')
	reference.setAttribute('data-workbench-title', 'Reference')
	reference.hidden = true
	reference.innerHTML = REFERENCE_TEMPLATE
	const index = reference.querySelector('section')
	for (const group of GROUPS) {
		const block = buildElement(document, 'div', 'border-top py-4')
		block.append(buildElement(document, 'h2', 'h5 mb-3', group.title))
		const links = buildElement(document, 'div', 'd-flex flex-wrap column-gap-4 row-gap-2')
		for (const section of SECTIONS.filter((candidate) => candidate.group === group.id)) {
			const link = buildElement(document, 'a', '', section.title)
			link.href = `#${section.id}`
			links.append(link)
		}
		block.append(links)
		index?.append(block)
	}
	main.append(reference)
	const families = collectFamilies(collectNames(CLASS_NAMES.bootstrap), OWNERSHIP)
	for (const group of GROUPS) {
		const members = SECTIONS.filter((section) => section.group === group.id)
		for (const section of members) {
			const screen = buildElement(document, 'div')
			screen.setAttribute('data-workbench-screen', section.id)
			screen.setAttribute('data-workbench-title', section.title)
			screen.hidden = true
			screen.append(
				buildElement(document, 'p', 'small fw-semibold text-body-secondary mb-2', group.title),
				createSection(document, section, families),
			)
			const neighbors = buildElement(
				document,
				'nav',
				'd-flex flex-wrap justify-content-between gap-3 border-top pt-3 mb-4',
			)
			neighbors.setAttribute('aria-label', `${section.title} reference navigation`)
			const position = SECTIONS.indexOf(section)
			for (const neighbor of [SECTIONS[position - 1], SECTIONS[position + 1]]) {
				if (neighbor === undefined) continue
				const link = buildElement(document, 'a', '', neighbor.title)
				link.href = `#${neighbor.id}`
				neighbors.append(link)
			}
			screen.append(neighbors)
			main.append(screen)
		}
	}
	const missing = buildElement(document, 'div')
	missing.setAttribute('data-workbench-screen', 'missing')
	missing.setAttribute('data-workbench-title', 'Destination not found')
	missing.hidden = true
	missing.innerHTML = MISSING_TEMPLATE
	main.append(missing)
	row.append(contents, main)
	body.append(row)
	page.append(skip, header, body)
	return page
}
