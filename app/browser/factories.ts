import type {
	Choice,
	EngineRow,
	Face,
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
	ENGINE_SECTION,
	FACES,
	FRAGMENTS,
	GROUPS,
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
} from './helpers.js'
import { ICONS } from './templates.js'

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
 * Creates the specimen one matrix cell shows for one class.
 *
 * @param document - The document that owns the specimen.
 * @param template - The specimen shape.
 * @param name - The class the specimen carries.
 * @returns The detached specimen element.
 *
 * @remarks
 * The `swatch`, `tint`, `image`, `container`, `row`, and `gutter` shapes draw no label, because
 * the matrix headers name their class; every other shape shows the class name as its text. The
 * `item`, `float`,
 * `scroll`, `size`, `margin`, `inline`, `column`, `offset`, and `gutter` shapes place the class on
 * an element inside the frame they draw; every other shape places it on the returned element.
 *
 * @example
 * ```ts
 * createSpecimen(document, 'padding', 'p-3').classList.contains('p-3') // true
 * ```
 */
export function createSpecimen(document: Document, template: Template, name: string): HTMLElement {
	switch (template) {
		case 'swatch':
			return buildElement(document, 'div', `${name} border rounded p-3`)
		case 'tint':
			return buildElement(document, 'div', `bg-primary ${name} rounded p-3`)
		case 'edge':
			return buildElement(document, 'div', `border ${name} p-2 small`, name)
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
				name,
			)
		case 'container': {
			const container = buildElement(document, 'div', `d-flex w-100 border rounded p-1 ${name}`)
			container.append(
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 small', '1'),
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 py-2 small', '2'),
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 small', '3'),
			)
			return container
		}
		case 'item': {
			const container = buildElement(document, 'div', 'd-flex w-100 border rounded p-1')
			container.append(
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 py-2 small', '1'),
				buildElement(document, 'span', `${name} border rounded bg-primary-subtle px-2 small`, name),
				buildElement(document, 'span', 'border rounded bg-body-tertiary px-2 small', '3'),
			)
			return container
		}
		case 'float': {
			const frame = buildElement(document, 'div', 'clearfix border rounded p-1 small')
			frame.append(
				buildElement(document, 'span', `${name} border rounded bg-body-tertiary px-2`, name),
				'Text wraps beside the floated label.',
			)
			return frame
		}
		case 'link': {
			const link = buildElement(document, 'a', `link-underline ${name}`, name)
			link.href = '#content'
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
			const frame = buildElement(document, 'div', 'ratio ratio-21x9 border rounded overflow-hidden')
			const scroller = buildElement(document, 'div', `${name} p-2 small`)
			scroller.append(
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
				buildElement(document, 'p', 'mb-0', 'The last line sits below the bottom edge.'),
			)
			frame.append(scroller)
			return frame
		}
		case 'size': {
			const frame = buildElement(document, 'div', 'ratio ratio-21x9 border rounded overflow-hidden')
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
			band.append(buildElement(document, 'div', `bg-body w-75 ${name} px-1 small`, name))
			return band
		}
		case 'padding': {
			const band = buildElement(
				document,
				'div',
				`d-inline-block bg-primary-subtle border border-primary-subtle ${name}`,
			)
			band.append(buildElement(document, 'div', 'bg-body px-1 small', name))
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
			const row = buildElement(document, 'div', 'row g-1')
			const shown = buildElement(document, 'div', name)
			shown.append(
				buildElement(document, 'div', 'border rounded bg-primary-subtle px-1 small', name),
			)
			const rest = buildElement(document, 'div', 'col')
			rest.append(
				buildElement(document, 'div', 'border rounded bg-body-tertiary px-1 small', 'col'),
			)
			row.append(shown, rest)
			return row
		}
		case 'offset': {
			const row = buildElement(document, 'div', 'row g-1')
			const shown = buildElement(document, 'div', `col ${name}`)
			shown.append(
				buildElement(document, 'div', 'border rounded bg-primary-subtle px-1 small', name),
			)
			row.append(shown)
			return row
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
 * Creates the scrollable, inert table that shows one family's matrix.
 *
 * @param document - The document that owns the table.
 * @param template - The specimen shape every cell renders.
 * @param matrix - The family's value rows and infix columns.
 * @param label - The id of the element that names the table's scroll region.
 * @returns A `div.table-responsive` region, focusable so the keyboard can scroll it, holding an
 * inert `table` whose header row names each column and whose header cells name each value.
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
	table.inert = true
	const heading = buildElement(document, 'tr')
	heading.append(buildElement(document, 'th', '', 'Value'))
	for (const column of matrix.columns) {
		heading.append(buildElement(document, 'th', '', column ?? 'Base'))
	}
	for (const cell of heading.children) cell.setAttribute('scope', 'col')
	const head = buildElement(document, 'thead')
	head.append(heading)
	const body = buildElement(document, 'tbody')
	for (const row of matrix.rows) {
		const line = buildElement(document, 'tr')
		const header = buildElement(document, 'th', 'fw-normal')
		header.setAttribute('scope', 'row')
		header.append(buildElement(document, 'code', '', row.value === '' ? 'default' : row.value))
		line.append(header)
		for (const name of row.names) {
			const cell = buildElement(document, 'td')
			if (name !== undefined) cell.append(createSpecimen(document, template, name))
			line.append(cell)
		}
		body.append(line)
	}
	table.append(head, body)
	scroller.append(table)
	return scroller
}

/**
 * Creates one specimen figure in the showcase's card convention.
 *
 * @param document - The document that owns the figure.
 * @param input - The figure's id, title, class list, and body.
 * @returns A `figure.card` labelled by its caption title, holding the body in a card body and the
 * title and class list in a footer caption.
 *
 * @remarks
 * `input.id` is the figure id, and the caption's title span takes the id `ID-title`.
 *
 * @example
 * ```ts
 * const body = document.createElement('div')
 * const figure = createFigure(document, { id: 'spacing-p', title: 'p-*', code: 'p-{value}', body })
 * figure.getAttribute('aria-labelledby') // 'spacing-p-title'
 * ```
 */
export function createFigure(document: Document, input: FigureInput): HTMLElement {
	const figure = buildElement(document, 'figure', 'card mb-0')
	figure.id = input.id
	figure.setAttribute('aria-labelledby', `${input.id}-title`)
	const body = buildElement(document, 'div', 'card-body')
	body.append(input.body)
	const caption = buildElement(document, 'figcaption', 'card-footer bg-transparent small')
	const title = buildElement(document, 'span', 'd-block fw-semibold', input.title)
	title.id = `${input.id}-title`
	caption.append(title, buildElement(document, 'code', 'text-body-secondary', input.code))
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
		classes.append(
			...row.classes.flatMap((name, index) => [
				...(index === 0 ? [] : [' ']),
				buildElement(document, 'code', '', name),
			]),
		)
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
 * @returns A `section.mb-5` labelled by its `h3` heading.
 *
 * @remarks
 * The engine section opens with the engine table. Each templated row the section owns adds one
 * matrix figure, spanning the grid when the matrix has an infix column. The section's fragment
 * markup from `FRAGMENTS` follows when it exists; a fragment section whose file is absent renders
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
	const heading = buildElement(document, 'h3', 'h5 mb-1', section.title)
	heading.id = `${section.id}-title`
	element.append(heading, buildElement(document, 'p', 'text-body-secondary mb-4', section.lead))
	if (section.id === ENGINE_SECTION) element.append(createEngineTable(document, ENGINE_ROWS))
	const grid = buildElement(document, 'div', 'row row-cols-1 row-cols-xl-2 g-4')
	for (const [owner, names] of families) {
		if (owner.section !== section.id || owner.template === undefined || names.length === 0) continue
		const matrix = collectMatrix(names, owner.prefix)
		const id = `${section.id}-${owner.prefix}`
		const cell = buildElement(
			document,
			'div',
			matrix.columns.some((column) => column !== undefined) ? 'col-xl-12' : 'col',
		)
		cell.append(
			createFigure(document, {
				id,
				title: `${owner.prefix}-*`,
				code: renderPattern(owner.prefix, matrix),
				body: createMatrix(document, owner.template, matrix, `${id}-title`),
			}),
		)
		grid.append(cell)
	}
	if (grid.childElementCount > 0) element.append(grid)
	const markup = FRAGMENTS[section.id]
	if (markup !== undefined) {
		const template = document.createElement('template')
		template.innerHTML = markup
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
 * @returns A `nav` whose groups sit in two or three columns below the `lg` breakpoint and in one
 * column from it; a group with no section is left out.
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
	const columns = buildElement(document, 'div', 'row row-cols-2 row-cols-md-3 row-cols-lg-1 g-3')
	for (const group of groups) {
		const members = sections.filter((section) => section.group === group.id)
		if (members.length === 0) continue
		const column = buildElement(document, 'div', 'col')
		const list = buildElement(document, 'ul', 'list-unstyled small mb-0')
		for (const section of members) {
			const link = buildElement(
				document,
				'a',
				'd-inline-block py-1 link-body-emphasis link-underline-opacity-0 link-underline-opacity-75-hover',
				section.title,
			)
			link.href = `#${section.id}`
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
 * @returns A `div.btn-group.btn-group-sm` with `role="group"`. Each button is a
 * `button.btn.btn-outline-secondary` whose `value` is its choice; the selected one carries
 * `aria-pressed="true"` and `active`, and every other one `aria-pressed="false"` and `text-body-emphasis`,
 * which holds its label at 4.5:1 against the header in both color modes.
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
): HTMLElement {
	const group = buildElement(document, 'div', 'btn-group btn-group-sm')
	group.setAttribute('role', 'group')
	group.setAttribute('aria-label', label)
	for (const choice of choices) {
		const button = buildElement(
			document,
			'button',
			choice.value === selected
				? 'btn btn-outline-secondary active'
				: 'btn btn-outline-secondary text-body-emphasis',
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
 * Creates the whole showcase page: skip link, header with controls and status, contents, and every
 * group of sections.
 *
 * @param document - The document that owns the page.
 * @param face - The selected stylesheet set, pressed in the Stylesheets group.
 * @param theme - The selected color mode, pressed in the Color mode group.
 * @returns A detached `div` holding the page.
 *
 * @remarks
 * The Stylesheets and Color mode groups come from `createChoices`, and the status line reads
 * `describeState(face, theme)`. The contents region renders its navigation twice: a flowing copy
 * below the `lg` breakpoint, and a sticky copy that scrolls within the viewport height from it, so
 * only one copy renders at any width.
 *
 * @example
 * ```ts
 * const page = createShell(document, 'bootstrap', 'light')
 * page.querySelector('[role="status"]')?.textContent // 'Bootstrap only, light color mode'
 * ```
 */
export function createShell(document: Document, face: Face, theme: Theme): HTMLElement {
	const page = buildElement(document, 'div')
	const skip = buildElement(
		document,
		'a',
		'visually-hidden-focusable d-inline-block p-2',
		'Skip to content',
	)
	skip.href = '#content'

	const header = buildElement(document, 'header', 'border-bottom bg-body-tertiary')
	const bar = buildElement(
		document,
		'div',
		'container-xxl d-flex flex-wrap align-items-center gap-3 py-3',
	)
	const brand = buildElement(document, 'div', 'me-auto')
	const title = buildElement(document, 'h1', 'h4 mb-0 d-flex align-items-center gap-2')
	title.append(createIcon(document, 'box-seam'), 'Veneer')
	brand.append(
		title,
		buildElement(document, 'p', 'small text-body-secondary mb-0', 'Bootstrap 5.3.8 on Veneer CSS'),
	)
	const controls = buildElement(document, 'div', 'd-flex flex-wrap align-items-center gap-3')
	const status = buildElement(
		document,
		'p',
		'small text-body-secondary mb-0',
		describeState(face, theme),
	)
	status.setAttribute('role', 'status')
	status.setAttribute('aria-label', 'Showcase state')
	controls.append(
		createChoices(document, 'Stylesheets', FACES, face),
		createChoices(document, 'Color mode', THEMES, theme),
		status,
	)
	bar.append(brand, controls)
	header.append(bar)

	const body = buildElement(document, 'div', 'container-xxl px-4 py-5')
	const row = buildElement(document, 'div', 'row g-5')
	const contents = buildElement(document, 'section', 'col-lg-3')
	contents.setAttribute('aria-label', 'Contents')
	const flowing = buildElement(document, 'div', 'd-lg-none')
	flowing.append(createContents(document, GROUPS, SECTIONS))
	const sticky = buildElement(
		document,
		'div',
		'd-none d-lg-block sticky-lg-top vh-100 overflow-y-auto py-3',
	)
	sticky.append(createContents(document, GROUPS, SECTIONS))
	contents.append(flowing, sticky)

	const main = buildElement(document, 'main', 'col-lg-9')
	main.id = 'content'
	main.tabIndex = -1
	const families = collectFamilies(collectNames(CLASS_NAMES.bootstrap), OWNERSHIP)
	for (const group of GROUPS) {
		const members = SECTIONS.filter((section) => section.group === group.id)
		if (members.length === 0) continue
		const heading = buildElement(
			document,
			'h2',
			main.childElementCount === 0
				? 'h3 mb-4 pb-2 border-bottom'
				: 'h3 mt-5 pt-4 mb-4 pb-2 border-bottom',
			group.title,
		)
		heading.id = `group-${group.id}`
		main.append(heading, ...members.map((section) => createSection(document, section, families)))
	}
	row.append(contents, main)
	body.append(row)
	page.append(skip, header, body)
	return page
}
