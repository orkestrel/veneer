import type {
	ButtonInterface,
	AlertInterface,
	CollapseInterface,
	DropdownInterface,
	TipInterface,
	ToastInterface,
	CarouselInterface,
	ModalInterface,
	OffcanvasInterface,
	VeneerInterface,
	ComponentInterface,
	PluginInput,
	PluginInteraction,
	ComponentContext,
	FloatingPlacement,
	PlacementOptions,
} from '../src/browser/types.js'
import type { JourneyVariant, StateScenario, WaitOptions } from '@orkestrel/test'
import type { HarnessInterface } from '@orkestrel/test/browser'
import type { Choice, Face, Showcase, Theme } from '@app/browser'
import type { EngineDeparture } from './setup.js'
import type { SelectorReading } from './types.js'
import type { AttributionOptions, DepartureCause, SheetEntry } from './setupStyles.js'
import {
	collectSelectorClasses,
	createDepartureFamilies,
	matchesDepartureProof,
	LAYER_ORDER,
} from './setup.js'
import { isObject, parseNumber } from '@orkestrel/contract'
import {
	createRecorder,
	requireValue,
	waitForCondition,
	waitForAbort,
	waitForDelay,
	waitForEvent,
	waitForText,
} from '@orkestrel/test'
import {
	FOCUSABLE_SELECTOR,
	stageMedia,
	build,
	clickAccessible,
	clickAccessibleWithin,
	clickDisclosure,
	driveHold,
	releasePointer,
	hoverAccessible,
	createPointerEvent,
	isReachable,
	isRendered,
	isOutsideViewport,
	matchesColor,
	pressKeys,
	readName,
	readPixels,
	readPerception,
	readRole,
	readStates,
	readStyle,
	readContrast,
	readClasses,
	render,
	resolveRendered,
	resolveAccessibleWithin,
	traverseAccessibleWithin,
	waitForAnimations,
	waitForFrame,
	waitForState,
} from '@orkestrel/test/browser'
import { cdp, page, userEvent } from 'vitest/browser'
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
	createVeneer,
	createBootstrapPlugins,
	resolveTargets,
} from '../src/browser/index.js'
import {
	collectPreflightPseudos,
	matchesConditions,
	scanSheetRules,
	readLonghands,
	readSpecificities,
	attributeDeparture,
	resolveDepartureAnchor,
	resolveDepartureExclusion,
	PHYSICAL_LONGHANDS,
} from './setupStyles.js'
import { CLASS_NAMES } from '../src/core/constants.js'
import { palette, scale } from './fixtures/tailwindcss/tokens.json'

/** Supplies authored family proof text, including the composition proof itself. */
export const BROWSER_PROOFS = Object.freeze(
	import.meta.glob('./src/browser/*.test.ts', { eager: true, query: '?raw', import: 'default' }),
)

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
		readonly directory: string
	}
}

declare module 'vitest/browser' {
	interface BrowserCommands {
		showcaseFiles(): Promise<readonly string[]>
	}
}

/**
 * Describes one resolved value the showcase's Tailwind specimens read under each face.
 *
 * @remarks
 * `specimen` is the caption title that names the specimen figure. `subject` selects the element
 * inside that figure the reading is taken on, because most subjects are styled boxes that carry no
 * role a person reaches them by. `values` holds the expected value per face, and
 * `narrow` replaces it below the reading's `minimum` where the value depends on the viewport.
 * `minimum` holds the per-face viewport width, in pixels, from which `values` applies. Default: `TAILWIND_MEDIUM`.
 * `dark` replaces the face values in the dark color mode for theme-dependent readings.
 * `unexcluded` reads Tailwind, no layer beside the Bootstrap sheet.
 */
export interface TailwindReading {
	readonly specimen: string
	readonly subject: string
	readonly property: string
	readonly values: Readonly<Record<Face, string>>
	readonly narrow?: Readonly<Record<Face, string>>
	readonly dark?: Readonly<Record<Face, string>>
	readonly minimum?: Readonly<Record<Face, number>>
}

/** Carries component elements sharing the partition's declaration signature. */
export interface ComponentSignature {
	readonly key: string
	readonly elements: readonly Element[]
}

/** Holds same-page longhands, ancestor readings, and the component box population. */
export interface ComponentSurface {
	readonly values: ReadonlyMap<Element, ReadonlyMap<string, string>>
	readonly boxes: ReadonlySet<Element>
	readonly text: ReadonlySet<Element>
}

/** Identifies a component departure by its signature, specimen, longhand, and candidate cause. */
export interface ComponentDeparture {
	readonly key: string
	readonly specimen: string
	readonly element: string
	readonly classes: readonly string[]
	readonly longhand: string
	readonly logical: readonly string[]
	readonly before: string
	readonly after: string
	readonly cause: DepartureCause | 'admitted'
	readonly through: string | undefined
	readonly reason: string | undefined
}

/** Reports the gate's attribution counts, exclusions, and unaccepted departures. */
export interface ComponentPreservation {
	/** Counts canonical, non-excluded departures: placement engine writes; utility declarations; curated curation declarations; resolved other retained declarations; preflight base declarations; inherited ancestor departures; unattributed departures without a candidate; admitted documented margins. Each counts direct departures only; dependent counts departures attributed through an anchor. */
	readonly causes: Readonly<Record<DepartureCause | 'admitted', number>>
	readonly exclusions: Readonly<Record<string, number>>
	/** Counts dependent longhands included in their anchor's exclusion category. */
	readonly propagated: number
	readonly departures: readonly ComponentDeparture[]
	readonly lost: readonly string[]
}

/** Carries one shared-name element's readings under the served faces. */
export interface PartitionSubject {
	readonly key: string
	readonly element: Element
	readonly values: Readonly<Record<Face, ReadonlyMap<string, string>>>
}

/**
 * Supplies Tailwind reference readings, declared sheets, and shared name populations.
 * @remarks The `scales` option supplies resolved token references for mapping Bootstrap winners
 * on the `tailwindcss` face. Omitting it keeps the same element's Bootstrap reading unchanged.
 * The `unexcluded` face always uses the same element's Bootstrap reading.
 * The optional `memo` belongs to one rules-map identity and a stable selector state. Its matched
 * maps are keyed by rules-map, element, and Bootstrap-reading identity; changed states require a fresh memo.
 */
export interface PartitionOptions {
	readonly bootstrap: CSSStyleSheet
	readonly tailwind: CSSStyleSheet
	readonly references: ReadonlyMap<string, ReadonlyMap<string, string>>
	readonly utilities: readonly string[]
	readonly components: readonly string[]
	readonly rules: ReadonlyMap<CSSStyleSheet, readonly PartitionRule[]>
	readonly faces: Readonly<Record<'unexcluded' | 'tailwindcss', readonly CSSStyleSheet[]>>
	readonly scales?: readonly TokenScaleReading[] | undefined
	readonly memo?: PartitionMemo | undefined
}

/** Shares matched declarations across stable partition readings.
 * @remarks The caller owns this mutable cache and hands it to `collectPartition` to fill.
 */
export interface PartitionMemo {
	readonly rules: PartitionOptions['rules']
	readonly matches: WeakMap<
		PartitionOptions['rules'],
		WeakMap<
			Element,
			WeakMap<
				ReadonlyMap<string, string>,
				ReadonlyMap<CSSStyleSheet, ReadonlyMap<string, readonly PartitionDeclaration[]>>
			>
		>
	>
}

/** Carries a scale row resolved independently through a temporary CSS declaration. */
export interface TokenScaleReading {
	readonly role: string
	readonly property: string
	readonly before: string
	readonly after: string
}

/** Resolves the record's font, radius, and shadow references in the rendered theme.
 * @returns Literal and reference readings keyed by scale role and longhand.
 * @example
 * ```ts
 * const scales = readTokenScales()
 * scales.find((row) => row.property === 'font-family')
 * ```
 */
export function readTokenScales(): readonly TokenScaleReading[] {
	const carrier = document.createElement('span')
	document.body.append(carrier)
	try {
		return scale.flatMap((row) => {
			const properties = row.role.startsWith('font-')
				? ['font-family']
				: row.role.startsWith('shadow')
					? ['box-shadow']
					: row.role.startsWith('radius')
						? [
								'border-top-left-radius',
								'border-top-right-radius',
								'border-bottom-left-radius',
								'border-bottom-right-radius',
								'border-start-start-radius',
								'border-start-end-radius',
								'border-end-start-radius',
								'border-end-end-radius',
							]
						: []
			return properties.map((property) => {
				carrier.style.setProperty(property, row.literal)
				const before = readStyle(carrier, property)
				carrier.style.setProperty(property, row.value)
				const after = readStyle(carrier, property)
				carrier.style.removeProperty(property)
				return { role: row.role, property, before, after }
			})
		})
	} finally {
		carrier.remove()
	}
}

/** Maps a Bootstrap reading through the token record for its selector role and longhand.
 * @param element - The same element read under the Bootstrap face.
 * @param property - The resolved longhand.
 * @param value - The Bootstrap reading.
 * @param scales - Independently resolved scale references.
 * @returns The mapped value, or the original for a property the map keeps.
 * @remarks The dark context row requires a reading sourced from `--bs-body-color`,
 * `--bs-secondary-color`, `--bs-tertiary-color`, or their `-rgb` twins in the
 * `[data-bs-theme=dark]` block. Computed values carry no declaring block, so the element's
 * color mode selects that row. The `--bs-dark-text-emphasis` and `--bs-highlight-color`
 * variables take the light row and are outside this helper's contract, as is a dark-mode
 * `#dee2e6` reading from the `.dropdown-menu-dark .dropdown-item` rule.
 * The helper maps record rows, not breakpoint-band states, at a 16 px root.
 * @example
 * ```ts
 * mapReading(document.body, 'padding-top', '16px', []) // '16px'
 * ```
 */
export function mapReading(
	element: Element,
	property: string,
	value: string,
	scales: readonly TokenScaleReading[],
): string {
	if (
		property === 'max-width' &&
		[...element.classList].some((name) => /^container(?:-(sm|md|lg|xl|xxl))?$/u.test(name))
	) {
		const row = scale.find(
			(candidate) => candidate.role.startsWith('container-') && candidate.literal === value,
		)
		if (row) return `${Number.parseFloat(row.value) * 16}px`
	}
	const reference = scales.find((row) => row.property === property && row.before === value)
	if (reference) return reference.after
	if (!property.endsWith('color') && !['fill', 'stroke', 'box-shadow'].includes(property))
		return value
	return value.replace(
		/(rgba?\()(\d+), (\d+), (\d+)([,)])/gu,
		(whole, prefix: string, red: string, green: string, blue: string, suffix: string) => {
			const lifted =
				'#' +
				[red, green, blue].map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')
			const dark = element.closest('[data-bs-theme]')?.getAttribute('data-bs-theme') === 'dark'
			const row =
				(dark
					? palette.find((candidate) => candidate.lifted === lifted && candidate.context === 'dark')
					: undefined) ??
				palette.find((candidate) => candidate.lifted === lifted && candidate.context === undefined)
			if (!row) return whole
			const hex = dark ? row.dark : row.light
			return (
				prefix +
				[1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16)).join(', ') +
				suffix
			)
		},
	)
}

/** Attributes a header departure to a token row or its font-dependent geometry.
 * @param departure - One changed longhand or box.
 * @param elements - The banner's element population in document order.
 * @param before - The normalized Bootstrap surface.
 * @param after - The normalized layered surface.
 * @param scales - Independently resolved scale references.
 * @returns The admitted token category, or undefined for a refused departure.
 * @throws Thrown when the `departure.element` index names no element or its surface entry is missing.
 * @example
 * ```ts
 * attributeChromeToken(departure, elements, before, after, readTokenScales()) // 'palette'
 * ```
 */
export function attributeChromeToken(
	departure: SurfaceDeparture,
	elements: readonly Element[],
	before: ReadonlyMap<string, string>,
	after: ReadonlyMap<string, string>,
	scales: readonly TokenScaleReading[],
): 'palette' | 'font' | 'radius' | 'shadow' | 'geometry' | undefined {
	const element = requireValue(elements[Number.parseInt(departure.element)])
	const { property } = departure
	if (departure.before === undefined || departure.after === undefined) return undefined
	if (
		scales.some(
			(row) =>
				row.property === property &&
				row.before === departure.before &&
				row.after === departure.after,
		)
	)
		return property === 'font-family' ? 'font' : property === 'box-shadow' ? 'shadow' : 'radius'
	if (
		(property.endsWith('color') || ['fill', 'stroke'].includes(property)) &&
		mapReading(element, property, departure.before, scales) === departure.after
	)
		return 'palette'
	if (
		![
			'box',
			'width',
			'height',
			'inline-size',
			'block-size',
			'line-height',
			'letter-spacing',
			'transform-origin',
			'perspective-origin',
			'top',
			'right',
			'bottom',
			'left',
		].includes(property) &&
		!/^(inset-|offset-|scroll-margin-)/u.test(property)
	)
		return undefined
	for (
		let ancestor: Element | null = element;
		ancestor !== null;
		ancestor = ancestor.parentElement
	) {
		const index = elements.indexOf(ancestor)
		const key = [...before.keys()].find(
			(candidate) => Number.parseInt(candidate) === index && !candidate.includes('::'),
		)
		if (key === undefined) continue
		const first = new Map(
			requireValue(before.get(key))
				.split(/\r\n|\n/u)
				.map(splitLine),
		).get('font-family')
		const second = new Map(
			requireValue(after.get(key))
				.split(/\r\n|\n/u)
				.map(splitLine),
		).get('font-family')
		if (
			first !== second &&
			scales.some(
				(row) => row.property === 'font-family' && row.before === first && row.after === second,
			)
		)
			return 'geometry'
	}
	return undefined
}

/** Carries a CSSOM rule with Chromium's parsed selectors and its cascade position. */
export interface PartitionRule {
	readonly rule: CSSStyleRule | CSSNestedDeclarations
	readonly selector: string
	readonly selectors: readonly SelectorReading[]
	readonly context: string
	readonly layer: string | undefined
	readonly order: number
}

/** Carries a nested rule with its enclosing selector, conditions, and layer. */
export interface PartitionEntry {
	readonly rule: CSSRule
	readonly selector: string
	readonly context: string
	readonly layer: string | undefined
}

/** Carries a matching physical declaration and the cascade rank that selected it. */
export interface PartitionDeclaration {
	readonly value: string
	readonly selector: string
	readonly names: readonly string[]
	readonly rank: readonly number[]
}

/** Names a failed clause with the element, face, and resolved values needed to reproduce it. */
export interface PartitionViolation {
	readonly key: string
	readonly longhand: string
	readonly face: Face
	readonly expected: string | undefined
	readonly read: string | undefined
	readonly clause: number
	readonly winner: 'bootstrap' | 'tailwindcss'
}

/** Counts checked comparisons and excluded longhands by clause and ruling. */
export interface PartitionResult {
	readonly violations: readonly PartitionViolation[]
	readonly clauses: Readonly<Record<number, number>>
	readonly skipped: Readonly<Record<number, Readonly<Record<string, number>>>>
	readonly differences: Readonly<Record<'utilities' | 'components', number>>
}

/**
 * Holds the visible label of the Stylesheets button that selects each face.
 *
 * @example
 * ```ts
 * FACE_LABELS.tailwindcss // 'Tailwind + layer'
 * ```
 */
export const FACE_LABELS: Readonly<Record<Face, string>> = Object.freeze({
	bootstrap: 'Bootstrap',
	unexcluded: 'Tailwind, no layer',
	tailwindcss: 'Tailwind + layer',
})

/** Names specimen frames; their descendant box population has no shared accessible role. */
export const SPECIMEN_SELECTOR = 'figure.card'

/** Names painted progress fills, which carry no accessible role of their own. */
export const PROGRESS_FILL_SELECTOR = ':scope > .progress-bar'

/** Names stacked tracks, whose container carries no accessible role. */
export const PROGRESS_STACK_SELECTOR = '.progress-stacked'

/** Names the stage and panels, which carry no accessible roles inside the named specimen. */
export const Z_INDEX_SELECTORS = Object.freeze({
	stage: '.card-body > .ratio',
	panels: '.z-3, .z-2, .z-1',
})

/** Lists shared names whose Bootstrap rule declares a percentage and whose Tailwind rule declares a spacing multiple. */
export const PERCENTAGE_NAMES: readonly string[] = Object.freeze([
	'w-25',
	'w-50',
	'w-75',
	'w-100',
	'h-25',
	'h-50',
	'h-75',
	'h-100',
	'top-50',
	'top-100',
	'bottom-50',
	'bottom-100',
	'start-50',
	'start-100',
	'end-50',
	'end-100',
])

/** Names class-bearing elements because a class inventory spans every accessible role. */
export const PERCENTAGE_SELECTOR = PERCENTAGE_NAMES.map((name) => `.${name}`).join(', ')

/** Carries an unclipped descendant's edges outside its specimen frame. */
export interface SpecimenOverflow {
	readonly figure: string
	readonly index: number
	readonly edges: readonly string[]
}

/** Carries a painted length and the length its announced geometry requires. */
export interface SpecimenLength {
	readonly subject: string
	readonly property: string
	readonly actual: number
	readonly expected: number
}

/**
 * Collects descendant border boxes that leave their figure by more than 1 px.
 * @param root - The specimen population's root.
 * @returns Findings in figure and descendant order, with sorted edge names.
 * @remarks Fixed boxes, unpainted boxes, and descendants of clipped ancestors are excluded.
 * The geometry census includes painted aria-hidden decoration, so an accessibility predicate
 * cannot select this population.
 * @example
 * ```ts
 * collectOverflows(document.body) // []
 * ```
 */
export function collectOverflows(root: ParentNode): readonly SpecimenOverflow[] {
	const findings: SpecimenOverflow[] = []
	for (const [ordinal, figure] of [...root.querySelectorAll(SPECIMEN_SELECTOR)].entries()) {
		const box = figure.getBoundingClientRect()
		if (box.width === 0 && box.height === 0) continue
		for (const [index, element] of [...figure.querySelectorAll('*')].entries()) {
			const style = getComputedStyle(element)
			if (style.position === 'fixed' || style.display === 'none' || style.visibility === 'hidden')
				continue
			const rect = element.getBoundingClientRect()
			if (rect.width === 0 && rect.height === 0) continue
			let clipped = false
			for (
				let ancestor = element.parentElement;
				ancestor !== null && ancestor !== figure;
				ancestor = ancestor.parentElement
			) {
				if (
					readStyle(ancestor, 'overflow-x') !== 'visible' ||
					readStyle(ancestor, 'overflow-y') !== 'visible'
				) {
					clipped = true
					break
				}
			}
			if (clipped) continue
			const edges = Object.entries({
				bottom: rect.bottom - box.bottom,
				left: box.left - rect.left,
				right: rect.right - box.right,
				top: box.top - rect.top,
			})
				.filter(([, distance]) => distance > 1)
				.map(([edge]) => edge)
				.sort()
			if (edges.length > 0)
				findings.push({
					figure:
						figure.getAttribute('aria-labelledby') ??
						`${figure.closest('section')?.id ?? 'SECTION'}#${ordinal + 1}`,
					index,
					edges,
				})
		}
	}
	return findings
}

/**
 * Parses an announced progress range into its fraction.
 * @param value - The aria-valuenow attribute.
 * @param minimum - The aria-valuemin attribute.
 * @param maximum - The aria-valuemax attribute.
 * @returns The fraction, or undefined when the range is invalid.
 * @example
 * ```ts
 * parseProgressFraction('30', '10', '90') // 0.25
 * ```
 */
export function parseProgressFraction(
	value: string | null,
	minimum: string | null,
	maximum: string | null,
): number | undefined {
	const current = parseNumber(value)
	const start = parseNumber(minimum)
	const end = parseNumber(maximum)
	if (
		current === undefined ||
		start === undefined ||
		end === undefined ||
		end <= start ||
		current < start ||
		current > end
	)
		return undefined
	return (current - start) / (end - start)
}

/**
 * Reads progress lengths against the fraction each track announces.
 * @param root - The page or independent control containing the progress tracks.
 * @returns One reading per track: its fill when standalone, or its segment within a stack.
 * @throws Thrown when a track has no fill, or its announced range is invalid.
 * @example
 * ```ts
 * readProgressLengths(document.body).every((row) => Math.abs(row.actual - row.expected) <= 1)
 * ```
 */
export function readProgressLengths(root: ParentNode): readonly SpecimenLength[] {
	return [...root.querySelectorAll('[role="progressbar"]')].flatMap((track) => {
		const fraction = parseProgressFraction(
			track.getAttribute('aria-valuenow'),
			track.getAttribute('aria-valuemin'),
			track.getAttribute('aria-valuemax'),
		)
		if (fraction === undefined) throw new Error('Progress range is invalid')
		const fill = requireValue(track.querySelector(PROGRESS_FILL_SELECTOR))
		const stack =
			track.parentElement?.matches(PROGRESS_STACK_SELECTOR) === true
				? track.parentElement
				: undefined
		const container = stack ?? track
		const content =
			container.getBoundingClientRect().width -
			['border-left-width', 'border-right-width', 'padding-left', 'padding-right'].reduce(
				(sum, property) => sum + readPixels(container, property),
				0,
			)
		const subject = readName(track)
		return [
			{
				subject,
				property: stack === undefined ? 'fill' : 'segment',
				actual: (stack === undefined ? fill : track).getBoundingClientRect().width,
				expected: content * fraction,
			},
		]
	})
}

/**
 * Reads each z-index panel's half-stage dimensions and anchored position.
 * @param figure - The named z-index specimen or an independent control.
 * @returns Dimension and position readings for every panel.
 * @throws Thrown when the stage is absent.
 * @example
 * ```ts
 * readPanelLengths(resolveSpecimen('Index over source order'))
 * ```
 */
