import { isRecord, isString } from '@orkestrel/contract'
import { requireValue } from '@orkestrel/test'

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
