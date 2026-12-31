import type vocabularies from './fixtures/styles/syntax.json'
import type { Departure } from './setup.js'
import { collectSelectorClasses, requireValue } from '@orkestrel/test'
import { matchesColor, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { page } from 'vitest/browser'
import maps from './fixtures/bootstrap/maps.json'
import { collectLeaves, matchesBootstrapRoot } from './setup.js'

/** Names the input types admitted by the element-local control skin. */
export const CONTROL_INPUTS = Object.freeze([
	'text',
	'search',
	'email',
	'url',
	'tel',
	'password',
	'number',
	'date',
	'time',
	'datetime-local',
	'month',
	'week',
])

/** Names native controls whose distinct anatomy stays outside the semantic skin. */
export const CONTROL_EXCLUDED_INPUTS = Object.freeze([
	'checkbox',
	'radio',
	'range',
	'color',
	'file',
	'hidden',
	'button',
	'submit',
	'reset',
	'image',
])

/** Names resolved properties that distinguish the control's paint, geometry, and native affordance. */
export const CONTROL_PROPERTIES = Object.freeze([
	'display',
	'width',
	'height',
	'min-width',
	'max-width',
	'padding',
	'margin',
	'font-family',
	'font-size',
	'font-weight',
	'line-height',
	'color',
	'background-color',
	'background-image',
	'background-size',
	'border-width',
	'border-style',
	'border-color',
	'border-radius',
	'box-shadow',
	'outline-width',
	'outline-style',
	'outline-color',
	'outline-offset',
	'appearance',
	'opacity',
	'cursor',
	'text-align',
	'vertical-align',
])

/**
 * Reads a control's resolved paint, geometry, and native affordance.
 * @param element - The mounted control.
 * @returns Values indexed by their CSS property names.
 * @example
 * ```ts
 * readControlStyles(document.createElement('button'))['display']
 * ```
 */
export function readControlStyles(element: Element): Readonly<Record<string, string>> {
	return Object.fromEntries(
		CONTROL_PROPERTIES.map((property) => [property, readStyle(element, property)]),
	)
}

/**
 * Builds Bootstrap control fixtures from the shipped class registry.
 * @returns Component markup with a data-control marker on the measured element.
 * @example
 * ```ts
 * buildControlComponents().some((markup) => markup.includes('btn-close')) // true
 * ```
 */
export function buildControlComponents(): readonly string[] {
	const components = CLASS_NAMES.bootstrap.components
	const buttons = collectLeaves(components.btn)
		.filter(([path]) => !['group', 'toolbar', 'check'].includes(path[0] ?? ''))
		.map(([, name]) => name)
	const entries = buttons.flatMap((name) => [
		`<button data-control class="${name}">Action</button>`,
		`<button data-control class="${components.btn.base} ${name}">Action</button>`,
	])
	for (const [parent, name] of [
		[components.navbar.base, components.navbar.toggler.base],
		[components.accordion.base, components.accordion.button],
		[components.pagination.base, components.page.link],
		[`${components.nav.base} ${components.nav.tabs}`, components.nav.link],
		[`${components.nav.base} ${components.nav.pills}`, `${components.nav.link} active`],
		[components.dropdown.menu.base, components.dropdown.item.base],
		[components.dropdown.base, components.dropdown.toggle.base],
		[components.dropdown.base, components.dropdown.toggle.split],
		[components.list.group.base, components.list.group.item.base],
		[
			components.list.group.base,
			`${components.list.group.item.base} ${components.list.group.item.action}`,
		],
		[components.carousel.base, components.carousel.control.prev.base],
		[components.carousel.base, components.carousel.control.next.base],
	])
		entries.push(
			`<div class="${parent}"><button data-control class="${name}">Action</button></div>`,
		)
	for (const [, name] of collectLeaves(components.list.group.item)) {
		entries.push(
			`<div class="${components.list.group.base}"><button data-control class="${components.list.group.item.base} ${name}">Action</button></div>`,
		)
		entries.push(`<button data-control class="${name}">Action</button>`)
	}
	for (const [, name] of collectLeaves(components.form.control)) {
		entries.push(`<input data-control class="${name}" value="Value">`)
		entries.push(
			`<textarea data-control class="${components.form.control.base} ${name}">Value</textarea>`,
		)
	}
	for (const [, name] of collectLeaves(components.form.select))
		entries.push(`<select data-control class="${name}"><option>Choice</option></select>`)
	entries.push(
		`<div class="${components.carousel.indicators}"><button data-control data-bs-target="#slides" data-bs-slide-to="0" class="active" aria-label="Slide"></button></div>`,
		'<div class="input-group"><span class="input-group-text">Name</span><input data-control class="form-control" value="Value"><button class="btn btn-primary">Save</button></div>',
		'<div class="form-floating"><input data-control class="form-control" placeholder="Name" value="Value"><label>Name</label></div>',
		'<div class="was-validated"><input data-control class="form-control" required></div>',
		'<input data-control class="form-control is-invalid" required>',
		'<select data-control class="form-select is-valid"><option>Choice</option></select>',
		'<input data-control class="form-control" readonly value="Locked">',
		'<input data-control class="form-control" disabled value="Disabled">',
		'<button data-control class="btn btn-primary" disabled>Disabled</button>',
	)
	return entries
}

/**
 * Collects declared CSSOM class names through every grouping and style-rule depth.
 * @param sheet - The parsed sheet.
 * @returns Unique decoded names sorted by code unit, excluding animation frames and including the classes a scope's root and limit name.
 * @throws Thrown when a selector falls outside the bounded selector projection.
 * @example
 * ```ts
 * collectSheetClasses(new CSSStyleSheet()) // []
 * ```
 */
export function collectSheetClasses(sheet: CSSStyleSheet): readonly string[] {
	const names = new Set<string>()
	const queue: CSSRule[] = Array.from(sheet.cssRules)
	while (queue.length > 0) {
		const rule = requireValue(queue.pop())
		if (rule instanceof CSSStyleRule) {
			for (const name of collectSelectorClasses(rule.selectorText)) names.add(name)
			queue.push(...Array.from(rule.cssRules))
		} else if (rule instanceof CSSGroupingRule) {
			// A scope names its root and its limit in the prelude, outside every style rule.
			if (rule instanceof CSSScopeRule)
				for (const bound of [rule.start, rule.end])
					if (bound) for (const name of collectSelectorClasses(bound)) names.add(name)
			queue.push(...Array.from(rule.cssRules))
		}
	}
	return [...names].sort()
}

/** Carries a declaration's selector, grouping context, property, and value. */
export interface SheetOccurrence {
	readonly selector: string
	readonly context: string
	readonly property: string
	readonly value: string
}

/** Carries the whole sheet's declarations partitioned into stable priority sequences. */
export interface SheetSequences {
	readonly normal: readonly SheetOccurrence[]
	readonly important: readonly SheetOccurrence[]
}

/** Carries an animation's CSSOM name, layer, conditions, and ordered steps. */
export interface SheetKeyframes {
	readonly name: string
	readonly layer: string | undefined
	readonly context: string
	readonly frames: ReadonlyArray<{
		readonly keyText: string
		readonly declarations: readonly SheetDeclaration[]
	}>
}

/** Carries a custom property's CSSOM selector, conditions, and layer. */
export interface SheetSite {
	readonly selector: string
	readonly context: string
	readonly layer: string | undefined
}

/** Carries a declared custom-property name and its ordered CSSOM sites. */
export interface SheetName {
	readonly name: string
	readonly sites: readonly SheetSite[]
}

/**
 * Reads the whole sheet's stable normal and important declaration sequences.
 * @param sheet - The parsed sheet.
 * @returns Declarations in encounter order across layers, partitioned by priority without sorting.
 * @remarks Chromium retains an empty custom property as an empty string, discards unsupported declarations including the `-webkit-sticky` fallback, and collapses overridden duplicates. Sass hoists important rules out of a layer after the enclosing media block, in separate media blocks in source order; whole-sheet sequences preserve each priority's order despite intervening selectors.
 * @example
 * ```ts
 * readSequences(new CSSStyleSheet()) // { normal: [], important: [] }
 * ```
 */
export function readSequences(sheet: CSSStyleSheet): SheetSequences {
	const normal: SheetOccurrence[] = []
	const important: SheetOccurrence[] = []
	for (const { rule, context } of scanSheetRules(sheet)) {
		if (!(rule instanceof CSSStyleRule)) continue
		for (const property of rule.style) {
			const sequence = rule.style.getPropertyPriority(property) === 'important' ? important : normal
			sequence.push({
				selector: rule.selectorText,
				context,
				property,
				value: rule.style.getPropertyValue(property),
			})
		}
	}
	return { normal, important }
}

/**
 * Reads every CSSOM animation with its frame declarations and enclosing placement.
 * @param sheet - The parsed sheet.
 * @returns Animations and frames in encounter order, including repeated names.
 * @example
 * ```ts
 * readKeyframes(new CSSStyleSheet()) // []
 * ```
 */
export function readKeyframes(sheet: CSSStyleSheet): readonly SheetKeyframes[] {
	const animations: SheetKeyframes[] = []
	for (const { rule, context, layer } of scanSheetRules(sheet)) {
		if (!(rule instanceof CSSKeyframesRule)) continue
		animations.push({
			name: rule.name,
			context,
			layer,
			frames: Array.from(rule.cssRules)
				.filter((frame): frame is CSSKeyframeRule => frame instanceof CSSKeyframeRule)
				.map((frame) => ({
					keyText: frame.keyText,
					declarations: Array.from(frame.style, (property) => ({
						property,
						value: frame.style.getPropertyValue(property),
						important: frame.style.getPropertyPriority(property) === 'important',
					})),
				})),
		})
	}
	return animations
}

/**
 * Collects custom-property declarations from style rules and animation frames.
 * @param sheet - The parsed sheet.
 * @returns Sorted names with sites in CSSOM encounter order; frames include their animation in the context.
 * @remarks Chromium retains empty custom properties, while its declaration block discards unsupported values and overridden duplicates.
 * @example
 * ```ts
 * collectSheetNames(new CSSStyleSheet()) // []
 * ```
 */
export function collectSheetNames(sheet: CSSStyleSheet): readonly SheetName[] {
	const names = new Map<string, SheetSite[]>()
	for (const { rule, context, layer } of scanSheetRules(sheet)) {
		const rules =
			rule instanceof CSSStyleRule
				? [rule]
				: rule instanceof CSSKeyframesRule
					? Array.from(rule.cssRules)
					: []
		for (const child of rules) {
			if (!(child instanceof CSSStyleRule) && !(child instanceof CSSKeyframeRule)) continue
			for (const property of child.style) {
				if (!property.startsWith('--')) continue
				const sites = names.get(property) ?? []
				sites.push({
					selector: child instanceof CSSStyleRule ? child.selectorText : child.keyText,
					context:
						rule instanceof CSSKeyframesRule
							? [context, `@keyframes ${rule.name}`].filter(Boolean).join(' and ')
							: context,
					layer,
				})
				names.set(property, sites)
			}
		}
	}
	return [...names.keys()].sort().map((name) => ({ name, sites: requireValue(names.get(name)) }))
}

/**
 * Collects custom-property names from unconditional root rules, ignoring the Bootstrap layer wrapper.
 * @param sheet - The parsed sheet.
 * @returns Sorted unique names declared by qualifying root or theme rules.
 * @throws Thrown when no qualifying root rule exists.
 * @remarks Other grouping ancestors, including other or nested layers, exclude a root rule.
 * @example
 * ```ts
 * collectSheetRootNames(sheet)
 * ```
 */
export function collectSheetRootNames(sheet: CSSStyleSheet): readonly string[] {
	const queue: CSSRule[] = Array.from(sheet.cssRules).reverse()
	const names = new Set<string>()
	const roots: CSSStyleRule[] = []
	while (queue.length > 0) {
		const rule = requireValue(queue.pop())
		if (rule instanceof CSSLayerBlockRule && rule.name === 'bootstrap') {
			for (const child of Array.from(rule.cssRules).reverse()) {
				if (child instanceof CSSStyleRule) queue.push(child)
			}
		} else if (rule instanceof CSSStyleRule && matchesBootstrapRoot(rule.selectorText)) {
			roots.push(rule)
			for (const property of rule.style) if (property.startsWith('--')) names.add(property)
		}
	}
	if (roots.length === 0) throw new Error('The sheet has no top-level Bootstrap root rule')
	return [...names].sort()
}

/** Carries one CSSOM rule with the layer and the condition text of its ancestors. */
export interface SheetEntry {
	readonly rule: CSSRule
	readonly context: string
	readonly layer: string | undefined
	/** Carries the style rule's `selectorText`, the outer style rule's selector for a `CSSNestedDeclarations` entry, or `undefined` for a rule with no selector. */
	readonly selector: string | undefined
}

/** Carries one declaration read from a style rule. */
export interface SheetDeclaration {
	readonly property: string
	readonly value: string
	readonly important: boolean
}

/** Carries one flattened style rule: its selector, its grouping context, and its declarations in order. */
export interface SheetRule {
	readonly selector: string
	readonly context: string
	readonly declarations: readonly SheetDeclaration[]
}

/** Carries one declaration's placement: its selector, its importance, and the layer it sits in. */
export interface SheetPlacement {
	readonly selector: string
	readonly property: string
	readonly important: boolean
	readonly layered: boolean
	readonly layer: string | undefined
}

/**
 * Reads the Chromium major version from the browser's user-agent token.
 * @param agent - The user-agent text. Default: navigator.userAgent.
 * @returns The positive integer major version.
 * @throws Thrown when no valid Chromium version token exists.
 * @example
 * ```ts
 * readChromiumMajor('HeadlessChrome/141.0.0.0') // 141
 * ```
 */
export function readChromiumMajor(agent = navigator.userAgent): number {
	const token = /(?:^|\s)(?:HeadlessChrome|Chrome)\/(\d+)\./u.exec(agent)?.[1]
	const major = Number(token)
	if (token === undefined || !Number.isSafeInteger(major) || major <= 0)
		throw new Error('The user agent has no valid Chromium major')
	return major
}

/**
 * Scans CSSOM rules in source order with their outer layer and conditions.
 * @param sheet - The parsed sheet.
 * @returns Rules paired with their ancestor context and selector; an empty layer name denotes an anonymous layer.
 * @remarks Descends through grouping and style rules in source order. Nested declarations retain the outer style selector, conditions, and layer.
 * Omits style rules nested inside another style rule, directly or through grouping rules, and all their descendants: no reader resolves their relative selectors.
 * @example
 * ```ts
 * scanSheetRules(new CSSStyleSheet()) // []
 * ```
 */
export function scanSheetRules(sheet: CSSStyleSheet): readonly SheetEntry[] {
	const queue: Array<Omit<SheetEntry, 'selector'> & { readonly outer: string | undefined }> =
		Array.from(sheet.cssRules, (rule) => ({
			rule,
			context: '',
			layer: undefined,
			outer: undefined,
		})).reverse()
	const entries: SheetEntry[] = []
	while (queue.length > 0) {
		const entry = requireValue(queue.pop())
		const { rule } = entry
		if (rule instanceof CSSStyleRule && entry.outer !== undefined) continue
		const selector = rule instanceof CSSStyleRule ? rule.selectorText : entry.outer
		entries.push({
			rule,
			context: entry.context,
			layer: entry.layer,
			selector:
				rule instanceof CSSStyleRule || rule instanceof CSSNestedDeclarations
					? selector
					: undefined,
		})
		if (!(rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule)) continue
		const layer =
			rule instanceof CSSLayerBlockRule
				? entry.layer === undefined
					? rule.name
					: `${entry.layer}.${rule.name}`
				: entry.layer
		const context =
			rule instanceof CSSMediaRule ||
			rule instanceof CSSSupportsRule ||
			rule instanceof CSSContainerRule
				? [
						entry.context,
						`${rule instanceof CSSMediaRule ? '@media' : rule instanceof CSSSupportsRule ? '@supports' : '@container'} ${rule.conditionText}`,
					]
						.filter(Boolean)
						.join(' and ')
				: entry.context
		for (const child of Array.from(rule.cssRules).reverse()) {
			queue.push({ rule: child, context, layer, outer: selector })
		}
	}
	return entries
}

/**
 * Flattens CSSOM style rules across layers and merges adjacent equal selectors and contexts.
 * @param sheet - The parsed sheet.
 * @returns Ordered declarations with importance and grouping conditions preserved.
 * @remarks CSSOM discards unsupported properties and overridden duplicate declarations; Node text equality covers that loss.
 * @example
 * ```ts
 * flattenRules(new CSSStyleSheet()) // []
 * ```
 */
export function flattenRules(sheet: CSSStyleSheet): readonly SheetRule[] {
	const entries: SheetRule[] = []
	for (const { rule, context } of scanSheetRules(sheet)) {
		if (!(rule instanceof CSSStyleRule)) continue
		const declarations = Array.from(rule.style, (property) => ({
			property,
			value: rule.style.getPropertyValue(property),
			important: rule.style.getPropertyPriority(property) === 'important',
		}))
		const previous = entries.at(-1)
		if (previous?.selector === rule.selectorText && previous.context === context) {
			entries[entries.length - 1] = {
				...previous,
				declarations: [...previous.declarations, ...declarations],
			}
		} else entries.push({ selector: rule.selectorText, context, declarations })
	}
	return entries
}

/**
 * Reads each style declaration's layer and importance without flattening its placement.
 * @param sheet - The parsed sheet.
 * @returns Declarations carrying their layer name, layer membership, and importance.
 * @example
 * ```ts
 * readPlacement(new CSSStyleSheet()) // []
 * ```
 */
export function readPlacement(sheet: CSSStyleSheet): readonly SheetPlacement[] {
	const entries: SheetPlacement[] = []
	for (const { rule, layer } of scanSheetRules(sheet)) {
		if (!(rule instanceof CSSStyleRule)) continue
		for (const property of rule.style) {
			entries.push({
				selector: rule.selectorText,
				property,
				important: rule.style.getPropertyPriority(property) === 'important',
				layered: layer !== undefined,
				layer,
			})
		}
	}
	return entries
}

/**
 * Reads important declarations retained inside a layer as departure candidates.
 * @param sheet - The parsed sheet.
 * @returns Selector, property, grouping condition, and layer for each retained declaration.
 * @example
 * ```ts
 * readLayerExceptions(new CSSStyleSheet()) // []
 * ```
 */
export function readLayerExceptions(
	sheet: CSSStyleSheet,
): ReadonlyArray<Omit<Departure, 'reason'> & { readonly layer: string }> {
	return scanSheetRules(sheet).flatMap(({ rule, context, layer }) =>
		rule instanceof CSSStyleRule && layer !== undefined
			? Array.from(rule.style)
					.filter((property) => rule.style.getPropertyPriority(property) === 'important')
					.map((property) => ({
						selector: rule.selectorText,
						property,
						condition: context || 'all',
						layer,
					}))
			: [],
	)
}

/**
 * Collects selector class names by their qualified cascade layer.
 * @param sheet - The parsed export sheet.
 * @returns Sorted unique class names per layer; undefined denotes unlayered rules.
 * @example
 * ```ts
 * collectLayerClasses(new CSSStyleSheet()) // Map(0)
 * ```
 */
export function collectLayerClasses(
	sheet: CSSStyleSheet,
): ReadonlyMap<string | undefined, readonly string[]> {
	const layers = new Map<string | undefined, Set<string>>()
	const queue: Array<{ rule: CSSRule; layer: string | undefined }> = Array.from(
		sheet.cssRules,
		(rule) => ({ rule, layer: undefined }),
	)
	while (queue.length > 0) {
		const { rule, layer } = requireValue(queue.pop())
		if (rule instanceof CSSStyleRule) {
			const names = layers.get(layer) ?? new Set<string>()
			for (const name of collectSelectorClasses(rule.selectorText)) names.add(name)
			layers.set(layer, names)
		} else if (rule instanceof CSSScopeRule) {
			const names = layers.get(layer) ?? new Set<string>()
			for (const bound of [rule.start, rule.end])
				if (bound) for (const name of collectSelectorClasses(bound)) names.add(name)
			if (names.size > 0) layers.set(layer, names)
		}
		if (rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule) {
			const nested =
				rule instanceof CSSLayerBlockRule
					? layer === undefined
						? rule.name
						: `${layer}.${rule.name}`
					: layer
			queue.push(...Array.from(rule.cssRules, (child) => ({ rule: child, layer: nested })))
		}
	}
	return new Map([...layers].map(([layer, names]) => [layer, [...names].sort()]))
}

/** Carries one at-rule that places a name rather than a condition, with the layer it sits in. */
export interface SheetAtPlacement {
	/** Carries the at-keyword, such as `@keyframes` or `@layer`. */
	readonly keyword: string
	/** Carries the animation, property, counter style, or font family name, the qualified layer names a layer rule declares joined by `, `, or an empty string for any other at-rule. */
	readonly name: string
	readonly layer: string | undefined
}

/**
 * Reads every at-rule that is neither a style rule nor a conditional group, with its enclosing layer.
 * @param sheet - The parsed sheet.
 * @returns At-rules in source order, layer statements and blocks included, with qualified layer names.
 * @remarks Media, supports, container, scope, and starting-style rules only carry conditions, so their children are read and they are not.
 * @example
 * ```ts
 * readAtPlacement(new CSSStyleSheet()) // []
 * ```
 */
export function readAtPlacement(sheet: CSSStyleSheet): readonly SheetAtPlacement[] {
	const entries: SheetAtPlacement[] = []
	for (const { rule, layer } of scanSheetRules(sheet)) {
		if (
			rule instanceof CSSStyleRule ||
			rule instanceof CSSNestedDeclarations ||
			rule instanceof CSSConditionRule ||
			rule instanceof CSSScopeRule ||
			rule instanceof CSSStartingStyleRule
		)
			continue
		const names =
			rule instanceof CSSLayerBlockRule
				? [rule.name]
				: rule instanceof CSSLayerStatementRule
					? Array.from(rule.nameList)
					: undefined
		const name =
			names !== undefined
				? names.map((entry) => (layer === undefined ? entry : `${layer}.${entry}`)).join(', ')
				: rule instanceof CSSKeyframesRule ||
					  rule instanceof CSSPropertyRule ||
					  rule instanceof CSSCounterStyleRule
					? rule.name
					: rule instanceof CSSFontFaceRule
						? rule.style.getPropertyValue('font-family')
						: ''
		entries.push({ keyword: /^@[\w-]+/u.exec(rule.cssText)?.[0] ?? '', name, layer })
	}
	return entries
}

/** Names the physical edges the sortable insertion line can take. */
export const DRAG_EDGES = Object.freeze(['top', 'right', 'bottom', 'left'] as const)

/** Carries one sortable host variant: its markup, the viewport width it needs, and the axis it lays out on. */
export interface DragCell {
	readonly name: string
	readonly markup: string
	/** Carries the viewport width a responsive class needs, or `undefined` when the variant answers to no breakpoint. */
	readonly width: number | undefined
	/** Reports whether Bootstrap lays the items out in a row at that width. */
	readonly row: boolean
}

/**
 * Builds the sortable variation matrix from the Bootstrap class registry and the sheet's breakpoints.
 * @param sheet - The parsed Bootstrap sheet, whose `min-width` media rules carry each responsive horizontal list-group class.
 * @returns One cell per list-group variant in the light and dark modes, with each responsive horizontal class at the widths on both sides of its boundary.
 * @throws Thrown when the sheet carries no `min-width` boundary for a responsive horizontal class.
 * @remarks Each cell renders a `ul.list-group` sortable host with a draggable item, an `aria-disabled` item holding a handle, and a last item holding a handle that carries the variant's item classes.
 * @example
 * ```ts
 * buildDragCells(sheet).find(({ width }) => width === 575)?.row // false
 * ```
 */
export function buildDragCells(sheet: CSSStyleSheet): readonly DragCell[] {
	const group = CLASS_NAMES.bootstrap.components.list.group
	const entries = scanSheetRules(sheet)
	const variants: Array<
		Omit<DragCell, 'markup'> & { readonly host: string; readonly item: string }
	> = [
		{ name: 'plain', host: '', item: '', width: undefined, row: false },
		{ name: group.flush, host: group.flush, item: '', width: undefined, row: false },
		{ name: group.numbered, host: group.numbered, item: '', width: undefined, row: false },
		{
			name: group.horizontal.base,
			host: group.horizontal.base,
			item: '',
			width: undefined,
			row: true,
		},
	]
	for (const [key, name] of Object.entries(group.horizontal)) {
		if (key === 'base') continue
		const condition = entries.find(
			({ rule }) => rule instanceof CSSStyleRule && rule.selectorText === `.${name}`,
		)?.context
		const boundary = Number(/min-width:\s*(\d+)px/u.exec(condition ?? '')?.[1])
		if (!Number.isSafeInteger(boundary))
			throw new Error(`The sheet carries no min-width boundary for ${name}`)
		variants.push(
			{
				name: `${name} at ${boundary - 1}px`,
				host: name,
				item: '',
				width: boundary - 1,
				row: false,
			},
			{ name: `${name} at ${boundary}px`, host: name, item: '', width: boundary, row: true },
		)
	}
	for (const [key, name] of Object.entries(group.item)) {
		if (key !== 'base') variants.push({ name, host: '', item: name, width: undefined, row: false })
	}
	for (const name of [
		CLASS_NAMES.bootstrap.composables.active,
		CLASS_NAMES.bootstrap.components.disabled,
	]) {
		variants.push({ name, host: '', item: name, width: undefined, row: false })
	}
	return ['light', 'dark'].flatMap((theme) =>
		variants.map(({ host, item, ...variant }) => ({
			...variant,
			name: `${variant.name} ${theme}`,
			markup: `<div data-bs-theme="${theme}"><ul class="${[group.base, host].join(' ').trim()}" data-vn-drag aria-label="Dispatch priorities"><li class="${group.item.base}" draggable="true">Review orders</li><li class="${group.item.base}" aria-disabled="true"><button type="button" draggable="true">Move Prepare labels</button></li><li class="${[group.item.base, item].join(' ').trim()}"><button type="button" draggable="true">Move Pack parcels</button></li></ul></div>`,
		})),
	)
}

/**
 * Renders each sortable cell at its viewport width and hands its host to a visitor.
 * @param cells - The cells to visit in order.
 * @param visit - Reads one rendered host; its fixture is removed after the visitor returns or throws.
 * @returns A promise resolving after every cell is visited and the starting viewport is restored.
 * @throws The visitor's failure, after its fixture is removed and the starting viewport restored.
 * @remarks A cell with no width renders at the starting viewport.
 * @example
 * ```ts
 * await visitDragCells(buildDragCells(sheet), (host) => host.lastElementChild)
 * ```
 */
export async function visitDragCells(
	cells: readonly DragCell[],
	visit: (host: HTMLUListElement, cell: DragCell) => void,
): Promise<void> {
	const { innerWidth: width, innerHeight: height } = window
	try {
		for (const cell of cells) {
			const target = cell.width ?? width
			if (innerWidth !== target) await page.viewport(target, height)
			const fixture = render(cell.markup)
			try {
				visit(requireValue(fixture.querySelector('ul')), cell)
			} finally {
				fixture.remove()
			}
		}
	} finally {
		if (innerWidth !== width || innerHeight !== height) await page.viewport(width, height)
	}
}

/** Carries the item geometry that a sortable indicator must leave unchanged. */
export interface DragItemResult {
	/** Carries the border box as x, y, width, and height. */
	readonly box: readonly number[]
	/** Carries the computed `::before` content, which `.list-group-numbered` owns. */
	readonly marker: string
	/** Carries the corner radii clockwise from the top-left corner. */
	readonly radii: readonly string[]
}

/**
 * Reads the box, the `::before` content, and the corner radii of a sortable item.
 * @param item - A rendered item.
 * @returns The reading the indicator's geometry proof compares with the attribute off and on.
 * @example
 * ```ts
 * readDragItem(item).marker // 'none'
 * ```
 */
export function readDragItem(item: Element): DragItemResult {
	const { x, y, width, height } = item.getBoundingClientRect()
	return {
		box: [x, y, width, height],
		marker: readStyle(item, 'content', '::before'),
		radii: ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((corner) =>
			readStyle(item, `border-${corner}-radius`),
		),
	}
}

/** Names the `aria-sort` values a sortable header can carry. */
export const SORT_VALUES = Object.freeze(['ascending', 'descending', 'none', 'other'] as const)

/**
 * Builds a sortable Dispatch table in one color mode.
 * @param theme - The `data-bs-theme` value of the wrapper.
 * @returns Markup for a `table.table[data-vn-table]` whose Reference, Service, and Parcels headers each hold a `.btn.btn-link.p-0` button and whose Destination header holds text.
 * @remarks Every body cell is shorter than its header, so a column sized to its content takes the header's width.
 * @example
 * ```ts
 * render(buildSortTable('dark')).querySelectorAll('th > button').length // 3
 * ```
 */
export function buildSortTable(theme: string): string {
	const { btn, table } = CLASS_NAMES.bootstrap.components
	const button = [btn.base, btn.link, CLASS_NAMES.bootstrap.utilities.p['0']].join(' ')
	const headers = ['Reference', 'Service', 'Parcels']
		.map(
			(name) =>
				`<th scope="col"><button type="button" class="${button}" data-table-sort="${name.toLowerCase()}">${name}</button></th>`,
		)
		.join('')
	return `<div data-bs-theme="${theme}"><table class="${table.base}" data-vn-table><caption>Dispatch table</caption><thead><tr>${headers}<th scope="col">Destination</th></tr></thead><tbody><tr><td>Bay</td><td>Air</td><td>9</td><td>Oslo</td></tr><tr><td>Pier</td><td>Sea</td><td></td><td>Bergen</td></tr></tbody></table></div>`
}

/** Carries the sort mark a header button draws on its `::after` pseudo-element. */
export interface SortMarkResult {
	/** Carries the computed `content`, which reads `none` where no rule generates the box. */
	readonly content: string
	/** Carries the border widths clockwise from the top edge. */
	readonly widths: readonly string[]
	/** Reports whether at least one border is drawn and every drawn border takes the button's computed text color. */
	readonly current: boolean
	/** Carries the screen direction of the corner two adjacent drawn borders meet at, or `undefined` without one or when it points diagonally. */
	readonly vertex: 'up' | 'right' | 'down' | 'left' | undefined
}

/**
 * Reads the sort mark of a header button: its content, its borders, and where its drawn corner points.
 * @param button - A rendered header button.
 * @returns The reading, with the corner direction taken through the computed transform's linear part.
 * @example
 * ```ts
 * readSortMark(button).vertex // 'up' on an ascending header
 * ```
 */
export function readSortMark(button: Element): SortMarkResult {
	const widths = DRAG_EDGES.map((edge) => readStyle(button, `border-${edge}-width`, '::after'))
	const drawn = DRAG_EDGES.filter((_, index) => Number.parseFloat(requireValue(widths[index])) > 0)
	const color = readStyle(button, 'color')
	const result = {
		content: readStyle(button, 'content', '::after'),
		widths,
		current:
			drawn.length > 0 &&
			drawn.every((edge) =>
				matchesColor(readStyle(button, `border-${edge}-color`, '::after'), color),
			),
	}
	// The drawn corner as unit offsets from the box center, where screen y grows downward.
	const x = drawn.includes('right') ? 1 : drawn.includes('left') ? -1 : 0
	const y = drawn.includes('bottom') ? 1 : drawn.includes('top') ? -1 : 0
	if (drawn.length !== 2 || x === 0 || y === 0) return { ...result, vertex: undefined }
	const { a, b, c, d } = new DOMMatrixReadOnly(readStyle(button, 'transform', '::after'))
	const across = a * x + c * y
	const down = b * x + d * y
	if (Math.abs(down) === Math.abs(across)) return { ...result, vertex: undefined }
	if (Math.abs(down) > Math.abs(across)) return { ...result, vertex: down < 0 ? 'up' : 'down' }
	return { ...result, vertex: across > 0 ? 'right' : 'left' }
}

/** Carries one `@scope` rule's bounds, its layer, and the style rules it holds. */
export interface SheetScope {
	/** Carries the scoping root selector, or `undefined` for an implicit root. */
	readonly start: string | undefined
	/** Carries the scoping limit selector, or `undefined` for a scope with no lower boundary. */
	readonly end: string | undefined
	readonly layer: string | undefined
	/** Carries the style rules directly inside the scope, each with its declarations in order. */
	readonly rules: readonly SheetRule[]
}

/**
 * Reads every `@scope` rule with its bounds, its layer, and its own style rules.
 * @param sheet - The parsed sheet.
 * @returns Scopes in source order, an empty scope included with no rules.
 * @remarks `flattenRules` reads a scoped rule without its scope, so a reader that must tell a pack's rules from another scope's rules reads them here.
 * @example
 * ```ts
 * readScopes(sheet)[0]?.start // '[data-vn-theme="default"]'
 * ```
 */
export function readScopes(sheet: CSSStyleSheet): readonly SheetScope[] {
	return scanSheetRules(sheet).flatMap(({ rule, context, layer }) =>
		rule instanceof CSSScopeRule
			? [
					{
						start: rule.start ?? undefined,
						end: rule.end ?? undefined,
						layer,
						rules: Array.from(rule.cssRules)
							.filter((child): child is CSSStyleRule => child instanceof CSSStyleRule)
							.map((child) => ({
								selector: child.selectorText,
								context,
								declarations: Array.from(child.style, (property) => ({
									property,
									value: child.style.getPropertyValue(property),
									important: child.style.getPropertyPriority(property) === 'important',
								})),
							})),
					},
				]
			: [],
	)
}

/**
 * Reads the root and limit selectors of every `@scope` rule from a rule outward.
 * @param rule - The innermost rule to read, or `null` above the sheet's top level.
 * @returns Bounds from the innermost scope outward, each scope's root before its limit, omitting an implicit root and an absent limit.
 * @example
 * ```ts
 * readScopeBounds(null) // []
 * ```
 */
export function readScopeBounds(rule: CSSRule | null): readonly string[] {
	if (rule === null) return []
	const bounds =
		rule instanceof CSSScopeRule
			? [rule.start, rule.end].filter((bound): bound is string => Boolean(bound))
			: []
	return [...bounds, ...readScopeBounds(rule.parentRule)]
}

// Reads the scoping root selector of each enclosing `@scope` rule from the innermost outward.
function readScopeStarts(rule: CSSRule | null): readonly string[] {
	if (rule === null) return []
	const start = rule instanceof CSSScopeRule && rule.start ? [rule.start] : []
	return [...start, ...readScopeStarts(rule.parentRule)]
}

/** Names the admission a rule on Bootstrap classes alone takes: a routed token, an ARIA state paint, a reduced-motion stop, a mark restored under forced colors, or the placement of the focus ring the reset floor draws. */
export type SheetAdmission = 'token' | 'state' | 'motion' | 'forced' | 'focus'

// A `var()` of a ring token: one of Bootstrap's focus ring tokens, or a paint token for focus.
const RING_TOKEN_PATTERN = /var\(--(?:bs-focus-ring-|vn-(?:[a-z]+-)*focus-)/u

/** Names the two properties a `focus` rule declares: where the ring sits and what color it takes. */
export const FOCUS_PROPERTIES: readonly string[] = Object.freeze([
	'outline-offset',
	'outline-color',
])

/** Names the two tokens that draw the ring of a button and of a close button, which a `focus` rule outside the `reset` layer declares alone. */
export const FOCUS_TOKENS: readonly string[] = Object.freeze([
	'--bs-btn-focus-box-shadow',
	'--bs-btn-close-focus-shadow',
])

/** Names the CSS system colors in lower case, the case Chromium serializes a system color keyword in. */
export const SYSTEM_COLORS: readonly string[] = Object.freeze([
	'accentcolor',
	'accentcolortext',
	'activetext',
	'buttonborder',
	'buttonface',
	'buttontext',
	'canvas',
	'canvastext',
	'field',
	'fieldtext',
	'graytext',
	'highlight',
	'highlighttext',
	'linktext',
	'mark',
	'marktext',
	'selecteditem',
	'selecteditemtext',
	'visitedtext',
])

/** Maps each property a `forced` rule restores a mark with to the value Bootstrap's own rule must declare for the selector. */
export const FORCED_MARKS: Readonly<Record<string, string>> = Object.freeze({
	'background-color': 'currentcolor',
	outline: '0',
})

/** Maps each ARIA or native state a `state` rule keys on, as the CSSOM serializes it, to the Bootstrap class whose rule it repeats. */
export const STATE_CLASSES: Readonly<Record<string, string>> = Object.freeze({
	'[aria-current]': 'active',
	'[aria-selected="true"]': 'active',
	'[aria-disabled="true"]': 'disabled',
	'[aria-busy="true"]': 'disabled',
	':disabled': 'disabled',
})

/** Matches one `:not()` group, reading parentheses two deep, and captures its selector list. */
export const NOT_GROUP_PATTERN = /:not\(((?:[^()]|\([^()]*\))*)\)/gu

/** Carries one style rule that reacts to Bootstrap classes alone, with its layer, grouping condition, and admission. */
export interface SheetRedeclaration {
	readonly selector: string
	readonly layer: string | undefined
	/** Carries the grouping condition, such as `@media print`, or `all` outside every grouping rule. */
	readonly condition: string
	readonly admission: SheetAdmission
	/** Carries the rule's declarations as authored, a shorthand kept whole. */
	readonly declarations: readonly SheetDeclaration[]
	/** Carries one sentence per way the rule fails its admission, empty when it meets it. */
	readonly refusals: readonly string[]
}

/** Carries the Bootstrap selector a `state` selector repeats and the state class it repeats it for. */
export interface StateTwin {
	/** Carries the Bootstrap class, `active` or `disabled`. */
	readonly state: string
	/** Carries the complex selector with its negations dropped and its state replaced by the class or parent state. */
	readonly twin: string
}

/**
 * Extracts the complex selectors of a selector list, splitting at each comma outside parentheses.
 * @param list - A selector list as the CSSOM serializes it.
 * @returns The trimmed complex selectors in order.
 * @remarks Reads parentheses two deep. A comma inside a quoted attribute value splits the selector.
 * @example
 * ```ts
 * extractSelectors('.a:not(.b, .c), .d') // ['.a:not(.b, .c)', '.d']
 * ```
 */
export function extractSelectors(list: string): readonly string[] {
	return list
		.split(',')
		.reduce<readonly string[]>((parts, piece) => {
			const last = parts.at(-1)
			// A comma inside a group of any depth belongs to its selector.
			return last !== undefined && last.split('(').length > last.split(')').length
				? [...parts.slice(0, -1), `${last},${piece}`]
				: [...parts, piece]
		}, [])
		.map((complex) => complex.trim())
		.filter(Boolean)
}

/**
 * Reads a declaration block as authored: each shorthand whole, and each longhand no shorthand covers.
 * @param style - The rule's declaration block.
 * @returns Declarations in serialization order, which puts every important declaration after the normal ones.
 * @remarks Chromium returns an empty longhand for a shorthand that holds `var()`, so the block's own longhands under-read it. Its `cssText` keeps that shorthand whole, but it expands `animation: none` to every animation longhand's initial value.
 * @example
 * ```ts
 * readDeclarations(rule.style) // [{ property: 'border-color', value: 'var(--x)', important: false }]
 * ```
 */
export function readDeclarations(style: CSSStyleDeclaration): readonly SheetDeclaration[] {
	return [
		...new Set(
			Array.from(style.cssText.matchAll(/(?:^|;\s*)(--[\w-]+|-?[a-z][a-z-]*)\s*:/gu), (match) =>
				requireValue(match[1]),
			),
		),
	]
		.filter((property) => property.startsWith('--') || style.getPropertyValue(property) !== '')
		.map((property) => ({
			property,
			value: style.getPropertyValue(property),
			important: style.getPropertyPriority(property) === 'important',
		}))
}

/**
 * Infers the Bootstrap selector a complex selector repeats when it keys on an ARIA or native state.
 * @param complex - One complex selector.
 * @returns The state class and its twin, or `undefined` when no state of `STATE_CLASSES` stands outside the selector's negations.
 * @example
 * ```ts
 * inferTwin('.btn[aria-busy="true"]:not(.disabled)') // { state: 'disabled', twin: '.btn.disabled' }
 * ```
 */
export function inferTwin(complex: string): StateTwin | undefined {
	// An option repeats the state class of an item that carries no role.
	const bare = complex.replace(NOT_GROUP_PATTERN, '').replace('[role="option"]', '')
	const found = Object.entries(STATE_CLASSES).find(([key]) => bare.includes(key))
	if (found === undefined) return undefined
	const [key, state] = found
	const negations = Array.from(complex.matchAll(NOT_GROUP_PATTERN), ([, list]) =>
		extractSelectors(list ?? ''),
	)
	const parentDisabled =
		state === 'disabled' &&
		negations.some((list) => list.includes('.disabled > *')) &&
		!negations.some((list) => list.includes('.disabled'))
	return {
		state,
		twin: parentDisabled ? `.disabled > ${bare.replace(key, '')}` : bare.replace(key, `.${state}`),
	}
}

/**
 * Infers the D-6 admission of a rule on Bootstrap classes alone.
 * @param selector - The rule's selector list.
 * @param condition - The rule's grouping condition.
 * @param layer - The rule's cascade layer. Default: `undefined`.
 * @returns `motion` under the reduced-motion query, `forced` under the forced-colors query, `focus` in the `reset` layer, `state` when every complex selector keys on an ARIA or native state, and `token` otherwise.
 * @example
 * ```ts
 * inferAdmission('.btn-primary', 'all') // 'token'
 * inferAdmission(':where(.dropdown-item):where(:focus-visible)', 'all', 'reset') // 'focus'
 * ```
 */
export function inferAdmission(
	selector: string,
	condition: string,
	layer?: string,
): SheetAdmission {
	if (condition.includes('prefers-reduced-motion: reduce')) return 'motion'
	if (condition.includes('forced-colors: active')) return 'forced'
	if (layer === 'reset') return 'focus'
	return extractSelectors(selector).every((complex) => inferTwin(complex) !== undefined)
		? 'state'
		: 'token'
}

/**
 * Reads every style rule that redeclares Bootstrap selectors, with the admission it takes and the ways it fails that admission: one whose selector and enclosing scope bounds name a Bootstrap class, no other class, and no `data-vn-*` attribute.
 * @param sheet - The parsed sheet.
 * @param stock - The parsed Bootstrap sheet, whose classes bound the rules read, whose state rules each `state` rule must repeat, and whose fill and zero outline each `forced` selector must carry.
 * @returns Unique rules in encounter order; a rule repeated under one layer and condition appears once, with the declarations and refusals of every repeat.
 * @remarks A name inside a negation counts as named, so `.btn:not(.chip)` is no redeclaration when `chip` is not a Bootstrap class. A scope's bounds count as part of the selector, so a rule inside `@scope (.chip)` is none either.
 * A `focus` rule refuses a property other than `FOCUS_PROPERTIES`, a value that names no ring token, a complex selector without `:focus-visible`, and one that names a class of a Bootstrap rule declaring an `outline`. A rule on an active or current row that declares `FOCUS_TOKENS` alone is a `focus` rule too, and refuses only a value that names no ring token.
 * A `motion` rule refuses each value other than `none`, read as the CSSOM serializes `none` for the property. A `state` rule refuses a complex selector that no negation keeps off the state class, and a declaration that no Bootstrap rule declares for the twin. A `forced` rule refuses a property other than `background-color`, `forced-color-adjust`, `opacity`, `outline`, or a `--bs-*` token; a token that holds no system color, one without `forced-color-adjust: none`, and one that Bootstrap gives no border of the selector's pseudo-element; an `opacity` other than `1`, one beside no `background-color` fill, and one on a complex selector for which Bootstrap declares no opacity below `1`; a fill or an outline that names no `SYSTEM_COLORS` entry at either end of its value; a fill without `forced-color-adjust: none`; and a complex selector for which Bootstrap declares no `FORCED_MARKS` value of a property the rule declares, read as the CSSOM serializes that value. Whether Bootstrap draws the selector's focus as a `box-shadow` stays unread. A `token` rule refuses a value that holds no `var()`.
 * @example
 * ```ts
 * readRedeclarations(sheet, stock)[0]?.admission // 'state'
 * ```
 */
export function readRedeclarations(
	sheet: CSSStyleSheet,
	stock: CSSStyleSheet,
): readonly SheetRedeclaration[] {
	const known = new Set(collectSheetClasses(stock))
	const stockSelectors = new Set(
		scanSheetRules(stock).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule ? extractSelectors(rule.selectorText) : [],
		),
	)
	const declared = new Set(
		scanSheetRules(stock).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule
				? extractSelectors(rule.selectorText).flatMap((complex) =>
						readDeclarations(rule.style).map(
							({ property, value }) => `${complex} ${property}: ${value}`,
						),
					)
				: [],
		),
	)
	// The complex selectors whose Bootstrap rule lowers the mark's opacity below 1.
	const lowered = new Set(
		scanSheetRules(stock).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule &&
			readDeclarations(rule.style).some(
				({ property, value }) => property === 'opacity' && Number(value) < 1,
			)
				? extractSelectors(rule.selectorText)
				: [],
		),
	)
	// Each element whose pseudo-element Bootstrap gives a border in a token, beside the token.
	const bordered = new Set(
		scanSheetRules(stock).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule
				? readDeclarations(rule.style)
						.filter(({ property }) => /^border-(?:\w+-)*color$/u.test(property))
						.flatMap(({ value }) =>
							Array.from(value.matchAll(/var\((--bs-[\w-]+)/gu), ([, token]) => token),
						)
						.flatMap((token) =>
							extractSelectors(rule.selectorText)
								.filter((complex) => complex.includes('::'))
								.map(
									(complex) =>
										`${(complex.split(/[\s>+~]+/u).at(-1) ?? '').replace(/::.*$/u, '')} ${token}`,
								),
						)
				: [],
		),
	)
	// The classes of every Bootstrap rule that declares an outline.
	const outlined = new Set(
		scanSheetRules(stock).flatMap(({ rule }) =>
			rule instanceof CSSStyleRule &&
			readDeclarations(rule.style).some(({ property }) => property === 'outline')
				? collectSelectorClasses(rule.selectorText)
				: [],
		),
	)
	const entries = scanSheetRules(sheet).flatMap(({ rule, context, layer }) => {
		if (!(rule instanceof CSSStyleRule)) return []
		const selectors = [rule.selectorText, ...readScopeBounds(rule.parentRule)]
		const names = selectors.flatMap((selector) => collectSelectorClasses(selector))
		if (
			names.length === 0 ||
			!names.every((name) => known.has(name)) ||
			selectors.some((selector) => selector.includes('[data-vn-'))
		)
			return []
		const condition = context || 'all'
		const inferred = inferAdmission(rule.selectorText, condition, layer)
		const starts = readScopeStarts(rule.parentRule)
		const scopedState =
			inferred === 'token' &&
			starts.length > 0 &&
			starts
				.flatMap((start) => extractSelectors(start))
				.every(
					(part) =>
						inferTwin(part)?.state === 'active' ||
						collectSelectorClasses(part.replace(NOT_GROUP_PATTERN, '')).includes('active'),
				)
		// A selector Bootstrap itself declares with no class twin (such as `.form-range:disabled::-webkit-slider-thumb`)
		// re-expresses that Bootstrap rule's tokens rather than repeating a Bootstrap state class.
		const declarations = readDeclarations(rule.style)
		const ringed =
			declarations.length > 0 &&
			declarations.every(({ property }) => FOCUS_TOKENS.includes(property))
		const admission =
			(inferred === 'state' || scopedState) && ringed
				? 'focus'
				: inferred === 'state' &&
					  extractSelectors(rule.selectorText).every((complex) => {
							const { twin } = requireValue(inferTwin(complex))
							return stockSelectors.has(complex) && !stockSelectors.has(twin)
					  })
					? 'token'
					: inferred
		const refusals =
			admission === 'motion'
				? declarations.flatMap(({ property, value }) => {
						const reference = document.createElement('div').style
						reference.setProperty(property, 'none')
						return value !== '' && value === reference.getPropertyValue(property)
							? []
							: [`${property}: ${value} is not none`]
					})
				: admission === 'focus'
					? [
							...declarations.flatMap(({ property, value }) => [
								...(ringed || FOCUS_PROPERTIES.includes(property)
									? []
									: [`${property}: ${value} is not outline-offset or outline-color`]),
								...(RING_TOKEN_PATTERN.test(value)
									? []
									: [`${property}: ${value} names no ring token`]),
							]),
							...extractSelectors(ringed ? '' : rule.selectorText).flatMap((complex) => [
								...(complex.includes(':focus-visible')
									? []
									: [`${complex} names no :focus-visible`]),
								...([complex, ...starts]
									.flatMap((part) => collectSelectorClasses(part))
									.some((name) => outlined.has(name))
									? [`${complex} names a class that Bootstrap gives an outline`]
									: []),
							]),
						]
					: admission === 'state'
						? extractSelectors(rule.selectorText).flatMap((complex) => {
								const { state, twin } = requireValue(inferTwin(complex))
								const excluded = Array.from(complex.matchAll(NOT_GROUP_PATTERN), ([, list]) =>
									extractSelectors(list ?? ''),
								).some(
									(list) =>
										list.includes(`.${state}`) ||
										(state === 'disabled' && list.includes('.disabled > *')),
								)
								return [
									...(excluded ? [] : [`${complex} matches .${state}`]),
									...declarations
										.filter(({ property, value }) => !declared.has(`${twin} ${property}: ${value}`))
										.map(
											({ property, value }) => `${property}: ${value} is not declared by ${twin}`,
										),
								]
							})
						: admission === 'forced'
							? [
									...declarations.flatMap(({ property, value }) => {
										if (property === 'forced-color-adjust') return []
										if (property === 'opacity')
											return [
												...(value === '1' ? [] : [`${property}: ${value} is not 1`]),
												...(declarations.some((entry) => entry.property === 'background-color')
													? []
													: [`${property}: ${value} without a background-color fill`]),
											]
										if (property.startsWith('--bs-'))
											return [
												...(SYSTEM_COLORS.includes(value.trim().toLowerCase())
													? []
													: [`${property}: ${value} names no system color`]),
												...(declarations.some(
													(entry) =>
														entry.property === 'forced-color-adjust' && entry.value === 'none',
												)
													? []
													: [`${property}: ${value} without forced-color-adjust: none`]),
												...extractSelectors(rule.selectorText)
													.filter((complex) => !bordered.has(`${complex} ${property}`))
													.map((complex) => `${complex} draws no border in ${property}`),
											]
										if (!(property in FORCED_MARKS))
											return [
												`${property}: ${value} is not background-color, forced-color-adjust, opacity, or outline`,
											]
										// Chromium's build sets where a literal outline's color serializes, and a `var()`
										// shorthand keeps its authored order, so either end may name the color.
										const tokens = value.trim().split(/\s+/u)
										const named = [tokens[0], tokens.at(-1)].some((token) =>
											SYSTEM_COLORS.includes((token ?? '').toLowerCase()),
										)
										const adjusted = declarations.some(
											(entry) => entry.property === 'forced-color-adjust' && entry.value === 'none',
										)
										return [
											...(named ? [] : [`${property}: ${value} names no system color`]),
											...(property === 'background-color' && !adjusted
												? [`${property}: ${value} without forced-color-adjust: none`]
												: []),
										]
									}),
									...extractSelectors(rule.selectorText)
										.filter(
											(complex) =>
												declarations.some((entry) => entry.property === 'opacity') &&
												!lowered.has(complex),
										)
										.map((complex) => `${complex} declares no opacity below 1`),
									...extractSelectors(rule.selectorText).flatMap((complex) =>
										Object.entries(FORCED_MARKS)
											.filter(([property]) =>
												declarations.some((entry) => entry.property === property),
											)
											.filter(([property, mark]) => {
												const reference = document.createElement('div').style
												reference.setProperty(property, mark)
												return !declared.has(
													`${complex} ${property}: ${reference.getPropertyValue(property)}`,
												)
											})
											.map(([property, mark]) => `${complex} declares no ${property}: ${mark}`),
									),
								]
							: declarations
									.filter(({ value }) => !value.includes('var('))
									.map(({ property, value }) => `${property}: ${value} holds no var()`)
		return [{ selector: rule.selectorText, layer, condition, admission, declarations, refusals }]
	})
	const keys = [
		...new Set(
			entries.map(
				({ selector, layer, condition, admission }) =>
					`${selector}\n${layer}\n${condition}\n${admission}`,
			),
		),
	]
	return keys.map((key) => {
		const repeats = entries.filter(
			({ selector, layer, condition, admission }) =>
				`${selector}\n${layer}\n${condition}\n${admission}` === key,
		)
		return {
			...requireValue(repeats[0]),
			declarations: repeats.flatMap(({ declarations }) => declarations),
			refusals: [...new Set(repeats.flatMap(({ refusals }) => refusals))],
		}
	})
}