export function readPanelLengths(figure: Element): readonly SpecimenLength[] {
	const stage = requireValue(figure.querySelector(Z_INDEX_SELECTORS.stage)).getBoundingClientRect()
	return [...figure.querySelectorAll(Z_INDEX_SELECTORS.panels)].flatMap((panel) => {
		const box = panel.getBoundingClientRect()
		const centered = panel.classList.contains('z-2')
		const origin = panel.classList.contains('z-3')
		const subject = origin ? 'z-3' : centered ? 'z-2' : 'z-1'
		return [
			{ subject, property: 'width', actual: box.width, expected: stage.width / 2 },
			{ subject, property: 'height', actual: box.height, expected: stage.height / 2 },
			{
				subject,
				property: 'x',
				actual: centered ? box.x + box.width / 2 : origin ? box.left : box.right,
				expected: centered ? stage.x + stage.width / 2 : origin ? stage.left : stage.right,
			},
			{
				subject,
				property: 'y',
				actual: centered ? box.y + box.height / 2 : origin ? box.top : box.bottom,
				expected: centered ? stage.y + stage.height / 2 : origin ? stage.top : stage.bottom,
			},
		]
	})
}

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
 * Lists the resolved values of the Tailwind specimens under the three faces.
 *
 * @remarks
 * The rows follow the specimen walk from spacing and shared names through preflight, curated
 * components, and responsive alignment. Narrow values replace the default below the reading's `minimum`.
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
		values: Object.freeze({ bootstrap: '12px', unexcluded: '32px', tailwindcss: '32px' }),
	}),
	Object.freeze({
		specimen: 'Bare inline code and small text',
		subject: '.card-body code',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '14px', unexcluded: '14px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: 'Bare inline code and small text',
		subject: '.card-body small',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '14px', unexcluded: '14px', tailwindcss: '12.8px' }),
	}),
	Object.freeze({
		specimen: 'Bare inline code and small text',
		subject: 'figcaption code',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '12.25px', unexcluded: '12.25px', tailwindcss: '14px' }),
	}),
	Object.freeze({
		specimen: 'Bare inline code and small text',
		subject: 'figcaption small',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '12.25px', unexcluded: '12.25px', tailwindcss: '11.2px' }),
	}),
	Object.freeze({
		specimen: 'Bare heading beside a heading class',
		subject: 'h5:not([class])',
		property: 'font-weight',
		values: Object.freeze({ bootstrap: '500', unexcluded: '500', tailwindcss: '400' }),
	}),
	Object.freeze({
		specimen: 'Bare heading beside a heading class',
		subject: 'h5:not([class])',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Bare heading beside a heading class',
		subject: 'h5:not([class])',
		property: 'line-height',
		values: Object.freeze({ bootstrap: '24px', unexcluded: '24px', tailwindcss: '19.2px' }),
	}),
	Object.freeze({
		specimen: 'Bare heading beside a heading class',
		subject: '.h5',
		property: 'font-weight',
		values: Object.freeze({ bootstrap: '500', unexcluded: '500', tailwindcss: '500' }),
	}),
	Object.freeze({
		specimen: 'Bare heading beside a heading class',
		subject: '.h5',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '8px' }),
	}),
	Object.freeze({
		specimen: 'Bare heading beside a heading class',
		subject: '.h5',
		property: 'line-height',
		values: Object.freeze({ bootstrap: '24px', unexcluded: '24px', tailwindcss: '24px' }),
	}),
	Object.freeze({
		specimen: 'Bare image and list',
		subject: 'ul',
		property: 'padding-left',
		values: Object.freeze({ bootstrap: '32px', unexcluded: '32px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Bare image and list',
		subject: 'ul',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Shared spacing, border, and radius',
		subject: '.border',
		property: 'border-top-color',
		values: Object.freeze({
			bootstrap: 'rgb(222, 226, 230)',
			unexcluded: 'rgb(222, 226, 230)',
			tailwindcss: 'rgb(209, 213, 220)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(73, 80, 87)',
			unexcluded: 'rgb(73, 80, 87)',
			tailwindcss: 'rgb(74, 85, 101)',
		}),
	}),
	Object.freeze({
		specimen: 'Tailwind dividers and vertical spacing',
		subject: 'li',
		property: 'border-bottom-color',
		values: Object.freeze({
			bootstrap: 'rgb(33, 37, 41)',
			unexcluded: 'rgb(33, 37, 41)',
			tailwindcss: 'rgb(3, 7, 18)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(222, 226, 230)',
			unexcluded: 'rgb(222, 226, 230)',
			tailwindcss: 'rgb(229, 231, 235)',
		}),
	}),
	Object.freeze({
		specimen: 'Border width without a border style',
		subject: '.border-1',
		property: 'border-top-color',
		values: Object.freeze({
			bootstrap: 'rgb(33, 37, 41)',
			unexcluded: 'rgb(33, 37, 41)',
			tailwindcss: 'rgb(3, 7, 18)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(222, 226, 230)',
			unexcluded: 'rgb(222, 226, 230)',
			tailwindcss: 'rgb(229, 231, 235)',
		}),
	}),
	Object.freeze({
		specimen: 'Shared spacing, border, and radius',
		subject: '.mt-3',
		property: 'margin-top',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '12px' }),
	}),
	Object.freeze({
		specimen: 'Shared spacing, border, and radius',
		subject: '.gap-4',
		property: 'column-gap',
		values: Object.freeze({ bootstrap: '24px', unexcluded: '24px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: 'Shared spacing, border, and radius',
		subject: '.rounded',
		property: 'border-top-left-radius',
		values: Object.freeze({ bootstrap: '6px', unexcluded: '6px', tailwindcss: '4px' }),
	}),
	Object.freeze({
		specimen: 'Collapse, a name both systems declare',
		subject: '.collapse',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', unexcluded: 'block', tailwindcss: 'block' }),
	}),
	Object.freeze({
		specimen: 'Collapse, a name both systems declare',
		subject: '.collapse',
		property: 'visibility',
		values: Object.freeze({ bootstrap: 'visible', unexcluded: 'collapse', tailwindcss: 'visible' }),
	}),
	Object.freeze({
		specimen: 'Container, a name both systems declare',
		subject: '.container',
		property: 'padding-left',
		values: Object.freeze({ bootstrap: '12px', unexcluded: '12px', tailwindcss: '12px' }),
	}),
	Object.freeze({
		specimen: 'Container, a name both systems declare',
		subject: '.container',
		property: 'max-width',
		values: Object.freeze({ bootstrap: '1140px', unexcluded: '1280px', tailwindcss: '1280px' }),
		narrow: Object.freeze({ bootstrap: 'none', unexcluded: 'none', tailwindcss: 'none' }),
	}),
	Object.freeze({
		specimen: 'Pill radius beside rounded-full',
		subject: 'button',
		property: 'border-top-left-radius',
		values: Object.freeze({ bootstrap: '800px', unexcluded: '800px', tailwindcss: '800px' }),
	}),
	Object.freeze({
		specimen: 'Tailwind grid in a card body',
		subject: '.grid',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', unexcluded: 'grid', tailwindcss: 'grid' }),
	}),
	Object.freeze({
		specimen: 'Tailwind variant at the md breakpoint',
		subject: '.md\\:flex',
		property: 'display',
		values: Object.freeze({ bootstrap: 'block', unexcluded: 'flex', tailwindcss: 'flex' }),
		narrow: Object.freeze({ bootstrap: 'block', unexcluded: 'block', tailwindcss: 'block' }),
	}),
	Object.freeze({
		specimen: 'Arbitrary margin value',
		subject: '.mt-\\[1rem\\]',
		property: 'margin-top',
		values: Object.freeze({ bootstrap: '0px', unexcluded: '16px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: 'Bare heading beside a heading class',
		subject: 'h5:not([class])',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '20px', unexcluded: '20px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: 'Bare heading beside a heading class',
		subject: '.h5',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '20px', unexcluded: '20px', tailwindcss: '20px' }),
	}),
	Object.freeze({
		specimen: "Bootstrap card on Tailwind's reset",
		subject: '.card-title',
		property: 'font-weight',
		values: Object.freeze({ bootstrap: '500', unexcluded: '500', tailwindcss: '500' }),
	}),
	Object.freeze({
		specimen: "Bootstrap card on Tailwind's reset",
		subject: '.card-text',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: "Bootstrap card on Tailwind's reset",
		subject: 'p:not([class])',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Bare image and list',
		subject: 'img',
		property: 'display',
		values: Object.freeze({ bootstrap: 'inline', unexcluded: 'block', tailwindcss: 'block' }),
	}),
	Object.freeze({
		specimen: 'Bare image and list',
		subject: 'ul',
		property: 'list-style-type',
		values: Object.freeze({ bootstrap: 'disc', unexcluded: 'none', tailwindcss: 'none' }),
	}),
	Object.freeze({
		specimen: 'Icon in a Bootstrap button',
		subject: 'svg.bi',
		property: 'display',
		values: Object.freeze({ bootstrap: 'inline', unexcluded: 'block', tailwindcss: 'inline' }),
	}),
	Object.freeze({
		specimen: 'Hidden attribute with a display utility',
		subject: '[hidden]',
		property: 'display',
		values: Object.freeze({ bootstrap: 'flex', unexcluded: 'none', tailwindcss: 'none' }),
	}),
	Object.freeze({
		specimen: 'Border width without a border style',
		subject: '.border-1',
		property: 'border-top-width',
		values: Object.freeze({ bootstrap: '0px', unexcluded: '1px', tailwindcss: '1px' }),
	}),
	Object.freeze({
		specimen: 'Responsive alignment at the md breakpoint',
		subject: '.text-center.text-md-start',
		property: 'text-align',
		values: Object.freeze({ bootstrap: 'left', unexcluded: 'left', tailwindcss: 'left' }),
		narrow: Object.freeze({ bootstrap: 'center', unexcluded: 'center', tailwindcss: 'center' }),
	}),
	Object.freeze({
		specimen: 'Image in a Bootstrap figure',
		subject: 'img.figure-img',
		property: 'display',
		values: Object.freeze({ bootstrap: 'inline', unexcluded: 'block', tailwindcss: 'inline' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap modal and offcanvas titles',
		subject: '.modal-title',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '20px', unexcluded: '20px', tailwindcss: '20px' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap modal and offcanvas titles',
		subject: '.modal-title',
		property: 'font-weight',
		values: Object.freeze({ bootstrap: '500', unexcluded: '500', tailwindcss: '500' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap modal and offcanvas titles',
		subject: '.offcanvas-title',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '20px', unexcluded: '20px', tailwindcss: '20px' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap modal and offcanvas titles',
		subject: '.offcanvas-title',
		property: 'font-weight',
		values: Object.freeze({ bootstrap: '500', unexcluded: '500', tailwindcss: '500' }),
	}),
	Object.freeze({
		specimen: 'Link in a Bootstrap alert',
		subject: '.alert-link',
		property: 'text-decoration-line',
		values: Object.freeze({
			bootstrap: 'underline',
			unexcluded: 'underline',
			tailwindcss: 'underline',
		}),
	}),
	Object.freeze({
		specimen: 'Bootstrap pagination list',
		subject: '.pagination',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: 'Bootstrap table with bare cells',
		subject: 'th',
		property: 'border-bottom-color',
		values: Object.freeze({
			bootstrap: 'rgb(222, 226, 230)',
			unexcluded: 'rgb(222, 226, 230)',
			tailwindcss: 'rgb(209, 213, 220)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(73, 80, 87)',
			unexcluded: 'rgb(73, 80, 87)',
			tailwindcss: 'rgb(74, 85, 101)',
		}),
	}),
	Object.freeze({
		specimen: 'Bootstrap table with bare cells',
		subject: 'td',
		property: 'border-bottom-color',
		values: Object.freeze({
			bootstrap: 'rgb(222, 226, 230)',
			unexcluded: 'rgb(222, 226, 230)',
			tailwindcss: 'rgb(209, 213, 220)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(73, 80, 87)',
			unexcluded: 'rgb(73, 80, 87)',
			tailwindcss: 'rgb(74, 85, 101)',
		}),
	}),
	Object.freeze({
		specimen: 'Bootstrap checkbox',
		subject: '.form-check-input',
		property: 'color',
		values: Object.freeze({
			bootstrap: 'rgb(0, 0, 0)',
			unexcluded: 'rgb(33, 37, 41)',
			tailwindcss: 'rgb(0, 0, 0)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(255, 255, 255)',
			unexcluded: 'rgb(222, 226, 230)',
			tailwindcss: 'rgb(255, 255, 255)',
		}),
	}),
	Object.freeze({
		specimen: 'Tailwind color, ring, shadow, and size',
		subject: '.size-12',
		property: 'width',
		values: Object.freeze({ bootstrap: '0px', unexcluded: '48px', tailwindcss: '48px' }),
	}),
	Object.freeze({
		specimen: 'Tailwind color, ring, shadow, and size',
		subject: '.size-12',
		property: 'height',
		values: Object.freeze({ bootstrap: '0px', unexcluded: '48px', tailwindcss: '48px' }),
	}),
	Object.freeze({
		specimen: 'Tailwind color, ring, shadow, and size',
		subject: '.size-12',
		property: 'border-top-left-radius',
		values: Object.freeze({
			bootstrap: '0px',
			unexcluded: '3.35544e+07px',
			tailwindcss: '3.35544e+07px',
		}),
	}),
	Object.freeze({
		specimen: 'Tailwind color, ring, shadow, and size',
		subject: '.bg-sky-500',
		property: 'background-color',
		values: Object.freeze({
			bootstrap: 'rgba(0, 0, 0, 0)',
			unexcluded: 'oklch(0.685 0.169 237.323)',
			tailwindcss: 'oklch(0.685 0.169 237.323)',
		}),
	}),
	Object.freeze({
		specimen: 'Tailwind color, ring, shadow, and size',
		subject: '.shadow-xl',
		property: 'box-shadow',
		values: Object.freeze({
			bootstrap: 'none',
			unexcluded:
				'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 20px 25px -5px, rgba(0, 0, 0, 0.1) 0px 8px 10px -6px',
			tailwindcss:
				'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 20px 25px -5px, rgba(0, 0, 0, 0.1) 0px 8px 10px -6px',
		}),
	}),
	Object.freeze({
		specimen: 'Tailwind color, ring, shadow, and size',
		subject: '.ring-2',
		property: 'box-shadow',
		values: Object.freeze({
			bootstrap: 'none',
			unexcluded:
				'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, oklch(0.685 0.169 237.323) 0px 0px 0px 2px, rgba(0, 0, 0, 0) 0px 0px 0px 0px',
			tailwindcss:
				'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, oklch(0.685 0.169 237.323) 0px 0px 0px 2px, rgba(0, 0, 0, 0) 0px 0px 0px 0px',
		}),
	}),
	Object.freeze({
		specimen: 'Tailwind color, ring, shadow, and size',
		subject: '.tracking-wide',
		property: 'letter-spacing',
		values: Object.freeze({ bootstrap: 'normal', unexcluded: '0.4px', tailwindcss: '0.4px' }),
	}),
	Object.freeze({
		specimen: 'Tailwind dividers and vertical spacing',
		subject: '.divide-y > li',
		property: 'border-bottom-width',
		values: Object.freeze({ bootstrap: '0px', unexcluded: '1px', tailwindcss: '1px' }),
	}),
	Object.freeze({
		specimen: 'Tailwind dividers and vertical spacing',
		subject: '.space-y-2 > div',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '0px', unexcluded: '8px', tailwindcss: '8px' }),
	}),
	Object.freeze({
		specimen: "Description list in Bootstrap's markup",
		subject: 'dl.row',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: "Description list in Bootstrap's markup",
		subject: 'dd.col-sm-9',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: "Description list in Bootstrap's markup",
		subject: 'dd.col-sm-8',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Primary button, page link, and focus ring',
		subject: '.btn-primary',
		property: 'background-color',
		values: {
			bootstrap: 'rgb(13, 110, 253)',
			unexcluded: 'rgb(13, 110, 253)',
			tailwindcss: 'rgb(21, 93, 252)',
		},
	}),
	Object.freeze({
		specimen: 'Primary button, page link, and focus ring',
		subject: 'a',
		property: 'color',
		values: {
			bootstrap: 'rgb(13, 110, 253)',
			unexcluded: 'rgb(13, 110, 253)',
			tailwindcss: 'rgb(21, 93, 252)',
		},
		dark: {
			bootstrap: 'rgb(110, 168, 254)',
			unexcluded: 'rgb(110, 168, 254)',
			tailwindcss: 'rgb(142, 197, 255)',
		},
	}),
	Object.freeze({
		specimen: 'Primary button, page link, and focus ring',
		subject: 'a',
		property: '--bs-focus-ring-color',
		values: {
			bootstrap: 'rgba(13, 110, 253, 0.25)',
			unexcluded: 'rgba(13, 110, 253, 0.25)',
			tailwindcss: 'rgba(21, 93, 252, 0.25)',
		},
	}),
	Object.freeze({
		specimen: 'Link in a Bootstrap alert',
		subject: '.alert',
		property: 'color',
		values: {
			bootstrap: 'rgb(5, 81, 96)',
			unexcluded: 'rgb(5, 81, 96)',
			tailwindcss: 'rgb(0, 95, 120)',
		},
		dark: {
			bootstrap: 'rgb(110, 223, 246)',
			unexcluded: 'rgb(110, 223, 246)',
			tailwindcss: 'rgb(83, 234, 253)',
		},
	}),
	Object.freeze({
		specimen: 'Link in a Bootstrap alert',
		subject: '.alert',
		property: 'background-color',
		values: {
			bootstrap: 'rgb(207, 244, 252)',
			unexcluded: 'rgb(207, 244, 252)',
			tailwindcss: 'rgb(206, 250, 254)',
		},
		dark: {
			bootstrap: 'rgb(3, 40, 48)',
			unexcluded: 'rgb(3, 40, 48)',
			tailwindcss: 'rgb(5, 51, 69)',
		},
	}),
	Object.freeze({
		specimen: 'Primary table colors',
		subject: 'td',
		property: 'background-color',
		values: {
			bootstrap: 'rgb(207, 226, 255)',
			unexcluded: 'rgb(207, 226, 255)',
			tailwindcss: 'rgb(219, 234, 254)',
		},
	}),
	Object.freeze({
		specimen: 'Primary table colors',
		subject: 'td',
		property: 'color',
		values: { bootstrap: 'rgb(0, 0, 0)', unexcluded: 'rgb(0, 0, 0)', tailwindcss: 'rgb(0, 0, 0)' },
	}),
	Object.freeze({
		specimen: 'Radius and shadow scales',
		subject: '.toast',
		property: 'border-top-left-radius',
		values: { bootstrap: '16px', unexcluded: '16px', tailwindcss: '16px' },
	}),
	Object.freeze({
		specimen: 'Radius and shadow scales',
		subject: '.toast',
		property: 'box-shadow',
		values: {
			bootstrap: 'rgba(0, 0, 0, 0.15) 0px 8px 16px 0px',
			unexcluded: 'rgba(0, 0, 0, 0.15) 0px 8px 16px 0px',
			tailwindcss: 'rgba(0, 0, 0, 0.1) 0px 4px 6px -1px, rgba(0, 0, 0, 0.1) 0px 2px 4px -2px',
		},
	}),
	Object.freeze({
		specimen: 'Radius and shadow scales',
		subject: '.toast',
		property: 'font-family',
		values: {
			bootstrap:
				'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
			unexcluded:
				'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
			tailwindcss:
				'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
		},
	}),
	Object.freeze({
		specimen: 'Mapped sm breakpoint',
		subject: 'p',
		property: 'text-align',
		values: { bootstrap: 'left', unexcluded: 'left', tailwindcss: 'left' },
		narrow: { bootstrap: 'center', unexcluded: 'center', tailwindcss: 'center' },
		minimum: { bootstrap: 576, unexcluded: 576, tailwindcss: 640 },
	}),
	Object.freeze({
		specimen: 'Container widths',
		subject: '.container-sm',
		property: 'max-width',
		values: Object.freeze({ bootstrap: '1140px', unexcluded: '1140px', tailwindcss: '1280px' }),
		narrow: Object.freeze({ bootstrap: 'none', unexcluded: 'none', tailwindcss: 'none' }),
		minimum: Object.freeze({ bootstrap: 576, unexcluded: 576, tailwindcss: 640 }),
	}),
	Object.freeze({
		specimen: 'Breakpoint scroll wrappers',
		subject: '.table-responsive-sm',
		property: 'overflow-x',
		values: Object.freeze({ bootstrap: 'visible', unexcluded: 'visible', tailwindcss: 'visible' }),
		narrow: Object.freeze({ bootstrap: 'auto', unexcluded: 'auto', tailwindcss: 'auto' }),
		minimum: Object.freeze({ bootstrap: 576, unexcluded: 576, tailwindcss: 640 }),
	}),
	Object.freeze({
		specimen: 'Hierarchy depth',
		subject: 'a',
		property: 'text-decoration-line',
		values: Object.freeze({
			bootstrap: 'underline',
			unexcluded: 'underline',
			tailwindcss: 'underline',
		}),
	}),
	Object.freeze({
		specimen: 'Hierarchy depth',
		subject: 'a',
		property: 'color',
		values: Object.freeze({
			bootstrap: 'rgb(13, 110, 253)',
			unexcluded: 'rgb(13, 110, 253)',
			tailwindcss: 'rgb(21, 93, 252)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(110, 168, 254)',
			unexcluded: 'rgb(110, 168, 254)',
			tailwindcss: 'rgb(142, 197, 255)',
		}),
	}),
	Object.freeze({
		specimen: 'Media row with a stretched link',
		subject: 'img.flex-shrink-0',
		property: 'height',
		values: Object.freeze({ bootstrap: '64px', unexcluded: '64px', tailwindcss: '64px' }),
	}),
	Object.freeze({
		specimen: 'Shadow sizes',
		subject: '.shadow',
		property: 'box-shadow',
		values: {
			bootstrap: 'rgba(0, 0, 0, 0.15) 0px 8px 16px 0px',
			unexcluded: 'rgba(0, 0, 0, 0.15) 0px 8px 16px 0px',
			tailwindcss:
				'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 1px 3px 0px, rgba(0, 0, 0, 0.1) 0px 1px 2px -1px',
		},
	}),
	Object.freeze({
		specimen: 'Shadow sizes',
		subject: '.shadow-sm',
		property: 'box-shadow',
		values: {
			bootstrap: 'rgba(0, 0, 0, 0.075) 0px 2px 4px 0px',
			unexcluded: 'rgba(0, 0, 0, 0.075) 0px 2px 4px 0px',
			tailwindcss:
				'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 1px 3px 0px, rgba(0, 0, 0, 0.1) 0px 1px 2px -1px',
		},
	}),
	Object.freeze({
		specimen: 'Shadow sizes',
		subject: '.shadow-lg',
		property: 'box-shadow',
		values: {
			bootstrap: 'rgba(0, 0, 0, 0.176) 0px 16px 48px 0px',
			unexcluded: 'rgba(0, 0, 0, 0.176) 0px 16px 48px 0px',
			tailwindcss:
				'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 10px 15px -3px, rgba(0, 0, 0, 0.1) 0px 4px 6px -4px',
		},
	}),
	Object.freeze({
		specimen: 'Shadow sizes',
		subject: '.shadow',
		property: '--bs-box-shadow',
		values: {
			bootstrap: '0 0.5rem 1rem rgba(0, 0, 0, 0.15)',
			unexcluded: '0 0.5rem 1rem rgba(0, 0, 0, 0.15)',
			tailwindcss: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
		},
	}),
	Object.freeze({
		specimen: 'On a card and a badge',
		subject: '.card.text-bg-dark',
		property: 'background-color',
		values: {
			bootstrap: 'rgb(33, 37, 41)',
			unexcluded: 'rgb(33, 37, 41)',
			tailwindcss: 'rgb(3, 7, 18)',
		},
	}),
	Object.freeze({
		specimen: 'On a card and a badge',
		subject: '.card-header',
		property: 'border-bottom-color',
		values: {
			bootstrap: 'rgba(0, 0, 0, 0.176)',
			unexcluded: 'rgba(0, 0, 0, 0.176)',
			tailwindcss: 'rgba(0, 0, 0, 0.176)',
		},
		dark: {
			bootstrap: 'rgba(255, 255, 255, 0.15)',
			unexcluded: 'rgba(255, 255, 255, 0.15)',
			tailwindcss: 'rgba(255, 255, 255, 0.15)',
		},
	}),
	Object.freeze({
		specimen: 'Gutters on both axes',
		subject: '.g-5',
		property: '--bs-gutter-x',
		values: { bootstrap: '3rem', unexcluded: '3rem', tailwindcss: '3rem' },
	}),
	Object.freeze({
		specimen: 'Gap',
		subject: '.gap-5',
		property: 'gap',
		values: { bootstrap: '48px', unexcluded: '48px', tailwindcss: '20px' },
	}),
	Object.freeze({
		specimen: 'Lead and inline text',
		subject: 'p.lead',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: 'Lead and inline text',
		subject: 'p:not([class])',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Unstyled and inline lists',
		subject: 'ul.list-unstyled ul',
		property: 'list-style-type',
		values: Object.freeze({ bootstrap: 'circle', unexcluded: 'none', tailwindcss: 'none' }),
	}),
	Object.freeze({
		specimen: 'Unstyled and inline lists',
		subject: 'ul.list-unstyled ul',
		property: 'padding-left',
		values: Object.freeze({ bootstrap: '32px', unexcluded: '32px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: "Description list in Bootstrap's markup",
		subject: 'dd.col-sm-9 p',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Heading and additional content',
		subject: '.alert > p:not([class])',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Heading and additional content',
		subject: '.alert > hr',
		property: 'margin-top',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Heading and additional content',
		subject: '.alert > hr',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: "Alert heading in Bootstrap's markup",
		subject: '.alert > p:not([class])',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: "Alert heading in Bootstrap's markup",
		subject: '.alert > hr',
		property: 'margin-top',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: "Alert heading in Bootstrap's markup",
		subject: '.alert > hr',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Slides with indicators, controls, and captions',
		subject: '.carousel-caption p',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Radios',
		subject: 'legend',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Inline checks',
		subject: 'legend',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Toggle buttons',
		subject: 'legend',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Disabled fieldset',
		subject: 'legend',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Multiple selection',
		subject: 'option',
		property: 'padding-left',
		values: Object.freeze({ bootstrap: '2px', unexcluded: '0px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Multiple selection',
		subject: 'option',
		property: 'padding-bottom',
		values: Object.freeze({ bootstrap: '1px', unexcluded: '0px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Top caption and group divider',
		subject: 'caption',
		property: 'padding-top',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Top caption and group divider',
		subject: 'caption',
		property: 'padding-bottom',
		values: Object.freeze({ bootstrap: '8px', unexcluded: '8px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Scrollable body',
		subject: '.modal-body p:not([class])',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
	}),
	Object.freeze({
		specimen: 'Fixed text colors',
		subject: '.text-bg-light',
		property: 'background-color',
		values: Object.freeze({
			bootstrap: 'rgb(255, 255, 255)',
			unexcluded: 'rgb(255, 255, 255)',
			tailwindcss: 'rgb(249, 250, 251)',
		}),
	}),
	Object.freeze({
		specimen: 'Subtle border colors',
		subject: '.border-secondary-subtle',
		property: 'border-top-color',
		values: Object.freeze({
			bootstrap: 'rgb(196, 200, 203)',
			unexcluded: 'rgb(196, 200, 203)',
			tailwindcss: 'rgb(229, 231, 235)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(65, 70, 75)',
			unexcluded: 'rgb(65, 70, 75)',
			tailwindcss: 'rgb(30, 41, 57)',
		}),
	}),
	Object.freeze({
		specimen: 'Subtle border colors',
		subject: '.border-light-subtle',
		property: 'border-top-color',
		values: Object.freeze({
			bootstrap: 'rgb(233, 236, 239)',
			unexcluded: 'rgb(233, 236, 239)',
			tailwindcss: 'rgb(229, 231, 235)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(73, 80, 87)',
			unexcluded: 'rgb(73, 80, 87)',
			tailwindcss: 'rgb(74, 85, 101)',
		}),
	}),
	Object.freeze({
		specimen: 'Subtle border colors',
		subject: '.border-dark-subtle',
		property: 'border-top-color',
		values: Object.freeze({
			bootstrap: 'rgb(173, 181, 189)',
			unexcluded: 'rgb(173, 181, 189)',
			tailwindcss: 'rgb(153, 161, 175)',
		}),
		dark: Object.freeze({
			bootstrap: 'rgb(52, 58, 64)',
			unexcluded: 'rgb(52, 58, 64)',
			tailwindcss: 'rgb(30, 41, 57)',
		}),
	}),
	Object.freeze({
		specimen: "Carousel caption in Bootstrap's markup",
		subject: '.carousel-caption h5',
		property: 'font-size',
		values: Object.freeze({ bootstrap: '20px', unexcluded: '20px', tailwindcss: '16px' }),
	}),
	Object.freeze({
		specimen: "Carousel caption in Bootstrap's markup",
		subject: '.carousel-caption h5',
		property: 'font-weight',
		values: Object.freeze({ bootstrap: '500', unexcluded: '500', tailwindcss: '400' }),
	}),
	Object.freeze({
		specimen: "Carousel caption in Bootstrap's markup",
		subject: '.carousel-caption p',
		property: 'margin-bottom',
		values: Object.freeze({ bootstrap: '16px', unexcluded: '16px', tailwindcss: '0px' }),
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
		page.getByRole('banner').getByRole('heading', { level: 1 }).element(),
		requireValue(region.querySelector(':scope > p'), 'Containers carries no lead'),
		requireValue(figure.querySelector('figcaption > span'), 'The specimen carries no title'),
		resolveRendered('link', 'Containers'),
	])
}

/**
 * Opens the mounted showcase's Contents drawer when its disclosure renders and is folded.
 * @returns A promise that resolves after the drawer settles open, or immediately for an open
 * disclosure or the wide sidebar.
 * @throws Thrown when the mounted drawer is missing or does not settle within `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await openContents()
 * collectContrastSubjects()
 * ```
 */
export async function openContents(): Promise<void> {
	const summary = document.querySelector('summary[aria-controls="contents-panel"]')
	if (summary === null || !isRendered(summary) || summary.parentElement?.hasAttribute('open'))
		return
	await clickDisclosure('Contents')
	const panel = requireValue(document.getElementById('contents-panel'))
	await waitForCondition(
		'the Contents drawer settles open',
		() =>
			readStyle(panel, 'visibility') === 'visible' &&
			panel.classList.contains('show') &&
			!panel.classList.contains('showing') &&
			!panel.classList.contains('hiding'),
		COMPONENT_WAIT,
	)
}

/**
 * Opens the mounted Contents index and follows one of its section links.
 * @param name - The section link's exact accessible name.
 * @returns A promise that resolves after the drawer folds, or after the sidebar link is clicked.
 * @throws Thrown when the link is unreachable or the drawer does not settle within `COMPONENT_WAIT`.
 * @example
 * ```ts
 * await clickContents('Accordion')
 * location.hash // '#accordion'
 * ```
 */
export async function clickContents(name: string): Promise<void> {
	await openContents()
	// The shared scoped helper uses substring matching (Background also matches Color and background).
	await page
		.getByRole('region', { name: 'Contents', exact: true })
		.getByRole('link', { name, exact: true })
		.click()
	const summary = requireValue(document.querySelector('summary[aria-controls="contents-panel"]'))
	if (!isRendered(summary)) return
	const panel = requireValue(document.getElementById('contents-panel'))
	await waitForCondition(
		'the Contents drawer settles folded',
		() =>
			readStyle(panel, 'visibility') === 'hidden' &&
			!['show', 'showing', 'hiding'].some((token) => panel.classList.contains(token)),
		COMPONENT_WAIT,
	)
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
	destroyShowcase()
	const showcase = new Showcase(document)
	showcase.start()
	mounted = showcase
	return showcase
}

/**
 * Mounts the showcase at a journey's viewport and selects its theme through the header.
 * @param variant - The project's declared theme and viewport.
 * @param motion - If `true`, requires default motion; if `false`, stages reduced motion.
 * @returns The mounted showcase after its theme and paint settle.
 * @example
 * ```ts
 * await buildJourney({ name: 'dark-390', width: 390, height: 844 }, true)
 * ```
 */
export async function buildJourney(variant: JourneyVariant, motion: boolean): Promise<Showcase> {
	if (!motion) await stageMedia({ motion: false })
	else if (matchMedia('(prefers-reduced-motion: reduce)').matches)
		throw new Error('Default-motion journey found reduced motion')
	await page.viewport(variant.width, variant.height)
	const showcase = await buildShowcase()
	await applyTheme(variant.name)
	return showcase
}

/**
 * Indexes the rendered role population by accessible name, refusing absent or repeated requests.
 * @param role - The role whose population is resolved.
 * @param options - The role options applied to that population.
 * @returns A lookup requiring exactly one element for each requested name.
 * @throws Thrown when the requested name has no match or has multiple matches.
 * @example
 * ```ts
 * indexByName('heading', { level: 3 })('Containers')
 * ```
 */
export function indexByName(
	role: Parameters<typeof page.getByRole>[0],
	options: Parameters<typeof page.getByRole>[1] = {},
): (name: string) => Element {
	const names = new Map<string, Element[]>()
	for (const element of page.getByRole(role, options).elements()) {
		const name = readName(element)
		const matches = names.get(name) ?? []
		matches.push(element)
		names.set(name, matches)
	}
	return (name) => {
		const matches = names.get(name) ?? []
		if (matches.length !== 1)
			throw new Error(`Role ${role} name "${name}" resolves to ${matches.length} elements`)
		return requireValue(matches[0])
	}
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
	await pressKeys('{Tab}')
	const reached = await walkShowcaseFocus((focused) => {
		if (!isReachable(focused) || !isRendered(focused))
			throw new Error('Tab reached a hidden or disabled stop')
		return readRole(focused) === role && readName(focused) === name
	})
	const destination = reached.at(-1)
	if (destination && readRole(destination) === role && readName(destination) === name)
		return destination
	throw new Error(
		`Tab never reached ${role} "${name}": ${reached.map((element) => `${readRole(element)}:${readName(element)}`).join(' > ')}`,
	)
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
	componentRegions.clear()
	journeyVeneer?.destroy()
	journeyVeneer = undefined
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
 * Reads the face the Stylesheets buttons announce as selected.
 *
 * @returns The face whose button announces itself pressed.
 * @throws Thrown when the count of pressed face buttons is not exactly one.
 *
 * @example
 * ```ts
 * readFace() // 'bootstrap'
 * ```
 */
export function readFace(): Face {
	const selected: Face[] = []
	for (const face of Object.keys(FACE_LABELS)) {
		if (isFace(face) && readPressed(FACE_LABELS[face])) selected.push(face)
	}
	if (selected.length !== 1) {
		throw new Error(`The Stylesheets buttons announce ${selected.length} faces as pressed`)
	}
	return requireValue(selected[0])
}

// Accepts only a key of the announced face labels.
function isFace(value: string): value is Face {
	return Object.hasOwn(FACE_LABELS, value)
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
	await waitForAnimations(document.body, COMPONENT_WAIT)
}

/**
 * Selects a face through its Stylesheets button and waits for the settled paint.
 *
 * @param face - The face to select.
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
 * resolveSpecimen('Collapse, a name both systems declare').localName // 'figure'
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
 * Resolves the value one Tailwind reading expects under a face at a viewport width.
 *
 * @param reading - The reading.
 * @param face - The selected face or the unexcluded control compile.
 * @param width - The viewport width in pixels.
 * @param theme - The color mode. Default: the mounted showcase's color mode.
 * @returns The `narrow` value below the face's declared `minimum`, and the `values` entry otherwise;
 * a declared `dark` entry takes precedence in dark color mode. Default: `TAILWIND_MEDIUM` for `minimum`.
 *
 * @example
 * ```ts
 * resolveExpectation(reading, 'tailwindcss', 390)
 * ```
 */
export function resolveExpectation(
	reading: TailwindReading,
	face: Face,
	width: number,
	theme: Theme = document.documentElement.getAttribute('data-bs-theme') === 'dark'
		? 'dark'
		: 'light',
): string {
	if (theme === 'dark' && reading.dark !== undefined) return reading.dark[face]
	const values =
		width < (reading.minimum?.[face] ?? TAILWIND_MEDIUM)
			? (reading.narrow ?? reading.values)
			: reading.values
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
	return requireValue(readTailwindSet([reading])[0])
}

/**
 * Reads a set of Tailwind values with one exact-name resolution per specimen title.
 *
 * @param readings - The readings in their output order.
 * @returns The resolved values in reading order.
 * @throws Thrown when a specimen does not resolve or holds no reading subject.
 *
 * @example
 * ```ts
 * readTailwindSet([]) // []
 * ```
 */
export function readTailwindSet(readings: readonly TailwindReading[]): readonly string[] {
	const figures = new Map<string, HTMLElement>()
	return readings.map((reading) => {
		let figure = figures.get(reading.specimen)
		if (figure === undefined) {
			figure = resolveSpecimen(reading.specimen)
			figures.set(reading.specimen, figure)
		}
		const subject = requireValue(
			figure.querySelector(reading.subject),
			`Specimen "${reading.specimen}" holds no ${reading.subject}`,
		)
		return readStyle(subject, reading.property)
	})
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
 * Collects the blocks of the main region that precede the Tailwind group.
 *
 * @returns The group headings and sections in page order.
 * @throws Thrown when the page renders no main region or no Tailwind heading.
 *
 * @remarks
 * The population is the children of each group block the main region holds, a population that
 * carries no single role, so it is walked through the platform's child lists. The separate Tailwind
 * specimen readings own the Tailwind group, so this walk stops at its heading.
 *
 * @example
 * ```ts
 * collectBootstrapGroups()[0]?.id // 'group-layout'
 * ```
 */
export function collectBootstrapGroups(): readonly Element[] {
	const main = page.getByRole('main').element()
	const heading = page.getByRole('heading', { name: 'Tailwind', exact: true, level: 2 }).element()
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
	if (
		['block', 'list-item', 'inline-block', 'table-cell', 'table-caption'].includes(
			getComputedStyle(element).display,
		) &&
		[...element.childNodes].some(
			(node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
		)
	)
		pseudos.push('::first-letter', '::first-line')
	return Object.freeze(pseudos)
}

/**
 * Reads the computed longhands and the block-relative box of every element in a set of blocks.
 *
 * @param blocks - The mounted top-level blocks, each carrying an id.
 * @param labels - Optional stable names for anonymous chrome and generated tip roots.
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
	labels?: readonly string[],
): ReadonlyMap<string, ReadonlyMap<string, string>> {
	window.scrollTo(0, 0)
	const running = document.getAnimations().filter((animation) => animation.playState === 'running')
	for (const animation of running) {
		animation.pause()
		animation.currentTime = 0
	}
	try {
		const surface = new Map<string, ReadonlyMap<string, string>>()
		for (const [blockIndex, block] of blocks.entries()) {
			const label = labels?.[blockIndex] ?? block.id
			if (label === '') throw new Error(`A ${block.localName} block carries no id`)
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
			surface.set(label, reading)
		}
		return surface
	} finally {
		for (const animation of running) animation.play()
	}
}

/** Reads the page chrome with identical selected-face announcements under each face.
 * @remarks The intentional Tailwind-only examples are excluded from the grid's height during
 * this reading, as they are from the Bootstrap section comparison. Their own matrix reads them.
 * @param face - The announced face whose selected buttons and status are normalized for comparison.
 * @param header - If true, reads only the banner; if false, also reads the skip link and contents.
 * @returns Every chrome element and generated pseudo, with the page's authored attributes restored.
 */
export async function readShowcaseChrome(
	face: Face,
	header = false,
): Promise<ReturnType<typeof readSurface>> {
	const choices = page
		.getByRole('group', { name: 'Stylesheets', exact: true })
		.getByRole('button')
		.elements()
	const saved = choices.map((element) => ({
		element,
		classes: element.getAttribute('class'),
		pressed: element.getAttribute('aria-pressed'),
	}))
	const status = page.getByRole('status', { name: 'Showcase state', exact: true }).element()
	const text = status.textContent
	const tailwind = requireValue(document.getElementById('tailwindcss'))
	const hidden = tailwind.getAttribute('hidden')
	try {
		tailwind.hidden = true
		for (const element of choices) {
			const selected = element instanceof HTMLButtonElement && element.value === face
			element.classList.toggle('active', selected)
			element.setAttribute('aria-pressed', String(selected))
		}
		status.textContent = `${FACE_LABELS[face]}, ${readTheme()} color mode`
		await waitForAnimations(page.getByRole('banner').element(), COMPONENT_WAIT)
		await waitForPaint()
		return readSurface(
			header
				? [page.getByRole('banner').element()]
				: [
						page.getByRole('banner').element(),
						page.getByRole('link', { name: 'Skip to content', exact: true }).element(),
						page.getByRole('region', { name: 'Contents', exact: true }).element(),
					],
			['chrome-banner', 'chrome-skip', 'chrome-contents'],
		)
	} finally {
		for (const { element, classes, pressed } of saved) {
			if (classes === null) element.removeAttribute('class')
			else element.setAttribute('class', classes)
			if (pressed === null) element.removeAttribute('aria-pressed')
			else element.setAttribute('aria-pressed', pressed)
		}
		status.textContent = text
		if (hidden === null) tailwind.removeAttribute('hidden')
		else tailwind.setAttribute('hidden', hidden)
		await waitForAnimations(page.getByRole('banner').element(), COMPONENT_WAIT)
	}
}

/** Reads a live component section and its inserted description, normalizing generated identifiers.
 * @param context - The specimen driven through its interface.
 * @returns Computed longhands, pseudos, and geometry for the section and inserted tip.
 */
export async function readOpenShowcase(
	context: ComponentSpecimen,
): Promise<ReturnType<typeof readSurface>> {
	window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
	await settleShowcaseScroll()
	await waitForPaint()
	const roots = [page.getByRole('region', { name: context.region, exact: true }).element()]
	const description = context.buttons?.get(context.control)?.getAttribute('aria-describedby')
	if (description) roots.push(requireValue(document.getElementById(description)))
	const surface = readSurface(
		roots,
		roots.map((root, index) => (index === 0 ? root.id : 'inserted-tip')),
	)
	return new Map(
		[...surface].map(([block, values]) => [
			block,
			new Map(
				[...values].map(([key, value]) => [
					key.replace(/(?:tooltip|popover)\d+/gu, 'inserted-tip'),
					value.replace(/--vn-placement-\d+/gu, '--vn-placement-normalized'),
				]),
			),
		]),
	)
}

/**
 * Reads the engine's authored output for an open component and its inserted tip.
 * @param context - The component reached through its controls.
 * @returns Class tokens, inline styles, and Popper attributes in document order, followed by the body's style.
 * @remarks Generated placement names and tip identifiers are normalized, and the `translate`
 * declaration reads `snapped`: its value is the device-pixel snap of the panel's sub-pixel box,
 * which each face's line heights move. Computed styles and geometry belong to the partition, so
 * this reading contains only the decisions the engine writes.
 * @throws Thrown when the component region or its inserted description is absent.
 * @example
 * ```ts
 * await readEngineOutput(context)
 * ```
 */
export async function readEngineOutput(context: ComponentSpecimen): Promise<readonly string[]> {
	await settleShowcaseScroll()
	await waitForPaint()
	const roots = [page.getByRole('region', { name: context.region, exact: true }).element()]
	const description = context.buttons?.get(context.control)?.getAttribute('aria-describedby')
	if (description) roots.push(requireValue(document.getElementById(description)))
	const output: string[] = []
	for (const [rootIndex, root] of roots.entries()) {
		for (const [index, element] of [root, ...root.querySelectorAll('*')].entries()) {
			output.push(
				JSON.stringify([
					rootIndex,
					index,
					element.localName,
					[...element.classList].sort(),
					...['style', 'data-popper-placement', 'data-bs-popper'].map(
						(attribute) =>
							element
								.getAttribute(attribute)
								?.replace(/--vn-placement-\d+/gu, '--vn-placement-normalized')
								.replace(/(?:tooltip|popover)\d+/gu, 'inserted-tip')
								.replace(/\btranslate: [^;]*/gu, 'translate: snapped') ?? null,
					),
				]),
			)
		}
	}
	output.push(JSON.stringify(['body', document.body.getAttribute('style')]))
	return Object.freeze(output)
}

/**
 * Reads each sheet's selectors through Chromium and retains its CSSOM cascade positions.
 * @param sheets - The standalone and served sheets used by the partition.
 * @returns Rules indexed by their source sheet, with native selector specificities.
 * @throws Thrown when Chromium cannot parse a selector.
 * @example
 * ```ts
 * (await readPartitionRules([])).size // 0
 * ```
 */
export async function readPartitionRules(
	sheets: readonly CSSStyleSheet[],
): Promise<ReadonlyMap<CSSStyleSheet, readonly PartitionRule[]>> {
	const sources = sheets.map((sheet) => ({ sheet, entries: scanSheetRules(sheet) }))
	const selectors = [
		...new Set(
			sources.flatMap(({ entries }) =>
				entries.flatMap(({ rule, selector }) =>
					(rule instanceof CSSStyleRule || rule instanceof CSSNestedDeclarations) &&
					selector !== undefined
						? [selector]
						: [],
				),
			),
		),
	]
	// Marker selectors delimit the original lists without parsing selector syntax in JavaScript.
	const markers = new Map(
		selectors.map((selector, index) => [`.partition-marker-${index}`, selector]),
	)
	const readings = await readSpecificities(
		selectors.length === 0
			? []
			: [[...markers].map(([marker, selector]) => marker + ', ' + selector).join(', ')],
	)
	const parsed = new Map<string, SelectorReading[]>()
	let selected: SelectorReading[] | undefined
	for (const reading of readings[0] ?? []) {
		const original = markers.get(reading.selector)
		if (original !== undefined) {
			selected = []
			parsed.set(original, selected)
		} else requireValue(selected).push(reading)
	}
	return new Map(
		sources.map(({ sheet, entries }) => [
			sheet,
			entries.flatMap(({ rule, selector, context, layer }, order) =>
				(rule instanceof CSSStyleRule || rule instanceof CSSNestedDeclarations) &&
				selector !== undefined
					? [
							{
								rule,
								selector,
								context,
								layer,
								order,
								selectors: requireValue(parsed.get(selector)),
							},
						]
					: [],
			),
		]),
	)
}

/**
 * Collects matching selector entries per representative and sheet in scan order.
 * @param elements - Representatives in document order.
 * @param sheets - Selector entries in each sheet's scan order.
 * @returns Each representative's sheet lists, retaining entry identity and duplicate entries.
 * @throws Thrown when a selector is invalid, with the `DOMException` error that the `Element.matches` method raises.
 * @remarks Each distinct selector is evaluated once per representative. Conditions remain the caller's responsibility.
 * @example
 * ```ts
 * collectSelectorMatches([document.body], new Map())
 * ```
 */
export function collectSelectorMatches<T extends { readonly selector: string }>(
	elements: readonly Element[],
	sheets: ReadonlyMap<CSSStyleSheet, readonly T[]>,
): ReadonlyMap<Element, ReadonlyMap<CSSStyleSheet, readonly T[]>> {
	const representatives = [...new Set(elements)]
	const matches = new Map<string, readonly Element[]>()
	const result = new Map<Element, Map<CSSStyleSheet, T[]>>(
		representatives.map((element) => [element, new Map()]),
	)
	for (const [sheet, entries] of sheets) {
		for (const element of representatives) requireValue(result.get(element)).set(sheet, [])
		for (const entry of entries) {
			let matched = matches.get(entry.selector)
			if (matched === undefined) {
				matched = representatives.filter((element) => element.matches(entry.selector))
				matches.set(entry.selector, matched)
			}
			for (const element of matched) requireValue(result.get(element)?.get(sheet)).push(entry)
		}
	}
	return result
}

/**
 * Groups component carriers and lifted-rule descendants by the partition's signature.
 * @param root - The mounted showcase root; this style population has no shared accessible role.
 * @param components - Bootstrap component class names from the registry.
 * @param rules - The lifted sheet's parsed selectors.
 * @returns Component groups in document order, with every covered element retained.
 * @throws Thrown when an eligible component-descendant rule is detached from its sheet.
 * @example
 * ```ts
 * collectComponentSignatures(document.body, ['card'], []).length
 * ```
 */
export function collectComponentSignatures(
	root: ParentNode,
	components: readonly string[],
	rules: readonly PartitionRule[],
): readonly ComponentSignature[] {
	const names = new Set(components)
	const population = [...root.querySelectorAll('*')]
	const host = population[0]
	if (host === undefined) return []
	const selectors = new Map<CSSStyleSheet, Array<{ readonly selector: string }>>()
	for (const entry of rules) {
		if (!matchesConditions(entry.rule, host)) continue
		for (const { selector } of entry.selectors) {
			let boundary = 0
			let depth = 0
			let quote = ''
			for (let index = 0; index < selector.length; index += 1) {
				const character = requireValue(selector[index])
				if (character === '\\') {
					index += 1
					continue
				}
				if (quote !== '') {
					if (character === quote) quote = ''
					continue
				}
				if (character === '"' || character === "'") quote = character
				else if (character === '(' || character === '[') depth += 1
				else if (character === ')' || character === ']') depth -= 1
				else if (depth === 0 && /[\s>+~]/u.test(character)) boundary = index + 1
			}
			if (collectSelectorClasses(selector.slice(0, boundary)).some((name) => names.has(name))) {
				const sheet = requireValue(entry.rule.parentStyleSheet)
				const entries = selectors.get(sheet) ?? []
				entries.push({ selector })
				selectors.set(sheet, entries)
			}
		}
	}
	const carriers = new Set(
		population.filter((element) => [...element.classList].some((name) => names.has(name))),
	)
	const matches = collectSelectorMatches(
		population.filter((element) => !carriers.has(element)),
		selectors,
	)
	const groups = new Map<string, Element[]>()
	for (const element of population) {
		if (
			!carriers.has(element) &&
			![...requireValue(matches.get(element)).values()].some((entries) => entries.length > 0)
		)
			continue
		const key = JSON.stringify([
			element.localName,
			[...element.classList].sort(),
			element.closest('[data-bs-theme]')?.getAttribute('data-bs-theme'),
			element.matches(':open'),
		])
		const elements = groups.get(key) ?? []
		elements.push(element)
		groups.set(key, elements)
	}
	return [...groups].map(([key, elements]) => ({ key, elements }))
}

/**
 * Collects selector-matched sheet entries for each component representative in scan order.
 * @param signatures - Component groups whose first elements represent their signatures.
 * @param sheets - The recipe and lifted sheets used by preservation attribution.
 * @returns Matched entries retaining their original rules, contexts, and layers.
 * @remarks Build after the last sheet or DOM change; attribution checks sheet identities, not staleness.
 * The sheet walk surfaces nested declarations with their enclosing selector, so the index retains them for parity with direct attribution.
 * The walk refuses style rules nested in style rules; no relative selector reaches the index.
 * @throws Thrown when a signature has no representative or a selector is invalid.
 * @example
 * ```ts
 * collectPreservationIndex(signatures, [recipe, lifted])
 * ```
 */
export function collectPreservationIndex(
	signatures: readonly ComponentSignature[],
	sheets: readonly CSSStyleSheet[],
): ReadonlyMap<Element, ReadonlyMap<CSSStyleSheet, readonly SheetEntry[]>> {
	const matches = collectSelectorMatches(
		signatures.map(({ elements }) => requireValue(elements[0])),
		new Map(
			sheets.map((sheet) => [
				sheet,
				scanSheetRules(sheet).flatMap((entry) =>
					(entry.rule instanceof CSSStyleRule || entry.rule instanceof CSSNestedDeclarations) &&
					entry.selector !== undefined
						? [{ entry, selector: entry.selector }]
						: [],
				),
			]),
		),
	)
	return new Map(
		[...matches].map(([element, entries]) => [
			element,
			new Map([...entries].map(([sheet, rules]) => [sheet, rules.map(({ entry }) => entry)])),
		]),
	)
}

/**
 * Attributes component departures after the probe's bounded exclusions.
 * @param signatures - Component groups read on the same page under both faces.
 * @param before - Bootstrap readings, including ancestors; iteration order is immaterial.
 * @param after - Recipe readings of those same elements.
 * @param options - The recipe sheets, lifted sheet, and eligible utility names.
 * @returns Counts, canonical departures with their logical twins, and every component that lost its box.
 * @remarks Ancestor departures include bare ancestors. Border colors at zero width and color without rendered text are invisible. Dependent colors and coupled overflow retain their anchor cause and name that longhand in the `through` field; their count is separate. The documented description-list margin is admitted by figure id. Physical/logical twins count once under horizontal-tb and ltr.
 * The `inherited` option overrides the inherited-longhand set. Default: `INHERITED_LONGHANDS`.
 * The `coupled` option enables overflow anchoring; set it to `false` for the regression control. Default: `true`.
 * The `index` option shares selector matches from the same sheets and representatives. Default: scan each sheet.
 * Build the index after the last sheet or DOM change; an index with the same sheets is not checked for staleness.
 * @throws Thrown when the index names other sheets or omits a representative, or readings are not horizontal-tb and ltr.
 * @example
 * ```ts
 * collectComponentPreservation(signatures, before, after, options).departures
 * ```
 */
export function collectComponentPreservation(
	signatures: readonly ComponentSignature[],
	before: ComponentSurface,
	after: ComponentSurface,
	options: Omit<AttributionOptions, 'ancestors'>,
): ComponentPreservation {
	const ancestors = new Map<Element, ReadonlySet<string>>()
	for (const [element, values] of before.values) {
		const changed = requireValue(after.values.get(element))
		ancestors.set(
			element,
			new Set(
				[...values].filter(([name, value]) => value !== changed.get(name)).map(([name]) => name),
			),
		)
	}
	const causes: Record<DepartureCause | 'admitted', number> = {
		placement: 0,
		utility: 0,
		curated: 0,
		resolved: 0,
		preflight: 0,
		inherited: 0,
		unattributed: 0,
		dependent: 0,
		admitted: 0,
	}
	const exclusions: Record<string, number> = {
		layout: 0,
		typography: 0,
		invisible: 0,
		excluded: 0,
		position: 0,
		grid: 0,
	}
	let propagated = 0
	const departures: ComponentDeparture[] = []
	const lost: string[] = []
	const sheets = new Set([...options.sheets, options.lifted])
	if (options.index !== undefined) {
		for (const rules of options.index.values()) {
			if (rules.size !== sheets.size || [...sheets].some((sheet) => !rules.has(sheet)))
				throw new Error('Component preservation index requires the same sheets')
		}
		for (const { elements } of signatures) {
			if (!options.index.has(requireValue(elements[0])))
				throw new Error('Component preservation index requires every representative')
		}
	}
	const entries = new Map(
		options.index === undefined
			? [...sheets].map((sheet) => [sheet, scanSheetRules(sheet)] as const)
			: [],
	)
	for (const { key, elements } of signatures) {
		for (const element of elements) {
			if (before.boxes.has(element) && !after.boxes.has(element))
				lost.push(element.outerHTML.split('>')[0] + '>')
		}
		const element = requireValue(elements[0])
		const first = requireValue(before.values.get(element))
		const second = requireValue(after.values.get(element))
		for (const values of [first, second]) {
			if (values.get('writing-mode') !== 'horizontal-tb' || values.get('direction') !== 'ltr')
				throw new Error('Component preservation requires horizontal-tb and ltr')
		}
		// Keep the original CSSRule objects so condition and sheet identity checks still apply.
		const rules =
			options.index?.get(element) ??
			new Map(
				[...entries].map(([sheet, population]) => [
					sheet,
					population.filter(
						({ rule, selector }) =>
							(rule instanceof CSSStyleRule || rule instanceof CSSNestedDeclarations) &&
							selector !== undefined &&
							element.matches(selector),
					),
				]),
			)
		for (const [longhand, value] of first) {
			if (PHYSICAL_LONGHANDS[longhand] !== undefined) continue
			const changed = requireValue(second.get(longhand))
			if (value === changed) continue
			// A declared auto value owns its axis; only an undeclared axis follows its twin.
			const direct = longhand.startsWith('overflow-')
				? attributeDeparture(element, longhand, { ...options, ancestors, rules })
				: undefined
			const anchor =
				direct !== undefined && direct !== 'unattributed'
					? longhand
					: resolveDepartureAnchor(longhand, first, second, options.coupled)
			const through = anchor === longhand ? undefined : anchor
			const exclusion = resolveDepartureExclusion(
				longhand,
				first,
				second,
				before.text.has(element) || after.text.has(element),
			)
			if (exclusion !== undefined) {
				exclusions[exclusion] = requireValue(exclusions[exclusion]) + 1
				if (through !== undefined) propagated += 1
				continue
			}
			const admitted =
				element.closest('figure')?.getAttribute('aria-labelledby') ===
					'typography-documented-description-title' &&
				longhand === 'margin-bottom' &&
				(element.matches('dl.row') ||
					(element.localName === 'dd' &&
						[...element.classList].some((name) => /^col-sm-/u.test(name))))
			const cause = admitted
				? 'admitted'
				: attributeDeparture(element, through ?? longhand, { ...options, ancestors, rules })
			causes[through === undefined ? cause : 'dependent'] += 1
			const figure = element.closest('figure[aria-labelledby]')
			const title = figure?.getAttribute('aria-labelledby')
			departures.push({
				key,
				specimen:
					title === null || title === undefined
						? ''
						: (document.getElementById(title)?.textContent?.trim() ?? ''),
				element: element.localName,
				classes: [...element.classList],
				longhand,
				logical: Object.entries(PHYSICAL_LONGHANDS)
					.filter(
						([name, physical]) => physical === longhand && first.get(name) !== second.get(name),
					)
					.map(([name]) => name),
				before: value,
				after: changed,
				cause,
				through,
				reason: admitted ? 'typography-documented-description' : undefined,
			})
		}
	}
	return { causes, exclusions, propagated, departures, lost }
}

/**
 * Forces matching curation declarations on departing representatives to test whether they reproduce the recipe value.
 * @param signatures - The measured component groups.
 * @param departures - Canonical departures from the copy-free frame.
 * @param sheet - The recipe sheet carrying curation rules.
 * @returns The forcing-trial count and departures whose changed value a copy reproduces.
 * @remarks A hit proves reproducibility, not cascade rank or a preservation failure.
 * @example
 * collectCurationCopies(signatures, result.departures, recipe).tested
 */
export function collectCurationCopies(
	signatures: readonly ComponentSignature[],
	departures: readonly ComponentDeparture[],
	sheet: CSSStyleSheet,
): { readonly tested: number; readonly hits: readonly ComponentDeparture[] } {
	const copies = scanSheetRules(sheet).filter(
		({ layer, selector }) => layer === 'bootstrap' && selector?.includes(':where('),
	)
	let tested = 0
	const hits: ComponentDeparture[] = []
	for (const departure of departures) {
		if (departure.cause !== 'curated') continue
		const element = requireValue(signatures.find(({ key }) => key === departure.key)?.elements[0])
		if (!(element instanceof HTMLElement || element instanceof SVGElement)) continue
		for (const { rule, selector } of copies) {
			if (
				!(rule instanceof CSSStyleRule || rule instanceof CSSNestedDeclarations) ||
				selector === undefined ||
				!element.matches(selector) ||
				!matchesConditions(rule, element)
			)
				continue
			const value = readPartitionValue(rule.style, departure.longhand)
			if (value === '') continue
			const original = element.getAttribute('style')
			try {
				element.style.setProperty(departure.longhand, value, 'important')
				tested += 1
				if (getComputedStyle(element).getPropertyValue(departure.longhand) === departure.after)
					hits.push(departure)
			} finally {
				if (original === null) {
					element.setAttribute('style', '')
					element.removeAttribute('style')
				} else element.setAttribute('style', original)
			}
		}
	}
	return { tested, hits }
}

/**
 * Maps a logical longhand to the physical longhand in a horizontal showcase reading.
 * @param property - The CSSOM longhand.
 * @param values - The element's computed writing mode and direction.
 * @returns The corresponding physical longhand.
 * @throws Thrown when the showcase introduces a vertical writing mode.
 * @example
 * ```ts
 * resolvePartitionProperty('margin-inline-end', new Map()) // 'margin-right'
 * ```
 */
export function resolvePartitionProperty(
	property: string,
	values: ReadonlyMap<string, string>,
): string {
	const mode = values.get('writing-mode')
	if (mode !== undefined && mode !== 'horizontal-tb')
		throw new Error('Partition requires horizontal writing mode')
	const physical = PHYSICAL_LONGHANDS[property]
	if (physical === undefined) return property
	if (values.get('direction') !== 'rtl') return physical
	if (physical.includes('left')) return physical.replace('left', 'right')
	return physical.replace('right', 'left')
}

/**
 * Reads an authored longhand or the variable-bearing shorthand CSSOM retains for it.
 * @param style - The rule's declaration block.
 * @param property - A longhand enumerated by CSSOM.
 * @returns The declared value before layout and custom-property resolution.
 * @example
 * ```ts
 * readPartitionValue(document.body.style, 'margin-top') // ''
 * ```
 */
export function readPartitionValue(style: CSSStyleDeclaration, property: string): string {
	return (
		style.getPropertyValue(property) ||
		style.getPropertyValue(property.replace(/^border-(top|right|bottom|left)-/, 'border-')) ||
		style.getPropertyValue(property.replace(/-(width|style|color)$/, '')) ||
		style.getPropertyValue(property.slice(0, property.lastIndexOf('-'))) ||
		(property.startsWith('border-') ? style.getPropertyValue('border') : '')
	)
}

/**
 * Compares cascade ranks in importance, layer, specificity, sheet, and rule order.
 * @param first - The candidate declaration's rank.
 * @param second - The incumbent declaration's rank.
 * @returns A positive value when the candidate outranks the incumbent, zero for equality.
 * @example
 * ```ts
 * comparePartitionRanks([1, 2], [1, 1]) // 1
 * ```
 */
export function comparePartitionRanks(first: readonly number[], second: readonly number[]): number {
	for (let index = 0; index < first.length; index += 1) {
		const difference = requireValue(first[index]) - requireValue(second[index])
		if (difference !== 0) return difference
	}
	return 0
}

/**
 * Partitions shared-name readings according to the winning system on each face.
 * @param subjects - Shared-name carriers read once under each served face.
 * @param options - Reference readings, source sheets, and parsed rules of each face.
 * @returns Violations with winners, comparisons and skips per clause, and distinct differences.
 * @remarks Clause 1 is utility tailwindcss, clause 2 is component on both faces, and clause 3 is
 * utility unexcluded. Competing rules, resolved declarations, masked borders, and geometry are
 * skipped in that order. Bootstrap winners use the same element's Bootstrap reading on the
 * `unexcluded` face and the `mapReading` result on the `tailwindcss` face when `scales` is given.
 * Omitting `scales` keeps the Bootstrap reading unchanged on both faces.
 * @throws Thrown when a Tailwind winner lacks a reference or a sheet lacks parsed rules.
 * Thrown when a Bootstrap winner's longhand is absent from the Bootstrap reading under the mapped face.
 * Thrown when a matched rule names a layer outside `LAYER_ORDER`.
 * Thrown when the memo belongs to a different rules map.
 * @example
 * ```ts
 * collectPartition([], options).violations // []
 * ```
 */
export function collectPartition(
	subjects: readonly PartitionSubject[],
	options: PartitionOptions,
): PartitionResult {
	if (options.memo !== undefined && options.memo.rules !== options.rules)
		throw new Error('Partition memo belongs to a different rules map')
	const matches =
		options.memo?.matches.get(options.rules) ??
		new WeakMap<
			Element,
			WeakMap<
				ReadonlyMap<string, string>,
				ReadonlyMap<CSSStyleSheet, ReadonlyMap<string, readonly PartitionDeclaration[]>>
			>
		>()
	const pending = subjects.filter(
		(subject) => !matches.get(subject.element)?.has(subject.values.bootstrap),
	)
	const entries = collectSelectorMatches(
		pending.map(({ element }) => element),
		options.rules,
	)
	const selectors = collectSelectorMatches(
		pending.map(({ element }) => element),
		new Map(
			[...options.rules].map(([sheet, rules]) => [
				sheet,
				rules.flatMap((entry) => entry.selectors),
			]),
		),
	)
	const violations: PartitionViolation[] = []
	const clauses: Record<number, number> = { 1: 0, 2: 0, 3: 0 }
	const skipped: Record<number, Record<string, number>> = Object.fromEntries(
		[1, 2, 3].map((clause) => [clause, { competing: 0, resolved: 0, masked: 0, geometry: 0 }]),
	)
	const differences = { utilities: new Set<string>(), components: new Set<string>() }
	const defined = new Set<string>()
	for (const sheet of [options.bootstrap, options.tailwind]) {
		for (const { rule } of scanSheetRules(sheet)) {
			if (rule instanceof CSSPropertyRule) defined.add(rule.name)
			if (rule instanceof CSSStyleRule && rule.selectorText.includes(':root'))
				for (const property of rule.style) if (property.startsWith('--')) defined.add(property)
		}
	}
	for (const subject of subjects) {
		let matched = matches.get(subject.element)?.get(subject.values.bootstrap)
		if (matched === undefined) {
			const collected = new Map<CSSStyleSheet, Map<string, PartitionDeclaration[]>>()
			for (const [sheet, rules] of requireValue(entries.get(subject.element))) {
				const declarations = new Map<string, PartitionDeclaration[]>()
				const selected = new Set(selectors.get(subject.element)?.get(sheet))
				for (const entry of rules) {
					if (!matchesConditions(entry.rule, subject.element)) continue
					for (const selector of entry.selectors) {
						if (!selected.has(selector)) continue
						const names = collectSelectorClasses(selector.selector)
						for (const property of entry.rule.style) {
							if (property.startsWith('--')) continue
							const physical = resolvePartitionProperty(property, subject.values.bootstrap)
							const important = entry.rule.style.getPropertyPriority(property) === 'important'
							const layer =
								entry.layer === undefined
									? LAYER_ORDER.length + 1
									: LAYER_ORDER.findIndex((name) => name === entry.layer) + 1
							if (layer === 0) throw new Error('Unknown partition layer: ' + entry.layer)
							const declaration: PartitionDeclaration = {
								value: readPartitionValue(entry.rule.style, property),
								selector: selector.selector,
								names,
								rank: [
									Number(important),
									important ? -layer : layer,
									...selector.specificity,
									entry.order,
								],
							}
							const population = declarations.get(physical) ?? []
							population.push(declaration)
							declarations.set(physical, population)
						}
					}
				}
				collected.set(sheet, declarations)
			}
			matched = collected
			if (options.memo !== undefined) {
				const readings =
					matches.get(subject.element) ??
					new WeakMap<ReadonlyMap<string, string>, NonNullable<typeof matched>>()
				readings.set(subject.values.bootstrap, matched)
				matches.set(subject.element, readings)
				options.memo.matches.set(options.rules, matches)
			}
		}
		for (const name of subject.element.classList) {
			const utility = options.utilities.includes(name)
			if (!utility && !options.components.includes(name)) continue
			const selector = '.' + CSS.escape(name)
			const sources = new Map<CSSStyleSheet, Map<string, PartitionDeclaration>>()
			for (const sheet of [options.bootstrap, options.tailwind]) {
				const declared = new Map<string, PartitionDeclaration>()
				for (const [property, declarations] of requireValue(matched.get(sheet))) {
					for (const declaration of declarations) {
						if (!declaration.names.includes(name)) continue
						const previous = declared.get(property)
						if (
							previous === undefined ||
							comparePartitionRanks(declaration.rank, previous.rank) > 0
						)
							declared.set(property, declaration)
					}
				}
				sources.set(sheet, declared)
			}
			const bootstrap = requireValue(sources.get(options.bootstrap))
			const tailwind = requireValue(sources.get(options.tailwind))
			for (const face of ['unexcluded', 'tailwindcss'] as const) {
				const clause = utility ? (face === 'tailwindcss' ? 1 : 3) : 2
				const exclusions = requireValue(skipped[clause])
				const faceDeclarations = new Map<string, PartitionDeclaration[]>()
				for (const [index, sheet] of options.faces[face].entries()) {
					for (const [property, declarations] of requireValue(matched.get(sheet))) {
						const population = faceDeclarations.get(property) ?? []
						population.push(
							...declarations.map((declaration) => ({
								...declaration,
								rank: [
									...declaration.rank.slice(0, -1),
									index,
									requireValue(declaration.rank.at(-1)),
								],
							})),
						)
						faceDeclarations.set(property, population)
					}
				}
				for (const property of new Set([...bootstrap.keys(), ...tailwind.keys()])) {
					if (face === 'tailwindcss' && !(utility ? tailwind : bootstrap).has(property)) continue
					const winner =
						tailwind.has(property) &&
						(!bootstrap.has(property) || (utility ? face === 'tailwindcss' : face === 'unexcluded'))
							? 'tailwindcss'
							: 'bootstrap'
					const declaration = (winner === 'tailwindcss' ? tailwind : bootstrap).get(property)
					const candidates = faceDeclarations.get(property) ?? []
					const own = candidates
						.filter((candidate) => candidate.names.includes(name))
						.sort((a, b) => comparePartitionRanks(b.rank, a.rank))[0]
					const value = declaration?.value ?? ''
					let exclusion: string | undefined
					if (
						own !== undefined &&
						candidates.some(
							(candidate) =>
								candidate.selector !== selector &&
								candidate !== own &&
								comparePartitionRanks(candidate.rank, own.rank) > 0,
						)
					)
						exclusion = 'competing'
					else if (
						/\b(auto|inherit|currentcolor)\b/i.test(value) ||
						value.includes('%') ||
						/calc\([^)]*\b[\d.]+(?:[sld]?v[whib]|vmin|vmax)\b/i.test(value) ||
						[...value.matchAll(/var\(\s*(--[\w-]+)/g)].some(
							(match) => !defined.has(requireValue(match[1])),
						)
					)
						exclusion = 'resolved'
					else if (
						/^border-(top|right|bottom|left)-width$/.test(property) &&
						subject.values.bootstrap.get(property.replace(/width$/, 'style')) === 'none'
					)
						exclusion = 'masked'
					else if (
						/^(width|height|inline-size|block-size|inset(?:-|$)|top$|right$|bottom$|left$|grid-template-|position-area$)/.test(
							property,
						) ||
						(/^(min-|max-|flex-basis$)/.test(property) && /%|\bauto\b/.test(value))
					)
						exclusion = 'geometry'
					if (exclusion !== undefined) {
						exclusions[exclusion] = (exclusions[exclusion] ?? 0) + 1
						continue
					}
					clauses[clause] = (clauses[clause] ?? 0) + 1
					const expected =
						winner === 'tailwindcss'
							? requireValue(options.references.get(name)).get(property)
							: face === 'tailwindcss' && options.scales !== undefined
								? mapReading(
										subject.element,
										property,
										requireValue(subject.values.bootstrap.get(property)),
										options.scales,
									)
								: subject.values.bootstrap.get(property)
					const read = subject.values[face].get(property)
					if (expected !== read)
						violations.push({
							key: subject.key,
							longhand: property,
							face,
							winner,
							expected,
							read,
							clause,
						})
					if (subject.values.tailwindcss.get(property) !== subject.values.unexcluded.get(property))
						differences[utility ? 'utilities' : 'components'].add(subject.key + '\0' + property)
				}
			}
		}
	}
	return {
		violations,
		clauses,
		skipped,
		differences: { utilities: differences.utilities.size, components: differences.components.size },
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

// Puts the showcase under the arranged face; a person reaches it by one button press.
async function arrangeFace(_showcase: Showcase, face: Face): Promise<void> {
	if (readFace() !== face) await applyFace(face)
}

// Presses the Stylesheets button the event names, whatever the showcase already shows.
async function actOnFace(_showcase: Showcase, face: Face): Promise<void> {
	await clickAccessible('button', FACE_LABELS[face])
}

// Reads all pressed states, the status, both spacing witnesses, and the served sheet order.
async function assertFace(_showcase: Showcase, face: Face): Promise<void> {
	for (const key of Object.keys(FACE_LABELS)) {
		if (isFace(key)) await waitForState('button', FACE_LABELS[key], `pressed=${key === face}`)
	}
	await waitForText(
		'the status names the selected face',
		() => readPerception('Showcase state'),
		`${FACE_LABELS[face]}, ${readTheme()} color mode`,
		{ exact: true },
	)
	await waitForPaint()
	for (const witness of [
		requireValue(
			TAILWIND_READINGS.find(
				({ specimen, subject }) =>
					specimen === 'Tailwind padding on a Bootstrap button' && subject === 'button',
			),
		),
		requireValue(
			TAILWIND_READINGS.find(
				({ specimen, subject }) =>
					specimen === 'Shared spacing, border, and radius' && subject === '.mt-3',
			),
		),
	]) {
		const value = readTailwind(witness)
		if (value !== witness.values[face]) {
			throw new Error(
				`${witness.specimen} reads ${value} where ${witness.values[face]} is expected`,
			)
		}
	}
	const expected =
		face === 'unexcluded' ? ['veneer-unexcluded', 'veneer-bootstrap'] : [`veneer-${face}`]
	const ids = [...document.querySelectorAll('style[id^="veneer-"]')].map(({ id }) => id)
	if (ids.join(',') !== expected.join(',')) {
		throw new Error(
			`The ${face} face serves ${ids.join(',')} where ${expected.join(',')} is expected`,
		)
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
	const expected =
		readFace() === 'tailwindcss' && theme === 'dark'
			? requireValue(palette.find((row) => row.lifted === '#212529')).dark
			: BODY_BACKGROUNDS[theme]
	if (!matchesColor(background, expected)) {
		throw new Error(`The body paints ${background} where ${expected} is expected`)
	}
}

/**
 * Lists the face transitions the Stylesheets buttons drive, one per button per face.
 *
 * @remarks
 * The event is the face a pressed button selects, which is the value the showcase reads
 * from that button. Each row is named for the button it presses, and the three rows pressing the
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
			name: 'bootstrap stays bootstrap through the Bootstrap button',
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
			name: 'bootstrap becomes unexcluded through the Tailwind, no layer button',
			from: 'bootstrap',
			event: 'unexcluded',
			to: 'unexcluded',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'bootstrap becomes tailwindcss through the Tailwind + layer button',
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
			name: 'unexcluded becomes bootstrap through the Bootstrap button',
			from: 'unexcluded',
			event: 'bootstrap',
			to: 'bootstrap',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'unexcluded stays unexcluded through the Tailwind, no layer button',
			from: 'unexcluded',
			event: 'unexcluded',
			to: 'unexcluded',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'unexcluded becomes tailwindcss through the Tailwind + layer button',
			from: 'unexcluded',
			event: 'tailwindcss',
			to: 'tailwindcss',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'tailwindcss becomes bootstrap through the Bootstrap button',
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
			name: 'tailwindcss becomes unexcluded through the Tailwind, no layer button',
			from: 'tailwindcss',
			event: 'unexcluded',
			to: 'unexcluded',
		}),
		arrange: arrangeFace,
		act: actOnFace,
		assert: assertFace,
	}),
	Object.freeze({
		transition: Object.freeze({
			name: 'tailwindcss stays tailwindcss through the Tailwind + layer button',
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

/** Names a face and color mode selected together in the showcase header. */
export type ShowcaseSelection = `${Face}:${Theme}`

/**
 * Reads both axes from the pressed header buttons.
 * @returns The selected face and color mode.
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
	const face = requireValue(selection.split(':')[0])
	if (!isFace(face)) throw new Error(`The selection ${selection} names no face`)
	await applyFace(face)
	await applyTheme(selection.endsWith(':light') ? 'light' : 'dark')
}

// Each axis must preserve the other axis's announced state and resolved witness.
async function assertSelection(showcase: Showcase, selection: ShowcaseSelection): Promise<void> {
	const face = requireValue(selection.split(':')[0])
	if (!isFace(face)) throw new Error(`The selection ${selection} names no face`)
	await assertFace(showcase, face)
	await assertTheme(showcase, selection.endsWith(':light') ? 'light' : 'dark')
}

/**
 * Builds the face and theme cross-product, each pair reached from the next face and opposite theme
 * through both buttons.
 * @remarks The caller passes the application's lists because a published-source test imports this
 * module, and the environment boundary refuses an application value on that graph.
 * @param faces - The faces in button order.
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
		faces.flatMap(({ value: face }, index) =>
			themes.map(({ value: theme }) =>
				Object.freeze<StateScenario<ShowcaseSelection, ShowcaseSelection, Showcase>>({
					transition: Object.freeze({
						name: `${face} and ${theme} through both header buttons`,
						from: `${requireValue(faces[(index + 1) % faces.length]).value}:${theme === 'light' ? 'dark' : 'light'}`,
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

/** Describes the named control and rendered reading a component row drives. */
export interface ComponentSpecimen {
	readonly region: string
	readonly control: string
	readonly text?: string
	readonly siblings?: readonly string[]
	readonly buttons?: ReadonlyMap<string, HTMLElement>
	readonly tabs?: ReadonlyMap<string, HTMLElement>
	readonly content?: Readonly<Record<string, string>>
	readonly options?: readonly string[]
	readonly focused?: boolean
	readonly opener?: string
	readonly indicators?: readonly string[]
	readonly dialog?: string
	readonly role?: string
	readonly clicks?: number
	readonly navigation?: string
	readonly widths?: readonly number[]
}

/** Carries a component's specimen alongside its shared statechart phases. */
export interface ComponentScenario<S extends string = string> extends StateScenario<
	S,
	string,
	ComponentSpecimen
> {
	readonly specimen: ComponentSpecimen
}

/** Describes a component table and the variant that owns its interface readings. */
export interface ComponentTable {
	readonly family: string
	readonly variant: string
	/** If true, runs both motion preferences; if false, runs default motion alone. */
	readonly motion: boolean
	readonly scenarios: readonly ComponentScenario[]
	readonly state: (context: ComponentSpecimen) => string
}

/** Budgets component statechart conditions under concurrent journey load. */
// Rule R3 reads 1,600 ms over task75-u7-probe-1, -2, task75-u7b-header-1, and
// -2: the slowest settle is the showcase scroll settle, 888.3 ms (scrollspy-390,
// motion true, task75-u7-probe-2), times the 1.6915 shared margin. The budget
// keeps 5,000 ms, 5.6 times that settle: a measured figure raises a bound and
// never lowers one that passes, because the suites also run on hosts no reading
// covers.
export const COMPONENT_WAIT: WaitOptions = Object.freeze({ budget: 5_000 })

/** Names the shipped disabled routes, their sections, targets, and optional opener. */
export const DISABLED_SPECIMENS = Object.freeze([
	{ id: 'alerts-disabled-dismiss', region: 'Alerts', target: 'alerts-refusal-alert' },
	{ id: 'toasts-disabled-dismiss', region: 'Toasts', target: 'toasts-refusal-toast' },
	{
		id: 'modal-disabled-dismiss',
		region: 'Modal',
		target: 'modal-live-archive',
		opener: 'Open the archive dialog',
	},
	{
		id: 'offcanvas-disabled-dismiss',
		region: 'Offcanvas',
		target: 'offcanvas-live-start',
		opener: 'Open the start panel',
	},
	{ id: 'offcanvas-disabled-toggle', region: 'Offcanvas', target: 'offcanvas-live-start' },
	{
		id: 'navs-tabs-disabled-tab',
		region: 'Navs and tabs',
		target: 'navs-tabs-tab-refusal-unavailable',
	},
	{
		id: 'navs-tabs-disabled-pill',
		region: 'Navs and tabs',
		target: 'navs-tabs-pill-refusal-unavailable',
	},
	{
		id: 'list-group-disabled-list',
		region: 'List group',
		target: 'list-group-list-refusal-unavailable',
	},
	{ id: 'dropdowns-disabled-toggle', region: 'Dropdowns', target: 'dropdowns-refusal-menu' },
])

/** Reads a disabled route's target and trigger without relying on component getters.
 * @param specimen - The shipped route being observed.
 * @returns Connection, classes, and ARIA values on both nodes.
 */
export function readDisabledSpecimen(specimen: (typeof DISABLED_SPECIMENS)[number]): string {
	return [specimen.id, specimen.target]
		.map((id) => {
			const element = document.getElementById(id)
			return element === null
				? `${id}: detached`
				: `${id}: ${[...element.attributes]
						.filter(({ name }) => name === 'class' || name.startsWith('aria-'))
						.map(({ name, value }) => `${name}=${value}`)
						.join(';')}`
		})
		.join('\n')
}

/** Parks Chromium's real pointer outside the next mounted page. */
export async function parkShowcasePointer(): Promise<void> {
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Chromium exposes no CDP sender')
	await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
}

/** Reads an outline button's foreground at rest, hover, pointer press, and with the active class.
 * @param button - A rendered, enabled outline button in the mounted showcase.
 * @returns The state colors and the solid counterpart's rest foreground.
 * @remarks Temporarily removes an existing active class and restores it after the reading.
 * @throws Thrown when the button has no outline variant or an interaction cannot reach it.
 */
export async function readOutlineColors(button: HTMLElement): Promise<{
	readonly rest: string
	readonly hover: string
	readonly press: string
	readonly active: string
	readonly solid: string
	readonly contrast: { readonly hover: number; readonly press: number }
}> {
	const variant = requireValue(
		[...button.classList].find((name) => name.startsWith('btn-outline-')),
	)
	const selected = button.classList.contains('active')
	const counterpart = document.createElement('button')
	counterpart.className = `btn ${variant.replace('btn-outline-', 'btn-')}`
	button.after(counterpart)
	const solid = readStyle(counterpart, 'color')
	counterpart.remove()
	try {
		button.classList.remove('active')
		await parkShowcasePointer()
		button.scrollIntoView({ behavior: 'instant', block: 'center' })
		await waitForAnimations(button, COMPONENT_WAIT)
		const rest = readStyle(button, 'color')
		await userEvent.hover(button)
		await waitForAnimations(button, COMPONENT_WAIT)
		if (!button.matches(':hover')) throw new Error('The outline hover missed its button')
		const hover = readStyle(button, 'color')
		const hovered = readContrast(button)
		await driveHold(() => button, readName(button))
		await waitForAnimations(button, COMPONENT_WAIT)
		if (!button.matches(':active')) throw new Error('The outline press missed its button')
		const press = readStyle(button, 'color')
		const pressed = readContrast(button)
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Chromium exposes no CDP sender')
		// Release outside the page so the color probe does not activate a header choice or opener.
		await session.send('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			x: -1,
			y: -1,
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
		await parkShowcasePointer()
		await releasePointer()
		button.classList.add('active')
		await waitForAnimations(button, COMPONENT_WAIT)
		return {
			rest,
			hover,
			press,
			active: readStyle(button, 'color'),
			solid,
			contrast: { hover: hovered, press: pressed },
		}
	} finally {
		await parkShowcasePointer()
		await releasePointer()
		button.classList.toggle('active', selected)
	}
}

/** Reads engine tip panels outside the bound state, excluding nested static specimens.
 * @param panel - The panel owned by the bound state, if present.
 * @returns Direct body children carrying a tip base class other than the owned panel.
 */
export function readStrayTipPanels(panel: Element | undefined): readonly Element[] {
	return [...document.body.children].filter(
		(element) =>
			element !== panel &&
			(element.classList.contains(CLASS_NAMES.bootstrap.components.tooltip.base) ||
				element.classList.contains(CLASS_NAMES.bootstrap.components.popover.base)),
	)
}

/** Collects rendered controls across the showcase's mixed native and ARIA roles.
 * @returns The mounted controls, including withheld controls and roving siblings.
 */
export function collectShowcaseControls(): readonly HTMLElement[] {
	return [...document.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(isRendered)
}

/** Collects the native sequential focus population, accounting for radio-group selection.
 * @returns The controls that a forward Tab walk must reach.
 */
export function collectShowcaseTabStops(): readonly HTMLElement[] {
	const controls = collectShowcaseControls()
	return controls.filter(
		(control) =>
			control.tabIndex >= 0 &&
			!control.matches(':disabled') &&
			!(
				control instanceof HTMLInputElement &&
				control.type === 'radio' &&
				control.name !== '' &&
				!control.checked &&
				controls.some(
					(sibling) =>
						sibling instanceof HTMLInputElement &&
						sibling.type === 'radio' &&
						sibling.name === control.name &&
						sibling.checked,
				)
			),
	)
}

/** Walks forward from the focused element until the predicate accepts it or the Tab order ends.
 * @param stop - Accepts the destination; omit to census the remaining document.
 * @returns Every node Chromium reached, including automatically focusable scroll regions.
 */
export async function walkShowcaseFocus(
	stop?: (element: HTMLElement) => boolean,
): Promise<readonly HTMLElement[]> {
	const reached = new Set<HTMLElement>()
	for (let count = 0; count <= document.getElementsByTagName('*').length; count++) {
		const active = document.activeElement
		if (!(active instanceof HTMLElement) || active === document.body || reached.has(active))
			return [...reached]
		reached.add(active)
		if (stop?.(active)) return [...reached]
		await pressKeys('{Tab}')
	}
	throw new Error('Showcase focus traversal did not end')
}

/** Reads hit testing at each inline fragment after bringing its control into view.
 * @param control - The rendered control whose pointer route is measured.
 * @returns True if a painted fragment receives the pointer; false otherwise.
 */
export async function readShowcasePointer(control: Element): Promise<boolean> {
	control.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' })
	await waitForFrame()
	// readHit uses the union-box centre, which can fall between a wrapped link's painted fragments.
	return [...control.getClientRects()].some((rect) => {
		const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
		return hit === control || (hit !== null && control.contains(hit))
	})
}

/** Reads duplicate identifiers and dangling references throughout the mounted document. */
export function collectShowcaseReferences(): readonly string[] {
	const ids = [...document.querySelectorAll('[id]')].map((element) => element.id)
	const findings = ids
		.filter((id, index) => ids.indexOf(id) !== index)
		.map((id) => `duplicate: ${id}`)
	for (const element of document.querySelectorAll('*')) {
		for (const attribute of [
			'aria-controls',
			'aria-labelledby',
			'aria-describedby',
			'data-bs-target',
			'data-bs-parent',
			'href',
		]) {
			const value = element.getAttribute(attribute)
			if (!value || (attribute === 'href' && !value.startsWith('#'))) continue
			const targets = attribute.startsWith('aria-')
				? value.split(/\s+/u)
				: value.split(',').map((target) => target.trim().replace(/^#/u, ''))
			for (const target of targets)
				if (target && !ids.includes(target))
					findings.push(`${element.id || element.localName} ${attribute}: ${target}`)
		}
	}
	return findings
}

/** Reads absent registry leaves after a real dismissal or close. */
export async function collectMissingShowcaseClasses(): Promise<readonly string[]> {
	const { collectNames } = await import('@app/browser')
	const tokens = readClasses(document.body)
	return collectNames(CLASS_NAMES.bootstrap).filter((name) => !tokens.has(name))
}

/** Collects horizontal scrollers from their resolved overflow and geometry.
 * @param root - The rendered section, including section-level recipe and table scrollers.
 * @returns Every rendered auto or scroll overflow box wider than its viewport.
 */
export function collectShowcaseScrollers(root: Element): readonly Element[] {
	return [root, ...root.querySelectorAll('*')].filter(
		(element) =>
			isRendered(element) &&
			['auto', 'scroll'].includes(getComputedStyle(element).overflowX) &&
			element.scrollWidth > element.clientWidth,
	)
}

/** Derives frozen engine states from the shipped markup, including static active navigation.
 * @returns Frozen roots in document order, without live toggle or dismissal routes.
 */
export function collectFrozenShowcase(): readonly HTMLElement[] {
	return [
		...document.querySelectorAll<HTMLElement>(
			'#engine-states figure, figure .btn.active, figure .accordion, figure .carousel, figure .modal.show, figure .offcanvas.show, figure .offcanvas.showing, figure .offcanvas.hiding, figure .collapsing, figure .carousel-item-next, figure .carousel-item-prev, figure .tooltip.show, figure .popover.show, figure .dropdown-menu.show, figure .nav-link.active, figure .list-group-item.active, figure .alert-dismissible',
		),
	].filter(
		(element) =>
			!element.matches('[data-bs-toggle]') &&
			element.querySelector(
				'[data-bs-toggle], [data-bs-dismiss], [data-bs-slide], [data-bs-slide-to]',
			) === null,
	)
}

/** Serializes frozen classes and ARIA attributes byte for byte.
 * @param roots - The pre-boot population, retained through every interaction.
 * @returns The attributes of each root and descendant in markup order.
 */
export function readFrozenShowcase(roots: readonly HTMLElement[]): readonly string[] {
	return roots.flatMap((root) =>
		[root, ...root.querySelectorAll('*')].map(
			(element) =>
				`${element.isConnected}:` +
				[...element.attributes]
					.filter(({ name }) => name === 'class' || name.startsWith('aria-'))
					.map(({ name, value }) => `${name}=${value}`)
					.join('\n'),
		),
	)
}

/** Waits for the window's scroll position to remain settled across consecutive painted frames. */
export async function settleShowcaseScroll(): Promise<void> {
	let previous = `${scrollX}:${scrollY}`
	let stable = 0
	await waitForCondition(
		'showcase scroll settles',
		async () => {
			await waitForFrame()
			const current = `${scrollX}:${scrollY}`
			stable = current === previous ? stable + 1 : 0
			previous = current
			return stable >= 4
		},
		COMPONENT_WAIT,
	)
}

/** Names the class and ARIA witnesses used by the transient-write controls. */
export const REFUSAL_ATTRIBUTES: readonly string[] = Object.freeze(['class', 'aria-expanded'])

/** Reads the specimen's computed transition bound, including Bootstrap's completion pad.
 * @param roots - The specimen roots whose transition-bearing descendants are measured.
 * @param family - The Bootstrap lifecycle profile.
 * @returns The computed duration and delay in milliseconds plus the engine's 5 ms pad.
 */
export function readShowcaseWindow(roots: readonly Element[], family: string): number {
	if (
		family === 'button' ||
		family === 'dropdown' ||
		matchMedia('(prefers-reduced-motion: reduce)').matches
	)
		return 5
	let duration = 0
	for (const root of roots) {
		for (const element of [root, ...root.querySelectorAll('*')]) {
			if (
				!element.matches(
					'.fade, .collapse, .collapsing, .modal-dialog, .offcanvas, [class*="offcanvas-"], .carousel-item',
				)
			)
				continue
			// Collapse declares its transition only while collapsing; measure that class on an inert sibling.
			const clone = element.classList.contains('collapse') ? element.cloneNode(false) : undefined
			if (clone instanceof Element) {
				clone.removeAttribute('id')
				clone.classList.replace('collapse', 'collapsing')
				element.after(clone)
			}
			try {
				const style = getComputedStyle(clone instanceof Element ? clone : element)
				duration = Math.max(
					duration,
					((Number.parseFloat(style.transitionDuration) || 0) +
						(Number.parseFloat(style.transitionDelay) || 0)) *
						1000,
				)
			} finally {
				if (clone instanceof Element) clone.remove()
			}
		}
	}
	return Math.ceil(duration + 5)
}

/** Observes settled specimen attributes and lifecycle events for its computed transition window.
 * @param roots - The specimen roots, retained even if an action detaches them.
 * @param family - The Bootstrap lifecycle profile.
 * @param act - The original trusted-input act, including its own settling contract.
 */
export async function observeShowcaseStability(
	roots: readonly Element[],
	family: string,
	act: () => void | Promise<void>,
): Promise<void> {
	const window = readShowcaseWindow(roots, family)
	const recorder = createRecorder<readonly [Event]>()
	const mutations = createRecorder<readonly [readonly MutationRecord[]]>()
	const controller = new AbortController()
	const observer = new MutationObserver(mutations.handler)
	const names = [
		'show',
		'shown',
		'hide',
		'hidden',
		'close',
		'closed',
		'slide',
		'slid',
		'activate',
		'hidePrevented',
	].map((event) => `${event}.bs.${family}`)
	for (const name of names)
		document.addEventListener(
			name,
			(event) => {
				const target = event.target
				if (target instanceof Node && roots.some((root) => root.contains(target)))
					recorder.handler(event)
			},
			{ capture: true, signal: controller.signal },
		)
	try {
		await act()
		recorder.clear()
		for (const root of roots)
			observer.observe(root, { attributes: true, subtree: true, childList: true })
		await waitForAbort(AbortSignal.timeout(window))
		await waitForFrame()
		mutations.handler(observer.takeRecords())
		if (recorder.count > 0) throw new Error('Refusal emitted a delayed lifecycle event')
		if (
			mutations.calls
				.flatMap(([records]) => records)
				.some(
					(record) =>
						record.type === 'childList' ||
						record.attributeName === 'class' ||
						record.attributeName?.startsWith('aria-'),
				)
		)
			throw new Error('Refusal changed state: delayed class, ARIA, or connection mutation')
	} finally {
		observer.disconnect()
		controller.abort()
	}
}

/** Observes an unchanged row's specimen and checks its independent rendered state.
 * Tooltip and popover roots are the trigger and its ARIA-controlled and described elements;
 * a sibling inside the same figure is an independent specimen. Other families observe the
 * trigger's figure (or region) and its engine-resolved targets, including targets outside it.
 * @param scenario - The unchanged transition to observe.
 * @param context - The mounted specimen.
 * @param state - The independent rendered-state reader.
 * @param family - The component family whose lifecycle events are recorded.
 */
export async function observeShowcaseRefusal(
	scenario: ComponentScenario,
	context: ComponentSpecimen,
	state: ComponentTable['state'],
	family: string,
): Promise<void> {
	const profile =
		family === 'accordion' || family.startsWith('navbar')
			? 'collapse'
			: family.startsWith('responsive-offcanvas')
				? 'offcanvas'
				: requireValue(family.split('-')[0])
	const trigger = context.buttons?.get(context.control) ?? context.tabs?.get(context.control)
	const root =
		profile === 'tooltip' || profile === 'popover'
			? requireValue(trigger)
			: (trigger?.closest('figure') ??
				page.getByRole('region', { name: context.region, exact: true }).element())
	const roots = [root]
	if (profile === 'tooltip' || profile === 'popover') {
		for (const attribute of ['aria-controls', 'aria-describedby']) {
			for (const id of trigger?.getAttribute(attribute)?.split(/\s+/u) ?? []) {
				const target = document.getElementById(id)
				if (target && !root.contains(target)) roots.push(target)
			}
		}
	} else if (trigger)
		roots.push(...resolveTargets(trigger).filter((target) => !root.contains(target)))
	await observeShowcaseStability(roots, profile, () =>
		scenario.act(context, scenario.transition.event),
	)
	if (state(context) !== scenario.transition.to)
		throw new Error(`Refusal changed state: ${scenario.transition.name}`)
}

/** Wraps unchanged rows in a lifecycle stability observation without changing their acts.
 * @param table - The table and its independent state reader.
 * @returns Rows with the original arrangement and assertions.
 */
export function guardShowcaseScenarios(table: ComponentTable): readonly ComponentScenario[] {
	return table.scenarios.map((row) => {
		const scenario = row
		return {
			...scenario,
			act: async (context, event) => {
				if (scenario.transition.from === scenario.transition.to)
					await observeShowcaseRefusal(scenario, context, table.state, table.family)
				else await scenario.act(context, event)
			},
			assert: async (context, state) => {
				const repeated =
					scenario.transition.event === '{Enter}{Enter}' && disclosureBursts.get(context) === 2
				const destination = repeated
					? table.family === 'accordion'
						? scenario.transition.from === context.control
							? context.control
							: 'none'
						: scenario.transition.from
					: state
				await scenario.assert(context, destination)
				const references = collectShowcaseReferences()
				if (references.length > 0) throw new Error(`Showcase references: ${references.join(', ')}`)
				const missing = await collectMissingShowcaseClasses()
				if (missing.length > 0) throw new Error(`Showcase missing leaves: ${missing.join(', ')}`)
			},
		}
	})
}

/**
 * Executes a showcase table and retains the errors its announcer records for failing rows.
 * @param harness - The mounted table whose rows and announcer report the same run.
 * @returns The failing row names together with their recorded errors, in table order.
 */
export async function executeShowcaseHarness(
	harness: HarnessInterface,
): Promise<readonly string[]> {
	const announcements: string[] = []
	const logged = new Set<string>()
	const observer = new MutationObserver((records) => {
		for (const record of records)
			for (const node of record.addedNodes) announcements.push(node.textContent ?? '')
		for (const row of harness.failures) {
			if (logged.has(row)) continue
			const cause = requireValue(
				announcements.find((sentence) => sentence.startsWith(`${row}:`)),
				`No recorded error for ${row}`,
			)
			console.error('Statechart row failed', JSON.stringify({ row, cause }))
			logged.add(row)
		}
	})
	observer.observe(page.elementLocator(harness.root).getByRole('status').element(), {
		childList: true,
	})
	try {
		await harness.execute()
		return harness.failures.map((name) =>
			requireValue(
				announcements.find((sentence) => sentence.startsWith(`${name}:`)),
				`No recorded error for ${name}`,
			),
		)
	} finally {
		observer.disconnect()
	}
}

let journeyVeneer: VeneerInterface | undefined
const componentRegions = new Map<string, Pick<ComponentSpecimen, 'buttons' | 'tabs'>>()
const disclosureBursts = new WeakMap<ComponentSpecimen, number>()

/**
 * Boots the page's engine and releases the preceding journey scope.
 * @returns The engine owned by showcase cleanup.
 */
export function startJourneyVeneer(): VeneerInterface {
	journeyVeneer?.destroy()
	journeyVeneer = createVeneer(document, {
		plugins: [
			...createBootstrapPlugins(),
			createTooltipPlugin({ boot: true }),
			createPopoverPlugin({ boot: true }),
		],
	})
	return journeyVeneer
}

/**
 * Reuses the mounted showcase, restoring a specimen removed by alert dismissal.
 * @param scenario - The table row whose specimen is required.
 * @param variant - The journey project's theme and viewport.
 * @returns The specimen shared by the row's phases.
 */
export async function buildComponent(
	scenario: ComponentScenario,
	variant: JourneyVariant,
): Promise<ComponentSpecimen> {
	if (
		mounted === undefined ||
		((scenario.arrange === arrangeAlertVisibility ||
			(scenario.arrange === arrangeToastVisibility && scenario.specimen.opener === undefined)) &&
			scenario.specimen.text !== undefined &&
			!readPerception(scenario.specimen.region).includes(scenario.specimen.text))
	) {
		await buildJourney(variant, !matchMedia('(prefers-reduced-motion: reduce)').matches)
	}
	if (journeyVeneer === undefined) startJourneyVeneer()
	if (scenario.specimen.dialog !== undefined && scenario.specimen.opener !== undefined)
		await openComponentDialog(scenario.specimen)
	const regionKey = `${scenario.specimen.region}:${scenario.specimen.navigation ?? scenario.specimen.opener ?? ''}`
	const existing = componentRegions.get(regionKey)
	if (existing !== undefined) return { ...scenario.specimen, ...existing }
	const scope =
		scenario.specimen.navigation === undefined
			? page.getByRole('region', { name: scenario.specimen.region, exact: true })
			: page.getByRole('navigation', { name: scenario.specimen.navigation, exact: true })
	const controls = {
		buttons: new Map(
			scope
				.getByRole('button', { includeHidden: true })
				.elements()
				.filter((element): element is HTMLElement => element instanceof HTMLElement)
				.map((element) => [readName(element), element]),
		),
		tabs: new Map(
			scope
				.getByRole('tab', { includeHidden: true })
				.elements()
				.filter((element): element is HTMLElement => element instanceof HTMLElement)
				.map((element) => [readName(element), element]),
		),
	}
	componentRegions.set(regionKey, controls)
	return { ...scenario.specimen, ...controls }
}

/**
 * Reads a toggle button's announced pressed state inside its named section.
 * @param context - The specimen's region and accessible control name.
 * @returns The state announced by aria-pressed.
 */
export function readButtonSelection(
	context: ComponentSpecimen,
): `pressed=${ButtonInterface['active']}` {
	return readStates(resolveAccessibleWithin(context.region, 'button', context.control)).includes(
		'pressed=true',
	)
		? 'pressed=true'
		: 'pressed=false'
}

async function arrangeButtonSelection(
	context: ComponentSpecimen,
	state: `pressed=${ButtonInterface['active']}`,
): Promise<void> {
	if (document.activeElement !== context.buttons?.get(context.control))
		await clickAccessibleWithin(context.region, 'button', context.control)
	if (readButtonSelection(context) !== state)
		await clickAccessibleWithin(context.region, 'button', context.control)
	await assertButtonSelection(context, state)
}

async function actOnComponentButton(context: ComponentSpecimen, event: string): Promise<void> {
	if (event === 'click' && context.navigation !== undefined)
		await clickNavigationControl(context.navigation, context.control)
	else if (event === 'click') await clickAccessibleWithin(context.region, 'button', context.control)
	else await pressKeys(event)
}

async function assertButtonSelection(
	context: ComponentSpecimen,
	state: `pressed=${ButtonInterface['active']}`,
): Promise<void> {
	await waitForCondition(
		`${context.region} ${context.control} announces ${state}`,
		() => readButtonSelection(context) === state,
		COMPONENT_WAIT,
	)
}

/** Lists click, keyboard activation, and unchanged Escape doors on every live toggle button. */
export const BUTTON_SCENARIOS: ReadonlyArray<
	ComponentScenario<`pressed=${ButtonInterface['active']}`>
> = Object.freeze(
	[
		{ region: 'Buttons', control: 'Email updates' },
		{ region: 'Buttons', control: 'Desktop alerts' },
		{ region: 'Live examples', control: 'Toggle selection' },
	]
		.flatMap((specimen) =>
			[false, true].flatMap((pressed) =>
				['click', '{Enter}', ' ', '{Escape}'].map(
					(event): ComponentScenario<`pressed=${ButtonInterface['active']}`> => ({
						specimen,
						transition: {
							name: `${specimen.control} ${pressed} through ${event}`,
							from: `pressed=${pressed}`,
							event,
							to: `pressed=${event === '{Escape}' ? pressed : !pressed}`,
						},
						arrange: arrangeButtonSelection,
						act: actOnComponentButton,
						assert: assertButtonSelection,
					}),
				),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Email updates' ||
				transition.from === transition.to ||
				transition.event === 'click',
		),
)

/**
 * Reads alert visibility from the sentence painted in its containing region.
 * @param context - The specimen and its alert sentence.
 * @returns The settled alert state.
 */
export function readAlertVisibility(
	context: ComponentSpecimen,
): Extract<AlertInterface['phase'], 'shown' | 'hidden'> {
	return readPerception(context.region).includes(requireValue(context.text)) ? 'shown' : 'hidden'
}

async function arrangeAlertVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	await clickContents(context.region === 'Alerts' ? 'Alerts' : 'Live components')
	await traverseAccessibleWithin(context.region, 'button', context.control)
	await assertAlertVisibility(context, state)
}

async function assertAlertVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`${context.region} alert reads ${state}`,
		() => readAlertVisibility(context) === state,
		COMPONENT_WAIT,
	)
}

async function actOnAlertDismissal(context: ComponentSpecimen, event: string): Promise<void> {
	// The section alert has no role; its dismiss control identifies the Bootstrap event host.
	const host = requireValue(
		resolveAccessibleWithin(context.region, 'button', context.control).closest('.alert'),
	)
	const recorder = createRecorder<readonly [Event]>()
	for (const name of ['close.bs.alert', 'closed.bs.alert'])
		host.addEventListener(name, recorder.handler)
	try {
		await actOnComponentButton(context, event)
		if (event !== '{Escape}')
			await waitForCondition(
				'the dismissed alert is detached',
				() => !host.isConnected,
				COMPONENT_WAIT,
			)
		await waitForFrame()
		const expected = event === '{Escape}' ? '' : 'close.bs.alert,closed.bs.alert'
		const actual = recorder.calls.map(([recorded]) => recorded.type).join(',')
		if (actual !== expected)
			throw new Error(`Alert events: expected ${expected}; received ${actual}`)
	} finally {
		for (const name of ['close.bs.alert', 'closed.bs.alert'])
			host.removeEventListener(name, recorder.handler)
	}
}

/** Lists the dismiss and unchanged Escape doors on both live alerts. */
export const ALERT_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<AlertInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{ region: 'Alerts', control: 'Close', text: 'Unsaved changes.' },
		{ region: 'Live examples', control: 'Dismiss notice', text: 'This is an example notice.' },
	]
		.flatMap((specimen) =>
			['{Escape}', 'click', '{Enter}', ' '].map(
				(event): ComponentScenario<Extract<AlertInterface['phase'], 'shown' | 'hidden'>> => ({
					specimen,
					transition: {
						name: `${specimen.control} through ${event}`,
						from: 'shown',
						event,
						to: event === '{Escape}' ? 'shown' : 'hidden',
					},
					arrange: arrangeAlertVisibility,
					act: actOnAlertDismissal,
					assert: assertAlertVisibility,
				}),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Close' ||
				transition.from === transition.to ||
				transition.event === 'click',
		),
)

/**
 * Reads the expanded state a collapse trigger announces.
 * @param context - The named trigger.
 * @returns The settled Bootstrap visibility state.
 */
export function readDisclosureVisibility(
	context: ComponentSpecimen,
): Extract<CollapseInterface['phase'], 'shown' | 'hidden'> {
	return readStates(requireValue(context.buttons?.get(context.control))).includes('expanded')
		? 'shown'
		: 'hidden'
}

async function assertDisclosureVisibility(
	context: ComponentSpecimen,
	state: string,
): Promise<void> {
	await waitForCondition(
		`${context.control} announces ${state}`,
		() => readDisclosureVisibility(context) === state,
		COMPONENT_WAIT,
	)
	const trigger = requireValue(context.buttons?.get(context.control))
	const panel = requireValue(
		document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
	)
	await waitForAnimations(panel, COMPONENT_WAIT)
	await waitForCondition(
		`${context.control} panel paints ${state}`,
		() => isRendered(panel) === (state === 'shown'),
		COMPONENT_WAIT,
	)
	if (
		state === 'shown' &&
		!panel.innerText.replaceAll(/\s+/g, ' ').includes(requireValue(context.text))
	)
		throw new Error(`${context.control} lost its panel sentence`)
}

async function arrangeDisclosureVisibility(
	context: ComponentSpecimen,
	state: string,
): Promise<void> {
	if (document.activeElement !== context.buttons?.get(context.control)) {
		await actOnDisclosureControl(context, 'click')
		await assertDisclosureVisibility(context, readDisclosureVisibility(context))
	}
	if (readDisclosureVisibility(context) !== state) {
		await actOnDisclosureControl(context, 'click')
		await assertDisclosureVisibility(context, state)
	}
}

async function actOnDisclosureControl(context: ComponentSpecimen, event: string): Promise<void> {
	const trigger = requireValue(context.buttons?.get(context.control))
	const panel = requireValue(
		document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
	)
	const shown = readDisclosureVisibility(context) === 'shown'
	const expected =
		event === '{Escape}'
			? []
			: shown
				? ['hide.bs.collapse', 'hidden.bs.collapse']
				: ['show.bs.collapse', 'shown.bs.collapse']
	const recorder = createRecorder<readonly [Event]>()
	const inputs = createRecorder<readonly [Event]>()
	const listening = new AbortController()
	const names = ['show.bs.collapse', 'shown.bs.collapse', 'hide.bs.collapse', 'hidden.bs.collapse']
	for (const name of names) panel.addEventListener(name, recorder.handler)
	trigger.addEventListener('click', inputs.handler, {
		capture: true,
		signal: listening.signal,
	})
	try {
		await actOnComponentButton(context, event)
		if (event === '{Enter}{Enter}') {
			if (inputs.count !== 2)
				throw new Error(`${context.control} did not receive both burst activations`)
			// The engine emits show.bs.collapse or hide.bs.collapse only for an activation it accepts.
			const accepted = recorder.calls.filter(
				([recorded]) =>
					recorded.type === 'show.bs.collapse' || recorded.type === 'hide.bs.collapse',
			).length
			disclosureBursts.set(context, accepted)
			if (accepted === 2)
				expected.push(
					...(shown
						? ['show.bs.collapse', 'shown.bs.collapse']
						: ['hide.bs.collapse', 'hidden.bs.collapse']),
				)
		}
		await waitForCondition(
			`${context.control} completes ${event}`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted collapse events out of order`)
	} finally {
		for (const name of names) panel.removeEventListener(name, recorder.handler)
		listening.abort()
	}
}

/** Lists both directions and Escape on vertical, horizontal, and live-example disclosures. */
export const COLLAPSE_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<CollapseInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{
			region: 'Collapse',
			control: 'Depot hours',
			text: 'Deliveries to the Riverside depot arrive between 07:00 and 09:00 and need a signature at the gate.',
		},
		{
			region: 'Collapse',
			control: 'Delivery details',
			text: 'Deliveries to the Riverside depot arrive between 07:00 and 09:00.',
		},
		{ region: 'Collapse', control: 'Order filters', text: 'Filters: open orders, this month.' },
		{
			region: 'Live examples',
			control: 'Expand details',
			text: 'This panel opens and closes without replacing its content.',
		},
	]
		.flatMap((specimen) =>
			[false, true].flatMap((shown) =>
				['click', '{Enter}', ' ', '{Escape}', '{Enter}{Enter}'].map(
					(event): ComponentScenario<Extract<CollapseInterface['phase'], 'shown' | 'hidden'>> => ({
						specimen,
						transition: {
							name: `${specimen.control} ${shown ? 'shown' : 'hidden'} through ${event}`,
							from: shown ? 'shown' : 'hidden',
							event,
							to: event === '{Escape}' ? (shown ? 'shown' : 'hidden') : shown ? 'hidden' : 'shown',
						},
						arrange: arrangeDisclosureVisibility,
						act: actOnDisclosureControl,
						assert: assertDisclosureVisibility,
					}),
				),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Depot hours' ||
				transition.from === transition.to ||
				transition.event === '{Enter}{Enter}' ||
				transition.event === 'click',
		),
)

/**
 * Reads the expanded header in an accordion, refusing simultaneous expanded siblings.
 * @param context - The accordion's accessible header names.
 * @returns The expanded header name, or none.
 */
export function readAccordionSelection(context: ComponentSpecimen): string {
	const expanded = requireValue(context.siblings).filter(
		(control) => readDisclosureVisibility({ ...context, control }) === 'shown',
	)
	if (expanded.length > 1)
		throw new Error(`Accordion has expanded siblings: ${expanded.join(', ')}`)
	return expanded[0] ?? 'none'
}

async function assertAccordionSelection(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`Accordion selects ${state}`,
		() => readAccordionSelection(context) === state,
		COMPONENT_WAIT,
	)
	for (const control of requireValue(context.siblings)) {
		const trigger = requireValue(context.buttons?.get(control))
		const panel = requireValue(
			document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
		)
		await waitForAnimations(panel, COMPONENT_WAIT)
		await waitForCondition(
			`${control} panel visibility`,
			() => isRendered(panel) === (control === state),
			COMPONENT_WAIT,
		)
		if (control === state && panel.innerText.trim() === '')
			throw new Error(`${control} renders an empty panel`)
	}
}

async function arrangeAccordionSelection(context: ComponentSpecimen, state: string): Promise<void> {
	const selected = readAccordionSelection(context)
	if (selected !== state) {
		await clickAccessibleWithin(context.region, 'button', state === 'none' ? selected : state)
		await assertAccordionSelection(context, state)
	}
	if (document.activeElement !== context.buttons?.get(context.control)) {
		const siblings = requireValue(context.siblings)
		const focused = siblings.findIndex(
			(name) => document.activeElement === context.buttons?.get(name),
		)
		const distance = siblings.indexOf(context.control) - focused
		if (focused < 0) {
			await clickContents('Accordion')
			await traverseAccessibleWithin(context.region, 'button', context.control)
		} else {
			await pressKeys(
				distance < 0 ? `{Shift>}${'{Tab}'.repeat(-distance)}{/Shift}` : '{Tab}'.repeat(distance),
			)
			if (document.activeElement !== context.buttons?.get(context.control))
				throw new Error(`Accordion traversal did not reach ${context.control}`)
		}
	}
	await assertAccordionSelection(context, state)
}

/** Lists each accordion header's open, close, sibling-switch, and unchanged Escape doors. */
export const ACCORDION_SCENARIOS: readonly ComponentScenario[] = Object.freeze(
	[
		['Shipping and delivery', 'Returns and exchanges', 'Warranty coverage'],
		['Billing cycle', 'Adding seats', 'Cancelling a plan'],
	]
		.flatMap((siblings) =>
			['none', ...siblings].flatMap((from) =>
				siblings.flatMap((control) =>
					['click', '{Enter}', ' ', '{Escape}', '{Enter}{Enter}'].map((event) => ({
						specimen: { region: 'Accordion', control, siblings },
						transition: {
							name: `${from} through ${control} ${event}`,
							from,
							event,
							to: event === '{Escape}' ? from : from === control ? 'none' : control,
						},
						arrange: arrangeAccordionSelection,
						act: actOnDisclosureControl,
						assert: assertAccordionSelection,
					})),
				),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.siblings?.[0] === 'Shipping and delivery' ||
				transition.from === transition.to ||
				transition.event === '{Enter}{Enter}' ||
				(transition.event === 'click' &&
					specimen.control === 'Billing cycle' &&
					(transition.from === 'none' || transition.from === specimen.control)),
		),
)

/**
 * Reads the selected tab within one tab, pill, or list specimen.
 * @param context - The specimen's tab names and rendered controls.
 * @returns The selected tab's accessible name.
 * @throws Thrown when the specimen announces no selected tab or several.
 */
export function readTabSelection(context: ComponentSpecimen): string {
	const selected = requireValue(context.siblings).filter((name) =>
		readStates(requireValue(context.tabs?.get(name))).includes('selected=true'),
	)
	if (selected.length !== 1) throw new Error(`Tabs announce ${selected.length} selected controls`)
	return requireValue(selected[0])
}

async function assertTabSelection(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`Tabs select ${state}`,
		() => readTabSelection(context) === state,
		COMPONENT_WAIT,
	)
	for (const name of requireValue(context.siblings)) {
		const tab = requireValue(context.tabs?.get(name))
		const panel = requireValue(
			document.getElementById(requireValue(tab.getAttribute('aria-controls'))),
		)
		await waitForCondition(
			`${name} panel and selection agree`,
			() =>
				isRendered(panel) === (name === state) &&
				(name !== state || panel.checkVisibility({ checkOpacity: true })) &&
				readStates(tab).includes(`selected=${name === state}`),
			COMPONENT_WAIT,
		)
		await waitForAnimations(panel, COMPONENT_WAIT)
	}
	const sentence = requireValue(context.content?.[state])
	if (!readPerception(state).includes(sentence))
		throw new Error(`${state} does not paint ${sentence}`)
}

async function arrangeTabSelection(context: ComponentSpecimen, state: string): Promise<void> {
	const selected = readTabSelection(context)
	if (document.activeElement !== context.tabs?.get(selected))
		await clickAccessibleWithin(context.region, 'tab', selected)
	const siblings = requireValue(context.siblings)
	const steps =
		(siblings.indexOf(state) - siblings.indexOf(selected) + siblings.length) % siblings.length
	for (let step = 0; step < steps; step++) await pressKeys('{ArrowRight}')
	await assertTabSelection(context, state)
}

async function actOnTabSelection(context: ComponentSpecimen, event: string): Promise<void> {
	const selected = readTabSelection(context)
	const host = requireValue(requireValue(context.tabs?.get(selected)).closest('[role="tablist"]'))
	const names = ['hide.bs.tab', 'show.bs.tab', 'hidden.bs.tab', 'shown.bs.tab']
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (event === 'click') await clickAccessibleWithin(context.region, 'tab', selected)
		else await pressKeys(event)
		await waitForFrame()
		const expected = readTabSelection(context) === selected ? [] : names
		await waitForCondition(
			'tab transition completes',
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error('Tab events depart from hide, show, hidden, shown order')
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists arrow, boundary, selected-click, and Escape doors for tab, pill, list, and live-example panes. */
export const TAB_SCENARIOS: readonly ComponentScenario[] = Object.freeze(
	[
		{
			region: 'Navs and tabs',
			content: {
				Shipment: 'Order 7731 ships from Rotterdam on 2026-10-06 in two parcels.',
				History: 'Created on 2026-09-29 and paid on 2026-09-30.',
			},
		},
		{
			region: 'Navs and tabs',
			content: {
				Route: 'Rotterdam to Lisbon by sea, then by road to the Évora depot.',
				Customs: 'Cleared at Rotterdam on 2026-10-04 under declaration CD-55120.',
			},
		},
		{
			region: 'List group',
			content: {
				Stock: '1,240 pallets on hand across aisles A to F.',
				Inbound: 'Three trucks arrive at Gate 3 before noon.',
				Outbound: 'Order 7731 leaves on the Tuesday sailing.',
			},
		},
		{
			region: 'Live examples',
			content: {
				Details: 'Expand details',
				Notes: 'Tab selection keeps the panel and its accessible state together.',
			},
		},
	]
		.flatMap(({ region, content }) =>
			Object.keys(content).flatMap((from, index, siblings) =>
				[
					'click',
					'{ArrowLeft}',
					'{ArrowRight}',
					'{ArrowUp}',
					'{ArrowDown}',
					'{Home}',
					'{End}',
					'{Escape}',
				].map((event) => ({
					specimen: { region, control: from, siblings, content },
					transition: {
						name: `${region} ${from} through ${event}`,
						from,
						event,
						to:
							event === 'click' || event === '{Escape}'
								? from
								: requireValue(
										siblings[
											event === '{Home}'
												? 0
												: event === '{End}'
													? siblings.length - 1
													: (index +
															(event === '{ArrowLeft}' || event === '{ArrowUp}' ? -1 : 1) +
															siblings.length) %
														siblings.length
										],
									),
					},
					arrange: arrangeTabSelection,
					act: actOnTabSelection,
					assert: assertTabSelection,
				})),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.region === 'List group' ||
				transition.from === transition.to ||
				transition.event === '{ArrowRight}',
		),
)

/**
 * Reads the dropdown toggle's announced expansion.
 * @param context - The named menu toggle and its rendered control.
 * @returns The expansion announced by aria-expanded.
 */
export function readDropdownExpansion(
	context: ComponentSpecimen,
): `expanded=${DropdownInterface['visible']}` {
	return readStates(requireValue(context.buttons?.get(context.control))).includes('expanded')
		? 'expanded=true'
		: 'expanded=false'
}

async function assertDropdownExpansion(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`${context.control} announces ${state}`,
		() => readDropdownExpansion(context) === state,
		COMPONENT_WAIT,
	)
	// Bootstrap places this roleless list next to the toggle; the control owns its DOM contract.
	const menu = requireValue(requireValue(context.buttons?.get(context.control)).nextElementSibling)
	await waitForCondition(
		`${context.control} menu visibility`,
		() => isRendered(menu) === (state === 'expanded=true'),
		COMPONENT_WAIT,
	)
	if (state === 'expanded=true' && menu instanceof HTMLElement) {
		for (const choice of requireValue(context.options))
			if (!menu.innerText.includes(choice)) throw new Error(`${context.control} lost ${choice}`)
	}
}

async function arrangeDropdownExpansion(context: ComponentSpecimen, state: string): Promise<void> {
	if (context.opener !== undefined) await openComponentDialog(context)
	if (document.activeElement !== context.buttons?.get(context.control))
		await clickAccessibleWithin(context.region, 'button', context.control)
	if (readDropdownExpansion(context) !== state)
		await clickAccessibleWithin(context.region, 'button', context.control)
	await assertDropdownExpansion(context, state)
}

async function actOnDropdownControl(context: ComponentSpecimen, event: string): Promise<void> {
	const host = requireValue(context.buttons?.get(context.control))
	const names = ['show.bs.dropdown', 'shown.bs.dropdown', 'hide.bs.dropdown', 'hidden.bs.dropdown']
	const recorder = createRecorder<readonly [Event]>()
	const before = readDropdownExpansion(context)
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (event === 'outside') {
			if (context.dialog !== undefined) await clickDialogControl(context.dialog, 'Done')
			else await clickAccessible('button', 'Bootstrap')
		} else if (requireValue(context.options).includes(event))
			await clickAccessibleWithin(context.region, context.role ?? 'link', event)
		else await actOnComponentButton(context, event)
		await waitForFrame()
		const after = readDropdownExpansion(context)
		const expected =
			before === after ? [] : after === 'expanded=true' ? names.slice(0, 2) : names.slice(2)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted unexpected dropdown events`)
		if (event.startsWith('{Arrow')) {
			const focused = document.activeElement
			const destination =
				event === '{ArrowUp}'
					? context.options?.at(-1)
					: context.options?.[event === '{ArrowDown}{ArrowDown}' ? 1 % context.options.length : 0]
			if (!(focused instanceof HTMLElement) || readName(focused) !== requireValue(destination))
				throw new Error(`${context.control} arrow did not reach a menu option`)
		}
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists each live section menu's opening, closing, item, outside-click, and keyboard refusal doors. */
export const DROPDOWN_SCENARIOS: ReadonlyArray<
	ComponentScenario<`expanded=${DropdownInterface['visible']}`>
> = Object.freeze(
	[
		{
			region: 'Dropdowns',
			control: 'Export',
			options: ['CSV file', 'Excel workbook', 'PDF summary'],
		},
		{
			region: 'Dropdowns',
			control: 'More publishing options',
			options: ['Schedule', 'Publish to staging', 'Save as template'],
		},
		{ region: 'Dropdowns', control: 'Status', options: ['Available', 'In a meeting', 'Away'] },
		{ region: 'Dropdowns', control: 'Move to', options: ['Backlog', 'In progress', 'Done'] },
		{ region: 'Dropdowns', control: 'Assign', options: ['Mira Patel', 'Jonas Berg', 'Ana Ruiz'] },
		{ region: 'Dropdowns', control: 'Sort', options: ['Recent first', 'Oldest first'] },
		{ region: 'Dropdowns', control: 'Zoom', options: ['Fit to width', 'Actual size'] },
		{ region: 'Dropdowns', control: 'Columns', options: ['Owner', 'Due date'] },
		{ region: 'Dropdowns', control: 'Density', options: ['Compact', 'Comfortable'] },
		{ region: 'Navbar', control: 'Notebooks', options: ['Birds', 'Wildflowers'] },
	]
		.flatMap((specimen) =>
			[false, true].flatMap((expanded) =>
				[
					'click',
					'{Enter}',
					'{ArrowDown}',
					'{ArrowUp}',
					'{ArrowDown}{ArrowDown}',
					'{Escape}',
					'outside',
					...(expanded ? specimen.options : []),
				].map((event): ComponentScenario<`expanded=${DropdownInterface['visible']}`> => ({
					specimen,
					transition: {
						name: `${specimen.control} ${expanded} through ${event}`,
						from: `expanded=${expanded}`,
						event,
						to: `expanded=${event === 'click' || event === '{Enter}' ? !expanded : event.startsWith('{Arrow')}`,
					},
					arrange: arrangeDropdownExpansion,
					act: actOnDropdownControl,
					assert: assertDropdownExpansion,
				})),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Export' ||
				transition.from === transition.to ||
				transition.event === 'click',
		),
)

/**
 * Reads whether a tooltip or popover trigger announces a description.
 * @param context - The trigger's named specimen.
 * @returns The tip's settled visibility state.
 */
export function readTipVisibility(
	context: ComponentSpecimen,
): Extract<TipInterface['phase'], 'shown' | 'hidden'> {
	return readStates(requireValue(context.buttons?.get(context.control))).includes('described')
		? 'shown'
		: 'hidden'
}

async function assertTipVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	const host = requireValue(context.buttons?.get(context.control))
	const registry = new Registry(document)
	const component =
		host.getAttribute('data-bs-toggle') === 'popover'
			? registry.component(createPopoverPlugin(), host)
			: registry.component(createTooltipPlugin(), host)
	await waitForCondition(
		`${context.control} description is ${state}`,
		() => readTipVisibility(context) === state && component?.phase === state,
		COMPONENT_WAIT,
	)
	if (state === 'hidden') return
	const trigger = requireValue(context.buttons?.get(context.control))
	const tip = requireValue(
		document.getElementById(requireValue(trigger.getAttribute('aria-describedby'))),
	)
	await waitForAnimations(tip, COMPONENT_WAIT)
	await waitForCondition(
		`${context.control} paints its description`,
		() =>
			isRendered(tip) && tip.innerText.replaceAll(/\s+/g, ' ').includes(requireValue(context.text)),
		COMPONENT_WAIT,
	)
	if (readRole(tip) !== 'tooltip')
		throw new Error(`${context.control} description has no tooltip role`)
}

async function arrangeTooltipVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	await clickAccessible('button', 'Bootstrap')
	await assertTipVisibility(context, 'hidden')
	if (state === 'shown') {
		if (context.focused) {
			await clickContents('Tooltips')
			await traverseAccessibleWithin(context.region, 'button', context.control)
		} else await hoverAccessible('button', context.control)
		await assertTipVisibility(context, state)
	}
}

async function actOnTipControl(context: ComponentSpecimen, event: string): Promise<void> {
	const trigger = requireValue(context.buttons?.get(context.control))
	const profile = requireValue(trigger.getAttribute('data-bs-toggle'))
	const names = ['show', 'inserted', 'shown', 'hide', 'hidden'].map(
		(name) => `${name}.bs.${profile}`,
	)
	const before = readTipVisibility(context)
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) trigger.addEventListener(name, recorder.handler)
	try {
		if (event === 'hover') await hoverAccessible('button', context.control)
		else if (event === 'leave') await hoverAccessible('button', 'Bootstrap')
		else if (event === 'focus') {
			await clickContents('Tooltips')
			await traverseAccessibleWithin(context.region, 'button', context.control)
		} else if (event === 'blur') await pressKeys('{Tab}')
		else await actOnComponentButton(context, event)
		await waitForFrame()
		const changes =
			event === 'hover' || event === 'focus'
				? before === 'hidden'
				: event === 'leave' || event === 'blur'
					? before === 'shown'
					: event !== '{Escape}'
		const expected = !changes ? [] : before === 'hidden' ? names.slice(0, 3) : names.slice(3)
		await waitForCondition(
			`${context.control} finishes its ${event} events`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted unexpected tip events`)
	} finally {
		for (const name of names) trigger.removeEventListener(name, recorder.handler)
	}
}

/** Lists hover, focus, leave, blur, and unchanged doors on each live section tooltip. */
export const TOOLTIP_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<TipInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{ control: 'Hint above', text: 'Tooltip on top' },
		{ control: 'Hint to the right', text: 'Tooltip on the right' },
		{ control: 'Hint below', text: 'Tooltip below' },
		{ control: 'Hint to the left', text: 'Tooltip on the left' },
	]
		.flatMap((specimen) =>
			['hover', 'focus', 'leave', 'blur', '{Escape}', 'hover again'].map(
				(door): ComponentScenario<Extract<TipInterface['phase'], 'shown' | 'hidden'>> => ({
					specimen: {
						...specimen,
						region: 'Tooltips',
						focused: door === 'blur' || door === '{Escape}',
					},
					transition: {
						name: `${specimen.control} through ${door}`,
						from: door === 'hover' || door === 'focus' ? 'hidden' : 'shown',
						event: door === 'hover again' ? 'hover' : door,
						to: door === 'leave' || door === 'blur' ? 'hidden' : 'shown',
					},
					arrange: arrangeTooltipVisibility,
					act: actOnTipControl,
					assert: assertTipVisibility,
				}),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Hint above' ||
				transition.from === transition.to ||
				transition.event === 'hover' ||
				transition.event === 'leave',
		),
)

/** Dismisses other specimens' popovers through their named controls before the next click.
 * @param context - The specimen whose own popover must remain untouched.
 * @returns Resolves after every other popover panel leaves the document.
 */
export async function dismissOtherPopovers(context: ComponentSpecimen): Promise<void> {
	const host = requireValue(context.buttons?.get(context.control))
	const panel = document.getElementById(host.getAttribute('aria-describedby') ?? '') ?? undefined
	const base = CLASS_NAMES.bootstrap.components.popover.base
	for (const other of readStrayTipPanels(panel)) {
		if (!other.classList.contains(base) || !other.classList.contains('show')) continue
		const trigger = requireValue(
			document.querySelector(`[aria-describedby~="${CSS.escape(other.id)}"]`),
		)
		const region = requireValue(
			page
				.getByRole('region')
				.elements()
				.find((element) => element.contains(trigger)),
		)
		await clickAccessibleWithin(readName(region), 'button', readName(trigger))
		await waitForCondition(
			`${readName(trigger)} popover leaves the document`,
			() => !other.isConnected,
			COMPONENT_WAIT,
		)
	}
	await waitForCondition(
		`${context.control} has no other popover panel`,
		() => !readStrayTipPanels(panel).some((element) => element.classList.contains(base)),
		COMPONENT_WAIT,
	)
}

async function arrangePopoverVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	await dismissOtherPopovers(context)
	const shown = readTipVisibility(context) === 'shown'
	if (document.activeElement !== context.buttons?.get(context.control)) {
		await clickAccessibleWithin(context.region, 'button', context.control)
		await assertTipVisibility(context, shown ? 'hidden' : 'shown')
	}
	if (readTipVisibility(context) !== state) {
		await clickAccessibleWithin(context.region, 'button', context.control)
		await assertTipVisibility(context, state)
	}
}

/** Lists pointer and keyboard toggles and unchanged Escape on every live popover. */
export const POPOVER_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<TipInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{
			region: 'Popovers',
			control: 'Customs status',
			text: 'Held at customs Upload a commercial invoice before 2026-10-09 to release the parcel.',
		},
		{
			region: 'Popovers',
			control: 'Delivery status',
			text: 'Out for delivery The courier expects to arrive between 14:00 and 16:00.',
		},
		{
			region: 'Popovers',
			control: 'Billing status',
			text: 'Invoice paid Payment for invoice INV-2048 cleared on 2026-09-30.',
		},
		{
			region: 'Live examples',
			control: 'More context',
			text: 'More context Click this button again to close the example.',
		},
	]
		.flatMap((specimen) =>
			[false, true].flatMap((shown) =>
				['click', '{Enter}', ' ', '{Escape}'].map(
					(event): ComponentScenario<Extract<TipInterface['phase'], 'shown' | 'hidden'>> => ({
						specimen,
						transition: {
							name: `${specimen.control} ${shown} through ${event}`,
							from: shown ? 'shown' : 'hidden',
							event,
							to: event === '{Escape}' ? (shown ? 'shown' : 'hidden') : shown ? 'hidden' : 'shown',
						},
						arrange: arrangePopoverVisibility,
						act: actOnTipControl,
						assert: assertTipVisibility,
					}),
				),
			),
		)
		.filter(
			({ specimen, transition }) =>
				specimen.control === 'Customs status' ||
				transition.from === transition.to ||
				transition.event === 'click',
		),
)

/**
 * Reads a toast through its dismiss control and the box the page paints.
 * @param context - The toast's named dismiss control.
 * @returns The rendered toast visibility.
 */
export function readToastVisibility(
	context: ComponentSpecimen,
): Extract<ToastInterface['phase'], 'shown' | 'hidden'> {
	// The dismiss-only specimens have no role; their named controls identify the toast host.
	const host = requireValue(requireValue(context.buttons?.get(context.control)).closest('.toast'))
	return isRendered(host) ? 'shown' : 'hidden'
}

async function assertToastVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	const host = requireValue(requireValue(context.buttons?.get(context.control)).closest('.toast'))
	await waitForAnimations(host, COMPONENT_WAIT)
	await waitForCondition(
		`${context.control} toast is ${state}`,
		() => readToastVisibility(context) === state && !host.classList.contains('showing'),
		COMPONENT_WAIT,
	)
	if (state === 'shown' && !readPerception(context.region).includes(requireValue(context.text)))
		throw new Error(`${context.control} lost its toast sentence`)
	if (context.opener !== undefined) {
		const trigger = requireValue(context.buttons?.get(context.opener))
		if (trigger.getAttribute('aria-controls') !== host.id || readRole(host) !== 'status')
			throw new Error(`${context.opener} does not control its toast status`)
	}
}

async function arrangeToastVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	if (readToastVisibility(context) !== state) {
		await clickAccessibleWithin(
			context.region,
			'button',
			state === 'shown' ? requireValue(context.opener) : context.control,
		)
	}
	await assertToastVisibility(context, state)
}

async function actOnToastControl(context: ComponentSpecimen, event: string): Promise<void> {
	const [door, keys] = event.split(':')
	const control =
		door === 'show' || readToastVisibility(context) === 'hidden'
			? requireValue(context.opener)
			: context.control
	if (keys !== 'click' && document.activeElement !== context.buttons?.get(control)) {
		await clickContents(context.region === 'Toasts' ? 'Toasts' : 'Live components')
		await traverseAccessibleWithin(context.region, 'button', control)
	}
	const host = requireValue(requireValue(context.buttons?.get(context.control)).closest('.toast'))
	const names = ['show.bs.toast', 'shown.bs.toast', 'hide.bs.toast', 'hidden.bs.toast']
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (keys === 'click') await clickAccessibleWithin(context.region, 'button', control)
		else await pressKeys(requireValue(keys))
		const expected = door === 'escape' ? [] : door === 'show' ? names.slice(0, 2) : names.slice(2)
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForFrame()
		await waitForCondition(
			`${control} completes its toast events`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(
				`${control} emitted unexpected toast events: ${recorder.calls.map(([recorded]) => recorded.type).join(',')}`,
			)
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists show, repeated-show, dismiss, and Escape doors on the page's toasts. */
export const TOAST_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<ToastInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze([
	...[
		{
			region: 'Toasts',
			control: 'Close the upload toast',
			opener: 'Show the upload toast',
			text: 'The customs invoice finished uploading.',
		},
		{
			region: 'Live examples',
			control: 'Dismiss notification',
			opener: 'Show notification',
			text: 'The notification stays until you dismiss it.',
		},
	].flatMap((specimen) =>
		[false, true].flatMap((shown) =>
			[
				'show:click',
				...(specimen.region === 'Toasts' ? ['show:{Enter}', 'show: '] : []),
				'escape:{Escape}',
				...(shown
					? [
							'dismiss:click',
							...(specimen.region === 'Toasts' ? ['dismiss:{Enter}', 'dismiss: '] : []),
						]
					: []),
			].map((event): ComponentScenario<Extract<ToastInterface['phase'], 'shown' | 'hidden'>> => ({
				specimen,
				transition: {
					name: `${specimen.control} ${shown ? 'shown' : 'hidden'} through ${event}`,
					from: shown ? 'shown' : 'hidden',
					event,
					to: event.startsWith('escape')
						? shown
							? 'shown'
							: 'hidden'
						: event.startsWith('show')
							? 'shown'
							: 'hidden',
				},
				arrange: arrangeToastVisibility,
				act: actOnToastControl,
				assert: assertToastVisibility,
			})),
		),
	),
	...[
		{
			control: 'Close the build pipeline toast',
			text: 'Release 4.2.0 deployed to the staging cluster.',
		},
		{ control: 'Close the invoice toast', text: 'Invoice INV-2048 sent to the client.' },
		{ control: 'Close the Mira Patel toast', text: 'The draft contract is ready for your review.' },
		{ control: 'Close the calendar toast', text: 'Design review starts at 14:00 in room 3.' },
	].flatMap((specimen) =>
		['escape:{Escape}', 'dismiss:click'].map(
			(event): ComponentScenario<Extract<ToastInterface['phase'], 'shown' | 'hidden'>> => ({
				specimen: { ...specimen, region: 'Toasts' },
				transition: {
					name: `${specimen.control} through ${event}`,
					from: 'shown',
					event,
					to: event.startsWith('escape') ? 'shown' : 'hidden',
				},
				arrange: arrangeToastVisibility,
				act: actOnToastControl,
				assert: assertToastVisibility,
			}),
		),
	),
])

/**
 * Reads the roleless slide boxes controlled by a named carousel button.
 * @param context - The next button and its rendered region.
 * @returns The slide boxes in the page's declared order.
 */
export function readCarouselItems(context: ComponentSpecimen): readonly HTMLElement[] {
	const trigger = requireValue(context.buttons?.get(context.control))
	const host = requireValue(
		document.querySelector(requireValue(trigger.getAttribute('data-bs-target'))),
	)
	// Bootstrap's slide wrappers have no role; the named button owns their target and order.
	return [...host.querySelectorAll<HTMLElement>('.carousel-item')]
}

/**
 * Reads the painted active slide's index from the carousel's DOM contract.
 * @param context - The named carousel specimen.
 * @returns The index of its rendered active slide.
 */
export function readCarouselSelection(
	context: ComponentSpecimen,
): `${Exclude<CarouselInterface['index'], undefined>}` {
	const selected = readCarouselItems(context).findIndex(
		(slide) => slide.classList.contains('active') && isRendered(slide),
	)
	if (selected < 0) throw new Error(`${context.control} has no painted active slide`)
	return `${selected}`
}

async function assertCarouselSelection(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`${context.control} selects slide ${state}`,
		() => readCarouselSelection(context) === state,
		COMPONENT_WAIT,
	)
	const slides = readCarouselItems(context)
	for (const [index, slide] of slides.entries()) {
		await waitForAnimations(slide, COMPONENT_WAIT)
		if (isRendered(slide) !== (String(index) === state))
			throw new Error(`${context.control} paints the wrong slide population`)
	}
	for (const [index, name] of (context.indicators ?? []).entries()) {
		if (
			readStates(requireValue(context.buttons?.get(name))).includes('current') !==
			(String(index) === state)
		)
			throw new Error(`${name} disagrees with the painted slide`)
	}
	const slide = requireValue(slides[Number(state)])
	const sentence = requireValue(context.siblings?.[Number(state)])
	if (
		!slide.innerText.includes(sentence) &&
		!page
			.getByRole('img', { name: sentence, exact: true })
			.elements()
			.some((image) => slide.contains(image) && isRendered(image))
	)
		throw new Error(`${context.control} lost the slide content ${sentence}`)
}

async function arrangeCarouselSelection(context: ComponentSpecimen, state: string): Promise<void> {
	const slides = readCarouselItems(context)
	const host = requireValue(slides[0]?.parentElement?.parentElement)
	// The focusing click starts a slide too; each click settles before the selection is read again.
	if (!host.contains(document.activeElement)) {
		await clickAccessibleWithin(context.region, 'button', context.control)
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForCondition(
			'carousel focusing slide settles',
			() => slides.filter(isRendered).length === 1,
			COMPONENT_WAIT,
		)
		await waitForFrame()
	}
	for (let step = 0; readCarouselSelection(context) !== state && step < slides.length; step++) {
		await clickAccessibleWithin(context.region, 'button', context.control)
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForCondition(
			'carousel arrangement slide settles',
			() => slides.filter(isRendered).length === 1,
			COMPONENT_WAIT,
		)
		await waitForFrame()
	}
	await assertCarouselSelection(context, state)
}

async function actOnCarouselControl(context: ComponentSpecimen, event: string): Promise<void> {
	const host = requireValue(readCarouselItems(context)[0]?.parentElement?.parentElement)
	const before = readCarouselSelection(context)
	const names = ['slide.bs.carousel', 'slid.bs.carousel']
	const recorder = createRecorder<readonly [Event]>()
	const frames = createRecorder<readonly [number, boolean]>()
	const listening = new AbortController()
	for (const name of names) host.addEventListener(name, recorder.handler)
	// Bootstrap's slide keeps the outgoing item painted beside the incoming one until the transition ends.
	host.addEventListener(
		'slide.bs.carousel',
		() =>
			requestAnimationFrame(() => {
				const slides = readCarouselItems(context)
				frames.handler(
					slides.filter((slide) => isRendered(slide)).length,
					!recorder.calls.some(([recorded]) => recorded.type === 'slid.bs.carousel'),
				)
			}),
		{ signal: listening.signal },
	)
	try {
		if (event.startsWith('{')) await pressKeys(event)
		else if (context.indicators?.includes(event))
			await clickAccessibleWithin(context.region, 'button', event)
		else {
			const [direction, keys] = event.split(':')
			const control = requireValue(context.options?.[direction === 'previous' ? 0 : 1])
			if (keys === 'click') await clickAccessibleWithin(context.region, 'button', control)
			else {
				const controls = [...(context.indicators ?? []), ...requireValue(context.options)]
				const focused = controls.findIndex(
					(name) => document.activeElement === context.buttons?.get(name),
				)
				if (focused < 0) throw new Error(`${context.control} has no focused carousel control`)
				const distance = controls.indexOf(control) - focused
				if (distance !== 0)
					await pressKeys(
						distance < 0
							? `{Shift>}${'{Tab}'.repeat(-distance)}{/Shift}`
							: '{Tab}'.repeat(distance),
					)
				if (document.activeElement !== context.buttons?.get(control))
					throw new Error(`Carousel traversal did not reach ${control}`)
				await pressKeys(requireValue(keys))
			}
		}
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForFrame()
		const expected =
			event === '{Escape}' || context.indicators?.indexOf(event) === Number(before) ? [] : names
		await waitForCondition(
			`${context.control} completes its carousel events`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted unexpected carousel events`)
		if (
			expected.length > 0 &&
			(frames.count !== 1 || frames.calls.some(([painted, moving]) => painted !== (moving ? 2 : 1)))
		)
			throw new Error(
				`${context.control} painted the wrong slide count in the first frame of a slide`,
			)
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
		listening.abort()
	}
}

/** Lists carousel wrapping, directional keys, indicators, and unchanged selection doors. */
export const CAROUSEL_SCENARIOS: ReadonlyArray<
	ComponentScenario<`${Exclude<CarouselInterface['index'], undefined>}`>
> = Object.freeze(
	[
		{
			region: 'Carousel',
			control: 'Next route',
			options: ['Previous route', 'Next route'],
			siblings: ['Grey hills under a pale sun', 'Green hills', 'Blue hills'],
			indicators: ['Route 1', 'Route 2', 'Route 3'],
		},
		{
			region: 'Carousel',
			control: 'Next photo',
			options: ['Previous photo', 'Next photo'],
			siblings: ['Green hills', 'Blue hills'],
			indicators: [],
		},
		{
			region: 'Carousel',
			control: 'Next sketch',
			options: ['Previous sketch', 'Next sketch'],
			siblings: ['Pale grey hills', 'Pale grey hills'],
			indicators: ['Sketch 1', 'Sketch 2'],
		},
		{
			region: 'Live examples',
			control: 'Next slide',
			options: ['Previous slide', 'Next slide'],
			siblings: ['Navigation starts with a clear next step.', 'Go back whenever you need to.'],
			indicators: [],
		},
	].flatMap((specimen) =>
		specimen.siblings.flatMap((_sentence, from) =>
			[
				...(specimen.control === 'Next route'
					? [
							'previous:click',
							'next:click',
							'previous:{Enter}',
							'next:{Enter}',
							'previous: ',
							'next: ',
							'{ArrowLeft}',
							'{ArrowRight}',
							...specimen.indicators,
						]
					: [
							from === 0 ? 'next:click' : 'previous:click',
							...specimen.indicators.filter((_name, index) => index === from),
						]),
				'{Escape}',
			].map((event): ComponentScenario<`${Exclude<CarouselInterface['index'], undefined>}`> => ({
				specimen,
				transition: {
					name: `${specimen.control} slide ${from} through ${event}`,
					from: `${from}`,
					event,
					to: `${event === '{Escape}' ? from : specimen.indicators.includes(event) ? specimen.indicators.indexOf(event) : (from + (event.startsWith('previous') || event === '{ArrowLeft}' ? -1 : 1) + specimen.siblings.length) % specimen.siblings.length}`,
				},
				arrange: arrangeCarouselSelection,
				act: actOnCarouselControl,
				assert: assertCarouselSelection,
			})),
		),
	),
)

/**
 * Clicks one reachable button inside the named presented dialog.
 * @param dialog - The dialog's accessible name.
 * @param name - The button's exact accessible name.
 * @returns Completion of the trusted pointer activation.
 */
export async function clickDialogControl(dialog: string, name: string): Promise<void> {
	const matches = page
		.getByRole('dialog', { name: dialog, exact: true })
		.getByRole('button', { name, exact: true })
		.elements()
		.filter(isReachable)
	if (matches.length !== 1)
		throw new Error(`Dialog "${dialog}" has ${matches.length} reachable buttons named "${name}"`)
	await userEvent.click(requireValue(matches[0]))
}

/**
 * Clicks a painted backdrop point outside the named dialog's panel.
 * @param dialog - The presented dialog's accessible name.
 * @returns Completion of the trusted backdrop activation.
 */
export async function clickDialogBackdrop(dialog: string): Promise<void> {
	const host = page.getByRole('dialog', { name: dialog, exact: true }).element()
	const modal = host.classList.contains('modal')
	// The backdrop and modal-content wrappers have no role; the named dialog scopes these boxes.
	const panel = modal ? requireValue(host.querySelector('.modal-content')) : host
	const surface = modal
		? host
		: requireValue(
				collectOverlays().find((overlay) => overlay.classList.contains('offcanvas-backdrop')),
			)
	const box = panel.getBoundingClientRect()
	const cover = surface.getBoundingClientRect()
	const point = [
		{ x: cover.width / 4, y: cover.height / 2 },
		{ x: (cover.width * 3) / 4, y: cover.height / 2 },
		{ x: 2, y: 2 },
		{ x: cover.width - 2, y: 2 },
		{ x: 2, y: cover.height - 2 },
		{ x: cover.width - 2, y: cover.height - 2 },
	].find(
		({ x, y }) =>
			cover.left + x < box.left ||
			cover.left + x > box.right ||
			cover.top + y < box.top ||
			cover.top + y > box.bottom,
	)
	if (point === undefined) throw new Error(`Dialog "${dialog}" exposes no backdrop point`)
	await userEvent.click(surface, { position: point })
}

/**
 * Reads the dialog host controlled by a named modal or offcanvas opener.
 * @param context - The opener's named specimen.
 * @returns Its Bootstrap target element.
 */
export function readOverlayHost(context: ComponentSpecimen): HTMLElement {
	const target = requireValue(
		requireValue(context.buttons?.get(context.control)).getAttribute('data-bs-target'),
	)
	return requireValue(document.getElementById(target.slice(1)))
}

/**
 * Reads whether the page presents the controlled dialog.
 * @param context - The named overlay specimen.
 * @returns Its settled rendered visibility.
 */
export function readOverlayVisibility(
	context: ComponentSpecimen,
): Extract<ModalInterface['phase'] | OffcanvasInterface['phase'], 'shown' | 'hidden'> {
	const host = readOverlayHost(context)
	return readRole(host) === 'dialog' && isRendered(host) ? 'shown' : 'hidden'
}

async function assertOverlayVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	const host = readOverlayHost(context)
	const registry = new Registry(document)
	const component = host.classList.contains('modal')
		? registry.component(createModalPlugin(), host)
		: registry.component(createOffcanvasPlugin(), host)
	await waitForCondition(
		`${context.control} is ${state}`,
		() =>
			readOverlayVisibility(context) === state &&
			(component === undefined || component.phase === state),
		COMPONENT_WAIT,
	)
	await waitForAnimations(host, COMPONENT_WAIT)
	await waitForCondition(
		`${context.control} backdrop settles`,
		() => collectOverlays().length === (state === 'shown' ? 1 : 0),
		COMPONENT_WAIT,
	)
	if (
		state === 'shown' &&
		(host.getAttribute('aria-modal') !== 'true' ||
			!readPerception(requireValue(context.dialog)).includes(requireValue(context.text)))
	)
		throw new Error(`${context.control} lost its modal announcement or content`)
}

async function arrangeOverlayVisibility(context: ComponentSpecimen, state: string): Promise<void> {
	const host = readOverlayHost(context)
	for (const open of page.getByRole('dialog').elements()) {
		if (open === host || !isRendered(open)) continue
		const dismiss = page
			.getByRole('dialog', { name: readName(open), exact: true })
			.getByRole('button')
			.elements()
			.find((button) => button.hasAttribute('data-bs-dismiss') && isReachable(button))
		await clickDialogControl(readName(open), readName(requireValue(dismiss)))
		await waitForCondition('the preceding dialog closes', () => !isRendered(open), COMPONENT_WAIT)
		await waitForCondition(
			'the preceding backdrop closes',
			() => collectOverlays().length === 0,
			COMPONENT_WAIT,
		)
	}
	if (readOverlayVisibility(context) !== state) {
		if (state === 'shown') await clickAccessibleWithin(context.region, 'button', context.control)
		else await clickDialogControl(requireValue(context.dialog), requireValue(context.options?.[0]))
	}
	await assertOverlayVisibility(context, state)
}

/**
 * Checks whether a modal's refused-action bounce has released its class and inline overflow.
 * @param element - The overlay host to inspect.
 * @returns True if neither bounce marker remains; false otherwise.
 */
export function isModalSettled(element: Element): boolean {
	return (
		!element.classList.contains(CLASS_NAMES.bootstrap.components.modal.static) &&
		element.getAttribute('style')?.includes('overflow-y') !== true
	)
}

async function actOnOverlayControl(context: ComponentSpecimen, event: string): Promise<void> {
	const host = readOverlayHost(context)
	const profile = requireValue(
		requireValue(context.buttons?.get(context.control)).getAttribute('data-bs-toggle'),
	)
	const before = readOverlayVisibility(context)
	const [door, keys] = event.split(':')
	if (
		before === 'hidden' &&
		keys !== 'click' &&
		document.activeElement !== context.buttons?.get(context.control)
	) {
		await clickContents(context.region === 'Live examples' ? 'Live components' : context.region)
		await traverseAccessibleWithin(context.region, 'button', context.control)
	}
	const names = ['show', 'shown', 'hide', 'hidden', 'hidePrevented'].map(
		(name) => `${name}.bs.${profile}`,
	)
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (door === 'open') {
			if (keys === 'click') await clickAccessibleWithin(context.region, 'button', context.control)
			else await pressKeys(requireValue(keys))
		} else if (door === 'backdrop') await clickDialogBackdrop(requireValue(context.dialog))
		else if (door === 'escape') await pressKeys('{Escape}')
		else if (door === 'tab') {
			await pressKeys('{Tab}')
			if (!host.contains(document.activeElement))
				throw new Error(`${context.dialog} lost trapped focus`)
		} else {
			const control = requireValue(context.options?.[Number(door)])
			if (keys === 'click') await clickDialogControl(requireValue(context.dialog), control)
			else {
				if (
					!(document.activeElement instanceof HTMLElement) ||
					readName(document.activeElement) !== control
				)
					await traverseFocus('button', control)
				if (!host.contains(document.activeElement))
					throw new Error(`${control} is outside its dialog`)
				await pressKeys(requireValue(keys))
			}
		}
		const refused =
			(door === 'escape' && host.getAttribute('data-bs-keyboard') === 'false') ||
			(door === 'backdrop' && host.getAttribute('data-bs-backdrop') === 'static')
		const expected =
			door === 'open'
				? names.slice(0, 2)
				: before === 'hidden' || door === 'tab'
					? []
					: refused
						? names.slice(4)
						: names.slice(2, 4)
		await waitForCondition(
			`${context.control} completes ${event}`,
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (refused)
			await waitForCondition('the modal bounce settles', () => isModalSettled(host), COMPONENT_WAIT)
		await waitForAnimations(host, COMPONENT_WAIT)
		await waitForFrame()
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error(`${context.control} emitted unexpected overlay events`)
		if (before === 'shown' && !refused && door !== 'tab') {
			await waitForCondition(
				'the dialog restores opener focus',
				() => document.activeElement === context.buttons?.get(context.control),
				COMPONENT_WAIT,
			)
		}
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists edge panel activation, dismissal, focus trapping, and hidden Escape doors. */
export const OFFCANVAS_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<OffcanvasInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{
			region: 'Offcanvas',
			control: 'Open the start panel',
			dialog: 'Shipment filters',
			text: 'Region: Europe',
			options: ['Close'],
		},
		{
			region: 'Offcanvas',
			control: 'Open the end panel',
			dialog: 'Order summary',
			text: 'Order 7731 holds two parcels bound for Rotterdam.',
			options: ['Close'],
		},
		{
			region: 'Offcanvas',
			control: 'Open the top panel',
			dialog: 'Service notice',
			text: 'The Rotterdam terminal closes early on 2026-10-18.',
			options: ['Close'],
		},
		{
			region: 'Offcanvas',
			control: 'Open the bottom panel',
			dialog: 'Recent activity',
			text: 'Mira Patel updated the customs invoice 5 minutes ago.',
			options: ['Close'],
		},
		{
			region: 'Live examples',
			control: 'Open side panel',
			dialog: 'Side panel example',
			text: 'Supporting information stays within reach.',
			options: ['Close side panel'],
		},
	].flatMap((specimen) =>
		[
			'open:click',
			'0:click',
			'escape:hidden',
			'tab:shown',
			...(specimen.control === 'Open the start panel'
				? ['open:{Enter}', 'open: ', '0:{Enter}', '0: ', 'escape:shown', 'backdrop:shown']
				: []),
		].map((event): ComponentScenario<Extract<OffcanvasInterface['phase'], 'shown' | 'hidden'>> => ({
			specimen,
			transition: {
				name: `${specimen.control} through ${event}`,
				from: event.startsWith('open') || event === 'escape:hidden' ? 'hidden' : 'shown',
				event,
				to: event.startsWith('open') || event === 'tab:shown' ? 'shown' : 'hidden',
			},
			arrange: arrangeOverlayVisibility,
			act: actOnOverlayControl,
			assert: assertOverlayVisibility,
		})),
	),
)

/** Lists modal activation, each dismiss control, static refusals, and trapped Tab doors. */
export const MODAL_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<ModalInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{
			region: 'Modal',
			control: 'Open the archive dialog',
			dialog: 'Archive the harbor project?',
			text: 'Archiving moves the 42 project files to cold storage.',
			options: ['Close', 'Keep the project', 'Archive the project'],
		},
		{
			region: 'Modal',
			control: 'Open the static dialog',
			dialog: 'Save your changes?',
			text: 'A click on the backdrop and the Escape key leave this dialog open;',
			options: ['Save the changes'],
		},
		{
			region: 'Modal',
			control: 'Open the centered dialog',
			dialog: 'Session ending',
			text: 'Your session ends in 2 minutes.',
			options: ['Close', 'Stay signed in to the workspace'],
		},
		{
			region: 'Modal',
			control: 'Open the scrollable dialog',
			dialog: 'Workspace terms',
			text: 'These terms cover your use of the Veneer demo workspace.',
			options: ['Close', 'Accept the terms'],
		},
		{
			region: 'Live examples',
			control: 'Open dialog',
			dialog: 'Dialog example',
			text: 'The menu and hint share this dialog.',
			options: ['Close dialog', 'Done'],
		},
	].flatMap((specimen) =>
		[
			'open:click',
			...specimen.options.map((_control, index) => `${index}:click`),
			'escape:hidden',
			'tab:shown',
			...(specimen.control === 'Open the archive dialog'
				? [
						'open:{Enter}',
						'open: ',
						'open:{Enter}{Enter}',
						'0:{Enter}',
						'0: ',
						'escape:shown',
						'backdrop:shown',
					]
				: []),
			...(specimen.control === 'Open the static dialog' ? ['escape:shown', 'backdrop:shown'] : []),
		].map((event): ComponentScenario<Extract<ModalInterface['phase'], 'shown' | 'hidden'>> => ({
			specimen,
			transition: {
				name: `${specimen.control} through ${event}`,
				from: event.startsWith('open') || event === 'escape:hidden' ? 'hidden' : 'shown',
				event,
				to:
					event.startsWith('open') ||
					event === 'tab:shown' ||
					(specimen.control === 'Open the static dialog' &&
						(event === 'escape:shown' || event === 'backdrop:shown'))
						? 'shown'
						: 'hidden',
			},
			arrange: arrangeOverlayVisibility,
			act: actOnOverlayControl,
			assert: assertOverlayVisibility,
		})),
	),
)

/**
 * Opens the live dialog containing a nested component and waits for its presented state.
 * @param context - The nested control's named dialog and opener.
 * @returns Completion after the dialog's paint settles.
 */
export async function openComponentDialog(context: ComponentSpecimen): Promise<void> {
	const dialog = requireValue(context.dialog)
	if (countDialogs(dialog) === 0)
		await clickAccessibleWithin(context.region, 'button', requireValue(context.opener))
	await waitForCondition(
		`${dialog} presents its nested controls`,
		() => countDialogs(dialog) === 1,
		COMPONENT_WAIT,
	)
	await waitForAnimations(
		page.getByRole('dialog', { name: dialog, exact: true }).element(),
		COMPONENT_WAIT,
	)
}

/** Lists the nested menu's wiring, button item, singleton arrow boundaries, and Escape refusal. */
export const DIALOG_DROPDOWN_SCENARIOS: ReadonlyArray<
	ComponentScenario<`expanded=${DropdownInterface['visible']}`>
> = Object.freeze(
	[
		{ from: false, event: 'click', to: true },
		{ from: true, event: 'click', to: false },
		{ from: false, event: '{Escape}', to: false },
		{ from: true, event: '{ArrowDown}', to: true },
		{ from: true, event: '{ArrowUp}', to: true },
		{ from: true, event: '{ArrowDown}{ArrowDown}', to: true },
		{ from: true, event: 'Close menu', to: false },
		{ from: true, event: 'outside', to: false },
	].map(({ from, event, to }): ComponentScenario<`expanded=${DropdownInterface['visible']}`> => ({
		specimen: {
			region: 'Live examples',
			control: 'Example menu',
			opener: 'Open dialog',
			dialog: 'Dialog example',
			options: ['Close menu'],
			role: 'button',
		},
		transition: {
			name: `Example menu ${from} through ${event}`,
			from: `expanded=${from}`,
			event,
			to: `expanded=${to}`,
		},
		arrange: arrangeDropdownExpansion,
		act: actOnDropdownControl,
		assert: assertDropdownExpansion,
	})),
)

async function arrangeDialogHint(context: ComponentSpecimen, state: string): Promise<void> {
	await openComponentDialog(context)
	if (readTipVisibility(context) === 'shown') {
		await clickDialogControl(requireValue(context.dialog), 'Close dialog')
		await waitForCondition(
			'the hint dialog closes',
			() => countDialogs(requireValue(context.dialog)) === 0,
			COMPONENT_WAIT,
		)
		await openComponentDialog(context)
	}
	await hoverAccessible('button', 'Close dialog')
	await assertTipVisibility(context, 'hidden')
	if (state === 'hidden') return
	if ((context.clicks ?? 0) > 0) {
		for (let click = 0; click < requireValue(context.clicks); click++)
			await clickDialogControl(requireValue(context.dialog), context.control)
		if (context.focused) await hoverAccessible('button', 'Close dialog')
		else await pressKeys('{Tab}')
	} else if (context.focused) await traverseFocus('button', context.control)
	else await hoverAccessible('button', context.control)
	await assertTipVisibility(context, state)
}

async function actOnDialogHint(context: ComponentSpecimen, event: string): Promise<void> {
	const host = requireValue(context.buttons?.get(context.control))
	const names = ['show', 'inserted', 'shown', 'hide', 'hidden'].map((name) => `${name}.bs.tooltip`)
	const before = readTipVisibility(context)
	const recorder = createRecorder<readonly [Event]>()
	for (const name of names) host.addEventListener(name, recorder.handler)
	try {
		if (event === 'hover') await hoverAccessible('button', context.control)
		else if (event === 'focus') await traverseFocus('button', context.control)
		else if (event === 'leave') await hoverAccessible('button', 'Close dialog')
		else if (event === 'blur') await pressKeys('{Tab}')
		else if (event === 'click')
			await clickDialogControl(requireValue(context.dialog), context.control)
		else if (event === 'dismiss')
			await clickDialogControl(requireValue(context.dialog), 'Close dialog')
		else await pressKeys(event)
		await waitForFrame()
		const expected =
			before === readTipVisibility(context)
				? []
				: before === 'hidden'
					? names.slice(0, 3)
					: names.slice(3)
		await waitForCondition(
			'the dialog hint completes its events',
			() => recorder.count === expected.length,
			COMPONENT_WAIT,
		)
		if (recorder.calls.map(([recorded]) => recorded.type).join(',') !== expected.join(','))
			throw new Error('The dialog hint emitted unexpected events')
	} finally {
		for (const name of names) host.removeEventListener(name, recorder.handler)
	}
}

/** Lists the dialog hint's combined hover, focus, click latch, and modal-dismissal doors. */
export const DIALOG_TOOLTIP_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<TipInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{ door: 'hover', event: 'hover', from: false, to: true, focused: false, clicks: 0 },
		{ door: 'focus', event: 'focus', from: false, to: true, focused: false, clicks: 0 },
		{ door: 'leave', event: 'leave', from: true, to: false, focused: false, clicks: 0 },
		{ door: 'blur', event: 'blur', from: true, to: false, focused: true, clicks: 0 },
		{
			door: 'Escape closes the dialog',
			event: '{Escape}',
			from: true,
			to: false,
			focused: true,
			clicks: 0,
		},
		{ door: 'hover again', event: 'hover', from: true, to: true, focused: false, clicks: 0 },
		{ door: 'click', event: 'click', from: false, to: true, focused: false, clicks: 0 },
		{ door: 'click again', event: 'click', from: true, to: true, focused: true, clicks: 1 },
		{ door: 'blur after click', event: 'blur', from: true, to: true, focused: true, clicks: 1 },
		{ door: 'leave after click', event: 'leave', from: true, to: true, focused: false, clicks: 1 },
		{
			door: 'blur after two clicks',
			event: 'blur',
			from: true,
			to: false,
			focused: true,
			clicks: 2,
		},
		{ door: 'modal dismissal', event: 'dismiss', from: true, to: false, focused: true, clicks: 1 },
	].map(
		({
			door,
			event,
			from,
			to,
			focused,
			clicks,
		}): ComponentScenario<Extract<TipInterface['phase'], 'shown' | 'hidden'>> => ({
			specimen: {
				region: 'Live examples',
				control: 'Show hint',
				opener: 'Open dialog',
				dialog: 'Dialog example',
				text: 'A short example hint',
				focused,
				clicks,
			},
			transition: {
				name: `Dialog hint through ${door}`,
				from: from ? 'shown' : 'hidden',
				event,
				to: to ? 'shown' : 'hidden',
			},
			arrange: arrangeDialogHint,
			act: actOnDialogHint,
			assert: assertTipVisibility,
		}),
	),
)

/**
 * Clicks one reachable button in a named navigation landmark.
 * @param navigation - The landmark's exact accessible name.
 * @param name - The button's exact accessible name.
 * @returns Completion of the trusted pointer activation.
 */
export async function clickNavigationControl(navigation: string, name: string): Promise<void> {
	const matches = page
		.getByRole('navigation', { name: navigation, exact: true })
		.getByRole('button', { name, exact: true })
		.elements()
		.filter(isReachable)
	if (matches.length !== 1)
		throw new Error(
			`Navigation "${navigation}" has ${matches.length} reachable buttons named "${name}"`,
		)
	await userEvent.click(requireValue(matches[0]))
}

/** Lists responsive navigation controls only at widths where their togglers render. */
export const NAVBAR_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<CollapseInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	[
		{ navigation: 'Field notes', text: 'Today', widths: [390, 1280] },
		{ navigation: 'Harborline', text: 'Shipments', widths: [390] },
		...['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => ({
			navigation: `Expands from ${breakpoint}`,
			text: 'Orders',
			widths: breakpoint === 'xxl' ? [390, 1280] : [390],
		})),
	].flatMap((specimen) =>
		[false, true].flatMap((shown) =>
			(specimen.navigation === 'Field notes'
				? ['click', '{Enter}', ' ', '{Escape}', '{Enter}{Enter}']
				: ['click', '{Escape}']
			).map(
				(event): ComponentScenario<Extract<CollapseInterface['phase'], 'shown' | 'hidden'>> => ({
					specimen: { ...specimen, region: 'Navbar', control: 'Toggle navigation' },
					transition: {
						name: `${specimen.navigation} ${shown ? 'shown' : 'hidden'} through ${event}`,
						from: shown ? 'shown' : 'hidden',
						event,
						to: event === '{Escape}' ? (shown ? 'shown' : 'hidden') : shown ? 'hidden' : 'shown',
					},
					arrange: arrangeDisclosureVisibility,
					act: actOnDisclosureControl,
					assert: assertDisclosureVisibility,
				}),
			),
		),
	),
)

/** Lists the responsive drawer wiring, hidden Escape, and trapped Tab at each rendered width. */
export const RESPONSIVE_OFFCANVAS_SCENARIOS: ReadonlyArray<
	ComponentScenario<Extract<OffcanvasInterface['phase'], 'shown' | 'hidden'>>
> = Object.freeze(
	['sm', 'md', 'lg', 'xl', 'xxl'].flatMap((breakpoint) =>
		['open:click', '0:click', 'escape:hidden', 'tab:shown'].map(
			(event): ComponentScenario<Extract<OffcanvasInterface['phase'], 'shown' | 'hidden'>> => ({
				specimen: {
					region: 'Offcanvas',
					control: `Open the ${breakpoint} drawer`,
					dialog: 'Sections',
					text: 'Summary',
					options: ['Close'],
					widths: breakpoint === 'xxl' ? [390, 1280] : [390],
				},
				transition: {
					name: `${breakpoint} drawer through ${event}`,
					from: event.startsWith('open') || event === 'escape:hidden' ? 'hidden' : 'shown',
					event,
					to: event.startsWith('open') || event === 'tab:shown' ? 'shown' : 'hidden',
				},
				arrange: arrangeOverlayVisibility,
				act: actOnOverlayControl,
				assert: assertOverlayVisibility,
			}),
		),
	),
)

/**
 * Reads the active scrollspy navigation link from the rendered navigation landmark.
 * @param context - The named scroll container and navigation.
 * @returns The selected link name, or none before the observer's first reading.
 */
export function readScrollspySelection(context: ComponentSpecimen): string {
	const links = page
		.getByRole('navigation', { name: requireValue(context.navigation), exact: true })
		.getByRole('link')
		.elements()
		.filter((link) => link.classList.contains('active'))
	if (links.length > 1) throw new Error('Scrollspy marks more than one link active')
	return links[0] === undefined ? 'none' : readName(links[0])
}

/**
 * Presses a scroll key and waits for its scroll completion and the engine's intersection delivery.
 * @param region - The scroller that must contain focus when it can move in the key's direction.
 * @param key - The keyboard input to send.
 * @param navigation - The accessible name of the navigation whose first link names a spied section.
 * @returns A promise that resolves after an intersection notification following the input.
 * @throws Thrown when a movable region lacks focus or a completion exceeds the component budget.
 */
export async function pressScrollKey(
	region: HTMLElement,
	key: string,
	navigation: string,
): Promise<void> {
	const down = key === '{ArrowDown}' || key === '{End}' || key === '{PageDown}'
	const up = key === '{ArrowUp}' || key === '{Home}' || key === '{PageUp}'
	if (down || up) {
		const movable = up
			? region.scrollTop > 0
			: Math.ceil(region.scrollTop + region.clientHeight) < region.scrollHeight
		if (movable) {
			if (!region.contains(document.activeElement))
				throw new Error(
					`Scroll key ${key} has focus outside its region: ${document.activeElement?.outerHTML ?? 'none'}`,
				)
			await Promise.all([
				waitForEvent<readonly [Event]>(
					(listener) => {
						region.addEventListener('scrollend', listener)
						return () => region.removeEventListener('scrollend', listener)
					},
					'the scroll container emits scrollend',
					COMPONENT_WAIT,
				),
				pressKeys(key),
			])
		} else {
			await pressKeys(key)
			await settleShowcaseScroll()
		}
	} else await pressKeys(key)
	const link = requireValue(
		page.getByRole('navigation', { name: navigation, exact: true }).getByRole('link').elements()[0],
	)
	const section = requireValue(
		document.getElementById(requireValue(link.getAttribute('href')).slice(1)),
	)
	const recorder = createRecorder<readonly [readonly IntersectionObserverEntry[]]>()
	const observer = new IntersectionObserver(recorder.handler, { root: region })
	try {
		observer.observe(section)
		await waitForCondition(
			'the scroll container delivers intersections',
			() => recorder.count > 0,
			COMPONENT_WAIT,
		)
	} finally {
		observer.disconnect()
	}
}

async function scrollComponentTo(
	context: ComponentSpecimen,
	destination: string,
	key: '{ArrowUp}' | '{ArrowDown}',
): Promise<void> {
	const region = page.getByRole('region', { name: context.region, exact: true }).element()
	if (!(region instanceof HTMLElement)) throw new Error('Scrollspy region is not an HTML element')
	while (readScrollspySelection(context) !== destination) {
		const movable =
			key === '{ArrowUp}'
				? region.scrollTop > 0
				: Math.ceil(region.scrollTop + region.clientHeight) < region.scrollHeight
		if (!movable)
			throw new Error(
				`Scrolling ${key} cannot reach ${destination}: active=${readScrollspySelection(context)}, top=${region.scrollTop}, height=${region.clientHeight}, extent=${region.scrollHeight}`,
			)
		const before = region.scrollTop
		await pressScrollKey(region, key, requireValue(context.navigation))
		if (region.scrollTop === before)
			throw new Error(
				`Scrolling ${key} cannot reach ${destination}: active=${readScrollspySelection(context)}, top=${region.scrollTop}, height=${region.clientHeight}, extent=${region.scrollHeight}`,
			)
	}
}

async function assertScrollspySelection(context: ComponentSpecimen, state: string): Promise<void> {
	await waitForCondition(
		`Scrollspy selects ${state}`,
		() => readScrollspySelection(context) === state,
		COMPONENT_WAIT,
	)
	const region = page.getByRole('region', { name: context.region, exact: true }).element()
	const link = page
		.getByRole('navigation', { name: requireValue(context.navigation), exact: true })
		.getByRole('link', { name: state, exact: true })
		.element()
	const section = requireValue(
		document.getElementById(requireValue(link.getAttribute('href')).slice(1)),
	)
	const box = section.getBoundingClientRect()
	const viewport = region.getBoundingClientRect()
	if (box.bottom <= viewport.top || box.top >= viewport.bottom)
		throw new Error(`Scrollspy selects ${state} outside its scroll viewport`)
}

async function revealScrollspy(context: ComponentSpecimen): Promise<void> {
	const region = page.getByRole('region', { name: context.region, exact: true }).element()
	if (document.activeElement !== region || isOutsideViewport(region.getBoundingClientRect())) {
		await clickContents('Live components')
		await traverseAccessibleWithin('Live components', 'region', context.region)
		await settleShowcaseScroll()
	}
}

async function arrangeScrollspySelection(context: ComponentSpecimen, state: string): Promise<void> {
	await revealScrollspy(context)
	const region = page.getByRole('region', { name: context.region, exact: true }).element()
	if (!(region instanceof HTMLElement)) throw new Error('Scrollspy region is not an HTML element')
	// Active-link identity alone does not capture the observer's direction and intersection history.
	// Restore the same boundary and approach for every row, including an already selected section.
	await pressScrollKey(
		region,
		state === 'Motion' || (innerWidth === 1280 && state === 'Disclosure') ? '{End}' : '{Home}',
		requireValue(context.navigation),
	)
	// A boundary Home/End can scroll the outer page while focus stays in the inner scroller.
	// Restore its visible keyboard route before the next input.
	await revealScrollspy(context)
	if (state !== 'Feedback' && state !== 'Motion')
		await scrollComponentTo(
			context,
			state,
			innerWidth === 1280 && state === 'Disclosure' ? '{ArrowUp}' : '{ArrowDown}',
		)
	await assertScrollspySelection(context, state)
}

async function actOnScrollspyControl(context: ComponentSpecimen, event: string): Promise<void> {
	const region = page.getByRole('region', { name: context.region, exact: true }).element()
	if (!(region instanceof HTMLElement)) throw new Error('Scrollspy region is not an HTML element')
	const recorder = createRecorder<readonly [Event]>()
	const before = readScrollspySelection(context)
	const top = region.scrollTop
	region.addEventListener('activate.bs.scrollspy', recorder.handler)
	try {
		const [door, destination] = event.split(':')
		if (door === 'down' || door === 'up')
			await scrollComponentTo(
				context,
				requireValue(destination),
				door === 'down' ? '{ArrowDown}' : '{ArrowUp}',
			)
		else await pressScrollKey(region, event, requireValue(context.navigation))
		await waitForCondition(
			'scrollspy completes the input',
			() =>
				readScrollspySelection(context) ===
				(destination ?? (event === '{Home}' ? 'Feedback' : event === '{End}' ? 'Motion' : before)),
			COMPONENT_WAIT,
		)
		if (readScrollspySelection(context) !== before && recorder.count === 0)
			throw new Error('Scrollspy changed without an activation event')
		if (readScrollspySelection(context) !== before && top === region.scrollTop)
			throw new Error('Scrollspy changed without keyboard scrolling')
		if (event === '{Escape}' && (recorder.count !== 0 || top !== region.scrollTop))
			throw new Error('Escape changed scrollspy')
	} finally {
		region.removeEventListener('activate.bs.scrollspy', recorder.handler)
	}
}

/** Lists the width-dependent observer paths, boundary keys, and unchanged Escape through scrolling. */
export const SCROLLSPY_SCENARIOS: readonly ComponentScenario[] = Object.freeze(
	[390, 1280].flatMap((width) =>
		['Feedback', 'Disclosure', 'Overlays', 'Motion'].flatMap((from, index, sections) =>
			[
				{ event: '{Home}', to: 'Feedback' },
				{ event: '{End}', to: 'Motion' },
				{ event: '{Escape}', to: from },
				...(index < sections.length - 1
					? [
							{
								event: 'down',
								to:
									width === 1280
										? from === 'Feedback'
											? 'Overlays'
											: 'Motion'
										: requireValue(sections[index + 1]),
							},
						]
					: []),
				...(index > 0
					? [
							{
								event: 'up',
								to:
									width === 1280
										? from === 'Motion'
											? 'Disclosure'
											: 'Feedback'
										: from === 'Overlays'
											? 'Feedback'
											: requireValue(sections[index - 1]),
							},
						]
					: []),
			].map(({ event, to }): ComponentScenario => ({
				specimen: {
					region: 'Live examples',
					control: 'Live examples',
					navigation: 'Examples',
					widths: [width],
				},
				transition: {
					name: `Scrollspy ${from} through ${event}`,
					from,
					event: event === 'down' || event === 'up' ? `${event}:${to}` : event,
					to,
				},
				arrange: arrangeScrollspySelection,
				act: actOnScrollspyControl,
				assert: assertScrollspySelection,
			})),
		),
	),
)

/**
 * Chains rows whose destination supplies the next row's starting state on the same specimen.
 * @param scenarios - The complete table, retained without dropping or copying a row.
 * @returns Every row in an order that reduces fixture restoration through the controls.
 */
export function sequenceComponentScenarios(
	scenarios: readonly ComponentScenario[],
): readonly ComponentScenario[] {
	const remaining = [...scenarios]
	const ordered: ComponentScenario[] = []
	while (remaining.length > 0) {
		const previous = ordered.at(-1)
		const continuation = remaining.findIndex(
			(row) =>
				previous !== undefined &&
				row.transition.from === previous.transition.to &&
				row.specimen.region === previous.specimen.region &&
				row.specimen.navigation === previous.specimen.navigation &&
				(row.specimen.siblings?.join('\n') ?? row.specimen.control) ===
					(previous.specimen.siblings?.join('\n') ?? previous.specimen.control),
		)
		ordered.push(requireValue(remaining.splice(Math.max(0, continuation), 1)[0]))
	}
	return ordered
}

/** Places header, interaction, preservation, partition, containment, and progress claims in their required variants. */
export const JOURNEY_PLACEMENTS = Object.freeze({
	// Geometry reads both widths itself in the dark color mode used by the containment captures.
	containment: Object.freeze(['dark-1280']),
	progress: Object.freeze(['dark-1280']),
	// Each half reads the light-1280 variant at its own width; the host project is the one with measured slack.
	preservation: Object.freeze([
		{ variant: 'dark-390', width: 1280 },
		{ variant: 'dark-390', width: 390 },
	]),
	partition: Object.freeze([
		{ variant: 'dark-390', width: 1280 },
		{ variant: 'dark-390', width: 390 },
	]),
	// Face rows run under the variant's theme, which the status sentence names, so one light and one dark variant run them; no reading takes the width.
	face: Object.freeze(['light-390', 'dark-1280']),
	// Theme rows set the theme from a fresh Bootstrap-face mount and pair rows set both axes; neither reads a width or the variant's theme, so one variant runs each.
	theme: Object.freeze(['light-390']),
	pair: Object.freeze(['light-390']),
	shared: Object.freeze(['dark-1280', 'light-390']),
})

/** Distributes invariant component tables over the journey projects on the Bootstrap face. */
export const COMPONENT_TABLES: readonly ComponentTable[] = Object.freeze([
	// The j0c-phase3 run balances with toast at dark-390, projecting every span under 218s while wide overlays retain exposed backdrops.
	{
		family: 'button',
		motion: false,
		variant: 'dark-1280',
		scenarios: sequenceComponentScenarios(BUTTON_SCENARIOS),
		state: readButtonSelection,
	},
	{
		family: 'alert',
		motion: true,
		variant: 'light-1280',
		scenarios: sequenceComponentScenarios(ALERT_SCENARIOS),
		state: readAlertVisibility,
	},
	{
		family: 'tooltip',
		motion: true,
		variant: 'dark-390',
		scenarios: [...TOOLTIP_SCENARIOS, ...DIALOG_TOOLTIP_SCENARIOS],
		state: readTipVisibility,
	},
	{
		family: 'popover',
		motion: true,
		variant: 'light-1280',
		scenarios: sequenceComponentScenarios(POPOVER_SCENARIOS),
		state: readTipVisibility,
	},
	{
		family: 'tab',
		motion: true,
		variant: 'dark-1280',
		scenarios: sequenceComponentScenarios(TAB_SCENARIOS),
		state: readTabSelection,
	},
	{
		family: 'dropdown',
		motion: false,
		variant: 'dark-1280',
		scenarios: sequenceComponentScenarios([...DROPDOWN_SCENARIOS, ...DIALOG_DROPDOWN_SCENARIOS]),
		state: readDropdownExpansion,
	},
	{
		family: 'collapse',
		motion: true,
		variant: 'dark-390',
		scenarios: sequenceComponentScenarios(COLLAPSE_SCENARIOS),
		state: readDisclosureVisibility,
	},
	{
		family: 'accordion',
		motion: true,
		variant: 'light-390',
		scenarios: sequenceComponentScenarios(ACCORDION_SCENARIOS),
		state: readAccordionSelection,
	},
	{
		family: 'toast',
		motion: true,
		variant: 'dark-390',
		scenarios: TOAST_SCENARIOS,
		state: readToastVisibility,
	},
	{
		family: 'carousel',
		motion: true,
		variant: 'light-1280',
		scenarios: sequenceComponentScenarios(CAROUSEL_SCENARIOS),
		state: readCarouselSelection,
	},
	{
		family: 'offcanvas',
		motion: true,
		variant: 'dark-1280',
		scenarios: sequenceComponentScenarios(OFFCANVAS_SCENARIOS),
		state: readOverlayVisibility,
	},
	{
		family: 'modal',
		motion: true,
		variant: 'light-1280',
		scenarios: sequenceComponentScenarios(MODAL_SCENARIOS),
		state: readOverlayVisibility,
	},
	...['light-390', 'light-1280'].flatMap((variant) => [
		{
			family: `scrollspy-${variant.split('-')[1]}`,
			motion: true,
			variant,
			scenarios: sequenceComponentScenarios(
				SCROLLSPY_SCENARIOS.filter(({ specimen }) =>
					specimen.widths?.includes(Number(variant.split('-')[1])),
				),
			),
			state: readScrollspySelection,
		},
		{
			family: `navbar-${variant.split('-')[1]}`,
			motion: true,
			variant: variant.replace('light', 'dark'),
			scenarios: sequenceComponentScenarios(
				// Field notes carries no navbar-expand class and 1280 sits under the xxl breakpoint, so 1280 keeps availability and 390 keeps every door.
				NAVBAR_SCENARIOS.filter(
					({ specimen, transition }) =>
						specimen.widths?.includes(Number(variant.split('-')[1])) &&
						(variant.endsWith('-390') ||
							transition.event === 'click' ||
							transition.name === 'Field notes hidden through {Escape}'),
				),
			),
			state: readDisclosureVisibility,
		},
		{
			family: `responsive-offcanvas-${variant.split('-')[1]}`,
			motion: true,
			variant: variant.replace('light', 'dark'),
			scenarios: sequenceComponentScenarios(
				RESPONSIVE_OFFCANVAS_SCENARIOS.filter(
					({ specimen, transition }) =>
						specimen.widths?.includes(Number(variant.split('-')[1])) &&
						(variant.endsWith('-390') || transition.event !== 'tab:shown'),
				),
			),
			state: readOverlayVisibility,
		},
	]),
])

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

/** Sends Chrome DevTools Protocol commands through the session the browser provider supplies. */
export interface CDPSender {
	/** Sends one command and resolves its reply. */
	send(method: string, params?: Readonly<Record<string, unknown>>): Promise<unknown>
}

/** Reports whether a value sends Chrome DevTools Protocol commands.
 * @param value - The session `cdp()` returns, read as unknown so no scope needs the provider's types.
 * @returns True if the value carries a `send` function; false otherwise.
 */
export function isCDPSender(value: unknown): value is CDPSender {
	return isObject(value) && typeof Reflect.get(value, 'send') === 'function'
}

/** Reads a nested object field of a Chrome DevTools Protocol reply.
 * @param value - The reply.
 * @param path - The object keys to follow.
 * @returns The field, or `undefined` when a key is missing or a step is not an object.
 */
export function readCDPField(value: unknown, path: readonly string[]): unknown {
	let current = value
	for (const key of path) current = isObject(current) ? Reflect.get(current, key) : undefined
	return current
}

/** Counts the listeners of one event type in a `DOMDebugger.getEventListeners` reply.
 * @param reply - The command's reply.
 * @param type - The event type to count.
 * @returns The number of listeners of that type, or 0 when the reply carries no listener list.
 */
export function countCDPListeners(reply: unknown, type: string): number {
	const listeners = readCDPField(reply, ['listeners'])
	return Array.isArray(listeners)
		? listeners.filter((listener: unknown) => readCDPField(listener, ['type']) === type).length
		: 0
}

/** Reads native mouseover listeners after proving the reader observes a sentinel's acquisition and release.
 * @param element - Connected element whose listeners are measured.
 * @returns The native mouseover listener count.
 * @throws Error - Thrown when no CDP session is available, the host cannot be resolved uniquely, a CDP reply lacks a field the reader needs, or the sentinel does not record acquisition and release.
 */
export async function readTouchListeners(element: HTMLElement): Promise<number> {
	const key = crypto.randomUUID()
	const attribute = 'data-veneer-listeners'
	const previous = element.getAttribute(attribute)
	element.setAttribute(attribute, key)
	const session: unknown = cdp()
	const controller = new AbortController()
	try {
		if (!isCDPSender(session)) throw new Error('Listener reader requires a CDP session')
		await session.send('DOM.getDocument', { depth: -1, pierce: true })
		const search = await session.send('DOM.performSearch', {
			query: `[${attribute}="${key}"]`,
			includeUserAgentShadowDOM: true,
		})
		const searchId = readCDPField(search, ['searchId'])
		if (typeof searchId !== 'string') throw new Error('Listener reader received no search id')
		try {
			if (readCDPField(search, ['resultCount']) !== 1)
				throw new Error('Listener reader requires one connected host')
			const nodes = await session.send('DOM.getSearchResults', {
				searchId,
				fromIndex: 0,
				toIndex: 1,
			})
			const ids = readCDPField(nodes, ['nodeIds'])
			const nodeId: unknown = Array.isArray(ids) ? ids[0] : undefined
			if (typeof nodeId !== 'number') throw new Error('Listener reader received no node id')
			const resolved = await session.send('DOM.resolveNode', { nodeId })
			const objectId = readCDPField(resolved, ['object', 'objectId'])
			if (typeof objectId !== 'string') throw new Error('Listener reader received no object id')
			try {
				const before = await session.send('DOMDebugger.getEventListeners', { objectId })
				element.addEventListener(key, () => {}, { signal: controller.signal })
				const during = await session.send('DOMDebugger.getEventListeners', { objectId })
				controller.abort()
				const after = await session.send('DOMDebugger.getEventListeners', { objectId })
				const control = [before, during, after].map((reading) => countCDPListeners(reading, key))
				if (control.join(',') !== '0,1,0')
					throw new Error(`Listener sentinel failed: ${control.join(',')}`)
				return countCDPListeners(after, 'mouseover')
			} finally {
				await session.send('Runtime.releaseObject', { objectId })
			}
		} finally {
			await session.send('DOM.discardSearchResults', { searchId })
		}
	} finally {
		controller.abort()
		if (previous === null) element.removeAttribute(attribute)
		else element.setAttribute(attribute, previous)
	}
}

/** Reads the effective author anchor and its independently positioned follower.
 * @param reference - Element carrying the author's anchor name.
 * @param follower - Author element positioned against that name.
 * @param generated - Engine-owned name omitted from the author-name reading.
 * @returns Computed author names and the follower's viewport coordinates.
 */
export function readAnchorStylesheet(
	reference: HTMLElement,
	follower: HTMLElement,
	generated?: string,
): readonly TranscriptReading[] {
	const names = getComputedStyle(reference)
		.getPropertyValue('anchor-name')
		.split(/,\s*/u)
		.filter((name) => name !== generated)
	const box = follower.getBoundingClientRect()
	return [
		{ path: 'reference', property: 'anchor', value: names.join(', ') || 'none' },
		{ path: 'follower', property: 'position', value: `${box.x},${box.y}` },
	]
}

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

/** Waits for an intersection delivery in the section container's realm.
 * @param spy - Fixture container, after creation, refresh, or an instant scroll.
 * @param sections - IDs observed by the spy at its last refresh. Default: the fixture's eligible sections.
 * @param options - Matching intersection options; the root follows the fixture's overflow.
 * @returns Completion after the delivery task, including updates with no activation or class write.
 * @remarks Call after the spy's observer exists and after scrolling has stopped. A fresh observer
 * receives initial entries even when the spy's thresholds do not change. The document's notification
 * task delivers queued observers together; timer polling resumes after that task, independently of
 * callback order. See https://www.w3.org/TR/intersection-observer/#notify-intersection-observers-algo
 * and https://www.w3.org/TR/intersection-observer/#update-intersection-observations-algo.
 */
export async function settleScrollspy(
	spy: HTMLElement,
	sections: readonly string[] = ['first', 'second', 'café'],
	options: IntersectionObserverInit = {},
): Promise<void> {
	const realm = requireValue(spy.ownerDocument.defaultView)
	const delivered = new Set<Element>()
	const targets = sections.map((id) => requireValue(spy.querySelector(`[id="${id}"]`)))
	if (targets.length === 0) throw new Error('Scrollspy delivery requires a witness target')
	const observer = new realm.IntersectionObserver(
		(entries) => {
			for (const entry of entries) delivered.add(entry.target)
		},
		{
			root: realm.getComputedStyle(spy).overflowY === 'visible' ? null : spy,
			rootMargin: '0px 0px -25%',
			threshold: [0.1, 0.5, 1],
			...options,
		},
	)
	try {
		for (const target of targets) observer.observe(target)
		await waitForCondition(
			`Scrollspy intersection delivery at ${spy.scrollTop}`,
			() => targets.every((target) => delivered.has(target)),
			{ budget: 5000 },
		)
	} finally {
		observer.disconnect()
	}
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
	const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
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
 * @remarks Citations resolve under node_modules/bootstrap/js/src. Tip boot requires page script;
 * tooltip.js:362 creates delegated children only after a manually constructed parent exists.
 */
export const BOOTSTRAP_PLUGIN_SITES = [
	{
		name: 'alert',
		routes: [{ event: 'click', selector: '[data-bs-dismiss="alert"]' }],
		boot: undefined,
		sites: ['alert.js:79', 'util/component-functions.js:26'],
	},
	{
		name: 'button',
		routes: [{ event: 'click', selector: '[data-bs-toggle="button"]' }],
		boot: undefined,
		sites: ['button.js:57-61'],
	},
	{
		name: 'carousel',
		routes: [{ event: 'click', selector: '[data-bs-slide], [data-bs-slide-to]' }],
		boot: '[data-bs-ride="carousel"]',
		sites: ['carousel.js:432-441', 'carousel.js:460-464'],
	},
	{
		name: 'collapse',
		routes: [{ event: 'click', selector: '[data-bs-toggle="collapse"]' }],
		boot: undefined,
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
		sites: ['dropdown.js:419', 'dropdown.js:440-446'],
	},
	{
		name: 'modal',
		routes: [
			{ event: 'click', selector: '[data-bs-toggle="modal"]' },
			{ event: 'click', selector: '[data-bs-dismiss="modal"]' },
		],
		boot: undefined,
		sites: ['modal.js:339-365', 'modal.js:370', 'util/component-functions.js:26'],
	},
	{
		name: 'offcanvas',
		routes: [
			{ event: 'click', selector: '[data-bs-toggle="offcanvas"]' },
			{ event: 'click', selector: '[data-bs-dismiss="offcanvas"]' },
		],
		boot: '.offcanvas.show',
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
		boot: undefined,
		sites: ['popover.js:70-89', 'tooltip.js:362'],
	},
	{
		name: 'scrollspy',
		routes: [],
		boot: '[data-bs-spy="scroll"]',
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
		sites: ['tab.js:289-298', 'tab.js:304-306'],
	},
	{
		name: 'toast',
		routes: [{ event: 'click', selector: '[data-bs-dismiss="toast"]' }],
		boot: undefined,
		sites: ['toast.js:216', 'util/component-functions.js:26'],
	},
	{
		name: 'tooltip',
		routes: [],
		boot: undefined,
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
