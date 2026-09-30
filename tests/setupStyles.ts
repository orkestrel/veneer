import { requireValue } from '@orkestrel/test'

/** Carries one CSSOM rule with the layer and the condition text of its ancestors. */
export interface SheetEntry {
	readonly rule: CSSRule
	readonly context: string
	readonly layer: string | undefined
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
 * @returns Rules paired with their ancestor context; an empty layer name denotes an anonymous layer.
 * @example
 * ```ts
 * scanSheetRules(new CSSStyleSheet()) // []
 * ```
 */
export function scanSheetRules(sheet: CSSStyleSheet): readonly SheetEntry[] {
	const pending: SheetEntry[] = Array.from(sheet.cssRules, (rule) => ({
		rule,
		context: '',
		layer: undefined,
	})).reverse()
	const entries: SheetEntry[] = []
	while (pending.length > 0) {
		const entry = requireValue(pending.pop())
		entries.push(entry)
		const { rule } = entry
		if (!(rule instanceof CSSGroupingRule)) continue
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
				? [entry.context, rule.conditionText].filter(Boolean).join(' and ')
				: entry.context
		for (const child of Array.from(rule.cssRules).reverse()) {
			pending.push({ rule: child, context, layer })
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