/** Names Bootstrap's theme-color keys in the order of the pinned maps fixture. */
export const THEME_KEYS: readonly string[] = Object.freeze([...maps['theme-colors'].keys])

/** Names the label ink Bootstrap's `text-bg-KEY` fixes for each theme-color key, as its root token. */
export const THEME_INKS: Readonly<Record<string, string>> = Object.freeze({
	primary: '--bs-white',
	secondary: '--bs-white',
	success: '--bs-white',
	info: '--bs-black',
	warning: '--bs-black',
	danger: '--bs-white',
	light: '--bs-black',
	dark: '--bs-white',
})

/** Carries one component custom property the paint partial points at a root token. */
export interface PaintRow {
	/** Carries the classes of the element whose rule declares the property. */
	readonly subject: string
	readonly property: string
	readonly token: string
	/** Carries the text the resolved property holds before the token's value. */
	readonly prefix: string
	/** Carries the text the resolved property holds after the token's value. Default: the empty text. */
	readonly suffix?: string
	/** Carries the token whose value, then a comma, the resolved property holds between the prefix and the token's value. Default: none. */
	readonly channels?: string
}

/**
 * Builds the component custom properties the paint partial re-expresses, each with the root token it reads.
 * @returns One row per variant property of every theme-color key, then one per shared component property.
 * @remarks A focus shadow reads the focus ring token after Bootstrap's spread; the button's focus shadow reads its variant's channels, then the button ring's opacity inside `rgba()`; every other row reads its token alone.
 * @example
 * ```ts
 * buildPaintRows().find(({ property }) => property === '--bs-btn-hover-bg')?.token
 * // '--vn-btn-primary-hover-bg'
 * ```
 */
