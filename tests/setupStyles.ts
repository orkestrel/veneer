import type { Departure } from './setup.js'
import { requireValue } from '@orkestrel/test'
import { matchesColor, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { page } from 'vitest/browser'
import { collectLeaves, collectSelectorClasses, matchesBootstrapRoot } from './setup.js'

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
	'month',
	'week',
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
 * @returns Unique decoded names sorted by code unit, excluding animation frames.
 * @throws Thrown when a selector falls outside the bounded selector projection.
 * @example
 * ```ts
 * collectSheetClasses(new CSSStyleSheet()) // []
 * ```
 */
export function collectSheetClasses(sheet: CSSStyleSheet): readonly string[] {
	const names = new Set<string>()
	const pending: CSSRule[] = Array.from(sheet.cssRules)
	while (pending.length > 0) {
		const rule = requireValue(pending.pop())
		if (rule instanceof CSSStyleRule) {
			for (const name of collectSelectorClasses(rule.selectorText)) names.add(name)
			pending.push(...Array.from(rule.cssRules))
		} else if (rule instanceof CSSGroupingRule) pending.push(...Array.from(rule.cssRules))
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
	const pending: CSSRule[] = Array.from(sheet.cssRules).reverse()
	const names = new Set<string>()
	let found = false
	while (pending.length > 0) {
		const rule = requireValue(pending.pop())
		if (rule instanceof CSSLayerBlockRule && rule.name === 'bootstrap') {
			for (const child of Array.from(rule.cssRules).reverse()) {
				if (child instanceof CSSStyleRule) pending.push(child)
			}
		} else if (rule instanceof CSSStyleRule && matchesBootstrapRoot(rule.selectorText)) {
			found = true
			for (const property of rule.style) if (property.startsWith('--')) names.add(property)
		}
	}
	if (!found) throw new Error('The sheet has no top-level Bootstrap root rule')
	return [...names].sort()
}

/** Carries one CSSOM rule with the layer and the condition text of its ancestors. */
export interface SheetEntry {
	readonly rule: CSSRule
	readonly context: string
	readonly layer: string | undefined
	/** Carries the style rule's `selectorText`, the enclosing style rule's selector for a `CSSNestedDeclarations` entry, or `undefined` for a rule with no selector. */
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
 * Adopts CSS text into the document with an idempotent release operation.
 * @param text - The compiled sheet text.
 * @returns The adopted sheet and its release operation.
 * @example
 * ```ts
 * const adopted = adoptSheet('.sample { color: red }')
 * adopted.release()
 * ```
 */
export function adoptSheet(text: string): { readonly sheet: CSSStyleSheet; release(): void } {
	const sheet = new CSSStyleSheet()
	sheet.replaceSync(text)
	document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
	return {
		sheet,
		release() {
			document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
				(candidate) => candidate !== sheet,
			)
		},
	}
}

/**
 * Scans CSSOM rules in source order with their enclosing layer and conditions.
 * @param sheet - The parsed sheet.
 * @returns Rules paired with their ancestor context and selector; an empty layer name denotes an anonymous layer.
 * @remarks Descends through grouping and style rules in source order. Nested declarations retain the enclosing style selector, conditions, and layer.
 * Omits style rules nested inside another style rule, directly or through grouping rules, and all their descendants: no reader resolves their relative selectors.
 * @example
 * ```ts
 * scanSheetRules(new CSSStyleSheet()) // []
 * ```
 */
export function scanSheetRules(sheet: CSSStyleSheet): readonly SheetEntry[] {
	const pending: Array<Omit<SheetEntry, 'selector'> & { readonly enclosing: string | undefined }> =
		Array.from(sheet.cssRules, (rule) => ({
			rule,
			context: '',
			layer: undefined,
			enclosing: undefined,
		})).reverse()
	const entries: SheetEntry[] = []
	while (pending.length > 0) {
		const entry = requireValue(pending.pop())
		const { rule } = entry
		if (rule instanceof CSSStyleRule && entry.enclosing !== undefined) continue
		const selector = rule instanceof CSSStyleRule ? rule.selectorText : entry.enclosing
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
			pending.push({ rule: child, context, layer, enclosing: selector })
		}
	}
	return entries
}

/**
 * Reads layer statements and blocks in declaration order, including repeated names.
 * @param sheet - The parsed sheet.
 * @returns Qualified names of declared layers.
 * @example
 * ```ts
 * readLayerNames(new CSSStyleSheet()) // []
 * ```
 */
export function readLayerNames(sheet: CSSStyleSheet): readonly string[] {
	const names: string[] = []
	for (const { rule, layer } of scanSheetRules(sheet)) {
		const declared =
			rule instanceof CSSLayerStatementRule
				? rule.nameList
				: rule instanceof CSSLayerBlockRule
					? [rule.name]
					: []
		for (const name of declared) names.push(layer === undefined ? name : `${layer}.${name}`)
	}
	return names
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
	const pending: Array<{ rule: CSSRule; layer: string | undefined }> = Array.from(
		sheet.cssRules,
		(rule) => ({ rule, layer: undefined }),
	)
	while (pending.length > 0) {
		const { rule, layer } = requireValue(pending.pop())
		if (rule instanceof CSSStyleRule) {
			const names = layers.get(layer) ?? new Set<string>()
			for (const name of collectSelectorClasses(rule.selectorText)) names.add(name)
			layers.set(layer, names)
		}
		if (rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule) {
			const nested =
				rule instanceof CSSLayerBlockRule
					? layer === undefined
						? rule.name
						: `${layer}.${rule.name}`
					: layer
			pending.push(...Array.from(rule.cssRules, (child) => ({ rule: child, layer: nested })))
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
export interface DragItemReading {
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
export function readDragItem(item: Element): DragItemReading {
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
		.map((name) => `<th scope="col"><button type="button" class="${button}">${name}</button></th>`)
		.join('')
	return `<div data-bs-theme="${theme}"><table class="${table.base}" data-vn-table><caption>Dispatch table</caption><thead><tr>${headers}<th scope="col">Destination</th></tr></thead><tbody><tr><td>Bay</td><td>Air</td><td>9</td><td>Oslo</td></tr><tr><td>Pier</td><td>Sea</td><td></td><td>Bergen</td></tr></tbody></table></div>`
}

/** Carries the sort mark a header button draws on its `::after` pseudo-element. */
export interface SortMarkReading {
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
export function readSortMark(button: Element): SortMarkReading {
	const widths = DRAG_EDGES.map((edge) => readStyle(button, `border-${edge}-width`, '::after'))
	const drawn = DRAG_EDGES.filter((_, index) => Number.parseFloat(requireValue(widths[index])) > 0)
	const color = readStyle(button, 'color')
	const reading = {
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
	if (drawn.length !== 2 || x === 0 || y === 0) return { ...reading, vertex: undefined }
	const { a, b, c, d } = new DOMMatrixReadOnly(readStyle(button, 'transform', '::after'))
	const across = a * x + c * y
	const down = b * x + d * y
	if (Math.abs(down) === Math.abs(across)) return { ...reading, vertex: undefined }
	if (Math.abs(down) > Math.abs(across)) return { ...reading, vertex: down < 0 ? 'up' : 'down' }
	return { ...reading, vertex: across > 0 ? 'right' : 'left' }
}
