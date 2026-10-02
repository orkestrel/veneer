import type { JourneyVariant, StateScenario } from '@orkestrel/test'
import type { Face, Showcase, Theme } from '@app/browser'
import { requireValue, waitForText } from '@orkestrel/test'
import {
	clickAccessible,
	matchesColor,
	readPerception,
	readStates,
	readStyle,
	resolveRendered,
	waitForAnimations,
	waitForFrame,
	waitForState,
} from '@orkestrel/test/browser'
import { page } from 'vitest/browser'
import { readLonghands } from './setupStyles.js'

declare module 'vitest' {
	interface ProvidedContext {
		readonly variant: string
		readonly variants: readonly JourneyVariant[]
		readonly capture: boolean
	}
}

/**
 * Describes one resolved value the showcase's Tailwind specimens read under each stylesheet set.
 *
 * @remarks
 * `specimen` is the caption title that names the specimen figure. `subject` selects the element
 * inside that figure the reading is taken on, because an element inside an inert preview is a styled
 * box a person never reaches by role. `values` holds the expected value per stylesheet set, and
 * `narrow` replaces it below the Tailwind `md` breakpoint where the value depends on the viewport.
 */
export interface TailwindReading {
	readonly specimen: string
	readonly subject: string
	readonly property: string
	readonly values: Readonly<Record<Face, string>>
	readonly narrow?: Readonly<Record<Face, string>>
}

/**
 * Holds the visible label of the Stylesheets button that selects each stylesheet set.
 *
 * @example
 * ```ts
 * FACE_LABELS.tailwindcss // 'Bootstrap with Tailwind'
 * ```
 */
export const FACE_LABELS: Readonly<Record<Face, string>> = Object.freeze({
	bootstrap: 'Bootstrap only',
	tailwindcss: 'Bootstrap with Tailwind',
})

/**
 * Holds the visible label of the Color mode button that selects each color mode.
 *
 * @example
 * ```ts
 * THEME_LABELS.dark // 'Dark'
 * ```
 */
export const THEME_LABELS: Readonly<Record<Theme, string>> = Object.freeze({
	light: 'Light',
	dark: 'Dark',
})

/**
 * Holds the body background Bootstrap 5.3.8 paints in each color mode.
 *
 * @example
 * ```ts
 * matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.dark)
 * ```
 */
export const BODY_BACKGROUNDS: Readonly<Record<Theme, string>> = Object.freeze({
	light: '#fff',
	dark: '#212529',
})

/**
 * Holds the narrowest viewport width, in pixels, at which Tailwind's `md` variant applies.
 *
 * @example
 * ```ts
 * 390 < TAILWIND_MEDIUM // true
 * ```
 */
export const TAILWIND_MEDIUM = 768

/**
 * Lists the values the Bootstrap with Tailwind section reads under each stylesheet set.
 *
 * @remarks
 * Each row restates what its specimen's caption claims, so a reading that departs from the caption
 * fails. The rows cover Tailwind spacing on a Bootstrap component, Bootstrap spacing keeping its
 * scale, the collapse and container classes both systems name, an important Bootstrap radius
 * against Tailwind's, a Tailwind display utility, a responsive and an arbitrary-value variant, the
 * preflight reverts on a bare image and list, and the named `hidden` attribute departure.
 *
 * @example
 * ```ts
 * TAILWIND_READINGS[0]?.values.tailwindcss // '32px'
 * ```
 */
