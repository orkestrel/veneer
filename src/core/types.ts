import type { TOKEN_NAMES } from './constants.js'

/**
 * Reduces a registry group to the union of custom-property names at its leaves.
 *
 * @typeParam TNode - A custom-property name, or a group whose members are names or groups.
 */
export type TokenLeaf<TNode> = TNode extends string
	? TNode
	: { readonly [TKey in keyof TNode]: TokenLeaf<TNode[TKey]> }[keyof TNode]

/** Describes the grouped tree of custom-property names the registry pins. */
export type TokenMap = typeof TOKEN_NAMES

/** Names one custom property the registry pins. */
export type TokenName = TokenLeaf<TokenMap>
