import type { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES, VENEER_ERROR_CODES } from './constants.js'

/**
 * Reduces a registry group to the union of names at its leaves.
 *
 * @typeParam TNode - A name, or a group whose members are names or groups.
 * @example
 * ```ts
 * type Utilities = RegistryLeaf<ClassMap['bootstrap']['utilities']>
 * ```
 */
export type RegistryLeaf<TNode> = TNode extends string
	? TNode
	: TNode extends object
		? { readonly [TKey in keyof TNode]: RegistryLeaf<TNode[TKey]> }[keyof TNode]
		: never

/**
 * Describes the grouped tree of custom-property names the registry pins.
 * @example
 * ```ts
 * type BootstrapTokens = TokenMap['bootstrap']
 * ```
 */
export type TokenMap = typeof TOKEN_NAMES

/**
 * Names one custom property the registry pins.
 * @example
 * ```ts
 * const name: TokenName = '--bs-primary'
 * ```
 */
export type TokenName = RegistryLeaf<TokenMap>

/**
 * Describes the frozen tree of class names keyed by face, category, and hyphen segments.
 * @example
 * ```ts
 * type Categories = keyof ClassMap['bootstrap']
 * ```
 */
export type ClassMap = typeof CLASS_NAMES

/**
 * Names one class declared in a style-rule selector, including compound-only names.
 * @example
 * ```ts
 * const name: ClassName = 'btn'
 * ```
 */
export type ClassName = RegistryLeaf<ClassMap>

/**
 * Describes the frozen tree of attribute names keyed by face, family or shared-group noun, and one-word role. The leaf `theme` stands outside a group.
 * @example
 * ```ts
 * type Engines = keyof AttributeMap['veneer']
 * ```
 */
export type AttributeMap = typeof ATTRIBUTE_NAMES

/**
 * Names one attribute Veneer engines read or write, a sheet reads as the theme pack or a chart share, or a configuration addition to a Bootstrap family.
 * @example
 * ```ts
 * const name: AttributeName = 'data-vn-follow'
 * ```
 */
export type AttributeName = RegistryLeaf<AttributeMap>

/**
 * Names one browser engine failure code that `VENEER_ERROR_CODES` declares.
 *
 * @remarks
 * A registry code names a registry fault; a fault of one component family carries a `<FAMILY>_<FAULT>` code.
 *
 * @example
 * ```ts
 * const code: VeneerErrorCode = 'FORM_HOST'
 * ```
 */
export type VeneerErrorCode = (typeof VENEER_ERROR_CODES)[number]

/**
 * Carries the machine-readable code and optional context of a browser engine failure.
 *
 * @remarks
 * A `VeneerError` takes its message first, then one of these objects.
 *
 * @example
 * ```ts
 * const options: VeneerErrorOptions = { code: 'TIP_HIDDEN', context: { trigger: 'button' } }
 * ```
 */
export interface VeneerErrorOptions {
	readonly code: VeneerErrorCode
	readonly context?: Readonly<Record<string, unknown>>
}
