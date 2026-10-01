import { isArray, isBoolean, isNumber, isRecord, isString } from '@orkestrel/contract'
import { requireValue } from '@orkestrel/test'

/** Carries a declaration occurrence from the committed Bootstrap inventory JSON format. */
export interface InventoryDeclaration {
	readonly property: string
	readonly value: string
	readonly important: boolean
}

/** Carries a style or frame rule from the committed Bootstrap inventory JSON format. */
export interface InventoryRule {
	readonly kind: 'rule'
	readonly line: number
	readonly selector: string
	readonly declarations: readonly InventoryDeclaration[]
}

/** Carries a grouping node from the committed Bootstrap inventory JSON format. */
export interface InventoryGroup {
	readonly kind: 'group'
	readonly line: number
	readonly name: string
	readonly params: string
	readonly nodes: readonly InventoryNode[]
}

/** Carries an animation from the committed Bootstrap inventory JSON format. */
export interface InventoryKeyframes {
	readonly kind: 'keyframes'
	readonly line: number
	readonly name: string
	readonly frames: readonly InventoryRule[]
}

/** Carries verbatim comment text from the committed Bootstrap inventory JSON format. */
export interface InventoryComment {
	readonly kind: 'comment'
	readonly line: number
	readonly text: string
}

/** Carries verbatim statement text from the committed Bootstrap inventory JSON format. */
export interface InventoryStatement {
	readonly kind: 'statement'
	readonly line: number
	readonly text: string
}

/** Represents an ordered node in the committed Bootstrap inventory JSON format. */
export type InventoryNode =
	| InventoryRule
	| InventoryGroup
	| InventoryKeyframes
	| InventoryComment
	| InventoryStatement

/** Carries the four region fields of the committed Bootstrap inventory JSON format. */
export interface InventoryRegion {
	readonly partial: string
	readonly firstLine: number
	readonly lastLine: number
	readonly important: number
}

/** Describes the committed Bootstrap inventory JSON format, including its source pin. */
export interface InventoryRecord {
	readonly source: string
	readonly version: string
	readonly digest: string
	readonly bytes: number
	readonly lines: number
	readonly generated: string
	readonly census: { readonly rules: number; readonly important: number }
	readonly regions: readonly InventoryRegion[]
	readonly nodes: readonly InventoryNode[]
}

/** Carries a declaration's inventory selector, ancestor headers, and source line. */
export interface InventorySite {
	readonly selector: string
	readonly context: readonly string[]
	readonly line: number
}

/** Carries an important declaration occurrence and its inventory site. */
export interface InventoryImportant extends InventorySite {
	readonly property: string
	readonly value: string
}

/** Carries a declared Bootstrap name and every occurrence's inventory site. */
export interface InventoryName {
	readonly name: string
	readonly sites: readonly InventorySite[]
}

/** Supplies every inventory node variant, duplicate declarations, and root exclusion controls. */
export const INVENTORY_SAMPLE: InventoryRecord = Object.freeze<InventoryRecord>({
	source: 'sample.css',
	version: 'sample',
	digest: '0'.repeat(64),
	bytes: 0,
	lines: 30,
	generated: '2026-10-01',
	census: { rules: 4, important: 3 },
	regions: [{ partial: 'sample', firstLine: 1, lastLine: 30, important: 3 }],
	nodes: [
		{ kind: 'statement', line: 1, text: '@charset "UTF-8";' },
		{ kind: 'comment', line: 2, text: '/*! sample */' },
		{
			kind: 'rule',
			line: 3,
			selector: ':root, [data-bs-theme="light"]',
			declarations: [
				{ property: '--bs-zeta', value: '', important: false },
				{ property: '--bs-alpha', value: 'red', important: true },
				{ property: '--bs-alpha', value: 'blue', important: true },
				{ property: '--other', value: '1', important: false },
			],
		},
		{
			kind: 'rule',
			line: 9,
			selector: "[data-bs-theme='dark']",
			declarations: [{ property: '--bs-dark', value: '1', important: false }],
		},
		{
			kind: 'rule',
			line: 12,
			selector: '[data-bs-theme=dark] .child',
			declarations: [{ property: '--bs-child', value: '1', important: false }],
		},
		{
			kind: 'group',
			line: 15,
			name: 'media',
			params: '(min-width: 10px)',
			nodes: [
				{
					kind: 'rule',
					line: 16,
					selector: ':root',
					declarations: [{ property: '--bs-conditional', value: '1', important: false }],
				},
				{
					kind: 'keyframes',
					line: 19,
					name: 'pulse',
					frames: [
						{
							kind: 'rule',
							line: 20,
							selector: 'from',
							declarations: [{ property: 'opacity', value: '0', important: true }],
						},
					],
				},
			],
		},
	],
})

