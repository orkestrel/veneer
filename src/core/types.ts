import type { CLASS_NAMES, TOKEN_NAMES } from './constants.js'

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

/** Names a browser engine failure that callers can distinguish by code. */
export type VeneerErrorCode =
	| 'VENEER_DESTROY'
	| 'VENEER_DESTROYED'
	| 'VENEER_ROOT'
	| 'REGISTRY_COMPONENT'
	| 'REGISTRY_CONFLICT'
	| 'TIP_HIDDEN'
	| 'DROPDOWN_MENU'
	| 'INTAKE_INPUT'
	| 'INTAKE_LIMIT'
	| 'INTAKE_OWNER'
	| 'SPLITTER_ANATOMY'
	| 'SPLITTER_ID'
	| 'SPLITTER_NAME'
	| 'SPLITTER_OPTIONS'
	| 'SPLITTER_SIZE'
	| 'RESIZER_ANATOMY'
	| 'RESIZER_NAME'
	| 'RESIZER_OPTIONS'
	| 'RESIZER_COLUMN'
	| 'RESIZER_SIZE'
	| 'LISTBOX_ANATOMY'
	| 'FOLLOW_ANATOMY'
	| 'CONFIRM_BUTTON'
	| 'TOASTER_OPTIONS'
	| 'PALETTE_KEY'
	| 'PALETTE_MODAL'
	| 'COMBOBOX_CONTROL'
	| 'TAGS_CONTROL'
	| 'TAGS_LIMIT'
	| 'TREE_ANATOMY'
	| 'TREE_LEVEL'
	| 'TREE_CHILDREN'