export function buildPaintRows(): readonly PaintRow[] {
	const { accordion, btn, dropdown, list, nav, navbar, pagination, progress, table } =
		CLASS_NAMES.bootstrap.components
	const ring = '0 0 0 0.25rem '
	const rows: PaintRow[] = []
	for (const key of THEME_KEYS) {
		const solid = `${btn.base} btn-${key}`
		const outline = `${btn.base} btn-outline-${key}`
		const variant = `${table.base} table-${key}`
		const ink = `--vn-btn-outline-${key}-ink`
		const fill = `--bs-${key}`
		for (const [subject, property, token] of [
			[solid, '--bs-btn-bg', fill],
			[solid, '--bs-btn-border-color', fill],
			[solid, '--bs-btn-hover-bg', `--vn-btn-${key}-hover-bg`],
			[solid, '--bs-btn-hover-border-color', `--vn-btn-${key}-hover-border`],
			[solid, '--bs-btn-focus-shadow-rgb', `--vn-btn-${key}-focus-rgb`],
			[solid, '--bs-btn-active-bg', `--vn-btn-${key}-active-bg`],
			[solid, '--bs-btn-active-border-color', `--vn-btn-${key}-active-border`],
			[solid, '--bs-btn-disabled-bg', fill],
			[solid, '--bs-btn-disabled-border-color', fill],
			[outline, '--bs-btn-color', ink],
			[outline, '--bs-btn-border-color', ink],
			[outline, '--bs-btn-hover-bg', fill],
			[outline, '--bs-btn-hover-border-color', fill],
			[outline, '--bs-btn-focus-shadow-rgb', `--vn-btn-outline-${key}-focus-rgb`],
			[outline, '--bs-btn-active-bg', fill],
			[outline, '--bs-btn-active-border-color', fill],
			[outline, '--bs-btn-disabled-color', ink],
			[outline, '--bs-btn-disabled-border-color', ink],
			[variant, '--bs-table-color', `--vn-table-${key}-ink`],
			[variant, '--bs-table-bg', `--vn-table-${key}-bg`],
			[variant, '--bs-table-border-color', `--vn-table-${key}-border`],
			[variant, '--bs-table-striped-bg', `--vn-table-${key}-striped-bg`],
			[variant, '--bs-table-striped-color', `--vn-table-${key}-ink`],
			[variant, '--bs-table-active-bg', `--vn-table-${key}-active-bg`],
			[variant, '--bs-table-active-color', `--vn-table-${key}-ink`],
			[variant, '--bs-table-hover-bg', `--vn-table-${key}-hover-bg`],
			[variant, '--bs-table-hover-color', `--vn-table-${key}-ink`],
		] as const)
			rows.push({ subject, property, token, prefix: '' })
	}
	const link = `${btn.base} ${btn.link}`
	const pills = `${nav.base} ${nav.pills}`
	for (const [subject, property, token, prefix] of [
		[link, '--bs-btn-disabled-color', '--bs-gray-600', ''],
		[link, '--bs-btn-focus-shadow-rgb', '--vn-btn-primary-focus-rgb', ''],
		[dropdown.menu.base, '--bs-dropdown-link-active-bg', '--bs-primary', ''],
		[dropdown.menu.base, '--bs-dropdown-header-color', '--bs-gray-600', ''],
		[pills, '--bs-nav-pills-link-active-bg', '--bs-primary', ''],
		[pagination.base, '--bs-pagination-focus-box-shadow', '--bs-focus-ring-color', ring],
		[pagination.base, '--bs-pagination-active-bg', '--bs-primary', ''],
		[pagination.base, '--bs-pagination-active-border-color', '--bs-primary', ''],
		[list.group.base, '--bs-list-group-active-bg', '--bs-primary', ''],
		[list.group.base, '--bs-list-group-active-border-color', '--bs-primary', ''],
		[progress.base, '--bs-progress-bar-bg', '--bs-primary', ''],
		[progress.stacked, '--bs-progress-bar-bg', '--bs-primary', ''],
		[accordion.base, '--bs-accordion-btn-focus-box-shadow', '--bs-focus-ring-color', ring],
		[btn.close.base, '--bs-btn-close-focus-shadow', '--bs-focus-ring-color', ring],
		[navbar.base, '--bs-navbar-toggler-focus-width', '--bs-focus-ring-width', ''],
	] as const)
		rows.push({ subject, property, token, prefix })
	rows.push({
		subject: `${btn.base} btn-primary`,
		property: '--bs-btn-focus-box-shadow',
		token: '--vn-btn-focus-opacity',
		prefix: '0 0 0 0.25rem rgba(',
		suffix: ')',
		channels: '--vn-btn-primary-focus-rgb',
	})
	return rows
}

