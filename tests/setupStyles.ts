import type {
	Departure,
	ClassReading,
	ClassRelationship,
	IncompatibleRow,
	TokenPairing,
	TokenRecord,
} from './setup.js'
import type { SelectorReading } from './types.js'
import type { CDPSender } from './setupBrowser.js'
import { requireValue } from '@orkestrel/test'
import { readContrast } from '@orkestrel/test/browser'
import { cdp } from 'vitest/browser'
import { isCDPSender, readCDPField } from './setupBrowser.js'
import {
	collectSelectorClasses,
	matchesBootstrapRoot,
	collectTokenColors,
	readTokenChannels,
} from './setup.js'

/**
 * Builds an independent Bootstrap oracle by changing only recorded declaration values and conditions.
 * @param css - Bootstrap alone, before curation or withholding.
 * @param record - The guarded token table.
 * @param phase - The cumulative color, scale, or breakpoint substitution phase.
 * @returns The substituted Bootstrap sheet, preserving its rule structure.
 * @example
 * mapTokenSheet('', record, 'color') // ''
 */
export function mapTokenSheet(
	css: string,
	record: TokenRecord,
	phase: 'color' | 'scale' | 'band',
): string {
	const sheet = new CSSStyleSheet()
	sheet.replaceSync(css)
	const selected = { ...record, scale: phase === 'color' ? [] : record.scale }
	for (const { rule, context } of scanSheetRules(sheet)) {
		if (rule instanceof CSSStyleRule) {
			for (const property of Array.from(rule.style)) {
				const value = rule.style.getPropertyValue(property)
				const mapped = requireValue(
					substituteTokens(
						[{ selector: rule.selectorText, context, property, value }],
						selected,
					)[0],
				)
				if (mapped.value !== value)
					rule.style.setProperty(property, mapped.value, rule.style.getPropertyPriority(property))
			}
		}
	}
	if (phase === 'band') {
		for (const { rule } of scanSheetRules(sheet)) {
			if (!(rule instanceof CSSMediaRule)) continue
			const rfs = Array.from(rule.cssRules).every(
				(child) =>
					child instanceof CSSStyleRule &&
					Array.from(child.style).every((property) => property === 'font-size'),
			)
			if (rfs && rule.conditionText === '(min-width: 1200px)') continue
			rule.media.mediaText = rule.conditionText.replace(
				/\b\d+(?:\.\d+)?px\b/gu,
				(literal) =>
					record.scale.find((row) => row.role.startsWith('breakpoint-') && row.literal === literal)
						?.value ?? literal,
			)
		}
	}
	return Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
}

/**
 * Substitutes each lifted CSSOM occurrence once through the color and role maps.
 * @param rows - The lifted declaration sequence before structural rewrites.
 * @param record - The guarded token record.
 * @returns Mapped declarations in unchanged encounter order.
 * @throws Thrown when a color occurrence has no record row.
 * @example
 * substituteTokens([], record) // []
 */
