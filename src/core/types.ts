import type { TOKEN_NAMES } from './constants.js'

/**
 * Reduces a group of custom-property names to the union of the names at its leaves.
 *
 * @typeParam TNode - A custom-property name, or a group whose members are names or groups.
 */
export type TokenLeaf<TNode> = TNode extends string
	? TNode
	: { readonly [TKey in keyof TNode]: TokenLeaf<TNode[TKey]> }[keyof TNode]

/** Describes the grouped tree of custom-property names the token registry carries. */
export type TokenMap = typeof TOKEN_NAMES

/** Names one canonical custom property the shipped cascade declares. */
export type TokenName = TokenLeaf<TokenMap>
