import type { Departure } from './setup.js'
import { requireValue } from '@orkestrel/test'
import { collectSelectorClasses, matchesBootstrapRoot } from './setup.js'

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