/**
 * Checks whether an unknown value has the complete inventory JSON shape.
 * @param value - The candidate record.
 * @returns True if every metadata field and node is valid; false otherwise.
 * @remarks Rejects cyclic or aliased node trees and contains hostile property access. Pin identity is checked by the Node loader.
 * @example
 * ```ts
 * isInventoryRecord(undefined) // false
 * ```
 */
export function isInventoryRecord(value: unknown): value is InventoryRecord {
	try {
		if (
			!isRecord(value) ||
			!isString(value.source) ||
			!isString(value.version) ||
			!isString(value.digest) ||
			!/^[a-f0-9]{64}$/u.test(value.digest) ||
			!isString(value.generated) ||
			!isNumber(value.bytes) ||
			!Number.isSafeInteger(value.bytes) ||
			value.bytes < 0 ||
			!isNumber(value.lines) ||
			!Number.isSafeInteger(value.lines) ||
			value.lines < 1 ||
			!isRecord(value.census) ||
			!isNumber(value.census.rules) ||
			!Number.isSafeInteger(value.census.rules) ||
			value.census.rules < 0 ||
			!isNumber(value.census.important) ||
			!Number.isSafeInteger(value.census.important) ||
			value.census.important < 0 ||
			!isArray(value.regions) ||
			!isArray(value.nodes)
		)
			return false
		for (const region of value.regions) {
			if (
				!isRecord(region) ||
				!isString(region.partial) ||
				!isNumber(region.firstLine) ||
				!Number.isSafeInteger(region.firstLine) ||
				region.firstLine < 1 ||
				!isNumber(region.lastLine) ||
				!Number.isSafeInteger(region.lastLine) ||
				region.lastLine < region.firstLine ||
				region.lastLine > value.lines ||
				!isNumber(region.important) ||
				!Number.isSafeInteger(region.important) ||
				region.important < 0
			)
				return false
		}
		const pending: unknown[] = [...value.nodes]
		const seen = new Set<object>()
		while (pending.length > 0) {
			const node = pending.pop()
			if (
				!isRecord(node) ||
				seen.has(node) ||
				!isNumber(node.line) ||
				!Number.isSafeInteger(node.line) ||
				node.line < 1 ||
				node.line > value.lines
			)
				return false
			seen.add(node)
			if (node.kind === 'comment' || node.kind === 'statement') {
				if (!isString(node.text)) return false
			} else if (node.kind === 'rule') {
				if (!isString(node.selector) || !isArray(node.declarations)) return false
				for (const declaration of node.declarations) {
					if (
						!isRecord(declaration) ||
						!isString(declaration.property) ||
						!isString(declaration.value) ||
						!isBoolean(declaration.important)
					)
						return false
				}
			} else if (node.kind === 'group') {
				if (!isString(node.name) || !isString(node.params) || !isArray(node.nodes)) return false
				for (const child of node.nodes) pending.push(child)
			} else if (node.kind === 'keyframes') {
				if (!isString(node.name) || !isArray(node.frames)) return false
				for (const frame of node.frames) {
					if (!isRecord(frame) || frame.kind !== 'rule') return false
					pending.push(frame)
				}
			} else return false
		}
		return true
	} catch {
		return false
	}
}

