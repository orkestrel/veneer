import type {
	ComponentInterface,
	PluginInput,
	PluginInteraction,
	ComponentContext,
	FloatingPlacement,
	PlacementOptions,
} from '../src/browser/types.js'
import type { JourneyVariant, StateScenario } from '@orkestrel/test'
import type { Choice, Face, Showcase, Theme } from '@app/browser'
import type { EngineDeparture } from './setup.js'
import { createDepartureFamilies, matchesDepartureProof } from './setup.js'
import { isObject } from '@orkestrel/contract'
import {
	createRecorder,
	requireValue,
	waitForCondition,
	waitForDelay,
	waitForEvent,
	waitForText,
} from '@orkestrel/test'
import {
	FOCUSABLE_SELECTOR,
	build,
	clickAccessible,
	createPointerEvent,
	isReachable,
	isRendered,
	matchesColor,
	pressKeys,
	readName,
	readPerception,
	readRole,
	readStates,
	readStyle,
	render,
	resolveRendered,
	waitForAnimations,
	waitForFrame,
	waitForState,
} from '@orkestrel/test/browser'
import { page, userEvent } from 'vitest/browser'
import { TestRunner } from 'vitest'
import bundleURL from 'bootstrap/dist/js/bootstrap.bundle.js?url'
import sheetURL from 'bootstrap/dist/css/bootstrap.css?url'
import preflight from '../node_modules/tailwindcss/preflight.css?raw'
import { buildPlugin, resolveDropdownOptions, resolveTipOptions } from '../src/browser/helpers.js'
import { parseInput, parseTipInput } from '../src/browser/parsers.js'
import { Placement } from '../src/browser/Placement.js'
import {
	Alert,
	Button,
	Carousel,
	Collapse,
	Dropdown,
	Modal,
	Offcanvas,
	Scrollspy,
	Tab,
	Toast,
	Tip,
	Registry,
	createAlertPlugin,
	createButtonPlugin,
	createCarouselPlugin,
	createCollapsePlugin,
	createDropdownPlugin,
	createModalPlugin,
	createOffcanvasPlugin,
	createScrollspyPlugin,
	createTabPlugin,
	createToastPlugin,
	createTooltipPlugin,
	createPopoverPlugin,
	createEngine,
} from '../src/browser/index.js'
import { collectPreflightPseudos, readLonghands } from './setupStyles.js'

/** Records update requests while executing the real placement lifetime. */
export class PlacementRecorder extends Placement {
	readonly requests = createRecorder<readonly []>()
	/** Records each trigger, including callbacks reaching an already destroyed lifetime. */
	override update(): void {
		// The base constructor requests its first frame before this recorder initializes.
		this.requests?.handler()
		super.update()
	}
}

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
 * inside that figure the reading is taken on, because most subjects are styled boxes that carry no
 * role a person reaches them by. `values` holds the expected value per stylesheet set, and
 * `narrow` replaces it below the Tailwind `md` breakpoint where the value depends on the viewport.
 * `unexcluded` reads the compile without the Veneer import beside the Bootstrap sheet.
 */
export interface TailwindReading {
	readonly specimen: string
	readonly subject: string
	readonly property: string
	readonly values: Readonly<Record<Face | 'unexcluded', string>>
	readonly narrow?: Readonly<Record<Face | 'unexcluded', string>>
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
		values: Object.freeze({ bootstrap: '12px', tailwindcss: '32px', unexcluded: '32px' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap spacing keeps its scale',
		subject: '.mt-3',
		property: 'margin-top',
		values: Object.freeze({ bootstrap: '16px', tailwindcss: '16px', unexcluded: '16px' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap spacing keeps its scale',
		subject: '.gap-4',
		property: 'column-gap',
		values: Object.freeze({ bootstrap: '24px', tailwindcss: '24px', unexcluded: '24px' }),
	}),
	Object.freeze({
		specimen: 'Collapse stays visible',
		subject: '.collapse',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', tailwindcss: 'block', unexcluded: 'block' }),
	}),
	Object.freeze({
		specimen: 'Collapse stays visible',
		subject: '.collapse',
		property: 'visibility',
		values: Object.freeze({ bootstrap: 'visible', tailwindcss: 'visible', unexcluded: 'collapse' }),
	}),
	Object.freeze({
		specimen: "Container keeps Bootstrap's widths",
		subject: '.container',
		property: 'padding-left',
		values: Object.freeze({ bootstrap: '12px', tailwindcss: '12px', unexcluded: '12px' }),
	}),
	Object.freeze({
		specimen: "Container keeps Bootstrap's widths",
		subject: '.container',
		property: 'max-width',
		values: Object.freeze({ bootstrap: '1140px', tailwindcss: '1140px', unexcluded: '1280px' }),
		narrow: Object.freeze({ bootstrap: 'none', tailwindcss: 'none', unexcluded: 'none' }),
	}),
	Object.freeze({
		specimen: 'Pill radius beside rounded-full',
		subject: 'button',
		property: 'border-top-left-radius',
		values: Object.freeze({ bootstrap: '800px', tailwindcss: '800px', unexcluded: '800px' }),
	}),
	Object.freeze({
		specimen: 'Tailwind grid in a card body',
		subject: '.grid',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', tailwindcss: 'grid', unexcluded: 'grid' }),
	}),
	Object.freeze({
		specimen: 'Tailwind variant at the md breakpoint',
		subject: '.md\\:flex',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', tailwindcss: 'flex', unexcluded: 'flex' }),
		narrow: Object.freeze({ bootstrap: 'block', tailwindcss: 'block', unexcluded: 'block' }),
	}),
	Object.freeze({
		specimen: 'Arbitrary margin value',
		subject: '.mt-\\[1rem\\]',
		property: 'margin-top',
		values: Object.freeze({ bootstrap: '0px', tailwindcss: '16px', unexcluded: '16px' }),
	}),
	Object.freeze({
		specimen: 'Bare image and list',
		subject: 'img',
		property: 'display',
		values: Object.freeze({ bootstrap: 'inline', tailwindcss: 'inline', unexcluded: 'block' }),
	}),
	Object.freeze({
		specimen: 'Bare image and list',
		subject: 'ul',
		property: 'list-style-type',
		values: Object.freeze({ bootstrap: 'disc', tailwindcss: 'disc', unexcluded: 'none' }),
	}),
	Object.freeze({
		specimen: 'Hidden attribute with a display utility',
		subject: '[hidden]',
		property: 'display',
		values: Object.freeze({ bootstrap: 'flex', tailwindcss: 'none', unexcluded: 'none' }),
	}),
])

/**
 * Lists specimen controls, by role and accessible name, that the showcase renders and refuses.
 *
 * @remarks
 * Each row names a refusal the markup itself declares: a `disabled` button; a field, a select, and
 * a submit button inside a `fieldset[disabled]`; a link button carrying `aria-disabled="true"`; and
 * a link carrying `aria-disabled="true"` and `tabindex="-1"`. A person sees each one and reaches
 * none.
 *
 * @example
 * ```ts
 * REFUSED_CONTROLS[0] // ['button', 'Submit order']
 * ```
 */
export const REFUSED_CONTROLS: ReadonlyArray<readonly [string, string]> = Object.freeze([
	Object.freeze<readonly [string, string]>(['button', 'Submit order']),
	Object.freeze<readonly [string, string]>(['textbox', 'Ship name']),
	Object.freeze<readonly [string, string]>(['combobox', 'Berth']),
	Object.freeze<readonly [string, string]>(['button', 'Request a berth']),
	Object.freeze<readonly [string, string]>(['button', 'Open invoice']),
	Object.freeze<readonly [string, string]>(['link', 'Manifest LF-0412']),
])

/**
 * Lists the frozen-state specimen buttons, by section and accessible name, with the states each one
 * announces at rest.
 *
 * @remarks
 * Each button draws an engine state into its markup and carries no `data-bs-*` attribute, so a
 * press leaves its announced states where they were. A button inside a dialog drawn open in flow
 * announces none.
 *
 * @example
 * ```ts
 * FROZEN_CONTROLS[0] // ['Engine-set states', 'Expanded trigger', ['expanded']]
 * ```
 */
export const FROZEN_CONTROLS: ReadonlyArray<readonly [string, string, readonly string[]]> =
	Object.freeze([
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Engine-set states',
			'Expanded trigger',
			Object.freeze(['expanded']),
		]),
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Engine-set states',
			'Collapsed trigger',
			Object.freeze(['collapsed']),
		]),
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Engine-set states',
			'Order notes',
			Object.freeze(['expanded']),
		]),
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Modal',
			'Archive project',
			Object.freeze([]),
		]),
		Object.freeze<readonly [string, string, readonly string[]]>([
			'Modal',
			'Save and close',
			Object.freeze([]),
		]),
	])

/**
 * Counts the dialogs the accessibility tree presents, optionally only those one name names.
 *
 * @param name - The dialog's exact accessible name; every rendered dialog counts when it is
 * omitted.
 * @returns The number of rendered elements whose role is `dialog`, a hidden one left out.
 *
 * @example
 * ```ts
 * await clickAccessible('button', 'Open the archive dialog')
 * countDialogs('Archive the harbor project?') // 1 once the dialog shows
 * ```
 */
export function countDialogs(name?: string): number {
	const dialogs = page.getByRole('dialog', name === undefined ? {} : { name, exact: true })
	return dialogs.elements().length
}

/**
 * Collects the backdrops that cover the whole window rather than a specimen frame.
 *
 * @returns Every `.modal-backdrop` and `.offcanvas-backdrop` in the document that does not carry
 * `position-absolute`, in document order.
 *
 * @remarks
 * A backdrop carries no role, so it is selected by class. A frozen specimen holds its backdrop
 * inside its frame with `position-absolute`; the engine appends an open dialog's or panel's
 * backdrop to the body without it.
 *
 * @example
 * ```ts
 * collectOverlays() // [] on arrival
 * ```
 */
export function collectOverlays(): readonly Element[] {
	return Object.freeze([
		...document.querySelectorAll(
			'.modal-backdrop:not(.position-absolute), .offcanvas-backdrop:not(.position-absolute)',
		),
	])
}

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
 * Mounts the showcase at a journey's viewport and selects its theme through the header.
 * @param variant - The project's declared theme and viewport.
 * @returns The mounted showcase after its theme and paint settle.
 * @example
 * ```ts
 * await buildJourney({ name: 'dark-390', width: 390, height: 844 })
 * ```
 */