/** Names a theme pack's color modes. */
export type PackMode = 'light' | 'dark'

/** Carries one contrast bar a theme pack holds: a foreground token on a background token, in the named modes. */
export interface BarRow {
	readonly modes: readonly PackMode[]
	readonly foreground: string
	/** Carries the CSS color the foreground paints: the token itself, or Bootstrap's translucent ink built from its `-rgb` companion. */
	readonly ink: string
	readonly background: string
	readonly bar: number
}

/**
 * Builds one contrast bar whose ink is the foreground token itself.
 * @param modes - Color modes the bar holds in.
 * @param foreground - Foreground token name.
 * @param background - Background token name.
 * @param bar - Required contrast ratio.
 * @returns The bar row.
 * @example
 * buildSolidBar(['light'], '--bs-primary', '--bs-body-bg', 4.5).ink // 'var(--bs-primary)'
 */
export function buildSolidBar(
	modes: readonly PackMode[],
	foreground: string,
	background: string,
	bar: number,
): BarRow {
	return { modes, foreground, ink: `var(${foreground})`, background, bar }
}

/** Configures the contrast ratios a theme pack's bar table holds. */
export interface PackBarOptions {
	readonly text?: number
	readonly label?: { readonly light?: number; readonly dark?: number }
	readonly tertiary?: { readonly light?: number; readonly dark?: number }
	readonly border?: number
}