export function substituteTokens(
	rows: readonly SheetOccurrence[],
	record: TokenRecord,
): readonly SheetOccurrence[] {
	return rows.map((row) => {
		const declaration = row.property + ': ' + row.value + ';'
		let value = ''
		let position = row.property.length + 2
		for (const occurrence of collectTokenColors(declaration)) {
			const context =
				row.selector.replace(/["'\s]/gu, '') === '[data-bs-theme=dark]' &&
				/^--bs-(body-color|secondary-color|tertiary-color)(-rgb)?$/u.test(row.property) &&
				occurrence.lifted === '#dee2e6'
					? 'dark'
					: undefined
			const color = requireValue(
				record.palette.find(
					(entry) => entry.lifted === occurrence.lifted && entry.context === context,
				),
				'Unrecorded token: ' + occurrence.literal,
			)
			const replacement =
				color.light === occurrence.lifted
					? occurrence.literal
					: occurrence.literal.startsWith('%23')
						? '%23' + color.light.slice(1)
						: occurrence.literal.startsWith('#')
							? color.light
							: readTokenChannels(color.light).join(', ')
			value += declaration.slice(position, occurrence.offset) + replacement
			position = occurrence.offset + occurrence.literal.length
		}
		value += declaration.slice(position, -1)
		const scale = record.scale.find(
			(entry) =>
				(entry.role.startsWith('spacer-') &&
					row.value === entry.literal &&
					row.selector.split(',').every((selector) => {
						const match =
							/^\.(m[xytsbe]?|p[xytsbe]?|gap|row-gap|column-gap)(?:-(?:sm|md|lg|xl|xxl))?-([345])$/u.exec(
								selector.trim(),
							)
						if (!match || entry.role !== 'spacer-' + match[2]) return false
						const family = requireValue(match[1])
						return family.startsWith('m')
							? /^margin(?:-(?:top|right|bottom|left))?$/u.test(row.property)
							: family.startsWith('p')
								? /^padding(?:-(?:top|right|bottom|left))?$/u.test(row.property)
								: family === 'gap'
									? ['gap', 'row-gap', 'column-gap'].includes(row.property)
									: family === row.property
					})) ||
				row.property ===
					'--bs-' +
						entry.role.replace(/^shadow/u, 'box-shadow').replace(/^radius/u, 'border-radius') ||
				(entry.role.startsWith('container-') &&
					row.property === 'max-width' &&
					row.selector
						.split(',')
						.every((selector) =>
							[
								'.container',
								'.container-sm',
								'.container-md',
								'.container-lg',
								'.container-xl',
								'.container-xxl',
							].includes(selector.trim()),
						) &&
					row.value === entry.literal),
		)
		if (scale) value = scale.value
		if (value !== row.value) {
			const style = document.createElement('span').style
			style.setProperty(row.property, value)
			value = style.getPropertyValue(row.property)
		}
		const rfs = row.property === 'font-size' && row.context === '@media (min-width: 1200px)'
		const context = rfs
			? row.context
			: row.context.replace(/\b\d+(?:\.\d+)?px\b/gu, (literal) => {
					const mapped = record.scale.find(
						(entry) => entry.role.startsWith('breakpoint-') && entry.literal === literal,
					)?.value
					if (!mapped) return literal
					const normalized = new CSSStyleSheet()
					normalized.replaceSync(`@media (width: ${mapped}) {}`)
					const rule = normalized.cssRules[0]
					if (!(rule instanceof CSSMediaRule)) throw new Error('Invalid mapped condition')
					return rule.conditionText.slice('(width: '.length, -1)
				})
		return { ...row, value, context }
	})
}

/** Carries the resolved colors and contrast ratio of a declared token pairing. */
export interface TokenContrast {
	readonly id: string
	readonly foreground: string
	readonly background: string
	readonly ratio: number
}

/**
 * Reads declared token pairings in an isolated document under one sheet.
 * @param css - The complete sheet adopted alone.
 * @param rows - The foreground and background declaration addresses.
 * @returns Chromium's resolved colors with their composited contrast ratios.
 * @example
 * readTokenContrasts('', []) // []
 */
export function readTokenContrasts(
	css: string,
	rows: readonly TokenPairing[],
): readonly TokenContrast[] {
	const frame = createPreflightFrame(css)
	try {
		const view = requireValue(frame.document.defaultView)
		const pending = Array.from(requireValue(frame.document.adoptedStyleSheets[0]).cssRules)
		const declarations = new Map<string, CSSStyleDeclaration>()
		while (pending.length > 0) {
			const rule = requireValue(pending.shift())
			if (rule instanceof view.CSSGroupingRule) pending.unshift(...Array.from(rule.cssRules))
			if (rule instanceof view.CSSStyleRule) {
				const key = rule.selectorText.replace(/["'\s]/gu, '')
				const merged = declarations.get(key) ?? frame.document.createElement('span').style
				merged.cssText += ';' + rule.style.cssText
				declarations.set(key, merged)
			}
		}
		return rows.map((row) => {
			frame.document.documentElement.setAttribute('data-bs-theme', row.mode)
			const colors = [row.fg, row.bg].map((address) => {
				const selector = requireValue(address[0])
				const property = requireValue(address[1])
				const carrier = frame.document.createElement('div')
				carrier.className = [...selector.matchAll(/\.([\w-]+)/gu)]
					.map((match) => match[1])
					.join(' ')
				frame.document.body.append(carrier)
				const witness = frame.document.createElement('span')
				carrier.append(witness)
				const declaration = declarations
					.get(selector.replace(/["'\s]/gu, ''))
					?.getPropertyValue(property)
				if (!declaration) throw new Error('Missing token pairing: ' + row.id)
				witness.style.color = declaration
				const value = view.getComputedStyle(witness).color
				carrier.remove()
				return value
			})
			const foreground = requireValue(colors[0])
			const background = requireValue(colors[1])
			const witness = frame.document.createElement('span')
			witness.style.cssText = `color:${foreground};background:${background}`
			witness.textContent = row.id
			frame.document.body.append(witness)
			const ratio = readContrast(witness)
			witness.remove()
			return { id: row.id, foreground, background, ratio }
		})
	} finally {
		frame.release()
	}
}

/**
 * Maps logical longhands to physical twins under horizontal-tb and ltr.
 * @remarks Consumers reading another direction must reverse inline sides; vertical writing modes are outside the showcase contract.
 * @example
 * ```ts
 * PHYSICAL_LONGHANDS['border-start-end-radius'] // 'border-top-right-radius'
 * ```
 */
export const PHYSICAL_LONGHANDS: Readonly<Record<string, string>> = Object.freeze({
	'overflow-block': 'overflow-y',
	'overflow-inline': 'overflow-x',
	'block-size': 'height',
	'inline-size': 'width',
	'min-block-size': 'min-height',
	'max-block-size': 'max-height',
	'min-inline-size': 'min-width',
	'max-inline-size': 'max-width',
	'inset-block-start': 'top',
	'inset-block-end': 'bottom',
	'inset-inline-start': 'left',
	'inset-inline-end': 'right',
	'margin-block-start': 'margin-top',
	'margin-block-end': 'margin-bottom',
	'margin-inline-start': 'margin-left',
	'margin-inline-end': 'margin-right',
	'padding-block-start': 'padding-top',
	'padding-block-end': 'padding-bottom',
	'padding-inline-start': 'padding-left',
	'padding-inline-end': 'padding-right',
	'border-block-start-color': 'border-top-color',
	'border-block-end-color': 'border-bottom-color',
	'border-inline-start-color': 'border-left-color',
	'border-inline-end-color': 'border-right-color',
	'border-block-start-style': 'border-top-style',
	'border-block-end-style': 'border-bottom-style',
	'border-inline-start-style': 'border-left-style',
	'border-inline-end-style': 'border-right-style',
	'border-block-start-width': 'border-top-width',
	'border-block-end-width': 'border-bottom-width',
	'border-inline-start-width': 'border-left-width',
	'border-inline-end-width': 'border-right-width',
	'border-start-start-radius': 'border-top-left-radius',
	'border-start-end-radius': 'border-top-right-radius',
	'border-end-start-radius': 'border-bottom-left-radius',
	'border-end-end-radius': 'border-bottom-right-radius',
})

/**
 * Reads each selector list's specificities through Chromium's native selector parser.
 * Disables the CDP DOM and CSS domains after the reading.
 * @param selectors - CSSOM selector lists in the order to read.
 * @param sender - The protocol command sender. Default: the Chromium session's own send method.
 * @returns Each list's individual selectors and specificity tuples in browser order.
 * @throws Thrown when Chromium rejects a selector, omits a required protocol field, or refuses a reset or disable. A body error takes precedence over cleanup errors; otherwise the first cleanup error propagates after both disables are attempted.
 * @example
 * ```ts
 * await readSpecificities([':where(.table) tr']) // [[{ selector: ':where(.table) tr', specificity: [0, 0, 1] }]]
 * ```
 */
export async function readSpecificities(
	selectors: readonly string[],
	sender?: CDPSender['send'],
): Promise<ReadonlyArray<readonly SelectorReading[]>> {
	if (selectors.length === 0) return []
	const session: unknown = cdp()
	if (!isCDPSender(session)) throw new Error('Specificity reader requires Chromium')
	const send = sender ?? session.send.bind(session)
	let sheet: string | undefined
	const failures: unknown[] = []
	const readings: SelectorReading[][] = []
	try {
		await send('DOM.enable')
		await send('CSS.enable')
		const frames = await send('Page.getFrameTree')
		const frameId = readCDPField(frames, ['frameTree', 'frame', 'id'])
		if (typeof frameId !== 'string') throw new Error('Missing Chromium frame')
		const created = await send('CSS.createStyleSheet', { frameId, force: true })
		const styleSheetId = readCDPField(created, ['styleSheetId'])
		if (typeof styleSheetId !== 'string') throw new Error('Missing Chromium stylesheet')
		sheet = styleSheetId
		for (const selector of selectors) {
			const reply = await send('CSS.addRule', {
				styleSheetId,
				ruleText: `${selector} {}`,
				location: { startLine: 0, startColumn: 0, endLine: 0, endColumn: 0 },
			})
			const entries = readCDPField(reply, ['rule', 'selectorList', 'selectors'])
			if (!Array.isArray(entries) || entries.length === 0)
				throw new Error('Missing Chromium selectors')
			readings.push(
				entries.map((entry: unknown) => {
					const text = readCDPField(entry, ['text'])
					const a = readCDPField(entry, ['specificity', 'a'])
					const b = readCDPField(entry, ['specificity', 'b'])
					const c = readCDPField(entry, ['specificity', 'c'])
					if (
						typeof text !== 'string' ||
						typeof a !== 'number' ||
						typeof b !== 'number' ||
						typeof c !== 'number'
					)
						throw new Error('Missing Chromium specificity')
					return { selector: text, specificity: [a, b, c] }
				}),
			)
		}
	} catch (error) {
		failures.push(error)
	} finally {
		if (sheet !== undefined) {
			try {
				await send('CSS.setStyleSheetText', { styleSheetId: sheet, text: '' })
			} catch (error) {
				failures.push(error)
			}
		}
		for (const domain of ['CSS', 'DOM']) {
			try {
				await send(`${domain}.disable`)
			} catch (error) {
				failures.push(error)
			}
		}
	}
	if (failures.length > 0) throw failures[0]
	return readings
}

/**
 * Projects a reboot rule ending in an exact tag into a component root.
 * @param selector - The bounded reboot selector text.
 * @param root - The component class name.
 * @param tag - The exact final tag compound.
 * @returns The scoped selector, or undefined when the rule does not name that compound.
 * @example
 * ```ts
 * scopeSelector('thead, tbody, td', 'table', 'td') // ':where(.table) td'
 * ```
 */
export function scopeSelector(selector: string, root: string, tag: string): string | undefined {
	if (!/^[a-z][a-z0-9-]*$/u.test(tag) || !/^[a-z][a-z0-9-]*$/u.test(root))
		throw new Error('Invalid scoped root or tag')
	return new RegExp(`(?:^|[\\s>+~,])${tag}\\s*(?:,|$)`, 'u').test(selector)
		? `:where(.${root}) ${tag}`
		: undefined
}

/**
 * Restricts each reboot selector's final compound to curated classes while keeping class compounds.
 * @param selector - The reboot selector text.
 * @param classes - The curated class names.
 * @returns The restricted selector, or undefined when no satisfiable compound remains.
 * @remarks This bounded projection preserves combinators and places the restriction before pseudo-elements.
 * @example
 * ```ts
 * restrictSelector('ol ul, .h1', ['card-text']) // 'ol ul:where(.card-text), .h1'
 * ```
 */
export function restrictSelector(selector: string, classes: readonly string[]): string | undefined {
	const output: string[] = []
	let start = 0
	let compound = 0
	let depth = 0
	let quote = ''
	let classed = false
	for (let index = 0; index <= selector.length; index += 1) {
		const character = selector[index] ?? ','
		if (character === '\\') {
			index += 1
			continue
		}
		if (quote !== '') {
			if (character === quote) quote = ''
			continue
		}
		if (character === '"' || character === "'") {
			quote = character
			continue
		}
		if (character === '(' || character === '[') depth += 1
		if (character === ')' || character === ']') depth -= 1
		if (depth !== 0) continue
		if (character === ',') {
			const last = selector.slice(compound, index).trim()
			const whole = selector.slice(start, index).trim()
			if (last !== '' && !last.includes(':not([class])')) {
				if (classed) output.push(whole)
				else if (classes.length > 0) {
					const pseudo = last.indexOf('::')
					const boundary = pseudo < 0 ? last.length : pseudo
					output.push(
						selector.slice(start, compound).trimStart() +
							last.slice(0, boundary) +
							`:where(${classes.map((name) => `.${name}`).join(', ')})` +
							last.slice(boundary),
					)
				}
			}
			start = index + 1
			compound = start
			classed = false
		} else if (/\s|[>+~]/u.test(character)) {
			compound = index + 1
			classed = false
		} else if (character === '.') classed = true
	}
	return output.length > 0 ? output.join(', ') : undefined
}

/**
 * Checks whether a rule's media and supports ancestors apply on the element's host.
 * @param rule - The declaration rule.
 * @param element - The live carrier.
 * @returns True if every condition applies; false otherwise.
 * @example
 * ```ts
 * matchesConditions(new CSSStyleSheet().cssRules[0], document.body) // true
 * ```
 */
export function matchesConditions(rule: CSSRule | undefined, element: Element): boolean {
	for (
		let ancestor = rule?.parentRule;
		ancestor !== null && ancestor !== undefined;
		ancestor = ancestor.parentRule
	) {
		if (
			ancestor instanceof CSSMediaRule &&
			!element.ownerDocument.defaultView?.matchMedia(ancestor.conditionText).matches
		)
			return false
		if (ancestor instanceof CSSSupportsRule && !CSS.supports(ancestor.conditionText)) return false
	}
	return true
}

/**
 * Lists inherited longhands enumerated by Chromium 141's computed style.
 * @remarks Source: see {@link https://raw.githubusercontent.com/chromium/chromium/141.0.7390.37/third_party/blink/renderer/core/css/css_properties.json5 | Chromium 141.0.7390.37 property metadata}.
 * Includes computable longhand rows marked `inherited` behind no experimental flag,
 * intersected with the `getComputedStyle` enumeration.
 */
export const INHERITED_LONGHANDS: ReadonlySet<string> = Object.freeze(
	new Set([
		'-webkit-border-horizontal-spacing',
		'-webkit-border-vertical-spacing',
		'-webkit-font-smoothing',
		'-webkit-locale',
		'-webkit-rtl-ordering',
		'-webkit-tap-highlight-color',
		'-webkit-text-combine',
		'-webkit-text-decorations-in-effect',
		'-webkit-text-fill-color',
		'-webkit-text-orientation',
		'-webkit-text-security',
		'-webkit-text-stroke-color',
		'-webkit-text-stroke-width',
		'-webkit-user-modify',
		'-webkit-writing-mode',
		'accent-color',
		'border-collapse',
		'caption-side',
		'caret-animation',
		'caret-color',
		'clip-rule',
		'color',
		'color-interpolation',
		'color-interpolation-filters',
		'color-rendering',
		'cursor',
		'direction',
		'dominant-baseline',
		'dynamic-range-limit',
		'empty-cells',
		'fill',
		'fill-opacity',
		'fill-rule',
		'font-family',
		'font-kerning',
		'font-optical-sizing',
		'font-palette',
		'font-size',
		'font-size-adjust',
		'font-stretch',
		'font-style',
		'font-synthesis-small-caps',
		'font-synthesis-style',
		'font-synthesis-weight',
		'font-variant-alternates',
		'font-variant-caps',
		'font-variant-east-asian',
		'font-variant-emoji',
		'font-variant-ligatures',
		'font-variant-numeric',
		'font-variant-position',
		'font-weight',
		'hyphenate-character',
		'hyphenate-limit-chars',
		'hyphens',
		'image-orientation',
		'image-rendering',
		'interactivity',
		'interpolate-size',
		'letter-spacing',
		'line-break',
		'line-height',
		'list-style-image',
		'list-style-position',
		'list-style-type',
		'marker-end',
		'marker-mid',
		'marker-start',
		'math-depth',
		'math-shift',
		'math-style',
		'orphans',
		'overflow-wrap',
		'paint-order',
		'pointer-events',
		'print-color-adjust',
		'ruby-align',
		'ruby-position',
		'scrollbar-color',
		'shape-rendering',
		'speak',
		'stroke',
		'stroke-dasharray',
		'stroke-dashoffset',
		'stroke-linecap',
		'stroke-linejoin',
		'stroke-miterlimit',
		'stroke-opacity',
		'stroke-width',
		'tab-size',
		'text-align',
		'text-align-last',
		'text-anchor',
		'text-autospace',
		'text-box-edge',
		'text-decoration-skip-ink',
		'text-emphasis-color',
		'text-emphasis-position',
		'text-emphasis-style',
		'text-indent',
		'text-rendering',
		'text-shadow',
		'text-size-adjust',
		'text-spacing-trim',
		'text-transform',
		'text-underline-position',
		'text-wrap-mode',
		'text-wrap-style',
		'user-select',
		'visibility',
		'white-space-collapse',
		'widows',
		'word-break',
		'word-spacing',
		'writing-mode',
	]),
)

/**
 * Attributes a departing longhand to a placement write or a declared stylesheet candidate.
 * @param element - The live departing element.
 * @param property - The departing longhand.
 * @param options - The recipe, lifted sheet, eligible names, and ancestor departures.
 * @returns A winning marked inline placement write, otherwise the first candidate in utility, curated, resolved, preflight, inherited order, or unattributed.
 * @remarks Logical declarations and departures use their physical twins under horizontal-tb and ltr.
 * A matching recipe declaration in the bootstrap layer whose selector carries the curation's `:where()` restriction is curated, including scoped copies and restored declarations.
 * Other matching recipe declarations in bootstrap or outside a layer are resolved: their declarations remain present while computed values move.
 * Stylesheet causes name declared candidates, not cascade winners. Optional rules reuse the caller's scan of the same sheets; rebuild them after a sheet changes.
 * The `inherited` option overrides the inherited-longhand set. Default: `INHERITED_LONGHANDS`.
 * The `coupled` option controls overflow anchoring in the preservation collector for regression controls; this candidate reader does not resolve anchors. Default: `true`.
 * @example
 * ```ts
 * const recipe = new CSSStyleSheet()
 * recipe.replaceSync('@layer bootstrap { body { opacity: .5 } }')
 * attributeDeparture(document.body, 'opacity', { sheets: [recipe], lifted: new CSSStyleSheet(), shared: new Set(), tailwind: [], ancestors: new Map() }) // 'resolved'
 * ```
 */
export function attributeDeparture(
	element: Element,
	property: string,
	options: AttributionOptions,
): DepartureCause {
	const physical = PHYSICAL_LONGHANDS[property] ?? property
	const panel = element.matches('.tooltip-arrow, .popover-arrow') ? element.parentElement : element
	if (
		(element instanceof HTMLElement || element instanceof SVGElement) &&
		panel instanceof HTMLElement &&
		/^--vn-placement-\d+$/u.test(panel.style.getPropertyValue('position-anchor')) &&
		element.style.getPropertyValue(property) !== '' &&
		getComputedStyle(element).getPropertyValue(property) ===
			element.style.getPropertyValue(property) &&
		element.matches(
			'.show[data-popper-placement]:is(.tooltip, .popover, .dropdown-menu), .tooltip.show[data-popper-placement] > .tooltip-arrow, .popover.show[data-popper-placement] > .popover-arrow',
		)
	)
		return 'placement'
	let preflight = false
	let resolved = false
	let curated = false
	for (const sheet of [...options.sheets, options.lifted]) {
		for (const { rule, layer, selector } of options.rules?.get(sheet) ?? scanSheetRules(sheet)) {
			if (
				!(rule instanceof CSSStyleRule || rule instanceof CSSNestedDeclarations) ||
				selector === undefined ||
				!Array.from(rule.style).some((name) => (PHYSICAL_LONGHANDS[name] ?? name) === physical) ||
				!matchesConditions(rule, element)
			)
				continue
			let matches = false
			try {
				matches = element.matches(selector)
			} catch {
				continue
			}
			if (!matches) continue
			const name = selector.slice(1)
			const exact = element.classList.contains(name) && selector === `.${CSS.escape(name)}`
			if (
				exact &&
				((sheet === options.lifted && options.shared.has(name)) ||
					(sheet !== options.lifted &&
						layer === 'utilities' &&
						(options.shared.has(name) || options.tailwind.includes(name))))
			)
				return 'utility'
			if (sheet !== options.lifted && layer === 'base') preflight = true
			if (sheet !== options.lifted && (layer === 'bootstrap' || layer === undefined)) {
				if (layer === 'bootstrap' && selector.includes(':where(')) curated = true
				else resolved = true
			}
		}
	}
	if (curated) return 'curated'
	if (resolved) return 'resolved'
	if (preflight) return 'preflight'
	if ((options.inherited ?? INHERITED_LONGHANDS).has(property)) {
		for (
			let ancestor = element.parentElement;
			ancestor !== null;
			ancestor = ancestor.parentElement
		) {
			if (options.ancestors.get(ancestor)?.has(property)) return 'inherited'
		}
	}
	// Chromium's UA rules give the `tr`, `th`, and `td` elements `vertical-align: inherit`, which reads only the parent.
	if (
		property === 'vertical-align' &&
		element.matches('tr, th, td') &&
		element.parentElement !== null &&
		options.ancestors.get(element.parentElement)?.has(property)
	)
		return 'inherited'
	return 'unattributed'
}

/**
 * Identifies layout-resolved longhands excluded from component departure comparison.
 * @param property - The computed property name.
 * @returns True if the property describes resolved geometry; false otherwise.
 * @example
 * ```ts
 * matchesLayoutDeparture('width') // true
 * ```
 */
export function matchesLayoutDeparture(property: string): boolean {
	return /^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|top|right|bottom|left|inset(?:-.+)?|perspective-origin|transform-origin)$/u.test(
		property,
	)
}

/**
 * Identifies a line-height departure beside the same element's font-size departure.
 * @param property - The departing longhand.
 * @param before - The lifted computed values.
 * @param after - The recipe computed values.
 * @returns True if line-height depends on a departing font size; false otherwise.
 * @example
 * ```ts
 * matchesTypographyDeparture('color', new Map(), new Map()) // false
 * ```
 */
export function matchesTypographyDeparture(
	property: string,
	before: ReadonlyMap<string, string>,
	after: ReadonlyMap<string, string>,
): boolean {
	return property === 'line-height' && before.get('font-size') !== after.get('font-size')
}

/**
 * Identifies border-style and list-style departures that paint no visible difference.
 * @param property - The departing longhand.
 * @param before - The lifted computed values.
 * @param after - The recipe computed values.
 * @returns True if both borders have zero width or neither element paints a list marker; false otherwise.
 * @example
 * ```ts
 * matchesInvisibleDeparture('color', new Map(), new Map()) // false
 * ```
 */
export function matchesInvisibleDeparture(
	property: string,
	before: ReadonlyMap<string, string>,
	after: ReadonlyMap<string, string>,
): boolean {
	if (property.startsWith('list-style-'))
		return before.get('display') !== 'list-item' && after.get('display') !== 'list-item'
	return (
		/^border-.+-style$/u.test(property) &&
		before.get(property) === 'none' &&
		after.get(property) === 'solid' &&
		before.get(property.replace(/style$/u, 'width')) === '0px' &&
		after.get(property.replace(/style$/u, 'width')) === '0px'
	)
}

/**
 * Identifies the tab-size exclusion and the text-decoration shorthand.
 * @param property - The computed property name.
 * @returns True if the property is excluded independently of its value; false otherwise.
 * @example
 * ```ts
 * matchesExcludedDeparture('text-decoration-line') // false
 * ```
 */
export function matchesExcludedDeparture(property: string): boolean {
	return property === 'tab-size' || property === 'text-decoration'
}

/**
 * Resolves a dependent color or overflow longhand to its departing anchor.
 * @param property - The departing longhand.
 * @param before - The Bootstrap computed values.
 * @param after - The recipe computed values.
 * @param coupled - If `true`, follow the visible-to-auto half of CSS Overflow 3 coupling; if `false`, keep the overflow longhand for a regression control. A clip-to-hidden coupling reads `unattributed` and fails closed. Default: `true`.
 * @returns The departing anchor when the computed readings follow it; otherwise the original longhand.
 * @example
 * ```ts
 * resolveDepartureAnchor('opacity', new Map(), new Map()) // 'opacity'
 * ```
 */
export function resolveDepartureAnchor(
	property: string,
	before: ReadonlyMap<string, string>,
	after: ReadonlyMap<string, string>,
	coupled = true,
): string {
	// A visible axis computes to auto when its twin scrolls; see {@link https://www.w3.org/TR/css-overflow-3/#overflow-properties | CSS Overflow 3 computed values}.
	if (
		coupled &&
		(property === 'overflow-x' || property === 'overflow-y') &&
		before.get(property) === 'visible' &&
		after.get(property) === 'auto'
	) {
		const twin = property === 'overflow-x' ? 'overflow-y' : 'overflow-x'
		const changed = after.get(twin)
		if (
			changed !== undefined &&
			changed !== 'visible' &&
			changed !== 'clip' &&
			before.get(twin) !== changed
		)
			return twin
	}
	return /^(?:caret-color|column-rule-color|outline-color|text-emphasis-color|text-decoration-color|-webkit-text-fill-color|-webkit-text-stroke-color)$/u.test(
		property,
	) &&
		before.get('color') !== after.get('color') &&
		before.get(property) === before.get('color') &&
		after.get(property) === after.get('color')
		? 'color'
		: property
}

/**
 * Classifies a component departure's bounded exclusion through its resolved anchor.
 * @param property - The departing longhand.
 * @param before - The Bootstrap computed values.
 * @param after - The recipe computed values.
 * @param text - If true, either face renders text; if false, neither face renders text.
 * @returns The exclusion category, or undefined when the departure requires attribution.
 * @example
 * ```ts
 * resolveDepartureExclusion('color', new Map(), new Map(), false) // 'invisible'
 * ```
 */
export function resolveDepartureExclusion(
	property: string,
	before: ReadonlyMap<string, string>,
	after: ReadonlyMap<string, string>,
	text: boolean,
): string | undefined {
	const anchor = resolveDepartureAnchor(property, before, after)
	if (matchesLayoutDeparture(anchor)) return 'layout'
	if (matchesTypographyDeparture(anchor, before, after)) return 'typography'
	if (
		matchesInvisibleDeparture(anchor, before, after) ||
		(/^border-.+-color$/u.test(anchor) &&
			before.get(anchor.replace(/color$/u, 'width')) === '0px' &&
			after.get(anchor.replace(/color$/u, 'width')) === '0px') ||
		(anchor === 'color' && !text)
	)
		return 'invisible'
	if (matchesExcludedDeparture(anchor)) return 'excluded'
	if (anchor === 'position-area') return 'position'
	if (anchor === 'grid-template-columns' || anchor === 'grid-template-rows') return 'grid'
	return undefined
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

/**
 * Names a computed departure’s engine, stylesheet candidate, or anchor cause.
 * The `placement` cause covers a winning inline declaration on an open panel carrying the engine’s
 * position-anchor and placement markers, or its arrow. The write follows the face’s geometry.
 * The `curated` cause names a matching declaration of a bootstrap-layer `:where()` curation rule:
 * a scoped copy, reboot copy, or restore. It does not assert that the declaration won the cascade.
 * The `dependent` cause counts a longhand attributed through another longhand’s anchor.
 */
export type DepartureCause =
	| 'placement'
	| 'utility'
	| 'curated'
	| 'resolved'
	| 'preflight'
	| 'inherited'
	| 'unattributed'
	| 'dependent'

/** Supplies the sheets and ancestor departures used to attribute a longhand. */
export interface AttributionOptions {
	readonly sheets: readonly CSSStyleSheet[]
	readonly lifted: CSSStyleSheet
	readonly shared: ReadonlySet<string>
	readonly tailwind: readonly string[]
	readonly ancestors: ReadonlyMap<Element, ReadonlySet<string>>
	readonly rules?: ReadonlyMap<CSSStyleSheet, readonly SheetEntry[]>
	/** Supplies matches to `collectComponentPreservation`; `attributeDeparture` ignores this field. */
	readonly index?: ReadonlyMap<Element, ReadonlyMap<CSSStyleSheet, readonly SheetEntry[]>>
	readonly inherited?: ReadonlySet<string>
	readonly coupled?: boolean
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
 * @remarks Chromium retains an empty custom property as an empty string, discards unsupported declarations including the `-webkit-sticky` fallback, and collapses overridden duplicates. The Node conformance case `preserves prefixed declarations and keyframes through the token map in shared rules` compares declarations whose property or value carries `-webkit-`, `-moz-`, or `-ms-` in rules shared by selector and context, plus every keyframe block. It covers those prefixed declarations that CSSOM drops or rewrites, not every duplicate or unsupported declaration. Sass hoists important rules out of a layer after the enclosing media block, in separate media blocks in source order; whole-sheet sequences preserve each priority's order despite intervening selectors.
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

/** Carries one declaration without merging neighboring rules. */
export interface SheetDeclarationRow extends SheetOccurrence {
	readonly layer: string | undefined
	readonly priority: string
}

/** Partitions recorded rows by live reproduction and identifies unrecorded movers. */
export interface PreflightPartition {
	readonly reproduced: readonly PreflightRow[]
	readonly skipped: readonly PreflightRow[]
	readonly added: readonly PreflightRow[]
}

/** Lists the bare-element witnesses for the preflight and reboot declaration contract. */
export const PREFLIGHT_WITNESSES: readonly string[] = Object.freeze([
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'p',
	'a',
	'img',
	'svg',
	'ul',
	'button',
	'input',
	'small',
	'table',
	'hr',
	'label',
	'legend',
	'pre',
	'code',
	'kbd',
	'mark',
	'sup',
	'sub',
	'figure',
	'dl',
	'dt',
	'dd',
	'blockquote',
	'body',
])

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
 * Partitions live reset readings while enforcing the portable record boundary.
 * @param recorded - The recorded moved rows.
 * @param live - The live moved rows.
 * @param enumerated - The host's enumerable computed longhand names.
 * @returns Reproduced record rows, permitted skips, and permitted unrecorded movers.
 * @throws Thrown when a supported non-control row differs or an unrecorded mover escapes the permitted elements.
 * @remarks Pseudo-elements, form controls, and unenumerated longhands are skipped on both sides. Unrecorded element movers may also sit on html and table.
 * @example
 * ```ts
 * partitionPreflightRows([], [], []) // { reproduced: [], skipped: [], added: [] }
 * ```
 */
export function partitionPreflightRows(
	recorded: readonly PreflightRow[],
	live: readonly PreflightRow[],
	enumerated: readonly string[],
): PreflightPartition {
	const controls = ['button', 'input', 'select', 'textarea']
	const counterparts = new Map(
		live.map((row) => [`${row.element}\0${row.pseudo ?? ''}\0${row.longhand}`, row]),
	)
	const reproduced: PreflightRow[] = []
	const skipped: PreflightRow[] = []
	for (const row of recorded) {
		const key = `${row.element}\0${row.pseudo ?? ''}\0${row.longhand}`
		const other = counterparts.get(key)
		counterparts.delete(key)
		if (
			row.pseudo?.includes('::') ||
			row.element.includes('::') ||
			!enumerated.includes(row.longhand) ||
			controls.includes(row.element)
		)
			skipped.push(row)
		else if (other?.alone === row.alone && other.preflight === row.preflight) reproduced.push(row)
		else throw new Error(`The portable preflight row differs: ${key}`)
	}
	const added = [...counterparts.values()].filter(
		(row) =>
			!row.pseudo?.includes('::') &&
			!row.element.includes('::') &&
			enumerated.includes(row.longhand),
	)
	if (added.some((row) => !['html', 'table', ...controls].includes(row.element)))
		throw new Error('An unrecorded preflight mover escapes the permitted elements')
	return { reproduced, skipped, added }
}

/**
 * Collects CSSOM longhands declared by applicable rules matching an element.
 * @param sheet - The parsed declaration source.
 * @param element - The mounted witness used for selector and condition matching.
 * @returns Declared longhands and their last matching authored values in source order.
 * @throws Thrown when a matching selector or condition cannot be read by the browser.
 * @remarks CSSOM expands shorthands; unsupported selector lists contribute no declarations.
 * @example
 * ```ts
 * collectDeclaredLonghands(new CSSStyleSheet(), document.body).size // 0
 * ```
 */
export function collectDeclaredLonghands(
	sheet: CSSStyleSheet,
	element: Element,
): ReadonlyMap<string, string> {
	const declared = new Map<string, string>()
	for (const { rule } of scanSheetRules(sheet)) {
		if (!(rule instanceof CSSStyleRule) || !matchesConditions(rule, element)) continue
		if (!element.matches(rule.selectorText)) continue
		for (const property of rule.style) {
			if (!property.startsWith('--')) declared.set(property, rule.style.getPropertyValue(property))
		}
	}
	return declared
}

/**
 * Flattens CSSOM declarations in encounter order with multiplicity and placement intact.
 * @param sheet - The parsed declaration source.
 * @returns Ordered declaration rows, including repeated selectors and declarations in separate rules.
 * @throws Thrown when the browser denies access to the sheet's rules.
 * @remarks CSSOM already collapses overridden declarations within a single rule; grouping rules carry no row.
 * @example
 * ```ts
 * flattenDeclarations(new CSSStyleSheet()) // []
 * ```
 */
export function flattenDeclarations(sheet: CSSStyleSheet): readonly SheetDeclarationRow[] {
	return scanSheetRules(sheet).flatMap(({ rule, context, layer }) =>
		rule instanceof CSSStyleRule
			? Array.from(rule.style, (property) => ({
					context,
					layer,
					selector: rule.selectorText,
					property,
					value: rule.style.getPropertyValue(property),
					priority: rule.style.getPropertyPriority(property),
				}))
			: [],
	)
}

/**
 * Removes every block of a named layer from a scratch sheet, including conditional blocks.
 * @param sheet - The caller's mutable scratch sheet.
 * @param name - The exact layer block name to remove.
 * @returns The number of removed blocks.
 * @throws Thrown when the browser denies a CSSOM mutation.
 * @remarks This control mutates its explicit scratch resource and leaves order statements intact.
 * @example
 * ```ts
 * removeLayerBlocks(new CSSStyleSheet(), 'base') // 0
 * ```
 */
export function removeLayerBlocks(sheet: CSSStyleSheet, name: string): number {
	const pending: Array<CSSStyleSheet | CSSGroupingRule> = [sheet]
	let removed = 0
	while (pending.length > 0) {
		const parent = requireValue(pending.pop())
		for (let index = parent.cssRules.length - 1; index >= 0; index -= 1) {
			const rule = parent.cssRules[index]
			if (rule instanceof CSSLayerBlockRule && rule.name === name) {
				parent.deleteRule(index)
				removed += 1
			} else if (rule instanceof CSSGroupingRule) pending.push(rule)
		}
	}
	return removed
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
 * Omits style rules nested inside another style rule, directly or through grouping rules, and all their descendants: no reader resolves their relative selectors. Their declarations read `unattributed`, so a gate on such a sheet fails closed.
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

import type { PreflightRow } from './setup.js'
import { LAYER_STATEMENT } from './setup.js'

/**
 * Collects element names from the bounded framework selector text, including functional selectors.
 * @param css - Framework CSS text, including rules Chromium might discard.
 * @returns Sorted unique element names; universal selectors contribute div and span.
 * @example
 * ```ts
 * collectElementNames('*, input:disabled { margin: 0 }') // ['div', 'input', 'span']
 * ```
 */
export function collectElementNames(css: string): readonly string[] {
	const names = new Set<string>()
	const text = css.replace(/\/\*[\s\S]*?\*\//gu, '')
	for (const match of text.matchAll(/(?<=^|[{}])\s*([^{}]+)\{/gu)) {
		const selector = requireValue(match[1]).trim()
		if (selector.startsWith('@')) continue
		const stripped = selector.replace(/\[[^\]]*\]/gu, '').replace(/::?[\w-]+/gu, '')
		for (const part of stripped.split(/[,\s>+~()]+/u)) {
			if (part === '*') {
				names.add('div')
				names.add('span')
			}
			const name = /^[a-z][a-z0-9-]*/u.exec(part)?.[0]
			if (name !== undefined) names.add(name)
		}
	}
	return [...names].sort()
}

/**
 * Collects pseudo-element names from framework text without requiring CSSOM support.
 * @param css - Framework stylesheet text.
 * @returns Sorted unique pseudo names.
 * @example
 * ```ts
 * collectPreflightPseudos('::before { content: none }') // ['::before']
 * ```
 */
export function collectPreflightPseudos(css: string): readonly string[] {
	const names = new Set<string>()
	for (const match of css
		.replace(/\/\*[\s\S]*?\*\//gu, '')
		.matchAll(/(?<=^|[{}])\s*([^{}]+)\{/gu)) {
		const selector = requireValue(match[1]).trim()
		if (!selector.startsWith('@'))
			for (const pseudo of selector.matchAll(/::[\w-]+/gu)) names.add(pseudo[0])
	}
	return [...names].sort()
}

const longhandNames = new WeakMap<Window, Map<string | undefined, readonly string[]>>()

/**
 * Reads the browser's enumerable non-custom computed longhands from a mounted element.
 * @param element - The mounted bare element.
 * @param pseudo - The optional pseudo-element selector.
 * @returns A detached snapshot of computed names and values.
 * @throws Thrown when the element has no browsing context or is detached.
 * @example
 * ```ts
 * readLonghands(document.body).get('display') // 'block'
 * ```
 */
export function readLonghands(element: Element, pseudo?: string): ReadonlyMap<string, string> {
	if (!element.isConnected) throw new Error('The computed-style element is detached')
	const view = requireValue(element.ownerDocument.defaultView)
	const style = view.getComputedStyle(element, pseudo)
	let pseudos = longhandNames.get(view)
	if (pseudos === undefined) {
		pseudos = new Map()
		longhandNames.set(view, pseudos)
	}
	let names = pseudos.get(pseudo)
	if (names === undefined) {
		names = Array.from(style).filter((name) => !name.startsWith('--'))
		pseudos.set(pseudo, names)
	}
	return new Map(names.map((name) => [name, style.getPropertyValue(name)]))
}

/**
 * Checks whether a pseudo-specific color reaches the pseudo independently of its host.
 * @param element - A mounted bare element.
 * @param pseudo - The pseudo-element selector to probe.
 * @returns True if the planted reading changes and the host reading does not; false otherwise.
 * @example
 * ```ts
 * isExposed(document.body, '::before') // true
 * ```
 */
export function isExposed(element: Element, pseudo: string): boolean {
	if (!/^::[\w-]+$/u.test(pseudo)) return false
	const host = readLonghands(element).get('color')
	const before = readLonghands(element, pseudo).get('color')
	const color = before === 'rgb(1, 2, 3)' ? 'rgb(4, 5, 6)' : 'rgb(1, 2, 3)'
	const attribute = element.getAttribute('data-preflight-exposure')
	const target = element.ownerDocument
	const style = new (requireValue(target.defaultView).CSSStyleSheet)()
	element.setAttribute('data-preflight-exposure', '')
	style.replaceSync(`[data-preflight-exposure]${pseudo} { color: ${color} !important }`)
	target.adoptedStyleSheets = [...target.adoptedStyleSheets, style]
	try {
		return (
			readLonghands(element, pseudo).get('color') === color &&
			before !== color &&
			readLonghands(element).get('color') === host
		)
	} finally {
		target.adoptedStyleSheets = target.adoptedStyleSheets.filter((sheet) => sheet !== style)
		if (attribute === null) element.removeAttribute('data-preflight-exposure')
		else element.setAttribute('data-preflight-exposure', attribute)
	}
}

/**
 * Creates an isolated fixed-size browsing context for bare-element reset readings.
 * @param css - The stylesheets in cascade order.
 * @returns The frame document and its release operation.
 * @remarks Elements are mounted individually in the body, including body and html probes. No attributes, content, states, or shadow host are supplied.
 * @example
 * ```ts
 * const frame = createPreflightFrame('div { opacity: .5 }')
 * frame.release()
 * ```
 */
export function createPreflightFrame(css: string): {
	readonly document: Document
	release(): void
} {
	const frame = document.createElement('iframe')
	frame.style.cssText = 'width: 1280px; height: 720px; position: fixed; left: -2000px; border: 0'
	document.body.append(frame)
	const target = requireValue(frame.contentDocument)
	const sheet = new (requireValue(target.defaultView).CSSStyleSheet)()
	sheet.replaceSync(css)
	target.adoptedStyleSheets = [sheet]
	return {
		document: target,
		release() {
			frame.remove()
		},
	}
}

/**
 * Derives every moved longhand across the element census and independently exposed pseudos.
 * @param lifted - The lifted Bootstrap text with its order statement.
 * @param preflight - Raw reset text to load inside base.
 * @param census - Selector source for the element population. Default: the lifted sheet.
 * @returns Sorted moved rows under isolated, individually mounted bare elements.
 * @example
 * ```ts
 * collectPreflightRows('', 'div { opacity: .5 }')[0]?.longhand // 'opacity'
 * ```
 */
export function collectPreflightRows(
	lifted: string,
	preflight: string,
	census = lifted,
): readonly PreflightRow[] {
	const names = collectElementNames(`${census}\n${preflight}`)
	const pseudos = collectPreflightPseudos(preflight)
	const frame = createPreflightFrame(`${LAYER_STATEMENT}\n${lifted}`)
	const reset = new (requireValue(frame.document.defaultView).CSSStyleSheet)()
	reset.replaceSync(`@layer base { ${preflight} }`)
	if (
		reset.cssRules.length !== 1 ||
		reset.cssRules[0]?.cssText.startsWith('@layer base {') !== true
	)
		throw new Error('Preflight could not be adopted inside base')
	const rows: PreflightRow[] = []
	try {
		for (const name of names) {
			const element = mountPreflightElement(frame.document, name)
			const exposed = pseudos.filter((pseudo) => isExposed(element, pseudo))
			const subjects: Array<string | undefined> = [undefined, ...exposed]
			const alone = subjects.map((pseudo) => readLonghands(element, pseudo))
			frame.document.adoptedStyleSheets = [...frame.document.adoptedStyleSheets, reset]
			for (const [index, pseudo] of subjects.entries()) {
				const before = requireValue(alone[index])
				for (const [longhand, value] of readLonghands(element, pseudo)) {
					const original = requireValue(before.get(longhand))
					if (value !== original)
						rows.push({
							element: name,
							...(pseudo === undefined ? {} : { pseudo }),
							longhand,
							alone: original,
							preflight: value,
						})
				}
			}
			frame.document.adoptedStyleSheets = frame.document.adoptedStyleSheets.filter(
				(sheet) => sheet !== reset,
			)
			element.remove()
		}
	} finally {
		frame.release()
	}
	return rows.sort((left, right) => {
		const a = `${left.element}\0${left.pseudo ?? ''}\0${left.longhand}`
		const b = `${right.element}\0${right.pseudo ?? ''}\0${right.longhand}`
		return a < b ? -1 : a > b ? 1 : 0
	})
}

/**
 * Reads a row population under a supplied cascade in an isolated frame.
 * @param rows - The element, pseudo, and longhand addresses to read.
 * @param css - The complete cascade, including the order statement.
 * @returns Computed values aligned with the supplied rows.
 * @remarks Each element receives its own frame because Chromium can reuse a pseudo-element's resolved style across different hosts in the same document.
 * @example
 * ```ts
 * readPreflightValues([], '') // []
 * ```
 */
export function readPreflightValues(rows: readonly PreflightRow[], css: string): readonly string[] {
	const readings = new Map<string, ReadonlyMap<string, string>>()
	for (const name of new Set(rows.map((row) => row.element))) {
		const frame = createPreflightFrame(css)
		try {
			const element = mountPreflightElement(frame.document, name)
			for (const pseudo of new Set(
				rows.filter((row) => row.element === name).map((row) => row.pseudo),
			))
				readings.set(`${name}\0${pseudo ?? ''}`, readLonghands(element, pseudo))
		} finally {
			frame.release()
		}
	}
	return rows.map((row) =>
		requireValue(
			requireValue(readings.get(`${row.element}\0${row.pseudo ?? ''}`)).get(row.longhand),
		),
	)
}

/**
 * Mounts a bare census element with the namespace an HTML parser assigns it.
 * @param target - The isolated frame document.
 * @param name - An element name from the framework census.
 * @returns The mounted HTML element or SVG root.
 * @example
 * ```ts
 * mountPreflightElement(document, 'svg').namespaceURI // 'http://www.w3.org/2000/svg'
 * ```
 */
export function mountPreflightElement(target: Document, name: string): Element {
	const element =
		name === 'svg'
			? target.createElementNS('http://www.w3.org/2000/svg', name)
			: target.createElement(name)
	target.body.append(element)
	return element
}

/**
 * Reads batched class carriers and bare baselines under adopted sheets at each requested width.
 * @param names - The class names to mount on bare div elements.
 * @param widths - Nonnegative integer viewport widths.
 * @param sheets - CSS texts in adoption order.
 * @returns Detached non-custom computed readings in width and name order.
 * @remarks Separate flow roots prevent neighboring floats and margins from changing a carrier's layout.
 * @throws Thrown when a width is invalid or Chromium does not apply it.
 * @example
 * ```ts
 * readClassLonghands(['sample'], [640], ['.sample { opacity: .5 }'])
 * ```
 */
export function readClassLonghands(
	names: readonly string[],
	widths: readonly number[],
	sheets: readonly string[],
): readonly ClassReading[] {
	const readings: ClassReading[] = []
	for (const width of widths) {
		if (!Number.isInteger(width) || width < 0) throw new Error('Invalid class reading width')
		const frame = createPreflightFrame('')
		try {
			const view = requireValue(frame.document.defaultView)
			const element = requireValue(view.frameElement)
			element.setAttribute('scrolling', 'no')
			element.setAttribute(
				'style',
				`width: ${width}px; height: 720px; position: fixed; left: -2000px; border: 0`,
			)
			frame.document.adoptedStyleSheets = sheets.map((text) => {
				const sheet = new view.CSSStyleSheet()
				sheet.replaceSync(text)
				return sheet
			})
			if (!view.matchMedia(`(width: ${width}px)`).matches)
				throw new Error('Class reading viewport does not match')
			const carriers = names.map((name) => {
				const pair = [false, true].map((styled) => {
					const slot = frame.document.createElement('div')
					slot.style.display = 'flow-root'
					const carrier = frame.document.createElement('div')
					if (styled) carrier.className = name
					slot.append(carrier)
					frame.document.body.append(slot)
					return carrier
				})
				return { name, bare: requireValue(pair[0]), styled: requireValue(pair[1]) }
			})
			for (const carrier of carriers)
				readings.push({
					name: carrier.name,
					width,
					baseline: readLonghands(carrier.bare),
					values: readLonghands(carrier.styled),
				})
		} finally {
			frame.release()
		}
	}
	return readings
}

/**
 * Derives value equality and longhand overlap from matching class and width populations.
 * @param alone - Bootstrap-alone computed readings.
 * @param tailwind - Tailwind-only computed readings.
 * @returns The repeated or drift relationship and independent overlap reading.
 * @throws Thrown when either address population is duplicated or differs.
 * @example
 * ```ts
 * deriveClassRelationship([], []) // { relationship: 'repeated', overlap: [] }
 * ```
 */
export function deriveClassRelationship(
	alone: readonly ClassReading[],
	tailwind: readonly ClassReading[],
): ClassRelationship {
	const counterparts = new Map(tailwind.map((row) => [`${row.name}\0${row.width}`, row]))
	if (counterparts.size !== tailwind.length || alone.length !== tailwind.length)
		throw new Error('Class reading populations differ')
	let repeated = true
	const overlap = new Set<string>()
	for (const row of alone) {
		const key = `${row.name}\0${row.width}`
		const other = counterparts.get(key)
		if (other === undefined) throw new Error('Class reading populations differ')
		counterparts.delete(key)
		const before = deriveClassDelta(row)
		const after = deriveClassDelta(other)
		if (before.size !== after.size) repeated = false
		for (const [longhand, value] of before) {
			if (after.has(longhand)) overlap.add(longhand)
			if (after.get(longhand) !== value) repeated = false
		}
	}
	return { relationship: repeated ? 'repeated' : 'drift', overlap: [...overlap].sort() }
}

/**
 * Derives the class's own effect by removing values equal to its bare baseline.
 * @param reading - The paired computed reading.
 * @returns The changed non-custom longhands and their computed values.
 * @throws Thrown when the computed longhand populations differ.
 * @example
 * ```ts
 * deriveClassDelta({ name: 'sample', width: 0, values: new Map(), baseline: new Map() }) // Map(0)
 * ```
 */
export function deriveClassDelta(reading: ClassReading): ReadonlyMap<string, string> {
	if (
		reading.values.size !== reading.baseline.size ||
		[...reading.values.keys()].some((name) => !reading.baseline.has(name))
	)
		throw new Error('Computed longhand populations differ')
	return new Map(
		[...reading.values].filter(([name, value]) => reading.baseline.get(name) !== value),
	)
}

/**
 * Derives sorted moved longhands under the unexcluded recipe.
 * @param alone - Bootstrap-alone computed readings.
 * @param unexcluded - Computed readings under Bootstrap and the unexcluded recipe.
 * @returns Rows sorted by name, longhand, and numeric viewport width.
 * @throws Thrown when the address or longhand populations differ.
 * @example
 * ```ts
 * deriveIncompatibleRows([], []) // []
 * ```
 */
export function deriveIncompatibleRows(
	alone: readonly ClassReading[],
	unexcluded: readonly ClassReading[],
): readonly IncompatibleRow[] {
	deriveClassRelationship(alone, unexcluded)
	const counterparts = new Map(unexcluded.map((row) => [`${row.name}\0${row.width}`, row]))
	const rows: IncompatibleRow[] = []
	for (const row of alone) {
		const other = requireValue(counterparts.get(`${row.name}\0${row.width}`))
		const before = deriveClassDelta(row)
		const after = deriveClassDelta(other)
		for (const longhand of new Set([...before.keys(), ...after.keys()])) {
			const value = requireValue(row.values.get(longhand))
			const changed = requireValue(other.values.get(longhand))
			if (before.get(longhand) !== after.get(longhand))
				rows.push({ name: row.name, longhand, width: row.width, alone: value, unexcluded: changed })
		}
	}
	return rows.sort((left, right) => {
		const a = `${left.name}\0${left.longhand}`
		const b = `${right.name}\0${right.longhand}`
		return a < b ? -1 : a > b ? 1 : left.width - right.width
	})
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