export async function buildJourney(variant: JourneyVariant): Promise<Showcase> {
	await page.viewport(variant.width, variant.height)
	const showcase = await buildShowcase()
	await applyTheme(variant.name)
	return showcase
}

/**
 * Reaches a role and name by reading each focused Tab stop without searching the document's roles.
 * @param role - The destination's accessible role.
 * @param name - The destination's exact accessible name.
 * @returns The reachable destination after forward Tab traversal.
 * @throws Thrown when focus is absent, a stop is hidden, or the Tab order ends or cycles without the destination.
 * @remarks
 * Unlike the published resolver-driven traversal, this walk reads only the element Tab reached.
 * It requires an already focused control and refuses every hidden stop along the route.
 * @example
 * ```ts
 * await traverseFocus('textbox', 'Email address')
 * ```
 */
export async function traverseFocus(role: string, name: string): Promise<HTMLElement> {
	const cap = document.querySelectorAll(FOCUSABLE_SELECTOR).length * 3 + 10
	const visited = new Set<Element>()
	const trail: string[] = []
	for (let attempt = 0; attempt < cap; attempt++) {
		await pressKeys('{Tab}')
		const focused = document.activeElement
		if (!(focused instanceof HTMLElement) || focused === document.body) break
		if (!isReachable(focused) || !isRendered(focused)) {
			throw new Error('Tab reached a hidden or disabled stop')
		}
		const reached = readName(focused)
		if (readRole(focused) === role && reached === name) return focused
		if (visited.has(focused)) break
		visited.add(focused)
		trail.push(`${readRole(focused)}:${reached}`)
	}
	throw new Error(`Tab never reached ${role} "${name}": ${trail.join(' > ')}`)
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
 * @param face - The selected stylesheet set or the unexcluded control compile.
 * @param width - The viewport width in pixels.
 * @returns The `narrow` value below `TAILWIND_MEDIUM` where the reading declares one, and the
 * `values` entry otherwise.
 *
 * @example
 * ```ts
 * resolveExpectation(reading, 'tailwindcss', 390)
 * ```
 */
export function resolveExpectation(
	reading: TailwindReading,
	face: Face | 'unexcluded',
	width: number,
): string {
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
 * Collects the blocks of the main region that precede the Bootstrap with Tailwind group.
 *
 * @returns The group headings and sections in page order.
 * @throws Thrown when the page renders no main region or no Bootstrap with Tailwind heading.
 *
 * @remarks
 * The population is the children of each group block the main region holds, a population that
 * carries no single role, so it is walked through the platform's child lists. The Tailwind group is
 * the one part of the page meant to change between stylesheet sets, so the walk stops at its
 * heading.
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
	const blocks = [...main.children].flatMap((group) => [...group.children])
	return Object.freeze(blocks.slice(0, blocks.indexOf(heading)))
}

/** Lists the candidate pseudo-elements named by the installed Tailwind preflight. */
export const PREFLIGHT_PSEUDOS: readonly string[] = Object.freeze(
	collectPreflightPseudos(preflight),
)

/**
 * Collects the readable preflight pseudo-elements one mounted element generates, plus list markers.
 *
 * @param element - A mounted element.
 * @returns Generated content, visible placeholders, file buttons, top-layer backdrops, and list markers.
 *
 * @example
 * ```ts
 * collectPseudos(render('li', '')) // ['::marker']
 * ```
 */
export function collectPseudos(element: Element): readonly string[] {
	const pseudos: string[] = []
	if (!element.isConnected || element.getClientRects().length === 0) return Object.freeze(pseudos)
	for (const pseudo of PREFLIGHT_PSEUDOS) {
		// Chromium aliases search-decoration computed styles to the input, even under a pseudo-only rule.
		if (pseudo === '::-webkit-search-decoration') continue
		if (pseudo === '::before' || pseudo === '::after') {
			const style = getComputedStyle(element, pseudo)
			if (style.content !== 'none' && style.content !== 'normal' && style.display !== 'none') {
				pseudos.push(pseudo)
			}
		} else if (pseudo === '::placeholder' && element.matches(':placeholder-shown')) {
			pseudos.push(pseudo)
		} else if (
			pseudo === '::file-selector-button' &&
			element instanceof HTMLInputElement &&
			element.type === 'file'
		) {
			pseudos.push(pseudo)
		} else if (pseudo === '::backdrop' && element.matches(':modal, :popover-open')) {
			pseudos.push(pseudo)
		}
	}
	if (getComputedStyle(element).display.includes('list-item')) pseudos.push('::marker')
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

/** Names a stylesheet set and color mode selected together in the showcase header. */
export type ShowcaseSelection = `${Face}:${Theme}`

/**
 * Reads both axes from the pressed header buttons.
 * @returns The selected stylesheet set and color mode.
 * @example
 * ```ts
 * readSelection() // 'bootstrap:light' on arrival
 * ```
 */
export function readSelection(): ShowcaseSelection {
	return `${readFace()}:${readTheme()}`
}

// Both buttons are pressed even when one axis already holds its destination.
async function applySelection(_showcase: Showcase, selection: ShowcaseSelection): Promise<void> {
	await applyFace(selection.startsWith('bootstrap:') ? 'bootstrap' : 'tailwindcss')
	await applyTheme(selection.endsWith(':light') ? 'light' : 'dark')
}

// Each axis must preserve the other axis's announced state and resolved witness.
async function assertSelection(showcase: Showcase, selection: ShowcaseSelection): Promise<void> {
	await assertFace(showcase, selection.startsWith('bootstrap:') ? 'bootstrap' : 'tailwindcss')
	await assertTheme(showcase, selection.endsWith(':light') ? 'light' : 'dark')
}

/**
 * Builds the face and theme cross-product, each pair reached from the opposite pair through both
 * buttons.
 * @remarks The caller passes the application's lists because a published-source test imports this
 * module, and the environment boundary refuses an application value on that graph.
 * @param faces - The stylesheet sets in button order.
 * @param themes - The color modes in button order.
 * @returns One scenario per pair, faces outermost.
 * @example
 * ```ts
 * buildPairScenarios(FACES, THEMES)[0]?.transition.to // 'bootstrap:light'
 * ```
 */
export function buildPairScenarios(
	faces: ReadonlyArray<Choice<Face>>,
	themes: ReadonlyArray<Choice<Theme>>,
): ReadonlyArray<StateScenario<ShowcaseSelection, ShowcaseSelection, Showcase>> {
	return Object.freeze(
		faces.flatMap(({ value: face }) =>
			themes.map(({ value: theme }) =>
				Object.freeze<StateScenario<ShowcaseSelection, ShowcaseSelection, Showcase>>({
					transition: Object.freeze({
						name: `${face} and ${theme} through both header buttons`,
						from: `${face === 'bootstrap' ? 'tailwindcss' : 'bootstrap'}:${theme === 'light' ? 'dark' : 'light'}`,
						event: `${face}:${theme}`,
						to: `${face}:${theme}`,
					}),
					arrange: applySelection,
					act: applySelection,
					assert: assertSelection,
				}),
			),
		),
	)
}

/** Builds an offcanvas opener, a body-level modal, and an outside focus target.
 * @returns Detached overlay fixture and identical oracle markup.
 */
export function buildOverlayHolds() {
	const element = render(
		'<section id="hold-overlays"><button id="hold-outside">Outside</button><div id="hold-offcanvas" class="offcanvas offcanvas-start" tabindex="-1"><button id="hold-opener">Open modal</button></div><div id="hold-modal" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button id="hold-inside">Inside modal</button></div></div><style>.offcanvas,.modal,.modal-dialog,.offcanvas-backdrop,.modal-backdrop { transition: none !important }</style></section>',
	)
	return { element, markup: element.outerHTML }
}

/** Reads settled focus, live trapping, and body lock writes while overlays overlap.
 * @param root - Connected overlay fixture.
 * @param execute - Real overlay method driver.
 * @param reverse - If true, closes the modal first; if false, closes the offcanvas first.
 * @returns Checkpoints for the openings and both releases.
 */
export async function readOverlayHolds(
	root: HTMLElement,
	execute: (family: 'offcanvas' | 'modal', method: 'show' | 'hide') => void,
	reverse: boolean,
): Promise<readonly TranscriptCheckpoint[]> {
	const document = root.ownerDocument
	const checkpoints: TranscriptCheckpoint[] = []
	for (const [family, method] of [
		['offcanvas', 'show'],
		['modal', 'show'],
		[reverse ? 'modal' : 'offcanvas', 'hide'],
		[reverse ? 'offcanvas' : 'modal', 'hide'],
	] as const) {
		const host = requireValue(root.querySelector<HTMLElement>(`#hold-${family}`))
		const event = `${method === 'show' ? 'shown' : 'hidden'}.bs.${family}`
		const records: MutationRecord[] = []
		const recorder = new MutationObserver((writes) => records.push(...writes))
		recorder.observe(document.body, {
			attributes: true,
			attributeFilter: ['style', 'data-bs-overflow', 'data-bs-padding-right'],
		})
		try {
			if (family === 'modal' && method === 'show')
				requireValue(root.querySelector<HTMLElement>('#hold-opener')).focus()
			await waitForEvent<readonly [Event]>((listener) => {
				host.addEventListener(event, listener, { once: true })
				execute(family, method)
				return () => host.removeEventListener(event, listener)
			}, event)
			records.push(...recorder.takeRecords())
			const focus = document.activeElement?.id ?? ''
			requireValue(root.querySelector<HTMLElement>('#hold-outside')).focus()
			checkpoints.push({
				label: `trap-owner:${reverse ? 'modal-first' : 'offcanvas-first'}:${family}:${method}`,
				readings: [
					{ path: '$', property: 'focus', value: focus },
					{ path: '$', property: 'trap', value: document.activeElement?.id ?? '' },
					{ path: 'body', property: 'overflow', value: document.body.style.overflow },
					{
						path: 'body',
						property: 'saved',
						value: document.body.getAttribute('data-bs-overflow') ?? undefined,
					},
					{
						path: 'body',
						property: 'writes',
						value: JSON.stringify(records.map((record) => record.attributeName)),
					},
				],
			})
		} finally {
			recorder.disconnect()
		}
	}
	return checkpoints
}

/** Configures an isolated Bootstrap realm and its plugin driver. */
export interface OracleOptions {
	readonly markup: string
	readonly plugin: string
	/** Sets the child viewport; omitted dimensions use the test viewport. Default: 800 by 600. */
	readonly frame?: {
		readonly width?: number
		readonly height?: number
		readonly direction?: 'ltr' | 'rtl'
	}
}

/** Lists configured and written slots for the tip content oracle. */
export const TIP_CONTENT_CASES = Object.freeze([
	{
		name: 'written title on an untitled host',
		attributes: '',
		content: { title: 'Written' },
		shown: false,
	},
	{
		name: 'empty written title on a titled host',
		attributes: 'title="Configured"',
		content: { title: '' },
		shown: true,
	},
	{
		name: 'partial write after configured slots',
		attributes: 'title="Configured" data-bs-content="Body"',
		content: { title: 'Written' },
		shown: true,
	},
	{
		name: 'body-only write on an untitled host',
		attributes: '',
		content: { body: 'Written body' },
		shown: false,
	},
])

/** Lists the supplied-offset forms and child-markup controls for delegation. */
export const TIP_OFFSET_CASES = Object.freeze([
	'array',
	'string',
	'options',
	'absent',
	'nondefault',
] as const)

/** Creates a same-origin Bootstrap document with a private registry and listeners.
 * @param options - Fixture markup and the Bootstrap constructor name.
 * @returns The realm and its method driver; destroy releases the entire realm.
 */
export async function createOracle(options: OracleOptions) {
	const frame = document.createElement('iframe')
	frame.width = String(options.frame ? (options.frame.width ?? innerWidth) : 800)
	frame.height = String(options.frame ? (options.frame.height ?? innerHeight) : 600)
	frame.srcdoc = `<!doctype html><html dir="${options.frame?.direction ?? 'ltr'}"><head><link rel="stylesheet" href="${new URL(sheetURL, location.href).href}"><script defer src="${new URL(bundleURL, location.href).href}"></script></head><body>${options.markup}</body></html>`
	document.body.append(frame)
	try {
		await waitForCondition(
			'Bootstrap bundle in oracle frame',
			() => {
				const realm = frame.contentWindow
				return (
					realm !== null && 'bootstrap' in realm && frame.contentDocument?.readyState === 'complete'
				)
			},
			{ budget: 5000 },
		)
		const realm = requireValue(frame.contentWindow)
		const root = requireValue(frame.contentDocument)
		const errors = createRecorder<readonly unknown[]>()
		const output: unknown = Reflect.get(realm, 'console')
		if (!isObject(output)) throw new Error('Missing oracle console')
		Reflect.set(output, 'error', errors.handler)
		return {
			frame,
			document: root,
			window: realm,
			root: root.body,
			get errors(): readonly TranscriptReading[] {
				return errors.calls.map((args, index) => ({
					path: '$',
					property: `console.error[${index}]`,
					value: args.map(String).join(' '),
				}))
			},
			construct(element: Element, name: string, config: Readonly<Record<string, unknown>> = {}) {
				const bootstrap: unknown = Reflect.get(realm, 'bootstrap')
				if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
				const constructor: unknown = Reflect.get(bootstrap, name)
				if (typeof constructor !== 'function') throw new Error(`Unknown Bootstrap plugin ${name}`)
				const instance: unknown = Reflect.construct(constructor, [element, config])
				if (!isObject(instance)) throw new Error('Missing Bootstrap instance')
				return {
					call(method: string, args: readonly unknown[] = []): unknown {
						const operation: unknown = Reflect.get(instance, method)
						if (typeof operation !== 'function')
							throw new Error(`Unknown Bootstrap method ${method}`)
						return Reflect.apply(operation, instance, args)
					},
				}
			},
			destroy() {
				frame.remove()
			},
			async resize(width: number, height: number): Promise<void> {
				frame.width = String(width)
				frame.height = String(height)
				await waitForCondition(
					'Oracle frame resize',
					() => realm.innerWidth === width && realm.innerHeight === height,
				)
			},
			call(element: Element, method: string, args: readonly unknown[] = []): unknown {
				const bootstrap: unknown = Reflect.get(realm, 'bootstrap')
				if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
				const plugin: unknown = Reflect.get(bootstrap, options.plugin)
				if (typeof plugin !== 'function')
					throw new Error(`Unknown Bootstrap plugin ${options.plugin}`)
				const factory: unknown = Reflect.get(plugin, 'getOrCreateInstance')
				if (typeof factory !== 'function') throw new Error('Missing Bootstrap factory')
				const instance: unknown = Reflect.apply(factory, plugin, [element])
				if (!isObject(instance)) throw new Error('Missing Bootstrap instance')
				const operation: unknown = Reflect.get(instance, method)
				if (typeof operation !== 'function') throw new Error(`Unknown Bootstrap method ${method}`)
				return Reflect.apply(operation, instance, args)
			},
		}
	} catch (error) {
		frame.remove()
		throw error
	}
}

/** Describes a driver shared by Bootstrap and a family implementation. */
export interface StepTarget {
	readonly root: HTMLElement
	call(element: Element, method: string, args: readonly unknown[]): unknown
	/** Changes the driver's own viewport; a resize step requires it. */
	resize?(width: number, height: number): Promise<void>
}

/** Describes an input, a viewport change, or a driver call and its completion event. */
export interface OracleStep {
	readonly action: 'click' | 'key' | 'hover' | 'focus' | 'tab' | 'scroll' | 'call' | 'resize'
	readonly selector?: string
	/** Names the element that receives the completion when it is dispatched on a node removed from the root. */
	readonly host?: string
	readonly key?: string
	readonly method?: string
	readonly arguments?: readonly unknown[]
	readonly until?: string
}

/** Carries a canonical observation at one node and property. */
export interface TranscriptReading {
	readonly path: string
	readonly property: string
	readonly value: string | undefined
}

/** Carries ordered writes, events, state, and focus for one checkpoint. */
export interface TranscriptCheckpoint {
	readonly label: string
	readonly readings: readonly TranscriptReading[]
}

/** Carries an unmatched observation or a departure with no witness. */
export interface TranscriptDifference {
	readonly checkpoint: string
	readonly path: string
	readonly property: string
	readonly expected: string | undefined
	readonly actual: string | undefined
}

/** Configures fixture text, identity, and optional transition classes. */
export interface BootstrapFixtureOptions {
	readonly id?: string
	readonly text?: string
	readonly fade?: boolean
}

/** Lists Bootstrap lifecycle wire events and the button extension event. */
export const ORACLE_EVENTS: readonly string[] = Object.freeze([
	'close.bs.alert',
	'closed.bs.alert',
	'slide.bs.carousel',
	'slid.bs.carousel',
	'show.bs.collapse',
	'shown.bs.collapse',
	'hide.bs.collapse',
	'hidden.bs.collapse',
	'show.bs.dropdown',
	'shown.bs.dropdown',
	'hide.bs.dropdown',
	'hidden.bs.dropdown',
	'show.bs.modal',
	'shown.bs.modal',
	'hide.bs.modal',
	'hidden.bs.modal',
	'hidePrevented.bs.modal',
	'show.bs.offcanvas',
	'shown.bs.offcanvas',
	'hide.bs.offcanvas',
	'hidden.bs.offcanvas',
	'hidePrevented.bs.offcanvas',
	'show.bs.tooltip',
	'shown.bs.tooltip',
	'hide.bs.tooltip',
	'hidden.bs.tooltip',
	'inserted.bs.tooltip',
	'show.bs.popover',
	'shown.bs.popover',
	'hide.bs.popover',
	'hidden.bs.popover',
	'inserted.bs.popover',
	'show.bs.tab',
	'shown.bs.tab',
	'hide.bs.tab',
	'hidden.bs.tab',
	'show.bs.toast',
	'shown.bs.toast',
	'hide.bs.toast',
	'hidden.bs.toast',
	'activate.bs.scrollspy',
	'toggle.vn.button',
	'click.bs.button.data-api',
	'click.bs.carousel.data-api',
	'click.bs.collapse.data-api',
	'click.bs.dropdown.data-api',
	'click.bs.modal.data-api',
	'click.bs.offcanvas.data-api',
	'click.bs.scrollspy',
	'click.bs.tab',
	'click.dismiss.bs.alert',
	'click.dismiss.bs.modal',
	'click.dismiss.bs.offcanvas',
	'click.dismiss.bs.toast',
	'focusin.bs.focustrap',
	'focusin.bs.toast',
	'focusout.bs.toast',
	'keydown.bs.carousel',
	'keydown.bs.dropdown.data-api',
	'keydown.bs.tab',
	'keydown.dismiss.bs.modal',
	'keydown.dismiss.bs.offcanvas',
	'keydown.tab.bs.focustrap',
	'keyup.bs.dropdown.data-api',
	'load.bs.carousel.data-api',
	'load.bs.offcanvas.data-api',
	'load.bs.scrollspy.data-api',
	'load.bs.tab',
	'mousedown.bs.backdrop',
	'mousedown.dismiss.bs.modal',
	'mouseout.bs.toast',
	'mouseover.bs.toast',
	'resize.bs.modal',
	'resize.bs.offcanvas',
])

/** Builds an alert element and the identical serialized iframe fixture.
 * @param options - Identity, message, and fade switch; fade defaults to false.
 * @returns Detached markup in both DOM and string form.
 */
export function buildAlert(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: `alert alert-warning alert-dismissible show${options.fade ? ' fade' : ''}`,
		attributes: { id: options.id ?? 'alert', role: 'alert' },
		text: options.text ?? 'Alert message',
	})
	element.append(
		build('button', {
			classes: 'btn-close',
			attributes: { type: 'button', 'data-bs-dismiss': 'alert', 'aria-label': 'Close' },
		}),
	)
	return { element, markup: element.outerHTML }
}