/**
 * Builds every contrast bar a theme pack holds, defaulting to the One Half theme ruling's table.
 * @param options - Optional text, label, tertiary, and border contrast ratios overriding the One Half defaults.
 * @returns Rows for the fills and their labels, the subtle borders, the emphasis text and its navbar and carousel inks, the floating label ink, the body, secondary, tertiary, link, code, highlight, purple, syntax, and validation colors, the focus border, the button and table states, and optional borders.
 * @remarks The tertiary bar defaults to the ratio Bootstrap 5.3.8's own tertiary text reads on its body in each mode, a white-label fill reads at the text bar on the body in light only, the dark page holds the tertiary and validation bars alongside the body, the navbar rows paint `rgba(var(--bs-emphasis-color-rgb), var(--vn-navbar-opacity))` as the navbar rule does, the label rows paint `rgba(var(--bs-body-color-rgb), var(--vn-form-floating-label-opacity))` as the floating label rule does, the carousel rows paint `rgba(var(--bs-emphasis-color-rgb), var(--vn-carousel-opacity))` on the body, tertiary, and page surfaces at 3:1, and the code color reads on every subtle surface, purple included.
 * @example
 * ```ts
 * buildPackBars().some(({ foreground, bar }) => foreground === '--bs-tertiary-color' && bar === 4.09)
 * // true
 * ```
 */