export const TAILWIND_READINGS: readonly TailwindReading[] = Object.freeze([
	Object.freeze({
		specimen: 'Tailwind padding on a Bootstrap button',
		subject: 'button',
		property: 'padding-left',
		values: Object.freeze({ bootstrap: '12px', tailwindcss: '32px' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap spacing keeps its scale',
		subject: '.mt-3',
		property: 'margin-top',
		values: Object.freeze({ bootstrap: '16px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap spacing keeps its scale',
		subject: '.gap-4',
		property: 'column-gap',
		values: Object.freeze({ bootstrap: '24px', tailwindcss: '24px' }),
	}),
	Object.freeze({
		specimen: 'Collapse stays visible',
		subject: '.collapse',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', tailwindcss: 'block' }),
	}),
	Object.freeze({
		specimen: 'Collapse stays visible',
		subject: '.collapse',
		property: 'visibility',
		values: Object.freeze({ bootstrap: 'visible', tailwindcss: 'visible' }),
	}),
	Object.freeze({
		specimen: "Container keeps Bootstrap's widths",
		subject: '.container',
		property: 'padding-left',
		values: Object.freeze({ bootstrap: '12px', tailwindcss: '12px' }),
	}),
	Object.freeze({
		specimen: "Container keeps Bootstrap's widths",
		subject: '.container',
		property: 'max-width',
		values: Object.freeze({ bootstrap: '1140px', tailwindcss: '1140px' }),
		narrow: Object.freeze({ bootstrap: 'none', tailwindcss: 'none' }),
	}),
	Object.freeze({
		specimen: 'Pill radius beside rounded-full',
		subject: 'button',
		property: 'border-top-left-radius',
		values: Object.freeze({ bootstrap: '800px', tailwindcss: '800px' }),
	}),
	Object.freeze({
		specimen: 'Tailwind grid in a card body',
		subject: '.grid',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', tailwindcss: 'grid' }),
	}),
	Object.freeze({
		specimen: 'Tailwind variant at the md breakpoint',
		subject: '.md\\:flex',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', tailwindcss: 'flex' }),
		narrow: Object.freeze({ bootstrap: 'block', tailwindcss: 'block' }),
	}),
	Object.freeze({
		specimen: 'Arbitrary margin value',
		subject: '.mt-\\[1rem\\]',
		property: 'margin-top',
		values: Object.freeze({ bootstrap: '0px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: 'Bare image and list',
		subject: 'img',
		property: 'display',
		values: Object.freeze({ bootstrap: 'inline', tailwindcss: 'inline' }),
	}),
	Object.freeze({
		specimen: 'Bare image and list',
		subject: 'ul',
		property: 'list-style-type',
		values: Object.freeze({ bootstrap: 'disc', tailwindcss: 'disc' }),
	}),
	Object.freeze({
		specimen: 'Hidden attribute with a display utility',
		subject: '[hidden]',
		property: 'display',
		values: Object.freeze({ bootstrap: 'flex', tailwindcss: 'none' }),
	}),
])

/**
 * Lists specimen controls, by role and accessible name, that the showcase renders inside an inert
 * preview.
 *
 * @remarks
 * Each row names a control class the engine will drive: a button, a text field, a checkbox, a
 * radio, a select, a tab, and a link. A person sees each one and reaches none of them.
 *
 * @example
 * ```ts
 * WITHHELD_CONTROLS[0] // ['button', 'Primary']
 * ```
 */
export const WITHHELD_CONTROLS: ReadonlyArray<readonly [string, string]> = Object.freeze([
	Object.freeze<readonly [string, string]>(['button', 'Primary']),
	Object.freeze<readonly [string, string]>(['textbox', 'Email address']),
	Object.freeze<readonly [string, string]>(['checkbox', 'Insure the shipment']),
	Object.freeze<readonly [string, string]>(['radio', 'Express, next day']),
	Object.freeze<readonly [string, string]>(['combobox', 'Destination port']),
	Object.freeze<readonly [string, string]>(['tab', 'History']),
	Object.freeze<readonly [string, string]>(['link', 'View the consolidation']),
])

/**
 * Collects one text element of each kind the showcase sets in secondary or emphasized color.
 *
 * @returns The page heading, the lead of the Containers section, the caption title of the first
 * Containers specimen, and the Containers link of the rendered contents copy.
 * @throws Thrown when any of them does not render.
 *
 * @remarks
 * A section lead and a caption title carry no role a person reaches, so each is selected inside the
 * section region and the figure that the role engine resolves.
 *
 * @example
 * ```ts
 * collectContrastSubjects().map((element) => readContrast(element))
 * ```
 */
export function collectContrastSubjects(): readonly Element[] {
	const region = page.getByRole('region', { name: 'Containers', exact: true }).element()
	const figure = requireValue(region.querySelector('figure'), 'Containers holds no specimen')
	return Object.freeze([
		page.getByRole('heading', { level: 1 }).element(),
		requireValue(region.querySelector(':scope > p'), 'Containers carries no lead'),
		requireValue(figure.querySelector('figcaption > span'), 'The specimen carries no title'),
		resolveRendered('link', 'Containers'),
	])
}

// A second mount would put every control on the page twice, so each build takes the last one out.
let mounted: Showcase | undefined

/**
 * Mounts a fresh showcase page through the application's own entity, replacing an earlier mount.
 *
 * @returns The started showcase, under the Bootstrap face and the light color mode.
 *
 * @remarks
 * The application is imported dynamically, so a project that loads this module as a setup file and
 * never builds the showcase never loads the application either.
 *
 * @example
 * ```ts
 * const showcase = await buildShowcase()
 * document.title // 'Veneer showcase'
 * showcase.destroy()
 * ```
 */
export async function buildShowcase(): Promise<Showcase> {
	const { Showcase } = await import('@app/browser')
	mounted?.destroy()
	const showcase = new Showcase(document)
	showcase.start()
	mounted = showcase
	return showcase
}

/**
 * Destroys the showcase the last `buildShowcase` call mounted, and does nothing when none is mounted.
 *
 * @example
 * ```ts
 * afterEach(destroyShowcase)
 * ```
 */
export function destroyShowcase(): void {
	mounted?.destroy()
	mounted = undefined
}

/**
 * Reads whether the one reachable button carrying a label announces itself pressed.
 *
 * @param label - The button's exact accessible name.
 * @returns True if the button announces `aria-pressed="true"`; false otherwise.
 * @throws Thrown when no reachable button, or more than one, carries the label.
 *
 * @example
 * ```ts
 * readPressed('Light') // true
 * ```
 */
export function readPressed(label: string): boolean {
	return readStates(resolveRendered('button', label)).includes('pressed=true')
}

/**
 * Reads the stylesheet set the Stylesheets buttons announce as selected.
 *
 * @returns The face whose button announces itself pressed.
 * @throws Thrown when both buttons, or neither, announce themselves pressed.
 *
 * @example
 * ```ts
 * readFace() // 'bootstrap'
 * ```
 */
export function readFace(): Face {
	const bootstrap = readPressed(FACE_LABELS.bootstrap)
	if (bootstrap === readPressed(FACE_LABELS.tailwindcss)) {
		throw new Error(`The Stylesheets buttons announce ${bootstrap ? 'both' : 'neither'} as pressed`)
	}
	return bootstrap ? 'bootstrap' : 'tailwindcss'
}

/**
 * Reads the color mode the Color mode buttons announce as selected.
 *
 * @returns The theme whose button announces itself pressed.
 * @throws Thrown when both buttons, or neither, announce themselves pressed.
 *
 * @example
 * ```ts
 * readTheme() // 'light'
 * ```
 */
export function readTheme(): Theme {
	const light = readPressed(THEME_LABELS.light)
	if (light === readPressed(THEME_LABELS.dark)) {
		throw new Error(`The Color mode buttons announce ${light ? 'both' : 'neither'} as pressed`)
	}
	return light ? 'light' : 'dark'
}

/**
 * Parses the color mode a theme or a journey variant name selects.
 *
 * @param name - A theme, or a variant name whose first hyphen-separated segment is a theme.
 * @returns The theme, or `undefined` when the first segment names none.
 *
 * @example
 * ```ts
 * parseTheme('dark-390') // 'dark'
 * parseTheme('desktop') // undefined
 * ```
 */
export function parseTheme(name: string): Theme | undefined {
	const [segment] = name.split('-')
	return segment === 'light' || segment === 'dark' ? segment : undefined
}

/**
 * Waits until no finite animation or transition runs anywhere in the document body.
 *
 * @returns A promise resolving after one frame and the settled paint.
 *
 * @example
 * ```ts
 * await clickAccessible('button', 'Dark')
 * await waitForPaint()
 * ```
 */
export async function waitForPaint(): Promise<void> {
	await waitForFrame()
	await waitForAnimations(document.body)
}

/**
 * Selects a stylesheet set through its Stylesheets button and waits for the settled paint.
 *
 * @param face - The stylesheet set to select.
 * @returns A promise resolving after the button announces itself pressed and the paint settles.
 * @throws Thrown when the button is not reachable or never announces itself pressed.
 *
 * @example
 * ```ts
 * await applyFace('tailwindcss')
 * ```
 */
export async function applyFace(face: Face): Promise<void> {
	await clickAccessible('button', FACE_LABELS[face])
	await waitForState('button', FACE_LABELS[face], 'pressed=true')
	await waitForPaint()
}

/**
 * Selects a color mode through its Color mode button and waits for the settled paint.
 *
 * @param name - A theme, or a journey variant name such as `dark-390` that opens with one.
 * @returns A promise resolving after the button announces itself pressed and the paint settles.
 * @throws Thrown when the name selects no theme, or the button is unreachable or never pressed.
 *
 * @example
 * ```ts
 * await applyTheme(inject('variant'))
 * ```
 */
export async function applyTheme(name: string): Promise<void> {
	const theme = parseTheme(name)
	if (theme === undefined) throw new Error(`The name ${name} selects no color mode`)
	await clickAccessible('button', THEME_LABELS[theme])
	await waitForState('button', THEME_LABELS[theme], 'pressed=true')
	await waitForPaint()
}

/**
 * Resolves the one specimen figure a caption title names.
 *
 * @param title - The specimen's exact caption title, which is the figure's accessible name.
 * @returns The `figure` element.
 * @throws Thrown when no figure, or more than one, carries the title.
 *
 * @example
 * ```ts
 * resolveSpecimen('Collapse stays visible').localName // 'figure'
 * ```
 */
export function resolveSpecimen(title: string): HTMLElement {
	const figures = page.getByRole('figure', { name: title, exact: true }).elements()
	if (figures.length !== 1) {
		throw new Error(`Specimen "${title}" names ${figures.length} figures`)
	}
	const [figure] = figures
	if (!(figure instanceof HTMLElement)) throw new Error(`Specimen "${title}" is not an HTML figure`)
	return figure
}

/**
 * Resolves the value one Tailwind reading expects under a stylesheet set at a viewport width.
 *
 * @param reading - The reading.
 * @param face - The selected stylesheet set.
 * @param width - The viewport width in pixels.
 * @returns The `narrow` value below `TAILWIND_MEDIUM` where the reading declares one, and the
 * `values` entry otherwise.
 *
 * @example
 * ```ts
 * resolveExpectation(reading, 'tailwindcss', 390)
 * ```
 */
export function resolveExpectation(reading: TailwindReading, face: Face, width: number): string {
	const values = width < TAILWIND_MEDIUM ? (reading.narrow ?? reading.values) : reading.values
	return values[face]
}

/**
 * Reads the resolved value one Tailwind reading names from the mounted specimen.
 *
 * @param reading - The reading.
 * @returns The browser's resolved value of the reading's property on its subject.
 * @throws Thrown when the specimen does not resolve or holds no subject.
 *
 * @example
 * ```ts
 * readTailwind(TAILWIND_READINGS[0]) // '12px' under the Bootstrap face
 * ```
 */
export function readTailwind(reading: TailwindReading): string {
	const subject = requireValue(
		resolveSpecimen(reading.specimen).querySelector(reading.subject),
		`Specimen "${reading.specimen}" holds no ${reading.subject}`,
	)
	return readStyle(subject, reading.property)
}

/**
 * Names the blocks holding an image whose `height` attribute the recipe drops.
 *
 * @remarks
 * Under the recipe, an `img` carrying a `height` attribute beside a width rule renders at its
 * intrinsic aspect ratio: the recipe's `height: revert` rolls the cascade back to the user origin,
 * past the attribute's presentational hint. These blocks depart in size and position alone.
 *
 * @example
 * ```ts
 * IMAGE_DEPARTURES.has('stretched-link') // true
 * ```
 */
export const IMAGE_DEPARTURES: ReadonlySet<string> = new Set(['object-fit', 'stretched-link'])

/**
 * Names the computed properties a box that changes height departs in.
 *
 * @example
 * ```ts
 * IMAGE_PROPERTIES.has('height') // true
 * ```
 */
export const IMAGE_PROPERTIES: ReadonlySet<string> = new Set([
	'box',
	'height',
	'block-size',
	'perspective-origin',
	'transform-origin',
])

/**
 * Lists words the interface never prints: the leaked JavaScript values a template can render.
 *
 * @example
 * ```ts
 * LEAKED_VALUES.test('Rotterdam, undefined') // true
 * ```
 */
export const LEAKED_VALUES = /\bundefined\b|\bNaN\b|\[object |\bnull\b/u

/**
 * Describes one value that differs between two surface readings.
 *
 * @remarks
 * `block` is the id of the top-level block the element sits in, and `element` names the element
 * inside it, with its pseudo-element where the value belongs to one. `property` is a computed
 * longhand or `box`. `before` and `after` are `undefined` where the element is absent from that
 * reading.
 */
export interface SurfaceDeparture {
	readonly block: string
	readonly element: string
	readonly property: string
	readonly before: string | undefined
	readonly after: string | undefined
}

/**
 * Collects the top-level blocks of the main region that precede the Bootstrap with Tailwind group.
 *
 * @returns The group headings and sections in page order.
 * @throws Thrown when the page renders no main region or no Bootstrap with Tailwind heading.
 *
 * @remarks
 * The population is the main region's direct children, a population that carries no single role,
 * so it is walked through the platform's child list. The Tailwind group is the one part of the page
 * meant to change between stylesheet sets, so the walk stops at its heading.
 *
 * @example
 * ```ts
 * collectBootstrapGroups()[0]?.id // 'group-layout'
 * ```
 */
export function collectBootstrapGroups(): readonly Element[] {
	const main = page.getByRole('main').element()
	const heading = page
		.getByRole('heading', { name: 'Bootstrap with Tailwind', exact: true, level: 2 })
		.element()
	const blocks = [...main.children]
	return Object.freeze(blocks.slice(0, blocks.indexOf(heading)))
}

/**
 * Collects the pseudo-elements of one element that generate a box.
 *
 * @param element - A mounted element.
 * @returns `::before` and `::after` where their `content` generates one, `::marker` on a list item,
 * `::placeholder` on a field showing placeholder text, and `::file-selector-button` on a file input.
 *
 * @example
 * ```ts
 * collectPseudos(render('li', '')) // ['::marker']
 * ```
 */
export function collectPseudos(element: Element): readonly string[] {
	const pseudos: string[] = []
	for (const pseudo of ['::before', '::after']) {
		const content = getComputedStyle(element, pseudo).content
		if (content !== 'none' && content !== 'normal') pseudos.push(pseudo)
	}
	if (getComputedStyle(element).display.includes('list-item')) pseudos.push('::marker')
	if (
		(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
		element.placeholder !== ''
	) {
		pseudos.push('::placeholder')
	}
	if (element instanceof HTMLInputElement && element.type === 'file') {
		pseudos.push('::file-selector-button')
	}
	return Object.freeze(pseudos)
}

/**
 * Reads the computed longhands and the block-relative box of every element in a set of blocks.
 *
 * @param blocks - The mounted top-level blocks, each carrying an id.
 * @returns One reading per block, keyed by the block's id. Each reading holds one entry for the
 * block, one per descendant in document order, and one per box-generating pseudo-element, keyed by
 * the descendant's position, tag, and nearest identified ancestor. Each entry lists `name: value`
 * lines, opening with the `box`.
 * @throws Thrown when a block carries no id or is detached.
 *
 * @remarks
 * The document is scrolled to its origin first. A block's box holds its size alone, and every
 * descendant's box is its position inside its block and its size, so a block that grows moves no
 * box in a later block and a departure stays in the block that causes it. A fixed-position element
 * whose containing block is the viewport, and its descendants, are placed against the viewport
 * instead, because the block does not contain them. An element that generates no box reads `box: none`. Every running animation in the
 * document is paused at its first frame for the reading and played again afterwards, because an
 * infinite animation reports a different frame on every read. Custom properties are left out, as
 * `readLonghands` leaves them out.
 *
 * @example
 * ```ts
 * readSurface(collectBootstrapGroups()).get('containers')?.size // the section's entry count
 * ```
 */
export function readSurface(
	blocks: readonly Element[],
): ReadonlyMap<string, ReadonlyMap<string, string>> {
	window.scrollTo(0, 0)
	const running = document.getAnimations().filter((animation) => animation.playState === 'running')
	for (const animation of running) {
		animation.pause()
		animation.currentTime = 0
	}
	try {
		const surface = new Map<string, ReadonlyMap<string, string>>()
		for (const block of blocks) {
			if (block.id === '') throw new Error(`A ${block.localName} block carries no id`)
			const origin = block.getBoundingClientRect()
			const reading = new Map<string, string>()
			const fixed = new Set<Element>()
			for (const [index, element] of [block, ...block.querySelectorAll('*')].entries()) {
				const owner = element.parentElement?.closest('[id]')?.id ?? block.id
				const key = `${index} ${element.localName} in #${owner}`
				const longhands = readLonghands(element)
				const parent = element.parentElement
				const viewport =
					longhands.get('position') === 'fixed' &&
					element instanceof HTMLElement &&
					element.offsetParent === null
				if (viewport || (parent !== null && fixed.has(parent))) fixed.add(element)
				const box = element.getBoundingClientRect()
				const position = fixed.has(element)
					? `${box.x} ${box.y} `
					: `${box.x - origin.x} ${box.y - origin.y} `
				const lines = [
					element.getClientRects().length === 0
						? 'box: none'
						: `box: ${element === block ? '' : position}${box.width} ${box.height}`,
				]
				for (const [name, value] of longhands) lines.push(`${name}: ${value}`)
				reading.set(key, lines.join('\n'))
				for (const pseudo of collectPseudos(element)) {
					reading.set(
						`${key}${pseudo}`,
						[...readLonghands(element, pseudo)]
							.map(([name, value]) => `${name}: ${value}`)
							.join('\n'),
					)
				}
			}
			surface.set(block.id, reading)
		}
		return surface
	} finally {
		for (const animation of running) animation.play()
	}
}

/**
 * Collects every value that differs between two surface readings.
 *
 * @param before - The earlier reading.
 * @param after - The later reading.
 * @returns One departure per property whose value differs, and one per entry present in one
 * reading alone, in the order of `before` and then the entries `after` adds. A departure for an
 * absent entry names the property as `box`.
 *
 * @example
 * ```ts
 * const before = new Map([['main', new Map([['0 div in #main', 'box: 10 20']])]])
 * const after = new Map([['main', new Map([['0 div in #main', 'box: 10 24']])]])
 * collectDepartures(before, after)[0]?.after // '10 24'
 * ```
 */
export function collectDepartures(
	before: ReadonlyMap<string, ReadonlyMap<string, string>>,
	after: ReadonlyMap<string, ReadonlyMap<string, string>>,
): readonly SurfaceDeparture[] {
	const departures: SurfaceDeparture[] = []
	for (const block of new Set([...before.keys(), ...after.keys()])) {
		const earlier = before.get(block) ?? new Map<string, string>()
		const later = after.get(block) ?? new Map<string, string>()
		for (const element of new Set([...earlier.keys(), ...later.keys()])) {
			const first = earlier.get(element)
			const second = later.get(element)
			if (first === second) continue
			if (first === undefined || second === undefined) {
				departures.push({ block, element, property: 'box', before: first, after: second })
				continue
			}
			const values = new Map(second.split('\n').map(splitLine))
			for (const [property, value] of first.split('\n').map(splitLine)) {
				const replaced = values.get(property)
				if (replaced !== value) {
					departures.push({ block, element, property, before: value, after: replaced })
				}
			}
		}
	}
	return Object.freeze(departures)
}

/**
 * Filters the departures the recipe's dropped image height does not account for.
 *
 * @param departures - The departures between the two stylesheet sets.
 * @returns Every departure outside an `IMAGE_DEPARTURES` block, and every departure inside one in a
 * property outside `IMAGE_PROPERTIES`, in their given order.
 *
 * @example
 * ```ts
 * filterUnexplained([{ block: 'object-fit', element: '3 img', property: 'height', before: '64px', after: '33px' }])
 * // []
 * ```
 */
export function filterUnexplained(
	departures: readonly SurfaceDeparture[],
): readonly SurfaceDeparture[] {
	return Object.freeze(
		departures.filter(
			({ block, property }) => !IMAGE_DEPARTURES.has(block) || !IMAGE_PROPERTIES.has(property),
		),
	)
}

// Splits one `name: value` line of a surface entry at its first separator.
function splitLine(line: string): readonly [string, string] {
	const separator = line.indexOf(': ')
	return [line.slice(0, separator), line.slice(separator + 2)]
}

// Puts the showcase under the arranged stylesheet set; a person reaches it by one button press.
async function arrangeFace(_showcase: Showcase, face: Face): Promise<void> {
	if (readFace() !== face) await applyFace(face)
}

// Presses the Stylesheets button the event names, whatever the showcase already shows.
async function actOnFace(_showcase: Showcase, face: Face): Promise<void> {
	await clickAccessible('button', FACE_LABELS[face])
}

// Reads the pressed pair, the status sentence, and a resolved padding the selected sheets decide.
async function assertFace(_showcase: Showcase, face: Face): Promise<void> {
	const other: Face = face === 'bootstrap' ? 'tailwindcss' : 'bootstrap'
	await waitForState('button', FACE_LABELS[face], 'pressed=true')
	await waitForState('button', FACE_LABELS[other], 'pressed=false')
	await waitForText(
		'the status names the selected stylesheet set',
		() => readPerception('Showcase state'),
		`${FACE_LABELS[face]}, ${readTheme()} color mode`,
		{ exact: true },
	)
	await waitForPaint()
	const witness = requireValue(TAILWIND_READINGS[0])
	const value = readTailwind(witness)
	if (value !== witness.values[face]) {
		throw new Error(`${witness.specimen} reads ${value} where ${witness.values[face]} is expected`)
	}
}

// Puts the showcase under the arranged color mode; a person reaches it by one button press.
async function arrangeTheme(_showcase: Showcase, theme: Theme): Promise<void> {
	if (readTheme() !== theme) await applyTheme(theme)
}

// Presses the Color mode button the event names, whatever the showcase already shows.
async function actOnTheme(_showcase: Showcase, theme: Theme): Promise<void> {
	await clickAccessible('button', THEME_LABELS[theme])
}

// Reads the pressed pair, the status sentence, and the body background the color mode paints.
async function assertTheme(_showcase: Showcase, theme: Theme): Promise<void> {
	const other: Theme = theme === 'light' ? 'dark' : 'light'
	await waitForState('button', THEME_LABELS[theme], 'pressed=true')
	await waitForState('button', THEME_LABELS[other], 'pressed=false')
	await waitForText(
		'the status names the selected color mode',
		() => readPerception('Showcase state'),
		`${FACE_LABELS[readFace()]}, ${theme} color mode`,
		{ exact: true },
	)
	await waitForPaint()
	const background = readStyle(document.body, 'background-color')
	if (!matchesColor(background, BODY_BACKGROUNDS[theme])) {
		throw new Error(`The body paints ${background} where ${BODY_BACKGROUNDS[theme]} is expected`)
	}
}

/**
 * Lists the stylesheet-set transitions the Stylesheets buttons drive, one per button per face.
 *
 * @remarks
 * The event is the stylesheet set a pressed button selects, which is the value the showcase reads
 * from that button. Each row is named for the button it presses, and the two rows pressing the
 * already selected button leave the face where they found it.
 *
 * @example
 * ```ts
 * await executeScenarios(FACE_SCENARIOS, buildShowcase)
 * ```
 */
export const FACE_SCENARIOS: ReadonlyArray<StateScenario<Face, Face, Showcase>> = Object.freeze([
	Object.freeze({
		transition: Object.freeze({
			name: 'bootstrap becomes tailwindcss through the Bootstrap with Tailwind button',
			from: 'bootstrap',
			event: 'tailwindcss',
			to: 'tailwindcss',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'bootstrap stays bootstrap through the Bootstrap only button',
			from: 'bootstrap',
			event: 'bootstrap',
			to: 'bootstrap',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'tailwindcss becomes bootstrap through the Bootstrap only button',
			from: 'tailwindcss',
			event: 'bootstrap',
			to: 'bootstrap',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'tailwindcss stays tailwindcss through the Bootstrap with Tailwind button',
			from: 'tailwindcss',
			event: 'tailwindcss',
			to: 'tailwindcss',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
])

/**
 * Lists the color-mode transitions the Color mode buttons drive, one per button per theme.
 *
 * @remarks
 * The event is the color mode a pressed button selects, which is the value the showcase reads from
 * that button. Each row is named for the button it presses, and the two rows pressing the already
 * selected button leave the theme where they found it.
 *
 * @example
 * ```ts
 * await executeScenarios(THEME_SCENARIOS, buildShowcase)
 * ```
 */
export const THEME_SCENARIOS: ReadonlyArray<StateScenario<Theme, Theme, Showcase>> = Object.freeze([
	Object.freeze({
		transition: Object.freeze({
			name: 'light becomes dark through the Dark button',
			from: 'light',
			event: 'dark',
			to: 'dark',
		}),
		arrange: arrangeTheme,
		act: actOnTheme,
		assert: assertTheme,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'light stays light through the Light button',
			from: 'light',
			event: 'light',
			to: 'light',
		}),
		arrange: arrangeTheme,
		act: actOnTheme,
		assert: assertTheme,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'dark becomes light through the Light button',
			from: 'dark',
			event: 'light',
			to: 'light',
		}),
		arrange: arrangeTheme,
		act: actOnTheme,
		assert: assertTheme,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'dark stays dark through the Dark button',
			from: 'dark',
			event: 'dark',
			to: 'dark',
		}),
		arrange: arrangeTheme,
		act: actOnTheme,
		assert: assertTheme,
	}),
])