/**
 * Builds a button or anchor toggle with a nested click target.
 * @param options - Identity and text.
 * @param anchor - If true, builds an anchor; if false, builds a button.
 * @returns The host and its serialized markup.
 */
export function buildButton(options: BootstrapFixtureOptions = {}, anchor = false) {
	const element = build(anchor ? 'a' : 'button', {
		classes: 'btn btn-primary',
		attributes: {
			id: options.id ?? 'button',
			'data-bs-toggle': 'button',
			'aria-pressed': 'false',
			...(anchor ? { href: '#button', role: 'button' } : { type: 'button' }),
		},
	})
	element.append(build('span', { text: options.text ?? 'Toggle' }))
	return { element, markup: element.outerHTML }
}

/**
 * Builds a toast with dismiss and focus controls and a short real autohide delay.
 * @param options - Identity, text, and animation switch.
 * @param automatic - If true, enables autohide; if false, leaves dismissal to the caller.
 * @returns The host and its serialized markup.
 */
export function buildToast(options: BootstrapFixtureOptions = {}, automatic = false) {
	const element = build('div', {
		classes: 'toast hide',
		attributes: {
			id: options.id ?? 'toast',
			role: 'status',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-autohide': String(automatic),
			'data-bs-delay': '30',
		},
	})
	element.append(
		build('div', { classes: 'toast-body', text: options.text ?? 'Saved' }),
		build('button', {
			attributes: { type: 'button', 'data-bs-dismiss': 'toast' },
			text: 'Dismiss',
		}),
		build('input', { attributes: { id: 'first', 'aria-label': 'First' } }),
		build('input', { attributes: { id: 'second', 'aria-label': 'Second' } }),
	)
	return { element, markup: element.outerHTML }
}