export function buildPackBars(options?: PackBarOptions): readonly BarRow[] {
	const both: readonly PackMode[] = ['light', 'dark']
	const textBar = options?.text ?? 4.5
	const lightLabel = options?.label?.light ?? textBar
	const darkLabel = options?.label?.dark ?? textBar
	const lightTertiary = options?.tertiary?.light ?? 3.12
	const darkTertiary = options?.tertiary?.dark ?? 4.09
	const borderBar = options?.border
	const body = ['--bs-body-bg']
	const darkGrounds = ['--bs-body-bg', '--vn-page-bg']
	const text = ['--bs-body-bg', '--bs-tertiary-bg', '--bs-secondary-bg', '--vn-page-bg']
	const slides = ['--bs-body-bg', '--bs-tertiary-bg', '--vn-page-bg']
	const neutral = [
		...text,
		'--bs-secondary-bg-subtle',
		'--bs-light-bg-subtle',
		'--bs-dark-bg-subtle',
	]
	const subtle = [...THEME_KEYS.map((key) => `--bs-${key}-bg-subtle`), '--vn-purple-bg-subtle']
	const syntaxSurfaces = [...text, '--bs-success-bg-subtle', '--bs-danger-bg-subtle']
	const navbar = 'rgba(var(--bs-emphasis-color-rgb), var(--vn-navbar-opacity))'
	const label = 'rgba(var(--bs-body-color-rgb), var(--vn-form-floating-label-opacity))'
	const carousel = 'rgba(var(--bs-emphasis-color-rgb), var(--vn-carousel-opacity))'
	const translucent: BarRow[] = [
		...text.map((background) => ({
			modes: both,
			foreground: '--bs-emphasis-color',
			ink: navbar,
			background,
			bar: textBar,
		})),
		...text.map((background) => ({
			modes: both,
			foreground: '--bs-body-color',
			ink: label,
			background,
			bar: textBar,
		})),
		...slides.map((background) => ({
			modes: both,
			foreground: '--bs-emphasis-color',
			ink: carousel,
			background,
			bar: 3,
		})),
	]
	const groups: Array<readonly [readonly PackMode[], string, readonly string[], number]> = []
	for (const key of THEME_KEYS) {
		const ink = requireValue(THEME_INKS[key])
		const fill = `--bs-${key}`
		if (lightLabel === darkLabel) groups.push([both, ink, [fill], lightLabel])
		else {
			groups.push([['light'], ink, [fill], lightLabel], [['dark'], ink, [fill], darkLabel])
		}
		if (ink === '--bs-white' && key !== 'dark') groups.push([['light'], fill, body, textBar])
		if (key === 'primary') groups.push([both, fill, darkGrounds, 3])
		groups.push(
			[both, '--bs-emphasis-color', [`--bs-${key}-border-subtle`], textBar],
			[both, `--bs-${key}-text-emphasis`, [...text, `--bs-${key}-bg-subtle`], textBar],
		)
		if (lightLabel === darkLabel) {
			groups.push([
				both,
				ink,
				[`--vn-btn-${key}-hover-bg`, `--vn-btn-${key}-active-bg`],
				lightLabel,
			])
		} else {
			groups.push(
				[['light'], ink, [`--vn-btn-${key}-hover-bg`, `--vn-btn-${key}-active-bg`], lightLabel],
				[['dark'], ink, [`--vn-btn-${key}-hover-bg`, `--vn-btn-${key}-active-bg`], darkLabel],
			)
		}
		groups.push([
			both,
			`--vn-table-${key}-ink`,
			['bg', 'striped-bg', 'active-bg', 'hover-bg'].map((state) => `--vn-table-${key}-${state}`),
			textBar,
		])
	}
	groups.push(
		[both, '--vn-purple-text-emphasis', [...text, '--vn-purple-bg-subtle'], textBar],
		[both, '--bs-emphasis-color', ['--vn-purple-border-subtle'], textBar],
		...SYNTAX_FAMILIES.map(
			(family) => [both, TOKEN_NAMES.veneer.syntax[family], syntaxSurfaces, textBar] as const,
		),
		[both, '--bs-focus-ring-color', text, 3],
		[both, '--vn-form-focus-border', text, 3],
		[both, '--vn-form-contrast-focus-border', text, 3],
		[both, '--vn-navbar-toggler-focus-ring', text, 3],
		[both, '--bs-body-color', neutral, textBar],
		[both, '--bs-emphasis-color', neutral, textBar],
		[both, '--bs-secondary-color', text, textBar],
		[both, '--bs-gray-600', text, textBar],
		[['light'], '--bs-tertiary-color', body, lightTertiary],
		[['dark'], '--bs-tertiary-color', darkGrounds, darkTertiary],
		[both, '--bs-link-color', text, textBar],
		[both, '--bs-code-color', [...text, ...subtle], textBar],
		[both, '--bs-highlight-color', ['--bs-highlight-bg'], textBar],
		[both, '--bs-form-valid-color', body, textBar],
		[['dark'], '--bs-form-valid-color', ['--vn-page-bg'], textBar],
		[both, '--bs-form-valid-border-color', body, 3],
		[both, '--bs-form-invalid-color', body, textBar],
		[['dark'], '--bs-form-invalid-color', ['--vn-page-bg'], textBar],
		[both, '--bs-form-invalid-border-color', body, 3],
	)
	if (borderBar !== undefined) {
		groups.push(
			[both, '--bs-border-color', text, borderBar],
			[both, '--bs-border-color-translucent', text, borderBar],
		)
	}
	return [
		...groups.flatMap(([modes, foreground, backgrounds, bar]) =>
			backgrounds.map((background) => buildSolidBar(modes, foreground, background, bar)),
		),
		...translucent,
	]
}

/** Carries the reason a name of a grammar takes no `syntax-*` class, and the registry class that serves it. */
export interface SyntaxRefusal {
	readonly refusal: string
	/** Carries the class of the registry that draws the look, or `undefined` where the text takes no class. */
	readonly stock?: string
}

/** Names a vocabulary of token names that the fixture reads from a published package. */
export type SyntaxVocabulary = keyof typeof vocabularies

/** Names a leaf of the syntax classes. */
export type SyntaxLeaf = keyof typeof CLASS_NAMES.veneer.components.syntax

/** Names the leaf that paints a token name, or the reason no leaf does. */
export type SyntaxVerdict = SyntaxLeaf | SyntaxRefusal

/** Names each reason a token name takes no `syntax-*` class. */
export const SYNTAX_REFUSALS = Object.freeze({
	struck: { refusal: 'a line through the text says it', stock: 'text-decoration-line-through' },
	italic: { refusal: 'a slant says it', stock: 'fst-italic' },
	bold: { refusal: 'a weight says it', stock: 'fw-bold' },
	inlay: {
		refusal: 'the editor adds the text, and the source holds no token',
		stock: 'text-body-secondary',
	},
	declared: { refusal: 'it says where or how a name is declared' },
	based: { refusal: 'the family of the tag it modifies paints it' },
	plain: { refusal: 'the base ink paints plain text' },
	unwritten: { refusal: 'no grammar writes it' },
} satisfies Readonly<Record<string, SyntaxRefusal>>)

/**
 * Rules on every name of every vocabulary one time: a record key admits no second ruling.
 * @remarks A `constructor` key takes its context from `Object`, not from the declared record, so its two rows state their literal.
 */
export const SYNTAX_VERDICTS: Readonly<
	Record<SyntaxVocabulary, Readonly<Record<string, SyntaxVerdict>>>
