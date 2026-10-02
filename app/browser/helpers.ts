import type { Breakpoint, Face, Matrix, MatrixRow, Owner, Theme, Variant } from './types.js'
import { BREAKPOINTS, FACES } from './constants.js'

/**
 * Collects every class name at the leaves of a registry tree, in key order.
 *
 * @param tree - A class name, or a group whose members are names or groups.
 * @returns The leaf names in depth-first key order, duplicates included.
 * @throws An `Error` when a node is neither a string nor a non-null object.
 *
 * @example
 * ```ts
 * collectNames({ btn: { base: 'btn', primary: 'btn-primary' } }) // ['btn', 'btn-primary']
 * ```
 */
export function collectNames(tree: unknown): readonly string[] {
	if (typeof tree === 'string') return [tree]
	if (typeof tree !== 'object' || tree === null) {
		throw new Error('A registry node is neither a class name nor a group')
	}
	return Object.values(tree).flatMap((node: unknown) => collectNames(node))
}

/**
 * Returns the first ownership row whose prefix, and values when the row lists them, match a class
 * name.
 *
 * @param name - The class name to route.
 * @param owners - The ownership rows in match order.
 * @returns The first row whose prefix equals the name or precedes a hyphen in it and, for a row
 * with `values`, whose values hold the name's value as `parseUtility` reads it with no family; or
 * `undefined` when no row matches.
 *
 * @example
 * ```ts
 * const owners = [
 * 	{ prefix: 'btn-check', section: 'checks-radios' },
 * 	{ prefix: 'btn', section: 'buttons' },
 * ]
 * matchOwner('btn-check', owners)?.section // 'checks-radios'
 * matchOwner('btn', owners)?.section // 'buttons'
 * matchOwner('text-md-end', [{ prefix: 'text', values: ['end'], section: 'text' }])?.section // 'text'
 * ```
 */
export function matchOwner(name: string, owners: readonly Owner[]): Owner | undefined {
	return owners.find((owner) => {
		const variant = parseUtility(name, owner.prefix, [])
		return variant !== undefined && (owner.values?.includes(variant.value) ?? true)
	})
}

/**
 * Selects the fixed surface a white, light, black, or dark color token needs to show on.
 *
 * @param name - A class name.
 * @returns `dark` for a `text-`, `border-`, or `link-underline-` token in white, half-opaque
 * white, or light; `light` for one in black, half-opaque black, or dark; `undefined` for every other
 * name, adaptive and subtle tokens included.
 *
 * @remarks
 * The returned value is a color mode, so a frame can carry it as `data-bs-theme` and pair it with
 * the matching `text-bg-*` helper. Those six tokens read the same in both modes and vanish on a page
 * surface of their own tone.
 *
 * @example
 * ```ts
 * selectSurface('text-white-50') // 'dark'
 * selectSurface('border-dark-subtle') // undefined
 * ```
 */
export function selectSurface(name: string): Theme | undefined {
	const tone = /^(?:text|border|link-underline)-(white|light|black|dark)(?:-50)?$/u.exec(name)?.[1]
	if (tone === undefined) return undefined
	return tone === 'white' || tone === 'light' ? 'dark' : 'light'
}

/**
 * Parses a class name into its infix column and value row within one family.
 *
 * @param name - The class name to parse.
 * @param prefix - The family prefix the name extends.
 * @param family - Every name of the family, which settles a trailing infix segment.
 * @returns The variant, or `undefined` when the name neither equals nor extends the prefix.
 *
 * @remarks
 * An infix segment directly after the prefix is the column when another segment follows it. A
 * trailing infix segment is the column only when the family also names that infix with a value, so
 * `col-sm` is the `sm` column of the `col` family while `shadow-sm` is the `sm` value of the
 * `shadow` family.
 *
 * @example
 * ```ts
 * parseUtility('d-md-none', 'd', ['d-none', 'd-md-none']) // { breakpoint: 'md', value: 'none' }
 * parseUtility('shadow-sm', 'shadow', ['shadow', 'shadow-sm']) // { breakpoint: undefined, value: 'sm' }
 * ```
 */
export function parseUtility(
	name: string,
	prefix: string,
	family: readonly string[],
): Variant | undefined {
	if (name === prefix) return { breakpoint: undefined, value: '' }
	if (!name.startsWith(`${prefix}-`)) return undefined
	const rest = name.slice(prefix.length + 1)
	const [head, ...tail] = rest.split('-')
	const breakpoint = BREAKPOINTS.find((candidate) => candidate === head)
	if (breakpoint === undefined) return { breakpoint: undefined, value: rest }
	if (tail.length > 0) return { breakpoint, value: tail.join('-') }
	return family.some((member) => member.startsWith(`${prefix}-${breakpoint}-`))
		? { breakpoint, value: '' }
		: { breakpoint: undefined, value: rest }
}