/** Builds modal dialog/content markup with a dismiss control.
 * @param options - Identity, message, and fade switch; fade defaults to false.
 * @returns Detached markup in both DOM and string form.
 */
export function buildModal(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: `modal${options.fade ? ' fade' : ''}`,
		attributes: { id: options.id ?? 'modal', tabindex: '-1', 'aria-hidden': 'true' },
	})
	const dialog = build('div', { classes: 'modal-dialog' })
	const content = build('div', { classes: 'modal-content', text: options.text ?? 'Modal message' })
	content.append(
		build('button', {
			classes: 'btn-close',
			attributes: { type: 'button', 'data-bs-dismiss': 'modal', 'aria-label': 'Close' },
		}),
	)
	dialog.append(content)
	element.append(dialog)
	return { element, markup: element.outerHTML }
}

/** Builds a fixed-geometry disclosure fixture.
 * @param horizontal - If true, measures width; if false, measures height.
 * @param parent - Inline declarations constraining the parent.
 * @returns Detached fixture element and serialized markup.
 */
export function buildCollapse(horizontal = false, parent = '') {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.cssText = 'width:600px'
	element.innerHTML = `<a href="#panel" data-bs-toggle="collapse">Toggle</a><div style="${parent}"><div id="panel" class="collapse${horizontal ? ' collapse-horizontal' : ''}" data-bs-toggle="false"><div style="width:240px;height:48px">Disclosure content</div></div></div>`
	return { element, markup: element.outerHTML }
}

/** Builds an accordion with an expanded nested panel.
 * @returns Detached fixture element and serialized markup.
 */
export function buildAccordion() {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.width = '600px'
	element.innerHTML =
		'<div id="accordion"><button data-bs-toggle="collapse" data-bs-target="#first">First</button><div id="first" class="collapse show" data-bs-parent="#accordion" data-bs-toggle="false"><div style="height:48px">First content</div><div id="nested" class="collapse show" data-bs-parent="#first"><div style="height:24px">Nested content</div></div></div><button data-bs-toggle="collapse" data-bs-target="#second">Second</button><div id="second" class="collapse" data-bs-parent="#accordion" data-bs-toggle="false"><div style="height:48px">Second content</div></div></div>'
	return { element, markup: element.outerHTML }
}

/** Builds tabs with absent roles, a disabled neighbour, and optional pane fades or a dropdown.
 * @param active - If true, seeds the first tab active; if false, leaves selection empty.
 * @param fade - If true, gives the panes Bootstrap fade classes; if false, uses immediate panes.
 * @param dropdown - If true, nests the last tab in a dropdown; if false, uses a plain nav item.
 * @returns Detached fixture element and serialized markup.
 */
export function buildTabs(active = false, fade = false, dropdown = false) {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.width = '600px'
	element.innerHTML = `<ul class="nav"><li class="nav-item"><a id="first" class="nav-link${active ? ' active' : ''}" href="#first-pane" data-bs-toggle="tab">First</a></li><li class="nav-item"><button id="disabled" class="nav-link" data-bs-toggle="tab" data-bs-target="#disabled-pane" disabled>Unavailable</button></li><li class="nav-item${dropdown ? ' dropdown' : ''}">${dropdown ? '<button class="nav-link dropdown-toggle">More</button><div class="dropdown-menu">' : ''}<button id="last" class="${dropdown ? 'dropdown-item' : 'nav-link'}" data-bs-toggle="tab" data-bs-target="#last-pane">Last</button>${dropdown ? '</div>' : ''}</li></ul><div class="tab-content"><div id="first-pane" class="tab-pane${fade ? ' fade' : ''}${active ? ' active show' : ''}">First pane</div><div id="disabled-pane" class="tab-pane${fade ? ' fade' : ''}">Unavailable pane</div><div id="last-pane" class="tab-pane${fade ? ' fade' : ''}">Last pane</div></div>`
	return { element, markup: element.outerHTML }
}

/** Builds fixed section geometry and navigation for real observer proofs.
 * @param viewport - If true, scrolls the document; if false, scrolls the section container.
 * @returns Detached fixture, navigation, section container, and identical serialized markup.
 */
export function buildScrollspy(viewport = false) {
	const element = build('div', { attributes: { id: 'fixture' } })
	element.style.cssText = `position:${viewport ? 'absolute' : 'fixed'};top:0;left:0;width:600px`
	const navigation = build('nav', { classes: 'nav flex-column', attributes: { id: 'chapters' } })
	navigation.style.cssText = 'position:fixed;top:0;left:0;width:180px'
	navigation.innerHTML =
		'<a id="first-link" class="nav-link" href="#first">First</a><a id="second-link" class="nav-link" href="#second">Second</a><a id="last-link" class="nav-link" href="#caf%C3%A9">Last</a><a id="hashless" class="nav-link" href="">Hashless</a><a id="disabled" class="nav-link disabled" href="#unavailable">Disabled</a><a id="hidden-link" class="nav-link" href="#hidden">Hidden</a>'
	const spy = build('div', { attributes: { id: 'spy', 'data-bs-target': '#chapters' } })
	spy.style.cssText = `position:relative;left:200px;width:380px;${viewport ? 'overflow:visible' : 'height:200px;overflow:auto'}`
	const height = viewport ? 1200 : 400
	spy.innerHTML = `<section id="first" style="height:${height}px">First section</section><section id="second" style="height:${height}px">Second section</section><section id="café" style="height:${height}px">Encoded section</section><section id="unavailable" style="height:${height}px">Disabled section</section><section id="hidden" style="display:none;height:${height}px">Hidden section</section><div style="height:${height}px"></div>`
	element.append(navigation, spy)
	return { element, navigation, spy, markup: element.outerHTML }
}

/** Builds dropdown markup shared by the native placement and Bootstrap oracle.
 * @param options - Identity and menu text.
 * @returns Detached parent, toggle, menu, and serialized markup.
 */
export function buildDropdown(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: 'dropdown',
		attributes: { id: options.id ?? 'dropdown' },
	})
	const toggle = build('button', {
		classes: 'btn btn-secondary dropdown-toggle',
		attributes: { type: 'button', 'data-bs-toggle': 'dropdown' },
		text: 'Actions',
	})
	const menu = build('ul', { classes: 'dropdown-menu' })
	const row = build('li')
	row.append(build('button', { classes: 'dropdown-item', text: options.text ?? 'First action' }))
	menu.append(row)
	element.append(toggle, menu)
	return { element, toggle, menu, markup: element.outerHTML }
}

/** Builds a tooltip trigger carrying Bootstrap's declarative content and animation switch.
 * @param options - Identity and content; fade defaults to false.
 * @returns The detached trigger and identical serialized markup.
 */
export function buildTooltip(options: BootstrapFixtureOptions = {}) {
	const element = build('button', {
		classes: 'btn btn-secondary',
		attributes: {
			id: options.id ?? 'tooltip',
			type: 'button',
			'data-bs-toggle': 'tooltip',
			'data-bs-title': options.text ?? 'Placement message',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-trigger': 'manual',
		},
		text: 'Anchor',
	})
	return { element, markup: element.outerHTML }
}

/** Builds a popover trigger carrying Bootstrap's title and body content.
 * @param options - Identity and body content; fade defaults to false.
 * @returns The detached trigger and identical serialized markup.
 */
export function buildPopover(options: BootstrapFixtureOptions = {}) {
	const element = build('button', {
		classes: 'btn btn-secondary',
		attributes: {
			id: options.id ?? 'popover',
			type: 'button',
			'data-bs-toggle': 'popover',
			'data-bs-title': 'Placement',
			'data-bs-content': options.text ?? 'Placement message',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-trigger': 'manual',
		},
		text: 'Anchor',
	})
	return { element, markup: element.outerHTML }
}

/** Reads a floating border box and arrow in their own document's viewport coordinates.
 * @param element - The visible floating element.
 * @param arrow - Its optional arrow.
 * @returns Physical boxes and the placement attribute.
 */
export function readPlacementGeometry(element: HTMLElement, arrow?: HTMLElement) {
	const box = element.getBoundingClientRect()
	const pointer = arrow?.getBoundingClientRect()
	return {
		box: {
			x: box.x,
			y: box.y,
			width: box.width,
			height: box.height,
			right: box.right,
			bottom: box.bottom,
		},
		arrow: pointer
			? {
					x: pointer.x,
					y: pointer.y,
					width: pointer.width,
					height: pointer.height,
					right: pointer.right,
					bottom: pointer.bottom,
				}
			: undefined,
		placement: element.getAttribute('data-popper-placement'),
	}
}

/** Describes one Bootstrap-expressible geometry scenario. */
export interface PlacementScenario {
	readonly name: string
	readonly plugin: 'Dropdown' | 'Tooltip' | 'Popover'
	readonly placement: FloatingPlacement
	readonly parent?: string
	readonly alignment?: string
	readonly direction?: 'ltr' | 'rtl'
	readonly width?: number
	readonly edge?: 'top' | 'right' | 'bottom' | 'left'
	readonly attributes?: Readonly<Record<string, string>>
	readonly reference?: 'parent' | 'element'
	readonly boundary?: boolean
	readonly scroll?: boolean
	readonly transformed?: boolean
	readonly transform?: string
}