/**
 * Collects inventory rules and keyframe steps with their ordered ancestor headers.
 * @param record - The validated inventory.
 * @returns Rules in depth-first source order, including duplicate occurrences.
 * @example
 * ```ts
 * collectInventoryRules({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryRules(
	record: InventoryRecord,
): ReadonlyArray<{ readonly rule: InventoryRule; readonly context: readonly string[] }> {
	const pending: Array<{ readonly node: InventoryNode; readonly context: readonly string[] }> =
		record.nodes.map((node) => ({ node, context: [] })).reverse()
	const rules: Array<{ readonly rule: InventoryRule; readonly context: readonly string[] }> = []
	while (pending.length > 0) {
		const { node, context } = requireValue(pending.pop())
		if (node.kind === 'rule') rules.push({ rule: node, context })
		else if (node.kind === 'group' || node.kind === 'keyframes') {
			const children = node.kind === 'group' ? node.nodes : node.frames
			const header =
				node.kind === 'group' ? `@${node.name} ${node.params}` : `@keyframes ${node.name}`
			for (const child of [...children].reverse())
				pending.push({ node: child, context: [...context, header] })
		}
	}
	return rules
}

/**
 * Collects every important inventory declaration with its source site.
 * @param record - The validated inventory.
 * @returns Important occurrences in source order, retaining duplicate properties.
 * @example
 * ```ts
 * collectInventoryImportant({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryImportant(record: InventoryRecord): readonly InventoryImportant[] {
	return collectInventoryRules(record).flatMap(({ rule, context }) =>
		rule.declarations
			.filter((declaration) => declaration.important)
			.map(({ property, value }) => ({
				selector: rule.selector,
				context,
				line: rule.line,
				property,
				value,
			})),
	)
}

/**
 * Collects declared Bootstrap custom-property names and their occurrence sites.
 * @param record - The validated inventory.
 * @returns Sorted unique names with sites in source order.
 * @example
 * ```ts
 * collectInventoryNames({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryNames(record: InventoryRecord): readonly InventoryName[] {
	const names = new Map<string, InventorySite[]>()
	for (const { rule, context } of collectInventoryRules(record)) {
		for (const { property } of rule.declarations) {
			if (!property.startsWith('--bs-')) continue
			const sites = names.get(property) ?? []
			sites.push({ selector: rule.selector, context, line: rule.line })
			names.set(property, sites)
		}
	}
	return [...names.keys()].sort().map((name) => ({ name, sites: requireValue(names.get(name)) }))
}

/**
 * Checks whether every selector is a bare Bootstrap root or theme selector.
 * @param selector - The selector field from an inventory or CSSOM rule.
 * @returns True if the entire list selects only roots or bare theme attributes; false otherwise.
 * @example
 * ```ts
 * matchesBootstrapRoot(':root, [data-bs-theme="dark"]') // true
 * ```
 */
export function matchesBootstrapRoot(selector: string): boolean {
	return selector
		.split(',')
		.every((part) =>
			/^(?::root|\[data-bs-theme=(?:[\w-]+|"[\w-]+"|'[\w-]+')\])$/u.test(part.trim()),
		)
}

/**
 * Collects Bootstrap names declared by unconditional top-level root or theme rules.
 * @param record - The validated inventory.
 * @returns Sorted unique root names.
 * @throws Thrown when no qualifying root rule exists.
 * @example
 * ```ts
 * collectInventoryRootNames(record)
 * ```
 */
export function collectInventoryRootNames(record: InventoryRecord): readonly string[] {
	const roots = record.nodes.filter(
		(node): node is InventoryRule => node.kind === 'rule' && matchesBootstrapRoot(node.selector),
	)
	if (roots.length === 0) throw new Error('The inventory has no top-level Bootstrap root rule')
	return [
		...new Set(
			roots.flatMap((rule) =>
				rule.declarations
					.filter(({ property }) => property.startsWith('--bs-'))
					.map(({ property }) => property),
			),
		),
	].sort()
}

/** Names the cascade layers in their shared order. */
export const LAYER_ORDER = Object.freeze([
	'reset',
	'base',
	'bootstrap',
	'theme',
	'elements',
	'components',
	'surfaces',
	'composables',
	'modifiers',
	'utilities',
] as const)