/**
 * Describes the selected stylesheet set and color mode as the status line reads them.
 *
 * @param face - The selected stylesheet set.
 * @param theme - The selected color mode.
 * @returns The stylesheet set's button label, then the color mode.
 *
 * @example
 * ```ts
 * describeState('tailwindcss', 'dark') // 'Bootstrap with Tailwind, dark color mode'
 * ```
 */
export function describeState(face: Face, theme: Theme): string {
	const label = FACES.find((choice) => choice.value === face)?.label ?? face
	return `${label}, ${theme} color mode`
}

/**
 * Collects each class name under the first ownership row that matches it.
 *
 * @param names - The class names to route.
 * @param owners - The ownership rows in match order.
 * @returns Every row in its given order, each with the names it owns in their given order; a row
 * no name reaches maps to an empty list, and a name no row matches appears nowhere.
 *
 * @example
 * ```ts
 * const owners = [{ prefix: 'btn', section: 'buttons' }]
 * collectFamilies(['btn', 'btn-sm', 'card'], owners).get(owners[0]) // ['btn', 'btn-sm']
 * ```
 */
export function collectFamilies(
	names: readonly string[],
	owners: readonly Owner[],
): ReadonlyMap<Owner, readonly string[]> {
	const families = new Map<Owner, string[]>(owners.map((owner) => [owner, []]))
	for (const name of names) {
		const owner = matchOwner(name, owners)
		if (owner !== undefined) families.get(owner)?.push(name)
	}
	return families
}

/**
 * Collects one family's names into a matrix of value rows against infix columns.
 *
 * @param names - The family's names in registry order.
 * @param prefix - The family prefix.
 * @returns The base column when any name has no infix, then every infix the names use in
 * `BREAKPOINTS` order, and one row per value in order of first appearance.
 *
 * @remarks
 * A name that does not extend the prefix is left out.
 *
 * @example
 * ```ts
 * collectMatrix(['d-none', 'd-md-none'], 'd')
 * // { columns: [undefined, 'md'], rows: [{ value: 'none', names: ['d-none', 'd-md-none'] }] }
 * ```
 */
export function collectMatrix(names: readonly string[], prefix: string): Matrix {
	const placed = names.flatMap((name) => {
		const variant = parseUtility(name, prefix, names)
		return variant === undefined ? [] : [{ name, variant }]
	})
	const columns: Array<Breakpoint | undefined> = [
		...(placed.some(({ variant }) => variant.breakpoint === undefined) ? [undefined] : []),
		...BREAKPOINTS.filter((breakpoint) =>
			placed.some(({ variant }) => variant.breakpoint === breakpoint),
		),
	]
	const values = [...new Set(placed.map(({ variant }) => variant.value))]
	const rows = values.map((value): MatrixRow => ({
		value,
		names: columns.map(
			(column) =>
				placed.find(({ variant }) => variant.value === value && variant.breakpoint === column)
					?.name,
		),
	}))
	return { columns, rows }
}

/**
 * Renders the class pattern a matrix figure's caption lists.
 *
 * @param prefix - The family prefix.
 * @param matrix - The family's matrix.
 * @returns The prefix alone when every value is empty, `PREFIX-{value}` for a base-only family,
 * and `PREFIX-{breakpoint}-{value}` when the family ships infixes.
 *
 * @example
 * ```ts
 * renderPattern('d', { columns: [undefined, 'md'], rows: [] }) // 'd-{breakpoint}-{value}'
 * ```
 */
export function renderPattern(prefix: string, matrix: Matrix): string {
	const responsive = matrix.columns.some((column) => column !== undefined)
	if (matrix.rows.length > 0 && matrix.rows.every((row) => row.value === '')) {
		return responsive ? `${prefix}-{breakpoint}` : prefix
	}
	return responsive ? `${prefix}-{breakpoint}-{value}` : `${prefix}-{value}`
}

/**
 * Builds one HTML element carrying the given classes and text.
 *
 * @param document - The document that owns the element.
 * @param tag - The element's tag name.
 * @param classes - Space-separated class names; a repeated name is added once. Default: none.
 * @param text - The element's text content. Default: none.
 * @returns The detached element.
 *
 * @example
 * ```ts
 * buildElement(document, 'p', 'small mb-0', 'Ready').outerHTML // '<p class="small mb-0">Ready</p>'
 * ```
 */
export function buildElement<TTag extends keyof HTMLElementTagNameMap>(
	document: Document,
	tag: TTag,
	classes = '',
	text?: string,
): HTMLElementTagNameMap[TTag] {
	const element = document.createElement(tag)
	const tokens = classes.split(' ').filter((token) => token !== '')
	if (tokens.length > 0) element.classList.add(...tokens)
	if (text !== undefined) element.textContent = text
	return element
}