/** Builds matched native and Bootstrap floating fixtures with explicit owner-side placement.
 * @param scenario - Geometry, Bootstrap markup, and the requested physical placement.
 * @returns The oracle, connected native nodes, placement options, and teardown.
 */
export async function createPlacementFixture(scenario: PlacementScenario) {
	const dropdown = scenario.plugin === 'Dropdown'
	const fixture = dropdown
		? buildDropdown()
		: scenario.plugin === 'Tooltip'
			? buildTooltip()
			: buildPopover()
	const host = fixture.element
	const toggle = dropdown ? requireValue(host.querySelector<HTMLElement>('button')) : host
	if (dropdown) {
		host.className = scenario.parent ?? 'dropdown'
		if (scenario.alignment)
			requireValue(host.querySelector('.dropdown-menu')).classList.add(scenario.alignment)
	} else toggle.setAttribute('data-bs-placement', scenario.placement)
	for (const [key, value] of Object.entries(scenario.attributes ?? {}))
		toggle.setAttribute(key, value)
	if (scenario.reference === 'parent') toggle.setAttribute('data-bs-reference', 'parent')
	const wrapper = document.createElement('div')
	wrapper.id = 'placement-boundary'
	wrapper.style.cssText = 'position:fixed;left:20px;top:100px;width:360px;height:600px'
	if (scenario.scroll) wrapper.style.overflow = 'auto'
	if (scenario.transformed) wrapper.style.transform = 'translate(12px, 18px)'
	if (scenario.transform) wrapper.style.transform = scenario.transform
	host.style.cssText = 'position:fixed;left:150px;top:300px'
	if (scenario.edge === 'top') host.style.top = '2px'
	if (scenario.edge === 'bottom') host.style.top = `${innerHeight - 40}px`
	if (scenario.edge === 'left') host.style.left = '2px'
	if (scenario.edge === 'right') host.style.left = `${innerWidth - 90}px`
	if (scenario.scroll) {
		host.style.position = 'absolute'
		host.style.top = '500px'
		const spacer = document.createElement('div')
		spacer.style.height = '1200px'
		wrapper.append(spacer)
	}
	wrapper.append(host)
	const oracle = await createOracle({
		plugin: scenario.plugin,
		markup: wrapper.outerHTML,
		frame: { direction: scenario.direction ?? 'ltr' },
	})
	// Keep the oracle frame out of native document overflow calculations.
	oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
	document.body.append(wrapper)
	const originalDirection = document.documentElement.getAttribute('dir')
	document.documentElement.setAttribute('dir', scenario.direction ?? 'ltr')
	let panel: HTMLElement | undefined
	try {
		const oracleHost = requireValue(oracle.document.getElementById(host.id))
		const oracleToggle = dropdown
			? requireValue(oracleHost.querySelector<HTMLElement>('button'))
			: oracleHost
		const boundary = requireValue(oracle.document.getElementById('placement-boundary'))
		if (scenario.boundary || scenario.reference === 'element') {
			const registry: unknown = Reflect.get(oracle.window, 'bootstrap')
			if (!isObject(registry)) throw new Error('Missing Bootstrap registry')
			const constructor: unknown = Reflect.get(registry, scenario.plugin)
			if (typeof constructor !== 'function') throw new Error('Missing Bootstrap constructor')
			Reflect.construct(constructor, [
				oracleToggle,
				{
					...(scenario.boundary ? { boundary } : {}),
					...(scenario.reference === 'element' ? { reference: boundary } : {}),
				},
			])
		}
		oracle.call(oracleToggle, 'show')
		await waitForFrame()
		await waitForFrame()
		const expected = requireValue(
			oracle.document.querySelector<HTMLElement>(
				dropdown ? '.dropdown-menu' : `.${scenario.plugin.toLowerCase()}`,
			),
		)
		const input = dropdown ? parseInput(toggle) : parseTipInput(toggle)
		const position = dropdown
			? resolveDropdownOptions(input).position
			: resolveTipOptions(input, {}, scenario.plugin === 'Tooltip' ? 'tooltip' : 'popover').position
		if (dropdown) {
			panel = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
			panel.classList.add('show')
		} else {
			panel = document.createElement('div')
			panel.className = `${scenario.plugin.toLowerCase()} bs-${scenario.plugin.toLowerCase()}-auto show`
			panel.innerHTML =
				scenario.plugin === 'Tooltip'
					? '<div class="tooltip-arrow"></div><div class="tooltip-inner">Placement message</div>'
					: '<div class="popover-arrow"></div><h3 class="popover-header">Placement</h3><div class="popover-body">Placement message</div>'
			document.body.append(panel)
		}
		const arrow =
			panel.querySelector<HTMLElement>(`.${scenario.plugin.toLowerCase()}-arrow`) ?? undefined
		const expectedArrow =
			expected.querySelector<HTMLElement>(`.${scenario.plugin.toLowerCase()}-arrow`) ?? undefined
		const requested =
			!dropdown && scenario.direction === 'rtl'
				? scenario.placement === 'left'
					? 'right'
					: scenario.placement === 'right'
						? 'left'
						: scenario.placement
				: scenario.placement
		const fallback = dropdown
			? undefined
			: resolveTipOptions(input, {}, scenario.plugin === 'Tooltip' ? 'tooltip' : 'popover').position
					?.fallback
		const options: PlacementOptions = {
			reference:
				scenario.reference === 'parent'
					? host
					: scenario.reference === 'element'
						? wrapper
						: toggle,
			element: panel,
			placement: requested,
			...(arrow ? { arrow } : {}),
			...(fallback ? { fallback } : {}),
			...(position?.offset ? { offset: position.offset } : {}),
			...(position?.config ? { config: position.config } : {}),
			...(scenario.boundary ? { boundary: wrapper } : {}),
		}
		const initial = readPlacementGeometry(expected, expectedArrow)
		if (options.config?.modifiers) {
			oracle.call(oracleToggle, 'update')
			await waitForFrame()
			await waitForFrame()
		}
		return {
			initial,
			oracleToggle,
			oracle,
			host,
			toggle,
			panel,
			arrow,
			expected,
			expectedArrow,
			options,
			wrapper,
			destroy() {
				panel?.remove()
				wrapper.remove()
				oracle.destroy()
				if (originalDirection === null) document.documentElement.removeAttribute('dir')
				else document.documentElement.setAttribute('dir', originalDirection)
			},
		}
	} catch (error) {
		panel?.remove()
		wrapper.remove()
		oracle.destroy()
		if (originalDirection === null) document.documentElement.removeAttribute('dir')
		else document.documentElement.setAttribute('dir', originalDirection)
		throw error
	}
}

/** Creates a bubbling cancelable keyboard event for synthetic boundary proofs.
 * @param name - DOM event name.
 * @param options - Keyboard fields, overriding the bubbling and cancellation defaults.
 * @returns A real browser KeyboardEvent.
 */
export function createKeyboardEvent(name: string, options: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent(name, { bubbles: true, cancelable: true, ...options })
}

/** Records DOM changes while retaining detached hosts and final event cancellation. */
export class TranscriptRecorder {
	#root: HTMLElement
	#observer: MutationObserver
	#mutations: MutationRecord[] = []
	#events: Array<{ readonly event: Event; readonly path: string }> = []
	#seen = new WeakSet<Event>()
	#paths = new WeakMap<Node, string>()
	#nodes = new Set<Element>()
	#tokens = new Map<string, string>()
	#checkpoints: TranscriptCheckpoint[] = []