> = Object.freeze({
	'lsp.type': {
		namespace: 'type',
		type: 'type',
		class: 'type',
		enum: 'type',
		interface: 'type',
		struct: 'type',
		typeParameter: 'type',
		parameter: 'variable',
		variable: 'variable',
		property: 'property',
		enumMember: 'constant',
		event: 'variable',
		function: 'function',
		method: 'function',
		macro: 'function',
		keyword: 'keyword',
		modifier: 'keyword',
		comment: 'comment',
		string: 'string',
		number: 'constant',
		regexp: 'escape',
		operator: 'punctuation',
		decorator: 'attribute',
		label: 'variable',
	},
	'lsp.modifier': {
		declaration: SYNTAX_REFUSALS.declared,
		definition: SYNTAX_REFUSALS.declared,
		readonly: 'constant',
		static: SYNTAX_REFUSALS.declared,
		deprecated: SYNTAX_REFUSALS.struck,
		abstract: SYNTAX_REFUSALS.declared,
		async: SYNTAX_REFUSALS.declared,
		modification: SYNTAX_REFUSALS.declared,
		documentation: 'comment',
		defaultLibrary: SYNTAX_REFUSALS.declared,
	},
	'lsp.tag': {
		Unnecessary: 'info',
		Deprecated: SYNTAX_REFUSALS.struck,
	},
	'lsp.severity': {
		Error: 'danger',
		Warning: 'warning',
		Information: 'info',
		Hint: 'info',
	},
	'lsp.highlight': {
		Text: 'match',
		Read: 'match',
		Write: 'match',
	},
	'lsp.inlay': {
		Type: SYNTAX_REFUSALS.inlay,
		Parameter: SYNTAX_REFUSALS.inlay,
	},
	'lezer.tag': {
		comment: 'comment',
		lineComment: 'comment',
		blockComment: 'comment',
		docComment: 'comment',
		name: 'variable',
		variableName: 'variable',
		typeName: 'type',
		tagName: 'tag',
		propertyName: 'property',
		attributeName: 'attribute',
		className: 'type',
		labelName: 'variable',
		namespace: 'type',
		macroName: 'function',
		literal: 'constant',
		string: 'string',
		docString: 'comment',
		character: 'string',
		attributeValue: 'string',
		number: 'constant',
		integer: 'constant',
		float: 'constant',
		bool: 'constant',
		regexp: 'escape',
		escape: 'escape',
		color: 'constant',
		url: 'escape',
		keyword: 'keyword',
		self: 'keyword',
		null: 'constant',
		atom: 'constant',
		unit: 'constant',
		modifier: 'keyword',
		operatorKeyword: 'keyword',
		controlKeyword: 'keyword',
		definitionKeyword: 'keyword',
		moduleKeyword: 'keyword',
		operator: 'punctuation',
		derefOperator: 'punctuation',
		arithmeticOperator: 'punctuation',
		logicOperator: 'punctuation',
		bitwiseOperator: 'punctuation',
		compareOperator: 'punctuation',
		updateOperator: 'punctuation',
		definitionOperator: 'punctuation',
		typeOperator: 'punctuation',
		controlOperator: 'punctuation',
		punctuation: 'punctuation',
		separator: 'punctuation',
		bracket: 'punctuation',
		angleBracket: 'punctuation',
		squareBracket: 'punctuation',
		paren: 'punctuation',
		brace: 'punctuation',
		content: SYNTAX_REFUSALS.plain,
		heading: 'tag',
		heading1: 'tag',
		heading2: 'tag',
		heading3: 'tag',
		heading4: 'tag',
		heading5: 'tag',
		heading6: 'tag',
		contentSeparator: 'punctuation',
		list: 'punctuation',
		quote: 'comment',
		emphasis: SYNTAX_REFUSALS.italic,
		strong: SYNTAX_REFUSALS.bold,
		link: 'escape',
		monospace: 'string',
		strikethrough: SYNTAX_REFUSALS.struck,
		inserted: 'inserted',
		deleted: 'deleted',
		changed: 'marked',
		invalid: 'danger',
		meta: 'comment',
		documentMeta: 'comment',
		annotation: 'attribute',
		processingInstruction: 'comment',
	},
	'lezer.modifier': {
		definition: SYNTAX_REFUSALS.based,
		constant: 'constant',
		function: 'function',
		standard: SYNTAX_REFUSALS.based,
		local: SYNTAX_REFUSALS.based,
		special: SYNTAX_REFUSALS.based,
	},
	'treesitter.javascript': {
		attribute: 'attribute',
		comment: 'comment',
		constant: 'constant',
		'constant.builtin': 'constant',
		constructor: 'type' as const,
		embedded: 'base',
		function: 'function',
		'function.builtin': 'function',
		'function.method': 'function',
		keyword: 'keyword',
		number: 'constant',
		operator: 'punctuation',
		property: 'property',
		'punctuation.bracket': 'punctuation',
		'punctuation.delimiter': 'punctuation',
		'punctuation.special': 'escape',
		string: 'string',
		'string.special': 'escape',
		tag: 'tag',
		variable: 'variable',
		'variable.builtin': 'keyword',
		'variable.parameter': 'variable',
	},
	'treesitter.typescript': {
		keyword: 'keyword',
		'punctuation.bracket': 'punctuation',
		type: 'type',
		'type.builtin': 'type',
		'variable.parameter': 'variable',
	},
	'treesitter.html': {
		attribute: 'attribute',
		comment: 'comment',
		constant: 'constant',
		'punctuation.bracket': 'punctuation',
		string: 'string',
		tag: 'tag',
		'tag.error': 'danger',
	},
	'treesitter.css': {
		attribute: 'attribute',
		charset: 'keyword',
		comment: 'comment',
		function: 'function',
		import: 'keyword',
		keyframes: 'keyword',
		keyword: 'keyword',
		media: 'keyword',
		namespace: 'keyword',
		number: 'constant',
		operator: 'punctuation',
		property: 'property',
		'punctuation.bracket': 'punctuation',
		'punctuation.delimiter': 'punctuation',
		string: 'string',
		'string.special': 'escape',
		supports: 'keyword',
		tag: 'tag',
		type: 'type',
		variable: 'variable',
	},
	highlight: {
		addition: 'inserted',
		attr: 'attribute',
		attribute: 'property',
		built_in: 'type',
		bullet: 'punctuation',
		char: 'escape',
		class: 'type',
		code: 'string',
		comment: 'comment',
		constructor: 'type' as const,
		deletion: 'deleted',
		doctag: 'keyword',
		emphasis: SYNTAX_REFUSALS.italic,
		formula: 'escape',
		function: 'function',
		keyword: 'keyword',
		link: 'escape',
		literal: 'constant',
		meta: 'comment',
		'meta-keyword': 'keyword',
		'meta-string': 'string',
		module: 'type',
		'module-access': 'type',
		name: 'tag',
		number: 'constant',
		operator: 'punctuation',
		params: 'variable',
		'pattern-match': 'keyword',
		property: 'property',
		punctuation: 'punctuation',
		quote: 'comment',
		regexp: 'escape',
		section: 'tag',
		'selector-attr': 'attribute',
		'selector-class': 'attribute',
		'selector-id': 'attribute',
		'selector-pseudo': 'attribute',
		'selector-tag': 'tag',
		string: 'string',
		strong: SYNTAX_REFUSALS.bold,
		stronge: SYNTAX_REFUSALS.bold,
		subst: 'base',
		subtr: SYNTAX_REFUSALS.unwritten,
		symbol: 'constant',
		tag: 'punctuation',
		'template-tag': 'keyword',
		'template-variable': 'variable',
		title: 'function',
		type: 'type',
		typing: 'type',
		variable: 'variable',
	},
	prism: {
		atrule: 'keyword',
		'attr-name': 'attribute',
		'attr-value': 'string',
		'block-comment': 'comment',
		bold: SYNTAX_REFUSALS.bold,
		boolean: 'constant',
		builtin: 'type',
		cdata: 'comment',
		char: 'string',
		'class-name': 'type',
		comment: 'comment',
		constant: 'constant',
		deleted: 'deleted',
		doctype: 'comment',
		entity: 'escape',
		function: 'function',
		'function-name': 'function',
		important: 'keyword',
		inserted: 'inserted',
		italic: SYNTAX_REFUSALS.italic,
		keyword: 'keyword',
		namespace: 'type',
		number: 'constant',
		operator: 'punctuation',
		prolog: 'comment',
		property: 'property',
		punctuation: 'punctuation',
		regex: 'escape',
		selector: 'attribute',
		string: 'string',
		symbol: 'constant',
		tag: 'tag',
		url: 'escape',
		variable: 'variable',
	},
})

/** Names the leaves that lay out code and answer to no token name. */
export const SYNTAX_PARTS: readonly SyntaxLeaf[] = Object.freeze(['field', 'line', 'numbered'])

/** Names the leaves that ink a token, in the order the partial writes them. */
export const SYNTAX_FAMILIES = Object.freeze([
	'comment',
	'keyword',
	'string',
	'escape',
	'constant',
	'function',
	'type',
	'tag',
	'attribute',
	'property',
	'variable',
	'punctuation',
] as const)

/** Pairs the families that meet in one line of code, so each pair needs two inks. */
export const SYNTAX_PAIRS: ReadonlyArray<readonly [SyntaxLeaf, SyntaxLeaf]> = Object.freeze([
	['comment', 'keyword'],
	['comment', 'string'],
	['comment', 'escape'],
	['comment', 'constant'],
	['comment', 'function'],
	['comment', 'type'],
	['comment', 'tag'],
	['comment', 'attribute'],
	['comment', 'property'],
	['comment', 'variable'],
	['comment', 'punctuation'],
	['keyword', 'function'],
	['keyword', 'type'],
	['keyword', 'variable'],
	['keyword', 'string'],
	['keyword', 'constant'],
	['function', 'variable'],
	['function', 'type'],
	['type', 'variable'],
	['type', 'constant'],
	['type', 'string'],
	['string', 'escape'],
	['string', 'constant'],
	['string', 'variable'],
	['string', 'attribute'],
	['tag', 'attribute'],
	['tag', 'string'],
	['tag', 'punctuation'],
	['tag', 'variable'],
	['attribute', 'variable'],
	['constant', 'variable'],
	['property', 'variable'],
	['property', 'string'],
	['property', 'escape'],
	['property', 'constant'],
	['property', 'type'],
	['property', 'function'],
	['property', 'keyword'],
	['property', 'punctuation'],
])

/**
 * Scans the verdicts on token names for each way they can miss a vocabulary or the class registry.
 * @param sources - The names of each vocabulary, as the fixture carries them.
 * @param verdicts - The verdict on each name of each vocabulary.
 * @param leaves - The leaves a verdict can name.
 * @param stock - The class names a refusal can name.
 * @returns One line for each name with no verdict, verdict on no name, repeated name, unknown leaf, unknown stock class, and leaf that no name reaches; empty when the verdicts are whole.
 * @example
 * ```ts
 * scanSyntaxVerdicts({ prism: { names: ['tag'] } }, { prism: {} }, ['line'], [])
 * // ['prism tag has no ruling']
 * ```
 */
export function scanSyntaxVerdicts(
	sources: Readonly<Record<string, { readonly names: readonly string[] }>>,
	verdicts: Readonly<Record<string, Readonly<Record<string, string | SyntaxRefusal>>>>,
	leaves: readonly string[],
	stock: readonly string[],
): readonly string[] {
	const reached = Object.values(verdicts).flatMap((verdict) => Object.values(verdict))
	const parts: readonly string[] = SYNTAX_PARTS
	return [
		...[...new Set([...Object.keys(sources), ...Object.keys(verdicts)])].flatMap((key) => {
			const names = sources[key]?.names ?? []
			const verdict = verdicts[key] ?? {}
			return [
				...names
					.filter((name) => !Object.hasOwn(verdict, name))
					.map((name) => `${key} ${name} has no ruling`),
				...names
					.filter((name, index) => names.indexOf(name) !== index)
					.map((name) => `${key} ${name} is repeated`),
				...Object.entries(verdict).flatMap(([name, target]) => [
					...(names.includes(name) ? [] : [`${key} ${name} is no name of the vocabulary`]),
					...(typeof target === 'string'
						? leaves.includes(target)
							? []
							: [`${key} ${name} names no leaf: ${target}`]
						: target.stock === undefined || stock.includes(target.stock)
							? []
							: [`${key} ${name} names no stock class: ${target.stock}`]),
				]),
			]
		}),
		...leaves
			.filter((leaf) => !parts.includes(leaf) && !reached.includes(leaf))
			.map((leaf) => `${leaf} answers to no name`),
	]
}

/**
 * Builds every contrast bar the syntax classes hold in each pack and mode.
 * @returns A row at 4.5 for each family on the page, the body, a block of code, a marked line, an inserted line, and a deleted line, and a row at 3 for each underline on the first four.
 * @example
 * ```ts
 * buildSyntaxBars().filter(({ foreground }) => foreground === '--vn-syntax-tag').length // 6
 * ```
 */