/** Declares the shared cascade order used to check each compiled sheet. */
export const LAYER_STATEMENT = `@layer ${LAYER_ORDER.join(', ')};`

/**
 * Removes the one `@charset "UTF-8";` line Sass emits first when a sheet carries non-ASCII text.
 * @param css - Compiled CSS text.
 * @returns The text without that leading line; the input unchanged when it carries none.
 * @example
 * ```ts
 * stripCharset('@charset "UTF-8";\n@layer a;') // '@layer a;'
 * ```
 */
export function stripCharset(css: string): string {
	return css.replace(/^@charset "UTF-8";\r?\n/u, '')
}

/** Plants an unused layer emitter that changes source policy without changing compiled CSS. */
export const BOOTSTRAP_LAYER_CONTROL =
	'\n@mixin misplaced-layer { @layer foreign { .x { color: red } } }\n'

/**
 * Finds Bootstrap partials that bypass the centralized layer and importance emitters.
 * @param sources - Sass source text keyed by slash-separated file path.
 * @returns The paths with forbidden literals, excluding mixins and the conditional token order.
 * @example
 * ```ts
 * scanBootstrapSources({ 'components/_button.scss': '.btn { color: red !important; }' })
 * // ['components/_button.scss']
 * ```
 */
export function scanBootstrapSources(sources: Readonly<Record<string, string>>): readonly string[] {
	return Object.entries(sources)
		.filter(([path, text]) => {
			if (/(?:^|\/)_mixins\.scss$/u.test(path)) return false
			const checked = /(?:^|\/)_tokens\.scss$/u.test(path)
				? text.replace(new RegExp(`@if\\s+\\$layered\\s*\\{\\s*${LAYER_STATEMENT}\\s*\\}`, 'u'), '')
				: text
			return /!important|@layer/iu.test(checked)
		})
		.map(([path]) => path)
}

/**
 * Collects sorted unique Bootstrap token names from the pinned root and light-theme block.
 *
 * @param css - The expanded Bootstrap CSS text.
 * @returns The declared `--bs-*` names in the combined root and light-theme block.
 * @throws Thrown when the combined block is absent.
 * @remarks This text extraction targets Bootstrap 5.3.8's exported block, not arbitrary CSS.
 * @example
 * ```ts
 * collectRootNames(':root, [data-bs-theme=light] { --bs-body-color: black; }')
 * // ['--bs-body-color']
 * ```
 */
export function collectRootNames(css: string): readonly string[] {
	const block = requireValue(
		/:root\s*,\s*\[data-bs-theme=(?:light|"light"|'light')\]\s*\{([^}]*)\}/u.exec(css)?.[1],
		'The Bootstrap root and light-theme block is missing',
	)
	const names = new Set<string>()
	for (const match of block.matchAll(/(?:^|;)\s*(--bs-[\w-]+)\s*:/gu)) {
		names.add(requireValue(match[1]))
	}
	return [...names].sort()
}

/**
 * Collects each string leaf and its complete key path from a finite registry tree.
 *
 * @param tree - A string or an acyclic tree of plain groups and strings.
 * @returns The key path and value of every leaf, preserving duplicate values.
 * @throws Thrown when a node is neither a string nor a plain group.
 * @example
 * ```ts
 * collectLeaves({ primary: { base: '--bs-primary' } })
 * // [[['primary', 'base'], '--bs-primary']]
 * ```
 */
export function collectLeaves(tree: unknown): ReadonlyArray<readonly [readonly string[], string]> {
	const pending: Array<[readonly string[], unknown]> = [[[], tree]]
	const leaves: Array<readonly [readonly string[], string]> = []
	while (pending.length > 0) {
		const [path, value] = requireValue(pending.pop())
		if (isString(value)) leaves.push([path, value])
		else if (isRecord(value)) {
			for (const [key, child] of Object.entries(value).reverse()) {
				pending.push([[...path, key], child])
			}
		} else throw new Error('The registry contains a value that is not a token or group')
	}
	return leaves
}