	constructor(root: HTMLElement) {
		this.#root = root
		this.#paths.set(root, '$')
		this.#watch(root)
		this.#observer = new MutationObserver((records) => this.#collect(records))
		this.#observer.observe(root, {
			attributes: true,
			attributeOldValue: true,
			childList: true,
			subtree: true,
			characterData: false,
		})
	}

	/** Returns checkpoint snapshots in recording order. */
	get checkpoints(): readonly TranscriptCheckpoint[] {
		return [...this.#checkpoints]
	}

	/** Captures final cancellation even when propagation stopped after root capture.
	 * @param event - The wire event delivered by the DOM.
	 */
	handleEvent(event: Event): void {
		if (this.#seen.has(event)) return
		this.#seen.add(event)
		this.#events.push({ event, path: this.#path(event.target) })
	}

	/** Drains pending writes and snapshots the entire observed subtree.
	 * @param label - Scenario/checkpoint identity used by departure rows.
	 */
	checkpoint(label: string, extra: readonly TranscriptReading[] = []): void {
		this.#collect(this.#observer.takeRecords())
		this.#relationships()
		const readings: TranscriptReading[] = []
		for (const [index, record] of this.#mutations.entries()) {
			const path = this.#path(record.target)
			const prefix = `writes[${index}]`
			if (record.type === 'attributes' && record.target.nodeType === Node.ELEMENT_NODE) {
				const name = requireValue(record.attributeName)
				const next = this.#mutations
					.slice(index + 1)
					.find(
						(candidate) => candidate.target === record.target && candidate.attributeName === name,
					)
				const element = this.#element(record.target)
				const value = next ? next.oldValue : element.getAttribute(name)
				readings.push(
					{
						path,
						property: `${prefix}.${name}.before`,
						value: this.#attribute(name, record.oldValue),
					},
					{ path, property: `${prefix}.${name}.after`, value: this.#attribute(name, value) },
				)
			} else if (record.type === 'childList') {
				for (const [operation, nodes] of [
					['added', record.addedNodes],
					['removed', record.removedNodes],
				] as const) {
					for (const [position, node] of Array.from(nodes).entries()) {
						readings.push({
							path: this.#path(node),
							property: `${prefix}.${operation}[${position}]`,
							value: JSON.stringify({
								parent: path,
								tag: node.nodeName.toLowerCase(),
								classes:
									node.nodeType === Node.ELEMENT_NODE
										? Array.from(this.#element(node).classList).sort()
										: [],
							}),
						})
					}
				}
			}
		}
		for (const [index, captured] of this.#events.entries()) {
			const event = captured.event
			const fields: Readonly<Record<string, string | undefined>> = {
				name: event.type,
				cancelable: String(event.cancelable),
				defaultPrevented: String(event.defaultPrevented),
				relatedTarget: 'relatedTarget' in event ? this.#path(event.relatedTarget) : undefined,
				clickEvent: String('clickEvent' in event && event.clickEvent !== undefined),
				direction: 'direction' in event ? String(event.direction) : undefined,
				from: 'from' in event ? String(event.from) : undefined,
				to: 'to' in event ? String(event.to) : undefined,
			}
			for (const [property, value] of Object.entries(fields))
				readings.push({ path: captured.path, property: `events[${index}].${property}`, value })
		}
		for (const element of [this.#root, ...this.#root.querySelectorAll('*')]) {
			const path = this.#path(element)
			readings.push(
				{ path, property: 'tag', value: element.localName },
				{ path, property: 'class', value: this.#attribute('class', element.getAttribute('class')) },
			)
			for (const attribute of Array.from(element.attributes).sort((left, right) =>
				left.name.localeCompare(right.name),
			)) {
				if (attribute.name !== 'class')
					readings.push({
						path,
						property: attribute.name,
						value: this.#attribute(attribute.name, attribute.value),
					})
			}
			if (element.scrollTop || element.scrollLeft)
				readings.push({
					path,
					property: 'scroll',
					value: `${element.scrollTop},${element.scrollLeft}`,
				})
		}
		// Chromium clears focus from an element that stopped rendering in a later task, so the reading settles it.
		const active = this.#root.ownerDocument.activeElement
		readings.push({
			path: '$',
			property: 'focus',
			value: this.#path(
				active && active.getClientRects().length === 0 ? this.#root.ownerDocument.body : active,
			),
		})
		readings.push(...extra)
		this.#checkpoints.push({ label, readings })
		this.#mutations = []
		this.#events = []
	}

	/** Disconnects observation and releases listeners, including detached hosts. */
	destroy(): void {
		this.#observer.disconnect()
		for (const node of this.#nodes)
			for (const name of ORACLE_EVENTS) node.removeEventListener(name, this, true)
		this.#nodes.clear()
	}

	#element(node: Node): Element {
		const realm = requireValue(node.ownerDocument?.defaultView)
		if (!(node instanceof realm.Element)) throw new Error('Expected an element')
		return node
	}

	#path(value: unknown): string {
		const realm = requireValue(this.#root.ownerDocument.defaultView)
		if (!(value instanceof realm.Node)) return '<none>'
		const known = this.#paths.get(value)
		if (known !== undefined) return known
		const parent = value.parentNode
		const peers = parent
			? Array.from(parent.childNodes).filter((node) => node.nodeName === value.nodeName)
			: []
		const path = `${parent ? this.#path(parent) : '<detached>'}/${value.nodeName.toLowerCase()}[${peers.findIndex((node) => node === value) + 1}]`
		this.#paths.set(value, path)
		return path
	}

	#watch(element: Element): void {
		for (const node of [element, ...element.querySelectorAll('*')]) {
			if (this.#nodes.has(node)) continue
			this.#path(node)
			this.#nodes.add(node)
			for (const name of ORACLE_EVENTS) node.addEventListener(name, this, true)
		}
	}

	#collect(records: readonly MutationRecord[]): void {
		this.#mutations.push(...records)
		for (const record of records) {
			for (const node of [...record.addedNodes, ...record.removedNodes]) {
				if (!this.#paths.has(node)) {
					const siblings = Array.from(record.target.childNodes).filter(
						(sibling) => sibling.nodeName === node.nodeName,
					)
					this.#paths.set(
						node,
						`${this.#path(record.target)}/${node.nodeName.toLowerCase()}[${
							Math.max(
								0,
								siblings.findIndex((sibling) => sibling === node),
							) + 1
						}]`,
					)
				}
				if (node.nodeType === Node.ELEMENT_NODE) this.#watch(this.#element(node))
			}
		}
	}

	#relationships(): void {
		for (const profile of ['tooltip', 'popover']) {
			const panels = Array.from(this.#nodes).filter((node) => node.classList.contains(profile))
			for (const [index, panel] of panels.entries())
				if (panel.id) this.#tokens.set(panel.id, `@${profile}[${index + 1}]`)
		}
		for (const node of this.#nodes) {
			for (const name of ['aria-describedby', 'aria-labelledby', 'aria-controls', 'for']) {
				const values = node.getAttribute(name)?.split(/\s+/u) ?? []
				for (const [index, id] of values.entries()) {
					if (
						!this.#tokens.has(id) &&
						Array.from(this.#nodes).some((candidate) => candidate.id === id)
					)
						this.#tokens.set(id, `@${this.#path(node)}:${name}[${index}]`)
				}
			}
		}
	}

	#attribute(name: string, value: string | null): string | undefined {
		if (value === null) return undefined
		if (name === 'class') return JSON.stringify(value.split(/\s+/u).filter(Boolean).sort())
		if (name === 'style') {
			const style = this.#root.ownerDocument.createElement('div').style
			style.cssText = value
			return JSON.stringify(
				Array.from(style)
					.sort()
					.map((property) => [
						property,
						style.getPropertyValue(property),
						style.getPropertyPriority(property),
					]),
			)
		}
		if (
			[
				'id',
				'for',
				'aria-activedescendant',
				'aria-controls',
				'aria-describedby',
				'aria-details',
				'aria-errormessage',
				'aria-flowto',
				'aria-labelledby',
				'aria-owns',
			].includes(name)
		)
			return value
				.split(/\s+/u)
				.map((part) => this.#tokens.get(part) ?? part)
				.join(' ')
		return value
	}
}

/** Records a scenario and always disconnects its observers and listeners.
 * @param root - The subtree owning fixture markup and DOM writes.
 * @param run - Scenario receiving a synchronous checkpoint callback.
 * @returns Checkpoints in their recorded order.
 */
export async function recordTranscript(
	root: HTMLElement,
	run: (
		checkpoint: (label: string, extra?: readonly TranscriptReading[]) => void,
	) => void | Promise<void>,
): Promise<readonly TranscriptCheckpoint[]> {
	const recorder = new TranscriptRecorder(root)
	try {
		await run((label, extra) => recorder.checkpoint(label, extra))
		return recorder.checkpoints
	} finally {
		recorder.destroy()
	}
}

/** Checks whether a value is a positive integer viewport dimension.
 * @param value - Candidate step argument.
 * @returns `true` for a positive integer.
 */
export function isDimension(value: unknown): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value > 0
}

/** Drives matching synthetic input, real Tab traversal, viewport changes, and calls against either implementation.
 * @param target - Observed root and family method driver.
 * @param steps - Actions; until subscribes before input and names the completion wire event.
 * @returns Transcript labeled by one-based step index and action.
 */
export async function runSteps(
	target: StepTarget,
	steps: readonly OracleStep[],
): Promise<readonly TranscriptCheckpoint[]> {
	return recordTranscript(target.root, async (checkpoint) => {
		for (const [index, step] of steps.entries()) {
			const element = step.selector
				? requireValue(
						target.root.querySelector<HTMLElement>(step.selector),
						`Missing step target ${step.selector}`,
					)
				: target.root
			const controller = new AbortController()
			const completion = step.until
				? waitForEvent<readonly [Event]>(
						(listener) => {
							const name = requireValue(step.until)
							target.root.addEventListener(name, listener, true)
							// A completion dispatched on a removed host no longer bubbles to root.
							const host = step.host
								? requireValue(
										target.root.querySelector<HTMLElement>(step.host),
										`Missing step host ${step.host}`,
									)
								: element.closest('.alert')
							host?.addEventListener(name, listener, true)
							return () => {
								target.root.removeEventListener(name, listener, true)
								host?.removeEventListener(name, listener, true)
							}
						},
						step.until,
						{ signal: controller.signal },
					)
				: undefined
			const extra: TranscriptReading[] = []
			try {
				switch (step.action) {
					case 'click':
						for (const name of ['pointerdown', 'mousedown'])
							element.dispatchEvent(createPointerEvent(name))
						element.focus()
						for (const name of ['pointerup', 'mouseup'])
							element.dispatchEvent(createPointerEvent(name))
						extra.push({
							path: '$',
							property: 'prevented',
							value: String(!element.dispatchEvent(createPointerEvent('click'))),
						})
						break
					case 'hover':
						for (const name of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter'])
							element.dispatchEvent(createPointerEvent(name, { bubbles: name.endsWith('over') }))
						break
					case 'focus':
						element.focus()
						break
					case 'tab':
						element.ownerDocument.defaultView?.focus()
						if (step.selector) element.focus()
						await userEvent.tab({ shift: step.key === 'Shift' })
						break
					case 'key':
						element.focus()
						for (const name of ['keydown', 'keyup'])
							element.dispatchEvent(createKeyboardEvent(name, { key: requireValue(step.key) }))
						break
					case 'scroll': {
						const [top = 0, left = 0] = step.arguments ?? []
						if (typeof top !== 'number' || typeof left !== 'number')
							throw new Error('Scroll arguments must be numbers')
						element.scrollTo({ top, left, behavior: 'instant' })
						break
					}
					case 'call':
						await target.call(element, requireValue(step.method), step.arguments ?? [])
						break
					case 'resize': {
						const [width, height] = step.arguments ?? []
						if (!isDimension(width) || !isDimension(height))
							throw new Error('Resize arguments must be positive integer dimensions')
						if (!target.resize) throw new Error('Missing viewport resize driver')
						await target.resize(width, height)
						break
					}
				}
				if (completion) await completion
				else await waitForDelay(0)
				checkpoint(`${index + 1}:${step.action}`, extra)
			} finally {
				controller.abort()
				await completion?.catch(() => undefined)
			}
		}
	})
}

/** Checks every floating tip against the anchor tokens on its own described host.
 * @param root - Container holding disjoint tip hosts and their panels.
 * @returns True if every panel has its own host's anchor; false for an empty or mismatched population.
 */
export function matchesTipAnchors(root: ParentNode): boolean {
	const panels = [...root.querySelectorAll<HTMLElement>('.tooltip, .popover')]
	return (
		panels.length > 0 &&
		panels.every((panel) => {
			const host = [...root.querySelectorAll<HTMLElement>('[aria-describedby]')].find((candidate) =>
				candidate.getAttribute('aria-describedby')?.split(/\s+/u).includes(panel.id),
			)
			if (!host) return false
			const anchor = getComputedStyle(panel).getPropertyValue('position-anchor').trim()
			return (
				anchor.startsWith('--') &&
				getComputedStyle(host)
					.getPropertyValue('anchor-name')
					.split(',')
					.map((token) => token.trim())
					.includes(anchor)
			)
		})
	)
}

/** Reads data-API event counts when one class selector matches several hosts.
 * @param family - Component family whose target resolution is exercised.
 * @returns Counts recorded by the Bootstrap bundle and the engine.
 */
export async function readTargetEvents(family: 'modal' | 'offcanvas' | 'carousel') {
	const panel =
		family === 'carousel'
			? '<div class="carousel-inner"><div class="carousel-item active">First</div><div class="carousel-item">Next</div></div>'
			: '<div class="modal-dialog"><div class="modal-content">Panel</div></div>'
	const root = render(
		`<button data-bs-target=".targets" ${family === 'carousel' ? 'data-bs-slide="next"' : `data-bs-toggle="${family}"`}>Open</button><div id="first" class="targets ${family}" tabindex="-1">${panel}</div><div id="second" class="targets ${family}" tabindex="-1">${panel}</div>`,
	)
	const oracle = await createOracle({
		plugin: family === 'modal' ? 'Modal' : family === 'offcanvas' ? 'Offcanvas' : 'Carousel',
		markup: root.innerHTML,
	})
	const scope = createEngine(root)
	const counts: number[] = []
	try {
		for (const container of [oracle.root, root]) {
			const events = createRecorder<readonly [Event]>()
			const event = `${family === 'carousel' ? 'slide' : 'show'}.bs.${family}`
			container.addEventListener(event, events.handler)
			requireValue(container.querySelector<HTMLElement>('button')).click()
			counts.push(events.count)
			container.removeEventListener(event, events.handler)
		}
		return { bootstrap: counts[0], engine: counts[1] }
	} finally {
		scope.destroy()
		oracle.destroy()
		root.remove()
	}
}

/** Lists the exact family selectors used by every departure ledger. */
export const DEPARTURE_FAMILIES = createDepartureFamilies()

/** Pins Bootstrap 5.3.8 data-API creation sites; method and jQuery calls are not engine routes.
 * @remarks Citations resolve under node_modules/bootstrap/js/src. Tip boot is the guide's exception;
 * tooltip.js:362 creates delegated children only after a manually constructed parent exists.
 */
export const BOOTSTRAP_PLUGIN_SITES = [
	{
		name: 'alert',
		routes: [{ event: 'click', selector: '[data-bs-dismiss="alert"]' }],
		boot: undefined,
		exception: undefined,
		sites: ['alert.js:79', 'util/component-functions.js:26'],
	},
	{
		name: 'button',
		routes: [{ event: 'click', selector: '[data-bs-toggle="button"]' }],
		boot: undefined,
		exception: undefined,
		sites: ['button.js:57-61'],
	},
	{
		name: 'carousel',
		routes: [{ event: 'click', selector: '[data-bs-slide], [data-bs-slide-to]' }],
		boot: '[data-bs-ride="carousel"]',
		exception: undefined,
		sites: ['carousel.js:432-441', 'carousel.js:460-464'],
	},
	{
		name: 'collapse',
		routes: [{ event: 'click', selector: '[data-bs-toggle="collapse"]' }],
		boot: undefined,
		exception: undefined,
		sites: ['collapse.js:280-287'],
	},
	{
		name: 'dropdown',
		routes: [
			{
				event: 'keydown',
				selector: '[data-bs-toggle="dropdown"]:not(.disabled):not(:disabled), .dropdown-menu',
			},
			{ event: 'click', selector: '[data-bs-toggle="dropdown"]:not(.disabled):not(:disabled)' },
		],
		boot: undefined,
		exception: undefined,
		sites: ['dropdown.js:419', 'dropdown.js:440-446'],
	},
	{
		name: 'modal',
		routes: [
			{ event: 'click', selector: '[data-bs-toggle="modal"]' },
			{ event: 'click', selector: '[data-bs-dismiss="modal"]' },
		],
		boot: undefined,
		exception: undefined,
		sites: ['modal.js:339-365', 'modal.js:370', 'util/component-functions.js:26'],
	},
	{
		name: 'offcanvas',
		routes: [
			{ event: 'click', selector: '[data-bs-toggle="offcanvas"]' },
			{ event: 'click', selector: '[data-bs-dismiss="offcanvas"]' },
		],
		boot: '.offcanvas.show',
		exception: undefined,
		sites: [
			'offcanvas.js:232-256',
			'offcanvas.js:259-262',
			'offcanvas.js:274',
			'util/component-functions.js:26',
		],
	},
	{
		name: 'popover',
		routes: [],
		boot: '[data-bs-toggle="popover"]',
		exception: 'tip-boot',
		sites: ['popover.js:70-89', 'tooltip.js:362'],
	},
	{
		name: 'scrollspy',
		routes: [],
		boot: '[data-bs-spy="scroll"]',
		exception: undefined,
		sites: ['scrollspy.js:284-286'],
	},
	{
		name: 'tab',
		routes: [
			{
				event: 'click',
				selector: '[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]',
			},
		],
		boot: '[data-bs-toggle="tab"].active, [data-bs-toggle="pill"].active, [data-bs-toggle="list"].active',
		exception: undefined,
		sites: ['tab.js:289-298', 'tab.js:304-306'],
	},
	{
		name: 'toast',
		routes: [{ event: 'click', selector: '[data-bs-dismiss="toast"]' }],
		boot: undefined,
		exception: undefined,
		sites: ['toast.js:216', 'util/component-functions.js:26'],
	},
	{
		name: 'tooltip',
		routes: [],
		boot: '[data-bs-toggle="tooltip"]',
		exception: 'tip-boot',
		sites: ['tooltip.js:606-632', 'tooltip.js:362'],
	},
] as const

/** Records interleaved panel writes with a repeated side and a changed final side. */
export const TIP_TRANSCRIPT_SAMPLE: readonly TranscriptCheckpoint[] = [
	{
		label: 'both',
		readings: [
			{ path: 'hint', property: 'writes[3].style.after', value: 'position: absolute' },
			{ path: 'hint', property: 'writes[4].class.after', value: '["tooltip","show"]' },
			{ path: 'hint', property: 'writes[5].data-popper-placement.after', value: 'top' },
			{ path: 'hint', property: 'writes[6].data-popper-placement.after', value: 'top' },
			{ path: 'detail', property: 'writes[7].class.after', value: '["popover","show"]' },
			{ path: 'detail', property: 'writes[8].data-popper-placement.after', value: 'right' },
			{ path: 'hint', property: 'writes[9].data-popper-placement.after', value: 'bottom' },
			{ path: 'hint', property: 'writes[10].data-popper-placement.after', value: 'top' },
			{ path: 'hint', property: 'data-popper-placement', value: 'top' },
			{ path: '$', property: 'events[0].name', value: 'shown.bs.tooltip' },
		],
	},
]

/** Tracks successful comparisons within one proof file without cross-file state. */
export class DepartureLedger {
	readonly #rows: readonly EngineDeparture[]
	readonly #consumed = new Map<EngineDeparture, Set<string>>()
	/** Selects the guide rows owned by one family.
	 * @param rows - Parsed guide table.
	 * @param family - Family key in the shared predicate map.
	 */
	constructor(rows: readonly EngineDeparture[], family: string) {
		this.#rows = rows.filter(requireValue(DEPARTURE_FAMILIES[family]))
	}
	/** Returns the family's selected rows. */
	get rows(): readonly EngineDeparture[] {
		return this.#rows
	}
	/** Returns selected rows with no successful comparison. */
	get unused(): readonly EngineDeparture[] {
		return this.#rows.filter((row) => !this.#consumed.has(row))
	}
	/** Returns rows whose Proof title names no successful consuming case. */
	get unproven(): readonly EngineDeparture[] {
		return this.#rows.filter(
			(row) => !this.consumers(row).some((title) => matchesDepartureProof(row, title)),
		)
	}
	/** Returns the titles of cases that successfully consumed a row.
	 * @param row - Owned departure row.
	 * @returns Recorded consuming titles, or an empty collection for an unconsumed row.
	 */
	consumers(row: EngineDeparture): readonly string[] {
		return [...(this.#consumed.get(row) ?? [])]
	}
	/** Compares transcripts and records only fully satisfied departure comparisons.
	 * @param expected - Oracle readings.
	 * @param actual - Engine readings.
	 * @param rows - Rows selected for this comparison.
	 * @returns The comparator's differences and unused rows.
	 */
	compare(
		expected: readonly TranscriptCheckpoint[],
		actual: readonly TranscriptCheckpoint[],
		rows: readonly EngineDeparture[],
	) {
		const result = compareTranscripts(expected, actual, rows)
		if (result.differences.length === 0 && result.unused.length === 0) {
			const test = TestRunner.getCurrentTest()
			if (!test) throw new Error('A departure comparison requires a running test')
			const title = test.name
			for (const row of rows) {
				if (!this.#rows.includes(row)) continue
				const titles = this.#consumed.get(row) ?? new Set<string>()
				titles.add(title)
				this.#consumed.set(row, titles)
			}
		}
		return result
	}
}

/** Renders presence separately from a recorded reading with no value.
 * @param reading - Observation, or undefined when the transcript omitted it.
 * @returns The recorded value, `<unset>` for a valueless observation, or `<absent>` for omission.
 */
export function renderTranscriptReading(reading: TranscriptReading | undefined): string {
	return reading ? (reading.value ?? '<unset>') : '<absent>'
}

/** Compares observations and requires every departure to witness both declared values.
 * @param expected - Bootstrap checkpoints.
 * @param actual - Engine checkpoints.
 * @param departures - Rows whose scenario is the checkpoint label and path is node::property.
 * @returns Ordered differences, including orphan rows, and the unused departure rows.
 */
export function compareTranscripts(
	expected: readonly TranscriptCheckpoint[],
	actual: readonly TranscriptCheckpoint[],
	departures: readonly EngineDeparture[],
) {
	const differences: TranscriptDifference[] = []
	const matched = new Set<EngineDeparture>()
	for (let index = 0; index < Math.max(expected.length, actual.length); index++) {
		const left = expected[index]
		const right = actual[index]
		const checkpoint = left?.label ?? requireValue(right).label
		if (left?.label !== right?.label)
			differences.push({
				checkpoint,
				path: '$',
				property: 'checkpoint',
				expected: left?.label,
				actual: right?.label,
			})
		const keys = new Set(
			[...(left?.readings ?? []), ...(right?.readings ?? [])].map((reading) =>
				JSON.stringify([reading.path, reading.property]),
			),
		)
		for (const key of keys) {
			const before = left?.readings.find(
				(reading) => JSON.stringify([reading.path, reading.property]) === key,
			)
			const after = right?.readings.find(
				(reading) => JSON.stringify([reading.path, reading.property]) === key,
			)
			if (before?.value === after?.value && Boolean(before) === Boolean(after)) continue
			const reading = requireValue(before ?? after)
			const row = departures.find(
				(departure) =>
					!matched.has(departure) &&
					departure.scenario === checkpoint &&
					departure.path === `${reading.path}::${reading.property}` &&
					departure.bootstrap === renderTranscriptReading(before) &&
					departure.engine === renderTranscriptReading(after),
			)
			if (row) matched.add(row)
			else
				differences.push({
					checkpoint,
					path: reading.path,
					property: reading.property,
					expected: before?.value,
					actual: after?.value,
				})
		}
	}
	const unused = departures.filter((row) => !matched.has(row))
	for (const row of unused)
		differences.push({
			checkpoint: row.scenario,
			path: row.path,
			property: 'departure',
			expected: row.bootstrap,
			actual: undefined,
		})
	return { differences: Object.freeze(differences), unused: Object.freeze(unused) }
}

/** Separates placement styles while retaining raw attribute and event order.
 * @param transcript - Recorded checkpoints for a floating scenario.
 * @returns Checkpoints with style readings removed and remaining write indices compacted.
 */
export function readTipTranscript(
	transcript: readonly TranscriptCheckpoint[],
): readonly TranscriptCheckpoint[] {
	return transcript.map((checkpoint) => {
		const indices = new Map<string, number>()
		const readings = checkpoint.readings.filter(
			(reading) =>
				reading.property !== 'style' && !/^writes\[\d+\]\.style\./u.test(reading.property),
		)
		return {
			...checkpoint,
			readings: readings.map((reading) => ({
				...reading,
				property: reading.property.replace(/^writes\[(\d+)\]/u, (_match, index: string) => {
					if (!indices.has(index)) indices.set(index, indices.size)
					return `writes[${indices.get(index)}]`
				}),
			})),
		}
	})
}

/** Normalizes adjacent placement repeats and each panel's initial placement timing.
 * @param transcript - Tip checkpoints in raw write order.
 * @returns Checkpoints retaining later placement changes with compacted write indices.
 */
export function normalizeTipTranscript(
	transcript: readonly TranscriptCheckpoint[],
): readonly TranscriptCheckpoint[] {
	return readTipTranscript(
		transcript.map((checkpoint) => {
			let readings = checkpoint.readings
			const writes = new Map<string, TranscriptReading[]>()
			for (const reading of readings) {
				const index = /^writes\[(\d+)\]/u.exec(reading.property)?.[1]
				if (index === undefined) continue
				const group = writes.get(index)
				if (group) group.push(reading)
				else writes.set(index, [reading])
			}
			const groups = [...writes.values()]
			for (let index = groups.length - 1; index > 0; index--) {
				const current = requireValue(groups[index]).find((reading) =>
					reading.property.endsWith('.data-popper-placement.after'),
				)
				const previous = requireValue(groups[index - 1]).find((reading) =>
					reading.property.endsWith('.data-popper-placement.after'),
				)
				if (
					current &&
					previous &&
					current.path === previous.path &&
					current.value === previous.value
				)
					groups.splice(index, 1)
			}
			const paths = new Set<string>()
			for (const group of [...groups]) {
				const side = group.find((reading) =>
					reading.property.endsWith('.data-popper-placement.after'),
				)
				if (!side || paths.has(side.path)) continue
				paths.add(side.path)
				const show = groups.find((candidate) =>
					candidate.some(
						(reading) =>
							reading.path === side.path &&
							reading.property.endsWith('.class.after') &&
							reading.value?.includes('"show"'),
					),
				)
				if (show && groups.indexOf(group) > groups.indexOf(show)) {
					groups.splice(groups.indexOf(group), 1)
					groups.splice(groups.indexOf(show), 0, group)
				}
			}
			readings = [
				...groups.flat(),
				...readings.filter((reading) => !/^writes\[/u.test(reading.property)),
			]
			return { ...checkpoint, readings }
		}),
	)
}

/** Drops placement writes while retaining settled placement attributes and events.
 * @param transcript - Tip checkpoints to compare without placement timing.
 * @returns Checkpoints with placement writes removed and remaining indices compacted.
 */
export function dropTipPlacement(
	transcript: readonly TranscriptCheckpoint[],
): readonly TranscriptCheckpoint[] {
	return readTipTranscript(
		transcript.map((checkpoint) => ({
			...checkpoint,
			readings: checkpoint.readings.filter(
				(reading) => !/^writes\[\d+\]\.data-popper-placement\./u.test(reading.property),
			),
		})),
	)
}

/** Builds a real abortable DOM lifetime at the plugin factory boundary.
 * @param element - Host whose listeners the lifetime owns.
 * @returns A component contract that releases its native event listener on destroy.
 */
export function buildComponentLifetime(element: HTMLElement): ComponentInterface {
	const controller = new AbortController()
	element.addEventListener('mechanics-lifetime', (event) => event.preventDefault(), {
		signal: controller.signal,
	})
	return {
		element,
		get destroyed() {
			return controller.signal.aborted
		},
		destroy() {
			controller.abort()
		},
	}
}

/** Builds a factory-boundary recorder without implementing plugin behavior.
 * @param input - Consumer plugin construction and routing overrides.
 * @returns The plugin and records of creation, dispatch, and clearing.
 */
export function buildEnginePlugin(input: Partial<PluginInput<ComponentInterface>> = {}) {
	const creations = createRecorder<readonly [HTMLElement, ComponentContext<ComponentInterface>]>()
	const dispatches =
		createRecorder<readonly [ComponentInterface, PluginInteraction<ComponentInterface>]>()
	const clears = createRecorder<readonly [Event, ComponentContext<ComponentInterface>]>()
	const lifetimes = new WeakSet<object>()
	const plugin = buildPlugin<ComponentInterface>({
		name: input.name ?? 'notice',
		is: (value): value is ComponentInterface => isObject(value) && lifetimes.has(value),
		create(element, registry) {
			creations.handler(element, registry)
			const component = input.create?.(element, registry) ?? buildComponentLifetime(element)
			lifetimes.add(component)
			registry.own(component)
			return component
		},
		routes: input.routes ?? [
			{ event: 'mechanics-route', selector: '[data-notice]', execute: dispatches.handler },
		],
		...(input.boot ? { boot: input.boot } : {}),
		clear: input.clear ?? { events: ['mechanics-clear'], execute: clears.handler },
	})
	return { plugin, creations, dispatches, clears }
}

/** Builds identical carousel markup with controls, indicators, and visible item content. */
export function buildCarousel(animated = true, count = 3) {
	const element = build('div', { attributes: { id: 'fixture' } })
	const host = build('div', {
		classes: animated ? 'carousel slide' : 'carousel',
		attributes: { id: 'carousel', tabindex: '0' },
	})
	const indicators = build('div', { classes: 'carousel-indicators' })
	const inner = build('div', { classes: 'carousel-inner' })
	for (let index = 0; index < count; index++) {
		indicators.append(
			build('button', {
				classes: index === 0 ? 'active' : '',
				attributes: {
					'data-bs-target': '#carousel',
					'data-bs-slide-to': String(index),
					...(index === 0 ? { 'aria-current': 'true' } : {}),
				},
				text: String(index),
			}),
		)
		inner.append(
			build('div', {
				classes: index === 0 ? 'carousel-item active' : 'carousel-item',
				attributes: { style: 'height:80px' },
				text: `Panel ${index}`,
			}),
		)
	}
	if (count) host.append(indicators)
	host.append(inner, build('input'), build('textarea'))
	element.append(
		host,
		build('a', {
			attributes: { href: '#carousel', 'data-bs-slide': 'next', id: 'next' },
			text: 'Next',
		}),
		build('a', {
			attributes: { href: '#carousel', 'data-bs-slide': 'prev', id: 'previous' },
			text: 'Previous',
		}),
	)
	return { element, host, markup: element.outerHTML }
}

/** Constructs a family with a real registry and hooks for conflict cleanup proofs.
 * @param name - Built-in family name.
 * @param element - Held host.
 * @param hook - Recorder receiving the family's wire event.
 * @returns The constructed component; a held host throws its registry conflict.
 */
export function buildConflict(
	name: string,
	element: HTMLElement,
	hook: (event: Event) => void,
): ComponentInterface {
	const registry = new Registry(element.ownerDocument)
	const on = { show: hook, hide: hook, close: hook, toggle: hook, slide: hook, activate: hook }
	switch (name) {
		case 'alert':
			return new Alert(element, registry.context(createAlertPlugin()), { on })
		case 'button':
			return new Button(element, registry.context(createButtonPlugin()), { on })
		case 'carousel':
			return new Carousel(element, registry.context(createCarouselPlugin()), { on })
		case 'collapse':
			return new Collapse(element, registry.context(createCollapsePlugin()), { on, toggle: false })
		case 'dropdown':
			return new Dropdown(element, registry.context(createDropdownPlugin()), { on })
		case 'modal':
			return new Modal(element, registry.context(createModalPlugin()), { on })
		case 'offcanvas':
			return new Offcanvas(element, registry.context(createOffcanvasPlugin()), { on })
		case 'scrollspy':
			return new Scrollspy(element, registry.context(createScrollspyPlugin()), { on })
		case 'tab':
			return new Tab(element, registry.context(createTabPlugin()), { on })
		case 'toast':
			return new Toast(element, registry.context(createToastPlugin()), { on })
		case 'tooltip':
			return new Tip(element, registry.context(createTooltipPlugin()), { on }, 'tooltip')
		case 'popover':
			return new Tip(element, registry.context(createPopoverPlugin()), { on }, 'popover')
		default:
			throw new Error(`Unknown family ${name}`)
	}
}