export function buildSyntaxBars(): readonly BarRow[] {
	const both: readonly PackMode[] = ['light', 'dark']
	const plain = ['--vn-page-bg', '--bs-body-bg', '--bs-tertiary-bg', '--bs-secondary-bg']
	const lines = [...plain, '--bs-success-bg-subtle', '--bs-danger-bg-subtle']
	return [
		...SYNTAX_FAMILIES.flatMap((family) =>
			lines.map((surface) => buildSolidBar(both, TOKEN_NAMES.veneer.syntax[family], surface, 4.5)),
		),
		...['danger', 'warning', 'info'].flatMap((key) =>
			plain.map((surface) => buildSolidBar(both, `--bs-${key}-text-emphasis`, surface, 3)),
		),
	]
}

/**
 * Lists the at-rules a sheet places outside an owned layer, or a layer statement nested in one.
 *
 * @param sheet - The sheet to read.
 * @param owned - The layer names the sheet may place at-rules in.
 * @returns The at-rule placements that break the rule.
 */
export function collectMisplacedAtRules(
	sheet: CSSStyleSheet,
	owned: readonly string[],
): readonly SheetAtPlacement[] {
	return readAtPlacement(sheet).filter(({ keyword, layer }) =>
		layer === undefined ? keyword !== '@layer' : keyword === '@layer' || !owned.includes(layer),
	)
}

/**
 * Lists the custom properties a sheet declares outside the places its law allows.
 *
 * @param sheet - The sheet to read.
 * @param leaves - The token names the Bootstrap token tree holds.
 * @param roots - The names the stock Bootstrap sheet declares on a root.
 * @param components - The component class names the Veneer tree holds.
 * @param attributes - The attribute names the Veneer tree holds.
 * @returns The names declared outside the allowed places, ignoring `--vn-` names.
 */
export function collectMisplacedNames(
	sheet: CSSStyleSheet,
	leaves: readonly string[],
	roots: readonly string[],
	components: readonly string[],
	attributes: readonly string[],
): readonly string[] {
	return collectSheetNames(sheet)
		.filter(({ name }) => !name.startsWith('--vn-'))
		.filter(
			({ name, sites }) =>
				!leaves.includes(name) ||
				roots.includes(name) ||
				!sites.every(
					({ layer, selector }) =>
						(layer === 'elements' &&
							selector === ':where(meter)' &&
							name.startsWith('--bs-progress-')) ||
						(layer === 'components' &&
							collectSelectorClasses(selector).length > 0 &&
							collectSelectorClasses(selector).every((entry) => components.includes(entry))) ||
						(layer === 'composables' &&
							collectSelectorClasses(selector).length === 0 &&
							(selector.match(/\[[^\]]+\]/gu) ?? []).length > 0 &&
							(selector.match(/\[[^\]]+\]/gu) ?? []).every((part) =>
								attributes.includes(part.slice(1, -1).split('=')[0] ?? ''),
							)),
				),
		)
		.map(({ name }) => name)
}

/** Carries the markup of one control that draws a caret, with the side and the state its caret takes. */
export interface CaretControl {
	/** Carries the markup, whose subject carries `data-subject`. */
	readonly markup: string
	/** Carries the pseudo-element that draws the caret. */
	readonly caret: '::before' | '::after'
}

/** Maps each control of `caret.md` that draws a caret to its markup, closed. */
export const CARET_CONTROLS: Readonly<Record<string, CaretControl>> = Object.freeze({
	summary: {
		markup: '<details><summary data-subject>Route</summary></details>',
		caret: '::before',
	},
	tree: {
		markup:
			'<div data-vn-tree role="tree" aria-label="Files"><div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="false" data-subject>Route</div></div>',
		caret: '::before',
	},
	expand: {
		markup:
			'<table class="table" data-vn-table><tbody><tr data-table-key="oslo"><td><button type="button" class="btn" data-table-expand="oslo" aria-expanded="false" data-subject>Route</button></td></tr></tbody></table>',
		caret: '::after',
	},
	sort: {
		markup:
			'<table class="table" data-vn-table><thead><tr><th aria-sort="ascending"><button type="button" class="btn" data-table-sort="route" data-subject>Route</button></th></tr></thead></table>',
		caret: '::after',
	},
	accordion: {
		markup:
			'<div class="accordion"><div class="accordion-item"><h2 class="accordion-header"><button type="button" class="accordion-button collapsed" data-subject>Route</button></h2></div></div>',
		caret: '::after',
	},
	plus: {
		markup:
			'<div class="accordion accordion-plus"><div class="accordion-item"><h2 class="accordion-header"><button type="button" class="accordion-button collapsed" data-subject>Route</button></h2></div></div>',
		caret: '::after',
	},
	dropdown: {
		markup:
			'<div class="dropdown"><button type="button" class="btn dropdown-toggle" data-subject>Route</button></div>',
		caret: '::after',
	},
	dropup: {
		markup:
			'<div class="dropup"><button type="button" class="btn dropdown-toggle" data-subject>Route</button></div>',
		caret: '::after',
	},
	dropend: {
		markup:
			'<div class="dropend"><button type="button" class="btn dropdown-toggle" data-subject>Route</button></div>',
		caret: '::after',
	},
	dropstart: {
		markup:
			'<div class="dropstart"><button type="button" class="btn dropdown-toggle" data-subject>Route</button></div>',
		caret: '::before',
	},
	nav: {
		markup:
			'<ul class="nav"><li class="nav-item dropdown"><a class="nav-link dropdown-toggle" href="#route" data-subject>Route</a></li></ul>',
		caret: '::after',
	},
	submenu: {
		markup:
			'<div class="dropend"><button type="button" class="dropdown-item dropdown-toggle" data-subject>Route</button></div>',
		caret: '::after',
	},
	split: {
		markup:
			'<div class="btn-group"><button type="button" class="btn dropdown-toggle dropdown-toggle-split" data-subject><span class="visually-hidden">Open</span></button></div>',
		caret: '::after',
	},
	empty: {
		markup:
			'<div class="dropdown"><button type="button" class="btn dropdown-toggle" aria-label="Open" data-subject></button></div>',
		caret: '::after',
	},
})

/**
 * Reads the space a control keeps between its text and its caret's box.
 * @param control - The control that draws the caret.
 * @param caret - The pseudo-element that draws it: `::before` stands before the text and `::after` after it.
 * @returns The caret's margin toward the text, with the control's own gap where the control is a flex row, in pixels.
 */
export function measureCaretSpace(control: Element, caret: '::before' | '::after'): number {
	const mirrored = control.matches(':dir(rtl)')
	const toward = (caret === '::after') === mirrored ? 'marginRight' : 'marginLeft'
	const own = getComputedStyle(control)
	const row = /flex$/u.test(own.display) && caret === '::after'
	// A flex row gives the marker the free space, so its margin is no fixed space.
	return Number.parseFloat(row ? own.columnGap : getComputedStyle(control, caret)[toward])
}

/**
 * Reads how far the ink of a two-stroke chevron stands from the middle of its box, sideways.
 * @param control - The control that draws the chevron.
 * @param caret - The pseudo-element that draws it.
 * @returns The distance in pixels, 0 for a chevron whose ink is centered.
 */
export function measureCaretOffset(control: Element, caret: '::before' | '::after'): number {
	const style = getComputedStyle(control, caret)
	const half = Number.parseFloat(style.width) / 2
	const turn = new DOMMatrix(style.transform)
	// The strokes run along the bottom and the right edge, so three corners bound the ink.
	const reach = [
		[-half, half],
		[half, half],
		[half, -half],
	].map(([x = 0, y = 0]) => turn.a * x + turn.c * y + turn.e)
	return Math.abs(Math.min(...reach) + Math.max(...reach)) / 2
}

/** Maps each state of a control in a group to its markup, for the pixel proofs of a shared edge. */
export const CONTRAST_EDGE_STATES = Object.freeze({
	enabled: '<button type="button" class="btn btn-body">Aa</button>',
	pressed: '<button type="button" class="btn btn-body active" aria-pressed="true">Aa</button>',
	disabled: '<button type="button" class="btn btn-body" disabled>Aa</button>',
	locked: '<a class="btn btn-body disabled" role="button">Aa</a>',
	held: '<button type="button" class="btn btn-body active" aria-disabled="true">Aa</button>',
	busy: '<button type="button" class="btn btn-body" aria-busy="true">Aa</button>',
	toggle:
		'<input type="checkbox" class="btn-check" id="edge-toggle" disabled><label class="btn btn-body" for="edge-toggle">Aa</label>',
	chosen:
		'<input type="checkbox" class="btn-check" id="edge-chosen" checked disabled><label class="btn btn-body" for="edge-chosen">Aa</label>',
	nested:
		'<div class="btn-group"><button type="button" class="btn btn-body" disabled>Aa</button></div>',
	nestedEnabled:
		'<div class="btn-group"><button type="button" class="btn btn-body">Aa</button></div>',
	field: '<input class="form-control" aria-label="Count" value="4">',
	fieldOff: '<input class="form-control" aria-label="Count" value="4" disabled>',
	select: '<select class="form-select" aria-label="Unit"><option>EUR</option></select>',
	selectOff: '<select class="form-select" aria-label="Unit" disabled><option>EUR</option></select>',
	tags: '<div class="form-control tags"><input class="tags-input" aria-label="Names"></div>',
	tagsOff:
		'<div class="form-control tags"><input class="tags-input" aria-label="Names" disabled></div>',
	float:
		'<div class="form-floating"><input class="form-control" placeholder="Count" value="4"><label>Count</label></div>',
	floatOff:
		'<div class="form-floating"><input class="form-control" placeholder="Count" value="4" disabled><label>Count</label></div>',
	addon:
		'<div class="input-group-text"><input class="form-check-input mt-0" type="checkbox" aria-label="Lock"></div>',
	addonOff:
		'<div class="input-group-text"><input class="form-check-input mt-0" type="checkbox" aria-label="Lock" disabled></div>',
})

/** Names a state of `CONTRAST_EDGE_STATES`. */
export type ContrastEdgeState = keyof typeof CONTRAST_EDGE_STATES

/** Carries two controls that share an edge in a group, and the place of the enabled one. */
export interface ContrastEdgeRow {
	readonly group: 'btn-group' | 'btn-group-vertical' | 'input-group'
	readonly controls: readonly [ContrastEdgeState, ContrastEdgeState]
	readonly enabled: 0 | 1
}

/** Lists each pair of a group that a selector or a paint order of its own serves, on both sides. */
export const CONTRAST_EDGE_ROWS: readonly ContrastEdgeRow[] = Object.freeze(
	[
		...(['btn-group', 'btn-group-vertical'] as const).flatMap((group) => [
			...(['enabled', 'pressed'] as const).flatMap((enabled) =>
				(['disabled', 'locked', 'held', 'busy', 'toggle', 'chosen', 'nested'] as const).map(
					(disabled) => ({ group, enabled, disabled }),
				),
			),
			{ group, enabled: 'nestedEnabled' as const, disabled: 'disabled' as const },
		]),
		...(['enabled', 'field', 'addon', 'float'] as const).flatMap((enabled) =>
			(['disabled', 'held', 'nested', 'fieldOff', 'tagsOff', 'floatOff', 'addonOff'] as const).map(
				(disabled) => ({ group: 'input-group' as const, enabled, disabled }),
			),
		),
		{ group: 'input-group' as const, enabled: 'addon' as const, disabled: 'selectOff' as const },
	].flatMap(({ group, enabled, disabled }): ContrastEdgeRow[] => [
		{ group, controls: [enabled, disabled], enabled: 0 },
		{ group, controls: [disabled, enabled], enabled: 1 },
	]),
)

/** Pairs each disabled state of `CONTRAST_EDGE_STATES` with the same control enabled. */
export const CONTRAST_EDGE_TWINS = Object.freeze([
	['disabled', 'enabled'],
	['locked', 'enabled'],
	['held', 'pressed'],
	['busy', 'enabled'],
	['toggle', 'enabled'],
	['chosen', 'pressed'],
	['fieldOff', 'field'],
	['selectOff', 'select'],
	['tagsOff', 'tags'],
	['floatOff', 'float'],
	['addonOff', 'addon'],
] as const)
